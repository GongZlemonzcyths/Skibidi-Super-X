/* เปิดเกมด้วยบัญชีที่บันทึกไว้ (วันที่ 3)
   - หน้าต่าง "Launch": เลือกบัญชี + เลือกแมพ (แมพของแต่ละบัญชี หรือแมพเดียวกันทุกบัญชี) + ดีเลย์ระหว่างบัญชี
   - ตัวรัน: เปิดทีละบัญชี รอตามดีเลย์ ยกเลิกได้ แถบความคืบหน้าแสดงทุกหน้า
   - cookie ถูกถอดรหัสในฝั่ง Rust เท่านั้น ฝั่งนี้ส่งแค่ข้อความที่เข้ารหัสไปให้ */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, DLG = ACM.dialogs;
  var L = (ACM.launch = {});
  var LIST_LIMIT = 300;

  L.MIN_DELAY = D.DELAY.min;      // ห้ามถี่กว่านี้ (กัน Roblox จำกัดความถี่)
  L.TICK = 1000;                  // ms ต่อวินาทีของตัวนับถอยหลัง (ปรับได้ตอนเทสต์)
  L.LAUNCHING_MS = 90000;         // แสดงสถานะ Launching นานเท่านี้ ถ้าเจอ Roblox client จริงก่อน จะเปลี่ยนเป็น Running (clients.js)

  function dlg() { return ACM.S && ACM.S.ui.dlg; }
  function active() { var r = ACM.S.ui.run; return r && !r.done ? r : null; }
  L.active = active;
  function waiting(run) { return run.items.filter(function (i) { return i.state === 'wait'; }); }
  // เปิดได้ = มีการเข้าสู่ระบบบันทึกไว้ หรือมีรหัสผ่านให้ล็อกอินให้
  L.usable = function (a) { return !!(a && (a.secret.cookie || ACM.login.canAuto(a))); };

  /* ---------- แผน: บัญชีไหนเปิดได้ / ข้ามเพราะอะไร ---------- */
  // o = {mode: 'saved' | 'pick', target, targetName}
  L.plan = function (ids, o) {
    o = o || {};
    return ids.map(function (id) {
      var a = D.byId(id);
      if (!a) return null;
      var it = { id: a.id, name: a.name, target: '', mapName: '', skip: '' };
      if (!L.usable(a)) it.skip = 'No password saved';
      else if (D.status(a) === 'Launching') it.skip = 'Already launching';
      else if (D.status(a) === 'Running') it.skip = 'Already running';
      else {
        var m = o.mode === 'pick' ? { target: String(o.target || '').trim(), name: o.targetName || '' } : D.effectiveMap(a);
        if (!m.target) it.skip = 'No map set';
        else if (!D.validTarget(m.target)) it.skip = 'Map link is not valid';
        else { it.target = m.target; it.mapName = m.name || ''; }
      }
      return it;
    }).filter(Boolean);
  };

  function mapLabel(item) {
    if (item.mapName) return item.mapName;
    var t = String(item.target);
    return /^\d+$/.test(t) ? 'Place ' + t : 'a Roblox link';
  }

  /* ---------- ตัวรัน ---------- */
  L.start = function (plan, delay) {
    if (active()) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    var items = plan.map(function (p) { return { id: p.id, name: p.name, target: p.target, mapName: p.mapName, state: p.skip ? 'skip' : 'wait', msg: p.skip }; });
    if (!items.some(function (i) { return i.state === 'wait'; })) {
      var why = items.slice(0, 3).map(function (i) { return i.name + ': ' + i.msg; }).join(' · ');
      return ACM.toast('Nothing to launch. ' + why);
    }
    ACM.S.ui.run = { items: items, delay: Math.max(L.MIN_DELAY, Number(delay) || 0), done: false, stop: false, countdown: 0, timer: null };
    ACM.render();
    next();
  };

  function finish() {
    var run = ACM.S.ui.run;
    if (!run || run.done) return;
    clearTimeout(run.timer);
    run.timer = null; run.countdown = 0; run.done = true;
    var ok = run.items.filter(function (i) { return i.state === 'ok'; }).length;
    var bad = run.items.filter(function (i) { return i.state === 'error'; }).length;
    if (run.items.length > 1) {
      ACM.log('Launch', '', 'Launch finished: ' + ok + ' launched' + (bad ? ', ' + bad + ' failed' : '') + (run.stop ? ', cancelled' : ''));
    }
    ACM.save();
    ACM.render();
  }

  function pause(run, secs, cb) {
    if (secs <= 0) return cb();
    run.countdown = secs;
    ACM.render();
    (function tick() {
      run.timer = setTimeout(function () {
        if (ACM.S.ui.run !== run || run.stop || run.done) return;
        run.countdown -= 1;
        if (run.countdown <= 0) { run.countdown = 0; run.timer = null; return cb(); }
        var el = document.getElementById('run-count');
        if (el) el.textContent = String(run.countdown);
        tick();
      }, L.TICK);
    })();
  }

  function next() {
    var run = ACM.S.ui.run;
    if (!run || run.done) return;
    if (run.stop) return finish();
    var item = waiting(run)[0];
    if (!item) return finish();
    item.state = 'launching';
    ACM.render();
    one(item).then(function (res) {
      if (ACM.S.ui.run !== run || run.done) return;
      if (res === 'stopall') {
        waiting(run).forEach(function (i) { i.state = 'skip'; i.msg = item.stopMsg || 'Stopped: Roblox is limiting requests'; });
        return finish();
      }
      if (run.stop || !waiting(run).length) return finish();
      if (res === 'ok') pause(run, run.delay, next); else next();
    });
  }

  // เปิดบัญชีเดียว -> 'ok' | 'fail' | 'stopall' (ไม่ reject)
  function one(item) {
    var a = D.byId(item.id);
    if (!L.usable(a)) {
      item.state = 'error'; item.msg = 'The account was changed or removed';
      return Promise.resolve('fail');
    }
    // ยังไม่เคยเข้าสู่ระบบ -> ล็อกอินก่อน
    if (!a.secret.cookie) return signIn(item, a).then(function (ok) { return ok ? send(item, a, false) : 'fail'; });
    return send(item, a, ACM.login.canAuto(a));
  }

  // เปิดหน้าล็อกอินที่กรอกรหัสให้ -> true เมื่อสำเร็จ
  function signIn(item, a) {
    item.msg = 'Sign in on the Roblox window that opened';
    return ACM.login.signIn(a.id, 'launch').then(function (r) {
      item.msg = '';
      if (r.ok && !(ACM.S.ui.run && ACM.S.ui.run.stop)) return true;
      var stopped = ACM.S.ui.run && ACM.S.ui.run.stop;
      item.state = stopped ? 'cancelled' : 'error';
      item.msg = stopped ? 'Cancelled' : r.message;
      item.signInFailed = true; // ต้องให้คนทำ: Rejoin จะไม่เปิดหน้าล็อกอินซ้ำเอง
      if (!stopped) ACM.log('Error', a.name, 'Sign-in failed: ' + r.message);
      return false;
    });
  }

  // retry = ถ้าการเข้าสู่ระบบหมดอายุ ล็อกอินใหม่แล้วลองอีกครั้งเดียว
  function send(item, a, retry) {
    D.runtime[a.id] = { state: 'launching', until: Date.now() + L.LAUNCHING_MS, since: Date.now() };
    setTimeout(function () { ACM.render(); }, L.LAUNCHING_MS + 100);
    ACM.render();
    // Multi-Instance: ต้องถือ lock ก่อน ไม่งั้น Roblox จะปิดหน้าต่างเดิมแทนการเปิดใหม่
    return (ACM.multi ? ACM.multi.ensure() : Promise.resolve(true)).then(function (ready) {
      if (!ready) return Promise.reject({ code: 'multi_blocked', message: 'Roblox is already open without the Multi-Instance lock. Close all Roblox windows, or turn Multi-Instance off' });
      return ACM.api.launch(a.secret.cookie, item.target);
    }).then(function (r) {
      a.lastLaunch = Date.now();
      a.expired = false;
      var ui = ACM.S.store.ui; // จำแมพที่เปิดล่าสุด ไว้เปิดกลับตอนรีสตาร์ทจอค้าง (watch.js)
      ui.lastTarget = ui.lastTarget || {};
      ui.lastTarget[a.id] = { target: item.target, name: item.mapName };
      item.state = 'ok';
      item.msg = (r && r.private ? 'Private server · ' : '') + mapLabel(item) + (r && r.warning ? ' · ' + r.warning : '');
      ACM.log('Launch', a.name, 'Launched ' + mapLabel(item) + (r && r.private ? ' (private server)' : '') + (r && r.warning ? ' · ' + r.warning : ''));
      ACM.save();
      if (ACM.clients) ACM.clients.refresh();
      return 'ok';
    }, function (e) {
      delete D.runtime[a.id];
      var code = e && e.code, msg = ACM.errText(e);
      if (code === 'cookie_invalid') {
        a.expired = true;
        var run = ACM.S.ui.run;
        if (retry && !(run && run.stop)) {
          ACM.save();
          return signIn(item, a).then(function (ok) { return ok ? send(item, a, false) : 'fail'; });
        }
        msg += ' (or open Edit and use "Log in with Roblox")';
      }
      item.state = 'error'; item.msg = msg;
      if (code !== 'preview') ACM.log('Error', a.name, 'Launch failed: ' + msg);
      ACM.save();
      if (code === 'multi_blocked') { item.stopMsg = 'Stopped: close Roblox first'; return 'stopall'; }
      return code === 'rate_limited' ? 'stopall' : 'fail';
    });
  }

  A.runCancel = function () {
    var run = active();
    if (!run) return;
    run.stop = true;
    clearTimeout(run.timer);
    run.timer = null; run.countdown = 0;
    waiting(run).forEach(function (i) { i.state = 'cancelled'; i.msg = 'Cancelled'; });
    var lg = ACM.login.state();
    if (lg && lg.mode === 'launch') ACM.login.stop();
    // ถ้ามีบัญชีที่กำลังส่งคำขออยู่ ให้รอผลก่อนแล้ว next() จะปิดงานเอง
    if (!run.items.some(function (i) { return i.state === 'launching'; })) finish(); else ACM.render();
  };
  A.runDismiss = function () { if (ACM.S.ui.run && ACM.S.ui.run.done) { ACM.S.ui.run = null; ACM.render(); } };

  /* ---------- แถบความคืบหน้า (แสดงบนทุกหน้า) ---------- */
  var ICON = {
    ok: '<span class="run-ic ok">' + ic('check', 16) + '</span>',
    error: '<span class="run-ic bad">' + ic('close', 16) + '</span>',
    skip: '<span class="run-ic warn">' + ic('minus', 16) + '</span>',
    cancelled: '<span class="run-ic dim">' + ic('minus', 16) + '</span>',
    wait: '<span class="run-ic dim"><i class="run-dot"></i></span>',
    launching: '<span class="run-ic"><i class="spin"></i></span>'
  };
  L.bar = function (S) {
    var run = S.ui.run;
    if (!run) return '';
    var n = function (st) { return run.items.filter(function (i) { return i.state === st; }).length; };
    var ok = n('ok'), bad = n('error'), skip = n('skip'), canc = n('cancelled');
    var total = run.items.length - skip;
    var title = run.done ? (run.stop ? 'Launch cancelled' : 'Launch finished') : 'Launching accounts · ' + (ok + bad + 1 > total ? total : ok + bad + 1) + ' of ' + total;
    var sum = [ok + ' launched'];
    if (bad) sum.push(bad + ' failed');
    if (skip) sum.push(skip + ' skipped');
    if (canc) sum.push(canc + ' cancelled');
    var h = '<div class="panel runbar" role="status" aria-live="polite"><div class="run-head"><b>' + esc(title) + '</b>' +
      '<span class="muted run-sub">' + esc(sum.join(' · ')) + '</span>' +
      (run.countdown > 0 ? '<span class="run-next">Next account in <b id="run-count">' + run.countdown + '</b> s</span>' : '') +
      '<div style="flex:1"></div>' +
      (run.done ? '<button type="button" class="btn sm" data-act="runDismiss">Dismiss</button>' : '<button type="button" class="btn sm danger" data-act="runCancel">Cancel</button>') +
      '</div><div class="run-list">';
    run.items.forEach(function (i) {
      h += '<div class="run-row">' + ICON[i.state] + '<b class="ell">' + esc(i.name) + '</b><span class="ell muted">' + esc(i.msg || (i.state === 'wait' ? 'Waiting' : i.state === 'launching' ? 'Contacting Roblox…' : '')) + '</span></div>';
    });
    return h + '</div></div>';
  };

  /* ---------- หน้าต่าง Launch ---------- */
  // o = {title, mode, target, targetName, delay, checked: {id: bool}, note}
  L.openDialog = function (ids, o) {
    o = o || {};
    var checked = {};
    ids.forEach(function (id) {
      var a = D.byId(id);
      checked[id] = L.usable(a) && (o.checked ? !!o.checked[id] : true);
    });
    var delay = o.delay != null ? o.delay : D.cleanDelay(ACM.S.store.settings.launchDelay);
    DLG.open('launch', {
      title: o.title || 'Launch', ids: ids.slice(0, LIST_LIMIT), more: Math.max(0, ids.length - LIST_LIMIT), note: o.note || '',
      form: { mode: o.mode || 'saved', target: o.target || '', targetName: o.targetName || '', remember: false, delay: String(delay == null ? 5 : delay), checked: checked }
    }, null);
  };

  function plansFor(d) {
    var f = d.form;
    return L.plan(d.ids, { mode: f.mode, target: f.target, targetName: f.targetName });
  }
  // ในโหมดเลือกแมพที่ยังไม่ได้กรอกลิงก์ ไม่ถือว่า "ไม่มีแมพ" (ผู้ใช้กำลังจะกรอก)
  function hintOf(d, p) {
    var f = d.form;
    if (f.mode === 'pick' && !String(f.target).trim() && p.skip === 'No map set') return '';
    return p.skip;
  }

  DLG.types.launch = function (d) {
    var f = d.form, pick = f.mode === 'pick';
    var plan = plansFor(d), go = 0, skipped = 0;
    var rows = '';
    plan.forEach(function (p) {
      var hint = hintOf(d, p), on = !!f.checked[p.id];
      var a = D.byId(p.id);
      var cannot = !L.usable(a);
      if (on) { if (hint) skipped++; else go++; }
      var sub = hint ? '<small class="warn">' + esc(hint) + '</small>' : (pick ? '' : '<small class="muted">' + esc(p.mapName || (p.target ? mapLabel(p) : '')) + '</small>');
      rows += '<label class="lrow' + (cannot ? ' off' : '') + '"><input type="checkbox" id="lchk-' + esc(p.id) + '"' + (on ? ' checked' : '') + (cannot ? ' disabled' : '') + ' data-change="lchk" data-arg="' + esc(p.id) + '">' +
        U.avatar(a) + '<span class="ell" style="flex:1;min-width:0"><b class="ell" style="display:block">' + esc(p.name) + '</b>' + sub + '</span></label>';
    });

    var h = '<div class="modal-body scroll">' + (d.note ? '<p class="note" style="margin:0 0 10px">' + esc(d.note) + '</p>' : '') +
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><span class="lbl2" style="margin:0;color:var(--muted-2);font-size:12px;font-weight:600">ACCOUNTS</span>' +
      '<span><button type="button" class="btn ghost sm" data-act="lAll">All</button><button type="button" class="btn ghost sm" data-act="lNone">None</button></span></div>' +
      '<div class="lbox">' + (rows || '<div class="muted" style="padding:12px">No accounts.</div>') + '</div>' +
      (d.more ? '<div class="muted small" style="margin-top:6px">Showing the first ' + LIST_LIMIT + ' accounts (' + d.more + ' more not listed).</div>' : '') +
      '<div style="margin-top:14px"><div class="lbl2" style="margin-bottom:8px;color:var(--muted-2);font-size:12px;font-weight:600">MAP</div>' +
      U.seg([['saved', "Each account's own map"], ['pick', 'One map for all']], f.mode, 'lMode', null, 'Which map to open') + '</div>';
    if (pick) {
      h += '<div class="grid2" style="margin-top:12px">' +
        (ACM.S.store.maps.length ? '<div style="grid-column:1/-1">' + U.field('fav', 'Favorite map', U.favSelect('f-fav', 'favPick', 'Choose a favorite map')) + '</div>' : '') +
        '<div style="grid-column:1/-1">' + U.field('target', 'Place ID or Roblox link', U.text('target', f.target, { ph: 'e.g. 2753915549 or a private server link' }),
          f.targetName ? 'Favorite: ' + f.targetName : 'A game page link, a private server link or just the Place ID') + '</div></div>' +
        U.check('remember', f.remember, 'Remember this map on the chosen accounts');
    } else {
      h += '<p class="note">Accounts with no map of their own use their favorite map of the same name, then the default map of their group.</p>';
    }
    if (go > 1) {
      h += '<div style="margin-top:12px;max-width:260px">' + U.field('delay', 'Wait between accounts (seconds)', U.text('delay', f.delay, { ph: String(L.MIN_DELAY) + ' or more' }),
        'At least ' + L.MIN_DELAY + ' seconds so Roblox does not limit you') + '</div>';
    }
    h += '<div class="sum" style="margin-top:12px"><b class="ok">' + go + ' will launch</b>' + (skipped ? ' · <span class="warn">' + skipped + ' skipped</span>' : '') + '</div>' +
      DLG.errBox(d) + '</div>';
    return DLG.modal(d.title, h, DLG.cancelBtn(d) + DLG.primaryBtn(d, 'submitLaunch', 'play', go > 1 ? 'Launch ' + go : 'Launch'), true);
  };
  DLG.PRIMARY.launch = 'submitLaunch';

  ACM.changes.lchk = function (id, el) {
    var d = dlg();
    if (!d || d.type !== 'launch') return;
    d.form.checked[id] = el.checked;
    ACM.render();
  };
  function setAll(v) {
    var d = dlg();
    if (!d || d.type !== 'launch') return;
    d.ids.forEach(function (id) { var a = D.byId(id); d.form.checked[id] = v && L.usable(a); });
    ACM.render();
  }
  A.lAll = function () { setAll(true); };
  A.lNone = function () { setAll(false); };
  A.lMode = function (v) {
    var d = dlg();
    if (!d || d.type !== 'launch') return;
    d.form.mode = v === 'pick' ? 'pick' : 'saved';
    d.error = '';
    ACM._focusId = v === 'pick' ? 'f-target' : null;
    ACM.render();
  };

  A.submitLaunch = function () {
    var d = dlg();
    if (!d || d.type !== 'launch' || d.busy) return;
    var f = d.form, pick = f.mode === 'pick';
    if (active()) return DLG.fail(d, 'A launch is already running. Wait for it or cancel it first');
    var target = String(f.target || '').trim();
    if (pick) {
      if (!target) return DLG.fail(d, 'Enter a Place ID or a Roblox link, or choose a favorite map');
      if (!D.validTarget(target)) return DLG.fail(d, 'The map must be a Place ID (digits) or an https://…roblox.com link');
    }
    var ids = d.ids.filter(function (id) { return f.checked[id]; });
    if (!ids.length) return DLG.fail(d, 'Choose at least one account');
    var plan = L.plan(ids, { mode: f.mode, target: target, targetName: f.targetName });
    var go = plan.filter(function (p) { return !p.skip; });
    if (!go.length) return DLG.fail(d, 'Nothing can launch: ' + plan.slice(0, 3).map(function (p) { return p.name + ' (' + p.skip + ')'; }).join(', '));
    var delay = 0;
    if (go.length > 1) {
      var raw = String(f.delay).trim();
      if (!/^\d{1,3}$/.test(raw) || Number(raw) < L.MIN_DELAY) return DLG.fail(d, 'Wait at least ' + L.MIN_DELAY + ' seconds between accounts (a whole number)');
      if (Number(raw) > D.DELAY.max) return DLG.fail(d, 'The wait can be at most ' + D.DELAY.max + ' seconds');
      delay = Number(raw);
    }
    if (pick && f.remember) {
      var nm = f.targetName || (/^\d+$/.test(target) ? 'Place ' + target : 'Custom link');
      go.forEach(function (p) {
        var a = D.byId(p.id);
        if (a) { a.mapName = D.str(nm, D.LIMITS.map); a.mapTarget = target; }
      });
      ACM.save();
    }
    ACM.S.ui.dlg = null;
    L.start(plan, delay);
  };

  /* ---------- จุดเริ่มต้นจากปุ่มต่างๆ ---------- */
  // ปุ่ม Launch ของบัญชีเดียว: ถ้ามี cookie และแมพ เปิดเลย ไม่งั้นถามแมพ
  A.launch = function (id) {
    var a = D.byId(id);
    if (!a) return;
    var st = D.status(a);
    if (st === 'Running') return ACM.clients.focusAccount(a.id);
    if (st === 'Launching') return ACM.toast(a.name + ' is already launching');
    if (active()) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    if (!L.usable(a)) return ACM.toast(a.name + ' has no password saved. Open Edit and add it, or use "Log in with Roblox"');
    var m = D.effectiveMap(a);
    if (m.target && D.validTarget(m.target)) return L.start(L.plan([a.id], { mode: 'saved' }), 0);
    L.openDialog([a.id], { title: 'Launch ' + a.name, mode: 'pick', note: a.name + ' has no map yet. Pick one to open.' });
  };
  A.launchSel = function () {
    var ids = D.selected(D.view('acc')).map(function (a) { return a.id; });
    if (!ids.length) return ACM.toast('Select at least one account first');
    if (active()) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    L.openDialog(ids, { title: ids.length === 1 ? 'Launch ' + D.byId(ids[0]).name : 'Launch ' + ids.length + ' accounts' });
  };
  // เปิดแมพโปรดด้วยบัญชีที่เลือก
  A.launchFav = function (id) {
    var m = D.favById(id);
    if (!m) return;
    var all = D.list().slice().sort(function (x, y) { return x.name.toLowerCase().localeCompare(y.name.toLowerCase()); });
    if (!all.length) return ACM.toast('Add accounts first');
    if (!all.some(L.usable)) return ACM.toast('No account has a password saved yet. Open Edit on an account and add it');
    if (active()) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    var sel = ACM.S.ui.sel || {}, checked = {};
    all.forEach(function (a) { if (sel[a.id]) checked[a.id] = true; });
    L.openDialog(all.map(function (a) { return a.id; }), { title: 'Launch ' + m.name, mode: 'pick', target: m.target, targetName: m.name, checked: checked, note: 'Choose the accounts that should join this map.' });
  };
})();
