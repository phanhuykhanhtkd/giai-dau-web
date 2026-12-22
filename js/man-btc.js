/* Màn hình 3–8: Tổng quan, Thông tin & điều lệ, Nội dung, Đơn vị & duyệt, Danh sách theo nội dung, Sơ đồ thi đấu (+ vòng bảng). */
'use strict';
const nhanTT = (xong, tong) => tong && xong >= tong ? '<span class="chip xanh">Xong</span>' : xong ? '<span class="chip vang">' + xong + '/' + tong + '</span>' : '<span class="chip">Chưa đấu</span>';
const LOP_TK = {'Trực tuyến': 'tt', 'Chờ mạng': 'cm', 'Mất liên lạc': 'mll', 'Chưa vào': 'cv'};
const ttThuKy = t => '<span class="tt-tk ' + (LOP_TK[(t || {}).tt] || 'cv') + '">' + h((t || {}).tt || 'Chưa vào') + '</span>';
const soHoacTrong = v => v == null || v === '' ? '' : v;
const docSo = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? null : n; };

// ================= 3. TỔNG QUAN GIẢI =================
MH.tongQuan = async function () {
  if (canDangNhap()) return;
  Khung.dat('tong-quan', 'Tổng quan giải'); choTai();
  const d = kiemOk(await Api.qt('tongQuan', {}, {docDem: true}));
  const g = Giai.dang(); if (g && d.giai && d.giai.ten && g.ten !== d.giai.ten) { Giai.chon(g.g, d.giai.ten); Khung.veMenu('tong-quan'); }
  Khung.datDem('don-vi', d.choDuyet || 0);
  const tongTran = d.soTranLich || d.noiDung.reduce((s, x) => s + (x.soTran || 0), 0), xongTran = d.soTranLich ? d.soTranXong : d.noiDung.reduce((s, x) => s + (x.daXong || 0), 0);
  if (d.quyTrinh && !d.quyTrinh.loi) Khung.datBuoc(d.quyTrinh);
  noi().innerHTML = baoCu(d) + tieuDeTrang(d.giai.ten, '<button class="nut" id="lamMoi">⟳ Làm mới</button><a class="nut" href="' + h(linkWeb('/xem')) + '" target="_blank" rel="noopener">◎ Trang công khai</a>',
      h([d.giai.diaDiem, d.giai.thoiGian].filter(Boolean).join(' · '))) +
    '<div class="luoi"><div class="the the-so"><b>' + d.soDongThamDu + '</b><span>VĐV / đội đăng ký</span></div>' +
    '<div class="the the-so"><b>' + (d.soDonVi || 0) + '</b><span>đơn vị</span></div>' +
    '<div class="the the-so"><b>' + (d.soNoiDung || d.noiDung.length) + '</b><span>nội dung thi đấu</span></div>' +
    '<div class="the the-so"><b>' + xongTran + ' / ' + tongTran + '</b><span>trận đã có kết quả</span><div class="tien-do"><i style="width:' + (tongTran ? Math.round(100 * xongTran / tongTran) : 0) + '%"></i></div></div></div>' +
    '<div id="qtThe"></div>' +
    '<div class="the"><h2>Từng sân</h2>' + (d.san && d.san.length ? '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">' + d.san.map(s => '<div class="san-o"><div class="dau-san"><b>' + h(s.san) + '</b>' + ttThuKy(s.thuKy) + '</div>' +
      '<div class="goi-y">' + s.xong + '/' + s.tong + ' trận xong</div><div class="tien-do"><i style="width:' + (s.tong ? Math.round(100 * s.xong / s.tong) : 0) + '%"></i></div>' +
      [['Đang đấu', s.dang], ['Tiếp theo', s.tiep]].map(([t, x]) => '<div style="margin-top:8px"><span class="chip ' + (t === 'Đang đấu' ? 'vang' : '') + '">' + t + '</span> ' +
        (x ? '<b>Trận ' + h(x.so) + '</b> · ' + h(x.nd) + (x.vong ? ' · ' + h(x.vong) : '') + (x.gio ? ' · ' + h(x.gio) : '') + '<div>' + h(x.a || '?') + ' <span class="goi-y">vs</span> ' + h(x.b || '?') + '</div>' : '<span class="goi-y">—</span>') + '</div>').join('') + '</div>').join('') + '</div>'
      : '<p class="goi-y">Chưa có lịch theo sân. Vào <a href="#/lich">Danh sách trận & lịch sân</a>.</p>') + '</div>' +
    '<div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr))"><div class="the"><h2>Đăng ký chờ duyệt</h2>' +
      (d.choDuyet ? '<p><b style="font-size:22px;color:var(--nhan)">' + d.choDuyet + '</b> VĐV đang chờ duyệt.</p><a class="nut chinh nho" href="#/don-vi">Duyệt ngay</a>' : '<p class="goi-y">Không có phiếu chờ duyệt.</p>') + '</div>' +
    '<div class="the"><h2>Tổng sắp huy chương (tạm tính)</h2>' + bangDuLieu([{ten: '#', so: 1, gt: x => d.tongSapTam.indexOf(x) + 1}, {ten: 'Đơn vị', k: 'ten'}, {ten: 'Vàng', so: 1, k: 'v'}, {ten: 'Bạc', so: 1, k: 'b'}, {ten: 'Đồng', so: 1, k: 'd'}, {ten: 'Tổng', so: 1, k: 'tong'}],
      d.tongSapTam || [], {trong: 'Chưa có huy chương.'}) + '</div></div>' +
    '<div class="the"><h2>Nội dung thi đấu</h2>' + bangDuLieu([
      {ten: 'Nội dung', html: x => '<b>' + h(x.nd) + '</b>'},
      {ten: 'Thể thức', gt: x => x.loai === 'CD' ? 'Chấm điểm · ' + x.soGK + ' giám khảo' : x.loai === 'BANG' ? (x.theThuc === 'VT' ? 'Vòng tròn' : 'Vòng bảng + loại trực tiếp') + (x.soBang ? ' · ' + x.soBang + ' bảng' : '') : 'Loại trực tiếp' + (x.h3 ? ' · tranh hạng 3' : '')},
      {ten: 'Sân', k: 'san'}, {ten: 'VĐV', so: 1, gt: x => soHoacTrong(x.soVdv)},
      {ten: 'Tiến độ', so: 1, html: x => x.loi ? '<span class="chip do">' + h(x.loi) + '</span>' : nhanTT(x.daXong, x.soTran)},
      {ten: '', html: x => '<a class="nut nho" href="#/so-do?nd=' + encodeURIComponent(x.tab) + '">' + (x.loai === 'CD' ? 'Chấm điểm' : 'Mở sơ đồ') + '</a>'}
    ], d.noiDung, {trong: 'Chưa có nội dung nào có sơ đồ. Khai nội dung, nhận đăng ký, rồi bấm “Phân loại nội dung” ở màn hình Nội dung.'}) +
    (d.vongBangChuaChia.length ? '<p class="goi-y">Nội dung vòng bảng chưa chia bảng: ' + d.vongBangChuaChia.map(x => '<b>' + h(x.nd) + '</b>').join(', ') + ' – <button class="nut nho phu" id="chiaBang">Chia bảng</button></p>' : '') + '</div>' +
    '<div class="goi-y">Phiên bản: ' + Object.keys(d.phienBan).map(k => k + ' ' + d.phienBan[k]).join(' · ') + ' · Web ' + PHIEN_BAN_WEB + '</div>';
  $('#lamMoi').onclick = () => MH.tongQuan();
  if (d.quyTrinh && !d.quyTrinh.loi) MH.veQuyTrinh($('#qtThe'), d.quyTrinh);
  const cb = $('#chiaBang'); if (cb) cb.onclick = () => dangChay(cb, async () => { if (await chayChucNang('chiaBangVaLapLich', {tieuDe: 'Chia bảng'})) MH.tongQuan(); });
};

