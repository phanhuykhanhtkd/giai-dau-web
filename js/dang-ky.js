/* ĐĂNG KÝ CỦA ĐƠN VỊ (web 2.8 – quyết định 1A, 22/12/2026)
 * - #/dk?api&g&ma : link chung, 3 bước: Nhập (tự lưu nháp trên máy) → Xem lại & chốt (bản in, Word / Excel / PDF) → Link kiểm tra.
 *   Chỉ khi bấm "Xác nhận & chốt" mới ghi vào Sheets; ảnh tải lên ngay sau đó bằng mã tải 2 giờ.
 * - #/dv?api&g&dv : link kiểm tra (CHỈ XEM). Sai thì "Báo Ban tổ chức"; chỉ khi BTC trả về (link mới) mới sửa / chốt lại được. Xem tải bản in theo mẫu BTC (Word / Excel / PDF), tải ảnh VĐV,
 *   xem lịch + kết quả của đơn vị mình, phiếu xác nhận có QR, lịch sử thay đổi. Không thấy dữ liệu đơn vị khác.
 * Mọi kiểm tra (trùng VĐV, điều kiện, hạn, khóa) chạy lại ở Apps Script; kiểm tra trên máy chỉ để báo sớm. */
'use strict';
const DK = {
  // ---------- tiện ích ----------
  linkRieng(api, g, dv) { const q = new URLSearchParams(Object.assign({api}, g ? {g} : {}, {dv})); return location.origin + location.pathname + '#/dv?' + q.toString(); },
  khoaMay(api, g) { return 'dvCua.' + api + '|' + (g || ''); },
  nho(api, g, o) { Luu.ghi(this.khoaMay(api, g), Object.assign({luc: Date.now()}, o)); },
  daNho(api, g) { return Luu.doc(this.khoaMay(api, g), null); },
  // dd/mm/yyyy (nhận 5/6/2010, 05-06-2010, 2010-06-05)
  ngay(s) {
    s = String(s || '').trim(); let m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/), d, t, n;
    if (m) { d = +m[1]; t = +m[2]; n = +m[3]; } else if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { n = +m[1]; t = +m[2]; d = +m[3]; } else return '';
    const x = new Date(n, t - 1, d);
    if (x.getFullYear() !== n || x.getMonth() !== t - 1 || x.getDate() !== d || n < 1930 || x > new Date()) return '';
    return String(d).padStart(2, '0') + '/' + String(t).padStart(2, '0') + '/' + n;
  },
  goNgay(el) { // gõ 05062010 → 05/06/2010
    const v = el.value, so = v.replace(/\D/g, '').slice(0, 8);
    if ([...v].some((c, i) => /[\/.\-]/.test(c) && i !== 2 && i !== 5)) return; // tự gõ kiểu 3/3/2011
    if (/[\/.\-]$/.test(v) && (so.length === 2 || so.length === 4)) return;
    el.value = so.length > 4 ? so.slice(0, 2) + '/' + so.slice(2, 4) + '/' + so.slice(4) : so.length > 2 ? so.slice(0, 2) + '/' + so.slice(2) : so;
  },
  demNguoc(han) {
    const m = String(han || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); if (!m) return null;
    const t = new Date(+m[3], +m[2] - 1, +m[1], m[4] ? +m[4] : 23, m[5] ? +m[5] : 59) - Date.now();
    if (t <= 0) return {het: true, chu: 'Đã hết hạn'};
    const ng = Math.floor(t / 864e5), gi = Math.floor(t / 36e5) % 24, ph = Math.floor(t / 6e4) % 60;
    return {het: false, gap: t < 2 * 864e5, chu: 'Còn ' + (ng ? ng + ' ngày ' : '') + (ng < 3 ? gi + ' giờ ' : '') + (!ng ? ph + ' phút' : '')};
  },
  moTaDK(n) { return [n.gt, n.nsTu || n.nsDen ? 'sinh ' + (n.nsTu || '…') + '–' + (n.nsDen || '…') : '', n.cnTu != null || n.cnDen != null ? (n.cnTu != null ? n.cnTu : '…') + '–' + (n.cnDen != null ? n.cnDen : '…') + ' kg' : '', n.toiDa ? 'tối đa ' + n.toiDa + ' / đơn vị' : ''].filter(Boolean).join(' · '); },
  // trường nhập thêm theo mẫu BTC: cột của mẫu + trường BTC yêu cầu
  truong(mau) {
    const ch = (mau && mau.cauHinh) || {}, cot = (ch.cot || []).map(c => c.truong), bb = ch.batBuoc || [];
    const co = k => cot.includes(k) || bb.includes(k);
    const them = [];
    if (co('dinhDanh')) them.push({k: 'dinhDanh', nhan: 'Số định danh / CCCD', bb: bb.includes('dinhDanh'), goiY: 'Số định danh cá nhân'});
    if (co('dai')) them.push({k: 'dai', nhan: 'Cấp đai / đẳng', bb: bb.includes('dai')});
    (ch.truongThem || []).forEach(t => them.push({k: t.k, nhan: t.nhan, bb: bb.includes(t.k), khac: true}));
    (ch.cot || []).filter(c => c.truong === 'khac' && c.nhan).forEach(c => { const k = 'x_' + MauDK.khoa(c.nhan).replace(/ /g, '_').slice(0, 16); if (!them.some(t => t.k === k)) them.push({k, nhan: c.nhan, bb: bb.includes(k), khac: true}); });
    if (co('ghiChu')) them.push({k: 'ghiChu', nhan: 'Ghi chú', bb: bb.includes('ghiChu')});
    return {them, canNang: !cot.length || cot.includes('can') || bb.includes('cn')};
  },
  // ---------- kiểm tra 1 VĐV ngay trên máy ----------
  kiem(x, dsND, tr, tatCa) {
    const loi = [], canh = [], n = dsND.find(z => z.nd === x.nd), doi = n && n.doi;
    if (!x.ten) loi.push('thiếu họ tên');
    if (!x.nd) loi.push('chưa chọn nội dung');
    if (!doi) {
      if (!x.ngaySinh) loi.push('thiếu ngày sinh'); else if (!this.ngay(x.ngaySinh)) loi.push('ngày sinh không đúng (dd/mm/yyyy)');
      if (!x.gt) loi.push('chưa chọn giới tính');
      tr.them.filter(t => t.bb && !(t.khac ? (x.khac || {})[t.k] : x[t.k])).forEach(t => loi.push('thiếu ' + t.nhan.toLowerCase()));
    }
    if (n) {
      const ns = Number(String(this.ngay(x.ngaySinh) || '').slice(-4)), cn = Number(String(x.cn || '').replace(',', '.'));
      if (n.gt && x.gt && n.gt !== x.gt) loi.push('nội dung dành cho ' + n.gt);
      if (n.nsTu && ns && ns < n.nsTu) loi.push('năm sinh phải từ ' + n.nsTu);
      if (n.nsDen && ns && ns > n.nsDen) loi.push('năm sinh phải đến ' + n.nsDen);
      if (n.cnTu != null && cn && cn < n.cnTu) loi.push('cân nặng phải từ ' + n.cnTu + ' kg');
      if (n.cnDen != null && cn && cn > n.cnDen) loi.push('cân nặng không quá ' + n.cnDen + ' kg');
      if ((n.cnTu != null || n.cnDen != null) && !x.cn && !doi) canh.push('nên ghi cân nặng');
    }
    const k = khongDau(x.ten).replace(/\s+/g, ' ').trim();
    if (k && tatCa) {
      const cung = tatCa.filter(y => y !== x && khongDau(y.ten).replace(/\s+/g, ' ').trim() === k);
      if (cung.some(y => y.nd === x.nd && (y.ngaySinh || '') === (x.ngaySinh || ''))) loi.push('trùng VĐV cùng nội dung trong danh sách');
      else if (cung.some(y => this.ngay(y.ngaySinh) && this.ngay(x.ngaySinh) && this.ngay(y.ngaySinh) !== this.ngay(x.ngaySinh))) canh.push('cùng họ tên, khác ngày sinh – kiểm tra lại');
    }
    return {loi, canh};
  },
  // ---------- mẫu đăng ký ----------
  _mau: {},
  async layMau(api, du, thongTin) {
    const k = api + '|' + JSON.stringify(du);
    if (this._mau[k]) return this._mau[k];
    let r = null;
    try { r = await Api.goi(api, 'dkMauTep', du); } catch (e) { r = null; }
    const ch = (thongTin.mau && thongTin.mau.cauHinh) || {};
    let m;
    if (r && r.ok && r.coMau && r.duLieu) m = {buf: Uint8Array.from(atob(r.duLieu), c => c.charCodeAt(0)), cauHinh: ch, ten: r.ten || 'Mẫu BTC', loai: r.loai, chuan: false};
    else m = {buf: MauDK.taoMauChuan(thongTin.giai, {coAnh: (ch.batBuoc || []).includes('anh'), dinhDanh: (ch.batBuoc || []).includes('dinhDanh'), dai: (ch.batBuoc || []).includes('dai')}), cauHinh: {}, ten: 'Mẫu chuẩn', loai: 'docx', chuan: true};
    this._mau[k] = m; return m;
  },
  duLieuIn(o) { return {dv: o.dv || '', lienHe: o.lienHe || '', sdt: o.sdt || '', vdv: (o.vdv || []).filter(x => x.ten), giai: o.giai || {}, ngay: new Date(), dongTrong: o.vdv && o.vdv.some(x => x.ten) ? 0 : 5}; },
  async veXemTruoc(el, mau, du, nhap) {
    try { el.innerHTML = await MauDK.xemTruoc(mau.buf, mau.cauHinh, du, {nhap}); this.coGian(el); }
    catch (e) { el.innerHTML = '<div class="goi-y" style="padding:20px">Không vẽ được bản xem trước: ' + h(e.message) + '</div>'; }
  },
  coGian(el) { // thu nhỏ trang A4 vừa khung
    const tr = $('.trang-a4', el); if (!tr) return;
    tr.style.transform = ''; el.style.height = '';
    const w = tr.offsetWidth, k = Math.min(1, (el.clientWidth - 2) / w);
    tr.style.transform = 'scale(' + k + ')'; el.style.height = Math.ceil(tr.offsetHeight * k + 4) + 'px';
  },
  tenTep(dv, duoi) { return ('Danh sách đăng ký - ' + (dv || 'đơn vị')).replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 90) + '.' + duoi; },
  async taiWord(mau, du) {
    if (mau.loai === 'xlsx') return this.taiExcel(mau, du);
    const b = await MauDK.dien(mau.buf, mau.cauHinh, du);
    taiVe(this.tenTep(du.dv, 'docx'), new Blob([b], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));
  },
  async taiExcel(mau, du) {
    if (mau.loai === 'xlsx') { const b = await MauDK.dien(mau.buf, mau.cauHinh, du); taiVe(this.tenTep(du.dv, 'xlsx'), new Blob([b], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})); return; }
    const p = await MauDK.phanTich(mau.buf, 'mau.docx');
    taiVe(this.tenTep(du.dv, 'xlsx'), await MauDK.xlsxTheoCot({cot: p.cot}, du));
  },
  // In / lưu PDF: chỉ in trang A4 (ẩn mọi phần khác)
  async inMau(mau, du, nhap) {
    const v = document.createElement('div'); v.id = 'vungIn';
    v.innerHTML = await MauDK.xemTruoc(mau.buf, mau.cauHinh, du, {nhap});
    const tr = $('.trang-a4', v), ngang = tr && tr.dataset.kho === 'ngang';
    this.inHtml(v, ngang ? 'A4 landscape' : 'A4 portrait');
  },
  inHtml(v, kho) {
    const st = document.createElement('style'); st.textContent = '@page{size:' + kho + ';margin:0}';
    document.head.appendChild(st); document.body.appendChild(v); document.body.classList.add('in-rieng');
    const xong = () => { document.body.classList.remove('in-rieng'); v.remove(); st.remove(); window.removeEventListener('afterprint', xong); };
    window.addEventListener('afterprint', xong); setTimeout(() => { print(); setTimeout(xong, 1500); }, 60);
  },
  // ---------- nhập danh sách từ file Excel / Word đã điền theo mẫu ----------
  async docFile(f, dsND) {
    const buf = new Uint8Array(await f.arrayBuffer());
    let dong = [];
    if (/\.docx$/i.test(f.name)) dong = (await MauDK.vanBanDocx(buf)).split('\n').filter(l => l.includes(' | ')).map(l => l.split(' | '));
    else if (/\.xlsx$/i.test(f.name)) { const x = await DocXlsx.docXlsx(buf.buffer); dong = [].concat(...x.tenSheet.map(t => x.sheets[t])); }
    else if (/\.(csv|txt)$/i.test(f.name)) dong = new TextDecoder().decode(buf).split(/\r?\n/).map(l => l.split(/\t|;|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s => s.replace(/^"|"$/g, '')));
    else throw new Error('Chọn file Excel (.xlsx), Word (.docx) hoặc CSV.');
    let dau = -1, cot = [];
    for (let i = 0; i < Math.min(dong.length, 40); i++) { const c = dong[i].map(x => MauDK.nhanCot(x)); if (c.includes('ten') && c.filter(t => t && t !== 'khac').length >= 2) { dau = i; cot = c; break; } }
    if (dau < 0) throw new Error('Không thấy hàng tiêu đề có "Họ và tên" trong file.');
    // tiêu đề 2 tầng (Năm sinh → Nam / Nữ)
    const duoi = (dong[dau + 1] || []).map(x => MauDK.nhanCot(x));
    if (duoi.includes('gtNam') || duoi.includes('gtNu')) { cot = cot.map((c, i) => duoi[i] === 'gtNam' || duoi[i] === 'gtNu' ? duoi[i] : c); dau++; }
    const ndTen = s => { const k = khongDau(s).replace(/\s+/g, ''); const n = dsND.find(z => khongDau(z.nd).replace(/\s+/g, '') === k); return n ? n.nd : s; };
    return dong.slice(dau + 1).map(r => {
      const x = {khac: {}}; cot.forEach((c, i) => {
        const v = String(r[i] == null ? '' : r[i]).trim(); if (!v) return;
        if (c === 'ten') x.ten = v; else if (c === 'ngaySinh') x.ngaySinh = this.ngay(v) || (/^\d{5}$/.test(v) ? this.ngay(new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10)) : v);
        else if (c === 'namSinh') x.ngaySinh = x.ngaySinh || v; else if (c === 'gt') x.gt = /^n[uữ]/i.test(khongDau(v)) && !/^nam/i.test(khongDau(v)) ? 'Nữ' : /^nam/i.test(khongDau(v)) ? 'Nam' : '';
        else if (c === 'gtNam') { x.gt = 'Nam'; x.ngaySinh = x.ngaySinh || this.ngay(v) || v; } else if (c === 'gtNu') { x.gt = 'Nữ'; x.ngaySinh = x.ngaySinh || this.ngay(v) || v; }
        else if (c === 'nd') x.nd = ndTen(v); else if (c === 'can') x.cn = v.replace(/[^\d.,]/g, ''); else if (c === 'dinhDanh') x.dinhDanh = v; else if (c === 'dai') x.dai = v; else if (c === 'ghiChu') x.ghiChu = v;
      });
      return x;
    }).filter(x => x.ten && !/^(tổng|cộng|người lập)/i.test(x.ten));
  },
  // ---------- ảnh 3×4: cắt giữa, 480×640, JPEG, nén dưới ~280 KB ----------
  async nenAnh(f) {
    if (!/^image\//.test(f.type)) throw new Error('Chọn file ảnh (JPG / PNG).');
    if (f.size > 25 * 1024 * 1024) throw new Error('Ảnh quá lớn (> 25 MB).');
    const url = URL.createObjectURL(f);
    try {
      const im = await new Promise((ok, loi) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => loi(new Error('Không đọc được ảnh này.')); i.src = url; });
      const W = 480, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'), k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, hh = im.naturalHeight * k;
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - w) / 2, (H - hh) / 2.6, w, hh);
      for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) { const d = cv.toDataURL('image/jpeg', q).split(',')[1]; if (d.length < 380000) return d; }
      throw new Error('Ảnh không nén được đủ nhỏ.');
    } finally { URL.revokeObjectURL(url); }
  },
  // ---------- bảng nhập VĐV (dùng cho trang đăng ký và trang riêng) ----------
  // o: {el, ds, dsND, tr, khiDoi, khoa: [VĐV đã duyệt – chỉ xem]}
  banNhap(o) {
    const gtSel = v => '<option value=""></option><option' + (v === 'Nam' ? ' selected' : '') + '>Nam</option><option' + (v === 'Nữ' ? ' selected' : '') + '>Nữ</option>';
    const ndSel = v => '<option value="">— Chọn nội dung —</option>' + o.dsND.map(n => '<option' + (n.nd === v ? ' selected' : '') + '>' + h(n.nd) + '</option>').join('') + (v && !o.dsND.some(n => n.nd === v) ? '<option selected>' + h(v) + '</option>' : '');
    const the = (x, i) => '<div class="vdv-dong" data-i="' + i + '"><span class="stt">' + (i + 1 + (o.khoa || []).length) + '</span>' +
      '<label><span>Họ và tên *</span><input class="nhap" data-k="ten" value="' + h(x.ten || '') + '" autocomplete="off" placeholder="Nguyễn Văn A"></label>' +
      '<label><span>Ngày sinh *</span><input class="nhap" data-k="ngaySinh" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" value="' + h(x.ngaySinh || '') + '"></label>' +
      '<label><span>Giới tính *</span><select class="nhap" data-k="gt">' + gtSel(x.gt) + '</select></label>' +
      '<label class="rong"><span>Nội dung *</span><select class="nhap" data-k="nd">' + ndSel(x.nd) + '</select></label>' +
      (o.tr.canNang ? '<label><span>Cân nặng (kg)</span><input class="nhap" data-k="cn" inputmode="decimal" value="' + h(x.cn || '') + '"></label>' : '') +
      o.tr.them.map(t => '<label class="' + (t.k === 'ghiChu' ? 'rong' : '') + '"><span>' + h(t.nhan) + (t.bb ? ' *' : '') + '</span><input class="nhap" data-k="' + h(t.k) + '"' + (t.khac ? ' data-khac' : '') + ' value="' + h(t.khac ? (x.khac || {})[t.k] || '' : x[t.k] || '') + '"></label>').join('') +
      '<div class="tac"><button type="button" class="nut nho" data-sao title="Thêm VĐV giống dòng này (cùng đơn vị, khác nội dung)" aria-label="Nhân bản dòng">⎘</button><button type="button" class="nut nho vien-nguy" data-bo aria-label="Bỏ VĐV">✕</button></div>' +
      '<div class="bao-dong" data-bao></div></div>';
    const khoa = (o.khoa || []).map((x, i) => '<div class="vdv-dong khoa"><span class="stt">' + (i + 1) + '</span><div class="khoa-nd"><b>' + h(x.ten) + '</b> <span class="goi-y">' + h([x.ngaySinh || x.ns, x.gt, x.nd, x.cn ? x.cn + ' kg' : ''].filter(Boolean).join(' · ')) + '</span></div><span class="chip xanh">🔒 BTC đã duyệt</span></div>').join('');
    const ve = () => { o.el.innerHTML = khoa + o.ds.map(the).join('') + (!o.ds.length && !khoa ? '<div class="trong-ds">Chưa có VĐV. Bấm <b>＋ Thêm VĐV</b> hoặc nhập từ file.</div>' : ''); bao(); };
    const doc = () => {
      o.ds = $$('.vdv-dong[data-i]', o.el).map(el => { const x = {khac: {}}; $$('[data-k]', el).forEach(i => { const v = i.value.trim(); if (i.hasAttribute('data-khac')) { if (v) x.khac[i.dataset.k] = v; } else x[i.dataset.k] = v; }); return x; });
      return o.ds;
    };
    const bao = () => {
      const tatCa = (o.khoa || []).concat(o.ds); let nLoi = 0;
      $$('.vdv-dong[data-i]', o.el).forEach(el => {
        const x = o.ds[+el.dataset.i]; if (!x) return;
        const trong = !x.ten && !x.nd && !x.ngaySinh;
        const k = trong ? {loi: [], canh: []} : DK.kiem(x, o.dsND, o.tr, tatCa), n = o.dsND.find(z => z.nd === x.nd), b = $('[data-bao]', el);
        if (k.loi.length) nLoi++;
        el.classList.toggle('co-loi', !!k.loi.length);
        b.innerHTML = k.loi.length ? '⚠️ ' + h(k.loi.join(' · ')) : k.canh.length ? '<span class="canh">ⓘ ' + h(k.canh.join(' · ')) + '</span>' : n && DK.moTaDK(n) ? '<span class="dk">Điều kiện: ' + h(DK.moTaDK(n)) + '</span>' : '';
      });
      o.soLoi = nLoi;
    };
    o.el.oninput = e => { if (e.target.dataset.k === 'ngaySinh' && e.inputType !== 'deleteContentBackward') DK.goNgay(e.target); doc(); bao(); o.khiDoi && o.khiDoi(); };
    o.el.onchange = e => { if (e.target.dataset.k === 'ngaySinh') { const v = DK.ngay(e.target.value); if (v) e.target.value = v; } doc(); bao(); o.khiDoi && o.khiDoi(); };
    o.el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const el = b.closest('[data-i]'); if (!el) return; doc();
      const i = +el.dataset.i;
      if (b.hasAttribute('data-bo')) { o.ds.splice(i, 1); ve(); o.khiDoi && o.khiDoi(); }
      if (b.hasAttribute('data-sao')) { const x = Object.assign({}, o.ds[i], {nd: '', cn: o.ds[i].cn}); o.ds.splice(i + 1, 0, x); ve(); o.khiDoi && o.khiDoi(); setTimeout(() => { const s = $$('[data-k="nd"]', o.el)[i + 1]; if (s) s.focus(); }, 30); }
    };
    o.them = () => { doc(); const tr = o.ds[o.ds.length - 1] || {}; o.ds.push({gt: tr.gt || '', nd: tr.nd || ''}); ve(); o.khiDoi && o.khiDoi(); setTimeout(() => { const s = $$('[data-k="ten"]', o.el).pop(); if (s) { s.focus(); s.scrollIntoView({block: 'center', behavior: 'smooth'}); } }, 30); };
    o.datDs = ds => { o.ds = ds; ve(); o.khiDoi && o.khiDoi(); };
    o.layDs = () => doc().filter(x => x.ten || x.nd || x.ngaySinh).map(x => Object.assign({}, x, {ngaySinh: DK.ngay(x.ngaySinh) || x.ngaySinh}));
    o.ve = ve;
    ve();
    return o;
  },
  bangTin(ds) {
    if (!ds || !ds.length) return '';
    return '<div class="the bang-tin"><h2>📢 Bảng tin Ban tổ chức</h2>' + ds.slice(0, 6).map(b => '<div class="tin' + (b.ghim ? ' ghim' : '') + '"><div class="hang"><b class="gian">' + (b.ghim ? '📌 ' : '') + h(b.tieuDe) + '</b><span class="goi-y">' + h(b.luc || '') + '</span></div>' + (b.noiDung ? '<div class="nd">' + h(b.noiDung) + '</div>' : '') + '</div>').join('') + '</div>';
  },
  theTaiLieu(d) {
    const dl = d.dieuLe || {};
    const nut = [dl.docx ? '<a class="nut nho" target="_blank" rel="noopener" href="' + h(dl.docx) + '">📄 Điều lệ (Word)</a>' : '', dl.pdf ? '<a class="nut nho" target="_blank" rel="noopener" href="' + h(dl.pdf) + '">📕 Điều lệ (PDF)</a>' : ''].filter(Boolean).join('');
    return (nut || d.lePhi) ? '<div class="the"><h3>Tài liệu & lệ phí</h3>' + (nut ? '<div class="hang">' + nut + '</div>' : '') + (d.lePhi ? '<p style="margin:10px 0 0"><b>Lệ phí:</b> ' + h(d.lePhi) + '</p>' : '') + '</div>' : '';
  },
  theDieuKien(nd) {
    return '<details class="the"><summary><b>Điều kiện các nội dung (' + nd.length + ')</b></summary><div style="margin-top:10px">' + bangDuLieu([{ten: 'Nội dung', html: n => '<b>' + h(n.nd) + '</b>'}, {ten: 'Điều kiện', gt: n => DK.moTaDK(n) || 'Không giới hạn'}, {ten: 'Ghi chú', k: 'ghiChu'}], nd) + '</div></details>';
  }
};

