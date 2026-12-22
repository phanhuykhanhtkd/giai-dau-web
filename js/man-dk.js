/* Quản trị đăng ký đơn vị (web 2.1):
 * - Thông tin & điều lệ: tải điều lệ Word / đọc điều lệ PDF → gợi ý hạn, lệ phí, hạng cân (Áp dụng); mẫu đăng ký BTC (.docx / .xlsx) tự nhận diện cột, ô ảnh;
 *   bảng tin. - Đơn vị & duyệt: hồ sơ đơn vị, link riêng (chép / QR / cấp mới), trả về để sửa, lệ phí, thủ tục, tải danh sách theo mẫu, tổng hợp toàn giải.
 * - Kiểm tra & cân (màn hình mới) + biên bản cân. - In ấn: thẻ VĐV (8 thẻ / A4, ảnh, QR), tải toàn bộ ảnh (.zip). */
'use strict';
const MHDK = {};
const b64TuByte = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const byteTuB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const VDV_MAU = [{ten: 'Nguyễn Văn An', gt: 'Nam', ngaySinh: '05/06/2011', nd: 'Nam 45kg', cn: '44', dinhDanh: '0912xxxxxxxx', dai: 'Đai xanh'}, {ten: 'Trần Thị Bình', gt: 'Nữ', ngaySinh: '12/09/2012', nd: 'Nữ 42kg', cn: '41'}, {ten: 'Lê Hoàng Cường', gt: 'Nam', ngaySinh: '20/01/2010', nd: 'Nam 51kg', cn: '50'}];

// Mẫu đang dùng (quản trị): {buf, cauHinh, loai, chuan, ten}
MHDK.mau = async function (cd) {
  let ch = {}; try { ch = JSON.parse((cd || {}).DK_MAU || '{}') || {}; } catch (e) {}
  const r = ch.loai ? await Api.qt('dkMauQt') : null;
  if (r && r.ok && r.coMau && r.duLieu) return {buf: byteTuB64(r.duLieu), cauHinh: ch, loai: r.loai, chuan: false, ten: ch.ten || r.ten};
  const g = Giai.dang();
  return {buf: MauDK.taoMauChuan({ten: (cd && cd.TEN_GIAI) || (g && g.ten) || ''}, {coAnh: (ch.batBuoc || []).includes('anh'), dinhDanh: (ch.batBuoc || []).includes('dinhDanh'), dai: (ch.batBuoc || []).includes('dai')}), cauHinh: {}, loai: 'docx', chuan: true, ten: 'Mẫu chuẩn'};
};

