/* ชั้นข้อมูลบัญชีจริง (วันที่ 2): สร้าง/แก้/ลบ/ค้นหา/เรียง, ตรวจชื่อซ้ำ, นำเข้า-ส่งออก
   รหัสผ่าน/Cookie เก็บเป็นข้อความที่เข้ารหัสแล้วเท่านั้น (account.secret.pw / .cookie) ห้ามเก็บหรือ log แบบ plain text */
(function () {
  var D = (ACM.data = {});

  var LIM = { name: 64, note: 200, description: 1000, group: 24, map: 40, target: 300, tag: 24, tags: 12, password: 128, cookie: 4096, import: 2000, category: 24, mapNote: 100 };
  D.LIMITS = LIM;
  D.DELAY = { min: 3, max: 120 };
  D.GROUP_COLORS = ['#60a5fa', '#c084fc', '#fbbf24', '#4ade80', '#f472b6', '#22d3ee', '#fb923c', '#a3e635'];

  /* ---------- ตัวช่วยทั่วไป ---------- */
  function str(v, max, multiline) {
    v = v == null ? '' : String(v);
    v = v.replace(multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g : /[\u0000-\u001f]/g, multiline ? '' : ' ');
    v = v.trim();
    return max ? v.slice(0, max) : v;
  }
  D.str = str;

  D.uuid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };

  D.key = function (n) { return String(n == null ? '' : n).trim().toLowerCase(); };

  // ชื่อผู้ใช้ Roblox: 3-20 ตัว ใช้ A-Z a-z 0-9 _ และ _ ห้ามอยู่หัว/ท้าย
  D.validName = function (n) {
    return /^[A-Za-z0-9_]{3,20}$/.test(n) && n.charAt(0) !== '_' && n.charAt(n.length - 1) !== '_';
  };

  // Place ID (ตัวเลข) หรือลิงก์ https ของ roblox.com เท่านั้น
  D.validTarget = function (s) {
    s = String(s == null ? '' : s).trim();
    if (!s) return true;
    if (s.length > LIM.target) return false;
    if (/^\d{1,15}$/.test(s)) return true;
    try {
      var u = new URL(s);
      return u.protocol === 'https:' && (u.hostname === 'roblox.com' || /\.roblox\.com$/.test(u.hostname));
    } catch (e) { return false; }
  };

  D.cleanCookie = function (s) {
    s = String(s == null ? '' : s).trim();
    s = s.replace(/^\.?ROBLOSECURITY\s*=\s*/i, '').replace(/^["']+|["']+$/g, '');
    s = s.replace(/;.*$/, '').trim();
    return s;
  };
  D.validCookie = function (s) { return s.length >= 60 && s.length <= LIM.cookie && !/\s/.test(s); };

  D.cleanTags = function (v) {
    var arr = Array.isArray(v) ? v : String(v == null ? '' : v).split(/[,;\n]/);
    var seen = Object.create(null), out = [];
    arr.forEach(function (t) {
      t = str(t, 80).replace(/^#+/, '').trim().slice(0, LIM.tag);
      var k = t.toLowerCase();
      if (t && !seen[k] && out.length < LIM.tags) { seen[k] = 1; out.push(t); }
    });
    return out;
  };

  /* ---------- เวลา ---------- */
  D.ago = function (ms) {
    if (!ms) return '-';
    var s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 60) return 'Just now';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  };
  D.clock = function (ms) {
    var d = new Date(ms), n = new Date();
    var hm = ACM.pad2(d.getHours()) + ':' + ACM.pad2(d.getMinutes());
    return d.toDateString() === n.toDateString() ? hm : ACM.pad2(d.getDate()) + '/' + ACM.pad2(d.getMonth() + 1) + ' ' + hm;
  };
  D.isoDate = function (ms) {
    var d = new Date(ms == null ? Date.now() : ms);
    return d.getFullYear() + '-' + ACM.pad2(d.getMonth() + 1) + '-' + ACM.pad2(d.getDate());
  };

  // ดีเลย์ระหว่างบัญชี (วินาที): ตัวเลขเต็มระหว่าง min..max หรือ null = ใช้ค่ามาตรฐานจาก Settings
  D.cleanDelay = function (v) {
    if (v === '' || v == null || typeof v === 'boolean') return null;
    var n = Math.round(Number(v));
    if (!isFinite(n)) return null;
    return Math.max(D.DELAY.min, Math.min(D.DELAY.max, n));
  };

  /* ---------- ข้อมูลความปลอดภัยต่อบัญชี (วันที่ 10) ----------
     twoStep/email/phone = ผู้ใช้ติ๊กเอง (โปรแกรมไม่อ่านอีเมล/เบอร์จาก Roblox) · pwDays = อายุรหัสผ่านที่ยอมรับของบัญชีนี้ (null = ใช้ค่ารวม)
     notes = โน้ตเหตุน่าสงสัย (done = จัดการแล้ว) · session = ผลตรวจล็อกอินที่บันทึกไว้ครั้งล่าสุด */
  D.SEC_NOTES = 20; D.SEC_NOTE_LEN = 200; D.SEC_RECOVERY_LEN = 1000;
  var SESSION_STATES = ['ok', 'expired', 'error', 'mismatch'];
  D.cleanSec = function (s) {
    s = s && typeof s === 'object' && !Array.isArray(s) ? s : {};
    var days = s.pwDays === null || s.pwDays === undefined || s.pwDays === '' ? null : Math.round(Number(s.pwDays));
    if (days !== null && (!isFinite(days) || days < 7 || days > 730)) days = null;
    var notes = (Array.isArray(s.notes) ? s.notes : []).filter(function (n) { return n && typeof n === 'object' && typeof n.text === 'string' && n.text.trim(); }).slice(0, D.SEC_NOTES).map(function (n) {
      return { t: typeof n.t === 'number' ? n.t : 0, text: n.text.trim().slice(0, D.SEC_NOTE_LEN), done: !!n.done };
    });
    var ss = s.session && typeof s.session === 'object' && !Array.isArray(s.session) && SESSION_STATES.indexOf(s.session.state) >= 0 && typeof s.session.at === 'number'
      ? { state: s.session.state, at: s.session.at, msg: typeof s.session.msg === 'string' ? s.session.msg.slice(0, 200) : '' } : null;
    return { twoStep: !!s.twoStep, email: !!s.email, phone: !!s.phone, pwDays: days, notes: notes, session: ss, reviewedAt: typeof s.reviewedAt === 'number' ? s.reviewedAt : null };
  };

  /* ---------- ตรวจ/ซ่อมข้อมูลตอนโหลด (ไม่ทิ้งคีย์แปลกๆ ที่ไม่รู้จัก) ---------- */
  D.normalize = function (store) {
    var ids = Object.create(null);
    store.accounts = store.accounts.map(function (a) {
      if (!a || typeof a !== 'object' || Array.isArray(a)) a = { name: String(a == null ? '' : a) };
      if (typeof a.id !== 'string' || !a.id || ids[a.id]) a.id = D.uuid();
      ids[a.id] = 1;
      a.name = str(a.name, LIM.name) || '(unnamed)';
      a.group = str(a.group, LIM.group);
      a.tags = D.cleanTags(a.tags);
      a.note = str(a.note, LIM.note);
      a.description = str(a.description, LIM.description, true);
      a.mapName = str(a.mapName, LIM.map);
      a.mapTarget = str(a.mapTarget, LIM.target);
      a.pinned = !!a.pinned;
      a.avatar = typeof a.avatar === 'string' ? a.avatar : '';
      a.addedAt = typeof a.addedAt === 'number' ? a.addedAt : 0;
      a.lastLaunch = typeof a.lastLaunch === 'number' ? a.lastLaunch : null;
      a.expired = !!a.expired;
      a.pwChangedAt = typeof a.pwChangedAt === 'number' ? a.pwChangedAt : null;
      a.robloxId = typeof a.robloxId === 'number' && a.robloxId > 0 ? a.robloxId : null; // ได้จากการล็อกอินด้วยหน้าเว็บ Roblox (วันที่ 4)
      a.noFetch = !!a.noFetch; // วันที่ 9: บัญชีนี้ห้ามดึงข้อมูลจาก Roblox
      a.sec = D.cleanSec(a.sec); // วันที่ 10
      if (!a.secret || typeof a.secret !== 'object' || Array.isArray(a.secret)) a.secret = {};
      return a;
    });
    // โปรไฟล์ที่ดึงมา: เก็บเฉพาะของบัญชีที่ยังมีอยู่ และเป็นออบเจ็กต์ปกติ
    var prof = store.profiles && typeof store.profiles === 'object' && !Array.isArray(store.profiles) ? store.profiles : {};
    var cleanProf = {};
    store.accounts.forEach(function (a) {
      var p = prof[a.id];
      if (p && typeof p === 'object' && !Array.isArray(p)) cleanProf[a.id] = p;
    });
    store.profiles = cleanProf;
    store.logs = store.logs.filter(function (l) { return l && typeof l === 'object' && typeof l.t === 'number'; });

    // กลุ่ม: ข้อมูลเสริมของชื่อกลุ่ม (สี/แมพเริ่มต้น/ดีเลย์) กลุ่มว่างๆ มีได้
    var gseen = Object.create(null);
    store.groups = store.groups.filter(function (g) { return g && typeof g === 'object' && !Array.isArray(g); }).map(function (g) {
      g.name = str(g.name, LIM.group);
      g.color = typeof g.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(g.color) ? g.color : '';
      g.mapName = str(g.mapName, LIM.map);
      g.mapTarget = D.validTarget(g.mapTarget) ? str(g.mapTarget, LIM.target) : '';
      g.delay = D.cleanDelay(g.delay);
      return g;
    }).filter(function (g) {
      var k = g.name.toLowerCase();
      if (!k || gseen[k]) return false;
      gseen[k] = 1;
      return true;
    });
    // ย้ายค่าดีเลย์ต่อกลุ่มจากวันที่ 2 (store.ui.groupDelay) มาไว้กับกลุ่มจริง
    var old = store.ui && store.ui.groupDelay;
    if (old && typeof old === 'object') {
      Object.keys(old).forEach(function (k) {
        var dl = D.cleanDelay(old[k]);
        if (dl == null) return;
        var low = String(k).toLowerCase();
        var meta = store.groups.filter(function (g) { return g.name.toLowerCase() === low; })[0];
        if (meta) { if (meta.delay == null) meta.delay = dl; return; }
        var acc = store.accounts.filter(function (a) { return a.group && a.group.toLowerCase() === low; })[0];
        if (acc) store.groups.push({ name: acc.group, color: '', mapName: '', mapTarget: '', delay: dl });
      });
      delete store.ui.groupDelay;
    }

    // แมพโปรด
    var mseen = Object.create(null);
    store.maps = store.maps.filter(function (m) { return m && typeof m === 'object' && !Array.isArray(m); }).map(function (m) {
      if (typeof m.id !== 'string' || !m.id || mseen[m.id]) m.id = D.uuid();
      mseen[m.id] = 1;
      m.name = str(m.name, LIM.map);
      m.category = str(m.category, LIM.category) || 'General';
      m.target = str(m.target, LIM.target);
      m.note = str(m.note, LIM.mapNote);
      m.addedAt = typeof m.addedAt === 'number' ? m.addedAt : 0;
      return m;
    }).filter(function (m) { return m.name && m.target && D.validTarget(m.target); });
    return store;
  };

  /* ---------- อ่านข้อมูล ---------- */
  D.list = function () { return ACM.S.store.accounts; };
  D.byId = function (id) { return D.list().filter(function (a) { return a.id === id; })[0] || null; };
  D.byName = function (name) { var k = D.key(name); return D.list().filter(function (a) { return D.key(a.name) === k; })[0] || null; };

  // ตัวเครื่องที่กำลังรัน (วันที่ 4 จะเติมตรงนี้) — id -> ข้อมูล process
  D.runtime = Object.create(null);
  D.running = function () { return D.list().filter(function (a) { var r = D.runtime[a.id]; return r && r.state !== 'launching'; }); };
  D.launching = function () { return D.list().filter(function (a) { return D.status(a) === 'Launching'; }); };
  D.status = function (a) {
    var r = D.runtime[a.id];
    if (r && r.state === 'launching') {
      if (r.until && r.until < Date.now()) delete D.runtime[a.id]; // เปิดไม่ขึ้นสถานะ "Running" ภายใน 90 วินาที -> กลับเป็นปกติ
      else return 'Launching';
    } else if (r) return 'Running';
    if (a.expired) return 'Expired';
    if (a.lastLaunch) return 'Offline';
    return 'Saved';
  };
  D.statusCount = function (st) {
    return D.list().filter(function (a) { return D.status(a) === st; }).length;
  };
  D.addedSince = function (ms) {
    var from = Date.now() - ms;
    return D.list().filter(function (a) { return a.addedAt >= from; }).length;
  };

  function tally(pick) {
    var map = Object.create(null), out = [];
    D.list().forEach(function (a) {
      [].concat(pick(a)).forEach(function (v) {
        if (!v) return;
        var k = v.toLowerCase();
        if (!map[k]) { map[k] = { name: v, count: 0 }; out.push(map[k]); }
        map[k].count++;
      });
    });
    return out;
  }
  // กลุ่มทั้งหมด = กลุ่มที่สร้างไว้ (แม้ไม่มีสมาชิก) + กลุ่มที่บัญชีอ้างถึง; {name, count, meta}
  D.groups = function () {
    var map = Object.create(null), out = [];
    ACM.S.store.groups.forEach(function (g) {
      var k = g.name.toLowerCase();
      if (!map[k]) { map[k] = { name: g.name, count: 0, meta: g }; out.push(map[k]); }
    });
    D.list().forEach(function (a) {
      if (!a.group) return;
      var k = a.group.toLowerCase();
      if (!map[k]) { map[k] = { name: a.group, count: 0, meta: null }; out.push(map[k]); }
      map[k].count++;
    });
    return out.sort(function (x, y) { return x.name.localeCompare(y.name); });
  };
  D.groupMeta = function (name) {
    var k = D.key(name);
    if (!k) return null;
    return ACM.S.store.groups.filter(function (g) { return g.name.toLowerCase() === k; })[0] || null;
  };
  // ชื่อกลุ่มแบบที่มีอยู่แล้ว (ตัวพิมพ์ใหญ่-เล็กตามของเดิม) กันได้ Main / main แยกกัน
  D.canonGroup = function (name) {
    var k = D.key(name);
    if (!k) return '';
    var m = D.groupMeta(name);
    if (m) return m.name;
    var a = D.list().filter(function (x) { return x.group && x.group.toLowerCase() === k; })[0];
    return a ? a.group : String(name).trim();
  };
  D.inGroup = function (name) {
    var k = D.key(name);
    return D.list().filter(function (a) { return k ? a.group.toLowerCase() === k : !a.group; });
  };
  D.groupDelay = function (name) {
    var m = D.groupMeta(name);
    var d = m && m.delay != null ? m.delay : D.cleanDelay(ACM.S.store.settings.launchDelay);
    return d == null ? 5 : d;
  };
  D.setGroupDelay = function (name, delay) {
    var m = D.groupMeta(name);
    if (!m) {
      m = { name: D.canonGroup(name), color: '', mapName: '', mapTarget: '', delay: null };
      ACM.S.store.groups.push(m);
    }
    m.delay = D.cleanDelay(delay);
    ACM.save();
  };

  // สร้าง/แก้กลุ่ม: f = {name, color, mapName, mapTarget, delay, members?: [id]}; orig = ชื่อเดิม (null = สร้างใหม่)
  D.saveGroup = function (orig, f) {
    var name = str(f.name, LIM.group);
    if (!name) throw new Error('Give the group a name');
    var k = D.key(name), ok = orig ? D.key(orig) : '';
    var clash = D.groups().filter(function (g) { return g.name.toLowerCase() === k && k !== ok; })[0];
    if (clash) throw new Error('A group named ' + clash.name + ' already exists');
    var target = str(f.mapTarget, LIM.target);
    if (!D.validTarget(target)) throw new Error('Map target must be a Place ID (digits) or an https://…roblox.com link');
    var mapName = str(f.mapName, LIM.map);
    if (!target) mapName = '';
    var delayRaw = f.delay == null ? '' : String(f.delay).trim();
    if (delayRaw !== '' && !/^\d{1,3}$/.test(delayRaw)) throw new Error('Delay must be a whole number of seconds (' + D.DELAY.min + '–' + D.DELAY.max + ')');
    if (delayRaw !== '' && (Number(delayRaw) < D.DELAY.min || Number(delayRaw) > D.DELAY.max)) throw new Error('Delay must be between ' + D.DELAY.min + ' and ' + D.DELAY.max + ' seconds');
    var color = typeof f.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.color) ? f.color : '';

    var meta = orig ? D.groupMeta(orig) : null;
    var oldName = orig ? (meta ? meta.name : orig) : '';
    if (!meta) { meta = { name: name, color: '', mapName: '', mapTarget: '', delay: null }; ACM.S.store.groups.push(meta); }
    meta.name = name; meta.color = color; meta.mapName = mapName; meta.mapTarget = target; meta.delay = D.cleanDelay(delayRaw);

    if (orig && oldName !== name) {
      var ok2 = D.key(oldName);
      D.list().forEach(function (a) { if (a.group && a.group.toLowerCase() === ok2) a.group = name; });
    }
    if (Array.isArray(f.members)) {
      var want = Object.create(null);
      f.members.forEach(function (id) { want[id] = 1; });
      D.list().forEach(function (a) {
        var inside = a.group && a.group.toLowerCase() === k;
        if (want[a.id]) a.group = name; else if (inside) a.group = '';
      });
    }
    ACM.log('Account', '', (orig ? 'Edited group ' : 'Created group ') + name);
    ACM.save();
    return meta;
  };
  D.deleteGroup = function (name) {
    var k = D.key(name), n = 0;
    ACM.S.store.groups = ACM.S.store.groups.filter(function (g) { return g.name.toLowerCase() !== k; });
    D.list().forEach(function (a) { if (a.group && a.group.toLowerCase() === k) { a.group = ''; n++; } });
    ACM.log('Account', '', 'Deleted group ' + name + (n ? ' (' + n + ' account' + (n > 1 ? 's' : '') + ' now have no group)' : ''));
    ACM.save();
    return n;
  };
  D.ungroupedCount = function () { return D.list().filter(function (a) { return !a.group; }).length; };
  D.tags = function () { return tally(function (a) { return a.tags; }).sort(function (x, y) { return x.name.localeCompare(y.name); }); };

  /* ---------- แมพโปรด (Favorite maps) ---------- */
  D.favMaps = function () {
    return ACM.S.store.maps.slice().sort(function (a, b) {
      var c = a.category.toLowerCase().localeCompare(b.category.toLowerCase());
      return c || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
  };
  D.favById = function (id) { return ACM.S.store.maps.filter(function (m) { return m.id === id; })[0] || null; };
  D.favByName = function (name) {
    var k = D.key(name);
    return k ? ACM.S.store.maps.filter(function (m) { return m.name.toLowerCase() === k; })[0] || null : null;
  };
  D.favCategories = function () {
    var seen = Object.create(null), out = [];
    D.favMaps().forEach(function (m) {
      var k = m.category.toLowerCase();
      if (!seen[k]) { seen[k] = { name: m.category, count: 0 }; out.push(seen[k]); }
      seen[k].count++;
    });
    return out;
  };
  D.saveMap = function (id, f) {
    var name = str(f.name, LIM.map);
    if (!name) throw new Error('Give the map a name');
    var target = str(f.target, LIM.target);
    if (!target) throw new Error('Enter a Place ID or a Roblox link');
    if (!D.validTarget(target)) throw new Error('Map target must be a Place ID (digits) or an https://…roblox.com link');
    var other = D.favByName(name);
    if (other && other.id !== id) throw new Error('A favorite map named ' + other.name + ' already exists');
    var m = id ? D.favById(id) : null;
    if (id && !m) throw new Error('This map no longer exists');
    if (!m) { m = { id: D.uuid(), addedAt: Date.now() }; ACM.S.store.maps.push(m); }
    m.name = name; m.category = str(f.category, LIM.category) || 'General'; m.target = target; m.note = str(f.note, LIM.mapNote);
    ACM.save();
    return m;
  };
  D.deleteMap = function (id) {
    var before = ACM.S.store.maps.length;
    ACM.S.store.maps = ACM.S.store.maps.filter(function (m) { return m.id !== id; });
    if (ACM.S.store.maps.length !== before) ACM.save();
    return before - ACM.S.store.maps.length;
  };

  // แมพที่จะใช้ตอน Launch: แมพของบัญชี > แมพโปรดที่ชื่อตรงกัน > แมพเริ่มต้นของกลุ่ม
  D.effectiveMap = function (a) {
    if (a.mapTarget) return { name: a.mapName, target: a.mapTarget, source: 'account' };
    var fav = a.mapName ? D.favByName(a.mapName) : null;
    if (fav) return { name: fav.name, target: fav.target, source: 'favorite' };
    var g = a.group ? D.groupMeta(a.group) : null;
    if (g && g.mapTarget) return { name: g.mapName || 'Group map', target: g.mapTarget, source: 'group' };
    return { name: a.mapName, target: '', source: '' };
  };

  var NONE = '__none__';
  D.NONE = NONE;

  function matches(a, q) {
    if (!q) return true;
    var hay = [a.name, a.note, a.description, a.group, a.mapName, a.tags.join(' ')].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  D.SORTS = [['added-desc', 'Newest first'], ['added-asc', 'Oldest first'], ['name', 'Name A–Z'], ['last', 'Last launch']];

  function sorter(mode) {
    return function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      var r = 0;
      if (mode === 'added-asc') r = a.addedAt - b.addedAt;
      else if (mode === 'name') r = a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      else if (mode === 'last') r = (b.lastLaunch || 0) - (a.lastLaunch || 0);
      else r = b.addedAt - a.addedAt;
      return r || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    };
  }

  // รายการที่มองเห็น: scope 'dash' = ค้นหาอย่างเดียว (5 แถวแรก), 'acc' = ค้นหา + กรองทั้งหมด
  D.view = function (scope) {
    var u = ACM.S.ui, q = (u.query || '').trim().toLowerCase();
    var st = u.filter || 'All', g = u.fGroup || '', t = u.fTag || '';
    var rows = D.list().filter(function (a) {
      if (!matches(a, q)) return false;
      if (scope === 'dash') return true;
      if (st !== 'All' && D.status(a) !== st) return false;
      if (g === NONE ? !!a.group : (g && a.group.toLowerCase() !== g.toLowerCase())) return false;
      if (t && !a.tags.some(function (x) { return x.toLowerCase() === t.toLowerCase(); })) return false;
      return true;
    });
    rows.sort(sorter(ACM.S.store.ui.sort || 'added-desc'));
    return scope === 'dash' ? rows.slice(0, 5) : rows;
  };
  D.filtersActive = function () {
    var u = ACM.S.ui;
    return !!((u.query || '').trim() || (u.filter && u.filter !== 'All') || u.fGroup || u.fTag);
  };

  // บัญชีที่ถูกเลือก "และมองเห็นอยู่" (กันลบ/แก้ของที่ถูกกรองซ่อนไว้โดยไม่ตั้งใจ)
  D.selected = function (rows) {
    var sel = ACM.S.ui.sel || {};
    return rows.filter(function (a) { return sel[a.id]; });
  };

  /* ---------- ตรวจชื่อซ้ำ + ชื่อไม่ถูกต้อง ---------- */
  D.classify = function (items) {
    var have = Object.create(null);
    D.list().forEach(function (a) { have[D.key(a.name)] = 1; });
    var out = { ok: [], dup: [], invalid: [], status: [] }; // status[i] = 'ok' | 'dup' | 'invalid' ตรงกับ items[i]
    items.forEach(function (it) {
      var name = str(it.name, LIM.name);
      if (!name) { out.invalid.push({ name: '', reason: 'Empty username' }); out.status.push('invalid'); return; }
      if (!D.validName(name)) { out.invalid.push({ name: name, reason: 'Not a Roblox username (3–20 letters, numbers or _)' }); out.status.push('invalid'); return; }
      var k = D.key(name);
      if (have[k]) { out.dup.push({ name: name }); out.status.push('dup'); return; }
      have[k] = 1;
      out.ok.push(it);
      out.status.push('ok');
    });
    return out;
  };

  /* ---------- เพิ่มบัญชี ---------- */
  D.add = function (items, defs) {
    defs = defs || {};
    var c = D.classify(items);
    var plain = [], refs = [], badCookies = 0;
    c.ok.forEach(function (it, i) {
      if (it.password) { refs.push([i, 'pw']); plain.push(String(it.password).slice(0, LIM.password)); }
      if (it.cookie) {
        var ck = D.cleanCookie(it.cookie);
        if (D.validCookie(ck)) { refs.push([i, 'cookie']); plain.push(ck); } else badCookies++;
      }
    });
    var p = plain.length ? ACM.api.protectMany(plain) : Promise.resolve([]);
    return p.then(function (enc) {
      if (!Array.isArray(enc) || enc.length !== plain.length) throw new Error('Encryption failed, nothing was saved');
      var secrets = c.ok.map(function () { return {}; });
      refs.forEach(function (r, k) { secrets[r[0]][r[1]] = enc[k]; });
      var now = Date.now(), ignored = 0, made = [], gcache = Object.create(null);
      var canon = function (g) { var k = D.key(g); if (!k) return ''; return gcache[k] || (gcache[k] = D.canonGroup(g)); };
      c.ok.forEach(function (it, i) {
        var target = str(it.mapTarget || defs.mapTarget, LIM.target);
        if (!D.validTarget(target)) { target = ''; ignored++; }
        var sec = secrets[i];
        var tags = D.cleanTags([].concat(D.cleanTags(it.tags), D.cleanTags(defs.tags)));
        made.push({
          id: D.uuid(), name: str(it.name, LIM.name),
          group: canon(str(it.group || defs.group, LIM.group)), tags: tags,
          note: str(it.note || defs.note, LIM.note), description: str(it.description || defs.description, LIM.description, true),
          mapName: str(it.mapName || defs.mapName, LIM.map), mapTarget: target,
          pinned: !!it.pinned, avatar: '', noFetch: false, sec: D.cleanSec(null), secret: sec, pwChangedAt: sec.pw ? now + i : null,
          addedAt: now + i, lastLaunch: null, expired: false
        });
      });
      made.forEach(function (a) { ACM.S.store.accounts.push(a); });
      if (!defs.quiet) { // คิวนำเข้า (วันที่ 11) เพิ่มทีละตัว จึงสรุปเป็นบรรทัดเดียวตอนจบแทน
        if (made.length && made.length <= 3) made.forEach(function (a) { ACM.log('Account', a.name, 'Added account'); });
        else if (made.length) ACM.log('Account', '', 'Added ' + made.length + ' accounts');
        if (c.dup.length) ACM.log('Account', '', 'Skipped ' + c.dup.length + ' duplicate' + (c.dup.length > 1 ? 's' : '') + ': ' + c.dup.slice(0, 5).map(function (d) { return d.name; }).join(', ') + (c.dup.length > 5 ? '…' : ''));
      }
      ACM.save();
      return { added: made.length, ids: made.map(function (a) { return a.id; }), dup: c.dup, invalid: c.invalid, ignoredTargets: ignored, badCookies: badCookies };
    });
  };

  /* ---------- ล็อกอินด้วยหน้าเว็บ Roblox (วันที่ 4) ----------
     cookie มาจากฝั่ง Rust เป็นข้อความที่เข้ารหัส DPAPI แล้ว (blob) หน้าจอไม่เคยเห็นตัว cookie
     login = {name, blob, userId}; common = {group, tags, mapName, mapTarget} -> {created, account} */
  D.addFromLogin = function (login, common) {
    common = common || {};
    var name = str(login && login.name, LIM.name);
    if (!login || !login.blob) throw new Error('The login did not return a cookie');
    if (!D.validName(name)) throw new Error('Roblox says this account is "' + name + '", which this app cannot save as a username (3–20 letters, numbers or _)');
    var uid = typeof login.userId === 'number' && login.userId > 0 ? login.userId : null;
    var have = D.byName(name);
    if (have) {
      have.secret.cookie = login.blob;
      have.expired = false; have.sec.session = null;
      if (uid) have.robloxId = uid;
      ACM.log('Account', have.name, 'Signed in with Roblox (cookie updated)');
      ACM.save();
      return { created: false, account: have };
    }
    var target = str(common.mapTarget, LIM.target);
    if (!D.validTarget(target)) target = '';
    var a = {
      id: D.uuid(), name: name, group: D.canonGroup(str(common.group, LIM.group)), tags: D.cleanTags(common.tags),
      note: '', description: '', mapName: str(common.mapName, LIM.map), mapTarget: target,
      pinned: false, avatar: '', noFetch: false, sec: D.cleanSec(null), secret: { cookie: login.blob }, pwChangedAt: null, robloxId: uid,
      addedAt: Date.now(), lastLaunch: null, expired: false
    };
    ACM.S.store.accounts.push(a);
    ACM.log('Account', a.name, 'Added account (signed in with Roblox)');
    ACM.save();
    return { created: true, account: a };
  };

  // อัปเดต cookie ของบัญชีที่มีอยู่จากการล็อกอินใหม่ — ต้องเป็นบัญชีเดียวกันเท่านั้น (เทียบชื่อ)
  D.applyLoginCookie = function (id, login) {
    var a = D.byId(id);
    if (!a) throw new Error('Account no longer exists');
    if (!login || !login.blob) throw new Error('The login did not return a cookie');
    if (D.key(login.name) !== D.key(a.name)) {
      throw new Error('You signed in as ' + login.name + ', but this is the account ' + a.name + '. Nothing was changed. Log out on the Roblox page first, then sign in as ' + a.name);
    }
    a.secret.cookie = login.blob;
    a.expired = false; a.sec.session = null;
    if (typeof login.userId === 'number' && login.userId > 0) a.robloxId = login.userId;
    ACM.log('Account', a.name, 'Signed in with Roblox (cookie updated)');
    ACM.save();
    return a;
  };

  /* ---------- แก้ไขบัญชี ---------- */
  D.update = function (id, f) {
    var a = D.byId(id);
    if (!a) return Promise.reject(new Error('Account no longer exists'));
    var name = str(f.name, LIM.name);
    if (!D.validName(name)) return Promise.reject(new Error('Username must be 3–20 letters, numbers or _ (no _ at the start or end)'));
    var other = D.byName(name);
    if (other && other.id !== id) return Promise.reject(new Error('Another account already uses the name ' + other.name));
    if (!D.validTarget(f.mapTarget)) return Promise.reject(new Error('Map target must be a Place ID (digits) or an https://…roblox.com link'));
    var rid = String(f.robloxId == null ? '' : f.robloxId).trim();
    if (rid && !/^[0-9]{1,15}$/.test(rid)) return Promise.reject(new Error('The Roblox user ID must be numbers only'));
    var ridNum = rid ? Number(rid) : null;
    if (ridNum !== null && ridNum <= 0) return Promise.reject(new Error('The Roblox user ID must be numbers only'));

    var plain = [], refs = [];
    var newPw = f.clearPassword ? '' : String(f.newPassword || '');
    var newCk = f.clearCookie ? '' : D.cleanCookie(f.newCookie);
    if (newPw) { refs.push('pw'); plain.push(newPw.slice(0, LIM.password)); }
    if (newCk) {
      if (!D.validCookie(newCk)) return Promise.reject(new Error('That does not look like a cookie (one line, no spaces, at least 60 characters)'));
      refs.push('cookie'); plain.push(newCk);
    }
    var p = plain.length ? ACM.api.protectMany(plain) : Promise.resolve([]);
    return p.then(function (enc) {
      if (!Array.isArray(enc) || enc.length !== plain.length) throw new Error('Encryption failed, nothing was saved');
      var old = a.name, now = Date.now(), changed = [];
      a.name = name;
      a.group = D.canonGroup(str(f.group, LIM.group));
      a.tags = D.cleanTags(f.tags);
      a.note = str(f.note, LIM.note);
      a.description = str(f.description, LIM.description, true);
      a.mapName = str(f.mapName, LIM.map);
      a.mapTarget = str(f.mapTarget, LIM.target);
      a.pinned = !!f.pinned;
      a.avatar = f.avatar || '';
      if (a.robloxId !== ridNum) { delete ACM.S.store.profiles[a.id]; a.robloxId = ridNum; changed.push('Roblox user ID ' + (ridNum ? 'set' : 'cleared')); } // คนละไอดี = ข้อมูลโปรไฟล์เก่าใช้ไม่ได้
      if (!!f.noFetch !== !!a.noFetch) { a.noFetch = !!f.noFetch; changed.push('Roblox data ' + (a.noFetch ? 'off' : 'on')); }
      if (f.clearPassword && a.secret.pw) { delete a.secret.pw; a.pwChangedAt = null; changed.push('password removed'); }
      if (f.clearCookie && a.secret.cookie) { delete a.secret.cookie; a.sec.session = null; changed.push('cookie removed'); ACM.log('Security', a.name, 'Saved sign-in (cookie) removed'); }
      refs.forEach(function (r, k) {
        a.secret[r] = enc[k];
        if (r === 'pw') { a.pwChangedAt = now; if (ACM.S.ui.sec) ACM.S.ui.sec.reuse = null; changed.push('password changed'); ACM.log('Security', a.name, 'Password changed (recorded in this app)'); }
        else { a.expired = false; a.sec.session = null; changed.push('cookie changed'); ACM.log('Security', a.name, 'Saved sign-in (cookie) replaced'); }
      });
      ACM.log('Account', a.name, old !== a.name ? 'Renamed ' + old + ' to ' + a.name : 'Edited account' + (changed.length ? ' (' + changed.join(', ') + ')' : ''));
      ACM.save();
      return a;
    });
  };

  D.togglePin = function (id) {
    var a = D.byId(id);
    if (!a) return;
    a.pinned = !a.pinned;
    ACM.save();
  };

  /* ---------- แก้หลายบัญชีพร้อมกัน ---------- */
  D.bulk = function (ids, o) {
    var set = Object.create(null), n = 0;
    ids.forEach(function (id) { set[id] = 1; });
    var addT = D.cleanTags(o.addTags), remT = D.cleanTags(o.removeTags).map(function (t) { return t.toLowerCase(); });
    D.list().forEach(function (a) {
      if (!set[a.id]) return;
      if (o.clearGroup) a.group = ''; else if (str(o.group)) a.group = D.canonGroup(str(o.group, LIM.group));
      if (addT.length || remT.length) {
        a.tags = D.cleanTags(a.tags.filter(function (t) { return remT.indexOf(t.toLowerCase()) < 0; }).concat(addT));
      }
      if (o.clearNote) a.note = ''; else if (str(o.note)) a.note = str(o.note, LIM.note);
      if (o.clearMap) { a.mapName = ''; a.mapTarget = ''; }
      else {
        if (str(o.mapName)) a.mapName = str(o.mapName, LIM.map);
        if (str(o.mapTarget)) a.mapTarget = str(o.mapTarget, LIM.target);
      }
      if (o.pin === 'pin') a.pinned = true; else if (o.pin === 'unpin') a.pinned = false;
      n++;
    });
    if (n) { ACM.log('Account', '', 'Bulk edit: updated ' + n + ' account' + (n > 1 ? 's' : '')); ACM.save(); }
    return n;
  };

  /* ---------- ลบ ---------- */
  D.remove = function (ids) {
    var set = Object.create(null), names = [];
    ids.forEach(function (id) { set[id] = 1; });
    var keep = D.list().filter(function (a) { if (set[a.id]) { names.push(a.name); return false; } return true; });
    var n = D.list().length - keep.length;
    if (!n) return 0;
    ACM.S.store.accounts = keep;
    ids.forEach(function (id) {
      if (ACM.S.ui.sel) delete ACM.S.ui.sel[id];
      if (ACM.S.ui.revealed) delete ACM.S.ui.revealed[id];
      if (ACM.S.store.profiles) delete ACM.S.store.profiles[id];
      if (ACM.S.store.ui.lastTarget) delete ACM.S.store.ui.lastTarget[id];
    });
    ACM.log('Account', n === 1 ? names[0] : '', n === 1 ? 'Deleted account' : 'Deleted ' + n + ' accounts');
    ACM.save();
    return n;
  };

  /* ---------- ดูรหัสผ่าน (ถอดรหัสชั่วคราวในหน่วยความจำ) ---------- */
  D.revealPassword = function (id) {
    var a = D.byId(id);
    if (!a || !a.secret.pw) return Promise.reject(new Error('No password saved'));
    return ACM.api.unprotect(a.secret.pw);
  };

  /* ============================================================ CSV / JSON */
  function detectDelim(text) {
    var line = text.split(/\r?\n/).filter(function (l) { return l.trim(); })[0] || '';
    var best = ',', bestN = -1;
    [',', ';', '\t'].forEach(function (d) {
      var n = line.split(d).length - 1;
      if (n > bestN) { bestN = n; best = d; }
    });
    return best;
  }
  D.parseCsv = function (text, delim) {
    delim = delim || ',';
    var rows = [], row = [], cur = '', inq = false;
    for (var i = 0; i < text.length; i++) {
      var c = text.charAt(i);
      if (inq) {
        if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else inq = false; }
        else cur += c;
      } else if (c === '"' && cur === '') inq = true;
      else if (c === delim) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text.charAt(i + 1) === '\n') i++;
        row.push(cur); cur = ''; rows.push(row); row = [];
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return !(r.length === 1 && r[0].trim() === ''); });
  };

  // กัน CSV injection: เซลล์ที่ขึ้นต้นด้วย = + - @ จะถูกใส่ ' นำหน้าตอนส่งออก และเอาออกตอนนำเข้า
  function csvCell(v) {
    v = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return /[",;\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  D.csvCell = csvCell;
  function unq(v) { v = String(v == null ? '' : v); return /^'[=+\-@\t\r]/.test(v) ? v.slice(1) : v; }

  var COLS = ['username', 'group', 'tags', 'note', 'description', 'map_name', 'map_target', 'pinned', 'added_at', 'last_launch'];
  function exportRow(a) {
    return {
      username: a.name, group: a.group, tags: a.tags.join(';'), note: a.note, description: a.description,
      map_name: a.mapName, map_target: a.mapTarget, pinned: a.pinned ? 'yes' : 'no',
      added_at: a.addedAt ? new Date(a.addedAt).toISOString() : '', last_launch: a.lastLaunch ? new Date(a.lastLaunch).toISOString() : ''
    };
  }
  // ส่งออกไม่รวมรหัสผ่าน/Cookie/รูปโปรไฟล์ (ตั้งใจ)
  D.toCsv = function (accounts) {
    var lines = [COLS.join(',')];
    accounts.forEach(function (a) {
      var r = exportRow(a);
      lines.push(COLS.map(function (c) { return csvCell(r[c]); }).join(','));
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  };
  D.toJson = function (accounts) {
    return JSON.stringify({
      app: 'Skibidi Super X Account Manager', appVersion: ACM.VERSION, exportedAt: new Date().toISOString(),
      note: 'Passwords and cookies are never included in this file.',
      accounts: accounts.map(exportRow)
    }, null, 2) + '\n';
  };

  /* ---------- นำเข้า ---------- */
  var HEAD = {
    username: 'name', name: 'name', user: 'name', account: 'name',
    password: 'password', pass: 'password', cookie: 'cookie',
    group: 'group', tags: 'tags', tag: 'tags', note: 'note', notes: 'note', description: 'description',
    map: 'mapName', map_name: 'mapName', mapname: 'mapName',
    map_target: 'mapTarget', maptarget: 'mapTarget', placeid: 'mapTarget', place_id: 'mapTarget',
    pinned: 'pinned', favorite: 'pinned'
  };
  function headKey(h) { return HEAD[String(h).trim().toLowerCase().replace(/[\s-]+/g, '_')] || ''; }
  function yes(v) { return /^(1|true|yes|y|pinned)$/i.test(String(v == null ? '' : v).trim()); }

  function fromRecord(rec) {
    var o = {};
    Object.keys(rec).forEach(function (k) {
      var f = headKey(k);
      if (!f) return;
      var v = rec[k];
      if (f === 'tags') o.tags = Array.isArray(v) ? v : unq(v);
      else if (f === 'pinned') o.pinned = typeof v === 'boolean' ? v : yes(v);
      else if (typeof v !== 'string' && typeof v !== 'number') o[f] = '';
      // รหัสผ่าน/Cookie ต้องเก็บตามจริง ไม่ผ่านการลบ ' นำหน้า (ใช้กับข้อมูลที่เราส่งออกเองเท่านั้น และส่งออกไม่มีความลับอยู่แล้ว)
      else o[f] = (f === 'password' || f === 'cookie') ? String(v) : unq(v);
    });
    return o;
  }

  D.parseLines = function (text) {
    var items = [];
    String(text || '').split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === '#') return;
      var i = line.indexOf(':');
      items.push(i < 0 ? { name: line } : { name: line.slice(0, i).trim(), password: line.slice(i + 1) });
    });
    return items;
  };

  D.parseImport = function (fileName, text) {
    text = String(text || '').replace(/^﻿/, '');
    var ext = (/\.([A-Za-z0-9]+)$/.exec(fileName) || [])[1] || '';
    ext = ext.toLowerCase();
    var items = [], kind = 'txt';
    try {
      if (ext === 'json') {
        kind = 'json';
        var data = JSON.parse(text);
        var arr = Array.isArray(data) ? data : (data && Array.isArray(data.accounts) ? data.accounts : null);
        if (!arr) return { error: 'JSON must be a list of accounts, or an object with an "accounts" list' };
        arr.forEach(function (e) {
          if (typeof e === 'string') items.push(D.parseLines(e)[0] || { name: '' });
          else if (e && typeof e === 'object' && !Array.isArray(e)) items.push(fromRecord(e));
        });
      } else if (ext === 'csv' || ext === 'tsv') {
        kind = 'csv';
        var rows = D.parseCsv(text, ext === 'tsv' ? '\t' : detectDelim(text));
        if (rows.length) {
          var heads = rows[0].map(headKey);
          var hasHead = heads.indexOf('name') >= 0;
          if (!hasHead) heads = ['name', 'password'];
          rows.slice(hasHead ? 1 : 0).forEach(function (r) {
            var rec = {};
            heads.forEach(function (h, i) { if (h && r[i] != null) rec[h] = r[i]; });
            items.push(fromRecord(rec));
          });
        }
      } else {
        items = D.parseLines(text);
      }
    } catch (e) {
      return { error: kind === 'json' ? 'This file is not valid JSON' : 'Could not read this file' };
    }
    if (items.length > LIM.import) return { error: 'Too many rows (' + items.length + '). The limit is ' + LIM.import + ' per import' };
    return { kind: kind, items: items };
  };
})();
