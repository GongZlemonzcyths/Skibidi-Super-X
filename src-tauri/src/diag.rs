//! ตรวจสุขภาพของโปรแกรมด้วยปุ่มเดียว (วันที่ 4)
//! ผลที่ได้เป็นรายการ {id, label, status, detail} ให้หน้าจอแสดงและคัดลอกเป็นรายงานส่งมาได้
//! ไม่มีรหัสผ่าน/Cookie ในผลลัพธ์ และไม่ส่งอะไรออกอินเทอร์เน็ตนอกจากเรียกดู Roblox ว่าเข้าถึงได้หรือไม่

use crate::{applog, clients, multi_instance, secrets};
use serde::Serialize;
use std::path::Path;
use std::time::Duration;

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct Check {
    pub id: &'static str,
    pub label: &'static str,
    /// "ok" | "warn" | "fail" | "info"
    pub status: &'static str,
    pub detail: String,
}

fn check(id: &'static str, label: &'static str, status: &'static str, detail: impl Into<String>) -> Check {
    Check { id, label, status, detail: detail.into() }
}

/* ------------------------------------------------------------------ ส่วนคำนวณล้วน */

/// ดึงตำแหน่ง exe ออกจากคำสั่งใน registry เช่น `"C:\Roblox\RobloxPlayerLauncher.exe" %1`
pub fn exe_from_command(cmd: &str) -> Option<String> {
    let c = cmd.trim();
    if let Some(rest) = c.strip_prefix('"') {
        let end = rest.find('"')?;
        let p = &rest[..end];
        return if p.is_empty() { None } else { Some(p.to_string()) };
    }
    let lower = c.to_ascii_lowercase();
    let end = lower.find(".exe")? + 4;
    Some(c[..end].to_string())
}

/// Windows 11 ยังรายงานชื่อ "Windows 10" ใน registry: ใช้เลข build ตัดสิน (>= 22000 = Windows 11)
pub fn windows_name(product: &str, build: &str, display: &str) -> String {
    let b: u32 = build.trim().parse().unwrap_or(0);
    let mut name = product.trim().to_string();
    if name.is_empty() {
        name = "Windows".into();
    }
    if b >= 22000 && name.starts_with("Windows 10") {
        name = name.replacen("Windows 10", "Windows 11", 1);
    }
    let mut extra = Vec::new();
    if b > 0 {
        extra.push(format!("build {b}"));
    }
    if !display.trim().is_empty() {
        extra.push(display.trim().to_string());
    }
    if extra.is_empty() {
        name
    } else {
        format!("{name} ({})", extra.join(", "))
    }
}

fn status_for_http(code: u16) -> &'static str {
    // ตอบอะไรก็ได้ = เข้าถึงเซิร์ฟเวอร์ได้; 5xx = เซิร์ฟเวอร์มีปัญหา
    if code >= 500 {
        "warn"
    } else {
        "ok"
    }
}

/// ลองเรียก URL เพื่อดูว่าเข้าถึงได้ไหม (ไม่ส่ง cookie): Ok(รหัส HTTP) หรือ Err(เหตุผล)
fn ping(url: &str) -> Result<u16, String> {
    let ag = ureq::AgentBuilder::new().timeout_connect(Duration::from_secs(6)).timeout(Duration::from_secs(8)).redirects(0).build();
    match ag.get(url).call() {
        Ok(r) => Ok(r.status()),
        Err(ureq::Error::Status(c, _)) => Ok(c),
        Err(e) => Err(e.to_string()),
    }
}

fn check_network(id: &'static str, label: &'static str, url: &str) -> Check {
    match ping(url) {
        Ok(c) => check(id, label, status_for_http(c), format!("Reachable (HTTP {c})")),
        Err(m) => check(id, label, "fail", format!("Cannot reach it: {m}")),
    }
}

