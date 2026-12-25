//! เปิดเกม Roblox ด้วยบัญชีที่ผู้ใช้บันทึกไว้เอง
//!
//! ขั้นตอน (เหมือนที่เว็บ Roblox ทำเวลากด Play):
//!  1. ใช้ cookie ของบัญชีนั้นขอ authentication ticket จาก auth.roblox.com (ต้องผ่าน CSRF token 2 รอบ)
//!  2. ประกอบลิงก์ `roblox-player:` ที่มี ticket + ที่อยู่เกม
//!  3. ให้ Windows เปิดลิงก์นั้น (โปรแกรม Roblox Player จะรับต่อ)
//!
//! cookie ถูกถอดรหัสในโมดูลนี้เท่านั้น ไม่ส่งกลับไปที่หน้าจอ และไม่ปรากฏในข้อความ error ใดๆ

use crate::session;
use serde::Serialize;
use std::io::Read;
use std::time::Duration;

const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/* ------------------------------------------------------------------ ชนิดข้อมูล */

#[derive(Debug, Clone, PartialEq)]
pub enum Target {
    /// เกมสาธารณะ
    Place { place_id: u64 },
    /// เซิร์ฟเวอร์ส่วนตัว (ลิงก์แบบ ?privateServerLinkCode=)
    Private { place_id: u64, link_code: String },
    /// ลิงก์แชร์แบบใหม่ (roblox.com/share?code=…&type=Server) ต้องแปลงเป็น Private ก่อน
    Share { code: String },
}

#[derive(Debug, Serialize)]
pub struct LaunchError {
    pub code: String,
    pub message: String,
}
impl LaunchError {
    pub fn new(code: &str, message: impl Into<String>) -> Self {
        LaunchError { code: code.to_string(), message: message.into() }
    }
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LaunchOk {
    pub place_id: u64,
    pub private: bool,
    pub warning: Option<String>,
}

pub struct Endpoints {
    pub auth: String,
    pub web: String,
    pub apis: String,
    pub launcher: String,
}
impl Endpoints {
    pub fn live() -> Self {
        Endpoints {
            auth: "https://auth.roblox.com".into(),
            web: "https://www.roblox.com".into(),
            apis: "https://apis.roblox.com".into(),
            launcher: "https://assetgame.roblox.com".into(),
        }
    }
}

/* ------------------------------------------------------------------ แปลงที่อยู่เกม */

fn place_id(s: &str) -> Result<u64, String> {
    let n: u64 = s.parse().map_err(|_| "Place ID must be a number".to_string())?;
    if n == 0 || n > 999_999_999_999_999 {
        return Err("Place ID is not valid".into());
    }
    Ok(n)
}

fn code_ok(s: &str) -> Result<String, String> {
    if !s.is_empty() && s.len() <= 64 && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
        Ok(s.to_string())
    } else {
        Err("The private server code in this link is not valid".into())
    }
}

/// รับ Place ID (ตัวเลข) หรือลิงก์ https ของ roblox.com
pub fn parse_target(input: &str) -> Result<Target, String> {
    let s = input.trim();
    if s.is_empty() {
        return Err("No map is set".into());
    }
    if s.bytes().all(|b| b.is_ascii_digit()) {
        return Ok(Target::Place { place_id: place_id(s)? });
    }
    let with_scheme = if s.contains("://") { s.to_string() } else { format!("https://{s}") };
    let u = url::Url::parse(&with_scheme).map_err(|_| "This is not a Place ID or a Roblox link".to_string())?;
    if u.scheme() != "https" {
        return Err("Only https://…roblox.com links are accepted".into());
    }
    let host = u.host_str().unwrap_or("").to_ascii_lowercase();
    if !(host == "roblox.com" || host.ends_with(".roblox.com")) {
        return Err("Only roblox.com links are accepted".into());
    }
    let segs: Vec<String> = u
        .path_segments()
        .map(|it| it.filter(|x| !x.is_empty()).map(|x| x.to_string()).collect())
        .unwrap_or_default();
    let q = |k: &str| u.query_pairs().find(|(n, _)| n == k).map(|(_, v)| v.into_owned());

    if segs.len() >= 2 && segs[0].eq_ignore_ascii_case("games") {
        let pid = if segs[1].bytes().all(|b| b.is_ascii_digit()) {
            place_id(&segs[1])?
        } else if let Some(p) = q("placeId") {
            place_id(&p)?
        } else {
            return Err("Could not find the Place ID in this link".into());
        };
        if let Some(code) = q("privateServerLinkCode") {
            return Ok(Target::Private { place_id: pid, link_code: code_ok(&code)? });
        }
        return Ok(Target::Place { place_id: pid });
    }
    if !segs.is_empty() && segs[0].to_ascii_lowercase().starts_with("share") {
        let is_server = q("type").map(|t| t.eq_ignore_ascii_case("server")).unwrap_or(false);
        if let (Some(code), true) = (q("code"), is_server) {
            return Ok(Target::Share { code: code_ok(&code)? });
        }
        return Err("This share link is not a private server link".into());
    }
    Err("Unsupported Roblox link. Use a game page link or a private server link".into())
}

