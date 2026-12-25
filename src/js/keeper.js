/* ต่ออายุการเข้าสู่ระบบ (คุกกี้)
   Roblox หมุนคุกกี้เป็นระยะ ถ้าไม่เก็บตัวใหม่ คุกกี้เดิมจะใช้ไม่ได้ในไม่นาน
   - sync: หลังทุกคำขอที่แนบคุกกี้ (เปิดเกม/ตรวจ/ดึงข้อมูล/ต่ออายุ) ขอตัวใหม่จากฝั่ง Rust มาบันทึกแทนทันที
   - tick: ถ้าเปิด "Keep saved logins fresh" ระหว่างที่โปรแกรมเปิดอยู่ จะขอต่ออายุทีละบัญชีเป็นระยะ
   ฝั่งนี้เห็นแค่ข้อความที่เข้ารหัส DPAPI ไม่เห็นคุกกี้จริง */
(function () {
  var D = ACM.data;
  var K = (ACM.keeper = {});

  K.EVERY_MS = 3 * 3600 * 1000;   // ต่ออายุแต่ละบัญชีเมื่อครบเวลานี้
  K.CHECK_MS = 10 * 60 * 1000;    // ตรวจว่ามีบัญชีถึงเวลาหรือยัง
  K.START_MS = 20000;             // รอบแรกหลังเปิดโปรแกรม
  K.GAP_MS = 8000;                // เว้นระหว่างบัญชี (กัน Roblox จำกัดความถี่)
  K.running = false;

  // รับคุกกี้ตัวใหม่ (ที่เข้ารหัสแล้ว) มาแทนของเดิม แล้วเขียนลงไฟล์ทันที
  K.sync = function () {
    var S = ACM.S;
    if (!S || S.noSave) return Promise.resolve(0);
    var blobs = D.list().map(function (a) { return a.secret.cookie; }).filter(Boolean);
    if (!blobs.length) return Promise.resolve(0);
    return ACM.api.cookieSync(blobs).then(function (pairs) {
      if (!Array.isArray(pairs) || !pairs.length) return 0;
      var next = Object.create(null), n = 0;
      pairs.forEach(function (p) { if (p && typeof p.from === 'string' && typeof p.to === 'string' && p.to) next[p.from] = p.to; });
      D.list().forEach(function (a) {
        var to = a.secret.cookie && next[a.secret.cookie];   // ผู้ใช้เปลี่ยนคุกกี้ระหว่างรอ = ไม่ตรงแล้ว ไม่ทับ
        if (to) { a.secret.cookie = to; n++; }
      });
      return n ? ACM.flush().then(function () { return n; }) : 0;
    }).catch(function () { return 0; });
  };

  // บัญชีที่ถึงเวลาต่ออายุ (ข้ามบัญชีที่หมดอายุแล้ว และบัญชีที่ปิดการติดต่อ Roblox ไว้)
  K.due = function (now) {
    return D.list().filter(function (a) {
      return !!a.secret.cookie && !a.expired && !a.noFetch && !(Math.abs(now - (a.keptAt || 0)) < K.EVERY_MS);
    });
  };

  function allowed() {
    var S = ACM.S;
    return !!(ACM.isTauri && S && !S.noSave && S.store.settings.keepLogin);   // บันทึกไม่ได้ = ห้ามต่ออายุ (ตัวเก่าจะเสีย)
  }

  // ต่ออายุหนึ่งบัญชี -> 'next' | 'stop'
  function one(a, lost) {
    var sent = a.secret.cookie;
    return ACM.api.refreshCookie(sent).then(function () {
      a.keptAt = Date.now();
      ACM.save();
      return 'next';
    }, function (e) {
      var code = e && e.code;
      if (!code || code === 'rate_limited' || code === 'network' || code === 'preview') return 'stop';   // ลองรอบหน้า
      if (code === 'cookie_invalid') {
        if (a.secret.cookie === sent) {
          a.expired = true;
          a.sec.session = { state: 'expired', at: Date.now(), msg: '' };
          lost.push(a.name);
          ACM.log('Security', a.name, 'The saved sign-in has expired. Log in again to get a new one');
        }
      } else {
        a.keptAt = Date.now();   // ต่ออายุไม่ได้ด้วยเหตุอื่น: รอรอบถัดไป ไม่ยิงซ้ำทุก 10 นาที
      }
      ACM.save();
      return 'next';
    });
  }

  K.tick = function () {
    if (K.running || !allowed()) return Promise.resolve();
    var ids = K.due(Date.now()).map(function (a) { return a.id; });
    if (!ids.length) return Promise.resolve();
    K.running = true;
    var lost = [];
    return new Promise(function (resolve) {
      function done() {
        K.running = false;
        if (lost.length) {
          if (ACM.security && ACM.security.notifyCheck) ACM.security.notifyCheck();
          // ข้อความที่บอกชื่อบัญชีและวิธีแก้มาทีหลัง จะได้ไม่ถูกข้อความรวมของหน้า Security ทับ
          ACM.toast(lost.length === 1 ? lost[0] + ' needs to log in again (Edit, then Log in with Roblox)' : lost.length + ' accounts need to log in again');
        }
        resolve();
      }
      function step(i) {
        if (i >= ids.length || !allowed()) return done();
        // มีงานอื่นกำลังใช้คุกกี้อยู่ (เปิดเกม/ตรวจ session) -> รอให้จบก่อน
        var review = ACM.S.ui.sec && ACM.S.ui.sec.review;
        if ((ACM.launch && ACM.launch.active()) || (review && review.running)) return setTimeout(function () { step(i); }, K.GAP_MS);
        var a = D.byId(ids[i]);
        if (!a || !a.secret.cookie || a.expired) return step(i + 1);
        one(a, lost).then(function (r) {
          if (r === 'stop' || i + 1 >= ids.length) return done();
          setTimeout(function () { step(i + 1); }, K.GAP_MS);
        });
      }
      step(0);
    });
  };

  var timers = false;
  K.start = function () {
    if (!ACM.isTauri || timers) return;
    timers = true;
    setTimeout(function () { K.tick(); }, K.START_MS);
    setInterval(function () { K.tick(); }, K.CHECK_MS);
  };
})();
