/* Màn hình 10–16: Thư ký sân, Biên bản & in ấn, Thành tích, Xem trang công khai, Tài khoản BTC & thư ký, Cài đặt giao diện, Sao lưu & cập nhật. */
'use strict';

// ================= 10. THƯ KÝ SÂN =================
MH.thuKy = async function () {
  if (canDangNhap()) return;
  Khung.dat('thu-ky', 'Thư ký sân'); choTai();
  const d = kiemOk(await Api.qt('thuKy'));
  const lop = {'Trực tuyến': 'xanh', 'Chờ mạng': 'vang', 'Mất liên lạc': 'do'};
  noi().innerHTML = tieuDeTrang('Thư ký sân', '<button class="nut" id="lamMoi">⟳ Làm mới</button><button class="nut" id="themSan">＋ Thêm sân</button><button class="nut" id="thietLap">⚙ Thiết lập</button><button class="nut nguy" id="thuHoi">⛔ Thu hồi tất cả PIN</button>',
      'Mỗi sân có link + PIN riêng. Gửi link qua Zalo, PIN báo riêng. Thư ký mất mạng vẫn nhập, có mạng lại tự gửi.') +
    (d.ds.length ? '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(310px,1fr))">' + d.ds.map(s => {
      const lk = s.k ? linkWeb('/tk', {san: s.san, k: s.k}) : '', t = s.trucTuyen || {};
      return '<div class="the" data-san="' + h(s.san) + '"><div class="hang"><h2 class="gian" style="margin:0">' + h(s.san) + '</h2>' + (s.khoa ? '<span class="chip do">Đang khóa</span>' : '<span class="chip ' + (lop[t.tt] || '') + '">' + h(t.tt || 'Chưa vào') + '</span>') + '</div>' +
        '<p style="margin:6px 0">' + h(s.ten || 'Chưa ghi tên thư ký') + ' · mở ' + s.soMo + ' trận · ' + (s.quyen ? 'được xóa trận sau' : 'không xóa trận sau') + '</p>' +
        '<p class="goi-y" style="margin:0">' + (s.thietBi ? 'Thiết bị: ' + h(s.thietBi) : 'Chưa có thiết bị') + (s.soLan ? ' · đã nhập ' + s.soLan + ' lần' : '') + (t.luc ? ' · tín hiệu ' + new Date(t.luc).toLocaleTimeString('vi-VN') : '') + (t.hangCho ? ' · <b>' + t.hangCho + ' kết quả chờ gửi</b>' : '') + '</p>' +
        '<div class="hang" style="margin:8px 0"><span>PIN:</span> <b class="pin" data-pin="' + h(s.pin) + '">' + (s.pin ? '••••••' : '<span class="chip do">Đã thu hồi</span>') + '</b>' + (s.pin ? '<button class="nut nho" data-v="hien">Hiện</button>' : '') +
          '<span class="goi-y">Hạn: <b' + (s.hetHan ? ' style="color:var(--nhan)"' : '') + '>' + h(s.han || 'không hạn') + (s.hetHan ? ' (hết hạn)' : '') + '</b></span></div>' +
        (lk ? '<div style="text-align:center;margin:8px 0" class="qr">' + qrSvg(lk, 150) + '</div><div class="hang"><button class="nut nho chinh" data-chep="' + h(lk) + '">📋 Chép link</button><a class="nut nho" target="_blank" rel="noopener" href="' + h(lk) + '">Mở ↗</a></div>' : '<p class="hang-cho">Chưa có link – bấm “Link mới”.</p>') +
        '<div class="hang" style="margin-top:8px"><button class="nut nho" data-v="doiPin">Đổi PIN</button><button class="nut nho" data-v="han">Hạn PIN</button><button class="nut nho" data-v="khoa">' + (s.khoa ? 'Mở sân' : 'Khóa sân') + '</button>' +
          '<button class="nut nho" data-v="goThietBi">Gỡ thiết bị</button><button class="nut nho" data-v="linkMoi">Link mới</button><button class="nut nho" data-v="luu">Sửa</button></div></div>';
    }).join('') + '</div>' : '<div class="the">Chưa thiết lập thư ký. Bấm “Thiết lập” (cần có lịch trước) hoặc “Thêm sân”.</div>') +
    '<div class="the goi-y">Sửa hoặc hủy kết quả thư ký đã nhập: mở <a href="#/so-do">Sơ đồ thi đấu</a> và bấm vào trận. Mọi lần sửa đều ghi nhật ký (xem ở <a href="#/sao-luu">Sao lưu & cập nhật</a>). PIN chỉ dùng được trong những ngày thi đấu' + (d.ngayDau ? ' (từ ' + h(d.ngayDau) + ')' : '') + ', tự hết hạn sau ngày cuối giải' + (d.ngayCuoi ? ' (' + h(d.ngayCuoi) + ')' : '') + '.' +
    '<label class="hang" style="margin-top:8px;color:var(--chu)"><input type="checkbox" id="thuTruoc"' + (d.thuTruoc ? ' checked' : '') + '> Cho thư ký đăng nhập trước ngày thi đấu (để tập dượt) – nhớ tắt sau khi tập</label></div>';
  $('#thuTruoc').onchange = e => dangChay(null, async () => { kiemOk(await Api.qt('luuCaiDat', {caiDat: {TK_THU_TRUOC: e.target.checked ? 'Có' : 'Không'}})); Bao.tot(e.target.checked ? 'Thư ký đăng nhập được ngay để tập dượt.' : 'PIN chỉ dùng trong những ngày thi đấu.'); });
  const sua = (san, du, tb) => dangChay(null, async () => { kiemOk(await Api.qt('tkSua', Object.assign({san, viec: du.viec}, du))); Bao.tot(tb || 'Đã lưu.'); MH.thuKy(); });
  noi().onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.chep) return chep(b.dataset.chep);
    const the = b.closest('[data-san]'); if (!the || !b.dataset.v) return;
    const san = the.dataset.san, s = d.ds.find(x => x.san === san), v = b.dataset.v;
    if (v === 'hien') { const p = $('.pin', the); p.textContent = p.textContent.includes('•') ? p.dataset.pin : '••••••'; return; }
    dangChay(b, async () => {
      if (v === 'doiPin' && await xacNhan('Đổi PIN ' + san + '?', 'Thư ký đang đăng nhập sẽ phải nhập PIN mới.', 'Đổi PIN')) sua(san, {viec: 'doiPin'}, 'Đã đổi PIN.');
      if (v === 'khoa') sua(san, {viec: 'khoa', khoa: !s.khoa}, s.khoa ? 'Đã mở sân.' : 'Đã khóa sân.');
      if (v === 'goThietBi' && await xacNhan('Gỡ thiết bị?', 'Cho phép thư ký đăng nhập trên máy khác.', 'Gỡ')) sua(san, {viec: 'goThietBi'});
      if (v === 'linkMoi' && await xacNhan('Tạo link mới cho ' + san + '?', 'Link cũ không dùng được nữa.', 'Tạo link', true)) sua(san, {viec: 'linkMoi'}, 'Đã tạo link mới.');
      if (v === 'han') {
        const t = await hopThoai({tieuDe: 'Hạn PIN – ' + san, noiDung: 'PIN dùng được đến hết ngày (dd/MM/yyyy). Để trống = không hạn.', nhap: s.han || d.ngayCuoi || '', nut: [{chu: 'Hủy', gt: null}, {chu: 'Lưu', gt: 'OK', kieu: 'chinh'}]});
        if (t && t.nut === 'OK') sua(san, {viec: 'han', han: t.chu.trim()});
      }
      if (v === 'luu') {
        let n;
        const t = await hopThoai({tieuDe: 'Sửa ' + san, html: '<label class="o"><span>Tên thư ký</span><input class="nhap" id="tTen" value="' + h(s.ten) + '"></label>' +
          '<label class="o"><span>Số trận mở trước</span><input class="nhap" id="tSoMo" inputmode="numeric" value="' + h(s.soMo) + '"></label>' +
          '<label class="o-chon"><input type="checkbox" id="tQuyen"' + (s.quyen ? ' checked' : '') + '> Được xóa kết quả trận sau khi sửa trận trước</label>' +
          '<label class="o-chon"><input type="checkbox" id="tMot"' + (s.motMay ? ' checked' : '') + '> Chỉ 1 thiết bị</label>', nut: [{chu: 'Hủy', gt: null}, {chu: 'Lưu', gt: 'OK', kieu: 'chinh'}], khiMo: m => { n = m; }});
        if (t === 'OK') sua(san, {viec: 'luu', ten: $('#tTen', n).value, soMo: $('#tSoMo', n).value, quyen: $('#tQuyen', n).checked, motMay: $('#tMot', n).checked});
      }
    });
  };
  $('#lamMoi').onclick = () => MH.thuKy();
  $('#thietLap').onclick = e => dangChay(e.target, async () => { if (await chayChucNang('thietLapThuKySan', {tieuDe: 'Thiết lập thư ký sân'})) MH.thuKy(); });
  $('#themSan').onclick = e => dangChay(e.target, async () => {
    const t = await hopThoai({tieuDe: 'Thêm sân', noiDung: 'Tổng số sân cần có (sân đã có giữ nguyên):', nhap: String(d.ds.length + 1), nut: [{chu: 'Hủy', gt: null}, {chu: 'Thêm', gt: 'OK', kieu: 'chinh'}]});
    if (!t || t.nut !== 'OK') return;
    kiemOk(await Api.qt('tkThemSan', {soSan: Number(t.chu)})); Bao.tot('Đã thêm sân.'); MH.thuKy();
  });
  $('#thuHoi').onclick = e => dangChay(e.target, async () => {
    if (!(await xacNhan('Thu hồi tất cả PIN?', 'Dùng khi kết thúc giải: xóa PIN, đổi link mọi sân, đăng xuất mọi thiết bị thư ký. Muốn dùng lại phải bấm Đổi PIN + gửi link mới.', 'Thu hồi tất cả', true))) return;
    kiemOk(await Api.qt('tkSua', {tatCa: true, viec: 'thuHoi'})); Bao.tot('Đã thu hồi tất cả PIN.'); MH.thuKy();
  });
};

