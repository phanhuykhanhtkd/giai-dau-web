/* Màn hình 1–2 + kết nối, đăng nhập, đăng xuất (17). Mọi thao tác ghi gọi API (Apps Script kiểm phiên + quyền + khóa ghi). */
'use strict';
const MH = {};
const noi = () => $('#noi');
const tieuDeTrang = (t, nut, phu) => '<div class="tieu-de-trang"><div style="flex:1;min-width:200px"><h1 style="margin:0">' + h(t) + '</h1>' + (phu ? '<div class="goi-y">' + phu + '</div>' : '') + '</div>' + (nut || '') + '</div>';
const choTai = () => { noi().innerHTML = '<div class="the goi-y">Đang tải…</div>'; };
const baoCu = o => o && o._cu ? '<div class="hang-cho khong-in">⚠️ Đang mất mạng – hiển thị dữ liệu lưu lúc ' + new Date(o._luc).toLocaleTimeString('vi-VN') + '. Không sửa được cho đến khi có mạng.</div>' : '';
const kiemOk = r => { if (!r || !r.ok) throw new Error((r && r.loi) || 'Không thực hiện được.'); return r; };
const maMay = () => { let d = Luu.doc('mayId', ''); if (!d) { d = 'm' + maNgauNhien().slice(0, 20); Luu.ghi('mayId', d); } return d; };
const tenMay = () => (navigator.userAgent.match(/\(([^)]+)\)/) || [, 'Trình duyệt'])[1].slice(0, 60);
const ngayVN = d => d ? String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear() : '';
const tuNgayInput = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const raNgayInput = v => { const m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : ''; };

// ================= KẾT NỐI LINK API =================
MH.ketNoi = function () {
  Khung.dat('ket-noi', 'Kết nối', true);
  noi().innerHTML = '<div class="the" style="max-width:560px;margin:6vh auto"><h1>🔗 Kết nối hệ thống</h1>' +
    '<p class="goi-y">Dán <b>link API trung tâm</b> (dự án Apps Script của file “Danh sách giải”), hoặc link Web app (/exec) của một file giải.</p>' +
    '<form id="f"><label class="o"><span>Link API (/exec)</span><input class="nhap" id="api" placeholder="https://script.google.com/macros/s/…/exec" value="' + h(Giai.api()) + '" required></label>' +
    '<button class="nut chinh" style="width:100%" id="kn">Kiểm tra & kết nối</button></form><p class="goi-y" id="kq"></p>' +
    '<details><summary class="goi-y">Lấy link ở đâu?</summary><p class="goi-y">Trong Apps Script: Triển khai → Quản lý các bản triển khai → sao chép “URL ứng dụng web” (kết thúc bằng <b>/exec</b>). Xem CAM-NANG.md, mục API trung tâm.</p></details></div>';
  $('#f').onsubmit = e => {
    e.preventDefault();
    dangChay($('#kn'), async () => {
      const api = chuanApi($('#api').value);
      if (!api) throw new Error('Link không đúng dạng link Web app của Google Apps Script (https://script.google.com/macros/s/…/exec).');
      const p = await Api.congKhai(api, 'ping', {g: ''});
      if (!p.ok) throw new Error(p.loi || 'Link không trả lời.');
      Giai.datKetNoi(api, !!p.trungTam);
      if (!p.trungTam) Giai.chon('', (p.giai || {}).ten || 'Giải đấu');
      Bao.tot(p.trungTam ? '✅ Đã kết nối API trung tâm.' : '✅ Đã kết nối: ' + ((p.giai || {}).ten || ''));
      Khung.taiGiaoDien(true);
      Dieu.toi(Giai.phien() ? '#/giai' : '#/dang-nhap');
    });
  };
};

