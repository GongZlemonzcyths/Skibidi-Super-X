//! คำสั่งดึงข้อมูล Roblox แต่ละแบบ (วันที่ 9) — ทุกคำสั่งผ่าน roblox::Client (จำกัดความถี่ + แคช + สวิตช์ปิด)
//!
//! ตรวจข้อมูลที่รับจากหน้าจอทุกตัว (ตัวเลข/ชื่อ/ขนาดรูป) แล้วประกอบ URL เองฝั่งนี้
//! ผลที่คืนเป็น JSON ที่ตัดแต่งแล้ว (ฟิลด์ที่โปรแกรมใช้เท่านั้น ความยาวถูกจำกัด) + meta {cached, stale, fetchedAt}
//! ข้อมูลที่ Roblox ไม่ให้ (ต้องล็อกอิน/ส่วนตัว/endpoint ถูกปิด) = ข้อผิดพลาดชัดเจนต่อหัวข้อ ไม่ทำให้หัวข้ออื่นพัง

use crate::roblox::{Client, Fetch, Got, RbxError};
use serde_json::{json, Map, Value};

const H: u64 = 3_600_000;

pub struct Bases {
    pub users: String,
    pub thumbs: String,
    pub friends: String,
    pub groups: String,
    pub games: String,
    pub apis: String,
    pub inventory: String,
    pub acct: String,
}

impl Bases {
    pub fn live() -> Self {
        let s = |h: &str| format!("https://{h}.roblox.com");
        Bases { users: s("users"), thumbs: s("thumbnails"), friends: s("friends"), groups: s("groups"), games: s("games"), apis: s("apis"), inventory: s("inventory"), acct: s("accountinformation") }
    }
}

/* ------------------------------------------------------------------ ตรวจข้อมูลเข้า */

fn bad(m: &str) -> RbxError {
    RbxError::new("bad_input", m.to_string())
}

fn id_param(p: &Value, key: &str, what: &str) -> Result<u64, RbxError> {
    let n = match p.get(key) {
        Some(Value::Number(n)) => n.as_u64().unwrap_or(0),
        Some(Value::String(s)) if !s.is_empty() && s.len() <= 18 && s.bytes().all(|b| b.is_ascii_digit()) => s.parse().unwrap_or(0),
        _ => 0,
    };
    if n == 0 || n > 999_999_999_999_999 {
        return Err(bad(&format!("{what} must be a number")));
    }
    Ok(n)
}

pub fn valid_username(s: &str) -> bool {
    let n = s.chars().count();
    (3..=20).contains(&n)
        && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
        && !s.starts_with('_')
        && !s.ends_with('_')
        && s.matches('_').count() <= 1
}

const SIZES_USER: [&str; 11] = ["30x30", "48x48", "50x50", "60x60", "75x75", "100x100", "150x150", "180x180", "352x352", "420x420", "720x720"];
const SIZES_ASSET: [&str; 14] = ["30x30", "42x42", "50x50", "60x60", "75x75", "110x110", "140x140", "150x150", "160x100", "160x160", "420x420", "420x230", "512x512", "768x432"];
const SIZES_ICON: [&str; 6] = ["50x50", "128x128", "150x150", "256x256", "420x420", "512x512"];

fn size_param(p: &Value, allowed: &[&str], default: &str) -> Result<String, RbxError> {
    let s = p.get("size").and_then(|v| v.as_str()).unwrap_or(default);
    if allowed.contains(&s) {
        Ok(s.to_string())
    } else {
        Err(bad(&format!("This size is not supported. Use one of: {}", allowed.join(", "))))
    }
}

fn force(p: &Value) -> bool {
    p.get("force").and_then(|v| v.as_bool()).unwrap_or(false)
}

/* ------------------------------------------------------------------ ตัวช่วยอ่าน/ตัด */

fn jv(body: &str) -> Value {
    serde_json::from_str(body).unwrap_or(Value::Null)
}

fn text(v: &Value, key: &str, max: usize) -> String {
    v.get(key).and_then(|x| x.as_str()).map(|s| clean(s, max)).unwrap_or_default()
}

/// ตัดความยาว + ตัดอักขระควบคุม (เก็บขึ้นบรรทัดใหม่ไว้ในคำอธิบาย)
fn clean(s: &str, max: usize) -> String {
    s.chars().filter(|c| !c.is_control() || *c == '\n').take(max).collect()
}

