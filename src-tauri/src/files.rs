//! ตัวช่วยเขียนไฟล์ Export ลงโฟลเดอร์ Documents ของผู้ใช้ (ไม่ต้องใช้ปลั๊กอินกล่องโต้ตอบ)

use std::fs;
use std::path::{Path, PathBuf};

const RESERVED: [&str; 22] = [
    "CON", "PRN", "AUX", "NUL", "COM1", "COM2", "COM3", "COM4", "COM5", "COM6", "COM7", "COM8", "COM9",
    "LPT1", "LPT2", "LPT3", "LPT4", "LPT5", "LPT6", "LPT7", "LPT8", "LPT9",
];

/// ทำชื่อไฟล์ให้ปลอดภัยบน Windows:
/// - แทนตัวอักษรต้องห้าม (\ / : * ? " < > | และตัวควบคุม) ด้วย `_` (ตัวอักษรไทยพร้อมวรรณยุกต์/สระผสมยังอยู่ครบ)
/// - ตัดจุด/เว้นวรรคหน้า-ท้าย, กันชื่อสงวนของ Windows (CON, NUL, COM1 ...)
pub fn sanitize_file_name(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .map(|c| if c.is_control() || "\\/:*?\"<>|".contains(c) { '_' } else { c })
        .collect();
    let cleaned: String = cleaned.trim().trim_start_matches('.').chars().take(80).collect();
    let cleaned = cleaned.trim_end_matches(|c| c == '.' || c == ' ').to_string();
    if cleaned.is_empty() {
        return "export.txt".to_string();
    }
    let stem = cleaned.split('.').next().unwrap_or("").to_uppercase();
    if RESERVED.contains(&stem.as_str()) {
        return format!("_{cleaned}");
    }
    cleaned
}

/// ถ้าชื่อซ้ำ ให้ต่อท้าย -2, -3, ... (ไม่เขียนทับไฟล์เดิม)
pub fn unique_path(dir: &Path, file_name: &str) -> PathBuf {
    let candidate = dir.join(file_name);
    if !candidate.exists() {
        return candidate;
    }
    let (stem, ext) = match file_name.rfind('.') {
        Some(i) if i > 0 => (&file_name[..i], &file_name[i..]),
        _ => (file_name, ""),
    };
    for n in 2..1000 {
        let p = dir.join(format!("{stem}-{n}{ext}"));
        if !p.exists() {
            return p;
        }
    }
    candidate
}

pub fn write_export(dir: &Path, file_name: &str, content: &str) -> Result<PathBuf, String> {
    fs::create_dir_all(dir).map_err(|e| format!("สร้างโฟลเดอร์ Export ไม่ได้: {e}"))?;
    let path = unique_path(dir, &sanitize_file_name(file_name));
    fs::write(&path, content.as_bytes()).map_err(|e| format!("เขียนไฟล์ Export ไม่ได้: {e}"))?;
    Ok(path)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let ts = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let d = std::env::temp_dir().join(format!("acmr-files-{name}-{ts}"));
        fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn sanitize_blocks_paths_and_odd_chars() {
        assert_eq!(sanitize_file_name("../../etc/passwd"), "_.._etc_passwd");
        assert_eq!(sanitize_file_name("accounts 2026-12-13.csv"), "accounts 2026-12-13.csv");
        assert_eq!(sanitize_file_name("a:b*c?.json"), "a_b_c_.json");
        assert_eq!(sanitize_file_name("   "), "export.txt");
        assert_eq!(sanitize_file_name(".hidden"), "hidden");
    }

    #[test]
    fn never_overwrites_existing_file() {
        let d = temp_dir("unique");
        let a = write_export(&d, "list.csv", "one").unwrap();
        let b = write_export(&d, "list.csv", "two").unwrap();
        assert_ne!(a, b);
        assert!(b.to_string_lossy().ends_with("list-2.csv"));
        assert_eq!(fs::read_to_string(&a).unwrap(), "one");
        assert_eq!(fs::read_to_string(&b).unwrap(), "two");
    }

    #[test]
    fn thai_names_are_kept() {
        assert_eq!(sanitize_file_name("รายชื่อบัญชี.csv"), "รายชื่อบัญชี.csv");
        assert_eq!(sanitize_file_name("บัญชี ก๊อบ ๑๓-๑๒-๖๙.json"), "บัญชี ก๊อบ ๑๓-๑๒-๖๙.json");
    }

    #[test]
    fn windows_reserved_names_and_trailing_dots() {
        assert_eq!(sanitize_file_name("CON.txt"), "_CON.txt");
        assert_eq!(sanitize_file_name("nul"), "_nul");
        assert_eq!(sanitize_file_name("com1.csv"), "_com1.csv");
        assert_eq!(sanitize_file_name("report. "), "report");
        assert_eq!(sanitize_file_name("console.csv"), "console.csv");
    }

    #[test]
    fn long_names_are_cut() {
        let long = "a".repeat(300) + ".csv";
        assert!(sanitize_file_name(&long).chars().count() <= 80);
    }
}
