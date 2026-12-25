//! อัปเดตโปรแกรมจาก GitHub Releases (วันที่ 8)
//!
//! ลำดับ: ตรวจ release ล่าสุด -> ดาวน์โหลดตัวติดตั้ง NSIS ลงโฟลเดอร์ชั่วคราวของโปรแกรม -> ตรวจ SHA-256 ตรงกับที่ release ประกาศ
//! -> (เมื่อผู้ใช้กดติดตั้ง) เปิดตัวติดตั้งแล้วปิดโปรแกรม ข้อมูลใน %APPDATA% ไม่ถูกแตะ
//!
//! ความปลอดภัย: เฉพาะ https + โฮสต์ของ GitHub (ตรวจทุกครั้งที่ถูกเปลี่ยนเส้นทาง), ไม่ติดตั้งถ้าไม่มี checksum,
//! หน้าจอสั่งติดตั้งได้แค่ "ไฟล์ที่ผ่านการตรวจแล้วเมื่อครู่" ไม่ส่งพาธเอง
//! ข้อจำกัด: ตัวติดตั้งยังไม่มีลายเซ็นดิจิทัล Windows SmartScreen อาจเตือน และ checksum พิสูจน์ได้แค่ว่าไฟล์ตรงกับ release (ไม่ใช่ว่า release เป็นของจริง)

use serde::Serialize;
use sha2::{Digest, Sha256};
use std::cmp::Ordering;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::time::Duration;

pub const API: &str = "https://api.github.com";
const UA: &str = "SkibidiSuperX-Updater";
const MAX_BYTES: u64 = 400 * 1024 * 1024;

#[derive(Debug, Serialize, PartialEq)]
pub struct UpdateError {
    pub code: String,
    pub message: String,
}
fn err(code: &str, message: impl Into<String>) -> UpdateError {
    UpdateError { code: code.into(), message: message.into() }
}

#[derive(Debug, Serialize, PartialEq, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub available: bool,
    pub current: String,
    pub latest: String,
    pub notes: String,
    pub published: String,
    pub prerelease: bool,
    pub asset_name: String,
    pub asset_url: String,
    pub size: u64,
    pub sha256: String,
    pub html_url: String,
}

/* ------------------------------------------------------------------ เวอร์ชัน */

#[derive(Debug, PartialEq, Eq, Clone)]
pub struct Version {
    core: [u64; 3],
    pre: Option<String>,
}

pub fn parse_version(s: &str) -> Option<Version> {
    let s = s.trim().trim_start_matches(['v', 'V']);
    let s = s.split('+').next()?;
    let (core, pre) = match s.split_once('-') {
        Some((c, p)) => (c, if p.is_empty() { None } else { Some(p.to_string()) }),
        None => (s, None),
    };
    let mut out = [0u64; 3];
    let parts: Vec<&str> = core.split('.').collect();
    if parts.is_empty() || parts.len() > 3 {
        return None;
    }
    for (i, p) in parts.iter().enumerate() {
        if p.is_empty() || !p.bytes().all(|b| b.is_ascii_digit()) || p.len() > 9 {
            return None;
        }
        out[i] = p.parse().ok()?;
    }
    Some(Version { core: out, pre })
}

impl Ord for Version {
    fn cmp(&self, o: &Self) -> Ordering {
        self.core.cmp(&o.core).then_with(|| match (&self.pre, &o.pre) {
            (None, None) => Ordering::Equal,
            (None, Some(_)) => Ordering::Greater,
            (Some(_), None) => Ordering::Less,
            (Some(a), Some(b)) => cmp_pre(a, b),
        })
    }
}
impl PartialOrd for Version {
    fn partial_cmp(&self, o: &Self) -> Option<Ordering> {
        Some(self.cmp(o))
    }
}

fn cmp_pre(a: &str, b: &str) -> Ordering {
    let (x, y): (Vec<&str>, Vec<&str>) = (a.split('.').collect(), b.split('.').collect());
    for (p, q) in x.iter().zip(y.iter()) {
        let (np, nq) = (p.parse::<u64>(), q.parse::<u64>());
        let o = match (np, nq) {
            (Ok(i), Ok(j)) => i.cmp(&j),
            (Ok(_), Err(_)) => Ordering::Less,
            (Err(_), Ok(_)) => Ordering::Greater,
            _ => p.cmp(q),
        };
        if o != Ordering::Equal {
            return o;
        }
    }
    x.len().cmp(&y.len())
}

