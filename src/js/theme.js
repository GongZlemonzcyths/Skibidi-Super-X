/* ธีม: Dark / Light / System  (ใช้ตัวแปรสีใน css/app.css  :root และ :root[data-theme=light]) */
(function () {
  var T = (ACM.theme = {});
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;

  // ค่าที่ใช้อยู่จริง 'dark' | 'light'
  T.resolve = function () {
    var v = ACM.S ? ACM.S.store.settings.theme : 'Dark';
    if (v === 'Light') return 'light';
    if (v === 'System') return mq && mq.matches ? 'light' : 'dark';
    return 'dark';
  };
  T.apply = function () {
    var r = T.resolve();
    if (document.documentElement.getAttribute('data-theme') !== r) document.documentElement.setAttribute('data-theme', r);
    // จำไว้ให้ตอนเปิดครั้งหน้าไม่วาบสีผิดก่อนโหลดข้อมูล (สคริปต์เล็กใน index.html อ่านค่านี้)
    try { localStorage.setItem('acmr.theme', ACM.S ? ACM.S.store.settings.theme : 'Dark'); } catch (e) { /* ignore */ }
  };
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (ACM.S && ACM.S.store.settings.theme === 'System') T.apply(); });

  // ปุ่มพระจันทร์/พระอาทิตย์ที่หัวหน้า: สลับมืด <-> สว่าง
  ACM.actions.toggleTheme = function () { ACM.set('theme', T.resolve() === 'dark' ? 'Light' : 'Dark'); };
})();
