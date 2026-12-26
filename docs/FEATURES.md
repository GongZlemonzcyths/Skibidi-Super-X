# FEATURES — ฟังก์ชันจากลิสต์ 13 หมวด จัดเข้าแผนรายวัน

ที่มา: ไฟล์ที่คุณแนบมา (ตัดหมวด **6. Game & Experience Tracker** ออกทั้งหมด 15 รายการ) · รวมที่จัดลงแผน **162 รายการ** · **ทำแล้ว 115 รายการ** (รอทดสอบบนเครื่องจริง) · ตัดออกตามสั่ง 47 รายการ (วันที่ 12–15)
หมวด 1 ในไฟล์ไม่มีบรรทัดหัวข้อ ผมตั้งชื่อว่า Dashboard จากเนื้อหา

## ความหมายของชนิด
| ชนิด | ความหมาย | ความเสี่ยง |
|---|---|---|
| **L** ในเครื่อง | ข้อมูลอยู่ในโปรแกรมล้วน ไม่เรียก Roblox | ไม่มี |
| **A** บัญชีตัวเอง | ดึงข้อมูลของบัญชีที่คุณบันทึกไว้เอง ด้วยล็อกอินของบัญชีนั้น เรียกน้อย มีแคช | ต่ำ |
| **P** ค้นทีละรายการ | ค้นข้อมูลสาธารณะเมื่อคุณกดเอง (user/group/item ทีละรายการ) มีแคช | ต่ำ-กลาง |
| **X** เสี่ยง/จำกัด | Roblox กำลังจำกัดหรือตัดการเข้าถึงข้อมูลนี้ อาจใช้ไม่ได้บางส่วน ทำแบบ best-effort มี fallback | กลาง-สูง |

ถ้าข้อมูลดึงไม่ได้ หน้าจอต้องแสดง "ไม่พร้อมใช้งาน" และไม่ทำให้โปรแกรมพัง

## วันที่ 1 — โครงโปรเจกต์ + UI (ส่งแล้ว)  (1 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Auto Save | 13. Settings & Customization | L | ทำแล้วตั้งแต่วันที่ 1 (บันทึกอัตโนมัติ) |

## วันที่ 2 — Accounts จริง + จัดการบัญชี (เข้ารหัส DPAPI)  (19 รายการ) — ทำแล้ว รอทดสอบบนเครื่องคุณ
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Total Accounts Counter | 1. Dashboard | L | เลขจริงเริ่มวันที่ 2 |
| [x] | เพิ่มบัญชีด้วย Username | 2. Account Manager | L |  |
| [x] | Import / Export Account List | 2. Account Manager | L | Export (CSV/JSON) ไม่รวมรหัสผ่าน/Cookie เสมอ · Import รับ .txt/.csv/.json · แบบเข้ารหัสด้วยรหัสของคุณรวมอยู่กับ Backup วันที่ 6 |
| [x] | Edit Account Information | 2. Account Manager | L |  |
| [x] | Delete Account Entry | 2. Account Manager | L |  |
| [x] | Multi Account Selection | 2. Account Manager | L |  |
| [x] | Account Search | 2. Account Manager | L |  |
| [x] | Filter ตามสถานะ | 2. Account Manager | L |  |
| [x] | Sort ตามวันที่เพิ่ม | 2. Account Manager | L |  |
| [x] | Account Tags | 2. Account Manager | L |  |
| [x] | Favorite / Pin Account | 2. Account Manager | L |  |
| [x] | Account Notes | 2. Account Manager | L |  |
| [x] | Account Description | 2. Account Manager | L |  |
| [x] | Custom Avatar Preview | 2. Account Manager | L | เลือกรูปเองได้วันที่ 2 / ดึงรูปจาก Roblox วันที่ 9 |
| [x] | Duplicate Account Detection | 2. Account Manager | L |  |
| [x] | Bulk Edit Metadata | 2. Account Manager | L |  |
| [x] | Account Notes | 3. Account Profile | L | เขียนวันที่ 2 แสดงในหน้า Account Profile (วันที่ 9) |
| [x] | Account Tags | 3. Account Profile | L | เขียนวันที่ 2 แสดงในหน้า Account Profile (วันที่ 9) |
| [x] | Duplicate Detection | 11. Automation Center | L | ตรวจตอนเพิ่มวันที่ 2 · ตรวจอัตโนมัติอยู่ในการตรวจข้อมูลวันที่ 16 |