/* ------------------------------------------------------------------ ตรวจความถูกต้องของข้อมูลเข้า */

pub fn valid_repo(r: &str) -> bool {
    let Some((o, n)) = r.split_once('/') else { return false };
    let ok = |p: &str| !p.is_empty() && p.len() <= 100 && !p.starts_with('.') && p.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_' || b == b'.');
    ok(o) && ok(n)
}

/// โฮสต์ที่ยอมให้ดาวน์โหลดตัวติดตั้ง (หน้า release และ CDN ของ GitHub) เฉพาะ https
pub fn github_host_ok(u: &url::Url) -> bool {
    if u.scheme() != "https" || u.port().is_some() || !u.username().is_empty() || u.password().is_some() {
        return false;
    }
    match u.host_str() {
        Some(h) => h == "github.com" || h == "api.github.com" || h == "objects.githubusercontent.com" || h.ends_with(".githubusercontent.com") && h.len() > ".githubusercontent.com".len(),
        None => false,
    }
}

fn is_sha256(s: &str) -> bool {
    s.len() == 64 && s.bytes().all(|b| b.is_ascii_hexdigit())
}

/// ชื่อไฟล์ตัวติดตั้งของ Tauri: <ชื่อ>_<เวอร์ชัน>_x64-setup.exe
pub fn is_installer_name(n: &str) -> bool {
    let l = n.to_ascii_lowercase();
    l.ends_with("-setup.exe") || l.ends_with("_setup.exe")
}

fn safe_file_name(n: &str) -> bool {
    !n.is_empty() && n.len() <= 120 && n.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'.' || b == b'_' || b == b'-' || b == b' ') && !n.contains("..")
}

/* ------------------------------------------------------------------ ตรวจ release */

fn http_json(url: &str) -> Result<serde_json::Value, UpdateError> {
    let agent = ureq::AgentBuilder::new().timeout_connect(Duration::from_secs(10)).timeout(Duration::from_secs(25)).user_agent(UA).build();
    let r = agent.get(url).set("Accept", "application/vnd.github+json").set("X-GitHub-Api-Version", "2022-11-28").call();
    match r {
        Ok(resp) => {
            let mut buf = Vec::new();
            let _ = resp.into_reader().take(4 * 1024 * 1024).read_to_end(&mut buf);
            serde_json::from_slice(&buf).map_err(|_| err("bad_response", "GitHub sent a reply the app could not read"))
        }
        Err(ureq::Error::Status(404, _)) => Err(err("not_found", "No release found. Check the repository name, and that it is public and has a published release")),
        Err(ureq::Error::Status(403 | 429, _)) => Err(err("rate_limited", "GitHub is limiting requests from this network. Try again in a few minutes")),
        Err(ureq::Error::Status(c, _)) => Err(err("github_error", format!("GitHub answered with HTTP {c}"))),
        Err(_) => Err(err("network", "Could not reach GitHub. Check the internet connection")),
    }
}

fn http_text(url: &str) -> Option<String> {
    let u = url::Url::parse(url).ok()?;
    if !github_host_ok(&u) {
        return None;
    }
    let agent = ureq::AgentBuilder::new().timeout_connect(Duration::from_secs(10)).timeout(Duration::from_secs(20)).user_agent(UA).redirects(3).build();
    let resp = agent.get(url).call().ok()?;
    let mut buf = Vec::new();
    resp.into_reader().take(4096).read_to_end(&mut buf).ok()?;
    String::from_utf8(buf).ok()
}

/// เลือก release ที่ใหม่ที่สุดจากรายการ (ข้าม draft; Stable ข้าม prerelease)
fn pick_release(list: &[serde_json::Value], beta: bool) -> Option<(Version, &serde_json::Value)> {
    list.iter()
        .filter(|r| !r["draft"].as_bool().unwrap_or(false) && (beta || !r["prerelease"].as_bool().unwrap_or(false)))
        .filter_map(|r| parse_version(r["tag_name"].as_str()?).map(|v| (v, r)))
        .max_by(|a, b| a.0.cmp(&b.0))
}

