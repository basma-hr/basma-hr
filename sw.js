// منصة بصمة HR — Service Worker الرسمي لتطبيق الأندرويد و PWA (v96)
// • يتجاوز تماماً جميع طلبات Supabase و API و Auth لضمان المزامنة الحية وعدم تخزين بيانات حساسة مؤقتاً
// • يعتمد استراتيجية Network-First لملفات الواجهة حتى تصل تحديثاتك للعملاء فوراً
const BASMA_CACHE_NAME = "basma-hr-shell-v106e";
const CORE_SHELL_ASSETS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./offline.html",
    "./favicon.ico",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./css/01-base-themes.css?v=106e",
    "./css/02-platform-ui.css?v=106e",
    "./css/03-executive-saas-qr.css?v=106e",
    "./css/04-reports-talent-custody.css?v=106e",
    "./css/05-v90-executive-hub.css?v=106e",
    "./css/06-v97-mobile-app.css?v=106e"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(BASMA_CACHE_NAME)
            .then((cache) => Promise.allSettled(CORE_SHELL_ASSETS.map((url) => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((k) => k !== BASMA_CACHE_NAME).map((k) => caches.delete(k))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET") return;

    const url = new URL(req.url);

    // 1) استثناء كامل لطلبات Supabase والـ API والروابط غير HTTP لمنع أي تعارض مع المزامنة وكلمات المرور
    if (!url.protocol.startsWith("http")) return;
    if (
        url.hostname.includes("supabase.co") ||
        url.pathname.includes("/rest/v1/") ||
        url.pathname.includes("/auth/v1/") ||
        url.pathname.includes("/storage/v1/") ||
        url.pathname.endsWith("sync.php")
    ) {
        return;
    }

    // 2) طلبات التنقل (HTML): الشبكة أولاً، ثم الكاش، ثم صفحة عدم الاتصال
    if (req.mode === "navigate") {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok && url.origin === self.location.origin) {
                        const copy = res.clone();
                        caches.open(BASMA_CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(async () => {
                    const cached = await caches.match(req);
                    if (cached) return cached;
                    const cachedIdx = await caches.match("./index.html");
                    if (cachedIdx) return cachedIdx;
                    return caches.match("./offline.html");
                })
        );
        return;
    }

    // 3) ملفات المنصة المحلية (CSS / JS / Icons): الشبكة أولاً لضمان وصول التحديثات فوراً مع دعم الكاش
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(req)
                .then((res) => {
                    if (res && res.ok) {
                        const copy = res.clone();
                        caches.open(BASMA_CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
                    }
                    return res;
                })
                .catch(() => caches.match(req))
        );
    }
});
