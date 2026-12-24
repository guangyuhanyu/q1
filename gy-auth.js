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

/* ====== (10.7) Nút "Aa" chữ to cho học viên + nút "❓ Chưa hiểu" gửi Thầy ====== */
(function () {
  if (window.__gyThem2) return; window.__gyThem2 = 1;
  var SB = 'https://tifzrefqfygavobfjysi.supabase.co', K = 'sb_publishable_PS5aOpMFzG8tC25KC5yFMg_XZFV1uli';
  var MUC = [1, 1.15, 1.3], NHAN = ['Aa', 'Aa+', 'Aa++'];
  function phien() { try { var G = window.GY || {}, s = (G.rawSession && G.rawSession()) || (G.session && G.session()); return s && /^\d{8}$/.test(String(s.code || '')) ? s : null; } catch (e) { return null; } }
  function laThay() { try { return localStorage.getItem('gy-teacher') === '1' || /[?&]gv=1/.test(location.search); } catch (e) { return false; } }
  function lsG(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsS(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  var trangChu = /\/(index\.html)?$/.test(location.pathname);
  var CSS = '#gyNutHv{position:fixed;left:6px;top:50%;transform:translateY(-50%);z-index:2147480500;display:flex;flex-direction:column;gap:6px;opacity:.85;font:600 14px/1 "Be Vietnam Pro",system-ui,sans-serif}' +
    '#gyNutHv button{height:36px;min-width:36px;padding:0 6px;border-radius:999px;border:1px solid rgba(42,93,118,.35);background:rgba(251,248,242,.94);color:#2a5d76;box-shadow:0 2px 10px rgba(20,40,50,.12);cursor:pointer;font:inherit}' +
    '#gyNutHv button:hover{background:#fff}#gyNutHv .on{background:#2a5d76;color:#fbf6ec}' +
    '#gyCH{position:fixed;inset:0;z-index:2147480600;background:rgba(20,35,45,.4);display:flex;align-items:center;justify-content:center;padding:14px}' +
    '#gyCH .h{width:min(460px,100%);max-height:88vh;overflow:auto;background:#FBF8F2;border-radius:18px;padding:18px 18px 14px;box-shadow:0 12px 40px rgba(0,0,0,.25);font:15px/1.5 "Be Vietnam Pro",system-ui,sans-serif;color:#24383f}' +
    '#gyCH h3{margin:0 0 4px;font:700 18px "Lora",Georgia,serif;color:#2a5d76}#gyCH .m{color:#6b7b80;font-size:13px;margin:0 0 10px}' +
    '#gyCH label{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-bottom:1px dashed #d8d2c4;cursor:pointer}#gyCH input[type=checkbox]{margin-top:4px}' +
    '#gyCH textarea{width:100%;box-sizing:border-box;margin-top:10px;min-height:70px;border:1px solid #cfc8b8;border-radius:10px;padding:8px;font:inherit}' +
    '#gyCH .n{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}#gyCH .n button{border:0;border-radius:999px;padding:9px 16px;font:600 14px inherit;cursor:pointer;background:#e9e3d6;color:#2c3a40}#gyCH .n .c{background:#2a5d76;color:#fff}';
  function coChu() { var i = +lsG('gy-co-chu', '0') || 0; document.body && (document.body.style.zoom = MUC[i] === 1 ? '' : MUC[i]); return i; }
  function mucTrang() {
    var ra = [], da = {}, them = function (t) { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t && t.length <= 90 && !da[t]) { da[t] = 1; ra.push(t); } };
    /* bài giảng trình chiếu: slide đang xem + các mục ở thanh dưới (词 · 语法 · 课文…) */
    var sl = document.querySelector('.slide.active'), so = document.querySelector('#count,.count,[class*=counter]');
    if (sl) them('Slide đang xem' + (so && /\d/.test(so.textContent) ? ' (' + so.textContent.trim() + ')' : '') + ': ' + (sl.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 50));
    [].forEach.call(document.querySelectorAll('#toc [data-go]'), function (b) { var tx = (b.textContent || '').trim(); them(b.title && tx.indexOf(b.title) < 0 ? tx + ' · ' + b.title : tx.replace(/([\u4e00-\u9fff]+)(?=[^\u4e00-\u9fff])/, '$1 · ')); });
    [].forEach.call(document.querySelectorAll('h1,h2,h3,.sec-title,.gy-tieu-de h1'), function (e) {
      if (e.closest('#gyCH,#gyBar,#gyNutHv,.slide:not(.active)')) return;
      them(e.innerText || e.textContent);
    });
    return ra.slice(0, 30);
  }
  function moCH(s) {
    if (document.getElementById('gyCH')) return;
    var ds = mucTrang(), d = document.createElement('div'); d.id = 'gyCH';
    d.innerHTML = '<div class="h"><h3>❓ Chỗ nào chưa hiểu?</h3><p class="m">Tick phần anh/chị/bạn chưa hiểu, hoặc ghi câu hỏi bên dưới. Thầy sẽ xem trước buổi học và giải đáp.</p>' +
      ds.map(function (t, i) { return '<label><input type="checkbox" value="' + i + '"><span>' + t.replace(/[<&]/g, '') + '</span></label>'; }).join('') +
      '<textarea placeholder="Ghi cụ thể (không bắt buộc): từ / câu / điểm ngữ pháp nào…"></textarea><div class="n"><button data-x>Đóng</button><button class="c" data-g>Gửi Thầy</button></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      if (e.target === d || e.target.hasAttribute('data-x')) return d.remove();
      if (!e.target.hasAttribute('data-g')) return;
      var muc = [].map.call(d.querySelectorAll('input:checked'), function (x) { return ds[+x.value]; }), gc = d.querySelector('textarea').value.trim();
      if (!muc.length && !gc) { d.querySelector('.m').textContent = 'Anh/chị/bạn tick ít nhất 1 phần hoặc ghi câu hỏi nhé.'; return; }
      e.target.disabled = true; e.target.textContent = 'Đang gửi…';
      var t = (document.title || '').replace(/\s*[·|–-]\s*Guangyu.*$/i, '');
      fetch(SB + '/rest/v1/rpc/gui_chua_hieu', { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_ma: String(s.code), p_sach: (location.pathname.split('/')[1] || '').toLowerCase(), p_trang: location.pathname.split('/').pop(), p_tieu_de: t, p_muc: muc, p_ghi_chu: gc }) })
        .then(function (r) { return r.ok ? r.json() : false; })
        .then(function (ok) { d.querySelector('.h').innerHTML = ok ? '<h3>✓ Đã gửi Thầy</h3><p class="m">Thầy sẽ giải đáp trong buổi học tới. Cảm ơn anh/chị/bạn đã hỏi nhé!</p><div class="n"><button class="c" data-x>Đóng</button></div>' : '<h3>Chưa gửi được</h3><p class="m">Anh/chị/bạn thử lại sau ít phút hoặc nhắn Thầy qua Zalo nhé.</p><div class="n"><button data-x>Đóng</button></div>'; })
        .catch(function () { e.target.disabled = false; e.target.textContent = 'Gửi lại'; });
    });
  }
  function gan() {
    var s = phien(); if (!document.body || laThay()) return;
    if (!document.getElementById('gyNutHvCss')) { var st = document.createElement('style'); st.id = 'gyNutHvCss'; st.textContent = CSS; document.head.appendChild(st); }
    var i = coChu();
    if (document.getElementById('gyNutHv')) return;
    var w = document.createElement('div'); w.id = 'gyNutHv';
    w.innerHTML = '<button data-aa title="Chữ to / nhỏ (bấm lần lượt)">' + NHAN[i] + '</button>' + (s && !trangChu ? '<button data-ch title="Đánh dấu phần chưa hiểu, gửi Thầy">❓</button>' : '');
    w.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-aa')) { var k = ((+lsG('gy-co-chu', '0') || 0) + 1) % MUC.length; lsS('gy-co-chu', String(k)); coChu(); b.textContent = NHAN[k]; b.classList.toggle('on', k > 0); }
      if (b.hasAttribute('data-ch')) { var s2 = phien(); if (s2) moCH(s2); }
    });
    if (i > 0) w.querySelector('[data-aa]').classList.add('on');
    document.body.appendChild(w);
  }
  setInterval(gan, 1500);   /* trang bài khoá viết lại cả trang sau khi giải mã → gắn lại */
})();