// ================= LINK CHUNG: ĐĂNG KÝ LẦN ĐẦU =================
CK.dangKy = async function () {
  const api = apiTuLink(), ts = Dieu.thamSo(), ma = ts.get('ma') || '', g = ts.get('g') || '';
  Khung.dat('dk', 'Đăng ký thi đấu', true);
  if (!api || !ma) { noi().innerHTML = '<div class="the">Link đăng ký không đầy đủ. Xin Ban tổ chức gửi lại link.</div>'; return; }
  noi().innerHTML = '<div class="the goi-y">Đang tải…</div>';
  const d = await Api.goi(api, 'dangKyThongTin', {ma});
  if (!d.ok) { noi().innerHTML = '<div class="the dk-loi-to"><div style="font-size:42px">🔗</div><h2>Không mở được trang đăng ký</h2><p>' + h(d.loi) + '</p></div>'; return; }
  Khung.datTen(d.giai.ten + ' · Đăng ký');
  const cu = DK.daNho(api, g), nd = d.noiDung, tr = DK.truong(d.mau), dn = DK.demNguoc(d.han);
  const anhBB = ((d.mau && d.mau.cauHinh && d.mau.cauHinh.batBuoc) || []).includes('anh');
  const nhap = Luu.doc('dkNhap.' + ma, {dv: '', lienHe: '', sdt: '', vdv: []}), moLuc = Date.now();
  const anh = {}; // ảnh đã nén trên máy: khóa người → base64 (chỉ tải lên sau khi chốt, bằng mã tải 2 giờ)
  const daDK = new Set((d.daDangKy || []).map(x => khongDau(x)));
  const buocTT = n => '<div class="the dk-buoc"><div class="tien-trinh">' + ['Nhập danh sách', 'Xem lại & chốt', 'Link kiểm tra'].map((t, i) =>
    '<div class="' + (i < n ? 'xong' : i === n ? 'toi' : '') + '"><i>' + (i < n ? '✓' : i + 1) + '</i><b>' + t + '</b><small>' + ['Đơn vị, VĐV, ảnh', 'Xem bản in, tải về', 'Chỉ xem – sai báo BTC'][i] + '</small></div>').join('') + '</div></div>';
  noi().innerHTML = '<div class="anh-nen dk-dau"><div class="gian"><div class="nhan-tren">ĐĂNG KÝ THI ĐẤU</div><h1>' + h(d.giai.ten) + '</h1><div>' + h([d.giai.diaDiem, d.giai.thoiGian].filter(Boolean).join(' · ')) + '</div></div>' +
      (d.han ? '<div class="dem-nguoc' + (dn && dn.gap ? ' gap' : '') + '"><small>Hạn chót</small><b>' + h(d.han) + '</b>' + (dn ? '<span>' + h(dn.chu) + '</span>' : '') + '</div>' : '') + '</div>' +
    (cu ? '<div class="the dk-da-co"><div class="gian"><b>Máy này đã đăng ký cho “' + h(cu.ten) + '”.</b><div class="goi-y">Xem lại danh sách, tải bản in: mở trang kiểm tra của đơn vị.</div></div><a class="nut chinh" href="' + h(cu.link) + '">Mở trang của đơn vị →</a></div>' : '') +
    DK.bangTin(d.bangTin) +
    (!d.mo ? '<div class="the dk-loi-to"><div style="font-size:42px">' + (d.quaHan ? '⏰' : '🔒') + '</div><h2>' + (d.quaHan ? 'Đã hết hạn đăng ký' : 'Ban tổ chức chưa mở đăng ký') + '</h2><p class="goi-y">Đơn vị đã đăng ký vẫn mở được trang riêng để xem danh sách. Cần hỗ trợ: liên hệ Ban tổ chức.</p></div>' + DK.theTaiLieu(d) + DK.theDieuKien(nd) :
    '<div id="dkTT">' + buocTT(0) + '</div>' +
    '<div class="dk-luoi" id="dkB1"><form id="fdk" class="dk-trai" novalidate>' +
      '<div class="the"><h2><i class="buoc">1</i>Thông tin đơn vị</h2>' +
        '<label class="o"><span>Đơn vị *</span>' + (d.donVi.length ? '<select class="nhap" id="dkDv"><option value="">— Chọn đơn vị —</option>' + d.donVi.map(x => '<option value="' + h(x) + '"' + (daDK.has(khongDau(x)) ? ' disabled' : '') + (x === nhap.dv ? ' selected' : '') + '>' + h(x) + (daDK.has(khongDau(x)) ? ' (đã đăng ký)' : '') + '</option>').join('') + '</select>'
          : '<input class="nhap" id="dkDv" list="dkGoiY" value="' + h(nhap.dv) + '" placeholder="Tên CLB / đơn vị" autocomplete="organization"><datalist id="dkGoiY">' + (d.goiYDonVi || []).map(x => '<option>' + h(x) + '</option>').join('') + '</datalist>') + '</label>' +
        '<div class="o-bay" aria-hidden="true"><label>Trang web của đơn vị<input id="dkWeb" name="website" tabindex="-1" autocomplete="off"></label></div>' + // ô bẫy chống bot
        '<div class="hang"><label class="o gian"><span>Người liên hệ (trưởng đoàn / HLV) *</span><input class="nhap" id="dkLh" value="' + h(nhap.lienHe) + '" autocomplete="name"></label>' +
        '<label class="o gian"><span>SĐT liên hệ *</span><input class="nhap" id="dkSdt" inputmode="tel" value="' + h(nhap.sdt) + '" autocomplete="tel"></label></div>' +
        '<p class="goi-y" style="margin:0">🔒 SĐT, ngày sinh chỉ Ban tổ chức và đơn vị thấy – không hiện ở trang công khai. Bản nhập được <b>tự lưu trên máy này</b> đến khi chốt.</p></div>' +
      '<div class="the"><div class="hang" style="margin-bottom:8px"><h2 class="gian" style="margin:0"><i class="buoc">2</i>Vận động viên <span class="chip" id="dkDem">0</span></h2>' +
        '<label class="nut nho" title="File Excel / Word đã điền theo mẫu">⤒ Nhập từ file<input type="file" id="dkFile" accept=".xlsx,.docx,.csv" hidden></label></div>' +
        '<div id="dkDs" class="vdv-ds"></div><button type="button" class="nut" id="dkThem" style="margin-top:8px">＋ Thêm VĐV</button></div>' +
      '<div class="the"><div class="hang"><h2 class="gian" style="margin:0"><i class="buoc">3</i>Ảnh VĐV <span class="chip" id="dkAnhDem"></span></h2>' + (anhBB ? '<span class="chip vang">Ban tổ chức yêu cầu ảnh</span>' : '<span class="chip">Không bắt buộc</span>') + '</div>' +
        '<p class="goi-y">Ảnh thẻ 3×4, rõ mặt. Ảnh được nén trên máy và tải lên cùng lúc chốt. <b>Sau khi chốt không đổi ảnh được</b> (cần đổi: báo Ban tổ chức).</p><div class="anh-luoi" id="dkAnh"></div></div>' +
      '<div class="the"><div id="dkTom" class="dk-tom"></div><div id="dkLoi"></div><button class="nut chinh nut-to" id="dkTiep">Tiếp: Xem lại toàn bộ →</button>' +
        '<p class="goi-y" style="text-align:center;margin:8px 0 0">Chưa gửi gì ở bước này. Bước sau bạn xem bản in, tải Word / Excel / PDF rồi mới <b>xác nhận & chốt</b>.</p></div>' +
    '</form><aside class="dk-phai"><div class="the dinh-dinh"><div class="hang"><h3 class="gian" style="margin:0">Xem trước bản in</h3><span class="chip" id="dkTenMau"></span></div>' +
      '<div class="khung-a4" id="dkXem"><div class="goi-y" style="padding:20px">Đang tải mẫu…</div></div></div>' +
      DK.theTaiLieu(d) + DK.theDieuKien(nd) + '</aside></div><div id="dkB2" class="an"></div>');
  if (!d.mo) return;
  let mau = null, xacNhanTen = false;
  const duIn = () => DK.duLieuIn({dv: $('#dkDv').value, lienHe: $('#dkLh').value, sdt: $('#dkSdt').value, vdv: bn.layDs(), giai: d.giai});
  const xem = () => { clearTimeout(xem._h); xem._h = setTimeout(() => { if (mau && $('#dkXem') && $('#dkDv')) DK.veXemTruoc($('#dkXem'), mau, duIn(), true); }, 350); };
  const luu = () => { nhap.dv = $('#dkDv').value; nhap.lienHe = $('#dkLh').value; nhap.sdt = $('#dkSdt').value; nhap.vdv = bn.layDs(); Luu.ghi('dkNhap.' + ma, nhap); };
  const khoaNg = x => khongDau(x.ten).replace(/\s+/g, ' ').trim() + '|' + (DK.ngay(x.ngaySinh) || '');
  const nguoi = () => [...new Map(bn.layDs().filter(x => x.ten).map(x => [khoaNg(x), x])).values()];
  const veAnh = () => {
    const ds = nguoi(), el = $('#dkAnh'); if (!el) return;
    $('#dkAnhDem').textContent = ds.filter(x => anh[khoaNg(x)]).length + '/' + ds.length;
    el.innerHTML = ds.length ? ds.map(x => { const k = khoaNg(x), a = anh[k]; return '<div class="anh-the"><div class="anh-o' + (a ? ' co' : '') + '">' + (a ? '<img alt="Ảnh ' + h(x.ten) + '" src="data:image/jpeg;base64,' + a + '">' : '<span>Chưa có ảnh</span>') + '</div>' +
      '<b>' + h(x.ten) + '</b><small>' + h(x.ngaySinh || '') + '</small><label class="nut nho' + (a ? '' : ' chinh') + '">' + (a ? '↻ Đổi' : '⤒ Chọn ảnh') + '<input type="file" accept="image/*" hidden data-anh="' + h(k) + '"></label></div>'; }).join('')
      : '<p class="goi-y" style="margin:0">Thêm VĐV trước, rồi chọn ảnh cho từng người.</p>';
  };
  const tom = () => {
    const ds = bn.layDs(), m = {}; ds.forEach(x => { if (x.nd) m[x.nd] = (m[x.nd] || 0) + 1; });
    $('#dkDem').textContent = ds.length;
    $('#dkTom').innerHTML = ds.length ? '<div class="hang">' + Object.keys(m).map(k => '<span class="chip nau">' + h(k) + ': ' + m[k] + '</span>').join('') + '</div>' + (bn.soLoi ? '<p class="loi-chu">⚠️ Còn ' + bn.soLoi + ' VĐV chưa hợp lệ (xem dòng tô đỏ).</p>' : '') : '<p class="goi-y" style="margin:0">Chưa có VĐV.</p>';
  };
  const bn = DK.banNhap({el: $('#dkDs'), ds: nhap.vdv.length ? nhap.vdv : [{}], dsND: nd, tr, khiDoi: () => { xacNhanTen = false; luu(); tom(); xem(); veAnh(); }});
  tom(); veAnh();
  ['dkDv', 'dkLh', 'dkSdt'].forEach(i => $('#' + i).addEventListener('input', () => { luu(); xem(); }));
  $('#dkThem').onclick = () => bn.them();
  $('#dkAnh').onchange = e => {
    const k = e.target.dataset.anh; if (k === undefined) return; const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    dangChay(e.target.closest('label'), async () => { anh[k] = await DK.nenAnh(f); veAnh(); });
  };
  $('#dkFile').onchange = e => dangChay(null, async () => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const ds = await DK.docFile(f, nd);
    if (!ds.length) throw new Error('File không có VĐV nào.');
    const cuDs = bn.layDs();
    const cach = cuDs.length ? await hopThoai({tieuDe: 'Nhập ' + ds.length + ' VĐV từ file', noiDung: 'Danh sách đang có ' + cuDs.length + ' VĐV.', nut: [{chu: 'Hủy', gt: null}, {chu: 'Thay toàn bộ', gt: 'thay'}, {chu: 'Thêm vào cuối', gt: 'them', kieu: 'chinh'}]}) : 'thay';
    if (!cach) return;
    bn.datDs(cach === 'them' ? cuDs.concat(ds) : ds); Bao.tot('Đã nhập ' + ds.length + ' VĐV – kiểm tra lại các dòng tô đỏ.');
  });
  window.onresize = () => { const x = $('#dkXem'); if (x && !$('#dkB1').classList.contains('an')) DK.coGian(x); const y = $('#dkXem2'); if (y) DK.coGian(y); };
  DK.layMau(api, {ma}, d).then(m => { mau = m; $('#dkTenMau').textContent = m.chuan ? 'Mẫu chuẩn' : 'Mẫu BTC · ' + m.loai.toUpperCase(); xem(); }).catch(baoLoi);
  const duGui = () => ({ma, dv: nhap.dv.trim(), lienHe: nhap.lienHe.trim(), sdt: nhap.sdt.trim(), vdv: bn.layDs(), web: ($('#dkWeb') || {}).value || '', tg: Date.now() - moLuc, xacNhan: xacNhanTen});
  const veBuoc = n => { $('#dkTT').innerHTML = buocTT(n); $('#dkB1').classList.toggle('an', n !== 0); $('#dkB2').classList.toggle('an', n !== 1); scrollTo({top: 0, behavior: 'smooth'}); };
  // ---------- BƯỚC 1 → 2: kiểm trên máy + máy chủ (chưa ghi) ----------
  $('#fdk').onsubmit = e => {
    e.preventDefault(); luu();
    const ds = bn.layDs(), loiO = $('#dkLoi');
    const bao = t => { loiO.innerHTML = '<div class="bao-loi">' + h(t).replace(/\n/g, '<br>') + '</div>'; loiO.scrollIntoView({behavior: 'smooth', block: 'center'}); };
    if (!nhap.dv.trim()) return bao('Chọn / nhập tên đơn vị.');
    if (!nhap.lienHe.trim() || nhap.sdt.replace(/\D/g, '').length < 9) return bao('Nhập người liên hệ và số điện thoại (ít nhất 9 số).');
    if (!ds.length) return bao('Thêm ít nhất 1 VĐV.');
    if (bn.soLoi) { const el = $('.vdv-dong.co-loi'); if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'}); return bao('Còn ' + bn.soLoi + ' VĐV chưa hợp lệ – sửa các dòng tô đỏ.'); }
    loiO.innerHTML = '';
    dangChay($('#dkTiep'), async () => {
      let r = await Api.goi(api, 'dangKyGui', Object.assign(duGui(), {kiemTra: true}));
      if (r.canXacNhan) { if (!(await xacNhan('Kiểm tra lại', r.loi, 'Đúng, là người khác nhau'))) return; xacNhanTen = true; r = await Api.goi(api, 'dangKyGui', Object.assign(duGui(), {kiemTra: true})); }
      if (r.daDangKy) { await hopThoai({tieuDe: 'Đơn vị đã đăng ký', html: '<p>' + h(r.loi) + '</p><p class="goi-y">Mở <b>link riêng</b> đã nhận lúc đăng ký để xem. Mất link: liên hệ Ban tổ chức để được cấp lại.</p>'}); return; }
      if (!r.ok) return bao(r.loi);
      const thieuAnh = nguoi().filter(x => !anh[khoaNg(x)]); // kiểm ảnh SAU máy chủ: lỗi trùng / điều kiện báo trước
      if (anhBB && thieuAnh.length) { $('#dkAnh').scrollIntoView({behavior: 'smooth', block: 'center'}); return bao('Ban tổ chức yêu cầu ảnh: còn ' + thieuAnh.length + ' VĐV chưa có ảnh.'); }
      veB2();
    });
  };
  // ---------- BƯỚC 2: xem lại toàn bộ, tải về, xác nhận & chốt ----------
  const veB2 = () => {
    const du = duIn(), ds = du.vdv, m = {}; ds.forEach(x => { m[x.nd] = (m[x.nd] || 0) + 1; });
    const coAnh = nguoi().filter(x => anh[khoaNg(x)]).length;
    $('#dkB2').innerHTML = '<div class="dk-luoi in"><div>' +
      '<div class="the"><div class="hang" style="margin-bottom:10px"><h2 class="gian" style="margin:0">Kiểm tra lại toàn bộ</h2><button type="button" class="nut nho" id="dkSua">← Sửa lại</button></div>' +
        '<div class="luoi dv-so">' + [['Đơn vị', du.dv], ['Người liên hệ', du.lienHe + ' · ' + du.sdt], ['Số VĐV', ds.length], ['Ảnh', coAnh + '/' + nguoi().length]].map(([t, v]) => '<div class="the-so"><b>' + h(v) + '</b><span>' + t + '</span></div>').join('') + '</div>' +
        '<div class="hang" style="margin:10px 0">' + Object.keys(m).map(k => '<span class="chip nau">' + h(k) + ': ' + m[k] + '</span>').join('') + '</div>' +
        bangDuLieu([{ten: 'STT', so: 1, gt: x => ds.indexOf(x) + 1}, {ten: 'Họ và tên', html: x => '<b>' + h(x.ten) + '</b>'}, {ten: 'Ngày sinh', gt: x => DK.ngay(x.ngaySinh) || x.ngaySinh || ''}, {ten: 'Giới tính', k: 'gt'}, {ten: 'Nội dung', k: 'nd'}, {ten: 'Cân (kg)', so: 1, k: 'cn'},
          {ten: 'Ảnh', html: x => anh[khoaNg(x)] ? '<span class="chip xanh">Có</span>' : '<span class="chip">—</span>'}], ds) + '</div>' +
      '<div class="the"><div class="hang" style="margin-bottom:8px"><h3 class="gian" style="margin:0">Bản in theo mẫu</h3><span class="chip">' + h(mau ? (mau.chuan ? 'Mẫu chuẩn' : 'Mẫu BTC') : '') + '</span></div><div class="khung-a4" id="dkXem2"><div class="goi-y" style="padding:20px">Đang vẽ…</div></div></div></div>' +
      '<aside><div class="the dinh-dinh"><h3>Tải về để kiểm tra</h3><p class="goi-y">Bản xem trước (có chữ BẢN NHÁP). Bản chính thức tải ở trang kiểm tra sau khi chốt.</p>' +
        '<div class="cot-nut"><button class="nut" id="dkWord">⬇ Word (.docx)</button><button class="nut" id="dkExcel">⬇ Excel (.xlsx)</button><button class="nut" id="dkPdf">🖨 In / lưu PDF</button></div></div>' +
        '<div class="the dk-chot"><h3>Xác nhận & chốt</h3><p class="bao-canh">Sau khi chốt <b>không sửa được</b> danh sách và ảnh. Thấy sai: bấm <b>“Báo Ban tổ chức”</b> ở trang kiểm tra.</p>' +
        '<label class="o-chon"><input type="checkbox" id="dkCam"> Tôi đã kiểm tra, thông tin đúng và VĐV đủ điều kiện theo điều lệ.</label><div id="dkLoi2"></div>' +
        '<button class="nut chinh nut-to" id="dkChot">✔ Xác nhận & chốt</button></div></aside></div>';
    veBuoc(1);
    if (mau) DK.veXemTruoc($('#dkXem2'), mau, du, true);
    $('#dkSua').onclick = () => veBuoc(0);
    $('#dkWord').onclick = e => dangChay(e.target, () => DK.taiWord(mau, du));
    $('#dkExcel').onclick = e => dangChay(e.target, () => DK.taiExcel(mau, du));
    $('#dkPdf').onclick = e => dangChay(e.target, () => DK.inMau(mau, du, true));
    $('#dkChot').onclick = e => {
      if (!$('#dkCam').checked) { $('#dkLoi2').innerHTML = '<div class="bao-loi">Đánh dấu ô xác nhận trước khi chốt.</div>'; return; }
      $('#dkLoi2').innerHTML = '';
      dangChay(e.target, async () => {
        const r = await Api.goi(api, 'dangKyGui', duGui());
        if (r.canXacNhan) { veBuoc(0); throw new Error(r.loi); }
        if (!r.ok) { $('#dkLoi2').innerHTML = '<div class="bao-loi">' + h(r.loi).replace(/\n/g, '<br>') + '</div>'; return; }
        const link = DK.linkRieng(api, g, r.maDV);
        DK.nho(api, g, {ten: r.dv, link});
        Luu.xoa('dkNhap.' + ma);
        // tải ảnh bằng mã tải (2 giờ) – link riêng không có quyền đổi ảnh
        const ds2 = nguoi().filter(x => anh[khoaNg(x)]); let loiAnh = 0;
        for (let i = 0; i < ds2.length; i++) {
          e.target.textContent = 'Đang tải ảnh ' + (i + 1) + '/' + ds2.length + '…';
          try { const a = await Api.goi(api, 'dvAnh', {tai: r.maTai, ten: ds2[i].ten, ngaySinh: DK.ngay(ds2[i].ngaySinh) || '', duLieu: anh[khoaNg(ds2[i])]}); if (!a.ok) loiAnh++; } catch (x) { loiAnh++; }
        }
        veBuoc(2);
        await DK.thanhCong(Object.assign({loiAnh}, r), link, d);
        location.href = link;
      });
    };
  };
};
// Thông báo chốt thành công + link kiểm tra (QR, chép, chia sẻ)
DK.thanhCong = function (r, link, d) {
  return hopThoai({tieuDe: 'Đã chốt đăng ký', batBuoc: true, html:
    '<div class="tc"><div class="tc-dau"><div class="tc-dau-o">✓</div><h2>Đã chốt đăng ký của<br>' + h(r.dv) + '</h2><p>' + r.soVdv + ' VĐV · Mã phiếu <b>' + h(r.maPhieu) + '</b> · ' + h(r.luc) + (r.tuDuyet ? ' · Ban tổ chức đã tự duyệt' : '') + '</p></div>' +
    (r.loiAnh ? '<p class="bao-loi">' + r.loiAnh + ' ảnh chưa tải lên được – báo Ban tổ chức để bổ sung.</p>' : '') +
    '<div class="tc-link"><div class="tc-qr">' + qrSvg(link, 132) + '</div><div class="gian"><b>Link kiểm tra của đơn vị</b><p class="goi-y">Dùng để <b>xem</b> danh sách, <b>tải bản in</b>, xem lịch & kết quả. <b>Không sửa được</b> – thấy sai bấm “Báo Ban tổ chức”. Lưu lại, không gửi đơn vị khác.</p>' +
      '<input class="nhap" readonly value="' + h(link) + '" id="tcLink"><div class="hang" style="margin-top:8px"><button type="button" class="nut nho chinh" id="tcChep">📋 Chép link</button>' + (navigator.share ? '<button type="button" class="nut nho" id="tcChia">↗ Gửi qua Zalo / tin nhắn</button>' : '') + '</div></div></div>' +
    '<ol class="tc-buoc"><li><b>Tải bản in</b> (Word / PDF) ở trang kiểm tra.</li><li>Trưởng đoàn <b>ký, đóng dấu</b>, gửi Ban tổ chức.</li><li>Chờ Ban tổ chức <b>duyệt</b>' + (d.han ? ' (hạn ' + h(d.han) + ')' : '') + '.</li></ol></div>',
    nut: [{chu: 'Mở trang kiểm tra →', gt: 'OK', kieu: 'chinh'}],
    khiMo: n => { $('#tcChep', n).onclick = () => chep(link); const c = $('#tcChia', n); if (c) c.onclick = () => navigator.share({title: 'Link kiểm tra – ' + r.dv, text: 'Link kiểm tra đăng ký ' + d.giai.ten + ' của ' + r.dv, url: link}).catch(() => {}); }});
};

