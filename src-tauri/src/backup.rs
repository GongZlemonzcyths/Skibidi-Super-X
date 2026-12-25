//! สำรอง / กู้คืนข้อมูล (วันที่ 6)
//!
//! ไฟล์ `.acmrbackup` เป็น JSON มี 3 แบบ (`kind`):
//!  - `local`              สำรองในเครื่อง: รหัสผ่าน/Cookie ยังเป็นข้อมูลเข้ารหัส DPAPI กู้ได้เฉพาะ Windows user เดิมบนเครื่องเดิม (ใช้กับสำรองอัตโนมัติ)
//!  - `portable-plain`     ย้ายเครื่องได้ **ไม่มี** รหัสผ่าน/Cookie
//!  - `portable-encrypted` ย้ายเครื่องได้ รวมรหัสผ่าน/Cookie โดยเข้ารหัสทั้งก้อนด้วยรหัสผ่านของผู้ใช้
//!                          (Argon2id สร้างกุญแจ + ChaCha20-Poly1305) ลืมรหัส = กู้ไม่ได้ ไม่มีทางลัด
//! ข้อมูลลับในหน่วยความจำถูกถอดจาก DPAPI เฉพาะตอนสร้างไฟล์แบบ portable และเขียนลงดิสก์เฉพาะแบบเข้ารหัส

use argon2::{Algorithm, Argon2, Params, Version};
use base64::{engine::general_purpose::STANDARD as B64, Engine};
use chacha20poly1305::{aead::{Aead, KeyInit, Payload}, ChaCha20Poly1305, Key, Nonce};
use serde::Serialize;
use serde_json::{json, Value};
use std::fs;
use std::path::{Path, PathBuf};

pub const EXT: &str = ".acmrbackup";
const AAD: &[u8] = b"acmr-backup-v1";
const KDF_M: u32 = 65536; // KiB = 64 MiB
const KDF_T: u32 = 3;
const KDF_P: u32 = 1;
pub const MIN_PASS: usize = 8;
pub const MAX_FILE: usize = 60 * 1024 * 1024;

#[derive(Debug, Serialize, PartialEq)]
pub struct BackupError {
    pub code: String,
    pub message: String,
}
fn err(code: &str, message: impl Into<String>) -> BackupError {
    BackupError { code: code.into(), message: message.into() }
}

/* ------------------------------------------------------------------ เข้ารหัสด้วยรหัสผ่าน */

fn derive(pass: &str, salt: &[u8], m: u32, t: u32, p: u32) -> Result<[u8; 32], BackupError> {
    let params = Params::new(m, t, p, Some(32)).map_err(|_| err("bad_file", "The backup file has unreadable encryption settings"))?;
    let mut key = [0u8; 32];
    Argon2::new(Algorithm::Argon2id, Version::V0x13, params)
        .hash_password_into(pass.as_bytes(), salt, &mut key)
        .map_err(|_| err("internal", "Could not derive the encryption key"))?;
    Ok(key)
}

fn rand_bytes<const N: usize>() -> Result<[u8; N], BackupError> {
    let mut b = [0u8; N];
    getrandom::getrandom(&mut b).map_err(|_| err("internal", "Windows did not provide random numbers"))?;
    Ok(b)
}

/// เข้ารหัส plaintext -> ซองข้อมูล JSON (ข้อความ). `created_at`/`app` อยู่นอกซองให้ดูตัวอย่างก่อนใส่รหัสได้ (ไม่ใช่ความลับ)
pub fn seal(pass: &str, plaintext: &[u8], created_at: u64, app: &str) -> Result<String, BackupError> {
    let n = pass.chars().count();
    if n < MIN_PASS {
        return Err(err("weak_pass", format!("The password must be at least {MIN_PASS} characters")));
    }
    if n > 256 {
        return Err(err("weak_pass", "The password is too long (256 characters at most)"));
    }
    let salt: [u8; 16] = rand_bytes()?;
    let nonce: [u8; 12] = rand_bytes()?;
    let key = derive(pass, &salt, KDF_M, KDF_T, KDF_P)?;
    let ct = ChaCha20Poly1305::new(Key::from_slice(&key))
        .encrypt(Nonce::from_slice(&nonce), Payload { msg: plaintext, aad: AAD })
        .map_err(|_| err("internal", "Encryption failed"))?;
    Ok(json!({
        "acmrBackup": 1, "kind": "portable-encrypted", "createdAt": created_at, "app": app,
        "kdf": { "alg": "argon2id", "m": KDF_M, "t": KDF_T, "p": KDF_P, "salt": B64.encode(salt) },
        "cipher": "chacha20poly1305", "nonce": B64.encode(nonce), "ct": B64.encode(ct)
    })
    .to_string())
}