/// base = https://api.github.com (เปลี่ยนได้ตอนเทสต์), resolve_sha = ตัวดึง checksum จากไฟล์ .sha256 ใน release
pub fn check_with(base: &str, repo: &str, beta: bool, current: &str, resolve_sha: &dyn Fn(&str) -> Option<String>) -> Result<UpdateInfo, UpdateError> {
    if !valid_repo(repo) {
        return Err(err("bad_repo", "The repository must look like owner/name, for example myname/acmr"));
    }
    let cur = parse_version(current).ok_or_else(|| err("bad_version", "The app version could not be read"))?;
    let v = if beta { http_json(&format!("{base}/repos/{repo}/releases?per_page=20"))? } else { serde_json::Value::Array(vec![http_json(&format!("{base}/repos/{repo}/releases/latest"))?]) };
    let list = v.as_array().cloned().unwrap_or_default();
    let Some((latest, rel)) = pick_release(&list, beta) else {
        return Err(err("not_found", "No release found. Publish a release on GitHub first"));
    };
    let mut info = UpdateInfo {
        available: false,
        current: current.trim().trim_start_matches(['v', 'V']).to_string(),
        latest: rel["tag_name"].as_str().unwrap_or("").trim_start_matches(['v', 'V']).to_string(),
        notes: rel["body"].as_str().unwrap_or("").chars().take(1500).collect(),
        published: rel["published_at"].as_str().unwrap_or("").to_string(),
        prerelease: rel["prerelease"].as_bool().unwrap_or(false),
        html_url: rel["html_url"].as_str().filter(|u| url::Url::parse(u).map(|u| github_host_ok(&u)).unwrap_or(false)).unwrap_or("").to_string(),
        ..Default::default()
    };
    if latest <= cur {
        return Ok(info);
    }
    let assets = rel["assets"].as_array().cloned().unwrap_or_default();
    let installer = assets.iter().find(|a| a["name"].as_str().map(|n| is_installer_name(n) && safe_file_name(n)).unwrap_or(false) && a["state"].as_str().map(|s| s == "uploaded").unwrap_or(true));
    let Some(asset) = installer else {
        return Err(err("no_installer", format!("Version {} is published but has no Windows installer (*-setup.exe) attached", info.latest)));
    };
    let name = asset["name"].as_str().unwrap_or("").to_string();
    let url = asset["browser_download_url"].as_str().unwrap_or("").to_string();
    if !url::Url::parse(&url).map(|u| github_host_ok(&u)).unwrap_or(false) {
        return Err(err("bad_asset", "The installer link is not on GitHub, so it was ignored"));
    }
    let mut sha = asset["digest"].as_str().and_then(|d| d.strip_prefix("sha256:")).unwrap_or("").to_ascii_lowercase();
    if !is_sha256(&sha) {
        sha.clear();
        let want = format!("{name}.sha256").to_ascii_lowercase();
        if let Some(sa) = assets.iter().find(|a| a["name"].as_str().map(|n| n.to_ascii_lowercase() == want).unwrap_or(false)) {
            if let Some(t) = sa["browser_download_url"].as_str().and_then(resolve_sha) {
                let first = t.split_whitespace().next().unwrap_or("").to_ascii_lowercase();
                if is_sha256(&first) {
                    sha = first;
                }
            }
        }
    }
    info.available = true;
    info.asset_name = name;
    info.asset_url = url;
    info.size = asset["size"].as_u64().unwrap_or(0);
    info.sha256 = sha;
    Ok(info)
}

pub fn check(repo: &str, beta: bool, current: &str) -> Result<UpdateInfo, UpdateError> {
    check_with(API, repo.trim(), beta, current, &|u| http_text(u))
}

/* ------------------------------------------------------------------ ดาวน์โหลด + ตรวจ checksum */

#[derive(Debug, Serialize, Clone, Default, PartialEq)]
pub struct Progress {
    pub state: String, // idle | downloading | ready | error
    pub done: u64,
    pub total: u64,
    pub error: String,
    pub version: String,
}
static PROGRESS: Mutex<Option<Progress>> = Mutex::new(None);
static READY: Mutex<Option<PathBuf>> = Mutex::new(None);

