/* เฝ้าหน้าต่าง Roblox: ค้าง (Windows บอกว่า Not Responding) หรือใช้ RAM เกินเพดาน -> ปิดแล้วเปิดเข้าแมพเดิม
   - ปิดไว้ทั้งคู่เป็นค่าเริ่มต้น
   - ปิดเฉพาะจอที่รู้ว่าเป็นบัญชีไหนและเปิดกลับได้ ไม่งั้นแจ้งอย่างเดียว
   - ทำทีละจอ และไม่เกิน 3 ครั้งต่อบัญชีต่อชั่วโมง กันปิด-เปิดวน
   - จอที่ยังตอบสนองแต่ขึ้นกล่อง Disconnected ในเกมไม่นับว่าค้าง (เราไม่อ่านภาพหรือหน่วยความจำของ Roblox) */
(function () {
  var D = ACM.data, A = ACM.actions, U = ACM.ui, C = ACM.clients, L = ACM.launch;
  var W = (ACM.watch = {});

  W.START_GRACE = 90000;   // จอที่เพิ่งเปิดยังโหลดอยู่ ไม่ตรวจ
  W.MIN_SAMPLES = 3;       // ต้องเห็นอย่างน้อยกี่รอบติดกัน
  W.RAM_HOLD = 60000;      // ต้องเกินเพดาน RAM นานเท่านี้
  W.RAM_DIP = 20000;       // ลงต่ำกว่าเพดานแป๊บเดียว (โหมดประหยัดเพิ่งคืน RAM) ไม่เริ่มนับใหม่
  W.MAX_PER_HOUR = 3;
  W.HOUR = 3600000;
  W.POLL = 1500;           // ms ตรวจผลหลังสั่งเปิดใหม่
  W.SECS = 1000;

  var seen = Object.create(null);    // client key -> ตัวนับ
  var history = Object.create(null); // account id -> เวลาที่เคยรีสตาร์ท
  var job = null;                    // รีสตาร์ททีละจอ

  function st() { return ACM.S.store.settings; }
  function on(why) { return why === 'hung' ? !!st().hangRestart : !!st().ramRestart; }
  W.busy = function () { return !!job; };
  W.reset = function () { if (job) clearTimeout(job.timer); job = null; seen = Object.create(null); history = Object.create(null); };

  function tell(type, a, text, kind) {
    ACM.log(type, a ? a.name : '', text);
    if (st().notify && kind) ACM.rejoin.notify(kind, 'Window watch', (a ? a.name + ': ' : '') + text);
  }
  // ข้อความ "ทำไม่ได้" แจ้งครั้งเดียวต่อจอต่อเหตุผล
  function once(s, a, text) {
    if (s.told === text) return;
    s.told = text;
    tell('Error', a, text, 'warn');
    if (!ACM.lock.locked) ACM.toast((a ? a.name + ': ' : '') + text); // ล็อกอยู่ ไม่โชว์ชื่อบัญชี
  }

  // แมพที่จะเปิดกลับ: แมพของ Rejoin ถ้ากำลังเฝ้าบัญชีนี้ > แมพที่เปิดครั้งล่าสุด > แมพที่บันทึกไว้ของบัญชี
  W.targetFor = function (a) {
    var rj = ACM.S.ui.rj;
    if (rj && rj.on && rj.ids.indexOf(a.id) >= 0) return { target: rj.target, name: rj.name };
    var last = (ACM.S.store.ui.lastTarget || {})[a.id];
    return last && last.target ? last : D.effectiveMap(a);
  };

  /* ---------- ดูแต่ละรอบของตัวติดตามหน้าต่าง ---------- */
  function inspect(c, now) {
    var k = C.key(c), s = seen[k] || (seen[k] = { hungSince: 0, hungN: 0, ramSince: 0, ramAt: 0, ramN: 0, told: '' });
    if (now - c.startedMs < W.START_GRACE) return null;
    if (on('hung') && c.hung) { if (!s.hungN) s.hungSince = now; s.hungN++; }
    else { s.hungN = 0; }
    var over = on('ram') && c.ramMb > Number(st().ramLimitMb);
    if (over) { if (!s.ramN) s.ramSince = now; s.ramN++; s.ramAt = now; }
    else if (!on('ram') || now - s.ramAt > W.RAM_DIP) { s.ramN = 0; }
    if (s.hungN >= W.MIN_SAMPLES && now - s.hungSince >= Number(st().hangSecs) * W.SECS) return { c: c, s: s, why: 'hung' };
    if (over && s.ramN >= W.MIN_SAMPLES && now - s.ramSince >= W.RAM_HOLD) return { c: c, s: s, why: 'ram' };
    return null;
  }

  W.sample = function (list) {
    if (!on('hung') && !on('ram')) { seen = Object.create(null); return; }
    var now = Date.now(), alive = Object.create(null), due = [];
    list.forEach(function (c) {
      alive[C.key(c)] = 1;
      var d = inspect(c, now);
      if (d) due.push(d);
    });
    Object.keys(seen).forEach(function (k) { if (!alive[k]) delete seen[k]; });
    due.sort(function (x, y) { return (x.why === 'hung' ? 0 : 1) - (y.why === 'hung' ? 0 : 1); });
    for (var i = 0; i < due.length; i++) {
      if (job || L.active() || ACM.login.active()) return; // รอรอบหน้า
      consider(due[i], now);
    }
  };
  C.on('sample', W.sample);

  function consider(d, now) {
    var c = d.c, s = d.s, a = C.owner(c);
    var what = d.why === 'hung' ? 'A window is not responding' : 'A window is over the RAM limit';
    if (!a) return once(s, null, what + ' but it is not linked to an account. Pick the account on the Multi-Instance page');
    var t = W.targetFor(a);
    if (!L.usable(a) || !t.target || !D.validTarget(t.target)) return once(s, a, what + ' but the app cannot open it again (no password or map). It was left open');
    var times = (history[a.id] || []).filter(function (x) { return now - x < W.HOUR; });
    history[a.id] = times;
    if (times.length >= W.MAX_PER_HOUR) return once(s, a, 'Auto restart stopped: already restarted ' + W.MAX_PER_HOUR + ' times in an hour. The window was left open');
    s.hungN = 0; s.ramN = 0; // ถ้าปิดไม่สำเร็จ ต้องค้าง/เกินครบเวลาใหม่ก่อนลองอีก
    job = { id: a.id, why: d.why, target: t.target, name: t.name || '', fails: 0, timer: null };
    close(job, c, s);
  }

  /* ---------- ปิดแล้วเปิดใหม่ ---------- */
  function current(j) { return job === j; }
  function done() { if (job) clearTimeout(job.timer); job = null; }

  function close(j, c, s) {
    var a = D.byId(j.id);
    // เช็คตัวล็อกหลายจอก่อนปิด: ถ้าเปิดใหม่ไม่ได้แน่ๆ ไม่ต้องปิด
    (ACM.multi ? ACM.multi.ensure() : Promise.resolve(true)).then(function (ready) {
      if (!current(j)) return;
      if (!on(j.why) || L.active()) return done();
      if (!ready) { done(); return once(s, a, 'The window was left open: Multi-Instance does not hold its lock, so it could not be opened again'); }
      var r = D.runtime[j.id];
      if (!r || r.key !== C.key(c)) return done(); // จอเปลี่ยนไปแล้วระหว่างรอ
      r.closing = true; // ไม่ให้ Rejoin นับว่าหลุดเอง
      history[j.id].push(Date.now());
      tell('Rejoin', a, j.why === 'hung' ? 'Restarting a frozen window' : 'Restarting a window over the RAM limit (' + C.fmtMb(c.ramMb) + ')', 'drop');
      ACM.api.closeClient(c.pid, true).then(function (res) {
        if (!current(j)) return;
        if (!res || !res.closed) return stuck(j, 'the window did not close');
        C.forget(j.id);
        open(j);
      }, function (e) {
        if (!current(j)) return;
        if (!D.runtime[j.id]) return open(j); // ปิดไปเองพอดี
        stuck(j, ACM.errText(e));
      });
    });
  }

  function stuck(j, why) {
    if (D.runtime[j.id]) delete D.runtime[j.id].closing;
    giveUp(j, why);
  }
  function giveUp(j, why) {
    var a = D.byId(j.id);
    done();
    tell('Error', a, 'Auto restart stopped: ' + why, 'warn');
    ACM.render();
  }
  function later(j, ms, fn) { clearTimeout(j.timer); j.timer = setTimeout(function () { if (current(j)) fn(j); }, ms); }

  function open(j) {
    var a = D.byId(j.id);
    if (!a || !on(j.why)) return done();
    if (D.status(a) === 'Running') return success(j);
    if (L.active() || ACM.login.active()) return later(j, W.POLL, open);
    var plan = L.plan([j.id], { mode: 'pick', target: j.target, targetName: j.name });
    if (plan[0].skip) return giveUp(j, plan[0].skip);
    L.start(plan, 0);
    check(j, ACM.S.ui.run);
    ACM.render();
  }

  function check(j, run) {
    var a = D.byId(j.id);
    if (!a) return done();
    var status = D.status(a);
    if (status === 'Running') return success(j);
    if ((run && !run.done) || status === 'Launching') return later(j, W.POLL, function () { check(j, run); });
    var item = run && run.items[0];
    if (run && run.stop) return done(); // ผู้ใช้กด Cancel
    var why = (item && item.state === 'error' && item.msg) || 'Roblox did not open a window';
    j.fails += 1;
    if ((item && item.signInFailed) || /too many requests|limiting requests/i.test(why) || j.fails >= Math.max(1, Number(st().retries) || 1)) return giveUp(j, why);
    later(j, Math.max(1, Number(st().rejoinDelay) || 0) * W.SECS, open);
  }

  function success(j) {
    var a = D.byId(j.id);
    done();
    tell('Rejoin', a, 'Window restarted', 'ok');
    ACM.render();
  }

  /* ---------- สวิตช์ (หน้า Multi-Instance และ Settings ใช้ร่วมกัน) ---------- */
  W.rows = function () {
    var s = st();
    return U.row('Restart a frozen window', 'When Windows reports a Roblox window as not responding, close it and open the same map again. An in-game “Disconnected” box does not count', U.sw('hangRestart', 'Restart a frozen window')) +
      (s.hangRestart ? U.row('Frozen for', 'How long it must stay frozen first', U.stepper('hangSecs', 15, 180, 's', 'frozen seconds', 15)) : '') +
      U.row('Restart a window that uses too much RAM', 'Close and open it again after it stays over the limit for a minute. At most 3 restarts per account in an hour', U.sw('ramRestart', 'Restart a window that uses too much RAM')) +
      (s.ramRestart ? U.row('RAM limit per window', 'Compare with the RAM column of the client list. Set it well above what a normal window uses', U.stepper('ramLimitMb', 500, 16000, 'MB', 'RAM limit', 250)) : '');
  };
})();