## วันที่ 3 — Launch + กลุ่มบัญชี + Favorite map  (1 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Account Grouping | 2. Account Manager | L | สร้าง/แก้/ลบกลุ่ม, สี, แมพเริ่มต้น, ดีเลย์, Launch ทั้งกลุ่ม (ส่งแล้ว รอทดสอบบนเครื่องจริง) |

งานจากโน้ตของคุณที่ทำในวันนี้ (ไม่อยู่ในลิสต์ 13 หมวด): Launch Roblox ด้วยบัญชีที่บันทึกไว้ (Place ID / ลิงก์เกม / ลิงก์เซิร์ฟส่วนตัว), Favorite map แบบจัดหมวด, สวิตช์ Multi-Instance แบบทดลอง (ตัวจริงวันที่ 4)

## วันที่ 4 — Multi-Instance + Monitor  (1 รายการ · ส่งแล้ว รอทดสอบ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Online / Offline Accounts | 1. Dashboard | L | นับจาก client ที่รันจริง (ส่งแล้ว รอทดสอบบนเครื่องจริง) วิดเจ็ตเต็มรูปแบบวันที่ 17 |

งานจากโน้ตของคุณที่ทำในวันนี้ (ไม่อยู่ในลิสต์ 13 หมวด): หน้าต่างล็อกอินในโปรแกรม — เปิดหน้าล็อกอินจริงของ Roblox ในหน้าต่างของโปรแกรม ถ้าบันทึกรหัสผ่านไว้โปรแกรมกรอกให้ (ถอดรหัสในฝั่ง Rust) ไม่งั้นคุณพิมพ์เอง · captcha/2FA ทำเองเสมอ · เก็บ Cookie ที่ได้ (เข้ารหัส DPAPI) · แยกข้อมูลเบราว์เซอร์ต่อบัญชีไม่ให้ล็อกอินปนกัน · ใช้กับบัญชีที่มีแต่รหัสผ่าน หรือ Cookie หมดอายุ (Expired) ได้

งานอื่นที่ทำเพิ่มในวันที่ 4 (ส่งแล้ว รอทดสอบบนเครื่องจริง): ตรวจจับ Roblox client จริง + Monitor CPU/RAM/เวลาที่เปิดต่อ client, Focus / Close / Restart / Close all, จัดหน้าต่าง Grid/Cascade/Custom, ลดความสำคัญของ process + โหมดประหยัดทรัพยากร, ผูก client กับบัญชีเอง (กรณีจับคู่ผิดกดยกเลิก/เลือกบัญชีใหม่ได้), ปุ่ม Check cookie, **Settings → Diagnostics** (รายงานสุขภาพโปรแกรมที่ไม่มีรหัสผ่าน/Cookie/ชื่อผู้ใช้) และไฟล์ errors.log เก็บ error/panic ไว้ส่งให้ผมครั้งเดียว · ยังไม่ทำ: จำกัด FPS (Roblox ไม่มีทางที่ปลอดภัย), ล็อกอินด้วย Google/Apple ในหน้าต่างล็อกอิน

## วันที่ 6 — Activity Logs + Backup/Restore  (3 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Account Backup | 2. Account Manager | L | Backup Now (ไฟล์ในเครื่อง) + Export Portable: ไม่ใส่รหัส = ไม่มีรหัสผ่าน/Cookie · ใส่รหัส = เข้ารหัสทั้งไฟล์ด้วยรหัสของคุณ (Argon2id + ChaCha20-Poly1305) ย้ายเครื่องได้ · ส่งแล้ว รอทดสอบ |
| [x] | Restore Account Records | 2. Account Manager | L | เพิ่มเฉพาะที่ยังไม่มี หรือแทนที่ทั้งหมด (สำรองของเดิมให้ก่อนเสมอ) · เลือกจากโฟลเดอร์หรือเลือกไฟล์เอง · ส่งแล้ว รอทดสอบ |
| [x] | Automatic Backup | 11. Automation Center | L | สำรองเองเมื่อข้อมูลเปลี่ยนทุก 1/6/24 ชม. เก็บล่าสุด N ไฟล์ · ตั้งเวลาละเอียดได้ที่หน้างานอัตโนมัติ (วันที่ 16) · ส่งแล้ว รอทดสอบ |

