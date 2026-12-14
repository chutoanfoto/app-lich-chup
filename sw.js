// ChuToan Foto – service worker: mở app tức thì (trả bản đã lưu ngay, cập nhật ngầm phía sau)
const V = 'ctf-v3';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/script\.google(usercontent)?\.com$/.test(u.hostname) || /open-meteo\.com$/.test(u.hostname) || /unavatar\.io$/.test(u.hostname)) return;   // dữ liệu thật: luôn đi mạng
  if (u.origin === location.origin) {
    // trang & tệp của app: trả bản đã lưu ngay, tải bản mới ngầm để lần sau dùng
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(r, { ignoreSearch: true });
      const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || Response.error();
    }));
    return;
  }
  if (r.destination === 'image' || r.destination === 'font' || r.destination === 'style') {
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(r);
      const net = fetch(r).then(res => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
