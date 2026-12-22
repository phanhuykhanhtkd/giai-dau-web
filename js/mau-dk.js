/* MẪU ĐĂNG KÝ CỦA BAN TỔ CHỨC – chạy ngay trên trình duyệt (không thư viện ngoài, 0 đ)
 * - phanTich(file): đọc mẫu Word (.docx) / Excel (.xlsx), tìm bảng VĐV, nhận diện từng cột (STT, họ tên, ngày sinh, Nam / Nữ, nội dung,
 *   cân nặng, định danh, đai, ẢNH…), có ô dán ảnh hay không. Điều lệ Word có kèm mẫu → tự tách đúng trang mẫu.
 * - dien(file, cauHinh, duLieu): điền đơn vị, người lập, SĐT, ngày tháng, danh sách VĐV vào CHÍNH file mẫu → .docx / .xlsx giống hệt mẫu.
 * - xemTruoc(...): vẽ trang A4 từ file đã điền (đồng bộ với file xuất), có dấu "BẢN NHÁP" khi chưa chốt.
 * - taoMauChuan(): mẫu chuẩn (thể thức NĐ 30) khi BTC chưa có mẫu riêng. docDieuLe(): gợi ý hạn đăng ký, hạng cân, độ tuổi… từ điều lệ. */
'use strict';
(function (g) {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const XMLNS = 'http://www.w3.org/XML/1998/namespace';
  const Z = () => g.DocXlsx;
  const dec = new TextDecoder(), enc = new TextEncoder();
  const xmlDoc = s => new DOMParser().parseFromString(s, 'application/xml');
  const xmlChu = d => new XMLSerializer().serializeToString(d);
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  // bỏ dấu theo từng ký tự, giữ bảng ánh xạ vị trí → thay đúng chỗ trong chuỗi gốc
  const boDauMap = s => {
    let o = '', idx = [];
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (/[\u0300-\u036f]/.test(c)) continue;
      o += c === 'đ' ? 'd' : c === 'Đ' ? 'D' : c.normalize('NFD').replace(/[\u0300-\u036f]/g, '')[0] || c; idx.push(i);
    }
    return {s: o.toLowerCase(), idx};
  };
  const khoa = s => boDauMap(String(s == null ? '' : s)).s.replace(/[^a-z0-9]+/g, ' ').trim();

  // ---------------- Nhận diện cột ----------------
  const TRUONG = {stt: 'STT', ten: 'Họ và tên', ngaySinh: 'Ngày sinh', namSinh: 'Năm sinh', gt: 'Giới tính', gtNam: 'Cột Nam (ghi năm sinh / x)', gtNu: 'Cột Nữ (ghi năm sinh / x)',
    nd: 'Nội dung / hạng cân', can: 'Cân nặng (kg)', dinhDanh: 'Số định danh / CCCD', dai: 'Cấp đai / đẳng', anh: 'Ô dán ảnh', ghiChu: 'Ghi chú', donVi: 'Đơn vị',
    kyTen: 'Ký tên (để trống)', ndx: 'Đánh dấu nội dung (x)', khac: 'Thông tin khác (đơn vị nhập)', bo: 'Để trống'};
  function nhanCot(nhan, cha) {
    const k = khoa(nhan), kc = khoa(cha);
    if (!k) return '';
    if (/^(stt|tt|so tt|so thu tu|s tt)$/.test(k)) return 'stt';
    if (/^nam$/.test(k)) return 'gtNam';
    if (/^nu$/.test(k)) return 'gtNu';
    if (/(ho va ten|ho ten|ho ten vdv|ten vdv|ten van dong vien|van dong vien|ho va ten vdv|ten doi)/.test(k)) return 'ten';
    if (/(ky ten|chu ky|ky xac nhan)/.test(k)) return 'kyTen';
    if (/\b(anh|hinh)\b|anh the|anh 3 ?x ?4|anh 4 ?x ?6/.test(k)) return 'anh';
    if (/ngay.*sinh/.test(k)) return 'ngaySinh';
    if (/nam sinh/.test(k)) return 'namSinh';
    if (/gioi tinh|^phai$/.test(k)) return 'gt';
    if (/(can cuoc|cccd|cmnd|dinh danh|so giay|giay khai sinh|ma so|so the|ma vdv|ho chieu)/.test(k)) return 'dinhDanh';
    if (/(hang can|noi dung|hang muc|cu ly|mon thi|bai thi|hinh thuc thi|loai hinh|^hang$|^muc$|^noi dung thi dau$)/.test(k)) return 'nd';
    if (/(can nang|trong luong|\bkg\b|so can)/.test(k)) return 'can';
    if (/(cap dai|dang cap|cap bac|^dai$|^dang$|cap do|mau dai|dai dang)/.test(k)) return 'dai';
    if (/(ghi chu)/.test(k)) return 'ghiChu';
    if (/(don vi|clb|cau lac bo|^doan$)/.test(k)) return 'donVi';
    if (kc && /(noi dung|hang muc|mon|bai thi)/.test(kc)) return 'ndx';
    return 'khac';
  }
  const slug = s => 'x_' + khoa(s).replace(/ /g, '_').slice(0, 16);

  // ---------------- Dữ liệu → các dòng của bảng ----------------
  function dongXuat(cauHinh, duLieu) {
    const ds = (duLieu.vdv || []).filter(x => x && String(x.ten || '').trim());
    const cot = cauHinh.cot || [];
    const nguoi = cauHinh.cheDo === 'nguoi' || cot.some(c => c.truong === 'ndx');
    let nhom = ds.map(x => [x]);
    if (nguoi) {
      const m = new Map();
      ds.forEach(x => { const k = khoa(x.ten) + '|' + (x.ngaySinh || x.ns || ''); if (!m.has(k)) m.set(k, []); m.get(k).push(x); });
      nhom = [...m.values()];
    }
    return nhom.map((xs, i) => {
      const x = xs[0], ngay = x.ngaySinh || '', nam = ngay ? ngay.slice(-4) : String(x.ns || '');
      return cot.map(c => {
        const t = c.truong, ch = khoa(c.cha || '');
        const sinh = /ngay/.test(ch) ? (ngay || nam) : /sinh/.test(ch) ? nam : 'x';
        switch (t) {
          case 'stt': return String(i + 1);
          case 'ten': return x.ten;
          case 'ngaySinh': return ngay || nam;
          case 'namSinh': return nam;
          case 'gt': return x.gt || '';
          case 'gtNam': return x.gt === 'Nam' ? sinh : '';
          case 'gtNu': return x.gt === 'Nữ' ? sinh : '';
          case 'nd': return xs.map(z => z.nd).join('; ');
          case 'can': return x.cn || '';
          case 'dinhDanh': return x.dinhDanh || '';
          case 'dai': return x.dai || '';
          case 'ghiChu': return x.ghiChu || '';
          case 'donVi': return duLieu.dv || '';
          case 'ndx': { const kn = khoa(c.nhan); const z = xs.find(y => kn.length >= 3 && khoa(y.nd).includes(kn)); return z ? (khoa(z.nd) === kn ? 'x' : (z.nd.replace(new RegExp(c.nhan.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').replace(/^[\s\-–:,]+/, '') || 'x')) : ''; }
          case 'khac': return ((x.khac || {})[c.k || slug(c.nhan)] || '');
          default: return '';
        }
      });
    });
  }

  // ---------------- Điền nhãn: "Đơn vị: ……", "Người lập: ……", "SĐT: ……", "…, ngày … tháng … năm 20…", {DON_VI} ----------------
  const DAY = '((?:[\\.…_·]\\s*){3,})';
  function quyTacNhan(duLieu) {
    const n = duLieu.ngay instanceof Date ? duLieu.ngay : new Date();
    const so = (duLieu.vdv || []).filter(x => x && x.ten).length;
    return [
      {re: new RegExp('(?:ten don vi|don vi|ten clb|cau lac bo|clb|ten doan|doan)\\s*(?:\\([^)]*\\))?\\s*[:：]?\\s*' + DAY, 'g'), v: () => [duLieu.dv || '']},
      {re: new RegExp('(?:ho ten nguoi lap|nguoi lap bieu|nguoi lap|nguoi lien he|truong doan|huan luyen vien|hlv)\\s*(?:\\([^)]*\\))?\\s*[:：]?\\s*' + DAY, 'g'), v: () => [duLieu.lienHe || '']},
      {re: new RegExp('(?:so dien thoai|dien thoai|sdt|d\\.t)\\s*(?:\\([^)]*\\))?\\s*[:：]?\\s*' + DAY, 'g'), v: () => [duLieu.sdt || '']},
      {re: new RegExp('(?:tong so|tong cong)\\s*[:：]?\\s*((?:[\\.…_·]\\s*){2,})\\s*(?:vdv|van dong vien|nguoi)', 'g'), v: () => [String(so)]},
      {re: /ngay\s*((?:[\.…_·]\s*){1,})\s*thang\s*((?:[\.…_·]\s*){1,})\s*nam\s*(?:20)?((?:[\.…_·]\s*){1,})?/g, ngay: true,
       v: m => [String(n.getDate()).padStart(2, '0'), String(n.getMonth() + 1).padStart(2, '0'), /20\s*[\.…_·]/.test(m[0]) ? '\u0000' + String(n.getFullYear()).slice(2) : String(n.getFullYear())]}
    ];
  }
  const GIU = {DON_VI: d => d.dv, TEN_GIAI: d => (d.giai || {}).ten, NGUOI_LAP: d => d.lienHe, SDT: d => d.sdt, SO_VDV: d => String((d.vdv || []).filter(x => x && x.ten).length),
    NGAY: d => { const n = d.ngay instanceof Date ? d.ngay : new Date(); return 'ngày ' + n.getDate() + ' tháng ' + (n.getMonth() + 1) + ' năm ' + n.getFullYear(); }, DIA_DIEM: d => (d.giai || {}).diaDiem};
  // tìm các khoảng cần thay trong 1 chuỗi (đã có chuỗi gốc) → [{a, b, v}] theo vị trí gốc
  function khoangThay(goc, duLieu) {
    const m0 = boDauMap(goc), kq = [];
    quyTacNhan(duLieu).forEach(q => {
      q.re.lastIndex = 0; let m;
      while ((m = q.re.exec(m0.s))) {
        const v = q.v(m); let tu = m.index;
        for (let j = 1; j < m.length; j++) {
          if (m[j] == null) continue;
          const p = m0.s.indexOf(m[j], tu); if (p < 0) continue;
          const a = m0.idx[p], b = m0.idx[p + m[j].length - 1] + 1;
          let x = String(v[j - 1] == null ? '' : v[j - 1]);
          if (x[0] === '\u0000') x = x.slice(1); // "năm 20…" → chỉ điền 2 số cuối, liền sau "20"
          else { if (a > 0 && !/\s/.test(goc[a - 1])) x = ' ' + x; if (b < goc.length && !/\s/.test(goc[b])) x += ' '; }
          kq.push({a, b, v: x}); tu = p + m[j].length;
        }
        if (m[0].length === 0) q.re.lastIndex++;
      }
    });
    const re = /\{(DON_VI|TEN_GIAI|NGUOI_LAP|SDT|SO_VDV|NGAY|DIA_DIEM)\}/g; let m;
    while ((m = re.exec(goc))) kq.push({a: m.index, b: m.index + m[0].length, v: GIU[m[1]](duLieu) || ''});
    return kq.sort((x, y) => y.a - x.a).filter((x, i, a) => !i || x.b <= a[i - 1].a);
  }
  // thay khoảng [a, b) trải trên nhiều nút chữ (w:t / t của Excel) – giữ định dạng nút đầu
  function thayTrenNut(nodes, a, b, v) {
    let pos = 0, dat = false;
    nodes.forEach(n => {
      const s = n.textContent, d = pos, c = pos + s.length; pos = c;
      if (c <= a || d >= b) return;
      const tu = Math.max(a, d) - d, den = Math.min(b, c) - d;
      n.textContent = s.slice(0, tu) + (dat ? '' : v) + s.slice(den); dat = true;
      if (n.namespaceURI === W) n.setAttributeNS(XMLNS, 'xml:space', 'preserve');
    });
  }

  // =========================== WORD (.docx) ===========================
  const con = (el, ten) => el ? [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === ten) : [];
  const mot = (el, ten) => con(el, ten)[0] || null;
  const tatCa = (el, ten) => el ? [...el.getElementsByTagNameNS(W, ten)] : [];
  const val = el => el ? el.getAttributeNS(W, 'val') || el.getAttribute('w:val') : null;
  const chuW = el => tatCa(el, 't').map(t => t.textContent).join('');
  function oBang(tr) { // ô của 1 hàng kèm vị trí lưới
    let c = Number(val(mot(mot(tr, 'trPr'), 'gridBefore'))) || 0; const ds = [];
    con(tr, 'tc').forEach(tc => {
      const pr = mot(tc, 'tcPr'), span = Number(val(mot(pr, 'gridSpan'))) || 1, vm = mot(pr, 'vMerge');
      ds.push({tc, c, span, chu: chuW(tc).replace(/\s+/g, ' ').trim(), vm: vm ? (val(vm) === 'restart' ? 'dau' : 'tiep') : ''});
      c += span;
    });
    return ds;
  }
  function timBangDocx(body) {
    const bang = tatCa(body, 'tbl').filter(t => t.parentNode === body || t.parentNode.localName === 'sdtContent');
    for (const tbl of bang) {
      const hang = con(tbl, 'tr');
      for (let r = 0; r < Math.min(6, hang.length); r++) {
        const o = oBang(hang[r]), loai = o.map(x => nhanCot(x.chu));
        const biet = loai.filter(t => t && t !== 'khac' && t !== 'kyTen');
        if (loai.includes('ten') && biet.length >= 2) return {tbl, hang, r, o};
      }
    }
    return null;
  }
  function cotDocx(t) {
    const tren = t.o, duoi = t.hang[t.r + 1] ? oBang(t.hang[t.r + 1]) : [];
    const coDuoi = tren.some(x => x.span > 1) && duoi.length && duoi.some(x => x.chu && nhanCot(x.chu, '') !== 'ten');
    const cot = [];
    tren.forEach(x => {
      if (coDuoi && x.span > 1) {
        duoi.filter(y => y.c >= x.c && y.c < x.c + x.span).forEach(y => cot.push({vt: y.c, span: y.span, nhan: y.chu || x.chu, cha: x.chu, truong: nhanCot(y.chu || x.chu, x.chu)}));
      } else cot.push({vt: x.c, span: x.span, nhan: x.chu, cha: '', truong: x.chu ? nhanCot(x.chu, '') : 'bo'});
    });
    cot.forEach(c => { if (c.truong === 'khac') c.k = slug(c.nhan); });
    return {cot, soHangDau: coDuoi ? 2 : 1};
  }
  // Điều lệ có kèm mẫu: lấy đúng đoạn trang chứa bảng đăng ký (từ ngắt trang trước đến ngắt trang sau)
  function coNgatTrang(el) {
    if (!el || el.nodeType !== 1) return false;
    if (tatCa(el, 'br').some(b => val(b) === 'page' || b.getAttribute('w:type') === 'page' || b.getAttributeNS(W, 'type') === 'page')) return true;
    if (tatCa(el, 'sectPr').length) return true;
    return tatCa(el, 'pageBreakBefore').some(p => val(p) !== '0' && val(p) !== 'false');
  }
  function tachDoan(doc, t) {
    const body = mot(doc.documentElement, 'body'), ds = [...body.childNodes].filter(n => n.nodeType === 1 && n.localName !== 'sectPr');
    let i = ds.indexOf(t.tbl.parentNode === body ? t.tbl : t.tbl.parentNode.parentNode); if (i < 0) return {tach: false};
    let dau = 0, cuoi = ds.length;
    for (let j = i - 1; j >= 0; j--) { if (coNgatTrang(ds[j])) { dau = tatCa(ds[j], 'pageBreakBefore').length ? j : j + 1; break; } }
    for (let j = i + 1; j < ds.length; j++) { if (tatCa(ds[j], 'pageBreakBefore').length) { cuoi = j; break; } if (coNgatTrang(ds[j])) { cuoi = j + 1; break; } }
    if (dau === 0 && cuoi === ds.length) return {tach: false};
    let sect = null; for (let j = i; j < ds.length && !sect; j++) sect = tatCa(ds[j], 'sectPr')[0] || null;
    sect = (sect || mot(body, 'sectPr'));
    const giu = new Set(ds.slice(dau, cuoi));
    [...body.childNodes].forEach(n => { if (n.nodeType === 1 && n.localName !== 'sectPr' && !giu.has(n)) body.removeChild(n); });
    giu.forEach(n => { tatCa(n, 'br').filter(b => (b.getAttributeNS(W, 'type') || b.getAttribute('w:type')) === 'page').forEach(b => b.parentNode.removeChild(b)); tatCa(n, 'sectPr').forEach(s => s.parentNode.removeChild(s)); tatCa(n, 'pageBreakBefore').forEach(s => s.parentNode.removeChild(s)); });
    const cu = mot(body, 'sectPr'); const moi = sect ? sect.cloneNode(true) : null;
    if (moi) { tatCa(moi, 'headerReference').concat(tatCa(moi, 'footerReference')).forEach(r => r.parentNode.removeChild(r)); if (cu) body.replaceChild(moi, cu); else body.appendChild(moi); }
    return {tach: true};
  }
  function datChuO(tc, chu, rMau, doc) {
    const ps = con(tc, 'p'); let p = ps[0];
    if (!p) { p = doc.createElementNS(W, 'w:p'); tc.appendChild(p); }
    ps.slice(1).forEach(x => tc.removeChild(x));
    [...p.childNodes].forEach(n => { if (!(n.nodeType === 1 && n.localName === 'pPr')) p.removeChild(n); });
    if (chu === '' || chu == null) return;
    const r = doc.createElementNS(W, 'w:r');
    if (rMau) r.appendChild(rMau.cloneNode(true));
    const t = doc.createElementNS(W, 'w:t'); t.setAttributeNS(XMLNS, 'xml:space', 'preserve'); t.textContent = String(chu);
    r.appendChild(t); p.appendChild(r);
  }
  function rMauCua(tr) {
    const r = tatCa(tr, 'r').find(x => mot(x, 'rPr')); if (r) return mot(r, 'rPr');
    const pp = tatCa(tr, 'pPr').map(p => mot(p, 'rPr')).find(Boolean); return pp || null;
  }
  function dienNhanDocx(doc, duLieu, boQua) {
    tatCa(doc.documentElement, 'p').forEach(p => {
      if (boQua && boQua.contains(p)) return;
      const nodes = tatCa(p, 't'); if (!nodes.length) return;
      const goc = nodes.map(n => n.textContent).join('');
      khoangThay(goc, duLieu).forEach(k => thayTrenNut(nodes, k.a, k.b, k.v));
    });
  }
  function dienBangDocx(doc, t, cauHinh, duLieu) {
    const {cot, soHangDau} = cotDocx(t), ghiDe = cauHinh.cot || [];
    cot.forEach((c, i) => { if (ghiDe[i] && ghiDe[i].truong) c.truong = ghiDe[i].truong; if (ghiDe[i] && ghiDe[i].k) c.k = ghiDe[i].k; });
    const hang = con(t.tbl, 'tr'), dau = t.r + soHangDau;
    let mau = hang[dau];
    if (!mau) { mau = hang[t.r + soHangDau - 1].cloneNode(true); tatCa(mau, 'vMerge').forEach(v => v.parentNode.removeChild(v)); }
    const rMau = rMauCua(mau), mauSach = mau.cloneNode(true);
    // bỏ các hàng trống (chỉ có số thứ tự / dấu chấm) ngay sau tiêu đề
    let j = dau; while (j < hang.length && !/[^\d\s.…_\-]/.test(chuW(hang[j]))) { if (hang[j] !== mau || true) t.tbl.removeChild(hang[j]); j++; }
    const sau = hang[j] || null, dong = dongXuat(Object.assign({}, cauHinh, {cot}), duLieu);
    const coAnh = cot.some(c => c.truong === 'anh');
    const them = dong.length ? dong : Array.from({length: duLieu.dongTrong || 5}, () => cot.map(() => ''));
    them.forEach(gt => {
      const tr = mauSach.cloneNode(true);
      tatCa(tr, 'vMerge').forEach(v => v.parentNode.removeChild(v));
      oBang(tr).forEach(o => { const i = cot.findIndex(c => c.vt === o.c); datChuO(o.tc, i >= 0 ? gt[i] : '', rMau, doc); });
      if (coAnh) {
        let pr = mot(tr, 'trPr'); if (!pr) { pr = doc.createElementNS(W, 'w:trPr'); tr.insertBefore(pr, tr.firstChild); }
        let ht = mot(pr, 'trHeight'); if (!ht) { ht = doc.createElementNS(W, 'w:trHeight'); pr.appendChild(ht); }
        if ((Number(val(ht)) || 0) < 1700) { ht.setAttributeNS(W, 'w:val', '1700'); ht.setAttributeNS(W, 'w:hRule', 'atLeast'); }
      }
      t.tbl.insertBefore(tr, sau);
    });
    return cot;
  }

  // =========================== EXCEL (.xlsx) ===========================
  const sCon = (el, ten) => el ? [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === ten) : [];
  const sTat = (el, ten) => el ? [...el.getElementsByTagNameNS(S, ten)] : [];
  const cotSo = ref => [...String(ref).match(/[A-Z]+/)[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
  const hangSo = ref => Number(String(ref).match(/\d+/)[0]);
  const chuCot = n => { let s = ''; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26; } return s; };
  async function moXlsx(z) {
    const wb = xmlDoc(await z.chu('xl/workbook.xml')), rels = xmlDoc(await z.chu('xl/_rels/workbook.xml.rels'));
    const r = {}; [...rels.getElementsByTagName('Relationship')].forEach(x => { r[x.getAttribute('Id')] = x.getAttribute('Target'); });
    const ss = z.co('xl/sharedStrings.xml') ? sTat(xmlDoc(await z.chu('xl/sharedStrings.xml')).documentElement, 'si').map(si => sTat(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const sheets = sTat(wb.documentElement, 'sheet').map(s => {
      const tg = r[s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')] || '';
      return {ten: s.getAttribute('name'), duong: tg[0] === '/' ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, '')};
    });
    return {wb, ss, sheets};
  }
  function chuOS(c, ss) {
    const t = c.getAttribute('t'), v = sCon(c, 'v')[0];
    if (t === 's') return ss[Number(v && v.textContent)] || '';
    if (t === 'inlineStr') return sTat(c, 't').map(x => x.textContent).join('');
    return v ? v.textContent : '';
  }
  function luoiXlsx(sh, ss) { // {r: {c: {el, chu}}}
    const L = {}; sTat(sh.documentElement, 'row').forEach(row => { const rn = Number(row.getAttribute('r')); L[rn] = {el: row, o: {}};
      sCon(row, 'c').forEach(c => { const ref = c.getAttribute('r'); if (ref) L[rn].o[cotSo(ref)] = {el: c, chu: chuOS(c, ss).replace(/\s+/g, ' ').trim()}; }); });
    return L;
  }
  function gopXlsx(sh) { return sTat(sh.documentElement, 'mergeCell').map(m => { const [a, b] = m.getAttribute('ref').split(':'); return {r1: hangSo(a), c1: cotSo(a), r2: hangSo(b || a), c2: cotSo(b || a), el: m}; }); }
  function timBangXlsx(L, gop) {
    const so = Object.keys(L).map(Number).sort((a, b) => a - b).slice(0, 60);
    for (const r of so) {
      const o = L[r].o, cs = Object.keys(o).map(Number).filter(c => o[c].chu);
      const loai = cs.map(c => nhanCot(o[c].chu)); const biet = loai.filter(t => t && t !== 'khac' && t !== 'kyTen');
      if (loai.includes('ten') && biet.length >= 2) {
        const cot = [], duoi = L[r + 1] ? L[r + 1].o : {};
        const ngang = gop.filter(m => m.r1 === r && m.c2 > m.c1);
        const coDuoi = ngang.length > 0 && Object.keys(duoi).some(c => duoi[c].chu);
        const max = Math.max(...cs, ...gop.filter(m => m.r1 === r).map(m => m.c2));
        for (let c = Math.min(...cs); c <= max; c++) {
          const g0 = ngang.find(m => c >= m.c1 && c <= m.c2);
          if (g0 && coDuoi) { const cha = (o[g0.c1] || {}).chu || '', nh = (duoi[c] || {}).chu || cha; cot.push({vt: c, nhan: nh, cha, truong: nhanCot(nh, cha)}); }
          else if (o[c] && o[c].chu && !gop.some(m => m.r1 === r && c > m.c1 && c <= m.c2)) cot.push({vt: c, nhan: o[c].chu, cha: '', truong: nhanCot(o[c].chu, '')});
        }
        cot.forEach(c => { if (c.truong === 'khac') c.k = slug(c.nhan); });
        return {r, soHangDau: coDuoi ? 2 : 1, cot};
      }
    }
    return null;
  }
  // dời tham chiếu ≥ hàng "tu" xuống k hàng; vùng nằm trong bảng VĐV (B6:B8) thì kéo dài theo bảng (B6:B10)
  function doiHangCongThuc(f, tu, k, dauBang) {
    const d1 = (c, r) => c + (Number(r) >= tu ? Number(r) + k : r);
    return f.replace(/(\$?[A-Z]{1,3}\$?)(\d+)(?::(\$?[A-Z]{1,3}\$?)(\d+))?(?![\d(])/g, (m, c1, r1, c2, r2) => {
      if (c2 == null) return d1(c1, r1);
      if (dauBang && Number(r1) >= dauBang && Number(r1) < tu && Number(r2) === tu - 1) return c1 + r1 + ':' + c2 + (Number(r2) + k);
      return d1(c1, r1) + ':' + d1(c2, r2);
    });
  }
  function doiHangRef(ref, tu, k) { return String(ref).split(/\s+/).map(x => x.split(':').map(p => p.replace(/(\$?[A-Z]+\$?)(\d+)/, (m, c, r) => Number(r) >= tu ? c + (Number(r) + k) : m)).join(':')).join(' '); }
  async function dienXlsx(z, cauHinh, duLieu) {
    const X = await moXlsx(z), tep = new Map(); let sh = null, ten = '', b = null, L = null, gop = null;
    for (const s of X.sheets) {
      const d = xmlDoc(await z.chu(s.duong)), L0 = luoiXlsx(d, X.ss), g0 = gopXlsx(d), b0 = timBangXlsx(L0, g0);
      if (b0) { sh = d; ten = s.duong; b = b0; L = L0; gop = g0; break; }
    }
    if (!sh) throw new Error('Không tìm thấy bảng VĐV (hàng tiêu đề có "Họ và tên") trong mẫu Excel.');
    const cot = b.cot, ghiDe = cauHinh.cot || [];
    cot.forEach((c, i) => { if (ghiDe[i] && ghiDe[i].truong) c.truong = ghiDe[i].truong; if (ghiDe[i] && ghiDe[i].k) c.k = ghiDe[i].k; });
    const dong = dongXuat(Object.assign({}, cauHinh, {cot}), duLieu), ds = b.r + b.soHangDau, cotSTT = (cot.find(c => c.truong === 'stt') || {}).vt;
    // hàng trống của mẫu + hàng chân (tổng, chữ ký) phía dưới
    let r = ds, maxR = Math.max(...Object.keys(L).map(Number));
    while (r <= maxR && (!L[r] || !Object.keys(L[r].o).some(c => Number(c) !== cotSTT && L[r].o[c].chu))) r++;
    let cuoiBang = ds - 1; for (let q = ds; q < (r <= maxR ? r : maxR + 1); q++) if (L[q]) cuoiBang = q;
    const chan = r <= maxR ? cuoiBang + 1 : null, soTrong = chan ? cuoiBang - ds + 1 : 1000, can = Math.max(dong.length, duLieu.dongTrong || 0), k = chan ? Math.max(0, can - soTrong) : 0;
    const data = sh.documentElement, sd = sTat(data, 'sheetData')[0];
    if (k) { // dời hàng chân xuống k hàng
      sTat(data, 'row').filter(x => Number(x.getAttribute('r')) >= chan).reverse().forEach(row => {
        const rn = Number(row.getAttribute('r')) + k; row.setAttribute('r', rn);
        sCon(row, 'c').forEach(c => { c.setAttribute('r', chuCot(cotSo(c.getAttribute('r'))) + rn); sCon(c, 'f').forEach(f => { f.textContent = doiHangCongThuc(f.textContent, chan, k, ds); if (f.getAttribute('ref')) f.setAttribute('ref', doiHangRef(f.getAttribute('ref'), chan, k)); }); });
      });
      gop.forEach(m => m.el.setAttribute('ref', doiHangRef(m.el.getAttribute('ref'), chan, k)));
      ['conditionalFormatting', 'dataValidation', 'hyperlink', 'selection'].forEach(t => sTat(data, t).forEach(e => { ['sqref', 'ref'].forEach(a => { if (e.getAttribute(a)) e.setAttribute(a, doiHangRef(e.getAttribute(a), chan, k)); }); }));
      const dim = sTat(data, 'dimension')[0]; if (dim) dim.setAttribute('ref', doiHangRef(dim.getAttribute('ref'), chan, k));
      // hình (logo, chữ ký) neo dưới bảng
      const relP = ten.replace(/([^/]+)$/, '_rels/$1.rels');
      if (z.co(relP)) {
        const rel = xmlDoc(await z.chu(relP));
        for (const x of [...rel.getElementsByTagName('Relationship')].filter(x => /drawing$/.test(x.getAttribute('Type')))) {
          const p = ('xl/' + x.getAttribute('Target').replace(/^\.\.\//, '')).replace(/^xl\/xl\//, 'xl/');
          if (!z.co(p)) continue;
          const dr = xmlDoc(await z.chu(p));
          [...dr.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing', 'row')].forEach(e => { if (Number(e.textContent) >= chan - 1) e.textContent = String(Number(e.textContent) + k); });
          tep.set(p, xmlChu(dr));
        }
      }
      // vùng in trong workbook
      sTat(X.wb.documentElement, 'definedName').forEach(dn => { dn.textContent = dn.textContent.replace(/(\$?[A-Z]+\$?)(\d+)/g, (m, c, rr) => Number(rr) >= chan ? c + (Number(rr) + k) : m); });
    }
    const hangMau = L[ds] ? L[ds].el : null, kieu = {};
    cot.forEach(c => { const o = hangMau && sCon(hangMau, 'c').find(x => cotSo(x.getAttribute('r')) === c.vt); kieu[c.vt] = o ? o.getAttribute('s') : ((L[b.r + b.soHangDau - 1] || {o: {}}).o[c.vt] || {el: {getAttribute: () => null}}).el.getAttribute('s'); });
    const coAnh = cot.some(c => c.truong === 'anh');
    const layHang = rn => {
      let row = sTat(data, 'row').find(x => Number(x.getAttribute('r')) === rn);
      if (!row) {
        row = sh.createElementNS(S, 'row'); row.setAttribute('r', rn);
        if (hangMau) ['ht', 'customHeight', 's', 'customFormat'].forEach(a => { if (hangMau.getAttribute(a)) row.setAttribute(a, hangMau.getAttribute(a)); });
        const sau = sTat(data, 'row').find(x => Number(x.getAttribute('r')) > rn); sd.insertBefore(row, sau || null);
      }
      return row;
    };
    const datO = (row, rn, cn, chu, s) => {
      const ref = chuCot(cn) + rn; let c = sCon(row, 'c').find(x => x.getAttribute('r') === ref);
      if (!c) { c = sh.createElementNS(S, 'c'); c.setAttribute('r', ref); const sau = sCon(row, 'c').find(x => cotSo(x.getAttribute('r')) > cn); row.insertBefore(c, sau || null); }
      while (c.firstChild) c.removeChild(c.firstChild);
      if (s != null) c.setAttribute('s', s);
      if (chu === '' || chu == null) { c.removeAttribute('t'); return; }
      if (/^\d+$/.test(String(chu)) && String(chu).length < 9 && !/^0/.test(String(chu))) { c.removeAttribute('t'); const v = sh.createElementNS(S, 'v'); v.textContent = String(chu); c.appendChild(v); return; }
      c.setAttribute('t', 'inlineStr'); const is = sh.createElementNS(S, 'is'), t = sh.createElementNS(S, 't'); t.setAttributeNS(XMLNS, 'xml:space', 'preserve'); t.textContent = String(chu); is.appendChild(t); c.appendChild(is);
    };
    const soDong = Math.max(dong.length, Math.min(soTrong, chan ? soTrong : dong.length + (duLieu.dongTrong || 0)));
    for (let i = 0; i < Math.max(dong.length, chan ? soTrong + k : dong.length); i++) {
      const rn = ds + i, row = layHang(rn), gt = dong[i] || cot.map(() => '');
      cot.forEach((c, j) => datO(row, rn, c.vt, gt[j], kieu[c.vt]));
      if (coAnh && dong[i]) { if ((Number(row.getAttribute('ht')) || 0) < 85) { row.setAttribute('ht', '85'); row.setAttribute('customHeight', '1'); } }
    }
    void soDong;
    // nhãn ngoài bảng: "Đơn vị: ……", ngày tháng…
    sTat(data, 'row').forEach(row => {
      const rn = Number(row.getAttribute('r')); if (rn >= b.r && rn < ds + Math.max(dong.length, soTrong)) return;
      sCon(row, 'c').forEach(c => {
        const goc = chuOS(c, X.ss); if (!goc) return;
        const ks = khoangThay(goc, duLieu); if (!ks.length) return;
        let moi = goc; ks.forEach(x => { moi = moi.slice(0, x.a) + x.v + moi.slice(x.b); });
        datO(row, rn, cotSo(c.getAttribute('r')), moi, c.getAttribute('s'));
      });
    });
    tep.set(ten, xmlChu(sh));
    // tính lại công thức khi mở; bỏ calcChain cũ
    let calc = sTat(X.wb.documentElement, 'calcPr')[0];
    if (!calc) { calc = X.wb.createElementNS(S, 'calcPr'); X.wb.documentElement.appendChild(calc); }
    calc.setAttribute('fullCalcOnLoad', '1');
    tep.set('xl/workbook.xml', xmlChu(X.wb));
    return {tep, boQua: ['xl/calcChain.xml'], sheet: ten, cot, sh, X};
  }

  // =========================== CHUNG ===========================
  const loaiTep = (ten, z) => z.co('word/document.xml') ? 'docx' : z.co('xl/workbook.xml') ? 'xlsx' : (/\.xlsx$/i.test(ten) ? 'xlsx' : 'docx');
  async function phanTich(buf, tenTep) {
    const z = Z().moZip(buf), loai = loaiTep(tenTep || '', z);
    if (loai === 'docx') {
      const doc = xmlDoc(await z.chu('word/document.xml')), body = mot(doc.documentElement, 'body');
      const t = timBangDocx(body);
      if (!t) return {ok: false, loai, loi: 'Không tìm thấy bảng danh sách VĐV (hàng tiêu đề có "Họ và tên") trong file Word.'};
      const {cot} = cotDocx(t), tach = tachDoan(doc, t);
      let mau = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
      if (tach.tach) mau = await ghiLaiZip(z, new Map([['word/document.xml', xmlChu(doc)]]));
      return {ok: true, loai, ten: tenTep || '', cot: cot.map(c => ({nhan: c.nhan, cha: c.cha, truong: c.truong, k: c.k})), coAnh: cot.some(c => c.truong === 'anh'),
              cheDo: cot.some(c => c.truong === 'ndx') ? 'nguoi' : 'dong', tuDieuLe: tach.tach, mau};
    }
    const X = await moXlsx(z);
    for (const s of X.sheets) {
      const d = xmlDoc(await z.chu(s.duong)), b = timBangXlsx(luoiXlsx(d, X.ss), gopXlsx(d));
      if (b) return {ok: true, loai, ten: tenTep || '', sheet: s.ten, cot: b.cot.map(c => ({nhan: c.nhan, cha: c.cha, truong: c.truong, k: c.k})), coAnh: b.cot.some(c => c.truong === 'anh'),
                     cheDo: b.cot.some(c => c.truong === 'ndx') ? 'nguoi' : 'dong', tuDieuLe: false, mau: buf instanceof Uint8Array ? buf : new Uint8Array(buf)};
    }
    return {ok: false, loai, loi: 'Không tìm thấy bảng danh sách VĐV (hàng tiêu đề có "Họ và tên") trong file Excel.'};
  }
  async function ghiLaiZip(z, thay, boQua) {
    const ds = [];
    for (const n of z.ten) { if ((boQua || []).includes(n)) continue; ds.push([n, thay.has(n) ? enc.encode(thay.get(n)) : await z.doc(n)]); }
    if (boQua && boQua.includes('xl/calcChain.xml')) { // bỏ khai báo calcChain
      const ct = ds.find(x => x[0] === '[Content_Types].xml'); if (ct) ct[1] = enc.encode(dec.decode(ct[1]).replace(/<Override[^>]*calcChain[^>]*\/>/g, ''));
      const wr = ds.find(x => x[0] === 'xl/_rels/workbook.xml.rels'); if (wr) wr[1] = enc.encode(dec.decode(wr[1]).replace(/<Relationship[^>]*calcChain[^>]*\/>/g, ''));
    }
    return Z().taoZip(ds);
  }
  // Điền mẫu → {tep: Uint8Array, loai, doc (DOM đã điền để xem trước)}
  async function dienMau(buf, cauHinh, duLieu) {
    const z = Z().moZip(buf), loai = loaiTep('', z);
    if (loai === 'docx') {
      const doc = xmlDoc(await z.chu('word/document.xml')), body = mot(doc.documentElement, 'body'), t = timBangDocx(body);
      if (!t) throw new Error('Mẫu Word không có bảng VĐV.');
      const cot = dienBangDocx(doc, t, cauHinh || {}, duLieu);
      dienNhanDocx(doc, duLieu, t.tbl);
      return {loai, doc, cot, z, tep: () => ghiLaiZip(z, new Map([['word/document.xml', xmlChu(doc)]]))};
    }
    const kq = await dienXlsx(z, cauHinh || {}, duLieu);
    return {loai, doc: kq.sh, cot: kq.cot, X: kq.X, z, tep: () => ghiLaiZip(z, kq.tep, kq.boQua)};
  }
  async function dien(buf, cauHinh, duLieu) { const d = await dienMau(buf, cauHinh, duLieu); return d.tep(); }

  // ---------------- Xem trước (HTML trang A4 vẽ từ file đã điền) ----------------
  const tw = v => Math.round(Number(v || 0) / 1440 * 25.4 * 10) / 10; // twip → mm
  function veDocx(doc) {
    const body = mot(doc.documentElement, 'body'), sect = mot(body, 'sectPr'), pg = mot(sect, 'pgSz'), mg = mot(sect, 'pgMar');
    const at = (el, a, md) => el ? (el.getAttributeNS(W, a) || el.getAttribute('w:' + a) || md) : md;
    const rong = tw(at(pg, 'w', 11906)), cao = tw(at(pg, 'h', 16838));
    const le = [at(mg, 'top', 1134), at(mg, 'right', 1134), at(mg, 'bottom', 1134), at(mg, 'left', 1701)].map(tw);
    const veRun = r => {
      const pr = mot(r, 'rPr'), b = mot(pr, 'b'), i = mot(pr, 'i'), u = mot(pr, 'u'), sz = val(mot(pr, 'sz')), caps = mot(pr, 'caps');
      let t = ''; [...r.childNodes].forEach(n => { if (n.localName === 't') t += h(n.textContent); else if (n.localName === 'tab') t += '&emsp;'; else if (n.localName === 'br') t += '<br>'; });
      if (!t) return '';
      const st = (sz ? 'font-size:' + Number(sz) / 2 + 'pt;' : '') + (caps ? 'text-transform:uppercase;' : '');
      let o = st ? '<span style="' + st + '">' + t + '</span>' : t;
      if (b && val(b) !== '0' && val(b) !== 'false') o = '<b>' + o + '</b>';
      if (i && val(i) !== '0' && val(i) !== 'false') o = '<i>' + o + '</i>';
      if (u && val(u) && val(u) !== 'none') o = '<u>' + o + '</u>';
      return o;
    };
    const veP = p => {
      const pr = mot(p, 'pPr'), jc = val(mot(pr, 'jc')), sp = mot(pr, 'spacing');
      const st = (jc === 'center' ? 'text-align:center;' : jc === 'right' || jc === 'end' ? 'text-align:right;' : jc === 'both' ? 'text-align:justify;' : '') +
        (sp && at(sp, 'before') ? 'margin-top:' + Math.min(24, Number(at(sp, 'before')) / 20) + 'pt;' : '') + (sp && at(sp, 'after') ? 'margin-bottom:' + Math.min(24, Number(at(sp, 'after')) / 20) + 'pt;' : '');
      const n = [...p.childNodes].map(x => x.localName === 'r' ? veRun(x) : x.localName === 'hyperlink' ? con(x, 'r').map(veRun).join('') : '').join('');
      return '<p style="' + st + '">' + (n || '&nbsp;') + '</p>';
    };
    const veBang = tbl => {
      const vien = tatCa(mot(tbl, 'tblPr'), 'tblBorders').length && tatCa(mot(tbl, 'tblPr'), 'tblBorders')[0].querySelector && [...tatCa(mot(tbl, 'tblPr'), 'tblBorders')[0].childNodes].some(e => e.nodeType === 1 && val(e) && val(e) !== 'none' && val(e) !== 'nil');
      const coVien = vien || tatCa(tbl, 'tcBorders').some(b => [...b.childNodes].some(e => e.nodeType === 1 && val(e) && val(e) !== 'none' && val(e) !== 'nil'));
      const hang = con(tbl, 'tr'), luoi = hang.map(oBang), cotRong = con(mot(tbl, 'tblGrid'), 'gridCol').map(c => Number(at(c, 'w', 0)));
      const tong = cotRong.reduce((a, b) => a + b, 0) || 1;
      let o = '<table class="mau-bang' + (coVien ? ' vien' : '') + '"><colgroup>' + cotRong.map(w => '<col style="width:' + (w / tong * 100).toFixed(2) + '%">').join('') + '</colgroup>';
      luoi.forEach((oo, r) => {
        const ht = val(mot(mot(hang[r], 'trPr'), 'trHeight')) || (mot(mot(hang[r], 'trPr'), 'trHeight') ? at(mot(mot(hang[r], 'trPr'), 'trHeight'), 'val', 0) : 0);
        o += '<tr' + (ht ? ' style="height:' + tw(ht) + 'mm"' : '') + '>';
        oo.forEach(x => {
          if (x.vm === 'tiep') return;
          let rs = 1; if (x.vm === 'dau') { for (let k = r + 1; k < luoi.length; k++) { const y = luoi[k].find(z2 => z2.c === x.c); if (y && y.vm === 'tiep') rs++; else break; } }
          const inner = con(x.tc, 'p').map(veP).join('') + con(x.tc, 'tbl').map(veBang).join('');
          const anh = x.tc.getAttribute('data-anh') === '1';
          o += '<td' + (x.span > 1 ? ' colspan="' + x.span + '"' : '') + (rs > 1 ? ' rowspan="' + rs + '"' : '') + '>' + (anh ? '<div class="o-anh">Dán ảnh<br>3×4</div>' : inner) + '</td>';
        });
        o += '</tr>';
      });
      return o + '</table>';
    };
    const noiDung = [...body.childNodes].map(n => n.localName === 'p' ? veP(n) : n.localName === 'tbl' ? veBang(n) : n.localName === 'sdt' ? [...(mot(n, 'sdtContent') || {childNodes: []}).childNodes].map(x => x.localName === 'p' ? veP(x) : x.localName === 'tbl' ? veBang(x) : '').join('') : '').join('');
    return {rong, cao, le, noiDung};
  }
  function veXlsx(sh, X, cot) {
    const L = luoiXlsx(sh, X.ss), gop = gopXlsx(sh), cols = sTat(sh.documentElement, 'col');
    const rongCot = c => { const e = cols.find(x => Number(x.getAttribute('min')) <= c && Number(x.getAttribute('max')) >= c); return e && e.getAttribute('width') ? Number(e.getAttribute('width')) : 9; };
    const rs = Object.keys(L).map(Number).filter(r => Object.keys(L[r].o).some(c => L[r].o[c].chu) || gop.some(m => m.r1 === r)).sort((a, b) => a - b);
    if (!rs.length) return {rong: 210, cao: 297, le: [15, 15, 15, 15], noiDung: ''};
    const r1 = rs[0], r2 = rs[rs.length - 1];
    let c2 = 1; Object.keys(L).forEach(r => Object.keys(L[r].o).forEach(c => { if (L[r].o[c].chu) c2 = Math.max(c2, Number(c)); })); gop.forEach(m => { c2 = Math.max(c2, m.c2); });
    const anhCot = new Set(cot.filter(c => c.truong === 'anh').map(c => c.vt)), tb = timBangXlsx(L, gop), dauBang = tb ? tb.r : 0;
    const tong = Array.from({length: c2}, (_, i) => rongCot(i + 1)).reduce((a, b) => a + b, 0);
    let o = '<table class="mau-bang xls"><colgroup>' + Array.from({length: c2}, (_, i) => '<col style="width:' + (rongCot(i + 1) / tong * 100).toFixed(2) + '%">').join('') + '</colgroup>';
    for (let r = r1; r <= r2; r++) {
      const row = L[r]; const ht = row && row.el.getAttribute('ht');
      o += '<tr' + (ht ? ' style="height:' + Math.round(Number(ht) * 0.3528 * 10) / 10 + 'mm"' : '') + '>';
      for (let c = 1; c <= c2; c++) {
        const g0 = gop.find(m => r >= m.r1 && r <= m.r2 && c >= m.c1 && c <= m.c2);
        if (g0 && (g0.r1 !== r || g0.c1 !== c)) continue;
        const x = row && row.o[c], bang = tb && r >= dauBang && x !== undefined && cot.some(k => k.vt === c) && r < dauBang + 1 + 400;
        const laAnh = anhCot.has(c) && r >= dauBang + (tb ? tb.soHangDau : 1) && row && Object.keys(row.o).some(k => row.o[k].chu && cot.find(cc => cc.vt === Number(k) && cc.truong === 'ten'));
        o += '<td' + (g0 ? (g0.c2 > g0.c1 ? ' colspan="' + (g0.c2 - g0.c1 + 1) + '"' : '') + (g0.r2 > g0.r1 ? ' rowspan="' + (g0.r2 - g0.r1 + 1) + '"' : '') : '') +
             ' class="' + (bang ? 'vien' : '') + (r === dauBang || (tb && tb.soHangDau === 2 && r === dauBang + 1) ? ' dau' : '') + '">' + (laAnh ? '<div class="o-anh">Dán ảnh<br>3×4</div>' : h(x ? x.chu : '')) + '</td>';
      }
      o += '</tr>';
    }
    const ngang = tong > 95;
    return {rong: ngang ? 297 : 210, cao: ngang ? 210 : 297, le: [12, 12, 12, 15], noiDung: o + '</table>'};
  }
  async function xemTruoc(buf, cauHinh, duLieu, tuyChon) {
    tuyChon = tuyChon || {};
    const d = await dienMau(buf, cauHinh, duLieu);
    if (d.loai === 'docx') {
      const anh = new Set(d.cot.filter(c => c.truong === 'anh').map(c => c.vt)), t = timBangDocx(mot(d.doc.documentElement, 'body'));
      if (t && anh.size) { const {soHangDau} = cotDocx(t); con(t.tbl, 'tr').slice(t.r + soHangDau).forEach(tr => { if (!chuW(tr).trim()) return; oBang(tr).forEach(o => { if (anh.has(o.c)) o.tc.setAttribute('data-anh', '1'); }); }); }
    }
    const v = d.loai === 'docx' ? veDocx(d.doc) : veXlsx(d.doc, d.X, d.cot);
    return '<div class="trang-a4' + (tuyChon.nhap ? ' nhap' : '') + '" style="--rong:' + v.rong + 'mm;--cao:' + v.cao + 'mm;padding:' + v.le.map(x => x + 'mm').join(' ') + '" data-kho="' + (v.rong > v.cao ? 'ngang' : 'doc') + '">' +
      (tuyChon.nhap ? '<div class="dau-nhap">BẢN NHÁP – CHƯA CHỐT</div>' : '') + '<div class="mau-nd">' + v.noiDung + '</div></div>';
  }

  // ---------------- Mẫu chuẩn (NĐ 30: Times New Roman 13, lề trái 30 mm) ----------------
  function taoMauChuan(giai, tuyChon) {
    tuyChon = tuyChon || {};
    const x = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const r = (t, o) => { o = o || {}; return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + '<w:sz w:val="' + (o.sz || 26) + '"/></w:rPr><w:t xml:space="preserve">' + x(t) + '</w:t></w:r>'; };
    const p = (runs, o) => { o = o || {}; return '<w:p><w:pPr><w:spacing w:before="' + (o.tr || 0) + '" w:after="' + (o.sau || 0) + '"/>' + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + '</w:pPr>' + runs + '</w:p>'; };
    const coAnh = tuyChon.coAnh !== false;
    const cot = [['STT', 600], ['Họ và tên', 2700], ['Ngày sinh', 1300], ['Giới tính', 900], ['Nội dung thi đấu', 2300], ['Cân nặng (kg)', 900]]
      .concat(tuyChon.dinhDanh ? [['Số định danh', 1500]] : []).concat(tuyChon.dai ? [['Cấp đai', 1100]] : []).concat(coAnh ? [['Ảnh 3x4', 1200]] : []).concat([['Ghi chú', 1100]]);
    const ngang = cot.reduce((a, c) => a + c[1], 0) > 10500;
    const rongTrang = ngang ? 16838 : 11906, caoTrang = ngang ? 11906 : 16838, leT = 1701, leP = 850, dung = rongTrang - leT - leP;
    const tong = cot.reduce((a, c) => a + c[1], 0), wc = cot.map(c => Math.round(c[1] / tong * dung));
    const vien = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>').join('') + '</w:tblBorders>';
    const o = (t, w, b) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + p(r(t, {b, sz: 24}), {jc: 'center'}) + '</w:tc>';
    const hangTrong = Array.from({length: 5}, (_, i) => '<w:tr>' + wc.map((w, j) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' + p(j === 0 ? r(String(i + 1), {sz: 24}) : '', {jc: j === 1 ? 'left' : 'center'}) + '</w:tc>').join('') + '</w:tr>').join('');
    const bangVdv = '<w:tbl><w:tblPr><w:tblW w:w="' + dung + '" w:type="dxa"/>' + vien + '<w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>' + wc.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>' +
      '<w:tr><w:trPr><w:tblHeader/></w:trPr>' + cot.map((c, i) => o(c[0], wc[i], true)).join('') + '</w:tr>' + hangTrong + '</w:tbl>';
    const hai = (a, b) => '<w:tbl><w:tblPr><w:tblW w:w="' + dung + '" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="' + Math.round(dung * 0.42) + '"/><w:gridCol w:w="' + (dung - Math.round(dung * 0.42)) + '"/></w:tblGrid><w:tr>' +
      '<w:tc><w:tcPr><w:tcW w:w="' + Math.round(dung * 0.42) + '" w:type="dxa"/></w:tcPr>' + a + '</w:tc><w:tc><w:tcPr><w:tcW w:w="' + (dung - Math.round(dung * 0.42)) + '" w:type="dxa"/></w:tcPr>' + b + '</w:tc></w:tr></w:tbl>';
    const tenGiai = (giai && giai.ten) || 'GIẢI ĐẤU';
    const body = hai(p(r('ĐƠN VỊ: ', {b: true}) + r('..............................', {}), {jc: 'center'}) + p(r('Số: ....../DS-ĐK', {sz: 24}), {jc: 'center'}),
                     p(r('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', {b: true, sz: 24}), {jc: 'center'}) + p(r('Độc lập - Tự do - Hạnh phúc', {b: true}), {jc: 'center'})) +
      p(r('DANH SÁCH ĐĂNG KÝ VẬN ĐỘNG VIÊN', {b: true, sz: 28}), {jc: 'center', tr: 360}) +
      p(r('Tham dự ' + tenGiai, {b: true}), {jc: 'center'}) + (giai && giai.thoiGian ? p(r(giai.thoiGian + (giai.diaDiem ? ' – ' + giai.diaDiem : ''), {i: true, sz: 24}), {jc: 'center'}) : '') +
      p(r('Người lập (trưởng đoàn / HLV): ', {}) + r('..............................', {}) + r('   Điện thoại: ', {}) + r('....................', {}), {tr: 240, sau: 120}) +
      bangVdv + p(r('Tổng số: ', {b: true}) + r('......', {}) + r(' VĐV.', {b: true}), {tr: 120, sau: 240}) +
      hai(p(r('NGƯỜI LẬP', {b: true}), {jc: 'center', tr: 240}) + p(r('(Ký, ghi rõ họ tên)', {i: true, sz: 24}), {jc: 'center'}),
          p(r('……………, ngày ..... tháng ..... năm 20.....', {i: true}), {jc: 'center'}) + p(r('THỦ TRƯỞNG ĐƠN VỊ', {b: true}), {jc: 'center'}) + p(r('(Ký tên, đóng dấu)', {i: true, sz: 24}), {jc: 'center'})) +
      '<w:sectPr><w:pgSz w:w="' + rongTrang + '" w:h="' + caoTrang + '"' + (ngang ? ' w:orient="landscape"' : '') + '/><w:pgMar w:top="1134" w:right="' + leP + '" w:bottom="1134" w:left="' + leT + '" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
    const docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="' + W + '"><w:body>' + body + '</w:body></w:document>';
    return Z().taoZip([
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
      ['word/document.xml', docXml]]);
  }
  // Excel theo cột của mẫu (khi mẫu BTC là Word): tiêu đề + bảng
  function xlsxTheoCot(cauHinh, duLieu) {
    const cot = cauHinh.cot || [], dong = dongXuat(cauHinh, duLieu);
    const dau = [['DANH SÁCH ĐĂNG KÝ VẬN ĐỘNG VIÊN – ' + String((duLieu.giai || {}).ten || '').toUpperCase()], ['Đơn vị: ' + (duLieu.dv || '') + '   ·   Người lập: ' + (duLieu.lienHe || '') + '   ·   Điện thoại: ' + (duLieu.sdt || '')], []];
    return Z().taoXlsx([{ten: 'Danh sách đăng ký', dong: dau.concat([cot.map(c => (c.cha ? c.cha + ' – ' : '') + c.nhan)], dong.map(r => r.map((v, i) => cot[i].truong === 'anh' ? '' : v)))}]);
  }

  // ---------------- Văn bản điều lệ (.docx) + gợi ý ----------------
  async function vanBanDocx(buf) {
    const z = Z().moZip(buf), doc = xmlDoc(await z.chu('word/document.xml')), body = mot(doc.documentElement, 'body'), o = [];
    const di = el => { [...el.childNodes].forEach(n => { if (n.localName === 'p') o.push(chuW(n)); else if (n.localName === 'tbl') con(n, 'tr').forEach(tr => o.push(con(tr, 'tc').map(tc => chuW(tc).trim()).join(' | '))); else if (n.localName === 'sdt') di(mot(n, 'sdtContent') || n); }); };
    di(body);
    return o.join('\n');
  }
  function docDieuLe(text, tuyChon) {
    tuyChon = tuyChon || {};
    const nam = tuyChon.nam || new Date().getFullYear(), dong = String(text || '').split(/\r?\n/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const kq = {han: '', gioHan: '', thoiGian: '', diaDiem: '', lePhi: '', toiDa: null, noiDung: [], khac: []};
    const ngayRe = /(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{4})/;
    dong.forEach(l => {
      const k = khoa(l);
      if (!kq.han && /dang ky/.test(k) && /(han|truoc ngay|cham nhat|het han|ket thuc|den het ngay|nhan dang ky)/.test(k)) {
        const m = l.match(ngayRe); if (m) { kq.han = m[1].padStart(2, '0') + '/' + m[2].padStart(2, '0') + '/' + m[3]; const gm = l.match(/(\d{1,2})\s*(?:giờ|h|:)\s*(\d{2})?/i); if (gm && Number(gm[1]) < 24 && !ngayRe.test(gm[0] + '/')) kq.gioHan = gm[1].padStart(2, '0') + ':' + (gm[2] || '00'); }
      }
      if (!kq.thoiGian && /^(\d+\s*)?thoi gian/.test(k) && /[:：]/.test(l)) kq.thoiGian = l.replace(/^[^:：]*[:：]\s*/, '');
      if (!kq.diaDiem && /^(\d+\s*)?dia diem/.test(k) && /[:：]/.test(l)) kq.diaDiem = l.replace(/^[^:：]*[:：]\s*/, '');
      if (!kq.lePhi && /le phi/.test(k)) kq.lePhi = l.slice(0, 200);
      const td = k.match(/(?:toi da|khong qua|duoc dang ky)\s*(\d{1,2})\s*(?:vdv|van dong vien)/);
      if (kq.toiDa == null && td && /(moi|1)\s*(don vi|doan|clb)/.test(k)) kq.toiDa = Number(td[1]);
    });
    // hạng cân theo ngữ cảnh: giới tính, nhóm tuổi / năm sinh
    let gioi = '', nhom = '', nsTu = null, nsDen = null; const da = new Set();
    dong.forEach(l => {
      const coNu = /(^|[^\p{L}])[Nn]ữ($|[^\p{L}])/u.test(l), coNam = /(^|[^\p{L}])[Nn]am($|[^\p{L}])/u.test(l);
      if (coNu && !coNam) gioi = 'Nữ'; else if (coNam && !coNu) gioi = 'Nam';
      const ns = l.match(/(?:sinh|năm sinh|lứa tuổi|nhóm|từ năm)[^\d]{0,20}((?:19|20)\d{2})\s*(?:[-–]|đến|tới)\s*((?:19|20)\d{2})/i) || l.match(/\(((?:19|20)\d{2})\s*[-–]\s*((?:19|20)\d{2})\)/);
      const tu = l.match(/(\d{1,2})\s*(?:[-–]|đến|tới)\s*(\d{1,2})\s*tuổi/i);
      if (ns) { nsTu = Math.min(+ns[1], +ns[2]); nsDen = Math.max(+ns[1], +ns[2]); nhom = nsTu + '-' + nsDen; }
      else if (tu) { nsTu = nam - Math.max(+tu[1], +tu[2]); nsDen = nam - Math.min(+tu[1], +tu[2]); nhom = Math.min(+tu[1], +tu[2]) + '-' + Math.max(+tu[1], +tu[2]) + ' tuổi'; }
      const nm = l.match(/(?:nhóm|lứa tuổi|hạng tuổi)\s+([A-Za-zÀ-ỹ0-9]+)/i); if (nm && !ns && !tu) nhom = nm[0].replace(/\s+/g, ' ');
      const kg = [...l.matchAll(/(trên|dưới|từ|không quá|đến|tới|>|<)?\s*(\d{2,3}(?:[.,]\d)?)\s*kg/gi)];
      if (kg.length < 2 && !(kg.length === 1 && /hạng cân|hạng|kg\s*[,;]/i.test(l))) return;
      const ds = kg.map(m => ({tren: /trên|>/i.test(m[1] || ''), v: Number(m[2].replace(',', '.'))})).filter(x => x.v >= 15 && x.v <= 200);
      ds.sort((a, b) => a.v - b.v || a.tren - b.tren);
      let truoc = null;
      ds.forEach(x => {
        const ten = [gioi, nhom].filter(Boolean).join(' ') + ' ' + (x.tren ? 'trên ' : '') + String(x.v).replace('.', ',') + 'kg';
        if (da.has(ten)) return; da.add(ten);
        kq.noiDung.push({nd: ten.trim(), gt: gioi, nsTu, nsDen, cnTu: x.tren ? x.v + 0.01 : truoc != null ? Math.round((truoc + 0.01) * 100) / 100 : null, cnDen: x.tren ? null : x.v});
        if (!x.tren) truoc = x.v;
      });
    });
    // mục liệt kê dưới tiêu đề "Nội dung thi đấu" (quyền, đơn luyện…) – gợi ý, BTC tự chọn
    let trong = 0;
    dong.forEach(l => {
      const k = khoa(l);
      if (/noi dung thi dau|cac noi dung|hang muc thi dau/.test(k) && l.length < 80) { trong = 25; return; }
      if (trong-- > 0 && /^([-•+*]|[a-zđ]\)|\d+[.)])\s+/i.test(l) && !/kg/i.test(l) && l.length < 90) kq.khac.push(l.replace(/^([-•+*]|[a-zđ]\)|\d+[.)])\s+/i, '').replace(/[.;:]$/, ''));
    });
    return kq;
  }

  g.MauDK = {phanTich, dien, dienMau, xemTruoc, taoMauChuan, xlsxTheoCot, vanBanDocx, docDieuLe, nhanCot, dongXuat, TRUONG, khoa};
})(typeof globalThis !== 'undefined' ? globalThis : this);