// ================= ĐĂNG NHẬP (Google là chính, mật khẩu dự phòng – 1C) =================
MH.dangNhap = async function () {
  if (!Giai.api()) return Dieu.toi('#/ket-noi');
  Khung.dat('dang-nhap', 'Đăng nhập', true);
  noi().innerHTML = '<div class="the" style="max-width:440px;margin:6vh auto"><h1>🔐 Đăng nhập quản trị</h1><p class="goi-y" id="tenG">' + h((Giai.dang() || {}).ten || '') + '</p>' +
    '<div id="google" style="min-height:44px"></div><p class="goi-y" id="googleTT"></p>' +
    '<details id="duPhong"><summary style="cursor:pointer;font-weight:600;margin:8px 0">Đăng nhập bằng mật khẩu dự phòng</summary>' +
    '<form id="f"><label class="o"><span>Mật khẩu quản trị</span><input class="nhap" type="password" id="mk" autocomplete="current-password" required></label>' +
    '<button class="nut chinh" style="width:100%" id="dn">Đăng nhập</button></form></details><p class="goi-y" id="kq" role="alert"></p>' +
    '<p class="goi-y"><a href="#/ket-noi">Đổi link kết nối</a>' + (Giai.dang() ? ' · <a href="' + h(linkWeb('/xem')) + '">Xem trang công khai</a>' : '') + '</p></div>';
  const hoi = Api.congKhai(Giai.api(), 'ping', {g: ''}).then(p => { Giai.dongBoKieu(p); return p; }).catch(() => null);
  const xong = async r => {
    await hoi;
    if (!r.ok) { $('#kq').textContent = r.loi; $('#kq').style.color = 'var(--nhan)'; return; }
    Giai.datPhien(r.phien, r.email || '');
    if (r.giai && r.giai.ten && !Giai.laTT()) Giai.chon('', r.giai.ten);
    Dieu.toi(Giai.laTT() && !Giai.dang() ? '#/giai' : '#/tong-quan');
  };
  $('#f').onsubmit = e => {
    e.preventDefault();
    dangChay($('#dn'), async () => {
      const r = await Api.goi(Giai.api(), 'qtDangNhap', {matKhau: $('#mk').value, dev: maMay(), may: tenMay(), g: ''});
      $('#mk').value = ''; await xong(r);
    });
  };
  const p = await hoi;
  const id = p && p.googleClientId;
  if (!id) { $('#googleTT').textContent = 'Chưa cài đăng nhập Google – dùng mật khẩu dự phòng (cài ở Tài khoản BTC & thư ký).'; $('#duPhong').open = true; setTimeout(() => $('#mk').focus(), 50); return; }
  // Google Identity Services: nút "Đăng nhập bằng Google"; mã ID token gửi lên Apps Script kiểm (tokeninfo, aud, email ∈ QUAN_TRI)
  const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = () => {
    try {
      google.accounts.id.initialize({client_id: id, callback: res => dangChay(null, async () => xong(await Api.goi(Giai.api(), 'qtDangNhapGoogle', {maGoogle: res.credential, dev: maMay(), may: tenMay(), g: ''})))});
      google.accounts.id.renderButton($('#google'), {theme: 'outline', size: 'large', text: 'signin_with', locale: 'vi', width: 360});
    } catch (e) { $('#googleTT').textContent = 'Không tải được nút Google: ' + e.message; $('#duPhong').open = true; }
  };
  s.onerror = () => { $('#googleTT').textContent = 'Không tải được nút Google (mạng). Dùng mật khẩu dự phòng.'; $('#duPhong').open = true; };
  document.head.appendChild(s);
};
MH.dangXuat = async function () {
  if (!(await xacNhan('Đăng xuất?', 'Thoát khỏi phiên quản trị trên máy này.', 'Đăng xuất'))) return history.back();
  try { await Api.goi(Giai.api(), 'qtDangXuat', {phien: Giai.phien(), g: ''}); } catch (e) {}
  Giai.datPhien(''); try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) {}
  Dieu.toi('#/dang-nhap');
};