pub fn open(pass: &str, env: &Value) -> Result<Vec<u8>, BackupError> {
    let bad = || err("bad_file", "This backup file is damaged or not supported");
    let kdf = &env["kdf"];
    if kdf["alg"] != "argon2id" || env["cipher"] != "chacha20poly1305" {
        return Err(bad());
    }
    let (m, t, p) = (kdf["m"].as_u64().ok_or_else(bad)?, kdf["t"].as_u64().ok_or_else(bad)?, kdf["p"].as_u64().ok_or_else(bad)?);
    // กันไฟล์ที่ตั้งค่าหนักเกินจนเครื่องค้าง
    if !(8..=262_144).contains(&m) || !(1..=10).contains(&t) || !(1..=4).contains(&p) {
        return Err(bad());
    }
    let dec = |v: &Value| B64.decode(v.as_str().unwrap_or("")).map_err(|_| bad());
    let (salt, nonce, ct) = (dec(&kdf["salt"])?, dec(&env["nonce"])?, dec(&env["ct"])?);
    if salt.len() < 8 || nonce.len() != 12 {
        return Err(bad());
    }
    let key = derive(pass, &salt, m as u32, t as u32, p as u32)?;
    ChaCha20Poly1305::new(Key::from_slice(&key))
        .decrypt(Nonce::from_slice(&nonce), Payload { msg: &ct, aad: AAD })
        .map_err(|_| err("wrong_password", "Wrong password, or the file was changed"))
}

/* ------------------------------------------------------------------ สร้าง / อ่านไฟล์ */

fn accounts_mut(data: &mut Value) -> Vec<&mut Value> {
    match data.get_mut("accounts").and_then(Value::as_array_mut) {
        Some(a) => a.iter_mut().collect(),
        None => vec![],
    }
}

/// เดินทุกบัญชี: แปลงค่า `secret.pw` / `secret.cookie` / `secret.recovery` (โน้ตกู้บัญชีของ Security Center) ด้วย f (ว่าง/ล้มเหลว = ลบทิ้ง) คืนจำนวนที่ทำไม่ได้
fn map_secrets(data: &mut Value, f: &dyn Fn(&str) -> Result<String, String>) -> usize {
    let mut failed = 0;
    for a in accounts_mut(data) {
        let Some(sec) = a.get_mut("secret").and_then(Value::as_object_mut) else { continue };
        for k in ["pw", "cookie", "recovery"] {
            let cur = sec.get(k).and_then(Value::as_str).unwrap_or("").to_string();
            if cur.is_empty() {
                sec.remove(k);
                continue;
            }
            match f(&cur) {
                Ok(v) => {
                    sec.insert(k.into(), Value::String(v));
                }
                Err(_) => {
                    sec.remove(k);
                    failed += 1;
                }
            }
        }
    }
    failed
}

fn strip_secrets(data: &mut Value) {
    for a in accounts_mut(data) {
        if let Some(o) = a.as_object_mut() {
            o.insert("secret".into(), json!({}));
        }
    }
    if let Some(s) = data.get_mut("settings").and_then(Value::as_object_mut) {
        s.remove("webhookUrl"); // ใครมีลิงก์นี้ก็โพสต์เข้าห้อง Discord ได้ ถือเป็นข้อมูลลับ
    }
}

#[derive(Debug, Serialize, PartialEq)]
pub struct Built {
    pub text: String,
    pub kind: String,
    /// รหัสผ่าน/Cookie ที่ถอดจาก DPAPI ไม่ได้ (ถูกข้าม)
    pub skipped: usize,
}

pub fn build_local(data: Value, now: u64, app: &str) -> Built {
    Built { text: json!({ "acmrBackup": 1, "kind": "local", "createdAt": now, "app": app, "data": data }).to_string(), kind: "local".into(), skipped: 0 }
}

