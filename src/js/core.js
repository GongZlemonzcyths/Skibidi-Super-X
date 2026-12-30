/* แกนกลางของโปรแกรม: namespace, ค่าเริ่มต้น, เชื่อม Rust (Tauri), บันทึกข้อมูล, toast, บันทึก log */
(function () {
  var ACM = (window.ACM = {
    VERSION: '0.4.1',
    pages: {},     // หน้าต่างๆ (js/pages/*.js)
    actions: {},   // data-act  (คลิก)
    changes: {},   // data-change (checkbox/select)
    inputs: {},    // data-input (พิมพ์)
    S: null        // state
  });

  /* ---------- ค่าเริ่มต้น (ที่เดียว ฝั่ง UI เติมให้เองตอนโหลด) ---------- */
  ACM.defaults = function () {
    return {
      settings: {
        language: 'English', theme: 'Dark',
        startup: false, tray: false,
        lock: false, lockAfter: '15 min',
        autoBackup: true, encBackup: false, interval: '6 h', backupKeep: 10, lastBackupAt: 0, lastBackupSig: '', lastBackupName: '',
        webhookUrl: '', notify: true, autoRejoin: true, rejoinDelay: 10, retries: 3,
        autoUpdate: true, channel: 'Stable',
        saver: false, fps: false, prio: true,
        dev: false, arrange: 'Grid', arrangeW: 800, arrangeH: 450,
        multiInstance: false, keepLogin: true, launchDelay: 5, migrated: 0,
        hangRestart: false, hangSecs: 30, ramRestart: false, ramLimitMb: 2000,
        robloxData: true, robloxPerMinute: 30, robloxUseLogin: false,
        secPwDays: 90, secBackupDays: 7, secMaskSecs: 10, secMaskBlur: true, secMaskNames: false, secNotify: true, secWebhook: false, secNotifiedAt: 0,
        slots: [],
        backupDaily: false, backupAt: '03:00',
        accent: 'red', density: 'Comfortable', fontSize: 'Default', sideStyle: 'Full', navOrder: [], navHidden: [],
        shortcuts: true, keys: {}, logKeep: 1000
      },
      ui: { lastPage: 'dashboard', sort: 'added-desc', clientMap: {}, seenVersion: '' }
    };
  };

  // เติมค่าเริ่มต้นเฉพาะคีย์ที่ยังไม่มี (ค่าที่ผู้ใช้ตั้งไว้ไม่ถูกแตะ)
  function fill(target, defs) {
    target = target && typeof target === 'object' && !Array.isArray(target) ? target : {};
    Object.keys(defs).forEach(function (k) {
      if (target[k] === undefined) target[k] = defs[k];
    });
    return target;
  }

  /* ---------- เชื่อม Rust ผ่าน Tauri (ถ้าเปิดในเบราว์เซอร์ใช้ของจำลองสำหรับดู UI เท่านั้น) ---------- */
  var T = window.__TAURI__;
  var invoke = T && T.core && T.core.invoke ? T.core.invoke : null;
  ACM.isTauri = !!invoke;

  // โหมดเบราว์เซอร์ "ไม่ได้เข้ารหัสจริง" ใช้ดู UI ตอนพัฒนาเท่านั้น (ป้าย preview: ทำให้แยกออกได้ และโปรแกรมจริงไม่ยอมรับ)
  var PREVIEW = 'preview:';
  function toB64(s) {
    var bytes = new TextEncoder().encode(s), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function fromB64(b) {
    var bin = atob(b), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(arr);
  }
  ACM.errText = function (e) { return String((e && e.message) || e || 'Unknown error'); };
  // เรียกคำสั่ง Rust ที่มีเฉพาะในโปรแกรมจริง (เบราว์เซอร์: error ชัดเจน ไม่เงียบ)
  function call(cmd, args) {
    if (invoke) return invoke(cmd, args || {});
    return Promise.reject({ code: 'preview', message: 'This works in the desktop app only' });
  }

  // คำขอที่แนบคุกกี้จบแล้ว (สำเร็จหรือไม่ก็ตาม) -> เก็บคุกกี้ตัวใหม่ที่ Roblox อาจส่งมา
  function used(p) {
    var keep = function () { if (ACM.keeper) ACM.keeper.sync(); };
    p.then(keep, keep);
    return p;
  }

  ACM.api = {
    appInfo: function () {
      if (invoke) return invoke('app_info');
      return Promise.resolve({ name: 'acmr', version: ACM.VERSION, dataDir: '(browser preview: localStorage)', schemaVersion: 1 });
    },
    loadStore: function () {
      if (invoke) return invoke('load_store');
      try { var t = localStorage.getItem('acmr.store'); return Promise.resolve(t ? JSON.parse(t) : null); }
      catch (e) { return Promise.resolve(null); }
    },
    saveStore: function (store) {
      if (invoke) return invoke('save_store', { store: store });
      try { localStorage.setItem('acmr.store', JSON.stringify(store)); } catch (e) { /* ignore */ }
      return Promise.resolve();
    },

    // เข้ารหัสรหัสผ่าน/Cookie (Windows DPAPI ผ่าน Rust) -> สตริง base64
    protectMany: function (texts) {
      if (invoke) return invoke('protect_many', { texts: texts });
      return Promise.resolve(texts.map(function (t) { return PREVIEW + toB64(t); }));
    },
    unprotect: function (blob) {
      if (invoke) return invoke('unprotect_text', { blob: blob });
      if (String(blob).indexOf(PREVIEW) === 0) return Promise.resolve(fromB64(String(blob).slice(PREVIEW.length)));
      return Promise.reject(new Error('Cannot decrypt this value outside the real app'));
    },

    // เปิดเกมด้วย cookie ที่เข้ารหัสไว้ (ถอดรหัสในฝั่ง Rust เท่านั้น cookie ไม่ผ่านหน้าจอ) -> {placeId, private, warning}
    // error = {code, message}
    launch: function (cookieBlob, target) {
      if (invoke) return used(invoke('launch_roblox', { cookieBlob: cookieBlob, target: target }));
      return Promise.reject({ code: 'preview', message: 'Launching works in the desktop app only' });
    },
    // โหมด Multi-Instance (ทดลอง) -> {enabled, alreadyRunning, blocked}
    setMultiInstance: function (enabled) {
      if (invoke) return invoke('set_multi_instance', { enabled: !!enabled });
      return Promise.reject(new Error('Multi-Instance works in the desktop app only'));
    },

    /* ---- Roblox client ที่เปิดอยู่ (วันที่ 4) — ใช้ได้เฉพาะในโปรแกรมจริง ---- */
    // -> {clients: [{pid, startedMs, ramMb, cpu|null, hasWindow}], system: {cpu|null, ramUsedMb, ramTotalMb}|null}
    listClients: function (prio, saver) {
      if (invoke) return invoke('list_clients', { prio: !!prio, saver: !!saver });
      return Promise.reject(new Error('Monitoring works in the desktop app only'));
    },
    robloxRunning: function () { return invoke ? invoke('roblox_running') : Promise.resolve(0); },
    focusClient: function (pid) { return call('focus_client', { pid: pid }); },
    // force=true: ขอปิดดีๆ ก่อน 4 วินาที ถ้ายังไม่ปิดจึงบังคับปิด -> {closed, forced}
    closeClient: function (pid, force) { return call('close_client', { pid: pid, force: !!force }); },
    // -> {arranged, skipped}
    arrangeClients: function (pids, layout, w, h) { return call('arrange_clients', { pids: pids, layout: layout, customW: w, customH: h }); },

    /* ---- ล็อกอินด้วยหน้าเว็บ Roblox: ได้กลับมาเฉพาะ cookie ที่เข้ารหัสแล้ว ---- */
    // ส่งชื่อ + รหัสผ่าน (ที่เข้ารหัสอยู่) ไปให้ Rust กรอกในหน้าล็อกอิน -> true ถ้ากรอกให้
    loginStart: function (username, passwordBlob) { return call('login_start', { username: username || null, passwordBlob: passwordBlob || null }); },
    // -> {state: 'waiting'|'closed'|'done', userId, name, displayName, blob}   error = {code, message}
    loginPoll: function () { return call('login_poll'); },
    loginCancel: function () { return invoke ? invoke('login_cancel') : Promise.resolve(); },
    // ตรวจ cookie ที่บันทึกไว้ -> {userId, name, displayName}   error = {code, message}
    verifyCookie: function (cookieBlob) { return used(call('verify_cookie', { cookieBlob: cookieBlob })); },
    // ต่ออายุการเข้าสู่ระบบ / รับคุกกี้ตัวใหม่ที่ Roblox หมุนมา (keeper.js)
    refreshCookie: function (cookieBlob) { return used(call('refresh_cookie', { cookieBlob: cookieBlob })); },
    cookieSync: function (blobs) { return call('cookie_sync', { blobs: blobs }); },

    /* ---- Discord webhook (url ส่งไปให้ Rust ตรวจรูปแบบอีกชั้น) ---- */
    sendWebhook: function (url, title, text, color) { return call('send_webhook', { url: url, title: title, text: text, color: color }); },

    /* ---- สำรอง / กู้คืน (ไฟล์อยู่ใน Documents\Skibidi Super X Account Manager\Backups) ---- */
    backupCreate: function (kind, data, stamp, now, passphrase, keep) { return call('backup_create', { kind: kind, data: data, stamp: stamp, now: now, passphrase: passphrase || null, keep: keep }); },
    backupList: function () { return call('backup_list'); },
    backupPrepare: function (name, text, passphrase) { return call('backup_prepare', { name: name || null, text: text || null, passphrase: passphrase || null }); },
    openFolder: function (which) { return call('open_folder', { which: which }); },

    /* ---- อัปเดตในโปรแกรม ---- */
    checkUpdate: function (repo, beta) { return call('check_update', { repo: repo, beta: !!beta }); },
    downloadUpdate: function (url, name, sha256, version) { return call('download_update', { url: url, name: name, sha256: sha256, version: version }); },
    updateProgress: function () { return call('update_progress'); },
    installUpdate: function () { return call('install_update'); },
    quitApp: function () { return call('quit_app'); },

    /* ---- ล็อก PIN / ถาดระบบ / เริ่มพร้อม Windows (วันที่ 7) ---- */
    // -> {hasPin, waitSecs}
    lockStatus: function () { return call('lock_status'); },
    // error = {code: wrong|wait|bad_pin|no_pin|io|internal, message, waitSecs}
    lockSetPin: function (current, newPin) { return call('lock_set_pin', { current: current || null, newPin: newPin }); },
    lockVerify: function (pin) { return call('lock_verify', { pin: pin }); },
    lockClear: function (pin) { return call('lock_clear', { pin: pin }); },
    startupGet: function () { return call('startup_get'); },
    startupSet: function (enabled) { return call('startup_set', { enabled: !!enabled }); },
    trayApply: function (enabled, open, lock, quit) { return call('tray_apply', { enabled: !!enabled, open: open, lock: lock, quit: quit }); },
    hideWindow: function () { return call('hide_window'); },
    showWindow: function () { return call('show_window'); },

    /* ---- ข้อมูลสาธารณะจาก Roblox (วันที่ 9) — ผ่านชั้นกันยิงถี่/แคชในฝั่ง Rust เสมอ ----
       cookie ส่งเป็น blob ที่เข้ารหัสไว้ ถอดรหัสในฝั่ง Rust เท่านั้น  error = {code, message, waitSecs?, status?} */
    rbxCall: function (op, params, cookieBlob) {
      var p = call('rbx_call', { op: op, params: params || {}, cookieBlob: cookieBlob || null });
      return cookieBlob ? used(p) : p;
    },
    rbxConfig: function (enabled, perMinute) { return invoke ? invoke('rbx_config', { enabled: !!enabled, perMinute: perMinute }) : Promise.resolve(); },
    rbxStatus: function () { return call('rbx_status'); },
    rbxHistory: function () { return call('rbx_history'); },
    rbxHistoryBody: function (id) { return call('rbx_history_body', { id: id }); },
    rbxClearCache: function () { return call('rbx_clear_cache'); },
    rbxResetCounters: function () { return call('rbx_reset_counters'); },
    openUrl: function (url) { return call('open_url', { url: url }); },

    /* ---- Diagnostics + error log ---- */
    runDiagnostics: function () { return call('run_diagnostics'); },
    logError: function (kind, message) { return invoke ? invoke('log_error', { kind: kind, message: message }) : Promise.resolve(); },
    readErrorLog: function () { return invoke ? invoke('read_error_log') : Promise.resolve(''); },
    clearErrorLog: function () { return invoke ? invoke('clear_error_log') : Promise.resolve(); },

    // เขียนไฟล์ Export -> คืนตำแหน่งไฟล์ (เบราว์เซอร์: ดาวน์โหลดแทน)
    exportFile: function (fileName, content) {
      if (invoke) return invoke('export_file', { fileName: fileName, content: content });
      var url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
      var a = document.createElement('a');
      a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      return Promise.resolve('(downloaded) ' + fileName);
    }
  };

  /* ---------- หน้าต่าง (ปุ่ม minimize / maximize / close ของ title bar เอง) ---------- */
  ACM.win = {
    get: function () {
      return T && T.window && T.window.getCurrentWindow ? T.window.getCurrentWindow() : null;
    },
    minimize: function () { var w = ACM.win.get(); if (w) w.minimize(); },
    toggleMax: function () { var w = ACM.win.get(); if (w) w.toggleMaximize(); },
    close: function () { var w = ACM.win.get(); if (w) w.close(); }
  };

  /* ---------- state + บันทึกข้อมูล ---------- */
  ACM.UPDATE_REPO = 'GongZlemonzcyths/Skibidi-Super-X'; // ที่มาของอัปเดต ไม่แสดงในหน้าจอ
  ACM.init = function (loaded, info, noSave) {
    var d = ACM.defaults();
    var store = loaded && typeof loaded === 'object' && !Array.isArray(loaded) ? loaded : {};
    store.settings = fill(store.settings, d.settings);
    // วันที่ 7: ค่า tray/startup เดิมเป็นแค่ค่าที่บันทึกไว้ (ยังไม่ทำงานจริง) เริ่มใหม่เป็น "ปิด" ให้ผู้ใช้เลือกเอง ไม่เปิดเองโดยไม่ถาม
    if (!(store.settings.migrated >= 7)) { store.settings.tray = false; store.settings.startup = false; store.settings.migrated = 7; }
    delete store.settings.updateRepo;   // รุ่นเก่าเก็บที่อยู่อัปเดตไว้ในค่าตั้ง: ตอนนี้ตายตัวในโปรแกรม (ACM.UPDATE_REPO)
    store.ui = fill(store.ui, d.ui);
    ['accounts', 'groups', 'maps', 'logs'].forEach(function (k) { if (!Array.isArray(store[k])) store[k] = []; });
    // วันที่ 9: ข้อมูลโปรไฟล์ที่ดึงจาก Roblox (แยกจากตัวบัญชี) คีย์ = id บัญชี
    if (!store.profiles || typeof store.profiles !== 'object' || Array.isArray(store.profiles)) store.profiles = {};
    // วันที่ 10: ประวัติด้านความปลอดภัย (แยกจาก Activity Logs เพื่อไม่หายตอนกด Clear logs)
    if (!store.security || typeof store.security !== 'object' || Array.isArray(store.security)) store.security = {};
    store.security.audit = (Array.isArray(store.security.audit) ? store.security.audit : []).filter(function (l) { return l && typeof l === 'object' && typeof l.t === 'number'; }).slice(0, 500);
    if (ACM.data && ACM.data.normalize) ACM.data.normalize(store);
    if (ACM.auto) ACM.auto.normalize(store);   // วันที่ 16
    if (ACM.prefs) ACM.prefs.normalize(store); // วันที่ 18: รูปลักษณ์/เมนู/ปุ่มลัด
    ACM.S = {
      store: store, info: info,
      page: store.ui.lastPage && store.ui.lastPage !== 'profile' && ACM.pages[store.ui.lastPage] ? store.ui.lastPage : 'dashboard',
      toast: '',
      noSave: !!noSave, // โหลดไม่สำเร็จ -> ห้ามเขียนทับไฟล์เดิม
      ui: {} // สถานะชั่วคราวของแต่ละหน้า (ไม่บันทึกลงไฟล์)
    };
  };

  var saveTimer = null;
  ACM.save = function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(ACM.flush, 400);
  };
  ACM.flush = function () {
    clearTimeout(saveTimer);
    if (!ACM.S || ACM.S.noSave) return Promise.resolve();
    return ACM.api.saveStore(ACM.S.store).catch(function (e) {
      ACM.toast('Save failed: ' + ACM.errText(e));
    });
  };
  window.addEventListener('pagehide', function () { ACM.flush(); });

  /* ---------- toast ---------- */
  var toastTimer = null;
  ACM.toast = function (msg) {
    ACM.S.toast = msg;
    ACM.render();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { ACM.S.toast = ''; ACM.render(); }, 3600);
  };

  /* ---------- Activity log (ห้ามใส่รหัสผ่าน/Cookie ในข้อความ) ---------- */
  var AUDIT_MAX = 500;
  ACM.log = function (type, account, text) {
    var L = ACM.S.store.logs;
    L.unshift({ t: Date.now(), type: type, account: account || '', text: String(text || '') });
    var keep = ACM.S.store.settings.logKeep || 1000;   // ตั้งได้ในหน้า Settings > Data
    if (L.length > keep) L.length = keep;
    if (type === 'Security') { // สำเนาเข้า Security Audit Log (เก็บแยก ไม่หายเมื่อล้าง Activity Logs)
      var AU = ACM.S.store.security.audit;
      AU.unshift({ t: L[0].t, type: type, account: L[0].account, text: L[0].text });
      if (AU.length > AUDIT_MAX) AU.length = AUDIT_MAX;
    }
    ACM.save();
  };

  /* ---------- บันทึก error ที่ไม่ได้ดักไว้ลงไฟล์ errors.log (ไว้ส่งมาแก้ทีเดียว) ----------
     ข้อความผ่านการลบ cookie/ข้อมูลลับในฝั่ง Rust อีกรอบ จำกัดจำนวนกันท่วมไฟล์ */
  var errSeen = Object.create(null), errCount = 0, ERR_MAX = 40;
  ACM.reportError = function (kind, msg) {
    msg = String(msg || '').slice(0, 1500);
    if (!msg || errCount >= ERR_MAX || errSeen[msg]) return;
    errSeen[msg] = 1; errCount++;
    try { console.error('[' + kind + ']', msg); } catch (e) { /* ignore */ }
    if (invoke) { try { ACM.api.logError(kind, msg).catch(function () { /* ignore */ }); } catch (e) { /* ignore */ } }
  };
  window.addEventListener('error', function (e) {
    ACM.reportError('js', (e.message || 'error') + (e.filename ? ' (' + String(e.filename).split('/').pop() + ':' + (e.lineno || 0) + ')' : ''));
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    ACM.reportError('promise', r && (r.stack || r.message) ? (r.stack || r.message) : (r && r.code ? r.code + ': ' + (r.message || '') : String(r)));
  });

  /* ---------- ตัวช่วยเล็กๆ ---------- */
  ACM.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  ACM.set = function (key, value) {
    ACM.S.store.settings[key] = value;
    ACM.save();
    ACM.render();
    if (key === 'language' && ACM.sys && ACM.sys.applyTray) ACM.sys.applyTray(); // ข้อความเมนูถาดระบบตามภาษา
    if ((key === 'robloxData' || key === 'robloxPerMinute') && ACM.rbx) ACM.rbx.pushConfig(); // ชั้นข้อมูล Roblox (Rust) ต้องรู้สวิตช์/เพดานใหม่ทันที
  };
  ACM.pad2 = function (n) { return ('0' + n).slice(-2); };
  ACM.nowHHMM = function () {
    var d = new Date();
    return ACM.pad2(d.getHours()) + ':' + ACM.pad2(d.getMinutes());
  };
})();