/* ------------------------------------------------------------------ ประกอบลิงก์ roblox-player */

pub fn percent_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len() * 3);
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{:02X}", b));
        }
    }
    out
}

pub fn launcher_url(ep: &Endpoints, place_id: u64, tracker: u64, private: Option<(&str, Option<&str>)>) -> String {
    match private {
        None => format!(
            "{}/game/PlaceLauncher.ashx?request=RequestGame&browserTrackerId={}&placeId={}&isPlayTogetherGame=false",
            ep.launcher, tracker, place_id
        ),
        Some((link_code, access)) => {
            let mut u = format!(
                "{}/game/PlaceLauncher.ashx?request=RequestPrivateGame&browserTrackerId={}&placeId={}&linkCode={}&isPlayTogetherGame=false",
                ep.launcher, tracker, place_id, link_code
            );
            if let Some(a) = access {
                u.push_str("&accessCode=");
                u.push_str(a);
            }
            u
        }
    }
}

pub fn build_uri(ticket: &str, launcher_url: &str, tracker: u64, now_ms: u128) -> String {
    format!(
        "roblox-player:1+launchmode:play+gameinfo:{}+launchtime:{}+placelauncherurl:{}+browsertrackerid:{}+robloxLocale:en_us+gameLocale:en_us+channel:+LaunchExp:InApp",
        ticket,
        now_ms,
        percent_encode(launcher_url),
        tracker
    )
}

fn ticket_ok(t: &str) -> bool {
    t.len() >= 16 && t.len() <= 4096 && t.bytes().all(|b| b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'=' | b'_' | b'-' | b'.'))
}

/// หา access code ของเซิร์ฟเวอร์ส่วนตัวจากหน้าเว็บเกม: Roblox.GameLauncher.joinPrivateGame(placeId, 'accessCode', 'linkCode')
pub fn find_access_code(html: &str) -> Option<String> {
    let key = "joinPrivateGame(";
    let i = html.find(key)?;
    let rest = &html[i + key.len()..];
    let q1 = rest.find(|c| c == '\'' || c == '"')?;
    if q1 > 40 {
        return None;
    }
    let after = &rest[q1 + 1..];
    let q2 = after.find(|c| c == '\'' || c == '"')?;
    let code = &after[..q2];
    if code.len() >= 8 && code.len() <= 64 && code.bytes().all(|b| b.is_ascii_hexdigit() || b == b'-') {
        Some(code.to_string())
    } else {
        None
    }
}

fn gen_tracker() -> u64 {
    use std::sync::atomic::{AtomicU64, Ordering};
    use std::time::{SystemTime, UNIX_EPOCH};
    static N: AtomicU64 = AtomicU64::new(0);
    let t = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos() as u64).unwrap_or(1);
    let mut x = t ^ N.fetch_add(1, Ordering::Relaxed).wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ ((std::process::id() as u64) << 32);
    x ^= x >> 33;
    x = x.wrapping_mul(0xff51_afd7_ed55_8ccd);
    x ^= x >> 33;
    100_000_000_000 + x % 900_000_000_000
}

/* ------------------------------------------------------------------ เครือข่าย */

pub(crate) enum Resp {
    Ok(ureq::Response),
    Status(u16, ureq::Response),
    Net(String),
}

pub(crate) fn agent() -> ureq::Agent {
    ureq::AgentBuilder::new()
        .timeout_connect(Duration::from_secs(10))
        .timeout(Duration::from_secs(25))
        .user_agent(UA)
        .redirects(5)
        .build()
}

pub(crate) fn send(req: ureq::Request, body: Option<&str>) -> Resp {
    let r = match body {
        Some(b) => req.send_string(b),
        None => req.call(),
    };
    match r {
        Ok(resp) => Resp::Ok(resp),
        Err(ureq::Error::Status(c, resp)) => Resp::Status(c, resp),
        Err(e) => Resp::Net(e.to_string()),
    }
}

