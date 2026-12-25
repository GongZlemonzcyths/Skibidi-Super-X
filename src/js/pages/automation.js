/* หน้า Automation (วันที่ 16) — ตารางเวลา, กฎจัดหมวด, ตรวจข้อมูล, รายงาน, การแจ้งเตือน + หน้าต่างรายการแจ้งเตือน (ปุ่มกระดิ่ง)
   ตัวทำงานอยู่ใน js/automation.js (ACM.auto) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, AU = ACM.auto, T = ACM.tools, DLG = ACM.dialogs;
  var TABS = [['jobs', 'Schedules'], ['rules', 'Categorize rules'], ['check', 'Data check'], ['reports', 'Reports'], ['notify', 'Notifications']];
  var LEVEL = { high: 'High', med: 'Medium', low: 'Low' };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var HIST_LIMIT = 50;

  function ui() {
    var S = ACM.S;
    return S.ui.auto || (S.ui.auto = { tab: 'jobs', form: { when: 'name_starts', value: '', then: 'tag', target: '', revert: false } });
  }

  /* ------------------------------------------------------------------ ชิ้นส่วน */
  function sw(on, label, act, arg) {
    return '<button type="button" class="switch" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" data-act="' + act + '" data-arg="' + esc(arg) + '"><span></span></button>';
  }
  // ตัวปรับตัวเลขของการตั้งค่า automation: path = 'job.field'
  function stepper(path, min, max, unit, label) {
    var p = path.split('.'), v = AU.cfg()[p[0]][p[1]];
    return '<div class="stepper"><button type="button" aria-label="Decrease ' + esc(label) + '" data-act="auStep" data-arg="' + path + '|-1|' + min + '|' + max + '">−</button>' +
      '<b>' + v + (unit ? ' ' + unit : '') + '</b>' +
      '<button type="button" aria-label="Increase ' + esc(label) + '" data-act="auStep" data-arg="' + path + '|1|' + min + '|' + max + '">+</button></div>';
  }
  function seg(path, opts, label) {
    var p = path.split('.'), cur = String(AU.cfg()[p[0]][p[1]]);
    return U.seg(opts, cur, 'auSet', function (v) { return path + '|' + v; }, label);
  }
  function time(id, value, path, label) {
    return '<input class="input au-time" type="time" id="' + id + '" value="' + esc(value) + '" data-change="auTime" data-arg="' + path + '" aria-label="' + esc(label) + '">';
  }
  function check(on, label, path) {
    return '<label class="check"><input type="checkbox"' + (on ? ' checked' : '') + ' data-change="auCheck" data-arg="' + path + '"><span>' + esc(label) + '</span></label>';
  }
  function row(label, control) { return '<div class="au-row"><span>' + esc(label) + '</span>' + control + '</div>'; }
  function when(ms) { return ms ? D.clock(ms) : ''; }
  function head(icon, color, title, control) {
    return '<div class="au-head">' + ic(icon, 20, color) + '<h2>' + esc(title) + '</h2>' + (control || '') + '</div>';
  }
  function resultLine(c) {
    var h = '<div class="au-status">';
    h += '<div><span class="muted">Last run</span> ' + (c.last && c.result ? esc(when(c.last)) : '<span>Not yet</span>') + '</div>';
    if (c.result) h += '<div class="ell au-result" title="' + esc(c.result) + '">' + esc(c.result) + '</div>';
    return h + '</div>';
  }
  function nextLine(name) {
    var c = AU.cfg()[name];
    if (!c.on) return '<span class="muted small">Off</span>';
    var now = Date.now(), n = AU.JOBS[name].next(c, now);
    return '<span class="muted small">Next run: ' + (n <= now ? 'soon' : esc(when(n))) + '</span>';
  }
  function foot(name) {
    return '<div class="au-foot">' + nextLine(name) + '<button type="button" class="btn sm" data-act="auRun" data-arg="' + name + '">' + ic('play', 13) + 'Run now</button></div>';
  }
  function jobCard(name, icon, color, title, desc, body) {
    var c = AU.cfg()[name];
    return '<div class="panel au-card">' + head(icon, color, title, sw(c.on, title, 'auToggle', name)) +
      '<p class="au-desc">' + esc(desc) + '</p>' + body + resultLine(c) + foot(name) + '</div>';
  }

  /* ------------------------------------------------------------------ Schedules */
  function jobs(S) {
    var c = AU.cfg(), s = S.store.settings, q = T.imp;
    var off = ACM.rbx.on() ? '' : '<div class="tl-msg">Getting data from Roblox is turned off in Settings, so this job will be skipped.</div>';
    var h = '<div class="note" style="margin:0">Schedules run only while the app is open (minimised to the tray counts). A time that was missed runs once after the app is opened again. Jobs that contact Roblox are off until you turn them on.</div>' +
      '<div class="au-grid">';

    h += jobCard('refresh', 'refresh', '#4ade80', 'Auto Refresh Profile Data', 'Now and then, refreshes profiles that are out of date through the slow queue.',
      row('Every', seg('refresh.hours', [['1', '1 h'], ['6', '6 h'], ['12', '12 h'], ['24', '24 h'], ['72', '72 h']], 'Refresh every')) +
      row('Profiles older than', stepper('refresh.staleDays', 1, 30, 'days', 'profile age')) +
      row('Accounts per minute', stepper('refresh.rate', 1, 10, '', 'accounts per minute')) + off);

    h += jobCard('sync', 'activity', '#60a5fa', 'Scheduled Data Sync', 'Once a day at a set time, refreshes every account.',
      row('Time', time('au-sync-at', c.sync.at, 'sync.at', 'Sync time')) +
      check(c.sync.findIds, 'Also find missing user IDs by username', 'sync.findIds') +
      check(c.sync.sessions, 'Also check that saved sign-ins still work', 'sync.sessions') + off);

    h += jobCard('validate', 'shield', '#fbbf24', 'Automatic Data Validation', 'Checks your saved accounts for damaged or conflicting data. Nothing leaves this PC.',
      row('Every', seg('validate.hours', [['6', '6 h'], ['12', '12 h'], ['24', '24 h'], ['72', '72 h']], 'Check every')) +
      '<button type="button" class="btn xs neutral au-link" data-act="auTab" data-arg="check">See the findings</button>');

    h += jobCard('reminder', 'bell', '#f472b6', 'Security Reminder', 'Reminds you when the Security page has important items to review.',
      row('Every', stepper('reminder.days', 1, 90, 'days', 'reminder days')) +
      '<button type="button" class="btn xs neutral au-link" data-act="nav" data-arg="security">Open Security</button>');

    // สำรองอัตโนมัติ (ตั้งเวลาละเอียด)
    var bk = ACM.backup.status();
    h += '<div class="panel au-card">' + head('db', '#22d3ee', 'Automatic Backup', sw(s.autoBackup, 'Automatic backup', 'flip', 'autoBackup')) +
      '<p class="au-desc">Saves a copy in Documents when your accounts have changed.</p>' +
      row('Schedule', U.seg([['0', 'Every few hours'], ['1', 'Once a day']], s.backupDaily ? '1' : '0', 'auBackupMode', null, 'Backup schedule')) +
      (s.backupDaily ? row('Time', time('au-backup-at', s.backupAt, 'backupAt', 'Backup time'))
        : row('Every', U.seg(ACM.backup.INTERVAL_NAMES, s.interval, 'set', function (v) { return 'interval|' + v; }, 'Backup interval'))) +
      '<div class="au-status"><div><span class="muted">Last backup</span> ' + (bk.has ? esc(bk.when) : '<span>Not yet</span>') + '</div></div>' +
      '<div class="au-foot"><span class="muted small">' + (ACM.isTauri ? '' : 'Desktop app only') + '</span><button type="button" class="btn sm" data-act="doBackup">Back up now</button></div></div>';

    // คิวนำเข้า
    var left = T.importCount('pending') + T.importCount('working');
    h += '<div class="panel au-card">' + head('upload', '#c084fc', 'Import Queue Processing', '') +
      '<p class="au-desc">How the Account Import Queue on the Multi Tools page behaves.</p>' +
      '<label class="check"><input type="checkbox"' + (c.imports.autoStart ? ' checked' : '') + ' data-change="auCheck" data-arg="imports.autoStart"><span>Start the queue as soon as it is built</span></label>' +
      '<label class="check"><input type="checkbox"' + (c.imports.lookup ? ' checked' : '') + ' data-change="auCheck" data-arg="imports.lookup"><span>Look up each Roblox user ID after adding</span></label>' +
      row('Pause between accounts', stepper('imports.delay', 0, 10, 's', 'pause between accounts')) +
      '<div class="au-status"><div><span class="muted">Queue</span> ' + (q.state === 'idle' ? '<span>Empty</span>' : '<span>' + left + ' waiting</span> · <span>' + T.importCount('added') + ' added</span>') + '</div></div>' +
      '<div class="au-foot">' + (q.state === 'running' ? '<button type="button" class="btn sm" data-act="tlImpPause">Pause</button>' : q.state === 'paused' ? '<button type="button" class="btn sm primary" data-act="tlImpResume">Resume</button>' : '<span></span>') +
      '<button type="button" class="btn sm" data-act="auOpenQueue">Open the queue</button></div></div>';

    return h + '</div>';
  }

  /* ------------------------------------------------------------------ Categorize rules */
  function whenLabel(code) { var w = AU.WHEN.filter(function (x) { return x[0] === code; })[0]; return w ? w[1] : code; }
  function ruleText(r) {
    var v = AU.kindOf(r.when) ? ' <b data-i18n="off">' + esc(r.value) + '</b>' : '';
    return '<span>' + esc(whenLabel(r.when)) + '</span>' + v + ' ' + ic('arrow', 13) + ' <span>' + (r.then === 'tag' ? 'Add the tag' : 'Set the group') + '</span> <b data-i18n="off">' + esc(r.target) + '</b>' +
      (r.revert ? ' <span class="muted small">(removed again when it stops matching)</span>' : '');
  }
  function rules() {
    var c = AU.cfg().categorize, f = ui().form, kind = AU.kindOf(f.when);
    var h = '<div class="panel au-card">' + head('folder', '#fbbf24', 'Automatic Account Categorization', sw(c.on, 'Run these rules automatically', 'auToggle', 'categorize')) +
      '<p class="au-desc">Adds tags, or a group, by rules you write. A group is only set on accounts that have none, so your own choices are never replaced. With the switch on, the rules run every 10 minutes while the app is open.</p>';
    if (!c.rules.length) h += '<div class="muted small">No rules yet. Add one below.</div>';
    else {
      h += '<div class="au-rules">';
      c.rules.forEach(function (r) {
        h += '<div class="au-rule' + (r.on ? '' : ' off') + '">' + sw(r.on, 'Use this rule', 'auRuleOn', r.id) + '<div class="au-rule-t">' + ruleText(r) + '</div>' +
          '<button type="button" class="ibtn red" aria-label="Delete rule" title="Delete rule" data-act="auRuleDel" data-arg="' + esc(r.id) + '">' + ic('trash', 15) + '</button></div>';
      });
      h += '</div>';
    }
    h += '</div>';

    h += '<div class="panel pad"><div class="lbl2">New rule</div><div class="au-form">' +
      '<label class="field" for="au-when"><span>When</span><select class="input" id="au-when" data-change="auWhen" data-arg="">' +
      AU.WHEN.map(function (w) { return '<option value="' + w[0] + '"' + (f.when === w[0] ? ' selected' : '') + '>' + esc(w[1]) + '</option>'; }).join('') + '</select></label>' +
      (kind ? '<label class="field" for="au-value"><span>' + (kind === 'days' ? 'Number of days' : 'Text') + '</span><input class="input" id="au-value" type="' + (kind === 'days' ? 'number' : 'text') + '"' + (kind === 'days' ? ' min="1" max="3650"' : ' maxlength="40"') + ' value="' + esc(f.value) + '" data-input="auValue" autocomplete="off"></label>' : '<div></div>') +
      '<label class="field" for="au-then"><span>Then</span><select class="input" id="au-then" data-change="auThen" data-arg=""><option value="tag"' + (f.then === 'tag' ? ' selected' : '') + '>Add the tag</option><option value="group"' + (f.then === 'group' ? ' selected' : '') + '>Set the group</option></select></label>' +
      '<label class="field" for="au-target"><span>' + (f.then === 'tag' ? 'Tag' : 'Group') + '</span><input class="input" id="au-target" value="' + esc(f.target) + '" data-input="auTarget" maxlength="24" autocomplete="off"' + (f.then === 'group' ? ' list="dl-groups"' : '') + '></label></div>' +
      (f.then === 'group' ? DLG.groupDatalist() : '') +
      '<div class="toolbar" style="margin-top:10px;gap:12px"><button type="button" class="btn sm primary" data-act="auRuleAdd">' + ic('plus', 14) + 'Add rule</button>' +
      (f.then === 'tag' ? '<label class="check"><input type="checkbox"' + (f.revert ? ' checked' : '') + ' data-change="auRevert"><span>Remove the tag again when an account stops matching</span></label>' : '') + '</div></div>';

    if (c.rules.length) {
      var plan = AU.planRules();
      h += '<div class="panel"><div class="panel-top">' + ic('eye', 18, '#60a5fa') + '<h2 style="font-size:15px">What the rules would change now</h2></div>';
      if (!plan.length) h += '<div class="empty">Nothing to change.</div>';
      else {
        h += '<div class="au-plan">';
        plan.slice(0, 12).forEach(function (p) {
          h += '<div class="au-planrow"><b class="ell mk" data-i18n="off">' + esc(p.a.name) + '</b><span class="ell" data-i18n="off">' +
            p.add.map(function (t) { return '<span class="tag">+ ' + esc(t) + '</span>'; }).join(' ') + ' ' +
            p.remove.map(function (t) { return '<span class="tag gone">− ' + esc(t) + '</span>'; }).join(' ') + ' ' +
            (p.group ? '<span class="tag">→ ' + esc(p.group) + '</span>' : '') + '</span></div>';
        });
        h += '</div>';
      }
      h += '<div class="panel-foot"><span>' + plan.length + ' accounts would change</span><button type="button" class="btn sm primary" data-act="auRun" data-arg="categorize"' + (plan.length ? '' : ' disabled') + '>Apply now</button></div></div>';
    }
    return h;
  }

  /* ------------------------------------------------------------------ Data check */
  function dataCheck() {
    var list = AU.validate(), c = AU.cfg().validate;
    var h = '<div class="toolbar" style="gap:10px"><b>' + (list.length ? list.length + ' problems found' : 'No problems found') + '</b>' +
      (c.last ? '<span class="muted small">Last scheduled check ' + esc(when(c.last)) + '</span>' : '') + '<div style="flex:1"></div>' +
      '<button type="button" class="btn sm" data-act="auRun" data-arg="validate">' + ic('refresh', 14) + 'Check again</button></div>';
    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:12%">Level</th><th scope="col" style="width:22%">Account</th><th scope="col" style="width:50%">Problem</th><th scope="col" style="width:16%"></th></tr></thead><tbody>';
    list.slice(0, 200).forEach(function (f) {
      var btn = f.fix ? '<button type="button" class="btn xs neutral" data-act="auFix" data-arg="' + esc(f.fix + '|' + f.id) + '">Fix</button>'
        : f.id ? '<button type="button" class="btn xs neutral" data-act="openEdit" data-arg="' + esc(f.id) + '">Open</button>' : '';
      h += '<tr><td><span class="lvl ' + f.level + '">' + LEVEL[f.level] + '</span></td><td>' + (f.name ? '<b class="ell mk" data-i18n="off" style="display:block">' + esc(f.name) + '</b>' : '<span class="muted">-</span>') + '</td>' +
        '<td><div class="ell" title="' + esc(f.text) + '">' + esc(f.text) + '</div></td><td>' + btn + '</td></tr>';
    });
    h += '</tbody></table>' + (list.length ? '' : '<div class="empty">Everything that can be checked on this PC looks fine.</div>') + '</div>';
    return h + '<div class="note" style="margin:0">The check looks at usernames, user IDs, map links, shortcut keys and saved sign-in state. It never opens a saved password or cookie.</div>';
  }

  /* ------------------------------------------------------------------ Reports */
  function reports() {
    var c = AU.cfg().report, ready = ACM.rejoin.webhookReady();
    var h = '<div class="panel au-card">' + head('file', '#60a5fa', 'Scheduled Reports', sw(c.on, 'Scheduled Reports', 'auToggle', 'report')) +
      '<p class="au-desc">A short summary of your accounts, launches, errors, security score and last backup. Passwords and cookies are never included.</p>' +
      row('How often', seg('report.every', [['day', 'Daily'], ['week', 'Weekly']], 'How often')) +
      (c.every === 'week' ? row('Day', '<select class="input au-time" id="au-day" data-change="auDay" data-arg="" aria-label="Day of the week">' +
        DAYS.map(function (d, i) { return '<option value="' + i + '"' + (c.day === i ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select>') : '') +
      row('Time', time('au-report-at', c.at, 'report.at', 'Report time')) +
      check(c.toFile, 'Save a file in Documents', 'report.toFile') +
      check(c.toDiscord, 'Also send to Discord', 'report.toDiscord') +
      (c.toDiscord && !ready ? '<div class="tl-msg">No Discord webhook link is set in Settings, so nothing will be sent.</div>' : '') +
      check(c.names, 'Include account names (most launched and expired sign-ins)', 'report.names') +
      resultLine(c) +
      '<div class="au-foot">' + nextLine('report') + '<button type="button" class="btn sm primary" data-act="auRun" data-arg="report">Create now</button></div></div>';
    h += '<div class="panel"><div class="panel-top">' + ic('log', 18, '#4ade80') + '<h2 style="font-size:15px">Latest report</h2>' +
      (c.text ? '<div style="margin-left:auto;display:flex;gap:8px"><button type="button" class="btn sm" data-act="auReportCopy">Copy</button><button type="button" class="btn sm" data-act="auReportSave">' + ic('download', 14) + 'Save as file</button></div>' : '') + '</div>';
    h += c.text ? '<pre class="au-report" data-i18n="off">' + esc(c.text) + '</pre>' : '<div class="empty">No report yet. Press Create now.</div>';
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ Notifications */
  function inboxRows(list) {
    return list.map(function (n) {
      return '<div class="au-note"><span class="muted">' + esc(when(n.t)) + '</span><div class="au-note-t"><b>' + esc(AU.label(n.ev)) + '</b>' +
        '<span class="ell" title="' + esc(n.text) + '">' + (n.account ? '<span class="mk" data-i18n="off">' + esc(n.account) + '</span> · ' : '') + '<span>' + esc(n.text) + '</span></span></div></div>';
    }).join('');
  }
  function notifications() {
    var c = AU.cfg(), n = c.notify, ready = ACM.rejoin.webhookReady();
    var h = '<div class="cols-2"><div class="panel au-card">' + head('bell', '#fbbf24', 'Notification Settings', sw(n.on, 'Show notifications', 'auFlip', 'notify.on')) +
      '<p class="au-desc">Turning this off stops pop-ups and Discord messages from the rules below. The history still records what happened.</p>' +
      row('Quiet hours', sw(n.quiet, 'Quiet hours', 'auFlip', 'notify.quiet')) +
      (n.quiet ? row('From', time('au-q-from', n.from, 'notify.from', 'Quiet hours start')) + row('To', time('au-q-to', n.to, 'notify.to', 'Quiet hours end')) : '') +
      (AU.quietNow() ? '<div class="tl-msg">Quiet hours are active now, so nothing will pop up.</div>' : '') +
      '<div class="au-foot"><span class="muted small">' + (ready ? 'Discord is set up' : 'No Discord webhook link in Settings') + '</span><button type="button" class="btn sm" data-act="auTest">Send a test</button></div></div>';
    h += '<div class="panel"><div class="panel-top">' + ic('send', 18, '#60a5fa') + '<h2 style="font-size:15px">Notification Rules</h2></div>' +
      '<table class="tbl au-rtable"><thead><tr><th scope="col" style="width:64%">When</th><th scope="col" class="ck" style="width:18%">In the app</th><th scope="col" class="ck" style="width:18%">Discord</th></tr></thead><tbody>';
    AU.EVENTS.forEach(function (e) {
      var r = n.rules[e[0]];
      var app = e[0] === 'update'   // ไม่เด้งเอง: มีป้ายเวอร์ชันกับกระดิ่งอยู่แล้ว
        ? '<span class="muted small" title="The update badge and the bell already show it">Bell only</span>'
        : '<input type="checkbox"' + (r.app ? ' checked' : '') + ' aria-label="In the app: ' + esc(e[1]) + '" data-change="auRuleCh" data-arg="' + e[0] + '|app">';
      h += '<tr><td>' + esc(e[1]) + '</td><td class="ck">' + app + '</td>' +
        '<td class="ck"><input type="checkbox"' + (r.discord ? ' checked' : '') + (ready ? '' : ' disabled') + ' aria-label="Discord: ' + esc(e[1]) + '" data-change="auRuleCh" data-arg="' + e[0] + '|discord"></td></tr>';
    });
    h += '</tbody></table><div class="panel-foot"><span>Rejoin also has its own Discord messages in Settings</span><span></span></div></div></div>';
    h += '<div class="panel"><div class="panel-top">' + ic('activity', 18, '#4ade80') + '<h2 style="font-size:15px">History</h2>' +
      (c.inbox.length ? '<button type="button" class="btn sm danger" style="margin-left:auto" data-act="auInboxClear">Clear history</button>' : '') + '</div>' +
      (c.inbox.length ? '<div class="au-notes">' + inboxRows(c.inbox.slice(0, HIST_LIMIT)) + '</div>' : '<div class="empty">No notifications yet</div>') + '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ หน้า */
  ACM.pages.automation = {
    title: 'Automation',
    sub: 'Let the app do routine work on a schedule, and choose what it tells you about',
    render: function (S) {
      var u = ui(), body;
      if (u.tab === 'rules') body = rules();
      else if (u.tab === 'check') body = dataCheck();
      else if (u.tab === 'reports') body = reports();
      else if (u.tab === 'notify') body = notifications();
      else body = jobs(S);
      return '<div class="stack"><div class="toolbar tl-tabs">' + U.seg(TABS, u.tab, 'auTab', null, 'Automation sections') + '</div>' + body + '</div>';
    }
  };

  /* ------------------------------------------------------------------ หน้าต่างรายการแจ้งเตือน (ปุ่มกระดิ่ง) */
  DLG.PRIMARY.inbox = 'closeDlg';
  DLG.types.inbox = function (d) {
    var c = AU.cfg();
    var body = '<div class="modal-body scroll">' + (c.inbox.length ? '<div class="au-notes">' + inboxRows(c.inbox.slice(0, 30)) + '</div>' : '<div class="empty" style="border:0">No notifications yet</div>') + '</div>';
    var footer = (c.inbox.length ? '<button type="button" class="btn danger" data-act="auInboxClear">Clear history</button>' : '') +
      '<button type="button" class="btn" data-act="auSettings">Notification settings</button><button type="button" class="btn primary" data-act="closeDlg">Close</button>';
    return DLG.modal('Notifications', body, footer, false);
  };

  /* ------------------------------------------------------------------ actions */
  function set(path, v) {
    var p = path.split('.'), c = AU.cfg();
    c[p[0]][p[1]] = v;
    ACM.save(); ACM.render();
  }
  A.notify = function () {
    AU.cfg().seenAt = Date.now();
    ACM.save();
    DLG.open('inbox', {}, null);
  };
  A.auTab = function (t) { ui().tab = t; ACM._resetScroll = true; ACM.render(); };
  A.auToggle = function (name) { AU.setOn(name, !AU.cfg()[name].on); ACM.render(); };
  A.auFlip = function (path) { var p = path.split('.'); set(path, !AU.cfg()[p[0]][p[1]]); };
  A.auSet = function (arg) {
    var i = arg.indexOf('|'), path = arg.slice(0, i), v = arg.slice(i + 1), p = path.split('.');
    set(path, typeof AU.cfg()[p[0]][p[1]] === 'number' ? Number(v) : v);
  };
  A.auStep = function (arg) {
    var x = arg.split('|'), p = x[0].split('.'), cur = Number(AU.cfg()[p[0]][p[1]]) || 0;
    set(x[0], Math.max(Number(x[2]), Math.min(Number(x[3]), cur + Number(x[1]))));
  };
  ACM.changes.auTime = function (path, el) {
    if (!AU.validTime(el.value)) return ACM.render();   // ช่องว่าง/เวลาไม่ครบ: คืนค่าเดิม
    if (path === 'backupAt') return ACM.set('backupAt', el.value);
    set(path, el.value);
  };
  ACM.changes.auCheck = function (path, el) { set(path, el.checked); };
  ACM.changes.auDay = function (_, el) { set('report.day', Number(el.value)); };
  A.auBackupMode = function (v) { ACM.set('backupDaily', v === '1'); };
  A.auRun = function (name) {
    var ran = AU.run(name, true);
    if (!ran) return;
    var c = AU.cfg()[name];
    if (c.result) ACM.toast(c.result);
  };
  A.auOpenQueue = function () { T.ui().tab = 'import'; A.nav('tools'); };

  // กฎ
  ACM.changes.auWhen = function (_, el) { var f = ui().form; f.when = el.value; f.value = AU.kindOf(el.value) === 'days' ? '30' : ''; ACM.render(); };
  ACM.changes.auThen = function (_, el) { var f = ui().form; f.then = el.value; ACM.render(); };
  ACM.changes.auRevert = function (_, el) { ui().form.revert = el.checked; };
  ACM.inputs.auValue = function (v) { ui().form.value = v; };
  ACM.inputs.auTarget = function (v) { ui().form.target = v; };
  A.auRuleAdd = function () {
    var f = ui().form, kind = AU.kindOf(f.when);
    if (kind === 'text' && !f.value.trim()) return ACM.toast('Type the text the rule should look for');
    if (kind === 'days' && !(Number(f.value) >= 1)) return ACM.toast('Enter a number of days (1 or more)');
    if (!f.target.trim()) return ACM.toast(f.then === 'tag' ? 'Type the tag to add' : 'Type the group name');
    if (AU.cfg().categorize.rules.length >= AU.RULES_MAX) return ACM.toast('The maximum is ' + AU.RULES_MAX + ' rules');
    if (!AU.addRule({ when: f.when, value: f.value, then: f.then, target: f.target, revert: f.revert })) return ACM.toast('This rule is not complete');
    f.value = kind === 'days' ? f.value : ''; f.target = '';
    ACM.toast('Rule added');
  };
  A.auRuleOn = function (id) {
    var r = AU.cfg().categorize.rules.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    r.on = !r.on; ACM.save(); ACM.render();
  };
  A.auRuleDel = function (id) {
    var c = AU.cfg().categorize;
    c.rules = c.rules.filter(function (x) { return x.id !== id; });
    ACM.save(); ACM.render();
  };

  // ตรวจข้อมูล
  A.auFix = function (arg) {
    var i = arg.indexOf('|');
    if (AU.fix(arg.slice(0, i), arg.slice(i + 1))) ACM.toast('Fixed');
    else ACM.render();
  };

  // รายงาน
  A.auReportCopy = function () {
    ACM.copyText(AU.cfg().report.text).then(function () { ACM.toast('Report copied'); }, function () { ACM.toast('Could not copy the report'); });
  };
  A.auReportSave = function () {
    AU.saveReport(AU.cfg().report.text).then(function (path) { ACM.toast('Report saved: ' + path); }, function (e) { ACM.toast('Could not save the report: ' + ACM.errText(e)); });
  };

  // การแจ้งเตือน
  ACM.changes.auRuleCh = function (arg, el) {
    var x = arg.split('|'), r = AU.cfg().notify.rules[x[0]];
    if (!r) return;
    r[x[1]] = el.checked; ACM.save();
  };
  A.auTest = function () {
    var n = AU.cfg().notify;
    if (!n.on) return ACM.toast('Notifications are turned off');
    if (AU.quietNow()) return ACM.toast('Quiet hours are active now, so nothing will pop up.');
    if (ACM.rejoin.webhookReady()) ACM.rejoin.notify('info', ACM.i18n.t('Test notification'), ACM.i18n.t('Notifications from Skibidi Super X Account Manager work.'));
    ACM.toast('This is a test notification');
  };
  A.auInboxClear = function () {
    AU.cfg().inbox = []; ACM.save(); ACM.render();
  };
  A.auSettings = function () { ACM.S.ui.dlg = null; ui().tab = 'notify'; A.nav('automation'); };
})();
