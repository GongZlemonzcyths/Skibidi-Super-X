//! หน้าต่าง "Login with Roblox" ในโปรแกรม (วันที่ 4)
//!
//! ใช้ได้ 2 แบบ: ผู้ใช้พิมพ์เองในหน้า Roblox จริง หรือให้โปรแกรมกรอกชื่อ/รหัสผ่านที่บันทึกไว้ให้ (autofill.js)
//! รหัสผ่านถอดรหัสในฝั่ง Rust และใส่ลงเฉพาะหน้าล็อกอินของ www.roblox.com · captcha และรหัส 2 ขั้นตอนผู้ใช้ทำเอง
//! หลังล็อกอินสำเร็จ อ่านเฉพาะ cookie `.ROBLOSECURITY` ของหน้าต่างนั้น → ถาม Roblox ว่าเป็นบัญชีไหน →
//! เข้ารหัสด้วย DPAPI ในฝั่ง Rust → ส่งกลับให้หน้าจอเฉพาะ "ข้อความที่เข้ารหัสแล้ว" + ชื่อผู้ใช้ แล้วปิดหน้าต่างและลบข้อมูลของหน้าต่างนั้นทิ้ง
//!
//! ความปลอดภัย:
//!  - หน้าต่างใช้โฟลเดอร์ข้อมูลแยกต่อครั้ง + โหมด incognito ไม่ปนกับหน้าต่างหลักหรือการล็อกอินครั้งก่อน
//!  - เปิดได้เฉพาะ https://*.roblox.com (กัน redirect ไปเว็บปลอม); popup ถูกปฏิเสธ
//!  - หน้าเว็บในหน้าต่างนี้ไม่มีสิทธิ์เรียกคำสั่งของโปรแกรม (ไม่มี capability สำหรับหน้าต่างนี้)
//!  - มีหน้าต่างล็อกอินได้ครั้งละหนึ่งหน้าต่าง และคำสั่งทำงานกับหน้าต่างนั้นเท่านั้น (ไม่รับชื่อหน้าต่างจากหน้าจอ)
//! ข้อจำกัด: ล็อกอินผ่าน Google/Apple ไม่รองรับ (ต้องเปิดหน้าเว็บอื่น) ใช้ชื่อผู้ใช้+รหัสผ่านของ Roblox

use crate::identity::{fetch_identity, VerifyError, USERS_API};
use crate::launch::LaunchError;
use crate::secrets;
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::webview::NewWindowResponse;
use tauri::{AppHandle, Manager, Runtime, Url, WebviewUrl, WebviewWindowBuilder};

pub const LOGIN_URL: &str = "https://www.roblox.com/login";
const COOKIE_URL: &str = "https://www.roblox.com/";
pub const COOKIE_NAME: &str = ".ROBLOSECURITY";
const SESSIONS_DIR: &str = "login-sessions";
/// ถามชื่อบัญชีจาก Roblox ไม่ถี่กว่านี้ (กันยิงรัวถ้า cookie ยังไม่ผ่าน)
const CHECK_EVERY: Duration = Duration::from_secs(2);

const FILL_JS: &str = include_str!("autofill.js");

/* ------------------------------------------------------------------ ส่วนที่ไม่ขึ้นกับ Tauri (มีเทสต์) */

/// สคริปต์กรอกฟอร์มของบัญชีหนึ่ง: ค่าถูกใส่เป็น JSON จึงไม่หลุดออกมาเป็นโค้ดไม่ว่ารหัสผ่านมีอักขระอะไร
pub fn fill_script(username: &str, password: &str) -> String {
    format!("{}({});", FILL_JS.trim_end(), serde_json::json!({ "u": username, "p": password }))
}

/// หน้าต่างล็อกอินไปได้เฉพาะ https://*.roblox.com (พอร์ตปกติ ไม่มี user:pass ใน URL)
pub fn allowed_navigation(url: &Url) -> bool {
    if url.scheme() == "about" {
        return url.as_str() == "about:blank";
    }
    if url.scheme() != "https" || !url.username().is_empty() || url.password().is_some() || url.port().is_some() {
        return false;
    }
    match url.host_str() {
        Some(h) => h == "roblox.com" || h.ends_with(".roblox.com"),
        None => false,
    }
}

pub fn is_valid_cookie_value(v: &str) -> bool {
    v.len() >= 60 && crate::launch::cookie_ok(v)
}

