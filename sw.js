// Service Worker: ایپ کی فائلیں اور QR لائبریری فون میں محفوظ رہتی ہیں، اس لیے ایپ فوراً کھلتی ہے۔
// ایپ کا صفحہ ہمیشہ پہلے تازہ لوڈ ہوتا ہے (نیٹ سست ہو تو محفوظ والا)، اس لیے نئی تبدیلی فوراً نظر آتی ہے۔
// حاضری کا ڈیٹا (Google Apps Script) کبھی محفوظ نہیں کیا جاتا، وہ ہمیشہ براہِ راست انٹرنیٹ سے آتا ہے۔
const CACHE = "hazri-v6";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png",
  "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"];
const CACHEABLE_HOSTS = ["unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const ok = url.origin === location.origin || CACHEABLE_HOSTS.indexOf(url.hostname) !== -1;
  if (!ok) return;                                        // script.google.com وغیرہ کو نہ چھیڑیں
  const isPage = req.mode === "navigate" || /(^|\/)(index\.html)?$/.test(url.pathname);
  if (isPage && url.origin === location.origin) {
    // ایپ کا صفحہ: پہلے انٹرنیٹ سے تازہ (زیادہ سے زیادہ 3 سیکنڈ انتظار)، ورنہ محفوظ کیا ہوا۔ اس طرح نئی تبدیلی فوراً نظر آتی ہے۔
    e.respondWith(new Promise(resolve => {
      const timer = setTimeout(() => caches.match(req).then(h => h && resolve(h)), 3000);
      fetch(req).then(res => {
        clearTimeout(timer);
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
        resolve(res);
      }).catch(() => { clearTimeout(timer); caches.match(req).then(h => resolve(h || caches.match("index.html"))); });
    }));
    return;
  }
  // باقی فائلیں (آئیکن، QR لائبریری): پہلے محفوظ کی ہوئی فوراً، ساتھ ساتھ تازہ پس منظر میں
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => hit || caches.match("index.html"));
    return hit || net;
  }));
});
