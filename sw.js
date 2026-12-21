// منصة بصمة HR — Service Worker الرسمي لتطبيق الأندرويد و PWA (v111 Full Offline Shell)
// • يتجاوز تماماً جميع طلبات Supabase و API و Auth لضمان المزامنة الحية وعدم تخزين بيانات حساسة مؤقتاً
// • يخزّن مسبقاً كامل واجهة التشغيل (HTML + CSS + جميع ملفات JS + الأيقونات) لضمان الإقلاع أوفلاين من أول تثبيت
const BASMA_CACHE_NAME = "basma-hr-shell-v1162";
const CORE_SHELL_ASSETS = [
    "./",
    "./index.html",
    "./services.html",
    "./pricing.html",
    "./register.html",
    "./login.html",
    "./app.html",
    "./demo.html",
    "./manifest.json",
    "./offline.html",
    "./favicon.ico",
    "./icons/icon-192.png",
    "./icons/icon-512.png",
    "./css/portal-crystal.css?v=1161",
    "./js/portal-shared.js?v=1161",
    "./css/01-base-themes.css?v=1161",
    "./css/02-platform-ui.css?v=1161",
    "./css/03-executive-saas-qr.css?v=1161",
    "./css/04-reports-talent-custody.css?v=1161",
    "./css/05-v90-executive-hub.css?v=1161",
    "./css/06-v97-mobile-app.css?v=1161",
    "./js/01-core-base.js?v=1161",
    "./js/02-media-payroll-forms.js?v=1161",
    "./js/03-visuals-audit-zk.js?v=1161",
    "./js/04-supabase-sync-dossier.js?v=1161",
    "./js/05-ui-executive-legal.js?v=1161",
    "./js/06-dossier-insurance-auth.js?v=1161",
    "./js/07-saas-qr-reports.js?v=1161",
    "./js/08-finance-stats-talent.js?v=1161",
    "./js/09-v89-custody-deptpass.js?v=1161",
    "./js/09b-v90-dashboard-radars-admin.js?v=1161",
    "./js/09c-v92-smart-robot.js?v=1161",
    "./js/09d-v93-sync-security-vault.js?v=1161",
    "./js/09e-v95-safe-sync-ui-backup.js?v=1161",
    "./js/09f-v97-mobile-app-experience.js?v=1161",
    "./js/09g-v98-promo-cms-admin.js?v=1161",
    "./js/09h-v100-edit-id-sync-shield.js?v=1161",
    "./js/09i-v104-super-admin-facilities-passwords.js?v=1161",
    "./js/09j-v106-links-router-public-portals.js?v=1161",
    "./js/09j2-v109-trial-guard.js?v=1161",
    "./js/09k-v116-owner-command-studio.js?v=1162",
    "./js/10-app-boot.js?v=1161"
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
                    if (url.pathname.endsWith("app.html")) {
                        const cachedApp = await caches.match("./app.html");
                        if (cachedApp) return cachedApp;
                    }
                    const cachedIdx = await caches.match("./index.html");
                    if (cachedIdx) return cachedIdx;
                    return caches.match("./offline.html");
                })
        );
        return;
    }

    // 3) ملفات المنصة المحلية (CSS / JS / Icons): الشبكة أولاً مع fallback فوري من الكاش عند انقطاع الإنترنت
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
