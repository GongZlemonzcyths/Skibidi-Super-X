//! ตรวจและควบคุม Roblox client ที่เปิดอยู่ (วันที่ 4)
//! - list: หา RobloxPlayerBeta.exe ทุกตัว + RAM + CPU% + หน้าต่าง
//! - focus / close / arrange: สั่งงานเฉพาะ process ที่ "ตรวจชื่อไฟล์แล้วว่าเป็น Roblox" เท่านั้น (กัน pid ซ้ำ ไม่แตะโปรแกรมอื่น)
//! - ไม่อ่านหน่วยความจำของ Roblox และไม่ยัดโค้ดเข้า process ใดๆ (ใช้แค่ API มาตรฐานของ Windows)
//! ส่วนที่เป็นการคำนวณล้วน (จัดหน้าต่าง, CPU%) ไม่ขึ้นกับ Windows จึงมีเทสต์รันบน Linux ได้

use serde::Serialize;
use std::collections::HashMap;

pub const ROBLOX_EXE: &str = "RobloxPlayerBeta.exe";

/// ข้อมูล client หนึ่งตัวที่ส่งให้หน้าจอ
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ClientInfo {
    pub pid: u32,
    /// เวลาที่ process เริ่ม (Unix ms) — ใช้จับคู่กับบัญชีตามลำดับที่เปิด
    pub started_ms: u64,
    pub ram_mb: f64,
    /// เปอร์เซ็นต์ของ CPU ทั้งเครื่อง (0-100) ครั้งแรกที่เจอจะเป็น None จนกว่าจะมีตัวอย่างที่สอง
    pub cpu: Option<f32>,
    pub has_window: bool,
    /// Windows มองว่าหน้าต่างไม่ตอบสนอง (ไม่รับข้อความเกิน ~5 วินาที)
    pub hung: bool,
}

/// ภาพรวมของเครื่อง (ไว้แสดงบน Dashboard)
#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    /// CPU ทั้งเครื่อง 0-100 (ครั้งแรกเป็น None)
    pub cpu: Option<f32>,
    pub ram_used_mb: f64,
    pub ram_total_mb: f64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct Snapshot {
    pub clients: Vec<ClientInfo>,
    pub system: Option<SystemInfo>,
}

