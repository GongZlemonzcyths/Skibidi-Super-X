//! เข้ารหัสรหัสผ่าน/Cookie ด้วย Windows DPAPI
//!
//! - ข้อมูลที่เข้ารหัสถอดได้เฉพาะ "ผู้ใช้ Windows คนเดิมบนเครื่องเดิม" (ย้ายไปเครื่องอื่นไม่ได้)
//! - ใส่ entropy เฉพาะแอปเพิ่ม เพื่อไม่ให้ข้อมูลจากแอปอื่นของผู้ใช้เดียวกันถอดด้วยการเรียกแบบเปล่าๆ ได้
//!   (หมายเหตุ: โปรแกรมอื่นที่รันเป็นผู้ใช้เดียวกันและรู้ entropy นี้ยังถอดได้ นี่ไม่ใช่การป้องกันจากมัลแวร์ในเครื่อง)
//! - บน non-Windows (ตอนพัฒนา/ทดสอบ) จะปฏิเสธ ไม่แกล้งทำเป็นเข้ารหัส

use base64::{engine::general_purpose::STANDARD, Engine as _};

#[cfg(windows)]
mod imp {
    use std::ptr;
    use windows_sys::Win32::Foundation::LocalFree;
    use windows_sys::Win32::Security::Cryptography::{
        CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
    };

    const ENTROPY: &[u8] = b"ACMRv1.secrets.v1";

    fn blob(data: &[u8]) -> CRYPT_INTEGER_BLOB {
        CRYPT_INTEGER_BLOB { cbData: data.len() as u32, pbData: data.as_ptr() as *mut u8 }
    }

    // คัดลอกผลลัพธ์ออกมาแล้วคืนหน่วยความจำที่ Windows จัดสรรให้
    fn take(out: CRYPT_INTEGER_BLOB) -> Vec<u8> {
        let v = unsafe { std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec() };
        unsafe { LocalFree(out.pbData as *mut core::ffi::c_void) };
        v
    }

    pub fn protect(plain: &[u8]) -> Result<Vec<u8>, String> {
        let input = blob(plain);
        let entropy = blob(ENTROPY);
        let mut out = CRYPT_INTEGER_BLOB { cbData: 0, pbData: ptr::null_mut() };
        let ok = unsafe {
            CryptProtectData(&input, ptr::null(), &entropy, ptr::null(), ptr::null(), CRYPTPROTECT_UI_FORBIDDEN, &mut out)
        };
        if ok == 0 {
            return Err("เข้ารหัสด้วย Windows DPAPI ไม่สำเร็จ".into());
        }
        Ok(take(out))
    }

    pub fn unprotect(cipher: &[u8]) -> Result<Vec<u8>, String> {
        let input = blob(cipher);
        let entropy = blob(ENTROPY);
        let mut out = CRYPT_INTEGER_BLOB { cbData: 0, pbData: ptr::null_mut() };
        let ok = unsafe {
            CryptUnprotectData(&input, ptr::null_mut(), &entropy, ptr::null(), ptr::null(), CRYPTPROTECT_UI_FORBIDDEN, &mut out)
        };
        if ok == 0 {
            return Err("ถอดรหัสไม่ได้ (ข้อมูลนี้อาจถูกเข้ารหัสไว้บนเครื่องหรือผู้ใช้ Windows อื่น)".into());
        }
        Ok(take(out))
    }
}

#[cfg(not(windows))]
mod imp {
    pub fn protect(_plain: &[u8]) -> Result<Vec<u8>, String> {
        Err("การเข้ารหัสด้วย DPAPI ใช้ได้บน Windows เท่านั้น".into())
    }
    pub fn unprotect(_cipher: &[u8]) -> Result<Vec<u8>, String> {
        Err("การถอดรหัสด้วย DPAPI ใช้ได้บน Windows เท่านั้น".into())
    }
}

/// ข้อความ -> base64 ของข้อมูลที่เข้ารหัสแล้ว
pub fn protect_text(text: &str) -> Result<String, String> {
    imp::protect(text.as_bytes()).map(|c| STANDARD.encode(c))
}

/// base64 ของข้อมูลที่เข้ารหัส -> ข้อความเดิม
pub fn unprotect_text(blob_b64: &str) -> Result<String, String> {
    let bytes = STANDARD.decode(blob_b64.trim()).map_err(|_| "ข้อมูลที่เข้ารหัสไว้เสียหาย (base64)".to_string())?;
    let plain = imp::unprotect(&bytes)?;
    String::from_utf8(plain).map_err(|_| "ข้อมูลหลังถอดรหัสไม่ใช่ข้อความ".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bad_base64_is_rejected_before_touching_dpapi() {
        let e = unprotect_text("***not base64***").unwrap_err();
        assert!(e.contains("base64"));
    }

    #[cfg(not(windows))]
    #[test]
    fn non_windows_refuses_instead_of_faking_encryption() {
        assert!(protect_text("secret").is_err());
    }

    #[cfg(windows)]
    #[test]
    fn dpapi_roundtrip_on_windows() {
        let c = protect_text("pässword:with:colons ✓").unwrap();
        assert_ne!(c, "pässword:with:colons ✓");
        assert_eq!(unprotect_text(&c).unwrap(), "pässword:with:colons ✓");
        // เข้ารหัสสองครั้งได้ผลไม่เหมือนกัน (มี salt) แต่ถอดได้ค่าเดิม
        let c2 = protect_text("pässword:with:colons ✓").unwrap();
        assert_ne!(c, c2);
    }
}
