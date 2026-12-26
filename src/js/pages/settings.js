/* หน้า Settings — ทุกค่าบันทึกลง data.json จริง
   5 แท็บ: General · Appearance · Shortcuts · Data · About  (แท็บหลังๆ เพิ่มวันที่ 18, ตรรกะอยู่ใน js/prefs.js) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, A = ACM.actions, DLG = ACM.dialogs, P = ACM.prefs;

  var TABS = [['general', 'General'], ['look', 'Appearance'], ['keys', 'Shortcuts'], ['data', 'Data'], ['about', 'About']];

  function panel(icon, color, title, body) {
    return '<div class="set-panel"><h2>' + ic(icon, 20, color) + esc(title) + '</h2>' + body + '</div>';
  }
  function cols(left, right) {
    return '<div class="cols-2"><div class="stack" style="min-width:0">' + left + '</div><div class="stack" style="min-width:0">' + right + '</div></div>';
  }
  function btn(act, label, icon, cls, arg, extra) {
    return '<button type="button" class="btn sm' + (cls ? ' ' + cls : '') + '" data-act="' + act + '"' + (arg != null ? ' data-arg="' + esc(arg) + '"' : '') + (extra || '') + '>' + (icon ? ic(icon, 15) : '') + label + '</button>';
  }

  /* ------------------------------------------------------------------ General */
  function general(S) {
    var s = S.store.settings;

    var gen = panel('globe', '#60a5fa', 'General',
      U.row('Language', 'App interface language', U.segSetting('language', ['English', 'ไทย'], 'Language')) +
      U.row('Theme', 'Dark is the default. System follows Windows', U.segSetting('theme', ['Dark', 'Light', 'System'], 'Theme')) +
      U.row('Start with Windows', 'Open the app when you sign in. With the tray on, it opens hidden in the tray', U.swAct(s.startup, 'Start with Windows', 'startupToggle')) +
      U.row('Keep running in the tray', 'Closing the window hides it in the notification area, so Rejoin and backups keep working. Quit from the tray icon', U.swAct(s.tray, 'Keep running in the tray', 'trayToggle')));

    var lk = ACM.lock;
    var security = panel('lock', '#f87171', 'Security',
      U.row('Program lock', 'Ask for a PIN when the app opens, after idle time, and when it comes back from the tray. This keeps people at your PC out of the app. It does not encrypt your data', U.swAct(lk.enabled(), 'Program lock', 'lockToggle')) +
      U.row('Program PIN', lk.enabled() ? '4 to 8 digits. There is no PIN recovery' : 'Turn on Program lock to set one',
        '<div style="display:flex;gap:8px"><button type="button" class="btn sm"' + (lk.enabled() ? '' : ' disabled') + ' data-act="changePin">Change PIN</button>' +
        '<button type="button" class="btn sm"' + (lk.enabled() ? '' : ' disabled') + ' data-act="lockNow">' + ic('lock', 15) + 'Lock now</button></div>') +
      U.row('Lock after idle', 'Lock again when the app has not been used for a while', U.segSetting('lockAfter', ['5 min', '15 min', '30 min', 'Never'], 'Lock after idle')) +
      U.row('Encrypt account data', ACM.isTauri ? 'Passwords and cookies are always encrypted with Windows DPAPI. Only this Windows user on this PC can read them' : 'Browser preview only: nothing is really encrypted here. Run the desktop app for real encryption',
        ACM.isTauri ? '<span class="pill Saved"><i></i>Always on</span>' : '<span class="pill Expired"><i></i>Preview: off</span>'));

    var bk = ACM.backup.status();
    var backup = panel('db', '#4ade80', 'Backup',
      U.row('Automatic backup', 'Saves a copy when your accounts changed. Passwords and cookies stay encrypted for this Windows user, so only this PC can restore them', U.sw('autoBackup', 'Automatic backup')) +
      (s.backupDaily ? U.row('Backup time', 'Once a day. Change the schedule on the Automation page', '<button type="button" class="btn sm" data-act="nav" data-arg="automation">' + esc(s.backupAt) + '</button>')
        : U.row('Backup every', 'Checked while the app is open', U.segSetting('interval', ACM.backup.INTERVAL_NAMES, 'Backup interval'))) +
      U.row('Keep the latest', 'Older automatic backups are deleted. Backups you make yourself are never deleted', U.stepper('backupKeep', 1, 50, '', 'backups kept')) +
      U.row('Last backup', bk.has ? bk.when + (bk.changed ? ' · accounts changed since' : '') : 'Nothing saved yet', '<button type="button" class="btn sm" data-act="doBackup">Back up now</button>') +
      U.row('Portable backup', 'Export a file you can restore on another PC. Passwords and cookies are included only if you protect it with a password', '<button type="button" class="btn sm" data-act="openBkExport">' + ic('download', 15) + 'Export…</button>') +
      U.row('Restore', 'From a backup in the folder or from a file', '<button type="button" class="btn sm" data-act="openRestore">' + ic('restore', 15) + 'Restore…</button>') +
      U.row('Backup folder', 'Documents\\Skibidi Super X Account Manager\\Backups', '<button type="button" class="btn sm" data-act="openBackupFolder">Open folder</button>'));

    var rejoin = panel('refresh', '#c084fc', 'Rejoin and webhook',
      '<div class="set-block"><label class="field"><b style="font-size:13px;font-weight:600">Discord webhook URL</b>' +
      '<p class="muted" style="margin:3px 0 8px;font-size:12px">Get a message when a client drops or a rejoin fails</p>' +
      '<input class="input" id="in-webhook" type="text" placeholder="https://discord.com/api/webhooks/…" value="' + esc(s.webhookUrl) + '" data-input="webhookUrl" autocomplete="off"></label>' +
      '<button type="button" class="btn sm" style="margin-top:10px" data-act="testWebhook">Send test message</button></div>' +
      U.row('Notify on drop', 'Send the webhook message when a client closes', U.sw('notify', 'Notify on drop')) +
      U.row('Wait before rejoin', 'Seconds to wait after a drop', U.stepper('rejoinDelay', 0, 120, 's', 'wait')) +
      U.row('Retry attempts', 'Stop after this many failed rejoins', U.stepper('retries', 1, 10, '', 'retries')) +
      ACM.watch.rows());

    var up = ACM.updater, info = S.info || {};
    var updates = panel('download', '#60a5fa', 'Updates',
      '<div class="set-block"><label class="field"><b style="font-size:13px;font-weight:600">GitHub repository</b>' +
      '<p class="muted" style="margin:3px 0 8px;font-size:12px">Where new versions are published, as owner/name. The repository must be public</p>' +
      '<input class="input" id="in-updateRepo" type="text" placeholder="owner/name" value="' + esc(s.updateRepo) + '" data-input="updateRepo" autocomplete="off" spellcheck="false"></label></div>' +
      U.row('Update automatically', 'Check and download in the background. It installs only when you press Restart to update', U.sw('autoUpdate', 'Update automatically')) +
      U.row('Release channel', 'Beta also offers pre-releases', U.segSetting('channel', ['Stable', 'Beta'], 'Release channel')) +
      U.row('Current version', 'v' + (info.version || ACM.VERSION) + ' · ' + s.channel, up.button()) +
      '<div class="upd-status' + (up.state().state === 'error' ? ' bad' : '') + '" role="status">' + esc(up.statusText()) + '</div>');

    var perf = panel('bolt', '#fbbf24', 'Performance',
      U.row('Resource saver mode', 'Gives back memory from clients you are not looking at (at most once a minute each)', U.sw('saver', 'Resource saver mode')) +
      U.row('Limit client FPS', 'Not available yet. It needs a Roblox setting that can break after an update', '<span class="pill Offline"><i></i>Not yet</span>') +
      U.row('Lower client priority', 'Runs every client below normal priority so Windows stays responsive with many open', U.sw('prio', 'Lower client priority')) +
      U.row('Wait between launches', 'Default seconds between accounts when launching several (3 or more)', U.stepper('launchDelay', ACM.data.DELAY.min, ACM.data.DELAY.max, 's', 'launch wait')) +
      U.row('Allow several Roblox windows', 'Experimental. Lets a second and third account start. Also on the Multi-Instance page', U.swAct(s.multiInstance, 'Allow several Roblox windows', 'multiToggle')));

    var R = ACM.rbx, nOff = ACM.data.list().filter(function (a) { return a.noFetch; }).length, nProf = R.profileCount();
    var privacy = panel('shield', '#4ade80', 'Roblox data and privacy',
      U.row('Get data from Roblox', 'Master switch. Off means the app sends no request to Roblox for profiles, pictures or tools. Launching and login are not affected', U.sw('robloxData', 'Get data from Roblox')) +
      U.row('Requests per minute', 'The app slows itself down to stay under this. Lower is gentler on Roblox. If Roblox says "slow down", the app also waits on its own', U.stepper('robloxPerMinute', 5, 120, '', 'requests per minute', 5)) +
      U.row('Keep saved logins fresh', 'Roblox replaces login cookies from time to time. While the app is open it renews each saved login every few hours, sending it only to Roblox. Accounts with Roblox data turned off are skipped', U.sw('keepLogin', 'Keep saved logins fresh')) +
      U.row('Use the saved login for some data', 'Off by default. Everything shown is public, so no login is needed. Turn on only if Roblox hides friend counts or groups without one. The login is only used for the account itself', U.sw('robloxUseLogin', 'Use the saved login for some data')) +
      U.row('Saved Roblox data', nProf + ' account' + (nProf === 1 ? '' : 's') + ' with saved details' + (nOff ? ' · ' + nOff + ' account' + (nOff === 1 ? '' : 's') + ' switched off' : '') + '. Each account also has its own switch on its Profile page', '<button type="button" class="btn sm danger" data-act="rbxClearAll">' + ic('trash', 14) + 'Clear saved data</button>') +
      U.row('Developer Tools', 'Request history, limits and a status check for Roblox services', '<button type="button" class="btn sm" data-act="nav" data-arg="devtools">' + ic('code', 15) + 'Open</button>'));

    var adv = panel('code', 'var(--muted)', 'Advanced',
      U.row('Diagnostics', 'Checks encryption, Roblox install, network and recent errors. Send the report when something does not work', '<button type="button" class="btn sm" data-act="openDiag">' + ic('activity', 15) + 'Run checks</button>'));

    return cols(gen + security + backup, rejoin + updates + privacy + perf + adv);
  }

  /* ------------------------------------------------------------------ Appearance */
  function look(S) {
    var s = S.store.settings;
    var sw = '<div class="swatches" role="group" aria-label="Accent color">' + P.ACCENTS.map(function (a) {
      var on = s.accent === a[0];
      return '<button type="button" class="swatch' + (on ? ' on' : '') + '" aria-pressed="' + on + '" aria-label="' + a[1] + '" title="' + a[1] + '" data-act="set" data-arg="accent|' + a[0] + '" style="--sw:' + a[2] + '">' + (on ? ic('check', 16) : '') + '</button>';
    }).join('') + '</div>';

    var view = panel('palette', '#c084fc', 'Look',
      '<div class="set-block"><b style="font-size:13px;font-weight:600">Accent color</b><p class="muted" style="margin:3px 0 8px;font-size:12px">Buttons, switches and highlights. Warnings and errors stay red</p>' + sw + '</div>' +
      U.row('Display density', 'Compact fits more rows on the screen', U.segSetting('density', P.DENSITY, 'Display density')) +
      U.row('Font size', 'Makes text and controls larger or smaller', U.segSetting('fontSize', Object.keys(P.FONTS), 'Font size')) +
      U.row('Sidebar style', 'Icons only leaves more room for the page', U.segSetting('sideStyle', [['Full', 'Icons and names'], ['Icons', 'Icons only']], 'Sidebar style')) +
      '<div class="set-block look-demo" aria-hidden="true"><button type="button" class="btn sm primary" tabindex="-1">Primary button</button><button type="button" class="btn sm" tabindex="-1">Button</button>' +
      '<span class="switch" aria-checked="true" role="switch"><span></span></span><span class="seg"><button type="button" class="on" tabindex="-1">Selected</button><button type="button" tabindex="-1">Other</button></span></div>');

    var order = P.order();
    var menu = panel('grid', '#60a5fa', 'Sidebar menu',
      '<p class="muted" style="margin:-4px 0 8px;font-size:12px">Change the order or hide pages you do not use. Hidden pages can still be opened from links inside the app.</p>' +
      order.map(function (id, i) {
        var p = P.page(id), fixed = !!P.FIXED[id], shown = !P.isHidden(id);
        return '<div class="set-row nav-row' + (shown ? '' : ' off') + '" data-nav="' + id + '"><div class="nav-name">' + ic(p[2], 18) + '<b>' + esc(p[1]) + '</b></div><div class="nav-ctl">' +
          '<button type="button" class="ibtn" id="nu-' + id + '" aria-label="Move up" title="Move up" data-act="navUp" data-arg="' + id + '"' + (i ? '' : ' disabled') + '>' + ic('up', 16) + '</button>' +
          '<button type="button" class="ibtn" id="nd-' + id + '" aria-label="Move down" title="Move down" data-act="navDown" data-arg="' + id + '"' + (i < order.length - 1 ? '' : ' disabled') + '>' + ic('down', 16) + '</button>' +
          (fixed ? '<span class="muted nav-fixed">Always shown</span>' : U.swAct(shown, 'Show in sidebar: ' + p[1], 'navToggle').replace('data-act="navToggle"', 'data-act="navToggle" data-arg="' + id + '" id="nt-' + id + '"')) +
          '</div></div>';
      }).join('') +
      '<div class="set-block">' + btn('navReset', 'Reset menu', 'restore') + '</div>');

    return cols(view, menu);
  }

  /* ------------------------------------------------------------------ Shortcuts */
  function kbd(combo) {
    if (!combo) return '<span class="muted" style="font-size:12px">Not set</span>';
    return combo.split('+').map(function (k) { return '<kbd data-i18n="off">' + esc(k) + '</kbd>'; }).join('<span class="muted">+</span>');
  }
  function keysTab(S) {
    var s = S.store.settings, on = P.shortcutsOn(), cap = S.ui.keyCapture || '';
    var rows = P.ACTIONS.map(function (a) {
      var id = a[0], cur = P.keyOf(id), changed = cur !== a[2], waiting = cap === id;
      return '<div class="set-row key-row" data-key="' + id + '"><div class="l"><b>' + esc(a[1]) + '</b>' +
        (waiting ? '<p class="key-wait" role="status">Press the new keys now. Esc cancels, Backspace removes the shortcut</p>' + (S.ui.keyErr ? '<p class="key-err" role="alert">' + esc(S.ui.keyErr) + '</p>' : '') : '') +
        '</div><div class="key-ctl"><span class="key-now">' + (waiting ? '<kbd class="wait">…</kbd>' : kbd(cur)) + '</span>' +
        '<button type="button" class="btn sm' + (waiting ? ' primary' : '') + '" id="kc-' + id + '" data-act="keyCapture" data-arg="' + id + '">' + (waiting ? 'Cancel' : 'Change') + '</button>' +
        '<button type="button" class="btn sm ghost" id="kr-' + id + '" data-act="keyDefault" data-arg="' + id + '"' + (changed ? '' : ' disabled') + '>Default</button></div></div>';
    }).join('');

    var main = panel('keyboard', '#60a5fa', 'Keyboard shortcuts',
      U.row('Use keyboard shortcuts', 'They work while this app window is focused, not while another program is in front', U.swAct(on, 'Use keyboard shortcuts', 'keysToggle')) +
      '<div class="' + (on ? '' : 'dimmed') + '">' + rows + '</div>' +
      '<div class="set-block">' + btn('keysReset', 'Reset all shortcuts', 'restore', '', null, Object.keys(s.keys || {}).length ? '' : ' disabled') + '</div>');

    var fixed = panel('bolt', '#fbbf24', 'Fixed shortcuts',
      '<div class="set-row"><div class="l"><b>Open or focus an account</b><p>Choose which account is on each number in Multi Tools</p></div><div class="key-ctl"><span class="key-now"><kbd data-i18n="off">Ctrl</kbd><span class="muted">+</span><kbd data-i18n="off">1 – 9</kbd></span></div></div>' +
      '<div class="set-row"><div class="l"><b>Close a window</b></div><div class="key-ctl"><kbd data-i18n="off">Esc</kbd></div></div>' +
      '<div class="set-row"><div class="l"><b>Confirm in a text box</b></div><div class="key-ctl"><kbd data-i18n="off">Enter</kbd></div></div>' +
      '<div class="set-block">' + btn('nav', 'Open Multi Tools', 'bolt', '', 'tools') + '</div>');

    return cols(main, fixed);
  }

  /* ------------------------------------------------------------------ Data */
  function data(S) {
    var s = S.store.settings, info = S.info || {}, G = ACM.dash;
    var st = G.storage(), max = Math.max.apply(null, st.parts.map(function (p) { return p[1]; }).concat([1]));
    var bars = st.parts.map(function (p) {
      return '<div class="wg-bar"><span class="ell">' + esc(p[0]) + '</span><div aria-hidden="true"><i style="width:' + Math.round(p[1] / max * 100) + '%"></i></div><b data-i18n="off">' + G.fmtBytes(p[1]) + '</b></div>';
    }).join('');

    var storage = panel('db', '#4ade80', 'Storage',
      '<div class="set-block"><b style="font-size:13px;font-weight:600">Where your data is saved</b>' +
      '<p class="mono" style="margin:6px 0 0;word-break:break-all" data-i18n="off">' + esc(info.dataDir || '—') + '</p>' +
      '<p class="muted" style="margin:6px 0 0;font-size:12px">Installing a new version over this one keeps everything in this folder.</p></div>' +
      '<div class="set-block"><div class="data-total"><b style="font-size:13px;font-weight:600">Size by type</b><span class="muted">Total: <b data-i18n="off">' + G.fmtBytes(st.total) + '</b></span></div>' + bars + '</div>' +
      U.row('Backups folder', 'Documents\\Skibidi Super X Account Manager\\Backups', btn('openBackupFolder', 'Open folder', 'folder')) +
      U.row('Exports folder', 'Documents\\Skibidi Super X Account Manager\\Exports', btn('openExportsFolder', 'Open folder', 'folder')));

    var inbox = ACM.auto.cfg().inbox.length, logs = S.store.logs.length, nProf = ACM.rbx.profileCount();
    var hist = panel('log', '#60a5fa', 'History',
      U.row('Activity log size', 'Older entries are removed. The Security log is kept separately', U.seg(P.LOG_KEEP.map(String), String(s.logKeep), 'setLogKeep', null, 'Activity log size')) +
      U.row('Activity Logs', 'Entries now: ' + logs, btn('clearLogs', 'Clear logs', 'trash', 'danger', null, logs ? '' : ' disabled')) +
      U.row('Notification history', 'Notifications now: ' + inbox, btn('auInboxClear', 'Clear', 'trash', 'danger', null, inbox ? '' : ' disabled')) +
      U.row('Saved Roblox data', nProf + ' account' + (nProf === 1 ? '' : 's') + ' with saved details', btn('rbxClearAll', 'Clear saved data', 'trash', 'danger', null, nProf ? '' : ' disabled')));

    var file = panel('file', '#c084fc', 'Settings file',
      '<p class="muted" style="margin:-4px 0 4px;font-size:12px;line-height:1.55">Copies your preferences to another PC: appearance, menu, shortcuts, backup, rejoin, update and performance choices, and the dashboard layout. It never contains accounts, passwords, cookies, the PIN, the webhook address or privacy switches.</p>' +
      U.row('Export settings', 'Save a .json file in the Exports folder', btn('exportSettings', 'Export', 'download')) +
      U.row('Import settings', 'You see every change before it is applied', btn('importSettings', 'Choose file…', 'upload')) +
      U.row('Default settings', 'Put these preferences back the way they came. Language and history size stay', btn('resetPrefs', 'Reset…', 'restore')));

    return cols(storage, hist + file);
  }

  /* ------------------------------------------------------------------ About */
  P.LIBS = [
    ['Tauri 2', 'MIT / Apache-2.0'], ['serde, serde_json', 'MIT / Apache-2.0'], ['ureq, url', 'MIT / Apache-2.0'], ['base64, sha2, getrandom', 'MIT / Apache-2.0'],
    ['argon2, chacha20poly1305', 'MIT / Apache-2.0'], ['windows-sys', 'MIT / Apache-2.0']
  ];
  function about(S) {
    var s = S.store.settings, info = S.info || {}, ver = info.version || ACM.VERSION;
    var app = panel('info', '#60a5fa', 'About',
      '<div class="about-head"><div class="about-logo">' + ic('users', 28) + '</div><div><b data-i18n="off">Skibidi Super X Account Manager</b><span class="muted">v' + esc(ver) + ' · ' + esc(s.channel) + '</span></div></div>' +
      U.row('Made by', 'Gongzaza', '') +
      U.row('Built with', 'Tauri 2 and Rust, with plain HTML, CSS and JavaScript', '') +
      (s.updateRepo ? U.row('Releases', 'github.com/' + s.updateRepo + '/releases', btn('copyRepo', 'Copy link', 'file')) : '') +
      U.row('What’s new', 'What this version added and fixed', btn('openNews', 'Show', 'info')) +
      U.row('App information', 'Version and view settings, to send with a problem report. No account data', btn('copyAbout', 'Copy', 'file')) +
      U.row('Diagnostics', 'Checks that everything the app needs works on this PC', btn('openDiag', 'Run checks', 'activity')));

    var safe = panel('shield', '#4ade80', 'Safety and privacy',
      '<ul class="about-list"><li>Use it for your own accounts only.</li>' +
      '<li>Passwords and cookies are stored encrypted with Windows DPAPI.</li>' +
      '<li>The login cookie is sent to Roblox only. Logs, reports and webhook messages never include passwords or cookies.</li>' +
      '<li>The PIN lock keeps people out of the window. It does not encrypt the data.</li>' +
      '<li>No statistics or usage data are collected.</li></ul>');

    var libs = panel('code', 'var(--muted)', 'Open source libraries',
      P.LIBS.map(function (l) { return '<div class="set-row lib-row"><div class="l"><b data-i18n="off">' + esc(l[0]) + '</b></div><span class="muted" data-i18n="off">' + l[1] + '</span></div>'; }).join('') +
      '<div class="set-block muted" style="font-size:12px;line-height:1.55">This is an independent tool. It is not affiliated with, endorsed or sponsored by Roblox Corporation. Roblox is a trademark of Roblox Corporation.</div>');

    return cols(app + safe, libs);
  }

  var VIEW = { general: general, look: look, keys: keysTab, data: data, about: about };
  function tabOf(S) { return VIEW[S.ui.setTab] ? S.ui.setTab : 'general'; }

  ACM.pages.settings = {
    title: 'Settings',
    sub: 'Appearance, security, backup, rejoin and update preferences',

    render: function (S) {
      var tab = tabOf(S);
      return '<div class="stack"><div class="toolbar tl-tabs">' + U.seg(TABS, tab, 'setTab', null, 'Settings sections') + '</div>' + VIEW[tab](S) + '</div>';
    }
  };

  /* ------------------------------------------------------------------ actions */
  A.setTab = function (t) { ACM.S.ui.setTab = t; ACM.S.ui.keyCapture = ''; ACM.S.ui.keyErr = ''; ACM._resetScroll = true; ACM.render(); };

  A.testWebhook = function () {
    if (ACM.S.ui.whBusy) return;
    ACM.S.ui.whBusy = true;
    ACM.rejoin.testWebhook().then(function () { ACM.toast('Test message sent. Check your Discord channel'); }, function (e) {
      ACM.toast(e && e.code === 'preview' ? 'Sending messages works in the desktop app only' : ACM.errText(e));
    }).then(function () { ACM.S.ui.whBusy = false; });
  };
  A.rbxClearAll = function () {
    var n = ACM.rbx.profileCount();
    ACM.rbx.clearProfiles();
    ACM.api.rbxClearCache().catch(function () { /* browser preview */ });
    ACM.log('Security', '', 'Saved Roblox data cleared (' + n + ' account' + (n === 1 ? '' : 's') + ')');
    ACM.toast('Saved Roblox data cleared');
  };
  ACM.inputs.webhookUrl = function (v) { ACM.S.store.settings.webhookUrl = v; ACM.save(); };

  /* เมนูซ้าย */
  A.navUp = function (id) { ACM._focusId = 'nu-' + id; P.move(id, -1); };
  A.navDown = function (id) { ACM._focusId = 'nd-' + id; P.move(id, 1); };
  A.navToggle = function (id) { ACM._focusId = 'nt-' + id; P.toggle(id); };
  A.navReset = function () { ACM.S.store.settings.navOrder = []; ACM.set('navHidden', []); };

  /* ปุ่มลัด */
  A.keysToggle = function () { ACM.S.ui.keyCapture = ''; ACM.set('shortcuts', !P.shortcutsOn()); };
  A.keyCapture = function (id) {
    var S = ACM.S;
    S.ui.keyCapture = S.ui.keyCapture === id ? '' : id;
    S.ui.keyErr = '';
    ACM._focusId = 'kc-' + id;
    ACM.render();
  };
  A.keyDefault = function (id) {
    var def = P.ACTIONS.filter(function (a) { return a[0] === id; })[0];
    if (!def) return;
    ACM.S.ui.keyCapture = '';
    var err = P.setKey(id, def[2]);
    if (err) ACM.toast(err);
  };
  A.keysReset = function () { ACM.S.ui.keyCapture = ''; ACM.set('keys', {}); };

  /* จำนวน log ที่เก็บ: ลดแล้วจะมีรายการถูกตัด -> ถามก่อน */
  A.setLogKeep = function (v) {
    var n = Number(v), have = ACM.S.store.logs.length;
    if (P.LOG_KEEP.indexOf(n) < 0) return;
    if (have > n) {
      return DLG.open('confirm', { title: 'Keep fewer log entries?', body: 'Oldest entries to delete: <b>' + (have - n) + '</b><br>This cannot be undone.', label: 'Delete old entries', danger: true, icon: 'trash', act: 'doLogKeep', ids: [n] });
    }
    ACM.set('logKeep', n);
  };
  A.doLogKeep = function (ids) {
    ACM.S.ui.dlg = null;
    ACM.S.store.settings.logKeep = ids[0];
    P.trimLogs();
    ACM.save(); ACM.render();
  };

  A.openExportsFolder = function () {
    ACM.api.openFolder('exports').catch(function (e) { ACM.toast(e && e.code === 'preview' ? 'This works in the desktop app only' : ACM.errText(e)); });
  };

  /* ไฟล์ตั้งค่า */
  A.exportSettings = function () {
    var json = JSON.stringify(P.exportData(), null, 2);
    ACM.api.exportFile('acmr-settings-' + ACM.data.isoDate() + '.json', json).then(function (path) {
      ACM.log('Backup', '', 'Settings exported');
      ACM.toast('Settings saved to ' + path);
    }, function (e) { ACM.toast('Export failed: ' + ACM.errText(e)); });
  };
  // อ่านเนื้อไฟล์แล้วแสดงรายการที่จะเปลี่ยน (แยกจากตัวเลือกไฟล์เพื่อให้ทดสอบได้)
  P.openImport = function (text) {
    var r = P.parseImport(text);
    if (r.error) return ACM.toast(r.error);
    if (!r.changes.length) return ACM.toast('Nothing to change. Your settings already match this file');
    DLG.open('prefs', { mode: 'import', changes: r.changes, ignored: r.ignored }, null);
  };
  A.importSettings = function () {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      if (f.size > P.MAX_FILE) return ACM.toast('This file is too big to be a settings file');
      f.text().then(P.openImport, function () { ACM.toast('Could not read this file'); });
    };
    inp.click();
  };
  A.resetPrefs = function () {
    var changes = P.defaultChanges();
    if (!changes.length) return ACM.toast('Already using the default settings');
    DLG.open('prefs', { mode: 'reset', changes: changes, ignored: 0 }, null);
  };
  DLG.types.prefs = function (d) {
    var rows = d.changes.map(function (c) {
      return '<div class="chg-row"><b>' + esc(c.label) + '</b>' + (c.from || c.to ? '<span><span class="muted">' + esc(c.from) + '</span> ' + ic('arrow', 13) + ' <span>' + esc(c.to) + '</span></span>' : '<span class="muted">Will be replaced</span>') + '</div>';
    }).join('');
    var cut = d.changes.filter(function (c) { return c.key === 'logKeep' && ACM.S.store.logs.length > c.value; })[0];
    var body = '<div class="modal-body scroll"><p style="margin:0 0 10px;font-size:13px">These settings will change. Your accounts are not affected.</p><div class="chg">' + rows + '</div>' +
      (cut ? '<p class="note">Oldest entries to delete: ' + (ACM.S.store.logs.length - cut.value) + '</p>' : '') +
      (d.ignored ? '<p class="note">Items in the file that were not recognised and are skipped: ' + d.ignored + '</p>' : '') + DLG.errBox(d) + '</div>';
    return DLG.modal(d.mode === 'reset' ? 'Reset to default settings?' : 'Import settings', body,
      DLG.cancelBtn(d) + DLG.primaryBtn(d, 'applyPrefs', 'check', 'Apply', false), false);
  };
  DLG.PRIMARY.prefs = 'applyPrefs';
  A.applyPrefs = function () {
    var d = ACM.S.ui.dlg;
    if (!d || d.type !== 'prefs') return;
    var n = d.changes.length, mode = d.mode;
    ACM.S.ui.dlg = null;
    P.applyChanges(d.changes);
    ACM.log('Backup', '', mode === 'reset' ? 'Settings reset to default (' + n + ')' : 'Settings imported (' + n + ')');
    ACM.toast(mode === 'reset' ? 'Settings are back to default' : 'Settings imported');
  };

  /* About */
  function copy(text, ok) { ACM.copyText(text).then(function () { ACM.toast(ok); }, function () { ACM.toast('Could not copy'); }); }
  A.copyRepo = function () { copy('https://github.com/' + ACM.S.store.settings.updateRepo + '/releases', 'Link copied'); };
  A.copyAbout = function () {
    var s = ACM.S.store.settings, info = ACM.S.info || {};
    copy(['Skibidi Super X Account Manager v' + (info.version || ACM.VERSION) + ' (' + s.channel + ')',
      'Mode: ' + (ACM.isTauri ? 'desktop' : 'browser preview'),
      'View: ' + s.language + ', ' + s.theme + ', ' + s.accent + ', ' + s.density + ', font ' + s.fontSize + ', sidebar ' + s.sideStyle,
      'Window: ' + window.innerWidth + 'x' + window.innerHeight,
      'Engine: ' + navigator.userAgent].join('\n'), 'App information copied');
  };
})();
