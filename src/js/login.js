/* ล็อกอินด้วยหน้าเว็บ Roblox + ตรวจ cookie (วันที่ 4)
   - กดปุ่ม → โปรแกรมเปิดหน้าต่างล็อกอินของ Roblox จริง ผู้ใช้พิมพ์ชื่อ/รหัสผ่าน/รหัส 2 ขั้นตอนเอง
   - โปรแกรมไม่เห็นรหัสผ่าน ได้กลับมาแค่ "ชื่อบัญชี" กับ cookie ที่เข้ารหัสแล้ว (ฝั่ง Rust เข้ารหัสด้วย DPAPI)
   - ใช้ได้ 2 แบบ: เพิ่มบัญชีใหม่ (แท็บ "Roblox login" ในหน้าต่าง Add) หรือต่ออายุ cookie ของบัญชีที่มีอยู่ (ในหน้าต่าง Edit)
   - ปุ่ม Check cookie: ถาม Roblox ว่า cookie ที่บันทึกไว้ยังใช้ได้ไหม โดยไม่เปิดเกม */
(function () {
  var esc = ACM.esc, ic = ACM.ic, D = ACM.data, A = ACM.actions, DLG = ACM.dialogs;
  var Lg = (ACM.login = {});

  Lg.POLL = 1500;               // ms ระหว่างการถามผลล็อกอิน
  Lg.TIMEOUT = 10 * 60 * 1000;  // รอผู้ใช้ล็อกอินได้นานสุด
  var timer = null, errors = 0;

  function dlg() { return ACM.S && ACM.S.ui.dlg; }
  Lg.state = function () { return ACM.S.ui.login || null; };
  Lg.active = function () { return !!Lg.state(); };

  function clear() {
    clearTimeout(timer); timer = null; errors = 0;
    ACM.S.ui.login = null;
  }

  // ปิดหน้าต่างล็อกอิน + เลิกถาม (ถูกเรียกเมื่อปิดหน้าต่างของแอป/กดยกเลิก)
  Lg.stop = function () {
    var had = Lg.active();
    clear();
    if (had) { ACM.api.loginCancel().catch(function () { /* ignore */ }); }
    return had;
  };

  Lg.start = function (o) {
    var d = dlg();
    if (!d) return;
    if (Lg.active()) return ACM.toast('The Roblox login window is already open');
    if (!ACM.isTauri) return DLG.fail(d, 'Signing in with Roblox works in the desktop app only');
    var me = { mode: o.mode, id: o.id || '', state: 'opening', since: Date.now() };
    ACM.S.ui.login = me;
    d.error = '';
    ACM.render();
    ACM.api.loginStart().then(function () {
      if (ACM.S.ui.login !== me) { ACM.api.loginCancel().catch(function () { /* ignore */ }); return; }
      me.state = 'waiting';
      ACM.render();
      schedule(me);
    }, function (e) {
      if (ACM.S.ui.login !== me) return;
      clear();
      var dd = dlg();
      if (dd) DLG.fail(dd, ACM.errText(e)); else ACM.render();
    });
  };

  function schedule(me) {
    timer = setTimeout(function () { poll(me); }, Lg.POLL);
  }

  function poll(me) {
    if (ACM.S.ui.login !== me) return;
    if (Date.now() - me.since > Lg.TIMEOUT) {
      Lg.stop();
      var dd = dlg();
      return dd ? DLG.fail(dd, 'The login took too long and was cancelled. Try again') : ACM.render();
    }
    ACM.api.loginPoll().then(function (r) {
      if (ACM.S.ui.login !== me) return;
      errors = 0;
      if (!r || r.state === 'waiting') return schedule(me);
      clear();
      var d = dlg();
      if (r.state === 'closed') {
        if (d) { d.error = 'The login window was closed before you finished. Nothing was saved'; ACM.render(); } else ACM.render();
        return;
      }
      if (r.state === 'done') finish(me, r);
    }, function (e) {
      if (ACM.S.ui.login !== me) return;
      // ขัดข้องชั่วคราว (เช่นเน็ตหลุด) ลองใหม่ได้ 3 ครั้ง
      if (e && (e.code === 'network' || e.code === 'cookies') && ++errors <= 3) return schedule(me);
      Lg.stop();
      var d = dlg();
      if (d) DLG.fail(d, ACM.errText(e)); else ACM.render();
    });
  }

  function finish(me, r) {
    var d = dlg();
    try {
      if (me.mode === 'add') {
        if (!d || d.type !== 'add') { D.addFromLogin(r, {}); ACM.toast('Signed in as ' + r.name + ' and saved'); return; }
        var res = D.addFromLogin(r, d.form);
        ACM.S.ui.dlg = null;
        ACM.toast(res.created ? 'Signed in as ' + res.account.name + ' and saved the account' : 'Signed in as ' + res.account.name + '. The saved cookie was updated');
      } else {
        var a = D.applyLoginCookie(me.id, r);
        ACM.toast('Signed in as ' + a.name + '. The saved cookie was updated');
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
  function waitBox() {
    var st = Lg.state();
    return '<div class="login-wait" role="status" aria-live="polite"><i class="spin"></i><div><b>' + (st && st.state === 'opening' ? 'Opening the Roblox login window…' : 'Waiting for you to sign in…') + '</b>' +
      '<span>Sign in on the Roblox window that just opened. This app does not see your password. The window closes by itself when you are done.</span></div>' +
      '<button type="button" class="btn sm" data-act="loginCancel">Cancel</button></div>';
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
    h += '<span class="muted small">Replaces the saved cookie. It has to be this same account</span></div>';
    return h;
  };
})();
