/* หน้า Developer Tools (วันที่ 9) — เครื่องมือตรวจ/ทดสอบข้อมูลสาธารณะของ Roblox
   ทุกคำขอผ่านชั้นเดียวกับหน้า Profile (จำกัดความถี่ + แคช + สวิตช์ปิด) · ไม่ส่ง cookie เลย (ใช้ข้อมูลสาธารณะเท่านั้น)
   ค้นได้ทีละรายการ ไม่มีโหมดไล่ดึงเป็นชุดจากข้อมูลคนอื่น */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, J = ACM.json, R = ACM.rbx;

  var TABS = [['users', 'Users'], ['pics', 'Pictures'], ['world', 'Experiences & groups'], ['json', 'JSON viewer'], ['history', 'Requests'], ['status', 'Status & limits'], ['errors', 'Errors']];
  var USER_SIZES = ['48x48', '60x60', '100x100', '150x150', '180x180', '352x352', '420x420', '720x720'];
  var ASSET_SIZES = ['50x50', '75x75', '110x110', '150x150', '160x160', '420x420', '512x512'];
  var ICON_SIZES = ['50x50', '128x128', '150x150', '256x256', '420x420', '512x512'];

  function dev() {
    var u = ACM.S.ui;
    return u.dev || (u.dev = {
      tab: 'users',
      f: { uq: '', avId: '', avType: 'headshot', avSize: '150x150', thKind: 'asset', thId: '', thSize: '150x150', exMode: 'place', exId: '', grId: '', json: '' },
      res: {}, hist: null, histBusy: false, insp: null, stat: null, ping: null, errlog: null
    });
  }
  function resOf(k) { var d = dev(); return d.res[k] || (d.res[k] = { busy: false, err: null, data: null }); }

  function field(id, label, value, ph, max) {
    return '<label class="field" for="dv-' + id + '"><span>' + esc(label) + '</span><input class="input" id="dv-' + id + '" type="text" value="' + esc(value) + '" placeholder="' + esc(ph || '') + '" maxlength="' + (max || 40) +
      '" data-input="devIn" data-arg="' + id + '" autocomplete="off" spellcheck="false"></label>';
  }
  function sel(id, cur, opts, label) {
    return '<label class="field"><span>' + esc(label) + '</span>' + U.select('dv-' + id, cur, opts.map(function (o) { return Array.isArray(o) ? o : [o, o]; }), 'devSel', label).replace('data-arg=""', 'data-arg="' + id + '"') + '</label>';
  }
  function errLine(r) {
    return r.err ? '<div class="form-err" role="alert">' + esc(R.errMsg(r.err)) + '</div>' : '';
  }
  function metaLine(d) {
    var m = d && d.meta;
    if (!m) return '';
    return '<div class="dv-meta">' + (m.cached ? (m.stale ? 'Saved copy (older than usual, Roblox could not be reached)' : 'From the saved copy') : 'Fresh from Roblox') + (m.fetchedAt ? ' · ' + esc(D.ago(m.fetchedAt)) : '') + '</div>';
  }
  function jsonOf(d, id, title) {
    if (!d) return '';
    var c = JSON.parse(JSON.stringify(d)); delete c.meta; delete c.dataUrl;
    return J.panel(c, id, title);
  }
  function btn(label, act, icon, primary, disabled) {
    return '<button type="button" class="btn sm' + (primary ? ' primary' : '') + '"' + (disabled ? ' disabled' : '') + ' data-act="' + act + '">' + (icon ? ic(icon, 15) : '') + esc(label) + '</button>';
  }
  function off() {
    return R.on() ? '' : '<div class="note warn pf-off">' + ic('shield', 16) + '<span>Getting data from Roblox is turned off in Settings. These tools will not send any request.</span></div>';
  }
  function box(title, sub, body) {
    return '<div class="panel pad dv-box"><div class="dv-title"><b>' + esc(title) + '</b>' + (sub ? '<span class="muted">' + esc(sub) + '</span>' : '') + '</div>' + body + '</div>';
  }

  /* ---------- แท็บ ---------- */
  function tabUsers(d) {
    var f = d.f, a = resOf('uname'), b = resOf('uid');
    var h = box('User ID finder and profile viewer', 'One user at a time, public data only',
      '<div class="dv-row">' + field('uq', 'Username or user ID', f.uq, 'e.g. Roblox  or  1', 24) +
      '<div class="dv-btns">' + btn(a.busy ? 'Looking…' : 'Find ID from username', 'devFindUser', 'search', true, a.busy) +
      btn(b.busy ? 'Loading…' : 'Load profile from ID', 'devLoadUser', 'user', false, b.busy) + '</div></div>' + errLine(a) + errLine(b));
    if (a.data) h += box('Username lookup', '', kvs([['User ID', String(a.data.id)], ['Username', a.data.name, 1], ['Display name', a.data.displayName, 1], ['Verified badge', a.data.hasVerifiedBadge ? 'Yes' : 'No']]) + metaLine(a.data) + jsonOf(a.data, 'dv-uname', 'Response'));
    if (b.data) h += box('User profile', '', kvs([['User ID', String(b.data.id)], ['Username', b.data.name, 1], ['Display name', b.data.displayName, 1], ['Created', b.data.created ? b.data.created.slice(0, 10) : '—'], ['Banned', b.data.isBanned ? 'Yes' : 'No'], ['Verified badge', b.data.hasVerifiedBadge ? 'Yes' : 'No']]) + metaLine(b.data) + jsonOf(b.data, 'dv-uid', 'Response'));
    return h;
  }
  function kvs(rows) {
    return '<div class="dv-kv">' + rows.map(function (r) { return '<div class="kv"><span>' + esc(r[0]) + '</span><div' + (r[2] ? ' data-i18n="off"' : '') + '>' + esc(r[1] || '—') + '</div></div>'; }).join('') + '</div>';
  }
  function picture(res) {
    var du = res.data && res.data.dataUrl;
    if (du && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(du)) return '<div class="dv-pic"><img alt="Picture from Roblox" src="' + du + '"></div>';
    if (res.data) return '<div class="pf-miss">' + esc('No picture yet. State: ' + (res.data.state || 'Unknown')) + '</div>';
    return '';
  }
  function tabPics(d) {
    var f = d.f, a = resOf('avatar'), t = resOf('thumb');
    var h = box('Avatar API preview', 'Headshot, full body or bust of a user',
      '<div class="dv-row">' + field('avId', 'User ID', f.avId, 'e.g. 1', 15) + sel('avType', f.avType, [['headshot', 'Headshot'], ['avatar', 'Full body'], ['bust', 'Bust']], 'Picture type') + sel('avSize', f.avSize, USER_SIZES, 'Size') +
      '<div class="dv-btns">' + btn(a.busy ? 'Loading…' : 'Preview', 'devAvatar', 'eye', true, a.busy) + '</div></div>' + errLine(a) + picture(a) + (a.data ? metaLine(a.data) + jsonOf(a.data, 'dv-avatar', 'Response') : ''));
    var sizes = f.thKind === 'asset' ? ASSET_SIZES : ICON_SIZES;
    h += box('Thumbnail API preview', 'Item, experience icon or group icon',
      '<div class="dv-row"><div class="field"><span>Kind</span>' + U.seg([['asset', 'Item / asset'], ['gameIcon', 'Experience icon'], ['groupIcon', 'Group icon']], f.thKind, 'devThKind', null, 'Thumbnail kind') + '</div>' +
      field('thId', f.thKind === 'gameIcon' ? 'Universe ID' : f.thKind === 'groupIcon' ? 'Group ID' : 'Asset ID', f.thId, 'e.g. 1818', 15) + sel('thSize', sizes.indexOf(f.thSize) >= 0 ? f.thSize : '150x150', sizes, 'Size') +
      '<div class="dv-btns">' + btn(t.busy ? 'Loading…' : 'Preview', 'devThumb', 'eye', true, t.busy) + '</div></div>' + errLine(t) + picture(t) + (t.data ? metaLine(t.data) + jsonOf(t.data, 'dv-thumb', 'Response') : ''));
    return h;
  }
  function tabWorld(d) {
    var f = d.f, e = resOf('exp'), g = resOf('grp');
    var h = box('Experience ID lookup', 'Convert between place ID and universe ID',
      '<div class="dv-row"><div class="field"><span>ID type</span>' + U.seg([['place', 'Place ID'], ['universe', 'Universe ID']], f.exMode, 'devExMode', null, 'ID type') + '</div>' +
      field('exId', f.exMode === 'place' ? 'Place ID' : 'Universe ID', f.exId, 'e.g. 2753915549', 15) +
      '<div class="dv-btns">' + btn(e.busy ? 'Looking…' : 'Look up', 'devExp', 'search', true, e.busy) + '</div></div>' + errLine(e));
    if (e.data) {
      var x = e.data;
      h += box(x.name || 'Experience', '', kvs([['Place ID', x.placeId ? String(x.placeId) : '(not given)'], ['Root place ID', String(x.rootPlaceId || '')], ['Universe ID', String(x.universeId)], ['Creator', (x.creator && x.creator.name) ? x.creator.name + ' (' + x.creator.type + ' ' + x.creator.id + ')' : '', 1],
        ['Playing now', Number(x.playing || 0).toLocaleString('en-US')], ['Visits', Number(x.visits || 0).toLocaleString('en-US')], ['Max players', String(x.maxPlayers || '')], ['Genre', x.genre, 1], ['Created', (x.created || '').slice(0, 10)], ['Updated', (x.updated || '').slice(0, 10)]]) +
        metaLine(x) + jsonOf(x, 'dv-exp', 'Response'));
    }
    h += box('Group ID lookup', 'Public group details only. No member list',
      '<div class="dv-row">' + field('grId', 'Group ID', f.grId, 'e.g. 1200769', 15) + '<div class="dv-btns">' + btn(g.busy ? 'Looking…' : 'Look up', 'devGroup', 'search', true, g.busy) + '</div></div>' + errLine(g));
    if (g.data) {
      var y = g.data;
      h += box(y.name || 'Group', '', kvs([['Group ID', String(y.id)], ['Members', Number(y.memberCount || 0).toLocaleString('en-US')], ['Owner', y.owner && y.owner.name ? y.owner.name + ' (' + y.owner.id + ')' : 'No owner', y.owner && y.owner.name ? 1 : 0], ['Anyone can join', y.publicEntryAllowed ? 'Yes' : 'No'], ['Locked', y.isLocked ? 'Yes' : 'No'], ['Verified badge', y.hasVerifiedBadge ? 'Yes' : 'No'], ['Description', y.description, 1]]) + metaLine(y) + jsonOf(y, 'dv-grp', 'Response'));
    }
    return h;
  }
  function tabJson(d) {
    var f = d.f, r = d.jsonRes;
    var h = box('JSON viewer', 'Paste any JSON to read it as a tree. Nothing is sent anywhere',
      '<label class="field" for="dv-json"><span>JSON</span><textarea class="input dv-ta" id="dv-json" rows="7" data-input="devIn" data-arg="json" spellcheck="false" autocomplete="off" placeholder="{&quot;hello&quot;: [1, 2, 3]}">' + esc(f.json) + '</textarea></label>' +
      '<div class="dv-btns" style="margin-top:10px">' + btn('Show as tree', 'devJson', 'code', true) + btn('Format and copy', 'devJsonFmt', 'file') + btn('Clear', 'devJsonClear', 'close') + '</div>');
    if (r) h += r.ok ? box('Tree', '', J.panel(r.value, 'dv-json', 'JSON')) : '<div class="form-err" role="alert">' + esc(r.message) + '</div>';
    return h;
  }

  function statusOf(h) {
    if (h.err && !h.status) return ['bad', 'Failed'];
    if (h.cached) return ['cache', 'Saved copy'];
    return [h.status >= 200 && h.status < 300 ? 'ok' : 'bad', String(h.status || 0)];
  }
  function tabHistory(d) {
    var h = '', list = d.hist;
    h += '<div class="toolbar">' + btn(d.histBusy ? 'Loading…' : 'Reload list', 'devHist', 'refresh', false, d.histBusy) + '<span class="muted small">The latest 150 requests this session. Only kept in memory</span></div>';
    var rows = '';
    (list || []).slice(0, 80).forEach(function (x) {
      var st = statusOf(x), sel = d.insp && d.insp.id === x.id;
      rows += '<tr class="' + (sel ? 'sel' : '') + '"><td>' + esc(D.clock(x.t)) + '</td><td>' + esc(x.method) + '</td><td class="ell" title="' + esc(x.url) + '">' + esc(shortUrl(x.url)) + '</td><td><span class="dv-st ' + st[0] + '">' + esc(st[1]) + '</span></td><td>' + (x.ms || 0) + ' ms</td><td>' +
        '<button type="button" class="btn xs neutral" data-act="devInspect" data-arg="' + x.id + '">Inspect</button></td></tr>';
    });
    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:13%">Time</th><th scope="col" style="width:8%">Method</th><th scope="col">Address</th><th scope="col" style="width:12%">Result</th><th scope="col" style="width:10%">Time taken</th><th scope="col" style="width:11%">Details</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      (list && !list.length ? '<div class="empty">No requests yet. Use any tool or load a profile.</div>' : '') + (list === null ? '<div class="empty">Press Reload list.</div>' : '') + '</div>';
    if (d.insp) h += inspector(d);
    return h;
  }
  function shortUrl(u) { return String(u).replace(/^https:\/\//, ''); }
  function inspector(d) {
    var i = d.insp, x = (d.hist || []).filter(function (r) { return r.id === i.id; })[0];
    if (!x) return '';
    var st = statusOf(x);
    var body = '';
    if (i.loading) body = '<div class="login-wait"><i class="spin"></i><div><b>Loading…</b></div></div>';
    else if (i.body == null) body = '<div class="pf-miss">No response body was kept. Pictures and old requests are not kept.</div>';
    else {
      var p = J.parse(i.body);
      body = p.ok ? J.panel(p.value, 'dv-insp', 'Response body') : '<pre class="diag-log" style="max-height:260px">' + esc(i.body.slice(0, 20000)) + '</pre>';
    }
    var heads = (x.headers || []).map(function (hh) { return '<div class="kv"><span class="mono">' + esc(hh[0]) + '</span><div class="mono">' + esc(hh[1]) + '</div></div>'; }).join('');
    return box('Response inspector', x.method + ' · ' + st[1], '<div class="dv-kv">' + '<div class="kv"><span>Address</span><div class="mono" style="word-break:break-all">' + esc(x.url) + '</div></div>' +
      '<div class="kv"><span>Sent as</span><div>' + (x.scope === 'pub' ? 'Public request (no login)' : 'Signed-in request') + '</div></div>' + '<div class="kv"><span>Served from</span><div>' + (x.cached ? 'Saved copy, nothing was sent' : 'Roblox') + '</div></div>' +
      (x.err ? '<div class="kv"><span>Error</span><div>' + esc(x.err) + '</div></div>' : '') + '</div>' +
      (heads ? '<div class="lbl2" style="margin:10px 0 4px">Response headers</div><div class="dv-kv">' + heads + '</div>' : '') + body);
  }
  function tabStatus(d) {
    var s = d.stat, h = '<div class="toolbar">' + btn('Refresh numbers', 'devStat', 'refresh') + btn('Reset counters', 'devReset', 'trash') + btn('Clear saved Roblox data', 'devClearCache', 'trash') + '</div>';
    if (!s) return h + '<div class="panel empty">Press Refresh numbers.</div>';
    var pct = Math.min(100, Math.round(s.usedLastMinute / Math.max(1, s.perMinute) * 100));
    h += '<div class="cols-4">' + stat('Requests this minute', s.usedLastMinute + ' / ' + s.perMinute, pct >= 90 ? 'var(--amber)' : 'var(--green)') +
      stat('Waiting after "slow down"', s.backoffSecs ? s.backoffSecs + ' s' : 'No', s.backoffSecs ? 'var(--amber)' : 'var(--green)') +
      stat('Sent this session', String(s.total), 'var(--blue)') + stat('Too many requests (429)', String(s.total429), s.total429 ? 'var(--amber)' : 'var(--green)') + '</div>';
    h += '<div class="panel pad"><div class="bar" style="height:8px"><div style="width:' + pct + '%;background:' + (pct >= 90 ? 'var(--amber)' : 'var(--green)') + '"></div></div>' +
      kvs([['Global switch', s.enabled ? 'On' : 'Off'], ['Errors this session', String(s.totalErr)], ['Last "slow down" from Roblox', s.last429At ? D.clock(s.last429At) : 'Never'], ['Saved copies', s.cacheEntries + ' · ' + Math.round(s.cacheBytes / 1024) + ' KB'], ['Limit per minute', String(s.perMinute) + ' (change in Settings → Roblox data and privacy)']]) + '</div>';
    var pg = d.ping;
    h += box('API status monitor', 'Checks five Roblox services with one request each. Press only when needed',
      '<div class="dv-btns">' + btn(d.pingBusy ? 'Checking…' : 'Check services', 'devPing', 'activity', true, d.pingBusy) + '</div>' + (d.pingErr ? '<div class="form-err" role="alert">' + esc(R.errMsg(d.pingErr)) + '</div>' : '') +
      (pg ? '<div class="diag-list" style="margin-top:10px">' + pg.rows.map(function (r) {
        return '<div class="diag-row"><i style="background:' + (r.ok ? '#4ade80' : r.up ? '#fbbf24' : '#f87171') + '"></i><div style="min-width:0"><b>' + esc(r.name) + '</b><span>' + esc(r.host) + ' · ' + (r.ok ? 'Working' : r.up ? 'Answered with a problem' : 'Not reachable') + (r.status ? ' · HTTP ' + r.status : '') + (r.ms ? ' · ' + r.ms + ' ms' : '') + (r.message ? ' · ' + esc(r.message) : '') + '</span></div></div>';
      }).join('') + '</div>' : ''));
    return h;
  }
  function stat(label, val, color) {
    return '<div class="stat" style="height:auto;min-height:84px"><div style="min-width:0"><div class="lbl">' + esc(label) + '</div><div class="val"><b style="font-size:24px;color:' + color + '">' + esc(val) + '</b></div></div></div>';
  }
  function tabErrors(d) {
    var logs = ACM.S.store.logs.filter(function (l) { return l.type === 'Error'; }).slice(0, 40);
    var lines = String(d.errlog || '').split('\n').filter(function (l) { return l.trim(); }).slice(-60);
    var h = '<div class="toolbar">' + btn('Reload', 'devErrLoad', 'refresh') + btn('Clear error file', 'devErrClear', 'trash', false, !lines.length) + '</div>';
    h += box('errors.log', 'Unexpected errors the app wrote to its data folder', '<pre class="diag-log" style="max-height:260px">' + (d.errlog == null ? 'Press Reload.' : lines.length ? esc(lines.join('\n')) : 'Nothing recorded.') + '</pre>');
    h += box('Errors in the activity log', logs.length + ' shown', logs.length ? '<div class="pf-hist">' + logs.map(function (l) {
      return '<div class="pf-hrow"><span class="pill t-Error">Error</span><span class="ell" title="' + esc(l.text) + '">' + esc((l.account ? l.account + ': ' : '') + l.text) + '</span><small>' + esc(D.ago(l.t)) + '</small></div>';
    }).join('') + '</div>' : '<div class="pf-miss">No errors in the activity log.</div>');
    return h;
  }

  ACM.pages.devtools = {
    title: 'Developer Tools',
    sub: 'Look up and test public Roblox data safely',

    render: function (S) {
      var d = dev();
      var h = '<div class="stack">' + off() + '<div class="chips dv-tabs" role="tablist">';
      TABS.forEach(function (t) { h += '<button type="button" role="tab" aria-selected="' + (d.tab === t[0]) + '" class="chip' + (d.tab === t[0] ? ' on' : '') + '" data-act="devTab" data-arg="' + t[0] + '">' + esc(t[1]) + '</button>'; });
      h += '</div>';
      h += ({ users: tabUsers, pics: tabPics, world: tabWorld, json: tabJson, history: tabHistory, status: tabStatus, errors: tabErrors }[d.tab] || tabUsers)(d);
      return h + '<p class="note">Requests use public Roblox data only and never include your login. The app slows itself down to stay under the limit in Settings. If Roblox changes or removes a page, the tool says it is not available.</p></div>';
    }
  };

  /* ---------- input / action ---------- */
  ACM.inputs.devIn = function (v, el, e, arg) { dev().f[arg] = v; };      // ไม่วาดซ้ำทุกตัวอักษร (เก็บค่าไว้เฉย ๆ)
  ACM.changes.devSel = function (arg, el) { dev().f[arg] = el.value; };

  A.devTab = function (t) {
    var d = dev(); d.tab = t;
    ACM.render();
    if (t === 'history' && d.hist === null) A.devHist();
    if (t === 'status' && !d.stat) A.devStat();
    if (t === 'errors' && d.errlog == null) A.devErrLoad();
  };
  A.devThKind = function (k) { var d = dev(); d.f.thKind = k; d.f.thSize = '150x150'; ACM.render(); };
  A.devExMode = function (k) { dev().f.exMode = k; ACM.render(); };

  function run(key, op, params) {
    var r = resOf(key);
    if (r.busy) return;
    r.busy = true; r.err = null; r.data = null; ACM.render();
    return ACM.api.rbxCall(op, params, null).then(function (data) { r.data = data; }, function (e) { r.err = e; }).then(function () { r.busy = false; ACM.render(); });
  }
  function needId(v, what, key) {
    var n = R.validId(v);
    if (!n) { var r = resOf(key); r.err = { code: 'bad_input', message: what + ' must be a number' }; r.data = null; ACM.render(); }
    return n;
  }
  A.devFindUser = function () {
    var q = String(dev().f.uq || '').trim();
    if (!R.validUsername(q)) { var r = resOf('uname'); r.err = { code: 'bad_input', message: 'Enter a username (3–20 letters, numbers or one _)' }; r.data = null; return ACM.render(); }
    run('uname', 'userByName', { username: q });
  };
  A.devLoadUser = function () { var n = needId(dev().f.uq, 'The user ID', 'uid'); if (n) run('uid', 'user', { userId: n }); };
  A.devAvatar = function () { var f = dev().f, n = needId(f.avId, 'The user ID', 'avatar'); if (n) run('avatar', 'avatar', { userId: n, type: f.avType, size: f.avSize, image: true }); };
  A.devThumb = function () { var f = dev().f, n = needId(f.thId, 'The ID', 'thumb'); if (n) run('thumb', 'thumb', { kind: f.thKind, id: n, size: f.thSize, image: true }); };
  A.devExp = function () {
    var f = dev().f, n = needId(f.exId, f.exMode === 'place' ? 'The place ID' : 'The universe ID', 'exp');
    if (n) run('exp', f.exMode === 'place' ? 'place' : 'universe', f.exMode === 'place' ? { placeId: n } : { universeId: n });
  };
  A.devGroup = function () { var n = needId(dev().f.grId, 'The group ID', 'grp'); if (n) run('grp', 'group', { groupId: n }); };

  A.devJson = function () { var d = dev(); d.jsonRes = J.parse(d.f.json); ACM.render(); };
  A.devJsonFmt = function () {
    var d = dev(), r = J.parse(d.f.json);
    d.jsonRes = r;
    if (!r.ok) return ACM.render();
    var text = JSON.stringify(r.value, null, 2);
    d.f.json = text; ACM.render();
    ACM.copyText(text).then(function () { ACM.toast('Formatted JSON copied'); }, function () { ACM.toast('Formatted. Copy is blocked here'); });
  };
  A.devJsonClear = function () { var d = dev(); d.f.json = ''; d.jsonRes = null; ACM.render(); };

  A.devHist = function () {
    var d = dev();
    if (d.histBusy) return;
    d.histBusy = true; ACM.render();
    ACM.api.rbxHistory().then(function (l) { d.hist = Array.isArray(l) ? l : []; }, function () { d.hist = []; }).then(function () { d.histBusy = false; ACM.render(); });
  };
  A.devInspect = function (id) {
    var d = dev(); id = Number(id);
    d.insp = { id: id, loading: true, body: null }; ACM.render();
    ACM.api.rbxHistoryBody(id).then(function (b) { if (d.insp && d.insp.id === id) { d.insp.body = typeof b === 'string' ? b : null; d.insp.loading = false; } },
      function () { if (d.insp && d.insp.id === id) d.insp.loading = false; }).then(function () { ACM.render(); });
  };
  A.devStat = function () {
    var d = dev();
    ACM.api.rbxStatus().then(function (s) { d.stat = s; }, function () { d.stat = null; ACM.toast('Roblox data works in the desktop app only'); }).then(function () { ACM.render(); });
  };
  A.devReset = function () {
    ACM.api.rbxResetCounters().then(function () { dev().hist = null; dev().insp = null; ACM.toast('Counters and request history cleared'); A.devStat(); }, function (e) { ACM.toast(R.errMsg(e)); });
  };
  A.devClearCache = function () {
    ACM.api.rbxClearCache().then(function () { ACM.toast('Saved Roblox data cleared'); A.devStat(); }, function (e) { ACM.toast(R.errMsg(e)); });
  };
  A.devPing = function () {
    var d = dev();
    if (d.pingBusy) return;
    d.pingBusy = true; d.pingErr = null; ACM.render();
    ACM.api.rbxCall('ping', {}, null).then(function (r) { d.ping = r; }, function (e) { d.pingErr = e; d.ping = null; }).then(function () { d.pingBusy = false; ACM.render(); A.devStat(); });
  };
  A.devErrLoad = function () {
    var d = dev();
    ACM.api.readErrorLog().then(function (t) { d.errlog = String(t || ''); }, function () { d.errlog = ''; }).then(function () { ACM.render(); });
  };
  A.devErrClear = function () {
    ACM.api.clearErrorLog().then(function () { dev().errlog = ''; ACM.toast('Error file cleared'); ACM.render(); }, function (e) { ACM.toast(ACM.errText(e)); });
  };
})();