// Khối "Quy trình giải" ở Tổng quan: bước hiện tại, điều kiện (việc cần làm tiếp), sang bước kế, nhảy / quay lại (xác nhận + lý do)
MH.veQuyTrinh = function (el, q) {
  const ten = q.ten, n = q.buoc, dk = q.dieuKien[n] || [], thieu = dk.filter(x => !x.dat), duoc = !thieu.length && n < 9;
  const dongDK = x => '<li class="' + (x.dat ? 'dat' : 'chua') + '"><span>' + (x.dat ? '✔' : '○') + '</span><div><b>' + h(x.ten) + '</b>' + (x.chiTiet && !x.dat ? '<div class="goi-y">' + h(x.chiTiet) + '</div>' : '') + '</div>' +
    (!x.dat && x.link ? '<a class="nut nho" href="' + h(x.link) + '">Làm ngay →</a>' : '') + '</li>';
  if (!q.bat) {
    el.innerHTML = '<div class="the qt-the" id="qt"><h2>Quy trình giải 9 bước</h2><p>Giải này <b>chưa áp dụng</b> khóa bước. Theo dữ liệu hiện có, giải đang ở <b>bước ' + q.deXuat + ' – ' + h(ten[q.deXuat - 1]) + '</b>.</p>' +
      '<p class="goi-y">Áp dụng xong: mỗi thao tác chỉ làm được ở đúng bước của nó (kiểm ở máy chủ); muốn nhảy / quay lại bước phải xác nhận và ghi lý do. Có thể chọn bước khác nếu dữ liệu chưa phản ánh đúng.</p>' +
      '<div class="hang"><select class="nhap" id="qtChon" style="width:auto">' + ten.map((t, i) => '<option value="' + (i + 1) + '"' + (i + 1 === q.deXuat ? ' selected' : '') + '>Bước ' + (i + 1) + ' – ' + h(t) + '</option>').join('') + '</select>' +
      '<button class="nut chinh" id="qtApDung">Áp dụng quy trình</button></div></div>';
    $('#qtApDung', el).onclick = e => dangChay(e.target, async () => {
      const b = Number($('#qtChon', el).value);
      if (!(await xacNhan('Áp dụng quy trình 9 bước?', 'Giải bắt đầu ở bước ' + b + ' – ' + ten[b - 1] + '. Các thao tác ngoài bước này sẽ bị khóa.', 'Áp dụng'))) return;
      kiemOk(await Api.qt('doiBuoc', {den: b, batDau: true, lyDo: 'Áp dụng từ Tổng quan'})); Bao.tot('Đã áp dụng quy trình.'); MH.tongQuan();
    });
    return;
  }
  const viec = thieu[0];
  el.innerHTML = '<div class="the qt-the" id="qt"><div class="hang"><h2 class="gian" style="margin:0">Bước ' + n + ' – ' + h(ten[n - 1]) + '</h2><span class="chip ' + (n === 9 ? 'nau' : duoc ? 'xanh' : 'vang') + '">' + (n === 9 ? 'Đã đóng giải' : duoc ? 'Đủ điều kiện sang bước ' + (n + 1) : 'Còn ' + thieu.length + ' việc') + '</span></div>' +
    (viec ? '<div class="qt-viec">👉 Việc cần làm tiếp: <b>' + h(viec.ten) + '</b>' + (viec.chiTiet ? ' – ' + h(viec.chiTiet) : '') + (viec.link ? ' <a class="nut nho chinh" href="' + h(viec.link) + '">Làm ngay →</a>' : '') + '</div>' : '') +
    (dk.length ? '<h3>Điều kiện hoàn thành bước ' + n + '</h3><ul class="qt-dk">' + dk.map(dongDK).join('') + '</ul>' : '<p class="goi-y">Giải đã đóng: chỉ xem, in, sao lưu. Muốn sửa phải quay lại bước trước.</p>') +
    '<div class="hang" style="margin-top:12px">' + (n < 9 ? '<button class="nut chinh" id="qtTiep"' + (duoc ? '' : ' disabled title="Hoàn thành các điều kiện trên trước"') + '>✓ Hoàn thành – sang bước ' + (n + 1) + ' (' + h(ten[n]) + ')</button>' : '') +
      (n < 8 ? '<button class="nut" id="qtNhay">⤼ Nhảy bước…</button>' : '') + (n > 1 ? '<button class="nut vien-nguy" id="qtLui">↶ Quay lại bước…</button>' : '') + '</div>' +
    (q.lichSu && q.lichSu.length ? '<details style="margin-top:12px"><summary class="goi-y" style="cursor:pointer">Lịch sử chuyển bước (' + q.lichSu.length + ')</summary>' +
      bangDuLieu([{ten: 'Lúc', k: 'luc'}, {ten: 'Thao tác', k: 'kieu'}, {ten: 'Từ → đến', gt: x => (x.tu || '–') + ' → ' + x.den}, {ten: 'Lý do', k: 'lyDo'}], q.lichSu) + '</details>' : '') + '</div>';
  const doi = async (den, kieu) => {
    let r = await Api.qt('doiBuoc', {den});
    if (r.ok) { Bao.tot('Đã chuyển sang bước ' + den + '.'); return MH.tongQuan(); }
    if (!r.canXacNhan && !r.canLyDo) throw new Error(r.loi);
    let m;
    const canLy = den > n;
    const tl = await hopThoai({tieuDe: (canLy ? 'Nhảy' : 'Quay lại') + ' từ bước ' + n + ' đến bước ' + den, rong: true,
      html: '<p><b>' + h(ten[den - 1]) + '</b></p>' + (r.hauQua && r.hauQua.length ? '<p>Hậu quả / việc bị bỏ qua:</p><ul class="qt-hq">' + r.hauQua.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '') +
        '<label class="o"><span>Lý do' + (canLy ? ' (bắt buộc, ghi nhật ký)' : ' (ghi nhật ký)') + '</span><textarea class="nhap" id="qtLy" style="min-height:70px"></textarea></label>',
      nut: [{chu: 'Hủy', gt: null}, {chu: canLy ? 'Nhảy bước' : 'Quay lại', gt: 'OK', kieu: 'nguy'}], khiMo: x => { m = x; }});
    if (tl !== 'OK') return;
    const ly = $('#qtLy', m) ? $('#qtLy', m).value.trim() : '';
    if (canLy && ly.length < 5) throw new Error('Ghi lý do nhảy bước (ít nhất 5 ký tự).');
    r = kiemOk(await Api.qt('doiBuoc', {den, xacNhan: true, lyDo: ly}));
    Bao.tot((canLy ? 'Đã nhảy' : 'Đã quay lại') + ' bước ' + den + '.'); MH.tongQuan();
  };
  const chonBuoc = async (tieuDe, ds) => {
    let m;
    const tl = await hopThoai({tieuDe, html: '<select class="nhap" id="qtB">' + ds.map(b => '<option value="' + b + '">Bước ' + b + ' – ' + h(ten[b - 1]) + '</option>').join('') + '</select>',
      nut: [{chu: 'Hủy', gt: null}, {chu: 'Tiếp tục', gt: 'OK', kieu: 'chinh'}], khiMo: x => { m = x; }});
    return tl === 'OK' ? Number($('#qtB', m).value) : 0;
  };
  const t = $('#qtTiep', el); if (t) t.onclick = () => dangChay(t, async () => {
    if (!(await xacNhan('Sang bước ' + (n + 1) + '?', 'Bước ' + (n + 1) + ' – ' + ten[n] + (n + 1 === 2 ? '. Đăng ký online sẽ MỞ.' : n + 1 === 3 ? '. Đăng ký online sẽ KHÓA.' : n + 1 === 9 ? '. Đóng giải: sao lưu, thu hồi mọi PIN thư ký.' : '.'), 'Sang bước ' + (n + 1)))) return;
    await doi(n + 1);
  });
  const nh = $('#qtNhay', el); if (nh) nh.onclick = () => dangChay(nh, async () => { const b = await chonBuoc('Nhảy đến bước', Array.from({length: 9 - n - 1}, (_, i) => n + 2 + i)); if (b) await doi(b); });
  const lu = $('#qtLui', el); if (lu) lu.onclick = () => dangChay(lu, async () => { const b = await chonBuoc('Quay lại bước', Array.from({length: n - 1}, (_, i) => n - 1 - i)); if (b) await doi(b); });
};

// ================= 4. THÔNG TIN & ĐIỀU LỆ =================
const O_THONG_TIN = [['TEN_GIAI', 'Tên giải (in trên sơ đồ, biên bản)', 1], ['THOI_GIAN', 'Thời gian (vd: Từ ngày 26/12/2026 đến ngày 28/12/2026)', 1], ['DIA_DIEM', 'Địa điểm'],
  ['DIA_DANH', 'Địa danh (ghi ở ngày tháng biên bản)'], ['CO_QUAN', 'Cơ quan chủ quản'], ['DON_VI_TO_CHUC', 'Đơn vị tổ chức'], ['TRUONG_BTC', 'Trưởng Ban tổ chức'],
  ['TONG_TRONG_TAI', 'Tổng trọng tài'], ['LOGO', 'Logo (link ảnh https)']];
MH.thongTin = async function () {
  if (canDangNhap()) return;
  Khung.dat('thong-tin', 'Thông tin & điều lệ'); choTai();
  const d = kiemOk(await Api.qt('thongTin', {}, {docDem: true})), kh = d.keHoach || {};
  noi().innerHTML = baoCu(d) + tieuDeTrang('Thông tin & điều lệ') +
    '<div class="the"><h2>Thông tin giải</h2><div class="luoi-form">' + O_THONG_TIN.map(([k, t, rong]) => '<label class="o"' + (rong ? ' style="grid-column:1/-1"' : '') + '><span>' + h(t) + '</span><input class="nhap" id="t_' + k + '" value="' + h(d.tt[k] || '') + '"></label>').join('') + '</div>' +
      '<div class="hang"><button class="nut chinh" id="luuTT">Lưu thông tin</button><span class="goi-y">Lưu xong, tiêu đề mọi sơ đồ và biên bản tự cập nhật.</span></div></div>' +
    '<div class="the"><h2>Điều lệ</h2><p class="goi-y">Soạn trực tiếp hoặc tải file PDF (tối đa 10 MB). Điều lệ hiện trên trang công khai (nếu bật).</p>' +
      '<textarea class="nhap" id="dieuLe" style="min-height:220px;font-family:var(--font)" placeholder="Điều 1. …">' + h(d.dieuLe.text || '') + '</textarea>' +
      '<div class="hang" style="margin-top:8px"><button class="nut chinh" id="luuDL">Lưu điều lệ</button><label class="nut">⤒ Tải file PDF<input type="file" id="pdf" accept="application/pdf,.pdf" hidden></label>' +
      (d.dieuLe.pdf ? '<a class="nut" target="_blank" rel="noopener" href="' + h(d.dieuLe.pdf) + '">📄 Xem PDF đã tải ↗</a>' : '<span class="goi-y">Chưa có file PDF.</span>') + '</div></div>' +
    '<div id="dkTT"><div class="the goi-y">Đang tải mẫu đăng ký…</div></div>' +
    '<div class="the"><h2>Quy định chung</h2>' +
      '<div class="luoi-form"><label class="o"><span>Cách xếp hạng loại trực tiếp</span><select class="nhap" id="hang3"><option value="Không"' + (d.hang3 !== 'Có' ? ' selected' : '') + '>Đồng hạng Ba (2 huy chương đồng)</option><option value="Có"' + (d.hang3 === 'Có' ? ' selected' : '') + '>Tranh hạng 3</option></select></label>' +
      '<label class="o-chon" style="align-self:end;margin-bottom:12px"><input type="checkbox" id="apDung"> Áp dụng cho mọi nội dung loại trực tiếp hiện có</label></div>' +
      (kh.truoc ? '<p class="goi-y">Chưa có tab “Kế hoạch thi đấu” (tạo sau khi bốc thăm). Quy định dưới đây được <b>lưu trước</b> và tự áp dụng khi bấm “Tạo kế hoạch thi đấu”. Ngày ghi dd/MM hoặc dd/MM/yyyy.</p>' : '') +
      (kh.coTab || kh.truoc ? '<div class="luoi-form">' + [['macDinh', 'Thời gian 1 trận (phút)'], ['nghi', 'Nghỉ tối thiểu giữa 2 trận của 1 VĐV (phút)'], ['chuyen', 'Chuyển trận (phút)'], ['maxTran', 'Tối đa số trận / VĐV / buổi']].map(([k, t]) =>
          '<label class="o"><span>' + t + '</span><input class="nhap" inputmode="decimal" data-kh="' + k + '" value="' + h(kh[k] || '') + '"></label>').join('') + '</div>' +
        '<h3>Giờ các buổi</h3><div class="bang-cuon"><table class="ds"><thead><tr><th>Ngày (dd/MM)</th><th>Buổi</th><th>Bắt đầu</th><th>Kết thúc</th><th>Vòng</th><th></th></tr></thead><tbody id="buoi">' +
        kh.buoi.map(b => dongBuoi(b)).join('') + '</tbody></table></div><div class="hang" style="margin-top:8px"><button class="nut nho" id="themBuoi">＋ Thêm buổi</button></div>'
        : '<p class="goi-y">Thời gian trận, giờ nghỉ, giờ các buổi nằm ở tab “Kế hoạch thi đấu” – chưa có. Tạo ở màn hình <a href="#/lich">Danh sách trận & lịch sân</a> (cần bốc thăm / chia bảng trước).</p>') +
      '<div class="hang" style="margin-top:10px"><button class="nut chinh" id="luuQD">Lưu quy định</button></div></div>';
  $('#luuTT').onclick = e => dangChay(e.target, async () => {
    const tt = {}; O_THONG_TIN.forEach(([k]) => { tt[k] = $('#t_' + k).value.trim(); });
    if (!tt.TEN_GIAI) throw new Error('Tên giải không được trống.');
    kiemOk(await Api.qt('luuThongTin', {tt})); Bao.tot('Đã lưu thông tin giải.');
    const g = Giai.dang(); Giai.chon(g.g, tt.TEN_GIAI); Khung.veMenu('thong-tin');
  });
  $('#luuDL').onclick = e => dangChay(e.target, async () => { kiemOk(await Api.qt('luuDieuLe', {text: $('#dieuLe').value})); Bao.tot('Đã lưu điều lệ.'); });
  $('#pdf').onchange = e => dangChay(null, async () => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 10 * 1024 * 1024) throw new Error('File quá 10 MB.');
    const b64 = await new Promise((ok, loi) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = loi; r.readAsDataURL(f); });
    Bao.hien('Đang tải lên…');
    kiemOk(await Api.qt('taiDieuLe', {duLieu: b64, ten: f.name}, {cho: 180000})); Bao.tot('Đã tải điều lệ PDF.'); MH.thongTin();
  });
  if (!d._cu) MHDK.ganThongTin($('#dkTT'), d).catch(baoLoi); else $('#dkTT').innerHTML = '';
  const tb = $('#themBuoi'); if (tb) tb.onclick = () => $('#buoi').insertAdjacentHTML('beforeend', dongBuoi({}));
  $('#noi').onclick = e => { const x = e.target.closest('[data-xoa-buoi]'); if (x) x.closest('tr').remove(); };
  $('#luuQD').onclick = e => dangChay(e.target, async () => {
    const du = {hang3: $('#hang3').value, apDungHang3: $('#apDung').checked};
    if (kh.coTab || kh.truoc) {
      du.keHoach = {}; $$('[data-kh]').forEach(i => { du.keHoach[i.dataset.kh] = i.value.trim(); });
      du.keHoach.buoi = $$('#buoi tr').map(tr => { const v = k => $('[data-b="' + k + '"]', tr).value.trim(); return {ngay: v('ngay'), ten: v('ten'), bd: v('bd'), kt: v('kt'), vong: v('vong')}; }).filter(b => b.ngay);
    }
    kiemOk(await Api.qt('luuThongTin', du)); Bao.tot('Đã lưu quy định chung.'); MH.thongTin();
  });
};
function dongBuoi(b) {
  const o = (k, w, ph) => '<td><input class="nhap" data-b="' + k + '" style="min-width:' + w + 'px" placeholder="' + (ph || '') + '" value="' + h(b[k] || '') + '"></td>';
  return '<tr>' + o('ngay', 90, '26/12') + o('ten', 90, 'Sáng') + o('bd', 80, '07:30') + o('kt', 80, '11:00') + o('vong', 120, '') + '<td><button class="nut nho vien-nguy" data-xoa-buoi type="button" aria-label="Xóa buổi">✕</button></td></tr>';
}