/// หา cookie เซสชันจากรายการ (ชื่อ, ค่า) ของหน้าต่างล็อกอิน
pub fn find_session_cookie<'a, I: IntoIterator<Item = (&'a str, &'a str)>>(cookies: I) -> Option<String> {
    cookies
        .into_iter()
        .find(|(n, v)| *n == COOKIE_NAME && is_valid_cookie_value(v.trim()))
        .map(|(_, v)| v.trim().to_string())
}

/// ลบโฟลเดอร์ข้อมูลของหน้าต่างล็อกอิน (WebView2 อาจยังล็อกไฟล์อยู่สักพัก จึงลองซ้ำ) ไม่ลบอะไรนอกโฟลเดอร์ที่ชื่อ login-sessions
fn remove_dir_later(dir: PathBuf) {
    if dir.parent().and_then(|p| p.file_name()).map_or(true, |n| n != SESSIONS_DIR) {
        return;
    }
    std::thread::spawn(move || {
        for i in 1..=8u64 {
            std::thread::sleep(Duration::from_millis(1500 * i.min(4)));
            if std::fs::remove_dir_all(&dir).is_ok() || !dir.exists() {
                return;
            }
        }
    });
}

/// เรียกตอนเปิดโปรแกรม: ลบข้อมูลล็อกอินที่ค้างจากครั้งก่อน (ปิดโปรแกรมกลางคัน ฯลฯ)
pub fn cleanup_sessions_dir(dir: &Path) {
    if dir.file_name().map_or(false, |n| n == SESSIONS_DIR) && dir.is_dir() {
        let _ = std::fs::remove_dir_all(dir);
    }
}

#[derive(Debug, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct LoginPoll {
    /// "waiting" (ยังไม่ล็อกอิน) | "closed" (ผู้ใช้ปิดหน้าต่าง/ไม่มีหน้าต่าง) | "done"
    pub state: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub user_id: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub display_name: Option<String>,
    /// cookie ที่เข้ารหัส DPAPI แล้ว (base64) — ไม่ใช่ cookie จริง
    #[serde(skip_serializing_if = "Option::is_none")]
    pub blob: Option<String>,
}

impl LoginPoll {
    fn waiting() -> Self {
        Self { state: "waiting", ..Default::default() }
    }
    fn closed() -> Self {
        Self { state: "closed", ..Default::default() }
    }
}

/* ------------------------------------------------------------------ หน้าต่างจริง */

struct Session {
    label: String,
    dir: PathBuf,
}

static SESSION: Mutex<Option<Session>> = Mutex::new(None);
static COUNTER: AtomicU64 = AtomicU64::new(0);
static LAST_CHECK: Mutex<Option<Instant>> = Mutex::new(None);

fn end_session<R: Runtime>(app: &AppHandle<R>) {
    let s = SESSION.lock().ok().and_then(|mut g| g.take());
    if let Some(s) = s {
        if let Some(w) = app.get_webview_window(&s.label) {
            let _ = w.destroy();
        }
        remove_dir_later(s.dir);
    }
}

/// เปิดหน้าต่างล็อกอิน (ปิดอันเก่าก่อนถ้ามี) — ต้องเรียกจาก async command (บน Windows ห้ามเรียกใน sync command)
/// account = (ชื่อผู้ใช้, รหัสผ่าน) ถ้าต้องการให้กรอกให้
pub fn start<R: Runtime>(app: &AppHandle<R>, account: Option<(&str, &str)>) -> Result<(), String> {
    end_session(app);
    let root = app.path().app_local_data_dir().map_err(|e| format!("Could not find the app data folder: {e}"))?.join(SESSIONS_DIR);
    let n = COUNTER.fetch_add(1, Ordering::Relaxed) + 1;
    let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0);
    let dir = root.join(format!("s{n}-{stamp}"));
    std::fs::create_dir_all(&dir).map_err(|e| format!("Could not prepare the login window: {e}"))?;
    let label = format!("login-{n}");
    let url: Url = LOGIN_URL.parse().map_err(|_| "internal error: bad login address".to_string())?;

    let title = match account {
        Some((user, _)) => format!("Log in to Roblox - {user}"),
        None => "Log in to Roblox".to_string(),
    };
    let mut builder = WebviewWindowBuilder::new(app, label.clone(), WebviewUrl::External(url))
        .title(title)
        .inner_size(520.0, 780.0)
        .center()
        .incognito(true)
        .data_directory(dir.clone())
        .on_navigation(|u| allowed_navigation(u))
        .on_new_window(|_url, _features| NewWindowResponse::Deny);
    if let Some((user, password)) = account {
        builder = builder.initialization_script(fill_script(user, password).as_str());
    }
    match builder.build() {
        Ok(win) => {
            let _ = win.set_focus();
            if let Ok(mut g) = SESSION.lock() {
                *g = Some(Session { label, dir });
            }
            if let Ok(mut g) = LAST_CHECK.lock() {
                *g = None;
            }
            Ok(())
        }
        Err(e) => {
            remove_dir_later(dir);
            Err(format!("Could not open the login window: {e}"))
        }
    }
}

