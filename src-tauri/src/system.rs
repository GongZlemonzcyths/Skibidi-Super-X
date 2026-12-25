//! เรื่องระบบ Windows (วันที่ 7): เริ่มพร้อม Windows, กันเปิดโปรแกรมซ้อน 2 ตัว
//!
//! - เริ่มพร้อม Windows = ค่าใน `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` (เฉพาะผู้ใช้นี้ ไม่ต้องสิทธิ์แอดมิน)
//!   ค่าที่เขียนคือพาธ exe ของโปรแกรมนี้ + `--minimized` เท่านั้น
//! - กันเปิดซ้อน: Mutex ชื่อเฉพาะ — ตัวที่ 2 จะเรียกหน้าต่างของตัวแรกขึ้นมาแล้วจบเอง
//!   (สองตัวเขียน data.json พร้อมกันจะทำให้ข้อมูลทับกัน)

pub const RUN_KEY: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
pub const RUN_NAME: &str = "SkibidiSuperXAccountManager";
pub const MINIMIZED_FLAG: &str = "--minimized";

/// ค่าที่จะเขียนลง registry
pub fn run_value(exe: &str) -> String {
    format!("\"{exe}\" {MINIMIZED_FLAG}")
}

/// ค่าใน registry ชี้มาที่โปรแกรมนี้ (พาธเดียวกัน) หรือไม่
pub fn value_is_ours(value: &str, exe: &str) -> bool {
    value.trim().eq_ignore_ascii_case(run_value(exe).trim())
}

/// เปิดมาจาก startup ด้วย `--minimized` หรือไม่
pub fn started_minimized<I: IntoIterator<Item = String>>(args: I) -> bool {
    args.into_iter().skip(1).any(|a| a == MINIMIZED_FLAG)
}


/// ลิงก์ที่โปรแกรมยอมเปิดในเบราว์เซอร์: https ของ roblox.com เท่านั้น (ไม่มีชื่อผู้ใช้/พอร์ต) กันการเปิดไฟล์/โปรแกรมอื่น
pub fn roblox_url_ok(u: &str) -> bool {
    if u.is_empty() || u.len() > 300 || u.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return false;
    }
    let Ok(p) = url::Url::parse(u) else { return false };
    let host = p.host_str().unwrap_or("").to_ascii_lowercase();
    p.scheme() == "https" && p.username().is_empty() && p.password().is_none() && p.port().is_none() && (host == "roblox.com" || host.ends_with(".roblox.com"))
}

#[cfg(windows)]
mod imp {
    use super::*;
    use windows_sys::Win32::Foundation::{GetLastError, ERROR_ALREADY_EXISTS, ERROR_FILE_NOT_FOUND, ERROR_SUCCESS};
    use windows_sys::Win32::System::Registry::{
        RegCloseKey, RegDeleteValueW, RegGetValueW, RegOpenKeyExW, RegSetValueExW, HKEY, HKEY_CURRENT_USER, KEY_SET_VALUE, REG_SZ, RRF_RT_REG_SZ,
    };
    use windows_sys::Win32::System::Threading::CreateMutexW;
    use windows_sys::Win32::UI::WindowsAndMessaging::{FindWindowW, SetForegroundWindow, ShowWindow, SW_RESTORE, SW_SHOW};

    fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    fn exe() -> Result<String, String> {
        std::env::current_exe()
            .map_err(|e| format!("Could not find this program's file: {e}"))
            .map(|p| p.to_string_lossy().to_string())
    }

    pub fn startup_get() -> Result<bool, String> {
        let sk = wide(RUN_KEY);
        let vn = wide(RUN_NAME);
        let mut size: u32 = 0;
        let rc = unsafe { RegGetValueW(HKEY_CURRENT_USER, sk.as_ptr(), vn.as_ptr(), RRF_RT_REG_SZ, std::ptr::null_mut(), std::ptr::null_mut(), &mut size) };
        if rc == ERROR_FILE_NOT_FOUND {
            return Ok(false);
        }
        if rc != ERROR_SUCCESS || size < 2 || size > 8192 {
            return Ok(false);
        }
        let mut buf = vec![0u16; (size as usize + 1) / 2 + 1];
        let mut size2 = (buf.len() * 2) as u32;
        let rc = unsafe { RegGetValueW(HKEY_CURRENT_USER, sk.as_ptr(), vn.as_ptr(), RRF_RT_REG_SZ, std::ptr::null_mut(), buf.as_mut_ptr() as *mut core::ffi::c_void, &mut size2) };
        if rc != ERROR_SUCCESS {
            return Ok(false);
        }
        let n = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
        Ok(value_is_ours(&String::from_utf16_lossy(&buf[..n]), &exe()?))
    }