// ================= THÔNG TIN & ĐIỀU LỆ: điều lệ Word, đọc điều lệ, mẫu đăng ký, bảng tin =================
MHDK.ganThongTin = async function (el, d) {
  const cdR = kiemOk(await Api.qt('caiDat')), cd = cdR.caiDat;
  let ch = {}; try { ch = JSON.parse(cd.DK_MAU || '{}') || {}; } catch (e) {}
  const nhanTruong = Object.keys(MauDK.TRUONG).map(k => [k, MauDK.TRUONG[k]]);
  el.innerHTML = '<div class="the"><h2>📄 Điều lệ Word & tự đọc điều lệ</h2><p class="goi-y">Tải điều lệ bản Word (.docx): đơn vị tải được từ trang đăng ký; hệ thống tự đọc <b>hạn đăng ký, lệ phí, hạng cân, độ tuổi</b> và tìm <b>mẫu đăng ký kèm theo</b> trong điều lệ. Điều lệ chỉ có PDF: bấm “Đọc điều lệ PDF”.</p>' +
      '<div class="hang"><label class="nut chinh">⤒ Tải điều lệ Word (.docx)<input type="file" id="dlDocx" accept=".docx" hidden></label>' + (cd.DIEU_LE_DOCX ? '<a class="nut" target="_blank" rel="noopener" href="' + h(cd.DIEU_LE_DOCX) + '">📄 Xem bản Word đã tải ↗</a>' : '') +
      '<button class="nut" id="dlPdf"' + (cd.DIEU_LE_PDF ? '' : ' disabled title="Chưa tải PDF điều lệ"') + '>🔎 Đọc điều lệ PDF</button><label class="nut">🔎 Đọc thử 1 file Word (không tải lên)<input type="file" id="dlThu" accept=".docx" hidden></label></div><div id="dlGoiY"></div></div>' +
    '<div class="the" id="mauThe"><div class="hang"><h2 class="gian" style="margin:0">🧾 Mẫu đăng ký của Ban tổ chức</h2><span class="chip ' + (ch.loai ? 'xanh' : '') + '">' + (ch.loai ? 'Đang dùng: ' + h(ch.ten || ch.loai.toUpperCase()) : 'Đang dùng mẫu chuẩn') + '</span></div>' +
      '<p class="goi-y">Tải mẫu Word (.docx) hoặc Excel (.xlsx) có bảng danh sách VĐV. Hệ thống tự nhận cột (họ tên, ngày sinh, Nam / Nữ, nội dung, cân nặng, số định danh, đai, <b>ô dán ảnh</b>…), đơn vị đăng ký trên web và tải về đúng mẫu này để in, ký, gửi BTC.</p>' +
      '<div class="hang"><label class="nut chinh">⤒ Tải mẫu mới (.docx / .xlsx)<input type="file" id="mauTep" accept=".docx,.xlsx" hidden></label><button class="nut" id="mauSua"' + (ch.loai ? '' : ' disabled') + '>✎ Sửa nhận diện cột</button>' +
      '<button class="nut" id="mauChuan">⬇ Tải mẫu chuẩn (Word)</button>' + (ch.loai ? '<button class="nut vien-nguy" id="mauBo">Bỏ mẫu – dùng mẫu chuẩn</button>' : '') + '</div>' +
      (ch.loai ? '' : '<div class="o-chuan" style="margin-top:12px"><h3 style="margin:0 0 6px">Mẫu chuẩn – đơn vị phải nhập</h3><div class="hang">' + [['dinhDanh', 'Số định danh'], ['dai', 'Cấp đai / đẳng'], ['cn', 'Cân nặng'], ['anh', 'Ảnh VĐV (mẫu in có cột Ảnh 3×4)']].map(([k, t]) => '<label class="o-chon"><input type="checkbox" data-bbc="' + k + '"' + ((ch.batBuoc || []).includes(k) ? ' checked' : '') + '> ' + t + '</label>').join('') +
        '<button class="nut nho chinh" id="mauChuanLuu">Lưu</button></div><p class="goi-y" style="margin:6px 0 0">Không đánh dấu ảnh: mẫu chuẩn không có cột ảnh, đơn vị vẫn tải ảnh lên được (không bắt buộc).</p></div>') +
      '<div id="mauSoan"></div></div>' +
    '<div class="the"><div class="hang"><h2 class="gian" style="margin:0">📢 Bảng tin gửi đơn vị</h2><button class="nut nho chinh" id="tinThem">＋ Thêm tin</button></div><p class="goi-y">Hiện ở trang đăng ký, trang riêng của đơn vị và trang công khai. Tin ghim hiện đầu tiên.</p><div id="tinDs"></div></div>';
  // ---- đọc điều lệ → gợi ý ----
  const goiY = async (text, buf) => {
    const k = MauDK.docDieuLe(text, {nam: new Date().getFullYear()}), o = $('#dlGoiY', el);
    let mauTrong = null; if (buf) { try { const p = await MauDK.phanTich(buf, 'dieu-le.docx'); if (p.ok) mauTrong = p; } catch (e) {} }
    o.innerHTML = '<div class="goi-y-dl"><h3>Hệ thống đọc được</h3><div class="luoi-form">' +
      '<label class="o"><span>Hạn đăng ký</span><input class="nhap" id="gyHan" value="' + h(k.han ? k.han + (k.gioHan ? ' ' + k.gioHan : ' 23:59') : '') + '" placeholder="Không thấy"></label>' +
      '<label class="o"><span>Lệ phí</span><input class="nhap" id="gyLP" value="' + h(k.lePhi.replace(/^[^:：]*[:：]\s*/, '')) + '" placeholder="Không thấy"></label>' +
      '<label class="o"><span>Tối đa VĐV / đơn vị / nội dung</span><input class="nhap" id="gyTD" inputmode="numeric" value="' + h(k.toiDa == null ? '' : k.toiDa) + '"></label></div>' +
      '<div class="hang"><button class="nut nho chinh" id="gyApHan">Áp dụng hạn + lệ phí</button>' + (k.thoiGian || k.diaDiem ? '<span class="goi-y">Thời gian: ' + h(k.thoiGian || '—') + ' · Địa điểm: ' + h(k.diaDiem || '—') + ' <button class="nut nho" id="gyApTT">Áp dụng vào thông tin giải</button></span>' : '') + '</div>' +
      (k.noiDung.length ? '<h3 style="margin-top:14px">Hạng cân / nội dung (' + k.noiDung.length + ')</h3>' + bangDuLieu([{ten: '', html: (n, i) => '<input type="checkbox" checked data-gy="' + k.noiDung.indexOf(n) + '" aria-label="Chọn">'}, {ten: 'Nội dung', html: n => '<b>' + h(n.nd) + '</b>'}, {ten: 'Giới', k: 'gt'},
          {ten: 'Năm sinh', gt: n => n.nsTu ? n.nsTu + '–' + n.nsDen : ''}, {ten: 'Cân (kg)', gt: n => (n.cnTu != null ? n.cnTu : '…') + ' – ' + (n.cnDen != null ? n.cnDen : '…')}], k.noiDung) +
        '<div class="hang" style="margin-top:8px"><button class="nut nho chinh" id="gyApND">Thêm các nội dung đã chọn</button><span class="goi-y">Nội dung đã có thì bỏ qua. Sửa chi tiết ở màn hình Nội dung thi đấu.</span></div>' : '<p class="goi-y">Không thấy danh sách hạng cân trong điều lệ.</p>') +
      (k.khac.length ? '<p class="goi-y">Các mục khác trong phần nội dung: ' + k.khac.slice(0, 12).map(h).join(' · ') + '</p>' : '') +
      (mauTrong ? '<div class="bao-tot" style="margin-top:12px">🧾 Điều lệ có kèm <b>mẫu đăng ký</b> (' + mauTrong.cot.length + ' cột' + (mauTrong.coAnh ? ', có ô dán ảnh' : '') + '). <button class="nut nho chinh" id="gyMau">Dùng mẫu này</button></div>' : '') + '</div>';
    $('#gyApHan', o).onclick = e => dangChay(e.target, async () => { const du = {}; if ($('#gyHan', o).value.trim()) du.HAN_DANG_KY = $('#gyHan', o).value.trim(); if ($('#gyLP', o).value.trim()) du.LE_PHI = $('#gyLP', o).value.trim(); kiemOk(await Api.qt('luuCaiDat', {caiDat: du})); Bao.tot('Đã áp dụng.'); });
    const at = $('#gyApTT', o); if (at) at.onclick = e => dangChay(e.target, async () => { const tt = {}; if (k.thoiGian) tt.THOI_GIAN = k.thoiGian; if (k.diaDiem) tt.DIA_DIEM = k.diaDiem; const r = kiemOk(await Api.qt('thongTin')); kiemOk(await Api.qt('luuThongTin', {tt: Object.assign({}, r.tt, tt)})); Bao.tot('Đã cập nhật thông tin giải.'); MH.thongTin(); });
    const an = $('#gyApND', o); if (an) an.onclick = e => dangChay(e.target, async () => {
      const td = Number($('#gyTD', o).value) || null, ds = $$('[data-gy]', o).filter(c => c.checked).map(c => Object.assign({}, k.noiDung[+c.dataset.gy], td ? {toiDa: td} : {}));
      if (!ds.length) throw new Error('Chưa chọn nội dung nào.');
      const r = kiemOk(await Api.qt('luuNhieuNoiDung', {ds})); Bao.tot('Đã thêm ' + r.them + ' nội dung' + (r.bo ? ', bỏ qua ' + r.bo + ' (đã có)' : '') + '.');
    });
    const gm = $('#gyMau', o); if (gm) gm.onclick = () => { soan(mauTrong, true); $('#mauThe', el).scrollIntoView({behavior: 'smooth'}); };
  };
  const docFile = f => f.arrayBuffer().then(b => new Uint8Array(b));
  $('#dlDocx', el).onchange = e => dangChay(e.target.closest('label'), async () => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 5 * 1024 * 1024) throw new Error('File quá 5 MB.');
    const buf = await docFile(f), text = await MauDK.vanBanDocx(buf);
    kiemOk(await Api.qt('taiDieuLeDocx', {duLieu: b64TuByte(buf), ten: f.name}, {cho: 180000})); Bao.tot('Đã tải điều lệ Word lên Drive.');
    await goiY(text, buf);
  });
  $('#dlThu', el).onchange = e => dangChay(e.target.closest('label'), async () => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const buf = await docFile(f); await goiY(await MauDK.vanBanDocx(buf), buf); });
  $('#dlPdf', el).onclick = e => dangChay(e.target, async () => { const r = kiemOk(await Api.qt('docDieuLePdf', {}, {cho: 180000})); await goiY(r.text, null); });
  // ---- soạn mẫu: bảng nhận diện cột + trường bắt buộc + xem trước ----
  let dang = null; // {mau(Uint8Array), loai, ten, cot, coAnh, cheDo, tuDieuLe, moi}
  const soan = (p, moi) => {
    dang = {mau: p.mau, loai: p.loai, ten: p.ten || '', cot: p.cot.map(c => Object.assign({}, c)), coAnh: p.coAnh, cheDo: p.cheDo, tuDieuLe: !!p.tuDieuLe, moi,
      batBuoc: (moi ? [] : ch.batBuoc || []).slice(), truongThem: (moi ? [] : ch.truongThem || []).slice()};
    const o = $('#mauSoan', el);
    o.innerHTML = '<div class="mau-soan"><div><h3>Nhận diện cột ' + (dang.tuDieuLe ? '<span class="chip lam">Tách từ điều lệ</span>' : '') + ' ' + (dang.coAnh ? '<span class="chip vang">Có ô dán ảnh</span>' : '<span class="chip">Không có ô ảnh</span>') + '</h3>' +
      '<div class="bang-cuon"><table class="ds"><thead><tr><th>Cột trong mẫu</th><th>Điền dữ liệu</th></tr></thead><tbody>' + dang.cot.map((c, i) => '<tr><td>' + (c.cha ? '<span class="goi-y">' + h(c.cha) + ' › </span>' : '') + '<b>' + h(c.nhan || '(trống)') + '</b></td><td><select class="nhap" data-cot="' + i + '">' +
        nhanTruong.map(([k, t]) => '<option value="' + k + '"' + (c.truong === k ? ' selected' : '') + '>' + h(t) + '</option>').join('') + '</select></td></tr>').join('') + '</tbody></table></div>' +
      '<h3 style="margin-top:14px">Đơn vị phải nhập</h3><div class="hang">' + [['dinhDanh', 'Số định danh'], ['dai', 'Cấp đai / đẳng'], ['cn', 'Cân nặng'], ['anh', 'Ảnh VĐV (tải ảnh lên)']].map(([k, t]) => '<label class="o-chon"><input type="checkbox" data-bb="' + k + '"' + (dang.batBuoc.includes(k) ? ' checked' : '') + '> ' + t + '</label>').join('') + '</div>' +
      '<label class="o"><span>Trường thêm (cách nhau dấu phẩy, vd: Quê quán, Trường học)</span><input class="nhap" id="mauThem" value="' + h(dang.truongThem.map(t => t.nhan).join(', ')) + '"></label>' +
      '<div class="hang"><button class="nut chinh" id="mauLuu">💾 Lưu mẫu</button><button class="nut" id="mauXem">↻ Xem trước</button><span class="goi-y">Ngày sinh, giới tính luôn bắt buộc (trừ nội dung đôi / đồng đội).</span></div></div>' +
      '<div><h3>Xem trước (dữ liệu mẫu)</h3><div class="khung-a4" id="mauXT"></div></div></div>';
    const doc = () => {
      $$('[data-cot]', o).forEach(s => { dang.cot[+s.dataset.cot].truong = s.value; });
      dang.coAnh = dang.cot.some(c => c.truong === 'anh'); dang.cheDo = dang.cot.some(c => c.truong === 'ndx') ? 'nguoi' : 'dong';
      dang.batBuoc = $$('[data-bb]', o).filter(c => c.checked).map(c => c.dataset.bb);
      dang.truongThem = $('#mauThem', o).value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 12).map(n => ({k: 'x_' + MauDK.khoa(n).replace(/ /g, '_').slice(0, 16), nhan: n}));
    };
    const xem = () => { doc(); DK.veXemTruoc($('#mauXT', o), {buf: dang.mau, cauHinh: {cot: dang.cot}}, DK.duLieuIn({dv: 'CLB Mẫu', lienHe: 'Trưởng đoàn', sdt: '09xx xxx xxx', vdv: VDV_MAU, giai: {ten: cd.TEN_GIAI || ''}}), false); };
    o.onchange = xem; $('#mauXem', o).onclick = xem; xem();
    $('#mauLuu', o).onclick = e => dangChay(e.target, async () => {
      doc();
      const cauHinh = {loai: dang.loai, ten: dang.ten, cot: dang.cot.map(c => ({nhan: c.nhan, truong: c.truong})), coAnh: dang.coAnh, cheDo: dang.cheDo, batBuoc: dang.batBuoc, truongThem: dang.truongThem, tuDieuLe: dang.tuDieuLe};
      kiemOk(await Api.qt('luuMauDK', Object.assign({cauHinh}, dang.moi ? {duLieu: b64TuByte(dang.mau)} : {}), {cho: 180000}));
      Bao.tot('Đã lưu mẫu đăng ký – trang đăng ký của đơn vị dùng mẫu này.'); MH.thongTin();
    });
  };
  $('#mauTep', el).onchange = e => dangChay(e.target.closest('label'), async () => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    if (f.size > 5 * 1024 * 1024) throw new Error('File quá 5 MB.');
    const p = await MauDK.phanTich(await docFile(f), f.name); if (!p.ok) throw new Error(p.loi);
    soan(p, true);
  });
  const ms = $('#mauSua', el); ms.onclick = () => dangChay(ms, async () => { const m = await MHDK.mau(cd); const p = await MauDK.phanTich(m.buf, m.ten); if (!p.ok) throw new Error(p.loi); (ch.cot || []).forEach((c, i) => { if (p.cot[i] && c.truong) p.cot[i].truong = c.truong; }); p.ten = ch.ten; soan(p, false); });
  $('#mauChuan', el).onclick = () => taiVe('Mẫu đăng ký chuẩn.docx', new Blob([MauDK.taoMauChuan({ten: cd.TEN_GIAI || ''}, {coAnh: (ch.batBuoc || []).includes('anh'), dinhDanh: (ch.batBuoc || []).includes('dinhDanh'), dai: (ch.batBuoc || []).includes('dai')})], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));
  const mcl = $('#mauChuanLuu', el); if (mcl) mcl.onclick = () => dangChay(mcl, async () => { kiemOk(await Api.qt('luuMauDK', {chuan: true, cauHinh: {batBuoc: $$('[data-bbc]', el).filter(c => c.checked).map(c => c.dataset.bbc)}})); Bao.tot('Đã lưu yêu cầu cho mẫu chuẩn.'); MH.thongTin(); });
  const mb = $('#mauBo', el); if (mb) mb.onclick = () => dangChay(mb, async () => { if (await xacNhan('Bỏ mẫu của BTC?', 'Đơn vị sẽ dùng mẫu chuẩn của hệ thống.', 'Bỏ mẫu', true)) { kiemOk(await Api.qt('luuMauDK', {xoa: true})); MH.thongTin(); } });
  // ---- bảng tin ----
  const veTin = async () => {
    const r = kiemOk(await Api.qt('bangTin'));
    $('#tinDs', el).innerHTML = r.ds.length ? r.ds.map(b => '<div class="tin' + (b.ghim ? ' ghim' : '') + (b.hien ? '' : ' an-tin') + '"><div class="hang"><b class="gian">' + (b.ghim ? '📌 ' : '') + h(b.tieuDe) + (b.hien ? '' : ' <span class="chip">Đang ẩn</span>') + '</b><span class="goi-y">' + h(b.luc) + '</span>' +
      '<button class="nut nho" data-tin-sua="' + b.dong + '">Sửa</button><button class="nut nho vien-nguy" data-tin-xoa="' + b.dong + '">Xóa</button></div>' + (b.noiDung ? '<div class="nd">' + h(b.noiDung) + '</div>' : '') + '</div>').join('') : '<p class="goi-y">Chưa có tin.</p>';
    $('#tinDs', el).onclick = e => {
      const s = e.target.closest('[data-tin-sua]'), x = e.target.closest('[data-tin-xoa]');
      if (s) formTin(r.ds.find(b => String(b.dong) === s.dataset.tinSua)).catch(baoLoi);
      if (x) dangChay(x, async () => { if (await xacNhan('Xóa tin?', '', 'Xóa', true)) { kiemOk(await Api.qt('luuBangTin', {dong: +x.dataset.tinXoa, xoa: true})); veTin(); } });
    };
  };
  const formTin = async b => {
    b = b || {hien: true}; let n;
    const t = await hopThoai({tieuDe: b.dong ? 'Sửa tin' : 'Thêm tin', html: '<label class="o"><span>Tiêu đề *</span><input class="nhap" id="tT" value="' + h(b.tieuDe || '') + '"></label><label class="o"><span>Nội dung</span><textarea class="nhap" id="tN" style="font-family:var(--font)">' + h(b.noiDung || '') + '</textarea></label>' +
      '<label class="o-chon"><input type="checkbox" id="tG"' + (b.ghim ? ' checked' : '') + '> Ghim lên đầu</label><label class="o-chon"><input type="checkbox" id="tH"' + (b.hien !== false ? ' checked' : '') + '> Hiện cho đơn vị / công khai</label>', nut: [{chu: 'Hủy', gt: null}, {chu: 'Lưu', gt: 1, kieu: 'chinh'}], khiMo: m => { n = m; }});
    if (t !== 1) return;
    kiemOk(await Api.qt('luuBangTin', {dong: b.dong || 0, tieuDe: $('#tT', n).value.trim(), noiDung: $('#tN', n).value.trim(), ghim: $('#tG', n).checked, hien: $('#tH', n).checked})); Bao.tot('Đã lưu tin.'); veTin();
  };
  $('#tinThem', el).onclick = () => formTin(null).catch(baoLoi);
  veTin().catch(baoLoi);
};

