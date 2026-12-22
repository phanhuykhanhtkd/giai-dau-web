/* TỰ SINH từ MaQR.js bằng tools/xay-web.js – không sửa tay. */
/***********************************************************************
 *  MÃ QR TẠO NGAY TRONG APPS SCRIPT (v1.0)
 *  Không gửi đường dẫn ra dịch vụ bên ngoài (đường dẫn thư ký có mã bí mật).
 *  Chuẩn QR: chế độ byte (UTF-8), mức sửa lỗi M, phiên bản 1–40, tự chọn mặt nạ.
 *  Dùng chung cho web app (tools/xay-web.js chép file này sang web-app/js/qr.js).
 ***********************************************************************/
var PHIEN_BAN_QR = '1.0';

var QR_ECC_M_ = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
var QR_KHOI_M_ = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

function qrUtf8_(s) {
  s = String(s);
  var out = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) { c = 0x10000 + ((c - 0xD800) << 10) + (s.charCodeAt(++i) - 0xDC00); }
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return out;
}

function qrSoModuleTho_(v) {
  var r = (16 * v + 128) * v + 64;
  if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
  return r;
}
function qrSoTuDuLieu_(v) { return Math.floor(qrSoModuleTho_(v) / 8) - QR_ECC_M_[v] * QR_KHOI_M_[v]; }

function qrNhan_(x, y) {
  var z = 0;
  for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
  return z & 0xFF;
}
function qrSoChia_(bac) {
  var kq = [], i, j, goc = 1;
  for (i = 0; i < bac; i++) kq.push(0);
  kq[bac - 1] = 1;
  for (i = 0; i < bac; i++) {
    for (j = 0; j < bac; j++) { kq[j] = qrNhan_(kq[j], goc); if (j + 1 < bac) kq[j] ^= kq[j + 1]; }
    goc = qrNhan_(goc, 0x02);
  }
  return kq;
}
function qrDu_(data, chia) {
  var kq = chia.map(function () { return 0; });
  data.forEach(function (b) {
    var f = b ^ kq.shift();
    kq.push(0);
    for (var i = 0; i < chia.length; i++) kq[i] ^= qrNhan_(chia[i], f);
  });
  return kq;
}