/// ถามว่าผู้ใช้ล็อกอินเสร็จหรือยัง (หน้าจอเรียกทุก ~1.5 วินาที) — ต้องเรียกจาก async command
pub fn poll<R: Runtime>(app: &AppHandle<R>, users_api: &str) -> Result<LoginPoll, LaunchError> {
    let label = SESSION.lock().ok().and_then(|g| g.as_ref().map(|s| s.label.clone()));
    let Some(label) = label else { return Ok(LoginPoll::closed()) };
    let Some(win) = app.get_webview_window(&label) else {
        end_session(app);
        return Ok(LoginPoll::closed());
    };
    let url: Url = COOKIE_URL.parse().map_err(|_| LaunchError::new("internal", "bad cookie address"))?;
    let cookies = win
        .cookies_for_url(url)
        .map_err(|e| LaunchError::new("cookies", format!("Could not read the login window: {e}")))?;
    let Some(cookie) = find_session_cookie(cookies.iter().map(|c| (c.name(), c.value()))) else {
        return Ok(LoginPoll::waiting());
    };

    // มี cookie แล้ว: ถาม Roblox ว่าเป็นบัญชีไหน (ไม่ถี่เกินไป)
    if let Ok(mut g) = LAST_CHECK.lock() {
        if g.map_or(false, |t| t.elapsed() < CHECK_EVERY) {
            return Ok(LoginPoll::waiting());
        }
        *g = Some(Instant::now());
    }
    match fetch_identity(users_api, &cookie) {
        Ok(id) => {
            // ถ้า Roblox หมุนคุกกี้ระหว่างตรวจ ให้บันทึกตัวล่าสุด
            let blob = secrets::protect_text(&crate::session::latest(&cookie)).map_err(|_| LaunchError::new("encrypt_failed", "Could not encrypt the cookie with Windows DPAPI"))?;
            end_session(app);
            Ok(LoginPoll { state: "done", user_id: Some(id.user_id), name: Some(id.name), display_name: Some(id.display_name), blob: Some(blob) })
        }
        // cookie ยังไม่ใช่ของบัญชีที่ล็อกอินเสร็จ หรือโดนจำกัดความถี่ -> รอต่อ
        Err(VerifyError::Invalid) | Err(VerifyError::RateLimited) => Ok(LoginPoll::waiting()),
        Err(e) => Err(e.into_api()),
    }
}

/// ปิดหน้าต่างล็อกอิน (ผู้ใช้กดยกเลิก)
pub fn cancel<R: Runtime>(app: &AppHandle<R>) {
    end_session(app);
}

pub fn users_api() -> &'static str {
    USERS_API
}

#[cfg(test)]
mod tests {
    use super::*;

    fn u(s: &str) -> Url {
        s.parse().unwrap()
    }

    #[test]
    fn navigation_allows_only_roblox_https() {
        assert!(allowed_navigation(&u("https://www.roblox.com/login")));
        assert!(allowed_navigation(&u("https://roblox.com/home")));
        assert!(allowed_navigation(&u("https://auth.roblox.com/v2/login")));
        assert!(allowed_navigation(&u("https://apis.roblox.com/x?y=1#z")));
        assert!(allowed_navigation(&u("about:blank")));
        // เว็บอื่นหรือเลียนแบบชื่อ
        assert!(!allowed_navigation(&u("http://www.roblox.com/login")));
        assert!(!allowed_navigation(&u("https://roblox.com.evil.com/login")));
        assert!(!allowed_navigation(&u("https://evilroblox.com/")));
        assert!(!allowed_navigation(&u("https://www.roblox.com@evil.com/")));
        assert!(!allowed_navigation(&u("https://user:pw@www.roblox.com/")));
        assert!(!allowed_navigation(&u("https://www.roblox.com:8443/")));
        assert!(!allowed_navigation(&u("https://accounts.google.com/")));
        assert!(!allowed_navigation(&u("file:///C:/Windows/win.ini")));
        assert!(!allowed_navigation(&u("javascript:alert(1)")));
        assert!(!allowed_navigation(&u("about:srcdoc")));
        assert!(!allowed_navigation(&u("data:text/html,hi")));
        assert!(!allowed_navigation(&u("https://127.0.0.1/")));
    }

