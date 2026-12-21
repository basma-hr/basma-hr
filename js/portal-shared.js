// منصة بصمة HR (v112) — المحرك المشترك للبوابة الكريستالية متعددة الصفحات
(function initBasmaCrystalPortalShared() {
    "use strict";

    const SUPABASE_URL = "https://xzddmkthttuyumdwggjg.supabase.co";
    const SUPABASE_KEY = "sb_publishable_6xn9h42Dirm_2GhY6PhXVA_ksQ2i45U";
    const STATE_ID = "main";
    const LOCAL_MIRROR_KEY = "basma_v98_promo_config_mirror";
    const USER_THEME_KEY = "basma_promo_user_theme";
    const V75_SESSION_KEY = "basma_sb_auth_session_v75";
    const V75_LAST_EMAIL_KEY = "basma_last_email_v75";
    const THEMES = ["mist-sky", "midnight-azure", "deep-sapphire"];
    const THEME_ICONS = { "mist-sky": "☀️", "midnight-azure": "🌙", "deep-sapphire": "💎" };

    const DEFAULT_CFG = {
        theme: "mist-sky",
        brandName: "منصة بصمة للموارد البشرية",
        brandSub: "BASMA HR • WORKFORCE OS",
        founderLine: "منظومة سحابية وسطح مكتب لإدارة الموارد البشرية والرواتب",
        whatsappPhone: "963997811005",
        displayPhone: "0997811005",
        infoEmail: "info@basma-hr.com",
        supportEmail: "support@basma-hr.com",
        founderEmail: "alaa@basma-hr.com",
        demoUrl: "demo.html",
        loginUrl: "login.html",
        apkUrl: "",
        winExeUrl: "",
        facebookUrl: "",
        instagramUrl: "",
        youtubeUrl: "",
        telegramUrl: "",
        linkedinUrl: "",
        announcement: { enabled: true, code: "BASMA20" },
        video: {
            enabled: true,
            url: "promo-video.mp4",
            posterUrl: "icons/screenshot-wide.png",
            title: "جولة سريعة داخل منصة بصمة HR",
            subtitle: "السحب المباشر من ZKTeco، الرواتب 208س، الإضبارة القانونية A4، والعمل أوفلاين."
        },
        pricing: {
            showPrices: true,
            currency: "$",
            yearlyDiscountPct: 20,
            coupons: [
                { code: "BASMA20", percent: 20, label: "خصم الإطلاق 20%" },
                { code: "VIP30", percent: 30, label: "خصم خاص 30%" }
            ],
            plans: [
                {
                    id: "starter", name: "الباقة الأساسية", sub: "للمنشآت الناشئة والعيادات والمكاتب",
                    monthlyPrice: 19, yearlyPrice: 182, empLimit: "حتى 25 موظفاً", badge: "", popular: false,
                    ctaText: "اطلب الباقة الأساسية",
                    features: ["السجل الشامل وبطاقة الموظف الذكية", "مسيّر الرواتب والساعات (208 س) والسُلف", "دوام بطاقات QR عبر كاميرا الهاتف", "تطبيق الأندرويد + نسخة الويب", "نسخ احتياطي فوري JSON و Excel"]
                },
                {
                    id: "pro", name: "الباقة الاحترافية", sub: "الأمثل للمطاعم والشركات المتنامية",
                    monthlyPrice: 39, yearlyPrice: 374, empLimit: "حتى 100 موظف", badge: "⭐ الأكثر طلباً", popular: true,
                    ctaText: "اطلب الباقة الاحترافية",
                    features: ["جميع ميزات الباقة الأساسية بالكامل", "سحب مباشر من أجهزة ZKTeco بالشبكة", "بوابات معزولة لرؤساء الأقسام وESS", "الإضبارة القانونية، العقود A4، والعُهد", "برنامج Windows أوفلاين + قسائم واتساب", "تهيئة كاملة وتدريب مباشر للفريق"]
                },
                {
                    id: "enterprise", name: "باقة المؤسسات والفروع", sub: "للمعامل الكبرى والمنشآت متعددة الفروع",
                    monthlyPrice: 79, yearlyPrice: 758, empLimit: "موظفون وفروع غير محدودة", badge: "👑 تحكم مؤسسي", popular: false,
                    ctaText: "اطلب عرض المؤسسات",
                    features: ["إدارة عدة منشآت وفروع من لوحة واحدة", "عدد غير محدود من الموظفين والأقسام", "تخصيص كامل للهوية ومسميات الحقول", "تعدد العملات والتحليل الإحصائي والمالي", "أولوية الدعم الفني والمتابعة المباشرة"]
                }
            ]
        }
    };

    const FP_LOGO_SVG = `<svg viewBox="0 0 56 72" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="ovalFpSilverGradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fbbf24"/><stop offset="50%" stop-color="#ffffff"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs>
        <path class="oval-fp-base" d="M10 34 C10 17, 46 17, 46 34 C46 47, 42 57, 36 64"/>
        <path class="oval-fp-base" d="M15 35 C15 22, 41 22, 41 35 C41 46, 37.5 55, 31 63"/>
        <path class="oval-fp-base" d="M20 36 C20 27, 36 27, 36 36 C36 45, 33 53, 26 61"/>
        <path class="oval-fp-base" d="M25 37 C25 32, 31 32, 31 37 C31 44, 29 50, 24 56"/>
        <path class="oval-fp-glow" d="M10 34 C10 17, 46 17, 46 34 C46 47, 42 57, 36 64"/>
        <path class="oval-fp-glow d1" d="M15 35 C15 22, 41 22, 41 35 C41 46, 37.5 55, 31 63"/>
        <path class="oval-fp-glow d2" d="M20 36 C20 27, 36 27, 36 36 C36 45, 33 53, 26 61"/>
        <path class="oval-fp-glow d3" d="M25 37 C25 32, 31 32, 31 37 C31 44, 29 50, 24 56"/>
    </svg>`;

    const FP_MASCOT_SVG = `<svg viewBox="0 0 100 116" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
        <defs>
            <radialGradient id="mBodyG" cx="35%" cy="25%" r="72%"><stop offset="0%" stop-color="#17457a"/><stop offset="55%" stop-color="#0a2042"/><stop offset="100%" stop-color="#040d1d"/></radialGradient>
            <linearGradient id="mGoldG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
            <linearGradient id="mRidgeG" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fde68a"/><stop offset="50%" stop-color="#ffffff"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient>
        </defs>
        <path class="m-sparkle" d="M12 18 L14 13 L16 18 L21 20 L16 22 L14 27 L12 22 L7 20 Z" fill="#fbbf24"/>
        <path class="m-sparkle" style="animation-delay:0.8s;" d="M86 14 L87.5 10 L89 14 L93 15.5 L89 17 L87.5 21 L86 17 L82 15.5 Z" fill="#38bdf8"/>
        <path d="M40 86 Q38 97 35 103" stroke="#38bdf8" stroke-width="5.2" stroke-linecap="round"/>
        <ellipse cx="32" cy="105" rx="7.5" ry="4.5" fill="url(#mGoldG)" stroke="#061326" stroke-width="1.4"/>
        <path d="M60 86 Q62 97 65 103" stroke="#38bdf8" stroke-width="5.2" stroke-linecap="round"/>
        <ellipse cx="68" cy="105" rx="7.5" ry="4.5" fill="url(#mGoldG)" stroke="#061326" stroke-width="1.4"/>
        <path d="M24 56 Q13 62 12 71" stroke="#38bdf8" stroke-width="5.2" stroke-linecap="round"/>
        <circle cx="12" cy="72" r="5" fill="url(#mGoldG)" stroke="#061326" stroke-width="1.4"/>
        <g class="m-arm-right">
            <path d="M76 54 Q88 46 90 34" stroke="#38bdf8" stroke-width="5.2" stroke-linecap="round"/>
            <circle cx="90" cy="33" r="5.3" fill="url(#mGoldG)" stroke="#061326" stroke-width="1.4"/>
        </g>
        <ellipse cx="50" cy="50" rx="29" ry="37" fill="url(#mBodyG)" stroke="url(#mGoldG)" stroke-width="3.2"/>
        <path class="oval-fp-glow" d="M28 48 C28 24, 72 24, 72 48 C72 64, 67 74, 59 81" stroke="url(#mRidgeG)" stroke-width="2.3"/>
        <path class="oval-fp-glow d1" d="M34 49 C34 31, 66 31, 66 49 C66 63, 62 72, 54 79" stroke="url(#mRidgeG)" stroke-width="2.3"/>
        <path class="oval-fp-glow d2" d="M40 50 C40 38, 60 38, 60 50 C60 61, 56 69, 49 75" stroke="url(#mRidgeG)" stroke-width="2.3"/>
        <rect x="30" y="37" width="40" height="20" rx="10" fill="#040d1d" fill-opacity="0.82" stroke="#38bdf8" stroke-width="1.2"/>
        <g class="m-eyes">
            <ellipse cx="41" cy="46.5" rx="5.2" ry="6" fill="#7dd3fc"/><circle cx="42.2" cy="47" r="2.6" fill="#040d1d"/><circle cx="39.5" cy="44" r="1.7" fill="#ffffff"/>
            <ellipse cx="59" cy="46.5" rx="5.2" ry="6" fill="#7dd3fc"/><circle cx="57.8" cy="47" r="2.6" fill="#040d1d"/><circle cx="56.5" cy="44" r="1.7" fill="#ffffff"/>
        </g>
        <path d="M43 62 Q50 67.5 57 62" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    </svg>`;

    function deepMerge(target, source) {
        if (!source || typeof source !== "object") return target;
        const out = Array.isArray(target) ? target.slice() : { ...target };
        for (const key of Object.keys(source)) {
            const sv = source[key];
            if (sv === undefined || sv === null) continue;
            if (Array.isArray(sv)) out[key] = sv.slice();
            else if (typeof sv === "object" && typeof out[key] === "object" && !Array.isArray(out[key])) out[key] = deepMerge(out[key], sv);
            else out[key] = sv;
        }
        return out;
    }

    function esc(s) {
        return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
    }

    let cfg = JSON.parse(JSON.stringify(DEFAULT_CFG));
    const listeners = [];

    function buildWaLink(msg) {
        const clean = String(cfg.whatsappPhone || "963997811005").replace(/[^\d]/g, "");
        return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
    }

    function setTheme(name, save = false) {
        const valid = THEMES.includes(name) ? name : "mist-sky";
        document.documentElement.setAttribute("data-theme", valid);
        const btn = document.getElementById("portalThemeCycleBtn");
        if (btn) btn.textContent = THEME_ICONS[valid] || "☀️";
        if (save) {
            try { localStorage.setItem(USER_THEME_KEY, valid); } catch (e) {}
        }
    }

    window.cycleBasmaPortalTheme = function() {
        const cur = document.documentElement.getAttribute("data-theme") || "mist-sky";
        const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
        setTheme(next, true);
    };

    function parseVideoEmbed(rawUrl) {
        const u = String(rawUrl || "").trim();
        if (!u) return { type: "none", src: "" };
        const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
        if (yt) return { type: "iframe", src: `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1&playsinline=1` };
        const vim = u.match(/vimeo\.com\/(\d+)/);
        if (vim) return { type: "iframe", src: `https://player.vimeo.com/video/${vim[1]}` };
        const gd = u.match(/drive\.google\.com\/file\/d\/([^/]+)/);
        if (gd) return { type: "iframe", src: `https://drive.google.com/file/d/${gd[1]}/preview` };
        return { type: "mp4", src: u };
    }

    function persistAuthSessionForApp(json, rememberMe = true) {
        if (!json || !json.access_token) return false;
        const payload = JSON.stringify({
            access_token: json.access_token,
            refresh_token: json.refresh_token || "",
            expires_at: json.expires_at || (Math.floor(Date.now() / 1000) + (Number(json.expires_in) || 3600)),
            user: json.user ? { id: json.user.id, email: json.user.email } : null,
            remember: Boolean(rememberMe)
        });
        try {
            localStorage.removeItem(V75_SESSION_KEY);
            sessionStorage.removeItem(V75_SESSION_KEY);
            if (rememberMe) localStorage.setItem(V75_SESSION_KEY, payload);
            else sessionStorage.setItem(V75_SESSION_KEY, payload);
            if (json.user?.email) localStorage.setItem(V75_LAST_EMAIL_KEY, json.user.email);
            return true;
        } catch (e) { return false; }
    }

    function getActiveSession() {
        try {
            const raw = sessionStorage.getItem(V75_SESSION_KEY) || localStorage.getItem(V75_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return (parsed && parsed.access_token) ? parsed : null;
        } catch (e) { return null; }
    }

    function injectCrystalShell() {
        const page = document.body.getAttribute("data-page") || "home";

        // 1) Animated Crystal Background + Cursor Glint
        if (!document.querySelector(".win11-bloom-stage")) {
            document.body.insertAdjacentHTML("afterbegin", `
                <div class="crystal-grid-overlay" aria-hidden="true"></div>
                <div class="win11-bloom-stage" aria-hidden="true">
                    <div class="crystal-aurora a1"></div>
                    <div class="crystal-aurora a2"></div>
                    <div class="crystal-light-beam"></div>
                    <svg class="win11-bloom-svg" viewBox="0 0 1200 720" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <radialGradient id="w11Petal1" cx="35%" cy="30%" r="70%">
                                <stop offset="0%" stop-color="#60cdff" stop-opacity="0.58"/>
                                <stop offset="52%" stop-color="#0078d4" stop-opacity="0.34"/>
                                <stop offset="100%" stop-color="#003b73" stop-opacity="0.04"/>
                            </radialGradient>
                            <radialGradient id="w11Petal2" cx="65%" cy="40%" r="68%">
                                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.65"/>
                                <stop offset="48%" stop-color="#38bdf8" stop-opacity="0.32"/>
                                <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0.05"/>
                            </radialGradient>
                            <radialGradient id="w11Petal3" cx="50%" cy="62%" r="65%">
                                <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.52"/>
                                <stop offset="55%" stop-color="#0067c0" stop-opacity="0.28"/>
                                <stop offset="100%" stop-color="#06162e" stop-opacity="0.02"/>
                            </radialGradient>
                            <linearGradient id="w11Rim" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72"/>
                                <stop offset="50%" stop-color="#60cdff" stop-opacity="0.38"/>
                                <stop offset="100%" stop-color="#fbbf24" stop-opacity="0.22"/>
                            </linearGradient>
                        </defs>
                        <!-- Iconic Windows 11 Sculpted Bloom Folded Silk Petals -->
                        <path d="M210 470 C180 260, 420 90, 670 150 C880 200, 990 360, 890 520 C790 675, 490 660, 320 575 C255 542, 222 515, 210 470 Z" fill="url(#w11Petal1)" stroke="url(#w11Rim)" stroke-width="1.2"/>
                        <path d="M350 495 C300 320, 470 155, 705 205 C910 248, 1020 410, 870 545 C740 662, 520 620, 395 545 C370 530, 358 515, 350 495 Z" fill="url(#w11Petal2)" stroke="url(#w11Rim)" stroke-width="1.2"/>
                        <path d="M460 530 C410 390, 540 245, 735 280 C905 310, 955 460, 820 565 C705 654, 525 615, 460 530 Z" fill="url(#w11Petal3)" stroke="url(#w11Rim)" stroke-width="1.1"/>
                        <path d="M265 405 C385 265, 625 220, 825 315 C925 362, 965 440, 885 505 C785 415, 585 370, 385 435 C330 452, 290 432, 265 405 Z" fill="#ffffff" fill-opacity="0.16"/>
                    </svg>
                </div>
                <div class="crystal-cursor-glow" id="crystalCursorGlow" aria-hidden="true"></div>
            `);
        }

        // 2) Clean Minimal Header (Only 5 main options, each opens its own page)
        const hdrHost = document.getElementById("portalHeaderHost");
        if (hdrHost) {
            const act = (k) => page === k ? "is-active" : "";
            hdrHost.innerHTML = `
                <header class="portal-header">
                    <div class="container header-bar">
                        <a href="./index.html" class="brand-link">
                            <div class="brand-fp-pill" aria-hidden="true">${FP_LOGO_SVG}</div>
                            <div>
                                <span id="hdrBrandName" class="brand-title">${esc(cfg.brandName)}</span>
                                <span id="hdrBrandSub" class="brand-sub">${esc(cfg.brandSub)}</span>
                            </div>
                        </a>

                        <nav class="main-nav" aria-label="التنقل الرئيسي">
                            <a href="./index.html" class="${act("home")}">الرئيسية</a>
                            <a href="./services.html" class="${act("services")}">الخدمات</a>
                            <a href="./pricing.html" class="${act("pricing")}">الأسعار</a>
                            <a href="./register.html" class="${act("register")}">التجربة المجانية</a>
                        </nav>

                        <div class="header-actions">
                            <button type="button" id="portalThemeCycleBtn" class="theme-cycle-btn" onclick="cycleBasmaPortalTheme()" title="تبديل المظهر الكريستالي">☀️</button>
                            <a href="./login.html" class="btn-crystal ${page === "login" ? "btn-gold" : "btn-sky"} sm hide-mob"><span>دخول المشتركين</span></a>
                            <button type="button" class="mob-burger" aria-label="القائمة" onclick="document.getElementById('portalMobDrawer').classList.toggle('open')">☰</button>
                        </div>
                    </div>
                    <div id="portalMobDrawer" class="mob-drawer">
                        <a href="./index.html" class="${act("home")}">الرئيسية</a>
                        <a href="./services.html" class="${act("services")}">الخدمات</a>
                        <a href="./pricing.html" class="${act("pricing")}">الأسعار والباقات</a>
                        <a href="./register.html" class="${act("register")}">التسجيل المجاني (15 يوماً)</a>
                        <a href="./login.html" class="${act("login")}">دخول المشتركين</a>
                        <a href="./demo.html">جرّب الديمو الفوري بدون تسجيل</a>
                    </div>
                </header>
            `;
        }

        // 3) Clean Unified Footer with Social Links & Official Emails
        const ftrHost = document.getElementById("portalFooterHost");
        if (ftrHost) {
            ftrHost.innerHTML = `
                <footer class="portal-footer">
                    <div class="container">
                        <div class="footer-row">
                            <div>
                                <div id="ftrBrandName" class="gold-shimmer-ink" style="font-size:20px;font-weight:900;">${esc(cfg.brandName)}</div>
                                <div id="ftrFounderLine" style="font-size:13.5px;color:#cbd5e1;margin-top:3px;">${esc(cfg.founderLine)}</div>
                            </div>
                            <div class="footer-socials">
                                <a id="ftrSocWa" href="#" target="_blank" rel="noopener noreferrer" class="soc-btn soc-wa"><span>واتساب</span></a>
                                <a id="ftrSocFb" href="#" target="_blank" rel="noopener noreferrer" class="soc-btn soc-fb"><span>فيسبوك</span></a>
                                <a id="ftrSocIg" href="#" target="_blank" rel="noopener noreferrer" class="soc-btn soc-ig"><span>إنستغرام</span></a>
                                <a id="ftrSocYt" href="#" target="_blank" rel="noopener noreferrer" class="soc-btn soc-yt"><span>يوتيوب</span></a>
                                <a id="ftrSocTg" href="#" target="_blank" rel="noopener noreferrer" class="soc-btn soc-tg"><span>تيليغرام</span></a>
                                <a id="ftrSocLi" href="#" target="_blank" rel="noopener noreferrer" class="soc-btn soc-li"><span>لينكدإن</span></a>
                            </div>
                        </div>
                        <div class="footer-bottom">
                            <span id="ftrCopy">© ${new Date().getFullYear()} ${esc(cfg.brandName)} — جميع الحقوق محفوظة.</span>
                            <div class="footer-emails num-mono" dir="ltr">
                                <a id="ftrEmailInfo" href="mailto:info@basma-hr.com">info@basma-hr.com</a>
                                <span style="opacity:0.4;">•</span>
                                <a id="ftrEmailSup" href="mailto:support@basma-hr.com">support@basma-hr.com</a>
                                <span style="opacity:0.4;">•</span>
                                <a id="ftrEmailAlaa" href="mailto:alaa@basma-hr.com">alaa@basma-hr.com</a>
                                <span style="opacity:0.4;">•</span>
                                <span id="ftrPhone">${esc(cfg.displayPhone)}</span>
                            </div>
                        </div>
                    </div>
                </footer>
            `;
        }

        // 4) 3D Animated Fingerprint Mascot Smart Assistant
        if (!document.getElementById("basmaFpMascotBot")) {
            document.body.insertAdjacentHTML("beforeend", `
                <div id="basmaFpMascotBot" onclick="toggleBasmaFpAssistant()" title="مساعد بصمة الذكي — اضغط للتحدث">
                    <div class="fp-mascot-bubble" id="fpMascotSpeech">أهلاً! أنا «بصمة» مساعدك الذكي 👆✨</div>
                    <div class="fp-mascot-figure">
                        <span class="fp-mascot-tag">AI</span>
                        ${FP_MASCOT_SVG}
                    </div>
                </div>
                <div id="basmaFpAssistantPanel" dir="rtl" role="dialog" aria-label="مساعد بصمة الذكي">
                    <div class="fp-chat-hdr">
                        <div style="display:flex;align-items:center;gap:10px;">
                            <div style="width:40px;height:46px;flex-shrink:0;">${FP_MASCOT_SVG}</div>
                            <div>
                                <div style="font-size:15px;font-weight:900;color:#fde68a;">مساعد بصمة الذكي</div>
                                <div style="font-size:11.5px;color:#bae6fd;font-weight:600;">مرشدك السريع للتجربة المجانية والخدمات</div>
                            </div>
                        </div>
                        <button type="button" onclick="toggleBasmaFpAssistant(false)" style="border:0;background:rgba(255,255,255,0.14);color:#fff;width:30px;height:30px;border-radius:999px;font-weight:900;cursor:pointer;">✕</button>
                    </div>
                    <div id="fpChatMsgs" class="fp-chat-msgs"></div>
                    <div class="fp-quick-chips">
                        <button type="button" class="fp-qchip" onclick="askBasmaFpBot('التجربة المجانية 15 يوم')">🎁 التسجيل المجاني</button>
                        <button type="button" class="fp-qchip" onclick="askBasmaFpBot('الخدمات وتحميل Windows والأندرويد')">💻 التطبيقات والخدمات</button>
                        <button type="button" class="fp-qchip" onclick="askBasmaFpBot('الأسعار والباقات')">💎 الأسعار</button>
                        <button type="button" class="fp-qchip" onclick="askBasmaFpBot('الدخول لحسابي')">🔐 دخول المشتركين</button>
                    </div>
                    <form class="fp-chat-form" onsubmit="handleFpBotInput(event)">
                        <input type="text" id="fpChatInput" placeholder="اكتب سؤالك هنا..." autocomplete="off">
                        <button type="submit" class="btn-crystal btn-sky sm"><span>إرسال</span></button>
                    </form>
                </div>
            `);
        }

        // تسجيل Service Worker تلقائياً على الويب لتمكين تثبيت تطبيق الأندرويد PWA من الواجهة الرئيسية أيضاً
        if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
            window.addEventListener("load", () => {
                navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
            });
        }
        window._basmaDeferredPwaPrompt = null;
        window.addEventListener("beforeinstallprompt", (ev) => {
            ev.preventDefault();
            window._basmaDeferredPwaPrompt = ev;
        });
        window.installBasmaPortalPWA = async function() {
            if (window._basmaDeferredPwaPrompt) {
                window._basmaDeferredPwaPrompt.prompt();
                try { await window._basmaDeferredPwaPrompt.userChoice; } catch (e) {}
                window._basmaDeferredPwaPrompt = null;
                return true;
            }
            return false;
        };

        // تفعيل وميض Windows 11 Reveal Highlight على أجهزة الفأرة الدقيقة فقط (حفاظاً على بطارية وأداء الهاتف 60fps)
        const hasFinePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
        let revealRaf = 0;
        let lastX = 0, lastY = 0;
        if (hasFinePointer) document.addEventListener("pointermove", (e) => {
            lastX = e.clientX;
            lastY = e.clientY;
            if (revealRaf) return;
            revealRaf = requestAnimationFrame(() => {
                revealRaf = 0;
                const g = document.getElementById("crystalCursorGlow");
                if (g) {
                    g.style.setProperty("--cx", lastX + "px");
                    g.style.setProperty("--cy", lastY + "px");
                }
                // Windows 11 Fluent Reveal Highlight: local cursor coordinates on cards, buttons & hero
                const targets = document.querySelectorAll(".crystal-card, .btn-crystal, .crystal-hero");
                for (let i = 0; i < targets.length; i++) {
                    const el = targets[i];
                    const r = el.getBoundingClientRect();
                    if (lastX >= r.left - 180 && lastX <= r.right + 180 && lastY >= r.top - 180 && lastY <= r.bottom + 180) {
                        el.style.setProperty("--rx", (lastX - r.left) + "px");
                        el.style.setProperty("--ry", (lastY - r.top) + "px");
                    }
                }
            });
        }, { passive: true });
    }


    // ==================== v116: محرك تطبيق جميع تعديلات لوحة المالك الشاملة لحظياً على صفحات الموقع ====================
    function applyFullOwnerCmsV116() {
        const root = document.documentElement;
        // 1) الألوان والخط ومقياس الخط والتأثيرات
        if (cfg.accentColor && /^#[0-9a-fA-F]{3,8}$/.test(cfg.accentColor)) {
            root.style.setProperty("--win-accent", cfg.accentColor);
            root.style.setProperty("--win-accent-light", cfg.accentColor);
        }
        if (cfg.goldColor && /^#[0-9a-fA-F]{3,8}$/.test(cfg.goldColor)) {
            root.style.setProperty("--win-gold", cfg.goldColor);
        }
        if (cfg.fontFamily && cfg.fontFamily !== "Tajawal") {
            const safeFam = String(cfg.fontFamily).replace(/[^a-zA-Z0-9\s-]/g, "");
            if (safeFam) {
                if (!document.getElementById("v116DynFont_" + safeFam.replace(/\s+/g, "_"))) {
                    const lnk = document.createElement("link");
                    lnk.id = "v116DynFont_" + safeFam.replace(/\s+/g, "_");
                    lnk.rel = "stylesheet";
                    lnk.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(safeFam)}:wght@400;500;700;800&display=swap`;
                    document.head.appendChild(lnk);
                }
                root.style.setProperty("--font-ar", `'${safeFam}', 'Tajawal', sans-serif`);
            }
        }
        if (cfg.fontScale && Number(cfg.fontScale) !== 100) {
            const sc = Math.max(85, Math.min(120, Number(cfg.fontScale) || 100));
            document.body.style.fontSize = (15 * (sc / 100)).toFixed(2) + "px";
        }
        const ef = cfg.effects || {};
        const bloomEl = document.querySelector(".win11-bloom-stage");
        if (bloomEl) bloomEl.style.display = ef.bloomBg === false ? "none" : "";
        const glowEl = document.getElementById("crystalCursorGlow");
        if (glowEl) glowEl.style.display = ef.revealGlow === false ? "none" : "";
        if (ef.goldShimmer === false) {
            document.querySelectorAll(".gold-shimmer-ink").forEach(el => el.style.animation = "none");
        }
        const mascotWrap = document.getElementById("basmaFpMascotBot");
        if (mascotWrap) mascotWrap.style.display = ef.mascotEnabled === false ? "none" : "";

        // 2) شريط الصيانة الطارئ + الشريط الإعلاني العلوي
        document.getElementById("v116TopAnnBar")?.remove();
        const mnt = cfg.maintenance || {};
        const ann = cfg.announcement || {};
        const hdrEl = document.querySelector(".portal-header");
        if (hdrEl) {
            if (mnt.enabled && mnt.text) {
                hdrEl.insertAdjacentHTML("beforebegin", `<div id="v116TopAnnBar" style="background:linear-gradient(90deg,#9f1239,#be123c);color:#fff;text-align:center;padding:8px 16px;font-size:13px;font-weight:800;position:relative;z-index:60;">${esc(mnt.text)}</div>`);
            } else if (ann.enabled && ann.text) {
                const href = esc(ann.linkUrl || (ann.code ? `./pricing.html?code=${encodeURIComponent(ann.code)}` : "./pricing.html"));
                hdrEl.insertAdjacentHTML("beforebegin", `<div id="v116TopAnnBar" style="background:linear-gradient(90deg,#061326,#0067c0,#061326);color:#fef08a;text-align:center;padding:8px 16px;font-size:13px;font-weight:800;border-bottom:1.5px solid #fbbf24;position:relative;z-index:60;"><a href="${href}" style="color:inherit;text-decoration:none;">${esc(ann.text)} ${ann.code ? `<span class="num-mono" style="background:#fbbf24;color:#061326;padding:2px 9px;border-radius:999px;margin-right:6px;">${esc(ann.code)}</span>` : ""}</a></div>`);
            }
        }

        // 3) شريط التنقّل العلوي (مسميات وإظهار/إخفاء)
        const nv = cfg.nav || {};
        const setNav = (sel, txt, vis) => {
            document.querySelectorAll(sel).forEach(el => {
                if (txt) {
                    const sp = el.querySelector("span");
                    if (sp) sp.textContent = txt; else el.textContent = txt;
                }
                if (vis === false) el.style.display = "none";
                else if (vis === true) el.style.display = "";
            });
        };
        setNav('.main-nav a[href="./index.html"], .mob-drawer a[href="./index.html"]', nv.home, true);
        setNav('.main-nav a[href="./services.html"], .mob-drawer a[href="./services.html"]', nv.services, nv.showServices);
        setNav('.main-nav a[href="./pricing.html"], .mob-drawer a[href="./pricing.html"]', nv.pricing, nv.showPricing);
        setNav('.main-nav a[href="./register.html"], .mob-drawer a[href="./register.html"]', nv.register, nv.showRegister);
        setNav('.header-actions a[href="./login.html"], .mob-drawer a[href="./login.html"]', nv.login, nv.showLogin);

        // 4) حقوق الفوتر المخصّصة
        if (cfg.copyrightText) {
            const cEl = document.getElementById("ftrCopy");
            if (cEl) cEl.textContent = cfg.copyrightText;
        }

        // 5) المساعد الذكي «بصمة»
        const ms = cfg.mascot || {};
        if (ms.name) {
            const hTit = document.querySelector("#basmaFpAssistantPanel .fp-chat-hdr div div:first-child");
            if (hTit) hTit.textContent = ms.name;
        }
        if (ms.sub) {
            const hSub = document.querySelector("#basmaFpAssistantPanel .fp-chat-hdr div div:last-child");
            if (hSub) hSub.textContent = ms.sub;
        }
        if (Array.isArray(ms.bubbles) && ms.bubbles.length) {
            BUBBLES.length = 0;
            ms.bubbles.forEach(b => BUBBLES.push(b));
            const sp = document.getElementById("fpMascotSpeech");
            if (sp) sp.textContent = BUBBLES[0];
        }

        // 6) CSS مخصّص من لوحة المالك
        let styleTag = document.getElementById("portalCustomCssTagV116");
        if (cfg.customCss && String(cfg.customCss).trim()) {
            if (!styleTag) {
                styleTag = document.createElement("style");
                styleTag.id = "portalCustomCssTagV116";
                document.head.appendChild(styleTag);
            }
            styleTag.textContent = String(cfg.customCss);
        } else if (styleTag) {
            styleTag.remove();
        }

        // 7) تطبيق محتوى الصفحة الرئيسية (index.html)
        const page = document.body.getAttribute("data-page");
        if (page === "home" && cfg.home) {
            const h = cfg.home;
            const st = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
            st("home_pillAr", h.pillAr);
            st("home_pillEn", h.pillEn);
            st("home_kickerAr", h.kickerAr);
            st("home_titleMain", h.titleMain);
            st("home_subEn", h.subEn);
            st("home_leadAr", h.leadAr);
            const b1 = document.getElementById("home_btn1");
            if (b1 && h.primaryBtnText) { b1.innerHTML = `<span>${esc(h.primaryBtnText)}</span>`; if (h.primaryBtnUrl) b1.href = h.primaryBtnUrl; }
            const b2 = document.getElementById("home_btn2");
            if (b2 && h.secondaryBtnText) { b2.innerHTML = `<span>${esc(h.secondaryBtnText)}</span>`; if (h.secondaryBtnUrl) b2.href = h.secondaryBtnUrl; }
            const metaEl = document.getElementById("home_metaStrip");
            if (metaEl && Array.isArray(h.metaBullets) && h.metaBullets.length) {
                metaEl.innerHTML = h.metaBullets.map(b => `<span><i class="hero-meta-dot"></i> ${esc(b)}</span>`).join("");
            }
            st("home_fpSuiteEn", h.fpSuiteEn);
            st("home_fpTitleAr", h.fpTitleAr);
            st("home_fpPlatformsEn", h.fpPlatformsEn);
            const fv = document.getElementById("home_fpVidBtn");
            if (fv && h.fpVideoBtnText) fv.innerHTML = `<span>${esc(h.fpVideoBtnText)}</span>`;
            st("home_destEyebrow", h.destEyebrow);
            st("home_destTitle", h.destTitle);
            st("home_destSubEn", h.destSubEn);
            const gwGrid = document.getElementById("home_gatewaysGrid");
            if (gwGrid && Array.isArray(h.gateways) && h.gateways.length) {
                gwGrid.innerHTML = h.gateways.filter(g => g.enabled !== false).map(g => `
                    <a href="${esc(g.url || "./services.html")}" class="crystal-card is-interactive gateway-card" style="--gw-accent:${esc(g.accent || "#0067c0")};">
                        <div>
                            <div class="gw-top">
                                <div class="gw-icon">${esc(g.icon || "✨")}</div>
                                <span class="gw-en-code en-tag">${esc(g.tagEn || "")}</span>
                            </div>
                            <h3>${esc(g.title || "")}</h3>
                            <p>${esc(g.desc || "")}</p>
                        </div>
                        <div class="gw-arrow" style="color:${esc(g.accent || "var(--win-accent)")};"><span>${esc(g.linkText || "فتح")}</span><span>←</span></div>
                    </a>
                `).join("");
            }
        }

        // 8) تطبيق محتوى صفحة التسجيل (register.html) والدخول (login.html)
        if (page === "register" && cfg.registerPage) {
            const rg = cfg.registerPage;
            const st = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
            st("rg_eyebrow", rg.eyebrow);
            st("rg_asideTitle", rg.asideTitle);
            st("rg_asideDesc", rg.asideDesc);
            st("rg_formSubEn", rg.formSubEn);
            st("rg_formTitle", rg.formTitle);
            st("rg_formSub", rg.formSub);
            const sb = document.getElementById("su_btn");
            if (sb && rg.submitText) sb.innerHTML = `<span>${esc(rg.submitText)}</span>`;
            const pl = document.getElementById("rg_perksList");
            if (pl && Array.isArray(rg.perks) && rg.perks.length) {
                const icons = ["👥", "📅", "⚡", "🔒", "✨"];
                pl.innerHTML = rg.perks.map((p, i) => `<li><span>${icons[i % icons.length]}</span><span>${esc(p)}</span></li>`).join("");
            }
        }
        if (page === "login" && cfg.loginPage) {
            const lg = cfg.loginPage;
            const st = (id, v) => { const el = document.getElementById(id); if (el && v) el.textContent = v; };
            st("lg_eyebrow", lg.eyebrow);
            st("lg_asideTitle", lg.asideTitle);
            st("lg_asideDesc", lg.asideDesc);
            st("lg_formSubEn", lg.formSubEn);
            st("lg_formTitle", lg.formTitle);
            st("lg_formSub", lg.formSub);
            const sb = document.getElementById("lg_btn");
            if (sb && lg.submitText) sb.innerHTML = `<span>${esc(lg.submitText)}</span>`;
            const pl = document.getElementById("lg_perksList");
            if (pl && Array.isArray(lg.perks) && lg.perks.length) {
                const icons = ["🛡️", "☁️", "👥", "✨"];
                pl.innerHTML = lg.perks.map((p, i) => `<li><span>${icons[i % icons.length]}</span><span>${esc(p)}</span></li>`).join("");
            }
        }
    }

    function applySharedConfig() {
        let userTh = null;
        try { userTh = localStorage.getItem(USER_THEME_KEY); } catch (e) {}
        setTheme(userTh || cfg.theme || "mist-sky", false);

        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
        setTxt("hdrBrandName", cfg.brandName || "منصة بصمة للموارد البشرية");
        setTxt("hdrBrandSub", cfg.brandSub || "BASMA HR • WORKFORCE OS");
        setTxt("ftrBrandName", cfg.brandName || "منصة بصمة للموارد البشرية");
        setTxt("ftrFounderLine", cfg.founderLine || "");
        setTxt("ftrCopy", `© ${new Date().getFullYear()} ${cfg.brandName || "منصة بصمة للموارد البشرية"} — جميع الحقوق محفوظة.`);
        setTxt("ftrPhone", cfg.displayPhone || "0997811005");

        const bindMail = (id, em) => {
            const el = document.getElementById(id);
            if (!el || !em) return;
            el.textContent = em; el.href = "mailto:" + em;
        };
        bindMail("ftrEmailInfo", cfg.infoEmail || "info@basma-hr.com");
        bindMail("ftrEmailSup", cfg.supportEmail || "support@basma-hr.com");
        bindMail("ftrEmailAlaa", cfg.founderEmail || "alaa@basma-hr.com");

        const bindSoc = (id, rawUrl, label) => {
            const el = document.getElementById(id);
            if (!el) return;
            const clean = String(rawUrl || "").trim();
            el.href = clean || buildWaLink(`مرحباً، أود متابعة الحساب الرسمي لمنصة بصمة HR على (${label}).`);
        };
        const waEl = document.getElementById("ftrSocWa");
        if (waEl) waEl.href = buildWaLink("مرحباً، أود الاستفسار عن منصة بصمة HR.");
        bindSoc("ftrSocFb", cfg.facebookUrl, "فيسبوك");
        bindSoc("ftrSocIg", cfg.instagramUrl, "إنستغرام");
        bindSoc("ftrSocYt", cfg.youtubeUrl, "يوتيوب");
        bindSoc("ftrSocTg", cfg.telegramUrl, "تيليغرام");
        bindSoc("ftrSocLi", cfg.linkedinUrl, "لينكدإن");

        applyFullOwnerCmsV116();
        listeners.forEach(fn => { try { fn(cfg); } catch (e) {} });
    }

    // ==================== المساعد الذكي (بصمة) ====================
    const BUBBLES = [
        "أهلاً! أنا «بصمة» مساعدك الذكي 👆✨",
        "10 موظفين لمدة 15 يوماً مجاناً 🎁",
        "اضغط عليّ لأي سؤال سريع 💬"
    ];
    let bIdx = 0;
    let botBooted = false;
    setInterval(() => {
        const sp = document.getElementById("fpMascotSpeech");
        const p = document.getElementById("basmaFpAssistantPanel");
        if (!sp || (p && p.classList.contains("is-open"))) return;
        bIdx = (bIdx + 1) % BUBBLES.length;
        sp.textContent = BUBBLES[bIdx];
    }, 5500);

    function appendMsg(role, html) {
        const box = document.getElementById("fpChatMsgs");
        if (!box) return;
        const d = document.createElement("div");
        d.className = "fp-msg " + (role === "user" ? "user" : "bot");
        d.innerHTML = html;
        box.appendChild(d);
        box.scrollTop = box.scrollHeight;
    }

    function answerBot(rawQ) {
        const q = String(rawQ || "").toLowerCase();
        if (/مجان|تجرب|سجل|تسجيل|15|10/.test(q)) {
            return `احصل فوراً على حساب معزول بـ <b>10 موظفين لمدة 15 يوماً</b> مجاناً:<br><a href="./register.html" class="btn-crystal btn-gold sm" style="margin-top:8px;"><span>🎁 افتح صفحة التسجيل المجاني</span></a>`;
        }
        if (/خدم|تطبيق|كمبيوتر|ويندوز|اندرويد|أندرويد|zk|بصم|فيديو/.test(q)) {
            return `تجد جميع وحدات المنظومة وروابط تحميل <b>برنامج Windows (.exe)</b> و<b>تطبيق الأندرويد (.apk)</b> والعرض المرئي في صفحة الخدمات:<br><a href="./services.html" class="btn-crystal btn-sky sm" style="margin-top:8px;"><span>⚙️ افتح صفحة الخدمات والتطبيقات</span></a>`;
        }
        if (/سعر|اسعار|أسعار|باقة|باقات|خصم|كوبون/.test(q)) {
            return `تصفّح الباقات الشهرية والسنوية وجدول المقارنة الكامل في صفحة الأسعار:<br><a href="./pricing.html" class="btn-crystal btn-sky sm" style="margin-top:8px;"><span>💎 افتح صفحة الأسعار</span></a>`;
        }
        if (/دخول|حساب|مشترك|مرور/.test(q)) {
            return `إذا كان لديك حساب فعّال أو تجريبي، انتقل مباشرةً لصفحة الدخول:<br><a href="./login.html" class="btn-crystal btn-navy sm" style="margin-top:8px;"><span>🔐 افتح صفحة دخول المشتركين</span></a>`;
        }
        if (/ديمو|معاين/.test(q)) {
            return `جرّب المنصة فوراً ببيانات افتراضية آمنة بدون تسجيل:<br><a href="./demo.html" class="btn-crystal btn-sky sm" style="margin-top:8px;"><span>👁️ افتح الديمو الفوري</span></a>`;
        }
        return `أهلاً بك! اختر وجهتك مباشرة أو تواصل معنا عبر واتساب (<b dir="ltr">${esc(cfg.displayPhone)}</b>):<br><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;"><a href="./register.html" class="btn-crystal btn-gold sm"><span>🎁 تجربة مجانية</span></a><a href="${esc(buildWaLink("مرحباً، أتواصل معكم عبر موقع منصة بصمة HR."))}" target="_blank" class="btn-crystal btn-emerald sm"><span>💬 واتساب</span></a></div>`;
    }

    window.toggleBasmaFpAssistant = function(force) {
        const p = document.getElementById("basmaFpAssistantPanel");
        if (!p) return;
        const next = typeof force === "boolean" ? force : !p.classList.contains("is-open");
        p.classList.toggle("is-open", next);
        if (next && !botBooted) {
            botBooted = true;
            appendMsg("bot", `مرحباً بك في <b>منصة بصمة HR</b>! أنا <b>«بصمة»</b> 👆✨<br>اختر أي خيار بالأسفل أو اكتب سؤالك وسأوجّهك فوراً.`);
        }
        if (next) setTimeout(() => document.getElementById("fpChatInput")?.focus(), 100);
    };
    window.askBasmaFpBot = function(txt) {
        const q = String(txt || "").trim();
        if (!q) return;
        appendMsg("user", esc(q));
        setTimeout(() => appendMsg("bot", answerBot(q)), 200);
    };
    window.handleFpBotInput = function(ev) {
        ev.preventDefault();
        const inp = document.getElementById("fpChatInput");
        const v = (inp?.value || "").trim();
        if (!v) return;
        inp.value = "";
        window.askBasmaFpBot(v);
    };

    async function loadLiveConfig() {
        try {
            const raw = localStorage.getItem(LOCAL_MIRROR_KEY);
            if (raw) cfg = deepMerge(DEFAULT_CFG, JSON.parse(raw));
        } catch (e) {}
        applySharedConfig();

        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_promo_config?id=eq.${encodeURIComponent(STATE_ID)}&select=config,updated_at`, {
                headers: { "apikey": SUPABASE_KEY, "Accept": "application/json" },
                cache: "no-store"
            });
            if (res.ok) {
                const rows = await res.json();
                if (Array.isArray(rows) && rows[0]?.config && Object.keys(rows[0].config).length) {
                    cfg = deepMerge(DEFAULT_CFG, rows[0].config);
                    try { localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(cfg)); } catch (e) {}
                    applySharedConfig();
                }
            }
        } catch (e) {}
    }

    window.BasmaPortal = {
        SUPABASE_URL,
        SUPABASE_KEY,
        STATE_ID,
        V75_LAST_EMAIL_KEY,
        getConfig: () => cfg,
        onConfig: (fn) => { if (typeof fn === "function") { listeners.push(fn); fn(cfg); } },
        esc,
        buildWaLink,
        parseVideoEmbed,
        persistAuthSessionForApp,
        getActiveSession
    };

    injectCrystalShell();
    loadLiveConfig();
})();
