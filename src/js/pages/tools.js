/* หน้า Multi Account Tools (วันที่ 11) — ภาพรวมหลายบัญชี, กิจกรรม, เลือกเป็นกลุ่ม+แท็ก, โน้ต, เปรียบเทียบ, คิวนำเข้า, คิวรีเฟรช, สถิติ
   ตัวทำงานอยู่ใน js/multitools.js (ACM.tools) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, T = ACM.tools, R = ACM.rbx, DLG = ACM.dialogs;
  var CARD_LIMIT = 200, ROW_LIMIT = 300, NOTE_ROWS = 100, QUEUE_ROWS = 300;
  var TABS = [['dashboard', 'Overview'], ['activity', 'Activity'], ['select', 'Select and tag'], ['notes', 'Notes'], ['compare', 'Compare'], ['import', 'Import queue'], ['refresh', 'Refresh queue'], ['stats', 'Statistics']];
  var STATUSES = ['Running', 'Launching', 'Offline', 'Saved', 'Expired'];
  var ORDER = { Running: 0, Launching: 1, Expired: 2, Offline: 3, Saved: 4 };

  function byName(a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); }
  // ชื่อ/ข้อความของผู้ใช้: ห้ามแปลภาษา
  function user(tag, cls, text, extra) { return '<' + tag + ' class="' + cls + '" data-i18n="off"' + (extra || '') + '>' + esc(text) + '</' + tag + '>'; }
  function who(a, sub) {
    return '<div class="cell-user">' + U.avatar(a) + '<div style="min-width:0">' + user('b', 'ell mk tl-name', a.name) + (sub || '') + '</div></div>';
  }
  function panelHead(icon, color, title, right) {
    return '<div class="panel-top">' + ic(icon, 20, color) + '<h2 style="font-size:16px">' + esc(title) + '</h2>' + (right ? '<div style="margin-left:auto">' + right + '</div>' : '') + '</div>';
  }
  function emptyAccounts() {
    return '<div class="panel"><div class="empty" style="border:0">No accounts yet. Add one on the Accounts page, or use the Import queue tab.</div></div>';
  }
  function num(label, value) { return '<div class="tl-num"><b>' + esc(String(value)) + '</b><span>' + esc(label) + '</span></div>'; }

  /* ------------------------------------------------------------------ Overview */
  function card(a) {
    var st = D.status(a), slot = T.slotOf(a.id), m = D.effectiveMap(a);
    var group = a.group ? U.gdot(a.group) + ' <span data-i18n="off">' + esc(a.group) + '</span>' : '<span>No group</span>';
    return '<div class="tl-card">' +
      '<div class="tl-card-top">' + who(a, '<small class="ell muted tl-sub">' + group + '</small>') +
      (slot ? '<span class="tl-slot" title="Shortcut">Ctrl+' + slot + '</span>' : '') + '</div>' +
      '<div class="tl-card-mid">' + U.pill(st) + '<span class="muted small ell">' + (a.lastLaunch ? 'Last launch ' + esc(D.ago(a.lastLaunch)) : 'Never launched') + '</span></div>' +
      '<div class="ell muted small"' + (m.name ? ' data-i18n="off"' : '') + '>' + esc(m.name || (m.target ? 'Map set' : 'No map')) + '</div>' +
      '<div class="tl-card-btns">' + ACM.launchBtn(a) +
      '<button type="button" class="btn xs neutral" data-act="openProfile" data-arg="' + esc(a.id) + '">Profile</button></div></div>';
  }
  function overview() {
    var u = T.ui(), all = D.list();
    if (!all.length) return emptyAccounts();
    var h = '<div class="toolbar" style="gap:8px">' + U.chip('All', all.length, u.stFilter === 'All', 'tlStatus', 'All');
    STATUSES.forEach(function (s) { h += U.chip(s, D.statusCount(s), u.stFilter === s, 'tlStatus', s); });
    h += '</div>';
    var list = all.filter(function (a) { return u.stFilter === 'All' || D.status(a) === u.stFilter; }).sort(function (x, y) {
      return (y.pinned - x.pinned) || (ORDER[D.status(x)] - ORDER[D.status(y)]) || byName(x, y);
    });
    h += list.length ? '<div class="tl-grid">' + list.slice(0, CARD_LIMIT).map(card).join('') + '</div>'
      : '<div class="panel"><div class="empty" style="border:0">No account has this status right now.</div></div>';
    if (list.length > CARD_LIMIT) h += '<div class="muted small">Showing the first ' + CARD_LIMIT + ' of ' + list.length + ' accounts. Use the status filters to narrow the list.</div>';
    return h + '<div class="cols-2">' + changesPanel() + slotsPanel() + '</div>';
  }
  function changesPanel() {
    var h = '<div class="panel">' + panelHead('activity', '#60a5fa', 'Status changes');
    if (!T.changes.length) return h + '<div class="empty">Nothing has changed since the app was opened.</div></div>';
    h += '<div class="tl-list">';
    T.changes.slice(0, 12).forEach(function (c) {
      h += '<div class="tl-line"><span class="muted">' + esc(D.clock(c.t)) + '</span>' + user('b', 'ell mk', c.name) + '<span class="tl-move">' + U.pill(c.from) + ic('arrow', 13) + U.pill(c.to) + '</span></div>';
    });
    return h + '</div><div class="panel-foot"><span>Kept until the app is closed</span><span>' + T.changes.length + ' changes</span></div></div>';
  }
  function slotsPanel() {
    var slots = T.slots(), accs = D.list().slice().sort(byName);
    var h = '<div class="panel">' + panelHead('bolt', '#fbbf24', 'Account switching shortcuts') +
      '<p class="note" style="margin:0 16px 8px">Press Ctrl and a number inside this app: a running account is brought to the front, otherwise it is launched.</p><div class="tl-slots">';
    slots.forEach(function (id, i) {
      h += '<label class="tl-slotrow"><span>Ctrl+' + (i + 1) + '</span><select class="input" id="tl-slot-' + i + '" data-change="tlSlot" data-arg="' + i + '"><option value="">Empty</option>';
      accs.forEach(function (a) { h += '<option data-i18n="off" value="' + esc(a.id) + '"' + (a.id === id ? ' selected' : '') + '>' + esc(a.name) + '</option>'; });
      h += '</select></label>';
    });
    return h + '</div></div>';
  }

  /* ------------------------------------------------------------------ Activity */
  function activity() {
    var u = T.ui();
    if (!D.list().length) return emptyAccounts();
    var rows = T.activity(u.actDays), key = u.actSort;
    rows.sort(function (x, y) { return key === 'name' ? byName(x.a, y.a) : (y[key] - x[key]) || byName(x.a, y.a); });
    var sum = { launches: 0, rejoins: 0, errors: 0 };
    rows.forEach(function (r) { sum.launches += r.launches; sum.rejoins += r.rejoins; sum.errors += r.errors; });
    var h = '<div class="toolbar" style="gap:10px">' + U.seg([['7', '7 days'], ['30', '30 days'], ['all', 'All time']], u.actDays, 'tlActDays', null, 'Period') +
      '<span class="muted small">Sort by</span>' + U.seg([['launches', 'Launches'], ['rejoins', 'Rejoins'], ['errors', 'Errors'], ['last', 'Last activity'], ['name', 'Name']], u.actSort, 'tlActSort', null, 'Sort by') + '</div>';
    h += '<div class="note" style="margin:0">Counted from the saved Activity Logs, which keep the latest 1,000 entries. Clearing the logs resets these numbers.</div>';
    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:30%">Account</th><th scope="col" style="width:15%">Status</th><th scope="col" style="width:12%">Launches</th><th scope="col" style="width:12%">Rejoins</th><th scope="col" style="width:12%">Errors</th><th scope="col" style="width:19%">Last activity</th></tr></thead><tbody>';
    rows.slice(0, ROW_LIMIT).forEach(function (r) {
      h += '<tr><td>' + who(r.a) + '</td><td>' + U.pill(D.status(r.a)) + '</td><td>' + r.launches + '</td><td>' + r.rejoins + '</td>' +
        '<td' + (r.errors ? ' style="color:var(--t-red-soft);font-weight:600"' : '') + '>' + r.errors + '</td><td>' + esc(r.last ? D.ago(r.last) : '-') + '</td></tr>';
    });
    return h + '</tbody></table><div class="panel-foot"><span>' + sum.launches + ' launches · ' + sum.rejoins + ' rejoins · ' + sum.errors + ' errors</span><span>Showing ' + Math.min(rows.length, ROW_LIMIT) + ' of ' + rows.length + ' accounts</span></div></div>';
  }

  /* ------------------------------------------------------------------ Select and tag */
  function selectionBar(selected, shownIds) {
    var u = T.ui(), shown = {};
    shownIds.forEach(function (id) { shown[id] = 1; });
    var hidden = selected.filter(function (a) { return !shown[a.id]; }).length;
    var h = '<div class="panel pad tl-actions"><div class="toolbar" style="gap:8px"><b>' + selected.length + ' selected</b>' +
      (hidden ? '<span class="muted small">' + hidden + ' of them are not in the list below</span>' : '') + '<div style="flex:1"></div>' +
      '<button type="button" class="btn sm primary" data-act="tlLaunch">' + ic('play', 14) + 'Launch</button>' +
      '<button type="button" class="btn sm" data-act="tlEdit">' + ic('edit', 14) + 'Edit together</button>' +
      '<button type="button" class="btn sm" data-act="tlTab" data-arg="notes">' + ic('file', 14) + 'Notes</button>' +
      '<button type="button" class="btn sm" data-act="tlCompare"' + (selected.length < 2 || selected.length > 4 ? ' disabled title="Choose 2 to 4 accounts to compare"' : '') + '>' + ic('grid', 14) + 'Compare</button>' +
      '<button type="button" class="btn sm" data-act="tlRefreshSel">' + ic('refresh', 14) + 'Refresh profiles</button></div>';

    var counts = Object.create(null), order = [];
    selected.forEach(function (a) {
      a.tags.forEach(function (t) {
        var k = t.toLowerCase();
        if (!counts[k]) { counts[k] = { name: t, n: 0 }; order.push(counts[k]); }
        counts[k].n++;
      });
    });
    order.sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name); });
    h += '<div class="tl-tagedit"><label class="field" for="tl-tag-add"><span>Add tags</span><input class="input" id="tl-tag-add" value="' + esc(u.tagAdd) + '" data-input="tlTagAdd" placeholder="e.g. farm, alt" autocomplete="off" spellcheck="false"></label>' +
      '<label class="field" for="tl-tag-rem"><span>Remove tags</span><input class="input" id="tl-tag-rem" value="' + esc(u.tagRemove) + '" data-input="tlTagRemove" placeholder="e.g. old" autocomplete="off" spellcheck="false"></label>' +
      '<button type="button" class="btn sm primary" data-act="tlTagApply">Apply tags</button></div>';
    if (order.length) {
      h += '<div class="tl-chips"><span class="muted small">Tags on these accounts</span>' + order.slice(0, 30).map(function (t) {
        return '<button type="button" class="chip sm" title="Remove this tag from the selected accounts" data-act="tlTagDrop" data-arg="' + esc(t.name) + '"><span data-i18n="off">' + esc(t.name) + '</span> <em>' + t.n + '</em> ✕</button>';
      }).join('') + '</div>';
    }
    return h + '</div>';
  }
  function select() {
    var u = T.ui();
    if (!D.list().length) return emptyAccounts();
    var rows = T.search(u.q), selected = T.selected(), sel = u.sel;
    var shown = rows.slice(0, ROW_LIMIT), ids = shown.map(function (a) { return a.id; });
    var allOn = rows.length > 0 && rows.every(function (a) { return sel[a.id]; });
    var h = '<div class="toolbar" style="gap:10px"><div style="flex:1;min-width:260px;display:flex">' + U.search('tl-q', u.q, 'Search name, tags, notes, group, map, user ID…', 'tlQuery') + '</div>' +
      '<button type="button" class="btn sm" data-act="tlSelShown"' + (rows.length ? '' : ' disabled') + '>Select all shown (' + rows.length + ')</button>' +
      '<button type="button" class="btn sm" data-act="tlSelNone"' + (selected.length ? '' : ' disabled') + '>Clear selection</button></div>';

    var groups = D.groups().filter(function (g) { return g.count; }), tags = D.tags();
    if (groups.length || tags.length) {
      h += '<div class="panel pad">';
      if (groups.length) h += '<div class="tl-chips"><span class="muted small">Add a whole group</span>' + groups.map(function (g) {
        var all = T.membersOfGroup(g.name).every(function (a) { return sel[a.id]; });
        return '<button type="button" class="chip sm' + (all ? ' on' : '') + '" aria-pressed="' + all + '" data-act="tlSelGroup" data-arg="' + esc(g.name) + '"><span data-i18n="off">' + esc(g.name) + '</span> <em>' + g.count + '</em></button>';
      }).join('') + '</div>';
      if (tags.length) h += '<div class="tl-chips"><span class="muted small">Add by tag</span>' + tags.slice(0, 40).map(function (t) {
        var all = T.membersOfTag(t.name).every(function (a) { return sel[a.id]; });
        return '<button type="button" class="chip sm' + (all ? ' on' : '') + '" aria-pressed="' + all + '" data-act="tlSelTag" data-arg="' + esc(t.name) + '"><span data-i18n="off">' + esc(t.name) + '</span> <em>' + t.count + '</em></button>';
      }).join('') + '</div>';
      h += '</div>';
    }
    if (selected.length) h += selectionBar(selected, ids);

    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:52px">' + U.checkbox(allOn, 'Select all shown', 'tlSelAll') + '</th><th scope="col" style="width:26%">Account</th><th scope="col" style="width:17%">Group</th><th scope="col" style="width:27%">Tags</th><th scope="col">Note</th></tr></thead><tbody>';
    shown.forEach(function (a) {
      h += '<tr class="' + (sel[a.id] ? 'sel' : '') + '"><td>' + U.checkbox(!!sel[a.id], 'Select ' + a.name, 'tlSel', a.id) + '</td><td>' + who(a) + '</td>' +
        '<td>' + (a.group ? U.gdot(a.group) + ' <span data-i18n="off">' + esc(a.group) + '</span>' : '<span class="muted">-</span>') + '</td>' +
        '<td><div class="tl-tags" data-i18n="off">' + a.tags.slice(0, 4).map(U.tagChip).join('') + (a.tags.length > 4 ? '<span class="muted small">+' + (a.tags.length - 4) + '</span>' : '') + '</div></td>' +
        '<td>' + user('div', 'ell muted', a.note, ' title="' + esc(a.note) + '"') + '</td></tr>';
    });
    h += '</tbody></table>' + (rows.length ? '' : '<div class="empty">No account matches every word you typed.</div>') +
      '<div class="panel-foot"><span>Showing ' + shown.length + ' of ' + rows.length + ' accounts</span><span>Every word must match</span></div></div>';
    return h;
  }

  /* ------------------------------------------------------------------ Notes */
  function notes() {
    var u = T.ui();
    if (!D.list().length) return emptyAccounts();
    var selected = T.selected(), list = (selected.length ? selected : D.list().slice()).sort(byName), dirty = T.noteDirty().length;
    var h = '<div class="panel pad"><div class="muted small" style="margin-bottom:8px">' +
      (selected.length ? 'Editing the ' + list.length + ' selected accounts.' : 'Editing all ' + list.length + ' accounts. Choose some on the Select and tag tab to narrow the list.') +
      ' Nothing is saved until you press Save. A note can hold ' + T.NOTE_MAX + ' characters.</div>' +
      '<div class="tl-noteall"><input class="input" id="tl-noteall" value="' + esc(u.noteAll) + '" data-input="tlNoteAll" maxlength="' + T.NOTE_MAX + '" aria-label="Text for every listed account" placeholder="Text for every listed account" autocomplete="off">' +
      '<button type="button" class="btn sm" data-act="tlNoteReplace">Replace all</button><button type="button" class="btn sm" data-act="tlNoteAppend">Add to the end</button></div></div>';
    h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:26%">Account</th><th scope="col">Note</th></tr></thead><tbody>';
    list.slice(0, NOTE_ROWS).forEach(function (a) {
      var v = T.noteOf(a), changed = u.noteDraft[a.id] != null && D.str(v, T.NOTE_MAX) !== a.note;
      h += '<tr><td>' + who(a) + '</td><td><input class="input tl-note' + (changed ? ' changed' : '') + '" id="tl-note-' + esc(a.id) + '" value="' + esc(v) + '" data-input="tlNote" data-arg="' + esc(a.id) + '" maxlength="' + T.NOTE_MAX + '" aria-label="Note for ' + esc(a.name) + '" autocomplete="off"></td></tr>';
    });
    h += '</tbody></table><div class="panel-foot"><span>Showing ' + Math.min(list.length, NOTE_ROWS) + ' of ' + list.length + ' accounts</span><span class="tl-foot-btns">' +
      '<button type="button" class="btn sm" id="tl-discard" data-act="tlNoteDiscard"' + (dirty ? '' : ' disabled') + '>Discard changes</button>' +
      '<button type="button" class="btn sm primary" id="tl-save" data-act="tlNoteSave"' + (dirty ? '' : ' disabled') + '>Save <span id="tl-dirty">' + dirty + '</span></button></span></div></div>';
    return h;
  }

  /* ------------------------------------------------------------------ Compare */
  function facts(a) {
    var p = T.profileOf(a), d = p ? p.data || {} : {}, u = d.user, c = d.counts, age = ACM.security.pwAge(a);
    var act = T.activity('all').filter(function (r) { return r.a.id === a.id; })[0];
    function cnt(k) { return c && c[k] && c[k].ok ? String(c[k].value) : '—'; }
    function day(v) { var t = typeof v === 'number' ? v : Date.parse(v || ''); return t ? D.isoDate(t).slice(0, 10) : '—'; }
    var m = D.effectiveMap(a);
    // [ชื่อแถว, ค่า, เป็นข้อมูลของผู้ใช้ (ห้ามแปล)]
    return [
      ['Status', D.status(a)],
      ['Group', a.group || '—', !!a.group],
      ['Tags', a.tags.join(', ') || '—', a.tags.length > 0],
      ['Note', a.note || '—', !!a.note],
      ['Map', m.name || (m.target ? 'Map set' : '—'), !!m.name],
      ['Date added', day(a.addedAt)],
      ['Last launch', a.lastLaunch ? D.ago(a.lastLaunch) : 'Not yet'],
      ['Launches', String(act.launches)],
      ['Rejoins', String(act.rejoins)],
      ['Errors', String(act.errors)],
      ['Password saved', a.secret.pw ? 'Yes' : 'No'],
      ['Login cookie saved', a.secret.cookie ? 'Yes' : 'No'],
      ['Password age', age === -1 || age === null ? '—' : age + ' days'],
      ['2-step (ticked by you)', a.sec.twoStep ? 'Yes' : 'No'],
      ['Roblox user ID', a.robloxId ? String(a.robloxId) : '—'],
      ['Display name', u && u.displayName ? u.displayName : '—', true],
      ['Roblox account created', u ? day(u.created) : '—'],
      ['Friends', cnt('friends')],
      ['Followers', cnt('followers')],
      ['Following', cnt('following')],
      ['Badges (recent)', d.badges && d.badges.badges ? String(d.badges.badges.length) : '—'],
      ['Groups on Roblox', d.groups && d.groups.groups ? String(d.groups.groups.length) : '—'],
      ['Inventory public', d.inventory ? (d.inventory.canView ? 'Yes' : 'No') : '—'],
      ['Roblox data fetched', p && p.fetchedAt ? D.ago(p.fetchedAt) : 'Not yet']
    ];
  }
  function compare() {
    var u = T.ui(), accs = D.list().slice().sort(byName);
    if (accs.length < 2) return '<div class="panel"><div class="empty" style="border:0">Add at least two accounts to compare them.</div></div>';
    var h = '<div class="tl-pickers">';
    for (var i = 0; i < 4; i++) {
      h += '<label class="field" for="tl-cmp-' + i + '"><span>Account ' + (i + 1) + '</span><select class="input" id="tl-cmp-' + i + '" data-change="tlCmp" data-arg="' + i + '"><option value="">' + (i < 2 ? 'Choose an account' : 'None') + '</option>';
      accs.forEach(function (a) { h += '<option data-i18n="off" value="' + esc(a.id) + '"' + (u.cmp[i] === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>'; });
      h += '</select></label>';
    }
    h += '</div>';
    var chosen = u.cmp.map(function (id) { return id ? D.byId(id) : null; }).filter(function (a, i, arr) { return a && arr.indexOf(a) === i; });
    if (chosen.length < 2) return h + '<div class="panel"><div class="empty" style="border:0">Choose two to four accounts above.</div></div>';
    var cols = chosen.map(facts), width = Math.floor(76 / chosen.length);
    h += '<div class="panel"><table class="tbl tl-cmp"><thead><tr><th scope="col" style="width:24%">Compare</th>' + chosen.map(function (a) {
      return '<th scope="col" style="width:' + width + '%">' + user('span', 'ell mk tl-cmpname', a.name) + '</th>';
    }).join('') + '</tr></thead><tbody>';
    var diffs = 0;
    cols[0].forEach(function (row, r) {
      var differ = cols.some(function (c) { return c[r][1] !== row[1]; });
      if (differ) diffs++;
      h += '<tr class="' + (differ ? 'differ' : '') + '"><th scope="row">' + esc(row[0]) + '</th>' + cols.map(function (c) {
        return '<td><div class="ell"' + (c[r][2] ? ' data-i18n="off"' : '') + ' title="' + esc(c[r][1]) + '">' + esc(c[r][1]) + '</div></td>';
      }).join('') + '</tr>';
    });
    h += '</tbody></table><div class="panel-foot"><span>' + diffs + ' rows differ (highlighted)</span><button type="button" class="btn sm" data-act="tlRefreshCmp">' + ic('refresh', 14) + 'Refresh these profiles</button></div></div>';
    return h + '<div class="note" style="margin:0">Roblox rows come from data already fetched on this PC. Passwords and cookies are only reported as saved or not.</div>';
  }

  /* ------------------------------------------------------------------ Import queue */
  var IMP_LABEL = { pending: 'Waiting', working: 'Adding…', added: 'Added', duplicate: 'Duplicate', invalid: 'Invalid' };
  var IMP_PILL = { pending: 'Offline', working: 'Launching', added: 'Running', duplicate: 'Expired', invalid: 'Bad' };
  function importTab(S) {
    var u = T.ui(), q = T.imp;
    if (q.state === 'idle') {
      return '<div class="panel pad"><div class="panel-head" style="margin-bottom:8px">' + ic('upload', 20, '#60a5fa') + '<h2 style="font-size:15px">Account Import Queue</h2></div>' +
        '<p class="muted" style="margin:0 0 10px;font-size:12px;line-height:1.5">One account per line, as name or name:password. Accounts are added one at a time, and you can pause at any point. Passwords are encrypted as each account is added.</p>' +
        '<textarea class="input" id="tl-imp-text" rows="7" data-input="tlImpText" aria-label="Accounts to import" placeholder="name:password" autocomplete="off" spellcheck="false">' + esc(u.importText) + '</textarea>' +
        '<div class="toolbar" style="margin-top:10px;gap:8px"><button type="button" class="btn sm primary" data-act="tlImpBuild">Build the queue</button>' +
        '<button type="button" class="btn sm" data-act="tlImpFile">' + ic('file', 14) + 'Choose a .txt, .csv or .json file</button></div></div>';
    }
    var total = q.items.length, added = T.importCount('added'), dup = T.importCount('duplicate'), bad = T.importCount('invalid'), left = T.importCount('pending') + T.importCount('working');
    var done = total - left, pct = total ? Math.round(done / total * 100) : 0;
    var h = '<div class="panel pad">';
    if (q.state === 'ready') {
      h += '<div class="grid2"><label class="field" for="tl-imp-group"><span>Put them in this group (optional)</span><input class="input" id="tl-imp-group" value="' + esc(u.importGroup) + '" data-input="tlImpGroup" maxlength="' + D.LIMITS.group + '" autocomplete="off"></label>' +
        '<label class="field" for="tl-imp-tags"><span>Add these tags (optional)</span><input class="input" id="tl-imp-tags" value="' + esc(u.importTags) + '" data-input="tlImpTags" placeholder="e.g. farm, alt" autocomplete="off"></label></div>' +
        '<div class="toolbar" style="margin-top:10px;gap:10px"><span class="muted small">Pause between accounts</span>' +
        '<div class="stepper"><button type="button" aria-label="Shorter pause" data-act="tlImpDelay" data-arg="-1">−</button><b>' + u.importDelay + ' s</b><button type="button" aria-label="Longer pause" data-act="tlImpDelay" data-arg="1">+</button></div>' +
        '<label class="check"><input type="checkbox"' + (u.importLookup ? ' checked' : '') + ' data-change="tlImpLookup"><span>Look up each Roblox user ID after adding</span></label></div>';
    }
    h += '<div class="tl-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Import progress"><i style="width:' + pct + '%"></i></div>' +
      '<div class="toolbar" style="gap:8px"><span class="muted small">' + added + ' added · ' + dup + ' duplicate · ' + bad + ' invalid · ' + left + ' waiting</span><div style="flex:1"></div>';
    if (q.state === 'ready') h += '<button type="button" class="btn sm primary" data-act="tlImpStart"' + (left ? '' : ' disabled') + '>' + ic('play', 14) + 'Start</button>';
    if (q.state === 'running') h += '<button type="button" class="btn sm" data-act="tlImpPause">Pause</button>';
    if (q.state === 'paused') h += '<button type="button" class="btn sm primary" data-act="tlImpResume">Resume</button>';
    h += '<button type="button" class="btn sm' + (q.state === 'done' ? ' primary' : ' danger') + '" data-act="tlImpClear">' + (q.state === 'done' ? 'New queue' : 'Cancel and clear') + '</button></div>';
    if (q.state === 'done') h += '<div class="tl-msg ok">' + ic('check', 15, 'var(--green)') + '<span>Import finished</span></div>';
    if (q.msg) h += '<div class="tl-msg">' + esc(q.msg) + '</div>';
    h += '</div><div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:30%">Account</th><th scope="col" style="width:14%">Password</th><th scope="col" style="width:16%">Result</th><th scope="col" style="width:40%">Detail</th></tr></thead><tbody>';
    q.items.slice(0, QUEUE_ROWS).forEach(function (r) {
      h += '<tr><td>' + user('b', 'ell mk', r.name || '—', ' style="display:block;font-weight:600"') + '</td><td>' + (r.hasPw ? '••••••' : '<span class="muted">-</span>') + '</td>' +
        '<td><span class="pill ' + IMP_PILL[r.status] + '"><i></i>' + IMP_LABEL[r.status] + '</span></td><td><div class="ell muted" title="' + esc(r.reason) + '">' + esc(r.reason) + '</div></td></tr>';
    });
    return h + '</tbody></table><div class="panel-foot"><span>Showing ' + Math.min(total, QUEUE_ROWS) + ' of ' + total + ' rows</span><span>Passwords are never shown here</span></div></div>';
  }

  /* ------------------------------------------------------------------ Refresh queue */
  var RQ_LABEL = { pending: 'Waiting', working: 'Fetching…', done: 'Updated', partial: 'Partly updated', failed: 'Failed', skipped: 'Skipped' };
  var RQ_PILL = { pending: 'Offline', working: 'Launching', done: 'Running', partial: 'Expired', failed: 'Bad', skipped: 'Offline' };
  function refreshTab(S) {
    var u = T.ui(), q = T.rq, busy = q.state === 'running' || q.state === 'paused';
    var h = '';
    if (!R.on()) h += '<div class="tl-msg">Getting data from Roblox is turned off in Settings, so the queue cannot start.</div>';
    if (!busy) {
      var c = T.candidates(u.rScope, u.rDays, u.rFind), limit = Number(S.store.settings.robloxPerMinute) || 30;
      h += '<div class="panel pad"><div class="panel-head" style="margin-bottom:8px">' + ic('refresh', 20, '#4ade80') + '<h2 style="font-size:15px">Batch Profile Refresh</h2></div>' +
        '<p class="muted" style="margin:0 0 10px;font-size:12px;line-height:1.5">Gets public Roblox data for many accounts, slowly and one at a time, so Roblox does not block the requests. Keep the app open while it runs.</p>' +
        '<div class="toolbar" style="gap:10px">' + U.seg([['stale', 'Out of date'], ['all', 'All accounts'], ['selected', 'Selected']], u.rScope, 'tlRScope', null, 'Which accounts') +
        (u.rScope === 'stale' ? '<span class="muted small">Not updated for</span><div class="stepper"><button type="button" aria-label="Fewer days" data-act="tlRDays" data-arg="-1">−</button><b>' + u.rDays + ' days</b><button type="button" aria-label="More days" data-act="tlRDays" data-arg="1">+</button></div>' : '') + '</div>' +
        '<div class="toolbar" style="gap:10px;margin-top:10px"><span class="muted small">Accounts per minute</span><div class="stepper"><button type="button" aria-label="Slower" data-act="tlRRate" data-arg="-1">−</button><b>' + u.rRate + '</b><button type="button" aria-label="Faster" data-act="tlRRate" data-arg="1">+</button></div>' +
        '<label class="check"><input type="checkbox"' + (u.rFind ? ' checked' : '') + ' data-change="tlRFind"><span>Also find missing user IDs by username</span></label></div>';
      if (u.rRate * T.REQUESTS_PER_ACCOUNT > limit) h += '<div class="tl-msg">This is faster than the request limit set in Settings (' + limit + ' per minute), so the queue may pause.</div>';
      var sk = [];
      if (c.skipped.fresh) sk.push(c.skipped.fresh + ' up to date');
      if (c.skipped.noid) sk.push(c.skipped.noid + ' without a user ID');
      if (c.skipped.off) sk.push(c.skipped.off + ' with fetching turned off');
      h += '<div class="toolbar" style="gap:10px;margin-top:12px"><button type="button" class="btn sm primary" data-act="tlRStart"' + (c.ids.length && R.on() ? '' : ' disabled') + '>' + ic('play', 14) + 'Start the queue</button>' +
        '<span class="muted small">' + c.ids.length + ' accounts to refresh, about ' + Math.ceil(c.ids.length / u.rRate) + ' min</span>' +
        (sk.length ? '<span class="muted small">Left out: ' + sk.join(' · ') + '</span>' : '') + '</div></div>';
    }
    if (!q.items.length) return h;
    var total = q.items.length, left = T.refreshLeft(), pct = Math.round((total - left) / total * 100);
    var stateText = q.state === 'running' ? 'Running' : q.state === 'paused' ? 'Paused' : q.state === 'stopped' ? 'Stopped' : 'Finished';
    h += '<div class="panel pad"><div class="toolbar" style="gap:10px"><b>' + stateText + '</b><span class="muted small">' + (total - left) + ' of ' + total + ' done</span>' +
      (q.state === 'running' && q.nextAt ? '<span class="muted small">Next account in <span id="rq-next">' + Math.max(0, Math.ceil((q.nextAt - Date.now()) / 1000)) + ' s</span></span>' : '') + '<div style="flex:1"></div>';
    if (q.state === 'running') h += '<button type="button" class="btn sm" data-act="tlRPause">Pause</button>';
    if (q.state === 'paused') h += '<button type="button" class="btn sm primary" data-act="tlRResume">Resume</button>';
    if (busy) h += '<button type="button" class="btn sm danger" data-act="tlRStop">Stop</button>';
    else h += '<button type="button" class="btn sm" data-act="tlRClear">Clear the list</button>';
    h += '</div><div class="tl-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Refresh progress"><i style="width:' + pct + '%"></i></div>';
    if (q.msg) h += '<div class="tl-msg">' + esc(q.msg) + '</div>';
    h += '</div><div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:30%">Account</th><th scope="col" style="width:20%">Result</th><th scope="col" style="width:50%">Detail</th></tr></thead><tbody>';
    q.items.slice(0, QUEUE_ROWS).forEach(function (r) {
      h += '<tr><td>' + user('b', 'ell mk', r.name, ' style="display:block;font-weight:600"') + '</td><td><span class="pill ' + RQ_PILL[r.status] + '"><i></i>' + RQ_LABEL[r.status] + '</span></td><td><div class="ell muted" title="' + esc(r.reason) + '">' + esc(r.reason) + '</div></td></tr>';
    });
    return h + '</tbody></table><div class="panel-foot"><span>Showing ' + Math.min(total, QUEUE_ROWS) + ' of ' + total + ' rows</span><span></span></div></div>';
  }

  /* ------------------------------------------------------------------ Statistics */
  function bars(title, icon, color, rows, opts) {
    opts = opts || {};
    var h = '<div class="panel pad"><div class="panel-head" style="margin-bottom:10px">' + ic(icon, 18, color) + '<h2 style="font-size:14px">' + esc(title) + '</h2></div>';
    var max = rows.reduce(function (m, r) { return Math.max(m, r.count); }, 0);
    if (!max) return h + '<div class="muted small">Nothing to show yet</div></div>';
    rows.forEach(function (r) {
      h += '<div class="tl-bar"><span class="ell"' + (opts.userText && r.name !== 'Ungrouped' ? ' data-i18n="off"' : '') + ' title="' + esc(r.name) + '">' + esc(r.name) + '</span><div><i style="width:' + Math.round(r.count / max * 100) + '%;background:' + color + '"></i></div><b>' + r.count + '</b></div>';
    });
    return h + '</div>';
  }
  function stats() {
    if (!D.list().length) return emptyAccounts();
    var s = T.stats();
    var h = '<div class="tl-nums">' + num('Accounts', s.total) + num('Favorites', s.pinned) + num('With a user ID', s.withId) + num('Profiles fetched', s.fetched) +
      num('Passwords saved', s.pw) + num('Cookies saved', s.cookie) + num('2-step ticked', Math.round(s.twoStep / s.total * 100) + '%') +
      num('Never launched', s.never) + num('Average password age', s.pwAgeAvg == null ? '—' : s.pwAgeAvg + ' days') + '</div>';
    var launched = T.activity('30').filter(function (r) { return r.launches; }).sort(function (x, y) { return y.launches - x.launches || byName(x.a, y.a); })
      .slice(0, 8).map(function (r) { return { name: r.a.name, count: r.launches }; });
    h += '<div class="cols-2">' +
      bars('Accounts by status', 'activity', '#60a5fa', s.status) +
      bars('Accounts by group', 'users', '#c084fc', s.groups.slice(0, 10), { userText: true }) +
      bars('Accounts by tag', 'folder', '#fbbf24', s.tags.slice(0, 10), { userText: true }) +
      bars('Added per week', 'plus', '#4ade80', s.weeks) +
      bars('Launches per day', 'play', '#22d3ee', s.days) +
      bars('Most launched accounts (30 days)', 'star', '#f472b6', launched, { userText: true }) +
      bars('Most used maps (30 days)', 'map', '#fb923c', T.mapUse('30').slice(0, 8), { userText: true }) + '</div>';
    return h;
  }

  /* ------------------------------------------------------------------ หน้า */
  ACM.pages.tools = {
    title: 'Multi Account Tools',
    sub: 'Work with many accounts at once: overview, search, tags, notes, comparison and queues',
    render: function (S) {
      var u = T.ui(), body;
      if (u.tab === 'activity') body = activity();
      else if (u.tab === 'select') body = select();
      else if (u.tab === 'notes') body = notes();
      else if (u.tab === 'compare') body = compare();
      else if (u.tab === 'import') body = importTab(S);
      else if (u.tab === 'refresh') body = refreshTab(S);
      else if (u.tab === 'stats') body = stats();
      else body = overview();
      return '<div class="stack"><div class="toolbar tl-tabs">' + U.seg(TABS, u.tab, 'tlTab', null, 'Multi account sections') + '</div>' + body + '</div>';
    }
  };

  /* ------------------------------------------------------------------ actions */
  A.tlTab = function (t) { T.ui().tab = t; ACM._resetScroll = true; ACM.render(); };
  A.tlStatus = function (s) { T.ui().stFilter = s; ACM.render(); };
  ACM.changes.tlSlot = function (i, el) {
    T.setSlot(Number(i), el.value);
    ACM.toast(el.value ? 'Shortcut saved' : 'Shortcut cleared');
  };
  A.tlActDays = function (v) { T.ui().actDays = v; ACM.render(); };
  A.tlActSort = function (v) { T.ui().actSort = v; ACM.render(); };

  // เลือก
  ACM.inputs.tlQuery = function (v) { T.ui().q = v; ACM.render(); };
  ACM.changes.tlSel = function (id, el) { T.select([id], el.checked); ACM.render(); };
  ACM.changes.tlSelAll = function (_, el) { T.select(T.search(T.ui().q).map(function (a) { return a.id; }), el.checked); ACM.render(); };
  A.tlSelShown = function () { T.select(T.search(T.ui().q).map(function (a) { return a.id; }), true); ACM.render(); };
  A.tlSelNone = function () { T.clearSelection(); ACM.render(); };
  function toggleSet(list) {
    var sel = T.ui().sel, ids = list.map(function (a) { return a.id; });
    T.select(ids, !ids.every(function (id) { return sel[id]; }));
    ACM.render();
  }
  A.tlSelGroup = function (name) { toggleSet(T.membersOfGroup(name)); };
  A.tlSelTag = function (tag) { toggleSet(T.membersOfTag(tag)); };

  // แท็ก
  ACM.inputs.tlTagAdd = function (v) { T.ui().tagAdd = v; };
  ACM.inputs.tlTagRemove = function (v) { T.ui().tagRemove = v; };
  A.tlTagApply = function () {
    var u = T.ui(), sel = T.selected();
    if (!sel.length) return ACM.toast('Select at least one account first');
    if (!D.cleanTags(u.tagAdd).length && !D.cleanTags(u.tagRemove).length) return ACM.toast('Type a tag to add or remove');
    var over = T.tagOverflow(sel, u.tagAdd, u.tagRemove);
    var n = T.applyTags(u.tagAdd, u.tagRemove);
    u.tagAdd = ''; u.tagRemove = '';
    ACM.toast('Updated ' + n + ' account' + (n === 1 ? '' : 's') + (over ? '. ' + over + ' already had 12 tags, so some were not added' : ''));
  };
  A.tlTagDrop = function (tag) {
    var n = T.applyTags('', [tag]);
    ACM.toast('Removed the tag from ' + n + ' account' + (n === 1 ? '' : 's'));
  };

  // ทำกับที่เลือก
  A.tlLaunch = function () {
    var ids = T.selectedIds();
    if (!ids.length) return ACM.toast('Select at least one account first');
    if (ACM.launch.active()) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    ACM.launch.openDialog(ids, { title: ids.length === 1 ? 'Launch ' + D.byId(ids[0]).name : 'Launch ' + ids.length + ' accounts' });
  };
  A.tlEdit = function () {
    var ids = T.selectedIds();
    if (!ids.length) return ACM.toast('Select at least one account first');
    DLG.open('bulk', { ids: ids, form: { group: '', clearGroup: false, note: '', clearNote: false, addTags: '', removeTags: '', mapName: '', mapTarget: '', clearMap: false, pin: 'keep' } }, 'f-group');
  };
  A.tlCompare = function () {
    var ids = T.selectedIds(), u = T.ui();
    if (ids.length < 2 || ids.length > 4) return ACM.toast('Choose 2 to 4 accounts to compare');
    u.cmp = [ids[0], ids[1], ids[2] || '', ids[3] || ''];
    A.tlTab('compare');
  };
  A.tlRefreshSel = function () { var u = T.ui(); u.rScope = 'selected'; A.tlTab('refresh'); };
  A.tlRefreshCmp = function () {
    var u = T.ui();
    T.clearSelection();
    T.select(u.cmp.filter(function (id) { return id && D.byId(id); }), true);
    A.tlRefreshSel();
  };

  // โน้ต (พิมพ์แล้วไม่วาดใหม่ อัปเดตเฉพาะปุ่ม Save)
  function noteButtons() {
    var n = T.noteDirty().length, c = document.getElementById('tl-dirty');
    if (c) c.textContent = n;
    ['tl-save', 'tl-discard'].forEach(function (id) { var b = document.getElementById(id); if (b) b.disabled = !n; });
  }
  ACM.inputs.tlNote = function (v, el, e, id) {
    var a = D.byId(id);
    if (!a) return;
    T.ui().noteDraft[id] = v;
    el.classList.toggle('changed', D.str(v, T.NOTE_MAX) !== a.note);
    noteButtons();
  };
  ACM.inputs.tlNoteAll = function (v) { T.ui().noteAll = v; };
  function listed() { var s = T.selected(); return (s.length ? s : D.list().slice()).sort(byName); }
  A.tlNoteReplace = function () {
    var u = T.ui();
    T.noteAll(listed(), u.noteAll, 'replace');
    ACM.toast(u.noteAll ? 'Text filled in. Press Save to keep it' : 'Notes emptied. Press Save to keep this');
  };
  A.tlNoteAppend = function () {
    var u = T.ui();
    if (!u.noteAll.trim()) return ACM.toast('Type the text to add first');
    var cut = T.noteAll(listed(), u.noteAll.trim(), 'append');
    ACM.toast('Text filled in. Press Save to keep it' + (cut ? '. ' + cut + ' notes were cut to ' + T.NOTE_MAX + ' characters' : ''));
  };
  A.tlNoteSave = function () { var n = T.saveNotes(); ACM.toast(n ? 'Saved ' + n + ' note' + (n === 1 ? '' : 's') : 'Nothing to save'); };
  A.tlNoteDiscard = function () { T.ui().noteDraft = {}; ACM.render(); };

  // เปรียบเทียบ
  ACM.changes.tlCmp = function (i, el) { T.ui().cmp[Number(i)] = el.value; ACM.render(); };

  // คิวนำเข้า
  ACM.inputs.tlImpText = function (v) { T.ui().importText = v; };
  ACM.inputs.tlImpGroup = function (v) { T.ui().importGroup = v; };
  ACM.inputs.tlImpTags = function (v) { T.ui().importTags = v; };
  function build(items) {
    if (!items.length) return ACM.toast('No accounts found');
    if (items.length > D.LIMITS.import) return ACM.toast('Too many rows. The limit is ' + D.LIMITS.import + ' per import');
    T.importBuild(items);
    T.ui().importText = '';   // ไม่ถือรหัสผ่านไว้ในช่องข้อความ
    var cfg = ACM.auto.cfg().imports;   // วันที่ 16: เริ่มคิวเองถ้าเปิดไว้ในหน้า Automation
    if (cfg.autoStart && T.importCount('pending')) return A.tlImpStart();
    ACM.render();
  }
  A.tlImpBuild = function () { build(D.parseLines(T.ui().importText)); };
  A.tlImpFile = function () {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.txt,.csv,.tsv,.json,text/plain,text/csv,application/json';
    inp.onchange = function () { var f = inp.files && inp.files[0]; if (f) A.tlImpRead(f); };
    inp.click();
  };
  A.tlImpRead = function (file) {
    if (file.size > 5 * 1024 * 1024) return ACM.toast('File is larger than 5 MB');
    return file.text().then(function (text) {
      var r = D.parseImport(file.name, text);
      if (r.error) return ACM.toast(r.error);
      build(r.items);
    }).catch(function () { ACM.toast('Could not read this file'); });
  };
  A.tlImpDelay = function (v) {
    var u = T.ui();
    u.importDelay = Math.max(T.IMPORT_DELAY.min, Math.min(T.IMPORT_DELAY.max, u.importDelay + Number(v)));
    ACM.render();
  };
  ACM.changes.tlImpLookup = function (_, el) { T.ui().importLookup = el.checked; };
  A.tlImpStart = function () {
    var u = T.ui();
    T.importStart({ group: u.importGroup, tags: u.importTags, delay: u.importDelay, lookup: u.importLookup });
  };
  A.tlImpPause = function () { T.importPause(); };
  A.tlImpResume = function () { T.importStart(); };
  A.tlImpClear = function () { T.importClear(); };

  // คิวรีเฟรช
  A.tlRScope = function (v) { T.ui().rScope = v; ACM.render(); };
  A.tlRDays = function (v) { var u = T.ui(); u.rDays = Math.max(1, Math.min(30, u.rDays + Number(v))); ACM.render(); };
  A.tlRRate = function (v) { var u = T.ui(); u.rRate = Math.max(T.RATE.min, Math.min(T.RATE.max, u.rRate + Number(v))); ACM.render(); };
  ACM.changes.tlRFind = function (_, el) { T.ui().rFind = el.checked; ACM.render(); };
  A.tlRStart = function () {
    var u = T.ui(), c = T.candidates(u.rScope, u.rDays, u.rFind);
    if (!c.ids.length) return ACM.toast('No account needs a refresh');
    T.refreshStart(c.ids, { rate: u.rRate });
  };
  A.tlRPause = function () { T.refreshPause(); };
  A.tlRResume = function () { T.refreshResume(); };
  A.tlRStop = function () { T.refreshStop(); };
  A.tlRClear = function () { T.refreshClear(); };
})();
