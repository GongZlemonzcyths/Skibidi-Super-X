/* พจนานุกรมภาษาไทย (วันที่ 7) — ข้อความอังกฤษ (ตรงทุกตัวอักษร) -> ไทย
   เพิ่มข้อความใหม่: ใส่คู่ใหม่ในนี้ ข้อความที่ไม่มีจะแสดงเป็นอังกฤษตามเดิม
   ข้อความที่มีชื่อบัญชี/ตัวเลขปนอยู่ใช้ตัวกฎ (rules) ด้านล่าง */
(function () {
  var D = ACM.i18n.dict;
  function add(o) { Object.keys(o).forEach(function (k) { D[k] = o[k]; }); }
  // เพิ่มเฉพาะคำที่ยังไม่มี (ไม่ทับคำแปลเดิมของส่วนอื่น)
  function addNew(o) { Object.keys(o).forEach(function (k) { if (D[k] === undefined) D[k] = o[k]; }); }

  /* ---------- เมนู / หัวหน้า ---------- */
  add({
    'Dashboard': 'แดชบอร์ด', 'Accounts': 'บัญชี', 'Groups': 'กลุ่ม', 'Multi-Instance': 'เปิดหลายหน้าต่าง', 'Activity Logs': 'บันทึกกิจกรรม', 'Settings': 'ตั้งค่า',
    'Main menu': 'เมนูหลัก', 'Minimise': 'ย่อหน้าต่าง', 'Maximise': 'ขยายหน้าต่าง', 'Close': 'ปิด', 'Notifications': 'การแจ้งเตือน', 'Switch theme': 'สลับธีม',
    'Lock now': 'ล็อกตอนนี้', 'Stable Release': 'เวอร์ชันเสถียร', 'Manage your Roblox accounts efficiently': 'จัดการบัญชี Roblox ของคุณอย่างมีประสิทธิภาพ',
    'Add, organise and launch every account in one place': 'เพิ่ม จัดระเบียบ และเปิดทุกบัญชีได้ในที่เดียว',
    'Every launch, rejoin, backup, update and error': 'ทุกการเปิดเกม การเข้าซ้ำ การสำรอง การอัปเดต และข้อผิดพลาด',
    'Security, backup, rejoin and update preferences': 'ความปลอดภัย การสำรอง การเข้าซ้ำ และการอัปเดต',
    'Run several Roblox clients, watch their load and keep them in a map': 'เปิด Roblox หลายตัว ดูการใช้ทรัพยากร และให้อยู่ในแมพที่ต้องการ',
    'Launch whole sets of accounts together with a delay between each': 'เปิดหลายบัญชีพร้อมกันเป็นชุด โดยเว้นระยะระหว่างบัญชี',
    'Browser preview · credentials are not encrypted': 'โหมดดูตัวอย่างในเบราว์เซอร์ · ข้อมูลล็อกอินไม่ถูกเข้ารหัส',
    'No notifications yet': 'ยังไม่มีการแจ้งเตือน',
    'Up': 'ขึ้น'
  });

  /* ---------- ทั่วไป ---------- */
  add({
    'Cancel': 'ยกเลิก', 'Save changes': 'บันทึกการแก้ไข', 'Delete': 'ลบ', 'Edit': 'แก้ไข', 'Confirm': 'ยืนยัน', 'Working…': 'กำลังทำงาน…', 'Choose file': 'เลือกไฟล์',
    'Choose another': 'เลือกไฟล์อื่น', 'Remove': 'เอาออก', 'Clear': 'ล้าง', 'Apply': 'ใช้', 'Name': 'ชื่อ', 'Status': 'สถานะ', 'Action': 'การทำงาน', 'Actions': 'การทำงาน',
    'Time': 'เวลา', 'Type': 'ชนิด', 'Account': 'บัญชี', 'Message': 'ข้อความ', 'Username': 'ชื่อผู้ใช้', 'Password': 'รหัสผ่าน', 'Cookie': 'Cookie', 'Group': 'กลุ่ม',
    'Description': 'คำอธิบาย', 'Favorite': 'รายการโปรด', 'Last launch': 'เปิดล่าสุด', 'Last Launch': 'เปิดล่าสุด', 'Map': 'แมพ', 'MAP': 'แมพ', 'Sort': 'เรียงลำดับ',
    'All': 'ทั้งหมด', 'None': 'ไม่มี', 'Yes': 'ใช่', 'No': 'ไม่', 'Default': 'ค่าเริ่มต้น', 'Custom': 'กำหนดเอง', 'Auto': 'อัตโนมัติ', 'Never': 'ไม่เลย',
    'Experimental': 'ทดลอง', 'Not yet': 'ยังไม่มี', 'Always on': 'เปิดตลอด', 'Preview: off': 'ตัวอย่าง: ปิด', 'View All': 'ดูทั้งหมด', 'View all accounts': 'ดูบัญชีทั้งหมด',
    'Open': 'เปิด', 'Open folder': 'เปิดโฟลเดอร์', 'Quit': 'ออกจากโปรแกรม', 'Quit now': 'ออกเลย', 'Restart': 'เริ่มใหม่', 'Focus': 'โฟกัส', 'Hide': 'ซ่อน', 'Show': 'แสดง',
    'Search accounts…': 'ค้นหาบัญชี…', 'Search by account or message…': 'ค้นหาจากบัญชีหรือข้อความ…', 'Search name, note, tag, map…': 'ค้นหาชื่อ โน้ต แท็ก แมพ…',
    'Newest first': 'ใหม่สุดก่อน', 'Oldest first': 'เก่าสุดก่อน', 'Name A–Z': 'ชื่อ A–Z', 'Sort accounts': 'เรียงลำดับบัญชี', 'Filter by group': 'กรองตามกลุ่ม', 'Filter by tag': 'กรองตามแท็ก',
    'All groups': 'ทุกกลุ่ม', 'All tags': 'ทุกแท็ก', 'No group': 'ไม่มีกลุ่ม', 'Clear filters': 'ล้างตัวกรอง', 'Dismiss': 'ปิดข้อความ', 'Select': 'เลือก',
    'Select all accounts': 'เลือกทุกบัญชี', 'Select all shown accounts': 'เลือกทุกบัญชีที่แสดงอยู่', 'Edit selected': 'แก้ไขที่เลือก', 'Launch selected': 'เปิดที่เลือก',
    'Delete selected': 'ลบที่เลือก', 'Import': 'นำเข้า', 'Export': 'ส่งออก', 'Not set': 'ยังไม่ตั้ง', 'Saved': 'บันทึกแล้ว', 'Expired': 'หมดอายุ', 'Offline': 'ออฟไลน์',
    'Running': 'กำลังทำงาน', 'Launching': 'กำลังเปิด', 'Launching…': 'กำลังเปิด…', 'Waiting': 'กำลังรอ', 'Ready': 'พร้อม', 'Duplicate': 'ซ้ำ', 'Invalid': 'ไม่ถูกต้อง',
    'Scope': 'ขอบเขต', 'Format': 'รูปแบบ', 'Which accounts': 'บัญชีที่จะส่งออก', 'Filtered': 'ที่กรองอยู่', 'Beta': 'เบต้า', 'Stable': 'เสถียร', 'Dark': 'มืด', 'Light': 'สว่าง', 'System': 'ตามระบบ',
    'English': 'English'
  });

  /* ---------- Dashboard ---------- */
  add({
    'Total Accounts': 'บัญชีทั้งหมด', 'Active Instances': 'หน้าต่างที่เปิดอยู่', 'CPU Usage': 'การใช้ CPU', 'RAM Usage': 'การใช้ RAM', 'CPU': 'CPU', 'RAM': 'RAM',
    'Running Instances': 'หน้าต่างที่กำลังทำงาน', 'Arrange': 'จัดเรียง', 'Recent Activity': 'กิจกรรมล่าสุด', 'Backup Status': 'สถานะการสำรอง', 'Backup Now': 'สำรองเดี๋ยวนี้',
    'Back up now': 'สำรองเดี๋ยวนี้', 'Restore': 'กู้คืน', 'Restore…': 'กู้คืน…', 'No backup yet': 'ยังไม่เคยสำรอง', 'Changes not saved': 'มีการเปลี่ยนแปลงที่ยังไม่ได้สำรอง', 'Up to date': 'เป็นปัจจุบัน',
    'Last backup:': 'สำรองล่าสุด:', 'Accounts saved:': 'บัญชีที่บันทึก:', 'Last backup': 'สำรองล่าสุด', 'Nothing saved yet': 'ยังไม่มีอะไรบันทึก', 'Add Account': 'เพิ่มบัญชี',
    'Launch': 'เปิดเกม', 'Showing': 'แสดง', 'Nothing has happened yet.': 'ยังไม่มีเหตุการณ์',
    'No activity yet. Adding, editing and deleting accounts shows up here.': 'ยังไม่มีกิจกรรม การเพิ่ม แก้ไข และลบบัญชีจะแสดงที่นี่',
    'No Roblox clients are running': 'ไม่มี Roblox ที่กำลังทำงาน', 'No Roblox clients are running.': 'ไม่มี Roblox ที่กำลังทำงาน',
    'Launch an account and it shows up here with its CPU and RAM.': 'เปิดบัญชีแล้วจะแสดงที่นี่พร้อม CPU และ RAM',
    'Use Launch on an account or a group. Clients you open from the app show up here with their CPU and RAM.': 'กดเปิดเกมที่บัญชีหรือกลุ่ม หน้าต่างที่เปิดจากโปรแกรมจะแสดงที่นี่พร้อม CPU และ RAM',
    'Updates every few seconds': 'อัปเดตทุกไม่กี่วินาที', 'Live monitoring works in the desktop app only.': 'การดูสดใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Measuring…': 'กำลังวัด…',
    'Add the Roblox accounts you own. Passwords and cookies are encrypted on this PC with Windows DPAPI.': 'เพิ่มบัญชี Roblox ที่คุณเป็นเจ้าของ รหัสผ่านและ Cookie จะถูกเข้ารหัสบนเครื่องนี้ด้วย Windows DPAPI',
    'No accounts yet': 'ยังไม่มีบัญชี', 'No accounts yet. Add the first one with': 'ยังไม่มีบัญชี เพิ่มบัญชีแรกด้วย', 'to add some.': 'เพื่อเพิ่ม', 'Showing 0 of 0 accounts': 'แสดง 0 จาก 0 บัญชี',
    'No accounts match this search.': 'ไม่มีบัญชีที่ตรงกับคำค้นนี้', 'No accounts match these filters.': 'ไม่มีบัญชีที่ตรงกับตัวกรองเหล่านี้',
    'Passwords and cookies are encrypted on this PC (Windows DPAPI)': 'รหัสผ่านและ Cookie ถูกเข้ารหัสบนเครื่องนี้ (Windows DPAPI)',
    'No password': 'ไม่มีรหัสผ่าน', 'Not saved': 'ไม่ได้บันทึก', 'No map saved': 'ไม่มีแมพที่บันทึก', 'No map': 'ไม่มีแมพ', 'No map set': 'ยังไม่ตั้งแมพ', 'Cookie saved (encrypted)': 'บันทึก Cookie แล้ว (เข้ารหัส)',
    'No password saved': 'ไม่ได้บันทึกรหัสผ่าน', 'No cookie saved': 'ไม่ได้บันทึก Cookie', 'Just now': 'เมื่อสักครู่'
  });

  /* ---------- Accounts / dialogs ---------- */
  add({
    'Name:Password': 'ชื่อ:รหัสผ่าน', 'Roblox login': 'ล็อกอินด้วย Roblox', 'Import file': 'นำเข้าไฟล์', 'How to add': 'วิธีเพิ่ม', 'Add Account': 'เพิ่มบัญชี', 'Add accounts': 'เพิ่มบัญชี',
    'Accounts, one per line': 'บัญชี หนึ่งบรรทัดต่อหนึ่งบัญชี', 'Account cookie': 'Cookie ของบัญชี', 'Account username': 'ชื่อผู้ใช้ของบัญชี', 'Paste the .ROBLOSECURITY value': 'วางค่า .ROBLOSECURITY',
    'Group (optional)': 'กลุ่ม (ไม่บังคับ)', 'Tags (comma separated)': 'แท็ก (คั่นด้วยจุลภาค)', 'Fill from a favorite map': 'เลือกจากแมพโปรด', 'Saved map (optional)': 'แมพที่บันทึก (ไม่บังคับ)',
    'Place ID or Roblox link': 'Place ID หรือลิงก์ Roblox', 'Place ID or link': 'Place ID หรือลิงก์', 'Choose a favorite…': 'เลือกแมพโปรด…', 'Choose a favorite map': 'เลือกแมพโปรด',
    'Fill the map fields from a favorite map': 'เติมช่องแมพจากแมพโปรด', 'Fill the default map from a favorite map': 'เติมแมพเริ่มต้นจากแมพโปรด', 'Nothing to add yet.': 'ยังไม่มีอะไรให้เพิ่ม',
    'Passwords are encrypted with Windows DPAPI before they are saved. Only add accounts you own.': 'รหัสผ่านถูกเข้ารหัสด้วย Windows DPAPI ก่อนบันทึก เพิ่มเฉพาะบัญชีที่คุณเป็นเจ้าของ',
    'One account at a time. The cookie is hidden while you type, saved encrypted with Windows DPAPI and never written to logs or exports. Roblox checks it the first time you launch. Only add accounts you own.':
      'เพิ่มได้ทีละบัญชี Cookie ถูกซ่อนขณะพิมพ์ บันทึกแบบเข้ารหัสด้วย Windows DPAPI และไม่ถูกเขียนลงบันทึกหรือไฟล์ส่งออก Roblox จะตรวจสอบเมื่อคุณเปิดเกมครั้งแรก เพิ่มเฉพาะบัญชีที่คุณเป็นเจ้าของ',
    'Drop a .txt, .csv or .json file here': 'ลากไฟล์ .txt .csv หรือ .json มาวางที่นี่',
    '.txt: username:password per line · .csv / .json: columns username, password, group, tags, note, description, map_name, map_target, pinned': '.txt: ชื่อ:รหัสผ่าน บรรทัดละบัญชี · .csv / .json: คอลัมน์ username, password, group, tags, note, description, map_name, map_target, pinned',
    'Rows in the file keep their own group, tags and map. These fields fill in the blanks.': 'แถวในไฟล์ใช้กลุ่ม แท็ก และแมพของตัวเอง ช่องเหล่านี้ใช้เติมเฉพาะที่ว่าง',
    'A Roblox window opens. Type your username, password and any 2-step code there, like you do in a browser. This app never sees your password. It only keeps the sign-in (cookie) that Roblox gives back, encrypted on this PC with Windows DPAPI.':
      'จะเปิดหน้าต่าง Roblox ให้พิมพ์ชื่อผู้ใช้ รหัสผ่าน และรหัสยืนยัน 2 ขั้นตอนที่นั่น เหมือนใช้เบราว์เซอร์ โปรแกรมนี้ไม่เห็นรหัสผ่านของคุณ เก็บเฉพาะการล็อกอิน (Cookie) ที่ Roblox ส่งกลับมา เข้ารหัสบนเครื่องนี้ด้วย Windows DPAPI',
    'Sign in on the real Roblox page': 'ล็อกอินที่หน้าจริงของ Roblox', 'Open Roblox login': 'เปิดหน้าล็อกอิน Roblox',
    'Sign-in with Google or Apple does not work in this window. Use your Roblox username and password, or paste a cookie on the Cookie tab. Only add accounts you own.':
      'การล็อกอินด้วย Google หรือ Apple ใช้ในหน้าต่างนี้ไม่ได้ ให้ใช้ชื่อผู้ใช้และรหัสผ่าน Roblox หรือวาง Cookie ในแท็บ Cookie เพิ่มเฉพาะบัญชีที่คุณเป็นเจ้าของ',
    'Username': 'ชื่อผู้ใช้', 'Pin to the top of the list': 'ปักหมุดไว้บนสุดของรายการ', 'Saved map': 'แมพที่บันทึก', 'Note (shown in the list)': 'โน้ต (แสดงในรายการ)', 'Short reminder': 'ข้อความเตือนสั้นๆ',
    'Longer details about this account': 'รายละเอียดเพิ่มเติมของบัญชีนี้', 'Avatar picture': 'รูปโปรไฟล์', 'Choose image': 'เลือกรูป',
    'Saved only on this PC. Picking a picture from Roblox comes with Day 9.': 'บันทึกไว้ในเครื่องนี้เท่านั้น',
    'Credentials (stored encrypted)': 'ข้อมูลล็อกอิน (เก็บแบบเข้ารหัส)', 'Saved · type to replace': 'บันทึกแล้ว · พิมพ์เพื่อแทนที่', 'Saved · paste to replace': 'บันทึกแล้ว · วางเพื่อแทนที่',
    'Never shown after saving': 'ไม่แสดงอีกหลังบันทึก', 'Remove saved password': 'ลบรหัสผ่านที่บันทึกไว้', 'Remove saved cookie': 'ลบ Cookie ที่บันทึกไว้', 'Log in with Roblox': 'ล็อกอินด้วย Roblox',
    'Check cookie': 'ตรวจ Cookie', 'Replaces the saved cookie. It has to be this same account': 'แทนที่ Cookie เดิม ต้องเป็นบัญชีเดียวกัน',
    'Set group': 'ตั้งกลุ่ม', 'Set note': 'ตั้งโน้ต', 'Add tags': 'เพิ่มแท็ก', 'Remove tags': 'ลบแท็ก', 'Set saved map': 'ตั้งแมพที่บันทึก', 'No change': 'ไม่เปลี่ยน', 'comma separated': 'คั่นด้วยจุลภาค',
    'Remove from group': 'เอาออกจากกลุ่ม', 'Clear note': 'ล้างโน้ต', 'Remove the saved map': 'ลบแมพที่บันทึก', 'Pin': 'ปักหมุด', 'Unpin': 'เลิกปักหมุด',
    'accounts. Leave a field empty to keep what each account has now.': 'บัญชี เว้นช่องว่างไว้เพื่อคงค่าเดิมของแต่ละบัญชี', 'Changing': 'กำลังแก้ไข',
    'Export accounts': 'ส่งออกบัญชี', 'Passwords and cookies are never exported.': 'รหัสผ่านและ Cookie จะไม่ถูกส่งออกเด็ดขาด',
    'The file holds usernames, groups, tags, notes, maps and dates. It is saved in': 'ไฟล์มีชื่อผู้ใช้ กลุ่ม แท็ก โน้ต แมพ และวันที่ บันทึกไว้ที่',
    '. An encrypted export that includes passwords arrives with Backup on Day 6.': '. หากต้องการส่งออกรวมรหัสผ่านแบบเข้ารหัส ใช้ Portable backup ใน Settings',
    'Delete this account?': 'ลบบัญชีนี้?', 'This removes': 'นี่จะลบ', 'from the list, together with the saved password and cookie. This cannot be undone.': 'ออกจากรายการ พร้อมรหัสผ่านและ Cookie ที่บันทึกไว้ ย้อนกลับไม่ได้',
    'This deletes all': 'นี่จะลบทั้งหมด', 'Only add accounts you own.': 'เพิ่มเฉพาะบัญชีที่คุณเป็นเจ้าของ', 'Username must be 3–20 letters, numbers or _ (no _ at the start or end)': 'ชื่อผู้ใช้ต้องมี 3–20 ตัว เป็นตัวอักษร ตัวเลข หรือ _ (ห้ามขึ้นต้นหรือลงท้ายด้วย _)'
  });

  /* ---------- Groups / Maps ---------- */
  add({
    'New Group': 'กลุ่มใหม่', 'New group': 'กลุ่มใหม่', 'Edit group': 'แก้ไขกลุ่ม', 'Delete group': 'ลบกลุ่ม', 'Create group': 'สร้างกลุ่ม', 'Save group': 'บันทึกกลุ่ม', 'Group name': 'ชื่อกลุ่ม', 'Group colour': 'สีของกลุ่ม', 'Colour': 'สี',
    'e.g. Farm accounts': 'เช่น บัญชีฟาร์ม', 'Default map': 'แมพเริ่มต้น', 'Default map name': 'ชื่อแมพเริ่มต้น', 'Default map · fill from a favorite': 'แมพเริ่มต้น · เลือกจากแมพโปรด', 'Delay between accounts': 'ระยะห่างระหว่างบัญชี',
    'Default (5 s from Settings)': 'ค่าเริ่มต้น (5 วินาทีจากตั้งค่า)', 'Leave empty to use the default. 3–120 seconds': 'เว้นว่างเพื่อใช้ค่าเริ่มต้น 3–120 วินาที', 'Wait between accounts (seconds)': 'รอระหว่างบัญชี (วินาที)',
    'Launch Group': 'เปิดทั้งกลุ่ม', 'MEMBERS': 'สมาชิก', 'MEMBERS ·': 'สมาชิก ·', 'Add or remove members with Edit group': 'เพิ่มหรือเอาสมาชิกออกได้ที่ แก้ไขกลุ่ม',
    'No groups yet': 'ยังไม่มีกลุ่ม', 'Create a group, give it a colour and a default map, then launch all its accounts together.': 'สร้างกลุ่ม ตั้งสีและแมพเริ่มต้น แล้วเปิดทุกบัญชีในกลุ่มพร้อมกัน',
    'Add accounts first, then put them in a group here.': 'เพิ่มบัญชีก่อน แล้วค่อยจัดเข้ากลุ่มที่นี่', 'No group (1)': 'ไม่มีกลุ่ม (1)', 'Accounts that are in no group': 'บัญชีที่ไม่อยู่ในกลุ่มใด',
    'Not set · choose one in Edit group': 'ยังไม่ตั้ง · เลือกที่ แก้ไขกลุ่ม', 'Accounts with no group use their own map': 'บัญชีที่ไม่มีกลุ่มใช้แมพของตัวเอง', 'Each account\'s own map': 'แมพของแต่ละบัญชี',
    'One map for all': 'แมพเดียวสำหรับทุกบัญชี', 'Choosing an account that is in another group moves it here.': 'การเลือกบัญชีที่อยู่กลุ่มอื่นอยู่จะย้ายมากลุ่มนี้',
    'Accounts with no map of their own use their favorite map of the same name, then the default map of their group.': 'บัญชีที่ไม่มีแมพของตัวเองจะใช้แมพโปรดชื่อเดียวกัน แล้วจึงใช้แมพเริ่มต้นของกลุ่ม',
    'Favorite maps': 'แมพโปรด', 'Add favorite map': 'เพิ่มแมพโปรด', 'Add map': 'เพิ่มแมพ', 'Edit favorite map': 'แก้ไขแมพโปรด', 'New favorite map': 'แมพโปรดใหม่', 'Favorite map': 'แมพโปรด', 'Map name': 'ชื่อแมพ', 'Save map': 'บันทึกแมพ', 'Category': 'หมวดหมู่', 'Note (optional)': 'โน้ต (ไม่บังคับ)',
    'e.g. Blox Fruits': 'เช่น Blox Fruits', 'e.g. Main': 'เช่น Main', 'e.g. farm, alt': 'เช่น farm, alt', 'e.g. 2753915549': 'เช่น 2753915549', 'e.g. 2753915549 or a private server link': 'เช่น 2753915549 หรือลิงก์เซิร์ฟเวอร์ส่วนตัว',
    'e.g. VIP server for farming': 'เช่น เซิร์ฟเวอร์ VIP สำหรับฟาร์ม', 'Delete this favorite map?': 'ลบแมพโปรดนี้?', 'is removed from your favorites. Accounts that already have this map saved keep it.': 'จะถูกลบออกจากแมพโปรด บัญชีที่บันทึกแมพนี้ไว้แล้วยังใช้ต่อได้',
    'Save the games you open often (a Place ID or a private server link), sort them into categories, and launch them with one click.': 'บันทึกเกมที่เปิดบ่อย (Place ID หรือลิงก์เซิร์ฟเวอร์ส่วนตัว) จัดเป็นหมวด และเปิดได้ในคลิกเดียว',
    'A game page link, a private server link or just the Place ID': 'ลิงก์หน้าเกม ลิงก์เซิร์ฟเวอร์ส่วนตัว หรือ Place ID อย่างเดียว',
    'A game page link, a private server link, or just the Place ID. Only roblox.com links are accepted': 'ลิงก์หน้าเกม ลิงก์เซิร์ฟเวอร์ส่วนตัว หรือ Place ID อย่างเดียว รับเฉพาะลิงก์ roblox.com',
    'A private server link works like a password for that server. It is saved only on this PC and never written to the activity log.': 'ลิงก์เซิร์ฟเวอร์ส่วนตัวใช้แทนรหัสผ่านของเซิร์ฟเวอร์นั้น บันทึกไว้ในเครื่องนี้เท่านั้น และไม่ถูกเขียนลงบันทึกกิจกรรม',
    'Launch with chosen accounts': 'เปิดด้วยบัญชีที่เลือก', 'Launch with chosen accounts…': 'เปิดด้วยบัญชีที่เลือก…', 'ACCOUNTS': 'บัญชี', 'ACCOUNTS TO KEEP IN THE MAP': 'บัญชีที่จะให้อยู่ในแมพ',
    'OR PLACE ID / PRIVATE SERVER LINK': 'หรือ PLACE ID / ลิงก์เซิร์ฟเวอร์ส่วนตัว', 'Pick a favorite map below': 'เลือกแมพโปรดด้านล่าง', 'Paste a Place ID or private server link': 'วาง Place ID หรือลิงก์เซิร์ฟเวอร์ส่วนตัว',
    'Which map to open': 'แมพที่จะเปิด', 'Window layout': 'รูปแบบการจัดหน้าต่าง', 'Arrange Roblox windows': 'จัดเรียงหน้าต่าง Roblox', 'Grid': 'ตาราง', 'Cascade': 'ซ้อนกัน', 'Remember this map on the chosen accounts': 'จำแมพนี้ไว้ในบัญชีที่เลือก',
    'Choose the accounts that should join this map.': 'เลือกบัญชีที่จะเข้าแมพนี้', 'Nothing to keep in the map.': 'ไม่มีอะไรให้คงไว้ในแมพ'
  });

  /* ---------- Multi-Instance / Rejoin ---------- */
  add({
    'Roblox clients': 'หน้าต่าง Roblox', 'Client': 'ตัวเปิด', 'Roblox client': 'หน้าต่าง Roblox', 'Allow several Roblox windows': 'อนุญาตหลายหน้าต่าง Roblox', 'Resource saver': 'ประหยัดทรัพยากร', 'Resource saver mode': 'โหมดประหยัดทรัพยากร',
    'CPU and RAM per client': 'CPU และ RAM ต่อหน้าต่าง', 'Rejoin': 'เข้าซ้ำ', 'Start Rejoin': 'เริ่มเข้าซ้ำ', 'Stop Rejoin': 'หยุดเข้าซ้ำ', 'Auto rejoin': 'เข้าซ้ำอัตโนมัติ', 'Auto rejoin when a client drops': 'เข้าซ้ำอัตโนมัติเมื่อหน้าต่างหลุด',
    'Webhook notification': 'แจ้งเตือนผ่าน Webhook', 'Send Discord webhook on drop': 'ส่งข้อความ Discord เมื่อหลุด', 'Webhook is not set. Add it in Settings to get messages': 'ยังไม่ได้ตั้ง Webhook ไปเพิ่มในตั้งค่าเพื่อรับข้อความ',
    'Unknown client': 'ไม่ทราบบัญชี', 'Which account?': 'บัญชีไหน?', 'Close all': 'ปิดทั้งหมด', 'Close client': 'ปิดหน้าต่าง', 'Close this Roblox client?': 'ปิดหน้าต่าง Roblox นี้?', 'Restart to update': 'รีสตาร์ทเพื่ออัปเดต',
    'Every Roblox window is closed, including ones this app did not open. Progress that is not saved in the game is lost.': 'ทุกหน้าต่าง Roblox จะถูกปิด รวมถึงที่โปรแกรมนี้ไม่ได้เปิด ความคืบหน้าในเกมที่ยังไม่บันทึกจะหายไป',
    'Custom link': 'ลิงก์กำหนดเอง', 'Custom map': 'แมพกำหนดเอง', 'Default map ·': 'แมพเริ่มต้น ·', 'Not registered.': 'ไม่ได้ลงทะเบียน', 'Nothing recorded.': 'ไม่มีข้อมูล'
  });

  /* ---------- Activity Logs ---------- */
  add({
    'Launch': 'เปิดเกม', 'Backup': 'สำรอง', 'Update': 'อัปเดต', 'Error': 'ข้อผิดพลาด', 'Security': 'ความปลอดภัย', 'Export .csv': 'ส่งออก .csv', 'Export .txt': 'ส่งออก .txt', 'Send to Webhook': 'ส่งไป Webhook', 'Clear logs': 'ล้างบันทึก',
    'The latest 1,000 entries are kept': 'เก็บ 1,000 รายการล่าสุด', 'Clear the activity log?': 'ล้างบันทึกกิจกรรม?', 'No log entries match this filter.': 'ไม่มีรายการที่ตรงกับตัวกรองนี้', 'No log entries to export': 'ไม่มีรายการให้ส่งออก',
    'No log entries to send': 'ไม่มีรายการให้ส่ง', 'The log is already empty': 'บันทึกว่างอยู่แล้ว', 'Added account': 'เพิ่มบัญชีแล้ว', 'Edited account': 'แก้ไขบัญชีแล้ว', 'Deleted account': 'ลบบัญชีแล้ว',
    'Created group': 'สร้างกลุ่มแล้ว', 'Deleted group': 'ลบกลุ่มแล้ว', 'Edited group': 'แก้ไขกลุ่มแล้ว', 'Program lock turned on': 'เปิดล็อกโปรแกรมแล้ว', 'Program lock turned off': 'ปิดล็อกโปรแกรมแล้ว', 'Program PIN changed': 'เปลี่ยน PIN แล้ว',
    'Client dropped': 'หน้าต่างหลุด', 'Rejoined': 'เข้าซ้ำแล้ว', 'Rejoin gave up': 'เลิกเข้าซ้ำ', 'Rejoin stopped': 'หยุดเข้าซ้ำแล้ว', 'Closed the Roblox client from this app': 'ปิดหน้าต่าง Roblox จากโปรแกรมนี้'
  });

  /* ---------- Settings ---------- */
  add({
    'General': 'ทั่วไป', 'Language': 'ภาษา', 'App interface language': 'ภาษาของหน้าจอโปรแกรม', 'Theme': 'ธีม', 'Dark is the default. System follows Windows': 'ค่าเริ่มต้นคือมืด "ตามระบบ" จะใช้ตาม Windows',
    'Start with Windows': 'เริ่มพร้อม Windows', 'Open the app when you sign in. With the tray on, it opens hidden in the tray': 'เปิดโปรแกรมเมื่อคุณเข้า Windows ถ้าเปิดถาดระบบไว้ จะเปิดแบบซ่อนอยู่ในถาด',
    'Keep running in the tray': 'ทำงานต่อในถาดระบบ', 'Closing the window hides it in the notification area, so Rejoin and backups keep working. Quit from the tray icon': 'การปิดหน้าต่างจะซ่อนลงถาดระบบ ทำให้ Rejoin และการสำรองทำงานต่อได้ ออกจากโปรแกรมที่ไอคอนในถาด',
    'Keep running in the tray?': 'ให้ทำงานต่อในถาดระบบ?', 'Hide to tray': 'ซ่อนลงถาด',
    'The window will hide in the notification area and the app keeps running, so Rejoin and automatic backups keep working. To exit for good, right-click the tray icon and choose': 'หน้าต่างจะซ่อนลงถาดระบบและโปรแกรมทำงานต่อ ทำให้ Rejoin และการสำรองอัตโนมัติยังทำงานอยู่ หากต้องการออกจริงๆ ให้คลิกขวาที่ไอคอนในถาดแล้วเลือก',
    'You can turn this off in Settings → Keep running in the tray.': 'ปิดได้ที่ ตั้งค่า → ทำงานต่อในถาดระบบ',
    'Program lock': 'ล็อกโปรแกรม', 'Ask for a PIN when the app opens, after idle time, and when it comes back from the tray. This keeps people at your PC out of the app. It does not encrypt your data': 'ถาม PIN เมื่อเปิดโปรแกรม เมื่อไม่ได้ใช้งานนาน และเมื่อกลับมาจากถาดระบบ ช่วยกันคนที่นั่งหน้าเครื่องคุณ แต่ไม่ได้เข้ารหัสข้อมูล',
    'Program PIN': 'PIN ของโปรแกรม', '4 to 8 digits. There is no PIN recovery': 'ตัวเลข 4–8 หลัก ไม่มีระบบกู้ PIN', 'Turn on Program lock to set one': 'เปิดล็อกโปรแกรมเพื่อตั้ง PIN', 'Change PIN': 'เปลี่ยน PIN',
    'Lock after idle': 'ล็อกเมื่อไม่ได้ใช้งาน', 'Lock again when the app has not been used for a while': 'ล็อกอีกครั้งเมื่อไม่ได้ใช้โปรแกรมสักพัก', '5 min': '5 นาที', '15 min': '15 นาที', '30 min': '30 นาที',
    'Encrypt account data': 'เข้ารหัสข้อมูลบัญชี', 'Passwords and cookies are always encrypted with Windows DPAPI. Only this Windows user on this PC can read them': 'รหัสผ่านและ Cookie ถูกเข้ารหัสด้วย Windows DPAPI เสมอ อ่านได้เฉพาะ Windows user นี้บนเครื่องนี้',
    'Browser preview only: nothing is really encrypted here. Run the desktop app for real encryption': 'ดูตัวอย่างในเบราว์เซอร์เท่านั้น ที่นี่ไม่มีการเข้ารหัสจริง ใช้โปรแกรมเดสก์ท็อปเพื่อเข้ารหัสจริง',
    'Automatic backup': 'สำรองอัตโนมัติ', 'Saves a copy when your accounts changed. Passwords and cookies stay encrypted for this Windows user, so only this PC can restore them': 'บันทึกสำเนาเมื่อบัญชีมีการเปลี่ยนแปลง รหัสผ่านและ Cookie ยังเข้ารหัสสำหรับ Windows user นี้ จึงกู้ได้เฉพาะเครื่องนี้',
    'Backup every': 'สำรองทุก', 'Checked while the app is open': 'ตรวจขณะเปิดโปรแกรม', 'Backup interval': 'ช่วงเวลาสำรอง', '1 h': '1 ชม.', '6 h': '6 ชม.', '24 h': '24 ชม.',
    'Keep the latest': 'เก็บล่าสุด', 'Older automatic backups are deleted. Backups you make yourself are never deleted': 'ไฟล์สำรองอัตโนมัติที่เก่ากว่าจะถูกลบ ไฟล์ที่คุณสำรองเองไม่ถูกลบ', 'backups kept': 'ไฟล์ที่เก็บ',
    'Decrease backups kept': 'ลดจำนวนไฟล์ที่เก็บ', 'Increase backups kept': 'เพิ่มจำนวนไฟล์ที่เก็บ', 'Portable backup': 'สำรองแบบพกพา', 'Export a file you can restore on another PC. Passwords and cookies are included only if you protect it with a password': 'ส่งออกไฟล์ที่กู้ได้บนเครื่องอื่น รหัสผ่านและ Cookie จะรวมไปด้วยเมื่อคุณป้องกันไฟล์ด้วยรหัสผ่านเท่านั้น',
    'Export…': 'ส่งออก…', 'From a backup in the folder or from a file': 'จากไฟล์สำรองในโฟลเดอร์ หรือจากไฟล์ที่เลือก', 'Backup folder': 'โฟลเดอร์สำรอง',
    'Rejoin and webhook': 'Rejoin และ Webhook', 'Discord webhook URL': 'URL ของ Discord webhook', 'Get a message when a client drops or a rejoin fails': 'รับข้อความเมื่อหน้าต่างหลุดหรือเข้าซ้ำไม่สำเร็จ', 'Send test message': 'ส่งข้อความทดสอบ',
    'Notify on drop': 'แจ้งเตือนเมื่อหลุด', 'Send the webhook message when a client closes': 'ส่งข้อความ Webhook เมื่อหน้าต่างปิด', 'Wait before rejoin': 'รอก่อนเข้าซ้ำ', 'Seconds to wait after a drop': 'จำนวนวินาทีที่รอหลังหลุด', 'wait': 'รอ',
    'Decrease wait': 'ลดเวลารอ', 'Increase wait': 'เพิ่มเวลารอ', 'Retry attempts': 'จำนวนครั้งที่ลองใหม่', 'Stop after this many failed rejoins': 'หยุดเมื่อเข้าซ้ำล้มเหลวครบจำนวนนี้', 'retries': 'ครั้ง', 'Decrease retries': 'ลดจำนวนครั้ง', 'Increase retries': 'เพิ่มจำนวนครั้ง',
    'Updates': 'อัปเดต', 'GitHub repository': 'GitHub repository', 'Where new versions are published, as owner/name. The repository must be public': 'ที่ที่ปล่อยเวอร์ชันใหม่ ในรูป owner/name repository ต้องเป็น public',
    'Update automatically': 'อัปเดตอัตโนมัติ', 'Check and download in the background. It installs only when you press Restart to update': 'ตรวจและดาวน์โหลดเบื้องหลัง จะติดตั้งเมื่อคุณกด "รีสตาร์ทเพื่ออัปเดต" เท่านั้น',
    'Release channel': 'ช่องการปล่อยเวอร์ชัน', 'Beta also offers pre-releases': 'เบต้าจะเห็นเวอร์ชันก่อนปล่อยจริงด้วย', 'Current version': 'เวอร์ชันปัจจุบัน', 'Check for updates': 'ตรวจหาอัปเดต',
    'Performance': 'ประสิทธิภาพ', 'Gives back memory from clients you are not looking at (at most once a minute each)': 'คืนหน่วยความจำจากหน้าต่างที่คุณไม่ได้ดูอยู่ (ไม่เกินนาทีละครั้งต่อหน้าต่าง)',
    'Limit client FPS': 'จำกัด FPS ของ Roblox', 'Not available yet. It needs a Roblox setting that can break after an update': 'ยังไม่พร้อมใช้ ต้องแก้การตั้งค่าของ Roblox ซึ่งอาจพังหลังอัปเดต', 'Lower client priority': 'ลดความสำคัญของหน้าต่าง Roblox',
    'Runs every client below normal priority so Windows stays responsive with many open': 'ให้ทุกหน้าต่างทำงานต่ำกว่าปกติ เพื่อให้ Windows ยังลื่นเมื่อเปิดหลายตัว', 'Wait between launches': 'รอระหว่างการเปิด', 'Default seconds between accounts when launching several (3 or more)': 'วินาทีเริ่มต้นระหว่างบัญชีเมื่อเปิดหลายบัญชี (ตั้งแต่ 3 ขึ้นไป)',
    'launch wait': 'เวลารอเปิด', 'Decrease launch wait': 'ลดเวลารอ', 'Increase launch wait': 'เพิ่มเวลารอ', 'Experimental. Lets a second and third account start. Also on the Multi-Instance page': 'ทดลอง ทำให้บัญชีที่สองและสามเปิดได้ มีที่หน้าเปิดหลายหน้าต่างด้วย',
    'Advanced': 'ขั้นสูง', 'Diagnostics': 'ตรวจสอบระบบ', 'Checks encryption, Roblox install, network and recent errors. Send the report when something does not work': 'ตรวจการเข้ารหัส การติดตั้ง Roblox เครือข่าย และข้อผิดพลาดล่าสุด ส่งรายงานมาเมื่อมีอะไรไม่ทำงาน',
    'Run checks': 'ตรวจสอบ', 'Where your data is saved': 'ที่เก็บข้อมูลของคุณ', 'Installing a new version over this one keeps everything in this folder.': 'การติดตั้งเวอร์ชันใหม่ทับเวอร์ชันนี้จะเก็บทุกอย่างในโฟลเดอร์นี้ไว้',
    'Checks automatically while the app is open': 'ตรวจอัตโนมัติขณะเปิดโปรแกรม'
  });

  /* ---------- Lock screen / PIN ---------- */
  add({
    'Program locked': 'โปรแกรมถูกล็อก', 'Enter your PIN to open Skibidi Super X Account Manager': 'ใส่ PIN เพื่อเปิด Skibidi Super X Account Manager', 'Unlock': 'ปลดล็อก', 'Forgot your PIN?': 'ลืม PIN?',
    'There is no PIN recovery, on purpose. To remove the lock, close the app, then delete the file': 'ไม่มีระบบกู้ PIN โดยตั้งใจ หากต้องการเอาล็อกออก ให้ปิดโปรแกรม แล้วลบไฟล์', 'in the data folder below and open the app again. Your accounts are not changed.': 'ในโฟลเดอร์ข้อมูลด้านล่าง แล้วเปิดโปรแกรมใหม่ บัญชีของคุณไม่เปลี่ยนแปลง',
    'Set a PIN': 'ตั้ง PIN', 'Choose 4 to 8 digits. This keeps people at your PC out of the app. It does not encrypt your data, and there is no PIN recovery.': 'เลือกตัวเลข 4–8 หลัก ช่วยกันคนที่นั่งหน้าเครื่องคุณไม่ให้เข้าโปรแกรม แต่ไม่ได้เข้ารหัสข้อมูล และไม่มีระบบกู้ PIN',
    'Enter your PIN to turn the lock off. The PIN is deleted.': 'ใส่ PIN เพื่อปิดล็อก PIN จะถูกลบ', 'Current PIN': 'PIN ปัจจุบัน', 'PIN': 'PIN', 'New PIN': 'PIN ใหม่', 'Repeat the new PIN': 'ใส่ PIN ใหม่อีกครั้ง', '4 to 8 digits': 'ตัวเลข 4–8 หลัก',
    'Save PIN': 'บันทึก PIN', 'Turn off': 'ปิด', 'Turn off Program lock': 'ปิดล็อกโปรแกรม', 'Enter your PIN': 'ใส่ PIN ของคุณ'
  });

  /* ---------- Backup / Restore ---------- */
  add({
    'Export backup': 'ส่งออกไฟล์สำรอง', 'A portable backup can be restored on another PC or Windows user. It holds your accounts, groups, favorite maps and settings.': 'ไฟล์สำรองแบบพกพากู้ได้บนเครื่องอื่นหรือ Windows user อื่น ประกอบด้วยบัญชี กลุ่ม แมพโปรด และการตั้งค่า',
    'Include passwords and cookies (protected by a password you choose)': 'รวมรหัสผ่านและ Cookie (ป้องกันด้วยรหัสผ่านที่คุณตั้ง)', 'Backup password': 'รหัสผ่านไฟล์สำรอง', 'At least 8 characters': 'อย่างน้อย 8 ตัวอักษร', 'Repeat the password': 'ใส่รหัสผ่านอีกครั้ง',
    'If you forget this password, the passwords and cookies in the file cannot be recovered by anyone, including this app. Keep the file somewhere safe.': 'หากลืมรหัสผ่านนี้ จะกู้รหัสผ่านและ Cookie ในไฟล์ไม่ได้ ไม่ว่าใครรวมถึงโปรแกรมนี้ เก็บไฟล์ไว้ในที่ปลอดภัย',
    'Without this option the file has': 'หากไม่เลือกตัวเลือกนี้ ไฟล์จะ', 'passwords, cookies or webhook link, so it is safe to share, but restored accounts will need cookies added again.': 'ไม่มีรหัสผ่าน Cookie หรือลิงก์ webhook จึงแชร์ได้อย่างปลอดภัย แต่บัญชีที่กู้คืนต้องเพิ่ม Cookie ใหม่',
    'Restore backup': 'กู้คืนจากไฟล์สำรอง', 'BACKUPS IN THE BACKUPS FOLDER': 'ไฟล์สำรองในโฟลเดอร์ BACKUPS', 'No backups here yet. Use Backup now first, or choose a file below.': 'ยังไม่มีไฟล์สำรองที่นี่ กดสำรองเดี๋ยวนี้ก่อน หรือเลือกไฟล์ด้านล่าง', 'Choose a backup file…': 'เลือกไฟล์สำรอง…',
    'Add what is missing': 'เพิ่มเฉพาะที่ยังไม่มี', 'Replace everything': 'แทนที่ทั้งหมด', 'Accounts with a name you already have are kept as they are. Nothing is overwritten or deleted.': 'บัญชีที่มีชื่อซ้ำกับที่มีอยู่จะคงไว้ตามเดิม ไม่มีอะไรถูกทับหรือลบ',
    'Your current accounts, groups, maps and settings are replaced. A copy of what you have now is saved to the Backups folder first.': 'บัญชี กลุ่ม แมพ และการตั้งค่าปัจจุบันจะถูกแทนที่ โดยจะบันทึกสำเนาของที่มีอยู่ตอนนี้ไว้ในโฟลเดอร์ Backups ก่อน',
    'This backup is protected with a password.': 'ไฟล์สำรองนี้ป้องกันด้วยรหัสผ่าน', 'Restore mode': 'โหมดการกู้คืน', 'HOW TO RESTORE': 'วิธีกู้คืน', 'Made on this PC (only this Windows user can restore its passwords and cookies)': 'สร้างบนเครื่องนี้ (เฉพาะ Windows user นี้เท่านั้นที่กู้รหัสผ่านและ Cookie ได้)',
    'Portable backup with passwords and cookies': 'สำรองแบบพกพา รวมรหัสผ่านและ Cookie', 'Portable backup without passwords and cookies': 'สำรองแบบพกพา ไม่รวมรหัสผ่านและ Cookie', 'Replace': 'แทนที่'
  });

  /* ---------- Diagnostics / update / อื่นๆ ---------- */
  add({
    'Copy report': 'คัดลอกรายงาน', 'Save report': 'บันทึกรายงาน', 'Clear error log': 'ล้างบันทึกข้อผิดพลาด', 'RECENT ERRORS': 'ข้อผิดพลาดล่าสุด', 'Roblox API': 'Roblox API', 'Encryption (Windows DPAPI)': 'การเข้ารหัส (Windows DPAPI)', 'Encrypt and decrypt works': 'เข้ารหัสและถอดรหัสได้ปกติ',
    'The report has no passwords, cookies or usernames. It is safe to send. The full error log is saved in the data folder as': 'รายงานไม่มีรหัสผ่าน Cookie หรือชื่อผู้ใช้ จึงส่งได้อย่างปลอดภัย บันทึกข้อผิดพลาดฉบับเต็มอยู่ในโฟลเดอร์ข้อมูลชื่อ',
    'Roblox launch link (roblox-player:)': 'ลิงก์เปิด Roblox (roblox-player:)', 'App': 'โปรแกรม', 'owner/name': 'owner/name', 'Stable · v0.3.0': 'เสถียร · v0.3.0'
  });
  // ข้อความชื่อ/เวอร์ชันและตัวเลขที่ไม่ต้องแปล ไม่ต้องใส่ในพจนานุกรม

  /* ---------- วันที่ 9: ข้อมูล Roblox / Account Profile / Developer Tools ---------- */
  addNew({
    'Developer Tools': 'เครื่องมือนักพัฒนา', 'Look up and test public Roblox data safely': 'ค้นหาและทดสอบข้อมูลสาธารณะของ Roblox อย่างปลอดภัย',
    'Account Profile': 'โปรไฟล์บัญชี', 'Public Roblox details and local history for one account': 'ข้อมูลสาธารณะจาก Roblox และประวัติในเครื่องของบัญชีเดียว',
    'Back to Accounts': 'กลับไปหน้าบัญชี', 'Profile': 'โปรไฟล์', 'Profile of': 'โปรไฟล์ของ', 'Refresh': 'รีเฟรช', 'Loading…': 'กำลังโหลด…', 'Find user ID': 'หา User ID', 'Looking…': 'กำลังค้นหา…',
    'This account is no longer here': 'ไม่มีบัญชีนี้แล้ว', 'It may have been deleted. Go back to the account list.': 'อาจถูกลบไปแล้ว กลับไปที่รายชื่อบัญชี',
    'Verified': 'ยืนยันแล้ว', 'Banned': 'ถูกแบน', 'Favorite': 'รายการโปรด',
    'Find the Roblox user ID': 'หา Roblox user ID',
    'Roblox needs the numeric user ID to show anything about this account. The app can look it up from the username': 'ต้องมี user ID (ตัวเลข) ของ Roblox จึงจะแสดงข้อมูลของบัญชีนี้ได้ โปรแกรมหาให้จากชื่อผู้ใช้ได้',
    'Accounts added with the Roblox login window already have it.': 'บัญชีที่เพิ่มด้วยหน้าต่างล็อกอิน Roblox จะมีอยู่แล้ว',
    'Turn on for this account': 'เปิดสำหรับบัญชีนี้',
    '. Nothing is requested from Roblox for this account, and what was saved earlier stays on this PC.': ' จึงไม่มีการขอข้อมูลจาก Roblox สำหรับบัญชีนี้ และข้อมูลที่เคยเก็บไว้ยังอยู่ในเครื่องนี้',
    'Account details': 'รายละเอียดบัญชี', 'Username': 'ชื่อผู้ใช้', 'Display name': 'ชื่อที่แสดง', 'User ID': 'User ID', 'Profile link': 'ลิงก์โปรไฟล์', 'Created': 'สร้างเมื่อ',
    'About (from Roblox)': 'คำอธิบายตัว (จาก Roblox)', 'Empty': 'ว่าง', 'Copy profile link': 'คัดลอกลิงก์โปรไฟล์', 'Open the profile on roblox.com': 'เปิดโปรไฟล์บน roblox.com',
    'Copy': 'คัดลอก', 'Open in browser': 'เปิดในเบราว์เซอร์', 'Profile link copied': 'คัดลอกลิงก์โปรไฟล์แล้ว',
    'Friends and followers': 'เพื่อนและผู้ติดตาม', 'Friends': 'เพื่อน', 'Followers': 'ผู้ติดตาม', 'Following': 'กำลังติดตาม', 'Not available': 'ไม่พร้อมใช้งาน',
    'Only the three totals. This app does not list or track other people.': 'แสดงแค่ตัวเลขรวม 3 ค่า โปรแกรมนี้ไม่แสดงรายชื่อและไม่ติดตามคนอื่น',
    'Roblox badges': 'เหรียญตรา Roblox', 'No Roblox badges.': 'ไม่มีเหรียญตรา Roblox',
    'Public inventory overview': 'ภาพรวมคลังของ (สาธารณะ)', 'Inventory': 'คลังของ', 'Private. Roblox does not show it to others': 'ส่วนตัว Roblox ไม่แสดงให้คนอื่นเห็น',
    'Public': 'สาธารณะ', 'Limited items (first page)': 'ไอเทม Limited (หน้าแรก)',
    'Only whether it is visible and a small count. No item list and no value estimate.': 'แสดงแค่ว่าเปิดให้ดูไหมและจำนวนคร่าวๆ ไม่มีรายการไอเทมและไม่ประเมินมูลค่า',
    'Public groups': 'กลุ่มสาธารณะ', 'Not in any public group.': 'ไม่ได้อยู่ในกลุ่มสาธารณะใดเลย',
    'Account history (this PC)': 'ประวัติบัญชี (ในเครื่องนี้)', 'Added': 'เพิ่มเมื่อ', 'Last launch': 'เปิดเกมล่าสุด', 'Never': 'ไม่เคย', 'Password changed': 'เปลี่ยนรหัสผ่านล่าสุด', 'Not recorded': 'ไม่ได้บันทึกไว้',
    'In the log': 'ในบันทึก', 'No log entries for this account yet.': 'ยังไม่มีบันทึกของบัญชีนี้',
    'Notes and tags (this PC)': 'โน้ตและแท็ก (ในเครื่องนี้)', 'Group': 'กลุ่ม', 'No group': 'ไม่มีกลุ่ม', 'Tags': 'แท็ก', 'None': 'ไม่มี', 'Note': 'โน้ต', 'Description': 'คำอธิบาย', 'Saved map': 'แมพที่บันทึก', 'No map saved': 'ไม่มีแมพที่บันทึกไว้',
    'Roblox data for this account': 'ข้อมูล Roblox ของบัญชีนี้',
    'Get data from Roblox for this account': 'ดึงข้อมูลจาก Roblox สำหรับบัญชีนี้',
    'Turn off to stop every request for this account. The global switch is in Settings': 'ปิดเพื่อหยุดทุกคำขอของบัญชีนี้ สวิตช์รวมอยู่ใน Settings',
    'Use this picture as the account picture': 'ใช้รูปนี้เป็นรูปบัญชี', 'Copies the saved Roblox picture into the account': 'คัดลอกรูปจาก Roblox ที่เก็บไว้มาเป็นรูปของบัญชี', 'Use picture': 'ใช้รูปนี้',
    'Delete the saved Roblox data': 'ลบข้อมูล Roblox ที่เก็บไว้', 'Removes what was loaded for this account from this PC': 'ลบข้อมูลที่โหลดมาของบัญชีนี้ออกจากเครื่องนี้', 'Delete': 'ลบ',
    'No Roblox user ID yet': 'ยังไม่มี Roblox user ID', 'Not loaded yet. Press Refresh': 'ยังไม่ได้โหลด กดรีเฟรช',
    'Updated, but some parts are not available': 'อัปเดตแล้ว แต่บางส่วนไม่พร้อมใช้งาน', 'Roblox data updated': 'อัปเดตข้อมูล Roblox แล้ว',
    'Roblox user ID found': 'พบ Roblox user ID แล้ว', 'Roblox data turned off for this account': 'ปิดข้อมูล Roblox ของบัญชีนี้แล้ว', 'Roblox data turned on for this account': 'เปิดข้อมูล Roblox ของบัญชีนี้แล้ว',
    'Picture copied from Roblox': 'คัดลอกรูปจาก Roblox แล้ว', 'Picture saved to this account': 'บันทึกรูปให้บัญชีนี้แล้ว',
    'Saved Roblox data deleted': 'ลบข้อมูล Roblox ที่เก็บไว้แล้ว', 'Saved Roblox data cleared': 'ล้างข้อมูล Roblox ที่เก็บไว้แล้ว',
    'Loading': 'กำลังโหลด', 'Could not refresh now.': 'รีเฟรชตอนนี้ไม่ได้', 'Not available.': 'ไม่พร้อมใช้งาน',
    'Account details': 'รายละเอียดบัญชี', 'Avatar picture': 'รูปบัญชี', 'Inventory overview': 'ภาพรวมคลังของ', 'Groups': 'กลุ่ม',
    /* ข้อความผิดพลาดจากชั้นข้อมูล Roblox (JS) */
    'Getting data from Roblox is turned off in Settings': 'การดึงข้อมูลจาก Roblox ถูกปิดไว้ใน Settings',
    'Getting data from Roblox is turned off for this account': 'การดึงข้อมูลจาก Roblox ถูกปิดสำหรับบัญชีนี้',
    'Getting data from Roblox works in the desktop app only': 'การดึงข้อมูลจาก Roblox ใช้ได้เฉพาะในโปรแกรมบนเดสก์ท็อป',
    'This account has no Roblox user ID yet': 'บัญชีนี้ยังไม่มี Roblox user ID',
    'This account has no Roblox user ID yet. Find it from the username first': 'บัญชีนี้ยังไม่มี Roblox user ID ให้หาจากชื่อผู้ใช้ก่อน',
    'Roblox did not send a usable picture': 'Roblox ไม่ได้ส่งรูปที่ใช้ได้มา', 'Could not read the picture from Roblox': 'อ่านรูปจาก Roblox ไม่ได้',
    'Enter a username first (3–20 letters, numbers or one _)': 'ใส่ชื่อผู้ใช้ก่อน (3–20 ตัว ตัวอักษร ตัวเลข หรือ _ ได้หนึ่งตัว)',
    'Roblox has no user with this name': 'Roblox ไม่มีผู้ใช้ชื่อนี้', 'Roblox sent details for a different user': 'Roblox ส่งรายละเอียดของผู้ใช้คนอื่นมา',
    'Enter the Roblox user ID first': 'ใส่ Roblox user ID ก่อน', 'The Roblox user ID must be numbers only': 'Roblox user ID ต้องเป็นตัวเลขเท่านั้น',
    /* Edit dialog */
    'Roblox profile': 'โปรไฟล์ Roblox', 'Roblox user ID': 'Roblox user ID', 'Not set': 'ยังไม่ได้ตั้ง', 'Numbers only. Needed to show this account\'s Roblox details': 'ตัวเลขเท่านั้น ต้องมีจึงจะแสดงข้อมูล Roblox ของบัญชีนี้ได้',
    'Find from username': 'หาจากชื่อผู้ใช้', 'Copy link': 'คัดลอกลิงก์', 'Open': 'เปิด', 'Do not get data from Roblox for this account': 'ไม่ดึงข้อมูลจาก Roblox สำหรับบัญชีนี้',
    'Use Roblox picture': 'ใช้รูปจาก Roblox', 'Saved only on this PC. “Use Roblox picture” needs the user ID above': 'บันทึกไว้ในเครื่องนี้เท่านั้น “ใช้รูปจาก Roblox” ต้องมี user ID ด้านบน',
    /* Settings */
    'Roblox data and privacy': 'ข้อมูล Roblox และความเป็นส่วนตัว', 'Get data from Roblox': 'ดึงข้อมูลจาก Roblox',
    'Master switch. Off means the app sends no request to Roblox for profiles, pictures or tools. Launching and login are not affected': 'สวิตช์รวม ปิด = โปรแกรมไม่ส่งคำขอไป Roblox เพื่อดูโปรไฟล์ รูป หรือเครื่องมือ การเปิดเกมและการล็อกอินไม่ได้รับผลกระทบ',
    'Requests per minute': 'คำขอต่อนาที',
    'The app slows itself down to stay under this. Lower is gentler on Roblox. If Roblox says "slow down", the app also waits on its own': 'โปรแกรมจะหน่วงตัวเองให้ไม่เกินค่านี้ ยิ่งต่ำยิ่งเบาต่อ Roblox ถ้า Roblox บอกให้ช้าลง โปรแกรมจะรอเองด้วย',
    'Use the saved login for some data': 'ใช้ล็อกอินที่บันทึกไว้กับข้อมูลบางอย่าง',
    'Off by default. Everything shown is public, so no login is needed. Turn on only if Roblox hides friend counts or groups without one. The login is only used for the account itself': 'ปิดไว้เป็นค่าเริ่มต้น ทุกอย่างที่แสดงเป็นข้อมูลสาธารณะ ไม่ต้องใช้ล็อกอิน เปิดเฉพาะเมื่อ Roblox ซ่อนจำนวนเพื่อนหรือกลุ่มถ้าไม่ล็อกอิน และจะใช้กับบัญชีนั้นเองเท่านั้น',
    'Saved Roblox data': 'ข้อมูล Roblox ที่เก็บไว้', 'Clear saved data': 'ล้างข้อมูลที่เก็บไว้',
    'Request history, limits and a status check for Roblox services': 'ประวัติคำขอ ขีดจำกัด และการตรวจสถานะบริการของ Roblox',
    /* Developer Tools */
    'Users': 'ผู้ใช้', 'Pictures': 'รูปภาพ', 'Experiences & groups': 'เกมและกลุ่ม', 'JSON viewer': 'ดู JSON', 'Requests': 'คำขอ', 'Status & limits': 'สถานะและขีดจำกัด', 'Errors': 'ข้อผิดพลาด',
    'Getting data from Roblox is turned off in Settings. These tools will not send any request.': 'การดึงข้อมูลจาก Roblox ถูกปิดไว้ใน Settings เครื่องมือเหล่านี้จะไม่ส่งคำขอใดๆ',
    'Requests use public Roblox data only and never include your login. The app slows itself down to stay under the limit in Settings. If Roblox changes or removes a page, the tool says it is not available.': 'คำขอใช้ข้อมูลสาธารณะของ Roblox เท่านั้น และไม่แนบล็อกอินของคุณ โปรแกรมหน่วงตัวเองให้ไม่เกินขีดจำกัดใน Settings ถ้า Roblox เปลี่ยนหรือเอาหน้าไหนออก เครื่องมือจะแจ้งว่าไม่พร้อมใช้งาน',
    'User ID finder and profile viewer': 'หา User ID และดูโปรไฟล์', 'One user at a time, public data only': 'ทีละผู้ใช้ ข้อมูลสาธารณะเท่านั้น',
    'Username or user ID': 'ชื่อผู้ใช้หรือ user ID', 'Find ID from username': 'หา ID จากชื่อผู้ใช้', 'Load profile from ID': 'โหลดโปรไฟล์จาก ID',
    'Username lookup': 'ผลค้นหาชื่อผู้ใช้', 'User profile': 'โปรไฟล์ผู้ใช้', 'Verified badge': 'เครื่องหมายยืนยัน', 'Response': 'ผลตอบกลับ', 'Banned': 'ถูกแบน', 'Yes': 'ใช่', 'No': 'ไม่',
    'From the saved copy': 'จากสำเนาที่เก็บไว้', 'Fresh from Roblox': 'ใหม่จาก Roblox', 'Saved copy (older than usual, Roblox could not be reached)': 'สำเนาที่เก็บไว้ (เก่ากว่าปกติ เพราะติดต่อ Roblox ไม่ได้)',
    'Avatar API preview': 'ตัวอย่าง Avatar API', 'Headshot, full body or bust of a user': 'ภาพใบหน้า เต็มตัว หรือครึ่งตัวของผู้ใช้', 'Headshot': 'ใบหน้า', 'Full body': 'เต็มตัว', 'Bust': 'ครึ่งตัว', 'Picture type': 'ชนิดรูป', 'Size': 'ขนาด',
    'Preview': 'ดูตัวอย่าง', 'Thumbnail API preview': 'ตัวอย่าง Thumbnail API', 'Item, experience icon or group icon': 'ไอเทม ไอคอนเกม หรือไอคอนกลุ่ม', 'Kind': 'ชนิด', 'Item / asset': 'ไอเทม / asset', 'Experience icon': 'ไอคอนเกม', 'Group icon': 'ไอคอนกลุ่ม', 'Thumbnail kind': 'ชนิดภาพขนาดย่อ',
    'Universe ID': 'Universe ID', 'Group ID': 'Group ID', 'Asset ID': 'Asset ID', 'Place ID': 'Place ID', 'ID type': 'ชนิด ID', 'Root place ID': 'Place ID หลัก',
    'Experience ID lookup': 'ค้นหา Experience ID', 'Convert between place ID and universe ID': 'แปลงระหว่าง Place ID และ Universe ID', 'Look up': 'ค้นหา', 'Experience': 'เกม', '(not given)': '(ไม่ได้ระบุ)',
    'Creator': 'ผู้สร้าง', 'Playing now': 'กำลังเล่นอยู่', 'Visits': 'จำนวนเข้าเล่น', 'Max players': 'ผู้เล่นสูงสุด', 'Genre': 'ประเภท', 'Updated': 'อัปเดตเมื่อ',
    'Group ID lookup': 'ค้นหา Group ID', 'Public group details only. No member list': 'รายละเอียดสาธารณะของกลุ่มเท่านั้น ไม่มีรายชื่อสมาชิก', 'Members': 'สมาชิก', 'Owner': 'เจ้าของ', 'No owner': 'ไม่มีเจ้าของ', 'Anyone can join': 'ใครก็เข้าร่วมได้', 'Locked': 'ถูกล็อก',
    'JSON': 'JSON', 'Paste any JSON to read it as a tree. Nothing is sent anywhere': 'วาง JSON เพื่ออ่านเป็นแผนผังต้นไม้ ไม่มีอะไรถูกส่งไปที่ไหน', 'Show as tree': 'แสดงเป็นต้นไม้', 'Format and copy': 'จัดรูปแบบและคัดลอก', 'Clear': 'ล้าง', 'Tree': 'ต้นไม้',
    'Expand all': 'ขยายทั้งหมด', 'Collapse': 'ยุบ', 'Copy JSON': 'คัดลอก JSON', 'Paste some JSON first': 'วาง JSON ก่อน', 'This is larger than 2 MB. Paste a smaller part': 'ใหญ่กว่า 2 MB วางส่วนที่เล็กกว่านี้', 'Could not copy this JSON': 'คัดลอก JSON นี้ไม่ได้', 'JSON copied': 'คัดลอก JSON แล้ว',
    'Formatted JSON copied': 'คัดลอก JSON ที่จัดรูปแบบแล้ว', 'Formatted. Copy is blocked here': 'จัดรูปแบบแล้ว แต่ที่นี่คัดลอกไม่ได้',
    'Reload list': 'โหลดรายการใหม่', 'The latest 150 requests this session. Only kept in memory': '150 คำขอล่าสุดในรอบนี้ เก็บไว้ในหน่วยความจำเท่านั้น', 'Time': 'เวลา', 'Method': 'วิธี', 'Address': 'ที่อยู่', 'Result': 'ผลลัพธ์', 'Time taken': 'ใช้เวลา', 'Details': 'รายละเอียด', 'Inspect': 'ตรวจ',
    'No requests yet. Use any tool or load a profile.': 'ยังไม่มีคำขอ ลองใช้เครื่องมือหรือโหลดโปรไฟล์', 'Press Reload list.': 'กดโหลดรายการใหม่', 'Saved copy': 'สำเนาที่เก็บไว้', 'Failed': 'ล้มเหลว',
    'Response inspector': 'ตรวจผลตอบกลับ', 'Sent as': 'ส่งแบบ', 'Public request (no login)': 'คำขอสาธารณะ (ไม่ใช้ล็อกอิน)', 'Signed-in request': 'คำขอแบบล็อกอิน', 'Served from': 'ได้ข้อมูลจาก', 'Saved copy, nothing was sent': 'สำเนาที่เก็บไว้ ไม่ได้ส่งอะไรออกไป', 'Error': 'ข้อผิดพลาด',
    'Response headers': 'ส่วนหัวของผลตอบกลับ', 'Response body': 'เนื้อหาผลตอบกลับ', 'No response body was kept. Pictures and old requests are not kept.': 'ไม่ได้เก็บเนื้อหาผลตอบกลับ รูปภาพและคำขอเก่าไม่ถูกเก็บ',
    'Refresh numbers': 'รีเฟรชตัวเลข', 'Reset counters': 'รีเซ็ตตัวนับ', 'Clear saved Roblox data': 'ล้างข้อมูล Roblox ที่เก็บไว้', 'Press Refresh numbers.': 'กดรีเฟรชตัวเลข',
    'Requests this minute': 'คำขอในนาทีนี้', 'Waiting after "slow down"': 'รอหลัง "ช้าลง"', 'Sent this session': 'ส่งในรอบนี้', 'Too many requests (429)': 'คำขอมากเกินไป (429)',
    'Global switch': 'สวิตช์รวม', 'On': 'เปิด', 'Off': 'ปิด', 'Errors this session': 'ข้อผิดพลาดในรอบนี้', 'Last "slow down" from Roblox': '"ช้าลง" ล่าสุดจาก Roblox', 'Saved copies': 'สำเนาที่เก็บไว้', 'Limit per minute': 'ขีดจำกัดต่อนาที',
    '(change in Settings → Roblox data and privacy)': '(เปลี่ยนที่ Settings → ข้อมูล Roblox และความเป็นส่วนตัว)',
    'API status monitor': 'ตรวจสถานะ API', 'Checks five Roblox services with one request each. Press only when needed': 'ตรวจบริการของ Roblox 5 ตัว ตัวละ 1 คำขอ กดเมื่อจำเป็นเท่านั้น', 'Check services': 'ตรวจบริการ', 'Checking…': 'กำลังตรวจ…',
    'Working': 'ใช้งานได้', 'Answered with a problem': 'ตอบกลับพร้อมปัญหา', 'Not reachable': 'เข้าถึงไม่ได้',
    'Reload': 'โหลดใหม่', 'Clear error file': 'ล้างไฟล์ข้อผิดพลาด', 'Unexpected errors the app wrote to its data folder': 'ข้อผิดพลาดที่ไม่คาดคิดซึ่งโปรแกรมเขียนไว้ในโฟลเดอร์ข้อมูล', 'Press Reload.': 'กดโหลดใหม่', 'Nothing recorded.': 'ไม่มีการบันทึก',
    'Errors in the activity log': 'ข้อผิดพลาดในบันทึกกิจกรรม', 'No errors in the activity log.': 'ไม่มีข้อผิดพลาดในบันทึกกิจกรรม',
    'Counters and request history cleared': 'ล้างตัวนับและประวัติคำขอแล้ว', 'Saved Roblox data cleared': 'ล้างข้อมูล Roblox ที่เก็บไว้แล้ว', 'Error file cleared': 'ล้างไฟล์ข้อผิดพลาดแล้ว', 'Roblox data works in the desktop app only': 'ข้อมูล Roblox ใช้ได้เฉพาะในโปรแกรมบนเดสก์ท็อป',
    'Enter a username (3–20 letters, numbers or one _)': 'ใส่ชื่อผู้ใช้ (3–20 ตัว ตัวอักษร ตัวเลข หรือ _ ได้หนึ่งตัว)', 'The user ID must be a number': 'user ID ต้องเป็นตัวเลข',
    'The user ID': 'user ID', 'The ID': 'ID', 'The place ID': 'place ID', 'The universe ID': 'universe ID', 'The group ID': 'group ID', 'must be a number': 'ต้องเป็นตัวเลข',
    /* ข้อความผิดพลาดจากฝั่ง Rust */
    'Getting data from Roblox is turned off in Settings → Roblox data and privacy': 'การดึงข้อมูลจาก Roblox ถูกปิดไว้ที่ Settings → ข้อมูล Roblox และความเป็นส่วนตัว',
    'Roblox did not accept this request (400)': 'Roblox ไม่รับคำขอนี้ (400)', 'Roblox did not send a number': 'Roblox ไม่ได้ส่งตัวเลขมา', 'Roblox did not send the counts': 'Roblox ไม่ได้ส่งตัวเลขรวมมา',
    'Roblox did not send the user\'s details': 'Roblox ไม่ได้ส่งรายละเอียดของผู้ใช้มา', 'Roblox has no experience with this place ID': 'Roblox ไม่มีเกมที่ใช้ place ID นี้', 'Roblox has no experience with this universe ID': 'Roblox ไม่มีเกมที่ใช้ universe ID นี้',
    'Roblox has no group with this ID': 'Roblox ไม่มีกลุ่มที่ใช้ ID นี้', 'Roblox has removed this endpoint (410)': 'Roblox เอาจุดเชื่อมต่อนี้ออกแล้ว (410)',
    'Roblox refused this request (403). The data may be private or need a signed-in account': 'Roblox ปฏิเสธคำขอนี้ (403) ข้อมูลอาจเป็นส่วนตัวหรือต้องล็อกอิน', 'Roblox says this does not exist (404)': 'Roblox แจ้งว่าไม่มีสิ่งนี้อยู่ (404)',
    'Roblox wants a signed-in account for this. The saved login is missing or has expired': 'Roblox ต้องการบัญชีที่ล็อกอินสำหรับข้อมูลนี้ ล็อกอินที่บันทึกไว้หายไปหรือหมดอายุแล้ว',
    'The picture from Roblox is empty or too large': 'รูปจาก Roblox ว่างเปล่าหรือใหญ่เกินไป', 'The picture from Roblox is not a PNG or JPEG': 'รูปจาก Roblox ไม่ใช่ PNG หรือ JPEG',
    'This account has no usable cookie. Add one in Edit': 'บัญชีนี้ไม่มี cookie ที่ใช้ได้ เพิ่มได้ที่ปุ่มแก้ไข', 'This address is not valid': 'ที่อยู่นี้ไม่ถูกต้อง', 'Roblox answered with something this app cannot read': 'Roblox ตอบกลับมาในรูปแบบที่โปรแกรมนี้อ่านไม่ได้',
    'No Roblox user has this username': 'ไม่มีผู้ใช้ Roblox ที่ใช้ชื่อนี้', 'A saved login is only sent to Roblox API addresses, with GET': 'ล็อกอินที่บันทึกไว้จะถูกส่งไปเฉพาะที่อยู่ API ของ Roblox ด้วยวิธี GET เท่านั้น',
    'A Roblox username has 3–20 letters, numbers or one _ (not at the start or end)': 'ชื่อผู้ใช้ Roblox ต้องมี 3–20 ตัว เป็นตัวอักษร ตัวเลข หรือ _ ได้หนึ่งตัว (ไม่อยู่ต้นหรือท้าย)',
    'Thumbnails': 'ภาพขนาดย่อ', 'Experiences': 'เกม',
    'Could not refresh now': 'รีเฟรชตอนนี้ไม่ได้', 'Check the username in Edit': 'ตรวจชื่อผู้ใช้ในหน้าแก้ไข', 'Check the username': 'ตรวจชื่อผู้ใช้', 'Try again later': 'ลองใหม่ภายหลัง', 'Unknown': 'ไม่ทราบ',
    'Each account also has its own switch on its Profile page': 'แต่ละบัญชีมีสวิตช์ของตัวเองในหน้าโปรไฟล์', 'Not valid JSON': 'ไม่ใช่ JSON ที่ถูกต้อง',
    'Picture type must be headshot, avatar or bust': 'ชนิดรูปต้องเป็น headshot, avatar หรือ bust', 'Thumbnail type must be asset, gameIcon or groupIcon': 'ชนิดภาพต้องเป็น asset, gameIcon หรือ groupIcon', 'Unknown request': 'คำขอที่ไม่รู้จัก'
  });

  /* ---------- ข้อความที่มีชื่อ/ตัวเลขปนอยู่ ---------- */
  var R = ACM.i18n.rules;
  function rule(re, fn) { R.push([re, fn]); }
  // กฎกว้างๆ ที่ขึ้นต้นด้วยคำทั่วไป ใช้เฉพาะข้อความของโปรแกรม (แจ้งเตือน/หัวข้อหน้าต่าง/aria-label) ไม่ใช้กับข้อมูลผู้ใช้
  function uiRule(re, fn) { R.push([re, fn, 'ui']); }
  rule(/^(\d+) accounts?$/, function (c) { return c + ' บัญชี'; });
  rule(/^(\d+) selected$/, function (c) { return 'เลือกแล้ว ' + c; });
  rule(/^(\d+) running$/, function (c) { return c + ' กำลังทำงาน'; });
  rule(/^Showing (\d+) of (\d+) accounts?$/, function (a, b) { return 'แสดง ' + a + ' จาก ' + b + ' บัญชี'; });
  rule(/^Showing (\d+) of (\d+) entries$/, function (a, b) { return 'แสดง ' + a + ' จาก ' + b + ' รายการ'; });
  rule(/^of (\d+) accounts?$/, function (c) { return 'จาก ' + c + ' บัญชี'; });
  rule(/^\+(\d+) this week$/, function (c) { return '+' + c + ' สัปดาห์นี้'; });
  rule(/^(\d+)m ago$/, function (c) { return c + ' นาทีที่แล้ว'; });
  rule(/^(\d+)h ago$/, function (c) { return c + ' ชม.ที่แล้ว'; });
  rule(/^(\d+)d ago$/, function (c) { return c + ' วันที่แล้ว'; });
  rule(/^(\d+) s$/, function (c) { return c + ' วินาที'; });
  rule(/^(\d+) seconds$/, function (c) { return c + ' วินาที'; });
  rule(/^All \((\d+)\)$/, function (c) { return 'ทั้งหมด (' + c + ')'; });
  rule(/^Shown \((\d+)\)$/, function (c) { return 'ที่แสดง (' + c + ')'; });
  rule(/^Selected \((\d+)\)$/, function (c) { return 'ที่เลือก (' + c + ')'; });
  rule(/^Apply to (\d+)$/, function (c) { return 'ใช้กับ ' + c + ' บัญชี'; });
  uiRule(/^Edit (\d+) accounts$/, function (c) { return 'แก้ไข ' + c + ' บัญชี'; });
  rule(/^Delete (\d+) accounts\?$/, function (c) { return 'ลบ ' + c + ' บัญชี?'; });
  uiRule(/^Delete group (.+)\?$/, function (g) { return 'ลบกลุ่ม ' + g + '?'; });
  rule(/^Colour (#[0-9a-fA-F]{6})$/, function (x) { return 'สี ' + x; });
  rule(/^(\d+) accounts? chosen · no map yet$/, function (c) { return 'เลือก ' + c + ' บัญชี · ยังไม่มีแมพ'; });
  rule(/^(\d+) will launch$/, function (c) { return c + ' บัญชีที่จะเปิด'; });
  rule(/^(\d+) problems?$/, function (c) { return c + ' ปัญหา'; });
  rule(/^(\d+) warnings?$/, function (c) { return c + ' คำเตือน'; });
  rule(/^Stable · (v[\d.]+)$/, function (v) { return 'เสถียร · ' + v; });
  rule(/^Last backup: (.+)$/, function (v) { return 'สำรองล่าสุด: ' + v; });
  rule(/^(.+) has no map yet\. Pick one to open\.$/, function (x) { return x + ' ยังไม่มีแมพ เลือกแมพที่จะเปิด'; });
  rule(/^is removed\. (\d+) accounts? stay in your list but will have no group\. The accounts themselves are not deleted\.$/, function (c) { return 'จะถูกลบ ' + c + ' บัญชียังอยู่ในรายการแต่ไม่มีกลุ่ม ตัวบัญชีไม่ถูกลบ'; });
  rule(/^now in (.+)$/, function (g) { return 'ตอนนี้อยู่ใน ' + g; });
  rule(/^Reachable \(HTTP (\d+)\)$/, function (c) { return 'เข้าถึงได้ (HTTP ' + c + ')'; });
  rule(/^Backed up (.+)$/, function (x) { return 'สำรองเมื่อ ' + x; });

  /* ---------- ข้อความแจ้ง (toast) และข้อผิดพลาดที่พบบ่อย ---------- */
  add({
    'Already locked': 'ล็อกอยู่แล้ว', 'Turn on Program lock in Settings first': 'เปิดล็อกโปรแกรมในตั้งค่าก่อน', 'Program lock is on': 'เปิดล็อกโปรแกรมแล้ว', 'Program lock is off': 'ปิดล็อกโปรแกรมแล้ว', 'PIN changed': 'เปลี่ยน PIN แล้ว',
    'Program lock works in the desktop app only': 'ล็อกโปรแกรมใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'The tray works in the desktop app only': 'ถาดระบบใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Starting with Windows works in the desktop app only': 'การเริ่มพร้อม Windows ใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป',
    'The app will start with Windows': 'โปรแกรมจะเริ่มพร้อม Windows', 'The app will not start with Windows': 'โปรแกรมจะไม่เริ่มพร้อม Windows', 'The PIN file was not found, so Program lock was turned off': 'ไม่พบไฟล์ PIN จึงปิดล็อกโปรแกรมให้',
    'Enter your current PIN (4 to 8 digits)': 'ใส่ PIN ปัจจุบัน (ตัวเลข 4–8 หลัก)', 'The new PIN must be 4 to 8 digits': 'PIN ใหม่ต้องเป็นตัวเลข 4–8 หลัก', 'The two PINs are not the same': 'PIN ทั้งสองช่องไม่ตรงกัน',
    'The password must be at least 8 characters': 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร', 'The two passwords are not the same': 'รหัสผ่านทั้งสองช่องไม่ตรงกัน', 'Enter the backup password': 'ใส่รหัสผ่านของไฟล์สำรอง',
    'There are no accounts to back up yet': 'ยังไม่มีบัญชีให้สำรอง', 'Backups work in the desktop app only': 'การสำรองใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Restore works in the desktop app only': 'การกู้คืนใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป',
    'A backup is already running': 'กำลังสำรองอยู่แล้ว', 'Launching works in the desktop app only': 'การเปิดเกมใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Monitoring works in the desktop app only': 'การเฝ้าดูใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป',
    'Opening folders works in the desktop app only': 'การเปิดโฟลเดอร์ใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Updates work in the desktop app only': 'การอัปเดตใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Sending messages works in the desktop app only': 'การส่งข้อความใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป',
    'This works in the desktop app only': 'ใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Test message sent. Check your Discord channel': 'ส่งข้อความทดสอบแล้ว ตรวจดูที่ช่อง Discord', 'Paste a webhook URL in Settings first': 'วาง URL webhook ในตั้งค่าก่อน', 'Paste a webhook URL first': 'วาง URL webhook ก่อน',
    'Add accounts first': 'เพิ่มบัญชีก่อน', 'Select at least one account first': 'เลือกอย่างน้อยหนึ่งบัญชีก่อน', 'Choose at least one account': 'เลือกอย่างน้อยหนึ่งบัญชี', 'Nothing to launch.': 'ไม่มีอะไรให้เปิด', 'Launch cancelled': 'ยกเลิกการเปิดแล้ว',
    'A launch is already running. Wait for it or cancel it first': 'กำลังเปิดอยู่ รอให้เสร็จหรือยกเลิกก่อน', 'Launch finished': 'เปิดเสร็จแล้ว', 'Already launching': 'กำลังเปิดอยู่แล้ว', 'Already running': 'ทำงานอยู่แล้ว', 'Roblox is limiting requests. Try again later': 'Roblox จำกัดจำนวนคำขอ ลองใหม่ภายหลัง',
    'You are up to date': 'คุณใช้เวอร์ชันล่าสุดแล้ว', 'Checking…': 'กำลังตรวจ…', 'Checking GitHub…': 'กำลังตรวจจาก GitHub…', 'Enter your GitHub repository as owner/name first': 'ใส่ GitHub repository ในรูป owner/name ก่อน', 'Install and restart': 'ติดตั้งและรีสตาร์ท',
    'Windows may show a SmartScreen warning because the installer is not code-signed.': 'Windows อาจแสดงคำเตือน SmartScreen เพราะตัวติดตั้งไม่ได้ลงลายเซ็นดิจิทัล', 'The app will close, install the update and open again. Your accounts and settings are kept.': 'โปรแกรมจะปิด ติดตั้งอัปเดต และเปิดใหม่ บัญชีและการตั้งค่าของคุณยังอยู่',
    'Choose a file first': 'เลือกไฟล์ก่อน', 'Nothing to add yet': 'ยังไม่มีอะไรให้เพิ่ม', 'Could not read this file': 'อ่านไฟล์นี้ไม่ได้', 'File is larger than 5 MB': 'ไฟล์ใหญ่กว่า 5 MB', 'No accounts found in this file': 'ไม่พบบัญชีในไฟล์นี้', 'This file is not valid JSON': 'ไฟล์นี้ไม่ใช่ JSON ที่ถูกต้อง',
    'Give the group a name': 'ตั้งชื่อกลุ่ม', 'Give the map a name': 'ตั้งชื่อแมพ', 'Enter a Place ID or a Roblox link': 'ใส่ Place ID หรือลิงก์ Roblox', 'Map link is not valid': 'ลิงก์แมพไม่ถูกต้อง',
    'That does not look like a cookie (one line, no spaces, at least 60 characters)': 'ไม่เหมือน Cookie (ต้องเป็นบรรทัดเดียว ไม่มีช่องว่าง อย่างน้อย 60 ตัวอักษร)', 'Roblox did not open a window': 'Roblox ไม่ได้เปิดหน้าต่าง',
    'Opening the Roblox login window…': 'กำลังเปิดหน้าต่างล็อกอิน Roblox…', 'Waiting for you to sign in…': 'กำลังรอให้คุณล็อกอิน…', 'Sign in on the Roblox window that just opened. This app does not see your password. The window closes by itself when you are done.': 'ล็อกอินในหน้าต่าง Roblox ที่เพิ่งเปิด โปรแกรมนี้ไม่เห็นรหัสผ่านของคุณ หน้าต่างจะปิดเองเมื่อเสร็จ',
    'The login window was closed before you finished. Nothing was saved': 'ปิดหน้าต่างล็อกอินก่อนเสร็จ ไม่มีอะไรถูกบันทึก', 'The login took too long and was cancelled. Try again': 'ล็อกอินนานเกินไปจึงยกเลิก ลองใหม่', 'Cookie checked: works': 'ตรวจ Cookie แล้ว: ใช้ได้', 'Cookie checked: expired': 'ตรวจ Cookie แล้ว: หมดอายุ',
    'Contacting Roblox…': 'กำลังติดต่อ Roblox…', 'Unknown error': 'ข้อผิดพลาดที่ไม่ทราบสาเหตุ', 'Report copied. Paste it in the chat': 'คัดลอกรายงานแล้ว วางในแชตได้เลย', 'Copy is blocked here. Use Save report instead': 'ที่นี่คัดลอกไม่ได้ ใช้ "บันทึกรายงาน" แทน', 'Running checks…': 'กำลังตรวจสอบ…',
    'Error log cleared': 'ล้างบันทึกข้อผิดพลาดแล้ว', 'No problems found': 'ไม่พบปัญหา', 'Skibidi Super X Account Manager diagnostics': 'รายงานตรวจสอบ Skibidi Super X Account Manager', 'Arranging windows works in the desktop app only': 'การจัดหน้าต่างใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป',
    'No Roblox windows to arrange': 'ไม่มีหน้าต่าง Roblox ให้จัดเรียง', 'Multi-Instance is on': 'เปิดโหมดหลายหน้าต่างแล้ว', 'Multi-Instance is off': 'ปิดโหมดหลายหน้าต่างแล้ว', 'Rejoin stopped': 'หยุดเข้าซ้ำแล้ว', 'Dropped. Rejoining in': 'หลุดแล้ว กำลังเข้าซ้ำใน'
  });
  /* ---------- ท่อนข้อความหน้าต่างๆ ที่ถูกแยกด้วยแท็กหนา/ตัวเลข ---------- */
  add({
    '(default)': '(ค่าเริ่มต้น)', 'chosen': 'ที่เลือก', 'before': 'ก่อน', 'The group': 'กลุ่ม', 'Decrease delay': 'ลดระยะห่าง', 'Increase delay': 'เพิ่มระยะห่าง',
    'Stable Release': 'เวอร์ชันเสถียร', 'Roblox clients seen': 'Roblox ที่พบ', 'Desktop app': 'โปรแกรมเดสก์ท็อป', 'Desktop app only': 'เฉพาะโปรแกรมเดสก์ท็อป', 'Place': 'Place', 'Private server': 'เซิร์ฟเวอร์ส่วนตัว', 'a Roblox link': 'ลิงก์ Roblox',
    'info': 'ข้อมูล', 'warn': 'คำเตือน', 'fail': 'ล้มเหลว', 'ok': 'ปกติ', 'INFO': 'ข้อมูล', 'WARN': 'คำเตือน', 'FAIL': 'ล้มเหลว', 'OK': 'ปกติ',
    'Backup failed': 'สำรองไม่สำเร็จ', 'Save failed': 'บันทึกไม่สำเร็จ', 'Export failed': 'ส่งออกไม่สำเร็จ', 'Update failed': 'อัปเดตไม่สำเร็จ', 'Webhook failed': 'ส่ง Webhook ไม่สำเร็จ', 'Launch failed': 'เปิดเกมไม่สำเร็จ',
    'Automatic backup failed': 'สำรองอัตโนมัติไม่สำเร็จ', 'Automatic backup saved': 'สำรองอัตโนมัติแล้ว', 'Backup saved': 'สำรองแล้ว', 'Portable backup exported': 'ส่งออกไฟล์สำรองแบบพกพาแล้ว', 'Could not arrange': 'จัดเรียงไม่ได้',
    'Could not change Multi-Instance': 'เปลี่ยนโหมดหลายหน้าต่างไม่ได้', 'Cannot show the password': 'แสดงรหัสผ่านไม่ได้', 'Could not read saved data, nothing will be overwritten': 'อ่านข้อมูลที่บันทึกไม่ได้ จะไม่มีการเขียนทับ',
    'Multi-Instance was switched off': 'ปิดโหมดหลายหน้าต่างแล้ว', 'Reading Roblox clients failed': 'อ่านรายการ Roblox ไม่สำเร็จ', 'Could not read the Roblox clients': 'อ่านรายการ Roblox ไม่ได้', 'Could not save a safety copy of your current data first, so nothing was changed': 'สำรองข้อมูลปัจจุบันไว้ก่อนไม่ได้ จึงไม่มีอะไรถูกเปลี่ยน',
    'Gave up': 'เลิกลองแล้ว', 'The checks could not run': 'ตรวจสอบไม่ได้', 'Rejoin stopped': 'หยุดเข้าซ้ำ', 'Nothing to keep in the map': 'ไม่มีอะไรให้คงไว้ในแมพ', 'Nothing to launch': 'ไม่มีอะไรให้เปิด',
    'Nothing can launch': 'ไม่มีบัญชีที่เปิดได้', 'Nothing added': 'ไม่ได้เพิ่มอะไร', 'Already saved or repeated': 'บันทึกไว้แล้วหรือซ้ำ', 'Stopped: Roblox is limiting requests': 'หยุด: Roblox จำกัดจำนวนคำขอ',
    'Windows would not bring the window forward. Click it in the taskbar': 'Windows ไม่ยอมดึงหน้าต่างขึ้นมา คลิกที่หน้าต่างบนแถบงานเอง', 'The client did not close': 'หน้าต่างไม่ยอมปิด', 'The client did not close, so nothing was restarted': 'หน้าต่างไม่ยอมปิด จึงไม่ได้เริ่มใหม่',
    'That client is already closed': 'หน้าต่างนั้นปิดไปแล้ว', 'That client is not running any more': 'หน้าต่างนั้นไม่ได้ทำงานแล้ว', 'Roblox client closed': 'หน้าต่าง Roblox ปิดแล้ว', 'Restarting the Roblox client': 'กำลังเริ่ม Roblox ใหม่',
    'Unlinked. Pick the right account for this client in the Map column': 'ยังไม่ได้ผูกบัญชี เลือกบัญชีที่ถูกต้องของหน้าต่างนี้ในคอลัมน์แมพ', 'Account no longer exists': 'บัญชีนี้ไม่มีแล้ว', 'The account was changed or removed': 'บัญชีถูกเปลี่ยนหรือลบไปแล้ว',
    'No cookie is saved for this account': 'บัญชีนี้ไม่ได้บันทึก Cookie', 'No account has a cookie saved yet. Open Edit on an account and paste one': 'ยังไม่มีบัญชีไหนบันทึก Cookie ไว้ เปิดแก้ไขที่บัญชีแล้ววาง Cookie',
    'The cookie has expired. Open Edit and use "Log in with Roblox"': 'Cookie หมดอายุ เปิดแก้ไขแล้วใช้ "ล็อกอินด้วย Roblox"', 'The login did not return a cookie': 'การล็อกอินไม่ได้ส่ง Cookie กลับมา', 'The Roblox login window is already open': 'หน้าต่างล็อกอิน Roblox เปิดอยู่แล้ว',
    'Signing in with Roblox works in the desktop app only': 'การล็อกอินด้วย Roblox ใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'Multi-Instance works in the desktop app only': 'โหมดหลายหน้าต่างใช้ได้เฉพาะในโปรแกรมเดสก์ท็อป', 'The launch was cancelled': 'ยกเลิกการเปิดแล้ว',
    'Encryption failed, nothing was saved': 'เข้ารหัสไม่สำเร็จ ไม่มีอะไรถูกบันทึก', 'Cannot decrypt this value outside the real app': 'ถอดรหัสค่านี้นอกโปรแกรมจริงไม่ได้', 'Browser preview only: credentials are NOT encrypted here': 'ดูตัวอย่างในเบราว์เซอร์เท่านั้น: ข้อมูลล็อกอินไม่ได้ถูกเข้ารหัสที่นี่',
    'Image is larger than 8 MB': 'รูปใหญ่กว่า 8 MB', 'Could not read this image': 'อ่านรูปนี้ไม่ได้', 'This file is too large to be a backup': 'ไฟล์นี้ใหญ่เกินกว่าจะเป็นไฟล์สำรอง', 'Reading the file…': 'กำลังอ่านไฟล์…', 'Looking…': 'กำลังค้นหา…',
    'This takes a few seconds (it tests the connection to Roblox).': 'ใช้เวลาไม่กี่วินาที (ทดสอบการเชื่อมต่อกับ Roblox)', 'Skibidi Super X Account Manager can reach this channel.': 'Skibidi Super X Account Manager ส่งถึงช่องนี้ได้',
    'That is not a Discord webhook link. It looks like https://discord.com/api/webhooks/…': 'นี่ไม่ใช่ลิงก์ Discord webhook ลิงก์ที่ถูกต้องมีรูปแบบ https://discord.com/api/webhooks/…', 'Automatic checks are off': 'ปิดการตรวจอัตโนมัติอยู่',
    'Update ready · Restart': 'อัปเดตพร้อมแล้ว · รีสตาร์ท', 'Passwords and cookies are never included in this file.': 'ไฟล์นี้ไม่มีรหัสผ่านและ Cookie เด็ดขาด', 'Roblox windows that are open stay open, but Rejoin': 'หน้าต่าง Roblox ที่เปิดอยู่ยังคงเปิดอยู่ แต่ Rejoin',
    'This group has no accounts yet': 'กลุ่มนี้ยังไม่มีบัญชี', 'This map no longer exists': 'แมพนี้ไม่มีแล้ว', 'There are no accounts in this choice': 'ไม่มีบัญชีในตัวเลือกนี้', 'It has no accounts.': 'ไม่มีบัญชี', 'No accounts.': 'ไม่มีบัญชี',
    'Choose at least one account to keep in the map': 'เลือกอย่างน้อยหนึ่งบัญชีที่จะให้อยู่ในแมพ', 'Enter a Place ID or a Roblox link, or choose a favorite map': 'ใส่ Place ID หรือลิงก์ Roblox หรือเลือกแมพโปรด', 'Pick a favorite map or paste a Place ID / private server link': 'เลือกแมพโปรด หรือวาง Place ID / ลิงก์เซิร์ฟเวอร์ส่วนตัว',
    'Map target must be a Place ID (digits) or an https://…roblox.com link': 'เป้าหมายแมพต้องเป็น Place ID (ตัวเลข) หรือลิงก์ https://…roblox.com', 'The map must be a Place ID (digits) or an https://…roblox.com link': 'แมพต้องเป็น Place ID (ตัวเลข) หรือลิงก์ https://…roblox.com',
    'Not a Roblox username (3–20 letters, numbers or _)': 'ไม่ใช่ชื่อผู้ใช้ Roblox (3–20 ตัว ตัวอักษร ตัวเลข หรือ _)', 'JSON must be a list of accounts, or an object with an "accounts" list': 'JSON ต้องเป็นรายการบัญชี หรือออบเจ็กต์ที่มีรายการ "accounts"',
    'Empty username': 'ชื่อผู้ใช้ว่าง', 'Add accounts first.': 'เพิ่มบัญชีก่อน', 'Leave empty to use the default.': 'เว้นว่างเพื่อใช้ค่าเริ่มต้น', 'Account': 'บัญชี', 'No PIN is set': 'ยังไม่ได้ตั้ง PIN', 'The lock file is damaged': 'ไฟล์ล็อกเสียหาย', 'Next account in': 'บัญชีถัดไปใน',
    'This cookie works, but it belongs to': 'Cookie นี้ใช้ได้ แต่เป็นของ', 'Roblox says this account is': 'Roblox แจ้งว่าบัญชีนี้คือ', 'Report saved →': 'บันทึกรายงานแล้ว →',
    'Version': 'เวอร์ชัน', 'Size': 'ขนาด', 'Last changed': 'แก้ไขล่าสุด', 'Downloading': 'กำลังดาวน์โหลด', 'Installer started': 'เริ่มตัวติดตั้งแล้ว', 'Group map': 'แมพของกลุ่ม', 'Cancelled': 'ยกเลิกแล้ว', 'Cleared': 'ล้างแล้ว', 'Sent': 'ส่งแล้ว', 'Test message': 'ข้อความทดสอบ',
    'Watching': 'กำลังเฝ้าดู', 'Generated': 'สร้างเมื่อ', 'Launched': 'เปิดแล้ว', 'Skipped': 'ข้ามแล้ว', 'Failed': 'ล้มเหลว', 'Updated': 'อัปเดตแล้ว', 'Deleted': 'ลบแล้ว', 'Restored': 'กู้คืนแล้ว', 'Renamed': 'เปลี่ยนชื่อแล้ว', 'Added': 'เพิ่มแล้ว'
  });
  rule(/^Created group (.+)$/, function (x) { return 'สร้างกลุ่ม ' + x + ' แล้ว'; });
  rule(/^Saved group (.+)$/, function (x) { return 'บันทึกกลุ่ม ' + x + ' แล้ว'; });
  rule(/^Edited group (.+)$/, function (x) { return 'แก้ไขกลุ่ม ' + x + ' แล้ว'; });
  rule(/^Deleted group (.+?)( \((\d+) accounts? now have no group\))?$/, function (x, _a, c) { return 'ลบกลุ่ม ' + x + ' แล้ว' + (c ? ' (' + c + ' บัญชีตอนนี้ไม่มีกลุ่ม)' : ''); });
  rule(/^Updated (\d+) accounts?$/, function (c) { return 'อัปเดต ' + c + ' บัญชีแล้ว'; });
  rule(/^Deleted (\d+) accounts?$/, function (c) { return 'ลบ ' + c + ' บัญชีแล้ว'; });
  rule(/^Added (\d+) accounts$/, function (c) { return 'เพิ่ม ' + c + ' บัญชีแล้ว'; });
  rule(/^Bulk edit: updated (\d+) accounts?$/, function (c) { return 'แก้ไขหลายบัญชี: อัปเดต ' + c + ' บัญชี'; });
  rule(/^Exported (\d+) accounts? → (.+)$/, function (c, p) { return 'ส่งออก ' + c + ' บัญชี → ' + p; });
  rule(/^Exported (\d+) accounts? to (\w+)$/, function (c, f) { return 'ส่งออก ' + c + ' บัญชีเป็น ' + f; });
  rule(/^Exported (\d+) entries to (.+)$/, function (c, p) { return 'ส่งออก ' + c + ' รายการไปที่ ' + p; });
  rule(/^Sent (\d+) entries to Discord$/, function (c) { return 'ส่ง ' + c + ' รายการไป Discord แล้ว'; });
  rule(/^Cleared (\d+) entries$/, function (c) { return 'ล้าง ' + c + ' รายการแล้ว'; });
  rule(/^Activity log cleared \((\d+) entries\)$/, function (c) { return 'ล้างบันทึกกิจกรรมแล้ว (' + c + ' รายการ)'; });
  rule(/^Activity log \((\d+) latest\)$/, function (c) { return 'บันทึกกิจกรรม (' + c + ' ล่าสุด)'; });
  rule(/^Restored (\d+) accounts?$/, function (c) { return 'กู้คืน ' + c + ' บัญชีแล้ว'; });
  rule(/^(\d+) skipped \(already in the list\)$/, function (c) { return 'ข้าม ' + c + ' (มีในรายการแล้ว)'; });
  rule(/^(\d+) skipped$/, function (c) { return 'ข้าม ' + c; });
  rule(/^(\d+) password\/cookie could not be read and was left out$/, function (c) { return c + ' รายการรหัสผ่าน/Cookie อ่านไม่ได้จึงไม่ถูกรวม'; });
  rule(/^Restored from (.+?) \((replace|merge)\): (\d+) accounts? added(, (\d+) already existed)?$/, function (src, mode, a, _x, k) { return 'กู้คืนจาก ' + src + ' (' + (mode === 'replace' ? 'แทนที่' : 'รวม') + '): เพิ่ม ' + a + ' บัญชี' + (k ? ' มีอยู่แล้ว ' + k : ''); });
  rule(/^Backup saved: (.+)$/, function (x) { return 'สำรองแล้ว: ' + x; });
  rule(/^Version (.+) is available$/, function (v) { return 'มีเวอร์ชัน ' + v + ' ให้อัปเดต'; });
  rule(/^Version (.+) downloaded and verified$/, function (v) { return 'ดาวน์โหลดเวอร์ชัน ' + v + ' และตรวจสอบแล้ว'; });
  rule(/^Installer started for version (.+)$/, function (v) { return 'เริ่มตัวติดตั้งเวอร์ชัน ' + v; });
  rule(/^Download v(.+)$/, function (v) { return 'ดาวน์โหลด v' + v; });
  rule(/^Install version (.+)$/, function (v) { return 'ติดตั้งเวอร์ชัน ' + v; });
  rule(/^Closed (\d+) of (\d+)$/, function (a, b) { return 'ปิดแล้ว ' + a + ' จาก ' + b; });
  rule(/^Closed (\d+) Roblox clients? from this app(, (\d+) could not be closed)?$/, function (c, _x, b) { return 'ปิด Roblox ' + c + ' หน้าต่างจากโปรแกรมนี้' + (b ? ' ปิดไม่ได้ ' + b : ''); });
  rule(/^Closed the Roblox client from this app( \(forced\))?$/, function (f) { return 'ปิดหน้าต่าง Roblox จากโปรแกรมนี้' + (f ? ' (บังคับปิด)' : ''); });
  rule(/^Arranged (\d+) windows? \((\w+)\)( · (\d+) skipped)?$/, function (c, l, _x, k) { return 'จัดเรียง ' + c + ' หน้าต่างแล้ว (' + (l === 'grid' ? 'ตาราง' : l === 'cascade' ? 'ซ้อนกัน' : l) + ')' + (k ? ' · ข้าม ' + k : ''); });
  rule(/^(.+) has no cookie saved, so it cannot be opened again$/, function (x) { return x + ' ไม่ได้บันทึก Cookie จึงเปิดซ้ำไม่ได้'; });
  rule(/^(.+) has no map to open\. Set one in Edit first$/, function (x) { return x + ' ไม่มีแมพที่จะเปิด ตั้งแมพในแก้ไขก่อน'; });
  rule(/^(.+) is already launching$/, function (x) { return x + ' กำลังเปิดอยู่แล้ว'; });
  rule(/^(.+) has no cookie saved\. Open Edit and paste one to launch this account$/, function (x) { return x + ' ไม่ได้บันทึก Cookie เปิดแก้ไขแล้ววาง Cookie เพื่อเปิดบัญชีนี้'; });
  rule(/^Signed in as (.+) and saved the account$/, function (x) { return 'ล็อกอินเป็น ' + x + ' และบันทึกบัญชีแล้ว'; });
  rule(/^Signed in as (.+) and saved$/, function (x) { return 'ล็อกอินเป็น ' + x + ' และบันทึกแล้ว'; });
  rule(/^Signed in as (.+)\. The saved cookie was updated$/, function (x) { return 'ล็อกอินเป็น ' + x + ' อัปเดต Cookie ที่บันทึกแล้ว'; });
  rule(/^The cookie works · signed in as (.+)$/, function (x) { return 'Cookie ใช้ได้ · ล็อกอินเป็น ' + x; });
  rule(/^Cookie checked: works \(but belongs to (.+)\)$/, function (x) { return 'ตรวจ Cookie แล้ว: ใช้ได้ (แต่เป็นของ ' + x + ')'; });
  rule(/^Renamed (.+) to (.+)$/, function (a, b) { return 'เปลี่ยนชื่อ ' + a + ' เป็น ' + b; });
  rule(/^Edited account \((.+)\)$/, function (x) { return 'แก้ไขบัญชี (' + x + ')'; });
  rule(/^Skipped (\d+) duplicates?: (.+)$/, function (c, x) { return 'ข้าม ' + c + ' รายการซ้ำ: ' + x; });
  rule(/^On, but Roblox is open already \((\d+) windows?\)\. Close all Roblox windows first, then launch again$/, function (c) { return 'เปิดแล้ว แต่ Roblox เปิดอยู่แล้ว (' + c + ' หน้าต่าง) ปิดหน้าต่าง Roblox ทั้งหมดก่อน แล้วเปิดเกมใหม่'; });
  rule(/^Multi-Instance turned on \(experimental\)$/, function () { return 'เปิดโหมดหลายหน้าต่าง (ทดลอง)'; });
  rule(/^Multi-Instance turned off$/, function () { return 'ปิดโหมดหลายหน้าต่าง'; });
  rule(/^Launch finished: (\d+) launched(, (\d+) failed)?(, cancelled)?$/, function (a, _x, b, c) { return 'เปิดเสร็จ: เปิดได้ ' + a + (b ? ' ล้มเหลว ' + b : '') + (c ? ' ยกเลิก' : ''); });
  rule(/^Launching accounts · (\d+) of (\d+)$/, function (a, b) { return 'กำลังเปิดบัญชี · ' + a + ' จาก ' + b; });
  rule(/^Launched (.+?)( \(private server\))?$/, function (x, p) { return 'เปิด ' + x + (p ? ' (เซิร์ฟเวอร์ส่วนตัว)' : ''); });
  rule(/^Launch failed: (.+)$/, function (x) { return 'เปิดเกมไม่สำเร็จ: ' + x; });
  rule(/^Roblox client is running \(PID (\d+)\)$/, function (x) { return 'Roblox กำลังทำงาน (PID ' + x + ')'; });
  rule(/^Linked to Roblox client PID (\d+)$/, function (x) { return 'ผูกกับ Roblox PID ' + x; });
  rule(/^Rejoin started for (\d+) accounts?( · (.+))?$/, function (c, _x, t) { return 'เริ่มเข้าซ้ำสำหรับ ' + c + ' บัญชี' + (t ? ' · ' + t : ''); });
  rule(/^Place (\d+)$/, function (x) { return 'Place ' + x; });
  rule(/^Rejoined( after (\d+) attempts)?$/, function (_x, c) { return 'เข้าซ้ำแล้ว' + (c ? ' หลังลอง ' + c + ' ครั้ง' : ''); });
  rule(/^Rejoin stopped: (.+)$/, function (x) { return 'หยุดเข้าซ้ำ: ' + x; });
  rule(/^Attempt (\d+) failed: (.+)\. Trying again$/, function (n, why) { return 'ครั้งที่ ' + n + ' ไม่สำเร็จ: ' + why + ' กำลังลองใหม่'; });
  rule(/^Rejoining… \(attempt (\d+) of (\d+)\)$/, function (a, b) { return 'กำลังเข้าซ้ำ… (ครั้งที่ ' + a + ' จาก ' + b + ')'; });
  rule(/^Dropped\. Rejoining in (\d+) s( \(attempt (\d+) of (\d+)\))?$/, function (s, _x, a, b) { return 'หลุดแล้ว กำลังเข้าซ้ำใน ' + s + ' วินาที' + (a ? ' (ครั้งที่ ' + a + ' จาก ' + b + ')' : ''); });
  rule(/^Gave up: (.+)$/, function (x) { return 'เลิกลองแล้ว: ' + x; });
  rule(/^Next account in (\d+) ?s$/, function (x) { return 'บัญชีถัดไปใน ' + x + ' วินาที'; });
  rule(/^(.+) closed\. (Rejoining soon|Auto rejoin is off)\.$/, function (x, w) { return x + ' ปิดแล้ว ' + (w === 'Auto rejoin is off' ? 'ปิดเข้าซ้ำอัตโนมัติอยู่' : 'กำลังจะเข้าซ้ำ'); });
  rule(/^(.+) is back in the map( \(attempt (\d+)\))?\.?$/, function (x, _a, n) { return x + ' กลับเข้าแมพแล้ว' + (n ? ' (ครั้งที่ ' + n + ')' : ''); });
  rule(/^Too many wrong PINs\. Try again in (\d+) s$/, function (x) { return 'ใส่ PIN ผิดหลายครั้งเกินไป ลองใหม่ใน ' + x + ' วินาที'; });
  rule(/^Wrong PIN\. Too many tries, wait (\d+) s$/, function (x) { return 'PIN ไม่ถูกต้อง ผิดหลายครั้งเกินไป รอ ' + x + ' วินาที'; });
  rule(/^Wrong PIN \((\d+) tries? left before a wait\)$/, function (n) { return 'PIN ไม่ถูกต้อง (เหลืออีก ' + n + ' ครั้งก่อนต้องรอ)'; });
  rule(/^Wrong PIN$/, function () { return 'PIN ไม่ถูกต้อง'; });
  rule(/^Could not (save|remove) the PIN: (.+)$/, function (a, e) { return (a === 'save' ? 'บันทึก' : 'ลบ') + ' PIN ไม่สำเร็จ: ' + e; });
  rule(/^The PIN must be 4 to 8 digits$/, function () { return 'PIN ต้องเป็นตัวเลข 4–8 หลัก'; });
  rule(/^Showing (\d+) of (\d+) accounts · refine the search to see the other (\d+)$/, function (a, b, c) { return 'แสดง ' + a + ' จาก ' + b + ' บัญชี · กรองให้แคบลงเพื่อดูอีก ' + c + ' บัญชี'; });
  rule(/^Showing the first (\d+).*$/, function (a) { return 'แสดง ' + a + ' รายการแรก'; });
  rule(/^of (.+) · Roblox (.+)$/, function (a, b) { return 'จาก ' + a + ' · Roblox ' + b; });
  rule(/^Roblox ([\d.]+%|—|-)$/, function (v) { return 'Roblox ' + v; });
  rule(/^(\d+) accounts? now have no group$/, function (c) { return c + ' บัญชีตอนนี้ไม่มีกลุ่ม'; });
  rule(/^Accounts: (\d+)$/, function (c) { return 'บัญชี: ' + c; });
  rule(/^Groups: (\d+)$/, function (c) { return 'กลุ่ม: ' + c; });
  rule(/^Roblox clients seen: (\d+)$/, function (c) { return 'Roblox ที่พบ: ' + c; });
  rule(/^Roblox total: (.+)$/, function (c) { return 'Roblox รวม: ' + c; });
  rule(/^App version: (.+)$/, function (c) { return 'เวอร์ชันโปรแกรม: ' + c; });
  rule(/^Favorite: (.+)$/, function (c) { return 'รายการโปรด: ' + c; });
  rule(/^Report saved → (.+)$/, function (c) { return 'บันทึกรายงานแล้ว → ' + c; });
  rule(/^Delay must be between (\d+) and (\d+) seconds.*$/, function (a, b) { return 'ระยะห่างต้องอยู่ระหว่าง ' + a + ' ถึง ' + b + ' วินาที'; });
  rule(/^A favorite map named (.+) already exists$/, function (x) { return 'มีแมพโปรดชื่อ ' + x + ' อยู่แล้ว'; });
  rule(/^A group named (.+) already exists$/, function (x) { return 'มีกลุ่มชื่อ ' + x + ' อยู่แล้ว'; });
  rule(/^Another account already uses the name (.+)$/, function (x) { return 'มีบัญชีอื่นใช้ชื่อ ' + x + ' อยู่แล้ว'; });
  rule(/^Invalid username: (.+)$/, function (x) { return 'ชื่อผู้ใช้ไม่ถูกต้อง: ' + x; });
  rule(/^Nothing added: (.+)$/, function (x) { return 'ไม่ได้เพิ่มอะไร: ' + x; });
  rule(/^Nothing can launch: (.+)$/, function (x) { return 'ไม่มีบัญชีที่เปิดได้: ' + x; });
  rule(/^Too many rows \((.+)\)$/, function (x) { return 'แถวมากเกินไป (' + x + ')'; });
  rule(/^No group \((\d+)\)$/, function (c) { return 'ไม่มีกลุ่ม (' + c + ')'; });
  rule(/^Shown \((\d+)\)$/, function (c) { return 'ที่แสดง (' + c + ')'; });
  rule(/^Selected \((\d+)\)$/, function (c) { return 'ที่เลือก (' + c + ')'; });
  rule(/^Default \((.+)\)$/, function (x) { return 'ค่าเริ่มต้น (' + x + ')'; });
  rule(/^(.+) is ready to install$/, function (x) { return x + ' พร้อมติดตั้ง'; });
  rule(/^Starting? with Windows turned (on|off)$/, function (x) { return 'เริ่มพร้อม Windows: ' + (x === 'on' ? 'เปิด' : 'ปิด'); });
  rule(/^Start with Windows turned (on|off)$/, function (x) { return 'เริ่มพร้อม Windows: ' + (x === 'on' ? 'เปิด' : 'ปิด'); });
  uiRule(/^Selected (\d+)$/, function (c) { return 'เลือก ' + c; });
  /* ---------- วันที่ 9: ข้อความข้อมูล Roblox ที่มีตัวเลข/ชื่อปนอยู่ ---------- */
  function T(x) { return ACM.i18n.t(x); }
  rule(/^Roblox asked this app to slow down$/, function () { return 'Roblox ขอให้โปรแกรมนี้ช้าลง'; });
  rule(/^Wait (\d+) s$/, function (n) { return 'รอ ' + n + ' วินาที'; });
  rule(/^Roblox says there were too many requests$/, function () { return 'Roblox แจ้งว่ามีคำขอมากเกินไป'; });
  rule(/^This app's own limit of (\d+) requests per minute was reached$/, function (n) { return 'ถึงขีดจำกัดของโปรแกรมนี้เองแล้ว (' + n + ' คำขอต่อนาที)'; });
  rule(/^Could not reach Roblox: (.+)$/, function (x) { return 'ติดต่อ Roblox ไม่ได้: ' + x; });
  rule(/^Roblox answered with HTTP (\d+)$/, function (c) { return 'Roblox ตอบกลับด้วย HTTP ' + c; });
  rule(/^Roblox had a problem on its side \(HTTP (\d+)\)$/, function (c) { return 'Roblox มีปัญหาที่ฝั่งของเขา (HTTP ' + c + ')'; });
  rule(/^Roblox moved this endpoint \(HTTP (\d+)\)$/, function (c) { return 'Roblox ย้ายจุดเชื่อมต่อนี้ (HTTP ' + c + ')'; });
  rule(/^Roblox answered with a different name \((.+)\)$/, function (x) { return 'Roblox ตอบกลับด้วยชื่ออื่น (' + x + ')'; });
  rule(/^Roblox has not made this picture yet \((.+)\)$/, function (x) { return 'Roblox ยังไม่ได้สร้างรูปนี้ (' + x + ')'; });
  rule(/^No picture yet\. State: (.+)$/, function (x) { return 'ยังไม่มีรูป สถานะ: ' + x; });
  rule(/^Updated (Just now|\d+[mhd] ago|-)$/, function (x) { return 'อัปเดต ' + T(x); });
  rule(/^(\d+) parts? not available$/, function (n) { return n + ' ส่วนที่ไม่พร้อมใช้งาน'; });
  rule(/^Loading (.+)…$/, function (x) { return 'กำลังโหลด' + (T(x) === x ? ' ' + x : T(x)) + '…'; });
  rule(/^(\d+) launches · (\d+) rejoins · (\d+) errors$/, function (a, b, c) { return 'เปิดเกม ' + a + ' · เข้าซ้ำ ' + b + ' · ผิดพลาด ' + c; });
  rule(/^(\d+) days? old$/, function (n) { return 'อายุ ' + n + ' วัน'; });
  rule(/^(\d+) months? old$/, function (n) { return 'อายุ ' + n + ' เดือน'; });
  rule(/^(\d+) years? old$/, function (n) { return 'อายุ ' + n + ' ปี'; });
  rule(/^([\d,]+) members$/, function (n) { return 'สมาชิก ' + n + ' คน'; });
  rule(/^(\d+) or more$/, function (n) { return n + ' หรือมากกว่า'; });
  rule(/^(\d+) accounts? with saved details$/, function (n) { return n + ' บัญชีที่มีข้อมูลเก็บไว้'; });
  rule(/^(\d+) accounts? switched off$/, function (n) { return 'ปิดสวิตช์ ' + n + ' บัญชี'; });
  rule(/^Roblox user ID (set|cleared)$/, function (x) { return 'Roblox user ID ' + (x === 'set' ? 'ตั้งแล้ว' : 'ล้างแล้ว'); });
  rule(/^Saved Roblox data cleared \((\d+) accounts?\)$/, function (n) { return 'ล้างข้อมูล Roblox ที่เก็บไว้แล้ว (' + n + ' บัญชี)'; });
  rule(/^Profile of (.+)$/, function (x) { return 'โปรไฟล์ของ ' + x; });
  rule(/^(\d+) shown$/, function (n) { return 'แสดง ' + n; });
  uiRule(/^Expand (.+)$/, function (x) { return 'ขยาย ' + x; });
  uiRule(/^Collapse (.+)$/, function (x) { return 'ยุบ ' + x; });
  rule(/^Not valid JSON: (.+)$/, function (x) { return 'ไม่ใช่ JSON ที่ถูกต้อง: ' + x; });
  /* ===== วันที่ 10: Security ===== */
  addNew({
    'Security': 'ความปลอดภัย',
    'Check your saved accounts, keep your own notes, and see what this app can do': 'ตรวจบัญชีที่บันทึกไว้ จดโน้ตของตัวเอง และดูว่าโปรแกรมนี้ทำอะไรได้บ้าง',
    'Security sections': 'ส่วนของความปลอดภัย',
    'Overview': 'ภาพรวม', 'Notes': 'โน้ต', 'Activity': 'กิจกรรม', 'Privacy and permissions': 'ความเป็นส่วนตัวและสิทธิ์',
    'Good': 'ดี', 'Needs attention': 'ควรตรวจสอบ', 'At risk': 'เสี่ยง',
    'High': 'สูง', 'Medium': 'กลาง', 'Low': 'ต่ำ',
    'This score is worked out on this PC from the checks below. It cannot see the real security of your Roblox accounts, so tick the things you have done on Roblox and keep your notes up to date.': 'คะแนนนี้คำนวณในเครื่องนี้จากรายการตรวจด้านล่าง โปรแกรมมองไม่เห็นความปลอดภัยจริงของบัญชี Roblox ของคุณ ดังนั้นให้ติ๊กสิ่งที่คุณทำไว้บน Roblox แล้วและอัปเดตโน้ตให้เป็นปัจจุบัน',
    'Things to look at': 'เรื่องที่ควรดู', 'Nothing needs attention right now': 'ตอนนี้ไม่มีอะไรต้องจัดการ',
    'Review': 'ตรวจ', 'Open Settings': 'เปิดตั้งค่า', 'Back up now': 'สำรองตอนนี้', 'Check again': 'ตรวจอีกครั้ง',
    /* รายการที่ตรวจ */
    'Program lock is not turned on': 'ยังไม่ได้เปิดล็อกโปรแกรม',
    'Accounts without 2-step verification ticked': 'บัญชีที่ยังไม่ติ๊กว่าเปิดยืนยัน 2 ขั้นตอน',
    'Passwords older than your limit': 'รหัสผ่านที่เก่ากว่าเกณฑ์ที่ตั้งไว้',
    'Passwords with no recorded change date': 'รหัสผ่านที่ไม่มีวันที่เปลี่ยนบันทึกไว้',
    'Accounts that share the same password': 'บัญชีที่ใช้รหัสผ่านเดียวกัน',
    'Accounts with a weak password': 'บัญชีที่รหัสผ่านเดาง่าย',
    'Saved sign-in belongs to a different account': 'การล็อกอินที่บันทึกไว้เป็นของอีกบัญชีหนึ่ง',
    'Accounts whose saved sign-in has expired': 'บัญชีที่การล็อกอินที่บันทึกไว้หมดอายุ',
    'Suspicious activity notes not resolved': 'โน้ตเหตุน่าสงสัยที่ยังไม่ได้จัดการ',
    'No backup has been made yet': 'ยังไม่เคยสำรองข้อมูล',
    'The last backup is older than your reminder limit': 'การสำรองล่าสุดเก่ากว่าเกณฑ์ที่ตั้งเตือนไว้',
    'The Discord webhook link is stored as plain text': 'ลิงก์ Discord webhook ถูกเก็บเป็นข้อความธรรมดา',
    /* ตรวจรหัสผ่าน */
    'Password check': 'ตรวจรหัสผ่าน', 'Check passwords': 'ตรวจรหัสผ่าน', 'Checking…': 'กำลังตรวจ…', 'No saved passwords yet': 'ยังไม่มีรหัสผ่านที่บันทึกไว้',
    'Looks for passwords that two accounts share and for passwords that are easy to guess. It runs on this PC: each password is opened for a moment in memory, compared, and thrown away. Nothing is saved or sent.': 'หารหัสผ่านที่สองบัญชีใช้ซ้ำกัน และรหัสผ่านที่เดาง่าย ทำงานในเครื่องนี้: เปิดรหัสผ่านแต่ละตัวชั่วขณะในหน่วยความจำ เทียบกัน แล้วทิ้ง ไม่มีการบันทึกหรือส่งออกไปไหน',
    'No shared or weak passwords found': 'ไม่พบรหัสผ่านที่ซ้ำหรืออ่อน', 'Shared password': 'รหัสผ่านซ้ำกัน', 'Older than your limit': 'เก่ากว่าเกณฑ์ที่ตั้งไว้',
    'Shorter than 8 characters': 'สั้นกว่า 8 ตัวอักษร', 'A very common password': 'รหัสผ่านที่คนใช้กันมาก', 'One character repeated': 'ตัวอักษรตัวเดียวซ้ำๆ',
    'Only digits': 'มีแต่ตัวเลข', 'Contains the username': 'มีชื่อผู้ใช้อยู่ในรหัสผ่าน',
    'No saved passwords to check': 'ไม่มีรหัสผ่านที่บันทึกไว้ให้ตรวจ',
    /* การเตือน */
    'Reminders and notifications': 'การเตือนและการแจ้งเตือน',
    'Password age limit': 'เกณฑ์อายุรหัสผ่าน',
    'Warn when a saved password is older than this. One account can have its own limit in its Details': 'เตือนเมื่อรหัสผ่านที่บันทึกไว้เก่ากว่านี้ บัญชีหนึ่งตั้งเกณฑ์ของตัวเองได้ในหน้ารายละเอียด',
    'Backup reminder': 'เตือนให้สำรองข้อมูล', 'Warn when the last backup is older than this': 'เตือนเมื่อการสำรองล่าสุดเก่ากว่านี้',
    'Security notifications': 'แจ้งเตือนความปลอดภัย',
    'Show a message when something high-priority needs attention. At most once a day': 'แสดงข้อความเมื่อมีเรื่องสำคัญสูงที่ควรจัดการ อย่างมากวันละครั้ง',
    'Also send to Discord': 'ส่งไป Discord ด้วย',
    'Sends only the number of items, never account names. Uses the webhook link from Settings': 'ส่งเฉพาะจำนวนรายการ ไม่ส่งชื่อบัญชี ใช้ลิงก์ webhook จากหน้าตั้งค่า',
    'Show it now': 'ลองดูเดี๋ยวนี้', 'Try the notification with the current status': 'ลองแจ้งเตือนด้วยสถานะปัจจุบัน', 'Notify now': 'แจ้งเตือนเลย',
    'Nothing high-priority right now': 'ตอนนี้ไม่มีเรื่องสำคัญสูง',
    /* ตารางบัญชี / ตรวจ session */
    'Review sessions': 'ตรวจ session',
    'Checks that each saved sign-in still works, one account at a time, about one request every 1.5 seconds. Nothing is changed on Roblox.': 'ตรวจว่าการล็อกอินที่บันทึกไว้ของแต่ละบัญชียังใช้ได้ ทีละบัญชี ประมาณ 1 คำขอทุก 1.5 วินาที ไม่มีการเปลี่ยนแปลงอะไรบน Roblox',
    '2-step': '2 ขั้นตอน', 'Email': 'อีเมล', 'Phone': 'เบอร์โทร', 'Password age': 'อายุรหัสผ่าน', 'Saved sign-in': 'ล็อกอินที่บันทึก',
    'Email verified': 'ยืนยันอีเมลแล้ว', 'Phone verified': 'ยืนยันเบอร์โทรแล้ว', '2-step verification': 'ยืนยัน 2 ขั้นตอน',
    '2-step, email and phone are ticked by you. This app does not read them from Roblox': 'ช่อง 2 ขั้นตอน อีเมล และเบอร์โทร คุณเป็นคนติ๊กเอง โปรแกรมนี้ไม่ได้อ่านค่าเหล่านี้จาก Roblox',
    'Not checked': 'ยังไม่ได้ตรวจ', 'Works': 'ใช้ได้', 'Wrong account': 'ผิดบัญชี', 'Could not check': 'ตรวจไม่ได้', 'No cookie saved': 'ไม่มี cookie ที่บันทึกไว้', 'Unknown': 'ไม่ทราบ', 'Today': 'วันนี้',
    'Review sign-in': 'ตรวจการล็อกอิน', 'Details': 'รายละเอียด', 'Notes not resolved': 'โน้ตที่ยังไม่ได้จัดการ',
    'Reviewing saved sign-ins…': 'กำลังตรวจการล็อกอินที่บันทึกไว้…', 'Review stopped': 'หยุดตรวจแล้ว', 'Review cancelled': 'ยกเลิกการตรวจแล้ว', 'Review finished': 'ตรวจเสร็จแล้ว', 'Stopping…': 'กำลังหยุด…',
    'Reviewing sessions works in the desktop app only': 'ตรวจ session ได้เฉพาะในโปรแกรมบนเดสก์ท็อป',
    'No account with a saved cookie to review': 'ไม่มีบัญชีที่มี cookie บันทึกไว้ให้ตรวจ',
    'Session review cancelled': 'ยกเลิกการตรวจ session แล้ว',
    'Session review: the saved sign-in belongs to another account': 'ตรวจ session: การล็อกอินที่บันทึกไว้เป็นของอีกบัญชี',
    'Session review: the saved sign-in has expired': 'ตรวจ session: การล็อกอินที่บันทึกไว้หมดอายุแล้ว',
    /* ติ๊ก / โน้ต */
    '2-step verification marked as on': 'ทำเครื่องหมายว่าเปิดยืนยัน 2 ขั้นตอนแล้ว', '2-step verification marked as off': 'ทำเครื่องหมายว่ายังไม่เปิดยืนยัน 2 ขั้นตอน',
    'Email verification marked as on': 'ทำเครื่องหมายว่ายืนยันอีเมลแล้ว', 'Email verification marked as off': 'ทำเครื่องหมายว่ายังไม่ยืนยันอีเมล',
    'Phone verification marked as on': 'ทำเครื่องหมายว่ายืนยันเบอร์โทรแล้ว', 'Phone verification marked as off': 'ทำเครื่องหมายว่ายังไม่ยืนยันเบอร์โทร',
    'Suspicious activity notes': 'โน้ตเหตุน่าสงสัย', 'Account for the note': 'บัญชีสำหรับโน้ต', 'Choose an account…': 'เลือกบัญชี…', 'What did you notice?': 'คุณสังเกตเห็นอะไร?',
    'Add note': 'เพิ่มโน้ต', 'Add': 'เพิ่ม', 'Done': 'เสร็จ', 'Note': 'โน้ต', 'Resolved': 'จัดการแล้ว', 'Delete note': 'ลบโน้ต', 'No notes yet': 'ยังไม่มีโน้ต',
    'Write down anything odd you noticed, like a login email you did not expect or a purchase you did not make. Tick a note when you have dealt with it. Notes stay on this PC and are not sent anywhere.': 'จดสิ่งผิดปกติที่คุณสังเกตเห็น เช่น อีเมลแจ้งล็อกอินที่ไม่คาดคิด หรือการซื้อที่คุณไม่ได้ทำ ติ๊กโน้ตเมื่อจัดการแล้ว โน้ตอยู่ในเครื่องนี้เท่านั้นและไม่ถูกส่งไปไหน',
    'Email change request I did not make': 'คำขอเปลี่ยนอีเมลที่ฉันไม่ได้ทำ', 'e.g. Email change request I did not make': 'เช่น คำขอเปลี่ยนอีเมลที่ฉันไม่ได้ทำ',
    'Choose an account first': 'เลือกบัญชีก่อน', 'Write what you noticed first': 'เขียนสิ่งที่สังเกตเห็นก่อน',
    'Suspicious activity note added': 'เพิ่มโน้ตเหตุน่าสงสัย', 'Suspicious activity note marked as resolved': 'ทำเครื่องหมายโน้ตเหตุน่าสงสัยว่าจัดการแล้ว',
    'Suspicious activity note reopened': 'เปิดโน้ตเหตุน่าสงสัยอีกครั้ง', 'Suspicious activity note deleted': 'ลบโน้ตเหตุน่าสงสัย',
    'Account recovery notes': 'โน้ตกู้บัญชี',
    'Keep things like the email you used or a hint for a recovery code. Do not type the password itself. They are saved encrypted with Windows DPAPI, hidden until you press Show, and open from the account details.': 'เก็บสิ่งต่างๆ เช่น อีเมลที่ใช้สมัคร หรือคำใบ้ของรหัสกู้บัญชี อย่าพิมพ์รหัสผ่านจริงลงไป โน้ตถูกเข้ารหัสด้วย Windows DPAPI ซ่อนไว้จนกว่าจะกดแสดง และเปิดได้จากรายละเอียดของบัญชี',
    'No recovery notes saved yet. Open an account\'s details on the Accounts tab to add one.': 'ยังไม่มีโน้ตกู้บัญชี เปิดรายละเอียดของบัญชีในแท็บบัญชีเพื่อเพิ่ม',
    /* หน้าต่างรายละเอียด */
    'Checklist': 'รายการติ๊ก', 'you tick these yourself': 'คุณติ๊กเอง', 'saved encrypted': 'บันทึกแบบเข้ารหัส',
    '2-step verification is on for this account': 'บัญชีนี้เปิดยืนยัน 2 ขั้นตอนแล้ว', 'The account has a verified email': 'บัญชีนี้มีอีเมลที่ยืนยันแล้ว', 'The account has a verified phone number': 'บัญชีนี้มีเบอร์โทรที่ยืนยันแล้ว',
    'This app does not read these from Roblox. Tick them after you have checked on roblox.com.': 'โปรแกรมนี้ไม่ได้อ่านค่าเหล่านี้จาก Roblox ติ๊กหลังจากที่คุณตรวจบน roblox.com แล้ว',
    'Warn when older than': 'เตือนเมื่อเก่ากว่า', 'Password age limit for this account': 'เกณฑ์อายุรหัสผ่านของบัญชีนี้', 'Mark as changed today': 'ทำเครื่องหมายว่าเปลี่ยนวันนี้',
    'Account recovery note': 'โน้ตกู้บัญชี', 'Saved and hidden. Press Show to open it': 'บันทึกไว้และซ่อนอยู่ กดแสดงเพื่อเปิด', 'e.g. Recovery email: …  Hint for the backup code: …': 'เช่น อีเมลกู้บัญชี: …  คำใบ้ของรหัสสำรอง: …',
    'Opening…': 'กำลังเปิด…',
    'Do not type the password here. Hides again by itself after a few seconds': 'อย่าพิมพ์รหัสผ่านที่นี่ ซ่อนอีกครั้งเองหลังไม่กี่วินาที',
    'Password marked as changed today': 'ทำเครื่องหมายว่าเปลี่ยนรหัสผ่านวันนี้แล้ว', 'Saved: the password age starts from today': 'บันทึกแล้ว: อายุรหัสผ่านนับจากวันนี้',
    'Password age limit changed for this account': 'เปลี่ยนเกณฑ์อายุรหัสผ่านของบัญชีนี้',
    'Recovery note shown on screen': 'แสดงโน้ตกู้บัญชีบนหน้าจอ', 'Recovery note removed': 'ลบโน้ตกู้บัญชีแล้ว', 'Recovery note saved (encrypted)': 'บันทึกโน้ตกู้บัญชีแล้ว (เข้ารหัส)',
    'Security details saved': 'บันทึกรายละเอียดความปลอดภัยแล้ว',
    'Saved sign-in (cookie) replaced': 'เปลี่ยน cookie ที่บันทึกไว้แล้ว', 'Saved sign-in (cookie) removed': 'ลบ cookie ที่บันทึกไว้แล้ว',
    'Password changed (recorded in this app)': 'เปลี่ยนรหัสผ่าน (บันทึกในโปรแกรมนี้)', 'Password shown on screen': 'แสดงรหัสผ่านบนหน้าจอ',
    /* ประวัติ */
    'Security log': 'บันทึกความปลอดภัย', 'Sign-in history': 'ประวัติการเข้าใช้', 'Activity view': 'มุมมองกิจกรรม', 'Sign-in': 'ล็อกอิน', 'Session check': 'ตรวจ session',
    'All accounts': 'ทุกบัญชี', 'All events': 'ทุกเหตุการณ์', 'Filter by account': 'กรองตามบัญชี', 'Filter by event': 'กรองตามเหตุการณ์', 'Event': 'เหตุการณ์', 'Detail': 'รายละเอียด', 'What happened': 'เกิดอะไรขึ้น',
    'Search the security log…': 'ค้นหาในบันทึกความปลอดภัย…', 'No entries match this search.': 'ไม่มีรายการที่ตรงกับการค้นหา',
    'Nothing recorded yet. Turning Program lock on or off, showing a password, changing credentials and reviewing sessions appear here.': 'ยังไม่มีการบันทึก การเปิด/ปิดล็อกโปรแกรม การแสดงรหัสผ่าน การเปลี่ยนข้อมูลล็อกอิน และการตรวจ session จะมาแสดงที่นี่',
    'Nothing recorded yet': 'ยังไม่มีการบันทึก', 'Taken from the Activity Logs': 'ดึงมาจากบันทึกกิจกรรม',
    'The latest 500 entries are kept. Passwords and cookies are never written here': 'เก็บ 500 รายการล่าสุด รหัสผ่านและ cookie ไม่เคยถูกเขียนลงที่นี่',
    'This is what this app knows: launches, rejoins, sign-ins through the Roblox window and saved sign-in checks. It is not the login history of Roblox itself. For that, open Roblox Settings → Security on roblox.com.': 'นี่คือสิ่งที่โปรแกรมนี้รู้: การเปิดเกม การเข้าซ้ำ การล็อกอินผ่านหน้าต่าง Roblox และการตรวจล็อกอินที่บันทึกไว้ ไม่ใช่ประวัติล็อกอินของ Roblox เอง หากต้องการดู ให้เปิด Roblox Settings → Security บน roblox.com',
    'Export .csv': 'ส่งออก .csv', 'Nothing to export': 'ไม่มีอะไรให้ส่งออก',
    'The security log is already empty': 'บันทึกความปลอดภัยว่างอยู่แล้ว', 'Clear the security log?': 'ล้างบันทึกความปลอดภัย?', 'Clear security log': 'ล้างบันทึกความปลอดภัย',
    'entries of the security log': 'รายการของบันทึกความปลอดภัย', 'The Activity Logs page is not affected': 'หน้าบันทึกกิจกรรมไม่ได้รับผลกระทบ',
    /* ความเป็นส่วนตัว + สิทธิ์ */
    'Sensitive data masking': 'การซ่อนข้อมูลสำคัญ',
    'Cookies are never shown, anywhere. Saved passwords stay hidden until you press the eye button, then hide again by themselves. Neither is ever written to the logs, Diagnostics reports, webhook messages or normal exports.': 'cookie ไม่ถูกแสดงที่ไหนเลย รหัสผ่านที่บันทึกไว้ถูกซ่อนจนกว่าคุณจะกดปุ่มรูปตา แล้วซ่อนกลับเองอีกครั้ง ทั้งสองอย่างไม่เคยถูกเขียนลงบันทึก รายงาน Diagnostics ข้อความ webhook หรือการส่งออกปกติ',
    'Hide shown passwords after': 'ซ่อนรหัสผ่านที่แสดงหลัง', 'seconds before hiding': 'วินาทีก่อนซ่อน', 'How long a password stays on screen after you show it': 'รหัสผ่านอยู่บนหน้าจอนานแค่ไหนหลังจากกดแสดง',
    'Hide when this window loses focus': 'ซ่อนเมื่อหน้าต่างนี้ไม่ได้ใช้งานอยู่', 'Hides shown passwords and recovery notes when you switch to another window, or the app is minimised': 'ซ่อนรหัสผ่านและโน้ตกู้บัญชีที่แสดงอยู่ เมื่อคุณสลับไปหน้าต่างอื่น หรือย่อโปรแกรม',
    'Blur account names': 'เบลอชื่อบัญชี', 'Blurs usernames in the account lists and headers so they are hard to read over your shoulder or in a screenshot. Log text and dialogs are not blurred. Hover a name to read it': 'เบลอชื่อผู้ใช้ในรายการบัญชีและหัวข้อ เพื่อไม่ให้อ่านง่ายเมื่อมีคนแอบมองหรือเวลาแคปหน้าจอ ข้อความใน log และหน้าต่างป๊อปอัปไม่ถูกเบลอ เอาเมาส์ชี้ที่ชื่อเพื่ออ่าน',
    'Hide everything now': 'ซ่อนทุกอย่างเดี๋ยวนี้', 'Hides any password or recovery note that is shown': 'ซ่อนรหัสผ่านหรือโน้ตกู้บัญชีที่แสดงอยู่', 'Hide now': 'ซ่อนเลย', 'Everything shown on screen was hidden': 'ซ่อนทุกอย่างที่แสดงอยู่บนหน้าจอแล้ว',
    'Permission checklist': 'รายการสิทธิ์ที่โปรแกรมใช้',
    'What this app can do on your PC and on the network right now. Switch off what you do not need.': 'สิ่งที่โปรแกรมนี้ทำได้บนเครื่องและบนเครือข่ายตอนนี้ ปิดสิ่งที่คุณไม่ต้องใช้ได้',
    'Encrypted passwords and cookies': 'เข้ารหัสรหัสผ่านและ cookie', 'Encrypted with Windows DPAPI. Only this Windows user on this PC can read them': 'เข้ารหัสด้วย Windows DPAPI เฉพาะผู้ใช้ Windows คนนี้บนเครื่องนี้เท่านั้นที่อ่านได้',
    'Browser preview only: nothing is really encrypted here': 'เฉพาะตัวอย่างในเบราว์เซอร์: ที่นี่ไม่ได้เข้ารหัสจริง', 'Always on': 'เปิดเสมอ', 'Preview: off': 'ตัวอย่าง: ปิด',
    'Asks for a PIN when the app opens or after idle time. It keeps people out of the app but does not encrypt your data': 'ขอ PIN เมื่อเปิดโปรแกรมหรือหลังไม่ได้ใช้งาน กันคนอื่นเข้าโปรแกรม แต่ไม่ได้เข้ารหัสข้อมูลของคุณ',
    'Roblox public data': 'ข้อมูลสาธารณะจาก Roblox', 'Asks Roblox for public information (profile, picture, counts) for accounts you saved, at most the per-minute limit from Settings': 'ขอข้อมูลสาธารณะจาก Roblox (โปรไฟล์ รูป จำนวน) ของบัญชีที่คุณบันทึกไว้ ไม่เกินขีดจำกัดต่อนาทีจากหน้าตั้งค่า',
    'Use the saved login for some Roblox data': 'ใช้ล็อกอินที่บันทึกไว้กับข้อมูล Roblox บางส่วน', 'Sends the saved cookie to Roblox with some requests. Off by default. Only for the account it belongs to': 'ส่ง cookie ที่บันทึกไว้ไปกับคำขอบางอย่างไป Roblox ปิดไว้เป็นค่าเริ่มต้น และใช้กับบัญชีเจ้าของ cookie เท่านั้น',
    'Discord webhook': 'Discord webhook', 'A link is saved. It is stored as plain text in data.json. Messages never contain passwords or cookies': 'มีลิงก์บันทึกไว้ เก็บเป็นข้อความธรรมดาใน data.json ข้อความที่ส่งไม่มีรหัสผ่านหรือ cookie', 'No link saved, so nothing is sent to Discord': 'ไม่มีลิงก์บันทึกไว้ จึงไม่มีอะไรถูกส่งไป Discord',
    'Set': 'ตั้งแล้ว', 'Not set': 'ยังไม่ตั้ง',
    'Saves copies of your accounts into Documents\\Skibidi Super X Account Manager\\Backups': 'บันทึกสำเนาบัญชีของคุณลงใน Documents\\Skibidi Super X Account Manager\\Backups',
    'Automatic update check': 'ตรวจอัปเดตอัตโนมัติ', 'Asks GitHub for new versions. Installing always waits for you to press the button': 'ถาม GitHub หาเวอร์ชันใหม่ การติดตั้งจะรอให้คุณกดปุ่มเสมอ',
    'Lets more than one Roblox window run at the same time': 'ให้เปิดหน้าต่าง Roblox ได้มากกว่าหนึ่งหน้าต่างพร้อมกัน',
    'Start with Windows and tray': 'เริ่มพร้อม Windows และถาดระบบ', 'Starts with Windows and keeps running in the tray so Rejoin and backups continue': 'เริ่มพร้อม Windows และทำงานต่อในถาดระบบ เพื่อให้ Rejoin และการสำรองทำงานต่อ',
    'Startup and tray': 'เริ่มพร้อม Windows และถาดระบบ', 'Startup': 'เริ่มพร้อม Windows', 'Tray': 'ถาดระบบ',
    'Control of Roblox windows': 'การควบคุมหน้าต่าง Roblox', 'Focus, close or arrange Roblox windows only when you press a button for it. The app never touches other programs': 'โฟกัส ปิด หรือจัดวางหน้าต่าง Roblox เฉพาะเมื่อคุณกดปุ่มสั่งเท่านั้น โปรแกรมไม่แตะโปรแกรมอื่น', 'On request': 'เมื่อสั่ง',
    'Network access': 'การเข้าถึงเครือข่าย', 'This app talks only to Roblox (public data and login checks), GitHub (updates) and Discord (webhook). No other servers, no analytics': 'โปรแกรมนี้คุยกับ Roblox (ข้อมูลสาธารณะและการตรวจล็อกอิน) GitHub (อัปเดต) และ Discord (webhook) เท่านั้น ไม่มีเซิร์ฟเวอร์อื่น ไม่มีการเก็บสถิติ', 'Limited': 'จำกัด',
    /* แจ้งเตือน / รายงาน */
    'Security summary': 'สรุปความปลอดภัย', 'Save': 'บันทึก'
  });
  rule(/^Password check finished \((\d+) checked, (\d+) shared, (\d+) weak\)$/, function (a, b, c) { return 'ตรวจรหัสผ่านเสร็จ (ตรวจ ' + a + ' · ซ้ำ ' + b + ' · อ่อน ' + c + ')'; });
  rule(/^Session review started \((\d+) accounts?\)$/, function (n) { return 'เริ่มตรวจ session (' + n + ' บัญชี)'; });
  rule(/^Session review finished \((\d+) working, (\d+) expired, (\d+) other\)$/, function (a, b, c) { return 'ตรวจ session เสร็จ (ใช้ได้ ' + a + ' · หมดอายุ ' + b + ' · อื่นๆ ' + c + ')'; });
  rule(/^Roblox name is now (.+)$/, function (x) { return 'ตอนนี้ชื่อบน Roblox คือ ' + x; });
  rule(/^This sign-in belongs to (.+)$/, function (x) { return 'การล็อกอินนี้เป็นของ ' + x; });
  rule(/^Cannot open the recovery note: (.+)$/, function (x) { return 'เปิดโน้ตกู้บัญชีไม่ได้: ' + x; });
  rule(/^This account already has the maximum of (\d+) notes$/, function (n) { return 'บัญชีนี้มีโน้ตครบสูงสุด ' + n + ' โน้ตแล้ว'; });
  rule(/^The maximum is (\d+) notes per account$/, function (n) { return 'สูงสุด ' + n + ' โน้ตต่อบัญชี'; });
  rule(/^Security log cleared \((\d+) entries\)$/, function (n) { return 'ล้างบันทึกความปลอดภัยแล้ว (' + n + ' รายการ)'; });
  rule(/^Cleared (\d+) entries$/, function (n) { return 'ล้าง ' + n + ' รายการแล้ว'; });
  rule(/^Exported (\d+) entries to (.+)$/, function (n, p) { return 'ส่งออก ' + n + ' รายการไปที่ ' + p; });
  rule(/^Export failed: (.+)$/, function (x) { return 'ส่งออกไม่สำเร็จ: ' + x; });
  rule(/^Security notification: (\d+) high, (\d+) medium, (\d+) low$/, function (a, b, c) { return 'แจ้งเตือนความปลอดภัย: สูง ' + a + ' · กลาง ' + b + ' · ต่ำ ' + c; });
  rule(/^Security check: (\d+) high-priority item\(s\) need attention$/, function (n) { return 'ตรวจความปลอดภัย: มี ' + n + ' เรื่องสำคัญสูงที่ควรจัดการ'; });
  rule(/^Use the default \((\d+) days\)$/, function (n) { return 'ใช้ค่าเริ่มต้น (' + n + ' วัน)'; });
  rule(/^(\d+) days$/, function (n) { return n + ' วัน'; });
  rule(/^(\d+)d old$/, function (n) { return 'อายุ ' + n + ' วัน'; });
  rule(/^limit (\d+) days$/, function (n) { return 'เกณฑ์ ' + n + ' วัน'; });
  rule(/^(\d+) d$/, function (n) { return n + ' วัน'; });
  rule(/^(\d+) of (\d+) checked$/, function (a, b) { return 'ตรวจแล้ว ' + a + ' จาก ' + b; });
  rule(/^(\d+) working$/, function (n) { return 'ใช้ได้ ' + n; });
  rule(/^(\d+) expired$/, function (n) { return 'หมดอายุ ' + n; });
  rule(/^(\d+) other$/, function (n) { return 'อื่นๆ ' + n; });
  rule(/^(\d+) skipped$/, function (n) { return 'ข้าม ' + n; });
  rule(/^Checked (\d+) of (\d+) saved passwords$/, function (a, b) { return 'ตรวจแล้ว ' + a + ' จาก ' + b + ' รหัสผ่านที่บันทึกไว้'; });
  rule(/^(\d+) could not be opened$/, function (n) { return 'เปิดไม่ได้ ' + n; });
  rule(/^Review the saved sign-in of (.+)$/, function (x) { return 'ตรวจการล็อกอินที่บันทึกไว้ของ ' + x; });
  rule(/^Security details of (.+)$/, function (x) { return 'รายละเอียดความปลอดภัยของ ' + x; });
  rule(/^Security score (\d+) out of 100$/, function (n) { return 'คะแนนความปลอดภัย ' + n + ' จาก 100'; });
  /* ===== วันที่ 11: Multi Account Tools ===== */
  addNew({
    'Multi Tools': 'หลายบัญชี', 'Multi Account Tools': 'เครื่องมือหลายบัญชี',
    'Work with many accounts at once: overview, search, tags, notes, comparison and queues': 'จัดการหลายบัญชีพร้อมกัน: ภาพรวม ค้นหา แท็ก โน้ต เปรียบเทียบ และคิวงาน',
    'Multi account sections': 'ส่วนของเครื่องมือหลายบัญชี',
    'Select and tag': 'เลือกและแท็ก', 'Compare': 'เปรียบเทียบ', 'Import queue': 'คิวนำเข้า', 'Refresh queue': 'คิวรีเฟรช', 'Statistics': 'สถิติ',
    'No accounts yet. Add one on the Accounts page, or use the Import queue tab.': 'ยังไม่มีบัญชี เพิ่มได้ที่หน้าบัญชี หรือใช้แท็บคิวนำเข้า',
    /* ภาพรวม */
    'Never launched': 'ยังไม่เคยเปิด', 'Map set': 'ตั้งแมพแล้ว', 'No account has this status right now.': 'ตอนนี้ไม่มีบัญชีในสถานะนี้',
    'Use the status filters to narrow the list.': 'ใช้ตัวกรองสถานะเพื่อดูให้แคบลง',
    'Status changes': 'การเปลี่ยนสถานะ', 'Nothing has changed since the app was opened.': 'ยังไม่มีอะไรเปลี่ยนตั้งแต่เปิดโปรแกรม', 'Kept until the app is closed': 'เก็บไว้จนกว่าจะปิดโปรแกรม',
    'Account switching shortcuts': 'ปุ่มลัดสลับบัญชี', 'Shortcut': 'ปุ่มลัด',
    'Press Ctrl and a number inside this app: a running account is brought to the front, otherwise it is launched.': 'กด Ctrl + ตัวเลขในโปรแกรมนี้ บัญชีที่เปิดอยู่จะถูกดึงหน้าต่างขึ้นมา ถ้ายังไม่เปิดจะเปิดเกมให้',
    'Shortcut saved': 'บันทึกปุ่มลัดแล้ว', 'Shortcut cleared': 'ล้างปุ่มลัดแล้ว', 'Set it in Multi Tools': 'ตั้งได้ที่หน้าหลายบัญชี',
    /* กิจกรรม */
    'All time': 'ทั้งหมด', 'Period': 'ช่วงเวลา', 'Launches': 'เปิดเกม', 'Rejoins': 'Rejoin', 'Last activity': 'ความเคลื่อนไหวล่าสุด', 'Sort by': 'เรียงตาม',
    'Counted from the saved Activity Logs, which keep the latest 1,000 entries. Clearing the logs resets these numbers.': 'นับจากบันทึกกิจกรรมที่เก็บไว้ (1,000 รายการล่าสุด) ถ้าล้างบันทึก ตัวเลขเหล่านี้จะเริ่มใหม่',
    /* เลือก/แท็ก */
    'Search name, tags, notes, group, map, user ID…': 'ค้นหาชื่อ แท็ก โน้ต กลุ่ม แมพ User ID…', 'Select all shown': 'เลือกทั้งหมดที่แสดง', 'Clear selection': 'ล้างการเลือก',
    'Add a whole group': 'เลือกยกกลุ่ม', 'Add by tag': 'เลือกตามแท็ก', 'Edit together': 'แก้พร้อมกัน', 'Refresh profiles': 'รีเฟรชโปรไฟล์',
    'Choose 2 to 4 accounts to compare': 'เลือก 2 ถึง 4 บัญชีเพื่อเปรียบเทียบ', 'e.g. old': 'เช่น old', 'Apply tags': 'ใช้แท็ก',
    'Tags on these accounts': 'แท็กของบัญชีที่เลือก', 'Remove this tag from the selected accounts': 'ลบแท็กนี้ออกจากบัญชีที่เลือก',
    'No account matches every word you typed.': 'ไม่มีบัญชีที่ตรงกับทุกคำที่พิมพ์', 'Every word must match': 'ต้องตรงทุกคำ', 'Type a tag to add or remove': 'พิมพ์แท็กที่จะเพิ่มหรือลบก่อน',
    /* โน้ต */
    'Nothing is saved until you press Save': 'ยังไม่บันทึกจนกว่าจะกด "บันทึก"',
    'Choose some on the Select and tag tab to narrow the list': 'เลือกบัญชีในแท็บ "เลือกและแท็ก" เพื่อให้รายการแคบลง',
    'Text for every listed account': 'ข้อความสำหรับทุกบัญชีในรายการ', 'Replace all': 'แทนที่ทั้งหมด', 'Add to the end': 'ต่อท้าย', 'Discard changes': 'ยกเลิกการแก้',
    'Text filled in': 'ใส่ข้อความแล้ว', 'Press Save to keep it': 'กด "บันทึก" เพื่อเก็บไว้', 'Notes emptied': 'ลบโน้ตในช่องแล้ว', 'Press Save to keep this': 'กด "บันทึก" เพื่อยืนยัน',
    'Type the text to add first': 'พิมพ์ข้อความที่จะต่อท้ายก่อน', 'Nothing to save': 'ไม่มีอะไรต้องบันทึก',
    /* เปรียบเทียบ */
    'Add at least two accounts to compare them.': 'ต้องมีอย่างน้อยสองบัญชีจึงจะเปรียบเทียบได้', 'Choose two to four accounts above.': 'เลือกสองถึงสี่บัญชีด้านบน',
    'Choose an account': 'เลือกบัญชี', 'Date added': 'วันที่เพิ่ม', 'Not yet': 'ยังไม่เคย', 'Password saved': 'บันทึกรหัสผ่านไว้', 'Login cookie saved': 'บันทึกการล็อกอินไว้',
    '2-step (ticked by you)': 'ยืนยัน 2 ขั้นตอน (ติ๊กเอง)', 'Roblox account created': 'สร้างบัญชี Roblox เมื่อ', 'Badges (recent)': 'Badge (ล่าสุด)', 'Groups on Roblox': 'กลุ่มบน Roblox',
    'Inventory public': 'คลังไอเทมเปิดสาธารณะ', 'Roblox data fetched': 'ดึงข้อมูล Roblox เมื่อ', 'Refresh these profiles': 'รีเฟรชโปรไฟล์ชุดนี้',
    'Roblox rows come from data already fetched on this PC. Passwords and cookies are only reported as saved or not.': 'แถวข้อมูล Roblox มาจากข้อมูลที่ดึงไว้ในเครื่องแล้ว ส่วนรหัสผ่านและ Cookie บอกแค่ว่าบันทึกไว้หรือไม่',
    /* คิวนำเข้า */
    'Account Import Queue': 'คิวนำเข้าบัญชี',
    'One account per line, as name or name:password. Accounts are added one at a time, and you can pause at any point. Passwords are encrypted as each account is added.': 'บรรทัดละหนึ่งบัญชี เป็นชื่อ หรือ ชื่อ:รหัสผ่าน โปรแกรมจะเพิ่มทีละบัญชี หยุดพักได้ทุกเมื่อ และเข้ารหัสรหัสผ่านตอนเพิ่มแต่ละบัญชี',
    'Accounts to import': 'บัญชีที่จะนำเข้า', 'Build the queue': 'สร้างคิว', 'Choose a .txt, .csv or .json file': 'เลือกไฟล์ .txt, .csv หรือ .json',
    'Put them in this group (optional)': 'ใส่ไว้ในกลุ่ม (ไม่บังคับ)', 'Add these tags (optional)': 'ติดแท็ก (ไม่บังคับ)',
    'Pause between accounts': 'เว้นระหว่างบัญชี', 'Shorter pause': 'เว้นสั้นลง', 'Longer pause': 'เว้นนานขึ้น', 'Look up each Roblox user ID after adding': 'หา Roblox User ID หลังเพิ่มแต่ละบัญชี',
    'Import progress': 'ความคืบหน้าการนำเข้า', 'Start': 'เริ่ม', 'Pause': 'พักไว้', 'Resume': 'ทำต่อ', 'Stop': 'หยุด', 'New queue': 'คิวใหม่', 'Cancel and clear': 'ยกเลิกและล้างคิว', 'Import finished': 'นำเข้าเสร็จแล้ว',
    'Adding…': 'กำลังเพิ่ม…', 'Passwords are never shown here': 'ไม่แสดงรหัสผ่านที่นี่',
    'Found the user ID': 'พบ User ID', 'No user ID found': 'ไม่พบ User ID', 'Added, but the cookie was not usable': 'เพิ่มแล้ว แต่ Cookie ใช้ไม่ได้',
    'User ID lookup stopped': 'หยุดค้นหา User ID', 'No accounts found': 'ไม่พบบัญชี', 'Too many rows': 'จำนวนแถวมากเกินไป',
    /* คิวรีเฟรช */
    'Batch Profile Refresh': 'รีเฟรชโปรไฟล์ทีละชุด', 'Getting data from Roblox is turned off in Settings, so the queue cannot start.': 'ปิดการดึงข้อมูลจาก Roblox ไว้ในตั้งค่า จึงเริ่มคิวไม่ได้',
    'Gets public Roblox data for many accounts, slowly and one at a time, so Roblox does not block the requests. Keep the app open while it runs.': 'ดึงข้อมูลสาธารณะจาก Roblox ให้หลายบัญชีทีละบัญชีอย่างช้าๆ เพื่อไม่ให้ Roblox บล็อกคำขอ ต้องเปิดโปรแกรมค้างไว้ระหว่างทำงาน',
    'Out of date': 'ข้อมูลเก่า', 'Selected': 'ที่เลือก', 'Which accounts': 'บัญชีไหน', 'Not updated for': 'ไม่ได้อัปเดตเกิน', 'Fewer days': 'ลดวัน', 'More days': 'เพิ่มวัน',
    'Accounts per minute': 'บัญชีต่อนาที', 'Slower': 'ช้าลง', 'Faster': 'เร็วขึ้น', 'Also find missing user IDs by username': 'หา User ID ที่ยังไม่มีจากชื่อผู้ใช้ด้วย',
    'Start the queue': 'เริ่มคิว', 'Paused': 'พักอยู่', 'Stopped': 'หยุดแล้ว', 'Finished': 'เสร็จแล้ว', 'Next account in': 'บัญชีถัดไปในอีก', 'Clear the list': 'ล้างรายการ', 'Refresh progress': 'ความคืบหน้าการรีเฟรช',
    'Fetching…': 'กำลังดึง…', 'Partly updated': 'อัปเดตบางส่วน', 'Some parts were not available': 'ข้อมูลบางส่วนดึงไม่ได้', 'No account needs a refresh': 'ไม่มีบัญชีที่ต้องรีเฟรช',
    'The refresh queue is already running': 'คิวรีเฟรชกำลังทำงานอยู่', 'Profile refresh finished': 'รีเฟรชโปรไฟล์เสร็จ',
    'Roblox asked to slow down': 'Roblox ขอให้ช้าลง', 'Wait a few minutes, then press Resume': 'รอสักสองสามนาที แล้วกด "ทำต่อ"',
    /* สถิติ */
    'Favorites': 'รายการโปรด', 'With a user ID': 'มี User ID', 'Profiles fetched': 'ดึงโปรไฟล์แล้ว', 'Passwords saved': 'บันทึกรหัสผ่าน', 'Cookies saved': 'บันทึก Cookie',
    '2-step ticked': 'ติ๊ก 2 ขั้นตอน', 'Average password age': 'อายุรหัสผ่านเฉลี่ย', 'Accounts by status': 'บัญชีตามสถานะ', 'Accounts by group': 'บัญชีตามกลุ่ม', 'Accounts by tag': 'บัญชีตามแท็ก',
    'Added per week': 'เพิ่มต่อสัปดาห์', 'Launches per day': 'เปิดเกมต่อวัน', 'Most launched accounts (30 days)': 'บัญชีที่เปิดบ่อยสุด (30 วัน)', 'Most used maps (30 days)': 'แมพที่ใช้บ่อยสุด (30 วัน)',
    'Nothing to show yet': 'ยังไม่มีข้อมูล', 'Ungrouped': 'ไม่มีกลุ่ม', 'Notes editor': 'แก้โน้ตหลายบัญชี'
  });
  rule(/^Last launch (.+)$/, function (x) { return 'เปิดล่าสุด ' + T(x); });
  rule(/^Showing the first (\d+) of (\d+) accounts$/, function (a, b) { return 'แสดง ' + a + ' บัญชีแรกจาก ' + b + ' บัญชี'; });
  rule(/^(\d+) changes$/, function (n) { return n + ' ครั้ง'; });
  rule(/^No account on Ctrl\+(\d) yet$/, function (n) { return 'ยังไม่ได้ตั้งบัญชีให้ Ctrl+' + n; });
  rule(/^(\d+) launches$/, function (n) { return 'เปิดเกม ' + n + ' ครั้ง'; });
  rule(/^(\d+) rejoins$/, function (n) { return 'Rejoin ' + n + ' ครั้ง'; });
  rule(/^(\d+) errors$/, function (n) { return 'ผิดพลาด ' + n + ' ครั้ง'; });
  rule(/^Select all shown \((\d+)\)$/, function (n) { return 'เลือกทั้งหมดที่แสดง (' + n + ')'; });
  rule(/^(\d+) of them are not in the list below$/, function (n) { return 'มี ' + n + ' บัญชีที่ไม่อยู่ในรายการด้านล่าง'; });
  rule(/^(\d+) already had 12 tags, so some were not added$/, function (n) { return 'มี ' + n + ' บัญชีที่แท็กครบ 12 แล้ว บางแท็กจึงไม่ถูกเพิ่ม'; });
  rule(/^Removed the tag from (\d+) accounts?$/, function (n) { return 'ลบแท็กจาก ' + n + ' บัญชีแล้ว'; });
  rule(/^Editing the (\d+) selected accounts$/, function (n) { return 'กำลังแก้ ' + n + ' บัญชีที่เลือก'; });
  rule(/^Editing all (\d+) accounts$/, function (n) { return 'กำลังแก้ทั้ง ' + n + ' บัญชี'; });
  rule(/^A note can hold (\d+) characters\.?$/, function (n) { return 'โน้ตยาวได้ ' + n + ' ตัวอักษร'; });
  rule(/^(\d+) notes were cut to (\d+) characters$/, function (a, b) { return 'ตัด ' + a + ' โน้ตให้เหลือ ' + b + ' ตัวอักษร'; });
  rule(/^Saved (\d+) notes?$/, function (n) { return 'บันทึกโน้ต ' + n + ' บัญชีแล้ว'; });
  rule(/^Account (\d)$/, function (n) { return 'บัญชีที่ ' + n; });
  rule(/^(\d+) rows differ \(highlighted\)$/, function (n) { return 'ต่างกัน ' + n + ' แถว (แถบสี)'; });
  rule(/^(\d+) added$/, function (n) { return 'เพิ่มแล้ว ' + n; });
  rule(/^(\d+) duplicate$/, function (n) { return 'ซ้ำ ' + n; });
  rule(/^(\d+) invalid$/, function (n) { return 'ไม่ถูกต้อง ' + n; });
  rule(/^(\d+) waiting$/, function (n) { return 'รออยู่ ' + n; });
  rule(/^Showing (\d+) of (\d+) rows$/, function (a, b) { return 'แสดง ' + a + ' จาก ' + b + ' แถว'; });
  rule(/^The limit is (\d+) per import$/, function (n) { return 'นำเข้าได้ครั้งละไม่เกิน ' + n; });
  rule(/^added (\d+) accounts?, skipped (\d+) duplicates, (\d+) invalid$/, function (a, b, c) { return 'เพิ่ม ' + a + ' บัญชี ข้ามซ้ำ ' + b + ' ไม่ถูกต้อง ' + c; });
  rule(/^updated (\d+) accounts?$/, function (n) { return 'อัปเดต ' + n + ' บัญชี'; });
  rule(/^(\d+) updated, (\d+) failed, (\d+) skipped$/, function (a, b, c) { return 'อัปเดต ' + a + ' ล้มเหลว ' + b + ' ข้าม ' + c; });
  rule(/^This is faster than the request limit set in Settings \((\d+) per minute\), so the queue may pause\.$/, function (n) { return 'เร็วกว่าเพดานคำขอที่ตั้งไว้ (' + n + ' ต่อนาที) คิวอาจหยุดพักกลางทาง'; });
  rule(/^(\d+) accounts to refresh, about (\d+) min$/, function (a, b) { return 'ต้องรีเฟรช ' + a + ' บัญชี ใช้เวลาประมาณ ' + b + ' นาที'; });
  rule(/^Left out: (.+)$/, function (x) { return 'ไม่รวม: ' + x.split(' · ').map(T).join(' · '); });
  rule(/^(\d+) up to date$/, function (n) { return 'ข้อมูลยังใหม่ ' + n; });
  rule(/^(\d+) without a user ID$/, function (n) { return 'ไม่มี User ID ' + n; });
  rule(/^(\d+) with fetching turned off$/, function (n) { return 'ปิดการดึงข้อมูลไว้ ' + n; });
  rule(/^(\d+) of (\d+) done$/, function (a, b) { return 'ทำแล้ว ' + a + ' จาก ' + b; });
  uiRule(/^Note for (.+)$/, function (x) { return 'โน้ตของ ' + x; });
  /* ===== วันที่ 16: Automation Center ===== */
  addNew({
    'Automation': 'งานอัตโนมัติ', 'Let the app do routine work on a schedule, and choose what it tells you about': 'ให้โปรแกรมทำงานประจำตามเวลา และเลือกว่าจะให้แจ้งเตือนเรื่องอะไร',
    'Automation sections': 'ส่วนของงานอัตโนมัติ', 'Schedules': 'ตั้งเวลางาน', 'Categorize rules': 'กฎจัดหมวด', 'Data check': 'ตรวจข้อมูล', 'Reports': 'รายงาน',
    'Sunday': 'วันอาทิตย์', 'Monday': 'วันจันทร์', 'Tuesday': 'วันอังคาร', 'Wednesday': 'วันพุธ', 'Thursday': 'วันพฤหัสบดี', 'Friday': 'วันศุกร์', 'Saturday': 'วันเสาร์',
    'Schedules run only while the app is open (minimised to the tray counts). A time that was missed runs once after the app is opened again. Jobs that contact Roblox are off until you turn them on.': 'งานตั้งเวลาจะทำงานเฉพาะตอนที่เปิดโปรแกรมอยู่ (ย่อลงถาดก็นับ) ถ้าพลาดเวลาไป จะทำหนึ่งครั้งหลังเปิดโปรแกรมใหม่ งานที่ติดต่อ Roblox ปิดไว้จนกว่าคุณจะเปิดเอง',
    'Auto Refresh Profile Data': 'รีเฟรชข้อมูลโปรไฟล์อัตโนมัติ', 'Now and then, refreshes profiles that are out of date through the slow queue.': 'รีเฟรชโปรไฟล์ที่ข้อมูลเก่าเป็นระยะ ผ่านคิวแบบช้าๆ',
    'Every': 'ทุกๆ', 'Refresh every': 'รีเฟรชทุก', 'Profiles older than': 'โปรไฟล์ที่เก่ากว่า', 'profile age': 'อายุโปรไฟล์', 'accounts per minute': 'บัญชีต่อนาที', 'reminder days': 'จำนวนวันเตือน', 'pause between accounts': 'เวลาเว้นระหว่างบัญชี',
    'Scheduled Data Sync': 'ซิงก์ข้อมูลตามเวลา', 'Once a day at a set time, refreshes every account.': 'วันละครั้งตามเวลาที่ตั้ง รีเฟรชข้อมูลทุกบัญชี', 'Sync time': 'เวลาซิงก์',
    'Also check that saved sign-ins still work': 'ตรวจว่าการล็อกอินที่บันทึกไว้ยังใช้ได้ด้วย',
    'Automatic Data Validation': 'ตรวจความถูกต้องของข้อมูลอัตโนมัติ', 'Checks your saved accounts for damaged or conflicting data. Nothing leaves this PC.': 'ตรวจบัญชีที่บันทึกไว้ว่ามีข้อมูลเสียหายหรือขัดกันไหม ข้อมูลไม่ออกจากเครื่อง',
    'Check every': 'ตรวจทุก', 'See the findings': 'ดูผลการตรวจ',
    'Security Reminder': 'เตือนเรื่องความปลอดภัย', 'Reminds you when the Security page has important items to review.': 'เตือนเมื่อหน้าความปลอดภัยมีรายการสำคัญให้ตรวจ', 'Open Security': 'เปิดหน้าความปลอดภัย',
    'Automatic Backup': 'สำรองข้อมูลอัตโนมัติ', 'Automatic backup': 'สำรองข้อมูลอัตโนมัติ', 'Saves a copy in Documents when your accounts have changed.': 'บันทึกสำเนาไว้ใน Documents เมื่อข้อมูลบัญชีเปลี่ยน',
    'Schedule': 'ตารางเวลา', 'Every few hours': 'ทุกกี่ชั่วโมง', 'Once a day': 'วันละครั้ง', 'Backup schedule': 'ตารางสำรอง', 'Backup time': 'เวลาสำรอง', 'Backup interval': 'ความถี่การสำรอง',
    'Once a day. Change the schedule on the Automation page': 'วันละครั้ง เปลี่ยนตารางได้ที่หน้างานอัตโนมัติ',
    'Import Queue Processing': 'การทำงานของคิวนำเข้า', 'How the Account Import Queue on the Multi Tools page behaves.': 'กำหนดการทำงานของคิวนำเข้าบัญชีในหน้าหลายบัญชี',
    'Start the queue as soon as it is built': 'เริ่มคิวทันทีที่สร้างเสร็จ', 'Queue': 'คิว', 'Open the queue': 'เปิดคิว',
    'Run now': 'ทำเดี๋ยวนี้', 'Last run': 'ทำล่าสุด', 'Next run': 'รอบถัดไป', 'soon': 'อีกไม่นาน',
    /* กฎจัดหมวด */
    'Automatic Account Categorization': 'จัดหมวดบัญชีอัตโนมัติ', 'Run these rules automatically': 'ใช้กฎเหล่านี้อัตโนมัติ',
    'Adds tags, or a group, by rules you write. A group is only set on accounts that have none, so your own choices are never replaced. With the switch on, the rules run every 10 minutes while the app is open.': 'เพิ่มแท็กหรือกลุ่มตามกฎที่คุณเขียน กลุ่มจะตั้งเฉพาะบัญชีที่ยังไม่มีกลุ่ม จึงไม่ทับของที่คุณเลือกเอง เมื่อเปิดสวิตช์ กฎจะทำงานทุก 10 นาทีขณะเปิดโปรแกรม',
    'No rules yet. Add one below.': 'ยังไม่มีกฎ เพิ่มได้ด้านล่าง', 'Use this rule': 'ใช้กฎนี้', 'Delete rule': 'ลบกฎ', 'New rule': 'กฎใหม่',
    'When': 'เมื่อ', 'Then': 'ให้', 'Number of days': 'จำนวนวัน', 'Text': 'ข้อความ', 'Tag': 'แท็ก', 'Add rule': 'เพิ่มกฎ', 'Add the tag': 'เพิ่มแท็ก', 'Set the group': 'ตั้งกลุ่ม',
    'Remove the tag again when an account stops matching': 'เอาแท็กออกเมื่อบัญชีไม่ตรงเงื่อนไขแล้ว', '(removed again when it stops matching)': '(เอาออกเมื่อไม่ตรงเงื่อนไขแล้ว)',
    'What the rules would change now': 'สิ่งที่กฎจะเปลี่ยนตอนนี้', 'Nothing to change.': 'ไม่มีอะไรต้องเปลี่ยน', 'Nothing to change': 'ไม่มีอะไรต้องเปลี่ยน', 'Apply now': 'ใช้เดี๋ยวนี้',
    'Username starts with': 'ชื่อผู้ใช้ขึ้นต้นด้วย', 'Username contains': 'ชื่อผู้ใช้มีคำว่า', 'Note contains': 'โน้ตมีคำว่า', 'Group is': 'อยู่ในกลุ่ม', 'Has the tag': 'มีแท็ก',
    'Not launched for (days)': 'ไม่ได้เปิดมาแล้ว (วัน)', 'No password saved': 'ไม่ได้บันทึกรหัสผ่าน', 'No saved sign-in': 'ไม่ได้บันทึกการล็อกอิน', 'Saved sign-in expired': 'การล็อกอินหมดอายุ', 'No Roblox user ID': 'ไม่มี Roblox User ID',
    'Type the text the rule should look for': 'พิมพ์ข้อความที่จะให้กฎค้นหาก่อน', 'Enter a number of days (1 or more)': 'ใส่จำนวนวัน (1 ขึ้นไป)', 'Type the tag to add': 'พิมพ์แท็กที่จะเพิ่ม', 'Type the group name': 'พิมพ์ชื่อกลุ่ม',
    'This rule is not complete': 'กฎยังกรอกไม่ครบ', 'Rule added': 'เพิ่มกฎแล้ว',
    /* ตรวจข้อมูล */
    'Level': 'ระดับ', 'Problem': 'ปัญหา', 'Fix': 'แก้ให้', 'Fixed': 'แก้แล้ว', 'Everything that can be checked on this PC looks fine.': 'ทุกอย่างที่ตรวจได้ในเครื่องนี้ปกติดี',
    'The check looks at usernames, user IDs, map links, shortcut keys and saved sign-in state. It never opens a saved password or cookie.': 'การตรวจจะดูชื่อผู้ใช้ User ID ลิงก์แมพ ปุ่มลัด และสถานะการล็อกอิน ไม่มีการเปิดรหัสผ่านหรือ Cookie ที่บันทึกไว้',
    'Same username as another account': 'ชื่อผู้ใช้ซ้ำกับบัญชีอื่น', 'Saved secret data is damaged (password)': 'ข้อมูลรหัสผ่านที่บันทึกไว้เสียหาย', 'Saved secret data is damaged (sign-in)': 'ข้อมูลการล็อกอินที่บันทึกไว้เสียหาย',
    'Saved secret data is damaged (recovery note)': 'ข้อมูลโน้ตกู้คืนที่บันทึกไว้เสียหาย', 'The map target is not a Place ID or Roblox link': 'เป้าหมายแมพไม่ใช่ Place ID หรือลิงก์ Roblox',
    'The map name has no saved target': 'ชื่อแมพนี้ไม่มีเป้าหมายที่บันทึกไว้', 'The saved sign-in has expired': 'การล็อกอินที่บันทึกไว้หมดอายุแล้ว', 'The saved sign-in belongs to a different account': 'การล็อกอินที่บันทึกไว้เป็นของบัญชีอื่น',
    'A shortcut points to a deleted account': 'ปุ่มลัดชี้ไปยังบัญชีที่ลบแล้ว', 'fixed a problem': 'แก้ปัญหาแล้วหนึ่งรายการ',
    /* รายงาน */
    'Scheduled Reports': 'รายงานตามเวลา', 'A short summary of your accounts, launches, errors, security score and last backup. Passwords and cookies are never included.': 'สรุปสั้นๆ เรื่องบัญชี การเปิดเกม ข้อผิดพลาด คะแนนความปลอดภัย และการสำรองล่าสุด ไม่มีรหัสผ่านหรือ Cookie',
    'How often': 'บ่อยแค่ไหน', 'Daily': 'ทุกวัน', 'Weekly': 'ทุกสัปดาห์', 'Day': 'วัน', 'Day of the week': 'วันในสัปดาห์', 'Report time': 'เวลาออกรายงาน', 'Save a file in Documents': 'บันทึกไฟล์ลง Documents',
    'Also send to Discord': 'ส่งเข้า Discord ด้วย', 'No Discord webhook link is set in Settings, so nothing will be sent.': 'ยังไม่ได้ใส่ลิงก์ Discord webhook ในตั้งค่า จึงจะไม่มีอะไรถูกส่ง',
    'Include account names (most launched and expired sign-ins)': 'ใส่ชื่อบัญชีด้วย (ที่เปิดบ่อย และที่การล็อกอินหมดอายุ)', 'Create now': 'สร้างเดี๋ยวนี้', 'Latest report': 'รายงานล่าสุด', 'Save as file': 'บันทึกเป็นไฟล์',
    'No report yet. Press Create now.': 'ยังไม่มีรายงาน กด "สร้างเดี๋ยวนี้"', 'Report copied': 'คัดลอกรายงานแล้ว', 'Could not copy the report': 'คัดลอกรายงานไม่ได้', 'Report saved': 'บันทึกรายงานแล้ว',
    'Could not save the report': 'บันทึกรายงานไม่ได้', 'Report created': 'สร้างรายงานแล้ว', 'Scheduled report': 'รายงานตามเวลา',
    /* การแจ้งเตือน */
    'Notification Settings': 'ตั้งค่าการแจ้งเตือน', 'Notification settings': 'ตั้งค่าการแจ้งเตือน', 'Show notifications': 'แสดงการแจ้งเตือน',
    'Turning this off stops pop-ups and Discord messages from the rules below. The history still records what happened.': 'ถ้าปิด จะไม่มีป๊อปอัปและข้อความ Discord จากกฎด้านล่าง แต่ประวัติยังบันทึกเหตุการณ์ไว้',
    'Quiet hours': 'ช่วงเวลาเงียบ', 'Quiet hours start': 'เริ่มช่วงเงียบ', 'Quiet hours end': 'สิ้นสุดช่วงเงียบ', 'From': 'ตั้งแต่', 'To': 'ถึง',
    'Quiet hours are active now, so nothing will pop up.': 'ตอนนี้อยู่ในช่วงเงียบ จะไม่มีอะไรเด้งขึ้นมา', 'Discord is set up': 'ตั้งค่า Discord แล้ว', 'No Discord webhook link in Settings': 'ยังไม่มีลิงก์ Discord webhook ในตั้งค่า',
    'Send a test': 'ส่งทดสอบ', 'Notification Rules': 'กฎการแจ้งเตือน', 'In the app': 'ในโปรแกรม', 'Discord': 'Discord', 'Bell only': 'ที่กระดิ่ง', 'The update badge and the bell already show it': 'มีป้ายอัปเดตและกระดิ่งแสดงอยู่แล้ว', 'Rejoin also has its own Discord messages in Settings': 'Rejoin มีข้อความ Discord ของตัวเองในหน้าตั้งค่าอีกส่วน',
    'History': 'ประวัติ', 'Clear history': 'ล้างประวัติ', 'Notifications are turned off': 'ปิดการแจ้งเตือนอยู่', 'Test notification': 'ทดสอบการแจ้งเตือน',
    'Notifications from Skibidi Super X Account Manager work.': 'การแจ้งเตือนจาก Skibidi Super X Account Manager ใช้งานได้', 'This is a test notification': 'นี่คือการแจ้งเตือนทดสอบ',
    'A launch failed': 'เปิดเกมไม่สำเร็จ', 'A client dropped during Rejoin': 'เกมหลุดระหว่าง Rejoin', 'Rejoin gave up on an account': 'Rejoin ยอมแพ้กับบางบัญชี', 'An automatic backup failed': 'สำรองอัตโนมัติไม่สำเร็จ',
    'A saved sign-in expired': 'การล็อกอินที่บันทึกไว้หมดอายุ', 'The profile refresh queue finished': 'คิวรีเฟรชโปรไฟล์เสร็จแล้ว', 'The import queue finished': 'คิวนำเข้าเสร็จแล้ว', 'Security reminder': 'เตือนเรื่องความปลอดภัย',
    'The data check found problems': 'ตรวจข้อมูลพบปัญหา', 'A scheduled report is ready': 'รายงานตามเวลาพร้อมแล้ว', 'A new version is available': 'มีเวอร์ชันใหม่',
    /* ผลของงาน */
    'Skipped: getting data from Roblox is turned off': 'ข้าม: ปิดการดึงข้อมูลจาก Roblox ไว้', 'Getting data from Roblox is turned off in Settings, so this job will be skipped.': 'ปิดการดึงข้อมูลจาก Roblox ไว้ในตั้งค่า งานนี้จะถูกข้าม', 'All profiles are up to date': 'โปรไฟล์ทั้งหมดเป็นปัจจุบันแล้ว', 'Scheduled sync started': 'เริ่มซิงก์ตามเวลา',
    'Nothing to review': 'ไม่มีอะไรต้องตรวจ', 'The refresh queue is busy. Try again when it finishes': 'คิวรีเฟรชกำลังใช้งานอยู่ ลองใหม่หลังคิวเสร็จ'
  });
  rule(/^(\d+) waiting$/, function (c) { return 'รอ ' + c; });
  rule(/^(\d+) h$/, function (c) { return c + ' ชม.'; });
  rule(/^(\d+) accounts would change$/, function (c) { return 'จะเปลี่ยน ' + c + ' บัญชี'; });
  rule(/^(\d+) problems? found$/, function (c) { return 'พบปัญหา ' + c + ' รายการ'; });
  rule(/^Last scheduled check (.+)$/, function (x) { return 'ตรวจตามเวลาครั้งล่าสุด ' + x; });
  rule(/^The maximum is (\d+) rules$/, function (c) { return 'มีกฎได้สูงสุด ' + c + ' ข้อ'; });
  rule(/^[Uu]pdated (\d+) accounts?$/, function (c) { return 'อัปเดต ' + c + ' บัญชี'; });
  rule(/^(\d+) accounts? added to the refresh queue$/, function (c) { return 'เพิ่ม ' + c + ' บัญชีเข้าคิวรีเฟรช'; });
  rule(/^(\d+) sign-ins being checked$/, function (c) { return 'กำลังตรวจการล็อกอิน ' + c + ' บัญชี'; });
  rule(/^(\d+) items? to review$/, function (c) { return 'มี ' + c + ' รายการให้ตรวจ'; });
  rule(/^Same Roblox user ID as (.+)$/, function (x) { return 'Roblox User ID ซ้ำกับ ' + x; });
  rule(/^Same saved sign-in as (.+)$/, function (x) { return 'การล็อกอินที่บันทึกไว้ซ้ำกับ ' + x; });
  uiRule(/^Decrease (.+)$/, function (x) { return 'ลด' + T(x); });
  uiRule(/^Increase (.+)$/, function (x) { return 'เพิ่ม' + T(x); });
  /* ===== วันที่ 17: Dashboard v2 ===== */
  addNew({
    'Customize': 'จัดหน้า', 'Done': 'เสร็จ', 'Drag widgets to move them, or use the arrows. Hidden widgets can be added back here.': 'ลากวิดเจ็ตเพื่อย้าย หรือใช้ลูกศร วิดเจ็ตที่ซ่อนไว้เพิ่มกลับได้ตรงนี้',
    'Reset layout': 'คืนค่าการจัดวาง', 'Overview': 'ภาพรวม', 'Account Health': 'สุขภาพบัญชี', 'Security Alerts': 'แจ้งเตือนความปลอดภัย', 'Quick Actions': 'ทางลัด',
    'Recently Added': 'เพิ่มล่าสุด', 'Recently Used': 'ใช้ล่าสุด', 'Favorite Accounts': 'บัญชีโปรด', 'Account Growth': 'จำนวนบัญชีตามเวลา', 'Account Statistics': 'สถิติบัญชี',
    'Launch History': 'ประวัติการเปิดเกม', 'System Status': 'สถานะระบบ', 'Storage Usage': 'พื้นที่ข้อมูล',
    'Move earlier': 'ย้ายไปก่อนหน้า', 'Move later': 'ย้ายไปถัดไป', 'Change width': 'ปรับความกว้าง', 'Hide': 'ซ่อน', 'Full': 'เต็มแถว',
    'Add an account to see its health.': 'เพิ่มบัญชีก่อน จึงจะดูสุขภาพได้', 'Good': 'ดี', 'Needs attention': 'ควรดูแล', 'At risk': 'เสี่ยง',
    'Every account looks healthy.': 'ทุกบัญชีอยู่ในสภาพดี', 'Calculated on this PC from what the app knows. It is not a Roblox rating.': 'คำนวณในเครื่องจากข้อมูลที่โปรแกรมมี ไม่ใช่คะแนนของ Roblox',
    'Sign-in belongs to another account': 'การล็อกอินเป็นของบัญชีอื่น', 'Sign-in expired': 'การล็อกอินหมดอายุ', 'Duplicate account': 'บัญชีซ้ำ', 'Open security note': 'มีโน้ตความปลอดภัยค้างอยู่',
    '2-step not ticked': 'ยังไม่ติ๊ก 2 ขั้นตอน', 'Not used for 30+ days': 'ไม่ได้ใช้เกิน 30 วัน', 'Email not ticked': 'ยังไม่ติ๊กอีเมล',
    'No security alerts.': 'ไม่มีการแจ้งเตือนความปลอดภัย', 'Launch favorites': 'เปิดบัญชีโปรด', 'Import accounts': 'นำเข้าบัญชี', 'Check data': 'ตรวจข้อมูล',
    'Today': 'วันนี้', 'Yesterday': 'เมื่อวาน', 'Nothing has been launched yet.': 'ยังไม่เคยเปิดเกม', 'Pin accounts with the star on the Accounts page.': 'กดดาวที่หน้าบัญชีเพื่อปักเป็นบัญชีโปรด',
    'Launch all': 'เปิดทั้งหมด', 'Profile': 'โปรไฟล์', 'Chart': 'กราฟ', 'Table': 'ตาราง', 'Week of': 'สัปดาห์ของ', 'Added': 'เพิ่ม', 'Total': 'รวม',
    'Total accounts per week for the last 8 weeks': 'จำนวนบัญชีรวมต่อสัปดาห์ 8 สัปดาห์ล่าสุด', 'Counted from the date each account was added to this app.': 'นับจากวันที่เพิ่มบัญชีเข้าโปรแกรมนี้',
    'Largest groups': 'กลุ่มที่ใหญ่สุด', 'Tags': 'แท็ก', 'Sign-ins saved': 'บันทึกการล็อกอิน',
    'Launches and sign-ins made in this app. This is not Roblox\'s own sign-in history.': 'การเปิดเกมและการล็อกอินที่ทำในโปรแกรมนี้ ไม่ใช่ประวัติล็อกอินของ Roblox',
    'App version': 'เวอร์ชันโปรแกรม', 'Mode': 'โหมด', 'Desktop app': 'โปรแกรมเดสก์ท็อป', 'Browser preview': 'ดูตัวอย่างในเบราว์เซอร์', 'Encryption': 'การเข้ารหัส', 'Not encrypted': 'ไม่เข้ารหัส',
    'Roblox clients': 'หน้าต่าง Roblox', 'Roblox data': 'ข้อมูลจาก Roblox', 'Auto backup': 'สำรองอัตโนมัติ', 'Program lock': 'ล็อกโปรแกรม', 'Discord webhook': 'Discord webhook',
    'Set up': 'ตั้งค่าแล้ว', 'Not set': 'ยังไม่ตั้ง', 'Errors in the last 24 h': 'ข้อผิดพลาดใน 24 ชม.',
    'of app data': 'ของข้อมูลโปรแกรม', 'Security log': 'บันทึกความปลอดภัย', 'Settings and other': 'ตั้งค่าและอื่นๆ', 'Backup files': 'ไฟล์สำรอง', 'Backup size': 'ขนาดไฟล์สำรอง',
    'Backup folder size is loading…': 'กำลังอ่านขนาดโฟลเดอร์สำรอง…', 'Backup files are listed in the desktop app only.': 'รายการไฟล์สำรองดูได้ในโปรแกรมเดสก์ท็อปเท่านั้น',
    'Open backups': 'เปิดโฟลเดอร์สำรอง', 'Open exports': 'เปิดโฟลเดอร์ส่งออก', 'All widgets are hidden. Press Customize to add them back.': 'ซ่อนวิดเจ็ตไว้ทั้งหมด กด "จัดหน้า" เพื่อเพิ่มกลับ',
    'Pin an account with the star on the Accounts page first': 'กดดาวที่หน้าบัญชีอย่างน้อยหนึ่งบัญชีก่อน', 'This widget could not be shown.': 'แสดงวิดเจ็ตนี้ไม่ได้', 'No accounts yet.': 'ยังไม่มีบัญชี', 'Signed in with Roblox (cookie updated)': 'ล็อกอินด้วยหน้าเว็บ Roblox (อัปเดต Cookie แล้ว)'
  });
  rule(/^Health score (\d+) of 100$/, function (n) { return 'คะแนนสุขภาพ ' + n + ' จาก 100'; });
  rule(/^\+(\d+) more on the Security page$/, function (n) { return 'อีก ' + n + ' รายการในหน้าความปลอดภัย'; });
  rule(/^Week of (\d\d\/\d\d)$/, function (x) { return 'สัปดาห์ของ ' + x; });
  rule(/^Added (\d+)$/, function (n) { return 'เพิ่ม ' + n; });
  rule(/^(\d+) running$/, function (n) { return 'เปิดอยู่ ' + n; });
  uiRule(/^Move (.+) earlier$/, function (x) { return 'ย้าย ' + T(x) + ' ไปก่อนหน้า'; });
  uiRule(/^Move (.+) later$/, function (x) { return 'ย้าย ' + T(x) + ' ไปถัดไป'; });
  uiRule(/^Width of (.+)$/, function (x) { return 'ความกว้างของ ' + T(x); });
  uiRule(/^Hide (.+)$/, function (x) { return 'ซ่อน ' + T(x); });
  /* ---------- วันที่ 18: ตั้งค่าที่เหลือ ---------- */
  addNew({
    'Settings sections': 'หมวดการตั้งค่า', 'Appearance': 'รูปลักษณ์', 'Shortcuts': 'ปุ่มลัด', 'Data': 'ข้อมูล', 'About': 'เกี่ยวกับ',
    'Appearance, security, backup, rejoin and update preferences': 'ตั้งค่ารูปลักษณ์ ความปลอดภัย การสำรอง การเข้าซ้ำ และการอัปเดต',
    'Look': 'หน้าตา', 'Accent color': 'สีหลัก', 'Buttons, switches and highlights. Warnings and errors stay red': 'สีของปุ่ม สวิตช์ และส่วนที่เน้น ส่วนคำเตือนและข้อผิดพลาดยังเป็นสีแดง',
    'Red': 'แดง', 'Blue': 'น้ำเงิน', 'Green': 'เขียว', 'Purple': 'ม่วง', 'Orange': 'ส้ม', 'Pink': 'ชมพู', 'Teal': 'เขียวน้ำทะเล',
    'Display density': 'ความหนาแน่นของหน้าจอ', 'Compact fits more rows on the screen': 'แบบกะทัดรัดเห็นได้หลายแถวกว่า', 'Comfortable': 'สบายตา', 'Compact': 'กะทัดรัด',
    'Font size': 'ขนาดตัวอักษร', 'Makes text and controls larger or smaller': 'ขยายหรือย่อตัวอักษรและปุ่มต่างๆ', 'Small': 'เล็ก', 'Large': 'ใหญ่', 'Extra large': 'ใหญ่มาก',
    'Sidebar style': 'รูปแบบเมนูซ้าย', 'Icons only leaves more room for the page': 'แบบไอคอนอย่างเดียวเหลือที่ให้หน้าจอมากขึ้น', 'Icons and names': 'ไอคอนและชื่อ', 'Icons only': 'ไอคอนอย่างเดียว',
    'Primary button': 'ปุ่มหลัก', 'Button': 'ปุ่ม', 'Other': 'อื่น',
    'Sidebar menu': 'เมนูซ้าย', 'Change the order or hide pages you do not use. Hidden pages can still be opened from links inside the app.': 'จัดลำดับหรือซ่อนหน้าที่ไม่ใช้ หน้าที่ซ่อนยังเปิดได้จากลิงก์ในโปรแกรม',
    'Move up': 'เลื่อนขึ้น', 'Move down': 'เลื่อนลง', 'Always shown': 'แสดงเสมอ', 'Show in sidebar': 'แสดงในเมนู', 'Reset menu': 'คืนค่าเมนู',
    'Keyboard shortcuts': 'ปุ่มลัด', 'Use keyboard shortcuts': 'ใช้ปุ่มลัด', 'They work while this app window is focused, not while another program is in front': 'ใช้ได้เฉพาะตอนหน้าต่างโปรแกรมนี้โฟกัสอยู่ ไม่ทำงานตอนโปรแกรมอื่นอยู่ข้างหน้า',
    'Find an account': 'ค้นหาบัญชี', 'Add an account': 'เพิ่มบัญชี', 'Back up now': 'สำรองเดี๋ยวนี้', 'Lock now': 'ล็อกตอนนี้', 'Open Settings': 'เปิดตั้งค่า',
    'Next page': 'หน้าถัดไป', 'Previous page': 'หน้าก่อนหน้า', 'Show keyboard shortcuts': 'ดูรายการปุ่มลัด',
    'Change': 'เปลี่ยน', 'Press the new keys now. Esc cancels, Backspace removes the shortcut': 'กดปุ่มใหม่ได้เลย Esc ยกเลิก Backspace ลบปุ่มลัด', 'Reset all shortcuts': 'คืนค่าปุ่มลัดทั้งหมด',
    'That combination is used by Windows or for editing text': 'ปุ่มนี้ Windows หรือการพิมพ์ข้อความใช้อยู่แล้ว', 'Ctrl+1 to Ctrl+9 are kept for accounts': 'Ctrl+1 ถึง Ctrl+9 สงวนไว้สำหรับบัญชี',
    'Use Ctrl or Alt together with another key': 'ต้องกด Ctrl หรือ Alt ร่วมกับปุ่มอื่น', 'That key cannot be used': 'ใช้ปุ่มนี้ไม่ได้', 'Already used by': 'ใช้อยู่แล้วกับ',
    'Fixed shortcuts': 'ปุ่มลัดที่เปลี่ยนไม่ได้', 'Open or focus an account': 'เปิดเกมหรือดึงหน้าต่างของบัญชี', 'Choose which account is on each number in Multi Tools': 'กำหนดว่าเลขไหนคือบัญชีไหนได้ในหน้าเครื่องมือหลายบัญชี',
    'Close a window': 'ปิดหน้าต่างย่อย', 'Confirm in a text box': 'ยืนยันตอนอยู่ในช่องกรอก', 'Open Multi Tools': 'เปิดเครื่องมือหลายบัญชี',
    'Storage': 'พื้นที่ข้อมูล', 'Size by type': 'ขนาดแยกตามประเภท', 'Total:': 'รวมประมาณ', 'Backups folder': 'โฟลเดอร์สำรอง', 'Exports folder': 'โฟลเดอร์ส่งออก',
    'Activity log size': 'จำนวนบันทึกกิจกรรมที่เก็บ', 'Older entries are removed. The Security log is kept separately': 'รายการเก่ากว่านั้นจะถูกลบ ส่วนประวัติความปลอดภัยเก็บแยกต่างหาก',
    'Entries now': 'ตอนนี้มีรายการ', 'Notification history': 'ประวัติการแจ้งเตือน', 'Notifications now': 'ตอนนี้มีการแจ้งเตือน',
    'Settings file': 'ไฟล์ตั้งค่า',
    'Copies your preferences to another PC: appearance, menu, shortcuts, backup, rejoin, update and performance choices, and the dashboard layout. It never contains accounts, passwords, cookies, the PIN, the webhook address or privacy switches.': 'ใช้ย้ายค่าที่ตั้งไว้ไปเครื่องอื่น ได้แก่ รูปลักษณ์ เมนู ปุ่มลัด การสำรอง การเข้าซ้ำ การอัปเดต ประสิทธิภาพ และการจัดหน้าแดชบอร์ด ไม่มีบัญชี รหัสผ่าน Cookie PIN ที่อยู่ webhook หรือสวิตช์ความเป็นส่วนตัวอยู่ในไฟล์',
    'Export settings': 'ส่งออกการตั้งค่า', 'Save a .json file in the Exports folder': 'บันทึกไฟล์ .json ลงโฟลเดอร์ส่งออก',
    'Import settings': 'นำเข้าการตั้งค่า', 'You see every change before it is applied': 'เห็นรายการที่จะเปลี่ยนทั้งหมดก่อนใช้จริง', 'Choose file…': 'เลือกไฟล์…',
    'Default settings': 'ค่าเริ่มต้นของโปรแกรม', 'Put these preferences back the way they came. Language and history size stay': 'คืนค่าเหล่านี้กลับเป็นแบบแรกติดตั้ง ยกเว้นภาษาและจำนวนบันทึก', 'Reset…': 'คืนค่า…',
    'Reset to default settings?': 'คืนค่าเริ่มต้นของโปรแกรม?', 'These settings will change. Your accounts are not affected.': 'ค่าเหล่านี้จะเปลี่ยน บัญชีของคุณไม่ได้รับผลกระทบ',
    'Items in the file that were not recognised and are skipped': 'รายการในไฟล์ที่ไม่รู้จักและถูกข้าม', 'Will be replaced': 'จะถูกแทนที่', 'Dashboard layout': 'การจัดหน้าแดชบอร์ด',
    'Menu order': 'ลำดับเมนู', 'Hidden menu items': 'เมนูที่ซ่อน', 'Shortcut keys': 'การตั้งปุ่มลัด', 'Changed': 'เปลี่ยนแล้ว',
    'Backups kept': 'จำนวนไฟล์สำรองที่เก็บ', 'Daily backup': 'สำรองวันละครั้ง', 'Window width': 'ความกว้างหน้าต่าง', 'Window height': 'ความสูงหน้าต่าง',
    'This is not a settings file from this app': 'ไฟล์นี้ไม่ใช่ไฟล์ตั้งค่าของโปรแกรมนี้', 'This file is too big to be a settings file': 'ไฟล์นี้ใหญ่เกินกว่าจะเป็นไฟล์ตั้งค่า',
    'This settings file was made by a newer version of the app': 'ไฟล์ตั้งค่านี้สร้างจากโปรแกรมรุ่นใหม่กว่า', 'Could not read this file': 'อ่านไฟล์นี้ไม่ได้',
    'Nothing to change. Your settings already match this file': 'ไม่มีอะไรต้องเปลี่ยน ค่าของคุณตรงกับไฟล์นี้อยู่แล้ว', 'Already using the default settings': 'ใช้ค่าเริ่มต้นอยู่แล้ว',
    'Settings are back to default': 'คืนค่าเริ่มต้นแล้ว', 'Settings imported': 'นำเข้าการตั้งค่าแล้ว', 'Settings exported': 'ส่งออกการตั้งค่าแล้ว',
    'Keep fewer log entries?': 'ลดจำนวนบันทึกที่เก็บ?', 'Oldest entries to delete:': 'รายการเก่าที่สุดที่จะถูกลบ:', 'Oldest entries to delete': 'รายการเก่าที่สุดที่จะถูกลบ', 'This cannot be undone.': 'ย้อนกลับไม่ได้', 'Delete old entries': 'ลบรายการเก่า',
    'Made by': 'ผู้สร้าง', 'Built with': 'สร้างด้วย', 'Tauri 2 and Rust, with plain HTML, CSS and JavaScript': 'Tauri 2 และ Rust หน้าจอเป็น HTML, CSS และ JavaScript ธรรมดา',
    'Releases': 'หน้าดาวน์โหลดรุ่นใหม่', 'App information': 'ข้อมูลโปรแกรม', 'Version and view settings, to send with a problem report. No account data': 'เวอร์ชันและค่าการแสดงผล ไว้ส่งพร้อมแจ้งปัญหา ไม่มีข้อมูลบัญชี',
    'Checks that everything the app needs works on this PC': 'ตรวจว่าสิ่งที่โปรแกรมต้องใช้ทำงานได้บนเครื่องนี้',
    'Safety and privacy': 'ความปลอดภัยและความเป็นส่วนตัว', 'Open source libraries': 'ไลบรารีโอเพนซอร์สที่ใช้',
    'Use it for your own accounts only.': 'ใช้กับบัญชีของคุณเองเท่านั้น',
    'Passwords and cookies are stored encrypted with Windows DPAPI.': 'รหัสผ่านและ Cookie ถูกเก็บแบบเข้ารหัสด้วย Windows DPAPI',
    'The login cookie is sent to Roblox only. Logs, reports and webhook messages never include passwords or cookies.': 'Cookie สำหรับล็อกอินถูกส่งให้ Roblox เท่านั้น บันทึก รายงาน และข้อความ webhook ไม่มีรหัสผ่านหรือ Cookie',
    'The PIN lock keeps people out of the window. It does not encrypt the data.': 'การล็อกด้วย PIN กันคนอื่นใช้หน้าต่างโปรแกรม ไม่ได้เข้ารหัสข้อมูล',
    'No statistics or usage data are collected.': 'ไม่มีการเก็บสถิติหรือข้อมูลการใช้งาน',
    'This is an independent tool. It is not affiliated with, endorsed or sponsored by Roblox Corporation. Roblox is a trademark of Roblox Corporation.': 'โปรแกรมนี้พัฒนาโดยอิสระ ไม่เกี่ยวข้องกับ Roblox Corporation และไม่ได้รับการรับรองหรือสนับสนุนจากบริษัท Roblox เป็นเครื่องหมายการค้าของ Roblox Corporation',
    'Copy link': 'คัดลอกลิงก์', 'Link copied': 'คัดลอกลิงก์แล้ว', 'App information copied': 'คัดลอกข้อมูลโปรแกรมแล้ว', 'Could not copy': 'คัดลอกไม่ได้', 'Update available': 'มีอัปเดตใหม่'
  });
  rule(/^The latest ([\d,]+) entries are kept$/, function (n) { return 'เก็บไว้ ' + n + ' รายการล่าสุด'; });
  rule(/^Settings saved to (.+)$/, function (p) { return 'บันทึกการตั้งค่าไว้ที่ ' + p; });
  rule(/^Settings imported \((\d+)\)$/, function (n) { return 'นำเข้าการตั้งค่า (' + n + ' รายการ)'; });
  rule(/^Settings reset to default \((\d+)\)$/, function (n) { return 'คืนค่าเริ่มต้น (' + n + ' รายการ)'; });

  /* ===== 0.3.1: หลายจอ / ต่ออายุการเข้าสู่ระบบ / มีอะไรใหม่ ===== */
  add({
    'Roblox normally opens only one client. When this is on, the app takes Roblox’s single-window lock first, so the next accounts get their own window. Close every Roblox window': 'ปกติ Roblox เปิดได้หน้าต่างเดียว เมื่อเปิดสวิตช์นี้ โปรแกรมจะยึดตัวล็อกหน้าต่างเดียวของ Roblox ไว้ก่อน บัญชีถัดไปจึงเปิดหน้าต่างของตัวเองได้ ให้ปิด Roblox ทุกหน้าต่าง',
    'turning it on, including the Roblox icon next to the clock. Roblox changes this now and then and may block it.': 'เปิดสวิตช์ รวมถึงไอคอน Roblox ข้างนาฬิกาด้วย Roblox เปลี่ยนวิธีตรวจเป็นระยะและอาจบล็อกได้',
    'The lock is held. Launch your accounts one after another.': 'ยึดตัวล็อกได้แล้ว เปิดเกมทีละบัญชีได้เลย',
    'Not active yet: Roblox was already open, so the app could not take the lock.': 'ยังไม่ทำงาน: Roblox เปิดอยู่ก่อนแล้ว โปรแกรมจึงยึดตัวล็อกไม่ได้',
    'Close all Roblox and turn it on': 'ปิด Roblox ทั้งหมดแล้วเปิดใช้', 'Close all Roblox windows?': 'ปิดหน้าต่าง Roblox ทั้งหมด?',
    'Every Roblox window on this PC is closed, including ones this app did not open. Progress that is not saved in the game is lost.': 'หน้าต่าง Roblox ทุกบานในเครื่องนี้จะถูกปิด รวมถึงที่โปรแกรมไม่ได้เปิด ความคืบหน้าในเกมที่ยังไม่บันทึกจะหาย',
    'Roblox is open already, so Multi-Instance is not active yet. Close all Roblox windows': 'Roblox เปิดอยู่ก่อนแล้ว โหมดหลายหน้าต่างจึงยังไม่ทำงาน ให้ปิด Roblox ทุกหน้าต่าง',
    'Roblox is still open. Close it from the icon next to the clock, or restart the PC': 'Roblox ยังเปิดอยู่ ปิดจากไอคอนข้างนาฬิกา หรือรีสตาร์ทเครื่อง',
    'Roblox is already open without the Multi-Instance lock. Close all Roblox windows, or turn Multi-Instance off': 'Roblox เปิดอยู่โดยที่ยังไม่ได้ยึดตัวล็อกหลายหน้าต่าง ให้ปิด Roblox ทุกหน้าต่าง หรือปิดโหมดหลายหน้าต่าง',
    'Stopped: close Roblox first': 'หยุด: ปิด Roblox ก่อน', 'Closed all Roblox windows for Multi-Instance': 'ปิดหน้าต่าง Roblox ทั้งหมดเพื่อใช้โหมดหลายหน้าต่าง',
    'Keep saved logins fresh': 'ต่ออายุการเข้าสู่ระบบอัตโนมัติ',
    'Roblox replaces login cookies from time to time. While the app is open it renews each saved login every few hours, sending it only to Roblox. Accounts with Roblox data turned off are skipped': 'Roblox เปลี่ยนคุกกี้เป็นระยะ ระหว่างเปิดโปรแกรมจะต่ออายุให้ทุกบัญชีทุกๆ ไม่กี่ชั่วโมง โดยส่งให้ Roblox เท่านั้น บัญชีที่ปิดการดึงข้อมูลจาก Roblox จะถูกข้าม',
    'The saved sign-in has expired. Log in again to get a new one': 'การเข้าสู่ระบบที่บันทึกไว้หมดอายุ ล็อกอินใหม่เพื่อรับอันใหม่',
    'What’s new': 'มีอะไรใหม่', 'What this version added and fixed': 'เวอร์ชันนี้เพิ่มและแก้อะไรบ้าง', 'Got it': 'รับทราบ'
  });
  rule(/^(.+) needs to log in again \(Edit, then Log in with Roblox\)$/, function (n) { return n + ' ต้องล็อกอินใหม่ (กดแก้ไข แล้วเลือก “ล็อกอินด้วย Roblox”)'; });
  rule(/^([\d,]+) accounts need to log in again$/, function (n) { return n + ' บัญชีต้องล็อกอินใหม่'; });

  /* 0.3.2: ล็อกอินด้วยรหัสที่บันทึกไว้ */
  add({
    'With a password: a Roblox window opens for each account and fills it in. You only do the captcha or 2-step code if Roblox asks. Passwords are encrypted with Windows DPAPI. Only add accounts you own.':
      'ถ้าใส่รหัสผ่าน: จะเปิดหน้าต่าง Roblox ทีละบัญชีและกรอกให้ คุณทำแค่ captcha หรือรหัส 2 ขั้นตอนถ้า Roblox ถาม รหัสผ่านเข้ารหัสด้วย Windows DPAPI เพิ่มเฉพาะบัญชีของคุณเอง',
    'The saved username and password are filled in for you. If Roblox asks for a captcha or a 2-step code, do it in that window. It closes by itself when you are done.':
      'โปรแกรมกรอกชื่อและรหัสผ่านที่บันทึกไว้ให้แล้ว ถ้า Roblox ถาม captcha หรือรหัส 2 ขั้นตอน ให้ทำในหน้าต่างนั้น หน้าต่างจะปิดเองเมื่อเสร็จ',
    'Sign in on the Roblox window that just opened. The window closes by itself when you are done.': 'ล็อกอินในหน้าต่าง Roblox ที่เพิ่งเปิด หน้าต่างจะปิดเองเมื่อเสร็จ',
    'Signing in': 'กำลังล็อกอิน', 'Skip this account': 'ข้ามบัญชีนี้', 'Stop': 'หยุด', 'Try again': 'ลองใหม่',
    'The login was cancelled': 'ยกเลิกการล็อกอินแล้ว', 'Unlock the app first': 'ปลดล็อกโปรแกรมก่อน',
    'Sign in on the Roblox window that opened': 'ล็อกอินในหน้าต่าง Roblox ที่เปิดขึ้นมา',
    'The saved password is filled in for you': 'โปรแกรมกรอกรหัสผ่านที่บันทึกไว้ให้', 'It has to be this same account': 'ต้องเป็นบัญชีเดียวกัน',
    'No account has a password saved yet. Open Edit on an account and add it': 'ยังไม่มีบัญชีไหนบันทึกรหัสผ่าน กดแก้ไขบัญชีแล้วใส่รหัสผ่าน'
  });
  rule(/^Account (\d+) of (\d+)$/, function (a, b) { return 'บัญชีที่ ' + a + ' จาก ' + b; });
  rule(/^Signed in (\d+) of (\d+)$/, function (a, b) { return 'ล็อกอินแล้ว ' + a + ' จาก ' + b; });
  rule(/^Skipped accounts sign in the first time you launch them$/, function () { return 'บัญชีที่ข้ามจะล็อกอินตอนเปิดเกมครั้งแรก'; });
  rule(/^Signed in as (.+)\. The saved sign-in was updated$/, function (x) { return 'ล็อกอินเป็น ' + x + ' อัปเดตการเข้าสู่ระบบแล้ว'; });
  rule(/^(.+) has no password saved\. Open Edit and add it, or use "Log in with Roblox"$/, function (x) { return x + ' ไม่ได้บันทึกรหัสผ่าน กดแก้ไขแล้วใส่รหัสผ่าน หรือใช้ "ล็อกอินด้วย Roblox"'; });
  rule(/^(.+) has no password saved, so it cannot be opened again$/, function (x) { return x + ' ไม่ได้บันทึกรหัสผ่าน จึงเปิดซ้ำไม่ได้'; });

  /* 0.4.0: เฝ้าจอค้าง / RAM เกิน */
  add({
    'Window watch': 'เฝ้าหน้าต่าง Roblox', 'Not responding': 'ไม่ตอบสนอง',
    'Restart a frozen window': 'รีสตาร์ทจอที่ค้าง',
    'When Windows reports a Roblox window as not responding, close it and open the same map again. An in-game “Disconnected” box does not count':
      'เมื่อ Windows แจ้งว่าหน้าต่าง Roblox ไม่ตอบสนอง จะปิดแล้วเปิดเข้าแมพเดิม กล่อง “Disconnected” ในเกมไม่นับ',
    'Frozen for': 'ค้างนาน', 'How long it must stay frozen first': 'ต้องค้างต่อเนื่องนานเท่านี้ก่อน',
    'Restart a window that uses too much RAM': 'รีสตาร์ทจอที่ใช้ RAM เกิน',
    'Close and open it again after it stays over the limit for a minute. At most 3 restarts per account in an hour': 'ปิดแล้วเปิดใหม่เมื่อเกินเพดานต่อเนื่อง 1 นาที ไม่เกิน 3 ครั้งต่อบัญชีในหนึ่งชั่วโมง',
    'RAM limit per window': 'เพดาน RAM ต่อจอ', 'Compare with the RAM column of the client list. Set it well above what a normal window uses': 'เทียบกับคอลัมน์ RAM ในรายการหน้าต่าง ตั้งให้สูงกว่าที่จอปกติใช้พอสมควร',
    'Restarting a frozen window': 'กำลังรีสตาร์ทจอที่ค้าง', 'Window restarted': 'รีสตาร์ทหน้าต่างแล้ว',
    'A window is not responding but it is not linked to an account. Pick the account on the Multi-Instance page': 'มีจอค้าง แต่ยังไม่รู้ว่าเป็นบัญชีไหน เลือกบัญชีในหน้า Multi-Instance',
    'A window is over the RAM limit but it is not linked to an account. Pick the account on the Multi-Instance page': 'มีจอใช้ RAM เกิน แต่ยังไม่รู้ว่าเป็นบัญชีไหน เลือกบัญชีในหน้า Multi-Instance',
    'A window is not responding but the app cannot open it again (no password or map). It was left open': 'จอค้าง แต่โปรแกรมเปิดกลับไม่ได้ (ไม่มีรหัสผ่านหรือแมพ) จึงไม่ปิด',
    'A window is over the RAM limit but the app cannot open it again (no password or map). It was left open': 'จอใช้ RAM เกิน แต่โปรแกรมเปิดกลับไม่ได้ (ไม่มีรหัสผ่านหรือแมพ) จึงไม่ปิด',
    'The window was left open: Multi-Instance does not hold its lock, so it could not be opened again': 'ไม่ได้ปิดจอ: โหมดหลายหน้าต่างยังไม่ได้ยึดตัวล็อก ถ้าปิดจะเปิดกลับไม่ได้',
    'Auto restart stopped: already restarted 3 times in an hour. The window was left open': 'หยุดรีสตาร์ทอัตโนมัติ: รีสตาร์ทครบ 3 ครั้งในหนึ่งชั่วโมงแล้ว จึงเปิดจอค้างไว้'
  });
  rule(/^Restarting a window over the RAM limit \((.+)\)$/, function (m) { return 'กำลังรีสตาร์ทจอที่ใช้ RAM เกิน (' + m + ')'; });
  rule(/^Auto restart stopped: (.+)$/, function (w) { return 'หยุดรีสตาร์ทอัตโนมัติ: ' + w; });

  /* กฎกว้างๆ ต้องอยู่ท้ายสุด เพื่อให้กฎเฉพาะทางข้างบนจับก่อน */
  uiRule(/^Edit (.+)$/, function (x) { return 'แก้ไข ' + x; });
  uiRule(/^Launch (.+)$/, function (x) { return 'เปิดเกม ' + x; });
  uiRule(/^Pin (.+)$/, function (x) { return 'ปักหมุด ' + x; });
  uiRule(/^Select (.+)$/, function (x) { return 'เลือก ' + x; });
  uiRule(/^Show password for (.+)$/, function (x) { return 'แสดงรหัสผ่านของ ' + x; });
  uiRule(/^Saved (.+)$/, function (x) { return 'บันทึก ' + x + ' แล้ว'; });
  uiRule(/^Added (.+)$/, function (x) { return 'เพิ่ม ' + x + ' แล้ว'; });
  uiRule(/^Deleted (.+)$/, function (x) { return 'ลบ ' + x + ' แล้ว'; });
  uiRule(/^Closed (.+)$/, function (x) { return 'ปิด ' + x + ' แล้ว'; });
})();