#[derive(Debug, Clone, Copy, Default)]
pub struct Policy {
    /// ลดความสำคัญ (priority) ของ client เป็น Below normal
    pub prio: bool,
    /// โหมดประหยัด: คืนหน่วยความจำของ client ที่ไม่ได้อยู่หน้าสุด (ทำไม่ถี่เกิน 60 วินาทีต่อ client)
    pub saver: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CloseResult {
    pub closed: bool,
    pub forced: bool,
}

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ArrangeResult {
    pub arranged: usize,
    pub skipped: usize,
}

/* ------------------------------------------------------------------ ส่วนคำนวณล้วน */

pub fn is_roblox_exe(name: &str) -> bool {
    name.eq_ignore_ascii_case(ROBLOX_EXE)
}

/// FILETIME (100ns ตั้งแต่ปี 1601) -> Unix ms
pub fn filetime_to_unix_ms(ft: u64) -> u64 {
    ft.saturating_sub(116_444_736_000_000_000) / 10_000
}

/// หาจำนวนคอลัมน์ x แถวที่ให้ช่องใกล้สัดส่วน 16:9 ที่สุด และเหลือช่องว่างน้อย
pub fn grid_dims(n: usize, w: i32, h: i32) -> (usize, usize) {
    if n <= 1 || w <= 0 || h <= 0 {
        return (1, 1);
    }
    let target = (16.0f64 / 9.0).ln();
    let mut best = (1usize, n);
    let mut best_score = f64::MAX;
    for cols in 1..=n {
        let rows = (n + cols - 1) / cols;
        let cw = w as f64 / cols as f64;
        let ch = h as f64 / rows as f64;
        let score = ((cw / ch).ln() - target).abs() + 0.05 * ((cols * rows - n) as f64 / n as f64);
        if score < best_score - 1e-9 {
            best_score = score;
            best = (cols, rows);
        }
    }
    best
}

pub fn layout_grid(n: usize, work: Rect, gap: i32) -> Vec<Rect> {
    if n == 0 {
        return vec![];
    }
    let (cols, rows) = grid_dims(n, work.w, work.h);
    let gap = gap.max(0);
    let cw = ((work.w - gap * (cols as i32 - 1)) / cols as i32).max(1);
    let ch = ((work.h - gap * (rows as i32 - 1)) / rows as i32).max(1);
    (0..n)
        .map(|i| {
            let c = (i % cols) as i32;
            let r = (i / cols) as i32;
            Rect { x: work.x + c * (cw + gap), y: work.y + r * (ch + gap), w: cw, h: ch }
        })
        .collect()
}

pub fn layout_cascade(n: usize, work: Rect, step: i32) -> Vec<Rect> {
    if n == 0 {
        return vec![];
    }
    let step = step.max(8);
    let w = ((work.w as f64 * 0.7) as i32).max(640).min(work.w).max(1);
    let h = ((work.h as f64 * 0.7) as i32).max(400).min(work.h).max(1);
    let fit_x = ((work.w - w) / step).max(0);
    let fit_y = ((work.h - h) / step).max(0);
    let slots = (fit_x.min(fit_y) + 1).max(1) as usize;
    (0..n)
        .map(|i| {
            let k = (i % slots) as i32;
            Rect { x: work.x + k * step, y: work.y + k * step, w, h }
        })
        .collect()
}

/// ขนาดคงที่ w x h วางเรียงซ้ายไปขวา บนลงล่าง ถ้าเต็มจอ วางซ้อนเยื้องกันเล็กน้อย
pub fn layout_custom(n: usize, work: Rect, w: i32, h: i32) -> Vec<Rect> {
    if n == 0 {
        return vec![];
    }
    let w = w.clamp(320, work.w.max(320));
    let h = h.clamp(200, work.h.max(200));
    let cols = (work.w / w).max(1) as usize;
    let rows = (work.h / h).max(1) as usize;
    let cap = cols * rows;
    (0..n)
        .map(|i| {
            let slot = i % cap;
            let lap = (i / cap) as i32;
            let off = (lap * 32).min((work.w - w).max(0)).min((work.h - h).max(0));
            Rect {
                x: work.x + (slot % cols) as i32 * w + off,
                y: work.y + (slot / cols) as i32 * h + off,
                w,
                h,
            }
        })
        .collect()
}

pub fn compute_layout(kind: &str, n: usize, work: Rect, custom_w: i32, custom_h: i32) -> Vec<Rect> {
    match kind {
        "Cascade" => layout_cascade(n, work, 36),
        "Custom" => layout_custom(n, work, custom_w, custom_h),
        _ => layout_grid(n, work, 4),
    }
}

/// เก็บเวลา CPU ครั้งก่อนของแต่ละ process เพื่อหา % จากส่วนต่าง
#[derive(Default)]
pub struct CpuTracker {
    last: HashMap<u32, Sample>,
}

#[derive(Clone, Copy)]
struct Sample {
    cpu: u64,
    wall: u64,
    value: Option<f32>,
}

impl CpuTracker {
    pub fn new() -> Self {
        Self { last: HashMap::new() }
    }

    /// cpu_100ns = เวลา kernel+user สะสม, wall_100ns = นาฬิกาจริง (หน่วย 100ns) -> เปอร์เซ็นต์ของ CPU ทั้งเครื่อง
    pub fn sample(&mut self, pid: u32, cpu_100ns: u64, wall_100ns: u64, ncpu: u32) -> Option<f32> {
        let ncpu = ncpu.max(1) as f64;
        match self.last.get(&pid).copied() {
            None => {
                self.last.insert(pid, Sample { cpu: cpu_100ns, wall: wall_100ns, value: None });
                None
            }
            Some(prev) => {
                // เรียกถี่เกินไป (< 0.4 วินาที) ตัวเลขจะแกว่ง: ใช้ค่าเดิมต่อไป
                if wall_100ns < prev.wall + 4_000_000 {
                    return prev.value;
                }
                let dc = cpu_100ns.saturating_sub(prev.cpu) as f64;
                let dw = (wall_100ns - prev.wall) as f64;
                let v = ((dc / dw / ncpu) * 100.0).clamp(0.0, 100.0) as f32;
                self.last.insert(pid, Sample { cpu: cpu_100ns, wall: wall_100ns, value: Some(v) });
                Some(v)
            }
        }
    }

