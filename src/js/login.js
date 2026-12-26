/* ล็อกอินด้วยหน้าเว็บ Roblox + ตรวจ cookie (วันที่ 4)
   - บัญชีที่มีรหัสผ่านบันทึกไว้: โปรแกรมเปิดหน้าล็อกอินจริงแล้วกรอกให้ (ฝั่ง Rust) ผู้ใช้ทำเฉพาะ captcha / รหัส 2 ขั้นตอนถ้า Roblox ถาม
     ใช้ตอนกด Add (คิวทีละบัญชี) และตอน Launch ที่ยังไม่มีการเข้าสู่ระบบหรือหมดอายุแล้ว
   - บัญชีที่ไม่มีรหัสผ่าน: ผู้ใช้พิมพ์เองในหน้าต่างนั้น
   - ผู้ใช้ไม่ต้องยุ่งกับ cookie: โปรแกรมเก็บการเข้าสู่ระบบที่ Roblox ส่งกลับมา (เข้ารหัส DPAPI)
   - ปุ่ม Check cookie: ถาม Roblox ว่า cookie ที่บันทึกไว้ยังใช้ได้ไหม โดยไม่เปิดเกม */
(function () {
  var esc = ACM.esc, ic = ACM.ic, D = ACM.data, A = ACM.actions, DLG = ACM.dialogs;
  var Lg = (ACM.login = {});

  Lg.POLL = 1500;               // ms ระหว่างการถามผลล็อกอิน
  Lg.TIMEOUT = 10 * 60 * 1000;  // รอผู้ใช้ล็อกอินได้นานสุด
  var timer = null, errors = 0;
  var chain = Promise.resolve(); // คำสั่งเปิด/ปิดหน้าต่างต้องถึง Rust ตามลำดับ (กันปิดหน้าต่างใหม่โดยคำสั่งเก่า)

  function dlg() { return ACM.S && ACM.S.ui.dlg; }
  function noop() {}
  function serial(fn) {
    var p = chain.then(fn);
    chain = p.then(noop, noop);
    return p;
  }
  function closeWindow() { serial(function () { return ACM.api.loginCancel(); }).catch(noop); }

  Lg.state = function () { return ACM.S.ui.login || null; };
  Lg.active = function () { return !!Lg.state(); };
  Lg.canAuto = function (a) { return !!(ACM.isTauri && a && a.secret.pw); };
  Lg.needs = function (a) { return !!a && (!a.secret.cookie || !!a.expired); };

  function clear() {
    clearTimeout(timer); timer = null; errors = 0;
    ACM.S.ui.login = null;
  }
  function end(me, res) {
    if (ACM.S.ui.login !== me) return;
    clear();
    me.resolve(res);
  }

  // ปิดหน้าต่างล็อกอิน + เลิกถาม (ถูกเรียกเมื่อปิดหน้าต่างของแอป/กดยกเลิก/ล็อกโปรแกรม)
  Lg.stop = function () {
    var me = Lg.state();
    if (!me) return false;
    closeWindow();
    end(me, { state: 'cancelled', message: 'The login was cancelled' });
    return true;
  };

  // เปิดหน้าต่างล็อกอินหนึ่งครั้ง (id = กรอกรหัสของบัญชีนั้นให้ถ้ามี)
  // -> Promise ที่ resolve เสมอ: {state: 'done', name, blob, userId} หรือ {state: 'closed'|'cancelled'|'error', message}
  Lg.run = function (mode, id) {
    if (Lg.active()) return Promise.resolve({ state: 'error', message: 'The Roblox login window is already open' });
    if (ACM.lock && ACM.lock.locked) return Promise.resolve({ state: 'error', message: 'Unlock the app first' });
    var a = id ? D.byId(id) : null, fill = !!(a && a.secret.pw);
    return new Promise(function (resolve) {
      var me = { mode: mode, id: id || '', state: 'opening', since: Date.now(), autofill: false, resolve: resolve };
      ACM.S.ui.login = me;
      ACM.render();
      serial(function () { return ACM.api.loginStart(fill ? a.name : '', fill ? a.secret.pw : ''); }).then(function (filled) {
        if (ACM.S.ui.login !== me) return; // ถูกยกเลิกไปแล้ว คำสั่งปิดอยู่ในคิวต่อจากนี้
        me.state = 'waiting';
        me.autofill = filled === true;
        ACM.render();
        schedule(me);
      }, function (e) {
        end(me, { state: 'error', message: ACM.errText(e) });
      });
    });
  };

  function schedule(me) {
    timer = setTimeout(function () { poll(me); }, Lg.POLL);
  }

  function poll(me) {
    if (ACM.S.ui.login !== me) return;
    if (Date.now() - me.since > Lg.TIMEOUT) {
      closeWindow();
      return end(me, { state: 'error', message: 'The login took too long and was cancelled. Try again' });
    }
    ACM.api.loginPoll().then(function (r) {
      if (ACM.S.ui.login !== me) return;
      errors = 0;
      if (!r || r.state === 'waiting') return schedule(me);
      if (r.state === 'closed') return end(me, { state: 'closed', message: 'The login window was closed before you finished. Nothing was saved' });
      if (r.state === 'done') end(me, r);
    }, function (e) {
      if (ACM.S.ui.login !== me) return;
      // ขัดข้องชั่วคราว (เช่นเน็ตหลุด) ลองใหม่ได้ 3 ครั้ง
      if (e && (e.code === 'network' || e.code === 'cookies') && ++errors <= 3) return schedule(me);
      closeWindow();
      end(me, { state: 'error', message: ACM.errText(e) });
    });
  }

  // ล็อกอินบัญชีที่บันทึกไว้แล้วเก็บผลลงบัญชี -> {ok, state, message}
  Lg.signIn = function (id, mode) {
    return Lg.run(mode || 'auto', id).then(function (r) {
      if (r.state !== 'done') return { ok: false, state: r.state, message: r.message };
      try { D.applyLoginCookie(id, r); ACM.render(); return { ok: true, state: 'done' }; }
      catch (e) { return { ok: false, state: 'error', message: ACM.errText(e) }; }
    });
  };

  /* ---------- จากหน้าต่าง Add (แท็บ Roblox login) และหน้าต่าง Edit ---------- */
  Lg.start = function (o) {
    var d = dlg();
    if (!d) return;
    if (Lg.active()) return ACM.toast('The Roblox login window is already open');
    if (!ACM.isTauri) return DLG.fail(d, 'Signing in with Roblox works in the desktop app only');
    d.error = '';
    Lg.run(o.mode, o.id).then(function (r) {
      var dd = dlg();
      if (r.state === 'done') return finish(o, r);
      if (r.state === 'cancelled' || !dd) return ACM.render();
      DLG.fail(dd, r.message);
    });
  };

  function finish(o, r) {
    var d = dlg();
    try {
      if (o.mode === 'add') {
        if (!d || d.type !== 'add') { D.addFromLogin(r, {}); ACM.toast('Signed in as ' + r.name + ' and saved'); return; }
        var res = D.addFromLogin(r, d.form);
        ACM.S.ui.dlg = null;
        ACM.toast(res.created ? 'Signed in as ' + res.account.name + ' and saved the account' : 'Signed in as ' + res.account.name + '. The saved sign-in was updated');
      } else {
        var a = D.applyLoginCookie(o.id, r);
        ACM.toast('Signed in as ' + a.name + '. The saved sign-in was updated');
        ACM.render();
      }
    } catch (e) {
      if (d) DLG.fail(d, ACM.errText(e)); else ACM.toast(ACM.errText(e));
    }
  }

  A.loginAdd = function () {
    var d = dlg();
    if (!d || d.type !== 'add' || d.busy) return;
    if (!D.validTarget(d.form.mapTarget)) return DLG.fail(d, 'Map target must be a Place ID (digits) or an https://…roblox.com link');
    Lg.start({ mode: 'add' });
  };
  A.loginEdit = function () {
    var d = dlg();
    if (!d || d.type !== 'edit' || d.busy) return;
    Lg.start({ mode: 'edit', id: d.id });
  };
  A.loginCancel = function () { Lg.stop(); ACM.render(); };

  /* ---------- คิวล็อกอินหลังกด Add: ทีละบัญชี ---------- */
  Lg.queue = function (ids) {
    if (!ACM.isTauri || Lg.active()) return false;
    var todo = (ids || []).filter(function (id) { var a = D.byId(id); return Lg.canAuto(a) && Lg.needs(a); });
    if (!todo.length) return false;
    DLG.open('signin', { ids: todo, at: 0, ok: 0, skipped: 0, paused: false }, null);
    step(dlg());
    return true;
  };

  function step(d) {
    if (dlg() !== d) return;
    while (d.at < d.ids.length && !Lg.needs(D.byId(d.ids[d.at]))) d.at += 1;
    if (d.at >= d.ids.length) {
      ACM.S.ui.dlg = null;
      ACM.toast('Signed in ' + d.ok + ' of ' + d.ids.length + (d.skipped ? '. Skipped accounts sign in the first time you launch them' : ''));
      ACM.render();
      return;
    }
    d.paused = false; d.skipping = false; d.error = '';
    Lg.signIn(d.ids[d.at], 'queue').then(function (r) {
      if (dlg() !== d) return;
      if (r.ok) { d.ok += 1; d.at += 1; return step(d); }
      if (d.skipping) { d.skipped += 1; d.at += 1; return step(d); }
      d.paused = true; d.error = r.message; ACM.render(); // รอผู้ใช้เลือก: ลองใหม่ / ข้าม / หยุด
    });
  }

  A.signinRetry = function () { var d = dlg(); if (d && d.type === 'signin' && d.paused) step(d); };
  A.signinSkip = function () {
    var d = dlg();
    if (!d || d.type !== 'signin') return;
    if (d.paused) { d.skipped += 1; d.at += 1; return step(d); }
    d.skipping = true;
    Lg.stop();
  };

  DLG.types.signin = function (d) {
    var a = D.byId(d.ids[d.at]);
    var h = '<div class="modal-body"><p style="margin:0 0 4px"><b>' + esc(a ? a.name : '') + '</b></p>' +
      '<p class="muted small" style="margin:0 0 12px">Account ' + Math.min(d.at + 1, d.ids.length) + ' of ' + d.ids.length + '</p>' +
      (d.paused ? '' : waitBox(true)) + DLG.errBox(d) + '</div>';
    var foot = '<button type="button" class="btn" data-act="closeDlg">Stop</button>' +
      '<button type="button" class="btn" data-act="signinSkip">Skip this account</button>' +
      (d.paused ? '<button type="button" class="btn primary" data-act="signinRetry">Try again</button>' : '');
    return DLG.modal('Signing in', h, foot);
  };

  /* ---------- ตรวจ cookie ที่บันทึกไว้ ---------- */
  A.checkCookie = function () {
    var d = dlg();
    if (!d || d.type !== 'edit' || d.busy) return;
    var a = D.byId(d.id);
    if (!a || !a.secret.cookie) return DLG.fail(d, 'No cookie is saved for this account');
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.verifyCookie(a.secret.cookie).then(function (r) {
      d.busy = false;
      var same = D.key(r.name) === D.key(a.name);
      a.expired = false;
      if (typeof r.userId === 'number' && r.userId > 0) a.robloxId = r.userId;
      ACM.save();
      ACM.log('Account', a.name, 'Cookie checked: works' + (same ? '' : ' (but belongs to ' + r.name + ')'));
      if (same) ACM.toast('The cookie works · signed in as ' + r.name);
      else d.error = 'This cookie works, but it belongs to ' + r.name + ', not ' + a.name + '. Use "Log in with Roblox" to replace it';
      ACM.render();
    }, function (e) {
      d.busy = false;
      if (e && e.code === 'cookie_invalid') { a.expired = true; ACM.save(); ACM.log('Account', a.name, 'Cookie checked: expired'); }
      d.error = ACM.errText(e);
      ACM.render();
    });
  };

  /* ---------- ส่วนแสดงผลที่ dialogs.js เรียกใช้ ---------- */
  function waitBox(noCancel) {
    var st = Lg.state();
    var opening = st && st.state === 'opening';
    return '<div class="login-wait" role="status" aria-live="polite"><i class="spin"></i><div><b>' + (opening ? 'Opening the Roblox login window…' : 'Waiting for you to sign in…') + '</b>' +
      '<span>' + (st && st.autofill
        ? 'The saved username and password are filled in for you. If Roblox asks for a captcha or a 2-step code, do it in that window. It closes by itself when you are done.'
        : 'Sign in on the Roblox window that just opened. The window closes by itself when you are done.') + '</span></div>' +
      (noCancel ? '' : '<button type="button" class="btn sm" data-act="loginCancel">Cancel</button>') + '</div>';
  }

  // แท็บ "Roblox login" ในหน้าต่างเพิ่มบัญชี
  Lg.addTab = function () {
    var h = '<div class="login-box">' + ic('shield', 26, '#60a5fa') + '<div><b>Sign in on the real Roblox page</b>' +
      '<p>A Roblox window opens. Type your username, password and any 2-step code there, like you do in a browser. This app never sees your password. It only keeps the sign-in (cookie) that Roblox gives back, encrypted on this PC with Windows DPAPI.</p>' +
      '<p class="muted small" style="margin:6px 0 0">Sign-in with Google or Apple does not work in this window. Use your Roblox username and password, or paste a cookie on the Cookie tab. Only add accounts you own.</p></div></div>';
    if (Lg.active()) h += waitBox();
    else h += '<div style="margin-top:12px"><button type="button" class="btn primary" data-act="loginAdd">' + ic('user', 16) + 'Open Roblox login</button></div>';
    return h;
  };

  // ส่วนใต้ช่อง Credentials ของหน้าต่างแก้ไขบัญชี
  Lg.editBlock = function (a) {
    var st = Lg.state(), mine = st && st.mode === 'edit' && st.id === a.id;
    if (mine) return '<div style="margin-top:12px">' + waitBox() + '</div>';
    var h = '<div class="cred-acts"><button type="button" class="btn sm" data-act="loginEdit">' + ic('user', 15) + 'Log in with Roblox</button>';
    if (a.secret.cookie) h += '<button type="button" class="btn sm" data-act="checkCookie">' + ic('check', 15) + 'Check cookie</button>';
    h += '<span class="muted small">' + (a.secret.pw ? 'The saved password is filled in for you' : 'It has to be this same account') + '</span></div>';
    return h;
  };
})();