/* tiến độ xem bài (Guangyu Hanyu): học viên mở được bài thì ghi lại để Thầy theo dõi */
(function () {
  var SBU = 'https://tifzrefqfygavobfjysi.supabase.co', SBK = 'sb_publishable_PS5aOpMFzG8tC25KC5yFMg_XZFV1uli';
  var p = location.pathname.split('/'), repo = (p[1] || '').toLowerCase(), trang = decodeURIComponent(p[p.length - 1] || '');
  if (!/^[hq][0-9]$/.test(repo) || !/\.html$/i.test(trang) || trang === 'index.html') return;
  function ma() {
    var tam = null;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i), v = localStorage.getItem(k);
        if (!v || v.charAt(0) !== '{') continue;
        try {
          var o = JSON.parse(v), c = o && String(o.code || '');
          if (/^\d{8}$/.test(c)) { if (k.indexOf(repo) >= 0 || k.indexOf(repo.replace(/^h/, 'hy')) >= 0) return c; tam = tam || c; }
        } catch (e) { }
      }
    } catch (e) { }
    return tam;
  }
  var daGui = false;
  function gui() {
    if (daGui) return; var m = ma(); if (!m) return; daGui = true;
    try { fetch(SBU + '/rest/v1/rpc/ghi_xem_bai', { method: 'POST', keepalive: true, headers: { apikey: SBK, Authorization: 'Bearer ' + SBK, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_ma: m, p_khoa: repo, p_trang: trang }) }).catch(function () { }); } catch (e) { }
  }
  var w0 = document.write;
  document.write = function (h) { try { if (typeof h === 'string' && h.length > 3000 && /<html|<body/i.test(h)) gui(); } catch (e) { } return w0.apply(document, arguments); };
})();