    pub fn retain(&mut self, alive: &[u32]) {
        self.last.retain(|pid, _| alive.contains(pid));
    }
}

/// CPU ทั้งเครื่องจากส่วนต่างของ (idle, kernel, user) — kernel รวม idle อยู่แล้วตามนิยามของ GetSystemTimes
#[derive(Default)]
pub struct SysTracker {
    last: Option<(u64, u64, u64)>,
    value: Option<f32>,
}

impl SysTracker {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn sample(&mut self, idle: u64, kernel: u64, user: u64) -> Option<f32> {
        let Some((pi, pk, pu)) = self.last else {
            self.last = Some((idle, kernel, user));
            return None;
        };
        let total = kernel.saturating_sub(pk) + user.saturating_sub(pu);
        if total < 4_000_000 {
            return self.value; // ห่างกันน้อยเกินไป (< 0.4 วินาที): ใช้ค่าเดิม
        }
        let busy = total.saturating_sub(idle.saturating_sub(pi));
        let v = ((busy as f64 / total as f64) * 100.0).clamp(0.0, 100.0) as f32;
        self.last = Some((idle, kernel, user));
        self.value = Some(v);
        self.value
    }
}

/* ------------------------------------------------------------------ Windows */

#[cfg(windows)]
mod imp {
    use super::*;
    use std::collections::HashSet;
    use std::ffi::c_void;
    use std::sync::Mutex;
    use std::time::{Duration, Instant};
    use windows_sys::Win32::Foundation::{CloseHandle, FILETIME, HANDLE, HWND, INVALID_HANDLE_VALUE, LPARAM, RECT, WAIT_OBJECT_0};
    use windows_sys::Win32::System::Diagnostics::ToolHelp::{
        CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
    };
    use windows_sys::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};
    use windows_sys::Win32::System::ProcessStatus::{K32EmptyWorkingSet, K32GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS};
    use windows_sys::Win32::System::Threading::{
        GetProcessTimes, GetSystemTimes, OpenProcess, QueryFullProcessImageNameW, SetPriorityClass, TerminateProcess, WaitForSingleObject,
        BELOW_NORMAL_PRIORITY_CLASS, NORMAL_PRIORITY_CLASS, PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_SET_INFORMATION,
        PROCESS_SET_QUOTA, PROCESS_TERMINATE, PROCESS_SYNCHRONIZE,
    };
    use windows_sys::Win32::UI::WindowsAndMessaging::{
        EnumWindows, GetForegroundWindow, GetWindow, GetWindowRect, GetWindowThreadProcessId, IsHungAppWindow, IsIconic, IsWindowVisible, IsZoomed,
        PostMessageW, SetForegroundWindow, SetWindowPos, ShowWindow, SystemParametersInfoW, GW_OWNER, SPI_GETWORKAREA,
        SWP_NOACTIVATE, SWP_NOZORDER, SW_RESTORE, WM_CLOSE,
    };

    struct Handle(HANDLE);
    impl Drop for Handle {
        fn drop(&mut self) {
            unsafe { CloseHandle(self.0) };
        }
    }

    #[derive(Default)]
    struct State {
        cpu: CpuTracker,
        sys: SysTracker,
        prio_set: HashSet<(u32, u64)>,
        trimmed: HashMap<(u32, u64), Instant>,
    }
    static STATE: Mutex<Option<State>> = Mutex::new(None);

    fn open(pid: u32, access: u32) -> Option<Handle> {
        let h = unsafe { OpenProcess(access, 0, pid) };
        if h.is_null() {
            None
        } else {
            Some(Handle(h))
        }
    }

    fn ft_u64(ft: &FILETIME) -> u64 {
        ((ft.dwHighDateTime as u64) << 32) | ft.dwLowDateTime as u64
    }

    fn wall_100ns() -> u64 {
        use std::sync::OnceLock;
        static START: OnceLock<Instant> = OnceLock::new();
        (START.get_or_init(Instant::now).elapsed().as_nanos() / 100) as u64 + 10_000_000
    }

    /// ชื่อไฟล์ exe ของ process ที่เปิดอยู่แล้ว (จาก handle ไม่ใช่จาก pid อย่างเดียว)
    fn image_name(h: &Handle) -> Option<String> {
        let mut buf = [0u16; 1024];
        let mut len = buf.len() as u32;
        let ok = unsafe { QueryFullProcessImageNameW(h.0, 0, buf.as_mut_ptr(), &mut len) };
        if ok == 0 {
            return None;
        }
        let full = String::from_utf16_lossy(&buf[..len as usize]);
        full.rsplit(['\\', '/']).next().map(|s| s.to_string())
    }

