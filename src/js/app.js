/* เปลือกโปรแกรม: title bar, เมนูซ้าย, ส่วนหัวหน้า, toast, action พื้นฐาน, event delegation, เริ่มโปรแกรม
   (action ของแต่ละหน้าอยู่ในไฟล์ของหน้านั้น / dialogs.js) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, A = ACM.actions;

  // รายการเมนู ลำดับ และการซ่อน อยู่ใน js/prefs.js (ปรับได้ในหน้า Settings > Appearance)
  // หน้าที่ไม่มีในเมนูซ้าย แต่ให้ไฮไลต์เมนูของหน้าแม่ (Account Profile เปิดจากหน้า Accounts)
  var NAV_PARENT = { profile: 'accounts' };

  /* ------------------------------------------------------------------ render */
  function shell(S) {
    var page = ACM.pages[S.page] || ACM.pages.dashboard;
    var locked = ACM.lock.locked;

    var h = '<div class="titlebar" data-tauri-drag-region>' +
      '<div class="brand"><div class="logo">' + ic('users', 14) + '</div><span class="name" data-i18n="off">Skibidi Super X Account Manager</span></div>' +
      '<div class="drag" data-tauri-drag-region>' + (ACM.isTauri ? '' : '<span class="chip-preview">Browser preview · credentials are not encrypted</span>') + '</div>' +
      '<div class="winbtns"><button type="button" aria-label="Minimise" data-act="winMin">' + ic('minus', 14) + '</button>' +
      '<button type="button" aria-label="Maximise" data-act="winMax">' + ic('square', 13) + '</button>' +
      '<button type="button" class="close" aria-label="Close" data-act="winClose">' + ic('close', 14) + '</button></div></div>';

    if (locked) return h + ACM.lock.screen();   // ล็อกอยู่: ไม่วาดเนื้อหาของโปรแกรมเลย เห็นแค่หน้าใส่ PIN

    var mini = S.store.settings.sideStyle === 'Icons';
    h += '<div class="shell"><nav class="side' + (mini ? ' icons' : '') + '" aria-label="Main menu"><div class="nav">';
    var navOn = NAV_PARENT[S.page] || S.page;
    ACM.prefs.nav().forEach(function (n) {
      h += '<button type="button" class="' + (navOn === n[0] ? 'on' : '') + '"' + (navOn === n[0] ? ' aria-current="page"' : '') + (mini ? ' title="' + esc(n[1]) + '" aria-label="' + esc(n[1]) + '"' : '') +
        ' data-act="nav" data-arg="' + n[0] + '">' + ic(n[2], 20) + '<span class="lbl">' + n[1] + '</span></button>';
    });
    var ver = esc((S.info && S.info.version) || ACM.VERSION);
    h += '</div><div class="side-foot">' + (mini ? '<div class="verbox mini">v' + ver + '</div>' : '<div class="verbox"><b>v' + ver + '</b><span>' + ic('check', 14) + 'Stable Release</span></div>') + ACM.updater.sideBadge(mini) + '</div></nav>';

    h += '<main class="main" id="main">';
    h += '<div class="page-head"><div><div class="title-row"><h1>' + page.title + '</h1>' + (page.badge ? page.badge() : '') + '</div><div class="sub">' + page.sub + '</div></div>' +
      '<div class="tools"><button type="button" class="icon-btn" aria-label="Notifications" data-act="notify">' + ic('bell', 24) + (ACM.auto.unread() ? '<span class="count">' + Math.min(ACM.auto.unread(), 99) + '</span>' : '') + '</button>' +
      (ACM.lock.enabled() ? '<button type="button" class="icon-btn" aria-label="Lock now" title="Lock now" data-act="lockNow">' + ic('lock', 24) + '</button>' : '') +
      '<span class="vsep"></span><button type="button" class="icon-btn" aria-label="Switch theme" title="Switch theme" data-act="toggleTheme">' + ic(ACM.theme.resolve() === 'dark' ? 'moon' : 'sun', 24) + '</button></div></div>';
    h += ACM.launch.bar(S) + page.render(S) + '</main></div>';

    if (S.toast) h += '<div class="toast" role="status">' + ic('check', 18) + '<span>' + esc(S.toast) + '</span></div>';
    h += ACM.dialogs.render(S);
    return h;
  }

  var appEl = null;
  ACM.render = function () {
    var S = ACM.S;
    if (!S) return;
    // ล็อกอยู่และหน้าใส่ PIN วาดไว้แล้ว: ไม่วาดซ้ำ (กันตัวเลขที่พิมพ์ค้างอยู่หาย เวลามีงานเบื้องหลังสั่งวาด)
    if (ACM.lock.locked && !ACM.lock._force && document.getElementById('lockpin')) return;
    ACM.theme.apply();
    ACM.prefs.apply();   // สีหลัก / ความหนาแน่น / ขนาดตัวอักษร
    document.body.classList.toggle('mask-names', !!S.store.settings.secMaskNames);   // วันที่ 10: เบลอชื่อบัญชีบนหน้าจอ (เอาเมาส์ชี้เพื่อดู)
    appEl = appEl || document.getElementById('app');
    var oldMain = document.getElementById('main');
    var scrollTop = oldMain ? oldMain.scrollTop : 0;
    var oldBody = document.querySelector('.modal-body.scroll');
    var bodyTop = oldBody ? oldBody.scrollTop : 0;
    var ae = document.activeElement;
    var fid = ae && ae.id ? ae.id : null;
    var ss = fid && ae.selectionStart != null ? ae.selectionStart : null;
    var se = fid && ae.selectionEnd != null ? ae.selectionEnd : null;
    var pageKeep = ACM._pageBefore === S.page;
    ACM._pageBefore = S.page;

    appEl.innerHTML = shell(S);

    var newMain = document.getElementById('main');
    if (newMain) newMain.scrollTop = ACM._resetScroll || !pageKeep ? 0 : scrollTop;
    ACM._resetScroll = false;
    ACM.i18n.apply(appEl);
    ACM.lock.afterRender();
    var newBody = document.querySelector('.modal-body.scroll');
    if (newBody) newBody.scrollTop = bodyTop;

    if (ACM._focusId) { fid = ACM._focusId; ss = se = null; ACM._focusId = null; }
    if (fid) {
      var el = document.getElementById(fid);
      if (el) {
        el.focus();
        if (ss != null && el.setSelectionRange) { try { el.setSelectionRange(ss, se); } catch (e) { /* ignore */ } }
      }
    }
  };

  /* ------------------------------------------------------------------ actions พื้นฐาน */
  A.nav = function (p) {
    // เข้า Settings จากหน้าอื่น เริ่มที่แท็บ General เสมอ (ลิงก์ต่างๆ ในโปรแกรมชี้ไปที่นั่น)
    if (p === 'settings' && ACM.S.page !== 'settings') ACM.S.ui.setTab = 'general';
    ACM.S.ui.keyCapture = ''; ACM.S.ui.keyErr = '';
    ACM.S.page = p; ACM.S.store.ui.lastPage = p; ACM._resetScroll = true;
    if (ACM.hideRevealed) ACM.hideRevealed();
    ACM.save(); ACM.render();
  };
  A.winMin = function () { ACM.win.minimize(); };
  A.winMax = function () { ACM.win.toggleMax(); };
  // A.winClose อยู่ใน sys.js (ปิดจริง หรือซ่อนลงถาดระบบ หลังบันทึกข้อมูลที่ค้างให้เสร็จ)

  // ตั้งค่า: บันทึกลงไฟล์ทันที (หน่วงเล็กน้อย)
  A.flip = function (key) { ACM.set(key, !ACM.S.store.settings[key]); };
  A.set = function (arg) {
    var i = arg.indexOf('|');
    ACM.set(arg.slice(0, i), arg.slice(i + 1));
  };
  A.step = function (arg) {
    var p = arg.split('|'), cur = Number(ACM.S.store.settings[p[0]]) || 0;
    ACM.set(p[0], Math.max(Number(p[2]), Math.min(Number(p[3]), cur + Number(p[1]))));
  };

  /* ------------------------------------------------------------------ event delegation */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT' || el.disabled) return;
    if (ACM.lock.locked && !el.closest('.lockwrap') && !el.closest('.titlebar')) return;
    var fn = ACM.actions[el.getAttribute('data-act')];
    if (fn) fn(el.getAttribute('data-arg'), el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target.closest('[data-change]');
    if (!el) return;
    var fn = ACM.changes[el.getAttribute('data-change')];
    if (fn) fn(el.getAttribute('data-arg'), el, e);
  });
  document.addEventListener('input', function (e) {
    var el = e.target.closest('[data-input]');
    if (!el) return;
    var fn = ACM.inputs[el.getAttribute('data-input')];
    if (fn) fn(el.value, el, e, el.getAttribute('data-arg'));
  });

  /* ------------------------------------------------------------------ เริ่มโปรแกรม */
  function boot() {
    Promise.all([ACM.api.loadStore(), ACM.api.appInfo()]).then(function (r) {
      ACM.init(r[0], r[1]);
      return ACM.lock.boot().then(function () { return r; });
    }).then(function (r) {
      ACM.render();
      ACM.lock.start();    // ล็อกเมื่อไม่ได้ใช้ตามเวลาที่ตั้ง
      ACM.sys.boot();      // เริ่มพร้อม Windows / ถาดระบบ
      if (ACM.S.ui.lockLost) { ACM.S.ui.lockLost = false; ACM.toast('The PIN file was not found, so Program lock was turned off'); }
      ACM.security.boot();  // ประวัติความปลอดภัย + แจ้งเตือนครั้งแรก (หน่วงไว้ ไม่เด้งทันทีที่เปิด)
      ACM.tools.boot();     // บันทึกการเปลี่ยนสถานะบัญชี (หน้า Multi Tools)
      ACM.auto.boot();      // งานตามเวลา (Automation)
      ACM.rbx.pushConfig(); // ส่งสวิตช์/เพดานต่อนาทีของข้อมูล Roblox ให้ฝั่ง Rust ก่อนมีการเรียกใดๆ
      ACM.clients.start(); // ดู Roblox client ที่เปิดอยู่ (เฉพาะในโปรแกรมจริง)
      ACM.backup.start();  // สำรองอัตโนมัติ (ถ้าเปิดไว้)
      ACM.updater.start(); // ตรวจอัปเดตอัตโนมัติ (ถ้าเปิดไว้)
      // Multi-Instance ถูกเปิดไว้จากครั้งก่อน -> ขอ lock อีกครั้ง (ล้มเหลวก็ปิดสวิตช์ ไม่ให้ค่าโกหก)
      if (ACM.S.store.settings.multiInstance) {
        ACM.api.setMultiInstance(true).catch(function (e) {
          ACM.S.store.settings.multiInstance = false;
          ACM.save();
          ACM.toast('Multi-Instance was switched off: ' + ACM.errText(e));
        });
      }
    }).catch(function (err) {
      // โหลดข้อมูลไม่สำเร็จ: เปิดด้วยค่าเริ่มต้น แต่ "ไม่บันทึกทับ" ไฟล์เดิม
      ACM.init(null, {}, true);
      ACM.render();
      ACM.toast('Could not read saved data, nothing will be overwritten: ' + ACM.errText(err));
    });
  }
  boot();
})();
