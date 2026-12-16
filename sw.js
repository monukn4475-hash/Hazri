// سادہ Service Worker: صرف ایپ کی فائلیں محفوظ کرتا ہے تاکہ ایپ جلدی کھلے۔
// حاضری کا ڈیٹا (Google Apps Script) کبھی محفوظ نہیں کیا جاتا، وہ ہمیشہ براہِ راست انٹرنیٹ سے آتا ہے۔
const CACHE = "hazri-v2";
const FILES = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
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
  if (url.origin !== location.origin) return;           // باہر کی سائٹیں (Google وغیرہ) نہ چھیڑیں
  // پہلے انٹرنیٹ سے تازہ فائل، نہ ہو تو محفوظ کی ہوئی
  e.respondWith(
    fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("index.html")))
  );
});
