/* หน้า Groups (วันที่ 3: สร้าง/แก้/ลบกลุ่มจริง สี แมพเริ่มต้น ดีเลย์ และ Launch ทั้งกลุ่ม)
   กลุ่มทุกกลุ่มเก็บใน store.groups; บัญชียังจำชื่อกลุ่มเป็นข้อความ (ช่อง Group) เหมือนเดิม */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions;

  function groupList() {
    var out = D.groups().map(function (g) { return { key: g.name, label: g.name, count: g.count, meta: g.meta }; });
    var none = D.ungroupedCount();
    if (none) out.push({ key: D.NONE, label: 'No group', count: none, meta: null });
    return out;
  }
  function current(list) {
    var cur = ACM.S.ui.group;
    var hit = list.filter(function (g) { return g.key === cur; })[0];
    return hit || list[0] || null;
  }
  function membersOf(key) { return key === D.NONE ? D.list().filter(function (a) { return !a.group; }) : D.inGroup(key); }

  function mapInfo(g) {
    var m = g.meta;
    if (g.key === D.NONE) return '<span class="muted">Accounts with no group use their own map</span>';
    if (!m || !m.mapTarget) return '<span class="muted">Not set · choose one in Edit group</span>';
    return ic('map', 16) + '<span class="ell">' + esc(m.mapName || 'Group map') + '</span><small class="muted mono" style="margin-left:4px">' + esc(/^\d+$/.test(m.mapTarget) ? m.mapTarget : 'link') + '</small>';
  }

  ACM.pages.groups = {
    title: 'Groups',
    sub: 'Launch whole sets of accounts together with a delay between each',

    render: function (S) {
      var list = groupList();
      var head = '<button type="button" class="btn dashed" data-act="newGroup">' + ic('plus', 16) + 'New Group</button>';
      if (!list.length) {
        return '<div class="groups"><div class="stack" style="gap:10px">' + head + '</div><div class="panel welcome">' + ic('folder', 34, 'var(--muted)') + '<h2>No groups yet</h2>' +
          '<p>Create a group, give it a colour and a default map, then launch all its accounts together.</p>' +
          '<div style="display:flex;gap:10px;justify-content:center"><button type="button" class="btn primary" data-act="newGroup">' + ic('plus', 16) + 'New Group</button>' +
          '<button type="button" class="btn" data-act="openAdd">' + ic('plus', 16) + 'Add Account</button></div></div></div>';
      }
      var cur = current(list), members = membersOf(cur.key), isNone = cur.key === D.NONE;
      var delay = isNone ? (D.cleanDelay(S.store.settings.launchDelay) || 5) : D.groupDelay(cur.key);
      var isDefaultDelay = isNone || !cur.meta || cur.meta.delay == null;
      var color = U.groupColor(isNone ? '' : cur.key);

      var h = '<div class="groups"><div class="stack" style="gap:10px">' + head;
      list.forEach(function (g) {
        h += '<button type="button" class="gcard' + (cur.key === g.key ? ' on' : '') + '" aria-pressed="' + (cur.key === g.key) + '" data-act="pickGroup" data-arg="' + esc(g.key) + '">' +
          '<span class="tile" style="color:' + U.groupColor(g.key === D.NONE ? '' : g.key) + '">' + ic('folder', 22) + '</span>' +
          '<span style="flex:1;min-width:0"><b class="ell">' + esc(g.label) + '</b><small class="ell">' + g.count + ' account' + (g.count === 1 ? '' : 's') + '</small></span>' +
          '<span style="color:var(--dim)">' + ic('chevron', 16) + '</span></button>';
      });
      h += '</div>';

      h += '<div class="panel" style="min-width:0">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid var(--line)">' +
        '<div style="display:flex;align-items:center;gap:12px;min-width:0"><span class="gdot" style="width:12px;height:12px;background:' + color + '"></span>' +
        '<h2 class="ell" style="font-size:20px;font-weight:700;line-height:1.1">' + esc(cur.label) + '</h2>' +
        '<span style="flex:none;padding:3px 10px;border-radius:12px;background:var(--line);color:var(--icon);font-size:12px;font-weight:600">' + members.length + ' account' + (members.length === 1 ? '' : 's') + '</span></div>' +
        '<div style="display:flex;gap:10px">' + (isNone ? '' : '<button type="button" class="btn" data-act="editGroup" data-arg="' + esc(cur.key) + '">' + ic('edit', 15) + 'Edit group</button>') +
        '<button type="button" class="btn primary"' + (members.length ? '' : ' disabled') + ' data-act="launchGroup">' + ic('play', 14) + 'Launch Group</button></div></div>' +

        '<div class="cols-2" style="padding:16px 18px;align-items:stretch">' +
        '<div class="minfo"><small>Default map</small><div style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:14px;font-weight:600;min-width:0">' + mapInfo(cur) + '</div></div>' +
        '<div class="minfo" style="display:flex;align-items:center;justify-content:space-between;gap:10px"><div><small>Delay between accounts</small>' +
        '<div style="margin-top:6px;font-size:14px;font-weight:600">' + delay + ' seconds' + (isDefaultDelay ? ' <small class="muted" style="font-weight:500">(default)</small>' : '') + '</div></div>' +
        '<div class="stepper"><button type="button" aria-label="Decrease delay" data-act="groupDelay" data-arg="-1">−</button><button type="button" aria-label="Increase delay" style="border-left:1px solid var(--line-3)" data-act="groupDelay" data-arg="1">+</button></div></div></div>' +

        '<div class="muted" style="padding:0 18px 6px;font-size:12px;font-weight:600;display:flex;justify-content:space-between"><span>MEMBERS</span>' +
        '<span style="font-weight:500">' + (isNone ? 'Accounts that are in no group' : 'Add or remove members with Edit group') + '</span></div>';
      if (!members.length) h += '<div class="empty" style="padding:22px 16px">No accounts in this group yet. Use <b>Edit group</b> to add some.</div>';
      members.forEach(function (a) {
        var em = D.effectiveMap(a);
        h += '<div class="member">' + U.avatar(a) +
          '<div style="flex:1;min-width:0"><b class="ell mk" style="display:block;line-height:1.25">' + esc(a.name) + '</b><small class="ell muted" style="display:block;font-size:12px">' +
          esc(em.name || (em.target ? 'Custom map' : 'No map')) + (em.source === 'group' ? ' · from group' : '') + '</small></div>' +
          '<span class="muted" style="font-size:12px">' + esc(D.ago(a.lastLaunch)) + '</span>' + U.pill(D.status(a)) +
          ACM.launchBtn(a) +
          '<button type="button" class="ibtn" aria-label="Edit ' + esc(a.name) + '" data-act="openEdit" data-arg="' + esc(a.id) + '">' + ic('edit', 16) + '</button></div>';
      });
      h += '<div style="height:6px"></div></div></div>';
      return h;
    }
  };

  A.pickGroup = function (g) { ACM.S.ui.group = g; ACM.render(); };

  A.groupDelay = function (d) {
    var cur = current(groupList());
    if (!cur) return;
    var v = Math.max(D.DELAY.min, Math.min(D.DELAY.max, (cur.key === D.NONE ? (D.cleanDelay(ACM.S.store.settings.launchDelay) || 5) : D.groupDelay(cur.key)) + Number(d)));
    if (cur.key === D.NONE) ACM.S.store.settings.launchDelay = v; else D.setGroupDelay(cur.key, v);
    ACM.save(); ACM.render();
  };

  A.launchGroup = function () {
    var cur = current(groupList());
    if (!cur) return;
    var members = membersOf(cur.key);
    if (!members.length) return ACM.toast('This group has no accounts yet');
    var delay = cur.key === D.NONE ? D.cleanDelay(ACM.S.store.settings.launchDelay) : D.groupDelay(cur.key);
    var m = cur.meta;
    ACM.launch.openDialog(members.map(function (a) { return a.id; }), {
      title: 'Launch ' + cur.label, delay: delay,
      note: m && m.mapTarget ? 'Accounts without a map of their own open the group map (' + (m.mapName || 'Group map') + ').' : ''
    });
  };
})();