// ================= 1. DANH SÁCH GIẢI ĐẤU =================
MH.dsGiai = async function () {
  if (canDangNhap(false)) return;
  Khung.dat('giai', 'Danh sách giải đấu'); choTai();
  if (!Giai.laTT()) { // 1 file giải: chỉ có 1 giải
    const g = Giai.dang() || {ten: 'Giải đấu'};
    noi().innerHTML = tieuDeTrang('Danh sách giải đấu', '<a class="nut" href="#/ket-noi">🔗 Đổi kết nối</a>') +
      '<div class="luoi"><div class="the the-giai"><div class="dau-the"><div class="lg">🏆</div><div><h3>' + h(g.ten) + '</h3><span class="chip xanh">Đang kết nối</span></div></div>' +
      '<div class="nut-hang"><a class="nut chinh nho" href="#/tong-quan">Mở giải</a></div></div></div>' +
      '<div class="the goi-y">Đang dùng link của <b>một file giải</b>. Để quản lý nhiều giải (tạo, nhân bản, lưu trữ), kết nối bằng link API trung tâm – xem CAM-NANG.md.</div>';
    return;
  }
  const d = kiemOk(await Api.tt('dsGiai', {}, {docDem: true}));
  const nam = [...new Set(d.ds.map(x => x.nam).filter(Boolean))].sort().reverse(), mon = [...new Set(d.ds.map(x => x.mon).filter(Boolean))].sort();
  const loc = Luu.doc('locGiai', {nam: '', mon: '', tt: '', tim: ''});
  noi().innerHTML = baoCu(d) + tieuDeTrang('Danh sách giải đấu', '<button class="nut" id="themCo">⤓ Thêm giải có sẵn</button><a class="nut chinh" href="#/tao-giai">＋ Tạo giải mới</a>', d.ds.length + ' giải') +
    '<div class="thanh-cong-cu"><input class="nhap" id="tim" placeholder="🔍 Tìm tên giải…" style="max-width:320px" value="' + h(loc.tim) + '">' +
    '<select class="nhap" id="lNam" style="width:auto"><option value="">Mọi năm</option>' + nam.map(x => '<option' + (loc.nam === x ? ' selected' : '') + '>' + h(x) + '</option>').join('') + '</select>' +
    '<select class="nhap" id="lMon" style="width:auto"><option value="">Mọi môn</option>' + mon.map(x => '<option' + (loc.mon === x ? ' selected' : '') + '>' + h(x) + '</option>').join('') + '</select>' +
    '<select class="nhap" id="lTT" style="width:auto">' + [['', 'Mọi trạng thái (trừ thùng rác)'], ['Đang diễn ra'], ['Đang chuẩn bị'], ['Đã xong'], ['Lưu trữ'], ['Thùng rác']].map(([v, t]) => '<option value="' + v + '"' + (loc.tt === v ? ' selected' : '') + '>' + (t || v) + '</option>').join('') + '</select></div>' +
    '<div class="luoi" id="dsThe" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))"></div>';
  const mauTT = {'Đang diễn ra': 'vang', 'Đang chuẩn bị': 'lam', 'Đã xong': 'xanh', 'Lưu trữ': 'nau', 'Thùng rác': 'do'};
  const ve = () => {
    const o = {tim: $('#tim').value, nam: $('#lNam').value, mon: $('#lMon').value, tt: $('#lTT').value}; Luu.ghi('locGiai', o);
    const t = khongDau(o.tim), dang = Giai.dang();
    const ds = d.ds.filter(x => (!t || khongDau(x.ten).includes(t)) && (!o.nam || x.nam === o.nam) && (!o.mon || x.mon === o.mon) && (o.tt ? x.trangThai === o.tt : x.trangThai !== 'Thùng rác'));
    $('#dsThe').innerHTML = ds.length ? ds.map(x => {
      const k = x.tk || {}, rac = x.trangThai === 'Thùng rác', pt = k.tong ? Math.round(100 * k.xong / k.tong) : 0;
      return '<div class="the the-giai" data-g="' + h(x.g) + '"><div class="dau-the"><div class="lg">' + h((x.ten || '?').replace(/^Giải\s+/i, '').charAt(0).toUpperCase()) + '</div><div style="flex:1;min-width:0">' +
        '<h3>' + h(x.ten) + '</h3><div class="hang" style="gap:4px;margin-top:4px"><span class="chip ' + (mauTT[x.trangThai] || '') + '">' + h(x.trangThai) + '</span>' + (x.mon ? '<span class="chip">' + h(x.mon) + '</span>' : '') +
        (x.nam ? '<span class="chip nau">' + h(x.nam) + '</span>' : '') + (d.mau === x.g ? '<span class="chip lam">File mẫu</span>' : '') + (dang && dang.g === x.g ? '<span class="chip xanh">Đang mở</span>' : '') + '</div></div></div>' +
        (x.trangThai === 'Đang diễn ra' ? '<div><div class="goi-y">Tiến độ: <b>' + k.xong + '/' + k.tong + '</b> trận</div><div class="tien-do"><i style="width:' + pt + '%"></i></div></div>' : '') +
        (k.soVdv ? '<div class="so-lieu"><span><b>' + k.soVdv + '</b> VĐV</span><span><b>' + (k.soDv || 0) + '</b> đơn vị</span><span><b>' + (k.soNd || 0) + '</b> nội dung</span>' + (k.hc ? '<span><b>' + k.hc + '</b> huy chương</span>' : '') + '</div>' : '<div class="goi-y">Chưa có số liệu – mở giải để cập nhật.</div>') +
        '<div class="goi-y">Tạo ' + h(x.ngayTao || '') + (x.capNhat ? ' · cập nhật ' + h(x.capNhat) : '') + '</div>' +
        '<div class="nut-hang">' + (rac ? '<button class="nut nho chinh" data-v="khoiPhuc">↶ Khôi phục</button>' :
          '<button class="nut nho chinh" data-v="mo">Mở giải</button>' + (x.url ? '<a class="nut nho" target="_blank" rel="noopener" href="' + h(x.url) + '">File Sheets ↗</a>' : '') +
          '<button class="nut nho" data-v="nhanBan">Nhân bản</button><button class="nut nho" data-v="luuTru">' + (x.luuTru === 'Lưu trữ' ? 'Bỏ lưu trữ' : 'Lưu trữ') + '</button>' +
          '<button class="nut nho" data-v="mau" title="Giải mới sẽ sao chép từ file này">Làm file mẫu</button><button class="nut nho vien-nguy" data-v="xoa">Xóa</button>') + '</div></div>';
    }).join('') : '<div class="the goi-y">Không có giải phù hợp.' + (d.ds.length ? '' : ' Bấm “Thêm giải có sẵn” để đưa file giải đang dùng vào danh sách, hoặc “Tạo giải mới”.') + '</div>';
  };
  ['tim', 'lNam', 'lMon', 'lTT'].forEach(i => $('#' + i).addEventListener('input', ve)); ve();
  $('#themCo').onclick = e => dangChay(e.target, async () => {
    const x = await hopThoai({tieuDe: 'Thêm giải có sẵn', noiDung: 'Dán link file Google Sheets của giải (file đã chạy menu 🌐 WEB APP → “Chuẩn bị file cho API trung tâm”).', nhap: '', goiY: 'https://docs.google.com/spreadsheets/d/…',
      nut: [{chu: 'Hủy', gt: null}, {chu: 'Thêm', gt: 'OK', kieu: 'chinh'}]});
    if (!x || x.nut !== 'OK') return;
    kiemOk(await Api.tt('themGiaiCo', {link: x.chu.trim()})); Bao.tot('Đã thêm vào danh sách.'); MH.dsGiai();
  });
  $('#dsThe').onclick = e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    const x = d.ds.find(z => z.g === b.closest('[data-g]').dataset.g), v = b.dataset.v;
    dangChay(b, async () => {
      if (v === 'mo') { Giai.chon(x.g, x.ten); Khung.taiGiaoDien(true); return Dieu.toi('#/tong-quan'); }
      if (v === 'nhanBan') {
        const t = await hopThoai({tieuDe: 'Nhân bản giải', noiDung: 'Sao chép cấu trúc, nội dung, cài đặt của “' + x.ten + '” sang giải mới (không chép VĐV, kết quả). PIN thư ký và link sân được tạo mới.', nhap: x.ten.replace(/\d{4}/, y => Number(y) + 1),
          nut: [{chu: 'Hủy', gt: null}, {chu: 'Nhân bản', gt: 'OK', kieu: 'chinh'}]});
        if (!t || t.nut !== 'OK') return;
        const r = kiemOk(await Api.tt('nhanBanGiai', {g: x.g, ten: t.chu.trim()}, {cho: 300000})); Bao.tot('Đã tạo giải mới.'); Giai.chon(r.g, t.chu.trim()); return Dieu.toi('#/thong-tin');
      }
      if (v === 'luuTru') { kiemOk(await Api.tt('doiTrangThaiGiai', {g: x.g, trangThai: x.luuTru === 'Lưu trữ' ? 'Hoạt động' : 'Lưu trữ'})); return MH.dsGiai(); }
      if (v === 'mau') { kiemOk(await Api.tt('datFileMau', {g: x.g})); Bao.tot('Giải mới sẽ sao chép từ “' + x.ten + '”.'); return MH.dsGiai(); }
      if (v === 'khoiPhuc') { kiemOk(await Api.tt('khoiPhucGiai', {g: x.g})); Bao.tot('Đã khôi phục.'); return MH.dsGiai(); }
      if (v === 'xoa') {
        const t = await hopThoai({tieuDe: 'Xóa giải?', noiDung: 'File sẽ vào Thùng rác Google Drive (lấy lại được trong 30 ngày bằng nút Khôi phục).\nGõ đúng tên giải để xác nhận:\n' + x.ten, nhap: '',
          nut: [{chu: 'Hủy', gt: null}, {chu: 'Xóa', gt: 'OK', kieu: 'nguy'}]});
        if (!t || t.nut !== 'OK') return;
        kiemOk(await Api.tt('xoaGiai', {g: x.g, xacNhan: t.chu}));
        if ((Giai.dang() || {}).g === x.g) Giai.boChon();
        Bao.tot('Đã chuyển vào thùng rác.'); MH.dsGiai();
      }
    });
  };
};

