/* เครื่องมือจัดการหลายบัญชี (วันที่ 11) — ส่วนทำงาน (หน้าจออยู่ใน pages/tools.js)
   ค้นหาแบบหลายคำ, เลือกเป็นกลุ่ม, แก้โน้ตหลายบัญชี, สรุปกิจกรรม/สถิติ, บันทึกการเปลี่ยนสถานะ,
   ปุ่มลัด Ctrl+1..9 สลับบัญชี, คิวนำเข้าบัญชีทีละตัว และคิวรีเฟรชโปรไฟล์แบบช้าๆ (มีเพดานต่อนาที) */
(function () {
  var D = ACM.data, A = ACM.actions, R = ACM.rbx;
  var T = (ACM.tools = {});
  var DAY = 86400000;

  T.SLOTS = 9;
  T.WATCH_MS = 2000;
  T.CHANGES_MAX = 50;
  T.NOTE_MAX = D.LIMITS.note;
  T.RATE = { min: 1, max: 10, def: 4 };
  T.REQUESTS_PER_ACCOUNT = 6;   // ดึงโปรไฟล์หนึ่งบัญชี ≈ 6 คำขอ (ใช้บอกว่าเร็วเกินเพดานใน Settings ไหม)
  T.INTERVAL_MS = 0;            // ตัวทดสอบใช้ย่นเวลารอระหว่างบัญชีในคิวรีเฟรช (0 = คิดจากเพดานจริง)
  T.IMPORT_DELAY = { min: 0, max: 10, def: 1 };

  T.ui = function () {
    var S = ACM.S;
    return S.ui.tools || (S.ui.tools = {
      tab: 'dashboard', stFilter: 'All', q: '', sel: {}, tagAdd: '', tagRemove: '',
      noteDraft: {}, noteAll: '', actDays: '30', actSort: 'launches', cmp: ['', '', '', ''],
      importText: '', importGroup: '', importTags: '',
      importDelay: ACM.auto ? ACM.auto.cfg().imports.delay : T.IMPORT_DELAY.def, importLookup: ACM.auto ? ACM.auto.cfg().imports.lookup : false,
      rScope: 'stale', rDays: 3, rFind: false, rRate: T.RATE.def
    });
  };

  function byName(a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }

  // โปรไฟล์ที่ดึงไว้ เฉพาะที่ตรงกับ User ID ปัจจุบันของบัญชี
  T.profileOf = function (a) {
    var p = a.robloxId ? R.profile(a.id) : null;
    return p && p.userId === a.robloxId ? p : null;
  };

  /* ------------------------------------------------------------------ เลือก / ค้นหา */
  T.selected = function () { var sel = T.ui().sel; return D.list().filter(function (a) { return sel[a.id]; }); };
  T.selectedIds = function () { return T.selected().map(function (a) { return a.id; }); };
  T.select = function (ids, on) {
    var sel = T.ui().sel;
    ids.forEach(function (id) { if (on === false) delete sel[id]; else sel[id] = 1; });
  };
  T.clearSelection = function () { T.ui().sel = {}; };

  function haystack(a) {
    var p = T.profileOf(a), u = p && p.data && p.data.user;
    return [a.name, a.note, a.description, a.group, a.mapName, a.tags.join(' '), a.robloxId || '',
      u ? u.name : '', u ? u.displayName : ''].join(' ').toLowerCase();
  }
  // ทุกคำที่พิมพ์ต้องพบ (AND) ในชื่อ/โน้ต/คำอธิบาย/กลุ่ม/แมพ/แท็ก/User ID/ชื่อ Roblox
  T.search = function (q) {
    var terms = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    return D.list().filter(function (a) {
      var h = haystack(a);
      return terms.every(function (t) { return h.indexOf(t) >= 0; });
    }).sort(byName);
  };
  T.membersOfGroup = function (name) { var k = D.key(name); return D.list().filter(function (a) { return D.key(a.group) === k; }); };
  T.membersOfTag = function (tag) { var k = tag.toLowerCase(); return D.list().filter(function (a) { return a.tags.some(function (t) { return t.toLowerCase() === k; }); }); };

  /* ------------------------------------------------------------------ แท็กหลายบัญชี */
  // กี่บัญชีที่จะใส่แท็กได้ไม่ครบเพราะเกิน 12 แท็กต่อบัญชี
  T.tagOverflow = function (accounts, add, remove) {
    var addT = D.cleanTags(add), remT = D.cleanTags(remove).map(function (t) { return t.toLowerCase(); });
    return accounts.filter(function (a) {
      var keep = a.tags.map(function (t) { return t.toLowerCase(); }).filter(function (t) { return remT.indexOf(t) < 0; });
      addT.forEach(function (t) { if (keep.indexOf(t.toLowerCase()) < 0) keep.push(t.toLowerCase()); });
      return keep.length > D.LIMITS.tags;
    }).length;
  };
  T.applyTags = function (add, remove) {
    var ids = T.selectedIds();
    if (!ids.length) return 0;
    return D.bulk(ids, { addTags: add, removeTags: remove, pin: 'keep' });
  };

  /* ------------------------------------------------------------------ โน้ตหลายบัญชี (ร่างก่อน กด Save จึงบันทึก) */
  T.noteOf = function (a) { var d = T.ui().noteDraft[a.id]; return d != null ? d : a.note; };
  T.noteDirty = function () {
    var u = T.ui();
    return D.list().filter(function (a) { return u.noteDraft[a.id] != null && D.str(u.noteDraft[a.id], T.NOTE_MAX) !== a.note; });
  };
  T.saveNotes = function () {
    var u = T.ui(), list = T.noteDirty();
    list.forEach(function (a) { a.note = D.str(u.noteDraft[a.id], T.NOTE_MAX); });
    u.noteDraft = {};
    if (list.length) { ACM.log('Account', '', 'Notes editor: updated ' + plural(list.length, 'account')); ACM.save(); }
    return list.length;
  };
  // mode 'replace' | 'append' -> คืนจำนวนที่โดนตัดเพราะยาวเกิน
  T.noteAll = function (accounts, text, mode) {
    var u = T.ui(), cut = 0;
    accounts.forEach(function (a) {
      var cur = T.noteOf(a);
      var v = mode === 'append' && cur ? (text ? cur + ' ' + text : cur) : text;
      if (v.length > T.NOTE_MAX) { v = v.slice(0, T.NOTE_MAX); cut++; }
      u.noteDraft[a.id] = v;
    });
    return cut;
  };

  /* ------------------------------------------------------------------ กิจกรรม / สถิติ (จาก Activity Logs ที่เก็บ 1,000 รายการล่าสุด) */
  T.activity = function (days) {
    var from = days === 'all' ? 0 : Date.now() - Number(days) * DAY;
    var by = Object.create(null);
    ACM.S.store.logs.forEach(function (l) {
      if (!l.account) return;
      var k = D.key(l.account);
      var r = by[k] || (by[k] = { launches: 0, rejoins: 0, errors: 0, last: 0 });
      if (l.t > r.last) r.last = l.t;
      if (l.t < from) return;
      if (l.type === 'Launch' && /^Launched /.test(l.text)) r.launches++;
      else if (l.type === 'Rejoin' && /^Rejoined/.test(l.text)) r.rejoins++;
      else if (l.type === 'Error') r.errors++;
    });
    return D.list().map(function (a) {
      var r = by[D.key(a.name)] || { launches: 0, rejoins: 0, errors: 0, last: 0 };
      return { a: a, launches: r.launches, rejoins: r.rejoins, errors: r.errors, last: Math.max(r.last, a.lastLaunch || 0) };
    });
  };
  T.mapUse = function (days) {
    var from = days === 'all' ? 0 : Date.now() - Number(days) * DAY, by = Object.create(null), out = [];
    ACM.S.store.logs.forEach(function (l) {
      if (l.type !== 'Launch' || l.t < from) return;
      var m = /^Launched (.+)$/.exec(l.text);
      if (!m) return;
      var name = m[1].split(' · ')[0].replace(/ \(private server\)$/, '');
      var k = name.toLowerCase();
      if (!by[k]) { by[k] = { name: name, count: 0 }; out.push(by[k]); }
      by[k].count++;
    });
    return out.sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
  };

  function weekStart(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
  function dm(d) { return ACM.pad2(d.getDate()) + '/' + ACM.pad2(d.getMonth() + 1); }

  T.stats = function () {
    var all = D.list(), now = Date.now();
    var s = {
      total: all.length, pinned: 0, withId: 0, pw: 0, cookie: 0, twoStep: 0, never: 0, fetched: 0, noFetch: 0,
      status: [], groups: [], tags: [], weeks: [], days: [], pwAgeAvg: null
    };
    var ages = [];
    all.forEach(function (a) {
      if (a.pinned) s.pinned++;
      if (a.robloxId) s.withId++;
      if (a.secret.pw) { s.pw++; if (a.pwChangedAt) ages.push((now - a.pwChangedAt) / DAY); }
      if (a.secret.cookie) s.cookie++;
      if (a.sec && a.sec.twoStep) s.twoStep++;
      if (!a.lastLaunch) s.never++;
      var p = T.profileOf(a);
      if (p && p.fetchedAt) s.fetched++;
      if (a.noFetch) s.noFetch++;
    });
    if (ages.length) s.pwAgeAvg = Math.floor(ages.reduce(function (x, y) { return x + y; }, 0) / ages.length);
    ['Running', 'Launching', 'Offline', 'Saved', 'Expired'].forEach(function (st) { s.status.push({ name: st, count: D.statusCount(st) }); });
    s.groups = D.groups().filter(function (g) { return g.count; }).map(function (g) { return { name: g.name, count: g.count }; });
    var un = D.ungroupedCount();
    if (un) s.groups.push({ name: 'Ungrouped', count: un });
    s.groups.sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    s.tags = D.tags().slice().sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });

    var w0 = weekStart(now);
    for (var i = 7; i >= 0; i--) {
      var from = new Date(w0); from.setDate(from.getDate() - 7 * i);
      var to = new Date(from); to.setDate(to.getDate() + 7);
      s.weeks.push({ name: dm(from), from: from.getTime(), to: to.getTime(), count: 0 });
    }
    all.forEach(function (a) { s.weeks.forEach(function (w) { if (a.addedAt >= w.from && a.addedAt < w.to) w.count++; }); });
    for (var j = 6; j >= 0; j--) {
      var f = new Date(now); f.setHours(0, 0, 0, 0); f.setDate(f.getDate() - j);
      var t = new Date(f); t.setDate(t.getDate() + 1);
      s.days.push({ name: dm(f), from: f.getTime(), to: t.getTime(), count: 0 });
    }
    ACM.S.store.logs.forEach(function (l) {
      if (l.type !== 'Launch' || !/^Launched /.test(l.text)) return;
      s.days.forEach(function (d) { if (l.t >= d.from && l.t < d.to) d.count++; });
    });
    return s;
  };

  /* ------------------------------------------------------------------ บันทึกการเปลี่ยนสถานะ (ตั้งแต่เปิดโปรแกรม ไม่บันทึกลงไฟล์) */
  T.changes = [];
  var lastSt = null, watchTimer = null, clockTimer = null;
  T.watch = function () {
    if (!ACM.S) return;
    var now = Object.create(null), changed = false;
    D.list().forEach(function (a) {
      var st = D.status(a);
      now[a.id] = st;
      if (lastSt && lastSt[a.id] && lastSt[a.id] !== st) {
        T.changes.unshift({ t: Date.now(), id: a.id, name: a.name, from: lastSt[a.id], to: st });
        changed = true;
      }
    });
    lastSt = now;
    if (T.changes.length > T.CHANGES_MAX) T.changes.length = T.CHANGES_MAX;
    if (changed && ACM.S.page === 'tools' && !ACM.S.ui.dlg) ACM.render();
  };

  /* ------------------------------------------------------------------ ปุ่มลัดสลับบัญชี Ctrl+1..9 */
  T.slots = function () {
    var s = ACM.S.store.settings.slots, out = [];
    for (var i = 0; i < T.SLOTS; i++) {
      var id = Array.isArray(s) ? s[i] : '';
      out.push(typeof id === 'string' && id && D.byId(id) && out.indexOf(id) < 0 ? id : '');
    }
    return out;
  };
  // i = 0..8, id = '' เพื่อล้าง (บัญชีหนึ่งอยู่ได้ปุ่มเดียว)
  T.setSlot = function (i, id) {
    if (!(i >= 0 && i < T.SLOTS)) return;
    var s = T.slots();
    if (id) s = s.map(function (x) { return x === id ? '' : x; });
    s[i] = id && D.byId(id) ? id : '';
    ACM.set('slots', s);
  };
  T.slotOf = function (id) { return T.slots().indexOf(id) + 1; };
  T.go = function (n) {
    var id = T.slots()[n - 1];
    if (!id) return ACM.toast('No account on Ctrl+' + n + ' yet. Set it in Multi Tools');
    A.launch(id);   // เปิดอยู่แล้ว = ดึงหน้าต่างขึ้นมา, ยังไม่เปิด = เปิดเกม (ถามแมพถ้ายังไม่มี)
  };
  document.addEventListener('keydown', function (e) {
    if (!e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    var m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
    if (!m || !ACM.S || ACM.lock.locked || ACM.S.ui.dlg || !ACM.prefs.shortcutsOn()) return;
    var t = e.target;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    if (!e.repeat) T.go(Number(m[1]));
  });

  /* ------------------------------------------------------------------ คิวนำเข้าบัญชี (เพิ่มทีละตัว หยุด/ต่อได้)
     รหัสผ่านอยู่ในหน่วยความจำจนกว่าบัญชีนั้นจะถูกเข้ารหัสและบันทึก แล้วทิ้งทันที */
  var imp = (T.imp = { items: [], state: 'idle', busy: false, timer: null, opts: {}, msg: '', gen: 0 });
  T.importCount = function (st) { return imp.items.filter(function (r) { return r.status === st; }).length; };

  // parsed = รายการจาก D.parseLines / D.parseImport
  T.importBuild = function (parsed) {
    T.importClear(true);
    var c = D.classify(parsed), bad = 0;
    imp.items = parsed.map(function (it, i) {
      var st = c.status[i];
      var row = { name: D.str(it.name, D.LIMITS.name), raw: st === 'ok' ? it : null, hasPw: !!it.password, status: st === 'ok' ? 'pending' : st === 'dup' ? 'duplicate' : 'invalid', reason: '' };
      if (st === 'invalid') { row.reason = c.invalid[bad] ? c.invalid[bad].reason : ''; bad++; }
      return row;
    });
    imp.state = imp.items.length ? 'ready' : 'idle';
    return { total: imp.items.length, pending: T.importCount('pending') };
  };
  T.importStart = function (opts) {
    if (imp.state === 'running' || !T.importCount('pending')) return false;
    if (opts) imp.opts = opts;
    imp.state = 'running'; imp.msg = '';
    ACM.render();
    importStep();
    return true;
  };
  T.importPause = function () {
    if (imp.state !== 'running') return;
    clearTimeout(imp.timer);
    imp.state = 'paused';
    ACM.render();
  };
  function importLog() {
    var added = T.importCount('added');
    if (!added || imp.logged === added) return;
    imp.logged = added;
    ACM.log('Account', '', 'Import queue: added ' + plural(added, 'account') + ', skipped ' + T.importCount('duplicate') + ' duplicates, ' + T.importCount('invalid') + ' invalid');
  }
  T.importClear = function (quiet) {
    clearTimeout(imp.timer);
    if (imp.items.length) importLog();
    imp.gen++;
    imp.items = []; imp.state = 'idle'; imp.msg = ''; imp.logged = 0;
    if (!quiet) ACM.render();
  };
  function lookupFor(row) {
    if (!imp.opts.lookup) return;
    var a = D.byName(row.name);
    if (!a || a.robloxId) return;
    var why = R.blocked(a);
    if (why) { imp.opts.lookup = false; imp.msg = 'User ID lookup stopped: ' + why; return; }
    return R.lookupByName(a.name).then(function (r) { R.setUserId(a.id, r.id); row.reason = 'Found the user ID'; }, function (e) {
      if (R.stopAll(e)) { imp.opts.lookup = false; imp.msg = 'User ID lookup stopped: ' + R.errMsg(e); }
      else row.reason = 'No user ID found';
    });
  }
  function importStep() {
    clearTimeout(imp.timer);
    if (imp.state !== 'running' || imp.busy) return;
    var row = imp.items.filter(function (r) { return r.status === 'pending'; })[0];
    if (!row) { imp.state = 'done'; importLog(); ACM.render(); return; }
    var gen = imp.gen, opts = imp.opts;
    imp.busy = true;
    row.status = 'working';
    ACM.render();
    D.add([row.raw], { group: opts.group, tags: opts.tags, quiet: true }).then(function (r) {
      row.raw = null;   // บันทึกแล้ว (หรือข้ามไป) ไม่ต้องถือรหัสผ่านไว้อีก
      if (r.added) {
        row.status = 'added';
        if (r.badCookies) row.reason = 'Added, but the cookie was not usable';
        return lookupFor(row);
      }
      if (r.dup.length) row.status = 'duplicate';
      else { row.status = 'invalid'; row.reason = r.invalid[0] ? r.invalid[0].reason : ''; }
    }, function (e) {
      // เข้ารหัส/บันทึกไม่ได้: หยุดคิวไว้ (มักเป็นปัญหาที่เกิดกับตัวถัดไปด้วย) กด Resume เพื่อลองใหม่
      row.status = 'pending';
      if (imp.gen === gen) { imp.state = 'paused'; imp.msg = 'Paused: ' + ACM.errText(e); }
    }).then(function () {
      imp.busy = false;
      if (imp.state === 'running') {
        if (!T.importCount('pending')) { imp.state = 'done'; importLog(); }
        else imp.timer = setTimeout(importStep, Math.max(0, Number(imp.opts.delay) || 0) * 1000);
      }
      ACM.render();
    });
  }

  /* ------------------------------------------------------------------ คิวรีเฟรชโปรไฟล์ (ช้าๆ ทีละบัญชี) */
  var rq = (T.rq = { items: [], state: 'idle', busy: false, timer: null, msg: '', rate: T.RATE.def, nextAt: 0, gen: 0, auto: false, haltAt: 0 });
  T.refreshCount = function (st) { return rq.items.filter(function (r) { return r.status === st; }).length; };
  T.refreshLeft = function () { return T.refreshCount('pending') + T.refreshCount('working'); };

  // scope 'all' | 'selected' | 'stale'
  T.candidates = function (scope, days, find) {
    var list = scope === 'selected' ? T.selected() : D.list().slice();
    var out = [], skipped = { off: 0, noid: 0, fresh: 0 };
    var limit = Date.now() - Number(days) * DAY;
    list.sort(byName).forEach(function (a) {
      if (a.noFetch) { skipped.off++; return; }
      if (!a.robloxId && !find) { skipped.noid++; return; }
      if (scope === 'stale') { var p = T.profileOf(a); if (p && p.fetchedAt > limit) { skipped.fresh++; return; } }
      out.push(a.id);
    });
    return { ids: out, skipped: skipped };
  };
  function clampRate(v) { v = Math.round(Number(v) || T.RATE.def); return Math.max(T.RATE.min, Math.min(T.RATE.max, v)); }

  T.refreshStart = function (ids, o) {
    o = o || {};
    if (!R.on()) { ACM.toast('Getting data from Roblox is turned off in Settings'); return false; }
    if (rq.state === 'running') { ACM.toast('The refresh queue is already running'); return false; }
    var list = ids.map(function (id) { return D.byId(id); }).filter(Boolean);
    if (!list.length) return false;
    clearTimeout(rq.timer);
    rq.gen++;
    rq.items = list.map(function (a) { return { id: a.id, name: a.name, status: 'pending', reason: '' }; });
    rq.rate = clampRate(o.rate);
    rq.state = 'running'; rq.msg = ''; rq.nextAt = 0;
    rq.auto = !!o.auto; rq.haltAt = 0;
    ACM.render();
    refreshStep();
    return true;
  };
  T.refreshPause = function () {
    if (rq.state !== 'running') return;
    clearTimeout(rq.timer);
    rq.state = 'paused'; rq.nextAt = 0; rq.haltAt = 0;   // ผู้ใช้กดพักเอง: ไม่ให้งานอัตโนมัติมาต่อแทน
    ACM.render();
  };
  T.refreshResume = function () {
    if (rq.state !== 'paused') return;
    rq.state = 'running'; rq.msg = '';
    ACM.render();
    refreshStep();
  };
  T.refreshStop = function () {
    if (rq.state !== 'running' && rq.state !== 'paused') return;
    clearTimeout(rq.timer);
    rq.state = 'stopped'; rq.msg = ''; rq.nextAt = 0;
    ACM.render();
  };
  T.refreshClear = function () {
    clearTimeout(rq.timer);
    rq.gen++;
    rq.items = []; rq.state = 'idle'; rq.msg = ''; rq.nextAt = 0;
    ACM.render();
  };
  T.interval = function () { return T.INTERVAL_MS || Math.round(60000 / rq.rate); };

  function refreshDone() {
    rq.state = 'done'; rq.nextAt = 0;
    var ok = T.refreshCount('done') + T.refreshCount('partial'), bad = T.refreshCount('failed'), skip = T.refreshCount('skipped');
    ACM.log('Account', '', 'Profile refresh finished: ' + ok + ' updated, ' + bad + ' failed, ' + skip + ' skipped');
    ACM.render();
  }
  function halt(row, e) {
    row.status = 'pending'; row.reason = '';
    rq.state = 'paused'; rq.nextAt = 0; rq.haltAt = Date.now();
    rq.msg = e.code === 'rate_limited' ? 'Paused: Roblox asked to slow down. Wait a few minutes, then press Resume' : 'Paused: ' + R.errMsg(e);
  }
  function refreshStep() {
    clearTimeout(rq.timer);
    if (rq.state !== 'running') return;
    if (rq.busy) { rq.timer = setTimeout(refreshStep, 500); return; }
    var row = rq.items.filter(function (r) { return r.status === 'pending'; })[0];
    if (!row) return refreshDone();
    var a = D.byId(row.id);
    if (!a) { row.status = 'skipped'; row.reason = 'Account no longer exists'; return refreshStep(); }
    var why = R.blocked(a);
    if (why) {
      if (!R.on()) { halt(row, { code: 'disabled', message: why }); ACM.render(); return; }
      row.status = 'skipped'; row.reason = why; return refreshStep();
    }
    if (R.busy(a.id)) { rq.timer = setTimeout(refreshStep, 500); return; } // ผู้ใช้กำลังกด Refresh บัญชีนี้อยู่เอง
    var gen = rq.gen, started = Date.now();
    rq.busy = true; row.status = 'working'; rq.nextAt = 0;
    ACM.render();
    var find = a.robloxId ? Promise.resolve() : R.lookupByName(a.name).then(function (r) { R.setUserId(a.id, r.id); });
    find.then(function () { return R.fetchProfile(a.id, { force: true }); }).then(function (p) {
      var errs = Object.keys((p && p.err) || {}).map(function (k) { return p.err[k]; })
        .filter(function (x) { return !x.at || x.at >= started - 1000; });
      var stop = errs.filter(R.stopAll)[0];
      if (stop) return halt(row, stop);
      row.status = errs.length ? 'partial' : 'done';
      row.reason = errs.length ? 'Some parts were not available' : '';
    }, function (e) {
      if (R.stopAll(e)) return halt(row, e);
      row.status = 'failed'; row.reason = R.errMsg(e);
    }).then(function () {
      rq.busy = false;
      if (rq.gen !== gen) return;
      if (rq.state === 'stopped' && row.status === 'working') row.status = 'pending';
      if (rq.state === 'running') {
        if (!T.refreshCount('pending')) return refreshDone();
        var wait = Math.max(0, T.interval() - (Date.now() - started));
        rq.nextAt = Date.now() + wait;
        rq.timer = setTimeout(refreshStep, wait);
      }
      ACM.render();
    });
  }

  /* ------------------------------------------------------------------ เริ่มทำงาน (เรียกจาก app.js) */
  T.boot = function () {
    lastSt = null; T.changes.length = 0;
    T.watch();
    clearInterval(watchTimer); watchTimer = setInterval(T.watch, T.WATCH_MS);
    clearInterval(clockTimer); clockTimer = setInterval(function () { // นับถอยหลังคิวรีเฟรช อัปเดตเฉพาะจุด
      var el = document.getElementById('rq-next');
      if (el && rq.nextAt) el.textContent = ACM.i18n.t(Math.max(0, Math.ceil((rq.nextAt - Date.now()) / 1000)) + ' s');
    }, 1000);
  };
})();
