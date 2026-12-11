// Service worker của ChuToan Foto: giúp mở app khi không có mạng.
// Đặt file này CẠNH index.html (cùng thư mục) trên nơi bạn đang chạy app.
const V = 'ctf-shell-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.add('./').catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (/script\.google(usercontent)?\.com$/.test(u.hostname) || /open-meteo\.com$/.test(u.hostname)) return; // dữ liệu: luôn đi mạng
  const same = u.origin === location.origin;
  if (same) {   // trang & file của app: ưu tiên bản mới, mất mạng dùng bản đã lưu
    e.respondWith(new Promise(res => {
      let done = false;
      const fallback = () => caches.match(req, { ignoreSearch: true }).then(m => m || caches.match('./')).then(m => { if (!done) { done = true; res(m || Response.error()); } });
      const t = setTimeout(fallback, 4000);
      fetch(req).then(r => { clearTimeout(t); if (r && r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); } if (!done) { done = true; res(r); } }).catch(() => { clearTimeout(t); fallback(); });
    }));
  } else {      // ảnh / phông chữ bên ngoài: dùng bản đã lưu, đồng thời cập nhật nền
    e.respondWith(caches.open(V).then(c => c.match(req).then(m => {
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => m);
      return m || net;
    })));
  }
});
