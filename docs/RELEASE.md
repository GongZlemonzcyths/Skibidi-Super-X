# วิธีอัปโหลดโค้ดและออกเวอร์ชันใหม่ (สำหรับอัปเดตในโปรแกรม)

repo: https://github.com/GongZlemonzcyths/Skibidi-Super-X — โปรแกรมตั้งค่าไว้ให้แล้ว
ต้องเป็น repo **public** ระบบอัปเดตจึงจะอ่านได้ (โค้ดและเอกสารทุกไฟล์ที่ push จะมีคนอื่นเห็นได้)

## ครั้งแรก (repo ยังว่าง)
ลง Git ก่อน: https://git-scm.com/download/win
```powershell
git config --global user.name "Gongzaza"
git config --global user.email "อีเมล noreply จาก GitHub → Settings → Emails"

cd C:\ProjectCode1\ACMRv1
git init
git add .
git commit -m "v0.3.0"
git branch -M main
git remote add origin https://github.com/GongZlemonzcyths/Skibidi-Super-X.git
git push -u origin main
```
ตอน push ครั้งแรกจะมีหน้าต่างให้ล็อกอิน GitHub

## ออก Release
```powershell
git tag v0.3.0
git push origin v0.3.0
```
GitHub Actions (`.github/workflows/release.yml`) จะสร้างตัวติดตั้ง `*-setup.exe` แล้วเผยแพร่เป็น Release ให้เอง
ดูความคืบหน้าที่แท็บ **Actions** ของ repo ถ้าขึ้นกากบาทแดง ให้เปิดดูแล้วก๊อปข้อความ error มา

## เวอร์ชันถัดไป
1. แก้เลขเวอร์ชันให้ตรงกัน 3 ที่: `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` เช่นเป็น `0.3.1`
2. ```powershell
   git add .
   git commit -m "v0.3.1"
   git push
   git tag v0.3.1
   git push origin v0.3.1
   ```
3. เปิดโปรแกรมรุ่นเก่า → Settings → General → Check for updates

tag ที่มีขีด เช่น `v0.4.0-beta.1` = pre-release ใช้กับช่อง Beta

## โปรแกรมตรวจอะไรก่อนติดตั้ง
- ดาวน์โหลดเฉพาะ https จาก github.com / *.githubusercontent.com
- ต้องมี SHA-256 ของตัวติดตั้ง (GitHub แนบให้ใน Release อัตโนมัติ หรือแนบไฟล์ `<ชื่อตัวติดตั้ง>.sha256`) ไม่ตรง = ลบทิ้ง ไม่ติดตั้ง
- ติดตั้งเฉพาะเมื่อผู้ใช้กด "Restart to update"

## ข้อจำกัด
- ตัวติดตั้งยังไม่มีลายเซ็นดิจิทัล Windows SmartScreen อาจเตือน (กด More info → Run anyway)
- SHA-256 พิสูจน์ว่าไฟล์ตรงกับที่ Release ประกาศ ไม่ได้พิสูจน์ว่า Release เป็นของคุณ ให้ป้องกันบัญชี GitHub ด้วย 2FA
- Repo แบบ private ใช้ไม่ได้