## วันที่ 7 — Settings หลัก + ล็อกโปรแกรม + ภาษา/ธีม  (2 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Dark / Light Mode | 13. Settings & Customization | L |  |
| [x] | Language Selector | 13. Settings & Customization | L | ไทย/อังกฤษ |

## วันที่ 8 — อัปเดตในโปรแกรม + ตัวติดตั้ง  (1 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Application Updates | 13. Settings & Customization | L |  |

## วันที่ 9 — ชั้นข้อมูล Roblox + Developer Tools + Account Profile  (30 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Roblox User ID Lookup | 2. Account Manager | P | ใช้ชั้นข้อมูล Roblox วันที่ 9 |
| [x] | Profile Link | 2. Account Manager | L | สร้างลิงก์จาก User ID |
| [x] | Username | 3. Account Profile | P |  |
| [x] | Display Name | 3. Account Profile | P |  |
| [x] | User ID | 3. Account Profile | P |  |
| [x] | Avatar | 3. Account Profile | P | จำกัดโดย thumbnail rate limit จึงแคชไว้ |
| [x] | Profile URL | 3. Account Profile | L |  |
| [x] | Account Creation Date | 3. Account Profile | P |  |
| [x] | Description | 3. Account Profile | P |  |
| [x] | Friends Count | 3. Account Profile | A | ดึงด้วยล็อกอินของบัญชีนั้นเอง |
| [x] | Followers Count | 3. Account Profile | X | (ส่งแล้ว: ดึงทีละค่า ค่าไหนดึงไม่ได้ขึ้น "Not available" ไม่กระทบค่าอื่น; รอทดสอบกับ Roblox จริง) Roblox ตัดการเข้าถึงแบบไม่ล็อกอินของ followers/followings: ใช้ได้เมื่อมีล็อกอินของบัญชีนั้น |
| [x] | Following Count | 3. Account Profile | X | เหมือน Followers Count |
| [x] | Roblox Badges | 3. Account Profile | X | ต้องล็อกอิน และเห็นเฉพาะ badge ที่ตั้งค่า Inventory Privacy อนุญาต |
| [x] | Public Inventory Overview | 3. Account Profile | X | ขึ้นกับตั้งค่าความเป็นส่วนตัวของ Inventory; ถ้าซ่อนจะแสดง 'hidden' |
| [x] | Public Groups | 3. Account Profile | X | รายชื่อกลุ่มของผู้ใช้เริ่มต้องล็อกอิน |
| [x] | Account History | 3. Account Profile | L | ประวัติบัญชีนี้ในโปรแกรม: เพิ่ม/เปิด/Rejoin/ข้อผิดพลาด |
| [x] | Roblox User ID Finder | 12. Developer Tools | P |  |
| [x] | Username Lookup | 12. Developer Tools | P |  |
| [x] | Avatar API Preview | 12. Developer Tools | P |  |
| [x] | Thumbnail API Preview | 12. Developer Tools | P |  |
| [x] | User Profile API Viewer | 12. Developer Tools | P |  |
| [x] | Experience ID Lookup | 12. Developer Tools | P | แปลง Place ID ↔ Universe ID (ใช้กับ Launch ด้วย) |
| [x] | Group ID Lookup | 12. Developer Tools | P |  |
| [x] | JSON Viewer | 12. Developer Tools | L |  |
| [x] | API Response Inspector | 12. Developer Tools | L |  |
| [x] | API Request History | 12. Developer Tools | L |  |
| [x] | Rate Limit Monitor | 12. Developer Tools | L | นับ 429 ที่โปรแกรมได้รับเอง |
| [x] | Error Log Viewer | 12. Developer Tools | L |  |
| [x] | API Status Monitor | 12. Developer Tools | P | ping จุดหลักตอนกด ไม่ยิงถี่ |
| [x] | Privacy Settings | 13. Settings & Customization | L | สวิตช์ปิด/เปิดการดึงข้อมูลจาก Roblox ทั้งหมด + ต่อบัญชี |