/// แบบพกพา: ไม่ใส่รหัส = ตัดข้อมูลลับทั้งหมดออก · ใส่รหัส = ถอด DPAPI แล้วเข้ารหัสทั้งก้อนด้วยรหัสนั้น
pub fn build_portable(mut data: Value, pass: Option<&str>, now: u64, app: &str, unprotect: &dyn Fn(&str) -> Result<String, String>) -> Result<Built, BackupError> {
    match pass {
        None => {
            strip_secrets(&mut data);
            Ok(Built { text: json!({ "acmrBackup": 1, "kind": "portable-plain", "createdAt": now, "app": app, "data": data }).to_string(), kind: "portable-plain".into(), skipped: 0 })
        }
        Some(p) => {
            let skipped = map_secrets(&mut data, unprotect);
            let inner = json!({ "acmrBackup": 1, "kind": "portable", "createdAt": now, "app": app, "data": data }).to_string();
            Ok(Built { text: seal(p, inner.as_bytes(), now, app)?, kind: "portable-encrypted".into(), skipped })
        }
    }
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Prepared {
    pub kind: String,
    pub created_at: u64,
    pub app: String,
    pub needs_passphrase: bool,
    /// จำนวนรหัสผ่าน/Cookie ที่กู้ไม่ได้ (เช่น ไฟล์ local จากเครื่อง/ผู้ใช้อื่น)
    pub unreadable: usize,
    pub data: Value,
}

/// อ่านไฟล์สำรอง -> ข้อมูลที่พร้อมใส่เข้าโปรแกรม (ข้อมูลลับเป็น DPAPI ของเครื่องนี้แล้ว)
pub fn prepare(text: &str, pass: Option<&str>, unprotect: &dyn Fn(&str) -> Result<String, String>, protect: &dyn Fn(&str) -> Result<String, String>) -> Result<Prepared, BackupError> {
    if text.len() > MAX_FILE {
        return Err(err("too_big", "This file is too large to be a backup"));
    }
    let v: Value = serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|_| err("bad_file", "This is not a backup file from this app"))?;
    if v["acmrBackup"] != 1 {
        return Err(err("bad_file", "This is not a backup file from this app"));
    }
    let created_at = v["createdAt"].as_u64().unwrap_or(0);
    let app = v["app"].as_str().unwrap_or("").chars().take(30).collect::<String>();
    let kind = v["kind"].as_str().unwrap_or("").to_string();
    let mk = |kind: &str, needs: bool, unreadable: usize, data: Value| Prepared { kind: kind.into(), created_at, app: app.clone(), needs_passphrase: needs, unreadable, data };
    match kind.as_str() {
        "portable-encrypted" => {
            let Some(p) = pass.filter(|p| !p.is_empty()) else { return Ok(mk(&kind, true, 0, Value::Null)) };
            let plain = open(p, &v)?;
            let inner: Value = serde_json::from_slice(&plain).map_err(|_| err("bad_file", "This backup file is damaged"))?;
            let mut data = inner["data"].clone();
            let failed = map_secrets(&mut data, protect);
            if failed > 0 {
                return Err(err("dpapi", "Windows could not encrypt the restored passwords on this PC"));
            }
            Ok(mk(&kind, false, 0, check_data(data)?))
        }
        "portable-plain" => Ok(mk(&kind, false, 0, check_data(v["data"].clone())?)),
        "local" => {
            let mut data = v["data"].clone();
            let unreadable = map_secrets(&mut data, &|b| unprotect(b).map(|_| b.to_string()));
            Ok(mk(&kind, false, unreadable, check_data(data)?))
        }
        _ => Err(err("bad_file", "This backup file is not supported (made by a newer version?)")),
    }
}

fn check_data(data: Value) -> Result<Value, BackupError> {
    let n = data.get("accounts").and_then(Value::as_array).map(|a| a.len());
    match n {
        Some(n) if n <= 50_000 => Ok(data),
        Some(_) => Err(err("too_big", "This backup has too many accounts")),
        None => Err(err("bad_file", "This backup file has no accounts section")),
    }
}

