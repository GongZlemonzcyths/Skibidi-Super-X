/* หน้า Dashboard (วันที่ 2: ตัวเลข/ตารางจริง · วันที่ 4: Instance + CPU/RAM จริง · วันที่ 6: Backup จริง
   วันที่ 17: วิดเจ็ตครบชุด + จัดเลย์เอาต์เอง — ตรรกะอยู่ใน js/dashdata.js) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, G = ACM.dash;

  var LOG_COLORS = { Launch: '#60a5fa', Rejoin: '#c084fc', Backup: '#4ade80', Update: '#22d3ee', Error: '#f87171', Account: '#fbbf24', Security: '#f472b6' };
  var BAND_TEXT = { ok: 'Good', warn: 'Needs attention', bad: 'At risk' };
  var LEVEL = { high: 'High', med: 'Medium', low: 'Low' };
  var LIST = 5;

  function statCard(icon, iconBg, iconColor, label, valueHtml, stacked) {
    return '<div class="stat"><div class="ico" style="background:' + iconBg + ';color:' + iconColor + '">' + ic(icon, 24) + '</div>' +
      '<div style="min-width:0"><div class="lbl">' + label + '</div><div class="val' + (stacked ? ' stk' : '') + '">' + valueHtml + '</div></div></div>';
  }

  function launchBtn(a) {
    var st = D.status(a), running = st === 'Running';
    if (st === 'Launching') return '<button type="button" class="btn xs neutral" disabled>Launching…</button>';
    return '<button type="button" class="btn xs ' + (running ? 'neutral' : 'primary') + '" data-act="launch" data-arg="' + esc(a.id) + '">' + (running ? 'Focus' : 'Launch') + '</button>';
  }
  ACM.launchBtn = launchBtn;

  /* ------------------------------------------------------------------ โครงแผง */
  function panel(icon, color, title, right, body, cls) {
    return '<div class="panel wg-panel' + (cls ? ' ' + cls : '') + '"><div class="wg-head">' + ic(icon, 20, color) + '<h2>' + esc(title) + '</h2>' + (right || '') + '</div>' + body + '</div>';
  }
  function more(label, act, arg) {
    return '<button type="button" class="btn ghost wg-more" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '>' + label + ' ' + ic('arrow', 14) + '</button>';
  }
  function empty(text) { return '<div class="empty">' + text + '</div>'; }
  function name(a) { return '<b class="ell mk" data-i18n="off">' + esc(a.name) + '</b>'; }
  function accRow(a, sub, right) {
    return '<div class="wg-row"><button type="button" class="wg-who" data-act="openProfile" data-arg="' + esc(a.id) + '" title="Profile">' + U.avatar(a) +
      '<span class="wg-who-t">' + name(a) + '<small class="ell muted">' + sub + '</small></span></button>' + (right || '') + '</div>';
  }

  /* ------------------------------------------------------------------ วิดเจ็ต */
  var W = {};

  W.stats = function () {
    var total = D.list().length, weekly = D.addedSince(7 * 86400000);
    var cl = ACM.clients, cst = cl.stats();
    var active = ACM.isTauri && cst.loaded ? cst.n : D.running().length;
    return '<div class="cols-4">' +
      statCard('users', 'rgba(59,130,246,.18)', '#60a5fa', 'Total Accounts', '<b>' + total + '</b>' + (weekly ? '<small style="color:var(--green)">+' + weekly + ' this week</small>' : '')) +
      statCard('play', 'rgba(74,222,128,.15)', '#4ade80', 'Active Instances', '<b>' + active + '</b><small style="color:var(--muted-2)">of ' + total + ' account' + (total === 1 ? '' : 's') + '</small>') +
      statCard('chip', 'rgba(99,102,241,.2)', '#a5b4fc', 'CPU Usage', '<b>' + cl.live('sys-cpu') + '</b><small style="color:var(--muted-2)">' + cl.live('sys-cpu-sub') + '</small>', true) +
      statCard('ram', 'rgba(192,132,252,.18)', '#d8b4fe', 'RAM Usage', '<b>' + cl.live('sys-ram') + '</b><small style="color:var(--muted-2)">' + cl.live('sys-ram-sub') + '</small>', true) +
      '</div>';
  };

  W.health = function () {
    var h = G.health(), body;
    if (h.score === null) return panel('shield', '#4ade80', 'Account Health', '', empty('Add an account to see its health.'));
    var band = G.band(h.score);
    body = '<div class="wg-pad"><div class="wg-hero"><b class="h-' + band + '">' + h.score + '</b><span>/ 100</span><em class="h-' + band + '">' + BAND_TEXT[band] + '</em></div>' +
      '<div class="wg-meter" role="img" aria-label="Health score ' + h.score + ' of 100"><i class="b-' + band + '" style="width:' + h.score + '%"></i></div>' +
      '<div class="wg-counts"><span><i class="b-ok"></i><span>Good</span> ' + h.counts.ok + '</span><span><i class="b-warn"></i><span>Needs attention</span> ' + h.counts.warn + '</span><span><i class="b-bad"></i><span>At risk</span> ' + h.counts.bad + '</span></div></div>';
    var worst = h.list.filter(function (x) { return x.score < 80; }).slice(0, 4);
    worst.forEach(function (x) {
      var why = x.reasons.slice(0, 2).join(' · ');
      body += accRow(x.a, '<span title="' + esc(x.reasons.join(' · ')) + '">' + esc(why) + '</span>', '<span class="wg-score h-' + G.band(x.score) + '">' + x.score + '</span>');
    });
    if (!worst.length) body += empty('Every account looks healthy.');
    body += '<div class="wg-note">Calculated on this PC from what the app knows. It is not a Roblox rating.</div>';
    return panel('shield', '#4ade80', 'Account Health', '', body);
  };

  W.alerts = function () {
    var list = ACM.security.alerts(), body = '';
    list.slice(0, 5).forEach(function (i) {
      body += '<div class="wg-alert"><span class="lvl ' + i.level + '">' + LEVEL[i.level] + '</span><span class="wg-alert-t" title="' + esc(i.title) + '">' + esc(i.title) + '</span><b>' + esc(i.count) + '</b></div>';
    });
    if (!list.length) body = empty('No security alerts.');
    else if (list.length > 5) body += '<div class="wg-note">+' + (list.length - 5) + ' more on the Security page</div>';
    return panel('alert', '#f472b6', 'Security Alerts', more('Open', 'nav', 'security'), body);
  };

  W.quick = function () {
    function b(icon, label, act, arg) {
      return '<button type="button" class="btn sm wg-qa" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '>' + ic(icon, 15) + '<span>' + label + '</span></button>';
    }
    var h = '<div class="wg-quick">' +
      b('plus', 'Add Account', 'openAdd') +
      b('play', 'Launch favorites', 'dashLaunchFav') +
      b('db', 'Backup Now', 'doBackup') +
      b('upload', 'Import accounts', 'dashImport') +
      b('refresh', 'Refresh profiles', 'dashRefresh') +
      b('check', 'Check data', 'dashCheck') +
      b('grid', 'Arrange', 'arrangeAll') +
      (ACM.lock.enabled() ? b('lock', 'Lock now', 'lockNow') : b('shield', 'Security', 'nav', 'security')) +
      '</div>';
    return panel('bolt', '#fbbf24', 'Quick Actions', '', h);
  };

  W.accounts = function (S) {
    var total = D.list().length, rows = D.view('dash'), sel = S.ui.sel || {};
    var allChecked = rows.length > 0 && rows.every(function (a) { return sel[a.id]; });
    var h = '<div class="panel wg-panel" style="padding-top:0">' +
      '<div class="panel-top wg-acc-top">' + ic('users', 22, 'var(--text-2)') + '<h2 style="font-size:17px;font-weight:600;line-height:1">Accounts</h2>' +
      U.search('q-dash', S.ui.query || '', 'Search accounts…', 'query') +
      '<button type="button" class="btn primary" data-act="openAdd">' + ic('plus', 16) + 'Add Account</button></div>';
    if (!total) {
      return h + '<div class="empty" style="padding:34px 16px">No accounts yet. Add the first one with <b>Add Account</b>, or import a file from the Accounts page.</div>' +
        '<div class="panel-foot"><span>Showing 0 of 0 accounts</span><span></span></div></div>';
    }
    h += '<table class="tbl"><thead><tr>' +
      '<th scope="col" style="width:7%">' + U.checkbox(allChecked, 'Select all accounts', 'toggleAll', 'dash') + '</th>' +
      '<th scope="col" style="width:25%">Username</th><th scope="col" style="width:19%">Status</th>' +
      '<th scope="col" style="width:17%">Group</th><th scope="col" style="width:16%">Last Launch</th><th scope="col" style="width:16%">Action</th>' +
      '</tr></thead><tbody>';
    rows.forEach(function (a) {
      h += '<tr><td>' + U.checkbox(!!sel[a.id], 'Select ' + a.name, 'toggleSel', a.id) + '</td>' +
        '<td><div class="cell-user">' + U.avatar(a) + '<b class="ell mk">' + esc(a.name) + '</b></div></td>' +
        '<td>' + U.pill(D.status(a)) + '</td>' +
        '<td><div class="cell-user" style="gap:8px">' + U.gdot(a.group) + '<span class="ell' + (a.group ? '' : ' muted') + '">' + esc(a.group || '—') + '</span></div></td>' +
        '<td style="color:var(--nav-text)">' + esc(D.ago(a.lastLaunch)) + '</td>' +
        '<td>' + launchBtn(a) + '</td></tr>';
    });
    h += '</tbody></table>';
    if (!rows.length) h += '<div class="empty">No accounts match this search.</div>';
    return h + '<div class="panel-foot"><span>Showing ' + rows.length + ' of ' + total + ' accounts</span>' +
      '<button type="button" class="btn ghost" style="height:auto;padding:0;font-size:12px;color:var(--text-2)" data-act="nav" data-arg="accounts">View all accounts ' + ic('arrow', 14) + '</button></div></div>';
  };

  W.instances = function () {
    return '<div class="panel pad stack wg-panel" style="gap:14px">' +
      '<div class="panel-head" style="justify-content:space-between">' +
      '<div class="panel-head">' + ic('window', 22, 'var(--text-2)') + '<h2>Running Instances</h2></div>' +
      '<button type="button" class="btn sm" data-act="arrangeAll" title="Arrange Roblox windows" aria-label="Arrange Roblox windows">' + ic('grid', 15) + 'Arrange</button></div>' +
      ACM.clients.dashList() +
      '</div>';
  };

  function dayLabel(ms) {
    var d = new Date(ms), n = new Date(), y = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 1);
    if (d.toDateString() === n.toDateString()) return 'Today';
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return ACM.pad2(d.getDate()) + '/' + ACM.pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function logText(l) {
    return (l.account ? '<span class="mk" data-i18n="off">' + esc(l.account) + '</span> · ' : '') + '<span>' + esc(l.text) + '</span>';
  }
  function logRow(l, time) {
    return '<div class="wg-log"><span class="gdot" style="background:' + (LOG_COLORS[l.type] || 'var(--faint)') + '" title="' + esc(l.type) + '"></span><span class="muted wg-time">' + time + '</span>' +
      '<span class="ell">' + logText(l) + '</span></div>';
  }

  W.timeline = function (S) {
    var logs = S.store.logs.slice(0, 10), body = '', day = '';
    logs.forEach(function (l) {
      var d = dayLabel(l.t), t = new Date(l.t);
      if (d !== day) { body += '<div class="wg-day">' + d + '</div>'; day = d; }
      body += logRow(l, ACM.pad2(t.getHours()) + ':' + ACM.pad2(t.getMinutes()));
    });
    if (!logs.length) body = empty('Nothing has happened yet.');
    return panel('activity', '#60a5fa', 'Recent Activity', more('View All', 'nav', 'logs'), body);
  };

  W.backup = function () {
    var bk = ACM.backup.status(), total = D.list().length;
    return '<div class="panel pad stack wg-panel" style="gap:12px">' +
      '<div class="panel-head" style="justify-content:space-between;flex-wrap:wrap"><div class="panel-head">' + ic('db', 22, '#4ade80') + '<h2>Backup Status</h2></div>' +
      '<div style="display:flex;align-items:center;gap:6px;color:' + (!bk.has || bk.changed ? 'var(--amber)' : 'var(--green)') + ';font-size:12px;font-weight:600;white-space:nowrap">' + ic('shield', 16) + (!bk.has ? 'No backup yet' : bk.changed ? 'Changes not saved' : 'Up to date') + '</div></div>' +
      '<div style="display:grid;grid-template-columns:auto 1fr;column-gap:16px;row-gap:6px;font-size:13px"><span class="muted">Last backup:</span><span style="font-weight:500" title="' + esc(bk.when || '') + '">' + esc(bk.text) + '</span>' +
      '<span class="muted">Accounts saved:</span><span style="font-weight:500">' + total + '</span></div>' +
      '<div style="display:flex;gap:10px"><button type="button" class="btn primary block" style="flex:1.5" data-act="doBackup">' + ic('db', 16) + 'Backup Now</button>' +
      '<button type="button" class="btn block" style="flex:1" data-act="doRestore">' + ic('restore', 16) + 'Restore</button></div></div>';
  };

  function accList(icon, color, title, list, sub, right, emptyText, extra) {
    var body = '';
    list.forEach(function (a) { body += accRow(a, sub(a), right ? right(a) : ''); });
    if (!list.length) body = empty(emptyText);
    return panel(icon, color, title, extra || '', body);
  }
  W.recentAdded = function () {
    var list = D.list().slice().sort(function (a, b) { return b.addedAt - a.addedAt; }).slice(0, LIST);
    return accList('plus', '#60a5fa', 'Recently Added', list, function (a) { return esc(D.ago(a.addedAt || null)); }, null, 'No accounts yet.');
  };
  W.recentUsed = function () {
    var list = D.list().filter(function (a) { return a.lastLaunch; }).sort(function (a, b) { return b.lastLaunch - a.lastLaunch; }).slice(0, LIST);
    return accList('clock', '#c084fc', 'Recently Used', list, function (a) { return esc(D.ago(a.lastLaunch)); }, launchBtn, 'Nothing has been launched yet.');
  };
  W.favorites = function () {
    var all = D.list().filter(function (a) { return a.pinned; }), list = all.slice(0, 8);
    var extra = all.length > 1 ? '<button type="button" class="btn xs neutral wg-right" data-act="dashLaunchFav">Launch all</button>' : '';
    return accList('star', '#fbbf24', 'Favorite Accounts', list, function (a) { return U.pill(D.status(a)); }, launchBtn, 'Pin accounts with the star on the Accounts page.', extra);
  };

  W.growth = function (S) {
    var pts = G.growth(8), max = Math.max.apply(null, pts.map(function (p) { return p.total; }).concat([1]));
    var table = !!S.ui.growthTable;
    var right = '<button type="button" class="btn xs neutral wg-right" data-act="dashGrowthTable" aria-pressed="' + table + '">' + (table ? 'Chart' : 'Table') + '</button>';
    var body;
    if (table) {
      body = '<table class="tbl mini"><thead><tr><th scope="col">Week of</th><th scope="col">Added</th><th scope="col">Total</th></tr></thead><tbody>' +
        pts.map(function (p) { return '<tr><td>' + p.label + '</td><td>' + p.added + '</td><td>' + p.total + '</td></tr>'; }).join('') + '</tbody></table>';
    } else {
      body = '<div class="wg-chart" role="img" aria-label="Total accounts per week for the last 8 weeks"><div class="wg-ymax">' + max + '</div><div class="wg-bars">' +
        pts.map(function (p, i) {
          var last = i === pts.length - 1;
          return '<div class="wg-col" tabindex="0"><div class="wg-tip"><b>' + p.total + ' accounts</b><span>Week of ' + p.label + '</span><span>Added ' + p.added + '</span></div>' +
            '<div class="wg-plot">' + (last && p.total ? '<em style="bottom:' + (p.total / max * 100) + '%">' + p.total + '</em>' : '') + '<i style="height:' + (p.total / max * 100) + '%"></i></div><small>' + p.label + '</small></div>';
        }).join('') + '</div></div>';
    }
    body += '<div class="wg-note">Counted from the date each account was added to this app.</div>';
    return panel('chart', '#60a5fa', 'Account Growth', right, body);
  };

  function bars(rows) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    return rows.map(function (r) {
      return '<div class="wg-bar"><span class="ell"' + (r[3] ? ' data-i18n="off"' : '') + '>' + esc(r[0]) + '</span><div><i style="width:' + (r[1] / max * 100) + '%"></i></div><b>' + esc(r[2] !== undefined && r[2] !== null ? r[2] : r[1]) + '</b></div>';
    }).join('');
  }
  W.statistics = function () {
    var list = D.list(), n = function (f) { return list.filter(f).length; };
    var body = '<div class="wg-pad">' + bars(['Running', 'Saved', 'Offline', 'Expired'].map(function (s) { return [s, D.statusCount(s)]; })) + '</div>';
    var groups = D.groups().slice().sort(function (a, b) { return b.count - a.count; }).slice(0, 4);
    if (groups.length) body += '<div class="wg-sub">Largest groups</div><div class="wg-pad">' + bars(groups.map(function (g) { return [g.name, g.count, null, true]; })) + '</div>';
    body += '<div class="wg-kv">' +
      [['Groups', D.groups().length], ['Tags', D.tags().length], ['Favorites', n(function (a) { return a.pinned; })], ['With a user ID', n(function (a) { return a.robloxId; })],
        ['Passwords saved', n(function (a) { return a.secret.pw; })], ['Sign-ins saved', n(function (a) { return a.secret.cookie; })]]
        .map(function (r) { return '<span class="muted">' + r[0] + '</span><b>' + r[1] + '</b>'; }).join('') + '</div>';
    return panel('grid', '#a5b4fc', 'Account Statistics', '', body);
  };

  W.logins = function () {
    var list = G.launches(8), body = '';
    list.forEach(function (l) { body += logRow(l, esc(D.clock(l.t))); });
    if (!list.length) body = empty('Nothing has been launched yet.');
    body += '<div class="wg-note">Launches and sign-ins made in this app. This is not Roblox\'s own sign-in history.</div>';
    return panel('log', '#4ade80', 'Launch History', more('View All', 'nav', 'logs'), body);
  };

  W.system = function (S) {
    var s = S.store.settings, cst = ACM.clients.stats(), errors = G.errorsSince(86400000);
    function r(label, value, level) { return '<div class="wg-sys"><span class="muted">' + label + '</span><b class="' + (level ? 's-' + level : '') + '">' + value + '</b></div>'; }
    var onOff = function (v) { return v ? 'On' : 'Off'; };
    var body = '<div class="wg-pad">' +
      r('App version', 'v' + esc((S.info && S.info.version) || ACM.VERSION)) +
      r('Mode', ACM.isTauri ? 'Desktop app' : 'Browser preview', ACM.isTauri ? '' : 'warn') +
      r('Encryption', ACM.isTauri ? 'Windows DPAPI' : 'Not encrypted', ACM.isTauri ? 'ok' : 'warn') +
      r('Roblox clients', ACM.isTauri && cst.loaded ? cst.n + ' running' : 'Desktop app only') +
      r('Multi-Instance', onOff(s.multiInstance)) +
      r('Roblox data', onOff(ACM.rbx.on())) +
      r('Auto backup', onOff(s.autoBackup), s.autoBackup ? 'ok' : 'warn') +
      r('Program lock', onOff(ACM.lock.enabled())) +
      r('Discord webhook', ACM.rejoin.webhookReady() ? 'Set up' : 'Not set') +
      r('Errors in the last 24 h', errors, errors ? 'warn' : 'ok') +
      '</div><div class="wg-note ell" title="' + esc(ACM.updater.statusText()) + '">' + esc(ACM.updater.statusText()) + '</div>';
    return panel('chip', '#22d3ee', 'System Status', '', body);
  };

  // รายการไฟล์สำรอง: ดึงจาก Rust แล้วเก็บไว้ 30 วินาที (ไม่ดึงทุกครั้งที่วาด)
  function backupFiles() {
    var u = ACM.S.ui;
    if (!ACM.isTauri) return null;
    if (!u.dashBkBusy && (!u.dashBk || Date.now() - u.dashBk.t > 30000)) {
      u.dashBkBusy = true;
      var done = function (list) {
        u.dashBkBusy = false; u.dashBk = { t: Date.now(), list: list };
        if (ACM.S.page === 'dashboard' && !ACM.S.ui.dlg) ACM.render();
      };
      ACM.api.backupList().then(done, function () { done(null); });
    }
    return u.dashBk ? u.dashBk.list : null;
  }
  W.storage = function () {
    var st = G.storage(), list = backupFiles();
    var body = '<div class="wg-pad"><div class="wg-hero sm"><b>' + G.fmtBytes(st.total) + '</b><em class="muted">of app data</em></div>' +
      bars(st.parts.map(function (p) { return [p[0], p[1], G.fmtBytes(p[1])]; })) + '</div>';
    if (list) body += '<div class="wg-kv"><span class="muted">Backup files</span><b>' + list.length + '</b><span class="muted">Backup size</span><b>' + G.fmtBytes(list.reduce(function (n, f) { return n + (f.size || 0); }, 0)) + '</b></div>';
    else body += '<div class="wg-note">' + (ACM.isTauri ? 'Backup folder size is loading…' : 'Backup files are listed in the desktop app only.') + '</div>';
    body += '<div class="wg-foot"><button type="button" class="btn xs neutral" data-act="openBackupFolder">Open backups</button><button type="button" class="btn xs neutral" data-act="dashExports">Open exports</button></div>';
    return panel('db', '#c084fc', 'Storage Usage', '', body);
  };

  /* ------------------------------------------------------------------ หน้า + โหมดจัดเลย์เอาต์ */
  function wrap(id, S, editing) {
    var size = G.size(id), inner;
    try { inner = W[id](S); }
    catch (e) { ACM.reportError('js', 'widget ' + id + ': ' + ACM.errText(e)); inner = panel('alert', '#f87171', G.title(id), '', empty('This widget could not be shown.')); }
    var h = '<section class="wg wg-' + size + (editing ? ' editing' : '') + '" data-wg="' + id + '"' + (editing ? ' draggable="true"' : '') + ' aria-label="' + esc(G.title(id)) + '">';
    if (editing) {
      var v = G.visible(), i = v.indexOf(id), t = G.title(id);
      h += '<div class="wg-edit">' + ic('drag', 16) + '<b class="ell">' + esc(t) + '</b>' +
        '<button type="button" class="ibtn" aria-label="Move ' + esc(t) + ' earlier" title="Move earlier" data-act="dashStep" data-arg="' + id + '|-1"' + (i === 0 ? ' disabled' : '') + '>‹</button>' +
        '<button type="button" class="ibtn" aria-label="Move ' + esc(t) + ' later" title="Move later" data-act="dashStep" data-arg="' + id + '|1"' + (i === v.length - 1 ? ' disabled' : '') + '>›</button>' +
        '<button type="button" class="btn xs neutral" aria-label="Width of ' + esc(t) + '" title="Change width" data-act="dashSize" data-arg="' + id + '">' + ['1/3', '2/3', 'Full'][size - 1] + '</button>' +
        '<button type="button" class="ibtn red" aria-label="Hide ' + esc(t) + '" title="Hide" data-act="dashHide" data-arg="' + id + '">' + ic('close', 15) + '</button></div>';
      return h + '<div class="wg-body" inert>' + inner + '</div></section>';
    }
    return h + inner + '</section>';
  }

  ACM.pages.dashboard = {
    title: 'Dashboard',
    sub: 'Manage your Roblox accounts efficiently',
    badge: function () {
      var editing = !!ACM.S.ui.dashEdit;
      return '<span class="badge-ok">' + ic('check', 16) + 'Stable · v' + ACM.VERSION + '</span>' +
        '<button type="button" class="btn sm' + (editing ? ' primary' : '') + '" data-act="dashEdit">' + ic(editing ? 'check' : 'edit', 14) + (editing ? 'Done' : 'Customize') + '</button>';
    },

    render: function (S) {
      var editing = !!S.ui.dashEdit, h = '<div class="stack">';
      if (editing) {
        var hidden = G.hiddenList();
        h += '<div class="note wg-help"><span>Drag widgets to move them, or use the arrows. Hidden widgets can be added back here.</span>' +
          '<span class="wg-hidden">' + hidden.map(function (id) { return '<button type="button" class="chip" data-act="dashShow" data-arg="' + id + '">' + ic('plus', 12) + '<span>' + esc(G.title(id)) + '</span></button>'; }).join('') +
          '<button type="button" class="btn xs neutral" data-act="dashReset">Reset layout</button></span></div>';
      }
      h += '<div class="dash">';
      G.visible().forEach(function (id) { h += wrap(id, S, editing); });
      h += '</div>';
      if (!G.visible().length) h += '<div class="panel">' + empty('All widgets are hidden. Press Customize to add them back.') + '</div>';
      return h + '</div>';
    }
  };

  /* ------------------------------------------------------------------ actions */
  A.dashEdit = function () { ACM.S.ui.dashEdit = !ACM.S.ui.dashEdit; ACM.render(); };
  A.dashHide = function (id) { G.hide(id); ACM.render(); };
  A.dashShow = function (id) { G.show(id); ACM.render(); };
  A.dashSize = function (id) { G.cycleSize(id); ACM.render(); };
  A.dashReset = function () { G.reset(); ACM.render(); };
  A.dashStep = function (arg) { var p = arg.split('|'); G.step(p[0], Number(p[1])); ACM.render(); };
  A.dashGrowthTable = function () { ACM.S.ui.growthTable = !ACM.S.ui.growthTable; ACM.render(); };
  A.dashImport = function () { ACM.tools.ui().tab = 'import'; A.nav('tools'); };
  A.dashRefresh = function () { ACM.tools.ui().tab = 'refresh'; A.nav('tools'); };
  A.dashCheck = function () { ACM.S.ui.auto = ACM.S.ui.auto || { form: { when: 'name_starts', value: '', then: 'tag', target: '', revert: false } }; ACM.S.ui.auto.tab = 'check'; A.nav('automation'); };
  A.dashExports = function () { ACM.api.openFolder('exports').then(null, function (e) { ACM.toast(ACM.errText(e)); }); };
  A.dashLaunchFav = function () {
    var ids = D.list().filter(function (a) { return a.pinned; }).map(function (a) { return a.id; });
    if (!ids.length) return ACM.toast('Pin an account with the star on the Accounts page first');
    if (ids.length === 1) return A.launch(ids[0]);
    if (ACM.S.ui.run && !ACM.S.ui.run.done) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    ACM.launch.openDialog(ids, { title: 'Launch ' + ids.length + ' accounts' });
  };

  // ลากย้ายวิดเจ็ต (ใช้ได้บน Windows เพราะ dragDropEnabled: false ใน tauri.conf.json)
  var dragId = '';
  function wgOf(e) { return e.target && e.target.closest ? e.target.closest('.wg.editing') : null; }
  function clearMarks() { Array.prototype.forEach.call(document.querySelectorAll('.wg.over'), function (x) { x.classList.remove('over'); }); }
  document.addEventListener('dragstart', function (e) {
    var w = wgOf(e);
    if (!w) return;
    dragId = w.getAttribute('data-wg');
    if (e.dataTransfer) { e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; }
  });
  document.addEventListener('dragover', function (e) {
    var w = wgOf(e);
    if (!w || !dragId) return;
    e.preventDefault();
    if (!w.classList.contains('over')) { clearMarks(); if (w.getAttribute('data-wg') !== dragId) w.classList.add('over'); }
  });
  document.addEventListener('drop', function (e) {
    var w = wgOf(e), id = dragId;
    dragId = '';
    if (!w || !id) return;
    e.preventDefault();
    var target = w.getAttribute('data-wg'), v = G.visible();
    if (G.moveNear(id, target, v.indexOf(id) < v.indexOf(target))) ACM.render();   // ลากลง = วางต่อท้าย, ลากขึ้น = วางก่อน
  });
  document.addEventListener('dragend', function () { dragId = ''; clearMarks(); });
})();