// ================= 2. TẠO GIẢI MỚI =================
// Bộ nội dung chuẩn theo môn (7A). theThuc: KO = loại trực tiếp, VT = vòng tròn, LTT = bảng + loại trực tiếp
const BO_CHUAN = (() => {
  const can = (gt, ds) => ds.map((x, i) => ({nd: gt + ' ' + x + 'kg', gt, cnTu: i ? ds[i - 1] + 0.01 : null, cnDen: x, theThuc: 'KO'}));
  return {
    'Vovinam': [...can('Nam', [45, 48, 51, 54, 57, 60, 64, 68]), ...can('Nữ', [42, 45, 48, 51, 54, 57]), {nd: 'Quyền nam', gt: 'Nam', theThuc: 'CD', soGK: 5}, {nd: 'Quyền nữ', gt: 'Nữ', theThuc: 'CD', soGK: 5}],
    'Taekwondo': [...can('Nam', [54, 58, 63, 68, 74, 80]), ...can('Nữ', [46, 49, 53, 57, 62]), {nd: 'Quyền cá nhân nam', gt: 'Nam', theThuc: 'CD', soGK: 5}, {nd: 'Quyền cá nhân nữ', gt: 'Nữ', theThuc: 'CD', soGK: 5}],
    'Karate': [...can('Nam Kumite', [55, 60, 67, 75]), ...can('Nữ Kumite', [50, 55, 61]), {nd: 'Kata nam', gt: 'Nam', theThuc: 'CD', soGK: 5}, {nd: 'Kata nữ', gt: 'Nữ', theThuc: 'CD', soGK: 5}],
    'Võ cổ truyền': [...can('Nam', [48, 52, 56, 60, 65]), ...can('Nữ', [45, 48, 52, 56])],
    'Cầu lông': ['Đơn nam', 'Đơn nữ', 'Đôi nam', 'Đôi nữ', 'Đôi nam nữ'].map(nd => ({nd, gt: /nam nữ/.test(nd) ? '' : /nữ/.test(nd) ? 'Nữ' : 'Nam', theThuc: 'KO', mon: 'Cầu lông'})),
    'Bóng bàn': ['Đơn nam', 'Đơn nữ', 'Đôi nam', 'Đôi nữ', 'Đôi nam nữ', 'Đồng đội nam'].map(nd => ({nd, gt: /nam nữ/.test(nd) ? '' : /nữ/.test(nd) ? 'Nữ' : 'Nam', theThuc: /Đồng đội/.test(nd) ? 'LTT' : 'KO', soBang: /Đồng đội/.test(nd) ? 2 : 0, mon: 'Bóng bàn'})),
    'Pickleball': ['Đơn nam', 'Đơn nữ', 'Đôi nam', 'Đôi nữ', 'Đôi nam nữ'].map(nd => ({nd, gt: /nam nữ/.test(nd) ? '' : /nữ/.test(nd) ? 'Nữ' : 'Nam', theThuc: 'KO'})),
    'Cờ vua': ['Cờ nhanh nam', 'Cờ nhanh nữ', 'Cờ chớp nam', 'Cờ chớp nữ'].map(nd => ({nd, gt: /nữ/.test(nd) ? 'Nữ' : 'Nam', theThuc: 'VT'})),
    'Bóng đá': [{nd: 'Bóng đá nam', gt: 'Nam', theThuc: 'LTT', soBang: 2, mon: 'Bóng đá'}],
    'Futsal': [{nd: 'Futsal nam', gt: 'Nam', theThuc: 'LTT', soBang: 2, mon: 'Futsal'}],
    'Bóng chuyền': [{nd: 'Bóng chuyền nam', gt: 'Nam', theThuc: 'LTT', soBang: 2, mon: 'Bóng chuyền'}, {nd: 'Bóng chuyền nữ', gt: 'Nữ', theThuc: 'VT', mon: 'Bóng chuyền'}],
    'Kéo co': [{nd: 'Kéo co nam', gt: 'Nam', theThuc: 'KO'}, {nd: 'Kéo co nữ', gt: 'Nữ', theThuc: 'KO'}, {nd: 'Kéo co hỗn hợp', gt: '', theThuc: 'KO'}]
  };
})();
const THE_THUC = {KO: 'Loại trực tiếp', VT: 'Vòng tròn', LTT: 'Vòng bảng + loại trực tiếp', CD: 'Chấm điểm (quyền)'};
const MAU_THO = {chinh: '#8B5A2B', phu: '#D4A017', cam: '#C8702A', nhan: '#B22222', nen: '#FBF6EC'};

