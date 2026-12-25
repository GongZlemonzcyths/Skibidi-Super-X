//! ชั้นข้อมูล Roblox (วันที่ 9) — ทางเดียวที่โปรแกรมใช้ "ดึงข้อมูล" จาก Roblox
//!
//! กติกาที่บังคับในโมดูลนี้ (ไม่ต้องไปเชื่อว่าหน้าจอทำถูก):
//!  - สวิตช์ปิดทั้งหมด: ปิดแล้วไม่มีคำขอออกเลย (แม้แต่คำขอที่มีแคช ก็ตอบ "disabled")
//!  - จำกัดความถี่: เว้นอย่างน้อย 350 ms ระหว่างคำขอ + เพดานต่อนาที (ตั้งได้ 5–120) นับเฉพาะคำขอที่ออกเครือข่ายจริง
//!  - เจอ 429: หยุดยิงทั้งหมดตาม Retry-After (ไม่มีก็ 30 → 60 → 120 … สูงสุด 15 นาที) ระหว่างพักตอบจากแคชได้อย่างเดียว
//!  - แคช: ผลสำเร็จเก็บตามอายุ (หน่วยความจำ + ไฟล์ roblox-cache.json) ผลของบัญชีไหนแยกตามบัญชีนั้น
//!    ถ้า Roblox ล่ม/จำกัด จะตอบข้อมูลเก่า (ไม่เกิน 7 วัน) พร้อมธง stale แทนที่จะพัง
//!  - ปลายทางเฉพาะ *.roblox.com ที่รู้จักผ่าน https (รูปจาก *.rbxcdn.com) ไม่ตาม redirect
//!  - Cookie ส่งได้เฉพาะ GET ไปโฮสต์ API ของ Roblox ที่รู้จัก ไม่ส่งไป CDN ไม่เก็บในแคช/ประวัติ/ข้อความ error
//!  - ประวัติคำขอ (150 รายการล่าสุด) ไม่มี cookie · เก็บเนื้อ response 30 รายการล่าสุดในหน่วยความจำเท่านั้น (ไม่เขียนลงไฟล์)

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, VecDeque};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

pub const GAP_MS: u64 = 350;
pub const HIST_MAX: usize = 150;
pub const BODY_KEEP: usize = 30;
pub const BODY_CAP: usize = 64 * 1024;
pub const CACHE_MAX_ENTRIES: usize = 300;
pub const CACHE_MAX_BYTES: usize = 6 * 1024 * 1024;
pub const STALE_MAX_MS: u64 = 7 * 24 * 3600 * 1000;
pub const IMG_MAX: usize = 200 * 1024;
pub const JSON_MAX: usize = 2 * 1024 * 1024;
const CACHE_FILE: &str = "roblox-cache.json";
const PERSIST_EVERY_MS: u64 = 5000;
const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/* ------------------------------------------------------------------ ข้อผิดพลาด */

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct RbxError {
    pub code: String,
    pub message: String,
    pub wait_secs: u64,
    pub status: u16,
    pub ms: u64,
}

impl RbxError {
    pub fn new(code: &str, message: impl Into<String>) -> Self {
        RbxError { code: code.into(), message: message.into(), wait_secs: 0, status: 0, ms: 0 }
    }
    fn wait(code: &str, message: impl Into<String>, secs: u64) -> Self {
        RbxError { wait_secs: secs, ..RbxError::new(code, message) }
    }
    fn status(mut self, s: u16) -> Self {
        self.status = s;
        self
    }
    /// ข้อผิดพลาดที่ "ลองใหม่ทีหลังได้/ฝั่งเขาล่ม" -> ใช้ข้อมูลเก่าแทนได้
    fn soft(&self) -> bool {
        matches!(self.code.as_str(), "rate_limited" | "network" | "server")
    }
}

pub fn status_error(code: u16) -> RbxError {
    let e = match code {
        400 => RbxError::new("bad_request", "Roblox did not accept this request (400)"),
        401 => RbxError::new("unauthorized", "Roblox wants a signed-in account for this. The saved login is missing or has expired"),
        403 => RbxError::new("forbidden", "Roblox refused this request (403). The data may be private or need a signed-in account"),
        404 => RbxError::new("not_found", "Roblox says this does not exist (404)"),
        410 => RbxError::new("unavailable", "Roblox has removed this endpoint (410)"),
        500..=599 => RbxError::new("server", format!("Roblox had a problem on its side (HTTP {code})")),
        300..=399 => RbxError::new("unavailable", format!("Roblox moved this endpoint (HTTP {code})")),
        _ => RbxError::new("unavailable", format!("Roblox answered with HTTP {code}")),
    };
    e.status(code)
}

/* ------------------------------------------------------------------ เครือข่าย (สลับเป็นตัวจำลองตอนเทสต์ได้) */

#[derive(Debug, Clone)]
pub struct Req {
    pub method: &'static str,
    pub url: String,
    pub body: Option<String>,
    pub cookie: Option<String>,
    pub csrf: Option<String>,
    pub image: bool,
}

#[derive(Debug, Clone)]
pub struct Http {
    pub status: u16,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl Http {
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.iter().find(|(k, _)| k.eq_ignore_ascii_case(name)).map(|(_, v)| v.as_str())
    }
}

pub trait Transport: Send + Sync {
    fn send(&self, r: &Req) -> Result<Http, String>;
}

pub struct UreqTransport;

const KEEP_HEADERS: [&str; 6] = ["retry-after", "content-type", "x-csrf-token", "x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset"];