// ================= LINK RIÊNG CỦA ĐƠN VỊ =================
CK.donVi = async function () {
  const api = apiTuLink(), ts = Dieu.thamSo(), ma = ts.get('dv') || '', g = ts.get('g') || '';
  Khung.dat('dv', 'Đơn vị', true);
  if (!api || !ma) { noi().innerHTML = '<div class="the">Link không đầy đủ. Xin Ban tổ chức gửi lại link.</div>'; return; }
  if (!CK._dvMuc) CK._dvMuc = 'ds';
  if (!noi().querySelector('.dv-trang')) noi().innerHTML = '<div class="the goi-y">Đang tải hồ sơ đơn vị…</div>';
  const d = await Api.goi(api, 'dvXem', {dv: ma});
  if (!d.ok) { noi().innerHTML = '<div class="the dk-loi-to"><div style="font-size:42px">🔗</div><h2>Không mở được trang đơn vị</h2><p>' + h(d.loi) + '</p></div>'; return; }
  DK.nho(api, g, {ten: d.dv, link: location.href});
  Khung.datTen(d.dv + ' · ' + d.giai.ten);
  const hs = d.hoSo, tt = hs.tt, daChot = tt === 'Đã chốt' || tt === 'Đã duyệt', tr = DK.truong(d.mau), dn = DK.demNguoc(d.han);
  const duyet = d.vdv.filter(x => x.duyet), chua = d.vdv.filter(x => !x.duyet);
  const nguoi = [...new Map(d.vdv.map(x => [khongDau(x.ten) + '|' + (x.ngaySinh || x.ns), x])).values()];
  const coAnh = nguoi.filter(x => x.anh).length;
  const buoc = [['Đã gửi', hs.guiDau], ['Đã chốt', hs.chot], ['BTC duyệt', tt === 'Đã duyệt' ? hs.capNhat : '']];
  const dat = tt === 'Đã duyệt' ? 3 : tt === 'Đã chốt' ? 2 : 1;
  const lp = /^Đã nộp/.test(hs.lePhi || ''), thu = /^Đã làm/.test(hs.thuTuc || '');
  const muc = [['ds', '📋 Danh sách'], ['in', '🖨 Bản in & tải về'], ['anh', '🖼 Ảnh VĐV'], ['lich', '📅 Lịch & kết quả'], ['phieu', '🎫 Phiếu xác nhận'], ['ls', '🕘 Lịch sử'], ['tin', '📢 Bảng tin' + (d.bangTin.length ? ' (' + d.bangTin.length + ')' : '')]];
  noi().innerHTML = '<div class="dv-trang"><div class="anh-nen dk-dau"><div class="gian"><div class="nhan-tren">TRANG RIÊNG CỦA ĐƠN VỊ</div><h1>' + h(d.dv) + '</h1><div>' + h(d.giai.ten) + (d.giai.thoiGian ? ' · ' + h(d.giai.thoiGian) : '') + '</div></div>' +
      (d.han && !daChot ? '<div class="dem-nguoc' + (dn && dn.gap ? ' gap' : '') + '"><small>Hạn sửa / chốt</small><b>' + h(d.han) + '</b>' + (dn ? '<span>' + h(dn.chu) + '</span>' : '') + '</div>' : '') + '</div>' +
    '<div class="the"><div class="tien-trinh' + (tt === 'Trả về' ? ' tra' : '') + '">' + buoc.map((b, i) => '<div class="' + (i < dat ? 'xong' : i === dat ? 'toi' : '') + '"><i>' + (i < dat ? '✓' : i + 1) + '</i><b>' + b[0] + '</b><small>' + h(b[1] || '') + '</small></div>').join('') + '</div>' +
      (tt === 'Trả về' ? '<div class="bao-loi" style="margin-top:12px"><b>Ban tổ chức trả về để sửa:</b> ' + h(hs.lyDo || '') + '<br><span>Sửa danh sách rồi bấm <b>Chốt danh sách</b> lại.</span></div>' : '') +
      (!d.mo && !daChot ? '<div class="bao-loi" style="margin-top:12px">' + (d.quaHan ? '⏰ Đã hết hạn đăng ký – danh sách giữ nguyên như đã gửi. Liên hệ Ban tổ chức nếu cần.' : '🔒 Ban tổ chức đang tạm đóng đăng ký.') + '</div>' : '') +
      '<div class="luoi dv-so" style="margin-top:14px">' +
        [['VĐV đăng ký', d.vdv.length, ''], ['BTC đã duyệt', duyet.length, ''], ['Ảnh VĐV', coAnh + '/' + nguoi.length, d.anhBatBuoc && coAnh < nguoi.length ? 'canh' : ''], ['Lệ phí', lp ? 'Đã nộp' : 'Chưa nộp', lp ? 'tot' : ''], ['Thủ tục', thu ? 'Đã xong' : 'Chưa', thu ? 'tot' : '']]
          .map(([t, v, l]) => '<div class="the-so ' + l + '"><b>' + h(v) + '</b><span>' + t + '</span></div>').join('') + '</div></div>' +
    '<div class="tab-con">' + muc.map(([k, t]) => '<button data-m="' + k + '" class="' + (CK._dvMuc === k ? 'dang' : '') + '">' + t + '</button>').join('') + '</div><div id="dvNoi"></div></div>';
  const v = $('#dvNoi');
  const duIn = vdv => DK.duLieuIn({dv: d.dv, lienHe: hs.lienHe, sdt: hs.sdt, vdv, giai: d.giai});
  const veDs = () => {
    if (!d.suaDuoc) {
      v.innerHTML = '<div class="the"><div class="hang" style="margin-bottom:10px"><h2 class="gian" style="margin:0">Danh sách ' + d.vdv.length + ' VĐV</h2>' + (daChot ? '<span class="chip xanh">Đã chốt' + (hs.chot ? ' · ' + h(hs.chot) : '') + '</span>' : '') + '</div>' +
        bangDuLieu([{ten: 'STT', so: 1, gt: x => d.vdv.indexOf(x) + 1}, {ten: 'Họ và tên', html: x => '<b>' + h(x.ten) + '</b>'}, {ten: 'Ngày sinh', gt: x => x.ngaySinh || x.ns}, {ten: 'Giới tính', k: 'gt'}, {ten: 'Nội dung', k: 'nd'}, {ten: 'Cân (kg)', so: 1, k: 'cn'},
          {ten: 'Trạng thái', html: x => '<span class="chip ' + (x.duyet ? 'xanh' : 'vang') + '">' + h(x.duyet ? 'Đã duyệt' : x.tt) + '</span>'}], d.vdv, {trong: 'Chưa có VĐV.'}) +
        (daChot && tt !== 'Đã duyệt' ? '<p class="goi-y" style="margin:10px 0 0">Đã chốt – chờ Ban tổ chức duyệt.</p>' : '') + '</div>' +
        '<div class="the dv-bao"><div class="hang"><div class="gian"><h3 style="margin:0">Thấy sai?</h3><p class="goi-y" style="margin:4px 0 0">Danh sách đã chốt nên không tự sửa được (để không ai cầm link sửa thay đơn vị). Ghi rõ chỗ sai, Ban tổ chức sẽ sửa hoặc mở lại cho đơn vị.</p></div>' +
          '<button class="nut vien-nguy" id="dvBao">⚠ Báo Ban tổ chức</button></div>' +
          (hs.baoSai ? '<div class="bao-canh" style="margin-top:10px"><b>Đã báo, chờ Ban tổ chức xử lý:</b><br>' + h(hs.baoSai).replace(/\n/g, '<br>') + '</div>' : '') + '</div>';
      $('#dvBao').onclick = e => dangChay(e.target, async () => {
        const t = await hopThoai({tieuDe: 'Báo Ban tổ chức', noiDung: 'Ghi rõ VĐV nào, sai gì, đúng là gì (vd: Lê Văn An – ngày sinh đúng là 06/05/2010):', nhap: '', nhapDong: true, nut: [{chu: 'Hủy', gt: null}, {chu: 'Gửi báo', gt: 'OK', kieu: 'chinh'}]});
        if (!t || t.nut !== 'OK') return;
        const r = await Api.goi(api, 'dvBaoLoi', {dv: ma, noiDung: t.chu}); if (!r.ok) throw new Error(r.loi);
        Bao.tot('Đã báo Ban tổ chức.'); CK.donVi();
      });
      return;
    }
    v.innerHTML = '<div class="the"><div class="hang" style="margin-bottom:8px"><h2 class="gian" style="margin:0">Sửa danh sách <span class="chip" id="dvDem"></span></h2>' +
        '<label class="nut nho">⤒ Nhập từ file<input type="file" id="dvFile" accept=".xlsx,.docx,.csv" hidden></label></div>' +
        '<div class="hang"><label class="o gian"><span>Người liên hệ</span><input class="nhap" id="dvLh" value="' + h(hs.lienHe) + '"></label><label class="o gian"><span>SĐT liên hệ</span><input class="nhap" id="dvSdt" inputmode="tel" value="' + h(hs.sdt) + '"></label></div>' +
        '<div id="dvDs" class="vdv-ds"></div><button type="button" class="nut" id="dvThem" style="margin-top:8px">＋ Thêm VĐV</button>' +
        '<div id="dvLoi"></div><div class="dv-thanh-luu"><span class="goi-y gian" id="dvTrang">Đã lưu.</span><button class="nut" id="dvLuu">💾 Lưu thay đổi</button>' +
        (d.chotDuoc || chua.length ? '<button class="nut chinh" id="dvChot">✔ Chốt danh sách</button>' : '') + '</div></div>';
    const bn = DK.banNhap({el: $('#dvDs'), ds: chua.map(x => Object.assign({}, x)), khoa: duyet, dsND: d.noiDung, tr, khiDoi: () => { $('#dvTrang').textContent = '● Có thay đổi chưa lưu'; $('#dvTrang').classList.add('chua-luu'); dem(); }});
    const dem = () => { $('#dvDem').textContent = (duyet.length + bn.layDs().length) + ' VĐV'; }; dem();
    $('#dvThem').onclick = () => bn.them();
    $('#dvFile').onchange = e => dangChay(null, async () => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const ds = await DK.docFile(f, d.noiDung); bn.datDs(bn.layDs().concat(ds)); Bao.tot('Đã thêm ' + ds.length + ' VĐV từ file – nhớ bấm Lưu.'); });
    const luu = async () => {
      if (bn.soLoi) { const el = $('.vdv-dong.co-loi'); if (el) el.scrollIntoView({behavior: 'smooth', block: 'center'}); throw new Error('Còn ' + bn.soLoi + ' VĐV chưa hợp lệ – sửa các dòng tô đỏ.'); }
      const du = {dv: ma, lienHe: $('#dvLh').value.trim(), sdt: $('#dvSdt').value.trim(), vdv: bn.layDs()};
      let r = await Api.goi(api, 'dvLuu', du);
      if (r.canXacNhan) { if (!(await xacNhan('Kiểm tra lại', r.loi, 'Đúng, là người khác nhau'))) return false; r = await Api.goi(api, 'dvLuu', Object.assign(du, {xacNhan: true})); }
      if (!r.ok) { $('#dvLoi').innerHTML = '<div class="bao-loi">' + h(r.loi) + '</div>'; throw new Error('Chưa lưu được – xem thông báo đỏ.'); }
      $('#dvLoi').innerHTML = ''; return true;
    };
    $('#dvLuu').onclick = e => dangChay(e.target, async () => { if (await luu()) { Bao.tot('Đã lưu danh sách.'); CK.donVi(); } });
    const ch = $('#dvChot');
    if (ch) ch.onclick = e => dangChay(e.target, async () => {
      if (!(await luu())) return;
      const ok = await hopThoai({tieuDe: 'Chốt danh sách?', html: '<p>Chốt <b>' + (duyet.length + bn.layDs().length) + ' VĐV</b> của <b>' + h(d.dv) + '</b> gửi Ban tổ chức duyệt.</p><p class="goi-y">Sau khi chốt <b>không sửa được nữa</b> (trừ khi Ban tổ chức trả về). Bạn sẽ tải được bản in chính thức để ký, đóng dấu.</p>',
        nut: [{chu: 'Xem lại', gt: false}, {chu: '✔ Chốt danh sách', gt: true, kieu: 'chinh'}]});
      if (ok !== true) { CK.donVi(); return; }
      const r = await Api.goi(api, 'dvChot', {dv: ma}); if (!r.ok) throw new Error(r.loi);
      CK._dvMuc = 'in';
      await hopThoai({tieuDe: 'Đã chốt danh sách', html: '<div class="tc"><div class="tc-dau"><div class="tc-dau-o">✓</div><h2>' + h(d.dv) + '</h2><p>' + r.soVdv + ' VĐV · ' + (r.tuDuyet ? 'Ban tổ chức đã tự động duyệt.' : 'đang chờ Ban tổ chức duyệt.') + '</p></div>' +
        '<p>Bước tiếp theo: <b>tải bản in</b> (Word hoặc PDF), trưởng đoàn ký tên, đóng dấu rồi gửi Ban tổ chức.</p></div>', nut: [{chu: 'Tải bản in →', gt: 1, kieu: 'chinh'}]});
      CK.donVi();
    });
  };
  const veIn = async () => {
    v.innerHTML = '<div class="dk-luoi in"><div class="the"><div class="hang" style="margin-bottom:8px"><h2 class="gian" style="margin:0">Bản in theo mẫu</h2><span class="chip" id="inMau"></span></div><div class="khung-a4" id="inXem"><div class="goi-y" style="padding:20px">Đang tải mẫu…</div></div></div>' +
      '<aside><div class="the"><h3>Tải về</h3>' + (daChot ? '<p class="goi-y">Bản chính thức đã chốt' + (hs.chot ? ' lúc ' + h(hs.chot) : '') + '. In, ký tên, đóng dấu rồi gửi Ban tổ chức.</p>' : '<p class="bao-canh">Đây là <b>bản nháp</b> (có chữ BẢN NHÁP). Chốt danh sách để tải bản chính thức.</p>') +
        '<div class="cot-nut"><button class="nut chinh" id="inWord">⬇ Tải Word (.docx)</button><button class="nut" id="inExcel">⬇ Tải Excel (.xlsx)</button><button class="nut" id="inPdf">🖨 In / lưu PDF</button></div>' +
        '<p class="goi-y" style="margin:10px 0 0">PDF: bấm In → chọn máy in “Lưu dưới dạng PDF”. ' + ((d.mau.cauHinh || {}).coAnh ? 'Mẫu có ô <b>dán ảnh 3×4</b>: dán ảnh thẻ vào từng ô sau khi in.' : '') + '</p></div>' + DK.theTaiLieu(d) + '</aside></div>';
    const m = await DK.layMau(api, {dv: ma}, d), du = duIn(d.vdv);
    $('#inMau').textContent = m.chuan ? 'Mẫu chuẩn' : 'Mẫu BTC · ' + m.loai.toUpperCase();
    DK.veXemTruoc($('#inXem'), m, du, !daChot);
    const chan = async () => daChot || (await xacNhan('Tải bản nháp?', 'Danh sách chưa chốt – file tải về chỉ để kiểm tra, chưa phải bản chính thức gửi Ban tổ chức.', 'Tải bản nháp'));
    $('#inWord').onclick = e => dangChay(e.target, async () => { if (await chan()) await DK.taiWord(m, du); });
    $('#inExcel').onclick = e => dangChay(e.target, async () => { if (await chan()) await DK.taiExcel(m, du); });
    $('#inPdf').onclick = e => dangChay(e.target, () => DK.inMau(m, du, !daChot));
    window.onresize = () => { const x = $('#inXem'); if (x) DK.coGian(x); };
  };
  const veAnh = () => {
    v.innerHTML = '<div class="the"><div class="hang"><h2 class="gian" style="margin:0">Ảnh VĐV <span class="chip">' + coAnh + '/' + nguoi.length + '</span></h2>' + (d.anhBatBuoc ? '<span class="chip vang">Ban tổ chức yêu cầu ảnh</span>' : '') + '</div>' +
      '<p class="goi-y">Ảnh thẻ 3×4, rõ mặt, nền sáng. Hệ thống tự cắt đúng khổ, nén nhỏ và đặt tên file theo <b>đơn vị – họ tên – ngày sinh</b> để Ban tổ chức in thẻ VĐV hàng loạt.</p>' +
      '<div class="anh-luoi">' + nguoi.map((x, i) => '<div class="anh-the" data-n="' + i + '"><div class="anh-o' + (x.anh ? ' co' : '') + '" data-o>' + (x.anh ? '<span class="goi-y">Đang tải…</span>' : '<span>Chưa có ảnh</span>') + '</div>' +
        '<b>' + h(x.ten) + '</b><small>' + h(x.ngaySinh || x.ns || '') + '</small>' + (d.anhSua ? '<label class="nut nho' + (x.anh ? '' : ' chinh') + '">' + (x.anh ? '↻ Đổi ảnh' : '⤒ Chọn ảnh') + '<input type="file" accept="image/*" hidden data-f="' + i + '"></label>' : '') + '</div>').join('') + '</div>' +
      (d.anhSua ? '' : '<p class="goi-y" style="margin:10px 0 0">🔒 Ảnh đã khóa sau khi chốt. Cần thêm / đổi ảnh: bấm “Báo Ban tổ chức” ở mục Danh sách.</p>') +
      (nguoi.length ? '' : '<p class="goi-y">Chưa có VĐV.</p>') + '</div>';
    nguoi.forEach((x, i) => { if (!x.anh) return; Api.goi(api, 'dvAnhLay', {dv: ma, ten: x.ten, ngaySinh: x.ngaySinh || ''}).then(r => { const o = $('[data-n="' + i + '"] [data-o]', v); if (o && r.ok && r.anh) o.innerHTML = '<img alt="Ảnh ' + h(x.ten) + '" src="data:image/jpeg;base64,' + r.anh + '">'; }).catch(() => {}); });
    v.onchange = e => {
      const i = e.target.dataset.f; if (i === undefined) return; const f = e.target.files[0]; e.target.value = ''; if (!f) return; const x = nguoi[+i];
      dangChay(e.target.closest('label'), async () => {
        const b64 = await DK.nenAnh(f);
        const o = $('[data-n="' + i + '"] [data-o]', v); o.innerHTML = '<img alt="" src="data:image/jpeg;base64,' + b64 + '" style="opacity:.5">';
        const r = await Api.goi(api, 'dvAnh', {dv: ma, ten: x.ten, ngaySinh: x.ngaySinh || '', duLieu: b64}); if (!r.ok) throw new Error(r.loi);
        o.innerHTML = '<img alt="Ảnh ' + h(x.ten) + '" src="data:image/jpeg;base64,' + b64 + '">'; o.classList.add('co');
        if (!x.anh) { x.anh = true; CK.donVi(); } Bao.tot('Đã lưu ảnh: ' + r.tenTep);
      });
    };
  };
  const veLich = () => {
    v.innerHTML = '<div class="the"><h2>Lịch thi đấu & kết quả của đơn vị</h2>' + (d.lich.length ? bangDuLieu([{ten: 'Trận', so: 1, html: x => '<b>' + h(x.so) + '</b><div class="goi-y">' + h(x.san || '') + '</div>'}, {ten: 'Giờ', k: 'gio'},
      {ten: 'Nội dung', gt: x => x.nd + (x.vong ? ' · ' + x.vong : '')}, {ten: 'VĐV', html: x => '<b>' + h(x.ta ? x.a : x.b) + '</b>'}, {ten: 'Đối thủ', gt: x => (x.ta ? x.b : x.a) || 'Chờ xác định'},
      {ten: 'Kết quả', so: 1, html: x => x.xong ? '<b>' + h(x.kq) + '</b>' : '<span class="chip vang">Chưa đấu</span>'}], d.lich)
      : '<div class="chua-cap"><b>Chưa có lịch</b>Lịch thi đấu hiện ở đây sau khi Ban tổ chức bốc thăm và xếp lịch.</div>') + '</div>';
  };
  const vePhieu = () => {
    const m = {}; d.vdv.forEach(x => { m[x.nd] = (m[x.nd] || 0) + 1; });
    const phieu = '<div class="phieu"><div class="phieu-dau"><div><b>' + h(String(d.giai.ten).toUpperCase()) + '</b><div>' + h([d.giai.diaDiem, d.giai.thoiGian].filter(Boolean).join(' · ')) + '</div></div><div class="phieu-qr">' + qrSvg(location.href, 110) + '</div></div>' +
      '<h2>PHIẾU XÁC NHẬN ĐĂNG KÝ</h2><table class="phieu-bang"><tr><td>Đơn vị</td><td><b>' + h(d.dv) + '</b></td></tr><tr><td>Người liên hệ</td><td>' + h(hs.lienHe) + ' · ' + h(hs.sdt) + '</td></tr>' +
      '<tr><td>Trạng thái</td><td><b>' + h(tt) + '</b></td></tr><tr><td>Gửi lần đầu</td><td>' + h(hs.guiDau || '') + '</td></tr><tr><td>Chốt lúc</td><td>' + h(hs.chot || '—') + '</td></tr>' +
      '<tr><td>Số VĐV</td><td><b>' + d.vdv.length + '</b> (đã duyệt ' + duyet.length + ')</td></tr><tr><td>Theo nội dung</td><td>' + Object.keys(m).map(k => h(k) + ': ' + m[k]).join('; ') + '</td></tr>' +
      '<tr><td>Lệ phí</td><td>' + h(hs.lePhi || 'Chưa nộp') + (d.lePhi ? ' <span class="goi-y">(' + h(d.lePhi) + ')</span>' : '') + '</td></tr><tr><td>Thủ tục</td><td>' + h(hs.thuTuc || 'Chưa') + '</td></tr></table>' +
      '<p class="goi-y">Mã QR mở trang riêng của đơn vị – Ban tổ chức quét khi làm thủ tục. In ngày ' + new Date().toLocaleString('vi-VN') + '.</p></div>';
    v.innerHTML = '<div class="the"><div class="hang khong-in" style="margin-bottom:10px"><h2 class="gian" style="margin:0">Phiếu xác nhận</h2><button class="nut chinh" id="inPhieu">🖨 In phiếu</button></div>' + phieu + '</div>';
    $('#inPhieu').onclick = () => { const x = document.createElement('div'); x.id = 'vungIn'; x.innerHTML = '<div class="trang-in-doc">' + phieu + '</div>'; DK.inHtml(x, 'A4 portrait'); };
  };
  const veLS = () => {
    v.innerHTML = '<div class="the"><h2>Lịch sử thay đổi</h2>' + (d.lichSu.length ? '<ul class="dong-thoi-gian">' + d.lichSu.map(l => '<li><small>' + h(l.luc) + '</small><b>' + h(/^BTC/.test(l.loai) ? 'Ban tổ chức' : /^⚠/.test(l.loai) ? 'Cảnh báo' : 'Đơn vị') + '</b> ' + h(l.chiTiet) + '</li>').join('') + '</ul>' : '<p class="goi-y">Chưa có.</p>') + '</div>';
  };
  const veTin = () => { v.innerHTML = DK.bangTin(d.bangTin) || '<div class="the goi-y">Chưa có thông báo.</div>'; };
  const ve = () => { v.onchange = null; window.onresize = null; ({ds: veDs, in: veIn, anh: veAnh, lich: veLich, phieu: vePhieu, ls: veLS, tin: veTin})[CK._dvMuc](); };
  $$('[data-m]').forEach(b => b.onclick = async () => {
    if ($('#dvTrang.chua-luu') && !(await xacNhan('Chưa lưu', 'Danh sách có thay đổi chưa lưu. Bỏ thay đổi và chuyển mục?', 'Bỏ thay đổi', true))) return;
    CK._dvMuc = b.dataset.m; $$('[data-m]').forEach(x => x.classList.toggle('dang', x === b)); ve();
  });
  ve();
};
