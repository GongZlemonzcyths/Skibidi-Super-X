//! ที่เก็บข้อมูลของโปรแกรม (data.json ใน AppData)
//!
//! เป้าหมายคือ "ลงเวอร์ชันใหม่ทับของเดิมแล้วข้อมูลไม่หาย":
//! - เขียนไฟล์แบบปลอดภัย: เขียนลงไฟล์ชั่วคราว -> สำรองของเดิมเป็น .bak -> rename ทับ
//! - ไฟล์เสีย: ย้ายไฟล์เสียเก็บไว้ แล้วกู้จาก .bak (ไม่เขียนทับของเสียทิ้ง)
//! - มีเลข schema_version และจุดสำหรับ migrate เมื่อโครงข้อมูลเปลี่ยนในเวอร์ชันหลัง
//! - ไม่ลบคีย์ที่ไม่รู้จัก (กันข้อมูลของเวอร์ชันใหม่หายเมื่อเผลอลงเวอร์ชันเก่าทับ)

use serde_json::{json, Value};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub const SCHEMA_VERSION: u64 = 1;
const FILE: &str = "data.json";
const FILE_TMP: &str = "data.json.tmp";
const FILE_BAK: &str = "data.json.bak";

// กันเขียน/อ่านไฟล์พร้อมกันหลายคำสั่ง
static LOCK: Mutex<()> = Mutex::new(());

/// โครงข้อมูลเปล่า (ค่าเริ่มต้นของ Settings อยู่ฝั่ง UI แล้วเติมให้เองตอนโหลด)
pub fn empty_store() -> Value {
    json!({
        "schema_version": SCHEMA_VERSION,
        "settings": {},
        "ui": {},
        "accounts": [],
        "groups": [],
        "maps": [],
        "logs": []
    })
}

/// อัปเกรดข้อมูลเก่าให้เป็นโครงปัจจุบัน โดยไม่ทิ้งคีย์ที่ไม่รู้จัก
pub fn migrate(mut v: Value) -> Value {
    if !v.is_object() {
        return empty_store();
    }
    let ver = v.get("schema_version").and_then(Value::as_u64).unwrap_or(0);

    // v0 -> v1: เติมคีย์หลักที่ยังไม่มี
    if ver < 1 {
        if let Some(obj) = v.as_object_mut() {
            if let Some(defaults) = empty_store().as_object() {
                for (k, d) in defaults {
                    obj.entry(k.clone()).or_insert_with(|| d.clone());
                }
            }
        }
    }

    // ตัวอย่างสำหรับอนาคต:
    // if ver < 2 { ...แปลงโครงข้อมูลจาก v1 เป็น v2... }

    // ถ้าไฟล์มาจากเวอร์ชันที่ใหม่กว่า ไม่แตะเลขเวอร์ชัน (ไม่ลดระดับข้อมูล)
    if ver <= SCHEMA_VERSION {
        v["schema_version"] = json!(SCHEMA_VERSION);
    }
    v
}

fn read_json(path: &Path) -> Option<Value> {
    let text = fs::read_to_string(path).ok()?;
    serde_json::from_str::<Value>(&text).ok()
}

fn quarantine(path: &Path) {
    let ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let dest = path.with_file_name(format!("data.corrupt-{ts}.json"));
    let _ = fs::rename(path, dest);
}

/// โหลดข้อมูล: data.json -> (ถ้าเสีย) data.json.bak -> ข้อมูลเปล่า
pub fn load(dir: &Path) -> Result<Value, String> {
    let _g = LOCK.lock().map_err(|e| e.to_string())?;
    let path: PathBuf = dir.join(FILE);
    let bak: PathBuf = dir.join(FILE_BAK);

    if path.exists() {
        if let Some(v) = read_json(&path) {
            return Ok(migrate(v));
        }
        // ไฟล์มีอยู่แต่อ่านไม่ได้ -> เก็บของเสียไว้ แล้วลองกู้จาก .bak
        quarantine(&path);
    }
    if let Some(v) = read_json(&bak) {
        return Ok(migrate(v));
    }
    Ok(empty_store())
}

