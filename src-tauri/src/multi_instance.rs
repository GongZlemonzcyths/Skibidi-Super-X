//! เปิด Roblox หลายหน้าต่าง (ทดลอง)
//! Roblox สร้าง Event ชื่อ ROBLOX_singletonEvent ตอนเปิด ถ้าชื่อนั้นถูกจองไว้เป็น "Mutex" ก่อนแล้ว
//! Roblox จะสร้าง Event ไม่ได้ (คนละชนิด) หน้าต่างถัดไปจึงเปิดต่อได้ — วิธีเดียวกับเครื่องมือโอเพนซอร์ส เช่น MultiBloxy
//! ต้องยึดชื่อนี้ "ก่อน" Roblox ตัวแรกเปิด ถ้า Roblox เปิดอยู่แล้วจะยึดไม่ได้ (blocked)
//! ใช้แค่ API มาตรฐานของ Windows ไม่แตะ process หรือหน่วยความจำของ Roblox
//! Roblox เปลี่ยนวิธีตรวจได้ตลอด ฟีเจอร์นี้จึงยังถือว่าทดลอง ผู้ใช้เป็นคนเปิด-ปิดเอง ค่าเริ่มต้นคือปิด

use serde::Serialize;

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MultiStatus {
    /// โปรแกรมถือ lock อยู่จริง
    pub enabled: bool,
    /// มี Roblox (หรือเครื่องมืออื่น) ถือชื่อ lock อยู่ก่อนเรา
    pub already_running: bool,
    /// ยึด lock ไม่ได้ เพราะ Roblox เปิดอยู่ก่อนแล้ว ต้องปิด Roblox ทั้งหมดก่อน
    pub blocked: bool,
}

#[cfg(windows)]
mod imp {
    use super::MultiStatus;
    use std::ffi::c_void;
    use std::sync::Mutex;
    use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_ACCESS_DENIED, ERROR_ALREADY_EXISTS, ERROR_INVALID_HANDLE};
    use windows_sys::Win32::System::Threading::CreateMutexW;

    /// ชื่อที่ Roblox ใช้เช็คว่ามี client เปิดอยู่แล้ว (ตัวที่สองคือตัวที่ Roblox เวอร์ชันปัจจุบันใช้)
    const NAMES: [&str; 2] = ["ROBLOX_singletonMutex", "ROBLOX_singletonEvent"];

    static HELD: Mutex<Vec<usize>> = Mutex::new(Vec::new());

    pub(super) fn wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }

    pub(super) enum Acquired {
        /// handle ที่ถือไว้ + มีคนอื่นถือ mutex นี้อยู่ด้วยหรือไม่
        Held(Vec<usize>, bool),
        /// ชื่อถูกใช้เป็นวัตถุชนิดอื่นอยู่แล้ว (Roblox สร้าง Event ไว้ก่อน)
        Blocked,
    }

    pub(super) fn release(handles: &[usize]) {
        for h in handles {
            unsafe { CloseHandle(*h as *mut c_void) };
        }
    }

    /// ยึดทุกชื่อ ถ้าตัวใดตัวหนึ่งยึดไม่ได้ จะคืนตัวที่ยึดไปแล้วทั้งหมด (ไม่ค้างครึ่งๆ)
    pub(super) fn acquire(names: &[&str]) -> Result<Acquired, String> {
        let mut taken = Vec::new();
        let mut existed = false;
        for name in names {
            let w = wide(name);
            let h = unsafe { CreateMutexW(std::ptr::null(), 1, w.as_ptr()) };
            let last = unsafe { GetLastError() };
            if h.is_null() {
                release(&taken);
                if last == ERROR_INVALID_HANDLE || last == ERROR_ACCESS_DENIED {
                    return Ok(Acquired::Blocked);
                }
                return Err(format!("Windows would not create the multi-instance lock (error {last})"));
            }
            existed |= last == ERROR_ALREADY_EXISTS;
            taken.push(h as usize);
        }
        Ok(Acquired::Held(taken, existed))
    }

    pub fn set(enabled: bool) -> Result<MultiStatus, String> {
        let mut held = HELD.lock().map_err(|_| "internal lock error".to_string())?;
        if !enabled {
            release(&held);
            held.clear();
            return Ok(MultiStatus { enabled: false, already_running: false, blocked: false });
        }
        if !held.is_empty() {
            return Ok(MultiStatus { enabled: true, already_running: false, blocked: false });
        }
        match acquire(&NAMES)? {
            Acquired::Held(h, existed) => {
                *held = h;
                Ok(MultiStatus { enabled: true, already_running: existed, blocked: false })
            }
            Acquired::Blocked => Ok(MultiStatus { enabled: false, already_running: true, blocked: true }),
        }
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

/// เทสต์ใช้ชื่อเฉพาะของตัวเอง (ไม่ชนกับ Roblox จริง) และรันบน Windows เท่านั้น
#[cfg(all(test, windows))]
mod tests {
    use super::imp::{acquire, release, wide, Acquired};
    use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, ERROR_INVALID_HANDLE};
    use windows_sys::Win32::System::Threading::CreateEventW;

    fn name(tag: &str) -> String {
        format!("ACMR_test_{}_{tag}", std::process::id())
    }

    /// สิ่งที่ Roblox ทำตอนเปิด: สร้าง Event ชื่อนี้
    fn roblox_creates_event(n: &str) -> (usize, u32) {
        let w = wide(n);
        let h = unsafe { CreateEventW(std::ptr::null(), 1, 1, w.as_ptr()) };
        (h as usize, unsafe { GetLastError() })
    }

    #[test]
    fn roblox_cannot_create_its_event_while_we_hold_the_name() {
        let (a, b) = (name("m1"), name("e1"));
        let held = match acquire(&[&a, &b]).unwrap() {
            Acquired::Held(h, existed) => {
                assert!(!existed);
                h
            }
            Acquired::Blocked => panic!("must not be blocked"),
        };
        assert_eq!(held.len(), 2);
        let (h, last) = roblox_creates_event(&b);
        assert_eq!(h, 0);
        assert_eq!(last, ERROR_INVALID_HANDLE);
        release(&held);
        let (h, _) = roblox_creates_event(&b);
        assert_ne!(h, 0);
        unsafe { CloseHandle(h as *mut core::ffi::c_void) };
    }

    #[test]
    fn open_roblox_blocks_the_lock_and_nothing_stays_held() {
        let (a, b) = (name("m2"), name("e2"));
        let (ev, _) = roblox_creates_event(&b);
        assert_ne!(ev, 0);
        assert!(matches!(acquire(&[&a, &b]).unwrap(), Acquired::Blocked));
        // ตัวแรกต้องถูกคืนแล้ว: สร้าง Event ชื่อเดียวกันได้
        let (h, _) = roblox_creates_event(&a);
        assert_ne!(h, 0, "the first lock must have been released");
        unsafe {
            CloseHandle(h as *mut core::ffi::c_void);
            CloseHandle(ev as *mut core::ffi::c_void);
        }
    }
}