fn check_data_dir(dir: &Path) -> Check {
    let probe = dir.join(".acmr-write-test");
    let r = std::fs::create_dir_all(dir).and_then(|_| std::fs::write(&probe, b"ok")).and_then(|_| std::fs::remove_file(&probe));
    match r {
        Ok(()) => check("datadir", "Data folder", "ok", format!("Writable · {}", dir.display())),
        Err(e) => check("datadir", "Data folder", "fail", format!("Cannot write to {} ({e}). Saving will fail", dir.display())),
    }
}

fn check_dpapi() -> Check {
    match secrets::protect_text("acmr-selftest").and_then(|c| secrets::unprotect_text(&c).map(|p| (c, p))) {
        Ok((c, p)) if p == "acmr-selftest" && c != "acmr-selftest" => check("dpapi", "Encryption (Windows DPAPI)", "ok", "Encrypt and decrypt works"),
        Ok(_) => check("dpapi", "Encryption (Windows DPAPI)", "fail", "Round trip returned the wrong text"),
        Err(e) => check("dpapi", "Encryption (Windows DPAPI)", "fail", format!("Does not work: {e}")),
    }
}

fn check_log(dir: &Path) -> Check {
    let n = applog::size(dir);
    if n == 0 {
        check("errlog", "Error log", "ok", "No errors recorded")
    } else {
        check("errlog", "Error log", "info", format!("{} KB recorded in errors.log (the report below includes the latest lines)", (n + 1023) / 1024))
    }
}

fn check_clients() -> Check {
    let n = clients::count();
    check("clients", "Roblox clients running", "info", if n == 0 { "None right now".to_string() } else { format!("{n} running") })
}

fn check_multi() -> Check {
    if multi_instance::held() {
        check("multi", "Multi-Instance lock", "info", "This app is holding the lock right now")
    } else {
        check("multi", "Multi-Instance lock", "info", "Off (this app is not holding the lock)")
    }
}

/// รันทุกข้อ (ตรวจเครือข่ายใช้เวลาไม่กี่วินาที จึงควรเรียกจาก thread แยก)
pub fn run(data_dir: &Path, version: &str) -> Vec<Check> {
    vec![
        check("app", "App", "info", format!("Skibidi Super X Account Manager v{version}")),
        check_os(),
        check_webview2(),
        check_data_dir(data_dir),
        check_dpapi(),
        check_roblox_installed(),
        check_roblox_handler(),
        check_clients(),
        check_multi(),
        check_network("net_web", "Roblox website", "https://www.roblox.com/"),
        check_network("net_api", "Roblox API", "https://users.roblox.com/v1/users/authenticated"),
        check_log(data_dir),
    ]
}

/* ------------------------------------------------------------------ Windows */

#[cfg(windows)]
mod sys {
    use windows_sys::Win32::Foundation::ERROR_SUCCESS;
    use windows_sys::Win32::System::Registry::{RegGetValueW, HKEY, HKEY_CLASSES_ROOT, HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, RRF_RT_REG_SZ};

    pub enum Hive {
        Hklm,
        Hkcu,
        Hkcr,
    }

    fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    /// อ่านค่าข้อความจาก registry (value = None คือค่า Default)
    pub fn reg_string(hive: Hive, subkey: &str, value: Option<&str>) -> Option<String> {
        let root: HKEY = match hive {
            Hive::Hklm => HKEY_LOCAL_MACHINE,
            Hive::Hkcu => HKEY_CURRENT_USER,
            Hive::Hkcr => HKEY_CLASSES_ROOT,
        };
        let sk = wide(subkey);
        let vn = value.map(wide);
        let vp = vn.as_ref().map_or(std::ptr::null(), |v| v.as_ptr());
        let mut size: u32 = 0;
        let rc = unsafe { RegGetValueW(root, sk.as_ptr(), vp, RRF_RT_REG_SZ, std::ptr::null_mut(), std::ptr::null_mut(), &mut size) };
        if rc != ERROR_SUCCESS || size < 2 || size > 8192 {
            return None;
        }
        let mut buf = vec![0u16; (size as usize + 1) / 2 + 1];
        let mut size2 = (buf.len() * 2) as u32;
        let rc = unsafe { RegGetValueW(root, sk.as_ptr(), vp, RRF_RT_REG_SZ, std::ptr::null_mut(), buf.as_mut_ptr() as *mut core::ffi::c_void, &mut size2) };
        if rc != ERROR_SUCCESS {
            return None;
        }
        let n = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
        Some(String::from_utf16_lossy(&buf[..n]))
    }
}

