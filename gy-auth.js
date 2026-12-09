/* ====== ĐĂNG NHẬP BẰNG MÃ HỌC VIÊN (dùng chung cho trang chủ và các trang bài) ====== */
(function(){
  var C = window.GY_COURSE || 'gy';
  var LS_DEV = 'gy-' + C + '-dev', LS_SES = 'gy-' + C + '-session';
  function lsGet(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }
  function deviceId(){
    var d = lsGet(LS_DEV);
    if(!d){
      var a = new Uint8Array(8); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function(_, i){ a[i] = Math.random() * 256; });
      d = Array.from(a, function(b){ return ('0' + b.toString(16)).slice(-2); }).join('');
      lsSet(LS_DEV, d);
    }
    return d;
  }
  function deviceLabel(){
    var u = navigator.userAgent || '';
    var os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Khác';
    var br = /Edg\//.test(u) ? 'Edge' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /FxiOS|Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Trình duyệt';
    return os + ' · ' + br;
  }
  function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function session(){
    var s = null; try{ s = JSON.parse(lsGet(LS_SES) || 'null'); }catch(e){}
    if(!s || !s.code) return null;
    s.expired = !!(s.exp && s.exp < today());
    return s;
  }
  function cleanCode(c){ return String(c || '').replace(/\D/g, ''); }
  var ERR = {
    notfound: 'Mã học viên không đúng. Bạn kiểm tra lại 8 chữ số nhé.',
    expired:  'Mã học viên đã hết hạn sử dụng. Bạn liên hệ thầy để gia hạn nhé.',
    locked:   'Mã học viên đang bị tạm khóa. Bạn liên hệ thầy nhé.',
    nodate:   'Mã học viên chưa được kích hoạt. Bạn liên hệ thầy nhé.',
    missing:  'Bạn nhập mã học viên (8 chữ số) nhé.',
    network:  'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại nhé.',
    config:   'Trang chưa được cài đặt máy chủ kiểm tra mã. Bạn báo thầy nhé.'
  };
  function message(err){ return ERR[err] || ('Có lỗi: ' + err); }
  function login(code){
    code = cleanCode(code);
    if(!code) return Promise.resolve({ ok:false, error:'missing' });
    if(!window.GY_SCRIPT_URL) return Promise.resolve({ ok:false, error:'config' });
    var url = window.GY_SCRIPT_URL + '?code=' + encodeURIComponent(code) + '&dev=' + encodeURIComponent(deviceId()) +
              '&label=' + encodeURIComponent(deviceLabel()) + '&t=' + Date.now();
    return fetch(url, { cache:'no-store' }).then(function(r){ return r.json(); }).then(function(j){
      if(j && j.ok){
        lsSet(LS_SES, JSON.stringify({ code:code, name:j.name, exp:j.expires, lessons:j.lessons || [], keys:j.keys || {}, ts:Date.now() }));
      } else if(j && (j.error === 'notfound' || j.error === 'expired' || j.error === 'locked' || j.error === 'nodate')){
        var s = session(); if(s && s.code === code) lsDel(LS_SES);    // mã cũ không còn dùng được → xóa phiên
      }
      return j || { ok:false, error:'network' };
    }).catch(function(){ return { ok:false, error:'network' }; });
  }
  function refresh(){ var s = session(); return s ? login(s.code) : Promise.resolve(null); }
  function logout(){ lsDel(LS_SES); }
  function keyFor(unit){ var s = session(); return (s && !s.expired && s.keys && s.keys[unit]) || null; }
  window.GY = { session:session, login:login, refresh:refresh, logout:logout, keyFor:keyFor, message:message, cleanCode:cleanCode };
})();