// ================= 11. BIÊN BẢN & IN ẤN =================
MH.inAn = async function () {
  if (canDangNhap()) return;
  Khung.dat('in-an', 'Biên bản & in ấn');
  const muc = [
    ['bienBan', '📝 Biên bản trận (NĐ 30)', 'Mỗi trận 1 trang A4, gộp 1 file PDF. Nhập mã trận: S1-T3 · S1-T1-10 · S2 (cả sân) · 1-4; bỏ trống = tất cả.', 'Mã trận (bỏ trống = tất cả)'],
    ['gcn', '🎖 Giấy chứng nhận', 'In hàng loạt giấy chứng nhận cho VĐV đạt huy chương. Nhập tên nội dung (cách nhau dấu phẩy); bỏ trống = tất cả.', 'Tên nội dung (bỏ trống = tất cả)'],
    ['tongSap', '🏅 Bảng tổng sắp (PDF)', 'Bảng kết quả, huy chương toàn đoàn – xuất PDF qua Google Sheets.', '']];
  noi().innerHTML = tieuDeTrang('Biên bản & in ấn', '', 'Biên bản và giấy chứng nhận xuất PDF qua Google Sheets (đúng mẫu); sơ đồ, danh sách cân, lịch, bảng huy chương in thẳng từ trình duyệt.') +
    '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">' + muc.map(([k, t, mo, o]) => '<div class="the"><h2>' + t + '</h2><p class="goi-y">' + h(mo) + '</p>' +
      (o ? '<input class="nhap" id="c_' + k + '" placeholder="' + h(o) + '" style="margin-bottom:8px">' : '') + '<button class="nut chinh" data-loai="' + k + '">Xuất PDF</button></div>').join('') +
    '<div class="the"><h2>🖨 In từ trình duyệt</h2><p class="goi-y">Mở màn hình rồi bấm nút In (khổ A4 ngang).</p><div class="hang">' +
      '<a class="nut" href="#/so-do">Sơ đồ A4 ngang</a><a class="nut" href="#/kiem-can">Biên bản cân</a><a class="nut" href="#/danh-sach">Danh sách cân</a><a class="nut" href="#/lich">Lịch thi đấu</a><a class="nut" href="#/thanh-tich">Bảng huy chương</a></div></div>' +
    '<div id="dkIn" style="grid-column:1/-1"></div>' +
    '<div class="the"><h2>🛠 Mẫu biên bản</h2><p class="goi-y">Tạo lại tab mẫu biên bản / giấy chứng nhận trong Sheets, đổi hướng giấy.</p><div class="hang">' +
      [['taoMauBienBan', 'Tạo mẫu biên bản'], ['doiHuongBienBan', 'Đổi hướng biên bản'], ['taoMauGiayChungNhan', 'Tạo mẫu giấy chứng nhận'], ['xoaTabBienBan', 'Xóa tab biên bản tạm']].map(([f, t]) => '<button class="nut" data-f="' + f + '">' + t + '</button>').join('') + '</div></div></div>';
  $('#dkIn') && MHDK.ganIn($('#dkIn'));
  noi().onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.loai) dangChay(b, async () => { const i = $('#c_' + b.dataset.loai); moLienKet(kiemOk(await Api.qt('inAn', {loai: b.dataset.loai, chon: i ? i.value.trim() : ''}, {cho: 300000})), b.closest('.the').querySelector('h2').textContent); });
    if (b.dataset.f) dangChay(b, () => chayChucNang(b.dataset.f, {tieuDe: b.textContent}));
  };
};

