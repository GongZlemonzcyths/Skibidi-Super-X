mod applog;
mod backup;
mod clients;
mod diag;
mod files;
mod identity;
mod launch;
mod lock;
mod login;
mod multi_instance;
mod rbxops;
mod roblox;
mod secrets;
mod session;
mod storage;
mod system;
mod updater;
mod webhook;

use serde_json::{json, Value};
use std::path::PathBuf;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager};

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| format!("หาโฟลเดอร์ข้อมูลไม่เจอ: {e}"))
}

/// ข้อมูลพื้นฐานของโปรแกรม (แสดงในหน้า Settings / Dashboard)
#[tauri::command]
fn app_info(app: AppHandle) -> Result<Value, String> {
    let dir = data_dir(&app)?;
    Ok(json!({
        "name": app.package_info().name.clone(),
        "version": app.package_info().version.to_string(),
        "dataDir": dir.to_string_lossy().to_string(),
        "schemaVersion": storage::SCHEMA_VERSION,
        "minimized": system::started_minimized(std::env::args()),
    }))
}

#[tauri::command]
fn load_store(app: AppHandle) -> Result<Value, String> {
    storage::load(&data_dir(&app)?)
}

#[tauri::command]
fn save_store(app: AppHandle, store: Value) -> Result<(), String> {
    storage::save(&data_dir(&app)?, &store)
}

/// เข้ารหัสข้อความ (รหัสผ่าน/Cookie) ด้วย DPAPI -> base64
#[tauri::command]
fn protect_text(text: String) -> Result<String, String> {
    secrets::protect_text(&text)
}

/// เข้ารหัสหลายข้อความในครั้งเดียว (ใช้ตอน Import หลายบัญชี)
#[tauri::command]
fn protect_many(texts: Vec<String>) -> Result<Vec<String>, String> {
    texts.iter().map(|t| secrets::protect_text(t)).collect()
}

/// ถอดรหัส base64 -> ข้อความเดิม (ใช้ตอนกดดูรหัสผ่าน และตอน Launch ในวันถัดไป)
#[tauri::command]
fn unprotect_text(blob: String) -> Result<String, String> {
    secrets::unprotect_text(&blob)
}

/// เขียนไฟล์ Export ลง Documents\Skibidi Super X Account Manager\Exports แล้วคืนตำแหน่งไฟล์
#[tauri::command]
fn export_file(app: AppHandle, file_name: String, content: String) -> Result<String, String> {
    let docs = app
        .path()
        .document_dir()
        .map_err(|e| format!("หาโฟลเดอร์ Documents ไม่เจอ: {e}"))?;
    let dir = docs.join("Skibidi Super X Account Manager").join("Exports");
    let path = files::write_export(&dir, &file_name, &content)?;
    Ok(path.to_string_lossy().to_string())
}

/// เปิดเกมด้วยบัญชีที่บันทึกไว้ — cookie ถูกถอดรหัสในฝั่ง Rust เท่านั้น ไม่ส่งกลับไปที่หน้าจอ
#[tauri::command]
async fn launch_roblox(cookie_blob: String, target: String) -> Result<launch::LaunchOk, launch::LaunchError> {
    let joined = tauri::async_runtime::spawn_blocking(move || {
        let cookie = secrets::unprotect_text(&cookie_blob)
            .map_err(|_| launch::LaunchError::new("decrypt_failed", "Could not decrypt the saved cookie on this PC. Add it again via Edit"))?;
        launch::launch(&cookie, &target)
    })
    .await
    .map_err(|e| launch::LaunchError::new("internal", e.to_string()))?;
    joined
}

/// ต่ออายุการเข้าสู่ระบบของบัญชีเดียว (ให้ Roblox ออกคุกกี้ใหม่)
#[tauri::command]
async fn refresh_cookie(cookie_blob: String) -> Result<launch::Refreshed, launch::LaunchError> {
    tauri::async_runtime::spawn_blocking(move || {
        let cookie = secrets::unprotect_text(&cookie_blob)
            .map_err(|_| launch::LaunchError::new("decrypt_failed", "Could not decrypt the saved cookie on this PC. Add it again via Edit"))?;
        launch::refresh(&cookie)
    })
    .await
    .map_err(|e| launch::LaunchError::new("internal", e.to_string()))?
}