/// บันทึกข้อมูลแบบปลอดภัย (เขียนไฟล์ชั่วคราว -> สำรอง -> rename ทับ)
pub fn save(dir: &Path, value: &Value) -> Result<(), String> {
    let _g = LOCK.lock().map_err(|e| e.to_string())?;
    fs::create_dir_all(dir).map_err(|e| format!("สร้างโฟลเดอร์ข้อมูลไม่ได้: {e}"))?;

    let path = dir.join(FILE);
    let tmp = dir.join(FILE_TMP);
    let bak = dir.join(FILE_BAK);

    let text = serde_json::to_string_pretty(value).map_err(|e| e.to_string())?;
    {
        let mut f = fs::File::create(&tmp).map_err(|e| format!("เขียนไฟล์ชั่วคราวไม่ได้: {e}"))?;
        f.write_all(text.as_bytes()).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
    }
    if path.exists() {
        let _ = fs::copy(&path, &bak);
    }
    fs::rename(&tmp, &path).map_err(|e| format!("บันทึกข้อมูลไม่สำเร็จ: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let d = std::env::temp_dir().join(format!("acmr-test-{name}-{ts}"));
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn missing_file_gives_empty_store() {
        let d = temp_dir("missing");
        let v = load(&d).unwrap();
        assert_eq!(v["schema_version"], json!(SCHEMA_VERSION));
        assert!(v["accounts"].as_array().unwrap().is_empty());
    }

    #[test]
    fn save_then_load_roundtrip() {
        let d = temp_dir("roundtrip");
        let mut v = empty_store();
        v["settings"]["rejoinDelay"] = json!(15);
        save(&d, &v).unwrap();
        let back = load(&d).unwrap();
        assert_eq!(back["settings"]["rejoinDelay"], json!(15));
    }

    #[test]
    fn old_data_without_version_is_upgraded_and_keeps_user_values() {
        let d = temp_dir("v0");
        fs::write(
            d.join(FILE),
            r#"{"settings":{"theme":"Dark"},"customKey":"keep me"}"#,
        )
        .unwrap();
        let v = load(&d).unwrap();
        assert_eq!(v["schema_version"], json!(SCHEMA_VERSION));
        assert_eq!(v["settings"]["theme"], json!("Dark"));
        assert_eq!(v["customKey"], json!("keep me"));
        assert!(v["accounts"].is_array());
    }

    #[test]
    fn newer_schema_is_not_downgraded() {
        let v = migrate(json!({"schema_version": 99, "accounts": [], "x": 1}));
        assert_eq!(v["schema_version"], json!(99));
        assert_eq!(v["x"], json!(1));
    }

    #[test]
    fn corrupt_file_is_quarantined_and_backup_is_used() {
        let d = temp_dir("corrupt");
        let mut v = empty_store();
        v["settings"]["marker"] = json!("from-first-save");
        save(&d, &v).unwrap();
        v["settings"]["marker"] = json!("from-second-save");
        save(&d, &v).unwrap(); // รอบนี้ .bak = ข้อมูลจากรอบแรก

        fs::write(d.join(FILE), "{ this is not json").unwrap();
        let back = load(&d).unwrap();
        assert_eq!(back["settings"]["marker"], json!("from-first-save"));

        // ไฟล์เสียต้องถูกเก็บไว้ ไม่ถูกลบทิ้ง
        let kept = fs::read_dir(&d)
            .unwrap()
            .filter_map(Result::ok)
            .any(|e| e.file_name().to_string_lossy().starts_with("data.corrupt-"));
        assert!(kept);
    }

    #[test]
    fn garbage_everywhere_falls_back_to_empty() {
        let d = temp_dir("garbage");
        fs::write(d.join(FILE), "nope").unwrap();
        fs::write(d.join(FILE_BAK), "nope").unwrap();
        let v = load(&d).unwrap();
        assert_eq!(v["schema_version"], json!(SCHEMA_VERSION));
    }
}
