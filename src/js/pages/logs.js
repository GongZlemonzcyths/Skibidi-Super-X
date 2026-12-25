/* หน้า Activity Logs (วันที่ 2: บันทึกเหตุการณ์จริงของบัญชี; ส่งออก/ล้าง/ส่ง Webhook วันที่ 5-6) */
(function () {
  var esc = ACM.esc, ic = ACM.ic, U = ACM.ui, D = ACM.data, A = ACM.actions;
  var TYPES = ['All', 'Launch', 'Rejoin', 'Backup', 'Update', 'Error', 'Account', 'Security'];
  var SHOW_LIMIT = 300;

  ACM.logsShown = function (S) {
    var f = S.ui.logFilter || 'All';
    var q = (S.ui.logQuery || '').trim().toLowerCase();
    return S.store.logs.filter(function (l) {
      return (f === 'All' || l.type === f) && (!q || (l.account + ' ' + l.text).toLowerCase().indexOf(q) >= 0);
    });
  };

  ACM.pages.logs = {
    title: 'Activity Logs',
    sub: 'Every launch, rejoin, backup, update and error',

    render: function (S) {
      var f = S.ui.logFilter || 'All', logs = S.store.logs;
      var rows = ACM.logsShown(S), shown = rows.slice(0, SHOW_LIMIT);

      var h = '<div class="stack"><div class="toolbar">' +
        '<div style="flex:none;width:250px;display:flex">' + U.search('q-log', S.ui.logQuery || '', 'Search by account or message…', 'logQuery') + '</div><div class="chips">';
      TYPES.forEach(function (t) {
        h += U.chip(t, t === 'All' ? logs.length : logs.filter(function (l) { return l.type === t; }).length, f === t, 'logFilter', t);
      });
      h += '</div></div>' +
        '<div class="toolbar" style="gap:10px">' +
        '<button type="button" class="btn sm" data-act="exportCsv">' + ic('download', 15) + 'Export .csv</button>' +
        '<button type="button" class="btn sm" data-act="exportTxt">' + ic('download', 15) + 'Export .txt</button>' +
        '<button type="button" class="btn sm" data-act="sendWebhook">' + ic('send', 15) + 'Send to Webhook</button><div style="flex:1"></div>' +
        '<button type="button" class="btn sm danger" data-act="clearLogs">' + ic('trash', 15) + 'Clear logs</button></div>';

      h += '<div class="panel"><table class="tbl"><thead><tr><th scope="col" style="width:12%">Time</th><th scope="col" style="width:120px">Type</th>' +
        '<th scope="col" style="width:17%">Account</th><th scope="col" style="width:60%">Message</th></tr></thead><tbody>';
      shown.forEach(function (l) {
        h += '<tr><td style="color:var(--nav-text)">' + esc(D.clock(l.t)) + '</td><td><span class="pill t-' + esc(l.type) + '">' + esc(l.type) + '</span></td>' +
          '<td><b class="ell mk" style="display:block;font-weight:600">' + esc(l.account || '—') + '</b></td><td><div class="ell" style="color:var(--text-2)" title="' + esc(l.text) + '">' + esc(l.text) + '</div></td></tr>';
      });
      h += '</tbody></table>';
      if (!rows.length) h += '<div class="empty">' + (logs.length ? 'No log entries match this filter.' : 'No activity yet. Adding, editing and deleting accounts shows up here.') + '</div>';
      h += '<div class="panel-foot"><span>Showing ' + shown.length + ' of ' + logs.length + ' entries</span><span>The latest ' + ACM.S.store.settings.logKeep.toLocaleString('en-US') + ' entries are kept</span></div></div></div>';
      return h;
    }
  };

  A.logFilter = function (f) { ACM.S.ui.logFilter = f; ACM.render(); };
  // ส่งรายการที่กรองอยู่ (ล่าสุดก่อน สูงสุด 25 บรรทัด) เป็นข้อความเดียว · log ไม่มี cookie/รหัสผ่านอยู่แล้ว
  A.sendWebhook = function () {
    var S = ACM.S;
    if (!S.store.settings.webhookUrl) return ACM.toast('Paste a webhook URL in Settings first');
    var rows = ACM.logsShown(S).slice(0, 25);
    if (!rows.length) return ACM.toast('No log entries to send');
    var text = rows.map(function (l) { return D.clock(l.t) + ' [' + l.type + '] ' + (l.account ? l.account + ': ' : '') + l.text; }).join('\n');
    ACM.api.sendWebhook(String(S.store.settings.webhookUrl).trim(), 'Activity log (' + rows.length + ' latest)', text, 0x60a5fa).then(function () { ACM.toast('Sent ' + rows.length + ' entries to Discord'); }, function (e) {
      ACM.toast(e && e.code === 'preview' ? 'Sending messages works in the desktop app only' : ACM.errText(e));
    });
  };
  /* ส่งออกรายการที่กรองอยู่ทั้งหมด (ไม่ใช่แค่ที่แสดง) ลง Documents\\Skibidi Super X Account Manager\\Exports */
  function exportLogs(csv) {
    var rows = ACM.logsShown(ACM.S);
    if (!rows.length) return ACM.toast('No log entries to export');
    var B = ACM.backup, content;
    if (csv) {
      content = '\ufeff' + ['time,type,account,message'].concat(rows.map(function (l) {
        return [B.dt(l.t), l.type, l.account, l.text].map(D.csvCell).join(',');
      })).join('\r\n') + '\r\n';
    } else {
      content = rows.map(function (l) { return B.dt(l.t) + ' [' + l.type + '] ' + (l.account ? l.account + ': ' : '') + l.text; }).join('\r\n') + '\r\n';
    }
    ACM.api.exportFile('activity-log-' + D.isoDate() + (csv ? '.csv' : '.txt'), content).then(function (path) {
      ACM.toast('Exported ' + rows.length + ' entries to ' + path);
    }, function (e) { ACM.toast('Export failed: ' + ACM.errText(e)); });
  }
  A.exportCsv = function () { exportLogs(true); };
  A.exportTxt = function () { exportLogs(false); };
  A.clearLogs = function () {
    var n = ACM.S.store.logs.length;
    if (!n) return ACM.toast('The log is already empty');
    ACM.dialogs.open('confirm', { title: 'Clear the activity log?', body: 'This deletes all <b>' + n + '</b> entries. Your accounts are not affected. This cannot be undone.', label: 'Clear logs', danger: true, icon: 'trash', act: 'doClearLogs', ids: [] });
  };
  A.doClearLogs = function () {
    var n = ACM.S.store.logs.length;
    ACM.S.store.logs = [];
    ACM.S.ui.dlg = null;
    ACM.log('Backup', '', 'Activity log cleared (' + n + ' entries)');
    ACM.toast('Cleared ' + n + ' entries');
    ACM.render();
  };
  ACM.inputs.logQuery = function (v) { ACM.S.ui.logQuery = v; ACM.render(); };
})();
