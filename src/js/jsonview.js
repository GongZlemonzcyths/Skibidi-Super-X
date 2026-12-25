/* JSON Viewer (วันที่ 9): แสดง JSON เป็นต้นไม้ย่อ/ขยายได้ — เขียนเองทั้งหมด ไม่ใช้ไลบรารี
   ทุกค่าผ่าน esc() ก่อนแสดง ไม่ใช้ innerHTML กับข้อมูลดิบ · จำกัดจำนวนโหนด/ความลึก/ความยาวข้อความ กันหน้าจอค้างกับ JSON ใหญ่ๆ */
(function () {
  var esc = ACM.esc, ic = ACM.ic, A = ACM.actions;
  var J = (ACM.json = {});
  var MAX_NODES = 1500, MAX_DEPTH = 14, MAX_STR = 240, OPEN_DEPTH = 1;

  // สถานะเปิด/ปิดของแต่ละโหนด: S.ui.jt[treeId + '|' + path] = true/false (ไม่ตั้ง = ตามค่าเริ่มต้น เปิดแค่ชั้นบนสุด)
  function jt() { var u = ACM.S.ui; return u.jt || (u.jt = {}); }
  function isOpen(tid, path, depth) {
    var v = jt()[tid + '|' + path];
    return v === undefined ? depth <= OPEN_DEPTH : v;
  }
  function kind(v) { return v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v; }

  /* แปลงข้อความเป็น JSON อย่างปลอดภัย -> {ok, value} | {ok:false, message}  (บอกตำแหน่งที่ผิดถ้ารู้) */
  J.parse = function (text) {
    text = String(text == null ? '' : text);
    if (!text.trim()) return { ok: false, message: 'Paste some JSON first' };
    if (text.length > 2 * 1024 * 1024) return { ok: false, message: 'This is larger than 2 MB. Paste a smaller part' };
    try { return { ok: true, value: JSON.parse(text) }; }
    catch (e) { return { ok: false, message: 'Not valid JSON: ' + String(e && e.message || e).slice(0, 160) }; }
  };

  function summary(v) {
    if (Array.isArray(v)) return 'Array(' + v.length + ')';
    return 'Object{' + Object.keys(v).length + '}';
  }

  function scalar(v) {
    var k = kind(v);
    if (k === 'string') {
      var s = v.length > MAX_STR ? v.slice(0, MAX_STR) + '… (' + v.length + ' characters)' : v;
      return '<span class="jv-s" title="' + esc(v.slice(0, 600)) + '">"' + esc(s) + '"</span>';
    }
    if (k === 'number') return '<span class="jv-n">' + esc(String(v)) + '</span>';
    if (k === 'boolean') return '<span class="jv-b">' + v + '</span>';
    return '<span class="jv-z">null</span>';
  }

  /* วาดต้นไม้: id = ชื่อต้นไม้ (แยกสถานะเปิด/ปิดของแต่ละอัน) */
  J.view = function (value, id) {
    var count = 0, cut = false;
    function node(key, v, depth, path) {
      if (count >= MAX_NODES) { cut = true; return ''; }
      count++;
      var pad = 'padding-left:' + (depth * 16) + 'px';
      var k = key === null ? '' : '<span class="jv-k">' + esc(key) + '</span><i>:</i> ';
      var t = kind(v);
      if (t !== 'object' && t !== 'array') return '<div class="jv-l" style="' + pad + '"><span class="jv-sp"></span>' + k + scalar(v) + '</div>';
      var keys = t === 'array' ? v.map(function (_, i) { return i; }) : Object.keys(v);
      if (depth >= MAX_DEPTH) return '<div class="jv-l" style="' + pad + '"><span class="jv-sp"></span>' + k + '<span class="jv-z">… too deep</span></div>';
      var open = isOpen(id, path, depth);
      var h = '<div class="jv-l" style="' + pad + '">' + (keys.length
        ? '<button type="button" class="jv-t' + (open ? ' on' : '') + '" aria-expanded="' + open + '" aria-label="' + (open ? 'Collapse' : 'Expand') + ' ' + esc(key === null ? 'root' : key) + '" data-act="jvToggle" data-arg="' + esc(id + '|' + path + '|' + depth) + '">' + ic('chevron', 12) + '</button>'
        : '<span class="jv-sp"></span>') + k + '<span class="jv-m">' + (keys.length ? summary(v) : (t === 'array' ? '[]' : '{}')) + '</span></div>';
      if (open) keys.forEach(function (kk) { h += node(String(kk), v[kk], depth + 1, path + '/' + kk); });
      return h;
    }
    var body = node(null, value, 0, '');
    if (cut) body += '<div class="jv-l jv-cut">… more than ' + MAX_NODES + ' items, the rest is not shown. Use Copy JSON to get everything</div>';
    return '<div class="jv" role="tree" aria-label="JSON" data-i18n="off">' + body + '</div>';
  };

  A.jvToggle = function (arg) {
    var p = String(arg || '').split('|');
    if (p.length < 3) return;
    var depth = Number(p[p.length - 1]), id = p[0], path = p.slice(1, p.length - 1).join('|');   // id ไม่มี '|' · path อาจมี (ชื่อคีย์ในข้อมูล)
    var key = id + '|' + path;
    jt()[key] = !isOpen(id, path, depth);
    ACM.render();
  };
  // ขยาย/ยุบทั้งต้น: ล้างสถานะเดิมของต้นนั้น แล้วเปิดทุกชั้น (ถึงเพดานโหนด) หรือยุบเหลือชั้นบนสุด
  A.jvAll = function (arg) {
    var p = String(arg || '').split('|'), id = p[0], open = p[1] === '1';
    var m = jt(), pre = id + '|';
    Object.keys(m).forEach(function (k) { if (k.indexOf(pre) === 0) delete m[k]; });
    if (open) {
      var val = J.current && J.current[id];
      (function walk(v, path, depth) {
        if (v && typeof v === 'object' && depth < MAX_DEPTH) {
          m[id + '|' + path] = true;
          Object.keys(v).forEach(function (k) { walk(v[k], path + '/' + k, depth + 1); });
        }
      })(val, '', 0);
    } else {
      m[id + '|'] = false;
    }
    ACM.render();
  };
  // เก็บค่าล่าสุดของแต่ละต้นไว้ให้ปุ่ม "ขยายทั้งหมด" / "คัดลอก" ใช้ (ไม่บันทึกลงไฟล์)
  J.current = Object.create(null);
  J.panel = function (value, id, title) {
    J.current[id] = value;
    return '<div class="jv-wrap"><div class="jv-bar"><b>' + esc(title || 'JSON') + '</b><div style="flex:1"></div>' +
      '<button type="button" class="btn xs neutral" data-act="jvAll" data-arg="' + esc(id) + '|1">Expand all</button>' +
      '<button type="button" class="btn xs neutral" data-act="jvAll" data-arg="' + esc(id) + '|0">Collapse</button>' +
      '<button type="button" class="btn xs neutral" data-act="jvCopy" data-arg="' + esc(id) + '">' + ic('file', 13) + 'Copy JSON</button></div>' +
      J.view(value, id) + '</div>';
  };
  A.jvCopy = function (id) {
    var v = J.current[id];
    if (v === undefined) return;
    var text; try { text = JSON.stringify(v, null, 2); } catch (e) { return ACM.toast('Could not copy this JSON'); }
    ACM.copyText(text).then(function () { ACM.toast('JSON copied'); }, function (e) { ACM.toast(ACM.errText(e)); });
  };
})();