/* Mở bài khi mạng yếu (sw.js ở trang gốc) */
(function(){try{if(!('serviceWorker' in navigator))return;if(location.protocol!=='https:'&&location.hostname!=='localhost')return;var dk=function(){navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(function(){});try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}};if(document.readyState==='complete')dk();else addEventListener('load',dk)}catch(e){}})();

/* ====== Thầy tự sửa trang bài (✏️ sửa chữ · 📝 Thầy dặn · 📣 thông báo) – mã chung ở /tai-nguyen/js/gy-thay.js ====== */
(function () {
  if (window.__gyThayNap) return; window.__gyThayNap = 1;
  var SRC = '/tai-nguyen/js/gy-thay.js?v=1';
  var w = document.write;
  document.write = function (h) {
    if (arguments.length === 1 && typeof h === 'string' && h.length > 3000 && /<\/body>/i.test(h)) {
      var p = h.toLowerCase().lastIndexOf('</body>'); h = h.slice(0, p) + '<script src="' + SRC + '"><\/script>' + h.slice(p);
    }
    return w.apply(document, arguments.length === 1 ? [h] : arguments);
  };
  function nap() { if (document.getElementById('gy-thay-goc') || document.querySelector('script[src^="/tai-nguyen/js/gy-thay.js"]')) return; var s = document.createElement('script'); s.src = SRC; document.body.appendChild(s); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', nap); else nap();
})();