impl Transport for UreqTransport {
    fn send(&self, r: &Req) -> Result<Http, String> {
        // ไม่ตาม redirect: cookie จะไม่หลุดไปโฮสต์อื่นไม่ว่ากรณีใด
        let ag = ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_secs(10))
            .timeout(Duration::from_secs(20))
            .user_agent(UA)
            .redirects(0)
            .build();
        let mut rq = if r.method == "POST" { ag.post(&r.url) } else { ag.get(&r.url) };
        rq = rq.set("Accept", if r.image { "image/png,image/jpeg" } else { "application/json" });
        let sent = r.cookie.as_deref().map(crate::session::latest);
        if let Some(c) = &sent {
            rq = rq.set("Cookie", &format!(".ROBLOSECURITY={c}"));
        }
        if let Some(t) = &r.csrf {
            rq = rq.set("x-csrf-token", t);
        }
        let res = match &r.body {
            Some(b) => rq.set("Content-Type", "application/json").send_string(b),
            None => rq.call(),
        };
        let resp = match res {
            Ok(x) => x,
            Err(ureq::Error::Status(_, x)) => x,
            Err(e) => return Err(net_msg(&e.to_string())),
        };
        let status = resp.status();
        if let Some(c) = &sent {
            crate::session::observe_response(c, &resp);
        }
        let headers: Vec<(String, String)> = KEEP_HEADERS
            .iter()
            .filter_map(|n| resp.header(n).map(|v| (n.to_string(), v.chars().take(200).collect())))
            .collect();
        let cap = if r.image { IMG_MAX + 1 } else { JSON_MAX };
        let mut body = Vec::new();
        let _ = resp.into_reader().take(cap as u64).read_to_end(&mut body);
        Ok(Http { status, headers, body })
    }
}

/// ข้อความ error ของเครือข่ายสั้นลงและไม่ยาวเกินไป
fn net_msg(s: &str) -> String {
    s.chars().take(160).collect()
}

/* ------------------------------------------------------------------ ตรวจปลายทาง */

pub fn api_host_ok(host: &str) -> bool {
    matches!(
        host,
        "users.roblox.com"
            | "thumbnails.roblox.com"
            | "friends.roblox.com"
            | "groups.roblox.com"
            | "games.roblox.com"
            | "apis.roblox.com"
            | "inventory.roblox.com"
            | "accountinformation.roblox.com"
            | "badges.roblox.com"
    )
}

pub fn image_host_ok(host: &str) -> bool {
    host == "rbxcdn.com" || host.ends_with(".rbxcdn.com")
}

/// ตรวจ URL ก่อนยิง: https เท่านั้น, ไม่มีชื่อผู้ใช้/พอร์ต, โฮสต์อยู่ในรายการที่รู้จัก
pub fn check_url(raw: &str, image: bool) -> Result<url::Url, RbxError> {
    let bad = |m: &str| RbxError::new("bad_request", m.to_string());
    let u = url::Url::parse(raw).map_err(|_| bad("This address is not valid"))?;
    if u.scheme() != "https" || !u.username().is_empty() || u.password().is_some() || u.port().is_some() {
        return Err(bad("Only plain https://…roblox.com addresses are allowed"));
    }
    let host = u.host_str().unwrap_or("").to_ascii_lowercase();
    let ok = if image { image_host_ok(&host) } else { api_host_ok(&host) };
    if !ok {
        return Err(bad("This address is not a Roblox address this app talks to"));
    }
    Ok(u)
}

/* ------------------------------------------------------------------ สถานะ / แคช / ประวัติ */