    const OK: &str = "_|WARNING:-DO-NOT-SHARE-THIS.--Sharing-this-will-allow-someone-to-log-in-as-you.|_ABCDEF0123456789";

    #[test]
    fn session_cookie_is_found_by_name_and_shape() {
        let list = [("RBXEventTrackerV2", "x"), ("GuestData", "UserID=-1"), (COOKIE_NAME, OK)];
        assert_eq!(find_session_cookie(list.iter().copied()), Some(OK.to_string()));
        assert_eq!(find_session_cookie([(COOKIE_NAME, " ")]), None);
        assert_eq!(find_session_cookie([(COOKIE_NAME, "short")]), None);
        assert_eq!(find_session_cookie([("other", OK)]), None);
        // ตัวแรกที่ใช้ไม่ได้ ข้ามไปตัวถัดไป
        assert_eq!(find_session_cookie([(COOKIE_NAME, "bad"), (COOKIE_NAME, OK)]), Some(OK.to_string()));
        // มีช่องว่างหัวท้าย: ตัดออก
        assert_eq!(find_session_cookie([(COOKIE_NAME, format!(" {OK} ").as_str())]), Some(OK.to_string()));
        // อักขระที่ใช้ใน header ไม่ได้
        let evil = format!("{OK};x=1");
        assert_eq!(find_session_cookie([(COOKIE_NAME, evil.as_str())]), None);
    }

    #[test]
    fn fill_script_keeps_the_password_inside_a_string() {
        let pw = "a\"b\\c');alert(1);//\n</script>:ท";
        let s = fill_script("Some_User", pw);
        let start = s.rfind("({").unwrap() + 1;
        let json: serde_json::Value = serde_json::from_str(&s[start..s.len() - 2]).unwrap();
        assert_eq!(json["u"], "Some_User");
        assert_eq!(json["p"], pw);
        // กรอกเฉพาะหน้า Roblox จริง
        assert!(s.contains("location.hostname !== 'www.roblox.com'"));
    }

    #[test]
    fn poll_struct_hides_empty_fields() {
        let v = serde_json::to_value(LoginPoll::waiting()).unwrap();
        assert_eq!(v, serde_json::json!({"state": "waiting"}));
        let d = LoginPoll { state: "done", user_id: Some(5), name: Some("A".into()), display_name: Some("B".into()), blob: Some("zz".into()) };
        let v = serde_json::to_value(d).unwrap();
        assert_eq!(v["userId"], 5);
        assert_eq!(v["displayName"], "B");
        assert_eq!(v["blob"], "zz");
    }

    #[test]
    fn cleanup_only_touches_the_sessions_folder() {
        let base = std::env::temp_dir().join(format!("acmr-login-test-{}", std::process::id()));
        let sess = base.join(SESSIONS_DIR);
        std::fs::create_dir_all(sess.join("s1-1")).unwrap();
        std::fs::write(sess.join("s1-1").join("f.txt"), "x").unwrap();
        let other = base.join("keep");
        std::fs::create_dir_all(&other).unwrap();
        // โฟลเดอร์ชื่ออื่น: ไม่ลบ
        cleanup_sessions_dir(&other);
        assert!(other.exists());
        cleanup_sessions_dir(&sess);
        assert!(!sess.exists());
        assert!(other.exists());
        let _ = std::fs::remove_dir_all(&base);
    }

    #[test]
    fn remove_later_refuses_foreign_dirs() {
        let base = std::env::temp_dir().join(format!("acmr-login-test2-{}", std::process::id()));
        let foreign = base.join("not-sessions").join("child");
        std::fs::create_dir_all(&foreign).unwrap();
        remove_dir_later(foreign.clone());
        std::thread::sleep(Duration::from_millis(100));
        assert!(foreign.exists());
        let _ = std::fs::remove_dir_all(&base);
    }
}
