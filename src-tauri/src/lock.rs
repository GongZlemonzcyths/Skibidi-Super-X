//! ล็อกโปรแกรมด้วย PIN (วันที่ 7)
//!
//! PIN 4–8 หลัก เก็บเป็น hash (Argon2id + salt สุ่ม) ในไฟล์ `lock.json` ข้างไฟล์ข้อมูล — ไม่เก็บ PIN จริง
//! ไม่อยู่ใน data.json (หน้าจอไม่เห็น hash)  ตรวจ PIN ผิดซ้ำ -> ต้องรอนานขึ้นเรื่อยๆ (นับเวลาในฝั่ง Rust)
//!
//! ข้อจำกัดที่ตั้งใจบอกผู้ใช้: นี่คือ "ล็อกหน้าจอ" กันคนที่นั่งหน้าเครื่องตอนคุณลุกไป ไม่ใช่การเข้ารหัสข้อมูล
//! (รหัสผ่าน/Cookie เข้ารหัสด้วย DPAPI อยู่แล้วแยกต่างหาก)  ลืม PIN -> ลบไฟล์ lock.json เอง ข้อมูลบัญชีไม่หาย

use argon2::{Algorithm, Argon2, Params, Version};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

pub const FILE: &str = "lock.json";
const M: u32 = 19456; // 19 MiB — เร็วพอสำหรับกดปลดล็อก แต่ยังกันการเดาแบบออฟไลน์ได้ในระดับหนึ่ง
const T: u32 = 2;
const P: u32 = 1;
/// ผิดได้กี่ครั้งก่อนเริ่มต้องรอ
pub const FREE_TRIES: u32 = 4;

#[derive(Debug, Serialize, PartialEq)]
pub struct LockError {
    pub code: String,
    pub message: String,
    #[serde(rename = "waitSecs")]
    pub wait_secs: u64,
}
fn err(code: &str, message: impl Into<String>) -> LockError {
    LockError { code: code.into(), message: message.into(), wait_secs: 0 }
}

#[derive(Serialize, Deserialize, Default, Clone)]
struct LockFile {
    #[serde(default)]
    salt: String,
    #[serde(default)]
    hash: String,
    #[serde(default)]
    fails: u32,
    /// เวลา (ms ตั้งแต่ 1970) ที่ต้องรอถึงก่อนลองได้อีก
    #[serde(default)]
    until: u64,
}

#[derive(Serialize, PartialEq, Debug)]
pub struct Status {
    #[serde(rename = "hasPin")]
    pub has_pin: bool,
    #[serde(rename = "waitSecs")]
    pub wait_secs: u64,
}

fn path(dir: &Path) -> PathBuf {
    dir.join(FILE)
}

fn read(dir: &Path) -> Option<LockFile> {
    let t = fs::read_to_string(path(dir)).ok()?;
    let f: LockFile = serde_json::from_str(&t).ok()?;
    if f.salt.is_empty() || f.hash.is_empty() { None } else { Some(f) }
}

fn write(dir: &Path, f: &LockFile) -> Result<(), LockError> {
    fs::create_dir_all(dir).map_err(|e| err("io", format!("Could not save the PIN: {e}")))?;
    let tmp = dir.join("lock.json.tmp");
    let body = serde_json::to_string(f).map_err(|e| err("io", e.to_string()))?;
    fs::write(&tmp, body).map_err(|e| err("io", format!("Could not save the PIN: {e}")))?;
    fs::rename(&tmp, path(dir)).map_err(|e| err("io", format!("Could not save the PIN: {e}")))
}

fn hash(pin: &str, salt: &[u8]) -> Result<[u8; 32], LockError> {
    let params = Params::new(M, T, P, Some(32)).map_err(|_| err("internal", "Could not prepare the PIN check"))?;
    let mut out = [0u8; 32];
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(pin.as_bytes(), salt, &mut out)
        .map_err(|_| err("internal", "Could not check the PIN"))?;
    Ok(out)
}