#[derive(Debug, Clone)]
pub struct Config {
    pub enabled: bool,
    pub per_minute: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct CacheEntry {
    t: u64,
    body: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Hist {
    pub id: u64,
    pub t: u64,
    pub method: String,
    pub url: String,
    pub scope: String,
    pub status: u16,
    pub ms: u64,
    pub cached: bool,
    pub err: String,
    pub headers: Vec<(String, String)>,
}

#[derive(Default)]
struct State {
    recent: VecDeque<u64>,
    last_req: u64,
    backoff_until: u64,
    backoff_step: u32,
    total: u64,
    total_429: u64,
    total_err: u64,
    last_429: u64,
    hist: VecDeque<Hist>,
    bodies: VecDeque<(u64, String)>,
    next_id: u64,
    cache: HashMap<String, CacheEntry>,
    dirty: bool,
    last_persist: u64,
}

pub struct Client {
    cfg: Mutex<Config>,
    st: Mutex<State>,
    tp: Box<dyn Transport>,
    clock: Box<dyn Fn() -> u64 + Send + Sync>,
    sleep: Box<dyn Fn(u64) + Send + Sync>,
    relaxed: bool,
    dir: Mutex<Option<PathBuf>>,
}

pub struct Fetch<'a> {
    pub method: &'static str,
    pub url: String,
    pub body: Option<String>,
    pub cookie: Option<&'a str>,
    pub ttl_ms: u64,
    pub force: bool,
    pub image: bool,
}

impl<'a> Fetch<'a> {
    pub fn get(url: String, ttl_ms: u64) -> Self {
        Fetch { method: "GET", url, body: None, cookie: None, ttl_ms, force: false, image: false }
    }
}

#[derive(Debug, Clone)]
pub struct Got {
    pub body: String,
    pub cached: bool,
    pub stale: bool,
    pub fetched_at: u64,
    pub ms: u64,
}

fn now_real() -> u64 {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

/// คีย์ของบัญชี (hash สั้นๆ ของ cookie) ไว้แยกแคชต่อบัญชี — ไม่ใช่ตัว cookie และย้อนกลับไม่ได้
pub fn scope_for(cookie: Option<&str>) -> String {
    match cookie {
        None => "pub".to_string(),
        Some(c) => {
            let h = Sha256::digest(c.as_bytes());
            let mut s = String::from("a");
            for b in &h[..6] {
                s.push_str(&format!("{b:02x}"));
            }
            s
        }
    }
}

impl Client {
    pub fn new(
        tp: Box<dyn Transport>,
        clock: Box<dyn Fn() -> u64 + Send + Sync>,
        sleep: Box<dyn Fn(u64) + Send + Sync>,
        relaxed: bool,
    ) -> Self {
        Client {
            cfg: Mutex::new(Config { enabled: true, per_minute: 30 }),
            st: Mutex::new(State::default()),
            tp,
            clock,
            sleep,
            relaxed,
            dir: Mutex::new(None),
        }
    }

    pub fn live() -> Self {
        Client::new(Box::new(UreqTransport), Box::new(now_real), Box::new(|ms| std::thread::sleep(Duration::from_millis(ms))), false)
    }

    pub fn set_config(&self, enabled: bool, per_minute: u32) {
        let mut c = self.cfg.lock().unwrap();
        c.enabled = enabled;
        c.per_minute = per_minute.clamp(5, 120);
    }

    pub fn enabled(&self) -> bool {
        self.cfg.lock().unwrap().enabled
    }

    fn now(&self) -> u64 {
        (self.clock)()
    }

    /* ---------------- ดึงข้อมูล 1 คำขอ ---------------- */

    pub fn fetch(&self, f: &Fetch) -> Result<Got, RbxError> {
        let url = if self.relaxed {
            url::Url::parse(&f.url).map_err(|_| RbxError::new("bad_request", "This address is not valid"))?
        } else {
            check_url(&f.url, f.image)?
        };
        if f.cookie.is_some() && (f.image || f.method != "GET" || (!self.relaxed && !api_host_ok(url.host_str().unwrap_or("")))) {
            return Err(RbxError::new("bad_request", "A saved login is only sent to Roblox API addresses, with GET"));
        }
        let scope = scope_for(f.cookie);
        let key = format!("{}|{}|{}|{}", scope, f.method, f.url, f.body.as_deref().unwrap_or(""));
        let cfg = self.cfg.lock().unwrap().clone();
        let now0 = self.now();
        let mut st = self.st.lock().unwrap();
        if !cfg.enabled {
            return Err(RbxError::new("disabled", "Getting data from Roblox is turned off in Settings → Roblox data and privacy"));
        }
        if !f.force && f.ttl_ms > 0 {
            if let Some(e) = st.cache.get(&key) {
                if now0.saturating_sub(e.t) < f.ttl_ms {
                    let got = Got { body: e.body.clone(), cached: true, stale: false, fetched_at: e.t, ms: 0 };
                    let h = Hist { id: 0, t: now0, method: f.method.into(), url: f.url.clone(), scope: scope.clone(), status: 200, ms: 0, cached: true, err: String::new(), headers: vec![] };
                    let body = if f.image { None } else { Some(e.body.clone()) };
                    push_hist(&mut st, h, body);
                    return Ok(got);
                }
            }
        }
        let stale = st.cache.get(&key).filter(|e| now0.saturating_sub(e.t) < STALE_MAX_MS).map(|e| (e.body.clone(), e.t));
        let use_stale = |err: RbxError| -> Result<Got, RbxError> {
            match (&stale, err.soft()) {
                (Some((b, t)), true) => Ok(Got { body: b.clone(), cached: true, stale: true, fetched_at: *t, ms: 0 }),
                _ => Err(err),
            }
        };
        // พักหลังโดน 429
        if now0 < st.backoff_until {
            let w = (st.backoff_until - now0).div_ceil(1000);
            drop(st);
            return use_stale(RbxError::wait("rate_limited", format!("Roblox asked this app to slow down. Wait {w} s"), w));
        }
        // เพดานต่อนาที
        while let Some(&t) = st.recent.front() {
            if now0.saturating_sub(t) >= 60_000 { st.recent.pop_front(); } else { break; }
        }
        if st.recent.len() as u32 >= cfg.per_minute {
            let oldest = *st.recent.front().unwrap_or(&now0);
            let w = (oldest + 60_000).saturating_sub(now0).div_ceil(1000).max(1);
            drop(st);
            return use_stale(RbxError::wait("rate_limited", format!("This app's own limit of {} requests per minute was reached. Wait {w} s", cfg.per_minute), w));
        }
        // จองช่วงเวลา (เว้นระยะระหว่างคำขอ)
        let slot = now0.max(st.last_req + GAP_MS);
        st.last_req = slot;
        st.recent.push_back(slot);
        st.total += 1;
        drop(st);
        if slot > now0 {
            (self.sleep)(slot - now0);
        }
        let t0 = self.now();
        let mut req = Req { method: f.method, url: f.url.clone(), body: f.body.clone(), cookie: f.cookie.map(|c| c.to_string()), csrf: None, image: f.image };
        let mut res = self.tp.send(&req);
        // POST ที่ Roblox ขอ CSRF token: ส่งซ้ำ 1 ครั้งพร้อม token
        if let Ok(h) = &res {
            if f.method == "POST" && h.status == 403 {
                if let Some(tok) = h.header("x-csrf-token").filter(|t| !t.is_empty() && t.len() < 200) {
                    req.csrf = Some(tok.to_string());
                    let mut st = self.st.lock().unwrap();
                    let n = self.now();
                    let slot2 = n.max(st.last_req + GAP_MS);
                    st.last_req = slot2;
                    st.recent.push_back(slot2);
                    st.total += 1;
                    drop(st);
                    if slot2 > n {
                        (self.sleep)(slot2 - n);
                    }
                    res = self.tp.send(&req);
                }
            }
        }
        let ms = self.now().saturating_sub(t0);
        let now1 = self.now();
        let mut st = self.st.lock().unwrap();
        let mk = |status: u16, err: &str, headers: Vec<(String, String)>| Hist {
            id: 0, t: now1, method: f.method.into(), url: f.url.clone(), scope: scope.clone(), status, ms, cached: false, err: err.to_string(), headers,
        };
        match res {
            Err(m) => {
                st.total_err += 1;
                push_hist(&mut st, mk(0, &m, vec![]), None);
                drop(st);
                let mut e = RbxError::new("network", format!("Could not reach Roblox: {m}"));
                e.ms = ms;
                use_stale(e)
            }
            Ok(h) => {
                let status = h.status;
                let body_text = if f.image { None } else { Some(String::from_utf8_lossy(&h.body).into_owned()) };
                if (200..300).contains(&status) {
                    st.backoff_step = 0;
                    let conv: Result<String, RbxError> = if f.image { image_data_url(&h) } else { json_ok(body_text.as_deref().unwrap_or("")) };
                    match conv {
                        Err(mut e) => {
                            st.total_err += 1;
                            push_hist(&mut st, mk(status, &e.message, h.headers.clone()), body_text);
                            e.ms = ms;
                            Err(e)
                        }
                        Ok(out) => {
                            push_hist(&mut st, mk(status, "", h.headers.clone()), body_text);
                            if f.ttl_ms > 0 {
                                st.cache.insert(key, CacheEntry { t: now1, body: out.clone() });
                                st.dirty = true;
                                evict(&mut st.cache);
                            }
                            let snap = self.persist_due(&mut st, now1);
                            drop(st);
                            if let Some((dir, text)) = snap {
                                write_cache(&dir, &text);
                            }
                            Ok(Got { body: out, cached: false, stale: false, fetched_at: now1, ms })
                        }
                    }
                } else if status == 429 {
                    st.total_429 += 1;
                    st.last_429 = now1;
                    let ra = h.header("retry-after").and_then(|v| v.trim().parse::<u64>().ok());
                    let secs = ra.unwrap_or(30u64 << st.backoff_step.min(5)).clamp(5, 900);
                    st.backoff_step = (st.backoff_step + 1).min(5);
                    st.backoff_until = now1 + secs * 1000;
                    push_hist(&mut st, mk(429, "Too many requests", h.headers.clone()), body_text);
                    drop(st);
                    let mut e = RbxError::wait("rate_limited", format!("Roblox says there were too many requests. Wait {secs} s"), secs).status(429);
                    e.ms = ms;
                    use_stale(e)
                } else {
                    st.total_err += 1;
                    let mut e = status_error(status);
                    push_hist(&mut st, mk(status, &e.message, h.headers.clone()), body_text);
                    drop(st);
                    e.ms = ms;
                    use_stale(e)
                }
            }
        }
    }

    /* ---------------- แคชลงไฟล์ ---------------- */

    fn persist_due(&self, st: &mut State, now: u64) -> Option<(PathBuf, String)> {
        let dir = self.dir.lock().unwrap().clone()?;
        if !st.dirty || now.saturating_sub(st.last_persist) < PERSIST_EVERY_MS {
            return None;
        }
        st.dirty = false;
        st.last_persist = now;
        let text = serde_json::to_string(&json!({ "v": 1, "entries": st.cache })).ok()?;
        Some((dir, text))
    }

    /// เรียกตอนเปิดโปรแกรม: อ่านแคชจากไฟล์ (ไฟล์เสีย = เริ่มใหม่ ไม่ทำให้พัง)
    pub fn load_cache(&self, dir: &Path) {
        *self.dir.lock().unwrap() = Some(dir.to_path_buf());
        let Ok(text) = std::fs::read_to_string(dir.join(CACHE_FILE)) else { return };
        let Ok(v) = serde_json::from_str::<Value>(&text) else { return };
        let Some(obj) = v.get("entries").and_then(|e| e.as_object()) else { return };
        let now = self.now();
        let mut st = self.st.lock().unwrap();
        for (k, e) in obj {
            if let Ok(ent) = serde_json::from_value::<CacheEntry>(e.clone()) {
                if now.saturating_sub(ent.t) < STALE_MAX_MS && k.len() < 600 {
                    st.cache.insert(k.clone(), ent);
                }
            }
        }
        evict(&mut st.cache);
    }

    pub fn clear_cache(&self) {
        let mut st = self.st.lock().unwrap();
        st.cache.clear();
        st.dirty = false;
        drop(st);
        if let Some(dir) = self.dir.lock().unwrap().clone() {
            let _ = std::fs::remove_file(dir.join(CACHE_FILE));
        }
    }

    /* ---------------- ข้อมูลให้หน้าจอ ---------------- */

    pub fn status(&self) -> Value {
        let cfg = self.cfg.lock().unwrap().clone();
        let now = self.now();
        let st = self.st.lock().unwrap();
        let used = st.recent.iter().filter(|t| now.saturating_sub(**t) < 60_000).count();
        let bytes: usize = st.cache.values().map(|e| e.body.len()).sum();
        json!({
            "enabled": cfg.enabled, "perMinute": cfg.per_minute, "usedLastMinute": used,
            "backoffSecs": st.backoff_until.saturating_sub(now).div_ceil(1000),
            "total": st.total, "total429": st.total_429, "totalErr": st.total_err, "last429At": st.last_429,
            "cacheEntries": st.cache.len(), "cacheBytes": bytes, "historyCount": st.hist.len(),
        })
    }

    pub fn history(&self) -> Value {
        let st = self.st.lock().unwrap();
        serde_json::to_value(st.hist.iter().rev().collect::<Vec<_>>()).unwrap_or(Value::Null)
    }

    pub fn history_body(&self, id: u64) -> Option<String> {
        self.st.lock().unwrap().bodies.iter().find(|(i, _)| *i == id).map(|(_, b)| b.clone())
    }

    pub fn reset_counters(&self) {
        let mut st = self.st.lock().unwrap();
        st.total = 0;
        st.total_429 = 0;
        st.total_err = 0;
        st.last_429 = 0;
        st.hist.clear();
        st.bodies.clear();
    }
}

fn push_hist(st: &mut State, mut h: Hist, body: Option<String>) {
    st.next_id += 1;
    h.id = st.next_id;
    if let Some(b) = body {
        let mut b = b;
        if b.len() > BODY_CAP {
            let mut cut = BODY_CAP;
            while !b.is_char_boundary(cut) { cut -= 1; }
            b.truncate(cut);
            b.push_str("\n… (cut)");
        }
        st.bodies.push_back((h.id, b));
        while st.bodies.len() > BODY_KEEP {
            st.bodies.pop_front();
        }
    }
    st.hist.push_back(h);
    while st.hist.len() > HIST_MAX {
        st.hist.pop_front();
    }
}

fn evict(cache: &mut HashMap<String, CacheEntry>) {
    let mut bytes: usize = cache.values().map(|e| e.body.len()).sum();
    if cache.len() <= CACHE_MAX_ENTRIES && bytes <= CACHE_MAX_BYTES {
        return;
    }
    let mut keys: Vec<(u64, String)> = cache.iter().map(|(k, e)| (e.t, k.clone())).collect();
    keys.sort();
    for (_, k) in keys {
        if cache.len() <= CACHE_MAX_ENTRIES && bytes <= CACHE_MAX_BYTES {
            break;
        }
        if let Some(e) = cache.remove(&k) {
            bytes -= e.body.len();
        }
    }
}

fn write_cache(dir: &Path, text: &str) {
    let tmp = dir.join(format!("{CACHE_FILE}.tmp"));
    if std::fs::create_dir_all(dir).is_ok() && std::fs::write(&tmp, text).is_ok() {
        let _ = std::fs::rename(&tmp, dir.join(CACHE_FILE));
    }
}

fn json_ok(text: &str) -> Result<String, RbxError> {
    match serde_json::from_str::<Value>(text) {
        Ok(_) => Ok(text.to_string()),
        Err(_) => Err(RbxError::new("bad_response", "Roblox answered with something this app cannot read")),
    }
}

fn image_data_url(h: &Http) -> Result<String, RbxError> {
    use base64::Engine;
    if h.body.is_empty() || h.body.len() > IMG_MAX {
        return Err(RbxError::new("bad_response", "The picture from Roblox is empty or too large"));
    }
    let ct = h.header("content-type").unwrap_or("").to_ascii_lowercase();
    let mime = if ct.starts_with("image/png") { "image/png" } else if ct.starts_with("image/jpeg") { "image/jpeg" } else { "" };
    if mime.is_empty() {
        return Err(RbxError::new("bad_response", "The picture from Roblox is not a PNG or JPEG"));
    }
    Ok(format!("data:{mime};base64,{}", base64::engine::general_purpose::STANDARD.encode(&h.body)))
}

/* ------------------------------------------------------------------ ตัวกลางของโปรแกรม */

static GLOBAL: OnceLock<Client> = OnceLock::new();

pub fn global() -> &'static Client {
    GLOBAL.get_or_init(Client::live)
}

pub fn init(dir: &Path) {
    global().load_cache(dir);
}

/* ------------------------------------------------------------------ tests */

#[cfg(test)]
pub(crate) mod tests {
    use super::*;
    use std::sync::atomic::{AtomicU64, Ordering};
    use std::sync::Arc;