fn status_error(code: u16) -> LaunchError {
    match code {
        401 => LaunchError::new("cookie_invalid", "Roblox rejected the saved cookie. It has probably expired. Add a fresh cookie for this account"),
        429 => LaunchError::new("rate_limited", "Roblox says there were too many requests. Wait a minute and try again with a longer delay"),
        403 => LaunchError::new("roblox_refused", "Roblox refused the request (403)"),
        c => LaunchError::new("roblox_error", format!("Roblox answered with HTTP {c}")),
    }
}

/// POST แบบมี CSRF: รอบแรกไม่มี token -> ได้ 403 + x-csrf-token -> ส่งซ้ำพร้อม token
/// ใช้คุกกี้ตัวล่าสุดเสมอ และจำตัวใหม่ที่ Roblox ส่งกลับมา (ดู session.rs)
fn post_csrf(ag: &ureq::Agent, url: &str, cookie: &str, referer: &str, origin: &str, body: &str) -> Result<ureq::Response, LaunchError> {
    let mut csrf = String::new();
    for attempt in 0..2 {
        let sent = session::latest(cookie);
        let mut req = ag
            .post(url)
            .set("Cookie", &format!(".ROBLOSECURITY={sent}"))
            .set("Content-Type", "application/json")
            .set("Referer", referer)
            .set("Origin", origin);
        if !csrf.is_empty() {
            req = req.set("x-csrf-token", &csrf);
        }
        let res = send(req, Some(body));
        if let Resp::Ok(r) | Resp::Status(_, r) = &res {
            session::observe_response(&sent, r);
        }
        match res {
            Resp::Ok(r) => return Ok(r),
            Resp::Status(403, r) if attempt == 0 => {
                csrf = r.header("x-csrf-token").unwrap_or("").to_string();
                if csrf.is_empty() {
                    return Err(status_error(403));
                }
            }
            Resp::Status(c, _) => return Err(status_error(c)),
            Resp::Net(m) => return Err(LaunchError::new("network", format!("Could not reach Roblox: {m}"))),
        }
    }
    Err(status_error(403))
}

pub(crate) fn read_body(resp: ureq::Response) -> String {
    let mut buf = Vec::new();
    let _ = resp.into_reader().take(2 * 1024 * 1024).read_to_end(&mut buf);
    String::from_utf8_lossy(&buf).into_owned()
}

pub(crate) fn cookie_ok(c: &str) -> bool {
    !c.is_empty() && c.len() <= 4096 && c.bytes().all(|b| b > 32 && b < 127 && b != b';' && b != b',')
}

/* ------------------------------------------------------------------ ขั้นตอนหลัก */

