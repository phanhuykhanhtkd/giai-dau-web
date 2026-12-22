/* Vẽ sơ đồ loại trực tiếp: dựng lại ĐÚNG lưới A1:R40 của tab sơ đồ (giá trị, màu nền, chữ đậm, màu chữ, gộp ô, độ rộng cột, chiều cao hàng)
 * mà Apps Script đọc từ tab (tạo từ "Mẫu sơ đồ"). Apps Script không đọc được viền ô → đường nhánh được vẽ lại theo cấu trúc sơ đồ.
 * Phóng to / thu nhỏ: hai ngón tay (điện thoại), nút + / −, Ctrl + cuộn chuột. In: tự co vừa 1 trang A4 ngang. */
'use strict';
const SoDo = {
  // Có dữ liệu cấu trúc (d.cau, API 1.1): vẽ sơ đồ như ảnh mẫu. Không có (API cũ): dựng lại lưới của tab.
  ve(vung, d, tuyChon) { return d.cau ? this.veCay(vung, d, tuyChon) : this.veLuoi(vung, d, tuyChon); },
  // ---- Sơ đồ như ảnh mẫu: 32 vị trí (16 trái, 16 phải), ghi "Trận N", tỉ số, ô VÔ ĐỊCH, khung Kết quả ----
  veCay(vung, d, tuyChon) {
    tuyChon = tuyChon || {};
    const c = d.cau, tran = d.tran || [], nhan = d.nhan || [], thang = d.thang || [];
    const W = 1340, U = 30, BH = 22, LW = 132, MW = 86, GAP = 16, TOP = 26, H = TOP + 16 * U + 20;
    const xR = v => 24 + LW + GAP + (v - 1) * (MW + GAP); // cột trận vòng v (bên trái)
    const lat = (x, w, phai) => phai ? W - x - w : x;
    const bam = tuyChon.khiBam ? m => m && m.that && m.a && m.b : () => false;
    let html = '', duong = [];
    const nhanTran = i => { const t = String(nhan[i] || '').trim(); return /Trận/i.test(t) ? t : ''; };
    const vePhia = (phai) => {
      const goc = phai ? 15 : 0, la = c.la.slice(phai ? 16 : 0, phai ? 32 : 16);
      let tam = la.map((x, j) => TOP + j * U + BH / 2), mep = la.map(() => 24 + LW);
      la.forEach((x, j) => {
        const y = TOP + j * U;
        html += '<div class="so-bt' + (phai ? ' p' : '') + '" style="left:' + lat(0, 22, phai) + 'px;top:' + (y + 3) + 'px">' + (x.so || '') + '</div>' +
          '<div class="la' + (x.ten ? '' : ' trong') + '" style="left:' + lat(24, LW, phai) + 'px;top:' + y + 'px;width:' + LW + 'px">' +
          (x.ten ? (phai ? '<small>' + h(x.dv) + '</small><b>' + h(x.ten) + '</b>' : '<b>' + h(x.ten) + '</b><small>' + h(x.dv) + '</small>') : '<b>—</b>') + '</div>';
      });
      let i0 = goc;
      for (let v = 1; v <= 4; v++) {
        const n = 16 >> v, tamMoi = [], mepMoi = [], x0 = xR(v);
        for (let k = 0; k < n; k++) {
          const i = i0 + k, m = tran[i] || {}, y = (tam[2 * k] + tam[2 * k + 1]) / 2, ten = thang[i] || '', xm = x0 - GAP / 2;
          // đường nhánh: từ 2 ô con → giữa khe → ô trận
          [2 * k, 2 * k + 1].forEach(j => duong.push('M' + lat(mep[j], 0, phai) + ' ' + tam[j] + 'H' + lat(xm, 0, phai)));
          duong.push('M' + lat(xm, 0, phai) + ' ' + tam[2 * k] + 'V' + tam[2 * k + 1], 'M' + lat(xm, 0, phai) + ' ' + y + 'H' + lat(x0, 0, phai));
          const b = bam(m), lb = nhanTran(i), coTran = m.that;
          html += '<div class="tr' + (ten ? '' : coTran ? ' cho' : ' trong') + (b ? ' bam' : '') + '"' + (b ? ' data-id="' + h(m.id) + '" role="button" tabindex="0" title="Bấm để nhập / sửa kết quả"' : '') +
            ' style="left:' + lat(x0, MW, phai) + 'px;top:' + (y - BH / 2) + 'px;width:' + MW + 'px"><b>' + h(ten || (coTran ? (v >= 2 ? 'Chờ kết quả' : '') : '—')) + '</b>' +
            (m.diem && ten ? '<em>' + h(String(m.diem).split(/[:\s]/)[0]) + '</em>' : '') + '</div>';
          if (lb && coTran) html += '<div class="nhan-tr' + (m.xong ? '' : ' chua') + '" style="' + (phai ? 'right:' + x0 : 'left:' + x0) + 'px;top:' + (y - BH / 2 - 17) + 'px">' + h(lb) + (m.diem ? ' · ' + h(m.diem) : '') + '</div>';
          tamMoi.push(y); mepMoi.push(x0 + MW);
        }
        tam = tamMoi; mep = mepMoi; i0 += n;
      }
      return {y: tam[0], x: mep[0]};
    };
    const tr = vePhia(false), ph = vePhia(true), ck = tran[30] || {}, yC = tr.y, cx = W / 2;
    duong.push('M' + tr.x + ' ' + yC + 'H' + (cx - 40), 'M' + (W - ph.x) + ' ' + yC + 'H' + (cx + 40));
    const vd = thang[30] || '', bCk = bam(ck);
    html += '<div class="ck-chu" style="left:' + (cx - 44) + 'px;top:' + (yC - 58) + 'px">CHUNG KẾT</div>' +
      (nhanTran(30) ? '<div class="nhan-tr' + (ck.xong ? '' : ' chua') + '" style="left:' + (cx - 30) + 'px;top:' + (yC - 36) + 'px">' + h(nhanTran(30)) + (ck.diem ? ' · ' + h(ck.diem) : '') + '</div>' : '') +
      '<div class="vo-dich' + (bCk ? ' bam' : '') + '"' + (bCk ? ' data-id="CK" role="button" tabindex="0" title="Bấm để nhập / sửa kết quả chung kết"' : '') + ' style="left:' + (cx - 44) + 'px;top:' + (yC - 14) + 'px;min-width:88px;text-align:center;cursor:' + (bCk ? 'pointer' : 'default') + '">🏆 ' + h(vd || 'VÔ ĐỊCH') + '</div>';
    // khung Kết quả: Nhất / Nhì / Ba / Ba (hoặc Ba / Tư khi có tranh hạng 3)
    const bx = (d.bxh || []).map(r => r[1] || ''), nhanH = d.h3Bat ? ['Nhất', 'Nhì', 'Ba', 'Tư'] : ['Nhất', 'Nhì', 'Ba', 'Ba'], lop = ['v', 'b', 'd', d.h3Bat ? '' : 'd'];
    html += '<table class="ket-qua" style="left:' + (cx - 90) + 'px;top:' + (yC + 60) + 'px;width:180px"><tr><th colspan="2">Kết quả</th></tr>' +
      nhanH.map((t, i) => '<tr class="' + lop[i] + '"><td>' + t + '</td><td class="' + (bx[i] ? '' : 'chua') + '">' + h(bx[i] || 'chưa xác định') + '</td></tr>').join('') + '</table>';
    if (d.h3Bat && d.h3) {
      const m3 = Object.assign({id: 'H3', that: true}, d.h3), b3 = bam(m3);
      html += '<div class="tr' + (b3 ? ' bam' : '') + (d.h3.a && d.h3.b ? '' : ' cho') + '"' + (b3 ? ' data-id="H3" role="button" tabindex="0"' : '') + ' style="left:' + (cx - 90) + 'px;top:' + (yC + 200) + 'px;width:180px;height:auto;min-height:22px;white-space:normal;padding:2px 4px;display:block;text-align:center">' +
        '<b style="display:block">Tranh hạng 3' + (d.h3.diem ? ' · ' + h(d.h3.diem) : '') + '</b>' + h(d.h3.a || '?') + ' – ' + h(d.h3.b || '?') + '</div>';
    }
    const svg = '<svg width="' + W + '" height="' + H + '" aria-hidden="true"><path d="' + duong.join(' ') + '" stroke="#8a7a62" stroke-width="1.2" fill="none" shape-rendering="crispEdges"/></svg>';
    const bt = c.bt.slice().sort((a, b) => (Number(a.so) || 99) - (Number(b.so) || 99));
    const soVdv = c.bt.length;
    const trang = '<div class="trang-sd so-do" style="width:' + (W + 222) + 'px">' +
      '<div><div class="lg-giai">' + (d.logo ? '<img src="' + h(d.logo) + '" alt="" style="max-height:60px;max-width:150px">' : '<b>LOGO</b>LOGO GIẢI') + '</div>' +
      '<table class="bang-bt"><tr><th>BT</th><th>ĐƠN VỊ</th><th>HỌ VÀ TÊN</th></tr>' + (bt.length ? bt.map(x => '<tr><td>' + h(x.so) + '</td><td>' + h(x.dv) + '</td><td>' + h(x.ten) + '</td></tr>').join('') : '<tr><td colspan="3" style="text-align:center;color:#999">Chưa có VĐV</td></tr>') + '</table></div>' +
      '<div><div class="dau-sd"><h2>' + h(c.tenGiai) + '</h2><i>' + h(c.thoiGian) + '</i><table><tr><td>NỘI DUNG: ' + h(d.nd || d.tab) + '</td><td>' + soVdv + ' VĐV</td><td>' + h(c.san || 'SÂN —') + '</td></tr></table></div>' +
      '<div class="cay" style="width:' + W + 'px;height:' + (H + (d.h3Bat ? 60 : 0)) + 'px;margin-top:8px">' + svg + html +
      (c.chuaCapSo ? '<div class="the chua-cap" style="position:absolute;left:' + (W / 2 - 230) + 'px;top:' + (TOP + 4 * U) + 'px;width:460px;box-shadow:0 10px 40px rgba(0,0,0,.15)"><b>Chưa cấp số cho nội dung này</b>' +
        (soVdv ? soVdv + ' VĐV đã có trong danh sách. ' : '') + 'Bấm <b style="display:inline;font-size:inherit">Bốc thăm cấp số</b> hoặc <b style="display:inline;font-size:inherit">Nhập số thủ công</b> để xếp VĐV vào sơ đồ.</div>' : '') +
      '</div></div></div>';
    vung.innerHTML = '<div class="thu-phong khong-in"><button type="button" data-z="-" aria-label="Thu nhỏ">−</button><button type="button" data-z="+" aria-label="Phóng to">+</button><button type="button" data-z="0" aria-label="Vừa màn hình">⤢</button></div>' +
      '<div class="co-gian" style="position:relative">' + trang + '</div>';
    const sd = $('.so-do', vung); sd.style.position = 'relative';
    this._phongTo(vung, sd.offsetWidth || W + 222, sd.offsetHeight || H + 200);
    if (tuyChon.khiBam) {
      const chon = e => { const o = e.target.closest('[data-id]'); if (o) tuyChon.khiBam(o.dataset.id); };
      vung.addEventListener('click', chon);
      vung.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chon(e); } });
    }
  },
  // Huy chương của 1 nội dung (4 ô dưới sơ đồ)
  theHuyChuong(d) {
    const bx = (d.bxh || []).filter(r => r && r[0]), mau = [['#d4a52a', 'Huy chương vàng', 1], ['#a8a8a8', 'Huy chương bạc', 2], ['#b06a35', 'Huy chương đồng', 3], ['#b06a35', 'Huy chương đồng', 3]];
    const n = d.h3Bat ? 3 : 4;
    return '<div class="huy-the">' + mau.slice(0, n).map((m, i) => { const r = bx[i] || []; return '<div><i style="background:' + m[0] + '">' + m[2] + '</i><div><small>' + m[1] + '</small>' +
      (r[1] ? '<span>' + h(r[1]) + '</span>' + (r[2] ? ' <span class="goi-y">· ' + h(r[2]) + '</span>' : '') : '<span class="chua">Chưa xác định</span>') + '</div></div>'; }).join('') + '</div>';
  },
  veLuoi(vung, d, tuyChon) {
    tuyChon = tuyChon || {};
    const nr = d.giaTri.length, nc = d.giaTri[0].length;
    const rong = d.rong.slice(0, nc), cao = d.cao.slice(0, nr);
    const X = [0], Y = [0];
    rong.forEach((w, i) => X.push(X[i] + w)); cao.forEach((v, i) => Y.push(Y[i] + v));
    const W = X[nc], H = Y[nr];
    // ô bị gộp: ô đầu mang colspan/rowspan, các ô còn lại bỏ
    const bo = {}, gop = {};
    (d.gop || []).forEach(([r, c, a, b]) => {
      gop[r + ',' + c] = [a, b];
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (i || j) bo[(r + i) + ',' + (c + j)] = 1;
    });
    const tranTheoO = {};
    (d.tran || []).forEach(m => { tranTheoO[m.sr + ',' + m.sc] = m; });
    if (d.h3 && d.h3.r) tranTheoO[d.h3.r + ',' + d.h3.c] = Object.assign({id: 'H3', that: d.h3.that, xong: !!d.h3.diem}, d.h3);
    const can = {left: 'left', right: 'right', center: 'center', general: '', 'general-left': 'left', 'general-right': 'right'};
    // mỗi ô đặt đúng tọa độ (cột / hàng của tab) → chữ dài không làm giãn hàng, đường nhánh luôn khớp
    let html = '<div class="luoi-sd" style="position:relative;width:' + W + 'px;height:' + H + 'px">';
    for (let r = 1; r <= nr; r++) {
      for (let c = 1; c <= nc; c++) {
        if (bo[r + ',' + c]) continue;
        const g = gop[r + ',' + c] || [1, 1], v = d.giaTri[r - 1][c - 1];
        const mau = x => /^#[0-9a-f]{3,8}$/i.test(x || '') ? x : ''; // chỉ nhận mã màu, không chèn được CSS lạ
        const nen = mau((d.nen[r - 1] || [])[c - 1]), co = nen && !/^#ffffff$/i.test(nen);
        const m = tranTheoO[r + ',' + c], bam = tuyChon.khiBam && m && m.that && m.a && m.b;
        if (v === '' && !co && !bam) continue;
        const st = ['left:' + X[c - 1] + 'px', 'top:' + Y[r - 1] + 'px', 'width:' + (X[Math.min(nc, c - 1 + g[1])] - X[c - 1]) + 'px', 'height:' + (Y[Math.min(nr, r - 1 + g[0])] - Y[r - 1]) + 'px'];
        if (co) st.push('background:' + nen);
        if ((d.dam[r - 1] || [])[c - 1] === 'bold') st.push('font-weight:700');
        const mc = mau((d.mauChu[r - 1] || [])[c - 1]); if (mc && !/^#000000$/i.test(mc)) st.push('color:' + mc);
        const cn = can[String((d.canNgang[r - 1] || [])[c - 1] || '').toLowerCase()]; if (cn) st.push('justify-content:' + ({left: 'flex-start', right: 'flex-end', center: 'center'})[cn]);
        st.push('font-size:' + (Number((d.coChu[r - 1] || [])[c - 1]) || 10) + 'pt');
        html += '<div class="o' + (bam ? ' tran-bam' : '') + '" style="' + st.join(';') + '"' + (bam ? ' data-id="' + h(m.id) + '" title="Bấm để nhập / sửa kết quả" role="button" tabindex="0"' : '') + '>' + h(v) + '</div>';
      }
    }
    html += '</div>';
    // đường nhánh
    const duong = [], cx = c => X[c - 1], cxp = c => X[c], dy = r => Y[r];
    const cay = {};
    (d.tran || []).forEach(m => { cay[m.id] = m; });
    (d.tran || []).forEach(m => {
      if (m.id === 'CK') return;
      const trai = m.phia === 'T' || /^T/.test(m.id);
      const con = this._con(m);
      const xm = trai ? cx(m.c) : cxp(m.c); // ranh giới giữa ô con và cột người thắng
      con.forEach(k => { duong.push('M' + (trai ? cx(k.c0) : cxp(k.c0)) + ' ' + dy(k.r) + 'H' + xm); }); // gạch chân ô con
      duong.push('M' + (trai ? cx(m.c) : cxp(m.c)) + ' ' + dy(con[0].r) + 'V' + dy(con[1].r));
    });
    // chung kết: gạch chân 2 người vào chung kết + ô chung kết
    const ck = cay.CK;
    if (ck) {
      duong.push('M' + cx(11) + ' ' + dy(22) + 'H' + cxp(11), 'M' + cx(13) + ' ' + dy(22) + 'H' + cxp(13), 'M' + cx(12) + ' ' + dy(ck.r) + 'H' + cxp(12));
    }
    const svg = '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:0;top:0;pointer-events:none" aria-hidden="true">' +
      '<path d="' + duong.join(' ') + '" stroke="#3a2a1a" stroke-width="1.3" fill="none" shape-rendering="crispEdges"/></svg>';
    vung.innerHTML = '<div class="thu-phong khong-in"><button type="button" data-z="-" aria-label="Thu nhỏ">−</button><button type="button" data-z="0" aria-label="Vừa màn hình">⤢</button><button type="button" data-z="+" aria-label="Phóng to">+</button></div>' +
      '<div class="co-gian" style="position:relative"><div class="so-do" style="position:relative;width:' + W + 'px;height:' + H + 'px">' + html + svg + '</div></div>';
    this._phongTo(vung, W, H);
    if (tuyChon.khiBam) vung.addEventListener('click', e => { const o = e.target.closest('.tran-bam'); if (o) tuyChon.khiBam(o.dataset.id); });
  },
  // 2 ô con (vận động viên ở vòng 1 hoặc trận vòng trước) của trận m: hàng, cột chữ (c), cột ngoài cùng (c0) để gạch chân
  _con(m) {
    const trai = /^T/.test(m.id), d = m.vong, buoc = Math.pow(2, d - 1);
    const r1 = m.r - buoc, r2 = m.r + buoc;
    if (d === 1) return trai ? [{r: m.r - 1, c: 7, c0: 6}, {r: m.r + 1, c: 7, c0: 6}] : [{r: m.r - 1, c: 17, c0: 18}, {r: m.r + 1, c: 17, c0: 18}];
    const cc = trai ? m.c - 1 : m.c + 1;
    return [{r: r1, c: cc, c0: cc}, {r: r2, c: cc, c0: cc}];
  },
  _phongTo(vung, W, H) {
    const sd = $('.so-do', vung), co = $('.co-gian', vung);
    let k = 1;
    const vua = () => Math.min(1, ((vung.clientWidth || 800) - 8) / W);
    const dat = (x, giu) => {
      k = Math.max(.3, Math.min(3, x));
      sd.style.transform = 'scale(' + k + ')';
      co.style.width = (W * k) + 'px'; co.style.height = (H * k) + 'px';
      if (giu) { vung.scrollLeft = giu.x * k - giu.ox; vung.scrollTop = giu.y * k - giu.oy; }
    };
    dat(vua());
    vung.querySelector('.thu-phong').addEventListener('click', e => {
      const z = e.target.dataset.z; if (!z) return;
      dat(z === '+' ? k * 1.25 : z === '-' ? k / 1.25 : vua());
    });
    let p0 = null;
    const kc = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    vung.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        const rc = vung.getBoundingClientRect(), mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rc.left, my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rc.top;
        p0 = {d: kc(e.touches), k, x: (vung.scrollLeft + mx) / k, y: (vung.scrollTop + my) / k, ox: mx, oy: my};
      }
    }, {passive: true});
    vung.addEventListener('touchmove', e => {
      if (p0 && e.touches.length === 2) { e.preventDefault(); dat(p0.k * kc(e.touches) / p0.d, p0); }
    }, {passive: false});
    vung.addEventListener('touchend', () => { p0 = null; });
    vung.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const rc = vung.getBoundingClientRect(), mx = e.clientX - rc.left, my = e.clientY - rc.top;
      dat(k * (e.deltaY < 0 ? 1.1 : 1 / 1.1), {x: (vung.scrollLeft + mx) / k, y: (vung.scrollTop + my) / k, ox: mx, oy: my});
    }, {passive: false});
    // In: co vừa 1 trang A4 ngang (277 × 190 mm ≈ 1046 × 718 px)
    const truoc = () => { sd.dataset.k = k; sd.style.transform = 'none'; sd.style.zoom = Math.min(1046 / W, 700 / H); co.style.width = 'auto'; co.style.height = 'auto'; };
    const sau = () => { sd.style.zoom = ''; dat(Number(sd.dataset.k) || 1); };
    window.addEventListener('beforeprint', truoc); window.addEventListener('afterprint', sau);
    vung._go = () => { window.removeEventListener('beforeprint', truoc); window.removeEventListener('afterprint', sau); };
  }
};
