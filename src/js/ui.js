/* ชิ้นส่วน UI ที่ใช้ซ้ำหลายหน้า (คืนค่าเป็นสตริง HTML) */
(function () {
  var esc = ACM.esc, ic = ACM.ic;

  var AV_COLORS = ['#1d4ed8', '#b45309', '#7e22ce', '#047857', '#be123c', '#0e7490', '#6d28d9', '#a16207'];
  var G_COLORS = ['#60a5fa', '#c084fc', '#fbbf24', '#4ade80', '#f472b6', '#22d3ee', '#fb923c', '#a3e635'];
  var AV_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/;

  function hash(s) {
    var h = 0;
    s = String(s || '').toLowerCase();
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  var U = (ACM.ui = {
    AV_RE: AV_RE,
    colorFor: function (name) { return AV_COLORS[hash(name) % AV_COLORS.length]; },
    groupColor: function (g) {
      if (!g) return '#6b6b78';
      var m = ACM.data && ACM.data.groupMeta ? ACM.data.groupMeta(g) : null;
      return m && m.color ? m.color : G_COLORS[hash(g) % G_COLORS.length];
    },

    pill: function (st) {
      return '<span class="pill ' + esc(st) + '"><i></i>' + esc(st) + '</span>';
    },

    // size: ไม่ใส่ = 30px, true = 32px, 'xl' = 56px
    avatar: function (a, size) {
      var cls = 'av' + (size === 'xl' ? ' xl' : size ? ' lg' : '');
      if (a.avatar && AV_RE.test(a.avatar)) return '<img class="' + cls + '" alt="" src="' + a.avatar + '">';
      return '<span class="' + cls + '" style="background:' + U.colorFor(a.name) + '">' + esc(String(a.name || '?').charAt(0).toUpperCase()) + '</span>';
    },

    gdot: function (g) {
      return '<span class="gdot" style="background:' + U.groupColor(g) + '"></span>';
    },

    tagChip: function (t) { return '<span class="tag">' + esc(t) + '</span>'; },

    // ป้ายบอกว่าการตั้งค่านี้ "บันทึกได้แล้ว" แต่ทำงานจริงในวันไหนของแผน
    day: function (n) {
      return n ? '<span class="day" title="ตั้งค่าและบันทึกได้แล้ว · ทำงานจริงในวันที่ ' + n + '">Day ' + n + '</span>' : '';
    },

    // สวิตช์ผูกกับ settings[key]
    sw: function (key, label) {
      var on = !!ACM.S.store.settings[key];
      return '<button type="button" class="switch" role="switch" aria-checked="' + on + '" aria-label="' + esc(label) + '" data-act="flip" data-arg="' + key + '"><span></span></button>';
    },

    // ปุ่มเลือกหนึ่งในหลายตัว ผูกกับ settings[key]
    segSetting: function (key, opts, label) {
      var cur = ACM.S.store.settings[key];
      return U.seg(opts, cur, 'set', function (o) { return key + '|' + o; }, label);
    },

    // seg ทั่วไป: opts = ['A','B'] หรือ [['value','Label'], ...], cur = ค่าที่เลือกอยู่, act = ชื่อ action
    seg: function (opts, cur, act, argFn, label) {
      var html = '<div class="seg" role="group" aria-label="' + esc(label || '') + '">';
      opts.forEach(function (o) {
        var val = Array.isArray(o) ? o[0] : o, text = Array.isArray(o) ? o[1] : o;
        var arg = argFn ? argFn(val) : val;
        html += '<button type="button" class="' + (cur === val ? 'on' : '') + '" aria-pressed="' + (cur === val) + '" data-act="' + act + '" data-arg="' + esc(arg) + '">' + esc(text) + '</button>';
      });
      return html + '</div>';
    },

    // สวิตช์ที่เรียก action เอง (ไม่ผูกกับ settings ตรงๆ) เช่น Multi-Instance ที่ต้องเรียก Rust ก่อน
    swAct: function (on, label, act) {
      return '<button type="button" class="switch" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" data-act="' + act + '"><span></span></button>';
    },

    // เลือกแมพโปรดแบบจัดหมวด: เลือกแล้วเรียก ACM.changes[act] (ช่องเลือกกลับไปที่ "Choose…" เสมอ ใช้เป็นตัวช่วยกรอก)
    favSelect: function (id, act, label) {
      var D = ACM.data, favs = D.favMaps();
      var h = '<select class="input" id="' + id + '" aria-label="' + esc(label) + '" data-change="' + act + '" data-arg=""><option value="">Choose a favorite…</option>';
      var cat = null;
      favs.forEach(function (m) {
        if (cat !== m.category.toLowerCase()) {
          if (cat !== null) h += '</optgroup>';
          cat = m.category.toLowerCase();
          h += '<optgroup label="' + esc(m.category) + '">';
        }
        h += '<option value="' + esc(m.id) + '">' + esc(m.name) + '</option>';
      });
      if (cat !== null) h += '</optgroup>';
      return h + '</select>';
    },

    // ตัวปรับตัวเลข +/- ผูกกับ settings[key]
    stepper: function (key, min, max, unit, label, by) {
      var v = ACM.S.store.settings[key], n = by || 1;
      return '<div class="stepper"><button type="button" aria-label="Decrease ' + esc(label) + '" data-act="step" data-arg="' + key + '|-' + n + '|' + min + '|' + max + '">−</button>' +
        '<b>' + v + (unit ? ' ' + unit : '') + '</b>' +
        '<button type="button" aria-label="Increase ' + esc(label) + '" data-act="step" data-arg="' + key + '|' + n + '|' + min + '|' + max + '">+</button></div>';
    },

    // แถวในหน้า Settings
    row: function (label, desc, control, day) {
      return '<div class="set-row"><div class="l"><b>' + esc(label) + '</b>' + U.day(day) + '<p>' + esc(desc) + '</p></div>' + control + '</div>';
    },

    panelTitle: function (icon, title, color) {
      return '<div class="panel-head">' + ic(icon, 22, color) + '<h2>' + esc(title) + '</h2></div>';
    },

    search: function (id, value, ph, input) {
      return '<label class="search"><span class="mag">' + ic('search', 16) + '</span><input id="' + id + '" type="text" aria-label="' + esc(ph) + '" placeholder="' + esc(ph) + '" value="' + esc(value) + '" data-input="' + input + '" autocomplete="off"></label>';
    },

    chip: function (label, count, on, act, arg) {
      return '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="' + act + '" data-arg="' + esc(arg) + '">' + esc(label) + (count != null ? ' <em>' + count + '</em>' : '') + '</button>';
    },

    checkbox: function (checked, label, act, arg) {
      return '<input type="checkbox"' + (checked ? ' checked' : '') + ' aria-label="' + esc(label) + '" data-change="' + act + '" data-arg="' + esc(arg == null ? '' : arg) + '">';
    },

    // <select> ที่ผูกกับ data-change: opts = [[value,label], ...]
    select: function (id, cur, opts, act, label) {
      var h = '<select class="input sel" id="' + id + '" aria-label="' + esc(label) + '" data-change="' + act + '" data-arg="">';
      opts.forEach(function (o) {
        h += '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
      });
      return h + '</select>';
    },

    /* ---------- ช่องกรอกในหน้าต่างโต้ตอบ (ผูกกับ S.ui.dlg.form ผ่าน data-input="form") ---------- */
    field: function (id, label, inner, hint) {
      return '<label class="field" for="f-' + id + '"><span>' + esc(label) + '</span>' + inner + (hint ? '<small class="hint">' + esc(hint) + '</small>' : '') + '</label>';
    },
    text: function (id, value, o) {
      o = o || {};
      return '<input class="input" id="f-' + id + '" type="' + (o.type || 'text') + '" value="' + esc(value) + '" data-input="form" data-arg="' + id + '" autocomplete="off" spellcheck="false"' +
        (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.list ? ' list="' + o.list + '"' : '') + (o.disabled ? ' disabled' : '') + '>';
    },
    area: function (id, value, rows, o) {
      o = o || {};
      return '<textarea class="input" id="f-' + id + '" rows="' + (rows || 3) + '" data-input="form" data-arg="' + id + '" autocomplete="off" spellcheck="false"' +
        (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + '>' + esc(value) + '</textarea>';
    },
    check: function (id, checked, label, disabled) {
      return '<label class="check"><input type="checkbox" id="f-' + id + '"' + (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + ' data-change="form" data-arg="' + id + '"><span>' + esc(label) + '</span></label>';
    },

    // ภาพตัวอย่างหน้าจอ Roblox ย่อ (วาดด้วย CSS ไม่ใช้รูปจริง)
    shot: function () {
      return '<div class="shot" aria-hidden="true">' +
        '<i style="left:0;right:0;bottom:0;height:30px;background:#3f8f3a"></i>' +
        '<i style="right:20px;bottom:24px;width:24px;height:36px;border-radius:50% 50% 4px 4px;background:#2f7a35"></i>' +
        '<i style="left:22px;bottom:16px;width:14px;height:28px;border-radius:3px;background:#2a5fb5"></i>' +
        '<i style="top:8px;left:8px;width:8px;height:8px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 2px rgba(0,0,0,.35)"></i></div>';
    }
  });
})();