#[derive(serde::Serialize)]
struct Rotated {
    from: String,
    to: String,
}

/// คุกกี้ที่ Roblox หมุนใหม่ระหว่างใช้งาน -> ส่งกลับเป็นข้อความเข้ารหัส DPAPI ให้หน้าจอบันทึกแทนของเดิม
#[tauri::command]
async fn cookie_sync(blobs: Vec<String>) -> Result<Vec<Rotated>, String> {
    if session::is_empty() {
        return Ok(Vec::new());
    }
    tauri::async_runtime::spawn_blocking(move || {
        blobs
            .into_iter()
            .filter_map(|from| {
                let plain = secrets::unprotect_text(&from).ok()?;
                let new = session::latest(plain.trim());
                if new == plain.trim() {
                    return None;
                }
                let to = secrets::protect_text(&new).ok()?;
                Some(Rotated { from, to })
            })
            .collect()
    })
    .await
    .map_err(|e| e.to_string())
}

/// เปิด/ปิดโหมด Multi-Instance (ทดลอง)
#[tauri::command]
fn set_multi_instance(enabled: bool) -> Result<multi_instance::MultiStatus, String> {
    multi_instance::set(enabled)
}

/* ------------------------------------------------------------------ Roblox client ที่เปิดอยู่ (วันที่ 4) */

/// รายการ Roblox client ที่เปิดอยู่ + CPU/RAM (เรียกทุกไม่กี่วินาทีจากหน้าจอ) พร้อมใช้นโยบายประหยัดทรัพยากร
#[tauri::command]
async fn list_clients(prio: bool, saver: bool) -> Result<clients::Snapshot, String> {
    tauri::async_runtime::spawn_blocking(move || clients::list(clients::Policy { prio, saver }))
        .await
        .map_err(|e| e.to_string())?
}

