/* กรอกชื่อ/รหัสผ่านที่บันทึกไว้ลงในหน้าล็อกอินจริงของ Roblox แล้วกด Log In ให้หนึ่งครั้ง (login.rs ใส่ค่าให้ตอนเปิดหน้าต่าง)
   ไม่แตะ captcha และรหัส 2 ขั้นตอน — ถ้า Roblox ถาม ผู้ใช้ทำเอง
   ทำงานเฉพาะ https://www.roblox.com/login (รวมแบบมีรหัสภาษา) และกดปุ่มครั้งเดียวต่อหน้าต่าง กันลองรหัสผิดซ้ำๆ */
(function (account) {
  if (window.top !== window) return;
  if (location.protocol !== 'https:' || location.hostname !== 'www.roblox.com') return;
  if (!/^\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?(?:login|newlogin)\/?$/i.test(location.pathname)) return;

  var STEP = 250, tries = 0, fills = 0;
  var setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

  function put(el, value) {
    setValue.call(el, value); // หน้าเว็บใช้ React: ต้องตั้งค่าผ่านตัว setter จริงแล้วยิง event ตาม
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function fields() {
    var u = document.getElementById('login-username') || document.querySelector('input[name="username"]');
    var p = document.getElementById('login-password') || document.querySelector('input[type="password"]');
    return u && p ? { u: u, p: p } : null;
  }
  // กดปุ่มได้ครั้งเดียวต่อหน้าต่าง (หน้าโหลดซ้ำก็ไม่กดอีก) ถ้าจำไม่ได้ว่าเคยกดหรือยัง = ไม่กด
  function firstClick() {
    try {
      if (window.sessionStorage.getItem('acmr-sent')) return false;
      window.sessionStorage.setItem('acmr-sent', '1');
      return true;
    } catch (e) { return false; }
  }
  function press() {
    var f = fields();
    if (!f) return;
    // หน้าเว็บวาดใหม่แล้วล้างช่อง -> กรอกใหม่ (ไม่เกิน 3 รอบ)
    if (f.u.value !== account.u || f.p.value !== account.p) {
      if (!f.u.value && !f.p.value && fills < 3) fill();
      return; // ผู้ใช้กำลังแก้เอง = ไม่ยุ่ง
    }
    var b = document.getElementById('login-button');
    if (b && !b.disabled && firstClick()) b.click();
  }
  function fill() {
    var f = fields();
    if (!f) { if (++tries < 120) setTimeout(fill, STEP); return; }
    if (f.u.value || f.p.value) return; // ผู้ใช้พิมพ์เองอยู่แล้ว
    fills += 1;
    put(f.u, account.u);
    put(f.p, account.p);
    setTimeout(press, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(fill, STEP); });
  else setTimeout(fill, STEP);
})