// ================= 5. NỘI DUNG THI ĐẤU =================
MH.noiDung = async function () {
  if (canDangNhap()) return;
  Khung.dat('noi-dung', 'Nội dung thi đấu'); choTai();
  const d = kiemOk(await Api.qt('noiDung', {}, {docDem: true}));
  const tt = x => x.theThuc === 'KO' ? 'Loại trực tiếp' + (x.h3 ? ' · tranh H3' : '') : x.theThuc === 'CD' ? 'Chấm điểm · ' + ((x.cd || {}).soGK || 5) + ' GK' + ((x.cd || {}).boCaoThap ? ' · bỏ cao / thấp' : '') : THE_THUC[x.theThuc] + (x.soBang ? ' · ' + x.soBang + ' bảng' : '');
  const khoang = (a, b, dv) => a == null && b == null ? '' : (a == null ? '≤ ' + b : b == null ? '≥ ' + a : a + ' – ' + b) + (dv || '');
  noi().innerHTML = baoCu(d) + tieuDeTrang('Nội dung thi đấu', '<select class="nhap" id="bo" style="width:auto"><option value="">＋ Thêm nhanh từ bộ chuẩn…</option>' + Object.keys(BO_CHUAN).map(m => '<option>' + h(m) + '</option>').join('') + '</select>' +
      '<button class="nut" id="phanLoai" title="Tạo tab sơ đồ / bảng cho từng nội dung từ danh sách VĐV">⚙ Phân loại nội dung</button><button class="nut chinh" id="them">＋ Thêm nội dung</button>', d.ds.length + ' nội dung') +
    '<div class="the">' + bangDuLieu([
      {ten: 'Nội dung', html: x => '<b>' + h(x.nd) + '</b>' + (x.mon ? '<div class="goi-y">' + h(x.mon) + '</div>' : '')},
      {ten: 'Giới tính', k: 'gt'}, {ten: 'Năm sinh', gt: x => khoang(x.nsTu, x.nsDen)}, {ten: 'Cân nặng', gt: x => khoang(x.cnTu, x.cnDen, ' kg')},
      {ten: 'Thể thức', gt: tt}, {ten: 'Sân', k: 'san'}, {ten: 'VĐV', so: 1, k: 'soVdv'},
      {ten: 'Trạng thái', html: x => [x.khoa ? '<span class="chip nau">🔒 Đã bốc thăm</span>' : x.daBoc ? '<span class="chip">Đã bốc thăm</span>' : x.coBang ? '<span class="chip">Đã chia bảng</span>' : x.coTab ? '<span class="chip lam">Có tab</span>' : '',
        x.canhBao ? '<span class="chip do">⚠ ' + h(x.canhBao) + '</span>' : '', x.goiYGop ? '<div class="goi-y">Gợi ý gộp với: <b>' + h(x.goiYGop) + '</b></div>' : ''].join(' ')},
      {ten: '', html: x => '<button class="nut nho" data-sua="' + h(x.nd) + '">Sửa</button> <button class="nut nho vien-nguy" data-xoa="' + h(x.nd) + '">Xóa</button>'}
    ], d.ds, {trong: 'Chưa có nội dung. Bấm “Thêm nội dung” hoặc chọn bộ chuẩn theo môn.'}) +
    '<p class="goi-y">Thể thức <b>chấm điểm (quyền)</b>: không có sơ đồ – nhập điểm từng giám khảo ở màn hình Sơ đồ thi đấu. Nội dung đã bốc thăm / chia bảng / có điểm không đổi thể thức được.</p></div>';
  const form = async x => {
    const o = x || {theThuc: 'KO', h3: false}, cd = o.cd || {soGK: 5, boCaoThap: true, toiDa: 10};
    let n;
    const sanChon = String(o.san || '').split(',').map(s => s.trim());
    const html = '<div class="luoi-form" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
      '<label class="o" style="grid-column:1/-1"><span>Tên nội dung *</span><input class="nhap" id="f_nd" value="' + h(o.nd || '') + '" placeholder="Nam 54kg"></label>' +
      '<label class="o"><span>Giới tính</span><select class="nhap" id="f_gt">' + ['', 'Nam', 'Nữ'].map(g => '<option' + (o.gt === g ? ' selected' : '') + '>' + g + '</option>').join('') + '</select></label>' +
      '<label class="o"><span>Năm sinh từ</span><input class="nhap" id="f_nsTu" inputmode="numeric" value="' + h(soHoacTrong(o.nsTu)) + '"></label><label class="o"><span>Năm sinh đến</span><input class="nhap" id="f_nsDen" inputmode="numeric" value="' + h(soHoacTrong(o.nsDen)) + '"></label>' +
      '<label class="o"><span>Cân từ (kg, trên)</span><input class="nhap" id="f_cnTu" inputmode="decimal" value="' + h(soHoacTrong(o.cnTu)) + '"></label><label class="o"><span>Cân đến (kg)</span><input class="nhap" id="f_cnDen" inputmode="decimal" value="' + h(soHoacTrong(o.cnDen)) + '"></label>' +
      '<label class="o"><span>Tối đa VĐV / đơn vị</span><input class="nhap" id="f_toiDa" inputmode="numeric" value="' + h(soHoacTrong(o.toiDa)) + '"></label>' +
      '<label class="o"><span>Thể thức</span><select class="nhap" id="f_tt">' + Object.keys(THE_THUC).map(k => '<option value="' + k + '"' + (o.theThuc === k ? ' selected' : '') + '>' + THE_THUC[k] + '</option>').join('') + '</select></label>' +
      '<label class="o"><span>Số bảng (bảng + LTT)</span><input class="nhap" id="f_soBang" inputmode="numeric" value="' + h(o.soBang || 2) + '"></label>' +
      '<label class="o"><span>Luật môn (vòng bảng)</span><input class="nhap" id="f_mon" list="dsLuat" value="' + h(o.mon || '') + '"><datalist id="dsLuat">' + d.dsLuat.map(m => '<option>' + h(m) + '</option>').join('') + '</datalist></label>' +
      '<label class="o-chon" style="grid-column:1/-1"><input type="checkbox" id="f_h3"' + (o.h3 ? ' checked' : '') + '> Có trận tranh hạng 3 (loại trực tiếp)</label>' +
      '<div class="o" id="f_cdKhung" style="grid-column:1/-1;' + (o.theThuc === 'CD' ? '' : 'display:none') + '"><span class="goi-y" style="font-weight:600">Chấm điểm</span><div class="hang">' +
        '<label class="o" style="margin:0"><span>Số giám khảo</span><select class="nhap" id="f_soGK">' + [3, 4, 5, 6, 7].map(n => '<option' + (Number(cd.soGK) === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
        '<label class="o" style="margin:0"><span>Điểm tối đa / giám khảo</span><input class="nhap" id="f_toiDa" inputmode="decimal" style="width:110px" value="' + h(cd.toiDa || 10) + '"></label>' +
        '<label class="o-chon"><input type="checkbox" id="f_boCT"' + (cd.boCaoThap !== false ? ' checked' : '') + '> Bỏ 1 điểm cao nhất và 1 thấp nhất (từ 5 giám khảo)</label>' +
        '<label class="o-chon"><input type="checkbox" id="f_dongH3"' + (cd.dongH3 ? ' checked' : '') + '> Hạng 3 và hạng 4 cùng nhận HCĐ</label></div></div>' +
      (d.coKeHoach && d.dsSan.length ? '<div class="o" style="grid-column:1/-1"><span class="goi-y" style="font-weight:600">Sân thi đấu</span><div class="hang">' + d.dsSan.map(s => '<label class="o-chon"><input type="checkbox" data-san="' + h(s) + '"' + (sanChon.includes(s) ? ' checked' : '') + '> ' + h(s) + '</label>').join('') + '</div></div>' : '') +
      '<label class="o" style="grid-column:1/-1"><span>Ghi chú</span><input class="nhap" id="f_ghiChu" value="' + h(o.ghiChu || '') + '"></label></div>';
    const tl = await hopThoai({tieuDe: x ? 'Sửa nội dung' : 'Thêm nội dung', html, rong: true, nut: [{chu: 'Hủy', gt: null}, {chu: 'Lưu', gt: 'LUU', kieu: 'chinh'}],
      khiMo: m => { n = m; $('#f_tt', m).onchange = () => { $('#f_cdKhung', m).style.display = $('#f_tt', m).value === 'CD' ? '' : 'none'; }; }});
    if (tl !== 'LUU') return;
    const v = k => $('#f_' + k, n).value.trim();
    const nd = {nd: v('nd'), ndCu: x ? x.nd : '', gt: v('gt'), nsTu: docSo(v('nsTu')), nsDen: docSo(v('nsDen')), cnTu: docSo(v('cnTu')), cnDen: docSo(v('cnDen')), toiDa: docSo(v('toiDa')),
      theThuc: v('tt'), soBang: docSo(v('soBang')), mon: v('mon'), h3: $('#f_h3', n).checked, ghiChu: v('ghiChu'),
      soGK: Number(v('soGK')), toiDa: docSo(v('toiDa')), boCaoThap: $('#f_boCT', n).checked, dongH3: $('#f_dongH3', n).checked};
    if (d.coKeHoach && d.dsSan.length) nd.san = $$('[data-san]', n).filter(c => c.checked).map(c => c.dataset.san).join(', ');
    if (!nd.nd) throw new Error('Nhập tên nội dung.');
    kiemOk(await Api.qt('luuNoiDung', {noiDung: nd})); Bao.tot('Đã lưu nội dung.'); MH.noiDung();
  };
  $('#them').onclick = () => form(null).catch(baoLoi);
  $('#phanLoai').onclick = e => dangChay(e.target, async () => { if (await chayChucNang('phanLoaiVdvChuanTheoAnh', {tieuDe: 'Phân loại nội dung'})) MH.noiDung(); });
  $('#bo').onchange = () => dangChay($('#bo'), async () => {
    const m = $('#bo').value; $('#bo').value = ''; if (!BO_CHUAN[m]) return;
    if (!(await xacNhan('Thêm bộ chuẩn ' + m + '?', BO_CHUAN[m].length + ' nội dung: ' + BO_CHUAN[m].map(x => x.nd).join(', ') + '.\nNội dung trùng tên sẽ bỏ qua.', 'Thêm'))) return;
    const r = kiemOk(await Api.qt('luuNhieuNoiDung', {ds: BO_CHUAN[m]})); Bao.tot('Đã thêm ' + r.them + ' nội dung' + (r.bo ? ', bỏ ' + r.bo + ' trùng' : '') + '.'); MH.noiDung();
  });
  noi().onclick = e => {
    const s = e.target.closest('[data-sua]'), x = e.target.closest('[data-xoa]');
    if (s) form(d.ds.find(z => z.nd === s.dataset.sua)).catch(baoLoi);
    if (x) dangChay(x, async () => {
      if (!(await xacNhan('Xóa nội dung?', 'Xóa “' + x.dataset.xoa + '” khỏi danh sách nội dung (chỉ xóa được khi chưa có VĐV).', 'Xóa', true))) return;
      kiemOk(await Api.qt('xoaNoiDung', {nd: x.dataset.xoa})); Bao.tot('Đã xóa.'); MH.noiDung();
    });
  };
};

// ================= 6. ĐƠN VỊ & DUYỆT =================
MH.donVi = async function () {
  if (canDangNhap()) return;
  Khung.dat('don-vi', 'Đơn vị & duyệt'); choTai();
  const [d, dk, cd] = await Promise.all([Api.qt('donVi', {}, {docDem: true}), Api.qt('dsDangKy', {}, {docDem: true}), Api.qt('caiDat', {}, {docDem: true})]);
  kiemOk(d); kiemOk(dk); kiemOk(cd);
  const link = dk.ma ? linkWeb('/dk', {ma: dk.ma}) : '', moDK = (cd.caiDat.MO_DANG_KY || 'Không') === 'Có';
  // "Đã gửi" = đơn vị chưa chốt (còn sửa được). Hết hạn / BTC khóa đăng ký: phiếu chưa chốt cũng hiện để BTC duyệt.
  const choCaNhap = dk.quaHan || !moDK;
  const cho = dk.ds.filter(x => !/Đã duyệt|Trả về/.test(x.trangThai) && (x.trangThai !== 'Đã gửi' || choCaNhap));
  Khung.datDem('don-vi', cho.length);
  const mauTT = {'Đã nộp': 'vang', 'Đã duyệt': 'xanh', 'Trả về': 'do', 'BTC nhập': 'nau', 'Chưa đăng ký': ''};
  noi().innerHTML = baoCu(d) + tieuDeTrang('Đơn vị & duyệt', '<button class="nut" id="kiemTra">🔎 Tự kiểm tra</button><button class="nut" id="nhapF">⤒ Nhập Excel / dán</button><button class="nut chinh" id="themVdv">＋ BTC nhập VĐV</button>', d.ds.length + ' đơn vị') +
    '<div class="the"><div class="hang"><h2 class="gian" style="margin:0">Đăng ký online</h2>' + (moDK ? (dk.quaHan ? '<span class="chip do">Đã quá hạn</span>' : '<span class="chip xanh">Đang mở</span>') : '<span class="chip do">Đã khóa</span>') + '</div>' +
      (link ? '<div class="hang" style="align-items:flex-start;margin-top:10px"><div class="qr" style="background:#fff;padding:6px;border:1px solid var(--vien);border-radius:10px">' + qrSvg(link, 150) + '</div><div class="gian" style="min-width:240px">' +
        '<input class="nhap" readonly value="' + h(link) + '" id="linkDK"><div class="hang" style="margin-top:8px"><button class="nut nho chinh" id="chepDK">📋 Chép link</button><a class="nut nho" target="_blank" rel="noopener" href="' + h(link) + '">Mở thử ↗</a><button class="nut nho vien-nguy" id="doiLink">Đổi link</button></div>' +
        '<div class="hang" style="margin-top:10px"><label class="o" style="margin:0"><span>Hạn chót (dd/MM/yyyy HH:mm)</span><input class="nhap" id="han" value="' + h(cd.caiDat.HAN_DANG_KY || '') + '" style="max-width:220px"></label>' +
        '<button class="nut nho" id="luuHan" style="align-self:flex-end">Lưu hạn</button><button class="nut nho ' + (moDK ? 'nguy' : 'chinh') + '" id="khoaDK" style="align-self:flex-end">' + (moDK ? '🔒 Khóa đăng ký' : '🔓 Mở đăng ký') + '</button></div></div></div>'
        : '<p>Chưa có link đăng ký. <button class="nut chinh nho" id="taoLink">Tạo link đăng ký</button></p>') + '</div><div id="dkHS"></div>' +
    '<div class="the"><h2>Đơn vị</h2>' + bangDuLieu([
      {ten: 'Đơn vị', html: x => '<b>' + h(x.ten) + '</b>'}, {ten: 'Người phụ trách', k: 'lienHe'}, {ten: 'SĐT', k: 'sdt'}, {ten: 'VĐV', so: 1, k: 'soVdv'},
      {ten: 'Chờ duyệt', so: 1, html: x => x.cho ? '<b style="color:var(--nhan)">' + x.cho + '</b>' : ''},
      {ten: 'Trạng thái', html: x => '<span class="chip ' + (mauTT[x.trangThai] || '') + '">' + h(x.trangThai) + '</span>' + (x.lucCuoi ? '<div class="goi-y">' + h(x.lucCuoi) + '</div>' : '')},
      {ten: '', html: x => x.cho || (choCaNhap && x.gui) ? '<button class="nut nho chinh" data-duyet-dv="' + h(x.ten) + '">Duyệt cả đơn vị</button> <button class="nut nho vien-nguy" data-tra-dv="' + h(x.ten) + '">Trả về</button>' : ''}
    ], d.ds, {trong: 'Chưa có đơn vị.'}) + '</div>' +
    '<div class="the"><h2>Phiếu chờ duyệt (' + cho.length + ')</h2>' + (choCaNhap ? '' : '<p class="goi-y">Chỉ hiện phiếu của đơn vị đã <b>chốt</b>. Phiếu đơn vị còn đang sửa hiện ở “Hồ sơ đơn vị” và tự vào đây khi hết hạn / khóa đăng ký.</p>') + bangDuLieu([
      {ten: 'Gửi lúc', html: x => h(x.luc) + (x.trangThai === 'Đã gửi' ? '<div><span class="chip vang">Chưa chốt</span></div>' : '')}, {ten: 'Đơn vị', k: 'dv'}, {ten: 'Họ và tên', html: x => '<b>' + h(x.ten) + '</b>'}, {ten: 'Nội dung', k: 'nd'}, {ten: 'Giới tính', k: 'gt'},
      {ten: 'Ngày sinh', so: 1, gt: x => x.ngaySinh || x.ns}, {ten: 'Cân', so: 1, k: 'cn'}, {ten: 'Kiểm tra', html: x => x.kt ? '<span class="chip vang">' + h(x.kt) + '</span>' : ''},
      {ten: '', html: x => '<button class="nut nho chinh" data-duyet="' + x.dong + '">Duyệt</button> <button class="nut nho vien-nguy" data-tra="' + x.dong + '">Trả về</button>'}
    ], cho, {trong: 'Không có phiếu chờ duyệt.'}) + '</div><div id="kqKiem"></div>';
  if (!d._cu) MHDK.ganHoSo($('#dkHS'), dk.ds).catch(baoLoi);
  const traVe = async (du, b) => {
    const t = await hopThoai({tieuDe: 'Trả về', noiDung: 'Lý do trả về (đơn vị sẽ thấy khi mở lại link đăng ký):', nhap: '', nut: [{chu: 'Hủy', gt: null}, {chu: 'Trả về', gt: 'OK', kieu: 'nguy'}]});
    if (!t || t.nut !== 'OK') return;
    if (!t.chu.trim()) throw new Error('Nhập lý do trả về.');
    const coHoSo = du.dv && (d.ds.find(x => x.ten === du.dv) || {}).hoSo;
    if (coHoSo) { const r = kiemOk(await Api.qt('suaHoSo', {dv: du.dv, viec: 'traVe', lyDo: t.chu.trim()})); await MHDK.linkMoi(d.ds.find(x => x.ten === du.dv) || {ten: du.dv}, r.maDV); MH.donVi(); return; } // mở lại cho đơn vị sửa (link mới)
    else kiemOk(await Api.qt(du.dv ? 'duyetDonVi' : 'duyetDangKy', Object.assign(du, {trangThai: 'Trả về', lyDo: t.chu.trim()})));
    Bao.tot(coHoSo ? 'Đã trả về – đơn vị sửa được qua link riêng.' : 'Đã trả về.'); MH.donVi();
  };
  noi().onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.duyet) dangChay(b, async () => { const r = kiemOk(await Api.qt('duyetDangKy', {dong: Number(b.dataset.duyet), trangThai: 'Đã duyệt'})); Bao.tot('Đã duyệt' + (r.themThamDu ? ', thêm ' + r.themThamDu + ' VĐV.' : '.')); MH.donVi(); });
    if (b.dataset.tra) dangChay(b, () => traVe({dong: Number(b.dataset.tra)}));
    if (b.dataset.duyetDv) dangChay(b, async () => {
      if (!(await xacNhan('Duyệt cả đơn vị?', 'Duyệt mọi phiếu đang chờ của “' + b.dataset.duyetDv + '”.', 'Duyệt'))) return;
      const r = kiemOk(await Api.qt('duyetDonVi', {dv: b.dataset.duyetDv, trangThai: 'Đã duyệt'})); Bao.tot('Đã duyệt, thêm ' + (r.themThamDu || 0) + ' VĐV.'); MH.donVi();
    });
    if (b.dataset.traDv) dangChay(b, () => traVe({dv: b.dataset.traDv}));
  };
  const caiDK = async o => { kiemOk(await Api.qt('luuCaiDat', {caiDat: o})); Bao.tot('Đã lưu.'); MH.donVi(); };
  const tl = $('#taoLink'); if (tl) tl.onclick = () => dangChay(tl, async () => { kiemOk(await Api.qt('linkDangKy')); if (!moDK) await Api.qt('luuCaiDat', {caiDat: {MO_DANG_KY: 'Có'}}); MH.donVi(); });
  if (link) {
    $('#chepDK').onclick = () => chep(link);
    $('#doiLink').onclick = e => dangChay(e.target, async () => { if (await xacNhan('Đổi link đăng ký?', 'Link cũ (và mã QR cũ) không dùng được nữa.', 'Đổi link', true)) { kiemOk(await Api.qt('linkDangKy', {taoMoi: true})); MH.donVi(); } });
    $('#luuHan').onclick = e => dangChay(e.target, () => caiDK({HAN_DANG_KY: $('#han').value.trim()}));
    $('#khoaDK').onclick = e => dangChay(e.target, () => caiDK({MO_DANG_KY: moDK ? 'Không' : 'Có'}));
  }
  $('#themVdv').onclick = () => formVdv(null, {dsND: [], dsDV: d.ds.map(x => x.ten)}).then(ok => ok && MH.donVi()).catch(baoLoi);
  $('#nhapF').onclick = () => NhapDS.mo().catch(baoLoi);
  $('#kiemTra').onclick = e => dangChay(e.target, async () => {
    const r = kiemOk(await Api.qt('kiemTraVdv'));
    $('#kqKiem').innerHTML = '<div class="the"><h2>Tự kiểm tra ' + r.tong + ' VĐV</h2>' + (r.ds.length ? bangDuLieu([{ten: 'Họ và tên', html: x => '<b>' + h(x.ten) + '</b>'}, {ten: 'Đơn vị', k: 'dv'}, {ten: 'Nội dung', k: 'nd'},
      {ten: 'Vấn đề', html: x => (x.loi || []).map(l => '<span class="chip do">' + h(l) + '</span>').join(' ')}], r.ds) : '<p>✅ Không phát hiện sai hạng cân, lứa tuổi, trùng tên hay thiếu thông tin.</p>') + '</div>';
    $('#kqKiem').scrollIntoView({behavior: 'smooth'});
  });
};
// Form thêm / sửa 1 VĐV (ghi tab Tham dự). Trả true khi đã lưu.
async function formVdv(x, goiY) {
  const o = x || {};
  let n;
  const html = '<label class="o"><span>Họ và tên VĐV / tên đội *</span><input class="nhap" id="f_ten" value="' + h(o.ten || '') + '"></label>' +
    '<label class="o"><span>Đơn vị</span><input class="nhap" id="f_dv" list="dsDV" value="' + h(o.dv || '') + '"><datalist id="dsDV">' + [...new Set(goiY.dsDV)].map(v => '<option>' + h(v) + '</option>').join('') + '</datalist></label>' +
    '<label class="o"><span>Nội dung *</span><input class="nhap" id="f_nd" list="dsND" value="' + h(o.nd || '') + '"><datalist id="dsND">' + [...new Set(goiY.dsND)].map(v => '<option>' + h(v) + '</option>').join('') + '</datalist></label>' +
    '<div class="hang"><label class="o gian"><span>Giới tính</span><select class="nhap" id="f_gt"><option></option><option' + (o.gt === 'Nam' ? ' selected' : '') + '>Nam</option><option' + (o.gt === 'Nữ' ? ' selected' : '') + '>Nữ</option></select></label>' +
    '<label class="o gian"><span>Năm sinh</span><input class="nhap" id="f_ns" inputmode="numeric" value="' + h(o.ns || '') + '"></label>' +
    '<label class="o gian"><span>Cân nặng (kg)</span><input class="nhap" id="f_cn" inputmode="decimal" value="' + h(o.cn || '') + '"></label></div>' +
    '<label class="o"><span>SĐT (không hiện ở trang công khai)</span><input class="nhap" id="f_sdt" inputmode="tel" value="' + h(o.sdt || '') + '"></label>';
  const tl = await hopThoai({tieuDe: x ? 'Sửa VĐV' : 'BTC nhập VĐV', html, nut: [{chu: 'Hủy', gt: null}, {chu: 'Lưu', gt: 'LUU', kieu: 'chinh'}], khiMo: m => { n = m; }});
  if (tl !== 'LUU') return false;
  const v = k => $('#f_' + k, n).value.trim();
  const du = {ten: v('ten'), dv: v('dv'), nd: v('nd'), gt: v('gt'), ns: v('ns'), cn: v('cn'), sdt: v('sdt')};
  if (!du.ten || !du.nd) throw new Error('Thiếu họ tên hoặc nội dung.');
  return luuVdvXacNhan(Object.assign(du, x ? {dong: x.dong, tenCu: x.ten, dvCu: x.dv, ndCu: x.nd} : {}));
}
// Ghi VĐV; nội dung đã bốc thăm → hỏi xác nhận (sơ đồ phải bốc lại / sửa tay)
async function luuVdvXacNhan(du) {
  let r = await Api.qt('luuVdv', du);
  if (r.canXacNhan) {
    if (!(await xacNhan('Nội dung đã bốc thăm', r.loi + '', 'Vẫn tiếp tục', true))) return false;
    r = await Api.qt('luuVdv', Object.assign(du, {xacNhan: true}));
  }
  kiemOk(r); Bao.tot(du.xoa ? 'Đã rút tên.' : r.trung ? 'VĐV này đã có (trùng tên + đơn vị + nội dung).' : 'Đã lưu.');
  return true;
}

