//! ถาม Roblox ว่า cookie นี้เป็นของบัญชีไหน (วันที่ 4)
//! ใช้ 2 อย่าง: (1) ตรวจ cookie ที่ได้จากหน้าต่างล็อกอินก่อนบันทึก (2) ปุ่ม "Check cookie" ที่ไม่ต้องเปิดเกม
//! cookie ไม่ปรากฏในข้อความ error ใดๆ

use crate::launch::{agent, cookie_ok, read_body, send, LaunchError, Resp};
use crate::session;
use serde::Serialize;

pub const USERS_API: &str = "https://users.roblox.com";

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Identity {
    pub user_id: u64,
    pub name: String,
    pub display_name: String,
}

#[derive(Debug, PartialEq)]
pub enum VerifyError {
    /// Roblox ไม่รับ cookie นี้ (หมดอายุ/ถูกเพิกถอน)
    Invalid,
    RateLimited,
    Network(String),
    Other(String),
}

impl VerifyError {
    pub fn into_api(self) -> LaunchError {
        match self {
            VerifyError::Invalid => LaunchError::new("cookie_invalid", "Roblox rejected this cookie. It has probably expired. Log in again to get a fresh one"),
            VerifyError::RateLimited => LaunchError::new("rate_limited", "Roblox says there were too many requests. Wait a minute and try again"),
            VerifyError::Network(m) => LaunchError::new("network", format!("Could not reach Roblox: {m}")),
            VerifyError::Other(m) => LaunchError::new("roblox_error", m),
        }
    }
}

fn parse_identity(body: &str) -> Result<Identity, VerifyError> {
    let v: serde_json::Value = serde_json::from_str(body).map_err(|_| VerifyError::Other("Roblox answered with something unexpected".into()))?;
    let id = v.get("id").and_then(|x| x.as_u64()).unwrap_or(0);
    let name = v.get("name").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    let display = v.get("displayName").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    if id == 0 || name.is_empty() || name.chars().count() > 40 || name.chars().any(|c| c.is_control()) {
        return Err(VerifyError::Other("Roblox did not say which account this is".into()));
    }
    let display_name = if display.is_empty() || display.chars().count() > 60 || display.chars().any(|c| c.is_control()) { name.clone() } else { display };
    Ok(Identity { user_id: id, name, display_name })
}

