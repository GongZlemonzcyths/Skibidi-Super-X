/* Rejoin + Discord webhook (วันที่ 5)
   - Start Rejoin: เปิดบัญชีที่เลือกเข้าแมพที่เลือก แล้วเฝ้าดู ถ้า client ปิดเอง (ไม่ใช่เราสั่งปิด) จะรอแล้วเปิดใหม่
   - ลองใหม่ได้ตามจำนวน Retry attempts ถ้าไม่สำเร็จหยุดบัญชีนั้นและแจ้ง · cookie หมดอายุ/ถูกจำกัดความถี่ = หยุดทันที ไม่ยิงซ้ำ
   - สถานะอยู่ในหน้าจอเท่านั้น: ปิดโปรแกรมแล้วต้องกด Start Rejoin ใหม่ (ตั้งใจ: ไม่เปิดเกมเองโดยไม่มีใครเห็น) */
(function () {
  var D = ACM.data, A = ACM.actions, L = ACM.launch, esc = ACM.esc;
  var R = (ACM.rejoin = {});
  R.POLL = 1500;          // ms ตรวจผลหลังสั่งเปิดใหม่ (ปรับได้ตอนเทสต์)
  R.RETRY_BUSY = 3000;    // ms รอเมื่อมีงาน Launch อื่นกำลังรัน

  function st() { return ACM.S.store.settings; }
  function sess() { return ACM.S.ui.rj || null; }
  R.active = function () { var s = sess(); return !!(s && s.on); };
  R.jobs = function () { var s = sess(); return s ? s.jobs : {}; };

  /* ---------- แมพที่เลือก: ช่องกรอกเอง > แมพโปรดที่เลือก ---------- */
  R.target = function () {
    var u = ACM.S.ui, custom = String(u.rejoinCustom || '').trim();
    if (custom) return { target: custom, name: '' };
    var f = u.rejoinMap ? D.favByName(u.rejoinMap) : null;
    return f ? { target: f.target, name: f.name } : { target: '', name: '' };
  };

  /* ---------- Discord webhook ---------- */
  var COLORS = { drop: 0xf87171, ok: 0x4ade80, warn: 0xfbbf24, info: 0x60a5fa };
  var lastSend = 0, queue = [], sending = false, lastErr = '';
  R.webhookReady = function () { return /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/.test(String(st().webhookUrl || '').trim()); };
  // ส่งตามคิว ห่างกันอย่างน้อย 1.5 วินาที (Discord จำกัดความถี่) ไม่เคย throw
  R.notify = function (kind, title, text) {
    if (!R.webhookReady()) return;
    queue.push({ title: title, text: text, color: COLORS[kind] || COLORS.info });
    if (queue.length > 20) queue.shift();
    pump();
  };
  function pump() {
    if (sending || !queue.length) return;
    sending = true;
    var wait = Math.max(0, lastSend + (R.GAP == null ? 1500 : R.GAP) - Date.now());
    setTimeout(function () {
      var m = queue.shift();
      lastSend = Date.now();
      ACM.api.sendWebhook(String(st().webhookUrl).trim(), m.title, m.text, m.color).then(function () { lastErr = ''; }, function (e) {
        var msg = ACM.errText(e);
        if (e && e.code !== 'preview' && msg !== lastErr) { ACM.log('Error', '', 'Webhook failed: ' + msg); }
        lastErr = msg;
      }).then(function () { sending = false; pump(); });
    }, wait);
  }
  R.testWebhook = function () {
    var url = String(st().webhookUrl || '').trim();
    if (!url) return Promise.reject(new Error('Paste a webhook URL first'));
    if (!R.webhookReady()) return Promise.reject(new Error('That is not a Discord webhook link. It looks like https://discord.com/api/webhooks/…'));
    return ACM.api.sendWebhook(url, 'Test message', 'Skibidi Super X Account Manager can reach this channel.', COLORS.info);
  };

  /* ---------- เริ่ม/หยุด ---------- */
  A.rejoinToggle = function () {
    if (R.active()) return A.rejoinStop();
    var u = ACM.S.ui, rs = u.rejoinSel || {};
    var ids = D.list().filter(function (a) { return rs[a.id]; }).map(function (a) { return a.id; });
    if (!ids.length) return ACM.toast('Choose at least one account to keep in the map');
    var t = R.target();
    if (!t.target) return ACM.toast('Pick a favorite map or paste a Place ID / private server link');
    if (!D.validTarget(t.target)) return ACM.toast('The map must be a Place ID (digits) or an https://…roblox.com link');
    if (L.active()) return ACM.toast('A launch is already running. Wait for it or cancel it first');
    var plan = L.plan(ids, { mode: 'pick', target: t.target, targetName: t.name });
    var skipped = plan.filter(function (p) { return p.skip && p.skip !== 'Already running' && p.skip !== 'Already launching'; });
    var ok = plan.filter(function (p) { return !p.skip; });
    var watchIds = plan.filter(function (p) { return !p.skip || p.skip === 'Already running' || p.skip === 'Already launching'; }).map(function (p) { return p.id; });
    if (!watchIds.length) return ACM.toast('Nothing to keep in the map. ' + skipped.slice(0, 3).map(function (p) { return p.name + ': ' + p.skip; }).join(' · '));
    u.rj = { on: true, ids: watchIds, target: t.target, name: t.name, jobs: {}, startedAt: Date.now() };
    ACM.log('Rejoin', '', 'Rejoin started for ' + watchIds.length + ' account' + (watchIds.length === 1 ? '' : 's') + ' · ' + (t.name || (/^\d+$/.test(t.target) ? 'Place ' + t.target : 'a Roblox link')) +
      (skipped.length ? ' · skipped ' + skipped.length : ''));
    if (ok.length) L.start(plan, ok.length > 1 ? Math.max(L.MIN_DELAY, Number(st().launchDelay) || 0) : 0);
    ACM.render();
  };

  A.rejoinStop = function () {
    var s = sess();
    if (!s || !s.on) return;
    var lg = ACM.login.state(); // หน้าล็อกอินที่ Rejoin เปิดไว้: ปิดด้วย ไม่งั้นล็อกอินเสร็จแล้วเกมจะเปิดทั้งที่สั่งหยุด
    if (lg && lg.mode === 'launch' && s.ids.indexOf(lg.id) >= 0) A.runCancel();
    Object.keys(s.jobs).forEach(function (id) { clearTimeout(s.jobs[id].timer); clearTimeout(s.jobs[id].poll); });
    s.on = false; s.jobs = {};
    ACM.log('Rejoin', '', 'Rejoin stopped');
    ACM.render();
  };

  /* ---------- เมื่อ client ปิดเอง ---------- */
  ACM.clients.on('closed', function (ev) {
    var s = sess();
    if (!s || !s.on || ev.planned || s.ids.indexOf(ev.account.id) < 0 || s.jobs[ev.account.id]) return;
    var a = ev.account;
    ACM.log('Rejoin', a.name, 'Client dropped');
    if (st().notify) R.notify('drop', 'Client dropped', a.name + ' closed' + (st().autoRejoin ? '. Rejoining soon.' : '. Auto rejoin is off.'));
    if (!st().autoRejoin) return;
    var job = s.jobs[a.id] = { state: 'waiting', fails: 0, at: Date.now(), timer: null, poll: null, msg: '' };
    job.timer = setTimeout(function () { attempt(a.id); }, Math.max(0, Number(st().rejoinDelay) || 0) * (R.SECS || 1000));
    ACM.render();
  });

  function job(id) { var s = sess(); return s && s.on ? s.jobs[id] || null : null; }

  function giveUp(id, why) {
    var s = sess(), j = job(id), a = D.byId(id);
    if (!j) return;
    j.state = 'gaveup'; j.msg = why; clearTimeout(j.timer); clearTimeout(j.poll);
    ACM.log('Error', a ? a.name : '', 'Rejoin stopped: ' + why);
    if (st().notify) R.notify('warn', 'Rejoin gave up', (a ? a.name : 'An account') + ': ' + why);
    if (s) s.ids = s.ids.filter(function (x) { return x !== id; });   // เลิกเฝ้าบัญชีนี้ (ไม่วนซ้ำ)
    ACM.render();
  }

  function retryLater(id, ms) { var j = job(id); if (j) { clearTimeout(j.timer); j.timer = setTimeout(function () { attempt(id); }, ms); } }

  function attempt(id) {
    var s = sess(), j = job(id), a = D.byId(id);
    if (!j) return;
    if (!a) { delete s.jobs[id]; return ACM.render(); }
    var status = D.status(a);
    if (status === 'Running') return success(id);
    if (L.active()) return retryLater(id, R.RETRY_BUSY);
    var plan = L.plan([id], { mode: 'pick', target: s.target, targetName: s.name });
    if (plan[0].skip === 'Already launching') { j.state = 'launching'; return watch(id, null); }
    if (plan[0].skip) return giveUp(id, plan[0].skip);
    j.state = 'launching'; j.msg = '';
    L.start(plan, 0);
    watch(id, ACM.S.ui.run);
    ACM.render();
  }

  function watch(id, run) {
    var j = job(id), a = D.byId(id);
    if (!j) return;
    if (!a) return;
    var status = D.status(a);
    if (status === 'Running') return success(id);
    var finished = !run || run.done;
    if (finished && status !== 'Launching') return failed(id, run);
    j.poll = setTimeout(function () { watch(id, run); }, R.POLL);
  }

  function success(id) {
    var s = sess(), j = job(id), a = D.byId(id);
    if (!j) return;
    clearTimeout(j.timer); clearTimeout(j.poll);
    delete s.jobs[id];
    ACM.log('Rejoin', a ? a.name : '', 'Rejoined' + (j.fails ? ' after ' + (j.fails + 1) + ' attempts' : ''));
    if (st().notify) R.notify('ok', 'Rejoined', (a ? a.name : 'An account') + ' is back in the map' + (j.fails ? ' (attempt ' + (j.fails + 1) + ')' : '') + '.');
    ACM.render();
  }

  function failed(id, run) {
    var j = job(id), a = D.byId(id);
    if (!j) return;
    var item = run && run.items && run.items[0];
    var why = (item && item.state === 'error' && item.msg) || (item && item.state === 'cancelled' && 'The launch was cancelled') || 'Roblox did not open a window';
    j.fails += 1;
    if (item && item.signInFailed) return giveUp(id, why);
    if (a && a.expired) return giveUp(id, 'The cookie has expired. Open Edit and use "Log in with Roblox"');
    if (/too many requests|limiting requests/i.test(why)) return giveUp(id, 'Roblox is limiting requests. Try again later');
    var max = Math.max(1, Number(st().retries) || 1);
    if (j.fails >= max) return giveUp(id, 'Failed ' + j.fails + ' time' + (j.fails === 1 ? '' : 's') + ' (' + why + ')');
    j.state = 'waiting'; j.msg = why; j.at = Date.now();
    ACM.log('Rejoin', a ? a.name : '', 'Attempt ' + j.fails + ' failed: ' + why + '. Trying again');
    retryLater(id, Math.max(0, Number(st().rejoinDelay) || 0) * (R.SECS || 1000));
    ACM.render();
  }

  /* ---------- สถานะในแผง Rejoin ---------- */
  R.statusRows = function () {
    var s = sess();
    if (!s) return '';
    var rows = '', max = Math.max(1, Number(st().retries) || 1);
    var names = {};
    Object.keys(s.jobs).forEach(function (id) { names[id] = 1; });
    Object.keys(names).forEach(function (id) {
      var j = s.jobs[id], a = D.byId(id);
      if (!a) return;
      var txt = j.state === 'gaveup' ? 'Gave up: ' + j.msg : j.state === 'launching' ? 'Rejoining… (attempt ' + (j.fails + 1) + ' of ' + max + ')' : 'Dropped. Rejoining in ' + (Number(st().rejoinDelay) || 0) + ' s' + (j.fails ? ' (attempt ' + (j.fails + 1) + ' of ' + max + ')' : '');
      rows += '<div class="rj-row"><b class="ell">' + esc(a.name) + '</b><span class="muted ell" title="' + esc(txt) + '">' + esc(txt) + '</span></div>';
    });
    return rows;
  };
})();
