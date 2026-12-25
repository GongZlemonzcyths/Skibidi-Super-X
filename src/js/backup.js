/* สำรอง / กู้คืน (วันที่ 6)
   - Backup Now / สำรองอัตโนมัติ: ไฟล์ในเครื่อง (รหัสผ่าน/Cookie ยังเข้ารหัส DPAPI กู้ได้เฉพาะ Windows user นี้บนเครื่องนี้)
   - Export portable: ย้ายเครื่องได้ · ไม่ใส่รหัส = ไม่มีรหัสผ่าน/Cookie · ใส่รหัส = เข้ารหัสทั้งไฟล์ด้วยรหัสของผู้ใช้ (ลืม = กู้ไม่ได้)
   - Restore: เพิ่มเฉพาะที่ยังไม่มี (Merge) หรือแทนที่ทั้งหมด (Replace: สำรองของเดิมให้ก่อนเสมอ ถ้าสำรองไม่ได้จะไม่แทนที่)
   ข้อมูลจากไฟล์ผ่านการล้าง/ตรวจ (D.normalize) ก่อนเข้าโปรแกรมเสมอ */
(function () {
  var D = ACM.data, A = ACM.actions, U = ACM.ui, DLG = ACM.dialogs, esc = ACM.esc, ic = ACM.ic;
  var B = (ACM.backup = {});
  var INTERVALS = { '1 h': 3600000, '3 h': 3 * 3600000, '6 h': 6 * 3600000, '12 h': 12 * 3600000, '24 h': 24 * 3600000 };
  B.INTERVAL_NAMES = Object.keys(INTERVALS);
  B.CHECK = 60000; B.FIRST = 45000;

  function st() { return ACM.S.store.settings; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  B.stamp = function (ms) { var d = new Date(ms || Date.now()); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '_' + pad(d.getHours()) + '-' + pad(d.getMinutes()) + '-' + pad(d.getSeconds()); };
  B.dt = function (ms) { var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); };
  B.size = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };

  /* สิ่งที่สำรอง: บัญชี กลุ่ม แมพโปรด ตั้งค่า (ไม่รวม log และสถานะหน้าจอ) */
  B.snapshot = function () {
    var S = ACM.S.store;
    return JSON.parse(JSON.stringify({ accounts: S.accounts, groups: S.groups, maps: S.maps, settings: S.settings }));
  };
  // ลายนิ้วมือของข้อมูล (ไว้ข้ามการสำรองซ้ำเมื่อไม่มีอะไรเปลี่ยน) — ไม่รวมค่าที่ระบบแก้เองบ่อย
  B.sig = function () {
    var snap = B.snapshot();
    ['lastBackupAt', 'lastBackupSig', 'lastBackupName', 'secNotifiedAt'].forEach(function (k) { delete snap.settings[k]; });
    snap.accounts.forEach(function (a) { delete a.lastLaunch; if (a.sec) delete a.sec.session; });
    var t = JSON.stringify(snap), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
    return t.length + ':' + (h >>> 0).toString(36);
  };

  function remember(file, kind) {
    var s = st();
    s.lastBackupAt = Date.now(); s.lastBackupSig = B.sig(); s.lastBackupName = file.name;
    ACM.log('Backup', '', (kind === 'auto' ? 'Automatic backup saved: ' : 'Backup saved: ') + file.name + ' (' + B.size(file.size) + ')');
  }

  /* ---------- Backup Now + อัตโนมัติ ---------- */
  var busy = false;
  B.create = function (kind) {   // kind = 'backup' | 'auto'
    if (busy) return Promise.reject(new Error('A backup is already running'));
    busy = true;
    return ACM.api.backupCreate(kind, B.snapshot(), B.stamp(), Date.now(), null, Math.max(1, Number(st().backupKeep) || 10)).then(function (r) {
      busy = false; remember(r.file, kind); return r;
    }, function (e) { busy = false; throw e; });
  };
  A.doBackup = function () {
    if (!ACM.isTauri) return ACM.toast('Backups work in the desktop app only');
    if (!ACM.S.store.accounts.length) return ACM.toast('There are no accounts to back up yet');
    B.create('backup').then(function (r) { ACM.toast('Backup saved: ' + r.file.name); ACM.render(); }, function (e) { ACM.toast('Backup failed: ' + ACM.errText(e)); });
  };
  // ถึงเวลาสำรองอัตโนมัติหรือยัง: ทุก N ชั่วโมง หรือวันละครั้งตามเวลาที่ตั้ง (วันที่ 16)
  B.dueNow = function (now) {
    var s = st(), last = s.lastBackupAt || 0;
    if (s.backupDaily) return last < ACM.auto.lastSlot(now, s.backupAt);
    return now - last >= (INTERVALS[s.interval] || INTERVALS['6 h']);
  };
  var autoErr = '';
  B.autoTick = function () {
    var s = st();
    if (!ACM.isTauri || !s.autoBackup || busy || !ACM.S.store.accounts.length) return;
    if (!B.dueNow(Date.now()) || B.sig() === s.lastBackupSig) return;
    B.create('auto').then(function () { autoErr = ''; ACM.render(); }, function (e) {
      var m = ACM.errText(e);
      if (m !== autoErr) ACM.log('Error', '', 'Automatic backup failed: ' + m);
      autoErr = m;
    });
  };
  B.start = function () {
    if (!ACM.isTauri) return;
    setTimeout(function () { B.autoTick(); setInterval(B.autoTick, B.CHECK); }, B.FIRST);
  };

  B.status = function () {
    var s = st();
    if (!s.lastBackupAt) return { has: false, text: 'Never' };
    return { has: true, text: D.ago(s.lastBackupAt), when: B.dt(s.lastBackupAt), changed: B.sig() !== s.lastBackupSig };
  };

  /* ---------- Export portable ---------- */
  A.openBkExport = function () {
    if (!ACM.isTauri) return ACM.toast('Backups work in the desktop app only');
    if (!ACM.S.store.accounts.length) return ACM.toast('There are no accounts to back up yet');
    DLG.open('bkExport', { form: { secrets: false, pass: '', pass2: '' } }, null);
  };
  DLG.types.bkExport = function (d) {
    var f = d.form;
    var h = '<div class="modal-body scroll"><p class="note" style="margin:0 0 12px">A portable backup can be restored on another PC or Windows user. It holds your accounts, groups, favorite maps and settings.</p>' +
      U.check('secrets', f.secrets, 'Include passwords and cookies (protected by a password you choose)');
    if (f.secrets) {
      h += '<div class="grid2" style="margin-top:12px">' + U.field('pass', 'Backup password', U.text('pass', f.pass, { type: 'password', ph: 'At least 8 characters', max: 256 })) +
        U.field('pass2', 'Repeat the password', U.text('pass2', f.pass2, { type: 'password', max: 256 })) + '</div>' +
        '<p class="note warn" style="margin-top:10px">If you forget this password, the passwords and cookies in the file cannot be recovered by anyone, including this app. Keep the file somewhere safe.</p>';
    } else {
      h += '<p class="note" style="margin-top:10px">Without this option the file has <b>no</b> passwords, cookies or webhook link, so it is safe to share, but restored accounts will need cookies added again.</p>';
    }
    h += DLG.errBox(d) + '</div>';
    return DLG.modal('Export backup', h, DLG.cancelBtn(d) + DLG.primaryBtn(d, 'submitBkExport', 'download', 'Export'), false);
  };
  DLG.PRIMARY.bkExport = 'submitBkExport';
  A.submitBkExport = function () {
    var d = ACM.S.ui.dlg;
    if (!d || d.type !== 'bkExport' || d.busy) return;
    var f = d.form, pass = null;
    if (f.secrets) {
      if (String(f.pass).length < 8) return DLG.fail(d, 'The password must be at least 8 characters');
      if (f.pass !== f.pass2) return DLG.fail(d, 'The two passwords are not the same');
      pass = f.pass;
    }
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.backupCreate('portable', B.snapshot(), B.stamp(), Date.now(), pass, 10).then(function (r) {
      ACM.S.ui.dlg = null;
      ACM.log('Backup', '', 'Portable backup exported: ' + r.file.name + (pass ? ' (encrypted, with passwords and cookies)' : ' (no passwords or cookies)'));
      ACM.toast('Saved ' + r.file.name + (r.skipped ? ' · ' + r.skipped + ' password/cookie could not be read and was left out' : ''));
      ACM.render();
    }, function (e) { DLG.fail(d, ACM.errText(e)); });
  };

  /* ---------- Restore ---------- */
  A.openRestore = function () {
    if (!ACM.isTauri) return ACM.toast('Restore works in the desktop app only');
    var d = DLG.open('restore', { step: 'pick', list: null, listErr: '', src: null, prep: null, form: { pass: '', mode: 'merge' } }, null);
    ACM.api.backupList().then(function (l) { var x = ACM.S.ui.dlg; if (x && x.type === 'restore') { x.list = l; ACM.render(); } },
      function (e) { var x = ACM.S.ui.dlg; if (x && x.type === 'restore') { x.list = []; x.listErr = ACM.errText(e); ACM.render(); } });
  };
  A.doRestore = A.openRestore;

  function rd() { var d = ACM.S.ui.dlg; return d && d.type === 'restore' ? d : null; }

  // อ่านไฟล์ -> Prepared  (pass = รหัสผ่านถ้ามี)
  function prepare(d, pass) {
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.backupPrepare(d.src.name || null, d.src.text || null, pass).then(function (p) {
      d.busy = false;
      d.prep = p; d.step = 'ready';
      if (!p.needsPassphrase) d.preview = B.plan(p.data);
      ACM.render();
    }, function (e) {
      d.busy = false;
      if (d.step === 'pick') { d.src = null; }
      d.error = ACM.errText(e); ACM.render();
    });
  }
  A.rsPick = function (name) { var d = rd(); if (!d || d.busy) return; d.src = { name: name, label: name }; d.form.pass = ''; prepare(d, null); };
  A.rsFile = function () {
    var d = rd();
    if (!d || d.busy) return;
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.acmrbackup,application/json,.json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0], x = rd();
      if (!f || !x) return;
      if (f.size > 60 * 1024 * 1024) { x.error = 'This file is too large to be a backup'; return ACM.render(); }
      f.text().then(function (t) { x.src = { text: t, label: f.name }; x.form.pass = ''; prepare(x, null); }, function () { x.error = 'Could not read this file'; ACM.render(); });
    };
    inp.click();
  };
  A.rsBack = function () { var d = rd(); if (!d || d.busy) return; d.step = 'pick'; d.src = null; d.prep = null; d.preview = null; d.error = ''; ACM.render(); };
  A.rsUnlock = function () {
    var d = rd();
    if (!d || d.busy || !d.prep || !d.prep.needsPassphrase) return;
    if (!d.form.pass) return DLG.fail(d, 'Enter the backup password');
    prepare(d, d.form.pass);
  };

  /* แผนการกู้: ตรวจ/ล้างข้อมูลจากไฟล์ แล้วบอกว่าจะเพิ่ม/ข้ามอะไร (ยังไม่แตะข้อมูลจริง) */
  var B64 = /^[A-Za-z0-9+/]+={0,2}$/;
  B.clean = function (data) {
    var tmp = { accounts: Array.isArray(data && data.accounts) ? data.accounts : [], groups: Array.isArray(data && data.groups) ? data.groups : [], maps: Array.isArray(data && data.maps) ? data.maps : [], logs: [], ui: {} };
    tmp = JSON.parse(JSON.stringify(tmp));
    D.normalize(tmp);
    tmp.accounts.forEach(function (a) {
      var sec = {};
      ['pw', 'cookie', 'recovery'].forEach(function (k) { var v = a.secret && a.secret[k]; if (typeof v === 'string' && v.length <= 12000 && B64.test(v)) sec[k] = v; });
      a.secret = sec;
      if (a.sec) a.sec.session = null; // ผลตรวจล็อกอินเป็นของเครื่อง/เวลาอื่น ไม่เอามาแสดงเหมือนเพิ่งตรวจ
      if (a.avatar && !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]{1,60000}$/.test(a.avatar)) a.avatar = '';
    });
    tmp.settings = data && data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings) ? data.settings : {};
    return tmp;
  };
  B.plan = function (data) {
    var c = B.clean(data), have = Object.create(null);
    D.list().forEach(function (a) { have[D.key(a.name)] = 1; });
    var seen = Object.create(null), add = 0, skip = 0, withSecret = 0;
    c.accounts.forEach(function (a) {
      var k = D.key(a.name);
      if (have[k] || seen[k]) skip++; else { add++; if (a.secret.cookie || a.secret.pw) withSecret++; }
      seen[k] = 1;
    });
    var gs = Object.create(null);   // จำนวนกลุ่ม = ชื่อกลุ่มที่ไม่ซ้ำ ทั้งจากบัญชีและข้อมูลกลุ่ม (สี/แมพ/ดีเลย์)
    c.groups.forEach(function (g) { gs[D.key(g.name)] = 1; });
    c.accounts.forEach(function (a) { if (a.group) gs[D.key(a.group)] = 1; });
    return { total: c.accounts.length, add: add, skip: skip, withSecret: withSecret, groups: Object.keys(gs).length, maps: c.maps.length };
  };

  /* กู้คืนจริง */
  B.merge = function (data) {
    var S = ACM.S.store, c = B.clean(data), have = Object.create(null), ids = Object.create(null), added = 0, skipped = 0;
    S.accounts.forEach(function (a) { have[D.key(a.name)] = 1; ids[a.id] = 1; });
    c.accounts.forEach(function (a) {
      var k = D.key(a.name);
      if (have[k]) { skipped++; return; }
      have[k] = 1;
      if (ids[a.id]) a.id = D.uuid();
      ids[a.id] = 1;
      delete a.expired;
      a.expired = false;
      S.accounts.push(a); added++;
    });
    var gk = Object.create(null); S.groups.forEach(function (g) { gk[D.key(g.name)] = 1; });
    var gAdd = 0; c.groups.forEach(function (g) { if (!gk[D.key(g.name)]) { gk[D.key(g.name)] = 1; S.groups.push(g); gAdd++; } });
    var mk = Object.create(null), mids = Object.create(null); S.maps.forEach(function (m) { mk[D.key(m.name)] = 1; mids[m.id] = 1; });
    var mAdd = 0; c.maps.forEach(function (m) { if (!mk[D.key(m.name)]) { mk[D.key(m.name)] = 1; if (mids[m.id]) m.id = D.uuid(); S.maps.push(m); mAdd++; } });
    return { added: added, skipped: skipped, groups: gAdd, maps: mAdd };
  };
  B.replace = function (data) {
    var S = ACM.S.store, c = B.clean(data);
    S.accounts = c.accounts; S.groups = c.groups; S.maps = c.maps;
    S.profiles = {};   // ข้อมูลโปรไฟล์ Roblox ที่เก็บไว้เป็นของบัญชีชุดเดิม (ไม่อยู่ในไฟล์สำรอง)
    // ตั้งค่า: รับเฉพาะคีย์ที่โปรแกรมรู้จักและชนิดตรงกัน (และไม่ทับค่าสถานะการสำรองของเครื่องนี้)
    var cur = S.settings, keep = { lastBackupAt: 1, lastBackupSig: 1, lastBackupName: 1, secNotifiedAt: 1 };
    Object.keys(c.settings).forEach(function (k) {
      if (keep[k] || !(k in cur) || typeof c.settings[k] !== typeof cur[k]) return;
      if (typeof cur[k] === 'object') return;
      cur[k] = c.settings[k];
    });
    Object.keys(D.runtime).forEach(function (id) { if (!D.byId(id)) delete D.runtime[id]; });
    return { added: c.accounts.length, skipped: 0, groups: c.groups.length, maps: c.maps.length };
  };

  A.submitRestore = function () {
    var d = rd();
    if (!d || d.busy || !d.prep || d.prep.needsPassphrase) return;
    var mode = d.form.mode === 'replace' ? 'replace' : 'merge';
    if (mode === 'merge') return finish(d, mode);
    // แทนที่ทั้งหมด: สำรองของเดิมก่อนเสมอ ถ้าสำรองไม่ได้ ไม่แทนที่
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.backupCreate('backup', B.snapshot(), B.stamp(), Date.now(), null, 10).then(function (r) {
      d.safety = r.file.name; d.busy = false; finish(d, mode);
    }, function (e) { DLG.fail(d, 'Could not save a safety copy of your current data first, so nothing was changed: ' + ACM.errText(e)); });
  };
  function finish(d, mode) {
    var res = mode === 'replace' ? B.replace(d.prep.data) : B.merge(d.prep.data);
    ACM.S.ui.sel = {};
    ACM.log('Backup', '', 'Restored from ' + d.src.label + ' (' + (mode === 'replace' ? 'replace' : 'merge') + '): ' + res.added + ' account' + (res.added === 1 ? '' : 's') + ' added' + (res.skipped ? ', ' + res.skipped + ' already existed' : '') + (d.safety ? ' · safety copy ' + d.safety : ''));
    ACM.S.ui.dlg = null;
    ACM.flush();
    ACM.toast('Restored ' + res.added + ' account' + (res.added === 1 ? '' : 's') + (res.skipped ? ' · ' + res.skipped + ' skipped (already in the list)' : ''));
    ACM.render();
  }

  DLG.types.restore = function (d) {
    var f = d.form, p = d.prep, h = '<div class="modal-body scroll">';
    if (d.step === 'pick') {
      h += '<div class="lbl2" style="margin-bottom:8px;color:var(--muted-2);font-size:12px;font-weight:600">BACKUPS IN THE BACKUPS FOLDER</div><div class="lbox" style="max-height:230px;overflow:auto">';
      if (d.list == null) h += '<div class="muted" style="padding:12px">Looking…</div>';
      else if (!d.list.length) h += '<div class="muted" style="padding:12px">' + (d.listErr ? esc(d.listErr) : 'No backups here yet. Use Backup now first, or choose a file below.') + '</div>';
      d.list && d.list.forEach(function (m) {
        h += '<button type="button" class="lrow rs-row" data-act="rsPick" data-arg="' + esc(m.name) + '"' + (d.busy ? ' disabled' : '') + '><span class="ell" style="flex:1;min-width:0"><b class="ell" style="display:block">' + esc(m.name) + '</b>' +
          '<small class="muted">' + esc(B.dt(m.modifiedMs)) + ' · ' + esc(B.size(m.size)) + '</small></span>' + (m.auto ? '<span class="pill Saved"><i></i>Auto</span>' : '') + '</button>';
      });
      h += '</div><div style="margin-top:12px"><button type="button" class="btn" data-act="rsFile"' + (d.busy ? ' disabled' : '') + '>' + ic('upload', 15) + 'Choose a backup file…</button></div>' +
        (d.busy ? '<p class="note" style="margin-top:10px">Reading the file…</p>' : '');
    } else {
      h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><button type="button" class="btn ghost sm" data-act="rsBack"' + (d.busy ? ' disabled' : '') + '>← Back</button><b class="ell" style="min-width:0">' + esc(d.src.label) + '</b></div>';
      if (p.needsPassphrase) {
        h += '<p class="note" style="margin:0 0 10px">This backup is protected with a password.</p>' + U.field('pass', 'Backup password', U.text('pass', f.pass, { type: 'password', max: 256 }));
      } else {
        var pv = d.preview, kindTxt = p.kind === 'local' ? 'Made on this PC (only this Windows user can restore its passwords and cookies)' : p.kind === 'portable-plain' ? 'Portable backup without passwords and cookies' : 'Portable backup with passwords and cookies';
        h += '<div class="rs-sum"><div>' + esc(kindTxt) + '</div>' + (p.createdAt ? '<small class="muted">Saved ' + esc(B.dt(p.createdAt)) + (p.app ? ' · v' + esc(p.app) : '') + '</small>' : '') + '</div>' +
          '<div class="rs-nums"><div><b>' + pv.add + '</b><span>new accounts</span></div><div><b>' + pv.skip + '</b><span>already in the list</span></div><div><b>' + pv.groups + '</b><span>groups</span></div><div><b>' + pv.maps + '</b><span>favorite maps</span></div></div>';
        if (p.unreadable) h += '<p class="note warn" style="margin-top:10px">' + p.unreadable + ' saved password/cookie cannot be read on this PC. Those accounts are restored without them.</p>';
        h += '<div class="lbl2" style="margin:14px 0 8px;color:var(--muted-2);font-size:12px;font-weight:600">HOW TO RESTORE</div>' +
          U.seg([['merge', 'Add what is missing'], ['replace', 'Replace everything']], f.mode, 'rsMode', null, 'Restore mode') +
          '<p class="note" style="margin-top:8px">' + (f.mode === 'replace' ? 'Your current accounts, groups, maps and settings are replaced. A copy of what you have now is saved to the Backups folder first.' : 'Accounts with a name you already have are kept as they are. Nothing is overwritten or deleted.') + '</p>';
      }
    }
    h += DLG.errBox(d) + '</div>';
    var go = d.step === 'ready' ? (p.needsPassphrase ? DLG.primaryBtn(d, 'rsUnlock', 'lock', 'Unlock') : DLG.primaryBtn(d, 'submitRestore', 'restore', f.mode === 'replace' ? 'Replace' : 'Restore', f.mode === 'replace')) : '';
    return DLG.modal('Restore backup', h, DLG.cancelBtn(d) + go, false);
  };
  DLG.PRIMARY.restore = 'rsEnter';
  A.rsEnter = function () { var d = rd(); if (d && d.step === 'ready') (d.prep.needsPassphrase ? A.rsUnlock : A.submitRestore)(); };
  A.rsMode = function (m) { var d = rd(); if (!d || d.busy) return; d.form.mode = m === 'replace' ? 'replace' : 'merge'; ACM.render(); };

  A.openBackupFolder = function () {
    if (!ACM.isTauri) return ACM.toast('Opening folders works in the desktop app only');
    ACM.api.openFolder('backups').then(null, function (e) { ACM.toast(ACM.errText(e)); });
  };
})();
