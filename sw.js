// Service Worker: ایپ کی فائلیں اور QR لائبریری فون میں محفوظ رہتی ہیں، اس لیے ایپ فوراً کھلتی ہے۔
// نئی فائل پس منظر میں خود آ جاتی ہے (اگلی بار کھولنے پر نظر آئے گی)۔
// حاضری کا ڈیٹا (Google Apps Script) کبھی محفوظ نہیں کیا جاتا، وہ ہمیشہ براہِ راست انٹرنیٹ سے آتا ہے۔
const CACHE = "hazri-v4";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png",
  "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"];
const CACHEABLE_HOSTS = ["unpkg.com", "fonts.googleapis.com", "fonts.gstatic.com"];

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
  // پہلے محفوظ کی ہوئی فائل فوراً، ساتھ ساتھ تازہ فائل پس منظر میں
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => hit || caches.match("index.html"));
    return hit || net;
  }));
});
