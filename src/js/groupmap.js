/* หน้าต่างสร้าง/แก้ "กลุ่ม" และ "แมพโปรด" (วันที่ 3)
   กลุ่ม = ชื่อ + สี + แมพเริ่มต้น + ดีเลย์ + รายชื่อสมาชิก (บัญชียังเก็บชื่อกลุ่มเป็นข้อความเหมือนเดิม)
   แมพโปรด = ชื่อ + หมวด + Place ID/ลิงก์ (รวมลิงก์เซิร์ฟเวอร์ส่วนตัว) + โน้ต */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, DLG = ACM.dialogs;
  var MEMBER_LIMIT = 300;

  function dlg() { return ACM.S && ACM.S.ui.dlg; }
  function sortedAccounts() {
    return D.list().slice().sort(function (a, b) { return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
  }

  /* ------------------------------------------------------------------ กลุ่ม */
  function groupDlg(d) {
    var f = d.form, editing = !!d.orig;
    var all = sortedAccounts(), shown = all.slice(0, MEMBER_LIMIT);
    var count = Object.keys(f.members).filter(function (k) { return f.members[k]; }).length;

    var sw = '<button type="button" class="sw-c auto' + (!f.color ? ' on' : '') + '" aria-pressed="' + !f.color + '" data-act="gColor" data-arg="">Auto</button>';
    D.GROUP_COLORS.forEach(function (c) {
      sw += '<button type="button" class="sw-c' + (f.color === c ? ' on' : '') + '" style="background:' + c + '" aria-label="Colour ' + c + '" aria-pressed="' + (f.color === c) + '" data-act="gColor" data-arg="' + c + '"></button>';
    });

    var rows = '';
    shown.forEach(function (a) {
      var other = a.group && a.group.toLowerCase() !== D.key(f.name) && a.group.toLowerCase() !== D.key(d.orig || '') ? 'now in ' + a.group : '';
      rows += '<label class="lrow"><input type="checkbox" id="gm-' + esc(a.id) + '"' + (f.members[a.id] ? ' checked' : '') + ' data-change="gMember" data-arg="' + esc(a.id) + '">' +
        U.avatar(a) + '<span class="ell" style="flex:1;min-width:0"><b class="ell mk" style="display:block">' + esc(a.name) + '</b>' + (other ? '<small class="muted">' + esc(other) + '</small>' : '') + '</span></label>';
    });

    var h = '<div class="modal-body scroll"><div class="grid2">' +
      '<div style="grid-column:1/-1">' + U.field('name', 'Group name', U.text('name', f.name, { max: 24, ph: 'e.g. Farm accounts' })) + '</div>' +
      '<div style="grid-column:1/-1"><div class="lbl2" style="color:var(--muted-2);font-size:12px;font-weight:600;margin-bottom:8px">Colour</div><div class="swatches" role="group" aria-label="Group colour">' + sw + '</div></div>' +
      (ACM.S.store.maps.length ? '<div style="grid-column:1/-1">' + U.field('fav', 'Default map · fill from a favorite', U.favSelect('f-fav', 'favPick', 'Fill the default map from a favorite map')) + '</div>' : '') +
      U.field('mapName', 'Default map name', U.text('mapName', f.mapName, { max: 40, ph: 'e.g. Blox Fruits' })) +
      U.field('mapTarget', 'Place ID or Roblox link', U.text('mapTarget', f.mapTarget, { ph: 'e.g. 2753915549' })) +
      '<div style="grid-column:1/-1">' + U.field('delay', 'Wait between accounts (seconds)', U.text('delay', f.delay, { ph: 'Default (' + D.cleanDelay(ACM.S.store.settings.launchDelay) + ' s from Settings)' }),
        'Leave empty to use the default. ' + D.DELAY.min + '–' + D.DELAY.max + ' seconds') + '</div></div>' +
      '<div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between"><span style="color:var(--muted-2);font-size:12px;font-weight:600">MEMBERS · <span id="g-count">' + count + '</span> chosen</span></div>' +
      '<div class="lbox" style="margin-top:6px">' + (rows || '<div class="muted" style="padding:12px">Add accounts first, then put them in a group here.</div>') + '</div>' +
      (all.length > MEMBER_LIMIT ? '<div class="muted small" style="margin-top:6px">Showing the first ' + MEMBER_LIMIT + ' accounts. For the rest use Accounts → Edit selected → Set group.</div>' : '') +
      '<p class="note">Choosing an account that is in another group moves it here.</p>' + DLG.errBox(d) + '</div>' + DLG.groupDatalist();
    var foot = (editing ? '<button type="button" class="btn danger"' + (d.busy ? ' disabled' : '') + ' data-act="askDeleteGroup">' + ic('trash', 15) + 'Delete group</button><div style="flex:1"></div>' : '') +
      DLG.cancelBtn(d) + DLG.primaryBtn(d, 'submitGroup', 'check', editing ? 'Save group' : 'Create group');
    return DLG.modal(editing ? 'Edit group' : 'New group', h, foot, true);
  }
  DLG.types.group = groupDlg;
  DLG.PRIMARY.group = 'submitGroup';

  A.newGroup = function () {
    DLG.open('group', { orig: null, form: { name: '', color: '', mapName: '', mapTarget: '', delay: '', members: {} } }, 'f-name');
  };
  A.editGroup = function (name) {
    name = name || ACM.S.ui.group;
    var g = D.groups().filter(function (x) { return x.name === name; })[0];
    if (!g) return;
    var members = {};
    D.inGroup(g.name).forEach(function (a) { members[a.id] = true; });
    var m = g.meta;
    DLG.open('group', {
      orig: g.name,
      form: { name: g.name, color: m ? m.color : '', mapName: m ? m.mapName : '', mapTarget: m ? m.mapTarget : '', delay: m && m.delay != null ? String(m.delay) : '', members: members }
    }, 'f-name');
  };
  A.gColor = function (c) { var d = dlg(); if (d && d.type === 'group') { d.form.color = c || ''; ACM.render(); } };
  ACM.changes.gMember = function (id, el) {
    var d = dlg();
    if (!d || d.type !== 'group') return;
    d.form.members[id] = el.checked;
    var n = Object.keys(d.form.members).filter(function (k) { return d.form.members[k]; }).length;
    var c = document.getElementById('g-count');
    if (c) c.textContent = String(n);
  };
  A.submitGroup = function () {
    var d = dlg();
    if (!d || d.type !== 'group' || d.busy) return;
    var f = d.form, meta;
    // ถ้าแก้ไขแล้วบัญชีเกิน MEMBER_LIMIT ที่ไม่ได้แสดงในรายการ ต้องไม่ถูกถอดออกจากกลุ่มโดยไม่รู้ตัว
    var hidden = sortedAccounts().slice(MEMBER_LIMIT);
    var members = Object.keys(f.members).filter(function (k) { return f.members[k]; });
    if (d.orig) hidden.forEach(function (a) { if (a.group && a.group.toLowerCase() === D.key(d.orig) && members.indexOf(a.id) < 0) members.push(a.id); });
    try {
      meta = D.saveGroup(d.orig, { name: f.name, color: f.color, mapName: f.mapName, mapTarget: f.mapTarget, delay: f.delay, members: members });
    } catch (e) { return DLG.fail(d, ACM.errText(e)); }
    var u = ACM.S.ui;
    if (d.orig && u.fGroup && u.fGroup.toLowerCase() === D.key(d.orig)) u.fGroup = meta.name;
    u.group = meta.name;
    ACM.S.ui.dlg = null;
    ACM.toast((d.orig ? 'Saved group ' : 'Created group ') + meta.name);
  };
  A.askDeleteGroup = function () {
    var d = dlg();
    if (!d || d.type !== 'group' || !d.orig) return;
    var n = D.inGroup(d.orig).length;
    DLG.open('confirm', {
      title: 'Delete group ' + d.orig + '?',
      body: 'The group <b>' + esc(d.orig) + '</b> is removed. ' + (n ? n + ' account' + (n > 1 ? 's' : '') + ' stay in your list but will have no group.' : 'It has no accounts.') + ' The accounts themselves are not deleted.',
      label: 'Delete group', danger: true, icon: 'trash', act: 'doDeleteGroup', ids: d.orig
    });
  };
  A.doDeleteGroup = function (name) {
    D.deleteGroup(name);
    var u = ACM.S.ui;
    if (u.group && u.group.toLowerCase() === D.key(name)) u.group = '';
    if (u.fGroup && u.fGroup.toLowerCase() === D.key(name)) u.fGroup = '';
    ACM.S.ui.dlg = null;
    ACM.toast('Deleted group ' + name);
  };

  /* ------------------------------------------------------------------ แมพโปรด */
  function mapDlg(d) {
    var f = d.form, editing = !!d.id;
    var cats = D.favCategories().map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join('');
    var h = '<div class="modal-body scroll"><div class="grid2">' +
      U.field('name', 'Map name', U.text('name', f.name, { max: 40, ph: 'e.g. Blox Fruits' })) +
      U.field('category', 'Category', U.text('category', f.category, { max: 24, list: 'dl-cats', ph: 'General' })) +
      '<div style="grid-column:1/-1">' + U.field('target', 'Place ID or Roblox link', U.text('target', f.target, { ph: 'e.g. 2753915549 or a private server link' }),
        'A game page link, a private server link, or just the Place ID. Only roblox.com links are accepted') + '</div>' +
      '<div style="grid-column:1/-1">' + U.field('note', 'Note (optional)', U.text('note', f.note, { max: 100, ph: 'e.g. VIP server for farming' })) + '</div></div>' +
      '<datalist id="dl-cats">' + cats + '</datalist>' +
      '<p class="note">A private server link works like a password for that server. It is saved only on this PC and never written to the activity log.</p>' + DLG.errBox(d) + '</div>';
    var foot = (editing ? '<button type="button" class="btn danger"' + (d.busy ? ' disabled' : '') + ' data-act="askDeleteMap">' + ic('trash', 15) + 'Delete</button><div style="flex:1"></div>' : '') +
      DLG.cancelBtn(d) + DLG.primaryBtn(d, 'submitMap', 'check', editing ? 'Save map' : 'Add map');
    return DLG.modal(editing ? 'Edit favorite map' : 'New favorite map', h, foot, false);
  }
  DLG.types.map = mapDlg;
  DLG.PRIMARY.map = 'submitMap';

  A.addMap = function () {
    var cat = ACM.S.ui.mapCat || '';
    DLG.open('map', { id: null, form: { name: '', category: cat, target: '', note: '' } }, 'f-name');
  };
  A.editMap = function (id) {
    var m = D.favById(id);
    if (!m) return;
    DLG.open('map', { id: m.id, form: { name: m.name, category: m.category, target: m.target, note: m.note } }, 'f-name');
  };
  A.submitMap = function () {
    var d = dlg();
    if (!d || d.type !== 'map' || d.busy) return;
    var m;
    try { m = D.saveMap(d.id, d.form); } catch (e) { return DLG.fail(d, ACM.errText(e)); }
    ACM.S.ui.dlg = null;
    ACM.toast((d.id ? 'Saved ' : 'Added ') + m.name);
  };
  A.askDeleteMap = function () {
    var d = dlg();
    if (!d || d.type !== 'map' || !d.id) return;
    var m = D.favById(d.id);
    if (!m) return;
    DLG.open('confirm', {
      title: 'Delete this favorite map?',
      body: '<b>' + esc(m.name) + '</b> is removed from your favorites. Accounts that already have this map saved keep it.',
      label: 'Delete', danger: true, icon: 'trash', act: 'doDeleteMap', ids: m.id
    });
  };
  A.doDeleteMap = function (id) {
    D.deleteMap(id);
    ACM.S.ui.dlg = null;
    ACM.toast('Deleted the favorite map');
  };
})();
