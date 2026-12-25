//! คุกกี้ Roblox ถูก "หมุน" เป็นระยะ: Roblox ส่ง .ROBLOSECURITY ตัวใหม่มาใน Set-Cookie แล้วตัวเก่าจะใช้ไม่ได้ในไม่นาน
//! โมดูลนี้จำค่าใหม่ไว้ในหน่วยความจำเท่านั้น (ค่าเก่า -> ค่าใหม่) หน้าจอขอไปเข้ารหัส DPAPI บันทึกแทนของเดิม (cookie_sync)
//! ไม่เขียน cookie ลง log หรือไฟล์ และไม่ส่ง plaintext กลับไปที่หน้าจอ

use std::collections::BTreeMap;
use std::sync::Mutex;

/// cookie จริงยาวหลายร้อยตัวอักษร ค่าว่าง/สั้นมากคือคำสั่งลบคุกกี้ ไม่ใช่ค่าใหม่
const MIN_LEN: usize = 60;

static ROTATED: Mutex<BTreeMap<String, String>> = Mutex::new(BTreeMap::new());

/// ค่า .ROBLOSECURITY ตัวใหม่จากบรรทัด Set-Cookie ทั้งหมดของคำตอบ (ถ้ามี)
pub fn from_set_cookie<'a>(lines: impl IntoIterator<Item = &'a str>) -> Option<String> {
    lines.into_iter().find_map(|line| {
        let (name, value) = line.split(';').next()?.split_once('=')?;
        let value = value.trim().trim_matches('"');
        (name.trim() == ".ROBLOSECURITY" && value.len() >= MIN_LEN && crate::launch::cookie_ok(value)).then(|| value.to_string())
    })
}

/// คุกกี้ตัวล่าสุดของค่านี้ (ไม่เคยถูกหมุน = คืนค่าเดิม)
pub fn latest(cookie: &str) -> String {
    let Ok(map) = ROTATED.lock() else { return cookie.to_string() };
    let mut cur = cookie;
    for _ in 0..map.len() {
        match map.get(cur) {
            Some(next) => cur = next,
            None => break,
        }
    }
    cur.to_string()
}

/// เรียกหลังได้คำตอบของคำขอที่แนบ `sent` ไป (401 = คุกกี้ใช้ไม่ได้ ไม่ถือว่าเป็นค่าใหม่)
pub fn observe<'a>(sent: &str, status: u16, set_cookie: impl IntoIterator<Item = &'a str>) {
    if status == 401 {
        return;
    }
    let Some(new) = from_set_cookie(set_cookie) else { return };
    if new == sent {
        return;
    }
    if let Ok(mut map) = ROTATED.lock() {
        map.remove(&new); // กันวนเป็นวง ถ้า Roblox ส่งค่าเดิมกลับมา
        map.insert(sent.to_string(), new);
    }
}

pub fn observe_response(sent: &str, resp: &ureq::Response) {
    observe(sent, resp.status(), resp.all("set-cookie"));
}

/// ยังไม่มีคุกกี้ตัวไหนถูกหมุน (ใช้ข้ามการถอดรหัสทั้งชุด)
pub fn is_empty() -> bool {
    ROTATED.lock().map(|m| m.is_empty()).unwrap_or(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    // แต่ละเทสต์ใช้ค่าของตัวเอง เพราะตารางเป็นของทั้งโปรแกรมและเทสต์รันพร้อมกัน
    fn ck(tag: &str) -> String {
        format!("_|WARNING:-DO-NOT-SHARE-THIS.--x.|_{tag}{}", "A".repeat(60))
    }
    fn line(v: &str) -> String {
        format!(".ROBLOSECURITY={v}; domain=.roblox.com; expires=Fri, 01-Jan-2027 00:00:00 GMT; path=/; HttpOnly; secure")
    }

    #[test]
    fn reads_only_a_real_new_cookie() {
        let new = ck("read");
        let l = line(&new);
        assert_eq!(from_set_cookie(["other=1; path=/", l.as_str()]), Some(new.clone()));
        // ล้างคุกกี้ / สั้นผิดปกติ / ชื่ออื่น
        for bad in [".ROBLOSECURITY=; expires=Thu, 01-Jan-1970 00:00:00 GMT", ".ROBLOSECURITY=short", "GuestData=UserID=1", "x.ROBLOSECURITY=abc", ""] {
            assert_eq!(from_set_cookie([bad]), None, "{bad}");
        }
    }

    #[test]
    fn follows_a_chain_and_never_loops() {
        let (a, b, c) = (ck("chainA"), ck("chainB"), ck("chainC"));
        assert_eq!(latest(&a), a);
        observe(&a, 200, [line(&b).as_str()]);
        observe(&b, 403, [line(&c).as_str()]);
        assert_eq!(latest(&a), c);
        assert_eq!(latest(&b), c);
        assert!(!is_empty());
        // ค่าเดิมถูกส่งกลับมา: ต้องไม่วน
        observe(&c, 200, [line(&a).as_str()]);
        assert_eq!(latest(&a), a);
        assert_eq!(latest(&c), a);
    }

    #[test]
    fn a_rejected_request_does_not_replace_the_cookie() {
        let (a, b) = (ck("rejA"), ck("rejB"));
        observe(&a, 401, [line(&b).as_str()]);
        assert_eq!(latest(&a), a);
        observe(&a, 200, [line(&a).as_str()]);
        assert_eq!(latest(&a), a);
    }
}