// ================= 7. DANH SÁCH THEO NỘI DUNG =================
MH.danhSach = async function () {
  if (canDangNhap()) return;
  Khung.dat('danh-sach', 'Danh sách theo nội dung'); choTai();
  const d = kiemOk(await Api.qt('dsVdv', {}, {docDem: true}));
  const dem = {}; d.ds.forEach(x => { dem[x.nd] = (dem[x.nd] || 0) + 1; });
  const dsND = [...new Set(d.noiDung.concat(Object.keys(dem)))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'vi', {numeric: true}));
  let chon = Dieu.thamSo().get('nd') || Luu.doc('dsNd', '') || dsND[0] || '';
  if (chon !== '*' && !dsND.includes(chon)) chon = dsND[0] || '*';
  const thieu = dsND.filter(n => (dem[n] || 0) < 2);
  noi().innerHTML = baoCu(d) + tieuDeTrang('Danh sách theo nội dung', '<button class="nut" id="nhapF">⤒ Nhập Excel / dán</button><button class="nut" data-in>⎙ In danh sách cân</button><button class="nut chinh" id="them">＋ Thêm VĐV</button>', d.ds.length + ' VĐV / đội · ' + dsND.length + ' nội dung') +
    (thieu.length ? '<div class="hang-cho khong-in">⚠️ Nội dung chưa đủ người (dưới 2): ' + thieu.map(n => '<b>' + h(n) + '</b> (' + (dem[n] || 0) + ')').join(', ') + '</div>' : '') +
    '<div class="tab-con khong-in">' + [['*', 'Tất cả (' + d.ds.length + ')']].concat(dsND.map(n => [n, n + ' (' + (dem[n] || 0) + ')'])).map(([k, t]) => '<button data-nd="' + h(k) + '" class="' + (chon === k ? 'dang' : '') + '">' + h(t) + '</button>').join('') + '</div>' +
    '<div class="the"><div class="hang khong-in" style="margin-bottom:8px"><input class="nhap gian" id="tim" placeholder="🔍 Tìm tên, đơn vị…"></div><div id="inCan"></div></div>';
  const ve = () => {
    const t = khongDau($('#tim').value), ds = d.ds.filter(x => (chon === '*' || x.nd === chon) && (!t || khongDau(x.ten + ' ' + x.dv).includes(t)))
      .sort((a, b) => a.dv.localeCompare(b.dv, 'vi') || a.ten.localeCompare(b.ten, 'vi'));
    $('#inCan').innerHTML = '<h2 style="text-align:center">DANH SÁCH CÂN – ' + h(chon === '*' ? 'TẤT CẢ NỘI DUNG' : chon.toUpperCase()) + '</h2><p class="goi-y" style="text-align:center">' + h((Giai.dang() || {}).ten || '') + ' · ' + ds.length + ' VĐV</p>' +
      bangDuLieu([{ten: 'STT', so: 1, gt: x => ds.indexOf(x) + 1}, {ten: 'Họ và tên', html: x => '<b>' + h(x.ten) + '</b>'}, {ten: 'Đơn vị', k: 'dv'}].concat(chon === '*' ? [{ten: 'Nội dung', k: 'nd'}] : [])
        .concat([{ten: 'Năm sinh', so: 1, k: 'ns'}, {ten: 'Cân đăng ký', so: 1, k: 'cn'}, {ten: 'Cân thực tế', html: () => '<span style="display:inline-block;min-width:70px;border-bottom:1px dotted #999">&nbsp;</span>'},
          {ten: '', html: x => '<span class="khong-in"><button class="nut nho" data-chuyen="' + x.dong + '">Chuyển</button> <button class="nut nho" data-sua="' + x.dong + '">Sửa</button> <button class="nut nho vien-nguy" data-rut="' + x.dong + '">Rút tên</button></span>'}]), ds, {trong: 'Chưa có VĐV trong nội dung này.'});
  };
  $('#tim').addEventListener('input', ve); ve();
  const lay = b => d.ds.find(x => x.dong === Number(b));
  noi().onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.nd !== undefined && b.closest('.tab-con')) { chon = b.dataset.nd; Luu.ghi('dsNd', chon); $$('.tab-con button').forEach(x => x.classList.toggle('dang', x === b)); return ve(); }
    if (b.dataset.sua) formVdv(lay(b.dataset.sua), {dsND, dsDV: d.donVi.concat(d.ds.map(x => x.dv))}).then(ok => ok && MH.danhSach()).catch(baoLoi);
    if (b.dataset.rut) dangChay(b, async () => {
      const x = lay(b.dataset.rut);
      if (!(await xacNhan('Rút tên VĐV?', 'Rút “' + x.ten + '” (' + x.dv + ') khỏi nội dung ' + x.nd + '.', 'Rút tên', true))) return;
      if (await luuVdvXacNhan({dong: x.dong, tenCu: x.ten, dvCu: x.dv, ndCu: x.nd, ten: x.ten, dv: x.dv, nd: x.nd, xoa: true})) MH.danhSach();
    });
    if (b.dataset.chuyen) dangChay(b, async () => {
      const x = lay(b.dataset.chuyen); let n;
      const tl = await hopThoai({tieuDe: 'Chuyển nội dung', html: '<p>' + h(x.ten) + ' · ' + h(x.dv) + '<br>Đang ở: <b>' + h(x.nd) + '</b></p><select class="nhap" id="ndMoi">' + dsND.filter(z => z !== x.nd).map(z => '<option>' + h(z) + '</option>').join('') + '</select>',
        nut: [{chu: 'Hủy', gt: null}, {chu: 'Chuyển', gt: 'OK', kieu: 'chinh'}], khiMo: m => { n = m; }});
      if (tl !== 'OK') return;
      if (await luuVdvXacNhan({dong: x.dong, tenCu: x.ten, dvCu: x.dv, ndCu: x.nd, ten: x.ten, dv: x.dv, nd: $('#ndMoi', n).value, gt: x.gt, ns: x.ns, cn: x.cn, sdt: x.sdt})) MH.danhSach();
    });
  };
  $('#them').onclick = () => formVdv(chon !== '*' ? {nd: chon} : null, {dsND, dsDV: d.donVi.concat(d.ds.map(x => x.dv))}).then(ok => ok && MH.danhSach()).catch(baoLoi);
  $('#nhapF').onclick = () => NhapDS.mo().catch(baoLoi);
};

