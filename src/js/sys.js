/* ส่วนที่คุยกับระบบ Windows (วันที่ 7): เริ่มพร้อม Windows, ถาดระบบ, สั่งจากเมนูถาด
   ทุกอย่างทำงานเฉพาะในโปรแกรมจริง  ค่าในหน้า Settings จะตรงกับของจริงเสมอ (ถ้าเปิดไม่สำเร็จก็ไม่เปลี่ยนสวิตช์) */
(function () {
  var A = ACM.actions, DLG = ACM.dialogs;
  var Y = (ACM.sys = { quitting: false });
  function st() { return ACM.S.store.settings; }

  // ข้อความเมนูถาดตามภาษา (ผ่านตัวแปลของหน้าจอ)
  Y.trayLabels = function () { var t = ACM.i18n ? ACM.i18n.t : function (x) { return x; }; return [t('Open'), t('Lock now'), t('Quit')]; };
  Y.applyTray = function () {
    if (!ACM.isTauri) return Promise.resolve();
    var l = Y.trayLabels();
    return ACM.api.trayApply(!!st().tray, l[0], l[1], l[2]).catch(function (e) { ACM.reportError('tray', ACM.errText(e)); });
  };

  // ตอนเปิดโปรแกรม
  Y.boot = function () {
    if (!ACM.isTauri) return;
    // สวิตช์ "เริ่มพร้อม Windows" ต้องตรงกับ registry จริง
    ACM.api.startupGet().then(function (on) {
      if (on !== !!st().startup) { st().startup = on; ACM.save(); ACM.render(); }
    }, function () { /* อ่านไม่ได้ก็ปล่อยตามเดิม */ });
    Y.applyTray().then(function () {
      if (ACM.S.info && ACM.S.info.minimized && st().tray) ACM.api.hideWindow().catch(function () { /* ignore */ });
    });
    var T = window.__TAURI__;
    if (T && T.event && T.event.listen) {
      T.event.listen('acmr-tray', function (e) {
        if (e.payload === 'lock') A.lockNow();
        else if (e.payload === 'quit') A.quitNow();
      });
    }
  };

  A.quitNow = function () {
    Y.quitting = true;
    ACM.flush().then(function () { ACM.api.quitApp().catch(function () { /* ignore */ }); });
  };

  /* ---------- สวิตช์ใน Settings ---------- */
  A.startupToggle = function () {
    if (!ACM.isTauri) return ACM.toast('Starting with Windows works in the desktop app only');
    if (Y.busy) return;
    var want = !st().startup;
    Y.busy = true;
    ACM.api.startupSet(want).then(function () {
      st().startup = want; ACM.save();
      ACM.log('Account', '', want ? 'Start with Windows turned on' : 'Start with Windows turned off');
      ACM.toast(want ? 'The app will start with Windows' : 'The app will not start with Windows');
    }, function (e) { ACM.toast(ACM.errText(e)); }).then(function () { Y.busy = false; ACM.render(); });
  };
  A.trayToggle = function () {
    if (!ACM.isTauri) return ACM.toast('The tray works in the desktop app only');
    st().tray = !st().tray; ACM.save();
    Y.applyTray().then(function () { ACM.render(); });
    ACM.render();
  };

  /* ---------- ปุ่มปิดหน้าต่าง ---------- */
  // ถาดระบบเปิดอยู่: ปิด = ซ่อนลงถาด (Rejoin และสำรองอัตโนมัติทำงานต่อ)  ครั้งแรกถามก่อนให้รู้ตัว
  A.winClose = function () {
    if (ACM.isTauri && st().tray && !Y.quitting) {
      if (!ACM.S.store.ui.trayAsked) return DLG.open('trayAsk', {}, null);
      return A.hideToTray();
    }
    ACM.flush().then(function () { ACM.win.close(); }, function () { ACM.win.close(); });
  };
  A.hideToTray = function () {
    if (ACM.lock && ACM.lock.enabled()) ACM.lock.lockNow(); // ซ่อนแล้วกลับมา ต้องใส่ PIN
    ACM.flush().then(function () { ACM.api.hideWindow().catch(function () { /* ignore */ }); });
  };
  DLG.types.trayAsk = function (d) {
    var h = '<div class="modal-body"><p style="margin:0;font-size:14px;line-height:1.6">The window will hide in the notification area and the app keeps running, so Rejoin and automatic backups keep working. To exit for good, right-click the tray icon and choose <b>Quit</b>.</p>' +
      '<p class="note">You can turn this off in Settings → Keep running in the tray.</p></div>';
    return DLG.modal('Keep running in the tray?', h,
      '<button type="button" class="btn" data-act="trayQuit">Quit now</button><button type="button" class="btn primary" data-act="trayHide">Hide to tray</button>', false);
  };
  DLG.PRIMARY.trayAsk = 'trayHide';
  A.trayHide = function () { ACM.S.ui.dlg = null; ACM.S.store.ui.trayAsked = true; ACM.save(); ACM.render(); A.hideToTray(); };
  A.trayQuit = function () { ACM.S.ui.dlg = null; ACM.S.store.ui.trayAsked = true; ACM.save(); A.quitNow(); };
})();