// Trả về = cấp link riêng MỚI (link cũ hết hiệu lực) → hiện để BTC gửi cho đơn vị
MHDK.linkMoi = function (x, maDV) {
  const l = DK.linkRieng(Giai.api(), (Giai.dang() || {}).g, maDV);
  return hopThoai({tieuDe: 'Đã mở lại cho “' + x.ten + '” sửa', html: '<p>Link cũ của đơn vị <b>đã hết hiệu lực</b>. Gửi link mới dưới đây cho <b>' + h(x.lienHe || 'người liên hệ') + '</b>' + (x.sdt ? ' (' + h(x.sdt) + ')' : '') + ' – đơn vị sửa rồi bấm Chốt lại.</p>' +
    '<div style="text-align:center">' + qrSvg(l, 180) + '</div><input class="nhap" readonly value="' + h(l) + '">',
    nut: [{chu: '📋 Chép link mới', gt: 'chep', kieu: 'chinh'}]}).then(v => { if (v === 'chep') chep(l); });
};
// ================= ĐƠN VỊ & DUYỆT: hồ sơ đơn vị + link riêng =================
MHDK.ganHoSo = async function (el, dsDK) {
  const [r, cdR] = await Promise.all([Api.qt('hoSoDV'), Api.qt('caiDat')]); kiemOk(r); kiemOk(cdR);
  const cd = cdR.caiDat, ds = r.ds;
  const link = x => x.maDV ? DK.linkRieng(Giai.api(), (Giai.dang() || {}).g, x.maDV) : '';
  const mauTT = {'Đã gửi': 'vang', 'Đã chốt': 'lam', 'Đã duyệt': 'xanh', 'Trả về': 'do'};
  el.innerHTML = '<div class="the"><div class="hang"><h2 class="gian" style="margin:0">Hồ sơ đơn vị đăng ký online <span class="chip">' + ds.length + '</span></h2>' +
      '<button class="nut nho" id="hsTong">⬇ Tổng hợp toàn giải (.xlsx)</button><button class="nut nho" id="hsTatCa">⬇ Danh sách mọi đơn vị (.zip)</button></div>' +
    '<div class="hang" style="margin:10px 0"><label class="o" style="margin:0;flex:1;min-width:220px"><span>Lệ phí (hiện cho đơn vị)</span><input class="nhap" id="hsLP" value="' + h(cd.LE_PHI || '') + '" placeholder="vd: 100.000 đ / VĐV – chuyển khoản …"></label>' +
      '<label class="o-chon" style="align-self:flex-end"><input type="checkbox" id="hsTD"' + (r.tuDuyet ? ' checked' : '') + '> Tự duyệt khi đơn vị chốt</label><button class="nut nho" id="hsLuu" style="align-self:flex-end">Lưu</button></div>' +
    bangDuLieu([
      {ten: 'Đơn vị', html: x => '<b>' + h(x.ten) + '</b><div class="goi-y">' + h(x.lienHe) + ' · ' + h(x.sdt) + '</div>' + (x.trung ? '<span class="chip do" title="Số lần gửi VĐV trùng họ tên + ngày sinh với đơn vị khác">⚠ Cố gửi trùng ' + x.trung + ' lần</span>' : '') + (x.canhBao.length ? '<details><summary class="goi-y">' + x.canhBao.length + ' cảnh báo</summary>' + x.canhBao.map(c => '<div class="goi-y">• ' + h(c) + '</div>').join('') + '</details>' : '')},
      {ten: 'Trạng thái', html: x => '<span class="chip ' + (mauTT[x.tt] || '') + '">' + h(x.tt) + '</span><div class="goi-y">' + h(x.chot || x.capNhat || '') + '</div>' + (x.tt === 'Trả về' && x.lyDo ? '<div class="goi-y">“' + h(x.lyDo) + '”</div>' : '') +
        (x.baoSai ? '<div class="bao-sai"><b>⚠ Đơn vị báo sai</b><div>' + h(x.baoSai).replace(/\n/g, '<br>') + '</div><button class="nut nho" data-hs="xuLyBao" data-dv="' + h(x.ten) + '">✓ Đã xử lý</button></div>' : '')},
      {ten: 'VĐV', so: 1, html: x => '<b>' + (x.dem.tong - (x.dem.traVe || 0)) + '</b><div class="goi-y">' + [x.dem.gui ? x.dem.gui + ' nháp' : '', x.dem.cho ? x.dem.cho + ' chờ' : '', x.dem.duyet ? x.dem.duyet + ' duyệt' : ''].filter(Boolean).join(' · ') + '</div>'},
      {ten: 'Lệ phí', html: x => '<button class="nut nho ' + (/^Đã nộp/.test(x.lePhi) ? 'chinh' : '') + '" data-hs="lePhi" data-dv="' + h(x.ten) + '" data-bat="' + (/^Đã nộp/.test(x.lePhi) ? '' : '1') + '">' + (/^Đã nộp/.test(x.lePhi) ? '✓ Đã nộp' : 'Chưa nộp') + '</button>'},
      {ten: 'Thủ tục', html: x => '<button class="nut nho ' + (x.thuTuc ? 'chinh' : '') + '" data-hs="thuTuc" data-dv="' + h(x.ten) + '" data-bat="' + (x.thuTuc ? '' : '1') + '">' + (x.thuTuc ? '✓ Xong' : 'Chưa') + '</button>'},
      {ten: 'Link riêng', html: x => x.maDV ? '<div class="hang"><button class="nut nho" data-hs="chep" data-dv="' + h(x.ten) + '" title="Chép link riêng">📋</button><button class="nut nho" data-hs="qr" data-dv="' + h(x.ten) + '" title="Mã QR">▦</button><a class="nut nho" target="_blank" rel="noopener" href="' + h(link(x)) + '" title="Mở trang đơn vị">↗</a><button class="nut nho" data-hs="linkMoi" data-dv="' + h(x.ten) + '" title="Cấp link mới (link cũ hết hiệu lực)">⟲</button></div>' : '—'},
      {ten: '', html: x => '<div class="hang"><button class="nut nho" data-hs="tai" data-dv="' + h(x.ten) + '">⬇ DS</button>' + (x.tt === 'Đã chốt' || x.tt === 'Đã duyệt' ? '<button class="nut nho vien-nguy" data-hs="traVe" data-dv="' + h(x.ten) + '">↩ Mở lại để sửa</button>' : '') + '</div>'}
    ], ds, {trong: 'Chưa có đơn vị đăng ký online.'}) + '<p class="goi-y" style="margin:8px 0 0">Đơn vị gửi lần đầu bằng link chung → nhận link riêng. Mất link: bấm 📋 gửi lại; lộ link: bấm ⟲ cấp link mới.</p></div>';
  const tim = t => ds.find(x => x.ten === t);
  $('#hsLuu', el).onclick = e => dangChay(e.target, async () => { kiemOk(await Api.qt('luuCaiDat', {caiDat: {LE_PHI: $('#hsLP', el).value.trim(), DK_TU_DUYET: $('#hsTD', el).checked ? 'Có' : 'Không'}})); Bao.tot('Đã lưu.'); });
  let mau = null; const layMau = async () => mau || (mau = await MHDK.mau(cd));
  const duLieuDV = async x => { const dk = dsDK || kiemOk(await Api.qt('dsDangKy')).ds; return DK.duLieuIn({dv: x.ten, lienHe: x.lienHe, sdt: x.sdt, giai: {ten: cd.TEN_GIAI || ''}, vdv: dk.filter(v => khongDau(v.dv) === khongDau(x.ten) && !/Trả về/.test(v.trangThai)).map(v => ({ten: v.ten, gt: v.gt, ns: v.ns, ngaySinh: v.ngaySinh, nd: v.nd, cn: v.cn, dinhDanh: v.dinhDanh, dai: v.dai, ghiChu: v.ghiChuVdv, khac: v.khac}))}); };
  el.onclick = e => {
    const b = e.target.closest('[data-hs]'); if (!b) return; const x = tim(b.dataset.dv), viec = b.dataset.hs;
    if (viec === 'chep') return chep(link(x));
    if (viec === 'qr') return hopThoai({tieuDe: 'Link riêng – ' + x.ten, html: '<div style="text-align:center">' + qrSvg(link(x), 220) + '<p class="goi-y">Gửi cho người liên hệ của đơn vị (' + h(x.lienHe) + '). Không gửi đơn vị khác.</p></div>'});
    dangChay(b, async () => {
      if (viec === 'xuLyBao') { kiemOk(await Api.qt('suaHoSo', {dv: x.ten, viec})); Bao.tot('Đã đánh dấu xử lý.'); return MH.donVi(); }
      if (viec === 'lePhi' || viec === 'thuTuc') { kiemOk(await Api.qt('suaHoSo', {dv: x.ten, viec, bat: !!b.dataset.bat})); return MH.donVi(); }
      if (viec === 'linkMoi') { if (!(await xacNhan('Cấp link riêng mới?', 'Link cũ của “' + x.ten + '” sẽ không dùng được nữa. Nhớ gửi link mới cho đơn vị.', 'Cấp link mới', true))) return; const r2 = kiemOk(await Api.qt('suaHoSo', {dv: x.ten, viec})); await chep(DK.linkRieng(Giai.api(), (Giai.dang() || {}).g, r2.maDV)); return MH.donVi(); }
      if (viec === 'traVe') {
        const t = await hopThoai({tieuDe: 'Mở lại để đơn vị sửa', noiDung: 'Lý do (đơn vị thấy ở trang riêng):', nhap: '', nut: [{chu: 'Hủy', gt: null}, {chu: 'Trả về', gt: 'OK', kieu: 'nguy'}]});
        if (!t || t.nut !== 'OK') return; if (!t.chu.trim()) throw new Error('Nhập lý do.');
        const r3 = kiemOk(await Api.qt('suaHoSo', {dv: x.ten, viec, lyDo: t.chu.trim()})); await MHDK.linkMoi(x, r3.maDV); return MH.donVi();
      }
      if (viec === 'tai') { await DK.taiWord(await layMau(), await duLieuDV(x)); }
    });
  };
  $('#hsTong', el).onclick = e => dangChay(e.target, async () => {
    const dk = dsDK || kiemOk(await Api.qt('dsDangKy')).ds;
    const dong = [['TỔNG HỢP ĐĂNG KÝ – ' + String(cd.TEN_GIAI || '').toUpperCase()], ['Xuất lúc ' + new Date().toLocaleString('vi-VN')], [], ['STT', 'Đơn vị', 'Họ và tên', 'Ngày sinh', 'Giới tính', 'Nội dung', 'Cân (kg)', 'Số định danh', 'Cấp đai', 'Ghi chú', 'Trạng thái', 'Mã phiếu', 'Kiểm tra tự động']];
    const ok = dk.filter(v => !/Trả về/.test(v.trangThai)).sort((a, b) => a.dv.localeCompare(b.dv, 'vi') || a.nd.localeCompare(b.nd, 'vi') || a.ten.localeCompare(b.ten, 'vi'));
    ok.forEach((v, i) => dong.push([i + 1, v.dv, v.ten, v.ngaySinh || v.ns, v.gt, v.nd, v.cn, v.dinhDanh, v.dai, v.ghiChuVdv, v.trangThai, v.maPhieu, v.kt]));
    const theoND = {}; ok.forEach(v => { (theoND[v.nd] = theoND[v.nd] || []).push(v); });
    const tk = [['Nội dung', 'Số VĐV', 'Số đơn vị']].concat(Object.keys(theoND).sort((a, b) => a.localeCompare(b, 'vi')).map(k => [k, theoND[k].length, new Set(theoND[k].map(v => khongDau(v.dv))).size]));
    const dv = [['Đơn vị', 'Người liên hệ', 'SĐT', 'Trạng thái', 'Số VĐV', 'Lệ phí', 'Thủ tục']].concat(ds.map(x => [x.ten, x.lienHe, x.sdt, x.tt, x.dem.tong - (x.dem.traVe || 0), x.lePhi || 'Chưa nộp', x.thuTuc || '']));
    taiVe('Tổng hợp đăng ký.xlsx', DocXlsx.taoXlsx([{ten: 'Tổng hợp', dong}, {ten: 'Theo nội dung', dong: tk}, {ten: 'Đơn vị', dong: dv}]));
  });
  $('#hsTatCa', el).onclick = e => dangChay(e.target, async () => {
    const m = await layMau(), tep = [];
    for (const x of ds) { const b = await MauDK.dien(m.buf, m.cauHinh, await duLieuDV(x)); tep.push([DK.tenTep(x.ten, m.loai === 'xlsx' ? 'xlsx' : 'docx'), b]); }
    taiVe('Danh sách đăng ký các đơn vị.zip', new Blob([DocXlsx.taoZip(tep)], {type: 'application/zip'}));
  });
};