pub fn progress() -> Progress {
    PROGRESS.lock().ok().and_then(|g| g.clone()).unwrap_or(Progress { state: "idle".into(), ..Default::default() })
}
fn set_progress(f: impl FnOnce(&mut Progress)) {
    if let Ok(mut g) = PROGRESS.lock() {
        let p = g.get_or_insert_with(Progress::default);
        f(p);
    }
}

fn download_agent() -> ureq::Agent {
    ureq::AgentBuilder::new().redirects(0).timeout_connect(Duration::from_secs(10)).timeout_read(Duration::from_secs(30)).user_agent(UA).build()
}

/// ดาวน์โหลดทีละช่วงเปลี่ยนเส้นทาง (ตรวจโฮสต์ทุกช่วง) แล้วตรวจ SHA-256 ก่อนเปลี่ยนชื่อเป็น .exe
pub fn download_to(dir: &Path, url: &str, name: &str, sha256: &str, host_ok: &dyn Fn(&url::Url) -> bool) -> Result<PathBuf, UpdateError> {
    if !safe_file_name(name) || !is_installer_name(name) {
        return Err(err("bad_name", "The installer file name is not accepted"));
    }
    let sha = sha256.trim().to_ascii_lowercase();
    if !is_sha256(&sha) {
        return Err(err("no_checksum", "This release has no checksum for the installer, so the app will not install it. Ask the publisher to attach one"));
    }
    std::fs::create_dir_all(dir).map_err(|e| err("disk", format!("Could not create the update folder: {e}")))?;
    let mut cur = url::Url::parse(url).map_err(|_| err("bad_asset", "The installer link is not valid"))?;
    let agent = download_agent();
    let mut resp = None;
    for _ in 0..6 {
        if !host_ok(&cur) {
            return Err(err("bad_asset", "The download was sent somewhere other than GitHub, so it was stopped"));
        }
        match agent.get(cur.as_str()).call() {
            Ok(r) if (300..400).contains(&r.status()) => {
                let loc = r.header("Location").ok_or_else(|| err("network", "GitHub sent a broken redirect"))?.to_string();
                cur = cur.join(&loc).map_err(|_| err("network", "GitHub sent a broken redirect"))?;
            }
            Ok(r) => {
                resp = Some(r);
                break;
            }
            Err(ureq::Error::Status(c, _)) => return Err(err("github_error", format!("GitHub answered with HTTP {c} while downloading"))),
            Err(_) => return Err(err("network", "The download was interrupted. Check the internet connection")),
        }
    }
    let resp = resp.ok_or_else(|| err("network", "Too many redirects while downloading"))?;
    let total = resp.header("Content-Length").and_then(|v| v.parse::<u64>().ok()).unwrap_or(0);
    if total > MAX_BYTES {
        return Err(err("too_big", "The installer is larger than expected, so it was not downloaded"));
    }
    set_progress(|p| {
        p.total = total;
        p.done = 0;
    });
    let part = dir.join(format!("{name}.part"));
    let mut f = std::fs::File::create(&part).map_err(|e| err("disk", format!("Could not write the installer: {e}")))?;
    let mut hasher = Sha256::new();
    let mut rd = resp.into_reader();
    let mut buf = vec![0u8; 64 * 1024];
    let mut done = 0u64;
    loop {
        let n = match rd.read(&mut buf) {
            Ok(n) => n,
            Err(_) => {
                let _ = std::fs::remove_file(&part);
                return Err(err("network", "The download was interrupted. Check the internet connection"));
            }
        };
        if n == 0 {
            break;
        }
        done += n as u64;
        if done > MAX_BYTES {
            drop(f);
            let _ = std::fs::remove_file(&part);
            return Err(err("too_big", "The installer is larger than expected, so the download was stopped"));
        }
        hasher.update(&buf[..n]);
        if f.write_all(&buf[..n]).is_err() {
            drop(f);
            let _ = std::fs::remove_file(&part);
            return Err(err("disk", "Could not write the installer (is the disk full?)"));
        }
        set_progress(|p| p.done = done);
    }
    drop(f);
    let got: String = hasher.finalize().iter().map(|b| format!("{b:02x}")).collect();
    if got != sha || (total > 0 && done != total) {
        let _ = std::fs::remove_file(&part);
        return Err(err("checksum", "The downloaded file does not match the checksum published on GitHub. It was deleted. Try again, and report it if it keeps happening"));
    }
    let fin = dir.join(name);
    let _ = std::fs::remove_file(&fin);
    std::fs::rename(&part, &fin).map_err(|e| err("disk", format!("Could not finish the installer file: {e}")))?;
    Ok(fin)
}

