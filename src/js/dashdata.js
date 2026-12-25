/* ข้อมูลของ Dashboard (วันที่ 17) — เลย์เอาต์วิดเจ็ต, คะแนนสุขภาพบัญชี, กราฟจำนวนบัญชี, พื้นที่ข้อมูล
   คำนวณในเครื่องจากข้อมูลที่โปรแกรมมีเท่านั้น (คะแนนนี้ไม่ใช่คะแนนของ Roblox) · หน้าจออยู่ใน pages/dashboard.js */
(function () {
  var D = ACM.data;
  var G = (ACM.dash = {});
  var DAY = 86400000;

  G.UNUSED_DAYS = 30;

  // [id, ชื่อ, ความกว้างเริ่มต้น 1..3] ลำดับนี้คือลำดับเริ่มต้น
  G.WIDGETS = [
    ['stats', 'Overview', 3],
    ['health', 'Account Health', 1],
    ['alerts', 'Security Alerts', 1],
    ['quick', 'Quick Actions', 1],
    ['accounts', 'Accounts', 2],
    ['instances', 'Running Instances', 1],
    ['timeline', 'Recent Activity', 2],
    ['backup', 'Backup Status', 1],
    ['recentAdded', 'Recently Added', 1],
    ['recentUsed', 'Recently Used', 1],
    ['favorites', 'Favorite Accounts', 1],
    ['growth', 'Account Growth', 2],
    ['statistics', 'Account Statistics', 1],
    ['logins', 'Launch History', 1],
    ['system', 'System Status', 1],
    ['storage', 'Storage Usage', 1]
  ];
  var BY_ID = {};
  G.WIDGETS.forEach(function (w) { BY_ID[w[0]] = w; });
  G.title = function (id) { return BY_ID[id] ? BY_ID[id][1] : id; };

  /* ------------------------------------------------------------------ เลย์เอาต์ (เก็บใน store.ui.dash) */
  function raw() {
    var u = ACM.S.store.ui, d = u.dash;
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = u.dash = {};
    if (!Array.isArray(d.order)) d.order = [];
    if (!Array.isArray(d.hidden)) d.hidden = [];
    if (!d.size || typeof d.size !== 'object' || Array.isArray(d.size)) d.size = {};
    return d;
  }
  // ลำดับครบทุกวิดเจ็ตเสมอ: ที่บันทึกไว้ก่อน แล้วต่อด้วยตัวที่ยังไม่มี (วิดเจ็ตใหม่ไม่หายเมื่ออัปเดต)
  G.order = function () {
    var seen = Object.create(null), out = [];
    raw().order.concat(G.WIDGETS.map(function (w) { return w[0]; })).forEach(function (id) {
      if (BY_ID[id] && !seen[id]) { seen[id] = 1; out.push(id); }
    });
    return out;
  };
  G.isHidden = function (id) { return raw().hidden.indexOf(id) >= 0; };
  G.visible = function () { return G.order().filter(function (id) { return !G.isHidden(id); }); };
  G.hiddenList = function () { return G.order().filter(G.isHidden); };
  G.size = function (id) {
    var n = raw().size[id];
    return n === 1 || n === 2 || n === 3 ? n : BY_ID[id] ? BY_ID[id][2] : 1;
  };
  function commit(order) { raw().order = order; ACM.save(); }
  // ย้าย id ไปอยู่ก่อน/หลัง target
  G.moveNear = function (id, target, after) {
    if (id === target || !BY_ID[id] || !BY_ID[target]) return false;
    var o = G.order().filter(function (x) { return x !== id; });
    o.splice(o.indexOf(target) + (after ? 1 : 0), 0, id);
    commit(o);
    return true;
  };
  // ขยับทีละ 1 ตำแหน่งในบรรดาวิดเจ็ตที่มองเห็น (-1 = ก่อนหน้า, 1 = ถัดไป)
  G.step = function (id, dir) {
    var v = G.visible(), i = v.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= v.length) return false;
    return G.moveNear(id, v[j], dir > 0);
  };
  G.hide = function (id) {
    if (!BY_ID[id] || G.isHidden(id)) return;
    raw().hidden.push(id); ACM.save();
  };
  G.show = function (id) {
    raw().hidden = raw().hidden.filter(function (x) { return x !== id; }); ACM.save();
  };
  G.cycleSize = function (id) {
    if (!BY_ID[id]) return;
    raw().size[id] = (G.size(id) % 3) + 1; ACM.save();
  };
  G.reset = function () { ACM.S.store.ui.dash = { order: [], hidden: [], size: {} }; ACM.save(); };

  /* ------------------------------------------------------------------ สุขภาพบัญชี */
  // คืน {score 0..100, reasons:[ข้อความ]}
  G.accountHealth = function (a, now, dupes) {
    now = now || Date.now();
    var score = 100, reasons = [];
    function minus(n, why) { score -= n; reasons.push(why); }
    var ss = a.sec && a.sec.session;
    if (ss && ss.state === 'mismatch') minus(40, 'Sign-in belongs to another account');
    else if (a.expired || (ss && ss.state === 'expired')) minus(40, 'Sign-in expired');
    else if (!a.secret.cookie) minus(20, 'No saved sign-in');
    if (dupes && dupes[a.id]) minus(20, 'Duplicate account');
    if (a.sec && a.sec.notes.some(function (n) { return !n.done; })) minus(15, 'Open security note');
    if (!(a.sec && a.sec.twoStep)) minus(15, '2-step not ticked');
    if (now - (a.lastLaunch || a.addedAt || now) > G.UNUSED_DAYS * DAY) minus(10, 'Not used for 30+ days');
    if (!(a.sec && a.sec.email)) minus(5, 'Email not ticked');
    return { score: Math.max(0, score), reasons: reasons };
  };
  G.duplicates = function () {
    var names = Object.create(null), ids = Object.create(null), out = Object.create(null);
    D.list().forEach(function (a) {
      var k = D.key(a.name);
      if (names[k]) { out[a.id] = 1; out[names[k]] = 1; } else names[k] = a.id;
      if (a.robloxId) { if (ids[a.robloxId]) { out[a.id] = 1; out[ids[a.robloxId]] = 1; } else ids[a.robloxId] = a.id; }
    });
    return out;
  };
  G.band = function (score) { return score >= 80 ? 'ok' : score >= 50 ? 'warn' : 'bad'; };
  G.health = function (now) {
    var dup = G.duplicates(), counts = { ok: 0, warn: 0, bad: 0 }, sum = 0;
    var list = D.list().map(function (a) {
      var h = G.accountHealth(a, now, dup);
      sum += h.score; counts[G.band(h.score)]++;
      return { a: a, score: h.score, reasons: h.reasons };
    });
    list.sort(function (x, y) { return x.score - y.score || x.a.name.localeCompare(y.a.name); });
    return { score: list.length ? Math.round(sum / list.length) : null, counts: counts, list: list };
  };

  /* ------------------------------------------------------------------ กราฟจำนวนบัญชี (นับจากวันที่เพิ่มในโปรแกรม) */
  G.growth = function (weeks, now) {
    weeks = weeks || 8;
    var d = new Date(now || Date.now());
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // วันจันทร์ของสัปดาห์นี้
    var out = [], list = D.list();
    for (var i = weeks - 1; i >= 0; i--) {
      var s = new Date(d), e = new Date(d);
      s.setDate(s.getDate() - i * 7); e.setDate(e.getDate() - i * 7 + 7);
      var from = s.getTime(), to = e.getTime(), added = 0, total = 0;
      list.forEach(function (a) {
        if (a.addedAt < to) total++;
        if (a.addedAt >= from && a.addedAt < to) added++;
      });
      out.push({ start: from, label: ACM.pad2(s.getDate()) + '/' + ACM.pad2(s.getMonth() + 1), added: added, total: total });
    }
    return out;
  };

  /* ------------------------------------------------------------------ พื้นที่ข้อมูลในโปรแกรม (ขนาดโดยประมาณของ data.json) */
  G.bytes = function (v) { return v === undefined || (v && typeof v === 'object' && !Object.keys(v).length) ? 0 : new Blob([JSON.stringify(v)]).size; };
  G.storage = function () {
    var s = ACM.S.store;
    var parts = [
      ['Accounts', G.bytes(s.accounts)],
      ['Roblox data', G.bytes(s.profiles)],
      ['Activity Logs', G.bytes(s.logs)],
      ['Security log', G.bytes(s.security)],
      ['Automation', G.bytes(s.automation)]
    ];
    var total = G.bytes(s), known = parts.reduce(function (n, p) { return n + p[1]; }, 0);
    parts.push(['Settings and other', Math.max(0, total - known)]);
    return { total: total, parts: parts };
  };
  G.fmtBytes = function (n) {
    if (n == null) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  };

  /* ------------------------------------------------------------------ ประวัติการเปิดบัญชี (จากโปรแกรมนี้ ไม่ใช่ของ Roblox) */
  G.launches = function (limit) {
    var out = [], logs = ACM.S.store.logs;
    for (var i = 0; i < logs.length && out.length < limit; i++) {
      var l = logs[i];
      if ((l.type === 'Launch' && /^Launched /.test(l.text)) || (l.type === 'Rejoin' && /^Rejoined/.test(l.text)) || /^Signed in with Roblox|^Added account \(signed in/.test(l.text)) out.push(l);
    }
    return out;
  };
  G.errorsSince = function (ms) {
    var from = Date.now() - ms;
    return ACM.S.store.logs.filter(function (l) { return l.type === 'Error' && l.t >= from; }).length;
  };
})();