// ================= 8. SƠ ĐỒ THI ĐẤU (+ vòng bảng) =================
MH.soDo = async function () {
  if (canDangNhap()) return;
  Khung.dat('so-do', 'Sơ đồ thi đấu'); choTai();
  const tq = kiemOk(await Api.qt('tongQuan', {}, {docDem: true}));
  const ds = tq.noiDung;
  if (!ds.length) {
    noi().innerHTML = tieuDeTrang('Sơ đồ thi đấu') + '<div class="the chua-cap"><b>Chưa có sơ đồ nào</b>Khai nội dung và nhận đăng ký, rồi bấm “Phân loại nội dung” để tạo tab cho từng nội dung.<div style="margin-top:12px"><a class="nut chinh" href="#/noi-dung">Đến Nội dung thi đấu</a></div></div>' +
      (tq.vongBangChuaChia.length ? '<div class="the">Vòng bảng chưa chia: ' + tq.vongBangChuaChia.map(x => h(x.nd)).join(', ') + ' <button class="nut nho phu" id="chiaBang">Chia bảng</button></div>' : '');
    const cb = $('#chiaBang'); if (cb) cb.onclick = () => dangChay(cb, async () => { if (await chayChucNang('chiaBangVaLapLich', {tieuDe: 'Chia bảng'})) MH.soDo(); });
    return;
  }
  let tab = Dieu.thamSo().get('nd') || Luu.doc('sdTab.' + (Giai.dang() || {}).g, '');
  if (!ds.some(x => x.tab === tab)) tab = ds[0].tab;
  Luu.ghi('sdTab.' + (Giai.dang() || {}).g, tab);
  const x = ds.find(z => z.tab === tab);
  const chonND = '<label class="chon-nd"><span>Nội dung</span><select id="chonNd">' + ds.map(z => '<option value="' + h(z.tab) + '"' + (z.tab === tab ? ' selected' : '') + '>' + h(z.tab) + (z.soVdv != null ? ' · ' + z.soVdv + ' VĐV' : '') + '</option>').join('') + '</select></label>';
  const ganChon = () => { $('#chonNd').onchange = () => Dieu.toi('#/so-do?nd=' + encodeURIComponent($('#chonNd').value)); };
  if (x.loai === 'BANG') return MH.bang(tab, chonND, ganChon);
  if (x.loai === 'CD') return MH.chamDiem(tab, chonND, ganChon);
  noi().innerHTML = '<div class="thanh-cong-cu khong-in">' + chonND + '<div class="day" id="chip"></div><span id="nutSD"></span></div><div class="khung-sd"><div class="cuon-sd" id="vsd"><div class="goi-y" style="padding:20px">Đang tải sơ đồ…</div></div></div><div id="hc"></div>';
  ganChon();
  const d = kiemOk(await Api.qt('soDo', {tab}, {docDem: true}));
  const c = d.cau || {}, that = d.tran.filter(t => t.that), xong = that.filter(t => t.xong).length + (d.h3Bat && d.h3 && d.h3.diem ? 1 : 0), tong = that.length + (d.h3Bat && d.h3 && d.h3.that ? 1 : 0);
  const khoa = c.khoa && c.khoa.khoa, chuaCap = c.chuaCapSo;
  const iCK = d.tran.reduce((m, t, i) => (t.vong > (d.tran[m] || {vong: -1}).vong ? i : m), 0), soCK = String((d.nhan || [])[iCK] || '').trim(); // trận vòng cuối = chung kết
  $('#chip').innerHTML = '<div class="hang" style="gap:6px">' + baoCu(d) + '<span class="chip do">Loại trực tiếp</span>' + (c.gt ? '<span class="chip nau">' + h(c.gt) + '</span>' : '') +
    (c.san ? '<span class="chip lam">' + h(c.san) + '</span>' : '') + '<span class="chip vang">' + tong + ' trận · đã xong ' + xong + '</span>' +
    (soCK ? '<span class="chip">Chung kết: ' + h(/^\d+$/.test(soCK) ? 'Trận ' + soCK : soCK) + '</span>' : '') +
    '<span class="chip xanh">Tranh hạng 3: ' + (d.h3Bat ? 'Có' : 'Không') + '</span>' + (khoa ? '<span class="chip nau" title="' + h(c.khoa.ghiChu || '') + '">🔒 Đã khóa</span>' : '') +
    (c.bt && c.bt.length ? '<span class="chip">' + c.bt.length + ' VĐV</span>' : '') + '</div>';
  $('#nutSD').innerHTML = '<span class="hang"><button class="nut" id="soTay">✎ Nhập số thủ công</button><button class="nut ' + (chuaCap ? 'chinh' : 'nguy') + '" id="boc">⟳ ' + (chuaCap ? 'Bốc thăm cấp số' : 'Bốc thăm lại') + '</button>' +
    (!chuaCap ? '<button class="nut" id="khoa">' + (khoa ? '🔓 Mở khóa' : '🔒 Khóa sơ đồ') + '</button>' : '') + '<button class="nut" id="pdf" title="Xuất PDF qua Google Sheets (lưu Drive)">PDF</button><button class="nut nau" data-in>⎙ In A4 ngang</button></span>';
  SoDo.ve($('#vsd'), d, {khiBam: id => MH.nhapKq(tab, id, d).catch(baoLoi)});
  $('#hc').innerHTML = SoDo.theHuyChuong(d) + '<p class="goi-y khong-in">Bấm vào ô trận (khung có tên) để nhập / sửa / hủy kết quả. Điện thoại: hai ngón tay để phóng to sơ đồ. ' +
    (khoa ? 'Khóa: ' + h(c.khoa.ghiChu || '') + '.' : '') + '</p>';
  const goBocLai = async (tieuDe) => {
    const t = await hopThoai({tieuDe, noiDung: 'Sơ đồ đã khóa sau khi bốc thăm. Bốc lại sẽ XÓA sơ đồ và kết quả hiện có của nội dung này.\nGõ BỐC LẠI để xác nhận:', nhap: '', nut: [{chu: 'Hủy', gt: null}, {chu: 'Xác nhận', gt: 'OK', kieu: 'nguy'}]});
    return t && t.nut === 'OK' ? t.chu.trim() : null;
  };
  $('#boc').onclick = e => dangChay(e.target, async () => {
    let r = await Api.qt('bocTham', {tab});
    if (!r.ok && r.canGo) { const g = await goBocLai('Bốc thăm lại'); if (g == null) return; r = await Api.qt('bocTham', {tab, xacNhan: g}); }
    kiemOk(r); Bao.tot('✅ Đã bốc thăm và khóa sơ đồ.'); MH.soDo();
  });
  const k = $('#khoa'); if (k) k.onclick = () => dangChay(k, async () => {
    if (khoa) { const g = await goBocLai('Mở khóa sơ đồ'); if (g == null) return; kiemOk(await Api.qt('khoaSoDo', {tab, xacNhan: g})); }
    else kiemOk(await Api.qt('khoaSoDo', {tab, khoa: true}));
    MH.soDo();
  });
  $('#pdf').onclick = e => dangChay(e.target, async () => moLienKet(kiemOk(await Api.qt('inAn', {loai: 'soDo', tab}, {cho: 180000})), 'In sơ đồ PDF'));
  $('#soTay').onclick = e => dangChay(e.target, async () => {
    if (!c.bt || !c.bt.length) throw new Error('Nội dung chưa có VĐV trong tab sơ đồ. Chạy “Phân loại nội dung” trước.');
    let n;
    const tl = await hopThoai({tieuDe: 'Nhập số thủ công – ' + tab, rong: true, html: '<p class="goi-y">Gõ số bốc thăm (1–32) cho từng VĐV, không trùng. VĐV được đặt vào sơ đồ theo vị trí số như khi bốc thăm.</p>' +
      '<div class="bang-cuon"><table class="ds"><thead><tr><th>Họ và tên</th><th>Đơn vị</th><th>Số</th></tr></thead><tbody>' + c.bt.map(z => '<tr><td><b>' + h(z.ten) + '</b></td><td>' + h(z.dv) + '</td><td><input class="nhap" style="width:80px" inputmode="numeric" data-dong="' + z.dong + '" value="' + h(z.so || '') + '"></td></tr>').join('') + '</tbody></table></div>' +
      (khoa || !chuaCap ? '<label class="o" style="margin-top:10px"><span>Sơ đồ đã có số – gõ BỐC LẠI để ghi đè</span><input class="nhap" id="goBL"></label>' : ''),
      nut: [{chu: 'Hủy', gt: null}, {chu: 'Cấp số', gt: 'OK', kieu: 'chinh'}], khiMo: m => { n = m; }});
    if (tl !== 'OK') return;
    const so = {}; $$('[data-dong]', n).forEach(i => { so[i.dataset.dong] = Number(i.value); });
    const g = $('#goBL', n);
    kiemOk(await Api.qt('capSoThuCong', {tab, so, xacNhan: g ? g.value.trim() : ''})); Bao.tot('✅ Đã cấp số và khóa sơ đồ.'); MH.soDo();
  });
};
// Nhập / sửa / hủy kết quả 1 trận (quản trị). Bảng: id = mã trận (A-1).
MH.nhapKq = async function (tab, id, d, laBang) {
  const t = laBang ? d.tran.find(x => x.ma === id) : id === 'H3' ? Object.assign({id: 'H3'}, d.h3) : d.tran.find(x => x.id === id);
  if (!t) return;
  const html = '<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;margin-bottom:12px">' +
    '<div style="background:#e3ecf7;padding:8px;border-radius:8px"><b>' + h(t.a) + '</b>' + (t.dva ? '<div class="goi-y">' + h(t.dva) + '</div>' : '') + '<div class="goi-y">Xanh</div></div><b>vs</b>' +
    '<div style="background:#fbe1e1;padding:8px;border-radius:8px"><b>' + h(t.b) + '</b>' + (t.dvb ? '<div class="goi-y">' + h(t.dvb) + '</div>' : '') + '<div class="goi-y">Đỏ</div></div></div>' +
    '<div class="goi-y" style="white-space:pre-wrap">' + h(d.huongDan || '') + '</div>';
  const cu = laBang ? t.kq : (t.diem || '');
  const tl = await hopThoai({tieuDe: (laBang ? 'Trận ' + id : 'Nhập kết quả') + ' – ' + (d.nd || tab), html, nhap: cu, goiY: laBang ? '2:1' : '3:1',
    nut: [{chu: 'Hủy', gt: null}].concat(cu ? [{chu: 'Hủy kết quả', gt: 'XOA', kieu: 'vien-nguy'}] : []).concat([{chu: 'Lưu', gt: 'OK', kieu: 'chinh'}])});
  if (!tl || !tl.nut) return;
  const gt = tl.nut === 'XOA' ? '' : tl.chu.trim();
  if (tl.nut === 'XOA' && !(await xacNhan('Hủy kết quả?', 'Xóa kết quả trận này (có ghi nhật ký, hoàn tác được ở Sao lưu & cập nhật → Nhật ký).', 'Hủy kết quả', true))) return;
  const maGui = maNgauNhien(), daThay = cu || '';
  let r = await Api.qt('nhapKetQua', {tab, id, giaTri: gt, daThay, maGui});
  if (r.xungDot) {
    if (!(await xacNhan('Trận đã bị người khác sửa', r.loi + '\n\nGhi đè bằng "' + (gt || 'trống') + '"?', 'Ghi đè', true))) { MH.soDo(); return; }
    r = await Api.qt('nhapKetQua', {tab, id, giaTri: gt, daThay: r.hienTai, maGui: maNgauNhien()});
  }
  if (r.canXacNhan) {
    if (!(await xacNhan('Xóa kết quả các trận sau?', (r.thongBao || 'Đổi kết quả này làm thay đổi người vào các trận sau. Các trận sau sẽ bị XÓA kết quả:') + '\n\n• ' + (r.ds || []).join('\n• '), 'Đổi & xóa trận sau', true))) return;
    r = await Api.qt('nhapKetQua', {tab, id, giaTri: gt, xacNhan: true, maGui: maNgauNhien()});
  }
  kiemOk(r); Bao.tot(r.khongDoi ? 'Không có gì thay đổi.' : '✅ Đã lưu.');
  MH.soDo();
};
MH.bang = async function (tab, chonND, ganChon) {
  noi().innerHTML = '<div class="thanh-cong-cu khong-in">' + chonND + '<div class="day"></div><span id="nutB"></span></div><div id="vb"><div class="the goi-y">Đang tải…</div></div>';
  ganChon();
  const d = kiemOk(await Api.qt('bang', {tab}, {docDem: true}));
  const tran = d.tran.slice().sort((a, b) => a.ma.localeCompare(b.ma, 'vi', {numeric: true}));
  $('#nutB').innerHTML = '<span class="hang">' + (d.tabLTT ? '<a class="nut" href="#/so-do?nd=' + encodeURIComponent(d.tabLTT) + '">Sơ đồ loại trực tiếp</a>' : '') +
    (d.theThuc === 'LTT' && d.tatCaXong ? '<button class="nut phu" id="ltt">➡ Chuyển vào loại trực tiếp</button>' : '') + '<button class="nut nau" data-in>⎙ In</button></span>';
  $('#vb').innerHTML = baoCu(d) + '<div class="hang" style="gap:6px;margin-bottom:10px"><span class="chip do">' + h(d.theThuc === 'VT' ? 'Vòng tròn' : d.theThuc === 'LTT' ? 'Vòng bảng + loại trực tiếp' : 'Vòng bảng') + '</span>' + (d.mon ? '<span class="chip">' + h(d.mon) + '</span>' : '') +
      '<span class="chip vang">' + tran.length + ' trận · đã xong ' + tran.filter(x => x.xong).length + '</span></div>' +
    d.bang.map(b => '<div class="the"><h2>' + (d.bang.length > 1 ? 'Bảng ' + h(b.ten) : 'Bảng xếp hạng') + ' ' + (b.xong ? '<span class="chip xanh">Xong</span>' : '') + '</h2>' +
      bangDuLieu([{ten: 'Hạng', so: 1, k: 'hang'}, {ten: 'VĐV / Đội', html: x => '<b>' + h(x.ten) + '</b><div class="goi-y">' + h(x.dv) + '</div>'}, {ten: 'Trận', so: 1, k: 'tr'},
        {ten: 'Thắng', so: 1, k: 't'}, {ten: 'Thua', so: 1, k: 'b'}, {ten: d.kieu === 'SET' ? 'Set' : 'Tỉ số', so: 1, gt: x => x.F + '-' + x.A}, {ten: 'Điểm', so: 1, html: x => '<b>' + h(x.diem) + '</b>'},
        {ten: 'Ghi chú', k: 'ghiChu'}], b.xep) + (b.canBoc ? '<p class="hang-cho">⚠️ ' + h(b.canBoc) + '</p>' : '') +
      '<h3 style="margin-top:12px">Các trận</h3>' + bangDuLieu([{ten: 'Trận', so: 1, k: 'ma'}, {ten: 'Đội 1', html: x => '<b>' + h(x.a) + '</b><div class="goi-y">' + h(x.dva) + '</div>'},
        {ten: 'Kết quả', so: 1, html: x => x.xong ? '<b>' + h(x.hien || x.kq) + '</b>' : '<span class="goi-y">—</span>'},
        {ten: 'Đội 2', html: x => '<b>' + h(x.b) + '</b><div class="goi-y">' + h(x.dvb) + '</div>'},
        {ten: '', html: x => x.a && x.b ? '<button class="nut nho khong-in" data-ma="' + h(x.ma) + '">' + (x.xong ? 'Sửa' : 'Nhập') + '</button>' : ''}],
        tran.filter(x => x.ma.split('-')[0] === b.ten)) + '</div>').join('');
  $('#vb').onclick = e => { const b = e.target.closest('[data-ma]'); if (b) MH.nhapKq(tab, b.dataset.ma, d, true).catch(baoLoi); };
  const l = $('#ltt'); if (l) l.onclick = () => dangChay(l, async () => { if (await chayChucNang('chuyenVaoLTT', {tab, tieuDe: 'Chuyển vào loại trực tiếp'})) MH.soDo(); });
};