/* ------------------------------------------------------------------ โฟลเดอร์ + ไฟล์ */

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BackupFile {
    pub name: String,
    pub path: String,
    pub size: u64,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BackupMeta {
    pub name: String,
    pub size: u64,
    pub modified_ms: u64,
    pub auto: bool,
}

pub fn valid_stamp(s: &str) -> bool {
    // 2026-12-18_09-30-00
    let b = s.as_bytes();
    b.len() == 19 && b.iter().enumerate().all(|(i, c)| match i {
        4 | 7 | 13 | 16 => *c == b'-',
        10 => *c == b'_',
        _ => c.is_ascii_digit(),
    })
}

pub fn valid_name(n: &str) -> bool {
    n.ends_with(EXT) && n.len() <= 80 && !n.starts_with('.') && n.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_' || b == b'.') && !n.contains("..")
}

pub fn write_file(dir: &Path, prefix: &str, stamp: &str, text: &str) -> Result<BackupFile, BackupError> {
    if !valid_stamp(stamp) || !matches!(prefix, "auto" | "backup" | "portable") {
        return Err(err("internal", "Bad backup name"));
    }
    fs::create_dir_all(dir).map_err(|e| err("disk", format!("Could not create the Backups folder: {e}")))?;
    let name = format!("{prefix}-{stamp}{EXT}");
    let path = crate::files::unique_path(dir, &name);
    let tmp = path.with_extension("tmp");
    fs::write(&tmp, text.as_bytes()).map_err(|e| err("disk", format!("Could not write the backup: {e}")))?;
    fs::rename(&tmp, &path).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        err("disk", format!("Could not finish the backup file: {e}"))
    })?;
    let size = fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
    Ok(BackupFile { name: path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or(name), path: path.to_string_lossy().into_owned(), size })
}

/// เก็บเฉพาะไฟล์ auto- ล่าสุด `keep` ไฟล์ (ไฟล์ที่ผู้ใช้สร้างเองไม่ถูกลบเด็ดขาด)
pub fn prune_auto(dir: &Path, keep: usize) -> usize {
    let mut autos: Vec<String> = list(dir).into_iter().filter(|m| m.auto).map(|m| m.name).collect();
    autos.sort();
    autos.reverse();
    let mut n = 0;
    for old in autos.into_iter().skip(keep.clamp(1, 200)) {
        if fs::remove_file(dir.join(&old)).is_ok() {
            n += 1;
        }
    }
    n
}

pub fn list(dir: &Path) -> Vec<BackupMeta> {
    let mut out: Vec<BackupMeta> = fs::read_dir(dir)
        .map(|rd| {
            rd.flatten()
                .filter_map(|e| {
                    let name = e.file_name().to_string_lossy().into_owned();
                    let md = e.metadata().ok()?;
                    if !md.is_file() || !valid_name(&name) {
                        return None;
                    }
                    let modified_ms = md.modified().ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok()).map(|d| d.as_millis() as u64).unwrap_or(0);
                    Some(BackupMeta { auto: name.starts_with("auto-"), name, size: md.len(), modified_ms })
                })
                .collect()
        })
        .unwrap_or_default();
    out.sort_by(|a, b| b.modified_ms.cmp(&a.modified_ms).then(b.name.cmp(&a.name)));
    out.truncate(60);
    out
}

pub fn read_named(dir: &Path, name: &str) -> Result<String, BackupError> {
    if !valid_name(name) {
        return Err(err("bad_name", "Bad backup file name"));
    }
    let p: PathBuf = dir.join(name);
    let md = fs::metadata(&p).map_err(|_| err("missing", "That backup file is no longer in the folder"))?;
    if !md.is_file() || md.len() as usize > MAX_FILE {
        return Err(err("too_big", "This file is too large to be a backup"));
    }
    fs::read_to_string(&p).map_err(|_| err("disk", "Could not read the backup file"))
}

