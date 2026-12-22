/* Dùng chung: thoát HTML, gọi API Apps Script, danh sách giải (lưu trên trình duyệt), hộp thoại, thông báo, điều hướng.
 * KHÔNG chứa mật khẩu, PIN hay khóa. Mọi kiểm tra quyền / PIN / bốc thăm / tính thắng / xếp lịch chạy ở Apps Script. */
'use strict';
const PHIEN_BAN_WEB = '2.8.0';
const $ = (s, g) => (g || document).querySelector(s);
const $$ = (s, g) => Array.from((g || document).querySelectorAll(s));
const h = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const ngu = ms => new Promise(r => setTimeout(r, ms));
const maNgauNhien = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '');

// ---------------- Lưu trữ trên trình duyệt ----------------
const Luu = {
  doc(k, md) { try { const v = localStorage.getItem('gd.' + k); return v == null ? md : JSON.parse(v); } catch (e) { return md; } },
  ghi(k, v) { try { localStorage.setItem('gd.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  xoa(k) { try { localStorage.removeItem('gd.' + k); } catch (e) {} }
};

// Kết nối: 1 link API (/exec). Quyết định 2A: link API TRUNG TÂM (danh sách giải) – mỗi giải là 1 file Sheets, chọn bằng mã file g.
// Vẫn dùng được link /exec của 1 file giải (không có danh sách giải): g để trống.
const Giai = {
  cfg() {
    let c = Luu.doc('ketNoi', null);
    if (!c) { // trình duyệt từng dùng bản web 1.0 (danh sách link từng giải): lấy link giải đang mở
      const cu = Luu.doc('dsGiai', []), id = Luu.doc('giaiDang', ''), g = cu.find(x => x.id === id) || cu[0];
      if (g && g.api) { c = {api: g.api, tt: false}; Luu.ghi('ketNoi', c); Luu.ghi('giaiChon', {g: '', ten: g.ten}); }
    }
    return c;
  },
  api() { return (this.cfg() || {}).api || ''; },
  laTT() { return !!(this.cfg() || {}).tt; },
  datKetNoi(api, tt) { const cu = this.api(); Luu.ghi('ketNoi', {api, tt: !!tt}); if (cu !== api) { Luu.xoa('giaiChon'); } },
  dang() { const x = Luu.doc('giaiChon', null); return x && (x.g || !this.laTT()) ? x : null; },
  // máy chủ trả lời ping: kiểu kết nối đã nhớ (vd từ bản web 1.0) khác thực tế → cập nhật, bỏ giải đang chọn cho khỏi lẫn
  dongBoKieu(p) { if (!p || !p.ok || !this.api() || !!p.trungTam === this.laTT()) return; Luu.ghi('ketNoi', {api: this.api(), tt: !!p.trungTam}); Luu.xoa('giaiChon'); },
  chon(g, ten) { Luu.ghi('giaiChon', {g: g || '', ten: ten || ''}); },
  boChon() { Luu.xoa('giaiChon'); },
  phien() { const p = Luu.doc('phien.' + this.api(), null); return p && p.het > Date.now() ? p.ma : ''; },
  datPhien(ma, ai) { if (ma) Luu.ghi('phien.' + this.api(), {ma, het: Date.now() + 6 * 3600e3, ai: ai || ''}); else Luu.xoa('phien.' + this.api()); },
  ai() { const p = Luu.doc('phien.' + this.api(), null); return (p && p.ai) || ''; }
};
function chuanApi(u) {
  u = String(u || '').trim();
  if (!u) return '';
  // dán kèm chữ thừa (link cũ còn trong ô, dấu `, khoảng trắng, xuống dòng…) → lấy link Apps Script CUỐI CÙNG trong chuỗi
  const tim = u.match(/https:\/\/script\.google\.com\/(?:a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/(?:exec|dev)/g);
  if (tim) return tim[tim.length - 1];
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  u = u.replace(/\/(dev|exec)\/?(\?.*)?$/, '/$1').replace(/\/+$/, '');
  return apiHopLe(u) ? u : '';
}
// Chỉ gọi tới Apps Script của Google (hoặc máy chủ thử trên máy) – link lạ trong # bị bỏ, tránh trang giả lừa nhập PIN
function apiHopLe(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/(exec|dev)$/.test(u) || /^https:\/\/script\.google\.com\/a\/macros\/[\w.-]+\/s\/[\w-]+\/(exec|dev)$/.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/exec$/.test(u) || (typeof location !== 'undefined' && u === location.origin + '/exec'); } // cùng địa chỉ với trang (máy chủ thử mở qua IP Wi-Fi)

// ---------------- Gọi API ----------------
class LoiMang extends Error {}
const Api = {
  dangGoi: 0,
  async goi(api, hd, du, tuyChon) {
    tuyChon = tuyChon || {};
    if (!api) throw new Error('Chưa có link API của giải. Vào "Chọn giải" để nhập link.');
    du = Object.assign({}, du || {}); const gH = Dieu.thamSo().get('g'); if (gH && du.g === undefined) du.g = gH;
    const than = JSON.stringify(Object.assign({hd}, du));
    const ctrl = new AbortController(), hen = setTimeout(() => ctrl.abort(), tuyChon.cho || 90000);
    this.dangGoi++; capNhatDangGoi();
    try {
      let res;
      try {
        res = await fetch(api, {method: 'POST', body: than, headers: {'Content-Type': 'text/plain;charset=utf-8'}, redirect: 'follow', signal: ctrl.signal});
      } catch (e) { throw new LoiMang(navigator.onLine === false ? 'Mất kết nối mạng.' : 'Không kết nối được máy chủ (' + (e.name === 'AbortError' ? 'quá thời gian chờ' : 'mạng / link API') + ').'); }
      const chu = await res.text();
      let o;
      try { o = JSON.parse(chu); } catch (e) {
        throw new Error(/<html/i.test(chu) ? 'Link API trả về trang web thay vì dữ liệu. Kiểm tra link /exec và quyền truy cập "Bất kỳ ai".' : 'Dữ liệu trả về không đúng định dạng.');
      }
      return o;
    } finally { clearTimeout(hen); this.dangGoi--; capNhatDangGoi(); }
  },
  async congKhai(api, hd, du) {
    du = Object.assign({}, du || {}); const gH = Dieu.thamSo().get('g'); if (gH && du.g === undefined) du.g = gH;
    const q = new URLSearchParams(Object.assign({api: hd}, du));
    const ctrl = new AbortController(), hen = setTimeout(() => ctrl.abort(), 60000);
    let chu;
    try {
      const res = await fetch(api + '?' + q.toString(), {redirect: 'follow', signal: ctrl.signal});
      chu = await res.text();
    } catch (e) { throw new LoiMang('Không tải được dữ liệu (mạng / link).'); } finally { clearTimeout(hen); }
    try { return JSON.parse(chu); } catch (e) { throw new Error('Link API trả về dữ liệu không đúng định dạng (kiểm tra link /exec và quyền truy cập "Bất kỳ ai").'); }
  },
  // Lệnh quản trị của giải đang chọn: tự kèm phiên + mã giải; lưu bản gần nhất để xem khi mất mạng
  async qt(hd, du, tuyChon) {
    const g = Giai.dang();
    if (!g) { Dieu.toi('#/giai'); throw new Error('Chưa chọn giải.'); }
    return this._qt(hd, Object.assign({}, du, {g: g.g}), tuyChon, g.g);
  },
  // Lệnh của danh sách giải (API trung tâm) – không kèm mã giải
  async tt(hd, du, tuyChon) { return this._qt(hd, Object.assign({}, du, {g: ''}), tuyChon, '_tt'); },
  async _qt(hd, du, tuyChon, kg) {
    if (!Giai.api()) { Dieu.toi('#/ket-noi'); throw new Error('Chưa kết nối link API.'); }
    const khoaDem = 'dem.' + kg + '.' + hd + '.' + ((du && du.tab) || '');
    let o;
    try { o = await this.goi(Giai.api(), hd, Object.assign({}, du, {phien: Giai.phien()}), tuyChon); }
    catch (e) {
      if (e instanceof LoiMang && tuyChon && tuyChon.docDem) { const d = Luu.doc(khoaDem, null); if (d) { d._cu = true; return d; } }
      throw e;
    }
    if (o.dangNhapLai) { Giai.datPhien(''); Dieu.toi('#/dang-nhap'); throw new Error(o.loi || 'Cần đăng nhập lại.'); }
    if (o.ok) { Khung.dongBo(); if (tuyChon && tuyChon.docDem) { o._luc = Date.now(); Luu.ghi(khoaDem, o); } }
    if (o.saiBuoc && typeof Khung !== 'undefined') Khung.taiBuoc();
    return o;
  }
};
function capNhatDangGoi() { document.body.classList.toggle('dang-goi', Api.dangGoi > 0); }

// ---------------- Thông báo & hộp thoại ----------------
const Bao = {
  hien(chu, kieu, giay) {
    let v = $('.bao'); if (!v) { v = document.createElement('div'); v.className = 'bao'; v.setAttribute('role', 'status'); document.body.appendChild(v); }
    const d = document.createElement('div'); d.className = kieu || ''; d.textContent = chu; v.appendChild(d);
    setTimeout(() => d.remove(), (giay || (kieu === 'loi' ? 7 : 3.5)) * 1000);
  },
  tot(c) { this.hien(c, 'tot'); }, loi(c) { this.hien(c, 'loi'); }
};

// Hộp thoại chung. nut: [{chu, gt, kieu}] → trả về gt của nút bấm (Esc / nền = null)
function hopThoai(o) {
  return new Promise(xong => {
    const nen = document.createElement('div'); nen.className = 'mo-nen';
    nen.innerHTML = '<div class="hop' + (o.rong ? ' rong' : '') + '" role="dialog" aria-modal="true"><div class="hop-dau"></div><div class="hop-than"></div><div class="hop-chan"></div></div>';
    $('.hop-dau', nen).textContent = o.tieuDe || 'Thông báo';
    const than = $('.hop-than', nen);
    if (o.html) { than.style.whiteSpace = 'normal'; than.innerHTML = o.html; } else than.textContent = o.noiDung || '';
    let o2 = null;
    if (o.nhap !== undefined) {
      o2 = document.createElement(o.nhapDong ? 'textarea' : 'input'); o2.className = 'nhap'; o2.value = o.nhap || ''; o2.style.marginTop = '10px';
      if (o.nhapKieu) o2.type = o.nhapKieu; if (o.goiY) o2.placeholder = o.goiY;
      than.appendChild(o2);
    }
    const dong = gt => { nen.remove(); document.removeEventListener('keydown', phim); xong(gt === null ? null : (o2 ? {nut: gt, chu: o2.value} : gt)); };
    (o.nut || [{chu: 'Đóng', gt: 'OK', kieu: 'chinh'}]).forEach(n => {
      const b = document.createElement('button'); b.className = 'nut ' + (n.kieu || ''); b.textContent = n.chu; b.onclick = () => dong(n.gt);
      $('.hop-chan', nen).appendChild(b);
    });
    const phim = e => { if (e.key === 'Escape') dong(null); if (e.key === 'Enter' && o2 && !o.nhapDong) dong((o.nut || [])[o.nut.length - 1].gt); };
    document.addEventListener('keydown', phim);
    nen.addEventListener('click', e => { if (e.target === nen && !o.batBuoc) dong(null); });
    document.body.appendChild(nen);
    if (o.khiMo) o.khiMo(nen);
    setTimeout(() => (o2 || $('.hop-chan .nut:last-child', nen)).focus(), 30);
  });
}
const xacNhan = (tieuDe, noiDung, chuNut, nguy) => hopThoai({tieuDe, noiDung, nut: [{chu: 'Hủy', gt: false}, {chu: chuNut || 'Đồng ý', gt: true, kieu: nguy ? 'nguy' : 'chinh'}]}).then(x => x === true);
const baoLoi = e => { console.error(e); Bao.loi(e && e.message ? e.message : String(e)); };

// Nút đang chạy: khóa nút, hiện vòng xoay
async function dangChay(nut, fn) {
  if (nut) { nut.disabled = true; nut.classList.add('dang-chay'); }
  try { return await fn(); } catch (e) { baoLoi(e); } finally { if (nut) { nut.disabled = false; nut.classList.remove('dang-chay'); } }
}

// Chạy chức năng Sheets qua API: câu hỏi Có/Không, nhập chữ… hiện ngay trên web, trả lời xong gửi lại
async function chayChucNang(ham, tuyChon) {
  tuyChon = tuyChon || {};
  const traLoi = [];
  for (let vong = 0; vong < 25; vong++) {
    const r = await Api.qt('chay', {ham, tab: tuyChon.tab || '', traLoi});
    if (r.loi && !r.ok && !r.canTraLoi && !r.cauHoi) throw new Error(r.loi);
    if (!r.canTraLoi) {
      if (!r.ok) throw new Error(r.loi || 'Không thực hiện được.');
      await hienKetQuaChay(r, tuyChon.tieuDe);
      return r;
    }
    const c = r.cauHoi, n = c.nut;
    let tl;
    if (c.kieu === 'nhap') {
      const x = await hopThoai({tieuDe: c.tieuDe || tuyChon.tieuDe, noiDung: c.noiDung, nhap: '', nut: [{chu: 'Hủy', gt: 'CANCEL'}, {chu: 'Tiếp tục', gt: 'OK', kieu: 'chinh'}]});
      if (!x || x.nut !== 'OK') return null;
      tl = {ma: c.ma, nut: 'OK', chu: x.chu};
    } else {
      const nut = n === 'YES_NO' ? [{chu: 'Không', gt: 'NO'}, {chu: 'Có', gt: 'YES', kieu: 'chinh'}]
        : n === 'YES_NO_CANCEL' ? [{chu: 'Hủy', gt: 'CANCEL'}, {chu: 'Không', gt: 'NO'}, {chu: 'Có', gt: 'YES', kieu: 'chinh'}]
        : [{chu: 'Hủy', gt: 'CANCEL'}, {chu: 'Đồng ý', gt: 'OK', kieu: 'chinh'}];
      const x = await hopThoai({tieuDe: c.tieuDe || tuyChon.tieuDe, noiDung: c.noiDung, nut});
      if (x === null || x === 'CANCEL') return null;
      tl = {ma: c.ma, nut: x};
    }
    traLoi.push(tl);
  }
  throw new Error('Quá nhiều câu hỏi liên tiếp.');
}
async function hienKetQuaChay(r, tieuDe) {
  const tb = (r.thongBao || []).filter(x => !x.nhanh || (r.thongBao || []).length === 1);
  const lk = [].concat(...(r.hopThoai || []).map(x => x.lienKet || [])).filter(u => /^https:\/\//i.test(String(u))); // chỉ link https (Drive / Sheets)
  if (!tb.length && !lk.length) { Bao.tot('✅ Đã xong.'); return; }
  const html = tb.map(x => '<p style="white-space:pre-wrap;margin:0 0 10px">' + (x.tieuDe ? '<b>' + h(x.tieuDe) + '</b>\n' : '') + h(x.noiDung) + '</p>').join('') +
    (lk.length ? '<p><b>Liên kết:</b></p>' + lk.map(u => '<p><a class="nut nho" target="_blank" rel="noopener" href="' + h(u) + '">Mở ↗</a> <span class="goi-y">' + h(u.slice(0, 80)) + '…</span></p>').join('') : '');
  await hopThoai({tieuDe: tieuDe || 'Kết quả', html, rong: html.length > 1500});
}

// ---------------- Điều hướng (hash) ----------------
const Dieu = {
  tuyen: [],
  dk(mau, fn, opt) { this.tuyen.push({re: new RegExp('^' + mau.replace(/:(\w+)/g, '([^/?]+)') + '$'), fn, opt: opt || {}}); },
  toi(hash) { if (location.hash === hash) this.chay(); else location.hash = hash; },
  thamSo() { const i = location.hash.indexOf('?'); return new URLSearchParams(i >= 0 ? location.hash.slice(i + 1) : ''); },
  async chay() {
    const duong = (location.hash.replace(/^#/, '').split('?')[0]) || '/';
    for (const t of this.tuyen) {
      const m = duong.match(t.re);
      if (m) { try { await t.fn(...m.slice(1).map(decodeURIComponent)); } catch (e) { baoLoi(e); } return; }
    }
    this.toi('#/');
  }
};
window.addEventListener('hashchange', () => { Dieu.chay(); nutHuongDan(); });
// Nút "?" trên đầu mọi màn hình: mở huong-dan.html (bản ngoại tuyến của thư mục huong-dan/) đúng phần của màn hình đang xem
const HD_MUC = {'': 'man-tong-quan', 'ket-noi': 'man-ket-noi', 'dang-nhap': 'man-ket-noi', 'dang-xuat': 'man-ket-noi', 'giai': 'man-giai', 'tao-giai': 'man-tao-giai',
  'tong-quan': 'man-tong-quan', 'thong-tin': 'man-thong-tin', 'noi-dung': 'man-noi-dung', 'don-vi': 'man-don-vi', 'danh-sach': 'man-danh-sach', 'kiem-can': 'man-kiem-can',
  'so-do': 'man-so-do', 'lich': 'man-lich', 'thu-ky': 'man-thu-ky', 'in-an': 'man-in-an', 'thanh-tich': 'man-thanh-tich', 'cong-khai': 'man-cong-khai',
  'tai-khoan': 'man-tai-khoan', 'giao-dien': 'man-giao-dien', 'sao-luu': 'man-sao-luu', tk: 'thu-ky', dk: 'don-vi', dv: 'don-vi-trang-rieng', xem: 'khan-gia'};
function nutHuongDan() {
  const a = document.getElementById('nutHD'); if (!a) return;
  const r = (location.hash.replace(/^#\/?/, '').split(/[?/]/)[0]) || '';
  a.href = 'huong-dan.html#' + (HD_MUC[r] || 'muc-luc');
}

// ---------------- Định dạng ----------------
function bangDuLieu(cot, dong, tuyChon) {
  tuyChon = tuyChon || {};
  return '<div class="bang-cuon"><table class="ds"><thead><tr>' + cot.map(c => '<th class="' + (c.so ? 'so' : '') + '">' + h(c.ten) + '</th>').join('') + '</tr></thead><tbody>' +
    (dong.length ? dong.map(r => '<tr' + (tuyChon.dongAttr ? ' ' + tuyChon.dongAttr(r) : '') + '>' + cot.map(c => '<td class="' + (c.so ? 'so' : '') + '">' + (c.html ? c.html(r) : h(c.gt ? c.gt(r) : r[c.k])) + '</td>').join('') + '</tr>').join('')
      : '<tr><td colspan="' + cot.length + '" class="goi-y" style="text-align:center;padding:24px">' + h(tuyChon.trong || 'Chưa có dữ liệu.') + '</td></tr>') +
    '</tbody></table></div>';
}

// Áp màu giao diện (cài đặt trong tab "Cài đặt web" – mặc định mệnh Thổ)
function apGiaoDien(gd) {
  if (!gd) return;
  const m = gd.mau || {}, r = document.documentElement.style;
  const hop = x => /^#[0-9a-f]{6}$/i.test(x || '');
  if (hop(m.chinh)) { r.setProperty('--chinh', m.chinh); r.setProperty('--chinh-dam', tronMau(m.chinh, '#000000', .35)); }
  if (hop(m.phu)) r.setProperty('--phu', m.phu);
  if (hop(m.cam)) r.setProperty('--cam', m.cam);
  if (hop(m.nhan)) r.setProperty('--nhan', m.nhan);
  if (hop(m.nen)) r.setProperty('--nen', m.nen);
}
function tronMau(a, b, t) {
  const p = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// Liên kết web app cho người khác (công khai / đăng ký / thư ký): kèm link API + mã giải trong phần # (không gửi lên máy chủ trang web)
function linkWeb(duong, ts) {
  const g = Giai.dang(), q = new URLSearchParams(Object.assign({api: Giai.api()}, g && g.g ? {g: g.g} : {}, ts || {}));
  return location.origin + location.pathname + '#' + duong + '?' + q.toString();
}
// Mã QR (SVG) cho 1 đường link – dùng MaQR.js chung với Apps Script
function qrSvg(chu, kt) { try { return taoQrSvg_(chu, kt || 180); } catch (e) { return ''; } }
// Tải file về máy
function taiVe(ten, noiDung, kieu) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(noiDung instanceof Blob ? noiDung : new Blob([noiDung], {type: kieu || 'text/plain'}));
  a.download = ten; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
// Chép vào bộ nhớ tạm
async function chep(chu) { try { await navigator.clipboard.writeText(chu); Bao.tot('Đã chép.'); } catch (e) { await hopThoai({tieuDe: 'Chép liên kết', nhap: chu}); } }
// Mở / tải file PDF trả về từ Apps Script (Drive)
function moLienKet(r, tieuDe) { return hienKetQuaChay(r, tieuDe); }