// ================= KIỂM TRA & CÂN =================
MH.kiemCan = async function () {
  if (canDangNhap()) return;
  Khung.dat('kiem-can', 'Kiểm tra & cân'); choTai();
  const ndChon = Dieu.thamSo().get('nd') || Luu.doc('canND', '');
  const d = kiemOk(await Api.qt('canDs', {nd: ndChon}));
  const tom = d.tom.slice().sort((a, b) => a.nd.localeCompare(b.nd, 'vi', {numeric: true}));
  const nd = tom.some(t => t.nd === ndChon) ? ndChon : '';
  const tong = tom.reduce((s, t) => s + t.tong, 0), xong = tom.reduce((s, t) => s + t.xong, 0), loi = tom.reduce((s, t) => s + t.loi, 0);
  const dk = d.dieuKien, moTa = dk ? DK.moTaDK(dk) : '';
  const mauKQ = {'Đạt': 'xanh', 'Thiếu cân': 'vang', 'Vượt cân': 'do', 'Vắng': '', 'Chuyển hạng': 'lam'};
  noi().innerHTML = tieuDeTrang('Kiểm tra & cân', nd ? '<button class="nut" id="canIn">🖨 In biên bản cân</button>' : '', 'Cân thực tế từng VĐV theo nội dung; hệ thống tự so hạng cân, gợi ý chuyển hạng phù hợp.') +
    '<div class="luoi" style="margin-bottom:14px"><div class="the the-so"><b>' + xong + '/' + tong + '</b><span>Đã cân</span><div class="tien-do"><i style="width:' + (tong ? Math.round(xong / tong * 100) : 0) + '%"></i></div></div><div class="the the-so"><b style="color:var(--nhan)">' + loi + '</b><span>Không đạt / vắng / chuyển</span></div></div>' +
    '<div class="the"><h3>Chọn nội dung</h3><div class="can-nd">' + tom.map(t => '<button class="' + (t.nd === nd ? 'dang' : '') + '" data-nd="' + h(t.nd) + '"><b>' + h(t.nd) + '</b><small>' + t.xong + '/' + t.tong + (t.loi ? ' · <i>' + t.loi + ' lỗi</i>' : '') + '</small></button>').join('') + (tom.length ? '' : '<p class="goi-y">Chưa có VĐV ở tab Tham dự.</p>') + '</div></div>' +
    (nd ? '<div class="the"><div class="hang" style="margin-bottom:10px"><h2 class="gian" style="margin:0">' + h(nd) + '</h2>' + (moTa ? '<span class="chip nau">' + h(moTa) + '</span>' : '<span class="chip">Chưa đặt hạng cân</span>') + '<input class="nhap" id="canTim" placeholder="Tìm tên / đơn vị" style="max-width:220px"></div>' +
      '<div class="can-ds">' + d.ds.map((x, i) => '<div class="can-dong" data-i="' + i + '"><div class="gian"><b>' + h(x.ten) + '</b><div class="goi-y">' + h(x.dv) + ' · ' + h(x.ns) + (x.cnDK ? ' · ĐK ' + h(x.cnDK) + ' kg' : '') + '</div></div>' +
        '<input class="nhap can-so" inputmode="decimal" placeholder="kg" value="' + h(x.can) + '" aria-label="Cân thực tế ' + h(x.ten) + '"><button class="nut nho chinh" data-luu="' + i + '">Lưu</button><button class="nut nho" data-vang="' + i + '">Vắng</button>' +
        '<span class="kq">' + (x.ketQua ? '<span class="chip ' + (mauKQ[x.ketQua] || '') + '">' + h(x.ketQua) + (x.chuyen ? ' → ' + h(x.chuyen) : '') + '</span>' : '') + '</span><div class="goi-chuyen" data-gy></div></div>').join('') + '</div></div>' : '');
  noi().onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.nd) { Luu.ghi('canND', b.dataset.nd); MH.kiemCan(); return; }
    const i = b.dataset.luu || b.dataset.vang || b.dataset.chuyen; if (i === undefined) return;
    const dong = b.closest('.can-dong'), x = d.ds[+dong.dataset.i];
    dangChay(b, async () => {
      if (b.dataset.chuyen !== undefined) {
        const du = {nd, ten: x.ten, dv: x.dv, ndMoi: b.dataset.moi, can: $('.can-so', dong).value.trim()};
        let r = await Api.qt('canChuyen', du);
        if (r.canXacNhan) { if (!(await xacNhan('Nội dung đã bốc thăm', r.loi, 'Vẫn chuyển', true))) return; r = await Api.qt('canChuyen', Object.assign(du, {xacNhan: true})); }
        kiemOk(r); Bao.tot('Đã chuyển ' + x.ten + ' sang ' + du.ndMoi + '.'); MH.kiemCan(); return;
      }
      const r = kiemOk(await Api.qt('canLuu', {nd, ten: x.ten, dv: x.dv, gt: x.gt, ns: x.ns, cnDK: x.cnDK, can: $('.can-so', dong).value.trim(), vang: b.dataset.vang !== undefined}));
      x.ketQua = r.ketQua; x.can = $('.can-so', dong).value.trim();
      $('.kq', dong).innerHTML = '<span class="chip ' + (mauKQ[r.ketQua] || '') + '">' + h(r.ketQua) + '</span>';
      $('[data-gy]', dong).innerHTML = r.goiY && r.goiY.length ? '<span class="goi-y">Gợi ý chuyển:</span> ' + r.goiY.map(n => '<button class="nut nho" data-chuyen="' + dong.dataset.i + '" data-moi="' + h(n) + '">→ ' + h(n) + '</button>').join('') : r.ketQua !== 'Đạt' && r.ketQua !== 'Vắng' ? '<span class="goi-y">Không có hạng cân phù hợp.</span>' : '';
      const sau = dong.nextElementSibling; if (sau) { const o = $('.can-so', sau); if (o) o.focus(); }
    });
  };
  noi().onkeydown = e => { if (e.key === 'Enter' && e.target.classList.contains('can-so')) $('[data-luu]', e.target.closest('.can-dong')).click(); };
  const t = $('#canTim'); if (t) t.oninput = () => { const k = khongDau(t.value); $$('.can-dong').forEach(el => { el.style.display = !k || khongDau(el.textContent).includes(k) ? '' : 'none'; }); };
  const ci = $('#canIn'); if (ci) ci.onclick = () => {
    const g = d.giai || {}, x = document.createElement('div'); x.id = 'vungIn';
    x.innerHTML = '<div class="trang-in-doc bien-ban-can"><table class="bb-dau"><tr><td><b>BAN TỔ CHỨC</b><br>' + h(g.ten || '') + '</td><td><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><br><u><b>Độc lập - Tự do - Hạnh phúc</b></u></td></tr></table>' +
      '<h2>BIÊN BẢN KIỂM TRA CÂN</h2><p style="text-align:center"><b>Nội dung: ' + h(nd) + '</b>' + (moTa ? ' (' + h(moTa) + ')' : '') + '</p>' +
      '<table class="bb-bang"><thead><tr><th>STT</th><th>Họ và tên</th><th>Đơn vị</th><th>Năm sinh</th><th>Cân ĐK</th><th>Cân thực tế</th><th>Kết quả</th><th>Ký tên</th></tr></thead><tbody>' +
      d.ds.map((v, i) => '<tr><td>' + (i + 1) + '</td><td>' + h(v.ten) + '</td><td>' + h(v.dv) + '</td><td>' + h(v.ns) + '</td><td>' + h(v.cnDK) + '</td><td>' + h(v.can) + '</td><td>' + h(v.ketQua) + (v.chuyen ? ' → ' + h(v.chuyen) : '') + '</td><td></td></tr>').join('') + '</tbody></table>' +
      '<p><i>…, ngày ' + new Date().getDate() + ' tháng ' + (new Date().getMonth() + 1) + ' năm ' + new Date().getFullYear() + '</i></p><table class="bb-ky"><tr><td><b>NGƯỜI CÂN</b><br><i>(Ký, ghi rõ họ tên)</i></td><td><b>GIÁM SÁT</b><br><i>(Ký, ghi rõ họ tên)</i></td><td><b>TRƯỞNG BAN TỔ CHỨC</b><br><i>(Ký, ghi rõ họ tên)</i></td></tr></table></div>';
    DK.inHtml(x, 'A4 portrait');
  };
};