## วันที่ 10 — Security Center  (14 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Security Status | 4. Security Center | L |  |
| [x] | 2-Step Verification Checklist | 4. Security Center | L |  |
| [x] | Email Verification Status | 4. Security Center | X | ติ๊กเอง (ไม่อ่านอีเมลจาก Roblox) |
| [x] | Phone Verification Status | 4. Security Center | X | ติ๊กเอง (ไม่อ่านเบอร์จาก Roblox) |
| [x] | Password Health Reminder | 4. Security Center | L | เตือนตามอายุที่คุณระบุ + ตรวจรหัสซ้ำในเครื่อง (ไม่ส่งออกไปไหน) |
| [x] | Security Audit Log | 4. Security Center | L |  |
| [x] | Suspicious Activity Notes | 4. Security Center | L |  |
| [x] | Session Review | 4. Security Center | A | ตรวจว่าล็อกอินที่บันทึกยังใช้ได้ (เรียกน้อย ตอนกดตรวจ) |
| [x] | Account Recovery Notes | 4. Security Center | L | เก็บแบบเข้ารหัส |
| [x] | Backup Reminder | 4. Security Center | L |  |
| [x] | Security Notifications | 4. Security Center | L |  |
| [x] | Login History | 4. Security Center | L |  |
| [x] | Permission Checklist | 4. Security Center | L |  |
| [x] | Sensitive Data Masking | 4. Security Center | L | ซ่อนรหัส/Cookie เป็นค่าเริ่มต้น ซ่อนเองหลังเวลาที่ตั้ง และไม่เข้า Log/Export |

## วันที่ 11 — Multi Account Tools  (12 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Multi Account Dashboard | 5. Multi Account Tools | L |  |
| [x] | Account Comparison | 5. Multi Account Tools | L | เทียบข้อมูลในเครื่อง + ข้อมูล Roblox ที่ดึงไว้แล้ว |
| [x] | Bulk Account Tagging | 5. Multi Account Tools | L |  |
| [x] | Bulk Notes Editor | 5. Multi Account Tools | L |  |
| [x] | Multi Account Search | 5. Multi Account Tools | L |  |
| [x] | Group Selection | 5. Multi Account Tools | L |  |
| [x] | Account Switching Shortcuts | 5. Multi Account Tools | L | Ctrl+1–9 เลือกบัญชีของแต่ละปุ่มได้ |
| [x] | Account Status Monitoring | 5. Multi Account Tools | L |  |
| [x] | Account Activity Overview | 5. Multi Account Tools | L |  |
| [x] | Account Import Queue | 5. Multi Account Tools | L |  |
| [x] | Batch Profile Refresh | 5. Multi Account Tools | X | ทำเป็นคิวช้าๆ มีเพดานต่อนาที กันโดน rate limit |
| [x] | Multi Account Statistics | 5. Multi Account Tools | L |  |

## วันที่ 12 — Inventory & Collectibles  (13 รายการ) — ✂ ตัดออกตามสั่ง
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| – | Inventory Overview | 7. Inventory & Collectibles | A |  |
| – | Public Inventory Viewer | 7. Inventory & Collectibles | X | ดูได้เมื่อเจ้าของเปิดสาธารณะ/ใช้ล็อกอินของบัญชีตัวเอง |
| – | Limited Items Tracker | 7. Inventory & Collectibles | A |  |
| – | Item Details | 7. Inventory & Collectibles | P |  |
| – | Item Thumbnail | 7. Inventory & Collectibles | P |  |
| – | Item Rarity | 7. Inventory & Collectibles | L | แสดงตามข้อมูลที่ Roblox ให้ (Limited/Limited U, serial) ไม่ใช่คะแนนความหายาก |
| – | Item Value Notes | 7. Inventory & Collectibles | L | คุณกรอกเอง ไม่ดึงราคาจากเว็บอื่น |
| – | Favorite Items | 7. Inventory & Collectibles | L |  |
| – | Item Search | 7. Inventory & Collectibles | L | ค้นในรายการที่ดึงมาแล้ว |
| – | Item History | 7. Inventory & Collectibles | L | เก็บภาพรวมเป็นช่วงๆ |
| – | Collectibles Statistics | 7. Inventory & Collectibles | L |  |
| – | Inventory Comparison | 7. Inventory & Collectibles | X | เทียบระหว่างบัญชีของคุณเองเท่านั้น |
| – | Item Collection Categories | 7. Inventory & Collectibles | L |  |