    fn open_roblox(pid: u32, access: u32) -> Result<Handle, String> {
        let h = open(pid, access | PROCESS_QUERY_LIMITED_INFORMATION).ok_or_else(|| "That Roblox client is already closed, or Windows would not let this app reach it".to_string())?;
        match image_name(&h) {
            Some(n) if is_roblox_exe(&n) => Ok(h),
            _ => Err("That process is not a Roblox client".to_string()),
        }
    }

    fn roblox_pids() -> Vec<u32> {
        let mut out = Vec::new();
        let snap = unsafe { CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) };
        if snap == INVALID_HANDLE_VALUE || snap.is_null() {
            return out;
        }
        let snap = Handle(snap);
        let mut e: PROCESSENTRY32W = unsafe { std::mem::zeroed() };
        e.dwSize = std::mem::size_of::<PROCESSENTRY32W>() as u32;
        let mut ok = unsafe { Process32FirstW(snap.0, &mut e) };
        while ok != 0 {
            let n = e.szExeFile.iter().position(|&c| c == 0).unwrap_or(e.szExeFile.len());
            if is_roblox_exe(&String::from_utf16_lossy(&e.szExeFile[..n])) {
                out.push(e.th32ProcessID);
            }
            ok = unsafe { Process32NextW(snap.0, &mut e) };
        }
        out
    }

    struct Win {
        hwnd: HWND,
        pid: u32,
        area: i64,
    }

    unsafe extern "system" fn enum_cb(hwnd: HWND, lparam: LPARAM) -> i32 {
        let list = &mut *(lparam as *mut Vec<Win>);
        if IsWindowVisible(hwnd) == 0 || !GetWindow(hwnd, GW_OWNER).is_null() {
            return 1;
        }
        let mut pid = 0u32;
        GetWindowThreadProcessId(hwnd, &mut pid);
        let mut r: RECT = std::mem::zeroed();
        GetWindowRect(hwnd, &mut r);
        let area = (r.right - r.left).max(0) as i64 * (r.bottom - r.top).max(0) as i64;
        list.push(Win { hwnd, pid, area });
        1
    }

    fn all_windows() -> Vec<Win> {
        let mut v: Vec<Win> = Vec::new();
        unsafe { EnumWindows(Some(enum_cb), &mut v as *mut Vec<Win> as LPARAM) };
        v
    }

    /// หน้าต่างหลักของ pid = หน้าต่างบนสุดที่เห็นได้และใหญ่ที่สุด
    fn main_window(wins: &[Win], pid: u32) -> Option<HWND> {
        wins.iter().filter(|w| w.pid == pid).max_by_key(|w| w.area).map(|w| w.hwnd)
    }

    fn foreground_pid() -> u32 {
        let mut pid = 0u32;
        unsafe {
            let fg = GetForegroundWindow();
            if !fg.is_null() {
                GetWindowThreadProcessId(fg, &mut pid);
            }
        }
        pid
    }

    pub fn list(policy: Policy) -> Result<Snapshot, String> {
        let pids = roblox_pids();
        let wins = all_windows();
        let fg = foreground_pid();
        let ncpu = std::thread::available_parallelism().map(|n| n.get() as u32).unwrap_or(1);
        let now = wall_100ns();
        let mut guard = STATE.lock().map_err(|_| "internal lock error".to_string())?;
        let st = guard.get_or_insert_with(State::default);
        st.cpu.retain(&pids);
        let mut out = Vec::new();
        let mut alive = HashSet::new();
        for pid in pids {
            let mut info = ClientInfo { pid, started_ms: 0, ram_mb: 0.0, cpu: None, has_window: main_window(&wins, pid).is_some(), hung: wins.iter().any(|w| w.pid == pid && unsafe { IsHungAppWindow(w.hwnd) } != 0) };
            if let Some(h) = open(pid, PROCESS_QUERY_LIMITED_INFORMATION) {
                let (mut c, mut x, mut k, mut u): (FILETIME, FILETIME, FILETIME, FILETIME) = unsafe { std::mem::zeroed() };
                if unsafe { GetProcessTimes(h.0, &mut c, &mut x, &mut k, &mut u) } != 0 {
                    info.started_ms = filetime_to_unix_ms(ft_u64(&c));
                    info.cpu = st.cpu.sample(pid, ft_u64(&k) + ft_u64(&u), now, ncpu);
                }
                let mut m: PROCESS_MEMORY_COUNTERS = unsafe { std::mem::zeroed() };
                m.cb = std::mem::size_of::<PROCESS_MEMORY_COUNTERS>() as u32;
                if unsafe { K32GetProcessMemoryInfo(h.0, &mut m, m.cb) } != 0 {
                    info.ram_mb = (m.WorkingSetSize as f64 / 1_048_576.0 * 10.0).round() / 10.0;
                }
            }
            let key = (pid, info.started_ms);
            alive.insert(key);
            apply_policy(st, key, policy, pid == fg);
            out.push(info);
        }
        st.prio_set.retain(|k| alive.contains(k));
        st.trimmed.retain(|k, _| alive.contains(k));
        out.sort_by_key(|c| (c.started_ms, c.pid));
        let system = system_info(&mut st.sys);
        Ok(Snapshot { clients: out, system })
    }

    fn system_info(t: &mut SysTracker) -> Option<SystemInfo> {
        let (mut i, mut k, mut u): (FILETIME, FILETIME, FILETIME) = unsafe { std::mem::zeroed() };
        let cpu = if unsafe { GetSystemTimes(&mut i, &mut k, &mut u) } != 0 { t.sample(ft_u64(&i), ft_u64(&k), ft_u64(&u)) } else { None };
        let mut m: MEMORYSTATUSEX = unsafe { std::mem::zeroed() };
        m.dwLength = std::mem::size_of::<MEMORYSTATUSEX>() as u32;
        if unsafe { GlobalMemoryStatusEx(&mut m) } == 0 || m.ullTotalPhys == 0 {
            return None;
        }
        let mb = |b: u64| (b as f64 / 1_048_576.0 * 10.0).round() / 10.0;
        Some(SystemInfo { cpu, ram_used_mb: mb(m.ullTotalPhys.saturating_sub(m.ullAvailPhys)), ram_total_mb: mb(m.ullTotalPhys) })
    }

    fn apply_policy(st: &mut State, key: (u32, u64), policy: Policy, is_foreground: bool) {
        let pid = key.0;
        let have = st.prio_set.contains(&key);
        if policy.prio && !have {
            if let Some(h) = open(pid, PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION) {
                unsafe { SetPriorityClass(h.0, BELOW_NORMAL_PRIORITY_CLASS) };
            }
            st.prio_set.insert(key); // ลองครั้งเดียวต่อ client (Windows อาจไม่อนุญาต ก็ไม่ต้องลองซ้ำทุกรอบ)
        } else if !policy.prio && have {
            if let Some(h) = open(pid, PROCESS_SET_INFORMATION | PROCESS_QUERY_LIMITED_INFORMATION) {
                unsafe { SetPriorityClass(h.0, NORMAL_PRIORITY_CLASS) };
            }
            st.prio_set.remove(&key);
        }
        if policy.saver && !is_foreground {
            let due = st.trimmed.get(&key).map_or(true, |t| t.elapsed() >= Duration::from_secs(60));
            if due {
                if let Some(h) = open(pid, PROCESS_SET_QUOTA | PROCESS_QUERY_LIMITED_INFORMATION) {
                    unsafe { K32EmptyWorkingSet(h.0) };
                }
                st.trimmed.insert(key, Instant::now());
            }
        }
    }

    pub fn focus(pid: u32) -> Result<bool, String> {
        let _h = open_roblox(pid, 0)?;
        let wins = all_windows();
        let hwnd = main_window(&wins, pid).ok_or_else(|| "That client has no window yet".to_string())?;
        unsafe {
            if IsIconic(hwnd) != 0 {
                ShowWindow(hwnd, SW_RESTORE);
            }
            Ok(SetForegroundWindow(hwnd) != 0)
        }
    }

    pub fn close(pid: u32, grace_ms: u32, force: bool) -> Result<CloseResult, String> {
        let h = open_roblox(pid, PROCESS_SYNCHRONIZE)?;
        for w in all_windows().iter().filter(|w| w.pid == pid) {
            unsafe { PostMessageW(w.hwnd, WM_CLOSE, 0, 0) };
        }
        let end = Instant::now() + Duration::from_millis(grace_ms as u64);
        loop {
            if unsafe { WaitForSingleObject(h.0, 200) } == WAIT_OBJECT_0 {
                return Ok(CloseResult { closed: true, forced: false });
            }
            if Instant::now() >= end {
                break;
            }
        }
        if !force {
            return Ok(CloseResult { closed: false, forced: false });
        }
        let t = open_roblox(pid, PROCESS_TERMINATE | PROCESS_SYNCHRONIZE)?;
        unsafe { TerminateProcess(t.0, 1) };
        let gone = unsafe { WaitForSingleObject(t.0, 2000) } == WAIT_OBJECT_0;
        Ok(CloseResult { closed: gone, forced: true })
    }

    fn work_area() -> Rect {
        let mut r: RECT = unsafe { std::mem::zeroed() };
        let ok = unsafe { SystemParametersInfoW(SPI_GETWORKAREA, 0, &mut r as *mut RECT as *mut c_void, 0) };
        if ok == 0 || r.right <= r.left || r.bottom <= r.top {
            return Rect { x: 0, y: 0, w: 1920, h: 1040 };
        }
        Rect { x: r.left, y: r.top, w: r.right - r.left, h: r.bottom - r.top }
    }

    pub fn arrange(pids: &[u32], layout: &str, custom_w: i32, custom_h: i32) -> Result<ArrangeResult, String> {
        let wins = all_windows();
        let mut targets: Vec<HWND> = Vec::new();
        let mut skipped = 0usize;
        for &pid in pids {
            match (open_roblox(pid, 0), main_window(&wins, pid)) {
                (Ok(_), Some(hwnd)) => targets.push(hwnd),
                _ => skipped += 1,
            }
        }
        let rects = compute_layout(layout, targets.len(), work_area(), custom_w, custom_h);
        for (hwnd, r) in targets.iter().zip(rects.iter()) {
            unsafe {
                if IsIconic(*hwnd) != 0 || IsZoomed(*hwnd) != 0 {
                    ShowWindow(*hwnd, SW_RESTORE);
                }
                SetWindowPos(*hwnd, std::ptr::null_mut(), r.x, r.y, r.w, r.h, SWP_NOZORDER | SWP_NOACTIVATE);
            }
        }
        Ok(ArrangeResult { arranged: targets.len(), skipped })
    }

    pub fn count() -> usize {
        roblox_pids().len()
    }
}

