/* หน้า Security (วันที่ 10) — ภาพรวมความปลอดภัย, ตารางตรวจบัญชี, โน้ตเหตุน่าสงสัย, ประวัติ, ความเป็นส่วนตัวและสิทธิ์ที่โปรแกรมใช้
   ข้อความในหน้านี้บอกตรงๆ ว่าอะไร "ตรวจจริง" อะไร "ผู้ใช้ติ๊กเอง" (คะแนนคำนวณในเครื่องจากข้อมูลที่โปรแกรมรู้เท่านั้น) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, X = ACM.security, DLG = ACM.dialogs;
  var ROW_LIMIT = 300, AUDIT_LIMIT = 300, HIST_LIMIT = 200;
  var TABS = [['overview', 'Overview'], ['accounts', 'Accounts'], ['notes', 'Notes'], ['activity', 'Activity'], ['safety', 'Privacy and permissions']];
  var LEVEL = { high: 'High', med: 'Medium', low: 'Low' };
  var GO_LABEL = { tab: 'Review', nav: 'Open Settings', 'act:doBackup': 'Back up now', 'act:secCheckPw': 'Check again' };

  function goLabel(go) { return GO_LABEL[go] || GO_LABEL[String(go).split(':')[0]] || 'Open'; }
  function panel(icon, color, title, body) {
    return '<div class="set-panel"><h2>' + ic(icon, 20, color) + esc(title) + '</h2>' + body + '</div>';
  }
  function ui() { return X.ui(); }

  /* ------------------------------------------------------------------ Overview */
  function hero(s) {
    var c = s.counts;
    return '<div class="panel pad sec-hero ' + s.key + '"><div class="sec-score" role="img" aria-label="Security score ' + s.score + ' out of 100"><b>' + s.score + '</b><span>/ 100</span></div>' +
      '<div class="sec-hero-t"><h2>' + esc(s.band) + '</h2>' +
      '<p>This score is worked out on this PC from the checks below. It cannot see the real security of your Roblox accounts, so tick the things you have done on Roblox and keep your notes up to date.</p>' +
      '<div class="sec-counts"><span class="sec-cnt high">High <em>' + c.high + '</em></span><span class="sec-cnt med">Medium <em>' + c.med + '</em></span><span class="sec-cnt low">Low <em>' + c.low + '</em></span></div></div></div>';
  }
  function issuesPanel(s) {
    var h = '<div class="panel"><div class="panel-top">' + ic('activity', 20, '#f87171') + '<h2 style="font-size:16px">Things to look at</h2></div>';
    if (!s.issues.length) return h + '<div class="empty sec-clear">' + ic('check', 18, 'var(--green)') + ' Nothing needs attention right now</div></div>';
    s.issues.forEach(function (i) {
      h += '<div class="sec-issue"><span class="lvl ' + i.level + '">' + LEVEL[i.level] + '</span><div class="ell" title="' + esc(i.title) + '">' + esc(i.title) + '</div>' +
        (i.count !== '' ? '<b class="cnt">' + esc(String(i.count)) + '</b>' : '<span></span>') +
        '<button type="button" class="btn xs neutral" data-act="secGo" data-arg="' + esc(i.go) + '">' + esc(goLabel(i.go)) + '</button></div>';
    });
    return h + '</div>';
  }
  function pwPanel(S) {
    var u = ui(), r = u.reuse, accs = D.list().filter(function (a) { return a.secret.pw; });
    var h = '<div class="panel pad"><div class="panel-head" style="margin-bottom:8px">' + ic('key', 20, '#fbbf24') + '<h2 style="font-size:15px">Password check</h2></div>' +
      '<p class="muted" style="margin:0 0 10px;font-size:12px;line-height:1.5">Looks for passwords that two accounts share and for passwords that are easy to guess. It runs on this PC: each password is opened for a moment in memory, compared, and thrown away. Nothing is saved or sent.</p>' +
      '<button type="button" class="btn sm primary"' + (u.reuseBusy || !accs.length ? ' disabled' : '') + ' data-act="secCheckPw">' + ic('shield', 15) + (u.reuseBusy ? 'Checking…' : 'Check passwords') + '</button>' +
      (!accs.length ? ' <span class="muted small">No saved passwords yet</span>' : '');
    if (r) {
      h += '<div class="sec-res"><div class="muted small">Checked ' + r.checked + ' of ' + accs.length + ' saved passwords · ' + esc(D.ago(r.at)) + (r.failed ? ' · ' + r.failed + ' could not be opened' : '') + '</div>';
      if (!r.groups.length && !r.weak.length) h += '<div class="sec-ok">' + ic('check', 16, 'var(--green)') + ' No shared or weak passwords found</div>';
      r.groups.forEach(function (g) { h += '<div class="sec-line bad"><b>Shared password</b><span class="ell mk" title="' + esc(g.join(', ')) + '">' + esc(g.join(', ')) + '</span></div>'; });
      r.weak.forEach(function (w) { h += '<div class="sec-line warn"><b class="mk">' + esc(w.name) + '</b><span>' + esc(w.why) + '</span></div>'; });
      h += '</div>';
    }
    var old = D.list().filter(function (a) { var g = X.pwAge(a); return g !== -1 && g !== null && g > X.pwLimit(a); });
    if (old.length) {
      h += '<div class="sec-res"><div class="muted small">Older than your limit</div>';
      old.slice(0, 6).forEach(function (a) { h += '<div class="sec-line warn"><b class="mk">' + esc(a.name) + '</b><span>' + esc(D.ago(a.pwChangedAt).replace(' ago', '')) + ' old · limit ' + X.pwLimit(a) + ' days</span></div>'; });
      if (old.length > 6) h += '<div class="muted small">and ' + (old.length - 6) + ' more</div>';
      h += '</div>';
    }
    return h + '</div>';
  }
  function reminders(S) {
    var s = S.store.settings;
    return panel('bell', '#60a5fa', 'Reminders and notifications',
      U.row('Password age limit', 'Warn when a saved password is older than this. One account can have its own limit in its Details', U.stepper('secPwDays', 30, 365, 'days', 'password age limit', 30)) +
      U.row('Backup reminder', 'Warn when the last backup is older than this', U.stepper('secBackupDays', 1, 90, 'days', 'backup reminder')) +
      U.row('Security notifications', 'Show a message when something high-priority needs attention. At most once a day', U.sw('secNotify', 'Security notifications')) +
      U.row('Also send to Discord', 'Sends only the number of items, never account names. Uses the webhook link from Settings', U.sw('secWebhook', 'Also send to Discord')) +
      U.row('Show it now', 'Try the notification with the current status', '<button type="button" class="btn sm" data-act="secNotifyNow">' + ic('bell', 15) + 'Notify now</button>'));
  }
  function overview(S) {
    var s = X.status();
    return hero(s) + issuesPanel(s) + '<div class="cols-2">' + pwPanel(S) + reminders(S) + '</div>';
  }

  /* ------------------------------------------------------------------ Accounts */
  function sessionCell(a) {
    var ss = a.sec.session;
    if (!a.secret.cookie) return '<span class="muted">No cookie saved</span>';
    var cls = 'Offline', txt = 'Not checked';
    if (ss) {
      if (ss.state === 'ok') { cls = 'Saved'; txt = 'Works'; }
      else if (ss.state === 'expired') { cls = 'Expired'; txt = 'Expired'; }
      else if (ss.state === 'mismatch') { cls = 'Bad'; txt = 'Wrong account'; }
      else { cls = 'Bad'; txt = 'Could not check'; }
    } else if (a.expired) { cls = 'Expired'; txt = 'Expired'; }
    return '<span class="pill ' + cls + '" title="' + esc(ss && ss.msg ? ss.msg : '') + '"><i></i>' + esc(txt) + '</span>' + (ss ? ' <small class="muted">' + esc(D.ago(ss.at)) + '</small>' : '');
  }
  function pwCell(a) {
    var age = X.pwAge(a);
    if (age === -1) return '<span class="muted">—</span>';
    if (age === null) return '<span class="sec-warn">Unknown</span>';
    var over = age > X.pwLimit(a);
    return '<span class="' + (over ? 'sec-warn' : '') + '" title="' + esc(D.isoDate(a.pwChangedAt)) + '">' + esc(age === 0 ? 'Today' : age + 'd old') + '</span>';
  }
  function tick(a, key, label) {
    return '<input type="checkbox"' + (a.sec[key] ? ' checked' : '') + ' aria-label="' + esc(label + ' · ' + a.name) + '" data-change="secTick" data-arg="' + esc(a.id + '|' + key) + '">';
  }
  function progress() {
    var r = ui().review;
    if (!r) return '';
    var pct = r.total ? Math.round(r.done / r.total * 100) : 0;
    var h = '<div class="panel pad sec-prog" role="status"><div style="display:flex;align-items:center;gap:12px">' + (r.running ? '<i class="spin"></i>' : ic('check', 18, 'var(--green)')) +
      '<div style="flex:1;min-width:0"><b>' + (r.running ? 'Reviewing saved sign-ins…' : r.stopped && r.stopped !== 'cancel' ? 'Review stopped' : r.stopped === 'cancel' ? 'Review cancelled' : 'Review finished') + '</b>' +
      '<div class="muted small">' + r.done + ' of ' + r.total + ' checked · ' + r.ok + ' working · ' + r.expired + ' expired · ' + r.other + ' other' + (r.skipped ? ' · ' + r.skipped + ' skipped' : '') +
      (r.current ? '<span> · </span><span class="mk">' + esc(r.current) + '</span>' : '') + '</div>' +
      (r.stopped && r.stopped !== 'cancel' ? '<div class="sec-warn small">' + esc(r.stopped) + '</div>' : '') + '</div>' +
      (r.running ? '<button type="button" class="btn sm" data-act="secReviewCancel">' + (r.cancel ? 'Stopping…' : 'Cancel') + '</button>' : '') + '</div>' +
      '<div class="sec-bar"><i style="width:' + pct + '%"></i></div></div>';
    return h;
  }
  function accountsTab(S) {
    var accs = D.list(), u = ui(), running = !!(u.review && u.review.running);
    if (!accs.length) return '<div class="panel welcome">' + ic('shield', 34, 'var(--muted)') + '<h2>No accounts yet</h2><p>Add an account on the Accounts page, then come back here to check it.</p></div>';
    var withCk = accs.filter(function (a) { return a.secret.cookie && !a.noFetch; }).length;
    var h = '<div class="toolbar"><button type="button" class="btn primary sm"' + (running || !withCk ? ' disabled' : '') + ' data-act="secReview">' + ic('refresh', 15) + 'Review sessions</button>' +
      '<span class="muted small" style="flex:1;min-width:200px">Checks that each saved sign-in still works, one account at a time, about one request every 1.5 seconds. Nothing is changed on Roblox.</span></div>' + progress();
    h += '<div class="panel"><table class="tbl"><thead><tr>' +
      '<th scope="col" style="width:22%">Account</th><th scope="col" style="width:8%">2-step</th><th scope="col" style="width:8%">Email</th><th scope="col" style="width:8%">Phone</th>' +
      '<th scope="col" style="width:14%">Password age</th><th scope="col" style="width:22%">Saved sign-in</th><th scope="col" style="width:8%">Notes</th><th scope="col" style="width:96px">Action</th></tr></thead><tbody>';
    accs.slice(0, ROW_LIMIT).forEach(function (a) {
      var open = a.sec.notes.filter(function (n) { return !n.done; }).length;
      h += '<tr><td><div class="cell-user">' + U.avatar(a, true) + '<b class="ell mk" style="min-width:0">' + esc(a.name) + '</b></div></td>' +
        '<td class="ck">' + tick(a, 'twoStep', '2-step verification') + '</td><td class="ck">' + tick(a, 'email', 'Email verified') + '</td><td class="ck">' + tick(a, 'phone', 'Phone verified') + '</td>' +
        '<td>' + pwCell(a) + '</td><td>' + sessionCell(a) + '</td>' +
        '<td>' + (open ? '<span class="tag bad" title="Notes not resolved">' + open + '</span>' : '<span class="muted">—</span>') + '</td>' +
        '<td><div style="display:flex;gap:2px"><button type="button" class="ibtn" aria-label="Review the saved sign-in of ' + esc(a.name) + '" title="Review sign-in"' + (running || !a.secret.cookie || a.noFetch ? ' disabled' : '') + ' data-act="secReview" data-arg="' + esc(a.id) + '">' + ic('refresh', 16) + '</button>' +
        '<button type="button" class="ibtn" aria-label="Security details of ' + esc(a.name) + '" title="Details" data-act="secOpen" data-arg="' + esc(a.id) + '">' + ic('shield', 16) + '</button></div></td></tr>';
    });
    h += '</tbody></table><div class="panel-foot"><span>Showing ' + Math.min(accs.length, ROW_LIMIT) + ' of ' + accs.length + ' accounts</span>' +
      '<span>2-step, email and phone are ticked by you. This app does not read them from Roblox</span></div></div>';
    return h;
  }

  /* ------------------------------------------------------------------ Notes */
  function notesTab(S) {
    var accs = D.list(), u = ui();
    if (!accs.length) return '<div class="panel welcome">' + ic('file', 34, 'var(--muted)') + '<h2>No accounts yet</h2><p>Notes belong to an account. Add one first.</p></div>';
    var opts = [['', 'Choose an account…']].concat(accs.map(function (a) { return [a.id, a.name]; }));
    var h = '<div class="panel pad"><div class="panel-head" style="margin-bottom:6px">' + ic('log', 20, '#f87171') + '<h2 style="font-size:15px">Suspicious activity notes</h2></div>' +
      '<p class="muted" style="margin:0 0 10px;font-size:12px;line-height:1.5">Write down anything odd you noticed, like a login email you did not expect or a purchase you did not make. Tick a note when you have dealt with it. Notes stay on this PC and are not sent anywhere.</p>' +
      '<div class="dv-row">' + U.field('secnoteacc', 'Account', U.select('in-secnoteacc', u.noteAcc || '', opts, 'secNoteAcc', 'Account for the note')) +
      '<label class="field" style="flex:2 1 260px;max-width:none"><span>What did you notice?</span><input class="input" id="in-secnote" type="text" maxlength="' + D.SEC_NOTE_LEN + '" value="' + esc(u.noteText || '') + '" data-input="secNoteText" autocomplete="off" placeholder="e.g. Email change request I did not make"></label>' +
      '<button type="button" class="btn primary" data-act="secNoteAdd">' + ic('plus', 15) + 'Add note</button></div></div>';
    var rows = [];
    accs.forEach(function (a) { a.sec.notes.forEach(function (n) { rows.push({ a: a, n: n }); }); });
    rows.sort(function (x, y) { return (x.n.done - y.n.done) || (y.n.t - x.n.t); });
    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:7%">Done</th><th scope="col" style="width:18%">Account</th><th scope="col" style="width:55%">Note</th><th scope="col" style="width:12%">Added</th><th scope="col" style="width:8%"></th></tr></thead><tbody>';
    rows.slice(0, ROW_LIMIT).forEach(function (r) {
      var key = r.a.id + '|' + r.n.t;
      h += '<tr' + (r.n.done ? ' class="sec-done"' : '') + '><td class="ck"><input type="checkbox"' + (r.n.done ? ' checked' : '') + ' aria-label="Resolved" data-change="secNoteDone" data-arg="' + esc(key) + '"></td>' +
        '<td><b class="ell mk" style="display:block">' + esc(r.a.name) + '</b></td><td><div class="ell" title="' + esc(r.n.text) + '">' + esc(r.n.text) + '</div></td>' +
        '<td style="color:var(--nav-text)">' + esc(r.n.t ? D.clock(r.n.t) : '—') + '</td>' +
        '<td><button type="button" class="ibtn" aria-label="Delete note" data-act="secNoteDel" data-arg="' + esc(key) + '">' + ic('trash', 16) + '</button></td></tr>';
    });
    h += '</tbody></table>' + (rows.length ? '' : '<div class="empty">No notes yet</div>') + '</div>';

    // โน้ตกู้บัญชี: บอกแค่ว่าบัญชีไหนมี (เนื้อหาเปิดดูได้ในหน้ารายละเอียดของบัญชีเท่านั้น)
    var rec = accs.filter(function (a) { return a.secret.recovery; });
    h += '<div class="panel pad"><div class="panel-head" style="margin-bottom:6px">' + ic('lock', 20, '#60a5fa') + '<h2 style="font-size:15px">Account recovery notes</h2></div>' +
      '<p class="muted" style="margin:0 0 8px;font-size:12px;line-height:1.5">Keep things like the email you used or a hint for a recovery code. Do not type the password itself. They are saved encrypted with Windows DPAPI, hidden until you press Show, and open from the account details.</p>';
    if (rec.length) {
      h += '<div class="sec-tags">' + rec.map(function (a) { return '<button type="button" class="chip sm" data-act="secOpen" data-arg="' + esc(a.id) + '">' + ic('lock', 13) + ' <span class="mk">' + esc(a.name) + '</span></button>'; }).join('') + '</div>';
    } else h += '<div class="muted small">No recovery notes saved yet. Open an account\'s details on the Accounts tab to add one.</div>';
    return h + '</div>';
  }

  /* ------------------------------------------------------------------ Activity: audit log / login history */
  function activityTab(S) {
    var u = ui(), h = '<div class="toolbar">' + U.seg([['audit', 'Security log'], ['logins', 'Sign-in history']], u.act, 'secActTab', null, 'Activity view') + '</div>';
    if (u.act === 'logins') {
      var accs = D.list();
      var rows = X.loginHistory(u.lacc, u.lkind);
      h += '<div class="note" style="margin:0">This is what this app knows: launches, rejoins, sign-ins through the Roblox window and saved sign-in checks. It is not the login history of Roblox itself. For that, open Roblox Settings → Security on roblox.com.</div>' +
        '<div class="toolbar" style="gap:10px">' + U.select('sel-lacc', u.lacc || '', [['', 'All accounts']].concat(accs.map(function (a) { return [a.name, a.name]; })), 'secLAcc', 'Filter by account') +
        U.select('sel-lkind', u.lkind || '', [['', 'All events']].concat(X.KINDS.map(function (k) { return [k, k]; })), 'secLKind', 'Filter by event') + '</div>';
      h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:12%">Time</th><th scope="col" style="width:15%">Event</th><th scope="col" style="width:20%">Account</th><th scope="col" style="width:53%">Detail</th></tr></thead><tbody>';
      rows.slice(0, HIST_LIMIT).forEach(function (l) {
        h += '<tr><td style="color:var(--nav-text)">' + esc(D.clock(l.t)) + '</td><td><span class="pill t-' + esc(l.type) + '">' + esc(X.kindOf(l)) + '</span></td>' +
          '<td><b class="ell mk" style="display:block;font-weight:600">' + esc(l.account || '—') + '</b></td><td><div class="ell" style="color:var(--text-2)" title="' + esc(l.text) + '">' + esc(l.text) + '</div></td></tr>';
      });
      h += '</tbody></table>' + (rows.length ? '' : '<div class="empty">Nothing recorded yet</div>') +
        '<div class="panel-foot"><span>Showing ' + Math.min(rows.length, HIST_LIMIT) + ' of ' + rows.length + ' entries</span><span>Taken from the Activity Logs</span></div></div>';
      return h;
    }
    var audit = X.audit(u.q), all = S.store.security.audit;
    h += '<div class="toolbar" style="gap:10px"><div style="flex:none;width:250px;display:flex">' + U.search('q-sec', u.q || '', 'Search the security log…', 'secQ') + '</div><div style="flex:1"></div>' +
      '<button type="button" class="btn sm" data-act="secExport">' + ic('download', 15) + 'Export .csv</button>' +
      '<button type="button" class="btn sm danger" data-act="secAuditClear">' + ic('trash', 15) + 'Clear</button></div>';
    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:13%">Time</th><th scope="col" style="width:20%">Account</th><th scope="col" style="width:67%">What happened</th></tr></thead><tbody>';
    audit.slice(0, AUDIT_LIMIT).forEach(function (l) {
      h += '<tr><td style="color:var(--nav-text)">' + esc(D.clock(l.t)) + '</td><td><b class="ell mk" style="display:block;font-weight:600">' + esc(l.account || '—') + '</b></td>' +
        '<td><div class="ell" style="color:var(--text-2)" title="' + esc(l.text) + '">' + esc(l.text) + '</div></td></tr>';
    });
    h += '</tbody></table>' + (audit.length ? '' : '<div class="empty">' + (all.length ? 'No entries match this search.' : 'Nothing recorded yet. Turning Program lock on or off, showing a password, changing credentials and reviewing sessions appear here.') + '</div>') +
      '<div class="panel-foot"><span>Showing ' + Math.min(audit.length, AUDIT_LIMIT) + ' of ' + all.length + ' entries</span><span>The latest 500 entries are kept. Passwords and cookies are never written here</span></div></div>';
    return h;
  }

  /* ------------------------------------------------------------------ Privacy and permissions */
  function permRow(icon, title, desc, control) {
    return '<div class="set-row"><div class="l"><b>' + ic(icon, 15, 'var(--muted)') + ' ' + esc(title) + '</b><p>' + esc(desc) + '</p></div>' + control + '</div>';
  }
  function pill(on, yes, no) { return '<span class="pill ' + (on ? 'Saved' : 'Offline') + '"><i></i>' + esc(on ? yes : no) + '</span>'; }
  function settingsBtn() { return '<button type="button" class="btn sm" data-act="nav" data-arg="settings">Settings</button>'; }
  function safetyTab(S) {
    var s = S.store.settings, L = ACM.lock;
    var mask = panel('eye', '#fbbf24', 'Sensitive data masking',
      '<div class="note" style="margin:0 0 4px">Cookies are never shown, anywhere. Saved passwords stay hidden until you press the eye button, then hide again by themselves. Neither is ever written to the logs, Diagnostics reports, webhook messages or normal exports.</div>' +
      U.row('Hide shown passwords after', 'How long a password stays on screen after you show it', U.stepper('secMaskSecs', 3, 60, 's', 'seconds before hiding', 1)) +
      U.row('Hide when this window loses focus', 'Hides shown passwords and recovery notes when you switch to another window, or the app is minimised', U.sw('secMaskBlur', 'Hide when this window loses focus')) +
      U.row('Blur account names', 'Blurs usernames in the account lists and headers so they are hard to read over your shoulder or in a screenshot. Log text and dialogs are not blurred. Hover a name to read it', U.sw('secMaskNames', 'Blur account names')) +
      U.row('Hide everything now', 'Hides any password or recovery note that is shown', '<button type="button" class="btn sm" data-act="secHideNow">' + ic('eye', 15) + 'Hide now</button>'));

    var perms = panel('shield', '#4ade80', 'Permission checklist',
      '<div class="note" style="margin:0 0 4px">What this app can do on your PC and on the network right now. Switch off what you do not need.</div>' +
      permRow('lock', 'Encrypted passwords and cookies', ACM.isTauri ? 'Encrypted with Windows DPAPI. Only this Windows user on this PC can read them' : 'Browser preview only: nothing is really encrypted here', pill(ACM.isTauri, 'Always on', 'Preview: off')) +
      permRow('lock', 'Program lock', 'Asks for a PIN when the app opens or after idle time. It keeps people out of the app but does not encrypt your data', L.enabled() ? pill(true, 'On', '') : pill(false, '', 'Off') + ' ' + settingsBtn()) +
      permRow('globe', 'Roblox public data', 'Asks Roblox for public information (profile, picture, counts) for accounts you saved, at most the per-minute limit from Settings', U.sw('robloxData', 'Roblox public data')) +
      permRow('key', 'Use the saved login for some Roblox data', 'Sends the saved cookie to Roblox with some requests. Off by default. Only for the account it belongs to', U.sw('robloxUseLogin', 'Use the saved login for some Roblox data')) +
      permRow('send', 'Discord webhook', s.webhookUrl ? 'A link is saved. It is stored as plain text in data.json. Messages never contain passwords or cookies' : 'No link saved, so nothing is sent to Discord', s.webhookUrl ? pill(true, 'Set', '') + ' ' + settingsBtn() : pill(false, '', 'Not set') + ' ' + settingsBtn()) +
      permRow('db', 'Automatic backup', 'Saves copies of your accounts into Documents\\Skibidi Super X Account Manager\\Backups', U.sw('autoBackup', 'Automatic backup')) +
      permRow('download', 'Automatic update check', 'Asks GitHub for new versions. Installing always waits for you to press the button', U.sw('autoUpdate', 'Automatic update check')) +
      permRow('window', 'Multi-Instance', 'Lets more than one Roblox window run at the same time', pill(!!s.multiInstance, 'On', 'Off') + ' ' + settingsBtn()) +
      permRow('home', 'Start with Windows and tray', 'Starts with Windows and keeps running in the tray so Rejoin and backups continue', pill(!!(s.startup || s.tray), s.startup && s.tray ? 'Startup and tray' : s.startup ? 'Startup' : 'Tray', 'Off') + ' ' + settingsBtn()) +
      permRow('chip', 'Control of Roblox windows', 'Focus, close or arrange Roblox windows only when you press a button for it. The app never touches other programs', '<span class="pill Saved"><i></i>On request</span>') +
      permRow('globe', 'Network access', 'This app talks only to Roblox (public data and login checks), GitHub (updates) and Discord (webhook). No other servers, no analytics', '<span class="pill Saved"><i></i>Limited</span>'));
    return '<div class="stack">' + mask + perms + '</div>';
  }

  /* ------------------------------------------------------------------ หน้า */
  ACM.pages.security = {
    title: 'Security',
    sub: 'Check your saved accounts, keep your own notes, and see what this app can do',
    badge: function () {
      var s = X.status();
      return '<span class="sec-badge ' + s.key + '">' + ic('shield', 14) + esc(s.band) + ' · ' + s.score + '</span>';
    },
    render: function (S) {
      var u = ui(), body;
      if (u.tab === 'accounts') body = accountsTab(S);
      else if (u.tab === 'notes') body = notesTab(S);
      else if (u.tab === 'activity') body = activityTab(S);
      else if (u.tab === 'safety') body = safetyTab(S);
      else body = overview(S);
      return '<div class="stack"><div class="toolbar">' + U.seg(TABS, u.tab, 'secTab', null, 'Security sections') + '</div>' + body + '</div>';
    }
  };

  /* ------------------------------------------------------------------ หน้าต่างรายละเอียดความปลอดภัยของบัญชี */
  DLG.PRIMARY.secAcc = 'secEnter';
  DLG.types.secAcc = function (d) {
    var a = D.byId(d.id);
    if (!a) { ACM.S.ui.dlg = null; return ''; }
    var f = d.form, rec = d.rec, hasRec = rec.has, locked = hasRec && !rec.loaded;
    var pwOpts = [['', 'Use the default (' + (Number(ACM.S.store.settings.secPwDays) || 90) + ' days)']].concat([30, 60, 90, 180, 365].map(function (n) { return [String(n), n + ' days']; }));
    var pwSel = '<select class="input" id="f-pwDays" data-change="form" data-arg="pwDays" aria-label="Password age limit for this account">' +
      pwOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(f.pwDays) === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    var age = X.pwAge(a);

    var h = '<div class="modal-body scroll">' +
      '<div class="lbl sec-lbl">Checklist <span class="muted">you tick these yourself</span></div>' +
      '<div class="sec-checks">' + U.check('twoStep', f.twoStep, '2-step verification is on for this account') + U.check('email', f.email, 'The account has a verified email') + U.check('phone', f.phone, 'The account has a verified phone number') + '</div>' +
      '<p class="muted small" style="margin:6px 0 0">This app does not read these from Roblox. Tick them after you have checked on roblox.com.</p>' +

      '<div class="lbl sec-lbl">Password</div><div class="grid2">' +
      U.field('pwDays', 'Warn when older than', pwSel) +
      '<div class="field"><span>Last changed</span><div style="display:flex;align-items:center;gap:8px;min-height:36px"><b>' + esc(a.pwChangedAt ? D.isoDate(a.pwChangedAt) + (age !== null && age >= 0 ? ' · ' + (age === 0 ? 'today' : age + 'd ago') : '') : 'Not recorded') + '</b>' +
      '<button type="button" class="btn xs neutral" data-act="secMarkPw">Mark as changed today</button></div></div></div>' +

      '<div class="lbl sec-lbl">Suspicious activity notes</div>' +
      '<div style="display:flex;gap:8px">' + U.text('newNote', f.newNote, { max: D.SEC_NOTE_LEN, ph: 'What did you notice?' }) + '<button type="button" class="btn sm" data-act="secDraftAdd">' + ic('plus', 15) + 'Add</button></div>';
    if (d.notes.length) {
      h += '<div class="sec-notes">';
      d.notes.forEach(function (n, i) {
        h += '<div class="sec-note' + (n.done ? ' done' : '') + '"><input type="checkbox"' + (n.done ? ' checked' : '') + ' aria-label="Resolved" data-change="secDraftDone" data-arg="' + i + '"><span class="ell" title="' + esc(n.text) + '">' + esc(n.text) + '</span>' +
          '<small class="muted">' + esc(n.t ? D.clock(n.t) : '') + '</small><button type="button" class="ibtn" aria-label="Delete note" data-act="secDraftDel" data-arg="' + i + '">' + ic('trash', 15) + '</button></div>';
      });
      h += '</div>';
    }

    h += '<div class="lbl sec-lbl">Account recovery note <span class="muted">saved encrypted</span></div>' +
      '<textarea class="input' + (rec.shown || locked ? '' : ' masked') + '" id="f-recovery" rows="4" maxlength="' + D.SEC_RECOVERY_LEN + '" data-input="form" data-arg="recovery" autocomplete="off" spellcheck="false"' +
      (locked ? ' disabled placeholder="Saved and hidden. Press Show to open it"' : ' placeholder="e.g. Recovery email: …  Hint for the backup code: …"') + '>' + (locked ? '' : esc(f.recovery)) + '</textarea>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><button type="button" class="btn xs neutral"' + (rec.busy ? ' disabled' : '') + ' data-act="secRecShow">' + ic('eye', 14) + (rec.busy ? 'Opening…' : locked ? 'Show' : rec.shown ? 'Hide' : 'Show') + '</button>' +
      '<span class="muted small">Do not type the password here. Hides again by itself after a few seconds</span></div>' +
      DLG.errBox(d) + '</div>';
    var foot = DLG.cancelBtn(d) + DLG.primaryBtn(d, 'secSave', 'check', 'Save');
    return DLG.modal('Security · ' + a.name, h, foot, true);
  };
})();