## วันที่ 13 — Friends & Social  (10 รายการ) — ✂ ตัดออกตามสั่ง
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| – | Friends Overview | 8. Friends & Social Manager | A |  |
| – | Followers / Following | 8. Friends & Social Manager | X | ต้องล็อกอินของบัญชีนั้น และเรียกแบบแบ่งหน้าช้าๆ |
| – | Friend Search | 8. Friends & Social Manager | L | ค้นในรายการที่ดึงมาแล้ว |
| – | Friend Profile Preview | 8. Friends & Social Manager | P | ดูทีละคนตอนกด |
| – | Mutual Friends (เมื่อข้อมูลเปิดเผย) | 8. Friends & Social Manager | X | ต้องใช้ session ของบัญชีนั้น |
| – | Friend Notes | 8. Friends & Social Manager | L |  |
| – | Favorite Friends | 8. Friends & Social Manager | L |  |
| – | Social Activity Overview | 8. Friends & Social Manager | X | Roblox ประกาศจำกัดการ track/ขุดข้อมูลผู้ใช้ จึงสรุปเฉพาะตัวเลขของบัญชีตัวเองตามเวลา ไม่ติดตามกิจกรรมคนอื่น |
| – | Group Membership | 8. Friends & Social Manager | A |  |
| – | Social Relationship Tags | 8. Friends & Social Manager | L |  |

## วันที่ 14 — Roblox Groups (Group Manager)  (12 รายการ) — ✂ ตัดออกตามสั่ง
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| – | Group Search | 9. Group Manager | P |  |
| – | Group Information | 9. Group Manager | P |  |
| – | Group Icon | 9. Group Manager | P |  |
| – | Group Members | 9. Group Manager | X | แสดงจำนวนตามบทบาท + หน้าแรกเท่านั้น ไม่ดึงทั้งกลุ่ม |
| – | Group Roles | 9. Group Manager | P |  |
| – | Group Description | 9. Group Manager | P |  |
| – | Group Funds Overview (ถ้ามีข้อมูลที่เข้าถึงได้) | 9. Group Manager | X | เห็นได้เฉพาะกลุ่มที่บัญชีนั้นมีสิทธิ์ |
| – | Group Links | 9. Group Manager | L |  |
| – | Favorite Groups | 9. Group Manager | L |  |
| – | Group History | 9. Group Manager | L | เก็บภาพรวมเมื่อเปิดดู |
| – | Group Notes | 9. Group Manager | L |  |
| – | Group Comparison | 9. Group Manager | L | เทียบจากข้อมูลที่ดึงมาแล้ว |

## วันที่ 15 — Analytics & Statistics  (12 รายการ) — ✂ ตัดออกตามสั่ง
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| – | Account Growth Chart | 10. Analytics & Statistics | L |  |
| – | Account Creation Timeline | 10. Analytics & Statistics | L | ใช้วันที่สร้างบัญชีจาก Roblox ถ้าดึงแล้ว |
| – | Account Distribution | 10. Analytics & Statistics | L |  |
| – | Friends Statistics | 10. Analytics & Statistics | L | จากข้อมูลที่เก็บไว้ (ต้องมีวันที่ 9/13) |
| – | Followers Statistics | 10. Analytics & Statistics | L | จากข้อมูลที่เก็บไว้ (ต้องมีวันที่ 9/13) |
| – | Inventory Statistics | 10. Analytics & Statistics | L | จากข้อมูลที่เก็บไว้ (ต้องมีวันที่ 12) |
| – | Game Activity Statistics | 10. Analytics & Statistics | L | ตีความเป็นสถิติ Launch/Rejoin/เวลารันต่อแมพในโปรแกรม (ตัดข้อ 6 ออกแล้ว) — ถ้าไม่ต้องการ บอกได้ |
| – | Account Health Statistics | 10. Analytics & Statistics | L |  |
| – | Account Comparison Charts | 10. Analytics & Statistics | L |  |
| – | Export CSV / JSON | 10. Analytics & Statistics | L |  |
| – | Custom Date Range | 10. Analytics & Statistics | L |  |
| – | Analytics Report | 10. Analytics & Statistics | L |  |

