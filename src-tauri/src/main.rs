// ซ่อนหน้าต่าง console ตอนรันบน Windows (ตอน release)
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    acmr_lib::run()
}
