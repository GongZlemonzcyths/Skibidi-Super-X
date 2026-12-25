//! เปิด Roblox หลายหน้าต่าง (ทดลอง): ถือ mutex/event ที่ Roblox ใช้เช็คว่า "มี client เปิดอยู่แล้ว"
//! ผู้ใช้เป็นคนเปิด-ปิดเองจากหน้า Multi-Instance ค่าเริ่มต้นคือปิด
//! หมายเหตุ: ยังไม่ได้ยืนยันกับ Roblox เวอร์ชันปัจจุบัน — วันที่ 4 จะปรับตามผลที่คุณลองจริง

use serde::Serialize;

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MultiStatus {
    pub enabled: bool,
    /// มี mutex นี้อยู่ก่อนแล้ว = มี Roblox เปิดอยู่ก่อนเราถือ (client นั้นอาจยังกันตัวอื่นอยู่จนกว่าจะปิด)
    pub already_running: bool,
}

#[cfg(windows)]
mod imp {
    use super::MultiStatus;
    use std::ffi::c_void;
    use std::sync::Mutex;
    use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ALREADY_EXISTS};
    use windows_sys::Win32::System::Threading::{CreateEventW, CreateMutexW};

    static HELD: Mutex<Vec<usize>> = Mutex::new(Vec::new());

    fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub fn set(enabled: bool) -> Result<MultiStatus, String> {
        let mut held = HELD.lock().map_err(|_| "internal lock error".to_string())?;
        if !enabled {
            for h in held.drain(..) {
                unsafe { CloseHandle(h as *mut c_void) };
            }
            return Ok(MultiStatus { enabled: false, already_running: false });
        }
        if !held.is_empty() {
            return Ok(MultiStatus { enabled: true, already_running: false });
        }
        let mname = wide("ROBLOX_singletonMutex");
        let m = unsafe { CreateMutexW(std::ptr::null(), 1, mname.as_ptr()) };
        if m.is_null() {
            return Err("Windows would not create the multi-instance lock".into());
        }
        let existed = unsafe { GetLastError() } == ERROR_ALREADY_EXISTS;
        held.push(m as usize);
        let ename = wide("ROBLOX_singletonEvent");
        let e = unsafe { CreateEventW(std::ptr::null(), 1, 1, ename.as_ptr()) };
        if !e.is_null() {
            held.push(e as usize);
        }
        Ok(MultiStatus { enabled: true, already_running: existed })
    }

    /// ตอนนี้โปรแกรมถือ lock อยู่หรือไม่ (ใช้ใน Diagnostics)
    pub fn held() -> bool {
        HELD.lock().map(|h| !h.is_empty()).unwrap_or(false)
    }
}

#[cfg(not(windows))]
mod imp {
    use super::MultiStatus;
    pub fn set(_enabled: bool) -> Result<MultiStatus, String> {
        Err("Multi-Instance works on Windows only".into())
    }
    pub fn held() -> bool {
        false
    }
}

pub fn set(enabled: bool) -> Result<MultiStatus, String> {
    imp::set(enabled)
}

pub fn held() -> bool {
    imp::held()
}