fn num(v: &Value, key: &str) -> Option<u64> {
    v.get(key).and_then(|x| x.as_u64())
}

fn meta(gots: &[&Got]) -> Value {
    let cached = !gots.is_empty() && gots.iter().all(|g| g.cached);
    let stale = gots.iter().any(|g| g.stale);
    let at = gots.iter().map(|g| g.fetched_at).min().unwrap_or(0);
    json!({ "cached": cached, "stale": stale, "fetchedAt": at })
}

fn with_meta(mut v: Value, gots: &[&Got]) -> Value {
    if let Some(o) = v.as_object_mut() {
        o.insert("meta".into(), meta(gots));
    }
    v
}

fn err_json(e: &RbxError) -> Value {
    json!({ "ok": false, "code": e.code, "message": e.message, "waitSecs": e.wait_secs })
}

/* ------------------------------------------------------------------ คำสั่ง */

pub fn run(c: &Client, b: &Bases, op: &str, p: &Value, cookie: Option<&str>) -> Result<Value, RbxError> {
    match op {
        "userByName" => user_by_name(c, b, p),
        "user" => user(c, b, p),
        "avatar" => avatar(c, b, p),
        "thumb" => thumb(c, b, p),
        "counts" => counts(c, b, p, cookie),
        "badges" => badges(c, b, p),
        "inventory" => inventory(c, b, p, cookie),
        "groups" => groups(c, b, p, cookie),
        "place" => place(c, b, p),
        "universe" => universe(c, b, p),
        "group" => group(c, b, p),
        "ping" => ping(c, b),
        _ => Err(bad("Unknown request")),
    }
}

fn user_by_name(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let name = p.get("username").and_then(|v| v.as_str()).unwrap_or("").trim().to_string();
    if !valid_username(&name) {
        return Err(bad("A Roblox username has 3–20 letters, numbers or one _ (not at the start or end)"));
    }
    let mut f = Fetch::get(format!("{}/v1/usernames/users", b.users), 24 * H);
    f.method = "POST";
    f.body = Some(json!({ "usernames": [name], "excludeBannedUsers": false }).to_string());
    f.force = force(p);
    let g = c.fetch(&f)?;
    let v = jv(&g.body);
    let hit = v.get("data").and_then(|d| d.as_array()).and_then(|a| a.first()).cloned().unwrap_or(Value::Null);
    let id = num(&hit, "id").unwrap_or(0);
    if id == 0 {
        return Err(RbxError::new("not_found", "No Roblox user has this username"));
    }
    Ok(with_meta(
        json!({ "id": id, "name": text(&hit, "name", 40), "displayName": text(&hit, "displayName", 60), "hasVerifiedBadge": hit.get("hasVerifiedBadge").and_then(|x| x.as_bool()).unwrap_or(false) }),
        &[&g],
    ))
}

