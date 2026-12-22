/* Khung ứng dụng (theo thiet-ke/giao-dien-mau.jpg): thanh bên nâu sẫm có nhóm BAN TỔ CHỨC / QUẢN TRỊ, ô "Giải đang mở",
 * thanh trên có đường dẫn, trạng thái đồng bộ Google Sheets, người dùng. Điện thoại: thanh bên thu thành menu (☰). */
'use strict';
const MENU = [
  ['BAN TỔ CHỨC', [
    ['giai', '⌂', 'Danh sách giải đấu', 0], ['tao-giai', '＋', 'Tạo giải mới', 0], ['*giai-mo'],
    ['tong-quan', '◧', 'Tổng quan giải', 1, 'Giải đấu'], ['thong-tin', 'ⓘ', 'Thông tin & điều lệ', 1, 'Giải đấu'], ['noi-dung', '☰', 'Nội dung thi đấu', 1, 'Giải đấu'],
    ['don-vi', '✎', 'Đơn vị & duyệt', 1, 'Đăng ký'], ['danh-sach', '✓', 'Danh sách theo nội dung', 1, 'Đăng ký'], ['kiem-can', '⚖', 'Kiểm tra & cân', 1, 'Đăng ký'], ['so-do', '⌘', 'Sơ đồ thi đấu', 1, 'Thi đấu'],
    ['lich', '▦', 'Danh sách trận & lịch sân', 1, 'Thi đấu'], ['thu-ky', '⚑', 'Thư ký sân', 1, 'Thi đấu'], ['in-an', '⎙', 'Biên bản & in ấn', 1, 'Kết quả'],
    ['thanh-tich', '✪', 'Thành tích', 1, 'Kết quả'], ['cong-khai', '◎', 'Xem trang công khai', 1, 'Kết quả']]],
  ['QUẢN TRỊ', [['tai-khoan', '⚿', 'Tài khoản BTC & thư ký', 1, 'Quản trị'], ['giao-dien', '✿', 'Cài đặt giao diện', 1, 'Quản trị'],
    ['sao-luu', '⛁', 'Sao lưu & cập nhật', 1, 'Quản trị'], ['dang-xuat', '⏻', 'Đăng xuất', 0]]]
];
const Khung = {
  _dem: {},
  // muc: mã màn hình; tran = true: trang không có thanh bên (đăng nhập, công khai, thư ký, đăng ký)
  dat(muc, tieuDe, tran) {
    document.title = (tieuDe ? tieuDe + ' – ' : '') + 'Quản lý giải đấu';
    document.body.classList.toggle('tran', !!tran);
    document.body.classList.remove('ben-mo');
    $('#ai').classList.toggle('an', !!tran || !Giai.phien());
    $('#dongBo').classList.toggle('an', !!tran && !/^(xem|tk)$/.test(muc));
    if (!tran) this.veMenu(muc);
    const m = [].concat(...MENU.map(x => x[1])).find(x => x[0] === muc);
    this.veBuoc(!tran && m && m[3] && Giai.dang() ? muc : '');
    $('#duong').innerHTML = m && m[4] ? '<span>' + h(m[4]) + ' / </span><b>' + h(m[2]) + '</b>' : '<b>' + h(tieuDe || '') + '</b>';
    $('#noi').onclick = null; $('#noi').onchange = null; $('#noi').oninput = null;
    window.scrollTo(0, 0);
  },
  veMenu(muc) {
    const g = Giai.dang();
    $('#menu').innerHTML = MENU.map(([nhom, ds]) => '<div class="nhom">' + nhom + '</div>' + ds.map(x => {
      if (x[0] === '*giai-mo') return Giai.laTT() || g ? '<button class="giai-mo" id="giaiMo" type="button"><small>Giải đang mở</small><b><span>' + h(g ? g.ten : 'Chưa chọn giải') + '</span><span>▾</span></b></button>' : '';
      if (x[0] === 'tao-giai' && !Giai.laTT()) return '';
      if (x[3] && !g) return '';
      const dem = this._dem[x[0]];
      return '<a class="muc' + (muc === x[0] ? ' dang' : '') + '" href="#/' + x[0] + '"><span class="bt">' + x[1] + '</span>' + h(x[2]) + (dem ? '<span class="dem">' + dem + '</span>' : '') + '</a>';
    }).join('')).join('');
    const gm = $('#giaiMo'); if (gm) gm.onclick = () => Dieu.toi('#/giai');
    $('#chanBen').textContent = 'Web ' + PHIEN_BAN_WEB + (Giai.laTT() ? ' · API trung tâm' : '');
  },
  // ---- Thanh tiến trình 9 bước (QuyTrinh.js) trên mọi trang của giải ----
  BUOC_NGAN: ['Thiết lập', 'Mở đăng ký', 'Duyệt đơn vị', 'Phân loại & cân', 'Bốc thăm', 'Lập lịch', 'Thi đấu', 'Tổng kết', 'Đóng giải'],
  _qt: null,
  datBuoc(o) { const g = Giai.dang(); if (!g || !o) return; this._qt = {g: g.g, bat: !!o.bat, buoc: o.buoc, deXuat: o.deXuat, luc: Date.now()}; this.veBuoc(this._mucBuoc); },
  async taiBuoc() {
    const g = Giai.dang(); if (!g || this._dangTaiBuoc) return; this._dangTaiBuoc = true;
    try { const r = await Api.qt('buocGiai', {nhe: true}); if (r && r.ok) this.datBuoc(r); } catch (e) {} finally { this._dangTaiBuoc = false; }
  },
  veBuoc(muc) {
    this._mucBuoc = muc;
    const v = $('#thanhBuoc'); if (!v) return;
    const g = Giai.dang(), q = this._qt;
    if (!muc || !g) { v.classList.add('an'); return; }
    if (!q || q.g !== g.g || Date.now() - q.luc > 120000) this.taiBuoc();
    v.classList.remove('an');
    if (!q || q.g !== g.g) { v.innerHTML = '<div class="buoc-cho"></div>'; return; } // giữ chỗ (cùng chiều cao) khi đang tải → trang không bị giật
    if (!q.bat) { v.innerHTML = '<a class="buoc-chua" href="#/tong-quan"><span>◔ Giải chưa áp dụng quy trình 9 bước – vào <b>Tổng quan giải</b> để áp dụng</span></a>'; return; }
    v.innerHTML = '<ol>' + this.BUOC_NGAN.map((t, i) => { const n = i + 1, lop = n < q.buoc ? 'xong' : n === q.buoc ? 'dang' : '';
      return '<li class="' + lop + '"' + (n === q.buoc ? ' aria-current="step"' : '') + '><a href="#/tong-quan" title="Bước ' + n + ' – ' + h(t) + '"><i>' + (n < q.buoc ? '✔' : n) + '</i><span>' + h(t) + '</span></a></li>'; }).join('') + '</ol>';
    const d = $('li.dang', v); if (d && v.scrollWidth > v.clientWidth) v.scrollLeft = d.offsetLeft - v.clientWidth / 2 + d.offsetWidth / 2;
  },
  datDem(muc, n) { this._dem[muc] = n || 0; const a = $('#menu a[href="#/' + muc + '"]'); if (a) { let s = $('.dem', a); if (!n && s) s.remove(); else if (n) { if (!s) { s = document.createElement('span'); s.className = 'dem'; a.appendChild(s); } s.textContent = n; } } },
  // Trạng thái đồng bộ: lần gần nhất API trả lời thành công
  dongBo() {
    const d = $('#dongBo'); if (!d) return;
    this._luc = new Date();
    d.className = 'dong-bo'; d.textContent = 'Đã đồng bộ Google Sheets · ' + this._luc.toLocaleTimeString('vi-VN', {hour: '2-digit', minute: '2-digit'});
  },
  mang() {
    const d = $('#dongBo'); if (!d) return;
    if (navigator.onLine === false) { d.className = 'dong-bo mat'; d.textContent = 'Mất mạng – đang xem dữ liệu lưu tạm'; }
    else if (this._luc) this.dongBo(); else { d.className = 'dong-bo dang'; d.textContent = 'Đang kết nối…'; }
  },
  async taiGiaoDien(ep) {
    const api = Giai.api(), g = Giai.dang(); if (!api) return;
    const khoa = 'giaoDien.' + api + '.' + ((g && g.g) || '');
    let gd = Luu.doc(khoa, null);
    if (gd) this.apGD(gd);
    if (!gd || ep) {
      try { const p = await Api.congKhai(api, 'ping', g && g.g ? {g: g.g} : {}); if (p.ok && p.giaoDien) { Luu.ghi(khoa, p.giaoDien); this.apGD(p.giaoDien); } } catch (e) {}
    }
  },
  datTen(ten) { $('#duong').innerHTML = '<b>' + h(ten || '') + '</b>'; document.title = (ten ? ten + ' – ' : '') + 'Quản lý giải đấu'; },
  apGD(gd) {
    apGiaoDien(gd);
    if (gd && gd.ten) $('#tenHT').textContent = String(gd.ten).toUpperCase();
    if (gd && gd.logo && /^https:\/\//.test(gd.logo)) { $('#logo').style.backgroundImage = 'url("' + gd.logo.replace(/["\\]/g, '') + '")'; $('#logo').textContent = ''; }
  }
};

// ---------------- Tuyến ----------------
const canDangNhap = (canGiai) => {
  if (!Giai.api()) { Dieu.toi('#/ket-noi'); return true; }
  if (!Giai.phien()) { Dieu.toi('#/dang-nhap'); return true; }
  if (canGiai !== false && !Giai.dang()) { Dieu.toi('#/giai'); return true; }
  return false;
};
Dieu.dk('/', () => {
  const ts = Dieu.thamSo();
  if (ts.get('api')) return Dieu.toi('#/xem?' + ts);
  Dieu.toi(!Giai.api() ? '#/ket-noi' : !Giai.phien() ? '#/dang-nhap' : Giai.dang() ? '#/tong-quan' : '#/giai');
});
[['ket-noi', () => MH.ketNoi()], ['dang-nhap', () => MH.dangNhap()], ['dang-xuat', () => MH.dangXuat()], ['giai', () => MH.dsGiai()], ['tao-giai', () => MH.taoGiai()],
 ['tong-quan', () => MH.tongQuan()], ['thong-tin', () => MH.thongTin()], ['noi-dung', () => MH.noiDung()], ['don-vi', () => MH.donVi()], ['danh-sach', () => MH.danhSach()], ['kiem-can', () => MH.kiemCan()],
 ['so-do', () => MH.soDo()], ['lich', () => MH.lich()], ['thu-ky', () => MH.thuKy()], ['in-an', () => MH.inAn()], ['thanh-tich', () => MH.thanhTich()],
 ['cong-khai', () => MH.congKhai()], ['tai-khoan', () => MH.taiKhoan()], ['giao-dien', () => MH.giaoDien()], ['sao-luu', () => MH.saoLuu()],
 ['xem', () => CK.xem()], ['dk', () => CK.dangKy()], ['dv', () => CK.donVi()], ['tk', () => CK.thuKy()]
].forEach(([d, f]) => Dieu.dk('/' + d, f));
// tên cũ (bản 1.0) → màn hình mới
[['vdv', 'danh-sach'], ['dang-ky', 'don-vi'], ['chuc-nang', 'sao-luu'], ['lich-su', 'sao-luu'], ['cai-dat', 'giao-dien']].forEach(([a, b]) => Dieu.dk('/' + a, () => Dieu.toi('#/' + b)));
Dieu.dk('/so-do/:tab', t => Dieu.toi('#/so-do?nd=' + encodeURIComponent(t)));
Dieu.dk('/bang/:tab', t => Dieu.toi('#/so-do?nd=' + encodeURIComponent(t)));

// ---------------- Khởi động ----------------
document.addEventListener('DOMContentLoaded', () => {
  $('#moBen').onclick = () => document.body.classList.toggle('ben-mo');
  nutHuongDan();
  $('#nenBen').onclick = () => document.body.classList.remove('ben-mo');
  document.addEventListener('click', e => {
    if (e.target.closest('[data-in]')) { e.preventDefault(); print(); return; }
    if (e.target.closest('#ben a')) document.body.classList.remove('ben-mo');
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.body.classList.remove('ben-mo'); });
  window.addEventListener('online', () => Khung.mang()); window.addEventListener('offline', () => Khung.mang()); Khung.mang();
  if (!/^#\/(xem|dk|dv|tk)/.test(location.hash)) Khung.taiGiaoDien();
  else {
    const api = chuanApi(Dieu.thamSo().get('api'));
    if (api) Api.congKhai(api, 'ping').then(p => { if (p.ok && p.giaoDien) Khung.apGD(p.giaoDien); }).catch(() => {});
  }
  Dieu.chay();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
});