    pub type Router = Box<dyn Fn(&Req) -> Result<Http, String> + Send + Sync>;

    pub struct Fake {
        pub router: Router,
        pub log: Arc<Mutex<Vec<Req>>>,
    }
    impl Transport for Fake {
        fn send(&self, r: &Req) -> Result<Http, String> {
            self.log.lock().unwrap().push(r.clone());
            (self.router)(r)
        }
    }

    pub fn ok(body: &str) -> Result<Http, String> {
        Ok(Http { status: 200, headers: vec![("content-type".into(), "application/json".into())], body: body.as_bytes().to_vec() })
    }
    pub fn status(code: u16, headers: &[(&str, &str)], body: &str) -> Result<Http, String> {
        Ok(Http { status: code, headers: headers.iter().map(|(a, b)| (a.to_string(), b.to_string())).collect(), body: body.as_bytes().to_vec() })
    }

    pub struct Rig {
        pub c: Client,
        pub log: Arc<Mutex<Vec<Req>>>,
        pub now: Arc<AtomicU64>,
        pub slept: Arc<Mutex<Vec<u64>>>,
    }
    impl Rig {
        pub fn new(router: Router) -> Rig {
            let log = Arc::new(Mutex::new(Vec::new()));
            let now = Arc::new(AtomicU64::new(1_000_000));
            let slept = Arc::new(Mutex::new(Vec::new()));
            let (n1, n2, s2) = (now.clone(), now.clone(), slept.clone());
            let c = Client::new(
                Box::new(Fake { router, log: log.clone() }),
                Box::new(move || n1.load(Ordering::SeqCst)),
                Box::new(move |ms| { s2.lock().unwrap().push(ms); n2.fetch_add(ms, Ordering::SeqCst); }),
                false,
            );
            Rig { c, log, now, slept }
        }
        pub fn advance(&self, ms: u64) { self.now.fetch_add(ms, Ordering::SeqCst); }
        pub fn calls(&self) -> usize { self.log.lock().unwrap().len() }
    }

