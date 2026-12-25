//! ส่งข้อความเข้าห้อง Discord ผ่าน Webhook (วันที่ 5)
//!
//! - รับเฉพาะลิงก์ https://discord.com|discordapp.com/api/webhooks/<id>/<token> (กันส่งข้อมูลไปที่อื่น)
//! - URL ของ webhook เป็นความลับ (ใครมีก็โพสต์เข้าห้องได้) จึงไม่เขียนลง log/ข้อความ error

use crate::launch::{agent, read_body, send, Resp};
use serde::Serialize;
use serde_json::json;

#[derive(Debug, Serialize, PartialEq)]
pub struct WebhookError {
    pub code: String,
    pub message: String,
}
fn err(code: &str, message: impl Into<String>) -> WebhookError {
    WebhookError { code: code.into(), message: message.into() }
}

/// ตรวจรูปแบบลิงก์ webhook ของ Discord
pub fn valid_url(u: &str) -> bool {
    let Ok(url) = url::Url::parse(u.trim()) else { return false };
    if url.scheme() != "https" || url.port().is_some() || !url.username().is_empty() || url.password().is_some() {
        return false;
    }
    let host_ok = matches!(url.host_str(), Some("discord.com" | "discordapp.com" | "ptb.discord.com" | "canary.discord.com"));
    if !host_ok {
        return false;
    }
    let segs: Vec<&str> = url.path_segments().map(|s| s.collect()).unwrap_or_default();
    segs.len() == 4
        && segs[0] == "api"
        && segs[1] == "webhooks"
        && !segs[2].is_empty()
        && segs[2].bytes().all(|b| b.is_ascii_digit())
        && !segs[3].is_empty()
        && segs[3].bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'-')
}

/// ตัดข้อความให้ไม่เกินขีดจำกัดของ Discord (นับเป็นตัวอักษร)
pub fn clip(s: &str, max: usize) -> String {
    if s.chars().count() <= max {
        s.to_string()
    } else {
        let mut o: String = s.chars().take(max.saturating_sub(1)).collect();
        o.push('…');
        o
    }
}

/// ส่ง embed หนึ่งอัน. `allow_any_host` ใช้ในเทสต์เท่านั้น
fn post(url: &str, title: &str, text: &str, color: u32, allow_any_host: bool) -> Result<(), WebhookError> {
    if !allow_any_host && !valid_url(url) {
        return Err(err("bad_url", "That is not a Discord webhook link. It looks like https://discord.com/api/webhooks/…"));
    }
    let body = json!({
        "username": "Skibidi Super X Account Manager",
        "allowed_mentions": { "parse": [] },
        "embeds": [{ "title": clip(title, 250), "description": clip(text, 3800), "color": color & 0xFFFFFF }]
    })
    .to_string();
    let req = agent().post(url.trim()).set("Content-Type", "application/json");
    match send(req, Some(&body)) {
        Resp::Ok(_) => Ok(()),
        Resp::Status(429, resp) => {
            let wait = serde_json::from_str::<serde_json::Value>(&read_body(resp)).ok().and_then(|v| v["retry_after"].as_f64()).unwrap_or(0.0);
            Err(err("rate_limited", format!("Discord says wait {:.0} seconds before sending more", wait.ceil().max(1.0))))
        }
        Resp::Status(404 | 401 | 403, _) => Err(err("gone", "Discord does not accept this webhook (deleted or wrong link). Create a new one in the channel settings")),
        Resp::Status(c, _) => Err(err("discord_error", format!("Discord answered with HTTP {c}"))),
        Resp::Net(_) => Err(err("network", "Could not reach Discord. Check the internet connection")),
    }
}