/// จำนวน Roblox client ที่เปิดอยู่ตอนนี้ (ใช้เตือนก่อนเปิด Multi-Instance)
#[tauri::command]
async fn roblox_running() -> Result<usize, String> {
    tauri::async_runtime::spawn_blocking(clients::count).await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn focus_client(pid: u32) -> Result<bool, String> {
    tauri::async_runtime::spawn_blocking(move || clients::focus(pid)).await.map_err(|e| e.to_string())?
}

/// ปิด client: ขอให้ปิดดีๆ ก่อน (รอ 4 วินาที) ถ้า force=true และยังไม่ปิดจึงบังคับปิด
#[tauri::command]
async fn close_client(pid: u32, force: bool) -> Result<clients::CloseResult, String> {
    tauri::async_runtime::spawn_blocking(move || clients::close(pid, 4000, force)).await.map_err(|e| e.to_string())?
}

#[tauri::command]
async fn arrange_clients(pids: Vec<u32>, layout: String, custom_w: i32, custom_h: i32) -> Result<clients::ArrangeResult, String> {
    tauri::async_runtime::spawn_blocking(move || clients::arrange(&pids, &layout, custom_w, custom_h))
        .await
        .map_err(|e| e.to_string())?
}

/* ------------------------------------------------------------------ ล็อกอินด้วยหน้าเว็บ Roblox (วันที่ 4) */

/// เปิดหน้าต่างล็อกอิน Roblox · ถ้าส่งชื่อ + รหัสผ่านที่เข้ารหัสไว้มา จะกรอกให้ (คืน true) ไม่งั้นผู้ใช้พิมพ์เอง
#[tauri::command]
async fn login_start(app: AppHandle, username: Option<String>, password_blob: Option<String>) -> Result<bool, String> {
    let account = match (username, password_blob) {
        (Some(u), Some(b)) if !u.is_empty() && !b.is_empty() => secrets::unprotect_text(&b).ok().map(|p| (u, p)),
        _ => None,
    };
    login::start(&app, account.as_ref().map(|(u, p)| (u.as_str(), p.as_str())))?;
    Ok(account.is_some())
}

/// ถามผลล็อกอิน: waiting | closed | done (+ ชื่อผู้ใช้ + cookie ที่เข้ารหัสแล้ว)
#[tauri::command]
async fn login_poll(app: AppHandle) -> Result<login::LoginPoll, launch::LaunchError> {
    tauri::async_runtime::spawn_blocking(move || login::poll(&app, login::users_api()))
        .await
        .map_err(|e| launch::LaunchError::new("internal", e.to_string()))?
}

#[tauri::command]
async fn login_cancel(app: AppHandle) -> Result<(), String> {
    login::cancel(&app);
    Ok(())
}

/// ตรวจว่า cookie ที่บันทึกไว้ยังใช้ได้ไหม (ไม่เปิดเกม) -> บัญชีที่ cookie นี้เป็นเจ้าของ
#[tauri::command]
async fn verify_cookie(cookie_blob: String) -> Result<identity::Identity, launch::LaunchError> {
    tauri::async_runtime::spawn_blocking(move || {
        let cookie = secrets::unprotect_text(&cookie_blob)
            .map_err(|_| launch::LaunchError::new("decrypt_failed", "Could not decrypt the saved cookie on this PC. Add it again via Edit"))?;
        identity::fetch_identity(identity::USERS_API, &cookie).map_err(|e| e.into_api())
    })
    .await
    .map_err(|e| launch::LaunchError::new("internal", e.to_string()))?
}

/* ------------------------------------------------------------------ Diagnostics + error log (วันที่ 4) */

#[tauri::command]
async fn run_diagnostics(app: AppHandle) -> Result<Vec<diag::Check>, String> {
    let dir = data_dir(&app)?;
    let version = app.package_info().version.to_string();
    tauri::async_runtime::spawn_blocking(move || diag::run(&dir, &version)).await.map_err(|e| e.to_string())
}

/// หน้าจอส่ง error ที่ไม่ได้ดักไว้มาบันทึก (ข้อความผ่าน scrub ลบ cookie/ข้อมูลลับก่อนเขียน)
#[tauri::command]
fn log_error(app: AppHandle, kind: String, message: String) -> Result<(), String> {
    applog::append(&data_dir(&app)?, &kind, &message);
    Ok(())
}

#[tauri::command]
fn read_error_log(app: AppHandle) -> Result<String, String> {
    Ok(applog::tail(&data_dir(&app)?, 48 * 1024))
}

#[tauri::command]
fn clear_error_log(app: AppHandle) -> Result<(), String> {
    applog::clear(&data_dir(&app)?);
    Ok(())
}

/* ------------------------------------------------------------------ Webhook (วันที่ 5) */

/// ส่งข้อความเข้า Discord webhook (ตรวจรูปแบบลิงก์ในฝั่ง Rust อีกชั้น)
#[tauri::command]
async fn send_webhook(url: String, title: String, text: String, color: u32) -> Result<(), webhook::WebhookError> {
    tauri::async_runtime::spawn_blocking(move || webhook::send_embed(&url, &title, &text, color))
        .await
        .map_err(|e| webhook::WebhookError { code: "internal".into(), message: e.to_string() })?
}

/* ------------------------------------------------------------------ อัปเดตในโปรแกรม (วันที่ 8) */

fn update_dir(app: &AppHandle) -> Result<PathBuf, updater::UpdateError> {
    app.path()
        .app_local_data_dir()
        .map(|d| d.join("update"))
        .map_err(|e| updater::UpdateError { code: "disk".into(), message: format!("หาโฟลเดอร์อัปเดตไม่เจอ: {e}") })
}

/// ตรวจ GitHub Releases ว่ามีเวอร์ชันใหม่ไหม (ไม่ดาวน์โหลดอะไร)
#[tauri::command]
async fn check_update(app: AppHandle, repo: String, beta: bool) -> Result<updater::UpdateInfo, updater::UpdateError> {
    let current = app.package_info().version.to_string();
    tauri::async_runtime::spawn_blocking(move || updater::check(&repo, beta, &current))
        .await
        .map_err(|e| updater::UpdateError { code: "internal".into(), message: e.to_string() })?
}

/// ดาวน์โหลดตัวติดตั้ง + ตรวจ SHA-256 (หน้าจอถามความคืบหน้าจาก update_progress ระหว่างรอ)
#[tauri::command]
async fn download_update(app: AppHandle, url: String, name: String, sha256: String, version: String) -> Result<(), updater::UpdateError> {
    let dir = update_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || updater::download(&dir, &url, &name, &sha256, &version))
        .await
        .map_err(|e| updater::UpdateError { code: "internal".into(), message: e.to_string() })?
}