    const URL: &str = "https://users.roblox.com/v1/users/1";
    const COOKIE: &str = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_SECRETSECRET0123456789";

    fn simple() -> Rig { Rig::new(Box::new(|_| ok(r#"{"id":1}"#))) }

    #[test]
    fn switch_off_blocks_everything_even_cached() {
        let r = simple();
        r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap();
        r.c.set_config(false, 30);
        let e = r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap_err();
        assert_eq!(e.code, "disabled");
        assert_eq!(r.calls(), 1);
        r.c.set_config(true, 30);
        assert!(r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap().cached);
    }

    #[test]
    fn cache_serves_until_ttl_force_bypasses() {
        let r = simple();
        let g1 = r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap();
        assert!(!g1.cached);
        r.advance(30_000);
        let g2 = r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap();
        assert!(g2.cached && !g2.stale && g2.fetched_at == g1.fetched_at);
        assert_eq!(r.calls(), 1);
        let mut f = Fetch::get(URL.into(), 60_000);
        f.force = true;
        assert!(!r.c.fetch(&f).unwrap().cached);
        assert_eq!(r.calls(), 2);
        r.advance(61_000);
        assert!(!r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap().cached);
        assert_eq!(r.calls(), 3);
        // ttl 0 = ไม่แคช
        r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap();
        r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap();
        assert_eq!(r.calls(), 5);
    }

    #[test]
    fn requests_are_spaced_out() {
        let r = simple();
        for i in 0..4 {
            r.c.fetch(&Fetch::get(format!("https://users.roblox.com/v1/users/{}", i + 1), 0)).unwrap();
        }
        let s = r.slept.lock().unwrap().clone();
        assert_eq!(s.len(), 3, "{s:?}"); // คำขอแรกไม่ต้องรอ
        assert!(s.iter().all(|ms| *ms == GAP_MS));
    }

    #[test]
    fn own_per_minute_limit_blocks_locally_then_recovers() {
        let r = simple();
        r.c.set_config(true, 5);
        for i in 0..5 {
            r.c.fetch(&Fetch::get(format!("https://users.roblox.com/v1/users/{}", i + 1), 0)).unwrap();
        }
        let e = r.c.fetch(&Fetch::get("https://users.roblox.com/v1/users/9".into(), 0)).unwrap_err();
        assert_eq!(e.code, "rate_limited");
        assert!(e.wait_secs >= 1 && e.wait_secs <= 60, "{}", e.wait_secs);
        assert_eq!(r.calls(), 5);
        r.advance(61_000);
        r.c.fetch(&Fetch::get("https://users.roblox.com/v1/users/9".into(), 0)).unwrap();
        assert_eq!(r.calls(), 6);
        // เพดานต่ำสุด/สูงสุดถูกบีบ
        r.c.set_config(true, 1);
        assert_eq!(r.c.status()["perMinute"], 5);
        r.c.set_config(true, 9999);
        assert_eq!(r.c.status()["perMinute"], 120);
    }

    #[test]
    fn rate_limited_by_roblox_backs_off_everything() {
        let hits = Arc::new(AtomicU64::new(0));
        let h2 = hits.clone();
        let r = Rig::new(Box::new(move |_| if h2.fetch_add(1, Ordering::SeqCst) == 0 { status(429, &[("retry-after", "10")], "{}") } else { ok(r#"{"id":1}"#) }));
        let e = r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap_err();
        assert_eq!((e.code.as_str(), e.wait_secs, e.status), ("rate_limited", 10, 429));
        // ระหว่างพัก: ไม่ยิงเลย แม้เป็น URL อื่น
        let e2 = r.c.fetch(&Fetch::get("https://users.roblox.com/v1/users/2".into(), 0)).unwrap_err();
        assert_eq!(e2.code, "rate_limited");
        assert_eq!(r.calls(), 1);
        assert_eq!(r.c.status()["total429"], 1);
        assert!(r.c.status()["backoffSecs"].as_u64().unwrap() >= 1);
        r.advance(10_500);
        r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap();
        assert_eq!(r.calls(), 2);
        assert_eq!(r.c.status()["backoffSecs"], 0);
    }

    #[test]
    fn backoff_grows_without_retry_after_and_is_capped() {
        let r = Rig::new(Box::new(|_| status(429, &[], "{}")));
        let mut waits = vec![];
        for _ in 0..8 {
            let e = r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap_err();
            waits.push(e.wait_secs);
            r.advance(e.wait_secs * 1000 + 1000);
        }
        assert_eq!(&waits[..4], &[30, 60, 120, 240]);
        assert!(waits.iter().all(|w| *w <= 900));
        assert_eq!(*waits.last().unwrap(), 900);
    }

    #[test]
    fn old_data_is_served_when_roblox_is_limiting_or_down() {
        let mode = Arc::new(AtomicU64::new(0));
        let m2 = mode.clone();
        let r = Rig::new(Box::new(move |_| match m2.load(Ordering::SeqCst) { 0 => ok(r#"{"id":1,"n":"old"}"#), 1 => status(429, &[("retry-after", "5")], "{}"), 2 => status(503, &[], "x"), 3 => Err("connection reset".into()), _ => status(404, &[], "{}") }));
        r.c.fetch(&Fetch::get(URL.into(), 1_000)).unwrap();
        r.advance(5_000); // เกินอายุแคช
        for m in [1, 2, 3] {
            mode.store(m, Ordering::SeqCst);
            r.advance(10_000);
            let g = r.c.fetch(&Fetch::get(URL.into(), 1_000)).unwrap();
            assert!(g.stale && g.cached && g.body.contains("old"), "mode {m}");
        }
        // 404 ไม่ใช่เรื่องชั่วคราว -> ไม่เอาข้อมูลเก่ามาตอบ
        mode.store(4, Ordering::SeqCst);
        r.advance(10_000);
        assert_eq!(r.c.fetch(&Fetch::get(URL.into(), 1_000)).unwrap_err().code, "not_found");
        // เก่าเกิน 7 วัน = ไม่ใช้
        mode.store(3, Ordering::SeqCst);
        r.advance(8 * 24 * 3600 * 1000);
        assert_eq!(r.c.fetch(&Fetch::get(URL.into(), 1_000)).unwrap_err().code, "network");
    }

    #[test]
    fn status_codes_become_clear_errors() {
        for (code, want) in [(400, "bad_request"), (401, "unauthorized"), (403, "forbidden"), (404, "not_found"), (410, "unavailable"), (500, "server"), (302, "unavailable")] {
            let r = Rig::new(Box::new(move |_| status(code, &[], "{}")));
            let e = r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap_err();
            assert_eq!((e.code.as_str(), e.status), (want, code), "{code}");
        }
        let r = Rig::new(Box::new(|_| Err("dns failure".into())));
        let e = r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap_err();
        assert_eq!(e.code, "network");
        assert!(e.message.contains("dns failure"));
        // JSON เสีย = bad_response และไม่เข้าแคช
        let r = Rig::new(Box::new(|_| ok("<html>oops</html>")));
        assert_eq!(r.c.fetch(&Fetch::get(URL.into(), 60_000)).unwrap_err().code, "bad_response");
        assert_eq!(r.c.status()["cacheEntries"], 0);
    }

    #[test]
    fn csrf_post_is_retried_once() {
        let r = Rig::new(Box::new(|q| if q.csrf.is_none() { status(403, &[("x-csrf-token", "TOK123")], "{}") } else { ok(r#"{"data":[]}"#) }));
        let mut f = Fetch::get("https://users.roblox.com/v1/usernames/users".into(), 0);
        f.method = "POST";
        f.body = Some("{}".into());
        r.c.fetch(&f).unwrap();
        let log = r.log.lock().unwrap();
        assert_eq!(log.len(), 2);
        assert_eq!(log[1].csrf.as_deref(), Some("TOK123"));
        drop(log);
        // 403 ซ้ำแม้มี token = ไม่วนลูป
        let r = Rig::new(Box::new(|_| status(403, &[("x-csrf-token", "T")], "{}")));
        assert_eq!(r.c.fetch(&f).unwrap_err().code, "forbidden");
        assert_eq!(r.calls(), 2);
        // GET ที่ได้ 403 ไม่ลองซ้ำ
        let r = Rig::new(Box::new(|_| status(403, &[("x-csrf-token", "T")], "{}")));
        assert!(r.c.fetch(&Fetch::get(URL.into(), 0)).is_err());
        assert_eq!(r.calls(), 1);
    }

    #[test]
    fn only_known_https_roblox_addresses_are_called() {
        let r = simple();
        for bad in [
            "http://users.roblox.com/v1/users/1",
            "https://evil.example.com/v1/users/1",
            "https://users.roblox.com@evil.example.com/x",
            "https://user:pw@users.roblox.com/v1/users/1",
            "https://users.roblox.com:8443/v1/users/1",
            "https://roblox.com.evil.example/x",
            "https://www.roblox.com/home",
            "https://tr.rbxcdn.com/abc.png",
            "ftp://users.roblox.com/",
            "not a url",
        ] {
            assert_eq!(r.c.fetch(&Fetch::get(bad.into(), 0)).unwrap_err().code, "bad_request", "{bad}");
        }
        assert_eq!(r.calls(), 0);
        // รูป: อนุญาตเฉพาะ rbxcdn
        assert!(check_url("https://tr.rbxcdn.com/a/b.png", true).is_ok());
        assert!(check_url("https://rbxcdn.com/a.png", true).is_ok());
        assert!(check_url("https://users.roblox.com/a.png", true).is_err());
        assert!(check_url("https://evilrbxcdn.com/a.png", true).is_err());
    }

    #[test]
    fn cookie_goes_only_to_api_hosts_by_get_and_never_into_records() {
        let r = simple();
        let mut f = Fetch::get("https://friends.roblox.com/v1/users/1/friends/count".into(), 60_000);
        f.cookie = Some(COOKIE);
        r.c.fetch(&f).unwrap();
        assert_eq!(r.log.lock().unwrap()[0].cookie.as_deref(), Some(COOKIE));
        // ไม่ส่งไป CDN / ไม่ส่งกับ POST
        let mut img = Fetch::get("https://tr.rbxcdn.com/a.png".into(), 0);
        img.cookie = Some(COOKIE);
        img.image = true;
        assert_eq!(r.c.fetch(&img).unwrap_err().code, "bad_request");
        let mut post = Fetch::get("https://users.roblox.com/v1/usernames/users".into(), 0);
        post.cookie = Some(COOKIE);
        post.method = "POST";
        post.body = Some("{}".into());
        assert_eq!(r.c.fetch(&post).unwrap_err().code, "bad_request");
        assert_eq!(r.calls(), 1);
        // ไม่มี cookie ในประวัติ/ผลที่ส่งให้หน้าจอ/ไฟล์แคช
        let dump = format!("{}{}{}", r.c.history(), r.c.status(), serde_json::to_string(&r.c.st.lock().unwrap().cache).unwrap());
        assert!(!dump.contains("SECRETSECRET") && !dump.contains("WARNING"));
        // แคชแยกตามบัญชี: บัญชีอื่น/ไม่ล็อกอิน ไม่ได้ผลของบัญชีนี้
        let mut other = Fetch::get(f.url.clone(), 60_000);
        other.cookie = Some("different-cookie-value");
        assert!(!r.c.fetch(&other).unwrap().cached);
        assert!(!r.c.fetch(&Fetch::get(f.url.clone(), 60_000)).unwrap().cached);
        assert!(r.c.fetch(&f).unwrap().cached);
        assert_ne!(scope_for(Some(COOKIE)), scope_for(Some("different-cookie-value")));
        assert!(!scope_for(Some(COOKIE)).contains("SECRET"));
    }

    #[test]
    fn history_is_capped_keeps_bodies_for_the_latest_only() {
        let r = simple();
        r.c.set_config(true, 120);
        for i in 0..200u64 {
            r.advance(1_000);
            r.c.fetch(&Fetch::get(format!("https://users.roblox.com/v1/users/{}", i + 1), 0)).unwrap();
        }
        let h = r.c.history();
        let arr = h.as_array().unwrap();
        assert_eq!(arr.len(), HIST_MAX);
        assert_eq!(arr[0]["id"], 200); // ใหม่สุดก่อน
        assert!(arr[0]["url"].as_str().unwrap().ends_with("/200"));
        assert!(r.c.history_body(200).unwrap().contains("\"id\":1"));
        assert!(r.c.history_body(100).is_none());
        assert!(r.c.history_body(171).is_some() && r.c.history_body(170).is_none());
        r.c.reset_counters();
        assert_eq!(r.c.history().as_array().unwrap().len(), 0);
        assert_eq!(r.c.status()["total"], 0);
    }

    #[test]
    fn big_bodies_are_cut_in_history() {
        let big = format!("{{\"x\":\"{}\"}}", "ก".repeat(60_000));
        let r = Rig::new(Box::new(move |_| ok(&big)));
        r.c.fetch(&Fetch::get(URL.into(), 0)).unwrap();
        let b = r.c.history_body(1).unwrap();
        assert!(b.len() <= BODY_CAP + 20 && b.ends_with("(cut)"));
    }

    #[test]
    fn pictures_become_small_data_urls_and_bad_ones_are_refused() {
        let png: Vec<u8> = vec![0x89, b'P', b'N', b'G', 1, 2, 3];
        let p2 = png.clone();
        let r = Rig::new(Box::new(move |q| {
            if q.url.contains("big") { return Ok(Http { status: 200, headers: vec![("content-type".into(), "image/png".into())], body: vec![0; IMG_MAX + 1] }); }
            if q.url.contains("gif") { return Ok(Http { status: 200, headers: vec![("content-type".into(), "image/gif".into())], body: p2.clone() }); }
            Ok(Http { status: 200, headers: vec![("content-type".into(), "image/png".into())], body: p2.clone() })
        }));
        let mut f = Fetch::get("https://tr.rbxcdn.com/a.png".into(), 60_000);
        f.image = true;
        let g = r.c.fetch(&f).unwrap();
        assert!(g.body.starts_with("data:image/png;base64,iVBORw"));
        let mut f2 = Fetch::get("https://tr.rbxcdn.com/big.png".into(), 0);
        f2.image = true;
        assert_eq!(r.c.fetch(&f2).unwrap_err().code, "bad_response");
        let mut f3 = Fetch::get("https://tr.rbxcdn.com/gif.png".into(), 0);
        f3.image = true;
        assert_eq!(r.c.fetch(&f3).unwrap_err().code, "bad_response");
        // รูปไม่ถูกเก็บเนื้อเต็มใน "response ล่าสุด" (เก็บแต่ข้อมูลคำขอ)
        assert!(r.c.history_body(1).is_none());
    }

    /* ---- ตัวส่งจริง (ureq) กับเซิร์ฟเวอร์จำลองในเครื่อง ---- */
    fn serve(router: impl Fn(&str, &str, &str) -> String + Send + 'static) -> (String, Arc<Mutex<Vec<String>>>) {
        use std::io::{BufRead, BufReader, Write};
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}", listener.local_addr().unwrap());
        let log: Arc<Mutex<Vec<String>>> = Arc::new(Mutex::new(Vec::new()));
        let log2 = log.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming() {
                let Ok(mut s) = stream else { break };
                let mut rd = BufReader::new(s.try_clone().unwrap());
                let mut head = String::new();
                let mut len = 0usize;
                loop {
                    let mut line = String::new();
                    if rd.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" { break; }
                    if let Some(v) = line.to_ascii_lowercase().strip_prefix("content-length:") { len = v.trim().parse().unwrap_or(0); }
                    head.push_str(&line);
                }
                let mut body = vec![0u8; len];
                let _ = rd.read_exact(&mut body);
                log2.lock().unwrap().push(head.clone());
                let first = head.lines().next().unwrap_or("").to_string();
                let out = router(&first, &head, &String::from_utf8_lossy(&body));
                let _ = s.write_all(out.as_bytes());
            }
        });
        (base, log)
    }
    fn reply(code: u16, extra: &str, body: &str) -> String {
        format!("HTTP/1.1 {code} X\r\nConnection: close\r\n{extra}Content-Length: {}\r\n\r\n{body}", body.len())
    }
    fn live_client() -> Client {
        Client::new(Box::new(UreqTransport), Box::new(now_real), Box::new(|_| {}), true)
    }

    #[test]
    fn real_transport_sends_cookie_never_follows_redirects_and_does_csrf() {
        let (base, log) = serve(|first, head, body| {
            if first.contains("/redir") { return reply(302, "Location: http://127.0.0.1:1/steal\r\n", ""); }
            if first.contains("/limited") { return reply(429, "Retry-After: 7\r\n", "{}"); }
            if first.starts_with("POST") {
                return if head.to_ascii_lowercase().contains("x-csrf-token: tok9") { reply(200, "Content-Type: application/json\r\n", &format!("{{\"echo\":{}}}", body)) } else { reply(403, "x-csrf-token: tok9\r\n", "{}") };
            }
            reply(200, "Content-Type: application/json\r\n", "{\"ok\":true}")
        });
        let c = live_client();
        let mut f = Fetch::get(format!("{base}/v1/x"), 0);
        f.cookie = Some(COOKIE);
        assert!(c.fetch(&f).unwrap().body.contains("true"));
        assert!(log.lock().unwrap()[0].contains(".ROBLOSECURITY=_|WARNING"));
        // redirect: ไม่ตาม (คำขอเดียวเท่านั้นที่ถึงเซิร์ฟเวอร์) และเป็น error
        let n = log.lock().unwrap().len();
        let e = c.fetch(&{ let mut f = Fetch::get(format!("{base}/redir"), 0); f.cookie = Some(COOKIE); f }).unwrap_err();
        assert_eq!((e.code.as_str(), e.status), ("unavailable", 302));
        assert_eq!(log.lock().unwrap().len(), n + 1);
        // POST + CSRF
        let mut p = Fetch::get(format!("{base}/post"), 0);
        p.method = "POST";
        p.body = Some("{\"a\":1}".into());
        let g = c.fetch(&p).unwrap();
        assert!(g.body.contains("\"echo\":{\"a\":1}"), "{}", g.body);
        // 429 + Retry-After จริง
        let e = c.fetch(&Fetch::get(format!("{base}/limited"), 0)).unwrap_err();
        assert_eq!((e.code.as_str(), e.wait_secs), ("rate_limited", 7));
        assert!(c.history().to_string().contains("retry-after"));
        // พอร์ตที่ไม่มีใครฟัง = network
        let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let dead = format!("http://{}", l.local_addr().unwrap());
        drop(l);
        assert_eq!(live_client().fetch(&Fetch::get(format!("{dead}/x"), 0)).unwrap_err().code, "network");
        // ประวัติไม่มี cookie
        assert!(!c.history().to_string().contains("SECRETSECRET"));
    }

    fn temp_dir(tag: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("acmr-rbx-{tag}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn cache_file_round_trip_and_survives_garbage() {
        let d = temp_dir("cache");
        let r = simple();
        r.c.load_cache(&d);
        r.c.fetch(&Fetch::get(URL.into(), 3_600_000)).unwrap();
        assert!(d.join(CACHE_FILE).exists(), "ควรเขียนไฟล์แคชหลังได้ผล");
        let text = std::fs::read_to_string(d.join(CACHE_FILE)).unwrap();
        assert!(!text.contains("WARNING") && !text.contains("ROBLOSECURITY"));
        // โปรแกรมเปิดใหม่: อ่านแคชได้ ไม่ต้องยิงซ้ำ
        let r2 = simple();
        r2.c.load_cache(&d);
        assert!(r2.c.fetch(&Fetch::get(URL.into(), 3_600_000)).unwrap().cached);
        assert_eq!(r2.calls(), 0);
        r2.c.clear_cache();
        assert!(!d.join(CACHE_FILE).exists());
        assert_eq!(r2.c.status()["cacheEntries"], 0);
        // ไฟล์เสีย
        std::fs::write(d.join(CACHE_FILE), "{not json").unwrap();
        let r3 = simple();
        r3.c.load_cache(&d);
        assert_eq!(r3.c.status()["cacheEntries"], 0);
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn cache_is_bounded() {
        let mut m: HashMap<String, CacheEntry> = HashMap::new();
        for i in 0..(CACHE_MAX_ENTRIES + 50) {
            m.insert(format!("k{i}"), CacheEntry { t: i as u64, body: "x".into() });
        }
        evict(&mut m);
        assert_eq!(m.len(), CACHE_MAX_ENTRIES);
        assert!(!m.contains_key("k0") && m.contains_key(&format!("k{}", CACHE_MAX_ENTRIES + 49)));
        let mut m2: HashMap<String, CacheEntry> = HashMap::new();
        for i in 0..10 {
            m2.insert(format!("b{i}"), CacheEntry { t: i, body: "y".repeat(1024 * 1024) });
        }
        evict(&mut m2);
        assert!(m2.values().map(|e| e.body.len()).sum::<usize>() <= CACHE_MAX_BYTES);
        assert!(m2.contains_key("b9"));
    }
}
