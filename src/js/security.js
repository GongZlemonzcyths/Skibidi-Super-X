/* ศูนย์ความปลอดภัย (วันที่ 10) — ตรรกะ: สถานะ/คะแนน, ตรวจรหัสซ้ำ-อ่อนในเครื่อง, ตรวจ session ทีละบัญชี,
   โน้ตเหตุน่าสงสัย, โน้ตกู้บัญชีแบบเข้ารหัส, แจ้งเตือน, การซ่อนข้อมูลสำคัญ
   หลักการ: ทุกอย่างคำนวณในเครื่อง · ไม่เก็บ/ไม่ส่งรหัสผ่านหรือ cookie ที่ไหน · ข้อความใน log ไม่มีตัวรหัส/โน้ตกู้บัญชี
   ติ๊ก 2-step/อีเมล/เบอร์ เป็นของผู้ใช้เอง (โปรแกรมไม่อ่านค่าเหล่านี้จาก Roblox) */
(function () {
  var D = ACM.data, A = ACM.actions;
  var X = (ACM.security = { GAP: 1500, DAY: 86400000, BOOT_DELAY: 5000, NOTIFY_EVERY: 86400000 });
  var WEIGHT = { high: 15, med: 8, low: 3 };

  function st() { return ACM.S.store.settings; }
  function dlg() { return ACM.S && ACM.S.ui.dlg; }
  X.ui = function () {
    var u = ACM.S.ui;
    return u.sec || (u.sec = { tab: 'overview', act: 'audit', q: '', lacc: '', lkind: '', noteAcc: '', noteText: '', reuse: null, reuseBusy: false, review: null });
  };

  /* ------------------------------------------------------------------ รหัสผ่าน: อายุ */
  X.pwLimit = function (a) { return (a.sec && a.sec.pwDays) || Number(st().secPwDays) || 90; };
  // อายุรหัสผ่าน (วัน) · null = ไม่รู้ · -1 = บัญชีนี้ไม่ได้บอกว่ามีรหัสผ่าน (ไม่นับ)
  X.pwAge = function (a) {
    if (!(a.secret && a.secret.pw) && !a.pwChangedAt) return -1;
    if (!a.pwChangedAt) return null;
    return Math.max(0, Math.floor((Date.now() - a.pwChangedAt) / X.DAY));
  };

  /* ------------------------------------------------------------------ สถานะ/คะแนน (คำนวณในเครื่องจากข้อมูลที่โปรแกรมรู้เท่านั้น) */
  X.issues = function () {
    var s = st(), L = ACM.lock, accs = D.list(), now = Date.now(), list = [];
    function add(id, level, title, count, go) { list.push({ id: id, level: level, title: title, count: count == null ? '' : count, go: go || '' }); }

    if (!(L && L.enabled())) add('lock', 'med', 'Program lock is not turned on', '', 'nav:settings');

    var no2 = accs.filter(function (a) { return !a.sec.twoStep; }).length;
    if (no2) add('twoStep', 'high', 'Accounts without 2-step verification ticked', no2, 'tab:accounts');

    var old = 0, unk = 0;
    accs.forEach(function (a) {
      var age = X.pwAge(a);
      if (age === -1) return;
      if (age === null) unk++;
      else if (age > X.pwLimit(a)) old++;
    });
    if (old) add('pwOld', 'med', 'Passwords older than your limit', old, 'tab:accounts');
    if (unk) add('pwUnknown', 'low', 'Passwords with no recorded change date', unk, 'tab:accounts');

    var r = X.ui().reuse;
    if (r) {
      var shared = 0; r.groups.forEach(function (g) { shared += g.length; });
      if (shared) add('reuse', 'high', 'Accounts that share the same password', shared, 'act:secCheckPw');
      if (r.weak.length) add('weak', 'med', 'Accounts with a weak password', r.weak.length, 'act:secCheckPw');
    }

    var bad = accs.filter(function (a) { return a.sec.session && a.sec.session.state === 'mismatch'; }).length;
    if (bad) add('mismatch', 'high', 'Saved sign-in belongs to a different account', bad, 'tab:accounts');
    var exp = accs.filter(function (a) { return a.expired || (a.sec.session && a.sec.session.state === 'expired'); }).length;
    if (exp) add('expired', 'med', 'Accounts whose saved sign-in has expired', exp, 'tab:accounts');

    var open = 0;
    accs.forEach(function (a) { a.sec.notes.forEach(function (n) { if (!n.done) open++; }); });
    if (open) add('notes', 'med', 'Suspicious activity notes not resolved', open, 'tab:notes');

    if (accs.length) {
      var days = Math.max(1, Number(s.secBackupDays) || 7);
      if (!s.lastBackupAt) add('backupNever', 'med', 'No backup has been made yet', '', 'act:doBackup');
      else if (now - s.lastBackupAt > days * X.DAY) add('backupOld', 'low', 'The last backup is older than your reminder limit', Math.floor((now - s.lastBackupAt) / X.DAY) + ' d', 'act:doBackup');
    }
    if (String(s.webhookUrl || '').trim()) add('webhook', 'low', 'The Discord webhook link is stored as plain text', '', 'nav:settings');
    var order = { high: 0, med: 1, low: 2 };
    return list.sort(function (a, b) { return order[a.level] - order[b.level]; });   // เรื่องสำคัญกว่าอยู่บน
  };
  X.status = function () {
    var list = X.issues(), counts = { high: 0, med: 0, low: 0 }, minus = 0;
    list.forEach(function (i) { counts[i.level]++; minus += WEIGHT[i.level]; });
    var score = Math.max(0, 100 - minus);
    var band = score >= 85 ? 'Good' : score >= 60 ? 'Needs attention' : 'At risk';
    return { score: score, band: band, key: score >= 85 ? 'good' : score >= 60 ? 'warn' : 'bad', issues: list, counts: counts };
  };
  // สำหรับ Security Alert Center ของ Dashboard (วันที่ 17): รายการที่ควรเตือนจริงๆ (ไม่รวมระดับต่ำ)
  X.alerts = function () { return X.issues().filter(function (i) { return i.level !== 'low'; }); };

  /* ------------------------------------------------------------------ ตรวจรหัสซ้ำ/อ่อน — ถอดรหัสชั่วคราวในหน่วยความจำ เทียบกัน แล้วทิ้ง (ไม่บันทึก ไม่ส่งออก) */
  var COMMON = ['password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop', 'iloveyou', 'roblox123', 'robloxpassword', 'letmein123', 'abc12345', 'welcome1', 'admin123', 'passw0rd'];
  X.weakWhy = function (pw, name) {
    var p = String(pw).toLowerCase(), n = String(name || '').toLowerCase();
    if (pw.length < 8) return 'Shorter than 8 characters';
    if (COMMON.indexOf(p) >= 0) return 'A very common password';
    if (/^(.)\1+$/.test(pw)) return 'One character repeated';
    if (/^[0-9]+$/.test(pw)) return 'Only digits';
    if (n.length >= 4 && p.indexOf(n) >= 0) return 'Contains the username';
    return '';
  };
  X.checkPasswords = function () {
    var u = X.ui();
    if (u.reuseBusy) return;
    var accs = D.list().filter(function (a) { return a.secret.pw; });
    if (!accs.length) return ACM.toast('No saved passwords to check');
    u.reuseBusy = true; ACM.render();
    var map = Object.create(null), weak = [], failed = 0, i = 0;
    function done() {
      var groups = [];
      Object.keys(map).forEach(function (k) { if (map[k].length > 1) groups.push(map[k].slice()); });
      map = null;
      u.reuse = { at: Date.now(), checked: accs.length - failed, failed: failed, groups: groups, weak: weak };
      u.reuseBusy = false;
      ACM.log('Security', '', 'Password check finished (' + u.reuse.checked + ' checked, ' + groups.length + ' shared, ' + weak.length + ' weak)');
      ACM.render();
    }
    function next() {
      if (i >= accs.length) return done();
      var a = accs[i++];
      ACM.api.unprotect(a.secret.pw).then(function (pw) {
        (map[pw] = map[pw] || []).push(a.name);
        var why = X.weakWhy(pw, a.name);
        if (why) weak.push({ name: a.name, why: why });
        pw = null;
      }, function () { failed++; }).then(next);
    }
    next();
  };
  A.secCheckPw = function () { X.checkPasswords(); };

  /* ------------------------------------------------------------------ Session Review: ตรวจว่าล็อกอิน (cookie) ที่บันทึกไว้ยังใช้ได้ — ทีละบัญชี เว้นช่วง ยกเลิกได้ */
  function mark(a, state, msg) {
    a.sec.session = { state: state, at: Date.now(), msg: String(msg || '').slice(0, 200) };
    a.sec.reviewedAt = Date.now();
  }
  function paint() { if (ACM.S.page === 'security' && !ACM.lock.locked) ACM.render(); }

  X.reviewStart = function (ids) {
    var u = X.ui();
    if (u.review && u.review.running) return;
    if (!ACM.isTauri) return ACM.toast('Reviewing sessions works in the desktop app only');
    var all = ids ? D.list().filter(function (a) { return ids.indexOf(a.id) >= 0; }) : D.list();
    var todo = all.filter(function (a) { return a.secret.cookie && !a.noFetch; });
    if (!todo.length) return ACM.toast('No account with a saved cookie to review');
    var rv = u.review = { running: true, cancel: false, total: todo.length, done: 0, ok: 0, expired: 0, other: 0, skipped: all.length - todo.length, current: '', stopped: '', ids: todo.map(function (a) { return a.id; }) };
    ACM.log('Security', '', 'Session review started (' + todo.length + ' account' + (todo.length === 1 ? '' : 's') + ')');

    function finish(why) {
      rv.running = false; rv.current = ''; rv.stopped = why || '';
      ACM.log('Security', '', why === 'cancel' ? 'Session review cancelled' : 'Session review finished (' + rv.ok + ' working, ' + rv.expired + ' expired, ' + rv.other + ' other)');
      ACM.save();
      paint();
      X.notifyCheck();
    }
    function step(i) {
      if (rv.cancel) return finish('cancel');
      if (i >= rv.ids.length) return finish('');
      var a = D.byId(rv.ids[i]);
      if (!a || !a.secret.cookie) { rv.done++; return later(i + 1); }
      rv.current = a.name; paint();
      ACM.api.verifyCookie(a.secret.cookie).then(function (r) {
        var same = D.key(r.name) === D.key(a.name), idMatch = !!(a.robloxId && r.userId === a.robloxId);
        if (same || idMatch) {
          a.expired = false;
          if (!a.robloxId && typeof r.userId === 'number' && r.userId > 0) a.robloxId = r.userId;
          mark(a, 'ok', same ? '' : 'Roblox name is now ' + r.name);
          rv.ok++;
        } else {
          mark(a, 'mismatch', 'This sign-in belongs to ' + r.name);
          rv.other++;
          ACM.log('Security', a.name, 'Session review: the saved sign-in belongs to another account');
        }
        rv.done++; ACM.save(); paint(); later(i + 1);
      }, function (e) {
        var code = e && e.code;
        if (code === 'rate_limited' || code === 'network' || code === 'preview') return finish(ACM.errText(e));   // ไม่ใช่ความผิดของบัญชี: หยุดทั้งชุด ไม่ทำเครื่องหมายอะไร
        if (code === 'cookie_invalid') {
          a.expired = true; mark(a, 'expired', '');
          rv.expired++;
          ACM.log('Security', a.name, 'Session review: the saved sign-in has expired');
        } else {
          mark(a, 'error', ACM.errText(e));
          rv.other++;
        }
        rv.done++; ACM.save(); paint(); later(i + 1);
      });
    }
    function later(i) { setTimeout(function () { step(i); }, X.GAP); }
    step(0);
    paint();
  };
  A.secReview = function (id) { X.reviewStart(id ? [id] : null); };
  A.secReviewCancel = function () { var r = X.ui().review; if (r && r.running) { r.cancel = true; ACM.render(); } };

  /* ------------------------------------------------------------------ ติ๊ก 2-step / อีเมล / เบอร์ ในตาราง (ผู้ใช้ติ๊กเอง) */
  var TICK = {
    twoStep: ['2-step verification marked as on', '2-step verification marked as off'],
    email: ['Email verification marked as on', 'Email verification marked as off'],
    phone: ['Phone verification marked as on', 'Phone verification marked as off']
  };
  ACM.changes.secTick = function (arg, el) {
    var p = String(arg).split('|'), a = D.byId(p[0]);
    if (!a || !TICK[p[1]]) return;
    a.sec[p[1]] = !!el.checked;
    ACM.log('Security', a.name, TICK[p[1]][el.checked ? 0 : 1]);
    ACM.save(); ACM.render();
  };

  /* ------------------------------------------------------------------ โน้ตเหตุน่าสงสัย (หน้า Notes: เพิ่ม/ติ๊กเสร็จ/ลบ) — log ไม่มีเนื้อหาโน้ต */
  function nextT(a) { var t = Date.now(); while (a.sec.notes.some(function (n) { return n.t === t; })) t++; return t; }
  ACM.inputs.secNoteText = function (v) { X.ui().noteText = v; };
  ACM.changes.secNoteAcc = function (_, el) { X.ui().noteAcc = el.value; };
  A.secNoteAdd = function () {
    var u = X.ui(), a = D.byId(u.noteAcc), text = String(u.noteText || '').trim().slice(0, D.SEC_NOTE_LEN);
    if (!a) return ACM.toast('Choose an account first');
    if (!text) return ACM.toast('Write what you noticed first');
    if (a.sec.notes.length >= D.SEC_NOTES) return ACM.toast('This account already has the maximum of ' + D.SEC_NOTES + ' notes');
    a.sec.notes.unshift({ t: nextT(a), text: text, done: false });
    u.noteText = '';
    ACM.log('Security', a.name, 'Suspicious activity note added');
    ACM.save(); ACM._focusId = 'in-secnote'; ACM.render();
  };
  function noteOf(arg) {
    var p = String(arg).split('|'), a = D.byId(p[0]);
    if (!a) return null;
    var n = a.sec.notes.filter(function (x) { return String(x.t) === p[1]; })[0];
    return n ? { a: a, n: n } : null;
  }
  ACM.changes.secNoteDone = function (arg, el) {
    var r = noteOf(arg); if (!r) return;
    r.n.done = !!el.checked;
    ACM.log('Security', r.a.name, el.checked ? 'Suspicious activity note marked as resolved' : 'Suspicious activity note reopened');
    ACM.save(); ACM.render();
  };
  A.secNoteDel = function (arg) {
    var r = noteOf(arg); if (!r) return;
    r.a.sec.notes = r.a.sec.notes.filter(function (x) { return x !== r.n; });
    ACM.log('Security', r.a.name, 'Suspicious activity note deleted');
    ACM.save(); ACM.render();
  };

  /* ------------------------------------------------------------------ หน้าต่างรายละเอียดความปลอดภัยของบัญชี (ติ๊ก, อายุรหัสผ่าน, โน้ต, โน้ตกู้บัญชีแบบเข้ารหัส) */
  function revealMs() { return Math.max(3, Math.min(60, Number(st().secMaskSecs) || 10)) * 1000; }
  A.secOpen = function (id) {
    var a = D.byId(id);
    if (!a) return;
    ACM.dialogs.open('secAcc', {
      id: id,
      form: { twoStep: a.sec.twoStep, email: a.sec.email, phone: a.sec.phone, pwDays: a.sec.pwDays ? String(a.sec.pwDays) : '', newNote: '', recovery: '' },
      notes: a.sec.notes.map(function (n) { return { t: n.t, text: n.text, done: n.done }; }),
      rec: { has: !!a.secret.recovery, loaded: false, shown: true, orig: '', busy: false, timer: 0 }
    });
  };
  function startMask(d) {
    clearTimeout(d.rec.timer);
    d.rec.shown = true;
    d.rec.timer = setTimeout(function () { if (ACM.S && ACM.S.ui.dlg === d && d.rec.loaded) { d.rec.shown = false; ACM.render(); } }, revealMs());
  }
  // เรียกจาก ACM.hideRevealed (เปลี่ยนหน้า / ล็อก / หน้าต่างเสียโฟกัส): ซ่อนโน้ตกู้บัญชีที่เปิดค้างอยู่
  X.clearReveal = function () {
    var d = dlg();
    if (d && d.type === 'secAcc' && d.rec && d.rec.loaded) { clearTimeout(d.rec.timer); d.rec.shown = false; return true; }
    return false;
  };
  A.secRecShow = function () {
    var d = dlg();
    if (!d || d.type !== 'secAcc' || d.rec.busy) return;
    var a = D.byId(d.id);
    if (!a) return;
    if (d.rec.loaded || !d.rec.has) {   // ถอดรหัสแล้ว/ยังไม่มีโน้ต: แค่สลับ แสดง/ซ่อน
      if (d.rec.shown && d.rec.loaded) { clearTimeout(d.rec.timer); d.rec.shown = false; }
      else if (d.rec.loaded) startMask(d); else d.rec.shown = !d.rec.shown;
      return ACM.render();
    }
    d.rec.busy = true; d.error = ''; ACM.render();
    ACM.api.unprotect(a.secret.recovery).then(function (t) {
      d.rec.busy = false; d.rec.loaded = true; d.rec.orig = t; d.form.recovery = t;
      startMask(d);
      ACM.log('Security', a.name, 'Recovery note shown on screen');
      ACM.render();
    }, function (e) { d.rec.busy = false; d.error = 'Cannot open the recovery note: ' + ACM.errText(e); ACM.render(); });
  };
  A.secMarkPw = function () {
    var d = dlg();
    if (!d || d.type !== 'secAcc') return;
    var a = D.byId(d.id);
    if (!a) return;
    a.pwChangedAt = Date.now();
    ACM.log('Security', a.name, 'Password marked as changed today');
    ACM.save(); ACM.toast('Saved: the password age starts from today'); ACM.render();
  };
  A.secDraftAdd = function () {
    var d = dlg();
    if (!d || d.type !== 'secAcc') return;
    var text = String(d.form.newNote || '').trim().slice(0, D.SEC_NOTE_LEN);
    if (!text) return;
    if (d.notes.length >= D.SEC_NOTES) { d.error = 'The maximum is ' + D.SEC_NOTES + ' notes per account'; return ACM.render(); }
    var t = Date.now(); while (d.notes.some(function (n) { return n.t === t; })) t++;
    d.notes.unshift({ t: t, text: text, done: false });
    d.form.newNote = ''; d.error = '';
    ACM._focusId = 'f-newNote'; ACM.render();
  };
  ACM.changes.secDraftDone = function (i, el) { var d = dlg(); if (d && d.notes[i]) { d.notes[i].done = !!el.checked; ACM.render(); } };
  A.secDraftDel = function (i) { var d = dlg(); if (d && d.notes[i]) { d.notes.splice(Number(i), 1); ACM.render(); } };
  A.secEnter = function () {
    var ae = document.activeElement;
    if (ae && ae.id === 'f-newNote') return A.secDraftAdd();
    A.secSave();
  };

  A.secSave = function () {
    var d = dlg();
    if (!d || d.type !== 'secAcc' || d.busy) return;
    var a = D.byId(d.id);
    if (!a) return ACM.dialogs.close();
    var f = d.form, text = String(f.recovery || '').trim().slice(0, D.SEC_RECOVERY_LEN);
    var recChanged = (d.rec.loaded || !d.rec.has) && text !== String(d.rec.orig || '').trim();
    function apply(enc) {
      var old = a.sec, logs = [];
      ['twoStep', 'email', 'phone'].forEach(function (k) { if (!!f[k] !== !!old[k]) logs.push(TICK[k][f[k] ? 0 : 1]); });
      var days = f.pwDays === '' ? null : Number(f.pwDays);
      if ((days || null) !== (old.pwDays || null)) logs.push('Password age limit changed for this account');
      var oldT = {}; old.notes.forEach(function (n) { oldT[n.t] = n; });
      var newT = {}; d.notes.forEach(function (n) { newT[n.t] = n; });
      if (d.notes.some(function (n) { return !oldT[n.t]; })) logs.push('Suspicious activity note added');
      if (old.notes.some(function (n) { return !newT[n.t]; })) logs.push('Suspicious activity note deleted');
      if (d.notes.some(function (n) { return oldT[n.t] && !oldT[n.t].done && n.done; })) logs.push('Suspicious activity note marked as resolved');
      if (d.notes.some(function (n) { return oldT[n.t] && oldT[n.t].done && !n.done; })) logs.push('Suspicious activity note reopened');
      a.sec = D.cleanSec({ twoStep: f.twoStep, email: f.email, phone: f.phone, pwDays: days, notes: d.notes, session: old.session, reviewedAt: old.reviewedAt });
      if (enc === '') { delete a.secret.recovery; logs.push('Recovery note removed'); }
      else if (enc) { a.secret.recovery = enc; logs.push('Recovery note saved (encrypted)'); }
      logs.forEach(function (m) { ACM.log('Security', a.name, m); });
      ACM.save();
      ACM.dialogs.close();
      ACM.toast('Security details saved');
    }
    if (!recChanged) return apply(undefined);
    if (!text) return apply('');
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.protectMany([text]).then(function (enc) {
      if (!Array.isArray(enc) || enc.length !== 1) throw new Error('Encryption failed, nothing was saved');
      apply(enc[0]);
    }, function (e) { ACM.dialogs.fail(d, ACM.errText(e)); });
  };

  /* ------------------------------------------------------------------ Security Audit Log / Login History */
  X.audit = function (q) {
    var key = String(q || '').trim().toLowerCase();
    return ACM.S.store.security.audit.filter(function (l) { return !key || (l.account + ' ' + l.text).toLowerCase().indexOf(key) >= 0; });
  };
  ACM.inputs.secQ = function (v) { X.ui().q = v; ACM.render(); };
  A.secExport = function () {
    var rows = X.audit(X.ui().q);
    if (!rows.length) return ACM.toast('Nothing to export');
    var B = ACM.backup;
    var content = '\ufeff' + ['time,account,event'].concat(rows.map(function (l) { return [B.dt(l.t), l.account, l.text].map(D.csvCell).join(','); })).join('\r\n') + '\r\n';
    ACM.api.exportFile('security-audit-' + D.isoDate() + '.csv', content).then(function (path) {
      ACM.toast('Exported ' + rows.length + ' entries to ' + path);
    }, function (e) { ACM.toast('Export failed: ' + ACM.errText(e)); });
  };
  A.secAuditClear = function () {
    var n = ACM.S.store.security.audit.length;
    if (!n) return ACM.toast('The security log is already empty');
    ACM.dialogs.open('confirm', { title: 'Clear the security log?', body: 'This deletes all <b>' + n + '</b> entries of the security log. The Activity Logs page is not affected. This cannot be undone.', label: 'Clear security log', danger: true, icon: 'trash', act: 'doClearAudit', ids: [] });
  };
  A.doClearAudit = function () {
    var n = ACM.S.store.security.audit.length;
    ACM.S.store.security.audit = [];
    ACM.S.ui.dlg = null;
    ACM.log('Security', '', 'Security log cleared (' + n + ' entries)');   // ข้อความนี้เป็นบรรทัดแรกของ log ใหม่ — ทิ้งร่องรอยว่าเคยล้าง
    ACM.toast('Cleared ' + n + ' entries');
    ACM.render();
  };
  A.secActTab = function (t) { X.ui().act = t; ACM.render(); };
  ACM.changes.secLAcc = function (_, el) { X.ui().lacc = el.value; ACM.render(); };
  ACM.changes.secLKind = function (_, el) { X.ui().lkind = el.value; ACM.render(); };

  // ประวัติการเข้าใช้ที่ "โปรแกรมนี้" รู้: เปิดเกม, Rejoin, ล็อกอินผ่านหน้าต่าง Roblox, ตรวจ cookie — ไม่ใช่ประวัติล็อกอินของ Roblox เอง
  X.KINDS = ['Launch', 'Rejoin', 'Sign-in', 'Session check'];
  function kindOf(l) {
    if (l.type === 'Launch') return 'Launch';
    if (l.type === 'Rejoin') return 'Rejoin';
    var t = String(l.text || '');
    if (l.type === 'Account' && /^(Signed in with Roblox|Added account \(signed in with Roblox\))/.test(t)) return 'Sign-in';
    if ((l.type === 'Account' && /^Cookie checked/.test(t)) || (l.type === 'Security' && /^Session review/.test(t))) return 'Session check';
    return '';
  }
  X.loginHistory = function (acc, kind) {
    var key = D.key(acc);
    return ACM.S.store.logs.filter(function (l) {
      var k = kindOf(l);
      return k && (!kind || k === kind) && (!key || D.key(l.account) === key);
    });
  };
  X.kindOf = kindOf;

  /* ------------------------------------------------------------------ แจ้งเตือน: เฉพาะเมื่อมีรายการระดับสูง และไม่เกินวันละครั้ง */
  X.notifyCheck = function (force) {
    if (!ACM.S) return false;
    var s = st();
    if (!s.secNotify && !force) return false;
    if (ACM.lock.locked) { X._pending = true; return false; }   // ล็อกอยู่ ไม่เด้งอะไรบนหน้าจอ เดี๋ยวแจ้งหลังปลดล็อก
    X._pending = false;
    var sts = X.status(), high = sts.counts.high;
    if (!high) return false;
    if (!force && Date.now() - (Number(s.secNotifiedAt) || 0) < X.NOTIFY_EVERY) return false;
    s.secNotifiedAt = Date.now();
    ACM.log('Security', '', 'Security notification: ' + high + ' high, ' + sts.counts.med + ' medium, ' + sts.counts.low + ' low');
    ACM.toast('Security check: ' + high + ' high-priority item(s) need attention');
    var url = String(s.webhookUrl || '').trim();
    if (s.secWebhook && url && ACM.isTauri) {   // ส่งเฉพาะ "จำนวน" ไม่ส่งชื่อบัญชี
      ACM.api.sendWebhook(url, 'Security summary', 'High: ' + high + ' · Medium: ' + sts.counts.med + ' · Low: ' + sts.counts.low + '\nOpen Skibidi Super X Account Manager → Security to see what needs attention.', 0xf87171).catch(function (e) {
        ACM.reportError('webhook', ACM.errText(e));
      });
    }
    return true;
  };
  A.secNotifyNow = function () {
    var sts = X.status();
    if (!sts.counts.high) return ACM.toast('Nothing high-priority right now');
    X.notifyCheck(true);
  };

  /* ------------------------------------------------------------------ ซ่อนข้อมูลสำคัญเมื่อหน้าต่างเสียโฟกัส */
  function away() {
    if (!ACM.S || !ACM.S.store.settings.secMaskBlur) return;
    var u = ACM.S.ui, any = u.revealed && Object.keys(u.revealed).length;
    var d = dlg(), rec = d && d.type === 'secAcc' && d.rec && d.rec.loaded && d.rec.shown;
    if (any || rec) { ACM.hideRevealed(); ACM.render(); }
  }
  window.addEventListener('blur', away);
  document.addEventListener('visibilitychange', function () { if (document.hidden) away(); });

  A.secTab = function (t) { X.ui().tab = t; ACM.render(); };
  A.secGo = function (arg) {
    var i = String(arg).indexOf(':'), k = arg.slice(0, i), v = arg.slice(i + 1);
    if (k === 'tab') A.secTab(v);
    else if (k === 'nav') A.nav(v);
    else if (k === 'act' && A[v]) A[v]();
  };
  A.secHideNow = function () { ACM.hideRevealed(); ACM.render(); ACM.toast('Everything shown on screen was hidden'); };

  /* ------------------------------------------------------------------ เริ่มโปรแกรม */
  X.boot = function () {
    var sc = ACM.S.store.security;
    if (!sc.seeded) {   // ครั้งแรกหลังอัปเกรด: ดึงเหตุการณ์ Security เดิมจาก Activity Logs มาเป็นต้นประวัติ
      sc.seeded = true;
      if (!sc.audit.length) sc.audit = ACM.S.store.logs.filter(function (l) { return l.type === 'Security'; }).slice(0, 500).map(function (l) { return { t: l.t, type: 'Security', account: l.account, text: l.text }; });
      ACM.save();
    }
    setTimeout(function () { X.notifyCheck(); }, X.BOOT_DELAY);
  };
})();
