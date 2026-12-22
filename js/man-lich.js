/* Màn hình 9: Danh sách trận & lịch sân (quyết định 3C): khung Kế hoạch (ngày / buổi / sân) + phương án xếp (Theo vòng / Theo nội dung / Rút ngắn),
 * "Chạy thử 3 phương án", xem theo ngày / buổi / sân, kéo-thả đổi thứ tự hoặc đổi sân, báo VĐV đấu liền, giờ chung kết dự kiến. */
'use strict';
const phutGio = x => { const m = String(x || '').match(/(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
MH.lich = async function () {
  if (canDangNhap()) return;
  Khung.dat('lich', 'Danh sách trận & lịch sân'); choTai();
  const [d, tt] = await Promise.all([Api.qt('lich', {}, {docDem: true}), Api.qt('thongTin', {}, {docDem: true})]);
  kiemOk(d); const kh = (tt && tt.keHoach) || {};
  // trạng thái: Xong / Đang đấu (trận đầu tiên chưa xong, đủ 2 bên của mỗi sân) / Chờ
  const dangDau = {};
  d.dsSan.forEach(s => { const x = d.ds.filter(z => z.san === s).sort((a, b) => a.so - b.so).find(z => !z.xong && z.sanSang); if (x) dangDau[x.khoa] = 1; });
  const trangThai = x => x.xong ? 'Xong' : dangDau[x.khoa] ? 'Đang đấu' : 'Chờ';
  const ck = d.ds.filter(x => /chung kết/i.test(x.vong || x.moTa || '') && !/bán/i.test(x.vong || '')).map(x => (x.ngay ? x.ngay + ' ' : '') + x.gio).filter(x => phutGio(x) != null);
  const lienTiep = d.ds.filter(x => x.canhBao).length;
  const che = Luu.doc('lichCheDo2', 'san');
  noi().innerHTML = baoCu(d) + tieuDeTrang('Danh sách trận & lịch sân', '<button class="nut chinh an" id="luu">💾 Lưu thứ tự mới</button><button class="nut nau" data-in>⎙ In lịch</button>', d.ds.length + ' trận · ' + d.dsSan.length + ' sân') +
    '<div class="the khong-in"><h2>Kế hoạch & phương án xếp lịch</h2>' +
      (kh.coTab ? '<div class="luoi-form"><label class="o"><span>Phương án xếp</span><select class="nhap" id="pa">' + (kh.dsPA || []).map(p => '<option' + (kh.pa === p ? ' selected' : '') + '>' + h(p) + '</option>').join('') + '</select></label>' +
        '<label class="o"><span>Chung kết</span><select class="nhap" id="ck">' + (kh.dsCK || []).map(p => '<option' + (kh.ck === p ? ' selected' : '') + '>' + h(p) + '</option>').join('') + '</select></label>' +
        '<div class="o"><span class="goi-y" style="font-weight:600">Khung</span><div class="goi-y">' + kh.buoi.length + ' buổi · ' + (kh.dsSan || []).length + ' sân · ' + h(kh.macDinh || '?') + ' phút/trận. Sửa giờ buổi ở <a href="#/thong-tin">Thông tin & điều lệ</a>.</div></div></div>' +
        '<div class="hang"><button class="nut" id="luuPA">Lưu phương án</button><button class="nut" id="chayThu">🧪 Chạy thử 3 phương án</button><button class="nut" id="taoKH">🗓 Cập nhật kế hoạch</button><button class="nut chinh" id="lapLich">⚙ Lập lịch</button></div>'
        : '<p class="goi-y">Chưa có tab Kế hoạch thi đấu (khung ngày / buổi / sân). Tạo sau khi đã bốc thăm / chia bảng.</p><div class="hang"><button class="nut chinh" id="taoKH">🗓 Tạo kế hoạch thi đấu</button><button class="nut" id="lapLich">⚙ Lập lịch (không theo giờ)</button></div>') + '</div>' +
    '<div class="luoi khong-in" style="margin-bottom:14px"><div class="the the-so"><b>' + d.ds.filter(x => x.xong).length + ' / ' + d.ds.length + '</b><span>trận xong</span></div>' +
      '<div class="the the-so"><b>' + Object.keys(dangDau).length + '</b><span>trận đang đấu</span></div>' +
      '<div class="the the-so"><b style="color:' + (lienTiep ? 'var(--nhan)' : 'inherit') + '">' + lienTiep + '</b><span>cảnh báo VĐV đấu liền / trùng giờ</span></div>' +
      '<div class="the the-so"><b>' + h(ck.length ? ck[ck.length - 1] : '—') + '</b><span>giờ chung kết dự kiến (cuối cùng)</span></div></div>' +
    '<div class="tab-con khong-in">' + [['san', 'Theo sân (kéo-thả)'], ['ngay', 'Theo ngày'], ['buoi', 'Theo buổi'], ['gio', 'Lưới giờ'], ['ds', 'Danh sách']].map(([k, t]) => '<button data-che="' + k + '" class="' + (che === k ? 'dang' : '') + '">' + t + '</button>').join('') + '</div>' +
    (d.ds.length ? '' : '<div class="the">Chưa có lịch. Bấm “Lập lịch”.</div>') + '<div id="vungLich"></div>';
  const ten = x => x.xanh || x.vdvDo ? h(x.xanh || '?') + ' <span class="goi-y">vs</span> ' + h(x.vdvDo || '?') : '<span class="goi-y">Chờ kết quả trận trước</span>';
  const chipTT = x => { const t = trangThai(x); return '<span class="chip ' + (t === 'Xong' ? 'xanh' : t === 'Đang đấu' ? 'vang' : '') + '">' + t + '</span>'; };
  const theTran = x => '<div class="tran-the ' + (x.xong ? 'xong' : x.sanSang ? '' : 'cho') + '" data-k="' + h(x.khoa) + '"><div class="t1"><span>Trận ' + h(x.so) + '</span><span>' + h(x.gio || '') + '</span></div>' +
    '<div>' + ten(x) + '</div><div class="t2">' + h(x.nd) + (x.vong ? ' · ' + h(x.vong) : '') + (x.kq ? ' · <b>' + h(x.kq) + '</b>' : '') + ' ' + chipTT(x) + '</div>' + (x.canhBao ? '<div class="t2" style="color:var(--nhan)">⚠ ' + h(x.canhBao) + '</div>' : '') + '</div>';
  const vung = $('#vungLich');
  const bangDS = ds => bangDuLieu([{ten: 'Trận', so: 1, k: 'so'}, {ten: 'Sân', k: 'san'}, {ten: 'Ngày', k: 'ngay'}, {ten: 'Giờ', k: 'gio'}, {ten: 'Nội dung', k: 'nd'}, {ten: 'Vòng', k: 'vong'},
    {ten: 'Xanh', html: x => '<b>' + h(x.xanh) + '</b><div class="goi-y">' + h(x.dvX) + '</div>'}, {ten: 'KQ', so: 1, html: x => x.kq ? '<b>' + h(x.kq) + '</b>' : ''},
    {ten: 'Đỏ', html: x => '<b>' + h(x.vdvDo) + '</b><div class="goi-y">' + h(x.dvD) + '</div>'}, {ten: 'Trạng thái', html: x => chipTT(x) + (x.canhBao ? '<div class="goi-y" style="color:var(--nhan)">⚠ ' + h(x.canhBao) + '</div>' : '')}],
    ds.slice().sort((a, b) => (a.ngay || '').localeCompare(b.ngay || '') || (phutGio(a.gio) || 0) - (phutGio(b.gio) || 0) || a.san.localeCompare(b.san, 'vi', {numeric: true}) || a.so - b.so));
  const theoNhom = k => {
    const nhom = [...new Set(d.ds.map(x => (k === 'buoi' ? [x.ngay, x.buoi].filter(Boolean).join(' · ') : x.ngay) || 'Chưa xếp ngày'))];
    vung.innerHTML = nhom.map(n => { const ds = d.ds.filter(x => ((k === 'buoi' ? [x.ngay, x.buoi].filter(Boolean).join(' · ') : x.ngay) || 'Chưa xếp ngày') === n);
      return '<div class="the"><h2>' + h(n) + ' <span class="goi-y">· ' + ds.length + ' trận</span></h2>' + bangDS(ds) + '</div>'; }).join('');
  };
  const veSan = () => {
    const theoSan = {}; d.dsSan.forEach(s => { theoSan[s] = d.ds.filter(x => x.san === s).sort((a, b) => a.so - b.so); });
    vung.innerHTML = '<p class="goi-y khong-in">Kéo thẻ trận để đổi thứ tự hoặc chuyển sân (điện thoại: giữ ngón tay 0,3 giây rồi kéo). Trận đã có kết quả không kéo được. Xong bấm “Lưu thứ tự mới”.</p>' +
      '<div class="cot-san">' + Object.keys(theoSan).map(s => '<div class="cot" data-san="' + h(s) + '"><h3><span>' + h(s) + '</span><span class="goi-y">' + theoSan[s].length + ' trận</span></h3>' + theoSan[s].map(theTran).join('') + '</div>').join('') + '</div>';
    KeoTha.gan(vung, () => { $('#luu').classList.remove('an'); });
  };
  const veGio = () => {
    const ngay = [...new Set(d.ds.map(x => x.ngay).filter(Boolean))];
    if (!d.ds.some(x => phutGio(x.gio) != null)) { vung.innerHTML = '<div class="the">Lịch chưa có giờ dự kiến. Tạo Kế hoạch thi đấu rồi Lập lịch.</div>'; return; }
    vung.innerHTML = (ngay.length ? ngay : ['']).map(nd => {
      const ds = d.ds.filter(x => (x.ngay || '') === nd && phutGio(x.gio) != null); if (!ds.length) return '';
      const t0 = Math.floor(Math.min(...ds.map(x => phutGio(x.gio))) / 60) * 60, t1 = Math.ceil((Math.max(...ds.map(x => phutGio(x.gio))) + 30) / 60) * 60, px = 48 / 60;
      return '<div class="the"><h3>' + h(nd || 'Lịch') + '</h3><div style="display:grid;grid-template-columns:52px repeat(' + d.dsSan.length + ',minmax(140px,1fr));overflow-x:auto">' +
        '<div></div>' + d.dsSan.map(s => '<div style="font-weight:700;padding:4px">' + h(s) + '</div>').join('') +
        '<div>' + Array.from({length: (t1 - t0) / 60}, (_, i) => '<div style="height:48px;font-size:11px;color:var(--mo)">' + String(t0 / 60 + i).padStart(2, '0') + ':00</div>').join('') + '</div>' +
        d.dsSan.map(s => '<div style="position:relative;height:' + ((t1 - t0) * px) + 'px;border-left:1px solid var(--vien);background:repeating-linear-gradient(#fff 0 47px,var(--vien) 47px 48px)">' +
          ds.filter(x => x.san === s).sort((a, b) => phutGio(a.gio) - phutGio(b.gio)).map((x, i, a) => { const b = phutGio(x.gio), sau = a[i + 1] ? phutGio(a[i + 1].gio) : b + 30, dai = Math.max(18, (Math.min(sau, b + 90) - b) * px - 2);
            return '<div style="position:absolute;left:2px;right:2px;top:' + ((b - t0) * px) + 'px;height:' + dai + 'px;background:' + (x.xong ? 'var(--tot-nen)' : dangDau[x.khoa] ? '#fbf0d0' : '#fff8ea') + ';border:1px solid ' + (x.canhBao ? 'var(--nhan)' : 'var(--phu)') + ';border-radius:6px;font-size:11px;padding:2px 4px;overflow:hidden">' +
              '<b>Trận ' + h(x.so) + '</b> ' + h(String(x.gio).split(' ')[0]) + '<br>' + h(x.xanh || '?') + ' – ' + h(x.vdvDo || '?') + '</div>'; }).join('') + '</div>').join('') + '</div></div>';
    }).join('');
  };
  const ve = () => (({san: veSan, ngay: () => theoNhom('ngay'), buoi: () => theoNhom('buoi'), gio: veGio, ds: () => { vung.innerHTML = '<div class="the">' + bangDS(d.ds) + '</div>'; }})[Luu.doc('lichCheDo2', 'san')] || veSan)();
  $$('[data-che]').forEach(b => b.onclick = () => { Luu.ghi('lichCheDo2', b.dataset.che); $$('[data-che]').forEach(x => x.classList.toggle('dang', x === b)); ve(); });
  if (d.ds.length) ve();
  const chay = (id, ham, tieuDe) => { const b = $('#' + id); if (b) b.onclick = () => dangChay(b, async () => { if (await chayChucNang(ham, {tieuDe})) MH.lich(); }); };
  chay('lapLich', 'lapLichSchema_DutDiem_ChuanHoaVanBan', 'Lập lịch'); chay('taoKH', 'taoKeHoachThiDau', 'Kế hoạch thi đấu');
  const ct = $('#chayThu'); if (ct) ct.onclick = () => dangChay(ct, () => chayChucNang('chayThuKeHoach', {tieuDe: 'Chạy thử 3 phương án'}));
  const lp = $('#luuPA'); if (lp) lp.onclick = () => dangChay(lp, async () => { kiemOk(await Api.qt('luuThongTin', {keHoach: {pa: $('#pa').value, ck: $('#ck').value}})); Bao.tot('Đã lưu phương án. Bấm “Lập lịch” để xếp lại.'); });
  $('#luu').onclick = e => dangChay(e.target, async () => {
    const thuTu = {}; $$('.cot', vung).forEach(c => { thuTu[c.dataset.san] = $$('.tran-the', c).map(t => t.dataset.k); });
    const r = await Api.qt('ganLich', {thuTu});
    if (!r.ok) { Bao.loi(r.loi); return MH.lich(); }
    Bao.tot(r.khongDoi ? 'Không có thay đổi.' : '✅ Đã lưu: đổi ' + r.soDoi + ' trận. Số trận, giờ dự kiến và tab sân đã cập nhật.'); MH.lich();
  });
};

// Kéo-thả dùng Pointer Events (chuột + cảm ứng). Điện thoại: giữ 300 ms rồi kéo, để vẫn cuộn được bình thường.
const KeoTha = {
  gan(vung, khiDoi) {
    let keo = null;
    vung.addEventListener('pointerdown', e => {
      const t = e.target.closest('.tran-the'); if (!t || t.classList.contains('xong') || e.button > 0) return;
      const bd = {x: e.clientX, y: e.clientY, t, id: e.pointerId, cham: e.pointerType !== 'mouse'};
      bd.hen = setTimeout(() => batDau(bd, e), bd.cham ? 300 : 0);
      const huy = ev => { if (!keo && Math.hypot(ev.clientX - bd.x, ev.clientY - bd.y) > 8) { clearTimeout(bd.hen); bo(); } };
      const bo = () => { clearTimeout(bd.hen); window.removeEventListener('pointermove', huy); window.removeEventListener('pointerup', bo); };
      window.addEventListener('pointermove', huy); window.addEventListener('pointerup', bo);
      bd.bo = bo;
    });
    const batDau = (bd) => {
      bd.bo();
      const t = bd.t, rc = t.getBoundingClientRect();
      const bong = t.cloneNode(true); bong.classList.add('bong-keo'); bong.style.width = rc.width + 'px'; document.body.appendChild(bong);
      const cho = document.createElement('div'); cho.className = 'cho-tha';
      t.classList.add('keo');
      keo = {t, bong, cho, dx: bd.x - rc.left, dy: bd.y - rc.top};
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (x) {}
      const di = ev => {
        ev.preventDefault();
        bong.style.left = (ev.clientX - keo.dx) + 'px'; bong.style.top = (ev.clientY - keo.dy) + 'px';
        const el = document.elementFromPoint(ev.clientX, ev.clientY), cot = el && el.closest('.cot');
        if (!cot) return;
        const the = $$('.tran-the', cot).filter(x => x !== t);
        const sau = the.find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
        if (sau) cot.insertBefore(cho, sau); else cot.appendChild(cho);
        // tự cuộn khi kéo gần mép
        const vc = $('.cot-san', vung), rv = vc.getBoundingClientRect();
        if (ev.clientX > rv.right - 40) vc.scrollLeft += 12; if (ev.clientX < rv.left + 40) vc.scrollLeft -= 12;
        if (ev.clientY > innerHeight - 60) scrollBy(0, 12); if (ev.clientY < 90) scrollBy(0, -12);
      };
      const tha = () => {
        window.removeEventListener('pointermove', di); window.removeEventListener('pointerup', tha); window.removeEventListener('pointercancel', tha);
        if (cho.parentNode) { cho.parentNode.insertBefore(t, cho); cho.remove(); khiDoi(); }
        t.classList.remove('keo'); bong.remove(); keo = null;
        $$('.cot', vung).forEach(c => { $('h3 .goi-y', c).textContent = $$('.tran-the', c).length + ' trận'; });
      };
      window.addEventListener('pointermove', di, {passive: false}); window.addEventListener('pointerup', tha); window.addEventListener('pointercancel', tha);
    };
    vung.addEventListener('touchmove', e => { if (keo) e.preventDefault(); }, {passive: false});
    vung.addEventListener('contextmenu', e => { if (e.target.closest('.tran-the')) e.preventDefault(); });
  }
};