#[tauri::command]
fn update_progress() -> updater::Progress {
    updater::progress()
}

/// เปิดตัวติดตั้งที่ตรวจแล้ว (หน้าจอต้องเรียก quit_app ต่อ)
#[tauri::command]
async fn install_update(app: AppHandle) -> Result<(), updater::UpdateError> {
    let dir = update_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || updater::install(&dir))
        .await
        .map_err(|e| updater::UpdateError { code: "internal".into(), message: e.to_string() })?
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

/* ------------------------------------------------------------------ สำรอง / กู้คืน (วันที่ 6) */

fn backups_dir(app: &AppHandle) -> Result<PathBuf, backup::BackupError> {
    app.path()
        .document_dir()
        .map(|d| d.join("Skibidi Super X Account Manager").join("Backups"))
        .map_err(|e| backup::BackupError { code: "disk".into(), message: format!("หาโฟลเดอร์ Documents ไม่เจอ: {e}") })
}

fn join_err(e: tauri::Error) -> backup::BackupError {
    backup::BackupError { code: "internal".into(), message: e.to_string() }
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct BackupResult {
    file: backup::BackupFile,
    kind: String,
    skipped: usize,
}

/// สร้างไฟล์สำรอง: kind = "auto" | "backup" (ในเครื่อง, DPAPI) | "portable" (ไม่ใส่ passphrase = ไม่มีรหัสผ่าน/Cookie, ใส่ = เข้ารหัสด้วยรหัสนั้น)
#[tauri::command]
async fn backup_create(app: AppHandle, kind: String, data: Value, stamp: String, now: u64, passphrase: Option<String>, keep: usize) -> Result<BackupResult, backup::BackupError> {
    let dir = backups_dir(&app)?;
    let ver = app.package_info().version.to_string();
    tauri::async_runtime::spawn_blocking(move || {
        let (built, prefix) = match kind.as_str() {
            "auto" => (backup::build_local(data, now, &ver), "auto"),
            "backup" => (backup::build_local(data, now, &ver), "backup"),
            "portable" => (backup::build_portable(data, passphrase.as_deref().filter(|p| !p.is_empty()), now, &ver, &secrets::unprotect_text)?, "portable"),
            _ => return Err(backup::BackupError { code: "internal".into(), message: "Unknown backup kind".into() }),
        };
        let file = backup::write_file(&dir, prefix, &stamp, &built.text)?;
        if prefix == "auto" {
            backup::prune_auto(&dir, keep);
        }
        Ok(BackupResult { file, kind: built.kind, skipped: built.skipped })
    })
    .await
    .map_err(join_err)?
}

#[tauri::command]
fn backup_list(app: AppHandle) -> Result<Vec<backup::BackupMeta>, backup::BackupError> {
    Ok(backup::list(&backups_dir(&app)?))
}

/// อ่านไฟล์สำรอง (จากรายการในโฟลเดอร์ `name` หรือข้อความที่ผู้ใช้เลือกไฟล์มา `text`) -> ข้อมูลพร้อมกู้คืน
#[tauri::command]
async fn backup_prepare(app: AppHandle, name: Option<String>, text: Option<String>, passphrase: Option<String>) -> Result<backup::Prepared, backup::BackupError> {
    let dir = backups_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || {
        let body = match (name, text) {
            (Some(n), _) => backup::read_named(&dir, &n)?,
            (None, Some(t)) => t,
            _ => return Err(backup::BackupError { code: "internal".into(), message: "No backup chosen".into() }),
        };
        backup::prepare(&body, passphrase.as_deref(), &secrets::unprotect_text, &secrets::protect_text)
    })
    .await
    .map_err(join_err)?
}

/// เปิดโฟลเดอร์ใน Explorer: which = "backups" | "exports" (ไม่รับพาธจากหน้าจอ)
#[tauri::command]
fn open_folder(app: AppHandle, which: String) -> Result<(), String> {
    let base = app.path().document_dir().map_err(|e| format!("หาโฟลเดอร์ Documents ไม่เจอ: {e}"))?.join("Skibidi Super X Account Manager");
    let dir = match which.as_str() {
        "backups" => base.join("Backups"),
        "exports" => base.join("Exports"),
        _ => return Err("Unknown folder".into()),
    };
    backup::open_folder(&dir)
}


