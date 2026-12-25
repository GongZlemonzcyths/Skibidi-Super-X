/* ล็อกโปรแกรมด้วย PIN (วันที่ 7)
   - PIN เก็บเป็น hash ในฝั่ง Rust (lock.json) หน้าจอไม่เห็น hash และไม่เก็บ PIN
   - ล็อก = ไม่วาดเนื้อหาของโปรแกรมเลย (ไม่ใช่แค่เอาแผ่นมาปิด) เห็นแค่หน้าใส่ PIN
   - ล็อกเมื่อ: เปิดโปรแกรม, ไม่ได้ใช้ตามเวลา, กด Lock now, ซ่อนลงถาดระบบ
   - นี่คือล็อกหน้าจอ ไม่ใช่การเข้ารหัสข้อมูล (บอกผู้ใช้ตรงๆ ในหน้า Settings) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, A = ACM.actions, DLG = ACM.dialogs;
  var L = (ACM.lock = { locked: false, has: false, last: Date.now(), CHECK: 15000, waitUntil: 0, help: false, _tick: null });

  function st() { return ACM.S.store.settings; }

  // ล็อกทำงานอยู่ = เปิดสวิตช์ และมี PIN จริงในฝั่ง Rust
  L.enabled = function () { return !!(ACM.S && st().lock && L.has); };

  L.refresh = function () {
    return ACM.api.lockStatus().then(function (r) {
      L.has = !!r.hasPin;
      L.waitUntil = r.waitSecs ? Date.now() + r.waitSecs * 1000 : 0;
      return r;
    }, function () { L.has = false; return { hasPin: false, waitSecs: 0 }; });
  };

  // ตอนเปิดโปรแกรม: ถ้าเปิดล็อกไว้ ให้ล็อกก่อนวาดอะไรทั้งนั้น  (สวิตช์เปิดแต่ไม่มี PIN = ไฟล์ lock.json หาย -> ปิดสวิตช์ให้ตรงกับความจริง)
  L.boot = function () {
    if (!ACM.isTauri) { if (st().lock) { st().lock = false; ACM.save(); } return Promise.resolve(); }
    return L.refresh().then(function () {
      if (L.has) { if (!st().lock) { st().lock = true; ACM.save(); } L.locked = true; ACM._focusId = 'lockpin'; }
      else if (st().lock) { st().lock = false; ACM.save(); ACM.S.ui.lockLost = true; }
    });
  };

  L.lockNow = function () {
    if (!L.enabled() || L.locked) return false;
    L.locked = true; L.help = false;
    ACM.S.ui.dlg = null;
    if (ACM.hideRevealed) ACM.hideRevealed();
    if (ACM.login && ACM.login.stop) ACM.login.stop();
    ACM._focusId = 'lockpin';
    L._force = true; ACM.render(); L._force = false;
    return true;
  };
  A.lockNow = function () { if (!L.lockNow()) ACM.toast(L.has ? 'Already locked' : 'Turn on Program lock in Settings first'); };

  /* ---------- หน้าใส่ PIN ---------- */
  L.screen = function () {
    var info = (ACM.S.info && ACM.S.info.dataDir) || '';
    return '<div class="lockwrap"><div class="lockbox" role="dialog" aria-modal="true" aria-labelledby="lk-title">' +
      '<div class="lk-logo">' + ic('lock', 26) + '</div><h1 id="lk-title">Program locked</h1><p>Enter your PIN to open Skibidi Super X Account Manager</p>' +
      '<input id="lockpin" class="pin-in" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="PIN" data-input="lockpin">' +
      '<div class="lk-err" id="lk-err" role="alert"></div>' +
      '<button type="button" class="btn primary block" id="lk-btn" data-act="unlock">Unlock</button>' +
      '<div class="lk-forgot"><button type="button" data-act="lockHelp">Forgot your PIN?</button></div>' +
      (L.help ? '<div class="lk-help">There is no PIN recovery, on purpose. To remove the lock, close the app, then delete the file <b>lock.json</b> in the data folder below and open the app again. Your accounts are not changed.<div class="mono" style="margin-top:6px;word-break:break-all">' + esc(info) + '</div></div>' : '') +
      '</div></div>';
  };
  A.lockHelp = function () { L.help = !L.help; L._force = true; ACM._focusId = 'lockpin'; ACM.render(); L._force = false; };
  ACM.inputs.lockpin = function (v, el) { var c = v.replace(/\D/g, ''); if (c !== v) el.value = c; };

  function setErr(t) { var e = document.getElementById('lk-err'); if (e) e.textContent = t ? ACM.i18n.t(t) : ''; }
  function setBusy(b) { var x = document.getElementById('lk-btn'); if (x) x.disabled = !!b; }

  // นับถอยหลังตอนโดนบังคับรอ
  function countdown() {
    clearInterval(L._tick);
    function tick() {
      var s = Math.ceil((L.waitUntil - Date.now()) / 1000);
      if (s <= 0 || !L.locked) { clearInterval(L._tick); setErr(''); setBusy(false); return; }
      setErr('Too many wrong PINs. Try again in ' + s + ' s'); setBusy(true);
    }
    tick();
    if (L.waitUntil > Date.now()) L._tick = setInterval(tick, 1000);
  }
  L.afterRender = function () { if (L.locked && L.waitUntil > Date.now()) countdown(); };

  A.unlock = function () {
    if (!L.locked || L.busy) return;
    var inp = document.getElementById('lockpin');
    var pin = inp ? inp.value : '';
    if (L.waitUntil > Date.now()) return countdown();
    if (!pin) { setErr('Enter your PIN'); return; }
    L.busy = true; setBusy(true); setErr('');
    ACM.api.lockVerify(pin).then(function () {
      L.busy = false; L.locked = false; L.last = Date.now(); L.waitUntil = 0; L.help = false;
      ACM._resetScroll = false;
      ACM.render();
      if (ACM.security && ACM.security._pending) setTimeout(function () { ACM.security.notifyCheck(); }, 1200);
    }, function (e) {
      L.busy = false; setBusy(false);
      var el = document.getElementById('lockpin'); if (el) { el.value = ''; el.focus(); }
      if (e && e.code === 'wait') { L.waitUntil = Date.now() + (e.waitSecs || 30) * 1000; countdown(); }
      else setErr(e && e.code === 'wrong' ? e.message : ACM.errText(e));
    });
  };
  document.addEventListener('keydown', function (e) {
    if (L.locked && e.key === 'Enter' && e.target && e.target.id === 'lockpin') { e.preventDefault(); A.unlock(); }
  });

  /* ---------- ล็อกเมื่อไม่ได้ใช้ ---------- */
  ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'].forEach(function (n) {
    document.addEventListener(n, function () { L.last = Date.now(); }, { passive: true, capture: true });
  });
  L.idleMs = function () {
    var v = String(st().lockAfter || ''), m = /^(\d+)\s*min/.exec(v);
    return m ? Number(m[1]) * 60000 : 0; // Never -> 0 = ไม่ล็อกเอง
  };
  L.idleTick = function () {
    if (!L.enabled() || L.locked) return;
    var ms = L.idleMs();
    if (ms && Date.now() - L.last >= ms) L.lockNow();
  };
  L.start = function () { setInterval(L.idleTick, L.CHECK); };

  /* ---------- ตั้ง / เปลี่ยน / ปิด PIN ---------- */
  function pd() { var d = ACM.S.ui.dlg; return d && d.type === 'pin' ? d : null; }
  A.lockToggle = function () {
    if (!ACM.isTauri) return ACM.toast('Program lock works in the desktop app only');
    if (L.enabled()) DLG.open('pin', { mode: 'off', form: { cur: '', pin: '', pin2: '' } }, 'f-cur');
    else DLG.open('pin', { mode: 'set', form: { cur: '', pin: '', pin2: '' } }, 'f-pin');
  };
  A.changePin = function () {
    if (!L.enabled()) return A.lockToggle();
    DLG.open('pin', { mode: 'change', form: { cur: '', pin: '', pin2: '' } }, 'f-cur');
  };
  DLG.types.pin = function (d) {
    var f = d.form, m = d.mode, h = '<div class="modal-body"><div class="pinfields">';
    if (m === 'off') h += '<p class="note" style="margin:0">Enter your PIN to turn the lock off. The PIN is deleted.</p>';
    else h += '<p class="note" style="margin:0">Choose 4 to 8 digits. This keeps people at your PC out of the app. It does not encrypt your data, and there is no PIN recovery.</p>';
    if (m !== 'set') h += U.field('cur', m === 'off' ? 'PIN' : 'Current PIN', U.text('cur', f.cur, { type: 'password', max: 8, ph: 'Current PIN' }));
    if (m !== 'off') h += U.field('pin', 'New PIN', U.text('pin', f.pin, { type: 'password', max: 8, ph: '4 to 8 digits' })) +
      U.field('pin2', 'Repeat the new PIN', U.text('pin2', f.pin2, { type: 'password', max: 8 }));
    h += '</div>' + DLG.errBox(d) + '</div>';
    var title = m === 'set' ? 'Set a PIN' : m === 'change' ? 'Change PIN' : 'Turn off Program lock';
    return DLG.modal(title, h, DLG.cancelBtn(d) + DLG.primaryBtn(d, 'submitPin', m === 'off' ? 'lock' : 'check', m === 'off' ? 'Turn off' : 'Save PIN', m === 'off'), false);
  };
  DLG.PRIMARY.pin = 'submitPin';
  A.submitPin = function () {
    var d = pd(); if (!d || d.busy) return;
    var f = d.form, m = d.mode;
    var okPin = function (p) { return /^\d{4,8}$/.test(p); };
    if (m !== 'set' && !okPin(f.cur)) return DLG.fail(d, 'Enter your current PIN (4 to 8 digits)');
    if (m !== 'off') {
      if (!okPin(f.pin)) return DLG.fail(d, 'The new PIN must be 4 to 8 digits');
      if (f.pin !== f.pin2) return DLG.fail(d, 'The two PINs are not the same');
    }
    d.busy = true; d.error = ''; ACM.render();
    var p = m === 'off' ? ACM.api.lockClear(f.cur) : ACM.api.lockSetPin(m === 'set' ? null : f.cur, f.pin);
    p.then(function () {
      ACM.S.ui.dlg = null;
      L.has = m !== 'off'; st().lock = L.has; L.last = Date.now(); L.waitUntil = 0;
      ACM.log('Security', '', m === 'set' ? 'Program lock turned on' : m === 'change' ? 'Program PIN changed' : 'Program lock turned off');
      ACM.save();
      ACM.toast(m === 'set' ? 'Program lock is on' : m === 'change' ? 'PIN changed' : 'Program lock is off');
    }, function (e) {
      if (e && e.code === 'wait') return DLG.fail(d, e.message);
      DLG.fail(d, ACM.errText(e));
    });
  };
})();
