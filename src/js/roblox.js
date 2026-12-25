/* ข้อมูลสาธารณะจาก Roblox ฝั่งหน้าจอ (วันที่ 9)
   ทุกคำขอผ่านชั้น Rust (roblox.rs) ที่จำกัดความถี่ + แคช + มีสวิตช์ปิด · ที่นี่ดูแลแค่ "จะขออะไร / เก็บผลไว้ที่ไหน / แสดงอย่างไร"
   ข้อมูลโปรไฟล์เก็บใน store.profiles[id บัญชี] (แยกจากตัวบัญชี ไม่เข้าไฟล์สำรอง) · ไม่มี cookie/รหัสผ่านในข้อมูลนี้เลย
   โดยปกติไม่ส่ง cookie เลย (ข้อมูลที่ขอเป็นข้อมูลสาธารณะ) ส่งเฉพาะเมื่อผู้ใช้เปิด "Use the saved login" เองและเป็นบัญชีของตัวเอง */
(function () {
  var D = ACM.data, A = ACM.actions;
  var R = (ACM.rbx = {});

  var URL_BASE = 'https://www.roblox.com/users/';
  R.SECTIONS = [
    ['user', 'Account details'], ['avatar', 'Avatar picture'], ['counts', 'Friends and followers'],
    ['badges', 'Roblox badges'], ['inventory', 'Inventory overview'], ['groups', 'Groups']
  ];

  /* ---------- สวิตช์ / ตั้งค่า ---------- */
  R.on = function () { return ACM.S.store.settings.robloxData !== false; };
  R.blocked = function (a) {
    if (!R.on()) return 'Getting data from Roblox is turned off in Settings';
    if (a && a.noFetch) return 'Getting data from Roblox is turned off for this account';
    return '';
  };
  // ส่งค่าสวิตช์/เพดานต่อนาทีไปที่ Rust (ตอนเปิดโปรแกรม และทุกครั้งที่ผู้ใช้เปลี่ยน)
  R.pushConfig = function () {
    var s = ACM.S.store.settings;
    return ACM.api.rbxConfig(s.robloxData !== false, s.robloxPerMinute).catch(function () { /* ignore */ });
  };

  /* ---------- ข้อความผิดพลาดที่อ่านรู้เรื่อง ---------- */
  R.errMsg = function (e) {
    if (!e) return 'Unknown error';
    if (e.code === 'preview') return 'Getting data from Roblox works in the desktop app only';
    return String(e.message || e.code || e);
  };
  // รหัส error ที่ "ลองใหม่ทีหลังได้" (ไม่ต้องทิ้งข้อมูลเก่า)
  R.soft = function (e) { return !!e && (e.code === 'rate_limited' || e.code === 'network' || e.code === 'server'); };
  // รหัสที่ควรหยุดดึงส่วนที่เหลือ (ปิดสวิตช์ / โดนจำกัดความถี่ / ไม่มีเครือข่าย)
  R.stopAll = function (e) { return !!e && (e.code === 'disabled' || e.code === 'rate_limited' || e.code === 'network' || e.code === 'preview'); };

  R.validId = function (v) {
    v = String(v == null ? '' : v).trim();
    return /^[0-9]{1,15}$/.test(v) && Number(v) > 0 ? Number(v) : 0;
  };
  R.validUsername = function (n) {
    n = String(n || '');
    return n.length >= 3 && n.length <= 20 && /^[A-Za-z0-9_]+$/.test(n) && n.charAt(0) !== '_' && n.charAt(n.length - 1) !== '_' && (n.split('_').length - 1) <= 1;
  };

  /* ---------- ลิงก์โปรไฟล์ ---------- */
  R.profileUrl = function (id) { return id ? URL_BASE + id + '/profile' : ''; };
  R.copyLink = function (id) {
    var url = R.profileUrl(id);
    if (!url) return Promise.reject(new Error('This account has no Roblox user ID yet'));
    return ACM.copyText(url);
  };
  R.openLink = function (id) {
    var url = R.profileUrl(id);
    if (!url) return Promise.reject(new Error('This account has no Roblox user ID yet'));
    if (!ACM.isTauri) { try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (e) { /* ignore */ } return Promise.resolve(); }
    return ACM.api.openUrl(url);
  };

  /* ---------- รูป: ย่อเป็น JPEG 96px (เล็กพอเก็บใน data.json และใช้ซ้ำเป็นรูปบัญชี) ---------- */
  R.shrink = function (dataUrl) {
    return new Promise(function (resolve, reject) {
      if (typeof dataUrl !== 'string' || !/^data:image\/(png|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(dataUrl)) return reject(new Error('Roblox did not send a usable picture'));
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), c = document.createElement('canvas');
          if (!s) throw new Error('empty');
          c.width = c.height = 96;
          var g = c.getContext('2d');
          g.fillStyle = '#1b1b22'; g.fillRect(0, 0, 96, 96);
          g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 96, 96);
          resolve(c.toDataURL('image/jpeg', 0.85));
        } catch (e) { reject(new Error('Could not read the picture from Roblox')); }
      };
      img.onerror = function () { reject(new Error('Could not read the picture from Roblox')); };
      img.src = dataUrl;
    });
  };

  // รูปโปรไฟล์ Roblox ของ userId -> JPEG 96px (dataURL)
  R.avatarFor = function (userId, force) {
    return ACM.api.rbxCall('avatar', { userId: userId, type: 'headshot', size: '150x150', image: true, force: !!force }).then(function (r) {
      if (!r || !r.dataUrl) throw { code: 'unavailable', message: 'Roblox has not made this picture yet (' + ((r && r.state) || 'unknown') + '). Try again later' };
      return R.shrink(r.dataUrl).then(function (jpg) { return { jpg: jpg, meta: r.meta }; });
    });
  };

  /* ---------- หา User ID จากชื่อ ---------- */
  // -> {id, name, displayName}  (ชื่อที่ได้กลับมาต้องตรงกับที่ถาม ไม่งั้นถือว่าไม่เจอ)
  R.lookupByName = function (name) {
    name = String(name || '').trim();
    if (!R.validUsername(name)) return Promise.reject({ code: 'bad_input', message: 'Enter a username first (3–20 letters, numbers or one _)' });
    return ACM.api.rbxCall('userByName', { username: name }).then(function (r) {
      if (!r || !r.id) throw { code: 'not_found', message: 'Roblox has no user with this name' };
      return r;
    });
  };

  /* ---------- ข้อมูลโปรไฟล์ที่เก็บไว้ ---------- */
  R.profile = function (id) { return ACM.S.store.profiles[id] || null; };
  R.busy = function (id) { var b = ACM.S.ui.profBusy; return b && b[id] ? b[id] : null; };
  R.clearProfiles = function () { ACM.S.store.profiles = {}; ACM.save(); };
  R.profileCount = function () { return Object.keys(ACM.S.store.profiles || {}).length; };

  R.setUserId = function (id, uid) {
    var a = D.byId(id);
    if (!a) return false;
    if (a.robloxId !== uid) delete ACM.S.store.profiles[id];   // เปลี่ยนเป็นคนละไอดี: ข้อมูลเก่าใช้ไม่ได้
    a.robloxId = uid;
    ACM.save();
    return true;
  };

  function cookieFor(a) {
    // ส่ง cookie เฉพาะเมื่อผู้ใช้เปิดสวิตช์เองเท่านั้น (ข้อมูลที่ขอเป็นข้อมูลสาธารณะอยู่แล้ว)
    return ACM.S.store.settings.robloxUseLogin && a.secret && a.secret.cookie ? a.secret.cookie : null;
  }

  function keepErr(p, sec, e) {
    p.err = p.err || {};
    p.err[sec] = { code: String(e.code || 'error'), message: R.errMsg(e).slice(0, 300), waitSecs: Number(e.waitSecs) || 0, at: Date.now() };
  }

  /* ดึงโปรไฟล์ทีละส่วนตามลำดับ (ส่วนไหนล้มเหลวก็ไม่กระทบส่วนอื่น) · ถูกปิด/โดนจำกัดความถี่ = หยุดทันที ไม่ยิงต่อ */
  R.fetchProfile = function (id, opts) {
    opts = opts || {};
    var a = D.byId(id);
    if (!a) return Promise.reject({ code: 'not_found', message: 'Account no longer exists' });
    var why = R.blocked(a);
    if (why) return Promise.reject({ code: 'disabled', message: why });
    if (!a.robloxId) return Promise.reject({ code: 'no_id', message: 'This account has no Roblox user ID yet. Find it from the username first' });
    if (R.busy(id)) return Promise.resolve(R.profile(id));

    var uid = a.robloxId, S = ACM.S, force = !!opts.force;
    var all = S.store.profiles;
    var p = all[id];
    if (!p || p.userId !== uid) p = all[id] = { userId: uid, data: {}, err: {}, at: {}, fetchedAt: 0 };
    p.data = p.data || {}; p.err = p.err || {}; p.at = p.at || {};
    S.ui.profBusy = S.ui.profBusy || {};
    S.ui.profBusy[id] = { step: '' };
    var stopped = null, wrote = 0, cookie = cookieFor(a);

    function put(sec, value, meta) {
      p.data[sec] = value; delete p.err[sec];
      p.at[sec] = meta && meta.fetchedAt ? meta.fetchedAt : Date.now();
      wrote++;
    }
    function step(sec) {
      if (stopped) { return Promise.resolve(); }
      if (!D.byId(id) || all !== S.store.profiles) { stopped = { code: 'gone', message: 'Account no longer exists' }; return Promise.resolve(); }
      S.ui.profBusy[id].step = sec;
      if (opts.onStep) opts.onStep(sec);
      var call;
      if (sec === 'avatar') call = R.avatarFor(uid, force).then(function (r) { put('avatar', r.jpg, r.meta); });
      else {
        var params = { userId: uid, force: force };
        var ck = (sec === 'counts' || sec === 'inventory' || sec === 'groups') ? cookie : null;
        call = ACM.api.rbxCall(sec, params, ck).then(function (r) {
          var meta = r && r.meta; if (r) delete r.meta;
          if (sec === 'user' && r && r.id && r.id !== uid) throw { code: 'bad_response', message: 'Roblox sent details for a different user' };
          put(sec, r, meta);
        });
      }
      return call.catch(function (e) {
        e = e && typeof e === 'object' ? e : { code: 'error', message: String(e) };
        keepErr(p, sec, e);
        if (R.stopAll(e)) stopped = e;
      }).then(function () { ACM.render(); });
    }

    ACM.render();
    var chain = Promise.resolve();
    R.SECTIONS.forEach(function (s) { chain = chain.then(function () { return step(s[0]); }); });
    return chain.then(function () {
      delete S.ui.profBusy[id];
      if (wrote) p.fetchedAt = Date.now();
      // ชื่อ Roblox ที่เปลี่ยนไปแล้ว: แจ้งให้รู้ แต่ไม่แก้ชื่อบัญชีในโปรแกรมให้เอง (ชื่อนี้ใช้ล็อกอิน/แยกบัญชี)
      ACM.save(); ACM.render();
      if (stopped && stopped.code !== 'gone' && !wrote) return Promise.reject(stopped);
      return p;
    }, function (e) { delete S.ui.profBusy[id]; ACM.render(); throw e; });
  };

  /* ---------- ลิงก์/คัดลอก ใช้ร่วมกับหลายหน้า ---------- */
  A.rbxCopyLink = function (id) {
    var a = D.byId(id);
    R.copyLink(a && a.robloxId).then(function () { ACM.toast('Profile link copied'); }, function (e) { ACM.toast(R.errMsg(e)); });
  };
  A.rbxOpenLink = function (id) {
    var a = D.byId(id);
    R.openLink(a && a.robloxId).catch(function (e) { ACM.toast(R.errMsg(e)); });
  };
})();
