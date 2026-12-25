# Skibidi Super X Account Manager v0.3

สร้างโดย **Gongzaza** · https://github.com/GongZlemonzcyths/Skibidi-Super-X · ชื่อโฟลเดอร์โปรเจกต์คือ `ACMRv1`

โปรแกรม Windows สำหรับจัดการบัญชี Roblox หลายบัญชี สร้างด้วย **Tauri 2 + Rust** หน้าจอเป็น HTML/CSS/JS ธรรมดา (ไม่ต้อง build ส่วนหน้าจอ)

## สิ่งที่ต้องติดตั้ง (ครั้งเดียว)
1. **Node.js** (LTS) — https://nodejs.org
2. **Rust** — https://rustup.rs (เลือกค่าเริ่มต้น)
3. **Visual Studio Build Tools** ที่ติ๊ก "Desktop development with C++" (Rust บน Windows ต้องใช้)
4. **WebView2** — Windows 10/11 ส่วนใหญ่มีอยู่แล้ว

## วิธีรัน
```powershell
cd C:\ProjectCode1\ACMRv1
npm install        # ครั้งแรกเท่านั้น
npm run dev        # เปิดโปรแกรมแบบทดลอง (ครั้งแรก compile นาน 3-10 นาที)
```

แก้ไฟล์ใน `src\` แล้วหน้าต่างมักโหลดใหม่เอง ถ้าไม่โหลดให้ปิดแล้วรัน `npm run dev` ใหม่

## วิธีสร้างตัวติดตั้ง
```powershell
npm run build
```
ไฟล์ติดตั้งอยู่ที่ `src-tauri\target\release\bundle\nsis\` — ติดตั้งทับเวอร์ชันเก่าได้ ข้อมูลไม่หาย

## ดูหน้าจออย่างเดียว (ไม่ต้องลง Rust)
เปิด `src\index.html` ด้วยเบราว์เซอร์ได้เลย ค่าที่ตั้งจะเก็บใน localStorage ของเบราว์เซอร์แทนไฟล์จริง

## ข้อมูลของโปรแกรมอยู่ที่ไหน
`%APPDATA%\com.oacld.acmr\data.json` (มี `data.json.bak` สำรองให้อัตโนมัติ)  
หน้า Settings → Advanced แสดงตำแหน่งจริงของเครื่องคุณ

## มีอะไรในโปรแกรม
Dashboard แบบวิดเจ็ต · Accounts + Account Profile · กลุ่มบัญชีและแมพโปรด · Multi-Instance พร้อม CPU/RAM และจัดหน้าต่าง · Multi Tools · Rejoin + Discord webhook · Activity Logs · Security Center · Automation · Developer Tools · สำรอง/กู้คืน · ล็อก PIN · อัปเดตในโปรแกรม · ปรับรูปลักษณ์/เมนู/ปุ่มลัด · ไทย/อังกฤษ

รายละเอียดอยู่ใน `docs/FEATURES.md` · การทดสอบครั้งแรกอยู่ใน `docs/TESTING.md`

## โครงโฟลเดอร์
```
ACMRv1/
├─ package.json
├─ docs/               CHANGELOG, FEATURES, ROADMAP, RELEASE, TESTING
├─ src/                หน้าจอ (HTML/CSS/JS ธรรมดา)
│  ├─ index.html
│  ├─ css/app.css
│  └─ js/
│     ├─ core.js       ค่าเริ่มต้น, เชื่อม Rust, บันทึกข้อมูล
│     ├─ app.js        title bar, เมนู, วาดหน้าจอ
│     ├─ data.js       ข้อมูลบัญชี
│     ├─ prefs.js      รูปลักษณ์, เมนู, ปุ่มลัด, ส่งออก/นำเข้าการตั้งค่า
│     ├─ i18n*.js      ภาษาไทย
│     ├─ ...           โมดูลตามฟังก์ชัน (launch, rejoin, backup, security, automation ฯลฯ)
│     └─ pages/        หน้าจอแต่ละหน้า
└─ src-tauri/          ฝั่ง Rust (เข้ารหัส, เปิดเกม, หน้าต่าง, อัปเดต, เรียก Roblox)
```

## ทดสอบตรรกะฝั่ง Rust (ไม่ต้องเปิดโปรแกรม)
```powershell
cd src-tauri
cargo test
```
