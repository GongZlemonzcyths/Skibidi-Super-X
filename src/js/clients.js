/* Roblox client ที่เปิดอยู่จริง (วันที่ 4)
   - ถาม Rust ทุก 2-6 วินาที: มี RobloxPlayerBeta.exe กี่ตัว, CPU/RAM ของแต่ละตัว, ของทั้งเครื่อง
   - จับคู่ client กับบัญชี: (1) ที่เคยจับคู่ไว้แล้ว (จำข้ามการเปิดโปรแกรมใหม่) (2) ตามลำดับการสั่งเปิดของแอปนี้
     (3) ที่เหลือเป็น "Unknown client" ให้ผู้ใช้เลือกบัญชีเอง — เราไม่อ่านหน่วยความจำของ Roblox จึงบอกไม่ได้ 100% ว่าตัวไหนเป็นของใคร
   - ตัวเลขที่เปลี่ยนทุกรอบ (CPU/RAM/เวลา) อัปเดตตรงจุด ไม่วาดทั้งหน้าใหม่ เพื่อไม่ให้ปุ่มกระตุกหรือคลิกหลุด
   - ปุ่ม Focus / Close / Restart / Arrange */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, DLG = ACM.dialogs;
  var C = (ACM.clients = {});

  C.FAST = 2500;        // ms ระหว่างรอบ เมื่ออยู่หน้า Dashboard/Multi หรือกำลังเปิดเกม
  C.SLOW = 6000;
  C.HIDDEN = 15000;     // หน้าต่างแอปถูกซ่อน
  C.MATCH_MS = 75000;   // process ต้องเริ่มภายในเวลานี้หลังสั่งเปิด จึงจะจับคู่กับบัญชีนั้น
  C.SLACK = 800;        // เผื่อความคลาดเคลื่อนของนาฬิกา

  C.state = { list: [], system: null, ok: true, err: '', loaded: false, at: 0 };
  var sig = '', timer = null, busy = false, listeners = { closed: [], sample: [] };

  C.on = function (ev, fn) { if (listeners[ev]) listeners[ev].push(fn); };
  function emit(ev, a) { (listeners[ev] || []).forEach(function (fn) { try { fn(a); } catch (e) { ACM.reportError('js', 'clients listener: ' + ACM.errText(e)); } }); }

  function key(c) { return c.pid + ':' + c.startedMs; }
  C.key = key;
  C.find = function (k) { return C.state.list.filter(function (c) { return key(c) === k; })[0] || null; };
  C.ofAccount = function (id) { var r = D.runtime[id]; return r && r.state === 'running' ? C.find(r.key) : null; };
  function ownerId(c) {
    var k = key(c), ids = Object.keys(D.runtime);
    for (var i = 0; i < ids.length; i++) { var r = D.runtime[ids[i]]; if (r && r.state === 'running' && r.key === k) return ids[i]; }
    return '';
  }
  C.owner = function (c) { var id = ownerId(c); return id ? D.byId(id) : null; };

  function clientMap() {
    var ui = ACM.S.store.ui;
    if (!ui.clientMap || typeof ui.clientMap !== 'object' || Array.isArray(ui.clientMap)) ui.clientMap = {};
    return ui.clientMap;
  }

  /* ---------- รูปแบบตัวเลข ---------- */
  C.fmtCpu = function (v) { return v == null ? '—' : (v < 10 ? v.toFixed(1) : String(Math.round(v))) + '%'; };
  C.fmtMb = function (mb) { return mb == null ? '—' : mb >= 1024 ? (mb / 1024).toFixed(1) + ' GB' : Math.round(mb) + ' MB'; };
  C.fmtUp = function (ms) {
    var s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60);
    if (m < 60) return m + 'm';
    var h = Math.floor(m / 60);
    return h + 'h ' + (m % 60) + 'm';
  };

  C.stats = function () {
    var st = C.state, cpu = null, ram = 0;
    st.list.forEach(function (c) { if (c.cpu != null) cpu = (cpu || 0) + c.cpu; ram += c.ramMb || 0; });
    return { n: st.list.length, rbCpu: cpu, rbRam: ram, sys: st.system, loaded: st.loaded };
  };

  /* ข้อความของจุดที่อัปเดตสด: data-live="cpu:PID:START" | "ram:…" | "up:…" | "sys-cpu" | "sys-cpu-sub" | "sys-ram" | "sys-ram-sub" */
  C.liveText = function (spec) {
    var i = spec.indexOf(':'), k = i < 0 ? spec : spec.slice(0, i), arg = i < 0 ? '' : spec.slice(i + 1);
    var st = C.stats();
    if (k === 'cpu' || k === 'ram' || k === 'up') {
      var c = C.find(arg);
      if (!c) return '—';
      return k === 'cpu' ? C.fmtCpu(c.cpu) : k === 'ram' ? C.fmtMb(c.ramMb) : C.fmtUp(c.startedMs);
    }
    if (!ACM.isTauri) return k === 'sys-cpu' || k === 'sys-ram' ? '—' : 'Desktop app only';
    if (!st.loaded) return k === 'sys-cpu' || k === 'sys-ram' ? '—' : 'Measuring…';
    if (k === 'sys-cpu') return st.sys && st.sys.cpu != null ? C.fmtCpu(st.sys.cpu) : '—';
    if (k === 'sys-cpu-sub') return 'Roblox ' + C.fmtCpu(st.rbCpu == null ? (st.n ? null : 0) : st.rbCpu);
    if (k === 'sys-ram') return st.sys ? C.fmtMb(st.sys.ramUsedMb) : '—';
    if (k === 'sys-ram-sub') return (st.sys ? 'of ' + C.fmtMb(st.sys.ramTotalMb) + ' · ' : '') + 'Roblox ' + C.fmtMb(st.rbRam);
    return '';
  };
  C.live = function (spec) { return '<span data-live="' + esc(spec) + '">' + esc(C.liveText(spec)) + '</span>'; };
  C.patch = function () {
    var els = document.querySelectorAll('[data-live]');
    for (var i = 0; i < els.length; i++) {
      var t = ACM.i18n.t(C.liveText(els[i].getAttribute('data-live')));   // อัปเดตตรงจุดต้องแปลภาษาเองด้วย
      if (els[i].textContent !== t) els[i].textContent = t;
    }
  };

  /* ---------- รับข้อมูลรอบใหม่จาก Rust แล้วจับคู่กับบัญชี ---------- */
  C.apply = function (snap) {
    var list = snap && Array.isArray(snap.clients) ? snap.clients : [];
    var st = C.state;
    st.list = list; st.system = snap && snap.system ? snap.system : null; st.at = Date.now(); st.ok = true; st.err = ''; st.loaded = true;
    var alive = Object.create(null);
    list.forEach(function (c) { alive[key(c)] = c; });
    var map = clientMap(), dirty = false;

    // 1) บัญชีที่ client หายไปแล้ว
    D.list().forEach(function (a) {
      var r = D.runtime[a.id];
      if (r && r.state === 'running' && !alive[r.key]) {
        delete D.runtime[a.id];
        if (map[r.key]) { delete map[r.key]; dirty = true; }
        if (!r.closing) ACM.log('Launch', a.name, 'Roblox client closed');
        emit('closed', { account: a, planned: !!r.closing });
      }
    });

    // 2) ที่เคยจับคู่ไว้ (รวมที่จำไว้ข้ามการเปิดโปรแกรมใหม่) — ตัวที่หายไปหรือบัญชีถูกลบ ล้างทิ้ง
    var claimed = Object.create(null);
    Object.keys(D.runtime).forEach(function (id) { var r = D.runtime[id]; if (r && r.state === 'running') claimed[r.key] = id; });
    Object.keys(map).forEach(function (k) {
      var a = D.byId(map[k]), c = alive[k];
      if (!c || !a) { delete map[k]; dirty = true; return; }
      var r = D.runtime[a.id];
      if (claimed[k]) return;
      if (r && r.state === 'running') return;      // บัญชีนี้มี client อีกตัวอยู่แล้ว ตัวนี้เป็น Unknown
      D.runtime[a.id] = { state: 'running', pid: c.pid, startedMs: c.startedMs, key: k };
      claimed[k] = a.id;
    });

    // 3) client ใหม่ที่ยังไม่มีเจ้าของ: จับคู่กับบัญชีที่สั่งเปิดไว้ ตามลำดับก่อนหลัง (FIFO)
    var pending = D.list().filter(function (a) { var r = D.runtime[a.id]; return r && r.state === 'launching'; }).sort(function (x, y) {
      return pendSince(D.runtime[x.id]) - pendSince(D.runtime[y.id]);
    });
    list.filter(function (c) { return !claimed[key(c)]; }).sort(function (x, y) { return x.startedMs - y.startedMs; }).forEach(function (c) {
      for (var i = 0; i < pending.length; i++) {
        var a = pending[i], since = pendSince(D.runtime[a.id]);
        if (since - C.SLACK > c.startedMs) continue;            // client เริ่มก่อนสั่งเปิด = ไม่ใช่ของครั้งนี้
        if (c.startedMs - since > C.MATCH_MS) continue;         // นานเกินไป
        D.runtime[a.id] = { state: 'running', pid: c.pid, startedMs: c.startedMs, key: key(c) };
        claimed[key(c)] = a.id;
        map[key(c)] = a.id; dirty = true;
        pending.splice(i, 1);
        ACM.log('Launch', a.name, 'Roblox client is running (PID ' + c.pid + ')');
        break;
      }
    });
    if (dirty) ACM.save();

    // 4) วาดใหม่เฉพาะเมื่อโครงสร้างเปลี่ยน ไม่งั้นอัปเดตตัวเลขตรงจุด
    var next = list.map(function (c) { return key(c) + '=' + (claimed[key(c)] || '') + (c.hasWindow ? 'w' : 'n') + (c.hung ? 'h' : ''); }).join('|') + '#' + (st.system ? 'S' : '-');
    if (next !== sig) { sig = next; ACM.render(); } else C.patch();
    emit('sample', list);
  };
  function pendSince(r) { return r.since || (r.until ? r.until - 90000 : 0); }

  function fail(e) {
    var st = C.state, msg = ACM.errText(e);
    var changed = st.ok || st.err !== msg;
    st.ok = false; st.err = msg;
    if (changed) { ACM.reportError('clients', 'Reading Roblox clients failed: ' + msg); sig = ''; ACM.render(); }
  }

  /* ---------- วนถามเป็นระยะ ---------- */
  C.interval = function () {
    if (document.hidden) return C.HIDDEN;
    var p = ACM.S.page, run = ACM.S.ui.run && !ACM.S.ui.run.done;
    return D.launching().length || run || p === 'multi' || p === 'dashboard' ? C.FAST : C.SLOW;
  };
  function tick() {
    clearTimeout(timer);
    if (busy) return;
    busy = true;
    var s = ACM.S.store.settings;
    ACM.api.listClients(!!s.prio, !!s.saver).then(function (snap) {
      if (ACM.multi) ACM.multi.onClients(snap && snap.clients ? snap.clients.length : -1);
      return C.apply(snap);
    }, fail).then(null, function (e) { ACM.reportError('js', 'clients.apply: ' + ACM.errText(e)); }).then(function () {
      busy = false;
      timer = setTimeout(tick, C.interval());
    });
  }
  C.start = function () {
    if (!ACM.isTauri || C.started) return;
    C.started = true;
    document.addEventListener('visibilitychange', function () { if (!document.hidden) C.refresh(); });
    tick();
  };
  C.refresh = function () { if (!C.started) return; clearTimeout(timer); tick(); };

  /* ---------- แถวในตาราง ---------- */
  function sorted() {
    return C.state.list.slice().sort(function (x, y) {
      var a = C.owner(x), b = C.owner(y);
      if (a && b) return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      if (a) return -1;
      if (b) return 1;
      return x.startedMs - y.startedMs;
    });
  }
  C.sorted = sorted;

  function assignSelect(c) {
    var k = key(c);
    var free = D.list().filter(function (a) { return !(D.runtime[a.id] && D.runtime[a.id].state === 'running'); }).sort(function (x, y) { return x.name.toLowerCase().localeCompare(y.name.toLowerCase()); });
    var h = '<select class="input sel" id="asg-' + esc(k) + '" aria-label="Which account is this client?" data-change="assignClient" data-arg="' + esc(k) + '"><option value="">Which account?</option>';
    free.slice(0, 300).forEach(function (a) { h += '<option value="' + esc(a.id) + '">' + esc(a.name) + '</option>'; });
    return h + '</select>';
  }

  // แถวของหน้า Multi-Instance
  C.multiRows = function () {
    var h = '';
    sorted().forEach(function (c) {
      var k = key(c), a = C.owner(c);
      var who = a ? '<div class="cell-user">' + U.avatar(a) + '<b class="ell mk">' + esc(a.name) + '</b></div>'
        : '<div class="cell-user"><span class="av unk">?</span><div style="min-width:0"><b class="ell" style="display:block">Unknown client</b><small class="muted">PID ' + c.pid + '</small></div></div>';
      var m = a ? D.effectiveMap(a) : null;
      var map = a ? '<span class="ell">' + esc(m.name || (m.target ? (/^\d+$/.test(m.target) ? m.target : 'link') : '—')) + '</span>' : assignSelect(c);
      var act = '<div class="row-acts">' +
        '<button type="button" class="ibtn" title="Bring to front" aria-label="Bring ' + esc(a ? a.name : 'client ' + c.pid) + ' to the front" data-act="focusClient" data-arg="' + esc(k) + '"' + (c.hasWindow ? '' : ' disabled') + '>' + ic('focus', 16) + '</button>' +
        (a ? '<button type="button" class="ibtn" title="Restart: close and open the map again" aria-label="Restart ' + esc(a.name) + '" data-act="askRestartClient" data-arg="' + esc(a.id) + '">' + ic('refresh', 16) + '</button>' +
          '<button type="button" class="ibtn" title="Wrong account? Unlink it" aria-label="Unlink ' + esc(a.name) + '" data-act="unlinkClient" data-arg="' + esc(k) + '">' + ic('user', 16) + '</button>' : '') +
        '<button type="button" class="ibtn red" title="Close this client" aria-label="Close ' + esc(a ? a.name : 'client ' + c.pid) + '" data-act="askCloseClient" data-arg="' + esc(k) + '">' + ic('close', 16) + '</button></div>';
      var status = c.hung ? '<span class="pill Expired"><i></i>Not responding</span>' : U.pill('Running') + (c.hasWindow ? '' : ' <small class="muted">starting…</small>');
      h += '<tr>' + '<td>' + who + '</td><td>' + map + '</td><td>' + status + '</td>' +
        '<td>' + C.live('cpu:' + k) + '</td><td>' + C.live('ram:' + k) + '</td><td>' + C.live('up:' + k) + '</td><td>' + act + '</td></tr>';
    });
    D.launching().forEach(function (a) {
      var m = D.effectiveMap(a);
      h += '<tr><td><div class="cell-user">' + U.avatar(a) + '<b class="ell mk">' + esc(a.name) + '</b></div></td><td><span class="ell">' + esc(m.name || (m.target ? (/^\d+$/.test(m.target) ? m.target : 'link') : '—')) + '</span></td>' +
        '<td>' + U.pill('Launching') + '</td><td class="muted">—</td><td class="muted">—</td><td class="muted">—</td><td></td></tr>';
    });
    return h;
  };

  // รายการสั้นๆ ของ Dashboard
  C.dashList = function () {
    var rows = sorted(), launching = D.launching(), LIMIT = 7;
    if (!rows.length && !launching.length) {
      return '<div class="empty" style="border:0">No Roblox clients are running.<br><span style="font-size:12px">' +
        (ACM.isTauri ? 'Launch an account and it shows up here with its CPU and RAM.' : 'Live monitoring works in the desktop app only.') + '</span></div>';
    }
    var h = '<div class="stack" style="gap:2px">';
    rows.slice(0, LIMIT).forEach(function (c) {
      var k = key(c), a = C.owner(c);
      h += '<div class="member inst">' + (a ? U.avatar(a) : '<span class="av unk">?</span>') +
        '<div class="ell" style="flex:1;min-width:0"><b class="ell" style="display:block">' + esc(a ? a.name : 'Unknown client') + '</b>' +
        '<small class="muted">' + (a ? '' : 'PID ' + c.pid + ' · ') + C.live('cpu:' + k) + ' CPU · ' + C.live('ram:' + k) + ' · ' + C.live('up:' + k) + '</small></div>' +
        '<button type="button" class="btn xs neutral" data-act="focusClient" data-arg="' + esc(k) + '"' + (c.hasWindow ? '' : ' disabled') + '>Focus</button></div>';
    });
    if (rows.length > LIMIT) h += '<button type="button" class="btn ghost sm" data-act="nav" data-arg="multi">+' + (rows.length - LIMIT) + ' more · open Multi-Instance ' + ic('arrow', 14) + '</button>';
    launching.slice(0, Math.max(0, LIMIT - rows.length)).forEach(function (a) {
      h += '<div class="member inst">' + U.avatar(a) + '<b class="ell mk" style="flex:1;min-width:0">' + esc(a.name) + '</b>' + U.pill('Launching') + '</div>';
    });
    return h + '</div>';
  };

  /* ---------- สั่งงาน ---------- */
  C.focus = function (pid) {
    ACM.api.focusClient(pid).then(function (ok) {
      if (!ok) ACM.toast('Windows would not bring the window forward. Click it in the taskbar');
    }, function (e) { ACM.toast(ACM.errText(e)); C.refresh(); });
  };
  C.focusAccount = function (id) {
    var c = C.ofAccount(id);
    if (!c) { ACM.toast('That client is not running any more'); return C.refresh(); }
    C.focus(c.pid);
  };
  A.focusClient = function (k) { var c = C.find(k); if (c) C.focus(c.pid); };

  // ลบการจับคู่ของบัญชีนี้ (ใช้ตอนปิด/ย้าย)
  C.forget = function (id) {
    var r = D.runtime[id];
    if (r && r.key) delete clientMap()[r.key];
    delete D.runtime[id];
    ACM.save();
  };

  A.unlinkClient = function (k) {
    var c = C.find(k), a = c && C.owner(c);
    if (!a) return;
    C.forget(a.id);
    sig = '';
    ACM.toast('Unlinked. Pick the right account for this client in the Map column');
    ACM.render();
  };
  ACM.changes.assignClient = function (k, el) {
    var id = el.value, c = C.find(k), a = id && D.byId(id);
    if (!c || !a) return;
    var old = D.runtime[a.id];
    if (old && old.key) delete clientMap()[old.key];
    D.runtime[a.id] = { state: 'running', pid: c.pid, startedMs: c.startedMs, key: k };
    clientMap()[k] = a.id;
    ACM.log('Launch', a.name, 'Linked to Roblox client PID ' + c.pid);
    ACM.save();
    sig = '';
    ACM.render();
  };

  function closeDlgReady() { var d = ACM.S.ui.dlg; return d && d.type === 'confirm' ? d : null; }

  A.askCloseClient = function (k) {
    var c = C.find(k);
    if (!c) return ACM.toast('That client is already closed');
    var a = C.owner(c);
    DLG.open('confirm', {
      title: 'Close this Roblox client?',
      body: 'This closes ' + (a ? '<b>' + esc(a.name) + '</b>' : 'the Roblox window (PID ' + c.pid + ')') + '. Progress that is not saved in the game is lost.',
      label: 'Close client', danger: true, icon: 'close', act: 'doCloseClient', ids: k
    });
  };
  A.doCloseClient = function (k) {
    var d = closeDlgReady(), c = C.find(k);
    if (!d) return;
    if (!c) { ACM.S.ui.dlg = null; ACM.render(); return ACM.toast('That client is already closed'); }
    var a = C.owner(c);
    if (a && D.runtime[a.id]) D.runtime[a.id].closing = true;
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.closeClient(c.pid, true).then(function (r) {
      ACM.S.ui.dlg = null;
      if (r && r.closed) { ACM.log('Launch', a ? a.name : '', 'Closed the Roblox client from this app' + (r.forced ? ' (forced)' : '')); ACM.toast('Closed ' + (a ? a.name : 'the client')); }
      else ACM.toast('The client did not close');
      C.refresh();
    }, function (e) {
      if (a && D.runtime[a.id]) delete D.runtime[a.id].closing;
      DLG.fail(d, ACM.errText(e));
      C.refresh();
    });
  };

  A.askCloseAll = function () {
    var n = C.state.list.length;
    if (!n) return ACM.toast('No Roblox clients are running');
    DLG.open('confirm', {
      title: 'Close all ' + n + ' Roblox client' + (n > 1 ? 's' : '') + '?',
      body: 'Every Roblox window is closed, including ones this app did not open. Progress that is not saved in the game is lost.',
      label: 'Close all', danger: true, icon: 'close', act: 'doCloseAll', ids: ''
    });
  };
  A.doCloseAll = function () {
    var d = closeDlgReady();
    if (!d) return;
    var todo = C.state.list.slice(), done = 0, bad = 0;
    todo.forEach(function (c) { var a = C.owner(c); if (a && D.runtime[a.id]) D.runtime[a.id].closing = true; });
    d.busy = true; d.error = ''; ACM.render();
    todo.reduce(function (p, c) {
      return p.then(function () { return ACM.api.closeClient(c.pid, true).then(function (r) { if (r && r.closed) done++; else bad++; }, function () { bad++; }); });
    }, Promise.resolve()).then(function () {
      ACM.S.ui.dlg = null;
      ACM.log('Launch', '', 'Closed ' + done + ' Roblox client' + (done === 1 ? '' : 's') + ' from this app' + (bad ? ', ' + bad + ' could not be closed' : ''));
      ACM.toast('Closed ' + done + ' of ' + todo.length);
      C.refresh();
    });
  };

  A.askRestartClient = function (id) {
    var a = D.byId(id), c = a && C.ofAccount(id);
    if (!a || !c) return ACM.toast('That client is not running any more');
    var m = D.effectiveMap(a);
    if (!ACM.launch.usable(a)) return ACM.toast(a.name + ' has no password saved, so it cannot be opened again');
    if (!m.target || !D.validTarget(m.target)) return ACM.toast(a.name + ' has no map to open. Set one in Edit first');
    if (ACM.S.ui.run && !ACM.S.ui.run.done) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    DLG.open('confirm', {
      title: 'Restart ' + a.name + '?',
      body: 'This closes the client and opens <b>' + esc(m.name || 'the saved map') + '</b> again with <b>' + esc(a.name) + '</b>. Progress that is not saved in the game is lost.',
      label: 'Restart', icon: 'refresh', act: 'doRestartClient', ids: id
    });
  };
  A.doRestartClient = function (id) {
    var d = closeDlgReady(), a = D.byId(id), c = a && C.ofAccount(id);
    if (!d) return;
    if (!a || !c) { ACM.S.ui.dlg = null; ACM.render(); return ACM.toast('That client is not running any more'); }
    D.runtime[a.id].closing = true;
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.closeClient(c.pid, true).then(function (r) {
      if (!r || !r.closed) throw new Error('The client did not close, so nothing was restarted');
      C.forget(a.id);
      ACM.S.ui.dlg = null;
      ACM.log('Launch', a.name, 'Restarting the Roblox client');
      ACM.launch.start(ACM.launch.plan([a.id], { mode: 'saved' }), 0);
    }).catch(function (e) {
      if (D.runtime[a.id]) delete D.runtime[a.id].closing;
      DLG.fail(d, ACM.errText(e));
    });
  };

  /* ---------- จัดหน้าต่าง ---------- */
  function num(v, def, lo, hi) { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : def; }
  A.arrangeAll = function () {
    var rows = sorted().filter(function (c) { return c.hasWindow; });
    if (!rows.length) return ACM.toast(ACM.isTauri ? 'No Roblox windows to arrange' : 'Arranging windows works in the desktop app only');
    var s = ACM.S.store.settings, layout = ['Grid', 'Cascade', 'Custom'].indexOf(s.arrange) >= 0 ? s.arrange : 'Grid';
    ACM.api.arrangeClients(rows.map(function (c) { return c.pid; }), layout, num(s.arrangeW, 800, 320, 3840), num(s.arrangeH, 450, 200, 2160)).then(function (r) {
      ACM.toast('Arranged ' + r.arranged + ' window' + (r.arranged === 1 ? '' : 's') + ' (' + layout + ')' + (r.skipped ? ' · ' + r.skipped + ' skipped' : ''));
    }, function (e) { ACM.toast('Could not arrange: ' + ACM.errText(e)); });
  };
})();
