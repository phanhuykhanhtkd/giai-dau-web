/* Trang không cần đăng nhập quản trị: kết quả công khai, đăng ký online cho đơn vị, thư ký sân (link + PIN, chạy được khi mất mạng).
 * Link API đi trong phần # của địa chỉ (không gửi lên máy chủ trang web). Không hiện SĐT, năm sinh ở trang công khai. */
'use strict';
const CK = {};
const apiTuLink = () => chuanApi(Dieu.thamSo().get('api') || Giai.api() || '');

// ================= KẾT QUẢ CÔNG KHAI =================
CK.xem = async function () {
  const api = apiTuLink();
  Khung.dat('xem', 'Kết quả', true);
  if (!api) { noi().innerHTML = '<div class="the">Link không đầy đủ (thiếu địa chỉ giải).</div>'; return; }
  noi().innerHTML = '<div class="the goi-y">Đang tải kết quả…</div>';
  let d, gd;
  const khoa = 'ck.' + api + '.' + (Dieu.thamSo().get('g') || '');
  try {
    const [r, p] = await Promise.all([Api.congKhai(api, 'congKhai'), Api.congKhai(api, 'ping').catch(() => null)]);
    if (!r.ok) throw new Error(r.loi);
    d = r.duLieu; gd = p && p.giaoDien; Luu.ghi(khoa, {d, gd, luc: Date.now()});
  } catch (e) {
    const c = Luu.doc(khoa, null);
    if (!c) throw e;
    d = c.d; gd = c.gd; Bao.loi('Mất mạng – đang xem bản lưu lúc ' + new Date(c.luc).toLocaleTimeString('vi-VN'));
  }
  if (gd) Khung.apGD(gd);
  Khung.datTen(d.giai.ten);
  const phan = d.phan || {lich: true, soDo: true, bang: true, huyChuong: true, dieuLe: false};
  const dsMuc = [['lich', '📅 Lịch & kết quả', phan.lich], ['sodo', '🏆 Sơ đồ', phan.soDo], ['bang', '📊 Bảng', phan.bang], ['hc', '🥇 Huy chương', phan.huyChuong], ['dl', '📜 Điều lệ', phan.dieuLe && d.dieuLe && (d.dieuLe.text || d.dieuLe.pdf)]].filter(x => x[2]);
  let muc = Luu.doc('ckMuc', 'lich'); if (!dsMuc.some(x => x[0] === muc)) { muc = (dsMuc[0] || ['lich'])[0]; Luu.ghi('ckMuc', muc); }
  const tk = d.thongKe || {};
  noi().innerHTML = '<div class="anh-nen khong-in"' + (gd && gd.anhNen ? ' style="background-image:linear-gradient(120deg,rgba(60,35,15,.85),rgba(200,112,42,.65)),url(&quot;' + h(gd.anhNen) + '&quot;)"' : '') + '>' +
    '<h1>' + h(d.giai.ten) + '</h1><div>' + h([d.giai.diaDiem, d.giai.thoiGian].filter(Boolean).join(' · ')) + '</div>' +
    '<div style="margin-top:8px;font-size:13px;opacity:.9">' + (tk.soND || 0) + ' nội dung · ' + (tk.soVDV || 0) + ' VĐV / đội · ' + (tk.soDV || 0) + ' đơn vị · cập nhật ' + h(d.capNhat) + '</div></div>' +
    (d.bangTin && d.bangTin.length && typeof DK !== 'undefined' ? '<div class="khong-in">' + DK.bangTin(d.bangTin) + '</div>' : '') +
    '<div class="tab-con khong-in">' + dsMuc.map(([k, t]) => '<button data-m="' + k + '" class="' + (muc === k ? 'dang' : '') + '">' + t + '</button>').join('') + '</div><div id="ckNoi"></div>';
  const v = $('#ckNoi');
  const ten = p => p ? '<b>' + h(p[0]) + '</b>' + (p[1] ? ' <span class="goi-y">' + h(p[1]) + '</span>' : '') : '';
  const veLich = () => {
    const san = [...new Set(d.lich.map(x => x.san).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi', {numeric: true}));
    const nd = [...new Set(d.lich.map(x => x.nd).filter(Boolean))];
    v.innerHTML = '<div class="the"><div class="hang"><input class="nhap gian" id="ckTim" placeholder="Tìm VĐV, đơn vị…" style="min-width:160px"><select class="nhap" id="ckSan" style="width:auto"><option value="">Mọi sân</option>' + san.map(s => '<option>' + h(s) + '</option>').join('') + '</select>' +
      '<select class="nhap" id="ckNd" style="width:auto"><option value="">Mọi nội dung</option>' + nd.map(s => '<option>' + h(s) + '</option>').join('') + '</select></div></div><div id="ckDs"></div>';
    const loc = () => {
      const t = khongDau($('#ckTim').value), s = $('#ckSan').value, n = $('#ckNd').value;
      const ds = d.lich.filter(x => (!s || x.san === s) && (!n || x.nd === n) && (!t || khongDau([x.a && x.a.join(' '), x.b && x.b.join(' '), x.nd].join(' ')).includes(t)));
      $('#ckDs').innerHTML = bangDuLieu([{ten: 'Trận', so: 1, html: x => '<b>' + h(x.so) + '</b><div class="goi-y">' + h(x.san) + '</div>'}, {ten: 'Giờ', gt: x => x.gio},
        {ten: 'Nội dung', gt: x => x.nd + (x.vong ? ' · ' + x.vong : '')}, {ten: 'Xanh', html: x => x.a ? ten(x.a) : '<span class="goi-y">' + h(x.choA || '—') + '</span>'},
        {ten: 'Kết quả', so: 1, html: x => x.xong ? '<b>' + h(x.kq) + '</b>' : x.sanSang ? '<span class="nhan cho">Sắp đấu</span>' : ''},
        {ten: 'Đỏ', html: x => x.b ? ten(x.b) : '<span class="goi-y">' + h(x.choB || '—') + '</span>'}], ds, {trong: 'Không có trận phù hợp.'});
    };
    ['ckTim', 'ckSan', 'ckNd'].forEach(i => $('#' + i).addEventListener('input', loc)); loc();
  };
  const veSoDo = async () => {
    if (!d.soDo.length) { v.innerHTML = '<div class="the">Chưa có sơ đồ.</div>'; return; }
    const chon = Luu.doc('ckSoDo', d.soDo[0].ten);
    const sd = d.soDo.find(x => x.ten === chon) || d.soDo[0];
    v.innerHTML = '<div class="hang khong-in" style="margin-bottom:10px"><select class="nhap" id="ckChonSD" style="width:auto">' + d.soDo.map(x => '<option' + (x === sd ? ' selected' : '') + '>' + h(x.ten) + '</option>').join('') + '</select><button class="nut" data-in>🖨 In A4 ngang</button></div>' +
      '<div class="khung-sd"><div class="cuon-sd" id="ckVsd"><div class="goi-y" style="padding:16px">Đang tải sơ đồ…</div></div></div><div id="ckHc"></div>' +
      (sd.bxh.length ? '<div class="the" style="margin-top:12px"><h3>Xếp hạng</h3>' + bangDuLieu([{ten: 'Hạng', k: 0}, {ten: 'VĐV / Đội', k: 1}, {ten: 'Đơn vị', k: 2}], sd.bxh) + '</div>' : '');
    $('#ckChonSD').onchange = e => { Luu.ghi('ckSoDo', e.target.value); veSoDo(); };
    const tab = / – loại trực tiếp$/.test(sd.ten) ? 'LTT - ' + sd.ten.replace(/ – loại trực tiếp$/, '') : sd.ten;
    try {
      const r = await Api.congKhai(api, 'soDoCongKhai', {tab});
      if (!r.ok) throw new Error(r.loi);
      SoDo.ve($('#ckVsd'), r); if (r.cau) $('#ckHc').innerHTML = SoDo.theHuyChuong(r);
    } catch (e) { $('#ckVsd').innerHTML = '<div class="goi-y" style="padding:16px">' + h(e.message) + '</div>'; }
  };
  const veCD = () => (d.chamDiem || []).map(n => '<div class="the"><h2>' + h(n.nd) + ' <span class="nhan ' + (n.xong ? 'xong' : 'cho') + '">' + (n.xong ? 'Xong' : 'Đang chấm') + '</span></h2>' +
    bangDuLieu([{ten: 'Hạng', so: 1, html: r => r.hang ? (r.huy ? '<span class="huy ' + r.huy + '">' + r.hang + '</span>' : h(r.hang)) : ''}, {ten: 'TT', so: 1, k: 'thuTu'}, {ten: 'VĐV', html: r => '<b>' + h(r.ten) + '</b><div class="goi-y">' + h(r.dv) + '</div>'},
      {ten: 'Điểm GK', gt: r => r.diem.filter(x => x !== '').join(' · ')}, {ten: 'Tổng', so: 1, html: r => r.tong == null ? '' : '<b>' + h(r.tong) + '</b>'}],
      n.ds.slice().sort((a, b) => (a.hang || 999) - (b.hang || 999) || (a.thuTu || 999) - (b.thuTu || 999))) + '</div>').join('');
  const veBang = () => {
    if (!d.bang.length && (d.chamDiem || []).length) { v.innerHTML = veCD(); return; }
    v.innerHTML = veCD() + (d.bang.length ? d.bang.map(n => '<div class="the"><h2>' + h(n.nd) + '</h2>' + n.bang.map(b => (n.bang.length > 1 ? '<h3>Bảng ' + h(b.ten) + (b.xong ? ' <span class="nhan xong">Xong</span>' : '') + '</h3>' : '') +
      bangDuLieu([{ten: 'Hạng', so: 1, k: 0}, {ten: 'VĐV / Đội', html: r => '<b>' + h(r[1]) + '</b><div class="goi-y">' + h(r[2]) + '</div>'}, {ten: 'Tr', so: 1, k: 3}, {ten: 'T', so: 1, k: 4}, {ten: 'B', so: 1, k: 6},
        {ten: 'Hiệu', so: 1, k: 7}, {ten: 'Điểm', so: 1, html: r => '<b>' + h(r[8]) + '</b>'}, {ten: '', k: 9}], b.rows) +
      '<details style="margin:8px 0 14px"><summary>Các trận (' + b.tran.length + ')</summary>' + bangDuLieu([{ten: 'Trận', so: 1, k: 'so'}, {ten: 'Đội 1', html: x => ten(x.a)}, {ten: 'KQ', so: 1, html: x => '<b>' + h(x.kq) + '</b>'}, {ten: 'Đội 2', html: x => ten(x.b)}], b.tran) + '</details>').join('') + '</div>').join('')
      : '<div class="the">Giải không có vòng bảng.</div>');
  };
  const veHC = () => {
    const huy = l => '<span class="huy ' + (/Vàng|Nhất/i.test(l) ? 'v' : /Bạc|Nhì/i.test(l) ? 'b' : 'd') + '">' + (/Vàng|Nhất/i.test(l) ? '1' : /Bạc|Nhì/i.test(l) ? '2' : '3') + '</span>';
    v.innerHTML = '<div class="the"><h2>Tổng sắp huy chương</h2>' + bangDuLieu([{ten: 'Hạng', so: 1, k: 0}, {ten: 'Đơn vị', html: r => '<b>' + h(r[1]) + '</b>'}, {ten: '🥇', so: 1, k: 2}, {ten: '🥈', so: 1, k: 3}, {ten: '🥉', so: 1, k: 4}, {ten: 'Tổng', so: 1, k: 5}]
      .concat(d.tongSapDiem ? [{ten: 'Điểm', so: 1, k: 6}] : []), d.tongSap, {trong: 'Chưa có huy chương.'}) + '</div>' +
      '<div class="the"><h2>Chi tiết</h2>' + bangDuLieu([{ten: 'Nội dung', k: 0}, {ten: '', html: r => huy(r[1])}, {ten: 'VĐV / Đội', html: r => '<b>' + h(r[2]) + '</b>'}, {ten: 'Đơn vị', k: 3}], d.chiTiet, {trong: 'Chưa có.'}) + '</div>';
  };
  const veDL = () => { const x = d.dieuLe || {}; v.innerHTML = '<div class="the"><h2>Điều lệ giải</h2>' + (x.pdf ? '<p><a class="nut chinh" target="_blank" rel="noopener" href="' + h(x.pdf) + '">📄 Mở file điều lệ (PDF)</a></p>' : '') + (x.text ? '<div style="white-space:pre-wrap">' + h(x.text) + '</div>' : '') + '</div>'; };
  const ve = () => { if (!dsMuc.length) { v.innerHTML = '<div class="the">Ban tổ chức chưa công bố nội dung nào.</div>'; return; } ({lich: veLich, sodo: veSoDo, bang: veBang, hc: veHC, dl: veDL})[Luu.doc('ckMuc', muc)](); };
  $$('[data-m]').forEach(b => b.onclick = () => { Luu.ghi('ckMuc', b.dataset.m); $$('[data-m]').forEach(x => x.classList.toggle('dang', x === b)); ve(); });
  ve();
  clearTimeout(CK._hen);
  CK._hen = setTimeout(() => { if (/^#\/xem/.test(location.hash) && !document.hidden && !$('.mo-nen')) CK.xem().catch(() => {}); }, 60000);
};

// Đăng ký online của đơn vị: js/dang-ky.js (CK.dangKy, CK.donVi)

// ================= THƯ KÝ SÂN =================
// Mất mạng: kết quả vào hàng chờ trên máy (localStorage), có mạng lại tự gửi; mỗi lần lưu có mã riêng → gửi lại không bị ghi 2 lần.
// Nếu Ban tổ chức đã sửa trận đó trong lúc mất mạng: KHÔNG ghi đè (quản trị thắng), máy báo cho thư ký.
CK.thuKy = async function () {
  const ts = Dieu.thamSo(), api = apiTuLink(), san = ts.get('san') || '', k = ts.get('k') || '';
  const khoa = 'tk.' + api + '|' + (ts.get('g') || '') + '|' + san;
  Khung.dat('tk', san, true);
  let tt = Luu.doc(khoa, {});
  let dev = Luu.doc('tkDev', ''); if (!dev) { dev = 'w' + maNgauNhien().slice(0, 23); Luu.ghi('tkDev', dev); }
  const luu = () => Luu.ghi(khoa, tt);
  const hang = () => tt.hang || (tt.hang = []);
  if (!api || !san || !k) { noi().innerHTML = '<div class="the">Link thư ký không đầy đủ. Xin Ban tổ chức gửi lại link.</div>'; return; }

  const dangNhap = () => {
    noi().innerHTML = '<div class="the" style="max-width:380px;margin:4vh auto;text-align:center"><h1>🏸 ' + h(san) + '</h1><p class="goi-y">Nhập mã PIN do Ban tổ chức cấp</p>' +
      '<input class="nhap" id="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="one-time-code" style="text-align:center;font-size:28px;letter-spacing:.3em">' +
      '<div class="ban-phim" style="margin-top:12px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(x => '<button type="button" data-p="' + x + '"' + (x === '✓' ? ' style="background:var(--chinh);color:#fff"' : '') + '>' + x + '</button>').join('') + '</div>' +
      '<p id="pinLoi" style="color:var(--nhan);min-height:1.5em"></p></div>';
    const o = $('#pin');
    const gui = () => dangChay(null, async () => {
      if (!/^\d{4,8}$/.test(o.value)) { $('#pinLoi').textContent = 'PIN gồm 4–8 chữ số.'; return; }
      const r = await Api.goi(api, 'tkDangNhap', {san, k, pin: o.value, dev, may: (navigator.userAgent.match(/\(([^)]+)\)/) || [, 'Trình duyệt'])[1].slice(0, 40)});
      o.value = '';
      if (!r.ok) { $('#pinLoi').textContent = r.loi; return; }
      tt.phien = r.token; tt.ten = r.ten; luu(); manHinh();
    });
    $('.ban-phim').onclick = e => { const p = e.target.dataset.p; if (p === undefined) return; if (p === '⌫') o.value = o.value.slice(0, -1); else if (p === '✓') gui(); else if (o.value.length < 8) o.value += p; };
    o.onkeydown = e => { if (e.key === 'Enter') gui(); };
    setTimeout(() => o.focus(), 50);
  };

  const taiDuLieu = async () => {
    try {
      const r = await Api.goi(api, 'tkDuLieu', {san, k, phien: tt.phien});
      if (r.dangNhapLai || (r.loi && !r.ds)) { if (r.dangNhapLai) { tt.phien = ''; luu(); dangNhap(); return null; } throw new Error(r.loi); }
      tt.duLieu = r; tt.luc = Date.now(); luu(); return r;
    } catch (e) { if (e instanceof LoiMang && tt.duLieu) return Object.assign({}, tt.duLieu, {_cu: true}); throw e; }
  };

  // gửi hàng chờ (khi có mạng)
  let dangGui = false;
  const guiHang = async () => {
    if (dangGui || !hang().length || !tt.phien) return;
    dangGui = true;
    try {
      while (hang().length) {
        const x = hang()[0];
        let r;
        try { r = await Api.goi(api, 'tkLuu', {san, k, phien: tt.phien, so: x.so, ma: x.ma, giaTri: x.giaTri, daThay: x.daThay, maGui: x.maGui, xacNhan: !!x.xacNhan}, {cho: 30000}); }
        catch (e) { if (e instanceof LoiMang) break; throw e; }
        if (r.dangNhapLai) { tt.phien = ''; luu(); Bao.loi('Phiên đã hết. Đăng nhập lại để gửi ' + hang().length + ' kết quả đang chờ.'); dangNhap(); return; }
        hang().shift(); luu();
        if (r.xungDot) await hopThoai({tieuDe: '⚠️ Trận ' + x.so + ' không được ghi', noiDung: r.loi, nut: [{chu: 'Đã hiểu', gt: 1, kieu: 'chinh'}], batBuoc: true});
        else if (r.canXacNhan && !r.khongQuyen) {
          if (await xacNhan('Trận ' + x.so + ': xóa trận sau?', 'Kết quả mới làm thay đổi người vào các trận sau, các trận này sẽ bị XÓA kết quả:\n• ' + (r.ds || []).join('\n• '), 'Đổi & xóa', true))
            { hang().unshift(Object.assign({}, x, {xacNhan: true, maGui: x.maGui + 'x'})); luu(); }
        } else if (r.khongQuyen) await hopThoai({tieuDe: 'Trận ' + x.so, noiDung: 'Sửa kết quả này làm xóa kết quả các trận sau. Thư ký không được làm việc này – liên hệ Ban tổ chức.'});
        else if (!r.ok && r.loi) Bao.loi('Trận ' + x.so + ': ' + r.loi);
        else if (r.ok) Bao.tot('Đã gửi trận ' + x.so + (x.offline ? ' (gửi lại sau khi có mạng)' : ''));
      }
    } catch (e) { baoLoi(e); } finally { dangGui = false; }
    if (!hang().length) { const r = await taiDuLieu().catch(() => null); if (r && $('#tkDs')) veDs(r); } else if (duLieuDang && $('#tkDs')) veDs(duLieuDang);
  };
  const veHang = () => {
    const el = $('#tkHang'); if (!el) return;
    const n = hang().length;
    el.innerHTML = n ? '<div class="hang-cho">⏳ <b>' + n + '</b> kết quả chưa gửi được (mất mạng). Máy sẽ tự gửi khi có mạng – đừng xóa dữ liệu trình duyệt. <button class="nut nho" id="tkGuiLai">Gửi ngay</button></div>' : '';
    const b = $('#tkGuiLai'); if (b) b.onclick = () => guiHang();
  };

  const nhapKq = async x => {
    const cho = hang().find(z => z.ma === x.ma);
    // +/− tỉ số từng bên, chọn cách thắng; vẫn gõ tay được (tỉ số set: 21-15, 21-18)
    const tach = String(cho ? cho.giaTri : x.kq || '').match(/^(\d+)\s*[:\-]\s*(\d+)$/);
    let dX = tach ? Number(tach[1]) : 0, dD = tach ? Number(tach[2]) : 0, cach = 'diem', ben = '';
    const CACH = [['diem', 'Tính điểm'], ['WO', 'Bỏ cuộc (WO)'], ['TQ', 'Truất quyền'], ['TTĐ', 'Thắng tuyệt đối'], ['TT', 'Trọng tài quyết định']];
    let n;
    const giaTriTuChon = () => cach === 'diem' ? dX + ':' + dD : !ben ? '' : ben + (cach === 'TT' ? '' : ' ' + cach);
    const tl = await hopThoai({tieuDe: 'Trận ' + x.so + ' · ' + x.nd, nut: [{chu: 'Hủy', gt: null}, {chu: 'Xác nhận', gt: 'OK', kieu: 'chinh'}],
      html: '<div class="cham"><div class="ben-x"><div class="goi-y" style="color:#cfe3f3">XANH</div><div class="ten-vdv">' + h(x.a ? x.a[0] : '?') + '<div style="font-weight:400;font-size:12px;opacity:.85">' + h(x.a ? x.a[1] : '') + '</div></div>' +
          '<div class="diem" id="dX">' + dX + '</div><div class="nut-cd"><button type="button" data-d="X-" aria-label="Xanh trừ 1">−</button><button type="button" data-d="X+" aria-label="Xanh cộng 1">+</button></div></div>' +
        '<div class="ben-d"><div class="goi-y" style="color:#f6d4d4">ĐỎ</div><div class="ten-vdv">' + h(x.b ? x.b[0] : '?') + '<div style="font-weight:400;font-size:12px;opacity:.85">' + h(x.b ? x.b[1] : '') + '</div></div>' +
          '<div class="diem" id="dD">' + dD + '</div><div class="nut-cd"><button type="button" data-d="D-" aria-label="Đỏ trừ 1">−</button><button type="button" data-d="D+" aria-label="Đỏ cộng 1">+</button></div></div></div>' +
        '<div class="goi-y" style="font-weight:600;margin-bottom:4px">Cách thắng</div><div class="cach-thang" id="cach">' + CACH.map(([k, t]) => '<button type="button" data-c="' + k + '" class="' + (k === 'diem' ? 'dang' : '') + '">' + t + '</button>').join('') + '</div>' +
        '<div class="cach-thang an" id="benThang" style="margin-top:8px"><span class="goi-y" style="align-self:center">Bên thắng:</span><button type="button" data-b="X">Xanh</button><button type="button" data-b="Đ">Đỏ</button></div>' +
        '<label class="o" style="margin-top:10px"><span>Kết quả sẽ gửi (sửa tay được)</span><input class="nhap" id="tkKq" style="font-size:22px;text-align:center" autocomplete="off" value="' + h(cho ? cho.giaTri : x.kq || '') + '" placeholder="' + (/SET/.test(x.kieu) ? '21-15, 21-18' : '3:1') + '"></label>',
      khiMo: m => { n = m;
        const capNhat = () => { $('#dX', m).textContent = dX; $('#dD', m).textContent = dD; $('#tkKq', m).value = giaTriTuChon(); };
        m.addEventListener('click', e => {
          const t = e.target;
          if (t.dataset.d) {
            if (t.dataset.d === 'X+') dX++; if (t.dataset.d === 'X-') dX = Math.max(0, dX - 1); if (t.dataset.d === 'D+') dD++; if (t.dataset.d === 'D-') dD = Math.max(0, dD - 1);
            cach = 'diem'; $$('#cach button', m).forEach(b => b.classList.toggle('dang', b.dataset.c === 'diem')); $('#benThang', m).classList.add('an'); capNhat();
          }
          if (t.dataset.c) { cach = t.dataset.c; $$('#cach button', m).forEach(b => b.classList.toggle('dang', b === t)); $('#benThang', m).classList.toggle('an', cach === 'diem'); capNhat(); }
          if (t.dataset.b) { ben = t.dataset.b; $$('#benThang button', m).forEach(b => b.classList.toggle('dang', b === t)); capNhat(); }
        }); }});
    if (tl !== 'OK') return;
    const giaTri = $('#tkKq', n).value.trim();
    const muc = {so: x.so, ma: x.ma, giaTri, daThay: x.kq || '', maGui: maNgauNhien().slice(0, 20), luc: Date.now()};
    const cu = hang().findIndex(z => z.ma === x.ma);
    if (cu >= 0) hang().splice(cu, 1, Object.assign(muc, {daThay: hang()[cu].daThay}));
    else hang().push(muc);
    luu();
    if (navigator.onLine === false) { muc.offline = true; luu(); veHang(); veDs(tt.duLieu); Bao.hien('Đã lưu trên máy – sẽ tự gửi khi có mạng.'); return; }
    await guiHang();
  };

  let duLieuDang = null;
  const veDs = d => {
    duLieuDang = d;
    const choMa = {}; hang().forEach(z => { choMa[z.ma] = z; });
    const ds = d.ds || [];
    const tiep = ds.filter(x => x.mo && !x.xong), xong = ds.filter(x => x.xong).slice(-8).reverse(), conLai = ds.filter(x => !x.mo && !x.xong);
    const the = x => { const c = choMa[x.ma];
      return '<div class="tk-tran ' + (x.mo ? '' : 'khoa') + '" data-ma="' + h(x.ma) + '"><div class="so">' + h(x.so) + '</div><div class="vs">' +
        '<div><b>' + h(x.a ? x.a[0] : x.choA || '—') + '</b></div><div><b>' + h(x.b ? x.b[0] : x.choB || '—') + '</b></div><div class="goi-y">' + h(x.nd + (x.vong ? ' · ' + x.vong : '') + (x.gio ? ' · ' + x.gio : '')) + '</div></div>' +
        (c ? '<span class="nhan cho">⏳ ' + h(c.giaTri) + '</span>' : x.xong ? '<span class="nhan xong">' + h(x.hien || x.kq) + '</span>' : x.mo ? '<button class="nut chinh nho">Nhập</button>' : '') + '</div>'; };
    $('#tkDs').innerHTML = (d._cu ? '<div class="hang-cho">⚠️ Mất mạng – danh sách lúc ' + new Date(tt.luc).toLocaleTimeString('vi-VN') + '. Vẫn nhập được các trận đang mở.</div>' : '') +
      '<h3>Trận kế tiếp</h3>' + (tiep.length ? tiep.map(the).join('') : '<p class="goi-y">Không có trận đang chờ.</p>') +
      (xong.length ? '<h3 style="margin-top:16px">Vừa xong</h3>' + xong.map(the).join('') : '') +
      (conLai.length ? '<details style="margin-top:16px"><summary>Các trận sau (' + conLai.length + ')</summary>' + conLai.map(the).join('') + '</details>' : '') +
      ((d.lichSu || []).some(z => z.coTheHoanTac) ? '<h3 style="margin-top:16px">Hoàn tác (trong 30 phút)</h3>' + d.lichSu.filter(z => z.coTheHoanTac).slice(0, 5).map(z => '<div class="hang" style="margin-bottom:6px"><span class="gian">Trận ' + h(z.tran) + ': ' + h(z.thay.map(t => t.moi).join(', ')) + ' <span class="goi-y">' + h(z.tg) + '</span></span><button class="nut nho" data-ht="' + h(z.ma) + '">↶ Hoàn tác</button></div>').join('') : '');
    veHang();
  };
  const ve = d => {
    noi().innerHTML = '<div style="max-width:640px;margin:0 auto"><div class="hang" style="margin-bottom:10px"><div class="gian"><h1 style="margin:0">' + h(san) + '</h1><div class="goi-y">' + h(tt.ten || d.ten || '') + ' · cập nhật ' + h(d.capNhat || '') + '</div></div>' +
      '<button class="nut nho" id="tkTai">⟳ Tải lại</button><button class="nut nho" id="tkThoat">Thoát</button></div><div id="tkHang"></div><div id="tkDs"></div></div>';
    veDs(d);
    $('#tkTai').onclick = e => dangChay(e.target, async () => { await guiHang(); const r = await taiDuLieu(); if (r) ve(r); });
    $('#tkThoat').onclick = async () => {
      if (hang().length && !(await xacNhan('Còn kết quả chưa gửi', 'Còn ' + hang().length + ' kết quả chưa gửi. Thoát bây giờ sẽ GIỮ chúng trên máy, đăng nhập lại sẽ gửi tiếp.', 'Thoát'))) return;
      try { await Api.goi(api, 'tkDangXuat', {san, k, phien: tt.phien}); } catch (e) {}
      tt.phien = ''; tt.duLieu = null; luu(); dangNhap(); // thoát: xóa danh sách trận lưu tạm, giữ hàng chờ chưa gửi
    };
    $('#tkDs').onclick = e => {
      const ht = e.target.closest('[data-ht]');
      if (ht) return dangChay(ht, async () => {
        if (!(await xacNhan('Hoàn tác?', 'Khôi phục kết quả trước của trận này.', 'Hoàn tác'))) return;
        const r = await Api.goi(api, 'tkHoanTac', {san, k, phien: tt.phien, ma: ht.dataset.ht});
        if (!r.ok) throw new Error(r.loi); Bao.tot('Đã hoàn tác.'); const d2 = await taiDuLieu(); if (d2) ve(d2);
      });
      const t = e.target.closest('.tk-tran'); if (!t) return;
      const x = (duLieuDang.ds || []).find(z => z.ma === t.dataset.ma);
      if (!x) return;
      if (!x.mo) return hopThoai({tieuDe: 'Trận ' + x.so, noiDung: x.lyDo || 'Trận này chưa mở.'});
      nhapKq(x).catch(baoLoi);
    };
  };
  const manHinh = async () => {
    noi().innerHTML = '<div class="the goi-y">Đang tải…</div>';
    let d;
    try { d = await taiDuLieu(); }
    catch (e) {
      noi().innerHTML = '<div class="the" style="max-width:480px;margin:6vh auto;text-align:center"><h2>Chưa tải được danh sách trận</h2><p>' + h(e.message) + '</p>' +
        (hang().length ? '<p class="hang-cho">⏳ ' + hang().length + ' kết quả vẫn giữ trên máy, sẽ gửi khi có mạng.</p>' : '') + '<button class="nut chinh" id="tkThuLai">Thử lại</button></div>';
      $('#tkThuLai').onclick = () => manHinh();
      return;
    }
    if (d) { ve(d); guiHang(); }
  };
  // tín hiệu trực tuyến cho quản trị (10A): 25 giây/lần, kèm số kết quả đang chờ gửi
  const nhip = () => { if (tt.phien && navigator.onLine !== false) Api.goi(api, 'tkNhip', {san, k, phien: tt.phien, hangCho: hang().length}).catch(() => {}); };
  window.addEventListener('online', () => { if (/^#\/tk/.test(location.hash)) { guiHang(); nhip(); } });
  clearInterval(CK._tkHen);
  CK._tkHen = setInterval(() => {
    if (!/^#\/tk/.test(location.hash)) return clearInterval(CK._tkHen);
    nhip();
    if (hang().length) guiHang();
    else if (!document.hidden && !$('.mo-nen') && tt.phien) taiDuLieu().then(r => { if (r && !r._cu) veDs(r); }).catch(() => {});
  }, 25000);
  if (tt.phien) { await manHinh(); nhip(); } else dangNhap();
};
