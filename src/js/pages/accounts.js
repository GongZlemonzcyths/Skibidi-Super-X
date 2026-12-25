/* หน้า Accounts (วันที่ 2: ข้อมูลจริง + จัดการบัญชีครบ) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions;
  var ROW_LIMIT = 300;
  // เวลาที่รหัสผ่านที่เปิดดูอยู่จะถูกซ่อนเอง: ตั้งได้ใน Security (3–60 วินาที)
  function revealMs() { return Math.max(3, Math.min(60, Number(ACM.S.store.settings.secMaskSecs) || 10)) * 1000; }

  /* ---------- ดูรหัสผ่านชั่วคราว (ซ่อนเองใน 10 วินาที / เมื่อเปลี่ยนหน้า / เมื่อเปิดหน้าต่าง) ---------- */
  ACM.hideRevealed = function () {
    var u = ACM.S.ui;
    Object.keys(u.revealTimers || {}).forEach(function (id) { clearTimeout(u.revealTimers[id]); });
    u.revealed = {}; u.revealTimers = {};
    if (ACM.security) ACM.security.clearReveal();   // โน้ตกู้บัญชีที่เปิดค้างอยู่ในหน้าต่าง Security ก็ซ่อนด้วย
  };
  A.eye = function (id) {
    var u = ACM.S.ui;
    u.revealed = u.revealed || {}; u.revealTimers = u.revealTimers || {};
    if (typeof u.revealed[id] === 'string') {
      clearTimeout(u.revealTimers[id]);
      delete u.revealed[id]; delete u.revealTimers[id];
      return ACM.render();
    }
    D.revealPassword(id).then(function (pw) {
      u.revealed[id] = pw;
      u.revealTimers[id] = setTimeout(function () { delete u.revealed[id]; delete u.revealTimers[id]; ACM.render(); }, revealMs());
      var acc = D.byId(id);
      ACM.log('Security', acc ? acc.name : '', 'Password shown on screen'); // บันทึกว่าเปิดดู (ไม่บันทึกตัวรหัส)
      ACM.render();
    }).catch(function (e) { ACM.toast('Cannot show the password: ' + ACM.errText(e)); });
  };

  /* ---------- credentials cell ---------- */
  function credCell(a) {
    var u = ACM.S.ui, shown = u.revealed && typeof u.revealed[a.id] === 'string';
    var h = '<div style="display:flex;align-items:center;gap:4px">';
    if (a.secret.pw) {
      h += '<span class="mono ell" style="min-width:0">' + (shown ? esc(u.revealed[a.id]) : '••••••••') + '</span>' +
        '<button type="button" class="ibtn" style="color:var(--muted)" aria-label="' + (shown ? 'Hide' : 'Show') + ' password for ' + esc(a.name) + '" data-act="eye" data-arg="' + esc(a.id) + '">' + ic('eye', 16) + '</button>';
    } else {
      h += '<span class="muted">No password</span>';
    }
    if (a.secret.cookie) h += '<span class="keyflag" title="Cookie saved (encrypted)">' + ic('key', 14) + '</span>';
    return h + '</div>';
  }

  function accountCell(a) {
    var sub = [];
    if (a.note) sub.push(esc(a.note));
    if (a.tags.length) sub.push(a.tags.map(function (t) { return '#' + esc(t); }).join(' '));
    return '<div class="cell-user"><button type="button" class="ibtn pin' + (a.pinned ? ' on' : '') + '" style="width:22px;height:22px" aria-label="' + (a.pinned ? 'Unpin ' : 'Pin ') + esc(a.name) + '" aria-pressed="' + a.pinned + '" data-act="togglePin" data-arg="' + esc(a.id) + '">' +
      (a.pinned ? ic('star', 15).replace('fill="none"', 'fill="currentColor"') : ic('star', 15)) + '</button>' + U.avatar(a, true) +
      '<div style="min-width:0"' + (a.description ? ' title="' + esc(a.description) + '"' : '') + '><b class="ell mk" style="display:block;line-height:1.25">' + esc(a.name) + '</b>' +
      '<small class="ell">' + (sub.join(' · ') || '&nbsp;') + '</small></div></div>';
  }

  // แมพที่จะใช้ตอน Launch: ของบัญชีเอง > แมพโปรดชื่อเดียวกัน > แมพเริ่มต้นของกลุ่ม (ตัวจาง = มาจากกลุ่ม)
  function mapCell(a) {
    var m = D.effectiveMap(a), name = m.name || (m.target ? 'Custom map' : '');
    return '<div class="cell-user" style="gap:8px;color:' + (name ? 'var(--text-2)' : 'var(--dim)') + '">' + ic('map', 15) + '<span class="ell">' + esc(name || 'No map saved') + '</span>' +
      (m.source === 'group' ? '<small class="muted" style="flex:none">group</small>' : '') + '</div>';
  }

  function welcome() {
    return '<div class="panel welcome">' + ic('users', 34, 'var(--muted)') + '<h2>No accounts yet</h2>' +
      '<p>Add the Roblox accounts you own. Passwords and cookies are encrypted on this PC with Windows DPAPI.</p>' +
      '<div style="display:flex;gap:10px;justify-content:center"><button type="button" class="btn primary" data-act="openAdd">' + ic('plus', 16) + 'Add Account</button>' +
      '<button type="button" class="btn" data-act="openAdd" data-arg="Import file">' + ic('upload', 16) + 'Import a file</button></div></div>';
  }

  ACM.pages.accounts = {
    title: 'Accounts',
    sub: 'Add, organise and launch every account in one place',

    render: function (S) {
      var all = D.list();
      if (!all.length) return '<div class="stack">' + welcome() + '</div>';

      var u = S.ui, filter = u.filter || 'All';
      var rows = D.view('acc'), shown = rows.slice(0, ROW_LIMIT);
      var sel = u.sel || {}, selRows = D.selected(rows);
      var allChecked = shown.length > 0 && shown.every(function (a) { return sel[a.id]; });

      var usedGroups = D.groups().filter(function (g) { return g.count > 0; });
      var groupOpts = [['', 'All groups']].concat(usedGroups.map(function (g) { return [g.name, g.name + ' (' + g.count + ')']; }));
      if (D.ungroupedCount() && usedGroups.length) groupOpts.push([D.NONE, 'No group (' + D.ungroupedCount() + ')']);
      var tagOpts = [['', 'All tags']].concat(D.tags().map(function (t) { return [t.name, '#' + t.name + ' (' + t.count + ')']; }));

      var h = '<div class="stack">';

      h += '<div class="toolbar"><div style="flex:none;width:250px;display:flex">' + U.search('q-acc', u.query || '', 'Search name, note, tag, map…', 'query') + '</div><div class="chips">';
      ['All', 'Running', 'Saved', 'Offline', 'Expired'].forEach(function (k) {
        h += U.chip(k, k === 'All' ? all.length : D.statusCount(k), filter === k, 'filter', k);
      });
      h += '</div><button type="button" class="btn primary" data-act="openAdd">' + ic('plus', 16) + 'Add Account</button></div>';

      h += '<div class="toolbar" style="gap:10px">' +
        U.select('sel-group', u.fGroup || '', groupOpts, 'fGroup', 'Filter by group') +
        U.select('sel-tag', u.fTag || '', tagOpts, 'fTag', 'Filter by tag') +
        '<span class="muted" style="font-size:12px;margin-left:6px">Sort</span>' +
        U.select('sel-sort', S.store.ui.sort || 'added-desc', D.SORTS, 'sort', 'Sort accounts') +
        (D.filtersActive() ? '<button type="button" class="btn ghost sm" data-act="clearFilters">Clear filters</button>' : '') +
        '<div style="flex:1"></div>' +
        '<button type="button" class="btn sm" data-act="openAdd" data-arg="Import file">' + ic('upload', 15) + 'Import</button>' +
        '<button type="button" class="btn sm" data-act="openExport">' + ic('download', 15) + 'Export</button></div>';

      if (selRows.length) {
        h += '<div class="sel-bar"><b style="font-size:13px">' + selRows.length + ' selected</b><div style="flex:1"></div>' +
          '<button type="button" class="btn primary sm" data-act="launchSel">Launch selected</button>' +
          '<button type="button" class="btn sm" data-act="openBulk">' + ic('edit', 14) + 'Edit selected</button>' +
          '<button type="button" class="btn sm" data-act="openExport">' + ic('download', 14) + 'Export</button>' +
          '<button type="button" class="btn sm danger" data-act="askDeleteSel">' + ic('trash', 14) + 'Delete</button>' +
          '<button type="button" class="btn ghost sm" data-act="clearSel">Clear</button></div>';
      }

      h += '<div class="panel"><table class="tbl tbl-acc"><thead><tr>' +
        '<th scope="col" style="width:44px">' + U.checkbox(allChecked, 'Select all shown accounts', 'toggleAll', 'acc') + '</th>' +
        '<th scope="col" style="width:27%">Account</th><th scope="col" style="width:116px">Status</th><th scope="col" style="width:10%">Group</th>' +
        '<th scope="col" style="width:14%">Saved map</th><th scope="col" style="width:9%">Last launch</th><th scope="col" style="width:13%">Password</th><th scope="col" style="width:176px">Action</th>' +
        '</tr></thead><tbody>';
      shown.forEach(function (a) {
        var st = D.status(a);
        h += '<tr>' + '<td>' + U.checkbox(!!sel[a.id], 'Select ' + a.name, 'toggleSel', a.id) + '</td>' +
          '<td>' + accountCell(a) + '</td>' +
          '<td>' + U.pill(st) + '</td>' +
          '<td><div class="cell-user" style="gap:8px">' + U.gdot(a.group) + '<span class="ell' + (a.group ? '' : ' muted') + '">' + esc(a.group || '—') + '</span></div></td>' +
          '<td>' + mapCell(a) + '</td>' +
          '<td style="color:var(--nav-text)">' + esc(D.ago(a.lastLaunch)) + '</td>' +
          '<td>' + credCell(a) + '</td>' +
          '<td><div style="display:flex;align-items:center;gap:4px">' + ACM.launchBtn(a) +
          '<button type="button" class="ibtn" aria-label="Profile of ' + esc(a.name) + '" title="Profile" data-act="openProfile" data-arg="' + esc(a.id) + '">' + ic('user', 16) + '</button>' +
          '<button type="button" class="ibtn" aria-label="Edit ' + esc(a.name) + '" data-act="openEdit" data-arg="' + esc(a.id) + '">' + ic('edit', 16) + '</button></div></td></tr>';
      });
      h += '</tbody></table>';
      if (!rows.length) h += '<div class="empty">No accounts match these filters.</div>';
      h += '<div class="panel-foot"><span>Showing ' + shown.length + ' of ' + all.length + ' accounts' + (rows.length > shown.length ? ' · refine the search to see the other ' + (rows.length - shown.length) : '') + '</span>' +
        '<span>' + (ACM.isTauri ? 'Passwords and cookies are encrypted on this PC (Windows DPAPI)' : 'Browser preview only: credentials are NOT encrypted here') + '</span></div></div>';

      return h + '</div>';
    }
  };

  /* ---------- actions ---------- */
  A.filter = function (f) { ACM.S.ui.filter = f; ACM.render(); };
  A.clearFilters = function () { var u = ACM.S.ui; u.query = ''; u.filter = 'All'; u.fGroup = ''; u.fTag = ''; ACM.render(); };
  ACM.changes.fGroup = function (_, el) { ACM.S.ui.fGroup = el.value; ACM.render(); };
  ACM.changes.fTag = function (_, el) { ACM.S.ui.fTag = el.value; ACM.render(); };
  ACM.changes.sort = function (_, el) { ACM.S.store.ui.sort = el.value; ACM.save(); ACM.render(); };

  A.togglePin = function (id) { D.togglePin(id); ACM.render(); };

  ACM.changes.toggleSel = function (id, el) { var u = ACM.S.ui; u.sel = u.sel || {}; u.sel[id] = el.checked; ACM.render(); };
  ACM.changes.toggleAll = function (scope, el) {
    var u = ACM.S.ui; u.sel = u.sel || {};
    D.view(scope === 'dash' ? 'dash' : 'acc').slice(0, scope === 'dash' ? 5 : ROW_LIMIT).forEach(function (a) { u.sel[a.id] = el.checked; });
    ACM.render();
  };
  A.clearSel = function () { ACM.S.ui.sel = {}; ACM.render(); };

  // A.launch / A.launchSel อยู่ใน js/launch.js

  ACM.inputs.query = function (v) { ACM.S.ui.query = v; ACM.render(); };
})();
