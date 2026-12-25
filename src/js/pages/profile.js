/* หน้า Account Profile (วันที่ 9) — ข้อมูลสาธารณะของ 1 บัญชี + ข้อมูลในเครื่อง
   เปิดจากปุ่มในแถวของหน้า Accounts (ไม่ใช่เมนูซ้าย) · ดึงจาก Roblox เฉพาะเมื่อสวิตช์เปิด และเฉพาะบัญชีของผู้ใช้เอง
   ข้อมูลที่ดึงไม่ได้ (ถูกซ่อน/ถูกจำกัด/ปิดสวิตช์) แสดงเป็น "ไม่พร้อมใช้งาน" ตามจริง ไม่เดา ไม่เอาข้อมูลเก่ามาแสดงเหมือนใหม่ */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions, R = ACM.rbx;

  function num(n) { n = Number(n); return isFinite(n) ? n.toLocaleString('en-US') : '—'; }

  function ageText(ms) {
    var days = Math.floor((Date.now() - ms) / 86400000);
    if (!isFinite(days) || days < 0) return '';
    if (days < 31) return days + (days === 1 ? ' day old' : ' days old');
    if (days < 365) { var m = Math.floor(days / 30); return m + (m === 1 ? ' month old' : ' months old'); }
    var y = Math.floor(days / 365); return y + (y === 1 ? ' year old' : ' years old');
  }

  function kv(label, value, o) {
    o = o || {};
    return '<div class="kv"><span>' + esc(label) + '</span><div class="' + (o.mono ? 'mono ' : '') + (o.cls || '') + '"' + (o.raw ? ' data-i18n="off"' : '') + '>' + (o.html ? value : esc(value || '—')) + '</div></div>';
  }

  // ส่วนที่ดึงไม่ได้: บอกเหตุผลสั้นๆ (ถ้ามีข้อมูลเก่าอยู่ จะแสดงข้อมูลเก่าด้วยพร้อมป้ายเตือน)
  function missing(p, sec, busy) {
    var e = p && p.err && p.err[sec];
    if (!e) return busy ? '<div class="pf-miss">Loading…</div>' : '';
    return '<div class="pf-miss warn">' + esc(e.code === 'rate_limited' ? 'Could not refresh now. ' : 'Not available. ') + esc(e.message) + '</div>';
  }
  function stampOf(p, sec) {
    var t = p && p.at && p.at[sec];
    return t ? '<span class="pf-at" title="' + esc(D.clock(t)) + '">' + esc(D.ago(t)) + '</span>' : '';
  }
  function card(icon, color, title, body, right) {
    return '<div class="panel pad pf-card"><div class="panel-head" style="margin-bottom:10px">' + ic(icon, 20, color) + '<h2 style="font-size:15px">' + esc(title) + '</h2>' +
      '<div style="flex:1"></div>' + (right || '') + '</div>' + body + '</div>';
  }

  function localHistory(a) {
    var key = D.key(a.name), logs = ACM.S.store.logs.filter(function (l) { return D.key(l.account) === key; });
    var c = { Launch: 0, Rejoin: 0, Error: 0 };
    logs.forEach(function (l) { if (c[l.type] !== undefined) c[l.type]++; });
    var h = kv('Added', a.addedAt ? D.clock(a.addedAt) : '—') + kv('Last launch', a.lastLaunch ? D.clock(a.lastLaunch) + ' (' + D.ago(a.lastLaunch) + ')' : 'Never') +
      kv('Password changed', a.pwChangedAt ? D.isoDate(a.pwChangedAt) : 'Not recorded') +
      kv('In the log', c.Launch + ' launches · ' + c.Rejoin + ' rejoins · ' + c.Error + ' errors');
    if (logs.length) {
      h += '<div class="pf-hist">';
      logs.slice(0, 8).forEach(function (l) {
        h += '<div class="pf-hrow"><span class="pill t-' + esc(l.type) + '">' + esc(l.type) + '</span><span class="ell" title="' + esc(l.text) + '">' + esc(l.text) + '</span><small>' + esc(D.ago(l.t)) + '</small></div>';
      });
      h += '</div>';
    } else h += '<div class="pf-miss">No log entries for this account yet.</div>';
    return h;
  }

  ACM.pages.profile = {
    title: 'Account Profile',
    sub: 'Public Roblox details and local history for one account',

    render: function (S) {
      var id = S.ui.profileId, a = D.byId(id);
      var back = '<button type="button" class="btn sm" data-act="profileBack">' + ic('arrow', 15).replace('<svg ', '<svg style="transform:rotate(180deg)" ') + 'Back to Accounts</button>';
      if (!a) return '<div class="stack"><div>' + back + '</div><div class="panel welcome">' + ic('user', 34, 'var(--muted)') + '<h2>This account is no longer here</h2><p>It may have been deleted. Go back to the account list.</p></div></div>';

      var p = R.profile(id), busy = R.busy(id), why = R.blocked(a);
      var data = (p && p.data) || {}, u = data.user, cn = data.counts, inv = data.inventory, bd = data.badges, gr = data.groups;
      var h = '<div class="stack">';

      /* ---- หัวการ์ด ---- */
      var shownName = (u && u.displayName) || a.name;
      var picture = data.avatar && ACM.ui.AV_RE.test(data.avatar) ? { name: a.name, avatar: data.avatar } : a;
      h += '<div class="panel pad pf-head"><div class="pf-av">' + U.avatar(picture, 'xl') + '</div><div class="pf-id" style="min-width:0">' +
        '<div class="pf-name"><h2 class="ell mk">' + esc(shownName) + '</h2>' + (u && u.hasVerifiedBadge ? '<span class="tag" title="Roblox verified badge">Verified</span>' : '') +
        (u && u.isBanned ? '<span class="tag bad">Banned</span>' : '') + (a.pinned ? '<span class="tag">Favorite</span>' : '') + '</div>' +
        '<div class="muted">@' + esc((u && u.name) || a.name) + (a.robloxId ? ' · ID ' + esc(String(a.robloxId)) : '') + '</div>' +
        '<div class="pf-state" role="status">' + stateLine(a, p, busy, why) + '</div>' + missing(p, 'avatar', busy && busy.step === 'avatar') + '</div>' +
        '<div class="pf-acts">' + back +
        '<button type="button" class="btn sm" data-act="profileEdit" data-arg="' + esc(id) + '">' + ic('edit', 15) + 'Edit</button>' +
        '<button type="button" class="btn sm primary"' + (busy || why || !a.robloxId ? ' disabled' : '') + ' data-act="profileRefresh" data-arg="' + esc(id) + '">' + ic('refresh', 15) + (busy ? 'Loading…' : 'Refresh') + '</button></div></div>';

      /* ---- ยังไม่มี User ID ---- */
      if (!a.robloxId) {
        h += '<div class="panel pad pf-find"><div>' + ic('search', 22, 'var(--blue)') + '</div><div style="flex:1;min-width:0"><b>Find the Roblox user ID</b>' +
          '<p class="muted">Roblox needs the numeric user ID to show anything about this account. The app can look it up from the username <b>' + esc(a.name) + '</b>. Accounts added with the Roblox login window already have it.</p></div>' +
          '<button type="button" class="btn primary"' + (why || S.ui.profFind ? ' disabled' : '') + ' data-act="profileFind" data-arg="' + esc(id) + '">' + ic('search', 15) + (S.ui.profFind ? 'Looking…' : 'Find user ID') + '</button></div>';
      }

      /* ---- สวิตช์ปิดอยู่ ---- */
      if (why) {
        h += '<div class="note warn pf-off">' + ic('shield', 16) + '<span>' + esc(why) + '. Nothing is requested from Roblox for this account, and what was saved earlier stays on this PC.</span>' +
          (a.noFetch ? '<button type="button" class="btn xs neutral" data-act="profileAllow" data-arg="' + esc(id) + '">Turn on for this account</button>' : '') + '</div>';
      }

      h += '<div class="cols-2">';

      /* ---- ข้อมูลบัญชี ---- */
      var ident = kv('Username', (u && u.name) || a.name, { raw: 1 }) + kv('Display name', u && u.displayName, { raw: 1 }) + kv('User ID', a.robloxId ? String(a.robloxId) : '', { mono: true });
      var url = R.profileUrl(a.robloxId);
      ident += '<div class="kv"><span>Profile link</span><div class="pf-link">' + (url ? '<span class="mono ell" title="' + esc(url) + '">' + esc(url) + '</span>' +
        '<button type="button" class="ibtn" aria-label="Copy profile link" title="Copy" data-act="rbxCopyLink" data-arg="' + esc(id) + '">' + ic('file', 16) + '</button>' +
        '<button type="button" class="ibtn" aria-label="Open the profile on roblox.com" title="Open in browser" data-act="rbxOpenLink" data-arg="' + esc(id) + '">' + ic('focus', 16) + '</button>' : '<span class="muted">—</span>') + '</div></div>';
      var created = u && u.created ? Date.parse(u.created) : NaN;
      ident += kv('Created', isFinite(created) ? D.isoDate(created) + ' · ' + ageText(created) : '');
      ident += kv('About (from Roblox)', u && u.description ? u.description : (u ? 'Empty' : ''), { cls: 'pf-desc', raw: !!(u && u.description) });
      ident += missing(p, 'user', busy && busy.step === 'user');
      h += card('user', '#60a5fa', 'Account details', ident, stampOf(p, 'user'));

      /* ---- เพื่อน/ผู้ติดตาม ---- */
      var nums = '<div class="pf-nums">';
      [['friends', 'Friends'], ['followers', 'Followers'], ['following', 'Following']].forEach(function (k) {
        var it = cn && cn[k[0]];
        nums += '<div class="pf-num"><b>' + (it && it.ok ? num(it.value) : '—') + '</b><span>' + k[1] + '</span>' +
          (it && !it.ok ? '<small title="' + esc(it.message || '') + '">Not available</small>' : '') + '</div>';
      });
      nums += '</div>' + missing(p, 'counts', busy && busy.step === 'counts');
      h += card('users', '#c084fc', 'Friends and followers', nums + '<p class="note" style="margin-top:8px">Only the three totals. This app does not list or track other people.</p>', stampOf(p, 'counts'));

      /* ---- Roblox badges ---- */
      var bh = '';
      if (bd && bd.badges) {
        bh = bd.badges.length ? '<div class="pf-badges">' + bd.badges.map(function (b) { return '<span class="tag" data-i18n="off" title="' + esc(b.description || '') + '">' + esc(b.name) + '</span>'; }).join('') + '</div>' : '<div class="pf-miss">No Roblox badges.</div>';
      }
      bh += missing(p, 'badges', busy && busy.step === 'badges');
      h += card('shield', '#4ade80', 'Roblox badges', bh, stampOf(p, 'badges'));

      /* ---- คลังของ (สาธารณะ) ---- */
      var ih = '';
      if (inv) {
        if (!inv.canView) ih = kv('Inventory', 'Private. Roblox does not show it to others') ;
        else {
          ih = kv('Inventory', 'Public') + kv('Limited items (first page)', inv.collectiblesError ? 'Not available' : (inv.more ? inv.collectibles + ' or more' : String(inv.collectibles)));
          if (inv.collectiblesError) ih += '<div class="pf-miss warn">' + esc(inv.collectiblesError.message || '') + '</div>';
        }
        ih += '<p class="note" style="margin-top:8px">Only whether it is visible and a small count. No item list and no value estimate.</p>';
      }
      ih += missing(p, 'inventory', busy && busy.step === 'inventory');
      h += card('db', '#fbbf24', 'Public inventory overview', ih, stampOf(p, 'inventory'));

      /* ---- กลุ่ม (สาธารณะ) ---- */
      var gh = '';
      if (gr && gr.groups) {
        if (!gr.groups.length) gh = '<div class="pf-miss">Not in any public group.</div>';
        else {
          gh = '<div class="pf-groups">';
          gr.groups.slice(0, 12).forEach(function (g) {
            gh += '<div class="pf-grow"><b class="ell" title="' + esc(g.name) + '" data-i18n="off">' + esc(g.name) + '</b><span class="ell muted" data-i18n="off">' + esc(g.role) + '</span><small>' + num(g.memberCount) + ' members</small></div>';
          });
          if (gr.groups.length > 12) gh += '<div class="muted small">…and ' + (gr.groups.length - 12) + ' more</div>';
          gh += '</div>';
        }
      }
      gh += missing(p, 'groups', busy && busy.step === 'groups');
      h += card('users', '#22d3ee', 'Public groups', gh, stampOf(p, 'groups'));

      /* ---- ประวัติบัญชี (ในเครื่อง) ---- */
      h += card('log', '#f87171', 'Account history (this PC)', localHistory(a));

      /* ---- โน้ต/แท็ก (ในเครื่อง) ---- */
      var nt = kv('Group', a.group || 'No group') + '<div class="kv"><span>Tags</span><div>' + (a.tags.length ? a.tags.map(function (t) { return U.tagChip(t); }).join(' ') : '<span class="muted">None</span>') + '</div></div>' +
        kv('Note', a.note || 'None') + kv('Description', a.description || 'None', { cls: 'pf-desc' }) + kv('Saved map', D.effectiveMap(a).name || 'No map saved');
      h += card('edit', '#a0a0ad', 'Notes and tags (this PC)', nt);

      /* ---- ข้อมูลที่เก็บไว้ + สวิตช์ต่อบัญชี ---- */
      var set = '<div class="set-row" style="border-top:0;padding-top:0"><div class="l"><b>Get data from Roblox for this account</b><p>Turn off to stop every request for this account. The global switch is in Settings</p></div>' +
        U.swAct(!a.noFetch, 'Get data from Roblox for this account', 'profileToggle').replace('data-act="profileToggle"', 'data-act="profileToggle" data-arg="' + esc(id) + '"') + '</div>' +
        '<div class="set-row"><div class="l"><b>Use this picture as the account picture</b><p>Copies the saved Roblox picture into the account</p></div><button type="button" class="btn sm"' + (data.avatar ? '' : ' disabled') + ' data-act="profileUsePic" data-arg="' + esc(id) + '">Use picture</button></div>' +
        '<div class="set-row"><div class="l"><b>Delete the saved Roblox data</b><p>Removes what was loaded for this account from this PC</p></div><button type="button" class="btn sm danger"' + (p ? '' : ' disabled') + ' data-act="profileForget" data-arg="' + esc(id) + '">' + ic('trash', 14) + 'Delete</button></div>';
      h += card('settings', 'var(--muted)', 'Roblox data for this account', set);

      return h + '</div></div>';
    }
  };

  function stateLine(a, p, busy, why) {
    if (busy) return '<i class="spin" style="width:12px;height:12px"></i> Loading ' + esc(secTitle(busy.step)) + '…';
    if (why) return esc(why);
    if (!a.robloxId) return 'No Roblox user ID yet';
    if (!p || !p.fetchedAt) return 'Not loaded yet. Press Refresh';
    var errs = Object.keys(p.err || {}).length;
    return 'Updated ' + esc(D.ago(p.fetchedAt)) + (errs ? ' · ' + errs + ' part' + (errs > 1 ? 's' : '') + ' not available' : '');
  }
  function secTitle(k) { var s = R.SECTIONS.filter(function (x) { return x[0] === k; })[0]; return s ? s[1] : 'data'; }

  /* ---------- actions ---------- */
  function setPage(id) {
    var S = ACM.S;
    S.ui.profileId = id; S.page = 'profile'; S.store.ui.lastPage = 'accounts'; ACM._resetScroll = true;
    ACM.save(); ACM.render();
  }
  A.openProfile = function (id) {
    var a = D.byId(id);
    if (!a) return;
    setPage(id);
    // ครั้งแรกที่เปิด: โหลดให้เลยถ้ามี User ID และสวิตช์เปิด (ครั้งต่อไปใช้ข้อมูลที่เก็บไว้ กด Refresh เอง)
    if (a.robloxId && !R.blocked(a) && !R.profile(id)) A.profileRefresh(id, null, null, true);
  };
  A.profileBack = function () { ACM.S.page = 'accounts'; ACM.S.store.ui.lastPage = 'accounts'; ACM._resetScroll = true; ACM.save(); ACM.render(); };
  A.profileEdit = function (id) { A.openEdit(id); };
  A.profileRefresh = function (id, _el, _e, quiet) {
    R.fetchProfile(id, { force: !quiet }).then(function (p) {
      if (!quiet) ACM.toast(Object.keys(p.err || {}).length ? 'Updated, but some parts are not available' : 'Roblox data updated');
    }, function (e) { ACM.toast(R.errMsg(e)); });
  };
  A.profileFind = function (id) {
    var a = D.byId(id), S = ACM.S;
    if (!a || S.ui.profFind) return;
    S.ui.profFind = true; ACM.render();
    R.lookupByName(a.name).then(function (r) {
      if (String(r.name).toLowerCase() !== a.name.toLowerCase()) throw { code: 'not_found', message: 'Roblox answered with a different name (' + r.name + '). Check the username in Edit' };
      R.setUserId(id, r.id);
      ACM.log('Account', a.name, 'Roblox user ID found');
      S.ui.profFind = false; ACM.render();
      A.profileRefresh(id, null, null, true);
    }).catch(function (e) { S.ui.profFind = false; ACM.render(); ACM.toast(R.errMsg(e)); });
  };
  A.profileToggle = function (id) {
    var a = D.byId(id);
    if (!a) return;
    a.noFetch = !a.noFetch;
    ACM.log('Security', a.name, a.noFetch ? 'Roblox data turned off for this account' : 'Roblox data turned on for this account');
    ACM.save(); ACM.render();
  };
  A.profileAllow = function (id) { var a = D.byId(id); if (a && a.noFetch) A.profileToggle(id); };
  A.profileUsePic = function (id) {
    var a = D.byId(id), p = R.profile(id);
    if (!a || !p || !p.data || !p.data.avatar) return;
    a.avatar = p.data.avatar; ACM.log('Account', a.name, 'Picture copied from Roblox'); ACM.save(); ACM.toast('Picture saved to this account');
  };
  A.profileForget = function (id) {
    if (!R.profile(id)) return;
    delete ACM.S.store.profiles[id]; ACM.save(); ACM.toast('Saved Roblox data deleted'); ACM.render();
  };
})();