/// GET {base}/v1/users/authenticated
pub fn fetch_identity(base: &str, cookie: &str) -> Result<Identity, VerifyError> {
    let cookie = cookie.trim();
    if !cookie_ok(cookie) {
        return Err(VerifyError::Invalid);
    }
    let sent = session::latest(cookie);
    let req = agent()
        .get(&format!("{base}/v1/users/authenticated"))
        .set("Cookie", &format!(".ROBLOSECURITY={sent}"))
        .set("Accept", "application/json");
    let res = send(req, None);
    if let Resp::Ok(r) | Resp::Status(_, r) = &res {
        session::observe_response(&sent, r);
    }
    match res {
        Resp::Ok(r) => parse_identity(&read_body(r)),
        Resp::Status(401, _) => Err(VerifyError::Invalid),
        Resp::Status(429, _) => Err(VerifyError::RateLimited),
        Resp::Status(c, _) => Err(VerifyError::Other(format!("Roblox answered with HTTP {c}"))),
        Resp::Net(m) => Err(VerifyError::Network(m)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;
    use std::sync::{Arc, Mutex};

    const COOKIE: &str = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_SECRETSECRETSECRET0123456789";

    // เซิร์ฟเวอร์จำลองตัวเล็ก: ตอบตาม (path, header) ที่ router กำหนด
    fn serve(router: impl Fn(&str, &str) -> (u16, String) + Send + 'static) -> (String, Arc<Mutex<Vec<String>>>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}", listener.local_addr().unwrap());
        let log: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
        let log2 = log.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming() {
                let Ok(mut s) = stream else { break };
                let mut rd = BufReader::new(s.try_clone().unwrap());
                let mut head = String::new();
                loop {
                    let mut line = String::new();
                    if rd.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                        break;
                    }
                    head.push_str(&line);
                }
                log2.lock().unwrap().push(head.clone());
                let path = head.lines().next().unwrap_or("").split_whitespace().nth(1).unwrap_or("").to_string();
                let (code, text) = router(&path, &head);
                let out = format!("HTTP/1.1 {code} X\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{text}", text.len());
                let _ = s.write_all(out.as_bytes());
            }
        });
        (base, log)
    }

    #[test]
    fn identity_is_read_and_cookie_is_sent() {
        let (base, log) = serve(|p, h| {
            if p == "/v1/users/authenticated" && h.contains(".ROBLOSECURITY=_|WARNING") {
                (200, r#"{"id":12345,"name":"Alt_One","displayName":"Alt One"}"#.into())
            } else {
                (401, "{}".into())
            }
        });
        let id = fetch_identity(&base, &format!("  {COOKIE}\n")).unwrap();
        assert_eq!(id, Identity { user_id: 12345, name: "Alt_One".into(), display_name: "Alt One".into() });
        assert!(log.lock().unwrap()[0].contains("Cookie: .ROBLOSECURITY="));
    }

    #[test]
    fn rejected_cookie_is_invalid_and_never_echoed() {
        let (base, _l) = serve(|_, _| (401, r#"{"errors":[{"code":0}]}"#.into()));
        let e = fetch_identity(&base, COOKIE).unwrap_err();
        assert_eq!(e, VerifyError::Invalid);
        let api = e.into_api();
        assert_eq!(api.code, "cookie_invalid");
        assert!(!api.message.contains("SECRETSECRET"));
    }

    #[test]
    fn rate_limit_server_error_and_network() {
        let (b1, _l) = serve(|_, _| (429, "{}".into()));
        assert_eq!(fetch_identity(&b1, COOKIE).unwrap_err(), VerifyError::RateLimited);
        let (b2, _l) = serve(|_, _| (500, "{}".into()));
        assert!(matches!(fetch_identity(&b2, COOKIE).unwrap_err(), VerifyError::Other(m) if m.contains("500")));
        // พอร์ตที่ไม่มีใครฟัง
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let dead = format!("http://{}", l.local_addr().unwrap());
        drop(l);
        let e = fetch_identity(&dead, COOKIE).unwrap_err();
        assert!(matches!(&e, VerifyError::Network(_)));
        let api = e.into_api();
        assert_eq!(api.code, "network");
        assert!(!api.message.contains("SECRETSECRET"));
    }

    #[test]
    fn weird_answers_are_refused() {
        let (b, _l) = serve(|_, _| (200, "<html>nope</html>".into()));
        assert!(matches!(fetch_identity(&b, COOKIE), Err(VerifyError::Other(_))));
        let (b, _l) = serve(|_, _| (200, r#"{"id":0,"name":"x"}"#.into()));
        assert!(matches!(fetch_identity(&b, COOKIE), Err(VerifyError::Other(_))));
        let (b, _l) = serve(|_, _| (200, r#"{"id":7,"name":"bad\nname"}"#.into()));
        assert!(matches!(fetch_identity(&b, COOKIE), Err(VerifyError::Other(_))));
    }

    #[test]
    fn missing_display_name_falls_back_to_username() {
        let (b, _l) = serve(|_, _| (200, r#"{"id":9,"name":"Plain"}"#.into()));
        assert_eq!(fetch_identity(&b, COOKIE).unwrap().display_name, "Plain");
    }

    #[test]
    fn unusable_cookie_never_reaches_the_network() {
        // พอร์ตนี้ไม่มีใครฟัง ถ้าโค้ดยิงเครือข่ายจะได้ Network ไม่ใช่ Invalid
        for bad in ["", "   ", "has space inside", "semi;colon", "new\nline"] {
            assert_eq!(fetch_identity("http://127.0.0.1:9", bad).unwrap_err(), VerifyError::Invalid, "{bad:?}");
        }
    }
}