/// ดาวน์โหลดจริง (เรียกจากเธรดเบื้องหลัง) บันทึกสถานะไว้ให้หน้าจอถาม
pub fn download(dir: &Path, url: &str, name: &str, sha256: &str, version: &str) -> Result<(), UpdateError> {
    if let Ok(mut r) = READY.lock() {
        *r = None;
    }
    set_progress(|p| *p = Progress { state: "downloading".into(), version: version.into(), ..Default::default() });
    // ลบตัวติดตั้งเก่าที่ค้างอยู่
    if let Ok(rd) = std::fs::read_dir(dir) {
        for e in rd.flatten() {
            let n = e.file_name().to_string_lossy().to_ascii_lowercase();
            if n.ends_with(".exe") || n.ends_with(".part") {
                let _ = std::fs::remove_file(e.path());
            }
        }
    }
    match download_to(dir, url, name, sha256, &github_host_ok) {
        Ok(p) => {
            if let Ok(mut r) = READY.lock() {
                *r = Some(p);
            }
            set_progress(|p| p.state = "ready".into());
            Ok(())
        }
        Err(e) => {
            set_progress(|p| {
                p.state = "error".into();
                p.error = e.message.clone();
            });
            Err(e)
        }
    }
}

/// เปิดตัวติดตั้งที่ผ่านการตรวจแล้ว ผู้เรียกต้องปิดโปรแกรมหลังจากนี้
pub fn install(dir: &Path) -> Result<(), UpdateError> {
    let path = READY.lock().ok().and_then(|g| g.clone()).ok_or_else(|| err("not_ready", "No verified installer is ready. Download the update first"))?;
    if path.parent() != Some(dir) || path.extension().and_then(|e| e.to_str()) != Some("exe") || !path.is_file() {
        return Err(err("not_ready", "The downloaded installer is missing. Download the update again"));
    }
    launch_installer(&path)
}