#[cfg(windows)]
pub fn open_folder(dir: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;
    fs::create_dir_all(dir).map_err(|e| format!("Could not create the folder: {e}"))?;
    let w = |s: &std::ffi::OsStr| -> Vec<u16> { s.encode_wide().chain(std::iter::once(0)).collect() };
    let (op, file) = (w("open".as_ref()), w(dir.as_os_str()));
    let r = unsafe { ShellExecuteW(std::ptr::null_mut(), op.as_ptr(), file.as_ptr(), std::ptr::null(), std::ptr::null(), SW_SHOWNORMAL) };
    if (r as isize) > 32 { Ok(()) } else { Err("Windows would not open the folder".into()) }
}
#[cfg(not(windows))]
pub fn open_folder(_dir: &Path) -> Result<(), String> {
    Err("Opening folders works on Windows only".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    // "DPAPI" จำลอง: เติม p: ไว้หน้า / ถอด
    fn prot(s: &str) -> Result<String, String> { Ok(format!("p:{s}")) }
    fn unprot(s: &str) -> Result<String, String> { s.strip_prefix("p:").map(String::from).ok_or_else(|| "not ours".to_string()) }

    fn sample() -> Value {
        json!({
            "accounts": [
                { "id": "1", "name": "alt_one", "group": "Main", "secret": { "pw": "p:hunter2hunter2", "cookie": "p:_|WARNING-COOKIE", "recovery": "p:my recovery hint" } },
                { "id": "2", "name": "alt_two", "secret": {} },
                { "id": "3", "name": "alt_three", "secret": { "cookie": "FOREIGN-BLOB" } }
            ],
            "groups": [{ "name": "Main" }], "maps": [],
            "settings": { "webhookUrl": "https://discord.com/api/webhooks/1/SECRET", "retries": 3 }
        })
    }

    #[test]
    fn seal_and_open_round_trip_and_reject_wrong_password() {
        let s = seal("correct horse", b"hello secrets", 1000, "0.3.0").unwrap();
        let v: Value = serde_json::from_str(&s).unwrap();
        assert!(!s.contains("hello secrets"));
        assert_eq!(v["createdAt"], 1000);
        assert_eq!(open("correct horse", &v).unwrap(), b"hello secrets");
        assert_eq!(open("correct horsE", &v).unwrap_err().code, "wrong_password");
        // สุ่ม salt/nonce ทุกครั้ง
        let s2 = seal("correct horse", b"hello secrets", 1000, "0.3.0").unwrap();
        assert_ne!(s, s2);
    }

    #[test]
    fn tampering_and_hostile_settings_are_rejected() {
        let s = seal("password123", b"data", 1, "x").unwrap();
        let mut v: Value = serde_json::from_str(&s).unwrap();
        let mut ct = B64.decode(v["ct"].as_str().unwrap()).unwrap();
        ct[0] ^= 1;
        v["ct"] = B64.encode(ct).into();
        assert_eq!(open("password123", &v).unwrap_err().code, "wrong_password");
        let mut v: Value = serde_json::from_str(&s).unwrap();
        v["kdf"]["m"] = 4_000_000u64.into(); // ขอหน่วยความจำมหาศาล
        assert_eq!(open("password123", &v).unwrap_err().code, "bad_file");
        v["kdf"]["m"] = 65536u64.into();
        v["kdf"]["t"] = 1000u64.into();
        assert_eq!(open("password123", &v).unwrap_err().code, "bad_file");
        let mut v: Value = serde_json::from_str(&s).unwrap();
        v["cipher"] = "aes".into();
        assert_eq!(open("password123", &v).unwrap_err().code, "bad_file");
    }

    #[test]
    fn short_passwords_are_refused() {
        assert_eq!(seal("short", b"x", 1, "x").unwrap_err().code, "weak_pass");
        assert!(seal("ไทยไทยไทยไทย", b"x", 1, "x").is_ok()); // นับเป็นตัวอักษร ไม่ใช่ไบต์
        assert_eq!(seal(&"a".repeat(300), b"x", 1, "x").unwrap_err().code, "weak_pass");
    }

    #[test]
    fn plain_portable_has_no_secrets_and_no_webhook() {
        let b = build_portable(sample(), None, 5, "0.3.0", &unprot).unwrap();
        assert_eq!(b.kind, "portable-plain");
        assert!(!b.text.contains("WARNING-COOKIE") && !b.text.contains("hunter2") && !b.text.contains("SECRET") && !b.text.contains("FOREIGN") && !b.text.contains("recovery hint"));
        assert!(b.text.contains("alt_one") && b.text.contains("\"retries\":3"));
    }

    #[test]
    fn encrypted_portable_round_trips_secrets_onto_a_new_pc() {
        let b = build_portable(sample(), Some("my backup pass"), 7, "0.3.0", &unprot).unwrap();
        assert_eq!(b.kind, "portable-encrypted");
        assert_eq!(b.skipped, 1); // FOREIGN-BLOB ถอดไม่ได้
        for leak in ["alt_one", "WARNING-COOKIE", "hunter2", "SECRET", "recovery hint"] {
            assert!(!b.text.contains(leak), "{leak} leaked in file");
        }
        // เครื่องใหม่ใช้ DPAPI คนละกุญแจ (จำลองด้วยคำนำหน้า q:)
        let newprot = |s: &str| -> Result<String, String> { Ok(format!("q:{s}")) };
        let none = prepare(&b.text, None, &unprot, &newprot).unwrap();
        assert!(none.needs_passphrase && none.data.is_null() && none.created_at == 7);
        assert_eq!(prepare(&b.text, Some("wrong pass!"), &unprot, &newprot).unwrap_err().code, "wrong_password");
        let ok = prepare(&b.text, Some("my backup pass"), &unprot, &newprot).unwrap();
        let a = &ok.data["accounts"];
        assert_eq!(a[0]["secret"]["pw"], "q:hunter2hunter2");
        assert_eq!(a[0]["secret"]["cookie"], "q:_|WARNING-COOKIE");
        assert_eq!(a[0]["secret"]["recovery"], "q:my recovery hint");
        assert!(a[2]["secret"].as_object().unwrap().is_empty());
        assert_eq!(ok.data["settings"]["webhookUrl"], "https://discord.com/api/webhooks/1/SECRET"); // เข้ารหัสแล้ว จึงเก็บไว้ได้
    }

    #[test]
    fn local_backup_flags_secrets_this_pc_cannot_read() {
        let l = build_local(sample(), 9, "0.3.0");
        let p = prepare(&l.text, None, &unprot, &prot).unwrap();
        assert_eq!((p.kind.as_str(), p.unreadable), ("local", 1));
        assert!(p.data["accounts"][2]["secret"].as_object().unwrap().is_empty());
        assert_eq!(p.data["accounts"][0]["secret"]["cookie"], "p:_|WARNING-COOKIE");
    }

    #[test]
    fn junk_files_are_rejected_cleanly() {
        for t in ["", "not json", "[]", "{}", r#"{"acmrBackup":2}"#, r#"{"acmrBackup":1,"kind":"weird"}"#, r#"{"acmrBackup":1,"kind":"portable-plain","data":{}}"#] {
            assert_eq!(prepare(t, None, &unprot, &prot).unwrap_err().code, "bad_file", "{t}");
        }
        assert!(prepare("\u{feff}{\"acmrBackup\":1,\"kind\":\"portable-plain\",\"data\":{\"accounts\":[]}}", None, &unprot, &prot).is_ok());
    }

    fn tmp(n: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("acmr-bk-{n}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        d
    }

    #[test]
    fn files_are_written_listed_read_and_auto_ones_pruned() {
        let d = tmp("files");
        for i in 1..=5 {
            write_file(&d, "auto", &format!("2026-12-18_09-3{i}-00"), "{}").unwrap();
        }
        let mine = write_file(&d, "portable", "2026-12-18_10-00-00", "{\"x\":1}").unwrap();
        assert_eq!(write_file(&d, "portable", "2026-12-18_10-00-00", "{}").unwrap().name, "portable-2026-12-18_10-00-00-2.acmrbackup");
        assert_eq!(list(&d).len(), 7);
        assert_eq!(prune_auto(&d, 2), 3);
        let names: Vec<String> = list(&d).into_iter().map(|m| m.name).collect();
        assert!(names.contains(&mine.name) && names.contains(&"auto-2026-12-18_09-35-00.acmrbackup".to_string()) && !names.contains(&"auto-2026-12-18_09-31-00.acmrbackup".to_string()));
        assert_eq!(read_named(&d, &mine.name).unwrap(), "{\"x\":1}");
        assert!(!d.join("portable-2026-12-18_10-00-00.tmp").exists());
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn names_and_stamps_cannot_escape_the_folder() {
        let d = tmp("names");
        for bad in ["../x.acmrbackup", "a/b.acmrbackup", "a\\b.acmrbackup", "x.txt", ".hidden.acmrbackup", "a..b.acmrbackup", ""] {
            assert!(!valid_name(bad), "{bad}");
            assert_eq!(read_named(&d, bad).unwrap_err().code, "bad_name");
        }
        assert_eq!(write_file(&d, "auto", "../../evil", "x").unwrap_err().code, "internal");
        assert_eq!(write_file(&d, "evil", "2026-12-18_09-30-00", "x").unwrap_err().code, "internal");
        assert_eq!(read_named(&d, "nope.acmrbackup").unwrap_err().code, "missing");
        let _ = fs::remove_dir_all(&d);
    }
}
