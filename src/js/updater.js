/* อัปเดตในโปรแกรม (วันที่ 8) — ตรวจ/ดาวน์โหลด/ติดตั้งจาก GitHub Releases ผ่าน Rust (updater.rs)
   สถานะ: idle | checking | none | available | downloading | ready | error   (ui.upd, ไม่บันทึกลงไฟล์)
   - Update automatically = เปิด: ตรวจเองหลังเปิดโปรแกรม ~20 วินาที แล้วทุก 6 ชั่วโมง ถ้ามีเวอร์ชันใหม่โหลดเตรียมไว้ ติดตั้งเมื่อผู้ใช้กด
   - ปิด: ตรวจ/โหลดเฉพาะตอนกดเอง · ไม่เคยติดตั้งเองโดยไม่ถามเด็ดขาด */
(function () {
  var A = ACM.actions, esc = ACM.esc, DLG = ACM.dialogs;
  var U = (ACM.updater = {});
  U.FIRST = 20000; U.EVERY = 6 * 3600 * 1000; U.PROGRESS = 500;
  var timer = null, progTimer = null;

  function st() { return ACM.S.store.settings; }
  function s() { var u = ACM.S.ui; return u.upd || (u.upd = { state: 'idle', info: null, err: '', done: 0, total: 0, at: 0 }); }
  U.state = s;
  U.repoOk = function () { return /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}\/[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/.test(String(st().updateRepo || '').trim()); };
  U.busy = function () { var x = s().state; return x === 'checking' || x === 'downloading'; };

  function fail(e) {
    var u = s();
    u.state = 'error'; u.err = e && e.code === 'preview' ? 'Updates work in the desktop app only' : ACM.errText(e);
    if (!(e && e.code === 'preview')) ACM.log('Update', '', 'Update failed: ' + u.err);
    ACM.render();
  }

  /* quiet = ตรวจอัตโนมัติ (ไม่ขึ้น toast) */
  U.check = function (quiet) {
    var u = s();
    if (U.busy() || u.state === 'ready') return Promise.resolve();
    if (!U.repoOk()) { u.state = 'error'; u.err = 'Enter your GitHub repository as owner/name first'; ACM.render(); return Promise.resolve(); }
    u.state = 'checking'; u.err = ''; ACM.render();
    return ACM.api.checkUpdate(String(st().updateRepo).trim(), st().channel === 'Beta').then(function (info) {
      u.at = Date.now();
      u.info = info;
      if (!info.available) { u.state = 'none'; ACM.render(); return; }
      u.state = 'available';
      ACM.log('Update', '', 'Version ' + info.latest + ' is available');
      ACM.render();
      if (!info.sha256) { u.state = 'error'; u.err = 'Version ' + info.latest + ' has no checksum file, so it cannot be installed from here'; return ACM.render(); }
      if (st().autoUpdate) return U.download();
      if (!quiet) ACM.toast('Version ' + info.latest + ' is available');
    }, function (e) { if (quiet && e && e.code !== 'preview') { u.state = 'idle'; return; } fail(e); });
  };

  U.download = function () {
    var u = s();
    if (!u.info || !u.info.available || u.state === 'downloading') return Promise.resolve();
    u.state = 'downloading'; u.done = 0; u.total = u.info.size || 0; u.err = ''; ACM.render();
    clearInterval(progTimer);
    progTimer = setInterval(function () {
      ACM.api.updateProgress().then(function (p) {
        if (!p || s().state !== 'downloading') return;
        u.done = p.done || 0; u.total = p.total || u.total;
        var el = document.getElementById('upd-pct'); if (el) el.textContent = U.pct();
      }, function () { /* ignore */ });
    }, U.PROGRESS);
    return ACM.api.downloadUpdate(u.info.assetUrl, u.info.assetName, u.info.sha256, u.info.latest).then(function () {
      clearInterval(progTimer);
      u.state = 'ready';
      ACM.log('Update', '', 'Version ' + u.info.latest + ' downloaded and verified');
      ACM.render();
    }, function (e) { clearInterval(progTimer); fail(e); });
  };
  U.pct = function () { var u = s(); return u.total ? Math.min(100, Math.floor(u.done * 100 / u.total)) + '%' : (u.done ? Math.round(u.done / 1048576) + ' MB' : '…'); };

  U.start = function () {
    if (!ACM.isTauri) return;
    clearTimeout(timer);
    var tick = function () { if (st().autoUpdate && U.repoOk()) U.check(true); timer = setTimeout(tick, U.EVERY); };
    timer = setTimeout(tick, U.FIRST);
  };

  /* ข้อความสถานะใต้แถว "Current version" */
  U.statusText = function () {
    var u = s(), i = u.info;
    switch (u.state) {
      case 'checking': return 'Checking GitHub…';
      case 'none': return 'You are up to date' + (u.at ? ' · checked ' + ACM.data.clock(u.at) : '');
      case 'available': return 'Version ' + i.latest + ' is available' + (i.prerelease ? ' (beta)' : '');
      case 'downloading': return 'Downloading version ' + i.latest + '… ';
      case 'ready': return 'Version ' + i.latest + ' is ready to install';
      case 'error': return u.err;
      default: return st().autoUpdate ? 'Checks automatically while the app is open' : 'Automatic checks are off';
    }
  };
  U.button = function () {
    var u = s();
    if (u.state === 'ready') return '<button type="button" class="btn sm primary" data-act="askInstallUpdate">Restart to update</button>';
    if (u.state === 'available') return '<button type="button" class="btn sm primary" data-act="downloadUpdate">Download v' + esc(u.info.latest) + '</button>';
    if (u.state === 'downloading') return '<button type="button" class="btn sm" disabled>Downloading <span id="upd-pct">' + U.pct() + '</span></button>';
    return '<button type="button" class="btn sm"' + (u.state === 'checking' ? ' disabled' : '') + ' data-act="checkUpdate">' + (u.state === 'checking' ? 'Checking…' : 'Check for updates') + '</button>';
  };
  // ปุ่มเล็กใต้เมนูซ้าย เมื่อมีเวอร์ชันใหม่พร้อม
  // mini = เมนูซ้ายแบบไอคอน (ที่แคบ ใช้ปุ่มไอคอนแทนข้อความ)
  U.sideBadge = function (mini) {
    var u = s();
    if (mini && (u.state === 'ready' || u.state === 'available' || u.state === 'downloading')) {
      var text = u.state === 'ready' ? 'Update ready · Restart' : 'Update available';
      return '<button type="button" class="upd-badge mini" title="' + text + '" aria-label="' + text + '" data-act="' + (u.state === 'ready' ? 'askInstallUpdate' : 'nav') + '" data-arg="settings">' + ACM.ic('download', 18) + '</button>';
    }
    if (u.state === 'ready') return '<button type="button" class="upd-badge" data-act="askInstallUpdate">Update ready · Restart</button>';
    if (u.state === 'available' || u.state === 'downloading') return '<button type="button" class="upd-badge" data-act="nav" data-arg="settings">Update ' + esc(u.info.latest) + (u.state === 'downloading' ? ' · downloading' : ' available') + '</button>';
    return '';
  };

  A.checkUpdate = function () { U.check(false); };
  A.downloadUpdate = function () { U.download(); };
  A.askInstallUpdate = function () {
    var u = s();
    if (u.state !== 'ready') return;
    var running = ACM.data.running().length, rj = ACM.rejoin && ACM.rejoin.active();
    DLG.open('confirm', {
      title: 'Install version ' + u.info.latest + '?',
      body: 'The app will close, install the update and open again. Your accounts and settings are kept.' +
        (running ? ' Roblox windows that are open stay open, but Rejoin' + (rj ? ' (running now)' : '') + ' stops while the app is closed.' : '') +
        ' Windows may show a SmartScreen warning because the installer is not code-signed.',
      label: 'Install and restart', danger: false, icon: 'download', act: 'doInstallUpdate', ids: []
    });
  };
  A.doInstallUpdate = function () {
    var d = ACM.S.ui.dlg;
    if (!d || d.busy) return;
    d.busy = true; ACM.render();
    ACM.flush().then(null, function () { /* ignore */ }).then(function () { return ACM.api.installUpdate(); }).then(function () {
      ACM.log('Update', '', 'Installer started for version ' + s().info.latest);
      ACM.flush();
      setTimeout(function () { ACM.api.quitApp(); }, 800);
    }, function (e) { d.busy = false; ACM.dialogs.fail(d, ACM.errText(e)); });
  };
  ACM.inputs.updateRepo = function (v) { st().updateRepo = v.trim(); ACM.save(); var u = s(); if (u.state === 'error') { u.state = 'idle'; u.err = ''; } };
})();
