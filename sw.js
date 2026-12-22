/* Chế độ ngoại tuyến: lưu sẵn các tệp của trang (HTML/CSS/JS) để mở được khi mất mạng.
 * Dữ liệu giải KHÔNG lưu ở đây (luôn hỏi Apps Script; bản gần nhất lưu trong localStorage của từng trang). */
const BAN = 'gd-web-2.8.0';
const TEP = ['./', 'index.html', 'css/app.css', 'js/qr.js', 'js/xlsx.js', 'js/mau-dk.js', 'js/chung.js', 'js/sodo.js', 'js/khung.js', 'js/man-giai.js', 'js/man-btc.js', 'js/man-lich.js', 'js/man-qt.js', 'js/man-dk.js', 'js/cong-khai.js', 'js/dang-ky.js', 'icon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(BAN).then(c => c.addAll(TEP)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== BAN).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/exec')) return; // API: luôn đi mạng
  // Tốc độ (Đợt 9): có sẵn trong máy → trả NGAY, đồng thời tải bản mới ngầm cho lần sau; mỗi bản web mới đổi tên bộ nhớ (BAN) nên luôn nhận bản mới khi cập nhật
  const mang = fetch(e.request).then(r => { if (r && r.ok) { const c = r.clone(); caches.open(BAN).then(x => x.put(e.request, c)); } return r; });
  e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(co => {
    if (co) { mang.catch(() => {}); return co; }
    return mang.catch(() => caches.match('index.html'));
  }));
});