#[cfg(not(windows))]
mod imp {
    use super::*;
    const NO: &str = "Controlling Roblox clients works on Windows only";
    pub fn list(_p: Policy) -> Result<Snapshot, String> {
        Ok(Snapshot { clients: vec![], system: None })
    }
    pub fn focus(_pid: u32) -> Result<bool, String> {
        Err(NO.into())
    }
    pub fn close(_pid: u32, _grace_ms: u32, _force: bool) -> Result<CloseResult, String> {
        Err(NO.into())
    }
    pub fn arrange(_pids: &[u32], _layout: &str, _w: i32, _h: i32) -> Result<ArrangeResult, String> {
        Err(NO.into())
    }
    pub fn count() -> usize {
        0
    }
}

pub fn list(policy: Policy) -> Result<Snapshot, String> {
    imp::list(policy)
}
pub fn focus(pid: u32) -> Result<bool, String> {
    imp::focus(pid)
}
pub fn close(pid: u32, grace_ms: u32, force: bool) -> Result<CloseResult, String> {
    imp::close(pid, grace_ms.min(15_000), force)
}
pub fn arrange(pids: &[u32], layout: &str, custom_w: i32, custom_h: i32) -> Result<ArrangeResult, String> {
    if pids.len() > 200 {
        return Err("Too many clients to arrange at once".into());
    }
    imp::arrange(pids, layout, custom_w, custom_h)
}
/// จำนวน Roblox client ที่เปิดอยู่ตอนนี้ (ใช้ใน Diagnostics และเตือนก่อนเปิด Multi-Instance)
pub fn count() -> usize {
    imp::count()
}