pub fn send_embed(url: &str, title: &str, text: &str, color: u32) -> Result<(), WebhookError> {
    post(url, title, text, color, false)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Read, Write};
    use std::net::TcpListener;
    use std::sync::{Arc, Mutex};

    #[test]
    fn only_real_discord_webhook_links_pass() {
        assert!(valid_url("https://discord.com/api/webhooks/123456789/abcDEF_-123"));
        assert!(valid_url("  https://discordapp.com/api/webhooks/1/x  "));
        assert!(!valid_url("http://discord.com/api/webhooks/1/x"));
        assert!(!valid_url("https://discord.com.evil.com/api/webhooks/1/x"));
        assert!(!valid_url("https://evil.com/api/webhooks/1/x"));
        assert!(!valid_url("https://discord.com/api/webhooks/abc/x"));
        assert!(!valid_url("https://discord.com/api/webhooks/1"));
        assert!(!valid_url("https://discord.com:444/api/webhooks/1/x"));
        assert!(!valid_url("https://user@discord.com/api/webhooks/1/x"));
        assert!(!valid_url("https://discord.com/api/webhooks/1/x/extra"));
        assert!(!valid_url(""));
    }

    #[test]
    fn clip_counts_characters_not_bytes() {
        assert_eq!(clip("สวัสดี", 10), "สวัสดี");
        assert_eq!(clip("สวัสดีครับ", 4), "สวั…");
        assert_eq!(clip("abc", 3), "abc");
    }

    fn serve(code: u16, text: &'static str) -> (String, Arc<Mutex<String>>) {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/api/webhooks/1/x", l.local_addr().unwrap());
        let got = Arc::new(Mutex::new(String::new()));
        let g = got.clone();
        std::thread::spawn(move || {
            if let Ok((mut s, _)) = l.accept() {
                let mut rd = BufReader::new(s.try_clone().unwrap());
                let mut head = String::new();
                let mut len = 0usize;
                loop {
                    let mut line = String::new();
                    if rd.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                        break;
                    }
                    if let Some(v) = line.to_ascii_lowercase().strip_prefix("content-length:") {
                        len = v.trim().parse().unwrap_or(0);
                    }
                    head.push_str(&line);
                }
                let mut body = vec![0u8; len];
                let _ = rd.read_exact(&mut body);
                *g.lock().unwrap() = format!("{head}\n{}", String::from_utf8_lossy(&body));
                let out = format!("HTTP/1.1 {code} X\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{text}", text.len());
                let _ = s.write_all(out.as_bytes());
            }
        });
        (url, got)
    }

    #[test]
    fn message_is_posted_as_embed_without_mentions() {
        let (url, got) = serve(204, "");
        post(&url, "Dropped", "alt_one closed @everyone", 0xFF0000, true).unwrap();
        let g = got.lock().unwrap().clone();
        assert!(g.starts_with("POST /api/webhooks/1/x"));
        assert!(g.contains("\"allowed_mentions\":{\"parse\":[]}"));
        assert!(g.contains("\"title\":\"Dropped\""));
        assert!(g.contains("16711680"));
    }

    #[test]
    fn discord_errors_become_clear_messages() {
        let (u, _) = serve(429, r#"{"retry_after":2.3}"#);
        let e = post(&u, "t", "x", 0, true).unwrap_err();
        assert_eq!(e.code, "rate_limited");
        assert!(e.message.contains("3 seconds"));
        let (u, _) = serve(404, "{}");
        assert_eq!(post(&u, "t", "x", 0, true).unwrap_err().code, "gone");
        let (u, _) = serve(500, "{}");
        assert_eq!(post(&u, "t", "x", 0, true).unwrap_err().code, "discord_error");
        assert_eq!(post("http://127.0.0.1:1/x", "t", "x", 0, true).unwrap_err().code, "network");
        assert_eq!(send_embed("https://example.com/a", "t", "x", 0).unwrap_err().code, "bad_url");
    }

    #[test]
    fn errors_never_contain_the_webhook_url() {
        let e = send_embed("https://evil.com/api/webhooks/1/SECRETTOKEN", "t", "x", 0).unwrap_err();
        assert!(!e.message.contains("SECRETTOKEN"));
    }
}