/* ------------------------------------------------------------------ ชั้นข้อมูล Roblox + เปิดลิงก์ (วันที่ 9) */

/// ดึงข้อมูลจาก Roblox ผ่านชั้นกลาง (จำกัดความถี่/แคช/สวิตช์ปิด) · cookie_blob (ถ้ามี) ถอดรหัสที่นี่และไม่ออกไปไหนนอกจากคำขอ GET ไป API ของ Roblox
#[tauri::command]
async fn rbx_call(op: String, params: Value, cookie_blob: Option<String>) -> Result<Value, roblox::RbxError> {
    tauri::async_runtime::spawn_blocking(move || {
        let cookie = match cookie_blob.as_deref() {
            Some(b) if !b.is_empty() => {
                let c = secrets::unprotect_text(b)
                    .map_err(|_| roblox::RbxError::new("decrypt_failed", "Could not decrypt the saved cookie on this PC. Add it again via Edit"))?;
                if !launch::cookie_ok(c.trim()) {
                    return Err(roblox::RbxError::new("no_cookie", "This account has no usable cookie. Add one in Edit"));
                }
                Some(c)
            }
            _ => None,
        };
        rbxops::run(roblox::global(), &rbxops::Bases::live(), &op, &params, cookie.as_deref().map(str::trim))
    })
    .await
    .map_err(|e| roblox::RbxError::new("internal", e.to_string()))?
}

#[tauri::command]
fn rbx_config(enabled: bool, per_minute: u32) -> Result<(), String> {
    roblox::global().set_config(enabled, per_minute);
    Ok(())
}

#[tauri::command]
fn rbx_status() -> Value {
    roblox::global().status()
}

#[tauri::command]
fn rbx_history() -> Value {
    roblox::global().history()
}

#[tauri::command]
fn rbx_history_body(id: u64) -> Option<String> {
    roblox::global().history_body(id)
}

#[tauri::command]
fn rbx_clear_cache() -> Result<(), String> {
    roblox::global().clear_cache();
    Ok(())
}

#[tauri::command]
fn rbx_reset_counters() -> Result<(), String> {
    roblox::global().reset_counters();
    Ok(())
}

/// เปิดลิงก์ roblox.com ในเบราว์เซอร์ (รับเฉพาะ https://…roblox.com)
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    system::open_url(&url)
}


/* ------------------------------------------------------------------ ล็อก PIN / เริ่มพร้อม Windows / ถาดระบบ (วันที่ 7) */

fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn lock_join(e: tauri::Error) -> lock::LockError {
    lock::LockError { code: "internal".into(), message: e.to_string(), wait_secs: 0 }
}

fn lock_dir(app: &AppHandle) -> Result<PathBuf, lock::LockError> {
    data_dir(app).map_err(|m| lock::LockError { code: "io".into(), message: m, wait_secs: 0 })
}

#[tauri::command]
fn lock_status(app: AppHandle) -> Result<lock::Status, lock::LockError> {
    Ok(lock::status(&lock_dir(&app)?, now_ms()))
}

/// ตั้ง/เปลี่ยน PIN (มี PIN เดิมอยู่ต้องส่ง `current` มาให้ถูก)
#[tauri::command]
async fn lock_set_pin(app: AppHandle, current: Option<String>, new_pin: String) -> Result<(), lock::LockError> {
    let dir = lock_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || lock::set_pin(&dir, current.as_deref(), &new_pin, now_ms()))
        .await
        .map_err(lock_join)?
}

#[tauri::command]
async fn lock_verify(app: AppHandle, pin: String) -> Result<(), lock::LockError> {
    let dir = lock_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || lock::verify(&dir, &pin, now_ms()))
        .await
        .map_err(lock_join)?
}

#[tauri::command]
async fn lock_clear(app: AppHandle, pin: String) -> Result<(), lock::LockError> {
    let dir = lock_dir(&app)?;
    tauri::async_runtime::spawn_blocking(move || lock::clear(&dir, &pin, now_ms()))
        .await
        .map_err(lock_join)?
}

#[tauri::command]
fn startup_get() -> Result<bool, String> {
    system::startup_get()
}

#[tauri::command]
fn startup_set(enabled: bool) -> Result<(), String> {
    system::startup_set(enabled)
}

fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