fn user(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let id = id_param(p, "userId", "The user ID")?;
    let mut f = Fetch::get(format!("{}/v1/users/{id}", b.users), 6 * H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let v = jv(&g.body);
    let rid = num(&v, "id").unwrap_or(0);
    if rid == 0 {
        return Err(RbxError::new("bad_response", "Roblox did not send the user's details"));
    }
    Ok(with_meta(
        json!({
            "id": rid, "name": text(&v, "name", 40), "displayName": text(&v, "displayName", 60),
            "description": text(&v, "description", 1000), "created": text(&v, "created", 40),
            "isBanned": v.get("isBanned").and_then(|x| x.as_bool()).unwrap_or(false),
            "hasVerifiedBadge": v.get("hasVerifiedBadge").and_then(|x| x.as_bool()).unwrap_or(false),
        }),
        &[&g],
    ))
}

/// ผลจาก thumbnails API -> {state, imageUrl, dataUrl?}
fn thumb_result(c: &Client, g: &Got, want_image: bool, p: &Value, extra: &mut Vec<Got>) -> Result<Value, RbxError> {
    let v = jv(&g.body);
    let hit = v.get("data").and_then(|d| d.as_array()).and_then(|a| a.first()).cloned().unwrap_or(Value::Null);
    let state = text(&hit, "state", 30);
    let url = text(&hit, "imageUrl", 300);
    let mut out = json!({ "state": if state.is_empty() { "Unknown".to_string() } else { state.clone() }, "imageUrl": url });
    if want_image && state == "Completed" && !url.is_empty() {
        let mut f = Fetch::get(url.clone(), 24 * H);
        f.image = true;
        f.force = force(p);
        let img = c.fetch(&f)?;
        out["dataUrl"] = Value::String(img.body.clone());
        extra.push(img);
    }
    Ok(out)
}

fn avatar(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let id = id_param(p, "userId", "The user ID")?;
    let kind = p.get("type").and_then(|v| v.as_str()).unwrap_or("headshot");
    let seg = match kind {
        "headshot" => "avatar-headshot",
        "avatar" => "avatar",
        "bust" => "avatar-bust",
        _ => return Err(bad("Picture type must be headshot, avatar or bust")),
    };
    let size = size_param(p, &SIZES_USER, "150x150")?;
    let mut f = Fetch::get(format!("{}/v1/users/{seg}?userIds={id}&size={size}&format=Png&isCircular=false", b.thumbs), 6 * H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let mut extra = vec![];
    let want = p.get("image").and_then(|v| v.as_bool()).unwrap_or(false);
    let out = thumb_result(c, &g, want, p, &mut extra)?;
    let mut all: Vec<&Got> = vec![&g];
    all.extend(extra.iter());
    Ok(with_meta(out, &all))
}

fn thumb(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let kind = p.get("kind").and_then(|v| v.as_str()).unwrap_or("");
    let (id, url) = match kind {
        "asset" => {
            let id = id_param(p, "id", "The asset ID")?;
            let size = size_param(p, &SIZES_ASSET, "150x150")?;
            (id, format!("{}/v1/assets?assetIds={id}&returnPolicy=PlaceHolder&size={size}&format=Png&isCircular=false", b.thumbs))
        }
        "gameIcon" => {
            let id = id_param(p, "id", "The universe ID")?;
            let size = size_param(p, &SIZES_ICON, "150x150")?;
            (id, format!("{}/v1/games/icons?universeIds={id}&returnPolicy=PlaceHolder&size={size}&format=Png&isCircular=false", b.thumbs))
        }
        "groupIcon" => {
            let id = id_param(p, "id", "The group ID")?;
            let size = size_param(p, &SIZES_ICON, "150x150")?;
            (id, format!("{}/v1/groups/icons?groupIds={id}&size={size}&format=Png&isCircular=false", b.thumbs))
        }
        _ => return Err(bad("Thumbnail type must be asset, gameIcon or groupIcon")),
    };
    let _ = id;
    let mut f = Fetch::get(url, 6 * H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let mut extra = vec![];
    let want = p.get("image").and_then(|v| v.as_bool()).unwrap_or(false);
    let out = thumb_result(c, &g, want, p, &mut extra)?;
    let mut all: Vec<&Got> = vec![&g];
    all.extend(extra.iter());
    Ok(with_meta(out, &all))
}

/// 3 ตัวเลข (เพื่อน/ผู้ติดตาม/กำลังติดตาม) แยกกัน: ตัวไหนดึงไม่ได้ก็ขึ้นข้อผิดพลาดเฉพาะตัวนั้น
fn counts(c: &Client, b: &Bases, p: &Value, cookie: Option<&str>) -> Result<Value, RbxError> {
    let id = id_param(p, "userId", "The user ID")?;
    let mut out = Map::new();
    let mut gots: Vec<Got> = vec![];
    let mut first_err: Option<RbxError> = None;
    let mut ok_n = 0;
    for (k, seg) in [("friends", "friends"), ("followers", "followers"), ("following", "followings")] {
        let mut f = Fetch::get(format!("{}/v1/users/{id}/{seg}/count", b.friends), H);
        f.cookie = cookie;
        f.force = force(p);
        match c.fetch(&f) {
            Ok(g) => {
                let v = jv(&g.body);
                match num(&v, "count") {
                    Some(n) => {
                        ok_n += 1;
                        out.insert(k.into(), json!({ "ok": true, "value": n }));
                        gots.push(g);
                    }
                    None => {
                        let e = RbxError::new("bad_response", "Roblox did not send a number");
                        out.insert(k.into(), err_json(&e));
                        first_err.get_or_insert(e);
                    }
                }
            }
            Err(e) => {
                out.insert(k.into(), err_json(&e));
                // ปิดสวิตช์/โดนจำกัด: ไม่ต้องลองตัวถัดไปให้เสียเวลา
                if matches!(e.code.as_str(), "disabled" | "rate_limited") {
                    first_err.get_or_insert(e);
                    break;
                }
                first_err.get_or_insert(e);
            }
        }
    }
    if ok_n == 0 {
        return Err(first_err.unwrap_or_else(|| RbxError::new("unavailable", "Roblox did not send the counts")));
    }
    let refs: Vec<&Got> = gots.iter().collect();
    Ok(with_meta(Value::Object(out), &refs))
}

fn badges(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let id = id_param(p, "userId", "The user ID")?;
    let mut f = Fetch::get(format!("{}/v1/users/{id}/roblox-badges", b.acct), 24 * H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let v = jv(&g.body);
    let list: Vec<Value> = v
        .as_array()
        .map(|a| a.iter().take(30).map(|x| json!({ "id": num(x, "id").unwrap_or(0), "name": text(x, "name", 60), "description": text(x, "description", 300) })).collect())
        .unwrap_or_default();
    Ok(with_meta(json!({ "badges": list }), &[&g]))
}

fn inventory(c: &Client, b: &Bases, p: &Value, cookie: Option<&str>) -> Result<Value, RbxError> {
    let id = id_param(p, "userId", "The user ID")?;
    let mut f = Fetch::get(format!("{}/v1/users/{id}/can-view-inventory", b.inventory), H);
    f.cookie = cookie;
    f.force = force(p);
    let g = c.fetch(&f)?;
    let can = jv(&g.body).get("canView").and_then(|x| x.as_bool()).unwrap_or(false);
    if !can {
        return Ok(with_meta(json!({ "canView": false }), &[&g]));
    }
    let mut f2 = Fetch::get(format!("{}/v1/users/{id}/assets/collectibles?limit=10&sortOrder=Desc", b.inventory), H);
    f2.cookie = cookie;
    f2.force = force(p);
    match c.fetch(&f2) {
        Ok(g2) => {
            let v = jv(&g2.body);
            let n = v.get("data").and_then(|d| d.as_array()).map(|a| a.len()).unwrap_or(0);
            let more = v.get("nextPageCursor").map(|x| !x.is_null()).unwrap_or(false);
            Ok(with_meta(json!({ "canView": true, "collectibles": n, "more": more }), &[&g, &g2]))
        }
        // เห็นว่าดูได้ แต่รายการ Limited ดึงไม่ได้: บอกแค่ว่าดูได้
        Err(e) => Ok(with_meta(json!({ "canView": true, "collectiblesError": err_json(&e) }), &[&g])),
    }
}

fn groups(c: &Client, b: &Bases, p: &Value, cookie: Option<&str>) -> Result<Value, RbxError> {
    let id = id_param(p, "userId", "The user ID")?;
    let mut f = Fetch::get(format!("{}/v1/users/{id}/groups/roles", b.groups), H);
    f.cookie = cookie;
    f.force = force(p);
    let g = c.fetch(&f)?;
    let v = jv(&g.body);
    let list: Vec<Value> = v
        .get("data")
        .and_then(|d| d.as_array())
        .map(|a| {
            a.iter()
                .take(50)
                .map(|x| {
                    let gr = x.get("group").cloned().unwrap_or(Value::Null);
                    let ro = x.get("role").cloned().unwrap_or(Value::Null);
                    json!({ "id": num(&gr, "id").unwrap_or(0), "name": text(&gr, "name", 80), "memberCount": num(&gr, "memberCount").unwrap_or(0), "role": text(&ro, "name", 60), "rank": num(&ro, "rank").unwrap_or(0) })
                })
                .collect()
        })
        .unwrap_or_default();
    Ok(with_meta(json!({ "groups": list }), &[&g]))
}

fn game_details(c: &Client, b: &Bases, universe: u64, p: &Value) -> Result<(Value, Got), RbxError> {
    let mut f = Fetch::get(format!("{}/v1/games?universeIds={universe}", b.games), 6 * H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let v = jv(&g.body);
    let hit = v.get("data").and_then(|d| d.as_array()).and_then(|a| a.first()).cloned().unwrap_or(Value::Null);
    if num(&hit, "id").unwrap_or(0) == 0 {
        return Err(RbxError::new("not_found", "Roblox has no experience with this universe ID"));
    }
    let cr = hit.get("creator").cloned().unwrap_or(Value::Null);
    let out = json!({
        "universeId": num(&hit, "id").unwrap_or(0), "rootPlaceId": num(&hit, "rootPlaceId").unwrap_or(0),
        "name": text(&hit, "name", 100), "description": text(&hit, "description", 600),
        "creator": { "id": num(&cr, "id").unwrap_or(0), "name": text(&cr, "name", 60), "type": text(&cr, "type", 20) },
        "playing": num(&hit, "playing").unwrap_or(0), "visits": num(&hit, "visits").unwrap_or(0), "maxPlayers": num(&hit, "maxPlayers").unwrap_or(0),
        "genre": text(&hit, "genre", 40), "created": text(&hit, "created", 40), "updated": text(&hit, "updated", 40),
    });
    Ok((out, g))
}

fn place(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let pid = id_param(p, "placeId", "The place ID")?;
    let mut f = Fetch::get(format!("{}/universes/v1/places/{pid}/universe", b.apis), 24 * H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let uid = num(&jv(&g.body), "universeId").unwrap_or(0);
    if uid == 0 {
        return Err(RbxError::new("not_found", "Roblox has no experience with this place ID"));
    }
    let (mut d, g2) = game_details(c, b, uid, p)?;
    d["placeId"] = json!(pid);
    Ok(with_meta(d, &[&g, &g2]))
}

fn universe(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let uid = id_param(p, "universeId", "The universe ID")?;
    let (d, g) = game_details(c, b, uid, p)?;
    Ok(with_meta(d, &[&g]))
}

fn group(c: &Client, b: &Bases, p: &Value) -> Result<Value, RbxError> {
    let id = id_param(p, "groupId", "The group ID")?;
    let mut f = Fetch::get(format!("{}/v1/groups/{id}", b.groups), H);
    f.force = force(p);
    let g = c.fetch(&f)?;
    let v = jv(&g.body);
    let gid = num(&v, "id").unwrap_or(0);
    if gid == 0 {
        return Err(RbxError::new("not_found", "Roblox has no group with this ID"));
    }
    let ow = v.get("owner").cloned().unwrap_or(Value::Null);
    Ok(with_meta(
        json!({
            "id": gid, "name": text(&v, "name", 80), "description": text(&v, "description", 1000), "memberCount": num(&v, "memberCount").unwrap_or(0),
            "owner": { "id": num(&ow, "userId").or_else(|| num(&ow, "id")).unwrap_or(0), "name": text(&ow, "username", 60) },
            "publicEntryAllowed": v.get("publicEntryAllowed").and_then(|x| x.as_bool()).unwrap_or(false),
            "isLocked": v.get("isLocked").and_then(|x| x.as_bool()).unwrap_or(false),
            "hasVerifiedBadge": v.get("hasVerifiedBadge").and_then(|x| x.as_bool()).unwrap_or(false),
        }),
        &[&g],
    ))
}

/// เช็กสถานะจุดหลักของ Roblox (กดเองเท่านั้น: 5 คำขอ เว้นระยะตามปกติ ไม่เข้าแคช)
fn ping(c: &Client, b: &Bases) -> Result<Value, RbxError> {
    let targets: [(&str, &str, String); 5] = [
        ("Users", "users.roblox.com", format!("{}/v1/users/1", b.users)),
        ("Thumbnails", "thumbnails.roblox.com", format!("{}/v1/users/avatar-headshot?userIds=1&size=48x48&format=Png&isCircular=false", b.thumbs)),
        ("Friends", "friends.roblox.com", format!("{}/v1/users/1/friends/count", b.friends)),
        ("Groups", "groups.roblox.com", format!("{}/v1/groups/1", b.groups)),
        ("Experiences", "apis.roblox.com", format!("{}/universes/v1/places/1818/universe", b.apis)),
    ];
    let mut rows = vec![];
    for (name, host, url) in targets {
        let mut f = Fetch::get(url, 0);
        f.force = true;
        match c.fetch(&f) {
            Ok(g) => rows.push(json!({ "name": name, "host": host, "up": true, "ok": true, "status": 200, "ms": g.ms })),
            Err(e) => {
                if matches!(e.code.as_str(), "disabled") {
                    return Err(e);
                }
                // ได้ HTTP ตอบกลับ (แม้ 404) = เซิร์ฟเวอร์ยังตอบ · ไม่มี status = เข้าไม่ถึง/รอ/จำกัด
                let up = e.status > 0 && e.status < 500;
                rows.push(json!({ "name": name, "host": host, "up": up, "ok": false, "status": e.status, "ms": e.ms, "code": e.code, "message": e.message, "waitSecs": e.wait_secs }));
                if e.code == "rate_limited" {
                    break;
                }
            }
        }
    }
    Ok(json!({ "rows": rows }))
}

/* ------------------------------------------------------------------ tests */

#[cfg(test)]
mod tests {
    use super::*;
    use crate::roblox::tests::{ok, status, Rig};
    use crate::roblox::Req;

    const COOKIE: &str = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_SECRETSECRET0123456789";

    fn rig() -> Rig {
        Rig::new(Box::new(|q: &Req| {
            let u = q.url.as_str();
            if u.ends_with("/v1/usernames/users") {
                let body = q.body.clone().unwrap_or_default();
                return if body.contains("Builderman") { ok(r#"{"data":[{"requestedUsername":"Builderman","id":156,"name":"builderman","displayName":"Builderman","hasVerifiedBadge":true}]}"#) } else { ok(r#"{"data":[]}"#) };
            }
            if u.ends_with("/v1/users/156") {
                return ok(r#"{"description":"Hi\u0007 there","created":"2006-03-08T00:00:00.000Z","isBanned":false,"hasVerifiedBadge":true,"id":156,"name":"builderman","displayName":"Builderman"}"#);
            }
            if u.contains("/v1/users/avatar-headshot?userIds=156") {
                return ok(r#"{"data":[{"targetId":156,"state":"Completed","imageUrl":"https://tr.rbxcdn.com/abc/150/150/AvatarHeadshot/Png"}]}"#);
            }
            if u.contains("/v1/users/avatar?userIds=999") {
                return ok(r#"{"data":[{"targetId":999,"state":"Pending","imageUrl":""}]}"#);
            }
            if u.starts_with("https://tr.rbxcdn.com/") {
                return Ok(crate::roblox::Http { status: 200, headers: vec![("content-type".into(), "image/png".into())], body: vec![0x89, b'P', b'N', b'G', 9] });
            }
            if u.ends_with("/v1/users/156/friends/count") { return ok(r#"{"count":12}"#); }
            if u.ends_with("/v1/users/156/followers/count") { return status(401, &[], "{}"); }
            if u.ends_with("/v1/users/156/followings/count") { return ok(r#"{"count":3}"#); }
            if u.ends_with("/v1/users/156/roblox-badges") { return ok(r#"[{"id":1,"name":"Administrator","description":"Roblox staff","imageUrl":"x"},{"id":2,"name":"Veteran"}]"#); }
            if u.ends_with("/v1/users/156/can-view-inventory") { return ok(r#"{"canView":true}"#); }
            if u.ends_with("/v1/users/7/can-view-inventory") { return ok(r#"{"canView":false}"#); }
            if u.contains("/v1/users/156/assets/collectibles") { return ok(r#"{"data":[{"assetId":1},{"assetId":2}],"nextPageCursor":"abc"}"#); }
            if u.ends_with("/v1/users/156/groups/roles") { return ok(r#"{"data":[{"group":{"id":5,"name":"Fans","memberCount":100},"role":{"name":"Member","rank":1}}]}"#); }
            if u.ends_with("/universes/v1/places/1818/universe") { return ok(r#"{"universeId":13058}"#); }
            if u.ends_with("/universes/v1/places/5/universe") { return status(404, &[], "{}"); }
            if u.ends_with("/v1/games?universeIds=13058") { return ok(r#"{"data":[{"id":13058,"rootPlaceId":1818,"name":"Classic: Crossroads","description":"d","creator":{"id":1,"name":"Roblox","type":"User"},"playing":10,"visits":99,"maxPlayers":50,"genre":"All","created":"c","updated":"u"}]}"#); }
            if u.ends_with("/v1/groups/5") { return ok(r#"{"id":5,"name":"Fans","description":"desc","owner":{"userId":156,"username":"builderman"},"memberCount":100,"publicEntryAllowed":true,"isLocked":false,"hasVerifiedBadge":false}"#); }
            if u.contains("/v1/assets?assetIds=1818") { return ok(r#"{"data":[{"targetId":1818,"state":"Completed","imageUrl":"https://tr.rbxcdn.com/asset"}]}"#); }
            status(404, &[], r#"{"errors":[]}"#)
        }))
    }

    #[test]
    fn lookups_by_name_and_id() {
        let r = rig();
        let b = Bases::live();
        let v = run(&r.c, &b, "userByName", &json!({"username":" Builderman "}), None).unwrap();
        assert_eq!((v["id"].as_u64(), v["name"].as_str(), v["hasVerifiedBadge"].as_bool()), (Some(156), Some("builderman"), Some(true)));
        assert_eq!(r.log.lock().unwrap()[0].method, "POST");
        assert_eq!(run(&r.c, &b, "userByName", &json!({"username":"Nobody_x"}), None).unwrap_err().code, "not_found");
        let u = run(&r.c, &b, "user", &json!({"userId": 156}), None).unwrap();
        assert_eq!(u["created"], "2006-03-08T00:00:00.000Z");
        assert_eq!(u["description"], "Hi there", "control characters are removed");
        assert_eq!(run(&r.c, &b, "user", &json!({"userId": "156"}), None).unwrap()["meta"]["cached"], true);
        assert_eq!(run(&r.c, &b, "user", &json!({"userId": 155}), None).unwrap_err().code, "not_found");
    }

    #[test]
    fn inputs_are_checked_before_any_request() {
        let r = rig();
        let b = Bases::live();
        for (op, p) in [
            ("user", json!({"userId": 0})), ("user", json!({"userId": -4})), ("user", json!({"userId": "12a"})), ("user", json!({"userId": "../x"})),
            ("user", json!({})), ("user", json!({"userId": 1e20})),
            ("userByName", json!({"username":"ab"})), ("userByName", json!({"username":"has space"})), ("userByName", json!({"username":"_lead"})),
            ("userByName", json!({"username":"a_b_c_d"})), ("userByName", json!({"username":"a\"b"})),
            ("avatar", json!({"userId": 1, "size": "999x999"})), ("avatar", json!({"userId": 1, "type": "evil"})),
            ("thumb", json!({"kind":"bogus","id":1})), ("thumb", json!({"kind":"asset","id":1,"size":"1x1"})),
            ("group", json!({"groupId": "abc"})), ("place", json!({"placeId": 0})), ("nonsense", json!({})),
        ] {
            let e = run(&r.c, &b, op, &p, None).unwrap_err();
            assert_eq!(e.code, "bad_input", "{op} {p}");
        }
        assert_eq!(r.calls(), 0);
        assert!(valid_username("Abc_12") && valid_username("abc") && !valid_username("ab") && !valid_username("a".repeat(21).as_str()));
    }

    #[test]
    fn avatar_gives_picture_as_data_url_only_when_asked() {
        let r = rig();
        let b = Bases::live();
        let a = run(&r.c, &b, "avatar", &json!({"userId":156}), None).unwrap();
        assert_eq!(a["state"], "Completed");
        assert!(a.get("dataUrl").is_none());
        let a2 = run(&r.c, &b, "avatar", &json!({"userId":156, "image": true}), None).unwrap();
        assert!(a2["dataUrl"].as_str().unwrap().starts_with("data:image/png;base64,"));
        assert_eq!(a2["meta"]["cached"], false);
        let a3 = run(&r.c, &b, "avatar", &json!({"userId":156, "image": true}), None).unwrap();
        assert_eq!(a3["meta"]["cached"], true);
        // รูปยังไม่เสร็จ: ไม่ดึงรูป ไม่ error
        let p = run(&r.c, &b, "avatar", &json!({"userId":999, "type":"avatar", "image": true}), None).unwrap();
        assert_eq!(p["state"], "Pending");
        assert!(p.get("dataUrl").is_none());
        let t = run(&r.c, &b, "thumb", &json!({"kind":"asset","id":1818,"size":"150x150","image":true}), None).unwrap();
        assert!(t["dataUrl"].as_str().is_some());
    }

    #[test]
    fn counts_fail_one_by_one_and_use_the_account_login() {
        let r = rig();
        let b = Bases::live();
        let c = run(&r.c, &b, "counts", &json!({"userId":156}), Some(COOKIE)).unwrap();
        assert_eq!(c["friends"], json!({"ok":true,"value":12}));
        assert_eq!(c["following"]["value"], 3);
        assert_eq!(c["followers"]["ok"], false);
        assert_eq!(c["followers"]["code"], "unauthorized");
        assert!(r.log.lock().unwrap().iter().all(|q| q.cookie.as_deref() == Some(COOKIE)));
        // ทั้งสามพัง = error ทั้งก้อน
        let e = run(&r.c, &b, "counts", &json!({"userId":157}), None).unwrap_err();
        assert_eq!(e.code, "not_found");
        // ปิดสวิตช์: หยุดทันที ไม่ยิงต่อ
        r.c.set_config(false, 30);
        let n0 = r.calls();
        assert_eq!(run(&r.c, &b, "counts", &json!({"userId":156}), None).unwrap_err().code, "disabled");
        assert_eq!(r.calls(), n0);
        let sc = serde_json::to_string(&c).unwrap();
        assert!(!sc.contains("SECRETSECRET"));
    }

    #[test]
    fn badges_inventory_groups_group_and_experiences() {
        let r = rig();
        let b = Bases::live();
        let bd = run(&r.c, &b, "badges", &json!({"userId":156}), None).unwrap();
        assert_eq!(bd["badges"].as_array().unwrap().len(), 2);
        assert_eq!(bd["badges"][0]["name"], "Administrator");
        let inv = run(&r.c, &b, "inventory", &json!({"userId":156}), None).unwrap();
        assert_eq!((inv["canView"].as_bool(), inv["collectibles"].as_u64(), inv["more"].as_bool()), (Some(true), Some(2), Some(true)));
        let hid = run(&r.c, &b, "inventory", &json!({"userId":7}), None).unwrap();
        assert_eq!(hid["canView"], false);
        assert!(hid.get("collectibles").is_none());
        let gr = run(&r.c, &b, "groups", &json!({"userId":156}), Some(COOKIE)).unwrap();
        assert_eq!(gr["groups"][0], json!({"id":5,"name":"Fans","memberCount":100,"role":"Member","rank":1}));
        let g = run(&r.c, &b, "group", &json!({"groupId":5}), None).unwrap();
        assert_eq!((g["name"].as_str(), g["owner"]["id"].as_u64(), g["publicEntryAllowed"].as_bool()), (Some("Fans"), Some(156), Some(true)));
        assert_eq!(run(&r.c, &b, "group", &json!({"groupId":6}), None).unwrap_err().code, "not_found");
        let pl = run(&r.c, &b, "place", &json!({"placeId":1818}), None).unwrap();
        assert_eq!((pl["universeId"].as_u64(), pl["rootPlaceId"].as_u64(), pl["placeId"].as_u64(), pl["name"].as_str()), (Some(13058), Some(1818), Some(1818), Some("Classic: Crossroads")));
        assert_eq!(run(&r.c, &b, "place", &json!({"placeId":5}), None).unwrap_err().code, "not_found");
        let un = run(&r.c, &b, "universe", &json!({"universeId":13058}), None).unwrap();
        assert_eq!(un["creator"]["name"], "Roblox");
        assert_eq!(un["meta"]["cached"], true, "game details reused from the place lookup");
    }

    #[test]
    fn inventory_cookie_is_only_sent_to_inventory_api() {
        let r = rig();
        let b = Bases::live();
        run(&r.c, &b, "inventory", &json!({"userId":156}), Some(COOKIE)).unwrap();
        for q in r.log.lock().unwrap().iter() {
            assert!(q.url.starts_with("https://inventory.roblox.com/"));
            assert_eq!(q.method, "GET");
        }
    }

    #[test]
    fn status_check_reports_each_service() {
        let r = Rig::new(Box::new(|q: &Req| {
            if q.url.contains("friends.roblox.com") { return status(503, &[], "x"); }
            if q.url.contains("groups.roblox.com") { return status(404, &[], "{}"); }
            ok(r#"{"data":[]}"#)
        }));
        let b = Bases::live();
        let v = run(&r.c, &b, "ping", &json!({}), None).unwrap();
        let rows = v["rows"].as_array().unwrap();
        assert_eq!(rows.len(), 5);
        let by = |n: &str| rows.iter().find(|x| x["name"] == n).unwrap().clone();
        assert_eq!(by("Users")["ok"], true);
        assert_eq!((by("Friends")["up"].as_bool(), by("Friends")["status"].as_u64()), (Some(false), Some(503)));
        assert_eq!((by("Groups")["up"].as_bool(), by("Groups")["ok"].as_bool()), (Some(true), Some(false)));
        // ปิดสวิตช์ = ไม่ ping
        r.c.set_config(false, 30);
        assert_eq!(run(&r.c, &b, "ping", &json!({}), None).unwrap_err().code, "disabled");
        // เจอ 429 หยุดทันที ไม่ยิงต่อ
        let r2 = Rig::new(Box::new(|_| status(429, &[("retry-after", "20")], "{}")));
        let v2 = run(&r2.c, &b, "ping", &json!({}), None).unwrap();
        assert_eq!(v2["rows"].as_array().unwrap().len(), 1);
        assert_eq!(r2.calls(), 1);
    }
}
