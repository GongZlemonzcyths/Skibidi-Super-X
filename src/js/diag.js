/* หน้าต่าง Diagnostics (วันที่ 4): ตรวจสุขภาพของโปรแกรมด้วยปุ่มเดียว + ดู/คัดลอก/บันทึกรายงาน
   รายงานไม่มีรหัสผ่าน/Cookie/ชื่อบัญชี (มีแค่จำนวนและค่าตั้งค่า) — ส่งให้ผู้พัฒนาแก้บั๊กได้ปลอดภัย */
(function () {
  var esc = ACM.esc, ic = ACM.ic, D = ACM.data, A = ACM.actions, DLG = ACM.dialogs;
  var LOG_LINES = 40;

  function dlg() { return ACM.S && ACM.S.ui.dlg; }

  var MARK = { ok: 'OK', warn: 'WARN', fail: 'FAIL', info: 'INFO' };
  var DOT = { ok: '#4ade80', warn: '#fbbf24', fail: '#f87171', info: '#60a5fa' };

  function lastLines(text, n) {
    var lines = String(text || '').split('\n').filter(function (l) { return l.trim(); });
    return lines.slice(-n);
  }

  // รายงานข้อความล้วน (วางในแชทได้เลย)
  ACM.diagReport = function (d) {
    var s = ACM.S.store, st = s.settings;
    var out = ['Skibidi Super X Account Manager diagnostics', 'Generated: ' + new Date().toString(), ''];
    out.push('App version: ' + ACM.VERSION + (ACM.isTauri ? '' : ' (browser preview)'));
    out.push('Accounts: ' + s.accounts.length + ' (' + s.accounts.filter(function (a) { return a.secret && a.secret.cookie; }).length + ' with a cookie, ' + s.accounts.filter(function (a) { return a.expired; }).length + ' marked expired)');
    out.push('Groups: ' + D.groups().length + ' · Favorite maps: ' + s.maps.length);
    out.push('Settings: multiInstance=' + !!st.multiInstance + ' saver=' + !!st.saver + ' prio=' + !!st.prio + ' hang=' + (st.hangRestart ? st.hangSecs + 's' : 'off') + ' ramLimit=' + (st.ramRestart ? st.ramLimitMb + 'MB' : 'off') + ' launchDelay=' + st.launchDelay + ' arrange=' + st.arrange);
    var cs = ACM.clients.state;
    out.push('Roblox clients seen: ' + cs.list.length + (cs.ok ? '' : ' (reading failed: ' + cs.err + ')'));
    out.push('');
    (d.checks || []).forEach(function (c) { out.push('[' + (MARK[c.status] || c.status) + '] ' + c.label + ': ' + c.detail); });
    out.push('');
    var lines = lastLines(d.log, LOG_LINES);
    out.push('--- Recent errors (errors.log, last ' + LOG_LINES + ' lines) ---');
    out.push(lines.length ? lines.join('\n') : '(none)');
    return out.join('\n');
  };

  A.openDiag = function () {
    var d = { checks: null, log: '', loading: true };
    DLG.open('diag', d, null);
    var me = dlg();
    var p1 = ACM.api.runDiagnostics().catch(function (e) {
      return [{ id: 'desktop', label: 'Desktop app', status: ACM.isTauri ? 'fail' : 'info', detail: ACM.isTauri ? 'The checks could not run: ' + ACM.errText(e) : 'Diagnostics work in the desktop app only. This is the browser preview.' }];
    });
    var p2 = ACM.api.readErrorLog().catch(function () { return ''; });
    Promise.all([p1, p2]).then(function (r) {
      if (dlg() !== me) return;
      me.checks = r[0]; me.log = r[1]; me.loading = false;
      ACM.render();
    });
  };

  DLG.types.diag = function (d) {
    var h = '<div class="modal-body scroll">';
    if (d.loading) {
      h += '<div class="login-wait"><i class="spin"></i><div><b>Running checks…</b><span>This takes a few seconds (it tests the connection to Roblox).</span></div></div>';
    } else {
      var bad = d.checks.filter(function (c) { return c.status === 'fail'; }).length, warn = d.checks.filter(function (c) { return c.status === 'warn'; }).length;
      h += '<div class="sum" style="margin:0 0 10px">' + (bad ? '<b class="bad">' + bad + ' problem' + (bad > 1 ? 's' : '') + '</b>' : '<b class="ok">No problems found</b>') + (warn ? ' · <span class="warn">' + warn + ' warning' + (warn > 1 ? 's' : '') + '</span>' : '') + '</div>';
      h += '<div class="diag-list">';
      d.checks.forEach(function (c) {
        h += '<div class="diag-row"><i style="background:' + (DOT[c.status] || 'var(--faint)') + '" title="' + esc(c.status) + '"></i><div style="min-width:0"><b>' + esc(c.label) + '</b><span>' + esc(c.detail) + '</span></div></div>';
      });
      h += '</div>';
      var lines = lastLines(d.log, 12);
      h += '<div class="lbl2" style="margin:14px 0 6px;color:var(--muted-2);font-size:12px;font-weight:600">RECENT ERRORS</div>' +
        '<pre class="diag-log">' + (lines.length ? esc(lines.join('\n')) : 'Nothing recorded.') + '</pre>' +
        '<p class="note" style="margin:8px 0 0">The report has no passwords, cookies or usernames. It is safe to send. The full error log is saved in the data folder as <span class="mono">errors.log</span>.</p>';
    }
    h += DLG.errBox(d) + '</div>';
    var foot = d.loading ? DLG.cancelBtn(d) :
      '<button type="button" class="btn sm"' + (d.log ? '' : ' disabled') + ' data-act="diagClear">Clear error log</button><div style="flex:1"></div>' +
      '<button type="button" class="btn" data-act="diagSave">' + ic('download', 15) + 'Save report</button>' +
      '<button type="button" class="btn primary" data-act="diagCopy">' + ic('file', 15) + 'Copy report</button>';
    return DLG.modal('Diagnostics', h, foot, true);
  };

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  ACM.copyText = copyText;
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(t); t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      t.remove();
      if (ok) resolve(); else reject(new Error('Copy is blocked here. Use Save report instead'));
    });
  }

  A.diagCopy = function () {
    var d = dlg();
    if (!d || d.type !== 'diag' || d.loading) return;
    copyText(ACM.diagReport(d)).then(function () { ACM.toast('Report copied. Paste it in the chat'); }, function (e) { DLG.fail(d, ACM.errText(e)); });
  };
  A.diagSave = function () {
    var d = dlg();
    if (!d || d.type !== 'diag' || d.loading) return;
    ACM.api.exportFile('diagnostics-' + D.isoDate() + '.txt', ACM.diagReport(d)).then(function (path) {
      ACM.toast('Report saved → ' + path);
    }, function (e) { DLG.fail(d, ACM.errText(e)); });
  };
  A.diagClear = function () {
    var d = dlg();
    if (!d || d.type !== 'diag') return;
    ACM.api.clearErrorLog().then(function () { d.log = ''; ACM.toast('Error log cleared'); ACM.render(); }, function (e) { DLG.fail(d, ACM.errText(e)); });
  };
})();