// Trả về ma trận true/false (true = ô đen)
function taoMaTranQR_(chuoi) {
  var bytes = qrUtf8_(chuoi), v, i, j;
  for (v = 1; v <= 40; v++) {
    var bitDem = v <= 9 ? 8 : 16;
    if (4 + bitDem + bytes.length * 8 <= qrSoTuDuLieu_(v) * 8) break;
  }
  if (v > 40) throw new Error('Nội dung quá dài để tạo mã QR.');
  var bits = [];
  var them = function (giaTri, n) { for (var k = n - 1; k >= 0; k--) bits.push((giaTri >>> k) & 1); };
  them(4, 4); them(bytes.length, v <= 9 ? 8 : 16);
  bytes.forEach(function (b) { them(b, 8); });
  var dung = qrSoTuDuLieu_(v) * 8;
  them(0, Math.min(4, dung - bits.length));
  them(0, (8 - bits.length % 8) % 8);
  for (var pad = 0xEC; bits.length < dung; pad ^= 0xEC ^ 0x11) them(pad, 8);
  var data = [];
  for (i = 0; i < bits.length; i += 8) { var b = 0; for (j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }

  // Sửa lỗi + xen kẽ khối
  var soKhoi = QR_KHOI_M_[v], eccLen = QR_ECC_M_[v], tho = Math.floor(qrSoModuleTho_(v) / 8);
  var soNgan = soKhoi - tho % soKhoi, daiNgan = Math.floor(tho / soKhoi), chia = qrSoChia_(eccLen), khoi = [], k = 0;
  for (i = 0; i < soKhoi; i++) {
    var dat = data.slice(k, k + daiNgan - eccLen + (i < soNgan ? 0 : 1));
    k += dat.length;
    var ecc = qrDu_(dat, chia);
    if (i < soNgan) dat.push(0);
    khoi.push(dat.concat(ecc));
  }
  var tu = [];
  for (i = 0; i < khoi[0].length; i++) for (j = 0; j < khoi.length; j++) {
    if (i !== daiNgan - eccLen || j >= soNgan) tu.push(khoi[j][i]);
  }

  var n = v * 4 + 17, m = [], cn = [];
  for (i = 0; i < n; i++) { m.push([]); cn.push([]); for (j = 0; j < n; j++) { m[i].push(false); cn[i].push(false); } }
  var dat1 = function (x, y, den) { m[y][x] = !!den; cn[y][x] = true; };
  for (i = 0; i < n; i++) { dat1(6, i, i % 2 === 0); dat1(i, 6, i % 2 === 0); }
  var timKiem = function (x, y) {
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
      var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy;
      if (xx >= 0 && xx < n && yy >= 0 && yy < n) dat1(xx, yy, d !== 2 && d !== 4);
    }
  };
  timKiem(3, 3); timKiem(n - 4, 3); timKiem(3, n - 4);
  var vt = [];
  if (v > 1) {
    var soCanh = Math.floor(v / 7) + 2, buoc = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (soCanh * 2 - 2)) * 2;
    vt = [6];
    for (var p = n - 7; vt.length < soCanh; p -= buoc) vt.splice(1, 0, p);
  }
  for (i = 0; i < vt.length; i++) for (j = 0; j < vt.length; j++) {
    if ((i === 0 && j === 0) || (i === 0 && j === vt.length - 1) || (i === vt.length - 1 && j === 0)) continue;
    for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) dat1(vt[i] + ax, vt[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
  }
  var veDinhDang = function (mask) {
    var d = (0 << 3) | mask, r = d; // mức M = 00
    for (var q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    var bt = ((d << 10) | r) ^ 0x5412, bit = function (q) { return ((bt >>> q) & 1) !== 0; };
    for (q = 0; q <= 5; q++) dat1(8, q, bit(q));
    dat1(8, 7, bit(6)); dat1(8, 8, bit(7)); dat1(7, 8, bit(8));
    for (q = 9; q < 15; q++) dat1(14 - q, 8, bit(q));
    for (q = 0; q < 8; q++) dat1(n - 1 - q, 8, bit(q));
    for (q = 8; q < 15; q++) dat1(8, n - 15 + q, bit(q));
    dat1(8, n - 8, true);
  };
  veDinhDang(0);
  if (v >= 7) {
    var rv = v;
    for (i = 0; i < 12; i++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
    var bv = (v << 12) | rv;
    for (i = 0; i < 18; i++) { var bb = ((bv >>> i) & 1) !== 0, a = n - 11 + i % 3, c = Math.floor(i / 3); dat1(a, c, bb); dat1(c, a, bb); }
  }
  // Đặt các bit dữ liệu
  var idx = 0;
  for (var phai = n - 1; phai >= 1; phai -= 2) {
    if (phai === 6) phai = 5;
    for (var doc = 0; doc < n; doc++) for (j = 0; j < 2; j++) {
      var x = phai - j, len = ((phai + 1) & 2) === 0, y = len ? n - 1 - doc : doc;
      if (!cn[y][x] && idx < tu.length * 8) { m[y][x] = ((tu[idx >>> 3] >>> (7 - (idx & 7))) & 1) !== 0; idx++; }
    }
  }
  var matNa = function (mask) {
    for (var yy = 0; yy < n; yy++) for (var xx = 0; xx < n; xx++) {
      if (cn[yy][xx]) continue;
      var dao;
      switch (mask) {
        case 0: dao = (xx + yy) % 2 === 0; break;
        case 1: dao = yy % 2 === 0; break;
        case 2: dao = xx % 3 === 0; break;
        case 3: dao = (xx + yy) % 3 === 0; break;
        case 4: dao = (Math.floor(xx / 3) + Math.floor(yy / 2)) % 2 === 0; break;
        case 5: dao = xx * yy % 2 + xx * yy % 3 === 0; break;
        case 6: dao = (xx * yy % 2 + xx * yy % 3) % 2 === 0; break;
        default: dao = ((xx + yy) % 2 + xx * yy % 3) % 2 === 0;
      }
      if (dao) m[yy][xx] = !m[yy][xx];
    }
  };
  var diemPhat = function () {
    var s = 0, den = 0, yy, xx, chay, truoc;
    for (yy = 0; yy < n; yy++) {
      chay = 0; truoc = null;
      for (xx = 0; xx < n; xx++) { if (m[yy][xx] === truoc) { chay++; if (chay === 5) s += 3; else if (chay > 5) s++; } else { truoc = m[yy][xx]; chay = 1; } if (m[yy][xx]) den++; }
    }
    for (xx = 0; xx < n; xx++) {
      chay = 0; truoc = null;
      for (yy = 0; yy < n; yy++) { if (m[yy][xx] === truoc) { chay++; if (chay === 5) s += 3; else if (chay > 5) s++; } else { truoc = m[yy][xx]; chay = 1; } }
    }
    for (yy = 0; yy < n - 1; yy++) for (xx = 0; xx < n - 1; xx++) {
      var c0 = m[yy][xx];
      if (c0 === m[yy][xx + 1] && c0 === m[yy + 1][xx] && c0 === m[yy + 1][xx + 1]) s += 3;
    }
    s += Math.floor(Math.abs(den * 20 - n * n * 10) / (n * n)) * 10;
    return s;
  };
  var tot = 0, nhoNhat = 1e9;
  for (var mk = 0; mk < 8; mk++) {
    matNa(mk); veDinhDang(mk);
    var dp = diemPhat();
    if (dp < nhoNhat) { nhoNhat = dp; tot = mk; }
    matNa(mk);
  }
  matNa(tot); veDinhDang(tot);
  return m;
}

// Ảnh SVG của mã QR (chèn thẳng vào HTML)
function taoQrSvg_(chuoi, kichThuoc) {
  var m = taoMaTranQR_(chuoi), n = m.length, le = 4, tong = n + le * 2, d = [];
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (m[y][x]) d.push('M' + (x + le) + ',' + (y + le) + 'h1v1h-1z');
  var px = kichThuoc || 220;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + px + '" height="' + px + '" viewBox="0 0 ' + tong + ' ' + tong +
    '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="' + d.join('') + '"/></svg>';
}

// Ảnh QR dạng data URI (dùng cho thẻ <img> hoặc tải về)
function taoQrDataUri_(chuoi, kichThuoc) {
  return 'data:image/svg+xml;base64,' + Utilities.base64Encode(taoQrSvg_(chuoi, kichThuoc), Utilities.Charset.UTF_8);
}