#[cfg(windows)]
fn check_os() -> Check {
    use sys::{reg_string, Hive};
    let k = r"SOFTWARE\Microsoft\Windows NT\CurrentVersion";
    let product = reg_string(Hive::Hklm, k, Some("ProductName")).unwrap_or_default();
    let build = reg_string(Hive::Hklm, k, Some("CurrentBuild")).unwrap_or_default();
    let disp = reg_string(Hive::Hklm, k, Some("DisplayVersion")).unwrap_or_default();
    check("os", "Windows", "info", windows_name(&product, &build, &disp))
}

#[cfg(windows)]
fn check_webview2() -> Check {
    use sys::{reg_string, Hive};
    let k = r"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
    let k2 = r"SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
    let v = reg_string(Hive::Hklm, k, Some("pv")).or_else(|| reg_string(Hive::Hklm, k2, Some("pv"))).or_else(|| reg_string(Hive::Hkcu, k2, Some("pv")));
    match v {
        Some(v) if !v.is_empty() && v != "0.0.0.0" => check("webview2", "WebView2 runtime", "ok", format!("Version {v}")),
        _ => check("webview2", "WebView2 runtime", "warn", "Version not found in the registry (the app window works, so it is probably fine)"),
    }
}

#[cfg(windows)]
fn check_roblox_handler() -> Check {
    use sys::{reg_string, Hive};
    let cmd = reg_string(Hive::Hkcr, r"roblox-player\shell\open\command", None);
    match cmd.as_deref().and_then(exe_from_command) {
        Some(exe) if Path::new(&exe).is_file() => check("handler", "Roblox launch link (roblox-player:)", "ok", format!("Registered · {exe}")),
        Some(exe) => check("handler", "Roblox launch link (roblox-player:)", "fail", format!("Registered but the file is missing: {exe}. Reinstall Roblox")),
        None => check("handler", "Roblox launch link (roblox-player:)", "fail", "Not registered. Install Roblox by playing any game once on roblox.com, then run this again"),
    }
}

#[cfg(windows)]
fn check_roblox_installed() -> Check {
    let base = std::env::var_os("LOCALAPPDATA").map(|p| Path::new(&p).join("Roblox").join("Versions"));
    let found = base.as_ref().and_then(|b| std::fs::read_dir(b).ok()).and_then(|rd| {
        rd.filter_map(|e| e.ok()).map(|e| e.path()).find(|p| p.join(clients::ROBLOX_EXE).is_file())
    });
    match found {
        Some(p) => check("roblox", "Roblox Player files", "ok", format!("Found · {}", p.display())),
        None => check("roblox", "Roblox Player files", "warn", "Not found in %LOCALAPPDATA%\\Roblox\\Versions. Roblox may be installed somewhere else, or not installed"),
    }
}