MH.taoGiai = async function () {
  if (canDangNhap(false)) return;
  Khung.dat('tao-giai', 'Tạo giải mới');
  if (!Giai.laTT()) { noi().innerHTML = tieuDeTrang('Tạo giải mới') + '<div class="the">Tạo giải mới cần kết nối bằng <b>link API trung tâm</b> (quyết định 2A). Đang dùng link của một file giải. <a href="#/ket-noi">Đổi kết nối</a></div>'; return; }
  choTai();
  const ds = (await Api.tt('dsGiai', {}, {docDem: true})).ds || [];
  const homNay = new Date();
  noi().innerHTML = tieuDeTrang('Tạo giải mới', '', 'Bấm Tạo: hệ thống sao chép file mẫu (giữ khuôn sơ đồ) thành file Sheets mới trong thư mục Drive “Giải đấu/<năm>”, điền thông tin, sinh link đăng ký và PIN thư ký. “Lấy thông tin từ giải cũ” chỉ chép cấu hình (nội dung, đơn vị, màu), không chép VĐV / kết quả.') +
    '<div class="the"><div class="hang"><h2 class="gian" style="margin:0">Thông tin giải</h2><select class="nhap" id="tuGiai" style="width:auto;max-width:100%"><option value="">— Lấy thông tin từ giải cũ —</option>' +
      ds.filter(x => x.trangThai !== 'Thùng rác').map(x => '<option value="' + h(x.g) + '">' + h(x.ten) + '</option>').join('') + '</select></div>' +
    '<div class="luoi-form" style="margin-top:12px">' +
      '<label class="o" style="grid-column:1/-1"><span>Tên giải *</span><input class="nhap" id="ten" placeholder="Giải Vovinam các CLB mở rộng năm ' + homNay.getFullYear() + '"></label>' +
      '<label class="o"><span>Ngày bắt đầu *</span><input class="nhap" type="date" id="bd"></label><label class="o"><span>Ngày kết thúc</span><input class="nhap" type="date" id="kt"></label>' +
      '<label class="o"><span>Hạn đăng ký</span><input class="nhap" type="datetime-local" id="han"></label>' +
      '<label class="o"><span>Địa điểm</span><input class="nhap" id="dd"></label><label class="o"><span>Đơn vị tổ chức</span><input class="nhap" id="dvtc"></label>' +
      '<label class="o"><span>Môn</span><input class="nhap" id="mon" list="dsMon"><datalist id="dsMon">' + Object.keys(BO_CHUAN).map(m => '<option>' + h(m) + '</option>').join('') + '</datalist></label>' +
      '<label class="o"><span>Số sân</span><input class="nhap" type="number" min="1" max="30" id="soSan" value="2"></label>' +
      '<label class="o"><span>Logo (link ảnh https)</span><input class="nhap" id="lgGiai" placeholder="https://…"></label>' +
      '<div class="o"><span class="goi-y" style="font-weight:600">Xếp hạng</span><label class="o-chon"><input type="checkbox" id="h3"> Có tranh hạng 3 (bỏ chọn = đồng hạng Ba)</label></div></div>' +
    '<h3>Màu giao diện</h3><div class="hang">' + Object.keys(MAU_THO).map(k => '<label class="o-chon"><input type="color" id="m_' + k + '" value="' + MAU_THO[k] + '" style="width:44px;height:36px;border:0;background:none">' + ({chinh: 'Chính', phu: 'Phụ', cam: 'Cam', nhan: 'Nhấn', nen: 'Nền'})[k] + '</label>').join('') +
      '<button class="nut nho" id="mauTho" type="button">Mặc định mệnh Thổ</button></div></div>' +
    '<div class="the"><div class="hang"><h2 class="gian" style="margin:0">Bộ nội dung</h2><select class="nhap" id="bo" style="width:auto"><option value="">— Chọn bộ chuẩn theo môn —</option>' +
      Object.keys(BO_CHUAN).map(m => '<option>' + h(m) + '</option>').join('') + '</select><button class="nut nho" id="themDong" type="button">＋ Thêm dòng</button></div>' +
    '<p class="goi-y">Sửa, xóa từng dòng trước khi tạo. Sau này chỉnh tiếp ở màn hình Nội dung thi đấu.</p><div id="bangND"></div></div>' +
    '<div class="hang" style="justify-content:flex-end"><a class="nut" href="#/giai">Hủy</a><button class="nut chinh" id="tao">✓ Tạo giải</button></div>';
  let nd = [];
  const veND = () => {
    $('#bangND').innerHTML = nd.length ? '<div class="bang-cuon"><table class="ds"><thead><tr><th>Nội dung</th><th>Giới tính</th><th>Cân từ</th><th>Cân đến</th><th>Thể thức</th><th></th></tr></thead><tbody>' +
      nd.map((x, i) => '<tr data-i="' + i + '"><td><input class="nhap" data-k="nd" value="' + h(x.nd) + '"></td><td><select class="nhap" data-k="gt">' + ['', 'Nam', 'Nữ'].map(g => '<option' + (x.gt === g ? ' selected' : '') + '>' + g + '</option>').join('') + '</select></td>' +
        '<td><input class="nhap" data-k="cnTu" inputmode="decimal" style="width:80px" value="' + h(x.cnTu == null ? '' : x.cnTu) + '"></td><td><input class="nhap" data-k="cnDen" inputmode="decimal" style="width:80px" value="' + h(x.cnDen == null ? '' : x.cnDen) + '"></td>' +
        '<td><select class="nhap" data-k="theThuc">' + Object.keys(THE_THUC).map(k => '<option value="' + k + '"' + (x.theThuc === k ? ' selected' : '') + '>' + THE_THUC[k] + '</option>').join('') + '</select></td>' +
        '<td><button class="nut nho vien-nguy" data-xoa="' + i + '" type="button" aria-label="Xóa dòng">✕</button></td></tr>').join('') + '</tbody></table></div>' : '<p class="goi-y">Chưa có nội dung (có thể thêm sau).</p>';
  };
  veND();
  $('#bangND').oninput = e => { const tr = e.target.closest('tr[data-i]'); if (tr && e.target.dataset.k) nd[tr.dataset.i][e.target.dataset.k] = e.target.value; };
  $('#bangND').onclick = e => { const b = e.target.closest('[data-xoa]'); if (b) { nd.splice(Number(b.dataset.xoa), 1); veND(); } };
  $('#bo').onchange = () => { const b = BO_CHUAN[$('#bo').value]; if (!b) return; nd = b.map(x => Object.assign({}, x)); if (!$('#mon').value) $('#mon').value = $('#bo').value; veND(); };
  $('#themDong').onclick = () => { nd.push({nd: '', gt: '', theThuc: 'KO'}); veND(); };
  $('#mauTho').onclick = () => Object.keys(MAU_THO).forEach(k => { $('#m_' + k).value = MAU_THO[k]; });
  $('#tuGiai').onchange = () => dangChay($('#tuGiai'), async () => {
    const g = $('#tuGiai').value; if (!g) return;
    const r = kiemOk(await Api.tt('thongTinGiaiCu', {g}));
    $('#ten').value = (r.tt.ten || '').replace(/\b(20\d{2})\b/, y => Number(y) + 1); $('#dd').value = r.tt.diaDiem || ''; $('#dvtc').value = r.tt.donViToChuc || '';
    $('#lgGiai').value = r.tt.logo || ''; $('#mon').value = r.mon || ''; $('#soSan').value = r.soSan || 1; $('#h3').checked = r.hang3 === 'Có';
    Object.keys(MAU_THO).forEach(k => { if (/^#[0-9a-f]{6}$/i.test((r.mau || {})[k] || '')) $('#m_' + k).value = r.mau[k]; });
    nd = (r.noiDung || []).map(x => ({nd: x.nd, gt: x.gt || '', cnTu: x.cnTu, cnDen: x.cnDen, nsTu: x.nsTu, nsDen: x.nsDen, theThuc: 'KO'}));
    veND(); Bao.tot('Đã lấy thông tin từ “' + r.tt.ten + '”. Kiểm tra lại tên, ngày.');
  });
  $('#tao').onclick = e => dangChay(e.target, async () => {
    const ten = $('#ten').value.trim(), bd = tuNgayInput($('#bd').value), kt = tuNgayInput($('#kt').value) || bd;
    if (!ten) throw new Error('Nhập tên giải.'); if (!bd) throw new Error('Chọn ngày bắt đầu.');
    const hv = $('#han').value, han = hv ? tuNgayInput(hv.slice(0, 10)) + ' ' + hv.slice(11, 16) : '';
    const mau = {}; Object.keys(MAU_THO).forEach(k => { mau[k] = $('#m_' + k).value; });
    const dsND = nd.filter(x => String(x.nd || '').trim()).map(x => ({nd: x.nd.trim(), gt: x.gt, cnTu: x.cnTu, cnDen: x.cnDen, nsTu: x.nsTu, nsDen: x.nsDen, theThuc: x.theThuc, soBang: x.soBang, mon: x.mon, soGK: x.soGK}));
    const r = kiemOk(await Api.tt('taoGiai', {ten, ngayBd: bd, ngayKt: kt, hanDK: han, diaDiem: $('#dd').value.trim(), donViToChuc: $('#dvtc').value.trim(), mon: $('#mon').value.trim(),
      soSan: Number($('#soSan').value) || 1, hang3: $('#h3').checked, logo: $('#lgGiai').value.trim(), mau, noiDung: dsND, tuGiai: $('#tuGiai').value}, {cho: 300000}));
    Giai.chon(r.g, ten); Khung.taiGiaoDien(true);
    await hopThoai({tieuDe: '✅ Đã tạo giải', html: '<p>Đã tạo file Sheets, link đăng ký và PIN thư ký cho <b>' + h(ten) + '</b>' + (r.giay != null ? ' (' + r.giay + ' giây)' : '') + '.</p>' +
      (/^https:\/\/docs\.google\.com\//.test(r.url || '') ? '<p><a target="_blank" rel="noopener" href="' + h(r.url) + '">Mở file Sheets ↗</a> · nằm trong thư mục Drive “Giải đấu/' + h((bd.match(/\d{4}$/) || [''])[0]) + '”</p>' : '') + '<p class="goi-y">Bước tiếp: kiểm tra Thông tin & điều lệ, gửi link đăng ký cho các đơn vị (màn hình Đơn vị & duyệt).</p>'});
    Dieu.toi('#/tong-quan');
  });
};