#[cfg(test)]
mod tests {
    use super::*;

    const WORK: Rect = Rect { x: 0, y: 0, w: 1920, h: 1040 };

    fn inside(r: &Rect, w: Rect) -> bool {
        r.x >= w.x && r.y >= w.y && r.x + r.w <= w.x + w.w && r.y + r.h <= w.y + w.h
    }
    fn overlap(a: &Rect, b: &Rect) -> bool {
        a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
    }

    #[test]
    fn exe_name_match() {
        assert!(is_roblox_exe("RobloxPlayerBeta.exe"));
        assert!(is_roblox_exe("robloxplayerbeta.EXE"));
        assert!(!is_roblox_exe("RobloxPlayerLauncher.exe"));
        assert!(!is_roblox_exe("RobloxStudioBeta.exe"));
        assert!(!is_roblox_exe(""));
    }

    #[test]
    fn filetime_converts() {
        assert_eq!(filetime_to_unix_ms(116_444_736_000_000_000), 0);
        assert_eq!(filetime_to_unix_ms(116_444_736_000_000_000 + 10_000 * 1500), 1500);
        assert_eq!(filetime_to_unix_ms(5), 0);
    }

    #[test]
    fn grid_dims_pick_wide_cells() {
        assert_eq!(grid_dims(1, 1920, 1040), (1, 1));
        assert_eq!(grid_dims(2, 1920, 1040), (2, 1));
        assert_eq!(grid_dims(3, 1920, 1040), (2, 2));
        assert_eq!(grid_dims(4, 1920, 1040), (2, 2));
        assert_eq!(grid_dims(6, 1920, 1040), (3, 2));
        assert_eq!(grid_dims(9, 1920, 1040), (3, 3));
        // จอแนวตั้ง: เรียงลงล่างมากกว่า
        let (c, r) = grid_dims(2, 1080, 1860);
        assert_eq!((c, r), (1, 2));
    }

