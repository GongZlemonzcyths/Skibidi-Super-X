//! บันทึกข้อผิดพลาดของโปรแกรมลงไฟล์ `errors.log` ในโฟลเดอร์ข้อมูล (วันที่ 4)
//! ไว้ให้ส่งมาแก้บั๊กทีเดียว: JS เรียก log_error เมื่อมี error ที่ไม่ได้ดักไว้, Rust บันทึก panic ให้เอง
//! ห้ามมีรหัสผ่าน/Cookie/ticket ในไฟล์นี้: ทุกบรรทัดผ่าน scrub() ก่อนเขียน

use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

pub const FILE: &str = "errors.log";
pub const ROTATED: &str = "errors.log.1";
/// เกินขนาดนี้ให้ย้ายไปเป็น errors.log.1 แล้วเริ่มไฟล์ใหม่ (เก็บรวมไม่เกิน ~1 MB)
pub const MAX_BYTES: u64 = 512 * 1024;
pub const MAX_LINE: usize = 2000;

/* ------------------------------------------------------------------ ส่วนคำนวณล้วน */

/// วันที่/เวลา UTC แบบ 2026-12-16T11:50:00Z จาก Unix ms (ไม่พึ่งไลบรารีเวลา)
pub fn iso_utc(ms: u64) -> String {
    let secs = ms / 1000;
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    // civil_from_days (Howard Hinnant)
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z", rem / 3600, (rem % 3600) / 60, rem % 60)
}

fn is_token_char(c: char) -> bool {
    c.is_ascii_alphanumeric() || matches!(c, '+' | '/' | '=' | '_' | '-' | '|' | ':' | '.')
}

/// เอาข้อมูลลับออกจากข้อความ: cookie ของ Roblox (ขึ้นต้น _|WARNING) และสตริงยาวผิดปกติ (ticket / ข้อมูลเข้ารหัส)
pub fn scrub(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let chars: Vec<char> = s.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        if is_token_char(chars[i]) {
            let start = i;
            while i < chars.len() && is_token_char(chars[i]) {
                i += 1;
            }
            let tok: String = chars[start..i].iter().collect();
            if tok.contains("_|WARNING") || tok.starts_with("WARNING:-DO-NOT-SHARE") {
                out.push_str("[cookie removed]");
            } else if tok.len() >= 100 {
                out.push_str("[long value removed]");
            } else {
                out.push_str(&tok);
            }
        } else {
            out.push(chars[i]);
            i += 1;
        }
    }
    out
}

/// 1 บรรทัดของ log: ตัดบรรทัดใหม่/ตัวควบคุม, ตัดความยาว, ลบข้อมูลลับ
pub fn format_line(ts_ms: u64, kind: &str, msg: &str) -> String {
    let kind: String = kind.chars().filter(|c| c.is_ascii_alphanumeric() || *c == '-' || *c == '_').take(16).collect();
    let flat: String = scrub(msg).chars().map(|c| if c.is_control() { ' ' } else { c }).collect();
    let mut text: String = flat.chars().take(MAX_LINE).collect();
    if flat.chars().count() > MAX_LINE {
        text.push('…');
    }
    format!("{} [{}] {}\n", iso_utc(ts_ms), if kind.is_empty() { "log".to_string() } else { kind }, text.trim())
}

/* ------------------------------------------------------------------ ไฟล์ */

fn now_ms() -> u64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

pub fn append_at(dir: &Path, ts_ms: u64, kind: &str, msg: &str) -> Result<(), String> {
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let path = dir.join(FILE);
    if fs::metadata(&path).map(|m| m.len()).unwrap_or(0) >= MAX_BYTES {
        let _ = fs::remove_file(dir.join(ROTATED));
        let _ = fs::rename(&path, dir.join(ROTATED));
    }
    let mut f = fs::OpenOptions::new().create(true).append(true).open(&path).map_err(|e| e.to_string())?;
    f.write_all(format_line(ts_ms, kind, msg).as_bytes()).map_err(|e| e.to_string())
}

pub fn append(dir: &Path, kind: &str, msg: &str) {
    let _ = append_at(dir, now_ms(), kind, msg);
}

/// ท้ายไฟล์ไม่เกิน max_bytes (ตัดให้เริ่มที่ต้นบรรทัด)
pub fn tail(dir: &Path, max_bytes: usize) -> String {
    let bytes = fs::read(dir.join(FILE)).unwrap_or_default();
    let start = bytes.len().saturating_sub(max_bytes);
    let text = String::from_utf8_lossy(&bytes[start..]).into_owned();
    if start > 0 {
        match text.find('\n') {
            Some(p) => text[p + 1..].to_string(),
            None => text,
        }
    } else {
        text
    }
}

pub fn clear(dir: &Path) {
    let _ = fs::remove_file(dir.join(FILE));
    let _ = fs::remove_file(dir.join(ROTATED));
}