#[cfg(windows)]
fn launch_installer(path: &Path) -> Result<(), UpdateError> {
    // /P = แสดงแบบ passive, /R = เปิดโปรแกรมใหม่หลังติดตั้ง, /UPDATE = โหมดอัปเดต (ตัวติดตั้งของ Tauri; แฟลกที่ไม่รู้จักถูกข้าม)
    std::process::Command::new(path).args(["/P", "/R", "/UPDATE"]).spawn().map(|_| ()).map_err(|e| err("launch", format!("Windows would not start the installer: {e}")))
}
#[cfg(not(windows))]
fn launch_installer(_path: &Path) -> Result<(), UpdateError> {
    Err(err("windows_only", "Installing updates works on Windows only"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};
    use std::net::TcpListener;
    use std::sync::Arc;

    fn v(s: &str) -> Version {
        parse_version(s).unwrap()
    }

    #[test]
    fn versions_compare_like_semver() {
        assert!(v("0.3.1") > v("0.3.0"));
        assert!(v("v0.10.0") > v("0.9.9"));
        assert!(v("1.0.0") > v("1.0.0-beta.2"));
        assert!(v("1.0.0-beta.10") > v("1.0.0-beta.2"));
        assert!(v("1.0.0-beta.1") > v("1.0.0-alpha.9"));
        assert!(v("1.0") == v("1.0.0"));
        assert_eq!(v("0.3.0+build5"), v("0.3.0"));
        for bad in ["", "x", "1.2.3.4", "1..2", "-1", "1.a.0"] {
            assert!(parse_version(bad).is_none(), "{bad}");
        }
    }

    #[test]
    fn inputs_are_validated() {
        assert!(valid_repo("GongZlemonzcyths/Skibidi-Super-X") && valid_repo("a/b.c_d"));
        for bad in ["", "abc", "a/b/c", "/b", "a/", "../x", "a b/c", "a/.hidden", "a/b?x=1"] {
            assert!(!valid_repo(bad), "{bad}");
        }
        let ok = |s: &str| github_host_ok(&url::Url::parse(s).unwrap());
        assert!(ok("https://github.com/o/r/releases/download/v1/a.exe"));
        assert!(ok("https://objects.githubusercontent.com/x"));
        assert!(ok("https://release-assets.githubusercontent.com/x"));
        assert!(!ok("http://github.com/x"));
        assert!(!ok("https://github.com.evil.com/x"));
        assert!(!ok("https://evilgithubusercontent.com/x"));
        assert!(!ok("https://githubusercontent.com/x"));
        assert!(!ok("https://github.com:8443/x"));
        assert!(!ok("https://u@github.com/x"));
        assert!(is_installer_name("acmr_0.3.1_x64-setup.exe") && !is_installer_name("acmr.exe") && !is_installer_name("x-setup.exe.sig"));
        // ชื่อตัวติดตั้งของโปรแกรมนี้ ทั้งแบบที่ Tauri สร้าง (มีเว้นวรรค) และแบบที่ GitHub เปลี่ยนเว้นวรรคเป็นจุด
        for n in ["Skibidi Super X Account Manager_0.3.1_x64-setup.exe", "Skibidi.Super.X.Account.Manager_0.3.1_x64-setup.exe"] {
            assert!(is_installer_name(n) && safe_file_name(n));
        }
        assert!(safe_file_name("acmr_0.3.1_x64-setup.exe") && !safe_file_name("..\\x-setup.exe") && !safe_file_name("a/b-setup.exe"));
    }

    // เซิร์ฟเวอร์จำลอง: router(path) -> (status, headers, body bytes)
    type Reply = (u16, Vec<(String, String)>, Vec<u8>);
    fn serve(router: impl Fn(&str, &str) -> Reply + Send + 'static) -> String {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}", l.local_addr().unwrap());
        let b2 = base.clone();
        std::thread::spawn(move || {
            for s in l.incoming() {
                let Ok(mut s) = s else { break };
                let mut rd = BufReader::new(s.try_clone().unwrap());
                let mut first = String::new();
                let _ = rd.read_line(&mut first);
                loop {
                    let mut line = String::new();
                    if rd.read_line(&mut line).unwrap_or(0) == 0 || line == "\r\n" {
                        break;
                    }
                }
                let path = first.split_whitespace().nth(1).unwrap_or("").to_string();
                let (code, hdr, body) = router(&path, &b2);
                let mut out = format!("HTTP/1.1 {code} X\r\nConnection: close\r\nContent-Length: {}\r\n", body.len());
                for (k, v) in hdr {
                    out.push_str(&format!("{k}: {v}\r\n"));
                }
                out.push_str("\r\n");
                let _ = s.write_all(out.as_bytes());
                let _ = s.write_all(&body);
            }
        });
        base
    }
    fn json(code: u16, v: serde_json::Value) -> Reply {
        (code, vec![], v.to_string().into_bytes())
    }
    fn rel(tag: &str, pre: bool, assets: serde_json::Value) -> serde_json::Value {
        serde_json::json!({"tag_name": tag, "draft": false, "prerelease": pre, "body": "notes", "published_at": "2026-12-20T00:00:00Z", "html_url": format!("https://github.com/o/r/releases/tag/{tag}"), "assets": assets})
    }
    fn asset(name: &str, digest: Option<&str>) -> serde_json::Value {
        let mut a = serde_json::json!({"name": name, "state": "uploaded", "size": 1234, "browser_download_url": format!("https://github.com/o/r/releases/download/x/{name}")});
        if let Some(d) = digest {
            a["digest"] = d.into();
        }
        a
    }
    const SHA: &str = "1111111111111111111111111111111111111111111111111111111111111111";

    #[test]
    fn newer_release_is_found_with_installer_and_digest() {
        let base = serve(|p, _| {
            assert_eq!(p, "/repos/o/r/releases/latest");
            json(200, rel("v0.4.0", false, serde_json::json!([asset("acmr_0.4.0_x64.msi", None), asset("acmr_0.4.0_x64-setup.exe", Some(&format!("sha256:{SHA}")))])))
        });
        let i = check_with(&base, "o/r", false, "0.3.0", &|_| None).unwrap();
        assert!(i.available);
        assert_eq!((i.latest.as_str(), i.current.as_str()), ("0.4.0", "0.3.0"));
        assert_eq!(i.asset_name, "acmr_0.4.0_x64-setup.exe");
        assert_eq!(i.sha256, SHA);
        assert_eq!(i.size, 1234);
    }

    #[test]
    fn same_or_older_release_is_not_an_update() {
        let base = serve(|_, _| json(200, rel("v0.3.0", false, serde_json::json!([]))));
        let i = check_with(&base, "o/r", false, "0.3.0", &|_| None).unwrap();
        assert!(!i.available && i.latest == "0.3.0");
    }

    #[test]
    fn checksum_can_come_from_a_sha256_file_and_missing_is_reported_empty() {
        let mut a = asset("acmr_0.4.0_x64-setup.exe", None);
        a["name"] = "acmr_0.4.0_x64-setup.exe".into();
        let sidecar = serde_json::json!({"name": "acmr_0.4.0_x64-setup.exe.sha256", "state": "uploaded", "browser_download_url": "https://github.com/o/r/releases/download/x/s.sha256"});
        let (a2, s2) = (a.clone(), sidecar.clone());
        let base = serve(move |_, _| json(200, rel("v0.4.0", false, serde_json::json!([a2.clone(), s2.clone()]))));
        let i = check_with(&base, "o/r", false, "0.3.0", &|_| Some(format!("{}  acmr_0.4.0_x64-setup.exe\n", SHA.to_uppercase()))).unwrap();
        assert_eq!(i.sha256, SHA);
        let i = check_with(&base, "o/r", false, "0.3.0", &|_| Some("garbage".into())).unwrap();
        assert_eq!(i.sha256, "");
        let base2 = serve(move |_, _| json(200, rel("v0.4.0", false, serde_json::json!([a.clone()]))));
        assert_eq!(check_with(&base2, "o/r", false, "0.3.0", &|_| None).unwrap().sha256, "");
    }

    #[test]
    fn beta_channel_sees_prereleases_and_stable_does_not() {
        let base = serve(|p, _| {
            if p.starts_with("/repos/o/r/releases?") {
                json(200, serde_json::json!([rel("v0.5.0-beta.1", true, serde_json::json!([asset("a_x64-setup.exe", Some(&format!("sha256:{SHA}")))])), rel("v0.4.0", false, serde_json::json!([asset("a_x64-setup.exe", Some(&format!("sha256:{SHA}")))])), {"tag_name":"v9.0.0","draft":true,"prerelease":false,"assets":[]}]))
            } else {
                json(200, rel("v0.4.0", false, serde_json::json!([asset("a_x64-setup.exe", Some(&format!("sha256:{SHA}")))])))
            }
        });
        let b = check_with(&base, "o/r", true, "0.3.0", &|_| None).unwrap();
        assert_eq!((b.latest.as_str(), b.prerelease), ("0.5.0-beta.1", true));
        let s = check_with(&base, "o/r", false, "0.3.0", &|_| None).unwrap();
        assert_eq!(s.latest, "0.4.0");
        // ผู้ใช้ Beta ที่ติดตั้ง 0.5.0-beta.1 อยู่แล้ว ไม่ต้องอัปเดต
        assert!(!check_with(&base, "o/r", true, "0.5.0-beta.1", &|_| None).unwrap().available);
    }

    #[test]
    fn errors_are_clear() {
        assert_eq!(check_with("http://127.0.0.1:1", "o/r", false, "0.3.0", &|_| None).unwrap_err().code, "network");
        assert_eq!(check_with("http://x", "bad repo", false, "0.3.0", &|_| None).unwrap_err().code, "bad_repo");
        let b404 = serve(|_, _| json(404, serde_json::json!({})));
        assert_eq!(check_with(&b404, "o/r", false, "0.3.0", &|_| None).unwrap_err().code, "not_found");
        let b403 = serve(|_, _| json(403, serde_json::json!({})));
        assert_eq!(check_with(&b403, "o/r", false, "0.3.0", &|_| None).unwrap_err().code, "rate_limited");
        let none = serve(|_, _| json(200, rel("v0.4.0", false, serde_json::json!([asset("notes.txt", None)]))));
        assert_eq!(check_with(&none, "o/r", false, "0.3.0", &|_| None).unwrap_err().code, "no_installer");
        let evil = serve(|_, _| {
            let mut a = asset("a_x64-setup.exe", Some(&format!("sha256:{SHA}")));
            a["browser_download_url"] = "https://evil.example.com/a_x64-setup.exe".into();
            json(200, rel("v0.4.0", false, serde_json::json!([a])))
        });
        assert_eq!(check_with(&evil, "o/r", false, "0.3.0", &|_| None).unwrap_err().code, "bad_asset");
    }

    fn sha_of(b: &[u8]) -> String {
        Sha256::digest(b).iter().map(|x| format!("{x:02x}")).collect()
    }
    fn tmp(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("acmr-upd-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        d
    }
    const ANY: &dyn Fn(&url::Url) -> bool = &|_| true;

    #[test]
    fn download_verifies_checksum_and_follows_redirects() {
        let body: Vec<u8> = (0..200_000u32).map(|i| (i % 251) as u8).collect();
        let b2 = body.clone();
        let base = serve(move |p, base| {
            if p == "/start" {
                (302, vec![("Location".into(), format!("{base}/real"))], vec![])
            } else {
                (200, vec![], b2.clone())
            }
        });
        let d = tmp("ok");
        let f = download_to(&d, &format!("{base}/start"), "acmr_1_x64-setup.exe", &sha_of(&body), ANY).unwrap();
        assert_eq!(std::fs::read(&f).unwrap(), body);
        assert!(!d.join("acmr_1_x64-setup.exe.part").exists());
        // checksum ผิด -> ลบไฟล์ ไม่เหลือตัวติดตั้ง
        let d2 = tmp("bad");
        let e = download_to(&d2, &format!("{base}/real"), "acmr_1_x64-setup.exe", SHA, ANY).unwrap_err();
        assert_eq!(e.code, "checksum");
        assert!(std::fs::read_dir(&d2).unwrap().count() == 0);
        let _ = std::fs::remove_dir_all(&d);
        let _ = std::fs::remove_dir_all(&d2);
    }

    #[test]
    fn download_refuses_missing_checksum_bad_names_and_foreign_redirects() {
        let base = serve(|p, base| if p == "/hop" { (302, vec![("Location".into(), "https://evil.example.com/x".into())], vec![]) } else { let _ = base; (200, vec![], b"abc".to_vec()) });
        let d = tmp("refuse");
        assert_eq!(download_to(&d, &format!("{base}/a"), "a-setup.exe", "", ANY).unwrap_err().code, "no_checksum");
        assert_eq!(download_to(&d, &format!("{base}/a"), "a.exe", SHA, ANY).unwrap_err().code, "bad_name");
        assert_eq!(download_to(&d, &format!("{base}/a"), "../a-setup.exe", SHA, ANY).unwrap_err().code, "bad_name");
        // โฮสต์แรกต้องผ่านด้วย: อนุญาตเฉพาะ 127.0.0.1 แล้วเจอ redirect ไป evil
        let only_local: &dyn Fn(&url::Url) -> bool = &|u| u.host_str() == Some("127.0.0.1");
        assert_eq!(download_to(&d, &format!("{base}/hop"), "a-setup.exe", SHA, only_local).unwrap_err().code, "bad_asset");
        assert_eq!(download_to(&d, "https://evil.example.com/a-setup.exe", "a-setup.exe", SHA, &github_host_ok).unwrap_err().code, "bad_asset");
        let _ = std::fs::remove_dir_all(&d);
    }

    #[test]
    fn install_needs_a_verified_file_in_our_folder() {
        let d = tmp("inst");
        std::fs::create_dir_all(&d).unwrap();
        *READY.lock().unwrap() = None;
        assert_eq!(install(&d).unwrap_err().code, "not_ready");
        let stray = std::env::temp_dir().join(format!("stray-{}-setup.exe", std::process::id()));
        std::fs::write(&stray, b"x").unwrap();
        *READY.lock().unwrap() = Some(stray.clone());
        assert_eq!(install(&d).unwrap_err().code, "not_ready"); // อยู่นอกโฟลเดอร์อัปเดต
        let _ = std::fs::remove_file(stray);
        let _ = std::fs::remove_dir_all(&d);
        *READY.lock().unwrap() = None;
        let _ = Arc::new(0);
    }
}
