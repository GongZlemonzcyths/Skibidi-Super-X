/* Automation Center (วันที่ 16) — ตัวตั้งเวลา, กฎจัดหมวดบัญชี, ตรวจข้อมูล, รายงาน, ศูนย์แจ้งเตือน (หน้าจออยู่ใน pages/automation.js)
   ทุกงานทำงาน "เฉพาะตอนโปรแกรมเปิดอยู่" (รวมตอนย่อลงถาด) และทุกงานที่ติดต่อ Roblox ปิดไว้เป็นค่าเริ่มต้น */
(function () {
  var D = ACM.data, A = ACM.actions, T = ACM.tools, R = ACM.rbx;
  var AU = (ACM.auto = {});
  var HOUR = 3600000, DAY = 86400000;

  AU.CHECK = 30000;           // ตรวจว่าถึงเวลางานไหนทุก 30 วินาที
  AU.FIRST = 60000;           // รอให้โปรแกรมตั้งตัวก่อนรอบแรก
  AU.RESUME_AFTER = 900000;   // คิวรีเฟรชอัตโนมัติที่โดนจำกัดความถี่ ลองต่อหลัง 15 นาที
  AU.RULES_MAX = 30;
  AU.INBOX_MAX = 100;
  AU.RULES_EVERY = 600000;

  // [รหัส, ข้อความ]
  AU.EVENTS = [
    ['launch_failed', 'A launch failed'],
    ['rejoin_dropped', 'A client dropped during Rejoin'],
    ['rejoin_stopped', 'Rejoin gave up on an account'],
    ['backup_failed', 'An automatic backup failed'],
    ['login_expired', 'A saved sign-in expired'],
    ['refresh_done', 'The profile refresh queue finished'],
    ['import_done', 'The import queue finished'],
    ['security', 'Security reminder'],
    ['validation', 'The data check found problems'],
    ['report', 'A scheduled report is ready'],
    ['update', 'A new version is available']
  ];
  var EVENT_LABEL = {};
  AU.EVENTS.forEach(function (e) { EVENT_LABEL[e[0]] = e[1]; });
  AU.label = function (ev) { return EVENT_LABEL[ev] || ev; };

  // เงื่อนไขของกฎ: [รหัส, ข้อความ, ชนิดค่าที่ต้องกรอก: 'text' | 'days' | '']
  AU.WHEN = [
    ['name_starts', 'Username starts with', 'text'], ['name_contains', 'Username contains', 'text'], ['note_contains', 'Note contains', 'text'],
    ['group_is', 'Group is', 'text'], ['tag_has', 'Has the tag', 'text'], ['unused_days', 'Not launched for (days)', 'days'],
    ['never_launched', 'Never launched', ''], ['no_password', 'No password saved', ''], ['no_cookie', 'No saved sign-in', ''],
    ['expired', 'Saved sign-in expired', ''], ['no_userid', 'No Roblox user ID', '']
  ];
  AU.kindOf = function (when) { var w = AU.WHEN.filter(function (x) { return x[0] === when; })[0]; return w ? w[2] : null; };

  /* ------------------------------------------------------------------ ค่าตั้งต้น + ล้างข้อมูล */
  AU.defaults = function () {
    var rules = {};
    AU.EVENTS.forEach(function (e) { rules[e[0]] = { app: true, discord: false }; });
    return {
      refresh: { on: false, hours: 12, staleDays: 3, rate: 4, last: 0, result: '' },
      sync: { on: false, at: '20:00', findIds: false, sessions: false, last: 0, result: '' },
      validate: { on: true, hours: 24, last: 0, result: '' },
      reminder: { on: false, days: 14, last: 0, result: '' },
      report: { on: false, every: 'week', day: 1, at: '09:00', toFile: true, toDiscord: false, names: false, last: 0, result: '', text: '', textAt: 0 },
      categorize: { on: false, rules: [], last: 0, result: '' },
      imports: { autoStart: false, delay: 1, lookup: false },
      notify: { on: true, quiet: false, from: '23:00', to: '07:00', rules: rules },
      inbox: [], seenAt: 0
    };
  };

  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function num(v, min, max, def) { v = Number(v); return isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : def; }
  function hhmm(v, def) { return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : def; }
  AU.validTime = function (v) { return hhmm(v, '') !== ''; };

  AU.cleanRule = function (r) {
    if (!isObj(r)) return null;
    var kind = AU.kindOf(r.when);
    if (kind === null) return null;
    var then = r.then === 'group' ? 'group' : 'tag';
    var target = then === 'tag' ? (D.cleanTags([r.target])[0] || '') : D.str(r.target, D.LIMITS.group);
    var value = kind === 'days' ? num(r.value, 1, 3650, 30) : kind === 'text' ? D.str(r.value, 40) : '';
    if (!target || (kind === 'text' && !value)) return null;
    return { id: typeof r.id === 'string' && r.id ? r.id : D.uuid(), on: r.on !== false, when: r.when, value: value, then: then, target: target, revert: then === 'tag' && !!r.revert };
  };

  AU.normalize = function (store) {
    var d = AU.defaults(), a = isObj(store.automation) ? store.automation : {};
    var out = {};
    ['refresh', 'sync', 'validate', 'reminder', 'report', 'categorize', 'imports', 'notify'].forEach(function (k) {
      var src = isObj(a[k]) ? a[k] : {}, o = d[k];
      Object.keys(o).forEach(function (f) { if (src[f] !== undefined && typeof src[f] === typeof o[f] && Array.isArray(src[f]) === Array.isArray(o[f])) o[f] = src[f]; });
      out[k] = o;
    });
    out.refresh.hours = num(out.refresh.hours, 1, 168, 12);
    out.refresh.staleDays = num(out.refresh.staleDays, 1, 30, 3);
    out.refresh.rate = num(out.refresh.rate, 1, 10, 4);
    out.sync.at = hhmm(out.sync.at, '20:00');
    out.validate.hours = num(out.validate.hours, 1, 168, 24);
    out.reminder.days = num(out.reminder.days, 1, 90, 14);
    out.report.at = hhmm(out.report.at, '09:00');
    out.report.every = out.report.every === 'day' ? 'day' : 'week';
    out.report.day = num(out.report.day, 0, 6, 1);
    out.report.text = String(out.report.text).slice(0, 8000);
    out.categorize.rules = out.categorize.rules.map(AU.cleanRule).filter(Boolean).slice(0, AU.RULES_MAX);
    out.imports.delay = num(out.imports.delay, 0, 10, 1);
    out.notify.from = hhmm(out.notify.from, '23:00');
    out.notify.to = hhmm(out.notify.to, '07:00');
    var rules = AU.defaults().notify.rules;
    Object.keys(rules).forEach(function (k) {
      var r = isObj(out.notify.rules) ? out.notify.rules[k] : null;
      if (isObj(r)) rules[k] = { app: r.app !== false, discord: !!r.discord };
    });
    out.notify.rules = rules;
    out.inbox = (Array.isArray(a.inbox) ? a.inbox : []).filter(function (n) { return isObj(n) && typeof n.t === 'number' && typeof n.text === 'string'; }).slice(0, AU.INBOX_MAX);
    out.seenAt = typeof a.seenAt === 'number' ? a.seenAt : 0;
    store.automation = out;
    return out;
  };
  AU.cfg = function () { return ACM.S.store.automation; };

  /* ------------------------------------------------------------------ เวลา */
  // เวลา HH:MM ล่าสุดที่ผ่านมาแล้ว (ถ้าระบุ day = วันในสัปดาห์ 0..6 ต้องตรงวันนั้น)
  AU.lastSlot = function (now, at, day) {
    var p = hhmm(at, '00:00').split(':'), d = new Date(now);
    d.setHours(Number(p[0]), Number(p[1]), 0, 0);
    if (d.getTime() > now) d.setDate(d.getDate() - 1);
    if (day != null) while (d.getDay() !== day) d.setDate(d.getDate() - 1);
    return d.getTime();
  };
  AU.nextSlot = function (now, at, day) {
    var d = new Date(AU.lastSlot(now, at, day));
    d.setDate(d.getDate() + (day != null ? 7 : 1));
    return d.getTime();
  };
  AU.quietNow = function (now) {
    var n = AU.cfg().notify;
    if (!n.quiet) return false;
    var d = new Date(now || Date.now()), cur = d.getHours() * 60 + d.getMinutes();
    function min(s) { var p = s.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
    var a = min(n.from), b = min(n.to);
    if (a === b) return false;
    return a < b ? cur >= a && cur < b : cur >= a || cur < b;   // ข้ามเที่ยงคืนได้
  };

  /* ------------------------------------------------------------------ การแจ้งเตือน */
  AU.unread = function () { var c = AU.cfg(); return c.inbox.filter(function (n) { return n.t > c.seenAt; }).length; };
  // o = {silent: ไม่เด้ง toast (ผู้เรียกแสดงเองแล้ว), noDiscord}
  AU.notify = function (ev, text, account, o) {
    if (!ACM.S) return false;
    o = o || {};
    var c = AU.cfg(), n = c.notify, now = Date.now();
    c.inbox.unshift({ t: now, ev: ev, text: String(text || '').slice(0, 300), account: account || '' });
    if (c.inbox.length > AU.INBOX_MAX) c.inbox.length = AU.INBOX_MAX;
    ACM.save();
    if (!n.on || AU.quietNow(now)) return false;   // ยังเก็บในรายการ แค่ไม่เด้ง
    var rule = n.rules[ev] || { app: true, discord: false };
    if (rule.discord && !o.noDiscord && ACM.rejoin.webhookReady()) ACM.rejoin.notify('info', ACM.i18n.t(AU.label(ev)), ACM.i18n.t(String(text || AU.label(ev))));
    if (rule.app && !o.silent && !ACM.lock.locked && !ACM.S.toast) ACM.toast(String(text || AU.label(ev)));
    else if (!ACM.lock.locked && !ACM.S.ui.dlg) ACM.render();
    return true;
  };

  // เหตุการณ์ส่วนใหญ่รู้ได้จาก log ที่โมดูลต่างๆ เขียนอยู่แล้ว
  AU.fromLog = function (type, account, text) {
    var ev = '';
    if (type === 'Error' && /^Launch failed/.test(text)) ev = 'launch_failed';
    else if (type === 'Rejoin' && text === 'Client dropped') ev = 'rejoin_dropped';
    else if (type === 'Error' && /^(Rejoin|Auto restart) stopped/.test(text)) ev = 'rejoin_stopped';
    else if (type === 'Error' && /^Automatic backup failed/.test(text)) ev = 'backup_failed';
    else if (/the saved sign-in has expired|^Cookie checked: expired/.test(text)) ev = 'login_expired';
    else if (/^Profile refresh finished/.test(text)) ev = 'refresh_done';
    else if (/^Import queue: added/.test(text)) ev = 'import_done';
    else if (type === 'Update' && /is available$/.test(text)) ev = 'update';
    else if (type === 'Security' && /^Security notification:/.test(text)) return AU.notify('security', text, '', { silent: true, noDiscord: true }); // Security Center เด้ง/ส่งเองแล้ว
    else return false;
    // ตรวจอัปเดตอัตโนมัติตั้งใจให้เงียบ (กดตรวจเอง updater เด้งเองอยู่แล้ว) จึงแค่เก็บเข้ากระดิ่ง
    return AU.notify(ev, text, account, ev === 'update' ? { silent: true } : undefined);
  };
  var baseLog = ACM.log;
  ACM.log = function (type, account, text) {
    baseLog(type, account, text);
    try { AU.fromLog(type, account, String(text || '')); } catch (e) { ACM.reportError('js', 'automation: ' + ACM.errText(e)); }
  };

  /* ------------------------------------------------------------------ กฎจัดหมวดอัตโนมัติ */
  AU.matches = function (a, rule, now) {
    var v = rule.value, k = D.key(v);
    switch (rule.when) {
      case 'name_starts': return D.key(a.name).indexOf(k) === 0;
      case 'name_contains': return D.key(a.name).indexOf(k) >= 0;
      case 'note_contains': return (a.note + '\n' + a.description).toLowerCase().indexOf(k) >= 0;
      case 'group_is': return D.key(a.group) === k;
      case 'tag_has': return a.tags.some(function (t) { return t.toLowerCase() === k; });
      case 'unused_days': return (now || Date.now()) - (a.lastLaunch || a.addedAt) > v * DAY;
      case 'never_launched': return !a.lastLaunch;
      case 'no_password': return !a.secret.pw;
      case 'no_cookie': return !a.secret.cookie;
      case 'expired': return !!a.expired;
      case 'no_userid': return !a.robloxId;
    }
    return false;
  };
  // สิ่งที่กฎ "จะเปลี่ยน" (ยังไม่เปลี่ยนจริง) — ไม่ทับกลุ่มที่ผู้ใช้ตั้งไว้แล้ว
  AU.planRules = function (rules, now) {
    var on = (rules || AU.cfg().categorize.rules).filter(function (r) { return r.on; }), out = [];
    D.list().forEach(function (a) {
      var want = Object.create(null), drop = Object.create(null), group = '';
      on.forEach(function (r) {
        var hit = AU.matches(a, r, now);
        if (r.then === 'group') { if (hit && !a.group && !group) group = r.target; return; }
        var k = r.target.toLowerCase();
        if (hit) want[k] = r.target; else if (r.revert) drop[k] = 1;
      });
      var have = a.tags.map(function (t) { return t.toLowerCase(); });
      var remove = Object.keys(drop).filter(function (k) { return !want[k] && have.indexOf(k) >= 0; });
      var room = D.LIMITS.tags - (have.length - remove.length);
      var add = Object.keys(want).filter(function (k) { return have.indexOf(k) < 0; }).map(function (k) { return want[k]; }).slice(0, Math.max(0, room));
      if (add.length || remove.length || group) out.push({ a: a, add: add, remove: remove, group: group });
    });
    return out;
  };
  AU.runRules = function (manual) {
    var c = AU.cfg().categorize, plan = AU.planRules();
    plan.forEach(function (p) {
      p.a.tags = D.cleanTags(p.a.tags.filter(function (t) { return p.remove.indexOf(t.toLowerCase()) < 0; }).concat(p.add));
      if (p.group) p.a.group = D.canonGroup(p.group);
    });
    c.last = Date.now();
    c.result = plan.length ? 'Updated ' + plan.length + ' account' + (plan.length === 1 ? '' : 's') : 'Nothing to change';
    if (plan.length) ACM.log('Account', '', 'Categorize rules: updated ' + plan.length + ' account' + (plan.length === 1 ? '' : 's'));
    ACM.save();
    if (manual || plan.length) ACM.render();
    return plan.length;
  };
  AU.addRule = function (r) {
    var c = AU.cfg().categorize, clean = AU.cleanRule(r);
    if (!clean) return null;
    if (c.rules.length >= AU.RULES_MAX) return null;
    c.rules.push(clean); ACM.save();
    return clean;
  };

  /* ------------------------------------------------------------------ ตรวจข้อมูล (ในเครื่องล้วน ไม่ถอดรหัสอะไร ไม่เรียก Roblox) */
  var BLOB = /^[A-Za-z0-9+\/=:_-]+$/;
  AU.validate = function () {
    var out = [], names = Object.create(null), ids = Object.create(null), cookies = Object.create(null);
    function add(level, code, a, text, fix) { out.push({ level: level, code: code, id: a ? a.id : '', name: a ? a.name : '', text: text, fix: fix || '' }); }
    D.list().forEach(function (a) {
      var k = D.key(a.name);
      if (names[k]) add('high', 'dupName', a, 'Same username as another account'); else names[k] = 1;
      if (!D.validName(a.name)) add('med', 'badName', a, 'Not a Roblox username (3–20 letters, numbers or _)');
      if (a.robloxId) { if (ids[a.robloxId]) add('high', 'dupId', a, 'Same Roblox user ID as ' + ids[a.robloxId]); else ids[a.robloxId] = a.name; }
      if (a.secret.cookie) { if (cookies[a.secret.cookie]) add('med', 'dupCookie', a, 'Same saved sign-in as ' + cookies[a.secret.cookie]); else cookies[a.secret.cookie] = a.name; }
      ['pw', 'cookie', 'recovery'].forEach(function (f) {
        var v = a.secret[f];
        if (v !== undefined && v !== '' && (typeof v !== 'string' || !BLOB.test(v))) add('high', 'blob', a, 'Saved secret data is damaged (' + (f === 'pw' ? 'password' : f === 'cookie' ? 'sign-in' : 'recovery note') + ')');
      });
      if (a.mapTarget && !D.validTarget(a.mapTarget)) add('med', 'mapTarget', a, 'The map target is not a Place ID or Roblox link', 'mapTarget');
      if (a.mapName && !a.mapTarget && !D.favByName(a.mapName)) add('low', 'mapName', a, 'The map name has no saved target', 'mapName');
      var ss = a.sec && a.sec.session;
      if (a.expired || (ss && ss.state === 'expired')) add('med', 'expired', a, 'The saved sign-in has expired');
      else if (ss && ss.state === 'mismatch') add('high', 'mismatch', a, 'The saved sign-in belongs to a different account');
    });
    var slots = ACM.S.store.settings.slots;
    if (Array.isArray(slots) && slots.some(function (id) { return id && !D.byId(id); })) add('low', 'slots', null, 'A shortcut points to a deleted account', 'slots');
    var W = { high: 0, med: 1, low: 2 };
    return out.sort(function (x, y) { return W[x.level] - W[y.level]; });
  };
  AU.fix = function (code, id) {
    var a = id ? D.byId(id) : null;
    if (code === 'mapTarget' && a) a.mapTarget = '';
    else if (code === 'mapName' && a) a.mapName = '';
    else if (code === 'slots') ACM.S.store.settings.slots = T.slots();
    else return false;
    ACM.log('Account', a ? a.name : '', 'Data check: fixed a problem');
    ACM.save();
    return true;
  };

  /* ------------------------------------------------------------------ รายงาน (ไม่มีรหัสผ่าน/cookie เสมอ) */
  var WORDS = {
    en: { title: 'Skibidi Super X Account Manager — report', period: 'Period: last {n} days', acc: 'Accounts: {total} (added {added})', st: 'Status: Running {r}, Offline {o}, Saved {s}, Expired {e}',
      act: 'Launches: {l} · Rejoins: {j} · Errors: {x}', sec: 'Security score: {score} (high {h}, medium {m}, low {lo})', bk: 'Last backup: {v}', never: 'never',
      top: 'Most launched:', exp: 'Accounts with an expired sign-in:', none: 'none', foot: 'Passwords and cookies are never included.' },
    th: { title: 'Skibidi Super X Account Manager — รายงาน', period: 'ช่วงเวลา: {n} วันล่าสุด', acc: 'บัญชีทั้งหมด: {total} (เพิ่มใหม่ {added})', st: 'สถานะ: กำลังทำงาน {r}, ออฟไลน์ {o}, บันทึกแล้ว {s}, หมดอายุ {e}',
      act: 'เปิดเกม: {l} · Rejoin: {j} · ผิดพลาด: {x}', sec: 'คะแนนความปลอดภัย: {score} (สูง {h}, กลาง {m}, ต่ำ {lo})', bk: 'สำรองล่าสุด: {v}', never: 'ยังไม่เคย',
      top: 'บัญชีที่เปิดบ่อยสุด:', exp: 'บัญชีที่การล็อกอินหมดอายุ:', none: 'ไม่มี', foot: 'ไม่มีรหัสผ่านหรือ Cookie ในรายงาน' }
  };
  AU.buildReport = function (days, names) {
    var W = WORDS[ACM.i18n.isThai() ? 'th' : 'en'], now = Date.now(), from = now - days * DAY;
    function f(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
    var rows = T.activity(days), l = 0, j = 0, x = 0;
    ACM.S.store.logs.forEach(function (g) {
      if (g.t < from) return;
      if (g.type === 'Launch' && /^Launched /.test(g.text)) l++;
      else if (g.type === 'Rejoin' && /^Rejoined/.test(g.text)) j++;
      else if (g.type === 'Error') x++;
    });
    var sec = ACM.security.status(), s = ACM.S.store.settings;
    var lines = [W.title, ACM.backup.dt(now), f(W.period, { n: days }), '',
      f(W.acc, { total: D.list().length, added: D.list().filter(function (a) { return a.addedAt >= from; }).length }),
      f(W.st, { r: D.statusCount('Running'), o: D.statusCount('Offline'), s: D.statusCount('Saved'), e: D.statusCount('Expired') }),
      f(W.act, { l: l, j: j, x: x }),
      f(W.sec, { score: sec.score, h: sec.counts.high, m: sec.counts.med, lo: sec.counts.low }),
      f(W.bk, { v: s.lastBackupAt ? ACM.backup.dt(s.lastBackupAt) : W.never })];
    if (names) {
      var top = rows.filter(function (r) { return r.launches; }).sort(function (a, b) { return b.launches - a.launches; }).slice(0, 5);
      lines.push('', W.top);
      if (!top.length) lines.push('- ' + W.none);
      top.forEach(function (r) { lines.push('- ' + r.a.name + ' (' + r.launches + ')'); });
      var exp = D.list().filter(function (a) { return a.expired; });
      lines.push('', W.exp);
      if (!exp.length) lines.push('- ' + W.none);
      exp.slice(0, 20).forEach(function (a) { lines.push('- ' + a.name); });
    }
    lines.push('', W.foot);
    return lines.join('\n');
  };
  AU.reportDays = function () { return AU.cfg().report.every === 'day' ? 1 : 7; };
  AU.saveReport = function (text) {
    return ACM.api.exportFile('report-' + ACM.backup.stamp() + '.txt', '\ufeff' + text);
  };
  AU.makeReport = function () {
    var c = AU.cfg().report;
    c.text = AU.buildReport(AU.reportDays(), c.names);
    c.textAt = Date.now();
    ACM.save();
    return c.text;
  };

  /* ------------------------------------------------------------------ งานตามเวลา */
  function queueBusy() { return T.rq.state === 'running' || T.rq.state === 'paused'; }
  var JOBS = (AU.JOBS = {
    validate: {
      due: function (c, now) { return now - c.last >= c.hours * HOUR; },
      next: function (c) { return c.last + c.hours * HOUR; },
      run: function (c, now, manual) {
        var n = AU.validate().length;
        c.last = now;
        c.result = n ? n + ' problem' + (n === 1 ? '' : 's') + ' found' : 'No problems found';
        if (n && !manual) AU.notify('validation', 'Data check: ' + c.result);
        return true;
      }
    },
    categorize: {
      due: function (c, now) { return c.rules.length > 0 && now - c.last >= AU.RULES_EVERY; },
      next: function (c) { return c.last + AU.RULES_EVERY; },
      run: function (c, now, manual) { AU.runRules(manual); return true; }
    },
    refresh: {
      due: function (c, now) { return now - c.last >= c.hours * HOUR; },
      next: function (c) { return c.last + c.hours * HOUR; },
      run: function (c, now) {
        if (!R.on()) { c.last = now; c.result = 'Skipped: getting data from Roblox is turned off'; return true; }
        if (queueBusy()) return false;   // คิวกำลังใช้อยู่ ลองใหม่รอบหน้า
        var cand = T.candidates('stale', c.staleDays, false);
        c.last = now;
        if (!cand.ids.length) { c.result = 'All profiles are up to date'; return true; }
        T.refreshStart(cand.ids, { rate: c.rate, auto: true });
        c.result = cand.ids.length + ' account' + (cand.ids.length === 1 ? '' : 's') + ' added to the refresh queue';
        return true;
      }
    },
    sync: {
      due: function (c, now) { return c.last < AU.lastSlot(now, c.at); },
      next: function (c, now) { return AU.nextSlot(now, c.at); },
      run: function (c, now) {
        if (!R.on()) { c.last = now; c.result = 'Skipped: getting data from Roblox is turned off'; return true; }
        if (queueBusy()) return false;
        var cand = T.candidates('all', 0, c.findIds), checked = 0;
        c.last = now;
        if (cand.ids.length) T.refreshStart(cand.ids, { rate: AU.cfg().refresh.rate, auto: true });
        if (c.sessions && ACM.isTauri) {
          checked = D.list().filter(function (a) { return a.secret.cookie && !a.noFetch; }).length;
          if (checked) ACM.security.reviewStart();
        }
        c.result = cand.ids.length + ' account' + (cand.ids.length === 1 ? '' : 's') + ' added to the refresh queue' + (checked ? ' · ' + checked + ' sign-ins being checked' : '');
        ACM.log('Account', '', 'Scheduled sync started: ' + c.result);
        return true;
      }
    },
    reminder: {
      due: function (c, now) { return now - c.last >= c.days * DAY; },
      next: function (c) { return c.last + c.days * DAY; },
      run: function (c, now) {
        var s = ACM.security.status(), n = s.counts.high + s.counts.med;
        c.last = now;
        c.result = n ? n + ' item' + (n === 1 ? '' : 's') + ' to review' : 'Nothing to review';
        if (n) AU.notify('security', 'Security reminder: ' + c.result);
        return true;
      }
    },
    report: {
      due: function (c, now) { return c.last < AU.lastSlot(now, c.at, c.every === 'week' ? c.day : null); },
      next: function (c, now) { return AU.nextSlot(now, c.at, c.every === 'week' ? c.day : null); },
      run: function (c, now, manual) {
        c.last = now;
        var text = AU.makeReport();
        c.result = 'Report created';
        if (c.toDiscord && ACM.rejoin.webhookReady()) ACM.rejoin.notify('info', ACM.i18n.t('Scheduled report'), text.slice(0, 1500));
        if (c.toFile && ACM.isTauri) {
          AU.saveReport(text).then(function (path) { c.result = 'Report saved: ' + path; ACM.save(); ACM.render(); }, function (e) { c.result = 'Could not save the report: ' + ACM.errText(e); ACM.save(); ACM.render(); });
        }
        if (!manual) AU.notify('report', 'A scheduled report is ready');
        return true;
      }
    }
  });
  // เรียงตามความสำคัญ: งานในเครื่องก่อน แล้วค่อยงานที่เรียก Roblox
  AU.ORDER = ['validate', 'categorize', 'sync', 'refresh', 'reminder', 'report'];

  AU.run = function (name, manual) {
    var job = JOBS[name], c = AU.cfg()[name];
    if (!job) return false;
    var done = job.run(c, Date.now(), !!manual);
    if (!done && manual) ACM.toast('The refresh queue is busy. Try again when it finishes');
    ACM.save();
    if (manual) ACM.render();
    return done;
  };

  AU.tick = function (now) {
    if (!ACM.S || !ACM.S.store.automation) return;
    now = now || Date.now();
    var ran = false;
    AU.ORDER.forEach(function (name) {
      var c = AU.cfg()[name];
      if (!c.on) return;
      try {
        if (JOBS[name].due(c, now) && JOBS[name].run(c, now, false)) ran = true;
      } catch (e) { c.last = now; ACM.reportError('js', 'automation ' + name + ': ' + ACM.errText(e)); }
    });
    // คิวที่ "งานอัตโนมัติ" เริ่มเองและโดนจำกัดความถี่ → ลองต่อเอง (คิวที่ผู้ใช้กด Pause ไม่แตะ)
    var q = T.rq;
    if (q.auto && q.state === 'paused' && q.haltAt && now - q.haltAt >= AU.RESUME_AFTER) T.refreshResume();
    if (ran) { ACM.save(); if (ACM.S.page === 'automation' && !ACM.S.ui.dlg) ACM.render(); }
  };

  // เปิด/ปิดงาน: เริ่มนับจากตอนเปิด (ไม่รันทันทีโดยไม่ได้สั่ง)
  AU.setOn = function (name, on) {
    var c = AU.cfg()[name];
    c.on = !!on;
    if (on) { c.last = Date.now(); c.result = ''; }   // ผลเก่าไม่ตรงกับเวลาใหม่แล้ว
    ACM.save();
  };

  var timer = null, first = null;
  AU.boot = function () {
    clearInterval(timer); clearTimeout(first);
    first = setTimeout(function () { AU.tick(); timer = setInterval(AU.tick, AU.CHECK); }, AU.FIRST);
  };
})();