fn same(a: &[u8], b: &[u8]) -> bool {
    a.len() == b.len() && a.iter().zip(b).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

/// PIN ต้องเป็นตัวเลข 4–8 หลัก
pub fn valid_pin(pin: &str) -> bool {
    (4..=8).contains(&pin.len()) && pin.bytes().all(|b| b.is_ascii_digit())
}

/// รอกี่วินาทีหลังผิดครั้งที่ `fails` (0 = ลองได้เลย)
pub fn wait_for(fails: u32) -> u64 {
    if fails <= FREE_TRIES {
        return 0;
    }
    let n = (fails - FREE_TRIES - 1).min(5); // 30, 60, 120, 240, 480, 960 วินาที
    (30u64 << n).min(900)
}

pub fn status(dir: &Path, now_ms: u64) -> Status {
    match read(dir) {
        None => Status { has_pin: false, wait_secs: 0 },
        Some(f) => Status { has_pin: true, wait_secs: f.until.saturating_sub(now_ms).div_ceil(1000) },
    }
}

/// ตรวจ PIN (นับครั้งที่ผิด + บังคับรอ)
pub fn verify(dir: &Path, pin: &str, now_ms: u64) -> Result<(), LockError> {
    let mut f = read(dir).ok_or_else(|| err("no_pin", "No PIN is set"))?;
    if f.until > now_ms {
        let w = f.until.saturating_sub(now_ms).div_ceil(1000);
        return Err(LockError { code: "wait".into(), message: format!("Too many wrong PINs. Try again in {w} s"), wait_secs: w });
    }
    let salt = B64.decode(&f.salt).map_err(|_| err("bad_file", "The lock file is damaged"))?;
    let want = B64.decode(&f.hash).map_err(|_| err("bad_file", "The lock file is damaged"))?;
    let got = if valid_pin(pin) { Some(hash(pin, &salt)?) } else { None };
    if let Some(g) = got {
        if same(&g, &want) {
            if f.fails != 0 || f.until != 0 {
                f.fails = 0;
                f.until = 0;
                write(dir, &f)?;
            }
            return Ok(());
        }
    }
    f.fails = f.fails.saturating_add(1);
    let w = wait_for(f.fails);
    f.until = if w > 0 { now_ms + w * 1000 } else { 0 };
    write(dir, &f)?;
    if w > 0 {
        Err(LockError { code: "wait".into(), message: format!("Wrong PIN. Too many tries, wait {w} s"), wait_secs: w })
    } else {
        let left = FREE_TRIES + 1 - f.fails;
        Err(err("wrong", format!("Wrong PIN ({left} {} before a wait)", if left == 1 { "try left" } else { "tries left" })))
    }
}

/// ตั้ง/เปลี่ยน PIN  ถ้ามี PIN อยู่แล้วต้องใส่ PIN เดิมให้ถูก
pub fn set_pin(dir: &Path, current: Option<&str>, new_pin: &str, now_ms: u64) -> Result<(), LockError> {
    if !valid_pin(new_pin) {
        return Err(err("bad_pin", "The PIN must be 4 to 8 digits"));
    }
    if read(dir).is_some() {
        verify(dir, current.unwrap_or(""), now_ms)?;
    }
    let mut salt = [0u8; 16];
    getrandom::getrandom(&mut salt).map_err(|_| err("internal", "Windows did not provide random numbers"))?;
    let h = hash(new_pin, &salt)?;
    write(dir, &LockFile { salt: B64.encode(salt), hash: B64.encode(h), fails: 0, until: 0 })
}

/// ลบ PIN (ต้องใส่ PIN ให้ถูก)
pub fn clear(dir: &Path, pin: &str, now_ms: u64) -> Result<(), LockError> {
    verify(dir, pin, now_ms)?;
    fs::remove_file(path(dir)).map_err(|e| err("io", format!("Could not remove the PIN: {e}")))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tmp(tag: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("acmr-lock-{tag}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn pin_rules() {
        assert!(valid_pin("1234") && valid_pin("12345678"));
        assert!(!valid_pin("123") && !valid_pin("123456789") && !valid_pin("12a4") && !valid_pin("") && !valid_pin("１２３４"));
    }

    #[test]
    fn set_verify_change_clear() {
        let d = tmp("flow");
        assert_eq!(status(&d, 0), Status { has_pin: false, wait_secs: 0 });
        assert_eq!(set_pin(&d, None, "12", 0).unwrap_err().code, "bad_pin");
        set_pin(&d, None, "4821", 0).unwrap();
        assert!(status(&d, 0).has_pin);
        let raw = fs::read_to_string(path(&d)).unwrap();
        assert!(!raw.contains("4821"), "the PIN must never be stored");
        verify(&d, "4821", 0).unwrap();
        assert_eq!(verify(&d, "0000", 0).unwrap_err().code, "wrong");
        // เปลี่ยน PIN ต้องมี PIN เดิม
        assert!(set_pin(&d, None, "9999", 0).is_err());
        assert!(set_pin(&d, Some("1111"), "9999", 0).is_err());
        set_pin(&d, Some("4821"), "9999", 0).unwrap();
        assert!(verify(&d, "4821", 0).is_err());
        verify(&d, "9999", 0).unwrap();
        // ลบ PIN ต้องใส่ PIN ถูก
        assert!(clear(&d, "1234", 0).is_err());
        assert!(status(&d, 0).has_pin);
        clear(&d, "9999", 0).unwrap();
        assert!(!status(&d, 0).has_pin);
        assert_eq!(verify(&d, "9999", 0).unwrap_err().code, "no_pin");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn wrong_pins_force_a_growing_wait_and_success_resets() {
        let d = tmp("wait");
        set_pin(&d, None, "2468", 1_000).unwrap();
        for i in 1..=FREE_TRIES {
            let e = verify(&d, "0000", 1_000).unwrap_err();
            assert_eq!(e.code, "wrong", "try {i}");
        }
        let e = verify(&d, "0000", 1_000).unwrap_err();
        assert_eq!((e.code.as_str(), e.wait_secs), ("wait", 30));
        // ระหว่างรอ แม้ PIN ถูกก็ไม่ให้ผ่าน
        let e = verify(&d, "2468", 5_000).unwrap_err();
        assert_eq!(e.code, "wait");
        assert_eq!(e.wait_secs, 26);
        assert_eq!(status(&d, 5_000).wait_secs, 26);
        // ครบเวลาแล้วลองได้ ผิดอีก = รอนานขึ้น (60)
        let e = verify(&d, "0000", 31_001).unwrap_err();
        assert_eq!(e.wait_secs, 60);
        // PIN ถูกหลังครบเวลา -> ผ่านและล้างตัวนับ
        verify(&d, "2468", 31_001 + 60_000).unwrap();
        assert_eq!(status(&d, 31_001 + 60_000).wait_secs, 0);
        assert_eq!(verify(&d, "0000", 200_000).unwrap_err().code, "wrong");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn counter_survives_restart_and_wait_is_capped() {
        let d = tmp("persist");
        set_pin(&d, None, "1357", 0).unwrap();
        for _ in 0..FREE_TRIES { let _ = verify(&d, "0000", 0); }
        assert_eq!(verify(&d, "0000", 0).unwrap_err().wait_secs, 30); // อ่านไฟล์ใหม่ทุกครั้ง = เหมือนเปิดโปรแกรมใหม่
        assert_eq!(wait_for(0), 0);
        assert_eq!(wait_for(FREE_TRIES), 0);
        assert_eq!(wait_for(FREE_TRIES + 1), 30);
        assert_eq!(wait_for(FREE_TRIES + 2), 60);
        assert_eq!(wait_for(FREE_TRIES + 7), 900);
        assert_eq!(wait_for(u32::MAX), 900);
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn junk_or_damaged_files_are_not_a_pin() {
        let d = tmp("junk");
        fs::write(path(&d), "not json").unwrap();
        assert!(!status(&d, 0).has_pin);
        fs::write(path(&d), r#"{"salt":"","hash":""}"#).unwrap();
        assert!(!status(&d, 0).has_pin);
        fs::write(path(&d), r#"{"salt":"!!!","hash":"???"}"#).unwrap();
        assert_eq!(verify(&d, "1234", 0).unwrap_err().code, "bad_file");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn non_digit_input_counts_as_a_wrong_try_without_hashing_garbage() {
        let d = tmp("garbage");
        set_pin(&d, None, "1234", 0).unwrap();
        assert_eq!(verify(&d, "abcd", 0).unwrap_err().code, "wrong");
        assert_eq!(verify(&d, &"9".repeat(5000), 0).unwrap_err().code, "wrong");
        let _ = fs::remove_dir_all(&d);
    }
}