/* ====== Bấm logo trên banner: trong bài → về danh sách bài của khoá; ở trang danh sách → về trang chủ Guangyu Hanyu ====== */
(function () {
  if (window.__gyLogo) return; window.__gyLogo = 1;
  function gyLogo() {
    var f = (location.pathname.split('/').pop() || '').toLowerCase();
    if (/^bai-giang/.test(f)) return;
    try { if (!document.getElementById('gy-bal')) { var st = document.createElement('style'); st.id = 'gy-bal'; st.textContent = '.brand>div>span{display:block}.brand span,.brand b,.bk,.b1,.b2,.box .sub,.lk .vi,.card .kind{text-wrap:balance}'; (document.head || document.documentElement).appendChild(st); } } catch (e) { }
    var dich = (!f || /^index/.test(f)) ? 'https://guangyuhanyu.github.io/' : 'index.html';
    function gan() {
      var l = document.querySelectorAll('img');
      for (var k = 0; k < l.length; k++) {
        var i = l[k];
        if (i.getAttribute('data-gy-logo')) continue;
        var nhan = (i.getAttribute('alt') || '') + ' ' + (i.className || '');
        if (!/logo|guangyu/i.test(nhan)) continue;
        if (!i.closest('header,.banner,.gy-banner,.brand,.lk,.box,.gate-block,.top,.topbar')) continue;
        if (i.closest('.slide,[class*="slide"],.stage,.deck,.wm,.watermark')) continue;
        var cs = getComputedStyle(i);
        if (cs.pointerEvents === 'none' || parseFloat(cs.opacity) < 0.5) continue;
        i.setAttribute('data-gy-logo', '1');
        if (i.closest('a[href]')) continue;
        i.style.cursor = 'pointer'; i.title = 'Về trang chủ';
        i.setAttribute('role', 'link'); i.setAttribute('tabindex', '0');
        i.addEventListener('click', function (e) { e.preventDefault(); location.href = dich; });
        i.addEventListener('keydown', function (e) { if (e.key === 'Enter') location.href = dich; });
      }
    }
    gan();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gan);
    window.addEventListener('load', gan);
  }
  if (typeof document !== 'undefined' && document.currentScript && document.currentScript.id === 'gy-logo-js') { gyLogo(); return; }
  gyLogo();
  var w = document.write;
  document.write = function (h) {
    if (arguments.length === 1 && typeof h === 'string') {
      var p = h.toLowerCase().lastIndexOf('</body>');
      if (p > -1) h = h.slice(0, p) + '<script>(' + gyLogo.toString() + ')()<\/script>' + h.slice(p);
    }
    return w.apply(document, arguments.length === 1 ? [h] : arguments);
  };
})();

/* ====== (10.6) Chữ mờ tên học viên trên trang bài + ghi nhận thiết bị mở bài (cảnh báo mã dùng chung) ====== */
(function () {
  if (window.__gyThem) return; window.__gyThem = 1;
  var SB = 'https://tifzrefqfygavobfjysi.supabase.co', K = 'sb_publishable_PS5aOpMFzG8tC25KC5yFMg_XZFV1uli';
  function phien() { try { var G = window.GY || {}, s = (G.rawSession && G.rawSession()) || (G.session && G.session()); return s && /^\d{8}$/.test(String(s.code || '')) ? s : null; } catch (e) { return null; } }
  function laThay() { try { return localStorage.getItem('gy-teacher') === '1' || /[?&]gv=1/.test(location.search); } catch (e) { return false; } }
  var trangChu = /\/(index\.html)?$/.test(location.pathname);
  /* chữ mờ: tên + mã lặp chéo khắp trang, không chặn bấm, in ra cũng có */
  function chuMo(s) {
    if (trangChu || laThay() || document.getElementById('gyChuMo')) return;
    var t = (String(s.name || '').trim() + ' · ' + s.code).replace(/[<&"]/g, '');
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="190"><text x="20" y="120" transform="rotate(-22 170 95)" font-family="Be Vietnam Pro,Helvetica,Arial,sans-serif" font-size="15" fill="#2a5d76" fill-opacity=".09">' + t + '</text></svg>';
    var d = document.createElement('div'); d.id = 'gyChuMo'; d.setAttribute('aria-hidden', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147480000;pointer-events:none;background-repeat:repeat;-webkit-print-color-adjust:exact;print-color-adjust:exact;background-image:url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
    document.body.appendChild(d);
  }
  /* thiết bị: 1 lần/ngày/quyển/mã */
  function ghiThietBi(s) {
    try {
      var repo = (location.pathname.split('/')[1] || '').toLowerCase(), hom = new Date().toISOString().slice(0, 10), k = 'gy-tb-' + repo + '-' + s.code;
      if (localStorage.getItem(k) === hom) return;
      var d = localStorage.getItem('gy-thiet-bi'); if (!d) { d = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('gy-thiet-bi', d); }
      var ua = navigator.userAgent, may = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Máy khác';
      var tr = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Zalo/i.test(ua) ? 'Zalo' : /Safari/.test(ua) ? 'Safari' : '';
      fetch(SB + '/rest/v1/rpc/ghi_thiet_bi', { method: 'POST', keepalive: true, headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_ma: String(s.code), p_tb: d, p_nhan: may + (tr ? ' · ' + tr : ''), p_sach: repo }) })
        .then(function (r) { if (r.ok) localStorage.setItem(k, hom); }).catch(function () { });
    } catch (e) { }
  }
  /* trang bài khoá được viết lại cả trang sau khi giải mã → kiểm tra định kỳ, mất chữ mờ thì gắn lại */
  var daGhi = false;
  setInterval(function () {
    var s = phien(); if (!s || !document.body) return;
    if (!document.getElementById('gyChuMo')) chuMo(s);
    if (!daGhi && !laThay()) { daGhi = true; ghiThietBi(s); }
  }, 1200);
})();