## วันที่ 16 — Automation Center  (9 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Auto Refresh Profile Data | 11. Automation Center | X | รอบช้า มีเพดาน ปิดไว้เป็นค่าเริ่มต้น · ส่งแล้ว รอทดสอบ |
| [x] | Scheduled Data Sync | 11. Automation Center | X | รอบช้า มีเพดาน ปิดไว้เป็นค่าเริ่มต้น · ส่งแล้ว รอทดสอบ |
| [x] | Automatic Account Categorization | 11. Automation Center | L |  |
| [x] | Security Reminder | 11. Automation Center | L |  |
| [x] | Scheduled Reports | 11. Automation Center | L |  |
| [x] | Notification Rules | 11. Automation Center | L |  |
| [x] | Automatic Data Validation | 11. Automation Center | L | ตรวจไฟล์ข้อมูลและฟิลด์ + ตรวจ login ที่หมดอายุ |
| [x] | Import Queue Processing | 11. Automation Center | L | ต่อกับ Account Import Queue วันที่ 11 |
| [x] | Notification Settings | 13. Settings & Customization | L |  |

## วันที่ 17 — Dashboard v2 (วิดเจ็ต)  (14 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Account Health Overview | 1. Dashboard | L | คะแนนคำนวณเองในเครื่อง (login ใช้ได้ไหม, ไม่ได้ใช้นาน, ซ้ำ, checklist) ไม่ใช่คะแนนของ Roblox |
| [x] | Recently Added Accounts | 1. Dashboard | L |  |
| [x] | Recently Used Accounts | 1. Dashboard | L |  |
| [x] | Favorite Accounts | 1. Dashboard | L |  |
| [x] | Account Activity Timeline | 1. Dashboard | L |  |
| [x] | Quick Actions | 1. Dashboard | L |  |
| [x] | Account Statistics | 1. Dashboard | L |  |
| [x] | Security Alert Center | 1. Dashboard | L | รวมการแจ้งเตือนจาก Security Center (วันที่ 10) |
| [x] | System Status | 1. Dashboard | L |  |
| [x] | Storage Usage | 1. Dashboard | L |  |
| [x] | Account Growth Chart | 1. Dashboard | L | นับจากวันที่เพิ่มบัญชีในโปรแกรม |
| [x] | Recent Login History | 1. Dashboard | L | ประวัติที่โปรแกรมเปิดบัญชี ไม่ใช่ประวัติล็อกอินจริงของ Roblox |
| [x] | Customizable Dashboard Widgets | 1. Dashboard | L |  |
| [x] | Custom Dashboard Layout | 13. Settings & Customization | L | ลาก/ซ่อนวิดเจ็ต |

## วันที่ 18 — Settings & Customization (ส่วนที่เหลือ) + เก็บงาน  (8 รายการ)
| ✓ | ฟังก์ชัน | หมวดในลิสต์ | ชนิด | หมายเหตุ |
|---|---|---|---|---|
| [x] | Accent Color Selector | 13. Settings & Customization | L |  |
| [x] | Sidebar Customization | 13. Settings & Customization | L |  |
| [x] | Compact / Comfortable View | 13. Settings & Customization | L |  |
| [x] | Font Size | 13. Settings & Customization | L |  |
| [x] | Data Storage Settings | 13. Settings & Customization | L |  |
| [x] | Import / Export Settings | 13. Settings & Customization | L |  |
| [x] | Keyboard Shortcuts | 13. Settings & Customization | L |  |
| [x] | About & Credits | 13. Settings & Customization | L |  |


## ส่งแล้ว วันที่ 5 + 8 (รอทดสอบบนเครื่องจริง)
Rejoin (Start/Stop, ตรวจ client หลุด, Auto rejoin, Retry, หยุดเมื่อ cookie หมดอายุ/429), Discord webhook (แจ้งเตือน, test, ส่ง log), อัปเดตในโปรแกรมจาก GitHub Releases (Stable/Beta, ตรวจ SHA-256, ติดตั้งเมื่อกดเท่านั้น), workflow สร้างตัวติดตั้งอัตโนมัติ · ตัดออกตามสั่ง: บอทแคปหน้าจอ, Developer Mode