// ================= 12. THÀNH TÍCH =================
MH.thanhTich = async function () {
  if (canDangNhap()) return;
  Khung.dat('thanh-tich', 'Thành tích'); choTai();
  const d = kiemOk(await Api.qt('thanhTich', {}, {docDem: true}));
  const tenHC = {v: 'Vàng', b: 'Bạc', d: 'Đồng'};
  noi().innerHTML = baoCu(d) + tieuDeTrang('Thành tích', '<button class="nut" id="excel">⤓ Xuất danh sách khen thưởng (Excel)</button><button class="nut" id="gcn">🎖 In giấy chứng nhận</button><button class="nut nau" data-in>⎙ In</button>') +
    '<div class="the"><h2>Tổng sắp toàn đoàn' + (d.theoDiem ? ' (theo điểm)' : ' (Vàng → Bạc → Đồng)') + '</h2>' + bangDuLieu([{ten: 'Hạng', so: 1, gt: x => d.tongSap.indexOf(x) + 1}, {ten: 'Đơn vị', html: x => '<b>' + h(x.ten) + '</b>'},
      {ten: 'Vàng', so: 1, k: 'v'}, {ten: 'Bạc', so: 1, k: 'b'}, {ten: 'Đồng', so: 1, k: 'd'}, {ten: 'Tổng', so: 1, k: 'tong'}].concat(d.theoDiem ? [{ten: 'Điểm', so: 1, k: 'diem'}] : []), d.tongSap, {trong: 'Chưa có huy chương.'}) + '</div>' +
    '<div class="the"><h2>Huy chương theo nội dung</h2>' + (d.theoND.length ? '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">' + d.theoND.map(n => '<div class="san-o"><b>' + h(n.nd) + '</b>' +
      n.hc.map(x => '<div style="margin-top:6px"><span class="huy ' + x.loai + '">' + ({v: 1, b: 2, d: 3})[x.loai] + '</span> ' + h(x.ten) + ' <span class="goi-y">· ' + h(x.dv) + '</span></div>').join('') + '</div>').join('') + '</div>' : '<p class="goi-y">Chưa có nội dung nào xong.</p>') + '</div>';
  $('#excel').onclick = () => {
    const dong = [['STT', 'Nội dung', 'Huy chương', 'Họ và tên / Đội', 'Đơn vị']]; let i = 0;
    d.theoND.forEach(n => n.hc.forEach(x => dong.push([++i, n.nd, tenHC[x.loai] || x.loai, x.ten, x.dv])));
    dong.push([], ['Tổng sắp toàn đoàn'], ['Hạng', 'Đơn vị', 'Vàng', 'Bạc', 'Đồng', 'Tổng']);
    d.tongSap.forEach((x, j) => dong.push([j + 1, x.ten, x.v, x.b, x.d, x.tong]));
    taiVe('danh-sach-khen-thuong.xlsx', DocXlsx.taoXlsx ? DocXlsx.taoXlsx([{ten: 'Khen thưởng', dong}]) : '\uFEFF' + dong.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n'),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  };
  $('#gcn').onclick = e => dangChay(e.target, async () => moLienKet(kiemOk(await Api.qt('inAn', {loai: 'gcn', chon: ''}, {cho: 300000})), 'Giấy chứng nhận'));
};

// ================= 13. XEM TRANG CÔNG KHAI =================
const PHAN_CK = [['CK_LICH', 'Lịch thi đấu & kết quả trực tiếp'], ['CK_SO_DO', 'Sơ đồ thi đấu'], ['CK_BANG', 'Bảng xếp hạng vòng bảng'], ['CK_HUY_CHUONG', 'Huy chương & tổng sắp'], ['CK_DIEU_LE', 'Điều lệ']];
MH.congKhai = async function () {
  if (canDangNhap()) return;
  Khung.dat('cong-khai', 'Xem trang công khai'); choTai();
  const d = kiemOk(await Api.qt('caiDat')), cd = d.caiDat, lk = linkWeb('/xem');
  noi().innerHTML = tieuDeTrang('Xem trang công khai', '<a class="nut chinh" target="_blank" rel="noopener" href="' + h(lk) + '">Mở trang công khai ↗</a>', 'Cho khán giả, phụ huynh – không cần đăng nhập, không hiện SĐT, năm sinh.') +
    '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))"><div class="the"><h2>Bật / tắt từng phần</h2>' +
      PHAN_CK.map(([k, t]) => '<label class="o-chon"><input type="checkbox" data-ck="' + k + '"' + (cd[k] !== 'Không' ? ' checked' : '') + '> ' + t + '</label>').join('') +
      '<button class="nut chinh" id="luuCK" style="margin-top:8px">Lưu</button></div>' +
    '<div class="the" style="text-align:center"><h2>Mã QR dán tại nhà thi đấu</h2><div class="qr" id="qrCK">' + qrSvg(lk, 220) + '</div>' +
      '<input class="nhap" readonly value="' + h(lk) + '" style="margin:8px 0"><div class="hang" style="justify-content:center"><button class="nut" id="chepCK">📋 Chép link</button><button class="nut" id="taiQR">⤓ Tải mã QR</button><button class="nut nau" data-in>⎙ In mã QR</button></div></div></div>';
  $('#luuCK').onclick = e => dangChay(e.target, async () => { const o = {}; $$('[data-ck]').forEach(c => { o[c.dataset.ck] = c.checked ? 'Có' : 'Không'; }); kiemOk(await Api.qt('luuCaiDat', {caiDat: o})); Bao.tot('Đã lưu. Trang công khai cập nhật ngay.'); });
  $('#chepCK').onclick = () => chep(lk);
  $('#taiQR').onclick = () => taiVe('ma-qr-trang-cong-khai.svg', qrSvg(lk, 600), 'image/svg+xml');
};

// ================= 14. TÀI KHOẢN BTC & THƯ KÝ =================
MH.taiKhoan = async function () {
  if (canDangNhap()) return;
  Khung.dat('tai-khoan', 'Tài khoản BTC & thư ký'); choTai();
  const [d, tk] = await Promise.all([Api.qt('taiKhoan'), Api.qt('thuKy')]); kiemOk(d);
  noi().innerHTML = tieuDeTrang('Tài khoản BTC & thư ký') +
    '<div class="the"><h2>Quản trị</h2><p>Tài khoản Google quản trị: ' + d.quanTri.map(e => '<span class="chip nau">' + h(e) + '</span>').join(' ') + '</p><p class="goi-y">Danh sách này đặt trong code (QUAN_TRI) – chỉ chủ dự án đổi.</p>' +
      '<label class="o"><span>Google OAuth Client ID (đăng nhập bằng Google)</span><input class="nhap" id="gid" value="' + h(d.googleClientId) + '" placeholder="…apps.googleusercontent.com"></label>' +
      '<button class="nut chinh" id="luuGid">Lưu Client ID</button></div>' +
    '<div class="the"><h2>Mật khẩu dự phòng</h2><p class="goi-y">' + (d.coMatKhau ? 'Đã có mật khẩu dự phòng.' : 'Chưa có mật khẩu dự phòng.') + ' Dùng khi không đăng nhập Google được. 8–200 ký tự. Đổi xong mọi phiên đăng nhập cũ hết hiệu lực.</p>' +
      '<div class="hang"><input class="nhap gian" type="password" id="mk1" placeholder="Mật khẩu mới" autocomplete="new-password"><input class="nhap gian" type="password" id="mk2" placeholder="Nhập lại" autocomplete="new-password"><button class="nut" id="luuMk">Đổi mật khẩu</button></div></div>' +
    '<div class="the"><h2>Thư ký theo sân</h2>' + bangDuLieu([{ten: 'Sân', html: x => '<b>' + h(x.san) + '</b>'}, {ten: 'Thư ký', k: 'ten'}, {ten: 'PIN', html: x => x.pin ? '••••••' : '<span class="chip do">Đã thu hồi</span>'},
      {ten: 'Hiệu lực đến', html: x => h(x.han || 'không hạn') + (x.hetHan ? ' <span class="chip do">Hết hạn</span>' : '')}, {ten: 'Trạng thái', html: x => x.khoa ? '<span class="chip do">Khóa</span>' : ttThuKy(x.trucTuyen)}], (tk && tk.ds) || []) +
      '<div class="hang" style="margin-top:10px"><a class="nut" href="#/thu-ky">Quản lý PIN, link</a><button class="nut nguy" id="thuHoi">⛔ Thu hồi tất cả PIN</button></div></div>';
  $('#luuGid').onclick = e => dangChay(e.target, async () => { kiemOk(await Api.qt('luuTaiKhoan', {googleClientId: $('#gid').value.trim()})); Bao.tot('Đã lưu. Trang đăng nhập sẽ có nút Google.'); });
  $('#luuMk').onclick = e => dangChay(e.target, async () => {
    const a = $('#mk1').value, b = $('#mk2').value;
    if (a !== b) throw new Error('Hai lần nhập không khớp.');
    kiemOk(await Api.qt('luuTaiKhoan', {matKhauMoi: a})); $('#mk1').value = $('#mk2').value = '';
    Bao.tot('Đã đổi mật khẩu dự phòng. Đăng nhập lại.'); Giai.datPhien(''); Dieu.toi('#/dang-nhap');
  });
  $('#thuHoi').onclick = e => dangChay(e.target, async () => {
    if (!(await xacNhan('Thu hồi tất cả PIN?', 'Kết thúc giải: xóa PIN, đổi link mọi sân, đăng xuất mọi thiết bị thư ký.', 'Thu hồi tất cả', true))) return;
    kiemOk(await Api.qt('tkSua', {tatCa: true, viec: 'thuHoi'})); Bao.tot('Đã thu hồi.'); MH.taiKhoan();
  });
};

// ================= 15. CÀI ĐẶT GIAO DIỆN =================
MH.giaoDien = async function () {
  if (canDangNhap()) return;
  Khung.dat('giao-dien', 'Cài đặt giao diện'); choTai();
  const d = kiemOk(await Api.qt('caiDat'));
  const cd = d.caiDat, mau = [['MAU_CHINH', 'Màu chính'], ['MAU_PHU', 'Màu phụ'], ['MAU_CAM', 'Màu cam'], ['MAU_NHAN', 'Màu nhấn'], ['MAU_NEN', 'Màu nền']];
  const md = {}; d.moTa.forEach(x => { md[x.khoa] = x.macDinh; });
  noi().innerHTML = tieuDeTrang('Cài đặt giao diện') + '<div class="luoi" style="grid-template-columns:minmax(300px,1fr) minmax(300px,1.3fr)"><div class="the">' +
    '<label class="o"><span>Tên hệ thống</span><input class="nhap" id="c_TEN_HE_THONG" value="' + h(cd.TEN_HE_THONG || '') + '"></label>' +
    '<label class="o"><span>Logo (link ảnh https – Drive / web)</span><input class="nhap" id="c_LOGO" value="' + h(cd.LOGO || '') + '"></label>' +
    '<label class="o"><span>Ảnh bìa trang công khai (tùy chọn)</span><input class="nhap" id="c_ANH_NEN" value="' + h(cd.ANH_NEN || '') + '"></label>' +
    '<h3>Bộ màu (mặc định mệnh Thổ)</h3><div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">' + mau.map(([k, t]) => '<label class="o"><span>' + t + '</span><div class="hang"><input type="color" id="c_' + k + '" value="' + h(cd[k] || md[k]) + '" style="width:52px;height:40px;border:0;background:none"><code>' + h(cd[k] || md[k]) + '</code></div></label>').join('') + '</div>' +
    '<div class="hang"><button class="nut" id="mdinh">Về mặc định (mệnh Thổ)</button><button class="nut chinh" id="luu">Lưu</button></div></div>' +
    '<div class="the"><h2>Xem trước</h2><div class="xem-truoc"><div class="may" style="width:100%;max-width:520px"><div id="xt1"></div></div><div class="may dt" style="width:200px"><div id="xt2"></div></div></div></div></div>' +
    '<div class="the"><h3>Thiết bị này</h3><div class="hang"><button class="nut" id="xoaDem">Xóa dữ liệu lưu tạm</button></div></div>';
  const layMau = () => ({chinh: $('#c_MAU_CHINH').value, phu: $('#c_MAU_PHU').value, cam: $('#c_MAU_CAM').value, nhan: $('#c_MAU_NHAN').value, nen: $('#c_MAU_NEN').value});
  const xemTruoc = () => {
    const m = layMau(), raw = $('#c_TEN_HE_THONG').value || 'Quản lý giải đấu', ten = h(raw), TEN = h(raw.toUpperCase());
    const nut = '<span style="display:inline-block;background:' + m.chinh + ';color:#fff;border-radius:6px;padding:2px 8px;font-size:10px">Nút chính</span> <span style="display:inline-block;background:' + m.nhan + ';color:#fff;border-radius:6px;padding:2px 8px;font-size:10px">Nhấn</span>';
    $('#xt1').innerHTML = '<div style="display:flex;height:220px;font-size:11px"><div style="width:110px;background:#2c1f14;color:#e9dcc7;padding:8px"><b style="font-size:10px">' + TEN + '</b><div style="margin-top:12px;background:' + m.phu + ';color:#fff;border-radius:5px;padding:3px 6px">Sơ đồ thi đấu</div><div style="padding:3px 6px">Tổng quan</div></div>' +
      '<div style="flex:1;background:' + m.nen + ';padding:10px"><div style="background:#fff;border-radius:8px;padding:8px;margin-bottom:6px"><b style="color:' + m.nhan + ';font-family:serif">GIẢI ĐẤU MẪU</b></div><div style="background:#fff;border-radius:8px;padding:8px">' + nut + '<div style="height:6px;border-radius:9px;margin-top:8px;background:linear-gradient(90deg,' + m.phu + ',' + m.cam + ')"></div></div></div></div>';
    $('#xt2').innerHTML = '<div style="height:330px;background:' + m.nen + ';font-size:10px"><div style="background:linear-gradient(120deg,' + m.chinh + ',' + m.cam + ');color:#fff;padding:14px 8px"><b>' + ten + '</b><div>Trang công khai</div></div><div style="padding:8px"><div style="background:#fff;border-radius:6px;padding:6px;margin-bottom:6px">Lịch · Sơ đồ · Huy chương</div>' + nut + '</div></div>';
  };
  mau.forEach(([k]) => $('#c_' + k).addEventListener('input', e => { e.target.nextElementSibling.textContent = e.target.value; xemTruoc(); }));
  $('#c_TEN_HE_THONG').addEventListener('input', xemTruoc); xemTruoc();
  $('#mdinh').onclick = () => { mau.forEach(([k]) => { $('#c_' + k).value = md[k]; $('#c_' + k).nextElementSibling.textContent = md[k]; }); xemTruoc(); };
  $('#luu').onclick = e => dangChay(e.target, async () => {
    const o = {}; ['TEN_HE_THONG', 'LOGO', 'ANH_NEN'].concat(mau.map(x => x[0])).forEach(k => { o[k] = $('#c_' + k).value.trim(); });
    kiemOk(await Api.qt('luuCaiDat', {caiDat: o})); Bao.tot('Đã lưu giao diện (áp dụng cho mọi người dùng giải này).'); Khung.taiGiaoDien(true);
  });
  $('#xoaDem').onclick = () => { Object.keys(localStorage).filter(k => /^gd\.dem\./.test(k)).forEach(k => localStorage.removeItem(k)); Bao.tot('Đã xóa.'); };
};

// ================= 16. SAO LƯU & CẬP NHẬT (+ nhật ký, chức năng nâng cao) =================
const NHOM_NANG_CAO = [
  ['Chuẩn bị', [['phanLoaiVdvChuanTheoAnh', 'Phân loại nội dung'], ['chuanHoaDonViThamDu', 'Chuẩn hóa tên đơn vị'], ['caiDatVongBang', 'Cài đặt vòng bảng'], ['chiaBangVaLapLich', 'Chia bảng'],
    ['capNhatTieuDeCacTab', 'Cập nhật tiêu đề các tab'], ['thietLapKhoaChinhXac', 'Khóa ô (chống sửa nhầm)']]],
  ['Kết quả', [['tinhLaiToanBo', 'Tính lại toàn bộ sơ đồ'], ['tinhLaiTatCaBang', 'Tính lại tất cả bảng'], ['taoSheetKetQuaChung_ChuanVIP', 'Tổng hợp huy chương'], ['taoKetQuaChiTiet', 'Kết quả chi tiết']]],
  ['Hệ thống', [['kiemTraHeThong', 'Kiểm tra hệ thống'], ['resetGiaiDauMoi', 'Làm mới giải (xóa dữ liệu thi đấu)', 1]]]
];
MH.saoLuu = async function () {
  if (canDangNhap()) return;
  Khung.dat('sao-luu', 'Sao lưu & cập nhật'); choTai();
  const [d, ls] = await Promise.all([Api.qt('saoLuu'), Api.qt('lichSu')]); kiemOk(d);
  noi().innerHTML = tieuDeTrang('Sao lưu & cập nhật') +
    '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))"><div class="the"><h2>Sao lưu</h2>' +
      '<label class="o-chon"><input type="checkbox" id="tuDong"' + (d.tuDong ? ' checked' : '') + '> Tự sao lưu mỗi đêm</label>' +
      '<p class="goi-y">' + (d.lanCuoi ? 'Lần tự động gần nhất: ' + new Date(d.lanCuoi).toLocaleString('vi-VN') : 'Chưa có lần tự động.') + '</p>' +
      '<div class="hang"><button class="nut chinh" id="ngay">⛁ Sao lưu ngay</button><a class="nut" target="_blank" rel="noopener" href="' + h(d.thuMuc) + '">Thư mục sao lưu ↗</a></div></div>' +
    '<div class="the"><h2>Cập nhật cấu trúc</h2>' + (d.cauTruc.length ? '<p>Giải này thiếu:</p><ul>' + d.cauTruc.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '<p>✅ Cấu trúc đã đủ cho phiên bản hiện tại.</p>') +
      '<p class="goi-y">Chỉ THÊM tab / cột còn thiếu, không sửa hay xóa dữ liệu cũ. Tổng quan giải cũng tự làm việc này.</p><button class="nut" id="capNhat">⟳ Cập nhật cấu trúc</button></div>' +
      '<div class="the"><h2>Reset tất cả</h2><p>Đưa giải về trạng thái mới tinh để làm giải khác trên cùng file.</p>' +
      '<p class="goi-y"><b>Giữ:</b> khuôn sơ đồ, mẫu biên bản, giấy chứng nhận, luật môn, giao diện (logo, màu).<br><b>Xóa:</b> VĐV, đơn vị, nội dung, sơ đồ, lịch, kết quả, đăng ký, nhật ký, thông tin giải.<br>' +
      '<b>Cấp mới:</b> PIN và link thư ký, link đăng ký. Quy trình về bước 1. Tự sao lưu toàn bộ trước khi xóa.</p>' +
      '<button class="nut vien-nguy" id="resetHet">⚠ Reset tất cả…</button></div>' +
      '<div class="the"><h2>Đo tốc độ</h2><p class="goi-y">Gọi thật các lệnh chính (chỉ đọc, không ghi gì). “Máy chủ” = thời gian code chạy; phần còn lại là mạng + Google khởi động.</p>' +
      '<button class="nut" id="doTocDo">⏱ Đo tốc độ</button><div id="kqTocDo"></div></div></div>' +
    '<div class="the"><h2>Bản sao lưu (' + d.ds.length + ')</h2>' + bangDuLieu([{ten: 'Tên', html: x => '<a target="_blank" rel="noopener" href="' + h(x.url) + '">' + h(x.ten) + '</a>'},
      {ten: 'Lúc', gt: x => new Date(x.luc).toLocaleString('vi-VN')}, {ten: '', html: x => '<button class="nut nho" data-kp="' + h(x.id) + '">Khôi phục 1 tab…</button>'}], d.ds.slice().sort((a, b) => b.luc - a.luc), {trong: 'Chưa có bản sao lưu.'}) + '</div>' +
    '<div class="the"><h2>Nhật ký thay đổi kết quả</h2>' + bangDuLieu([{ten: 'Lúc', k: 'tg'}, {ten: 'Người', k: 'nguoi'}, {ten: 'Thao tác', k: 'loai'}, {ten: 'Tab', k: 'tab'},
      {ten: 'Thay đổi', html: x => (x.thay || []).slice(0, 4).map(z => h(z.o) + ': <s>' + h(z.cu) + '</s> → <b>' + h(z.moi) + '</b>').join('<br>') + ((x.thay || []).length > 4 ? '<br>…' : '')},
      {ten: '', html: x => x.daHoanTac ? '<span class="chip">Đã hoàn tác</span>' : /^Hoàn tác/.test(x.loai) ? '' : '<button class="nut nho" data-ht="' + h(x.ma) + '">↶ Hoàn tác</button>'}], (ls && ls.ds) || [], {trong: 'Chưa có thay đổi.'}) + '</div>' +
    '<details class="the"><summary style="cursor:pointer;font-weight:700">Chức năng nâng cao (như menu 🏆 trong Google Sheets)</summary>' +
      NHOM_NANG_CAO.map(([t, ds]) => '<h3 style="margin-top:12px">' + h(t) + '</h3><div class="hang">' + ds.map(([f, ten, nguy]) => '<button class="nut ' + (nguy ? 'vien-nguy' : '') + '" data-f="' + f + '">' + h(ten) + '</button>').join('') + '</div>').join('') + '</details>';
  $('#tuDong').onchange = e => dangChay(null, async () => { kiemOk(await Api.qt('batSaoLuu', {bat: e.target.checked})); Bao.tot(e.target.checked ? 'Đã bật tự sao lưu mỗi đêm.' : 'Đã tắt.'); });
  $('#ngay').onclick = e => dangChay(e.target, async () => { kiemOk(await Api.qt('saoLuuNgay', {}, {cho: 300000})); Bao.tot('Đã sao lưu.'); MH.saoLuu(); });
  $('#doTocDo').onclick = e => dangChay(e.target, async () => {
    const api = Giai.api(), g = Giai.dang(), ds = [];
    const do1 = async (ten, f) => { const t = performance.now(); let r = null; try { r = await f(); } catch (x) { r = {loi: x.message}; } const tong = Math.round(performance.now() - t);
      ds.push({ten, tong, may: r && r.ms != null ? r.ms : null, ok: !!(r && r.ok !== false && !r.loi)}); $('#kqTocDo').innerHTML = veBangDo(ds); };
    const veBangDo = ds => '<div class="bang-cuon" style="margin-top:10px"><table class="ds"><thead><tr><th>Lệnh</th><th>Tổng (giây)</th><th>Máy chủ</th><th>Mạng + khởi động</th></tr></thead><tbody>' +
      ds.map(x => '<tr><td>' + h(x.ten) + (x.ok ? '' : ' ⚠') + '</td><td><b>' + (x.tong / 1000).toFixed(2) + '</b></td><td>' + (x.may == null ? '–' : (x.may / 1000).toFixed(2)) + '</td><td>' + (x.may == null ? '–' : ((x.tong - x.may) / 1000).toFixed(2)) + '</td></tr>').join('') + '</tbody></table></div>';
    const tq = await Api.qt('tongQuan', {}); const tab = ((tq && tq.noiDung) || []).map(x => x.tab).filter(Boolean)[0] || '';
    await do1('Mở web (ping)', () => Api.congKhai(api, 'ping', g && g.g ? {g: g.g, boDem: 1} : {boDem: 1}));
    await do1('Mở web (ping) – có đệm', () => Api.congKhai(api, 'ping', g && g.g ? {g: g.g} : {}));
    for (const [ten, hd, du] of [['Tổng quan', 'tongQuan', {}], ['Sơ đồ ' + tab, 'soDo', {tab}], ['Lịch thi đấu', 'lich', {}], ['Danh sách VĐV', 'dsVdv', {}]]) {
      if (hd === 'soDo' && !tab) continue;
      await do1(ten + ' – không đệm', () => Api.qt(hd, Object.assign({boDem: 1}, du)));
      await do1(ten + ' – có đệm', () => Api.qt(hd, du));
    }
    await do1('Trang công khai', () => Api.congKhai(api, 'congKhai', g && g.g ? {g: g.g} : {}));
    Bao.tot('Đã đo xong. Chụp bảng này gửi cho người hỗ trợ nếu cần.');
  });
  $('#resetHet').onclick = e => dangChay(e.target, async () => {
    const hoi = await Api.qt('resetGiai', {}); const ten = (hoi && hoi.ten) || 'RESET';
    const tl = await hopThoai({tieuDe: 'Reset tất cả', html: '<p>Mọi dữ liệu của giải bị xóa (đã sao lưu trước). Thư ký và đơn vị phải dùng link / PIN mới.</p><p>Gõ <b>' + h(ten) + '</b> để xác nhận:</p>',
      nhap: '', goiY: ten, nut: [{chu: 'Hủy', gt: null}, {chu: 'Reset tất cả', gt: 'OK', kieu: 'nguy'}]});
    if (!tl || tl.nut !== 'OK') return;
    const r = kiemOk(await Api.qt('resetGiai', {xacNhan: tl.chu}, {cho: 300000}));
    Object.keys(localStorage).filter(k => /^gd\.dem\./.test(k)).forEach(k => localStorage.removeItem(k));
    Bao.tot('Đã reset: xóa ' + r.xoaTab + ' tab, ' + r.xoaDong + ' dòng. Khuôn sơ đồ ' + (r.khuonGiu ? 'giữ nguyên' : 'CÓ THAY ĐỔI – kiểm tra lại') + '.');
    location.hash = '#/tong-quan';
  });
  $('#capNhat').onclick = e => dangChay(e.target, async () => { const r = kiemOk(await Api.qt('capNhatCauTruc')); Bao.tot(r.daThem && r.daThem.length ? 'Đã thêm: ' + r.daThem.join(', ') : 'Không thiếu gì.'); MH.saoLuu(); });
  noi().onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.kp) dangChay(b, async () => {
      const t = kiemOk(await Api.qt('dsTabSaoLuu', {id: b.dataset.kp})); let n;
      const tl = await hopThoai({tieuDe: 'Khôi phục 1 tab', html: '<p class="goi-y">Tab hiện tại được sao lưu trước, rồi thay bằng bản trong file sao lưu.</p><select class="nhap" id="tabKP">' + t.ds.map(x => '<option>' + h(x) + '</option>').join('') + '</select>',
        nut: [{chu: 'Hủy', gt: null}, {chu: 'Khôi phục', gt: 'OK', kieu: 'nguy'}], khiMo: m => { n = m; }});
      if (tl !== 'OK') return;
      const tab = $('#tabKP', n).value;
      if (!(await xacNhan('Khôi phục tab "' + tab + '"?', 'Dữ liệu hiện tại của tab này bị thay (đã sao lưu trước).', 'Khôi phục', true))) return;
      kiemOk(await Api.qt('khoiPhucTab', {id: b.dataset.kp, tab}, {cho: 300000})); Bao.tot('Đã khôi phục tab ' + tab + '.');
    });
    if (b.dataset.ht) dangChay(b, async () => {
      if (!(await xacNhan('Hoàn tác thao tác này?', 'Khôi phục các ô về giá trị trước.', 'Hoàn tác'))) return;
      let r = await Api.qt('hoanTac', {ma: b.dataset.ht});
      if ((r.dayChuyen || r.xungDot) && !r.loi) {
        if (!(await xacNhan('Cần xác nhận', r.dayChuyen ? 'Hoàn tác sẽ đổi người vào các trận sau và XÓA kết quả của chúng:\n• ' + r.dayChuyen.join('\n• ') : 'Một số ô đã thay đổi sau thao tác này. Vẫn hoàn tác?', 'Vẫn hoàn tác', true))) return;
        r = await Api.qt('hoanTac', {ma: b.dataset.ht, epBuoc: true});
      }
      if (r.loi) throw new Error(r.loi);
      Bao.tot('Đã hoàn tác.'); MH.saoLuu();
    });
    if (b.dataset.f) dangChay(b, async () => {
      if (b.dataset.f === 'resetGiaiDauMoi' && !(await xacNhan('Làm mới giải?', 'Xóa toàn bộ VĐV, sơ đồ, lịch, kết quả (có sao lưu trước). Chỉ làm khi giải đã kết thúc.', 'Tiếp tục', true))) return;
      await chayChucNang(b.dataset.f, {tieuDe: b.textContent});
    });
  };
};
