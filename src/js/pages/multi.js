/* หน้า Multi-Instance (+ Rejoin + แมพโปรด)
   วันที่ 3: เปิดเกม + แมพโปรดแบบจัดหมวด + สวิตช์ Multi-Instance (ทดลอง)
   วันที่ 5: Rejoin จริง (rejoin.js)
   วันที่ 4: ตรวจจับ Roblox client จริง + Monitor CPU/RAM + Focus/Close/Restart + จัดหน้าต่าง (clients.js) · วันที่ 5: Rejoin */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions;

  function targetText(t) { return /^\d+$/.test(t) ? t : 'link'; }

  function favPanel(S, rmap) {
    var favs = D.favMaps(), cats = D.favCategories(), cat = S.ui.mapCat || '';
    if (cat && !cats.some(function (c) { return c.name === cat; })) cat = '';
    var h = '<div class="panel pad" style="padding-bottom:12px"><div class="panel-head" style="justify-content:space-between;margin-bottom:8px">' + U.panelTitle('star', 'Favorite maps', '#fbbf24') +
      '<button type="button" class="btn" style="width:30px;height:30px;padding:0" aria-label="Add favorite map" data-act="addMap">' + ic('plus', 15) + '</button></div>';
    if (cats.length > 1) {
      h += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">' + U.chip('All', favs.length, !cat, 'mapCat', '');
      cats.forEach(function (c) { h += U.chip(c.name, c.count, cat === c.name, 'mapCat', c.name); });
      h += '</div>';
    }
    h += '<div class="stack" style="gap:6px">';
    if (!favs.length) h += '<div class="muted" style="font-size:12px;padding:6px 2px;line-height:1.5">Save the games you open often (a Place ID or a private server link), sort them into categories, and launch them with one click.</div>';
    favs.filter(function (m) { return !cat || m.category === cat; }).forEach(function (m) {
      h += '<div class="favrow' + (rmap === m.name ? ' on' : '') + '">' +
        '<button type="button" class="favmain" aria-pressed="' + (rmap === m.name) + '" title="' + esc(m.note || m.name) + '" data-act="pickMap" data-arg="' + esc(m.name) + '">' +
        '<span style="color:var(--amber)">' + ic('star', 16).replace('fill="none"', 'fill="currentColor"') + '</span>' +
        '<span style="min-width:0;flex:1"><b class="ell" style="display:block;font-size:13px">' + esc(m.name) + '</b>' +
        '<small class="ell muted" style="display:block;font-size:11px">' + esc(m.category) + ' · ' + esc(targetText(m.target)) + '</small></span></button>' +
        '<button type="button" class="ibtn" aria-label="Launch ' + esc(m.name) + '" title="Launch with chosen accounts" data-act="launchFav" data-arg="' + esc(m.id) + '">' + ic('play', 15) + '</button>' +
        '<button type="button" class="ibtn" aria-label="Edit ' + esc(m.name) + '" data-act="editMap" data-arg="' + esc(m.id) + '">' + ic('edit', 15) + '</button></div>';
    });
    return h + '</div></div>';
  }

  ACM.pages.multi = {
    title: 'Multi-Instance',
    sub: 'Run several Roblox clients, watch their load and keep them in a map',

    render: function (S) {
      var all = D.list();
      var rs = S.ui.rejoinSel || {};
      var rmap = S.ui.rejoinMap || '';
      var nSel = all.filter(function (a) { return rs[a.id]; }).length;
      var launching = D.launching();
      var multiOn = !!S.store.settings.multiInstance;

      /* ตารางต้องกว้างพอสำหรับ 7 คอลัมน์ จึงให้แผงด้านบนเต็มความกว้าง แล้วค่อยแบ่งสองคอลัมน์ข้างล่าง (Rejoin | แมพโปรด) */
      var h = '<div class="stack">' +
        '<div class="panel pad stack" style="gap:10px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px"><div><b style="font-size:14px">Allow several Roblox windows</b> <span class="pill Expired" style="height:20px;font-size:11px"><i></i>Experimental</span>' +
        '<p class="muted" style="margin:4px 0 0;font-size:12px;line-height:1.5">Roblox normally opens only one client. When this is on, the app holds the lock Roblox checks so a second and third account can start. ' +
        'Turn it on <b>before</b> launching, and close Roblox windows that were already open. If a second window still does not start, open Settings → Diagnostics and send the report.</p></div>' +
        U.swAct(multiOn, 'Allow several Roblox windows', 'multiToggle') + '</div></div>' +

        '<div class="panel" style="display:flex;align-items:center;gap:10px;padding:12px 16px">' +
        '<b style="font-size:13px">Arrange</b>' + U.segSetting('arrange', ['Grid', 'Cascade', 'Custom'], 'Window layout') +
        (S.store.settings.arrange === 'Custom' ? '<span class="muted" style="font-size:12px">Size</span>' + U.stepper('arrangeW', 320, 3840, '', 'window width', 40) + '<span class="muted">×</span>' + U.stepper('arrangeH', 200, 2160, '', 'window height', 40) : '') +
        '<button type="button" class="btn sm" data-act="arrangeAll">' + ic('grid', 15) + 'Arrange</button><div style="flex:1"></div>' +
        '<span style="font-size:13px;color:var(--icon);white-space:nowrap">Resource saver</span>' + U.sw('saver', 'Resource saver mode') + '</div>';

      var cs = ACM.clients.state, nCl = cs.list.length, tot = ACM.clients.stats();
      h += '<div class="panel" style="padding-top:14px"><div class="panel-head" style="padding:0 16px 12px">' + ic('window', 22, 'var(--text-2)') +
        '<h2>Roblox clients</h2><span class="muted" style="font-size:12px">CPU and RAM per client</span><div style="flex:1"></div>' +
        (nCl ? '<button type="button" class="btn sm danger" data-act="askCloseAll">' + ic('close', 14) + 'Close all</button>' : '') + '</div>' +
        '<table class="tbl"><thead><tr><th scope="col" style="width:20%">Client</th><th scope="col" style="width:17%">Map</th><th scope="col" style="width:14%">Status</th><th scope="col" style="width:9%">CPU</th>' +
        '<th scope="col" style="width:11%">RAM</th><th scope="col" style="width:9%">Up</th><th scope="col" style="width:20%">Actions</th></tr></thead><tbody>' + ACM.clients.multiRows() + '</tbody></table>';
      if (!nCl && !launching.length) {
        h += '<div class="empty" style="padding:30px 0">' + (!ACM.isTauri ? 'Live monitoring works in the desktop app only.' : cs.ok ? 'No Roblox clients are running.' : 'Could not read the Roblox clients: ' + esc(cs.err)) +
          '<br><span style="font-size:12px">Use Launch on an account or a group. Clients you open from the app show up here with their CPU and RAM.</span></div>';
      } else if (!cs.ok) {
        h += '<div class="form-err" style="margin:10px 16px 0">Could not read the Roblox clients: ' + esc(cs.err) + '</div>';
      }
      h += '<div class="panel-foot"><span>' + nCl + ' running' + (launching.length ? ' · ' + launching.length + ' launching' : '') + '</span>' +
        '<span>' + (nCl ? 'Roblox total: ' + ACM.clients.fmtCpu(tot.rbCpu) + ' CPU · ' + ACM.clients.fmtMb(tot.rbRam) + ' RAM' : (ACM.isTauri ? 'Updates every few seconds' : '')) + '</span></div></div>';

      /* ---- ล่าง: Rejoin | แมพโปรด ---- */
      var rj = ACM.rejoin, on = rj.active(), tgt = rj.target();
      h += '<div class="cols-2">' +
        '<div class="panel pad stack" style="gap:12px">' + U.panelTitle('refresh', 'Rejoin', '#c084fc') +
        '<div><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><span class="muted" style="font-size:12px;font-weight:600">ACCOUNTS TO KEEP IN THE MAP</span>' +
        (on ? '' : '<span><button type="button" class="btn ghost sm" data-act="rejoinAll">All</button><button type="button" class="btn ghost sm" data-act="rejoinNone">None</button></span>') + '</div>';
      if (!all.length) h += '<div class="muted" style="font-size:12px">Add accounts first.</div>';
      else {
        h += '<div class="rj-chips">';
        all.forEach(function (a) {
          h += '<button type="button" class="chip sm mk' + (rs[a.id] ? ' on' : '') + '" aria-pressed="' + !!rs[a.id] + '"' + (on ? ' disabled' : '') + ' data-act="rejoinPick" data-arg="' + esc(a.id) + '">' + esc(a.name) + '</button>';
        });
        h += '</div>';
      }
      h += '</div>' +
        '<div><div class="muted" style="font-size:12px;font-weight:600;margin-bottom:8px">MAP</div><div class="input" style="display:flex;align-items:center;gap:8px;font-weight:600"><span style="color:var(--muted)">' + ic('map', 15) + '</span>' + esc(rmap || 'Pick a favorite map below') + '</div></div>' +
        '<label class="field"><span>OR PLACE ID / PRIVATE SERVER LINK</span><input class="input" id="in-rejoinCustom" type="text" placeholder="Paste a Place ID or private server link" value="' + esc(S.ui.rejoinCustom || '') + '" data-input="rejoinCustom"' + (on ? ' disabled' : '') + ' autocomplete="off" spellcheck="false"></label>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px"><span>Auto rejoin when a client drops</span>' + U.sw('autoRejoin', 'Auto rejoin') + '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px"><span>Send Discord webhook on drop</span>' + U.sw('notify', 'Webhook notification') + '</div>' +
        '<button type="button" class="btn block ' + (on ? 'danger' : 'primary') + '" data-act="rejoinToggle">' + (on ? 'Stop Rejoin' : 'Start Rejoin') + '</button>';
      var rows = rj.statusRows();
      if (rows) h += '<div class="rj-list">' + rows + '</div>';
      h += '<div class="muted" style="font-size:12px;text-align:center">' + (on ? 'Watching ' + S.ui.rj.ids.length + ' account' + (S.ui.rj.ids.length === 1 ? '' : 's') + ' · ' + esc(S.ui.rj.name || 'custom map') :
        nSel + ' account' + (nSel === 1 ? '' : 's') + ' chosen · ' + (tgt.target ? esc(tgt.name || 'custom map') : 'no map yet')) +
        (S.store.settings.notify && !rj.webhookReady() ? '<br>Webhook is not set. Add it in Settings to get messages' : '') + '</div>' +
        '</div>';
      h += favPanel(S, rmap) + '</div></div>';
      return h;
    }
  };

  A.rejoinPick = function (id) {
    var u = ACM.S.ui;
    u.rejoinSel = u.rejoinSel || {};
    u.rejoinSel[id] = !u.rejoinSel[id];
    ACM.render();
  };
  A.rejoinAll = function () { var u = ACM.S.ui; u.rejoinSel = {}; D.list().forEach(function (a) { u.rejoinSel[a.id] = true; }); ACM.render(); };
  A.rejoinNone = function () { ACM.S.ui.rejoinSel = {}; ACM.render(); };
  ACM.inputs.rejoinCustom = function (v) { ACM.S.ui.rejoinCustom = v; };
  A.pickMap = function (m) { ACM.S.ui.rejoinMap = ACM.S.ui.rejoinMap === m ? '' : m; ACM.render(); };
  A.mapCat = function (c) { ACM.S.ui.mapCat = c || ''; ACM.render(); };

  /* ---- Multi-Instance (ทดลอง): สลับแล้วบอก Rust ก่อน สำเร็จค่อยบันทึกค่า ---- */
  A.multiToggle = function () {
    var S = ACM.S, want = !S.store.settings.multiInstance;
    if (S.ui.multiBusy) return;
    S.ui.multiBusy = true;
    ACM.api.setMultiInstance(want).then(function (r) {
      S.ui.multiBusy = false;
      S.store.settings.multiInstance = want;
      ACM.save();
      ACM.log('Launch', '', 'Multi-Instance ' + (want ? 'turned on (experimental)' : 'turned off'));
      if (!want) return ACM.toast('Multi-Instance is off');
      ACM.api.robloxRunning().then(function (n) { return n; }, function () { return 0; }).then(function (n) {
        if ((r && r.alreadyRunning) || n > 0) ACM.toast('On, but Roblox is open already (' + (n || 1) + ' window' + (n > 1 ? 's' : '') + '). Close all Roblox windows first, then launch again');
        else ACM.toast('Multi-Instance is on');
      });
    }, function (e) {
      S.ui.multiBusy = false;
      ACM.toast('Could not change Multi-Instance: ' + ACM.errText(e));
    });
  };
})();
