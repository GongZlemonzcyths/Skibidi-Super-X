/* ภาษา ไทย/อังกฤษ (วันที่ 7)
   วิธีทำงาน: ข้อความในโปรแกรมเขียนเป็นอังกฤษในโค้ด หลังวาดหน้าจอทุกครั้งถ้าเลือก "ไทย" จะแปลข้อความที่ตรงกับพจนานุกรม
   (js/i18n-th.js) ทั้งตัวหนังสือ, placeholder, aria-label, title  ข้อความที่ไม่มีในพจนานุกรมจะแสดงเป็นอังกฤษตามเดิม
   ข้อมูลของผู้ใช้ (ชื่อบัญชี โน้ต ฯลฯ) ไม่ถูกแตะ ยกเว้นบังเอิญตรงกับข้อความของโปรแกรมทุกตัวอักษร */
(function () {
  var I = (ACM.i18n = { dict: {}, rules: [] });

  I.isThai = function () { return !!(ACM.S && ACM.S.store.settings.language === 'ไทย'); };

  var ui = true;
  // คำที่ตรงทุกตัวอักษร -> พจนานุกรม แล้วค่อยลองกฎ (regex)
  function exact(k) {
    var v = I.dict[k];
    if (v !== undefined) return v;
    for (var i = 0; i < I.rules.length; i++) {
      if (I.rules[i][2] && !ui) continue; // กฎกว้างๆ ('Edit x', 'Saved x') ใช้เฉพาะข้อความของโปรแกรม ไม่ใช่ข้อมูลผู้ใช้
      var m = I.rules[i][0].exec(k);
      if (m) return I.rules[i][1].apply(null, m.slice(1));
    }
    return undefined;
  }

  // ข้อความแจ้งเตือนมักต่อกันเป็นประโยค ("Backup failed: ..." หรือ "A · B" หรือ "A. B")
  // ถ้าไม่ตรงทั้งก้อน ลองแปลทีละท่อน ท่อนที่ไม่รู้จักคงเป็นอังกฤษ (เช่นข้อความ error จาก Windows)
  function seg(k, depth) {
    var v = exact(k);
    if (v !== undefined) return v;
    if (depth > 3) return undefined;
    var m = /^([^:]{2,70}): ([\s\S]+)$/.exec(k);
    if (m) {
      var p = exact(m[1]);
      if (p !== undefined) { var r = seg(m[2], depth + 1); return p + ': ' + (r === undefined ? m[2] : r); }
    }
    var seps = [' · ', '. '];
    for (var si = 0; si < seps.length; si++) {
      if (k.indexOf(seps[si]) > 0) {
        var parts = k.split(seps[si]), any = false;
        var out = parts.map(function (x) { var r = seg(x, depth + 1); if (r !== undefined) any = true; return r === undefined ? x : r; });
        if (any) return out.join(seps[si] === '. ' ? ' ' : seps[si]);
      }
    }
    return undefined;
  }

  function lookup(s, isUi) {
    ui = isUi !== false;
    var k = s.trim();
    if (!k) return s;
    var v = seg(k, 0);
    if (v === undefined) return s;
    var lead = s.slice(0, s.indexOf(k)), trail = s.slice(s.indexOf(k) + k.length);
    return lead + v + trail;
  }

  // แปลข้อความหนึ่งชิ้น (ใช้นอกหน้าจอ เช่น ข้อความเมนูถาดระบบ)
  I.t = function (s) { return I.isThai() ? lookup(String(s)) : String(s); };

  var ATTRS = ['placeholder', 'aria-label', 'title', 'label'];
  // ส่วนที่เป็นข้อความของโปรแกรมล้วนๆ (แจ้งเตือน หัวข้อหน้าต่าง กล่องข้อผิดพลาด)
  var UI_AREA = '.toast,#dlg-title,.form-err,.modal-head,.banner,.nav,.titlebar,.lockwrap';
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1 };

  I.apply = function (root) {
    if (!I.isThai() || !root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return SKIP[n.parentNode.nodeName] || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var pn = t.parentNode;
      if (pn.closest && pn.closest('[data-i18n="off"]')) return;
      var r = lookup(t.nodeValue, !!(pn.closest && pn.closest(UI_AREA)));
      if (r !== t.nodeValue) t.nodeValue = r;
    });
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[label]');
    Array.prototype.forEach.call(els, function (el) {
      ATTRS.forEach(function (a) {
        var v = el.getAttribute(a);
        if (v) { var r = lookup(v, true); if (r !== v) el.setAttribute(a, r); }
      });
    });
  };
})();