/// ใช้ endpoint/ตัวเปิดลิงก์ที่ส่งเข้ามา (เพื่อให้เทสต์ด้วยเซิร์ฟเวอร์จำลองได้)
pub fn launch_with(
    ep: &Endpoints,
    cookie: &str,
    target: &str,
    tracker: u64,
    now_ms: u128,
    open: &dyn Fn(&str) -> Result<(), String>,
) -> Result<LaunchOk, LaunchError> {
    let cookie = cookie.trim();
    if !cookie_ok(cookie) {
        return Err(LaunchError::new("no_cookie", "This account has no usable cookie. Add one in Edit"));
    }
    let mut t = parse_target(target).map_err(|m| LaunchError::new("bad_target", m))?;
    let ag = agent();
    let origin = ep.web.clone();

    // ลิงก์แชร์ -> เซิร์ฟเวอร์ส่วนตัว
    if let Target::Share { code } = &t {
        let body = format!("{{\"linkId\":\"{code}\",\"linkType\":\"Server\"}}");
        let resp = post_csrf(&ag, &format!("{}/sharelinks/v1/resolve-link", ep.apis), cookie, &format!("{}/", ep.web), &origin, &body)?;
        let v: serde_json::Value = serde_json::from_str(&read_body(resp)).map_err(|_| LaunchError::new("bad_response", "Roblox returned something unexpected for this share link"))?;
        let d = &v["privateServerInviteData"];
        let ok_status = d["status"].as_str().map(|s| s.eq_ignore_ascii_case("valid")).unwrap_or(false);
        let pid = d["placeId"].as_u64().unwrap_or(0);
        let lc = d["linkCode"].as_str().unwrap_or("");
        if !ok_status || pid == 0 || code_ok(lc).is_err() {
            return Err(LaunchError::new("bad_target", "This private server link is no longer valid"));
        }
        t = Target::Private { place_id: pid, link_code: lc.to_string() };
    }

    let pid = match &t {
        Target::Place { place_id } | Target::Private { place_id, .. } => *place_id,
        Target::Share { .. } => unreachable!(),
    };

    // ticket (ตรวจ cookie ไปในตัว: 401 = cookie หมดอายุ)
    let resp = post_csrf(&ag, &format!("{}/v1/authentication-ticket", ep.auth), cookie, &format!("{}/games/{}", ep.web, pid), &origin, "{}")?;
    let ticket = resp.header("rbx-authentication-ticket").unwrap_or("").to_string();
    if !ticket_ok(&ticket) {
        return Err(LaunchError::new("bad_response", "Roblox did not return a valid login ticket"));
    }

    let mut warning = None;
    let (private, url) = match &t {
        Target::Private { link_code, .. } => {
            // access code ได้จากหน้าเกมเมื่อเข้าด้วยลิงก์ส่วนตัวและล็อกอินอยู่
            let page = format!("{}/games/{}?privateServerLinkCode={}", ep.web, pid, link_code);
            let sent = session::latest(cookie);
            let access = match send(ag.get(&page).set("Cookie", &format!(".ROBLOSECURITY={sent}")), None) {
                Resp::Ok(r) => {
                    session::observe_response(&sent, &r);
                    find_access_code(&read_body(r))
                }
                _ => None,
            };
            if access.is_none() {
                warning = Some("Could not confirm access to this private server. Roblox may show an error if the link is wrong".to_string());
            }
            (true, launcher_url(ep, pid, tracker, Some((link_code, access.as_deref()))))
        }
        _ => (false, launcher_url(ep, pid, tracker, None)),
    };

    let uri = build_uri(&ticket, &url, tracker, now_ms);
    open(&uri).map_err(|m| LaunchError::new("open_failed", m))?;
    Ok(LaunchOk { place_id: pid, private, warning })
}

pub fn launch(cookie: &str, target: &str) -> Result<LaunchOk, LaunchError> {
    use std::time::{SystemTime, UNIX_EPOCH};
    let now = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
    launch_with(&Endpoints::live(), cookie, target, gen_tracker(), now, &open_uri)
}

/* ------------------------------------------------------------------ ต่ออายุการเข้าสู่ระบบ */

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Refreshed {
    /// Roblox ออกคุกกี้ตัวใหม่ให้ในรอบนี้
    pub rotated: bool,
}

/// ขอให้ Roblox ออกคุกกี้ใหม่ก่อนตัวเก่าใช้ไม่ได้ ส่งคุกกี้ไปที่ auth.roblox.com
/// (ถ้าได้ 401 จะถาม users.roblox.com ซ้ำก่อนบอกว่าหมดอายุ กันทำเครื่องหมายบัญชีผิด)
pub fn refresh_with(ep: &Endpoints, users_api: &str, cookie: &str) -> Result<Refreshed, LaunchError> {
    let cookie = cookie.trim();
    if !cookie_ok(cookie) {
        return Err(LaunchError::new("no_cookie", "This account has no usable cookie. Add one in Edit"));
    }
    let before = session::latest(cookie);
    match post_csrf(&agent(), &format!("{}/v1/session/refresh", ep.auth), cookie, &format!("{}/", ep.web), &ep.web, "{}") {
        Ok(_) => Ok(Refreshed { rotated: session::latest(cookie) != before }),
        Err(e) if e.code == "cookie_invalid" => match crate::identity::fetch_identity(users_api, cookie) {
            Ok(_) => Ok(Refreshed { rotated: false }),
            Err(crate::identity::VerifyError::Invalid) => Err(e),
            Err(other) => Err(other.into_api()),
        },
        Err(e) => Err(e),
    }
}

pub fn refresh(cookie: &str) -> Result<Refreshed, LaunchError> {
    refresh_with(&Endpoints::live(), crate::identity::USERS_API, cookie)
}

/* ------------------------------------------------------------------ ให้ Windows เปิดลิงก์ roblox-player: */