// Chấm điểm (quyền): bảng điểm từng giám khảo, tổng, hạng, huy chương. Lưu từng dòng (kiểm xung đột theo "cập nhật").
MH.chamDiem = async function (tab, chonND, ganChon) {
  noi().innerHTML = '<div class="thanh-cong-cu khong-in">' + chonND + '<div class="day" id="cdChip"></div><span id="cdNut"></span></div><div id="cdVung"><div class="the goi-y">Đang tải…</div></div>';
  ganChon();
  const d = kiemOk(await Api.qt('chamDiem', {nd: tab}, {docDem: true})), c = d.cfg, ten = {v: 'Vàng', b: 'Bạc', d: 'Đồng'};
  $('#cdChip').innerHTML = '<div class="hang" style="gap:6px"><span class="chip do">Chấm điểm</span><span class="chip">' + c.soGK + ' giám khảo · tối đa ' + c.toiDa + '</span>' +
    (c.boCaoThap ? '<span class="chip lam">Bỏ 1 cao + 1 thấp</span>' : '') + '<span class="chip vang">Đã chấm ' + d.soDa + '/' + d.soVdv + '</span>' + (d.xong ? '<span class="chip xanh">Xong – có huy chương</span>' : '') + '</div>';
  $('#cdNut').innerHTML = '<span class="hang"><button class="nut" id="cdBoc">🎲 Bốc thứ tự thi</button><button class="nut nau" data-in>⎙ In bảng điểm</button></span>';
  const gk = Array.from({length: c.soGK}, (_, i) => i);
  $('#cdVung').innerHTML = '<div class="the"><h2 style="text-align:center">BẢNG ĐIỂM – ' + h(tab.toUpperCase()) + '</h2><p class="goi-y" style="text-align:center">' + h((Giai.dang() || {}).ten || '') + '</p>' +
    (d.ds.length ? '<div class="bang-cuon"><table class="ds bang-cd"><thead><tr><th>TT</th><th>Họ và tên / Đơn vị</th>' + gk.map(i => '<th>GK' + (i + 1) + '</th>').join('') + '<th>Tổng</th><th>Hạng</th><th class="khong-in"></th></tr></thead><tbody>' +
      d.ds.map((x, r) => '<tr data-r="' + r + '"' + (x.rut ? ' class="mo"' : '') + '><td>' + h(x.thuTu || '') + '</td><td><b>' + h(x.ten) + '</b><div class="goi-y">' + h(x.dv) + (x.rut ? ' · <span class="chip do">Đã rút tên</span>' : '') + '</div></td>' +
        gk.map(i => '<td><input class="nhap o-diem' + ((x.boDiem || []).includes(i) ? ' bo' : '') + '" inputmode="decimal" data-gk="' + i + '" value="' + h(x.diem[i]) + '"' + (x.rut ? ' disabled' : '') + ' aria-label="GK' + (i + 1) + ' ' + h(x.ten) + '"></td>').join('') +
        '<td class="so"><b>' + (x.tong == null ? '' : h(x.tong)) + '</b></td><td class="so">' + (x.hang ? (x.huy ? '<span class="huy ' + x.huy + '">' + x.hang + '</span>' : h(x.hang)) + (x.dongHang ? '<div class="goi-y" style="color:var(--nhan)">đồng hạng</div>' : '') : '') + '</td>' +
        '<td class="khong-in">' + (x.rut ? '' : '<button class="nut nho chinh" data-luu="' + r + '">Lưu</button>') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<p class="goi-y">Chưa có VĐV đăng ký nội dung này.</p>') +
    '<p class="goi-y khong-in">Gõ điểm rồi Enter để sang ô kế, Enter ở ô cuối là lưu dòng. Điểm gạch ngang là điểm bị bỏ (cao nhất / thấp nhất). Bằng tổng: xét tổng đầy đủ, rồi điểm cao nhất; vẫn bằng thì “đồng hạng” – BTC cho thi lại rồi sửa điểm.</p></div>' +
    (d.xong ? '<div class="the"><h2>Huy chương</h2>' + d.ds.filter(x => x.huy).sort((a, b) => a.hang - b.hang).map(x => '<div style="margin:6px 0"><span class="huy ' + x.huy + '">' + x.hang + '</span> <b>' + h(x.ten) + '</b> <span class="goi-y">· ' + h(x.dv) + ' · ' + ten[x.huy] + '</span></div>').join('') + '</div>' : '');
  const doi = {};
  const vung = $('#cdVung');
  vung.addEventListener('input', e => { const tr = e.target.closest('tr[data-r]'); if (tr && e.target.dataset.gk !== undefined) { doi[tr.dataset.r] = 1; tr.classList.add('doi'); } });
  const luu = async r => {
    const x = d.ds[r], tr = $('tr[data-r="' + r + '"]', vung), diem = $$('[data-gk]', tr).map(i => i.value.trim());
    const kq = await Api.qt('luuChamDiem', {nd: tab, ten: x.ten, dv: x.dv, diem, capNhat: x.capNhat});
    if (kq.xungDot) { await hopThoai({tieuDe: 'Điểm vừa bị sửa', noiDung: kq.loi}); return MH.soDo(); }
    kiemOk(kq); delete doi[r]; Bao.tot('Đã lưu điểm ' + x.ten + (kq.xong ? ' – nội dung đã chấm xong.' : '.')); MH.soDo();
  };
  vung.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.target.dataset.gk === undefined) return;
    e.preventDefault();
    const tr = e.target.closest('tr'), o = $$('[data-gk]', tr), i = o.indexOf(e.target);
    if (i < o.length - 1) o[i + 1].focus(); else dangChay($('[data-luu]', tr), () => luu(Number(tr.dataset.r)));
  });
  vung.onclick = e => { const b = e.target.closest('[data-luu]'); if (b) dangChay(b, () => luu(Number(b.dataset.luu))); };
  $('#cdBoc').onclick = e => dangChay(e.target, async () => {
    if (Object.keys(doi).length && !(await xacNhan('Có điểm chưa lưu', 'Bốc thứ tự sẽ tải lại bảng, điểm chưa lưu bị mất.', 'Vẫn bốc', true))) return;
    let r = await Api.qt('bocThuTuCD', {nd: tab});
    if (!r.ok && r.canGo) {
      const t = await hopThoai({tieuDe: 'Bốc lại thứ tự thi', noiDung: r.loi, nhap: '', nut: [{chu: 'Hủy', gt: null}, {chu: 'Xác nhận', gt: 'OK', kieu: 'nguy'}]});
      if (!t || t.nut !== 'OK') return;
      r = await Api.qt('bocThuTuCD', {nd: tab, xacNhan: t.chu.trim()});
    }
    kiemOk(r); Bao.tot('✅ Đã bốc thứ tự thi ' + r.so + ' VĐV.'); MH.soDo();
  });
};