    #[test]
    fn grid_fits_and_never_overlaps() {
        for n in 1..=24 {
            let v = layout_grid(n, WORK, 4);
            assert_eq!(v.len(), n);
            for (i, a) in v.iter().enumerate() {
                assert!(inside(a, WORK), "n={n} i={i} {a:?}");
                assert!(a.w > 0 && a.h > 0);
                for b in v.iter().skip(i + 1) {
                    assert!(!overlap(a, b), "n={n} {a:?} {b:?}");
                }
            }
        }
        assert!(layout_grid(0, WORK, 4).is_empty());
    }

    #[test]
    fn grid_on_offset_work_area() {
        // แถบงานอยู่ด้านบน: พื้นที่เริ่มที่ y=40
        let w = Rect { x: 0, y: 40, w: 1920, h: 1040 };
        let v = layout_grid(4, w, 0);
        assert_eq!(v[0], Rect { x: 0, y: 40, w: 960, h: 520 });
        assert_eq!(v[3], Rect { x: 960, y: 560, w: 960, h: 520 });
    }

    #[test]
    fn cascade_steps_and_wraps() {
        let v = layout_cascade(3, WORK, 36);
        assert_eq!(v[1].x - v[0].x, 36);
        assert_eq!(v[1].y - v[0].y, 36);
        assert!(v.iter().all(|r| inside(r, WORK)));
        let many = layout_cascade(50, WORK, 36);
        assert!(many.iter().all(|r| inside(r, WORK)));
        // วนกลับเมื่อเต็ม
        assert!(many.iter().any(|r| r.x == 0));
        assert_eq!(many.iter().filter(|r| r.x == 0).count() > 1, true);
        // จอเล็กมาก: ยังไม่หลุดขอบ
        let tiny = Rect { x: 0, y: 0, w: 500, h: 300 };
        assert!(layout_cascade(4, tiny, 36).iter().all(|r| inside(r, tiny)));
    }

    #[test]
    fn custom_tiles_then_offsets() {
        let v = layout_custom(5, WORK, 800, 450);
        // 2 คอลัมน์ x 2 แถว = 4 ช่อง แล้วตัวที่ 5 ซ้อนเยื้อง
        assert_eq!((v[0].x, v[0].y), (0, 0));
        assert_eq!((v[1].x, v[1].y), (800, 0));
        assert_eq!((v[2].x, v[2].y), (0, 450));
        assert_eq!((v[3].x, v[3].y), (800, 450));
        assert_eq!((v[4].x, v[4].y), (32, 32));
        assert!(v.iter().all(|r| inside(r, WORK)));
        // ค่าเล็ก/ใหญ่เกินถูกบีบ
        let c = layout_custom(1, WORK, 10, 10);
        assert_eq!((c[0].w, c[0].h), (320, 200));
        let big = layout_custom(1, WORK, 99999, 99999);
        assert_eq!((big[0].w, big[0].h), (1920, 1040));
    }

    #[test]
    fn compute_layout_dispatch() {
        assert_eq!(compute_layout("Grid", 2, WORK, 800, 450).len(), 2);
        assert_eq!(compute_layout("Cascade", 2, WORK, 800, 450)[1].x, 36);
        assert_eq!(compute_layout("Custom", 1, WORK, 800, 450)[0].w, 800);
        // ชื่อแปลกๆ = Grid
        assert_eq!(compute_layout("???", 4, WORK, 800, 450), layout_grid(4, WORK, 4));
    }