    pub fn startup_set(enabled: bool) -> Result<(), String> {
        let sk = wide(RUN_KEY);
        let vn = wide(RUN_NAME);
        let mut key: HKEY = std::ptr::null_mut();
        let rc = unsafe { RegOpenKeyExW(HKEY_CURRENT_USER, sk.as_ptr(), 0, KEY_SET_VALUE, &mut key) };
        if rc != ERROR_SUCCESS {
            return Err(format!("Windows would not open the startup list (error {rc})"));
        }
        let result = if enabled {
            let v = wide(&run_value(&exe()?));
            let rc = unsafe { RegSetValueExW(key, vn.as_ptr(), 0, REG_SZ, v.as_ptr() as *const u8, (v.len() * 2) as u32) };
            if rc == ERROR_SUCCESS { Ok(()) } else { Err(format!("Windows would not save the startup entry (error {rc})")) }
        } else {
            let rc = unsafe { RegDeleteValueW(key, vn.as_ptr()) };
            if rc == ERROR_SUCCESS || rc == ERROR_FILE_NOT_FOUND { Ok(()) } else { Err(format!("Windows would not remove the startup entry (error {rc})")) }
        };
        unsafe { RegCloseKey(key) };
        result
    }

    /// true = เราเป็นตัวแรก  false = มีอีกตัวเปิดอยู่แล้ว (เรียกหน้าต่างมันขึ้นมาให้แล้ว)
    pub fn single_instance() -> bool {
        let name = wide("Local\\com.oacld.acmr.single-instance");
        let h = unsafe { CreateMutexW(std::ptr::null(), 0, name.as_ptr()) };
        let existed = unsafe { GetLastError() } == ERROR_ALREADY_EXISTS;
        if h.is_null() || !existed {
            // ตัวแรก: ไม่ปิด handle ตั้งใจ ให้ Windows ปล่อยตอนโปรแกรมจบ
            return true;
        }
        let title = wide("Skibidi Super X Account Manager");
        let hwnd = unsafe { FindWindowW(std::ptr::null(), title.as_ptr()) };
        if !hwnd.is_null() {
            unsafe {
                ShowWindow(hwnd, SW_SHOW);
                ShowWindow(hwnd, SW_RESTORE);
                SetForegroundWindow(hwnd);
            }
        }
        false
    }
    pub fn open_url(url: &str) -> Result<(), String> {
        use windows_sys::Win32::UI::Shell::ShellExecuteW;
        use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;
        if !super::roblox_url_ok(url) {
            return Err("Only https://…roblox.com links can be opened".into());
        }
        let (op, file) = (wide("open"), wide(url));
        let r = unsafe { ShellExecuteW(std::ptr::null_mut(), op.as_ptr(), file.as_ptr(), std::ptr::null(), std::ptr::null(), SW_SHOWNORMAL) };
        if (r as isize) > 32 { Ok(()) } else { Err("Windows would not open the link".into()) }
    }
}

#[cfg(not(windows))]
mod imp {
    pub fn startup_get() -> Result<bool, String> {
        Ok(false)
    }
    pub fn startup_set(_enabled: bool) -> Result<(), String> {
        Err("Starting with Windows works on Windows only".into())
    }
    pub fn single_instance() -> bool {
        true
    }
    pub fn open_url(url: &str) -> Result<(), String> {
        if !super::roblox_url_ok(url) {
            return Err("Only https://…roblox.com links can be opened".into());
        }
        Err("Opening links works on Windows only".into())
    }
}

pub use imp::{open_url, single_instance, startup_get, startup_set};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn run_value_is_the_quoted_exe_plus_the_flag_only() {
        assert_eq!(run_value(r"C:\Users\A B\AppData\Local\acmr\acmr.exe"), "\"C:\\Users\\A B\\AppData\\Local\\acmr\\acmr.exe\" --minimized");
    }

    #[test]
    fn only_our_own_path_counts_as_enabled() {
        let exe = r"C:\Apps\acmr.exe";
        assert!(value_is_ours(&run_value(exe), exe));
        assert!(value_is_ours(&format!(" {} ", run_value(exe).to_uppercase()), &exe.to_uppercase()));
        assert!(!value_is_ours(&run_value(r"C:\Other\acmr.exe"), exe));
        assert!(!value_is_ours("", exe));
        assert!(!value_is_ours(&format!("\"{exe}\" --minimized --evil"), exe));
    }

    #[test]
    fn only_roblox_https_links_may_be_opened() {
        assert!(roblox_url_ok("https://www.roblox.com/users/156/profile"));
        assert!(roblox_url_ok("https://roblox.com/groups/5"));
        for bad in [
            "http://www.roblox.com/", "https://evil.example.com/", "https://www.roblox.com.evil.example/", "https://www.roblox.com@evil.example/",
            "https://u:p@www.roblox.com/", "https://www.roblox.com:444/", "file:///C:/Windows/System32/calc.exe", "calc.exe", "ms-msdt:/id", "javascript:alert(1)",
            "https://www.roblox.com/a b", "https://www.roblox.com/\u{0}", "", "roblox-player:1+launchmode:play",
        ] {
            assert!(!roblox_url_ok(bad), "{bad}");
        }
        assert!(!roblox_url_ok(&format!("https://www.roblox.com/{}", "a".repeat(400))));
    }

    #[test]
    fn minimized_flag_is_read_from_args() {
        let a = |v: &[&str]| v.iter().map(|s| s.to_string()).collect::<Vec<_>>();
        assert!(started_minimized(a(&["acmr.exe", "--minimized"])));
        assert!(!started_minimized(a(&["acmr.exe"])));
        assert!(!started_minimized(a(&["--minimized"]))); // argv[0] ไม่นับ
        assert!(!started_minimized(a(&["acmr.exe", "--min"])));
    }
}