/// ขนาดไฟล์ log ปัจจุบัน (ไบต์)
pub fn size(dir: &Path) -> u64 {
    fs::metadata(dir.join(FILE)).map(|m| m.len()).unwrap_or(0)
}

/// บันทึก panic ของ Rust ลง log ก่อนโปรแกรมหยุด (ยังเรียก hook เดิมต่อ)
pub fn install_panic_hook(dir: PathBuf) {
    let prev = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |info| {
        let place = info.location().map(|l| format!("{}:{}", l.file(), l.line())).unwrap_or_default();
        let payload = info.payload();
        let msg = payload.downcast_ref::<&str>().map(|s| s.to_string()).or_else(|| payload.downcast_ref::<String>().cloned()).unwrap_or_else(|| "panic".into());
        append(&dir, "panic", &format!("{msg} ({place})"));
        prev(info);
    }));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tmp(name: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("acmr-applog-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        p
    }

    #[test]
    fn iso_time_is_right() {
        assert_eq!(iso_utc(0), "1970-01-01T00:00:00Z");
        assert_eq!(iso_utc(951_782_400_000), "2000-02-29T00:00:00Z"); // ปีอธิกสุรทิน
        assert_eq!(iso_utc(1_781_569_800_000), "2026-06-16T00:30:00Z");
        assert_eq!(iso_utc(1_798_761_599_000), "2026-12-31T23:59:59Z");
        assert_eq!(iso_utc(1_798_761_600_000), "2027-01-01T00:00:00Z");
    }

    #[test]
    fn scrub_removes_cookie_and_long_tokens() {
        let cookie = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_ABCDEF0123456789ABCDEF";
        let s = scrub(&format!("fetch failed with .ROBLOSECURITY={cookie} for x"));
        assert!(!s.contains("ABCDEF"), "{s}");
        assert!(s.contains("[cookie removed]"));
        assert!(s.contains("fetch failed") && s.ends_with("for x"));
        let long = "A".repeat(150);
        assert_eq!(scrub(&format!("ticket {long} end")), "ticket [long value removed] end");
        // ข้อความปกติและไทยไม่ถูกแตะ
        assert_eq!(scrub("Launch failed: เปิดไม่สำเร็จ (code 5)"), "Launch failed: เปิดไม่สำเร็จ (code 5)");
        // base64 ของข้อมูลเข้ารหัสที่ยาว
        let blob = "AQAAANCMnd8BFdERjHoAwE/Cl+sBAAAA".repeat(8);
        assert!(!scrub(&blob).contains("AQAAANCM"));
    }

    #[test]
    fn line_is_flat_limited_and_labelled() {
        let l = format_line(0, "js", "line1\nline2\ttab");
        assert_eq!(l, "1970-01-01T00:00:00Z [js] line1 line2 tab\n");
        let huge = format_line(0, "js", &"x ".repeat(5000));
        assert!(huge.len() < MAX_LINE + 60 && huge.ends_with("…\n"));
        // ชื่อชนิดแปลกๆ ถูกกรอง
        assert!(format_line(0, "a b\n[c]", "m").contains("[abc]"));
        assert!(format_line(0, "", "m").contains("[log]"));
    }

    #[test]
    fn append_tail_rotate_clear() {
        let d = tmp("a");
        append_at(&d, 0, "js", "first").unwrap();
        append_at(&d, 1000, "js", "second").unwrap();
        let t = tail(&d, 10_000);
        assert!(t.contains("first") && t.contains("second"));
        assert_eq!(t.lines().count(), 2);
        // ตัดท้าย: เริ่มที่ต้นบรรทัดเสมอ
        let small = tail(&d, 30);
        assert!(small.starts_with("1970-01-01T00:00:01Z") || small.is_empty() || small.contains("second"), "{small:?}");
        assert!(!small.contains("first"));
        // หมุนไฟล์เมื่อเต็ม
        fs::write(d.join(FILE), vec![b'x'; MAX_BYTES as usize]).unwrap();
        append_at(&d, 0, "js", "after").unwrap();
        assert!(d.join(ROTATED).exists());
        assert_eq!(tail(&d, 10_000).lines().count(), 1);
        assert!(size(&d) < 200);
        clear(&d);
        assert!(!d.join(FILE).exists() && !d.join(ROTATED).exists());
        assert_eq!(tail(&d, 100), "");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn secrets_never_reach_the_file() {
        let d = tmp("s");
        let cookie = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_SECRETSECRET0123456789";
        append_at(&d, 0, "js", &format!("boom {cookie}")).unwrap();
        let t = fs::read_to_string(d.join(FILE)).unwrap();
        assert!(!t.contains("SECRETSECRET") && !t.contains("WARNING"), "{t}");
        let _ = fs::remove_dir_all(&d);
    }
}
