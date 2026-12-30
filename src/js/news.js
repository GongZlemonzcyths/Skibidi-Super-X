/* "มีอะไรใหม่": บอกว่าเวอร์ชันนี้เพิ่ม/แก้อะไร — เด้งครั้งเดียวหลังอัปเดต และเปิดดูได้จาก Settings > About
   ออกเวอร์ชันใหม่: เพิ่มบล็อกไว้บนสุดของ N.LOG (เลขเดียวกับ ACM.VERSION) */
(function () {
  var esc = ACM.esc, A = ACM.actions, DLG = ACM.dialogs;
  var N = (ACM.news = {});
  var FIRST = '0.3.0';   // รุ่นแรกที่ปล่อยให้ใช้: คนที่อัปเดตจากรุ่นนี้ยังไม่มีค่า seenVersion

  // ข้อความเป็นคู่ [อังกฤษ, ไทย] · kind: fix = แก้บัค, add = เพิ่มใหม่, note = สิ่งที่ต้องทำ
  N.LOG = [
    { v: '0.4.0', date: '27/12/2569', items: [
      ['add', 'Restart a frozen window (Multi-Instance page, off by default): when Windows says a Roblox window is not responding, the app closes it and opens the same map again.',
        'รีสตาร์ทจอที่ค้าง (หน้า Multi-Instance ปิดไว้ก่อน): เมื่อ Windows แจ้งว่าจอ Roblox ไม่ตอบสนอง โปรแกรมจะปิดแล้วเปิดเข้าแมพเดิม'],
      ['add', 'Restart a window that uses too much RAM (off by default): set a limit per window. A window that stays over it for a minute is restarted.',
        'รีสตาร์ทจอที่ใช้ RAM เกิน (ปิดไว้ก่อน): ตั้งเพดานต่อจอได้ จอที่เกินต่อเนื่อง 1 นาทีจะถูกเปิดใหม่']
    ] },
    { v: '0.3.2', date: '26/12/2569', items: [
      ['add', 'Name and password are enough: after Add, a Roblox window opens for each account with both filled in. You only do the captcha or 2-step code if Roblox asks.',
        'ใช้แค่ชื่อกับรหัสผ่าน: กด Add แล้วหน้าต่าง Roblox จะเปิดทีละบัญชีและกรอกให้ คุณทำแค่ captcha หรือรหัส 2 ขั้นตอนถ้า Roblox ถาม'],
      ['add', 'Launch signs in by itself when an account has a password but no sign-in yet, or the sign-in has expired.',
        'กด Launch แล้วล็อกอินให้เอง ถ้าบัญชีมีรหัสผ่านแต่ยังไม่เคยเข้าสู่ระบบ หรือการเข้าสู่ระบบหมดอายุ']
    ] },
    { v: '0.3.1', date: '25/12/2569', items: [
      ['fix', 'Several Roblox windows: the app now takes Roblox’s single-window lock the correct way. Close every Roblox window, turn Multi-Instance on, then launch. Roblox may still block this.',
        'เปิดหลายจอ: เปลี่ยนวิธีล็อกให้ถูกตัวกับที่ Roblox ใช้ ให้ปิด Roblox ทุกหน้าต่างก่อน เปิด Multi-Instance แล้วค่อยเปิดเกม (Roblox อาจยังบล็อกได้)'],
      ['fix', 'Saved logins expiring too soon: Roblox replaces the login cookie from time to time, and the app now saves the new one.',
        'คุกกี้หมดอายุเร็ว: Roblox เปลี่ยนคุกกี้ให้เป็นระยะ ตอนนี้โปรแกรมเก็บตัวใหม่แทนตัวเก่าแล้ว'],
      ['add', 'Keep saved logins fresh (Settings, on by default): while the app is open it renews each saved login every few hours. Turn it off if you prefer.',
        'ต่ออายุการเข้าสู่ระบบอัตโนมัติ (หน้าตั้งค่า เปิดไว้ให้): ระหว่างเปิดโปรแกรมจะต่ออายุให้ทุกบัญชีทุกๆ ไม่กี่ชั่วโมง ปิดได้ถ้าไม่ต้องการ'],
      ['add', 'This What’s new window appears after an update. Open it again from Settings, About.',
        'หน้าต่าง “มีอะไรใหม่” นี้จะแสดงหลังอัปเดต เปิดดูอีกครั้งได้ที่ ตั้งค่า แท็บเกี่ยวกับ'],
      ['note', 'An account that already expired needs one new login: Edit it, then Log in with Roblox. A cookie copied from your browser can stop working sooner, because the browser replaces it too.',
        'บัญชีที่หมดอายุไปแล้วต้องล็อกอินใหม่หนึ่งครั้ง: กดแก้ไข แล้วเลือก “ล็อกอินด้วย Roblox” ส่วนคุกกี้ที่คัดลอกจากเบราว์เซอร์อาจหมดเร็วกว่า เพราะเบราว์เซอร์ก็เปลี่ยนค่านั้นด้วย']
    ] },
    { v: '0.3.0', date: '25/12/2569', items: [
      ['add', 'First release as Skibidi Super X Account Manager: accounts, groups, favorite maps, rejoin, backups, security, automation and in-app updates.',
        'รุ่นแรกในชื่อ Skibidi Super X Account Manager: บัญชี กลุ่ม แมพโปรด Rejoin สำรองข้อมูล ความปลอดภัย งานอัตโนมัติ และอัปเดตในโปรแกรม']
    ] }
  ];

  // [อังกฤษ, ไทย, สีป้าย] (แยกจากพจนานุกรมกลาง คำสั้นๆ อย่าง New จะได้ไม่ไปแปลชื่อกลุ่ม/แท็กของผู้ใช้)
  var TAG = { fix: ['Fixed', 'แก้แล้ว', 'Expired'], add: ['New', 'ใหม่', 'Running'], note: ['To do', 'ต้องทำ', 'Saved'] };

  function num(v) { return String(v || '').split('.').map(function (x) { return parseInt(x, 10) || 0; }); }
  N.newer = function (a, b) {   // a ใหม่กว่า b หรือไม่
    var x = num(a), y = num(b);
    for (var i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  };

  // บล็อกที่จะแสดง: ทุกรุ่นที่ใหม่กว่า "from" ถ้าไม่มี (เปิดดูเอง) = ทั้งหมด
  function blocks(from) {
    var list = from ? N.LOG.filter(function (b) { return N.newer(b.v, from); }) : N.LOG;
    return list.length ? list : N.LOG.slice(0, 1);
  }

  DLG.types.news = function (d) {
    var th = ACM.i18n.isThai();
    var h = '<div class="modal-body scroll" data-i18n="off">';
    blocks(d.from).forEach(function (b) {
      h += '<div class="news-ver"><b>v' + esc(b.v) + '</b><span class="muted">' + esc(b.date) + '</span></div><ul class="news-list">';
      b.items.forEach(function (it) {
        h += '<li><span class="pill ' + TAG[it[0]][2] + '">' + TAG[it[0]][th ? 1 : 0] + '</span><span>' + esc(th ? it[2] : it[1]) + '</span></li>';
      });
      h += '</ul>';
    });
    return DLG.modal(d.title, h + '</div>', '<button type="button" class="btn primary" data-act="closeDlg">Got it</button>', true);
  };

  N.open = function (from) { DLG.open('news', { title: 'What’s new', from: from || '' }, null); };
  A.openNews = function () { N.open(''); };

  // ตอนเปิดโปรแกรม: รุ่นเปลี่ยนจากที่เคยเห็น -> แสดง (ติดตั้งครั้งแรกไม่ต้อง)
  N.boot = function () {
    var S = ACM.S, ui = S.store.ui, seen = ui.seenVersion;
    if (S.noSave || seen === ACM.VERSION) return;
    var used = S.store.accounts.length > 0 || S.store.logs.length > 0;   // เคยใช้งานมาก่อน = อัปเดต ไม่ใช่ติดตั้งใหม่
    var from = seen || (used ? FIRST : '');
    // รุ่นที่ไม่มีรายการใหม่ในหน้านี้ = ไม่ต้องเด้ง (ไม่งั้นจะโชว์รายการของรุ่นก่อนซ้ำ)
    var fresh = from && N.newer(ACM.VERSION, from) && N.LOG.some(function (b) { return N.newer(b.v, from); });
    if (!fresh) { ui.seenVersion = ACM.VERSION; ACM.save(); return; }
    N.pending = from;
    N.show();
  };
  // ล็อกด้วย PIN อยู่ หรือมีหน้าต่างอื่นเปิดค้าง -> รอก่อน
  N.show = function () {
    if (!N.pending) return;
    if (ACM.lock.locked || ACM.S.ui.dlg) return void setTimeout(N.show, N.RETRY_MS);
    var from = N.pending;
    N.pending = '';
    ACM.S.store.ui.seenVersion = ACM.VERSION;
    ACM.save();
    N.open(from);
  };
  N.RETRY_MS = 1000;
})();