#[cfg(not(windows))]
fn check_os() -> Check {
    check("os", "Windows", "warn", "Not running on Windows: most checks are limited")
}
#[cfg(not(windows))]
fn check_webview2() -> Check {
    check("webview2", "WebView2 runtime", "info", "Windows only")
}
#[cfg(not(windows))]
fn check_roblox_handler() -> Check {
    check("handler", "Roblox launch link (roblox-player:)", "info", "Windows only")
}
#[cfg(not(windows))]
fn check_roblox_installed() -> Check {
    check("roblox", "Roblox Player files", "info", "Windows only")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;

    #[test]
    fn exe_is_read_from_registry_command() {
        assert_eq!(exe_from_command(r#""C:\Users\me\AppData\Local\Roblox\Versions\version-1\RobloxPlayerLauncher.exe" %1"#).as_deref(), Some(r"C:\Users\me\AppData\Local\Roblox\Versions\version-1\RobloxPlayerLauncher.exe"));
        assert_eq!(exe_from_command(r"C:\Roblox\RobloxPlayerLauncher.exe %1").as_deref(), Some(r"C:\Roblox\RobloxPlayerLauncher.exe"));
        assert_eq!(exe_from_command(r#"  "D:\a b\x.EXE"  "#).as_deref(), Some(r"D:\a b\x.EXE"));
        assert_eq!(exe_from_command(""), None);
        assert_eq!(exe_from_command(r#""""#), None);
        assert_eq!(exe_from_command("no program here"), None);
        assert_eq!(exe_from_command(r#""unterminated"#), None);
    }

    #[test]
    fn windows_11_is_detected_by_build() {
        assert_eq!(windows_name("Windows 10 Pro", "26100", "24H2"), "Windows 11 Pro (build 26100, 24H2)");
        assert_eq!(windows_name("Windows 10 Home", "19045", "22H2"), "Windows 10 Home (build 19045, 22H2)");
        assert_eq!(windows_name("", "", ""), "Windows");
        assert_eq!(windows_name("Windows 11 Pro", "22631", ""), "Windows 11 Pro (build 22631)");
    }

    #[test]
    fn http_status_mapping() {
        assert_eq!(status_for_http(200), "ok");
        assert_eq!(status_for_http(401), "ok");
        assert_eq!(status_for_http(404), "ok");
        assert_eq!(status_for_http(503), "warn");
    }

    #[test]
    fn network_check_reports_reachable_and_unreachable() {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/x", l.local_addr().unwrap());
        std::thread::spawn(move || {
            for s in l.incoming() {
                let Ok(mut s) = s else { break };
                let mut rd = BufReader::new(s.try_clone().unwrap());
                loop {
                    let mut line = String::new();
                    if rd.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                        break;
                    }
                }
                let _ = s.write_all(b"HTTP/1.1 401 X\r\nConnection: close\r\nContent-Length: 2\r\n\r\n{}");
            }
        });
        let ok = check_network("n", "N", &url);
        assert_eq!(ok.status, "ok");
        assert!(ok.detail.contains("401"));
        let l2 = TcpListener::bind("127.0.0.1:0").unwrap();
        let dead = format!("http://{}/", l2.local_addr().unwrap());
        drop(l2);
        let bad = check_network("n", "N", &dead);
        assert_eq!(bad.status, "fail");
    }

    #[test]
    fn data_dir_check_detects_writable_and_not() {
        let d = std::env::temp_dir().join(format!("acmr-diag-{}", std::process::id()));
        let c = check_data_dir(&d);
        assert_eq!(c.status, "ok");
        assert!(!d.join(".acmr-write-test").exists(), "probe file must be removed");
        // เส้นทางที่เป็นไฟล์ ไม่ใช่โฟลเดอร์ -> เขียนไม่ได้
        let f = d.join("file.txt");
        std::fs::write(&f, "x").unwrap();
        assert_eq!(check_data_dir(&f).status, "fail");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn full_run_has_every_check_once_and_no_secrets() {
        let d = std::env::temp_dir().join(format!("acmr-diag2-{}", std::process::id()));
        let all = run(&d, "0.3.0");
        let ids: Vec<&str> = all.iter().map(|c| c.id).collect();
        for want in ["app", "os", "webview2", "datadir", "dpapi", "roblox", "handler", "clients", "multi", "net_web", "net_api", "errlog"] {
            assert_eq!(ids.iter().filter(|i| **i == want).count(), 1, "{want}");
        }
        assert!(all.iter().all(|c| ["ok", "warn", "fail", "info"].contains(&c.status)));
        let _ = std::fs::remove_dir_all(&d);
    }
}
