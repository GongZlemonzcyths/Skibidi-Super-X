/* หน้าต่างโต้ตอบ (modal): เพิ่มบัญชี, แก้ไข, แก้หลายบัญชี, ส่งออก, ยืนยันลบ
   สถานะอยู่ใน ACM.S.ui.dlg = { type, form, error, busy, ... } (ไม่บันทึกลงไฟล์) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions;
  var DLG = (ACM.dialogs = {});
  var ADD_TABS = ['Name:Password', 'Cookie', 'Roblox login', 'Import file'];
  var MAX_FILE = 5 * 1024 * 1024;

  function dlg() { return ACM.S && ACM.S.ui.dlg; }

  DLG.open = function (type, props, focusId) {
    if (ACM.hideRevealed) ACM.hideRevealed();
    var d = { type: type, error: '', busy: false };
    Object.keys(props || {}).forEach(function (k) { d[k] = props[k]; });
    ACM.S.ui.dlg = d;
    ACM._focusId = focusId || null;
    ACM.render();
  };
  DLG.close = function () {
    if (ACM.login && ACM.login.stop) ACM.login.stop(); // ปิดหน้าต่างล็อกอิน Roblox ที่ค้างอยู่ด้วย
    ACM.S.ui.dlg = null; ACM.render();
  };

  function fail(d, msg) { d.error = msg; d.busy = false; ACM.render(); }

  /* ------------------------------------------------------------------ โครง modal */
  function modal(title, body, foot, wide) {
    return '<div class="overlay" data-overlay><div class="modal' + (wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="dlg-title">' +
      '<div class="modal-head"><h2 id="dlg-title">' + esc(title) + '</h2><button type="button" class="icon-btn" style="width:32px;height:32px" aria-label="Close" data-act="closeDlg">' + ic('close', 18) + '</button></div>' +
      body + '<div class="modal-foot">' + foot + '</div></div></div>';
  }
  function errBox(d) {
    return '<div class="form-err" id="dlg-err" role="alert"' + (d.error ? '' : ' hidden') + '>' + esc(d.error) + '</div>';
  }
  function cancelBtn(d) { return '<button type="button" class="btn"' + (d.busy ? ' disabled' : '') + ' data-act="closeDlg">Cancel</button>'; }
  function primaryBtn(d, act, icon, label, danger) {
    return '<button type="button" class="btn ' + (danger ? 'danger-solid' : 'primary') + '"' + (d.busy ? ' disabled' : '') + ' data-act="' + act + '">' + (icon ? ic(icon, 16) : '') + esc(d.busy ? 'Working…' : label) + '</button>';
  }
  function groupList() {
    return '<datalist id="dl-groups">' + D.groups().map(function (g) { return '<option value="' + esc(g.name) + '">'; }).join('') + '</datalist>';
  }

  // ให้ไฟล์อื่น (launch.js / groupmap.js) ใช้โครงเดียวกัน
  DLG.modal = modal; DLG.errBox = errBox; DLG.cancelBtn = cancelBtn; DLG.primaryBtn = primaryBtn; DLG.fail = fail; DLG.groupDatalist = groupList;
  DLG.types = {};    // type -> function (d) => html
  DLG.PRIMARY = {};  // type -> ชื่อ action ที่ Enter ใน ช่องกรอก จะเรียก

  // ช่องเลือกแมพโปรด (กรอกชื่อ+ลิงก์ให้) แสดงเมื่อมีแมพโปรดอย่างน้อย 1 อัน
  function favRow() {
    if (!ACM.S.store.maps.length) return '';
    return '<div style="grid-column:1/-1">' + U.field('fav', 'Fill from a favorite map', U.favSelect('f-fav', 'favPick', 'Fill the map fields from a favorite map')) + '</div>';
  }

  /* ------------------------------------------------------------------ เพิ่มบัญชี */
  function summaryHtml(items) {
    if (!items.length) return '<span class="muted">Nothing to add yet.</span>';
    var c = D.classify(items), parts = ['<b class="ok">' + c.ok.length + ' ready</b>'], detail = [];
    if (c.dup.length) {
      parts.push('<span class="warn">' + c.dup.length + ' duplicate' + (c.dup.length > 1 ? 's' : '') + '</span>');
      detail.push('Already saved or repeated: ' + c.dup.slice(0, 4).map(function (x) { return x.name; }).join(', ') + (c.dup.length > 4 ? '…' : ''));
    }
    if (c.invalid.length) {
      parts.push('<span class="bad">' + c.invalid.length + ' invalid</span>');
      detail.push('Invalid username: ' + c.invalid.slice(0, 3).map(function (x) { return x.name || '(empty)'; }).join(', ') + (c.invalid.length > 3 ? '…' : ''));
    }
    return parts.join(' · ') + detail.map(function (t) { return '<div class="muted small">' + esc(t) + '</div>'; }).join('');
  }

  function addCommon(f) {
    return '<div class="grid2" style="margin-top:14px">' +
      U.field('group', 'Group (optional)', U.text('group', f.group, { max: 24, list: 'dl-groups', ph: 'e.g. Main' })) +
      U.field('tags', 'Tags (comma separated)', U.text('tags', f.tags, { ph: 'e.g. farm, alt' })) +
      favRow() +
      U.field('mapName', 'Saved map (optional)', U.text('mapName', f.mapName, { max: 40, ph: 'e.g. Blox Fruits' })) +
      U.field('mapTarget', 'Place ID or Roblox link', U.text('mapTarget', f.mapTarget, { ph: 'e.g. 2753915549' })) + '</div>' + groupList();
  }

  function addDlg(d) {
    var f = d.form, h = '<div style="padding:0 20px">' + U.seg(ADD_TABS, f.tab, 'addTab', null, 'How to add') + '</div><div class="modal-body">';
    if (f.tab === 'Name:Password') {
      h += U.field('text', 'Accounts, one per line', U.area('text', f.text, 6, { ph: 'username:password\nusername2:password2\nusername3   (no password yet)' })) +
        '<div class="sum" id="add-sum">' + summaryHtml(D.parseLines(f.text)) + '</div>' +
        '<p class="note">With a password: a Roblox window opens for each account and fills it in. You only do the captcha or 2-step code if Roblox asks. Passwords are encrypted with Windows DPAPI. Only add accounts you own.</p>';
    } else if (f.tab === 'Cookie') {
      h += '<div class="grid2">' + U.field('user', 'Username', U.text('user', f.user, { max: 20, ph: 'Account username' })) +
        U.field('cookie', 'Account cookie', U.text('cookie', f.cookie, { type: 'password', ph: 'Paste the .ROBLOSECURITY value' })) + '</div>' +
        '<p class="note">One account at a time. The cookie is hidden while you type, saved encrypted with Windows DPAPI and never written to logs or exports. Roblox checks it the first time you launch. Only add accounts you own.</p>';
    } else if (f.tab === 'Roblox login') {
      h += ACM.login.addTab();
    } else if (!f.file) {
      h += '<div class="drop" data-drop>' + ic('file', 26) + '<div style="font-size:13px">Drop a .txt, .csv or .json file here</div>' +
        '<button type="button" class="btn sm" data-act="chooseFile">Choose file</button>' +
        '<small class="muted" style="padding:0 16px">.txt: username:password per line · .csv / .json: columns username, password, group, tags, note, description, map_name, map_target, pinned</small></div>';
    } else {
      var items = f.file.items, c = D.classify(items), pv = '';
      items.slice(0, 6).forEach(function (it, i) {
        var st = c.status[i];
        pv += '<tr><td class="ell">' + esc(it.name || '(empty)') + '</td><td class="ell">' + esc(it.group || '—') + '</td><td>' + (it.password || it.cookie ? 'Yes' : '—') + '</td>' +
          '<td><span class="chk ' + st + '">' + (st === 'ok' ? 'Ready' : st === 'dup' ? 'Duplicate' : 'Invalid') + '</span></td></tr>';
      });
      h += '<div class="filebox"><div class="fb-head">' + ic('file', 18) + '<b class="ell">' + esc(f.file.name) + '</b><span class="muted">' + items.length + ' rows</span>' +
        '<button type="button" class="btn sm" data-act="chooseFile">Choose another</button></div>' +
        '<table class="tbl mini"><thead><tr><th scope="col" style="width:34%">Username</th><th scope="col" style="width:24%">Group</th><th scope="col" style="width:16%">Password</th><th scope="col">Status</th></tr></thead><tbody>' + pv + '</tbody></table>' +
        (items.length > 6 ? '<div class="muted small" style="padding:6px 12px 0">…and ' + (items.length - 6) + ' more</div>' : '') +
        '<div class="sum" style="padding:8px 12px 10px">' + summaryHtml(items) + '</div></div>';
    }
    h += addCommon(f) + (f.tab === 'Import file' ? '<p class="note">Rows in the file keep their own group, tags and map. These fields fill in the blanks.</p>' : '') + errBox(d) + '</div>';
    var disabled = d.busy;
    var foot = f.tab === 'Roblox login' ? cancelBtn(d) : cancelBtn(d) + primaryBtn({ busy: disabled }, 'submitAdd', 'plus', 'Add accounts');
    return modal('Add Account', h, foot, f.tab === 'Import file' && f.file);
  }

  /* ------------------------------------------------------------------ แก้ไขบัญชี */
  function editDlg(d) {
    var a = D.byId(d.id);
    if (!a) { ACM.S.ui.dlg = null; return ''; }
    var f = d.form, hasPw = !!a.secret.pw, hasCk = !!a.secret.cookie;
    var h = '<div class="modal-body scroll"><div class="grid2">' +
      U.field('name', 'Username', U.text('name', f.name, { max: 20 })) +
      U.field('group', 'Group', U.text('group', f.group, { max: 24, list: 'dl-groups', ph: 'No group' })) +
      U.field('tags', 'Tags (comma separated)', U.text('tags', f.tags, { ph: 'e.g. farm, alt' })) +
      '<div class="field"><span>Favorite</span>' + U.check('pinned', f.pinned, 'Pin to the top of the list') + '</div>' +
      favRow() +
      U.field('mapName', 'Saved map', U.text('mapName', f.mapName, { max: 40, ph: 'e.g. Blox Fruits' })) +
      U.field('mapTarget', 'Place ID or Roblox link', U.text('mapTarget', f.mapTarget, { ph: 'e.g. 2753915549' })) + '</div>' +
      '<div style="margin-top:12px">' + U.field('note', 'Note (shown in the list)', U.text('note', f.note, { max: 200, ph: 'Short reminder' })) + '</div>' +
      '<div style="margin-top:12px">' + U.field('description', 'Description', U.area('description', f.description, 3, { max: 1000, ph: 'Longer details about this account' })) + '</div>' +
      '<div class="avedit"><span class="lbl">Roblox profile</span><div class="grid2">' +
      U.field('robloxId', 'Roblox user ID', U.text('robloxId', f.robloxId, { max: 15, ph: 'Not set' }), 'Numbers only. Needed to show this account\'s Roblox details') +
      '<div class="field"><span>&nbsp;</span><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm"' + (d.idBusy || ACM.rbx.blocked(a) ? ' disabled' : '') + ' data-act="lookupId">' + ic('search', 15) + (d.idBusy ? 'Looking…' : 'Find from username') + '</button>' +
      '<button type="button" class="btn sm"' + (ACM.rbx.validId(f.robloxId) ? '' : ' disabled') + ' data-act="copyIdLink">' + ic('file', 15) + 'Copy link</button>' +
      '<button type="button" class="btn sm"' + (ACM.rbx.validId(f.robloxId) ? '' : ' disabled') + ' data-act="openIdLink">' + ic('focus', 15) + 'Open</button></div></div></div>' +
      U.check('noFetch', f.noFetch, 'Do not get data from Roblox for this account') + '</div>' +
      '<div class="avedit"><span class="lbl">Avatar picture</span><div class="avrow">' + U.avatar({ name: f.name || a.name, avatar: f.avatar }, 'xl') +
      '<div><button type="button" class="btn sm" data-act="pickAvatar">' + ic('upload', 15) + 'Choose image</button> ' +
      '<button type="button" class="btn sm"' + (d.avBusy || ACM.rbx.blocked(a) || f.noFetch || !ACM.rbx.validId(f.robloxId) ? ' disabled' : '') + ' data-act="useRobloxAvatar">' + ic('user', 15) + (d.avBusy ? 'Loading…' : 'Use Roblox picture') + '</button> ' +
      (f.avatar ? '<button type="button" class="btn sm ghost" data-act="clearAvatar">Remove</button>' : '') +
      '<div class="muted small" style="margin-top:6px">Saved only on this PC. “Use Roblox picture” needs the user ID above</div></div></div></div>' +
      '<div class="creds"><div class="lbl">Credentials (stored encrypted)</div><div class="grid2">' +
      '<div>' + U.field('newPassword', 'Password', U.text('newPassword', f.newPassword, { type: 'password', ph: hasPw ? 'Saved · type to replace' : 'Not saved', disabled: f.clearPassword }),
        hasPw && a.pwChangedAt ? 'Last changed ' + D.isoDate(a.pwChangedAt) : '') + (hasPw ? U.check('clearPassword', f.clearPassword, 'Remove saved password') : '') + '</div>' +
      '<div>' + U.field('newCookie', 'Cookie', U.text('newCookie', f.newCookie, { type: 'password', ph: hasCk ? 'Saved · paste to replace' : 'Not saved', disabled: f.clearCookie }),
        'Never shown after saving') + (hasCk ? U.check('clearCookie', f.clearCookie, 'Remove saved cookie') : '') + '</div></div>' + ACM.login.editBlock(a) + '</div>' +
      errBox(d) + '</div>' + groupList();
    var foot = '<button type="button" class="btn danger"' + (d.busy ? ' disabled' : '') + ' data-act="askDeleteOne">' + ic('trash', 15) + 'Delete</button><div style="flex:1"></div>' +
      cancelBtn(d) + primaryBtn(d, 'submitEdit', 'check', 'Save changes');
    return modal('Edit ' + a.name, h, foot, true);
  }

  /* ------------------------------------------------------------------ แก้หลายบัญชี */
  function bulkDlg(d) {
    var f = d.form, n = d.ids.length;
    var h = '<div class="modal-body scroll"><p class="note" style="margin:0 0 12px">Changing <b>' + n + '</b> account' + (n > 1 ? 's' : '') + '. Leave a field empty to keep what each account has now.</p><div class="grid2">' +
      '<div>' + U.field('group', 'Set group', U.text('group', f.group, { max: 24, list: 'dl-groups', ph: 'No change', disabled: f.clearGroup })) + U.check('clearGroup', f.clearGroup, 'Remove from group') + '</div>' +
      '<div>' + U.field('note', 'Set note', U.text('note', f.note, { max: 200, ph: 'No change', disabled: f.clearNote })) + U.check('clearNote', f.clearNote, 'Clear note') + '</div>' +
      U.field('addTags', 'Add tags', U.text('addTags', f.addTags, { ph: 'comma separated' })) +
      U.field('removeTags', 'Remove tags', U.text('removeTags', f.removeTags, { ph: 'comma separated' })) +
      (f.clearMap ? '' : favRow()) +
      '<div>' + U.field('mapName', 'Set saved map', U.text('mapName', f.mapName, { max: 40, ph: 'No change', disabled: f.clearMap })) + '</div>' +
      '<div>' + U.field('mapTarget', 'Place ID or link', U.text('mapTarget', f.mapTarget, { ph: 'No change', disabled: f.clearMap })) + '</div></div>' +
      U.check('clearMap', f.clearMap, 'Remove the saved map') +
      '<div style="margin-top:12px"><div class="muted" style="font-size:12px;font-weight:600;margin-bottom:6px">Favorite</div>' +
      U.seg([['keep', 'No change'], ['pin', 'Pin'], ['unpin', 'Unpin']], f.pin, 'bulkPin', null, 'Pin') + '</div>' + errBox(d) + '</div>' + groupList();
    return modal('Edit ' + n + ' accounts', h, cancelBtn(d) + primaryBtn(d, 'submitBulk', 'check', 'Apply to ' + n), false);
  }

  /* ------------------------------------------------------------------ ส่งออก */
  function exportSets() {
    var filtered = D.view('acc');
    return { All: D.list(), Filtered: filtered, Selected: D.selected(filtered) };
  }
  function exportDlg(d) {
    var f = d.form, sets = exportSets();
    var h = '<div class="modal-body"><div class="grid2"><div><div class="muted lbl2">Format</div>' + U.seg(['CSV', 'JSON'], f.format, 'expFormat', null, 'Format') + '</div>' +
      '<div><div class="muted lbl2">Which accounts</div>' + U.seg([['All', 'All (' + sets.All.length + ')'], ['Filtered', 'Shown (' + sets.Filtered.length + ')'], ['Selected', 'Selected (' + sets.Selected.length + ')']], f.scope, 'expScope', null, 'Scope') + '</div></div>' +
      '<div class="safe-box">' + ic('shield', 18) + '<div><b>Passwords and cookies are never exported.</b><span>The file holds usernames, groups, tags, notes, maps and dates. It is saved in <span class="mono">Documents\\Skibidi Super X Account Manager\\Exports</span>. An encrypted export that includes passwords arrives with Backup on Day 6.</span></div></div>' + errBox(d) + '</div>';
    return modal('Export accounts', h, cancelBtn(d) + primaryBtn(d, 'submitExport', 'download', 'Export'), false);
  }

  /* ------------------------------------------------------------------ ยืนยัน */
  function confirmDlg(d) {
    var h = '<div class="modal-body"><p style="margin:0;font-size:14px;line-height:1.6">' + d.body + '</p>' + errBox(d) + '</div>';
    return modal(d.title, h, cancelBtn(d) + primaryBtn(d, 'confirmYes', d.icon || 'trash', d.label || 'Confirm', d.danger), false);
  }

  DLG.render = function (S) {
    var d = S.ui.dlg;
    if (!d) return '';
    if (d.type === 'add') return addDlg(d);
    if (d.type === 'edit') return editDlg(d);
    if (d.type === 'bulk') return bulkDlg(d);
    if (d.type === 'export') return exportDlg(d);
    if (d.type === 'confirm') return confirmDlg(d);
    if (DLG.types[d.type]) return DLG.types[d.type](d);
    return '';
  };
  var PRIMARY = DLG.PRIMARY;
  PRIMARY.add = 'submitAdd'; PRIMARY.edit = 'submitEdit'; PRIMARY.bulk = 'submitBulk'; PRIMARY.export = 'submitExport'; PRIMARY.confirm = 'confirmYes';

  /* ------------------------------------------------------------------ ตัวช่วยไฟล์/รูป */
  function pickFile(accept, cb) {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = accept;
    inp.onchange = function () { var f = inp.files && inp.files[0]; if (f) cb(f); };
    inp.click();
  }
  function shrinkImage(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > 8 * 1024 * 1024) return reject(new Error('Image is larger than 8 MB'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), c = document.createElement('canvas');
          if (!s) throw new Error('empty image');
          c.width = c.height = 96;
          var g = c.getContext('2d');
          g.fillStyle = '#1b1b22'; g.fillRect(0, 0, 96, 96);
          g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 96, 96);
          resolve(c.toDataURL('image/jpeg', 0.85));
        } catch (e) { reject(new Error('Could not read this image')); }
        URL.revokeObjectURL(url);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Could not read this image')); };
      img.src = url;
    });
  }
  DLG.readImport = function (file) {
    var d = dlg();
    if (!d || d.type !== 'add') return;
    if (file.size > MAX_FILE) return fail(d, 'File is larger than 5 MB');
    file.text().then(function (text) {
      var r = D.parseImport(file.name, text);
      if (r.error) return fail(d, r.error);
      if (!r.items.length) return fail(d, 'No accounts found in this file');
      d.form.file = { name: file.name, items: r.items };
      d.error = '';
      ACM.render();
    }).catch(function () { fail(d, 'Could not read this file'); });
  };

  /* ------------------------------------------------------------------ actions */
  A.closeDlg = function () { var d = dlg(); if (d && !d.busy) DLG.close(); };

  // เพิ่ม
  A.openAdd = function (tab) {
    var t = ADD_TABS.indexOf(tab) >= 0 ? tab : 'Name:Password';
    DLG.open('add', { form: { tab: t, text: '', user: '', cookie: '', group: '', tags: '', mapName: '', mapTarget: '', file: null } }, t === 'Name:Password' ? 'f-text' : t === 'Cookie' ? 'f-user' : null);
  };
  A.addTab = function (t) { var d = dlg(); if (!d || d.busy) return; d.form.tab = t; d.error = ''; ACM._focusId = t === 'Name:Password' ? 'f-text' : t === 'Cookie' ? 'f-user' : null; ACM.render(); };
  A.chooseFile = function () { pickFile('.txt,.csv,.tsv,.json,text/plain,text/csv,application/json', DLG.readImport); };
  A.submitAdd = function () {
    var d = dlg(); if (!d || d.busy) return;
    if (d.form.tab === 'Roblox login') return A.loginAdd();
    var f = d.form, items;
    if (f.tab === 'Name:Password') items = D.parseLines(f.text);
    else if (f.tab === 'Cookie') {
      var ck = D.cleanCookie(f.cookie);
      if (!D.validCookie(ck)) return fail(d, 'That does not look like a cookie (one line, no spaces, at least 60 characters)');
      items = [{ name: f.user, cookie: ck }];
    } else {
      if (!f.file) return fail(d, 'Choose a file first');
      items = f.file.items;
    }
    if (!items.length) return fail(d, 'Nothing to add yet');
    if (!D.validTarget(f.mapTarget)) return fail(d, 'Map target must be a Place ID (digits) or an https://…roblox.com link');
    if (!D.classify(items).ok.length) {
      var c0 = D.classify(items);
      return fail(d, c0.dup.length ? 'Nothing added: ' + c0.dup.length + ' already saved (' + c0.dup.slice(0, 3).map(function (x) { return x.name; }).join(', ') + ')' : 'Nothing added: ' + (c0.invalid[0] ? c0.invalid[0].reason : 'no valid username'));
    }
    d.busy = true; d.error = ''; ACM.render();
    D.add(items, { group: f.group, tags: f.tags, mapName: f.mapName, mapTarget: f.mapTarget }).then(function (r) {
      var msg = 'Added ' + r.added + ' account' + (r.added > 1 ? 's' : '');
      if (r.dup.length) msg += ' · skipped ' + r.dup.length + ' duplicate' + (r.dup.length > 1 ? 's' : '');
      if (r.invalid.length) msg += ' · ' + r.invalid.length + ' invalid';
      if (r.badCookies) msg += ' · ' + r.badCookies + ' bad cookie' + (r.badCookies > 1 ? 's' : '') + ' ignored';
      if (r.ignoredTargets) msg += ' · ' + r.ignoredTargets + ' map link' + (r.ignoredTargets > 1 ? 's' : '') + ' ignored';
      ACM.S.ui.dlg = null;
      ACM.toast(msg);
      ACM.login.queue(r.ids); // บัญชีที่มีรหัสผ่าน: เปิดหน้าล็อกอินแล้วกรอกให้ทีละบัญชี
    }).catch(function (e) { fail(d, ACM.errText(e)); });
  };

  // แก้ไข
  A.openEdit = function (id) {
    var a = D.byId(id);
    if (!a) return;
    DLG.open('edit', {
      id: id,
      form: { name: a.name, group: a.group, tags: a.tags.join(', '), note: a.note, description: a.description, mapName: a.mapName, mapTarget: a.mapTarget, pinned: a.pinned, avatar: a.avatar, newPassword: '', newCookie: '', clearPassword: false, clearCookie: false,
        robloxId: a.robloxId ? String(a.robloxId) : '', noFetch: !!a.noFetch }
    }, 'f-name');
  };
  A.pickAvatar = function () {
    var d = dlg();
    if (!d || d.type !== 'edit') return;
    pickFile('image/png,image/jpeg,image/webp,image/gif', function (file) {
      shrinkImage(file).then(function (url) { d.form.avatar = url; d.error = ''; ACM.render(); }).catch(function (e) { fail(d, ACM.errText(e)); });
    });
  };
  A.clearAvatar = function () { var d = dlg(); if (d) { d.form.avatar = ''; ACM.render(); } };
  // หา User ID จากชื่อ (ใช้ชื่อที่พิมพ์อยู่ในช่อง Username ของหน้าต่างนี้)
  A.lookupId = function () {
    var d = dlg();
    if (!d || d.type !== 'edit' || d.idBusy) return;
    var name = D.str(d.form.name, 20);
    d.idBusy = true; d.error = ''; ACM.render();
    ACM.rbx.lookupByName(name).then(function (r) {
      if (String(r.name).toLowerCase() !== name.toLowerCase()) throw { code: 'not_found', message: 'Roblox answered with a different name (' + r.name + '). Check the username' };
      d.form.robloxId = String(r.id); d.idBusy = false; ACM.render();
    }).catch(function (e) { d.idBusy = false; fail(d, ACM.rbx.errMsg(e)); });
  };
  A.copyIdLink = function () {
    var d = dlg(); if (!d || d.type !== 'edit') return;
    ACM.rbx.copyLink(ACM.rbx.validId(d.form.robloxId)).then(function () { ACM.toast('Profile link copied'); }, function (e) { fail(d, ACM.rbx.errMsg(e)); });
  };
  A.openIdLink = function () {
    var d = dlg(); if (!d || d.type !== 'edit') return;
    ACM.rbx.openLink(ACM.rbx.validId(d.form.robloxId)).catch(function (e) { fail(d, ACM.rbx.errMsg(e)); });
  };
  A.useRobloxAvatar = function () {
    var d = dlg(); if (!d || d.type !== 'edit' || d.avBusy) return;
    var uid = ACM.rbx.validId(d.form.robloxId);
    if (!uid) return fail(d, 'Enter the Roblox user ID first');
    d.avBusy = true; d.error = ''; ACM.render();
    ACM.rbx.avatarFor(uid, false).then(function (r) { d.form.avatar = r.jpg; d.avBusy = false; ACM.render(); }).catch(function (e) { d.avBusy = false; fail(d, ACM.rbx.errMsg(e)); });
  };
  A.submitEdit = function () {
    var d = dlg(); if (!d || d.busy) return;
    d.busy = true; d.error = ''; ACM.render();
    D.update(d.id, d.form).then(function (a) {
      ACM.S.ui.dlg = null;
      ACM.toast('Saved ' + a.name);
    }).catch(function (e) { fail(d, ACM.errText(e)); });
  };

  // แก้หลายบัญชี
  A.openBulk = function () {
    var ids = D.selected(D.view('acc')).map(function (a) { return a.id; });
    if (!ids.length) return ACM.toast('Select at least one account first');
    DLG.open('bulk', { ids: ids, form: { group: '', clearGroup: false, note: '', clearNote: false, addTags: '', removeTags: '', mapName: '', mapTarget: '', clearMap: false, pin: 'keep' } }, 'f-group');
  };
  A.bulkPin = function (v) { var d = dlg(); if (d) { d.form.pin = v; ACM.render(); } };
  A.submitBulk = function () {
    var d = dlg(); if (!d || d.busy) return;
    if (!D.validTarget(d.form.mapTarget)) return fail(d, 'Map target must be a Place ID (digits) or an https://…roblox.com link');
    var n = D.bulk(d.ids, d.form);
    ACM.S.ui.dlg = null;
    ACM.toast('Updated ' + n + ' account' + (n === 1 ? '' : 's'));
  };

  // ส่งออก
  A.openExport = function () {
    var sets = exportSets();
    var scope = sets.Selected.length ? 'Selected' : (D.filtersActive() ? 'Filtered' : 'All');
    DLG.open('export', { form: { format: 'CSV', scope: scope } });
  };
  A.expFormat = function (v) { var d = dlg(); if (d) { d.form.format = v; ACM.render(); } };
  A.expScope = function (v) { var d = dlg(); if (d) { d.form.scope = v; ACM.render(); } };
  A.submitExport = function () {
    var d = dlg(); if (!d || d.busy) return;
    var rows = exportSets()[d.form.scope] || [];
    if (!rows.length) return fail(d, 'There are no accounts in this choice');
    var isCsv = d.form.format === 'CSV';
    var content = isCsv ? D.toCsv(rows) : D.toJson(rows);
    d.busy = true; d.error = ''; ACM.render();
    ACM.api.exportFile('accounts-' + D.isoDate() + (isCsv ? '.csv' : '.json'), content).then(function (path) {
      ACM.log('Account', '', 'Exported ' + rows.length + ' account' + (rows.length > 1 ? 's' : '') + ' to ' + d.form.format);
      ACM.S.ui.dlg = null;
      ACM.toast('Exported ' + rows.length + ' account' + (rows.length > 1 ? 's' : '') + ' → ' + path);
    }).catch(function (e) { fail(d, ACM.errText(e)); });
  };

  // ลบ (ยืนยันก่อนเสมอ)
  function askDelete(ids) {
    var names = ids.map(function (id) { var a = D.byId(id); return a ? a.name : ''; }).filter(Boolean);
    if (!names.length) return;
    var list = names.slice(0, 5).map(function (n) { return '<b>' + esc(n) + '</b>'; }).join(', ') + (names.length > 5 ? ' and ' + (names.length - 5) + ' more' : '');
    DLG.open('confirm', {
      title: names.length === 1 ? 'Delete this account?' : 'Delete ' + names.length + ' accounts?',
      body: 'This removes ' + list + ' from the list, together with the saved password and cookie. This cannot be undone.',
      label: 'Delete', danger: true, icon: 'trash', act: 'doDelete', ids: ids
    });
  }
  A.askDeleteSel = function () {
    var ids = D.selected(D.view('acc')).map(function (a) { return a.id; });
    if (!ids.length) return ACM.toast('Select at least one account first');
    askDelete(ids);
  };
  A.askDeleteOne = function () { var d = dlg(); if (d && d.type === 'edit') askDelete([d.id]); };
  A.doDelete = function (ids) {
    var n = D.remove(ids);
    ACM.S.ui.dlg = null;
    ACM.toast('Deleted ' + n + ' account' + (n === 1 ? '' : 's'));
  };
  A.confirmYes = function () {
    var d = dlg();
    if (!d || d.type !== 'confirm' || d.busy) return;
    if (A[d.act]) A[d.act](d.ids);
  };

  /* ------------------------------------------------------------------ ช่องกรอก / checkbox ของฟอร์ม */
  // พิมพ์แล้ว "ไม่ render ใหม่" เพื่อไม่ให้ช่องกรอกกระตุก (อัปเดตเฉพาะสรุปของหน้าเพิ่มบัญชี)
  ACM.inputs.form = function (v, el, e, field) {
    var d = dlg();
    if (!d || !d.form) return;
    d.form[field] = v;
    if (field === 'robloxId' && d.type === 'edit') ACM.render();   // ปุ่มคัดลอก/เปิดลิงก์/ใช้รูปจาก Roblox เปิดใช้ได้ทันทีที่มี ID
    if (field === 'target') d.form.targetName = ''; // ลิงก์ถูกแก้เอง = ไม่ใช่แมพโปรดแล้ว
    if (d.type === 'add' && field === 'text') {
      var box = document.getElementById('add-sum');
      if (box) { box.innerHTML = summaryHtml(D.parseLines(v)); ACM.i18n.apply(box); }
    }
  };
  // เลือกแมพโปรด -> กรอกชื่อ+ลิงก์ลงฟอร์มที่เปิดอยู่ (ฟอร์ม Launch ใช้ช่อง target ฟอร์มอื่นใช้ mapName/mapTarget)
  ACM.changes.favPick = function (_, el) {
    var d = dlg(), m = D.favById(el.value);
    if (!d || !d.form || !m) return;
    d.error = '';
    if ('target' in d.form) { d.form.target = m.target; d.form.targetName = m.name; }
    else { d.form.mapName = m.name; d.form.mapTarget = m.target; }
    ACM.render();
  };
  ACM.changes.form = function (field, el) {
    var d = dlg();
    if (!d || !d.form) return;
    d.form[field] = el.type === 'checkbox' ? el.checked : el.value;
    ACM.render();
  };

  /* ------------------------------------------------------------------ คีย์บอร์ด: Esc ปิด, Enter ยืนยัน, Tab วนอยู่ในหน้าต่าง */
  document.addEventListener('keydown', function (e) {
    var d = dlg();
    if (!d) return;
    if (e.key === 'Escape') { if (!d.busy) DLG.close(); return; }
    if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT' && /^(text|password)$/.test(e.target.type) && PRIMARY[d.type]) {
      e.preventDefault();
      A[PRIMARY[d.type]]();
      return;
    }
    if (e.key === 'Tab') {
      var m = document.querySelector('.modal');
      if (!m) return;
      var f = Array.prototype.filter.call(m.querySelectorAll('button, input, select, textarea, [href]'), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (!m.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ------------------------------------------------------------------ ลากไฟล์วาง (ต้องปิด dragDropEnabled ใน tauri.conf.json) */
  function overZone(e) { return e.target && e.target.closest ? e.target.closest('[data-drop]') : null; }
  document.addEventListener('dragover', function (e) {
    e.preventDefault(); // กัน WebView เปิดไฟล์ที่ลากมาวางทับทั้งหน้า
    var z = overZone(e);
    if (z) z.classList.add('over');
  });
  document.addEventListener('dragleave', function (e) { var z = overZone(e); if (z) z.classList.remove('over'); });
  document.addEventListener('drop', function (e) {
    e.preventDefault();
    var z = overZone(e);
    if (!z) return;
    z.classList.remove('over');
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) DLG.readImport(f);
  });
})();