// Nhập danh sách: Excel (.xlsx), CSV hoặc dán từ Excel. Tự nhận cột theo tiêu đề, cho chỉnh lại trước khi nhập.
const NhapDS = {
  COT: [['ten', 'Họ và tên *', /ho.*ten|^ten|van dong vien|vdv|doi/], ['dv', 'Đơn vị', /don vi|truong|clb|cau lac bo|tinh|huyen/], ['nd', 'Nội dung *', /noi dung|hang can|mon|hang muc/],
        ['gt', 'Giới tính', /gioi/], ['ns', 'Năm sinh', /nam sinh|ngay sinh|sinh/], ['cn', 'Cân nặng', /can nang|kg/], ['sdt', 'SĐT', /sdt|dien thoai|phone/]],
  async mo(d) {
    let n;
    const tl = await hopThoai({tieuDe: 'Nhập danh sách VĐV', rong: true, nut: [{chu: 'Đóng', gt: null}],
      html: '<p>Chọn file <b>Excel (.xlsx)</b> hoặc <b>CSV</b>, hoặc dán bảng từ Excel. Dòng đầu là tiêu đề cột.</p>' +
        '<div class="hang"><label class="nut chinh">📄 Chọn file<input type="file" id="nF" accept=".xlsx,.csv,.txt" hidden></label><span class="goi-y" id="nTen"></span></div>' +
        '<p class="goi-y">hoặc dán vào đây:</p><textarea class="nhap" id="nDan" placeholder="Họ và tên	Đơn vị	Nội dung	Giới tính	Năm sinh"></textarea>' +
        '<div class="hang" style="margin-top:8px"><button class="nut" id="nDoc">Đọc dữ liệu dán</button></div><div id="nXem"></div>',
      khiMo: m => { n = m; NhapDS._gan(m, d); }});
    void tl; void n;
  },
  _gan(m, d) {
    const xem = async bang => {
      bang = bang.filter(r => r.some(x => String(x).trim()));
      if (bang.length < 2) { $('#nXem', m).innerHTML = '<p class="goi-y">Không có dòng dữ liệu.</p>'; return; }
      const tieuDe = bang[0].map(x => khongDau(x)), map = {};
      this.COT.forEach(([k, , re]) => { const i = tieuDe.findIndex((t, j) => re.test(t) && !Object.values(map).includes(j)); if (i >= 0) map[k] = i; });
      const chon = k => '<select class="nhap" data-k="' + k + '" style="min-width:120px"><option value="-1">(không có)</option>' + bang[0].map((t, i) => '<option value="' + i + '"' + (map[k] === i ? ' selected' : '') + '>' + h(t || ('Cột ' + (i + 1))) + '</option>').join('') + '</select>';
      $('#nXem', m).innerHTML = '<h3 style="margin-top:14px">Ghép cột</h3><div class="luoi" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
        this.COT.map(([k, ten]) => '<label class="o"><span>' + ten + '</span>' + chon(k) + '</label>').join('') + '</div>' +
        '<p><b>' + (bang.length - 1) + '</b> dòng. Xem trước 5 dòng đầu:</p><div id="nTruoc"></div>' +
        '<div class="hang" style="margin-top:10px"><button class="nut chinh" id="nGui">Nhập vào tab Tham dự</button><span class="goi-y">Dòng trùng (tên + đơn vị + nội dung) tự bỏ qua.</span></div>';
      const layDs = () => {
        const mm = {}; $$('select[data-k]', m).forEach(s => { mm[s.dataset.k] = Number(s.value); });
        return bang.slice(1).map(r => { const o = {}; this.COT.forEach(([k]) => { o[k] = mm[k] >= 0 ? String(r[mm[k]] == null ? '' : r[mm[k]]).trim() : ''; }); return o; }).filter(o => o.ten || o.nd);
      };
      const truoc = () => { $('#nTruoc', m).innerHTML = bangDuLieu(this.COT.map(([k, ten]) => ({ten, k})), layDs().slice(0, 5)); };
      $$('select[data-k]', m).forEach(s => s.onchange = truoc); truoc();
      $('#nGui', m).onclick = e => dangChay(e.target, async () => {
        const ds = layDs(), thieu = ds.filter(o => !o.ten || !o.nd).length;
        if (thieu && !(await xacNhan('Có dòng thiếu dữ liệu', thieu + ' dòng thiếu họ tên hoặc nội dung sẽ bị bỏ qua. Tiếp tục?', 'Tiếp tục'))) return;
        let them = 0, trung = 0, loi = [];
        for (let i = 0; i < ds.length; i += 300) {
          let r;
          try { r = await Api.qt('nhapVdv', {ds: ds.slice(i, i + 300)}); if (!r.ok) throw new Error(r.loi); }
          catch (x) { // các lô trước đã ghi; nhập lại cả file vẫn an toàn vì dòng trùng tự bỏ qua
            throw new Error(x.message + (i ? '\nĐã nhập xong ' + i + '/' + ds.length + ' dòng (thêm ' + them + '). Nhập lại cả file: dòng đã có sẽ tự bỏ qua.' : ''));
          }
          them += r.them; trung += r.trung; loi = loi.concat(r.loiChiTiet || []);
        }
        m.remove();
        await hopThoai({tieuDe: 'Đã nhập', noiDung: 'Thêm ' + them + ' dòng vào tab Tham dự.' + (trung ? '\nBỏ ' + trung + ' dòng trùng.' : '') + (loi.length ? '\nLỗi:\n• ' + loi.slice(0, 15).join('\n• ') : '') +
          '\n\nBước tiếp: Nội dung thi đấu → Phân loại nội dung.'});
        Dieu.chay();
      });
    };
    $('#nF', m).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      $('#nTen', m).textContent = f.name;
      try {
        if (/\.xlsx$/i.test(f.name)) {
          const o = await DocXlsx.docXlsx(await f.arrayBuffer());
          let ten = o.tenSheet[0];
          if (o.tenSheet.length > 1) {
            const ch = await hopThoai({tieuDe: 'Chọn trang tính', html: '<select class="nhap" id="chS">' + o.tenSheet.map(t => '<option>' + h(t) + '</option>').join('') + '</select>',
              nut: [{chu: 'Chọn', gt: 'OK', kieu: 'chinh'}], khiMo: x => { x._v = () => $('#chS', x).value; window._hopS = x; }});
            if (ch === 'OK') ten = window._hopS._v();
          }
          await xem(o.sheets[ten] || []);
        } else await xem(this.docCsv(await f.text()));
      } catch (x) { Bao.loi('Không đọc được file: ' + x.message); }
    };
    $('#nDoc', m).onclick = () => xem(this.docCsv($('#nDan', m).value));
  },
  docCsv(chu) {
    chu = String(chu || '').replace(/^\uFEFF/, '');
    const dong1 = chu.split(/\r?\n/)[0] || '', ngan = dong1.includes('\t') ? '\t' : (dong1.split(';').length > dong1.split(',').length ? ';' : ',');
    const out = []; let r = [], o = '', ng = false;
    for (let i = 0; i < chu.length; i++) {
      const c = chu[i];
      if (ng) { if (c === '"') { if (chu[i + 1] === '"') { o += '"'; i++; } else ng = false; } else o += c; continue; }
      if (c === '"' && o === '') ng = true;
      else if (c === ngan) { r.push(o); o = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && chu[i + 1] === '\n') i++; r.push(o); out.push(r); r = []; o = ''; }
      else o += c;
    }
    if (o !== '' || r.length) { r.push(o); out.push(r); }
    return out;
  }
};