#[tauri::command]
fn show_window(app: AppHandle) {
    show_main(&app);
}

/// ซ่อนหน้าต่างลงถาดระบบ (โปรแกรมยังทำงานต่อ) — หน้าจอเรียกเมื่อเปิดสวิตช์ถาดระบบเท่านั้น
#[tauri::command]
fn hide_window(app: AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.hide();
    }
}

struct TrayItems {
    open: MenuItem<tauri::Wry>,
    lock: MenuItem<tauri::Wry>,
    quit: MenuItem<tauri::Wry>,
}

/// เปิด/ปิดไอคอนถาดระบบ และตั้งข้อความเมนู (ตามภาษาที่เลือก)
#[tauri::command]
fn tray_apply(app: AppHandle, enabled: bool, open: String, lock: String, quit: String) -> Result<(), String> {
    if let Some(t) = app.try_state::<TrayItems>() {
        t.open.set_text(open).map_err(|e| e.to_string())?;
        t.lock.set_text(lock).map_err(|e| e.to_string())?;
        t.quit.set_text(quit).map_err(|e| e.to_string())?;
    }
    if let Some(tray) = app.tray_by_id("main") {
        tray.set_visible(enabled).map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn build_tray(app: &tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let open = MenuItem::with_id(app, "open", "Open", true, None::<&str>)?;
    let lock = MenuItem::with_id(app, "lock", "Lock now", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let sep = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&open, &lock, &sep, &quit])?;
    let icon = app.default_window_icon().ok_or("no window icon")?.clone();
    let tray = TrayIconBuilder::with_id("main")
        .icon(icon)
        .tooltip("Skibidi Super X Account Manager")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "lock" => {
                show_main(app);
                let _ = app.emit("acmr-tray", "lock");
            }
            "quit" => {
                // ให้หน้าจอบันทึกข้อมูลที่ค้างก่อนแล้วสั่งปิดเอง ถ้าไม่ตอบใน 4 วินาทีค่อยปิดให้
                let _ = app.emit("acmr-tray", "quit");
                let h = app.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(4));
                    h.exit(0);
                });
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                show_main(tray.app_handle());
            }
        })
        .build(app)?;
    tray.set_visible(false)?; // หน้าจอเปิดให้เองถ้าผู้ใช้เปิดสวิตช์ไว้
    app.manage(TrayItems { open, lock, quit });
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // กันเปิดโปรแกรมซ้อน (ตัวที่ 2 เรียกหน้าต่างตัวแรกขึ้นมาแล้วจบเอง)
    if !system::single_instance() {
        return;
    }
    tauri::Builder::default()
        .setup(|app| {
            // บันทึก panic ลง errors.log และเก็บกวาดข้อมูลหน้าต่างล็อกอินที่ค้างจากครั้งก่อน
            if let Ok(dir) = app.path().app_data_dir() {
                applog::install_panic_hook(dir);
            }
            if let Ok(local) = app.path().app_local_data_dir() {
                login::cleanup_sessions_dir(&local.join("login-sessions"));
            }
            if let Ok(dir) = app.path().app_data_dir() {
                roblox::init(&dir);
            }
            build_tray(app)?;
            if system::started_minimized(std::env::args()) {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.minimize();
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            app_info,
            load_store,
            save_store,
            protect_text,
            protect_many,
            unprotect_text,
            export_file,
            launch_roblox,
            set_multi_instance,
            refresh_cookie,
            cookie_sync,
            list_clients,
            roblox_running,
            focus_client,
            close_client,
            arrange_clients,
            login_start,
            login_poll,
            login_cancel,
            verify_cookie,
            run_diagnostics,
            log_error,
            read_error_log,
            clear_error_log,
            send_webhook,
            check_update,
            download_update,
            update_progress,
            install_update,
            quit_app,
            backup_create,
            backup_list,
            backup_prepare,
            open_folder,
            lock_status,
            lock_set_pin,
            lock_verify,
            lock_clear,
            startup_get,
            startup_set,
            show_window,
            hide_window,
            tray_apply,
            rbx_call,
            rbx_config,
            rbx_status,
            rbx_history,
            rbx_history_body,
            rbx_clear_cache,
            rbx_reset_counters,
            open_url
        ])
        .run(tauri::generate_context!())
        .expect("เปิดโปรแกรมไม่สำเร็จ");
}