    #[test]
    fn cpu_percent_from_deltas() {
        let mut t = CpuTracker::new();
        // ครั้งแรก: ยังไม่มีค่า
        assert_eq!(t.sample(10, 0, 0, 8), None);
        // 1 วินาทีจริง = 10_000_000 หน่วย, ใช้ CPU 2 วินาที (20_000_000) บน 8 คอร์ = 25%
        let v = t.sample(10, 20_000_000, 10_000_000, 8).unwrap();
        assert!((v - 25.0).abs() < 0.01, "{v}");
        // ใช้เต็มทุกคอร์ = 100% (และไม่เกิน 100)
        let v = t.sample(10, 20_000_000 + 80_000_000, 20_000_000, 8).unwrap();
        assert!((v - 100.0).abs() < 0.01);
        let v = t.sample(10, 20_000_000 + 80_000_000 + 900_000_000, 30_000_000, 8).unwrap();
        assert_eq!(v, 100.0);
    }

    #[test]
    fn cpu_close_calls_keep_old_value() {
        let mut t = CpuTracker::new();
        t.sample(1, 0, 0, 4);
        let a = t.sample(1, 10_000_000, 10_000_000, 4).unwrap();
        // เรียกซ้ำภายใน 0.1 วินาที: ได้ค่าเดิม ไม่แกว่ง
        assert_eq!(t.sample(1, 10_500_000, 11_000_000, 4), Some(a));
        // ต่างคน ต่างค่า
        assert_eq!(t.sample(2, 5, 5, 4), None);
    }

    #[test]
    fn cpu_tracker_forgets_closed() {
        let mut t = CpuTracker::new();
        t.sample(1, 0, 0, 2);
        t.sample(2, 0, 0, 2);
        t.retain(&[2]);
        assert_eq!(t.sample(1, 100, 100, 2), None); // pid 1 ถูกลืม -> เริ่มใหม่
        assert!(t.sample(2, 10_000_000, 10_000_000, 2).is_some());
    }

    #[test]
    fn system_cpu_from_idle_kernel_user() {
        let mut t = SysTracker::new();
        assert_eq!(t.sample(100, 1000, 500), None);
        // 1 วินาที: kernel +8_000_000 (รวม idle +6_000_000), user +2_000_000 -> ใช้งาน (2+2)/(8+2)= 40%
        let v = t.sample(100 + 6_000_000, 1000 + 8_000_000, 500 + 2_000_000).unwrap();
        assert!((v - 40.0).abs() < 0.01, "{v}");
        // เรียกถี่เกินไป: ค่าเดิม
        assert_eq!(t.sample(100 + 6_000_100, 1000 + 8_000_150, 500 + 2_000_050), Some(v));
        // ว่างหมด = 0%
        let v0 = t.sample(100 + 6_000_000 + 10_000_000, 1000 + 8_000_000 + 10_000_000, 500 + 2_000_000).unwrap();
        assert_eq!(v0, 0.0);
    }

    #[test]
    fn client_info_serializes_camel() {
        let c = ClientInfo { pid: 7, started_ms: 9, ram_mb: 1.5, cpu: None, has_window: true, hung: false };
        let v = serde_json::to_value(&c).unwrap();
        assert_eq!(v["startedMs"], 9);
        assert_eq!(v["ramMb"], 1.5);
        assert!(v["cpu"].is_null());
        assert_eq!(v["hasWindow"], true);
        let r = serde_json::to_value(&CloseResult { closed: true, forced: false }).unwrap();
        assert_eq!(r["closed"], true);
        let snap = Snapshot { clients: vec![], system: Some(SystemInfo { cpu: Some(12.5), ram_used_mb: 8000.0, ram_total_mb: 16000.0 }) };
        let v = serde_json::to_value(&snap).unwrap();
        assert_eq!(v["system"]["ramTotalMb"], 16000.0);
        assert_eq!(v["system"]["cpu"], 12.5);
        assert!(v["clients"].as_array().unwrap().is_empty());
    }

    #[cfg(not(windows))]
    #[test]
    fn non_windows_is_safe() {
        assert!(list(Policy::default()).unwrap().clients.is_empty());
        assert!(focus(1).is_err());
        assert!(close(1, 100, false).is_err());
        assert!(arrange(&[1], "Grid", 800, 450).is_err());
        assert!(arrange(&vec![1; 201], "Grid", 800, 450).is_err());
        assert_eq!(count(), 0);
    }
}
