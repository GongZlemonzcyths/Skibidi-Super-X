/* การตั้งค่าส่วนที่เหลือ (วันที่ 18): สีหลัก, ความหนาแน่น, ขนาดตัวอักษร, เมนูซ้าย, ปุ่มลัด, ส่งออก/นำเข้าการตั้งค่า
   ค่าที่อ่านจากไฟล์ (data.json หรือไฟล์ที่ผู้ใช้นำเข้า) ต้องผ่านตัวตรวจในไฟล์นี้ก่อนใช้
   หน้าจออยู่ใน pages/settings.js */
(function () {
  var A = ACM.actions;
  var P = (ACM.prefs = {});
  function st() { return ACM.S.store.settings; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  /* ------------------------------------------------------------------ เมนูซ้าย */
  P.PAGES = [
    ['dashboard', 'Dashboard', 'home'], ['accounts', 'Accounts', 'user'], ['groups', 'Groups', 'users'],
    ['multi', 'Multi-Instance', 'window'], ['tools', 'Multi Tools', 'bolt'], ['logs', 'Activity Logs', 'log'],
    ['security', 'Security', 'shield'], ['automation', 'Automation', 'clock'], ['devtools', 'Developer Tools', 'code'],
    ['settings', 'Settings', 'settings']
  ];
  P.FIXED = { dashboard: 1, settings: 1 };   // ซ่อนไม่ได้ (ไม่งั้นกลับมาเปิดเมนูอื่นไม่ได้)
  var PAGE = Object.create(null);
  P.PAGES.forEach(function (p) { PAGE[p[0]] = p; });
  P.page = function (id) { return PAGE[id] || null; };

  function knownIds(v) {
    var seen = Object.create(null);
    return v.filter(function (id) { if (typeof id !== 'string' || !PAGE[id] || seen[id]) return false; seen[id] = 1; return true; });
  }
  // ลำดับครบทุกเมนูเสมอ: ที่บันทึกไว้ก่อน แล้วต่อด้วยเมนูที่ยังไม่มีในรายการ (เมนูใหม่ไม่หายเมื่ออัปเดต)
  P.order = function () {
    var saved = Array.isArray(st().navOrder) ? st().navOrder : [];
    return knownIds(saved.concat(P.PAGES.map(function (p) { return p[0]; })));
  };
  P.isHidden = function (id) { return !P.FIXED[id] && Array.isArray(st().navHidden) && st().navHidden.indexOf(id) >= 0; };
  P.nav = function () { return P.order().filter(function (id) { return !P.isHidden(id); }).map(function (id) { return PAGE[id]; }); };
  P.move = function (id, dir) {
    var o = P.order(), i = o.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= o.length) return false;
    o[i] = o[j]; o[j] = id;
    ACM.set('navOrder', o);
    return true;
  };
  P.toggle = function (id) {
    if (!PAGE[id] || P.FIXED[id]) return false;
    var h = knownIds(Array.isArray(st().navHidden) ? st().navHidden : []);
    var i = h.indexOf(id);
    if (i < 0) h.push(id); else h.splice(i, 1);
    ACM.set('navHidden', h);
    return true;
  };

  /* ------------------------------------------------------------------ รูปลักษณ์ */
  // [ค่า, ชื่อ, สีตัวอย่าง] สีจริงอยู่ใน css/app.css :root[data-accent=…]
  P.ACCENTS = [
    ['red', 'Red', '#dc2626'], ['blue', 'Blue', '#2563eb'], ['green', 'Green', '#15803d'], ['purple', 'Purple', '#7c3aed'],
    ['orange', 'Orange', '#c2410c'], ['pink', 'Pink', '#db2777'], ['teal', 'Teal', '#0f766e']
  ];
  P.DENSITY = ['Comfortable', 'Compact'];
  P.FONTS = { 'Small': 0.9, 'Default': 1, 'Large': 1.1, 'Extra large': 1.2 };
  P.SIDE = ['Full', 'Icons'];
  P.LOG_KEEP = [200, 500, 1000, 2000];

  function attr(name, v) {
    var el = document.documentElement;
    if (v == null) el.removeAttribute(name);
    else if (el.getAttribute(name) !== v) el.setAttribute(name, v);
  }
  P.apply = function () {
    var s = st(), z = has(P.FONTS, s.fontSize) ? P.FONTS[s.fontSize] : 1;
    attr('data-accent', s.accent === 'red' ? null : s.accent);
    attr('data-density', s.density === 'Compact' ? 'compact' : null);
    var root = document.documentElement.style;
    if (z === 1) root.removeProperty('--zoom'); else root.setProperty('--zoom', String(z));
  };

  /* ------------------------------------------------------------------ ปุ่มลัด */
  P.ACTIONS = [
    ['search', 'Find an account', 'Ctrl+K'],
    ['add', 'Add an account', 'Ctrl+N'],
    ['backup', 'Back up now', 'Ctrl+B'],
    ['lock', 'Lock now', 'Ctrl+L'],
    ['settings', 'Open Settings', 'Ctrl+,'],
    ['next', 'Next page', 'Ctrl+PageDown'],
    ['prev', 'Previous page', 'Ctrl+PageUp'],
    ['help', 'Show keyboard shortcuts', 'F1']
  ];
  var ACT = Object.create(null);
  P.ACTIONS.forEach(function (a) { ACT[a[0]] = a; });

  var CODES = {
    Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=',
    PageUp: 'PageUp', PageDown: 'PageDown', Home: 'Home', End: 'End', Insert: 'Insert', Space: 'Space', Tab: 'Tab',
    ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right'
  };
  // ใช้ e.code (ตำแหน่งปุ่มจริง) เพื่อให้ใช้ได้แม้กำลังเปิดแป้นภาษาไทยอยู่
  function keyName(e) {
    var c = String(e.code || ''), m;
    if ((m = /^Key([A-Z])$/.exec(c))) return m[1];
    if ((m = /^(?:Digit|Numpad)([0-9])$/.exec(c))) return m[1];
    if (/^F([1-9]|1[0-2])$/.test(c)) return c;
    return has(CODES, c) ? CODES[c] : '';
  }
  P.combo = function (e) {
    var k = keyName(e);
    if (!k || e.metaKey) return '';
    return (e.ctrlKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + k;
  };
  // ปุ่มที่ Windows / การพิมพ์ข้อความ / WebView ใช้อยู่แล้ว ไม่ให้เอามาตั้ง
  var RESERVED = ('Ctrl+C Ctrl+V Ctrl+X Ctrl+A Ctrl+Z Ctrl+Y Ctrl+Shift+Z Ctrl+Shift+V Ctrl+Insert Ctrl+Left Ctrl+Right Ctrl+Shift+Left Ctrl+Shift+Right ' +
    'Ctrl+Home Ctrl+End Ctrl+R Ctrl+Shift+R Ctrl+W Ctrl+P Ctrl+Shift+I Ctrl+Tab Ctrl+Shift+Tab Ctrl+F5 F5 F12 Alt+F4 Alt+Space Alt+Tab Alt+Left Alt+Right').split(' ');
  // -> '' = ใช้ได้, ข้อความ = เหตุผลที่ใช้ไม่ได้
  P.checkCombo = function (c) {
    if (RESERVED.indexOf(c) >= 0) return 'That combination is used by Windows or for editing text';
    if (/^Ctrl\+[1-9]$/.test(c)) return 'Ctrl+1 to Ctrl+9 are kept for accounts';
    if (!/^(Ctrl\+)?(Alt\+)?(Shift\+)?([A-Z0-9]|F([1-9]|1[0-2])|[,./;'\[\]=-]|PageUp|PageDown|Home|End|Insert|Space|Tab|Up|Down|Left|Right)$/.test(c)) return 'That key cannot be used';
    if (!/^(Ctrl|Alt)\+/.test(c) && !/^(Shift\+)?F\d+$/.test(c)) return 'Use Ctrl or Alt together with another key';
    return '';
  };
  P.keyOf = function (id, overrides) {
    var o = overrides || (st().keys && typeof st().keys === 'object' ? st().keys : {});
    return has(o, id) ? o[id] : ACT[id] ? ACT[id][2] : '';
  };
  P.usedBy = function (combo, except) {
    var hit = P.ACTIONS.filter(function (a) { return a[0] !== except && P.keyOf(a[0]) === combo; })[0];
    return hit ? hit[1] : '';
  };
  // combo '' = ไม่ใช้ปุ่มลัดกับคำสั่งนี้ -> คืน '' หรือข้อความ error
  P.setKey = function (id, combo) {
    if (!ACT[id]) return 'That key cannot be used';
    if (combo) {
      var bad = P.checkCombo(combo);
      if (bad) return bad;
      var other = P.usedBy(combo, id);
      if (other) return 'Already used by: ' + ACM.i18n.t(other);
    }
    var keys = {};
    P.ACTIONS.forEach(function (a) {
      var v = a[0] === id ? combo : P.keyOf(a[0]);
      if (v !== a[2]) keys[a[0]] = v;
    });
    ACM.set('keys', keys);
    return '';
  };
  P.shortcutsOn = function () { return st().shortcuts !== false; };

  function cyclePage(dir) {
    var list = P.nav().map(function (p) { return p[0]; }), cur = ACM.S.page === 'profile' ? 'accounts' : ACM.S.page, i = list.indexOf(cur);
    A.nav(list[i < 0 ? 0 : (i + dir + list.length) % list.length]);
  }
  function openSettings(tab) { A.nav('settings'); ACM.S.ui.setTab = tab; ACM._resetScroll = true; ACM.render(); }
  P.run = function (id) {
    if (id === 'search') {
      if (ACM.S.page !== 'accounts') A.nav('accounts');
      ACM._focusId = 'q-acc'; ACM.render();
    } else if (id === 'add') A.openAdd();
    else if (id === 'backup') A.doBackup();
    else if (id === 'lock') A.lockNow();
    else if (id === 'settings') openSettings('general');
    else if (id === 'help') openSettings('keys');
    else if (id === 'next') cyclePage(1);
    else if (id === 'prev') cyclePage(-1);
  };

  // ปุ่มลัดของตัวเบราว์เซอร์ (รีโหลด พิมพ์ ค้นในหน้า) ไม่ควรมีผลในโปรแกรมจริง
  var BLOCK = { 'F5': 1, 'Ctrl+F5': 1, 'F3': 1, 'F7': 1, 'Ctrl+R': 1, 'Ctrl+Shift+R': 1, 'Ctrl+P': 1, 'Ctrl+F': 1, 'Ctrl+G': 1, 'Ctrl+J': 1, 'Ctrl+U': 1, 'Alt+Left': 1, 'Alt+Right': 1 };

  // กำลังรอให้กดปุ่มใหม่ (หน้า Settings > Shortcuts) จับก่อนตัวดักอื่นทั้งหมด
  document.addEventListener('keydown', function (e) {
    var S = ACM.S;
    if (!S || !S.ui.keyCapture) return;
    if (S.page !== 'settings' || S.ui.setTab !== 'keys' || S.ui.dlg || (ACM.lock && ACM.lock.locked)) { S.ui.keyCapture = ''; return; }
    var id = S.ui.keyCapture, c = P.combo(e);
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) { S.ui.keyCapture = ''; ACM.render(); return; }   // Tab เปล่าๆ = ออกจากการตั้งปุ่ม
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { S.ui.keyCapture = ''; S.ui.keyErr = ''; ACM.render(); return; }
    if ((e.key === 'Backspace' || e.key === 'Delete') && !e.ctrlKey && !e.altKey) { S.ui.keyCapture = ''; S.ui.keyErr = ''; P.setKey(id, ''); return; }
    if (!c || e.repeat) return;   // กด Ctrl/Alt/Shift เฉยๆ ยังไม่นับ
    var err = P.setKey(id, c);
    S.ui.keyErr = err;
    if (!err) S.ui.keyCapture = '';
    ACM.render();
  }, true);

  document.addEventListener('keydown', function (e) {
    var S = ACM.S;
    if (!S) return;
    var c = P.combo(e);
    if (!c) return;
    if (ACM.isTauri && BLOCK[c]) e.preventDefault();
    if ((ACM.lock && ACM.lock.locked) || S.ui.dlg || !P.shortcutsOn()) return;
    var hit = P.ACTIONS.filter(function (a) { return P.keyOf(a[0]) === c; })[0];
    if (!hit) return;
    e.preventDefault();
    if (!e.repeat) P.run(hit[0]);
  });

  /* ------------------------------------------------------------------ ตัวตรวจค่าการตั้งค่า (คืน undefined = ใช้ไม่ได้) */
  function oneOf(list) { return function (v) { return list.indexOf(v) >= 0 ? v : undefined; }; }
  function bool(v) { return typeof v === 'boolean' ? v : undefined; }
  function int(min, max) { return function (v) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= min && v <= max ? v : undefined; }; }
  function navList(v) { return Array.isArray(v) && v.length <= 50 ? knownIds(v) : undefined; }
  function hiddenList(v) { var l = navList(v); return l ? l.filter(function (id) { return !P.FIXED[id]; }) : undefined; }
  function keyMap(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    var out = {}, used = Object.create(null);
    P.ACTIONS.forEach(function (a) {
      if (!has(v, a[0]) || typeof v[a[0]] !== 'string') return;
      if (v[a[0]] === '' || !P.checkCombo(v[a[0]])) out[a[0]] = v[a[0]];
    });
    // สองคำสั่งใช้ปุ่มเดียวกันไม่ได้: ตัวที่ผู้ใช้ตั้งเองชนกัน ตัวหลังกลับไปเป็นว่าง
    P.ACTIONS.forEach(function (a) {
      var c = has(out, a[0]) ? out[a[0]] : a[2];
      if (!c) return;
      if (used[c]) out[a[0]] = ''; else used[c] = 1;
    });
    return out;
  }

  // ค่าที่เพิ่มในวันที่ 18: ตรวจทุกครั้งที่โหลด (ค่าเสีย = กลับเป็นค่าเริ่มต้น)
  var OWN = {
    accent: oneOf(P.ACCENTS.map(function (a) { return a[0]; })), density: oneOf(P.DENSITY),
    fontSize: oneOf(Object.keys(P.FONTS)), sideStyle: oneOf(P.SIDE), navOrder: navList, navHidden: hiddenList,
    shortcuts: bool, keys: keyMap, logKeep: oneOf(P.LOG_KEEP)
  };
  P.normalize = function (store) {
    var s = store.settings, d = ACM.defaults().settings;
    Object.keys(OWN).forEach(function (k) {
      var v = OWN[k](s[k]);
      s[k] = v === undefined ? d[k] : v;
    });
  };

  /* ------------------------------------------------------------------ ส่งออก / นำเข้าการตั้งค่า
     รายการที่อนุญาตเท่านั้น: ไม่มีบัญชี รหัสผ่าน Cookie PIN การล็อก ที่อยู่ webhook ที่เก็บอัปเดต
     การเริ่มพร้อม Windows/ถาดระบบ และสวิตช์ความเป็นส่วนตัว (กันไฟล์จากคนอื่นเปลี่ยนสิ่งสำคัญ) */
  P.FIELDS = [
    ['language', 'Language', oneOf(['English', 'ไทย'])],
    ['theme', 'Theme', oneOf(['Dark', 'Light', 'System'])],
    ['accent', 'Accent color', OWN.accent],
    ['density', 'Display density', OWN.density],
    ['fontSize', 'Font size', OWN.fontSize],
    ['sideStyle', 'Sidebar style', OWN.sideStyle],
    ['navOrder', 'Menu order', navList],
    ['navHidden', 'Hidden menu items', hiddenList],
    ['shortcuts', 'Keyboard shortcuts', bool],
    ['keys', 'Shortcut keys', keyMap],
    ['logKeep', 'Activity log size', OWN.logKeep],
    ['autoBackup', 'Automatic backup', bool],
    ['interval', 'Backup interval', function (v) { return ACM.backup.INTERVAL_NAMES.indexOf(v) >= 0 ? v : undefined; }],
    ['backupKeep', 'Backups kept', int(1, 50)],
    ['backupDaily', 'Daily backup', bool],
    ['backupAt', 'Backup time', function (v) { return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : undefined; }],
    ['notify', 'Notify on drop', bool],
    ['autoRejoin', 'Auto rejoin', bool],
    ['rejoinDelay', 'Wait before rejoin', int(0, 120)],
    ['retries', 'Retry attempts', int(1, 10)],
    ['hangRestart', 'Restart a frozen window', bool],
    ['hangSecs', 'Frozen for', int(15, 180)],
    ['ramRestart', 'Restart a window that uses too much RAM', bool],
    ['ramLimitMb', 'RAM limit per window', int(500, 16000)],
    ['autoUpdate', 'Update automatically', bool],
    ['channel', 'Release channel', oneOf(['Stable', 'Beta'])],
    ['saver', 'Resource saver mode', bool],
    ['prio', 'Lower client priority', bool],
    ['arrange', 'Window layout', oneOf(['Grid', 'Cascade', 'Custom'])],
    ['arrangeW', 'Window width', int(320, 3840)],
    ['arrangeH', 'Window height', int(200, 2160)],
    ['launchDelay', 'Wait between launches', function (v) { return int(ACM.data.DELAY.min, ACM.data.DELAY.max)(v); }],
    ['robloxPerMinute', 'Requests per minute', int(5, 120)]
  ];
  // ค่าที่ "คืนค่าเริ่มต้น" ไม่แตะ: ภาษา (กันเด้งกลับเป็นอังกฤษ) และจำนวน log (กันข้อมูลถูกตัด)
  var KEEP_ON_RESET = { language: 1, logKeep: 1 };

  var LAYOUT = 'Dashboard layout';
  function cleanDash(d) {
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    var ids = ACM.dash.WIDGETS.map(function (w) { return w[0]; });
    function list(v) {
      var seen = Object.create(null);
      return (Array.isArray(v) ? v : []).filter(function (x) { if (ids.indexOf(x) < 0 || seen[x]) return false; seen[x] = 1; return true; });
    }
    var size = {};
    ids.forEach(function (id) {
      var n = d.size && typeof d.size === 'object' && has(d.size, id) ? d.size[id] : 0;
      if (n === 1 || n === 2 || n === 3) size[id] = n;
    });
    return { order: list(d.order), hidden: list(d.hidden), size: size };
  }
  function currentDash() { return cleanDash(ACM.S.store.ui.dash) || { order: [], hidden: [], size: {} }; }
  // เทียบ "สิ่งที่เห็นจริง" (ลำดับ/ซ่อน/ความกว้าง) ไม่ใช่รูปแบบที่บันทึก
  function dashSig(d) {
    var ids = ACM.dash.WIDGETS.map(function (w) { return w[0]; }), def = {};
    ACM.dash.WIDGETS.forEach(function (w) { def[w[0]] = w[2]; });
    var order = d.order.concat(ids.filter(function (x) { return d.order.indexOf(x) < 0; }));
    return JSON.stringify([order, d.hidden.slice().sort(), ids.map(function (id) { return d.size[id] || def[id]; })]);
  }

  P.exportData = function () {
    var out = {};
    P.FIELDS.forEach(function (f) {
      var v = f[2](st()[f[0]]);
      if (v !== undefined) out[f[0]] = v;
    });
    return { app: 'acmr', kind: 'settings', version: 1, appVersion: (ACM.S.info && ACM.S.info.version) || ACM.VERSION, exportedAt: new Date().toISOString(), settings: out, dashboard: currentDash() };
  };

  function show(key, v) {
    if (typeof v === 'boolean') return v ? 'On' : 'Off';
    if (key === 'navOrder') return v.length ? 'Custom' : 'Default';
    if (key === 'navHidden') return v.length ? v.map(function (id) { return ACM.i18n.t(PAGE[id][1]); }).join(', ') : 'None';
    if (key === 'keys') {
      var n = Object.keys(v).length;
      return n ? 'Changed: ' + n : 'Default';
    }
    if (key === 'sideStyle') return v === 'Icons' ? 'Icons only' : 'Icons and names';
    if (key === 'accent') { var a = P.ACCENTS.filter(function (x) { return x[0] === v; })[0]; return a ? a[1] : v; }
    return String(v);
  }
  function same(key, a, b) {
    if (key === 'navOrder') {   // [] กับลำดับเริ่มต้นครบชุด = เหมือนกัน
      var full = function (l) { return JSON.stringify(knownIds(l.concat(P.PAGES.map(function (p) { return p[0]; })))); };
      return full(a) === full(b);
    }
    if (key === 'navHidden') return JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
    if (key === 'keys') return P.ACTIONS.every(function (x) { return P.keyOf(x[0], a) === P.keyOf(x[0], b); });
    return a === b;
  }

  // ค่าที่จะเปลี่ยนถ้าใช้ชุด next (ใช้ทั้งนำเข้าและคืนค่าเริ่มต้น)
  function diff(next, dash) {
    var changes = [], d = ACM.defaults().settings;
    P.FIELDS.forEach(function (f) {
      var k = f[0];
      if (!has(next, k)) return;
      var cur = f[2](st()[k]);
      if (cur === undefined) cur = d[k];
      if (!same(k, cur, next[k])) changes.push({ key: k, label: f[1], from: show(k, cur), to: show(k, next[k]), value: next[k] });
    });
    if (dash && dashSig(dash) !== dashSig(currentDash())) changes.push({ key: 'dashboard', label: LAYOUT, from: '', to: '', value: dash });
    return changes;
  }

  P.MAX_FILE = 200000;
  // -> {error} หรือ {changes, ignored}  ไม่แก้อะไรทั้งนั้น
  P.parseImport = function (text) {
    var NOT = 'This is not a settings file from this app';
    if (typeof text !== 'string' || !text) return { error: NOT };
    if (text.length > P.MAX_FILE) return { error: 'This file is too big to be a settings file' };
    var j;
    try { j = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { return { error: NOT }; }
    if (!j || typeof j !== 'object' || j.app !== 'acmr' || j.kind !== 'settings' || !j.settings || typeof j.settings !== 'object') return { error: NOT };
    if (!(j.version <= 1)) return { error: 'This settings file was made by a newer version of the app' };
    var next = {}, known = Object.create(null), ignored = 0;
    P.FIELDS.forEach(function (f) {
      known[f[0]] = 1;
      if (!has(j.settings, f[0])) return;
      var v = f[2](j.settings[f[0]]);
      if (v === undefined) ignored++; else next[f[0]] = v;
    });
    Object.keys(j.settings).forEach(function (k) { if (!known[k]) ignored++; });
    return { changes: diff(next, cleanDash(j.dashboard)), ignored: ignored };
  };

  P.defaultChanges = function () {
    var d = ACM.defaults().settings, next = {};
    P.FIELDS.forEach(function (f) { if (!KEEP_ON_RESET[f[0]]) next[f[0]] = d[f[0]]; });
    return diff(next, { order: [], hidden: [], size: {} });
  };

  // ตัดรายการ log ให้ไม่เกินที่ตั้งไว้
  P.trimLogs = function () {
    var L = ACM.S.store.logs, max = st().logKeep;
    if (L.length > max) L.length = max;
  };

  P.applyChanges = function (changes) {
    changes.forEach(function (c) {
      if (c.key === 'dashboard') ACM.S.store.ui.dash = JSON.parse(JSON.stringify(c.value));
      else st()[c.key] = c.value;
    });
    P.trimLogs();
    ACM.save();
    if (ACM.rbx) ACM.rbx.pushConfig();
    if (ACM.sys && ACM.sys.applyTray) ACM.sys.applyTray();
  };
})();