// ================= IN ẤN: thẻ VĐV + tải ảnh =================
MHDK.ganIn = function (el) {
  el.innerHTML = '<div class="the"><h2>🪪 Thẻ vận động viên</h2><p class="goi-y">8 thẻ / trang A4 (ảnh 3×4 từ ảnh đơn vị tải lên, mã QR tra cứu). VĐV chưa có ảnh: thẻ để ô dán ảnh.</p>' +
    '<div class="hang"><select class="nhap" id="theLoc" style="width:auto"><option value="">Mọi đơn vị</option></select><select class="nhap" id="theND" style="width:auto"><option value="">Mọi nội dung</option></select>' +
    '<button class="nut chinh" id="theTao">🖨 Tạo & in thẻ</button><button class="nut" id="anhZip">⬇ Tải toàn bộ ảnh (.zip)</button></div><p class="goi-y" id="theTT"></p></div>';
  let vdv = null;
  const lay = async () => { if (vdv) return vdv; const r = kiemOk(await Api.qt('dsVdv')); vdv = r.ds; return vdv; };
  lay().then(ds => {
    const dv = [...new Set(ds.map(x => x.dv).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), nd = [...new Set(ds.map(x => x.nd).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi', {numeric: true}));
    $('#theLoc', el).insertAdjacentHTML('beforeend', dv.map(x => '<option>' + h(x) + '</option>').join('')); $('#theND', el).insertAdjacentHTML('beforeend', nd.map(x => '<option>' + h(x) + '</option>').join(''));
  }).catch(() => {});
  const layAnh = async (ma, tt) => { const kq = {}; for (let i = 0; i < ma.length; i += 40) { tt && tt(i, ma.length); Object.assign(kq, kiemOk(await Api.qt('anhLay', {ma: ma.slice(i, i + 40)}, {cho: 180000})).anh); } return kq; };
  $('#theTao', el).onclick = e => dangChay(e.target, async () => {
    const [ds, a] = await Promise.all([lay(), Api.qt('dsAnh')]); kiemOk(a);
    const loc = $('#theLoc', el).value, nd = $('#theND', el).value, chon = ds.filter(x => x.ten && (!loc || x.dv === loc) && (!nd || x.nd === nd));
    if (!chon.length) throw new Error('Không có VĐV phù hợp.');
    const khop = x => a.ds.find(p => khongDau(p.ten) === khongDau(x.ten) && khongDau(p.dv) === khongDau(x.dv) && (!x.ns || String(p.ngaySinh).slice(-4) === String(x.ns)));
    const ma = [...new Set(chon.map(khop).filter(Boolean).map(p => p.ma))];
    const anh = await layAnh(ma, (i, n) => { $('#theTT', el).textContent = 'Đang tải ảnh ' + i + '/' + n + '…'; });
    $('#theTT', el).textContent = chon.length + ' thẻ · ' + ma.length + ' ảnh';
    const g = Giai.dang() || {}, ten = g.ten || '';
    const the = x => { const p = khop(x), b = p && anh[p.ma]; return '<div class="the-vdv"><div class="tv-dau">' + h(ten) + '</div><div class="tv-than"><div class="tv-anh">' + (b ? '<img alt="" src="data:image/jpeg;base64,' + b + '">' : '<span>Dán ảnh<br>3×4</span>') + '</div>' +
      '<div class="tv-tt"><b>' + h(x.ten) + '</b><div>' + h(x.dv) + '</div><div>' + h(x.nd) + '</div><div>' + h([x.gt, x.ns].filter(Boolean).join(' · ')) + '</div></div><div class="tv-qr">' + qrSvg('VĐV|' + x.ten + '|' + x.dv + '|' + x.nd, 64) + '</div></div><div class="tv-chan">THẺ VẬN ĐỘNG VIÊN</div></div>'; };
    const trang = []; for (let i = 0; i < chon.length; i += 8) trang.push('<div class="trang-the">' + chon.slice(i, i + 8).map(the).join('') + '</div>');
    const v = document.createElement('div'); v.id = 'vungIn'; v.innerHTML = trang.join(''); DK.inHtml(v, 'A4 portrait');
  });
  $('#anhZip', el).onclick = e => dangChay(e.target, async () => {
    const a = kiemOk(await Api.qt('dsAnh')); if (!a.ds.length) throw new Error('Chưa có ảnh VĐV nào.');
    const anh = await layAnh(a.ds.map(p => p.ma), (i, n) => { $('#theTT', el).textContent = 'Đang tải ảnh ' + i + '/' + n + '…'; });
    const tep = a.ds.filter(p => anh[p.ma]).map(p => [String(p.dv).replace(/[\\/:*?"<>|]+/g, ' ') + '/' + String(p.tenTep || (p.dv + ' - ' + p.ten + '.jpg')).replace(/[\\/:*?"<>|]+/g, ' '), byteTuB64(anh[p.ma])]);
    $('#theTT', el).textContent = tep.length + ' ảnh';
    taiVe('Ảnh VĐV.zip', new Blob([DocXlsx.taoZip(tep)], {type: 'application/zip'}));
  });
};