#[cfg(windows)]
pub fn open_uri(uri: &str) -> Result<(), String> {
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;
    if uri.contains('\0') || !uri.starts_with("roblox-player:") {
        return Err("Refused to open an unexpected link".into());
    }
    let op: Vec<u16> = "open\0".encode_utf16().collect();
    let file: Vec<u16> = uri.encode_utf16().chain(std::iter::once(0)).collect();
    // ShellExecuteW ไม่ผ่านเชลล์ cmd จึงไม่มีปัญหาตัวอักษร & % ในลิงก์
    let r = unsafe { ShellExecuteW(std::ptr::null_mut(), op.as_ptr(), file.as_ptr(), std::ptr::null(), std::ptr::null(), SW_SHOWNORMAL) };
    let code = r as isize;
    if code > 32 {
        Ok(())
    } else {
        Err(format!("Windows could not open the Roblox link (code {code}). Is Roblox Player installed?"))
    }
}

#[cfg(not(windows))]
pub fn open_uri(_uri: &str) -> Result<(), String> {
    Err("Launching Roblox works on Windows only".into())
}

/* ------------------------------------------------------------------ เทสต์ */

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;
    use std::sync::{Arc, Mutex};

    #[test]
    fn parse_place_ids_and_links() {
        assert_eq!(parse_target(" 2753915549 ").unwrap(), Target::Place { place_id: 2753915549 });
        assert_eq!(parse_target("https://www.roblox.com/games/2753915549/Blox-Fruits").unwrap(), Target::Place { place_id: 2753915549 });
        assert_eq!(parse_target("roblox.com/games/920587237").unwrap(), Target::Place { place_id: 920587237 });
        assert_eq!(parse_target("https://www.roblox.com/games/start?placeId=606849621").unwrap(), Target::Place { place_id: 606849621 });
        assert_eq!(
            parse_target("https://www.roblox.com/games/4924922222/Brookhaven?privateServerLinkCode=12345678901234567890123456789012").unwrap(),
            Target::Private { place_id: 4924922222, link_code: "12345678901234567890123456789012".into() }
        );
        assert_eq!(parse_target("https://www.roblox.com/share?code=abcDEF123&type=Server").unwrap(), Target::Share { code: "abcDEF123".into() });
    }

    #[test]
    fn parse_rejects_bad_input() {
        for bad in ["", "   ", "0", "abc", "http://www.roblox.com/games/1", "https://evilroblox.com/games/1", "https://roblox.com.evil.com/games/1",
            "https://www.roblox.com@evil.com/games/1", "javascript:alert(1)", "https://www.roblox.com/users/1/profile",
            "https://www.roblox.com/share?code=abc&type=Profile", "https://www.roblox.com/games/1?privateServerLinkCode=a%20b%26c",
            "9999999999999999999999"] {
            assert!(parse_target(bad).is_err(), "should reject: {bad}");
        }
    }

    #[test]
    fn uri_has_expected_shape() {
        let ep = Endpoints::live();
        let url = launcher_url(&ep, 1818, 123456789012, None);
        assert_eq!(url, "https://assetgame.roblox.com/game/PlaceLauncher.ashx?request=RequestGame&browserTrackerId=123456789012&placeId=1818&isPlayTogetherGame=false");
        let uri = build_uri("TICKET-abc_123", &url, 123456789012, 1700000000000);
        assert!(uri.starts_with("roblox-player:1+launchmode:play+gameinfo:TICKET-abc_123+launchtime:1700000000000+placelauncherurl:https%3A%2F%2Fassetgame.roblox.com%2Fgame%2FPlaceLauncher.ashx%3Frequest%3DRequestGame%26browserTrackerId%3D123456789012%26placeId%3D1818%26isPlayTogetherGame%3Dfalse+browsertrackerid:123456789012+"));
        assert!(uri.ends_with("+channel:+LaunchExp:InApp"));
        assert!(!uri.contains(' ') && !uri.contains('&'));
    }

    #[test]
    fn access_code_is_found_only_in_expected_place() {
        let html = "<script>Roblox.GameLauncher.joinPrivateGame(4924922222, 'aabbccdd-1122-3344-5566-77889900aabb', '123456')</script>";
        assert_eq!(find_access_code(html).unwrap(), "aabbccdd-1122-3344-5566-77889900aabb");
        assert!(find_access_code("nothing here").is_none());
        assert!(find_access_code("joinPrivateGame(1, 'not valid!!', 'x')").is_none());
        assert!(find_access_code("joinPrivateGame(1,                                                   'aabbccdd-1122', 'x')").is_none());
    }

    #[test]
    fn tracker_ids_are_12_digits_and_vary() {
        let a = gen_tracker();
        let b = gen_tracker();
        assert!(a >= 100_000_000_000 && a < 1_000_000_000_000);
        assert_ne!(a, b);
    }

    /* ---- เซิร์ฟเวอร์จำลอง ---- */
    type Router = Box<dyn Fn(&str, &str, &str) -> (u16, Vec<(String, String)>, String) + Send + Sync>;

    fn serve(router: Router) -> (String, Arc<Mutex<Vec<String>>>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}", listener.local_addr().unwrap());
        let log: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
        let log2 = log.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming() {
                let Ok(mut s) = stream else { break };
                let mut rd = BufReader::new(s.try_clone().unwrap());
                let mut head = String::new();
                let mut clen = 0usize;
                loop {
                    let mut line = String::new();
                    if rd.read_line(&mut line).unwrap_or(0) == 0 { break; }
                    if line == "\r\n" { break; }
                    if let Some(v) = line.to_ascii_lowercase().strip_prefix("content-length:") { clen = v.trim().parse().unwrap_or(0); }
                    head.push_str(&line);
                }
                let mut body = vec![0u8; clen];
                let _ = rd.read_exact(&mut body);
                let first = head.lines().next().unwrap_or("").to_string();
                let mut parts = first.split_whitespace();
                let (method, path) = (parts.next().unwrap_or("").to_string(), parts.next().unwrap_or("").to_string());
                log2.lock().unwrap().push(format!("{head}\n{}", String::from_utf8_lossy(&body)));
                let (code, hdrs, text) = router(&method, &path, &head);
                let mut out = format!("HTTP/1.1 {code} X\r\nConnection: close\r\nContent-Length: {}\r\n", text.len());
                for (k, v) in hdrs { out.push_str(&format!("{k}: {v}\r\n")); }
                out.push_str("\r\n");
                out.push_str(&text);
                let _ = s.write_all(out.as_bytes());
            }
        });
        (base, log)
    }

    fn ep(base: &str) -> Endpoints {
        Endpoints { auth: base.into(), web: base.into(), apis: base.into(), launcher: "https://assetgame.roblox.com".into() }
    }

    const COOKIE: &str = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_SECRETSECRETSECRET0123456789";

    fn ticket_router() -> Router {
        Box::new(|m, p, h| {
            let has_csrf = h.to_ascii_lowercase().contains("x-csrf-token: tok123");
            if m == "POST" && p == "/v1/authentication-ticket" {
                if !h.contains(".ROBLOSECURITY=_|WARNING") { return (401, vec![], "{}".into()); }
                if !has_csrf { return (403, vec![("x-csrf-token".into(), "tok123".into())], "{}".into()); }
                return (200, vec![("rbx-authentication-ticket".into(), "TICKET0123456789abcdef".into())], "".into());
            }
            (404, vec![], "".into())
        })
    }

    #[test]
    fn public_launch_does_csrf_dance_and_opens_uri() {
        let (base, log) = serve(ticket_router());
        let opened = Mutex::new(String::new());
        let open = |u: &str| { *opened.lock().unwrap() = u.to_string(); Ok(()) };
        let r = launch_with(&ep(&base), COOKIE, "https://www.roblox.com/games/1818/x", 111111111111, 1700000000000, &open).unwrap();
        assert_eq!(r, LaunchOk { place_id: 1818, private: false, warning: None });
        let uri = opened.lock().unwrap().clone();
        assert!(uri.contains("gameinfo:TICKET0123456789abcdef+"));
        assert!(uri.contains("placeId%3D1818"));
        let l = log.lock().unwrap();
        assert_eq!(l.len(), 2, "403 then 200");
        assert!(l[1].to_ascii_lowercase().contains("x-csrf-token: tok123"));
        assert!(l[0].contains("Referer:") || l[0].contains("referer:"));
    }

    #[test]
    fn expired_cookie_is_reported_and_never_echoed() {
        let (base, _) = serve(Box::new(|_, _, _| (401, vec![], "{}".into())));
        let open = |_: &str| Ok(());
        let e = launch_with(&ep(&base), COOKIE, "1818", 1, 1, &open).unwrap_err();
        assert_eq!(e.code, "cookie_invalid");
        assert!(!format!("{:?}", e).contains("SECRETSECRET"));
    }

    #[test]
    fn rate_limit_and_network_errors() {
        let (base, _) = serve(Box::new(|_, _, _| (429, vec![], "{}".into())));
        let open = |_: &str| Ok(());
        assert_eq!(launch_with(&ep(&base), COOKIE, "1818", 1, 1, &open).unwrap_err().code, "rate_limited");
        let dead = Endpoints { auth: "http://127.0.0.1:1".into(), web: "http://127.0.0.1:1".into(), apis: "http://127.0.0.1:1".into(), launcher: "x".into() };
        let e = launch_with(&dead, COOKIE, "1818", 1, 1, &open).unwrap_err();
        assert_eq!(e.code, "network");
        assert!(!e.message.contains("SECRETSECRET"));
    }

    #[test]
    fn bad_inputs_fail_before_any_network_call() {
        let (base, log) = serve(ticket_router());
        let open = |_: &str| Ok(());
        assert_eq!(launch_with(&ep(&base), "", "1818", 1, 1, &open).unwrap_err().code, "no_cookie");
        assert_eq!(launch_with(&ep(&base), "abc;def", "1818", 1, 1, &open).unwrap_err().code, "no_cookie");
        assert_eq!(launch_with(&ep(&base), "abc\r\nX: y", "1818", 1, 1, &open).unwrap_err().code, "no_cookie");
        assert_eq!(launch_with(&ep(&base), COOKIE, "nonsense", 1, 1, &open).unwrap_err().code, "bad_target");
        assert!(log.lock().unwrap().is_empty());
    }

    #[test]
    fn weird_ticket_is_refused() {
        let (base, _) = serve(Box::new(|_, _, h| {
            if h.to_ascii_lowercase().contains("x-csrf-token") { (200, vec![("rbx-authentication-ticket".into(), "bad ticket&evil".into())], "".into()) }
            else { (403, vec![("x-csrf-token".into(), "t".into())], "".into()) }
        }));
        let open = |_: &str| panic!("must not open");
        assert_eq!(launch_with(&ep(&base), COOKIE, "1818", 1, 1, &open).unwrap_err().code, "bad_response");
    }

    fn set_cookie(v: &str) -> (String, String) {
        ("Set-Cookie".into(), format!(".ROBLOSECURITY={v}; domain=.roblox.com; path=/; HttpOnly; secure"))
    }
    // เทสต์ที่หมุนคุกกี้ใช้ค่าของตัวเอง เพราะตารางค่าใหม่เป็นของทั้งโปรแกรม
    fn own_cookie(tag: &str) -> String {
        format!("_|WARNING:-DO-NOT-SHARE-THIS.--x.|_{tag}{}", "Q".repeat(60))
    }

    #[test]
    fn launch_keeps_the_new_cookie_roblox_sends_back() {
        let (old, new) = (own_cookie("launchOld"), own_cookie("launchNew"));
        let fresh = new.clone();
        let inner = ticket_router();
        let router: Router = Box::new(move |m, p, h| {
            let (code, mut hdrs, body) = inner(m, p, h);
            if code == 403 {
                hdrs.push(set_cookie(&fresh));
            }
            (code, hdrs, body)
        });
        let (base, log) = serve(router);
        let open = |_: &str| Ok(());
        launch_with(&ep(&base), &old, "1818", 1, 1, &open).unwrap();
        assert_eq!(session::latest(&old), new);
        let l = log.lock().unwrap();
        assert!(l[0].contains("launchOld"));
        assert!(l[1].contains("launchNew"), "the retry must already use the new cookie");
    }

    #[test]
    fn refresh_asks_roblox_for_a_new_cookie() {
        let (old, new) = (own_cookie("refreshOld"), own_cookie("refreshNew"));
        let fresh = new.clone();
        let (base, log) = serve(Box::new(move |m, p, h| {
            if m != "POST" || p != "/v1/session/refresh" {
                return (404, vec![], "".into());
            }
            if !h.to_ascii_lowercase().contains("x-csrf-token") {
                return (403, vec![("x-csrf-token".into(), "t".into())], "".into());
            }
            (200, vec![set_cookie(&fresh)], "{}".into())
        }));
        let r = refresh_with(&ep(&base), &base, &old).unwrap();
        assert!(r.rotated);
        assert_eq!(session::latest(&old), new);
        assert_eq!(log.lock().unwrap().len(), 2);
    }

    #[test]
    fn refresh_only_says_expired_when_roblox_confirms_it() {
        // ทั้งสองทางตอบ 401 -> หมดอายุจริง
        let dead = own_cookie("refreshDead");
        let (base, _) = serve(Box::new(|_, _, _| (401, vec![], "{}".into())));
        let e = refresh_with(&ep(&base), &base, &dead).unwrap_err();
        assert_eq!(e.code, "cookie_invalid");
        assert!(!format!("{e:?}").contains("refreshDead"));
        // refresh ตอบ 401 แต่ยังถามชื่อบัญชีได้ -> ไม่ใช่คุกกี้หมดอายุ
        let alive = own_cookie("refreshAlive");
        let (base, _) = serve(Box::new(|_, p, _| {
            if p == "/v1/users/authenticated" {
                (200, vec![], r#"{"id":1,"name":"a","displayName":"a"}"#.into())
            } else {
                (401, vec![], "{}".into())
            }
        }));
        assert_eq!(refresh_with(&ep(&base), &base, &alive).unwrap(), Refreshed { rotated: false });
    }

    #[test]
    fn private_server_link_finds_access_code() {
        let inner = ticket_router();
        let router: Router = Box::new(move |m, p, h| {
            if m == "GET" && p.starts_with("/games/4924922222?privateServerLinkCode=abc123") {
                return (200, vec![], "<script>Roblox.GameLauncher.joinPrivateGame(4924922222, 'aabbccdd-1122-3344-5566-77889900aabb', 'abc123')</script>".into());
            }
            inner(m, p, h)
        });
        let (base, _) = serve(router);
        let opened = Mutex::new(String::new());
        let open = |u: &str| { *opened.lock().unwrap() = u.to_string(); Ok(()) };
        let r = launch_with(&ep(&base), COOKIE, "https://www.roblox.com/games/4924922222/x?privateServerLinkCode=abc123", 222222222222, 1, &open).unwrap();
        assert!(r.private && r.warning.is_none());
        let uri = opened.lock().unwrap().clone();
        assert!(uri.contains("RequestPrivateGame") && uri.contains("linkCode%3Dabc123") && uri.contains("accessCode%3Daabbccdd-1122-3344-5566-77889900aabb"));
    }

    #[test]
    fn private_server_without_access_code_warns_but_continues() {
        let inner = ticket_router();
        let router: Router = Box::new(move |m, p, h| {
            if m == "GET" { return (200, vec![], "<html>login</html>".into()); }
            inner(m, p, h)
        });
        let (base, _) = serve(router);
        let open = |_: &str| Ok(());
        let r = launch_with(&ep(&base), COOKIE, "https://www.roblox.com/games/55/x?privateServerLinkCode=zzz", 1, 1, &open).unwrap();
        assert!(r.private && r.warning.is_some());
    }

    #[test]
    fn share_link_is_resolved_then_launched() {
        let inner = ticket_router();
        let router: Router = Box::new(move |m, p, h| {
            if m == "POST" && p == "/sharelinks/v1/resolve-link" {
                if !h.to_ascii_lowercase().contains("x-csrf-token: tok123") { return (403, vec![("x-csrf-token".into(), "tok123".into())], "{}".into()); }
                return (200, vec![], "{\"privateServerInviteData\":{\"status\":\"Valid\",\"placeId\":777,\"linkCode\":\"LINK777\"}}".into());
            }
            if m == "GET" { return (200, vec![], "".into()); }
            inner(m, p, h)
        });
        let (base, log) = serve(router);
        let opened = Mutex::new(String::new());
        let open = |u: &str| { *opened.lock().unwrap() = u.to_string(); Ok(()) };
        let r = launch_with(&ep(&base), COOKIE, "https://www.roblox.com/share?code=SHARE1&type=Server", 1, 1, &open).unwrap();
        assert_eq!(r.place_id, 777);
        assert!(opened.lock().unwrap().contains("linkCode%3DLINK777"));
        assert!(log.lock().unwrap()[0].contains("\"linkId\":\"SHARE1\""));
    }

    #[test]
    fn invalid_share_link_is_rejected() {
        let (base, _) = serve(Box::new(|_, _, h| {
            if h.to_ascii_lowercase().contains("x-csrf-token") { (200, vec![], "{\"privateServerInviteData\":{\"status\":\"Expired\",\"placeId\":1,\"linkCode\":\"a\"}}".into()) }
            else { (403, vec![("x-csrf-token".into(), "t".into())], "".into()) }
        }));
        let open = |_: &str| panic!("must not open");
        assert_eq!(launch_with(&ep(&base), COOKIE, "https://www.roblox.com/share?code=X&type=Server", 1, 1, &open).unwrap_err().code, "bad_target");
    }
}
