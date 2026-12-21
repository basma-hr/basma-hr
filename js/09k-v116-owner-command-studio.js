// ============================================================================
// منصة بصمة HR (v116) — لوحة تحكم المالك الخارقة الحصرية (Basma Owner Command Studio)
// • زر الدخول للوحة مخفي 100% عن العملاء والمنشآت الفرعية ورؤساء الأقسام والديمو
// • يظهر حصراً للمالك الرئيسي الموثّق خادمياً (role='hr' & company_id IS NULL)
// • تمنح المالك تحكماً شاملاً بكل منشآت المنصة + تعديل أصغر وأكبر تفصيل في الموقع العام
// ============================================================================
(function initBasmaV116OwnerCommandStudio() {
    "use strict";

    try {
        const LOCAL_MIRROR_KEY = "basma_v98_promo_config_mirror";
        let ownerServerVerified = null; // null = pending, true/false = server verdict
        let studioTab = "facilities";
        let studioDraft = null;
        let studioDirty = false;
        let facSearchQ = "";
        let facStatusFilter = "all";

        function esc116(s) {
            if (typeof window.escHtml === "function") return window.escHtml(s);
            return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
        }

        // ==================== 1) التحقق الصارم من هوية المالك (Client + Server) ====================
        window.isStrictPlatformOwnerV116 = function() {
            if (typeof IS_VIP_HR_DEMO !== "undefined" && IS_VIP_HR_DEMO) return false;
            if (typeof isLoggedIn !== "undefined" && !isLoggedIn) return false;
            if (typeof sessionRole !== "undefined" && sessionRole !== "hr") return false;
            if (ownerServerVerified === false) return false;
            if (typeof basmaServerRoleV75 !== "undefined" && basmaServerRoleV75) {
                if (basmaServerRoleV75.role !== "hr") return false;
                if (basmaServerRoleV75.company_id && String(basmaServerRoleV75.company_id).trim() !== "") return false;
                return true;
            }
            if (typeof window.isPlatformOwnerV76 === "function") {
                return Boolean(window.isPlatformOwnerV76());
            }
            return false;
        };

        async function verifyOwnerWithServerV116() {
            if (typeof IS_VIP_HR_DEMO !== "undefined" && IS_VIP_HR_DEMO) { ownerServerVerified = false; syncOwnerExclusiveEntryButtonsV116(); return false; }
            if (typeof SUPABASE_URL === "undefined" || typeof getSupabaseHeaders !== "function") return window.isStrictPlatformOwnerV116();
            try {
                if (typeof ensureValidAuthTokenV75 === "function") await ensureValidAuthTokenV75();
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_verify_owner_status`, {
                    method: "POST",
                    headers: getSupabaseHeaders(),
                    body: JSON.stringify({ p_state_id: (typeof SUPABASE_STATE_ID !== "undefined" ? SUPABASE_STATE_ID : "main") })
                });
                if (res.ok) {
                    const j = await res.json().catch(() => null);
                    if (j && typeof j.is_owner === "boolean") {
                        ownerServerVerified = j.is_owner;
                        window._v116ServerOwnerInfo = j;
                        syncOwnerExclusiveEntryButtonsV116();
                        return j.is_owner;
                    }
                }
            } catch (e) {}
            return window.isStrictPlatformOwnerV116();
        }

        // ==================== 2) الإعدادات الافتراضية الكاملة لكل تفصيل في الموقع العام v116 ====================
        const DEFAULT_SITE_CFG_V116 = {
            theme: "mist-sky",
            accentColor: "#0067c0",
            goldColor: "#d97706",
            fontFamily: "Tajawal",
            fontScale: 100,
            brandName: "منصة بصمة للموارد البشرية",
            brandSub: "BASMA HR • WORKFORCE OS",
            founderLine: "منظومة سحابية وسطح مكتب لإدارة الموارد البشرية والرواتب",
            copyrightText: "",
            whatsappPhone: "963997811005",
            displayPhone: "0997811005",
            infoEmail: "info@basma-hr.com",
            supportEmail: "support@basma-hr.com",
            founderEmail: "alaa@basma-hr.com",
            apkUrl: "",
            winExeUrl: "",
            facebookUrl: "",
            instagramUrl: "",
            youtubeUrl: "",
            telegramUrl: "",
            linkedinUrl: "",
            effects: {
                bloomBg: true,
                revealGlow: true,
                goldShimmer: true,
                mascotEnabled: true
            },
            announcement: {
                enabled: false,
                text: "✨ عرض الإطلاق: فعّل منصة بصمة للموارد البشرية واحصل على خصم فوري باستخدام الكود BASMA20",
                code: "BASMA20",
                linkUrl: "./pricing.html?code=BASMA20"
            },
            maintenance: {
                enabled: false,
                text: "⚙️ يجري حالياً تحديث سحابي سريع للمنصة — جميع بياناتك محفوظة بأمان."
            },
            nav: {
                home: "الرئيسية",
                services: "الخدمات",
                pricing: "الأسعار",
                register: "التجربة المجانية",
                login: "دخول المشتركين",
                showServices: true,
                showPricing: true,
                showRegister: true,
                showLogin: true
            },
            home: {
                pillAr: "منصة موارد بشرية سحابية متكاملة",
                pillEn: "BASMA HR WORKFORCE OS",
                kickerAr: "منصة الموارد البشرية الذكية — من البصمة إلى كبل الشبكة..",
                titleMain: "منشأتك بالكامل تحت السيطرة",
                subEn: "Complete Human Resources Platform  •  Biometric Attendance, 208h Payroll & HR Compliance",
                leadAr: "منظومة سحابية وسطح مكتب متكاملة تجمع السحب المباشر من أجهزة ZKTeco وبطاقات QR، مسيّر الرواتب (208 ساعات + إضافي ×1.5)، والإضبارة القانونية A4 — بتفعيل مجاني فوري لمدة 15 يوماً.",
                primaryBtnText: "ابدأ تجربتك المجانية (15 يوماً)",
                primaryBtnUrl: "./register.html",
                secondaryBtnText: "جرّب الديمو الفوري",
                secondaryBtnUrl: "./demo.html",
                metaBullets: [
                    "سحب مباشر ZKTeco LAN",
                    "رواتب 208س + إضافي ×1.5",
                    "ويندوز أوفلاين + أندرويد"
                ],
                fpSuiteEn: "BASMA HR SUITE",
                fpTitleAr: "منصة بصمة للموارد البشرية",
                fpPlatformsEn: "WEB CLOUD • WINDOWS EXE • ANDROID",
                fpVideoBtnText: "▶ شاهد العرض المرئي الرسمي",
                destEyebrow: "PLATFORM DESTINATIONS  •  بوابات المنظومة",
                destTitle: "اختر وجهتك داخل منصة بصمة للموارد البشرية",
                destSubEn: "Four dedicated workspaces crafted for clarity, speed, and zero clutter.",
                gateways: [
                    { enabled: true, icon: "⚙️", tagEn: "SERVICES & APPS", title: "الخدمات والتطبيقات", desc: "وحدات البصمة والرواتب والعقود A4، العرض المرئي، وتحميل نسختي Windows والأندرويد.", linkText: "فتح صفحة الخدمات", url: "./services.html", accent: "#0067c0" },
                    { enabled: true, icon: "💎", tagEn: "PLANS & PRICING", title: "الأسعار والباقات", desc: "مقارنة واضحة بين التجربة المجانية والباقات الشهرية والسنوية وأكواد الخصم.", linkText: "فتح صفحة الأسعار", url: "./pricing.html", accent: "#f59e0b" },
                    { enabled: true, icon: "🎁", tagEn: "15-DAY FREE TRIAL", title: "التجربة المجانية", desc: "تسجيل وتفعيل فوري لمساحة معزولة لمنشأتك بـ 10 موظفين لمدة 15 يوماً.", linkText: "فتح صفحة التسجيل", url: "./register.html", accent: "#10b981" },
                    { enabled: true, icon: "🔐", tagEn: "SUBSCRIBER PORTAL", title: "دخول المشتركين", desc: "بوابة الدخول الآمن للحسابات الفعّالة والتجريبية للانتقال المباشر إلى المنصة.", linkText: "فتح صفحة الدخول", url: "./login.html", accent: "#2563eb" }
                ]
            },
            servicesPage: {
                eyebrow: "ENTERPRISE CAPABILITIES  •  SERVICES & APPS",
                title: "الخدمات والتطبيقات الرسمية",
                subEn: "Unified Biometric Attendance, Automated 208h Payroll, Legal Dossiers & Native Apps",
                intro: "كل الأدوات التي تحتاجها لإدارة فريقك بدقة مؤسسية، مع نسخة سطح مكتب تعمل أوفلاين وتطبيق أندرويد متزامن.",
                features: [
                    { icon: "🔌", tagEn: "ZKTECO LAN & QR", title: "الحضور والانصراف الذكي", desc: "سحب مباشر من أجهزة ZKTeco عبر كبل الشبكة (IP / 4370) دون فلاشة، أو الحضور عبر بطاقات وماسح QR بكاميرا الهاتف.", color: "#0078d4" },
                    { icon: "💰", tagEn: "208H PAYROLL ENGINE", title: "محرك الرواتب والسُلف", desc: "حساب آلي للساعات، الإضافي (×1.5)، النقص، السُلف والأقساط، تعدد العملات، وإرسال قسيمة الراتب بضغطة واتساب.", color: "#f59e0b" },
                    { icon: "📑", tagEn: "LEGAL DOSSIER A4", title: "الإضبارة القانونية والعُهد", desc: "توليد عقود العمل (قانون 17)، سندات استلام العُهد، براءة الذمة، شهادة الخبرة، وحاسبة التأمينات الاجتماعية (24.1%).", color: "#10b981" },
                    { icon: "🔒", tagEn: "ISOLATED PORTALS", title: "بوابات الأقسام والخدمة الذاتية", desc: "روابط معزولة لرؤساء الأقسام، بوابة خدمة ذاتية للموظفين (ESS) للطلبات وكشف الراتب، وبوابة توظيف عامة (ATS).", color: "#2563eb" },
                    { icon: "📡", tagEn: "SMART RADARS", title: "رادارات الرقابة والتنبيهات", desc: "تنبيهات ذكية قبل انتهاء العقود، فترات التجربة (90 يوماً)، البطاقات الصحية، ونواقص وثائق الموظفين تلقائياً.", color: "#e11d48" },
                    { icon: "☁️", tagEn: "OFFLINE & CLOUD SYNC", title: "مزامنة فورية ونسخ احتياطي", desc: "مزامنة ذرّية تمنع تعارض الأجهزة، عمل مستمر عند انقطاع الإنترنت، مع نسخ احتياطي JSON وتصدير Excel منسّق.", color: "#7c3aed" }
                ],
                winCard: {
                    tagEn: "WINDOWS DESKTOP EDITION",
                    title: "💻 برنامج الكمبيوتر (Windows)",
                    version: "EXE v1.1.5",
                    desc: "مثالي للمنشآت التي تحتاج عملاً أوفلاين 100% وسحباً مباشراً من أجهزة ZKTeco عبر الشبكة الداخلية.",
                    bullets: ["قاعدة بيانات محلية + 30 نسخة احتياطية يومية", "سحب مباشر من ZKTeco عبر منفذ 4370", "مزامنة تلقائية مع السحابة فور عودة الإنترنت"],
                    btnText: "⬇️ تحميل نسخة Windows (.exe)"
                },
                apkCard: {
                    tagEn: "ANDROID MOBILE APP",
                    title: "📲 تطبيق الأندرويد (Android)",
                    version: "APK + PWA",
                    desc: "واجهة بطاقات ذكية مخصّصة للهاتف لمتابعة الدوام والرواتب ومسح بطاقات QR أينما كنت.",
                    bullets: ["ماسح دوام QR مدمج بكاميرا الهاتف", "بوابات رؤساء الأقسام ببطاقات لمس سريعة", "إرسال قسائم الرواتب للموظفين عبر واتساب"],
                    btnText: "⬇️ تحميل تطبيق الأندرويد (.apk)"
                }
            },
            video: {
                enabled: true,
                url: "promo-video.mp4",
                posterUrl: "icons/screenshot-wide.png",
                title: "جولة سريعة داخل منصة بصمة HR",
                subtitle: "شاهد تجربة الاستخدام الفعلية من الحضور وحساب الرواتب حتى العقود الرسمية."
            },
            pricing: {
                eyebrow: "FLEXIBLE LICENSING  •  PLANS & PRICING",
                title: "الأسعار والباقات",
                subEn: "Start free for 15 days with up to 10 employees — upgrade seamlessly anytime",
                subtitle: "باقات واضحة ومرنة تناسب جميع أحجام المنشآت مع حفظ كامل لبياناتك عند الترقية.",
                showPrices: true,
                currency: "$",
                yearlyDiscountPct: 20,
                freeTrial: {
                    enabled: true,
                    ribbon: "🎁 تفعيل فوري تلقائي",
                    tierEn: "FREE TRIAL • 15 DAYS",
                    name: "التجربة المجانية",
                    sub: "ابدأ العمل الفعلي فوراً بدون بطاقة بنكية",
                    priceLabel: "$0",
                    periodLabel: "/ 15 يوماً",
                    empLimit: "حتى 10 موظفين",
                    ctaText: "سجّل وفعّل مجاناً",
                    features: [
                        "مساحة عمل حقيقية ومعزولة لمنشأتك",
                        "مسيّر الرواتب (208 س) وبصمة QR وZKTeco",
                        "الإضبارة القانونية A4 وبوابات الأقسام",
                        "تفعيل فوري خلال 30 ثانية",
                        "حفظ كامل بياناتك عند الترقية لاحقاً"
                    ]
                },
                coupons: [
                    { code: "BASMA20", percent: 20, label: "خصم الإطلاق 20%" },
                    { code: "VIP30", percent: 30, label: "خصم خاص 30%" }
                ],
                plans: [
                    {
                        id: "starter", tierEn: "STARTER EDITION", name: "الباقة الأساسية", sub: "للمنشآت الناشئة والعيادات والمكاتب",
                        monthlyPrice: 19, yearlyPrice: 182, empLimit: "حتى 25 موظفاً", badge: "", popular: false,
                        ctaText: "اطلب الباقة الأساسية",
                        features: ["السجل الشامل وبطاقة الموظف الذكية", "مسيّر الرواتب والساعات (208 س) والسُلف", "دوام بطاقات QR عبر كاميرا الهاتف", "تطبيق الأندرويد + نسخة الويب", "نسخ احتياطي فوري JSON و Excel"]
                    },
                    {
                        id: "pro", tierEn: "PROFESSIONAL SUITE", name: "الباقة الاحترافية", sub: "الأمثل للمطاعم والشركات المتنامية",
                        monthlyPrice: 39, yearlyPrice: 374, empLimit: "حتى 100 موظف", badge: "⭐ الأكثر طلباً", popular: true,
                        ctaText: "اطلب الباقة الاحترافية",
                        features: ["جميع ميزات الباقة الأساسية بالكامل", "سحب مباشر من أجهزة ZKTeco بالشبكة", "بوابات معزولة لرؤساء الأقسام وESS", "الإضبارة القانونية، العقود A4، والعُهد", "برنامج Windows أوفلاين + قسائم واتساب", "تهيئة كاملة وتدريب مباشر للفريق"]
                    },
                    {
                        id: "enterprise", tierEn: "ENTERPRISE & MULTI-BRANCH", name: "باقة المؤسسات والفروع", sub: "للمعامل الكبرى والمنشآت متعددة الفروع",
                        monthlyPrice: 79, yearlyPrice: 758, empLimit: "موظفون وفروع غير محدودة", badge: "👑 تحكم مؤسسي", popular: false,
                        ctaText: "اطلب عرض المؤسسات",
                        features: ["إدارة عدة منشآت وفروع من لوحة واحدة", "عدد غير محدود من الموظفين والأقسام", "تخصيص كامل للهوية ومسميات الحقول", "تعدد العملات والتحليل الإحصائي والمالي", "أولوية الدعم الفني والمتابعة المباشرة"]
                    }
                ]
            },
            registerPage: {
                eyebrow: "INSTANT PROVISIONING  •  15-DAY FREE TRIAL",
                asideTitle: "ابدأ تجربتك المجانية خلال 30 ثانية",
                asideDesc: "تحصل فوراً على مساحة عمل خاصة ومعزولة 100% لمنشأتك بكامل الميزات التشغيلية بدون أي بطاقة بنكية.",
                perks: [
                    "إدارة حتى 10 موظفين حقيقيين ورواتبهم",
                    "صلاحية كاملة لمدة 15 يوماً من لحظة التسجيل",
                    "دخول تلقائي مباشر إلى لوحة التحكم فور الإنشاء",
                    "حماية سحابية معزولة بالكامل بسياسات RLS"
                ],
                formSubEn: "Create Your Isolated Free Workspace",
                formTitle: "التسجيل بالنسخة المجانية",
                formSub: "أدخل بيانات منشأتك لإنشاء مساحتك المعزولة وتفعيل الـ 15 يوماً فوراً:",
                submitText: "🚀 إنشاء وتفعيل حسابي المجاني الآن (10 موظفين • 15 يوماً)"
            },
            loginPage: {
                eyebrow: "SECURE SUBSCRIBER PORTAL  •  RLS PROTECTED",
                asideTitle: "أهلاً بعودتك إلى منصة بصمة للموارد البشرية",
                asideDesc: "سجّل الدخول ببريدك الإلكتروني وكلمة المرور للانتقال مباشرة إلى لوحة قيادة منشأتك وموظفيك ورواتبك.",
                perks: [
                    "مصادقة مشفّرة بالكامل عبر Supabase Auth",
                    "مزامنة لحظية مع تطبيق الأندرويد وبرنامج Windows",
                    "لرؤساء الأقسام والموظفين: افتح الرابط المخصّص من مدير HR"
                ],
                formSubEn: "Sign In to Basma HR Console",
                formTitle: "دخول المشتركين",
                formSub: "مخصّص لمدراء الموارد البشرية وأصحاب المنشآت المفعّلة (الباقات المدفوعة والتجريبية):",
                submitText: "🔐 تسجيل الدخول إلى لوحة التحكم"
            },
            mascot: {
                name: "مساعد بصمة الذكي",
                sub: "مرشدك السريع للتجربة المجانية والخدمات",
                welcome: "مرحباً بك في منصة بصمة للموارد البشرية! أنا «بصمة» 👆✨ اختر أي خيار بالأسفل أو اكتب سؤالك وسأوجّهك فوراً.",
                bubbles: [
                    "أهلاً! أنا «بصمة» مساعدك الذكي 👆✨",
                    "10 موظفين لمدة 15 يوماً مجاناً 🎁",
                    "اضغط عليّ لأي سؤال سريع 💬"
                ]
            },
            customCss: ""
        };

        function deepMerge116(target, source) {
            if (!source || typeof source !== "object") return target;
            const out = Array.isArray(target) ? target.slice() : { ...target };
            for (const k of Object.keys(source)) {
                const sv = source[k];
                if (sv === undefined || sv === null) continue;
                if (Array.isArray(sv)) out[k] = JSON.parse(JSON.stringify(sv));
                else if (typeof sv === "object" && typeof out[k] === "object" && !Array.isArray(out[k])) out[k] = deepMerge116(out[k], sv);
                else out[k] = sv;
            }
            return out;
        }

        function ensureStudioDraftV116() {
            if (studioDraft) return studioDraft;
            let src = null;
            try {
                const raw = localStorage.getItem(LOCAL_MIRROR_KEY);
                if (raw) src = JSON.parse(raw);
            } catch (e) {}
            if (!src && appData?.platformConfig?.promoCmsConfig) {
                src = appData.platformConfig.promoCmsConfig;
            }
            studioDraft = deepMerge116(JSON.parse(JSON.stringify(DEFAULT_SITE_CFG_V116)), src || {});
            return studioDraft;
        }

        async function fetchCloudSiteConfigV116() {
            if (typeof SUPABASE_URL === "undefined") return;
            try {
                const sid = (typeof SUPABASE_STATE_ID !== "undefined" && SUPABASE_STATE_ID) ? SUPABASE_STATE_ID : "main";
                const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_promo_config?id=eq.${encodeURIComponent(sid)}&select=config,updated_at`, {
                    headers: { "apikey": SUPABASE_KEY, "Accept": "application/json" },
                    cache: "no-store"
                });
                if (res.ok) {
                    const rows = await res.json();
                    if (Array.isArray(rows) && rows[0]?.config) {
                        studioDraft = deepMerge116(JSON.parse(JSON.stringify(DEFAULT_SITE_CFG_V116)), rows[0].config);
                        try { localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(studioDraft)); } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        // ==================== 3) حقن زر لوحة المالك الحصري (مخفي تماماً عن أي شخص غير المالك) ====================
        function injectStudioStylesV116() {
            if (document.getElementById("basmaOwnerStudioStylesV116")) return;
            document.head.insertAdjacentHTML("beforeend", `
                <style id="basmaOwnerStudioStylesV116">
                    .v116-owner-btn {
                        background: linear-gradient(135deg, #07172e 0%, #0d2b57 52%, #b45309 100%) !important;
                        border: 1.5px solid #fbbf24 !important;
                        color: #fef08a !important;
                        box-shadow: 0 6px 20px -4px rgba(245, 158, 11, 0.42), inset 0 1px 0 rgba(255,255,255,0.28) !important;
                        font-weight: 800 !important;
                    }
                    .v116-owner-btn:hover { filter: brightness(1.1); transform: translateY(-1px); }
                    #basmaOwnerStudioModalV116 {
                        position: fixed; inset: 0; z-index: 9998;
                        background: rgba(4, 11, 24, 0.80); backdrop-filter: blur(12px);
                        display: none; align-items: center; justify-content: center; padding: 12px;
                    }
                    #basmaOwnerStudioModalV116.open { display: flex; }
                    .v116-studio-shell {
                        width: 100%; max-width: 1320px; height: 92vh; max-height: 92dvh;
                        border-radius: 20px; overflow: hidden;
                        background: var(--card-bg, #ffffff); color: var(--text-main, #0f172a);
                        border: 1.5px solid rgba(251, 191, 36, 0.65);
                        box-shadow: 0 32px 80px rgba(0, 0, 0, 0.62);
                        display: flex; flex-direction: column;
                        font-family: 'Tajawal', sans-serif;
                    }
                    .v116-studio-hdr {
                        padding: 14px 20px;
                        background: linear-gradient(135deg, #061326 0%, #0d274d 58%, #071933 100%);
                        border-bottom: 2.5px solid #fbbf24;
                        color: #ffffff;
                        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
                    }
                    .v116-studio-main {
                        flex: 1; min-height: 0;
                        display: grid; grid-template-columns: 248px minmax(0, 1fr);
                    }
                    .v116-studio-nav {
                        background: var(--card-elevated, #f8fafc);
                        border-left: 1px solid var(--border-col, #e2e8f0);
                        padding: 12px 10px; overflow-y: auto;
                        display: flex; flex-direction: column; gap: 5px;
                    }
                    .v116-nav-item {
                        text-align: right; border: 1px solid transparent; background: transparent;
                        color: var(--text-main, #0f172a); padding: 10px 12px; border-radius: 10px;
                        font-size: 13px; font-weight: 800; cursor: pointer;
                        display: flex; align-items: center; justify-content: space-between; gap: 8px;
                        transition: all 0.18s ease;
                    }
                    .v116-nav-item:hover { background: rgba(2, 132, 199, 0.10); }
                    .v116-nav-item.active {
                        background: linear-gradient(135deg, #0078d4, #005a9e);
                        color: #ffffff; border-color: #38bdf8;
                        box-shadow: 0 6px 14px -4px rgba(0, 120, 212, 0.45);
                    }
                    .v116-studio-body {
                        padding: 18px 20px; overflow-y: auto; font-size: 12.5px;
                    }
                    .v116-studio-ftr {
                        padding: 12px 20px;
                        background: var(--card-elevated, #f8fafc);
                        border-top: 1px solid var(--border-col, #e2e8f0);
                        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
                    }
                    .v116-sec-card {
                        padding: 16px; border-radius: 14px;
                        background: var(--card-elevated, #f8fafc);
                        border: 1px solid var(--border-col, #cbd5e1);
                    }
                    .v116-sec-title {
                        font-size: 14.5px; font-weight: 900; color: #0284c7;
                        margin-bottom: 10px; display: flex; align-items: center; justify-content: space-between; gap: 8px;
                    }
                    @media (max-width: 860px) {
                        .v116-studio-main { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
                        .v116-studio-nav {
                            border-left: 0; border-bottom: 1px solid var(--border-col, #e2e8f0);
                            flex-direction: row; overflow-x: auto; padding: 8px;
                        }
                        .v116-nav-item { white-space: nowrap; flex-shrink: 0; padding: 8px 12px; font-size: 12px; }
                    }
                </style>
            `);
        }

        function syncOwnerExclusiveEntryButtonsV116() {
            const isOwner = window.isStrictPlatformOwnerV116();

            // حذف قسري لأي عنصر خاص بالمالك إذا كان المستخدم ليس المالك!
            if (!isOwner) {
                ["btnOwnerCommandStudioV116", "btnOwnerHeroV116", "btnOwnerMobV116", "btnOwnerMobTopV116", "btnOpenFacilitiesConsoleV76", "v98QuickPromoAdminBtn", "v98MobPromoBtn"].forEach(id => {
                    document.getElementById(id)?.remove();
                });
                document.getElementById("basmaOwnerStudioModalV116")?.classList.remove("open");
                return;
            }

            injectStudioStylesV116();

            // 1) زر بارز وحصري في الهيدر العلوي للمالك فقط
            const hdr = document.getElementById("hrHeaderControls");
            if (hdr && !document.getElementById("btnOwnerCommandStudioV116")) {
                const btnHtml = `<button type="button" id="btnOwnerCommandStudioV116" onclick="openBasmaOwnerStudioV116('facilities')" class="btn-lux v116-owner-btn !py-1.5 !px-3.5" title="لوحة المالك الحصرية: المنشآت + تعديل كل تفاصيل الموقع"><span>👑 لوحة المالك الشاملة</span></button>`;
                const compBox = document.getElementById("companySwitcherBox") || document.getElementById("companySelector")?.closest("div");
                if (compBox) compBox.insertAdjacentHTML("afterend", btnHtml);
                else hdr.insertAdjacentHTML("afterbegin", btnHtml);
            }

            // 2) زر سريع في هيرو لوحة القيادة للمالك فقط
            const heroBtns = document.querySelector(".v91-hero-actions-col > div:first-child");
            if (heroBtns && !document.getElementById("btnOwnerHeroV116")) {
                heroBtns.insertAdjacentHTML("afterbegin", `
                    <button type="button" id="btnOwnerHeroV116" onclick="openBasmaOwnerStudioV116('facilities')" class="btn-lux v116-owner-btn !py-2.5 !px-4">
                        <span>👑 لوحة المالك الشاملة</span>
                    </button>
                `);
            }

            // 3) زر أيقونة ذهبي في الشريط العلوي للهاتف والأندرويد للمالك فقط (ظاهر فوراً بدون فتح القائمة)
            const mobTopAlert = document.getElementById("v97TopAlertsBtn");
            if (mobTopAlert && !document.getElementById("btnOwnerMobTopV116")) {
                mobTopAlert.insertAdjacentHTML("beforebegin", `
                    <button type="button" id="btnOwnerMobTopV116" class="v97-icon-btn" style="border-color:#fbbf24;background:linear-gradient(135deg,#07172e,#b45309);color:#fef08a;" title="👑 لوحة المالك الشاملة" onclick="openBasmaOwnerStudioV116('facilities')">👑</button>
                `);
            }

            // 4) زر في قائمة المزيد للهاتف والأندرويد للمالك فقط
            const mobGrids = document.querySelectorAll("#v97MobileMoreSheet .v97-sheet-grid");
            if (mobGrids.length >= 1 && !document.getElementById("btnOwnerMobV116")) {
                mobGrids[0].insertAdjacentHTML("afterbegin", `
                    <button type="button" id="btnOwnerMobV116" class="v97-sheet-item" style="border-color:#fbbf24;background:rgba(245,158,11,0.14);" onclick="closeV97MobileMoreSheet(); openBasmaOwnerStudioV116('facilities');">
                        <span>👑</span><span>لوحة المالك الشاملة</span>
                    </button>
                `);
            }
        }

        // ==================== 4) حفظ القيم من الحقول الحالية إلى studioDraft قبل تبديل التبويب أو النشر ====================
        function val116(id) { const el = document.getElementById(id); return el ? el.value : null; }
        function chk116(id) { const el = document.getElementById(id); return el ? Boolean(el.checked) : null; }

        function captureCurrentStudioTabV116() {
            const d = ensureStudioDraftV116();
            if (studioTab === "brand") {
                if (val116("o116_brandName") !== null) {
                    d.brandName = val116("o116_brandName").trim() || DEFAULT_SITE_CFG_V116.brandName;
                    d.brandSub = val116("o116_brandSub").trim();
                    d.founderLine = val116("o116_founderLine").trim();
                    d.copyrightText = val116("o116_copyrightText").trim();
                    d.theme = val116("o116_theme") || "mist-sky";
                    d.accentColor = val116("o116_accentColor") || "#0067c0";
                    d.goldColor = val116("o116_goldColor") || "#d97706";
                    d.fontFamily = val116("o116_fontFamily") || "Tajawal";
                    d.fontScale = Math.max(85, Math.min(120, Number(val116("o116_fontScale")) || 100));
                    d.effects = {
                        bloomBg: chk116("o116_ef_bloom"),
                        revealGlow: chk116("o116_ef_reveal"),
                        goldShimmer: chk116("o116_ef_shimmer"),
                        mascotEnabled: chk116("o116_ef_mascot")
                    };
                    d.announcement = {
                        enabled: chk116("o116_ann_on"),
                        text: val116("o116_ann_txt").trim(),
                        code: val116("o116_ann_code").trim().toUpperCase(),
                        linkUrl: val116("o116_ann_url").trim()
                    };
                    d.nav = {
                        home: val116("o116_nav_home").trim() || "الرئيسية",
                        services: val116("o116_nav_services").trim() || "الخدمات",
                        pricing: val116("o116_nav_pricing").trim() || "الأسعار",
                        register: val116("o116_nav_register").trim() || "التجربة المجانية",
                        login: val116("o116_nav_login").trim() || "دخول المشتركين",
                        showServices: chk116("o116_nav_show_srv"),
                        showPricing: chk116("o116_nav_show_pr"),
                        showRegister: chk116("o116_nav_show_reg"),
                        showLogin: chk116("o116_nav_show_log")
                    };
                    d.whatsappPhone = val116("o116_wa").trim();
                    d.displayPhone = val116("o116_phone").trim();
                    d.infoEmail = val116("o116_infoEmail").trim();
                    d.supportEmail = val116("o116_supEmail").trim();
                    d.founderEmail = val116("o116_alaaEmail").trim();
                    d.facebookUrl = val116("o116_fb").trim();
                    d.instagramUrl = val116("o116_ig").trim();
                    d.youtubeUrl = val116("o116_yt").trim();
                    d.telegramUrl = val116("o116_tg").trim();
                    d.linkedinUrl = val116("o116_li").trim();
                    studioDirty = true;
                }
            } else if (studioTab === "home") {
                if (val116("o116_h_title") !== null) {
                    d.home = d.home || {};
                    d.home.pillAr = val116("o116_h_pillAr").trim();
                    d.home.pillEn = val116("o116_h_pillEn").trim();
                    d.home.kickerAr = val116("o116_h_kicker").trim();
                    d.home.titleMain = val116("o116_h_title").trim();
                    d.home.subEn = val116("o116_h_subEn").trim();
                    d.home.leadAr = val116("o116_h_lead").trim();
                    d.home.primaryBtnText = val116("o116_h_btn1Txt").trim();
                    d.home.primaryBtnUrl = val116("o116_h_btn1Url").trim() || "./register.html";
                    d.home.secondaryBtnText = val116("o116_h_btn2Txt").trim();
                    d.home.secondaryBtnUrl = val116("o116_h_btn2Url").trim() || "./demo.html";
                    d.home.metaBullets = val116("o116_h_meta").split("\n").map(s => s.trim()).filter(Boolean);
                    d.home.fpSuiteEn = val116("o116_h_fpSuite").trim();
                    d.home.fpTitleAr = val116("o116_h_fpTitle").trim();
                    d.home.fpPlatformsEn = val116("o116_h_fpPlat").trim();
                    d.home.fpVideoBtnText = val116("o116_h_fpVidBtn").trim();
                    d.home.destEyebrow = val116("o116_h_dEye").trim();
                    d.home.destTitle = val116("o116_h_dTitle").trim();
                    d.home.destSubEn = val116("o116_h_dSubEn").trim();
                    d.home.gateways = (d.home.gateways || []).map((g, i) => ({
                        enabled: chk116(`o116_gw_on_${i}`),
                        icon: val116(`o116_gw_ic_${i}`) ?? g.icon,
                        tagEn: (val116(`o116_gw_tag_${i}`) ?? g.tagEn).trim(),
                        title: (val116(`o116_gw_tit_${i}`) ?? g.title).trim(),
                        desc: (val116(`o116_gw_dsc_${i}`) ?? g.desc).trim(),
                        linkText: (val116(`o116_gw_lnk_${i}`) ?? g.linkText).trim(),
                        url: (val116(`o116_gw_url_${i}`) ?? g.url).trim(),
                        accent: val116(`o116_gw_col_${i}`) || g.accent || "#0067c0"
                    }));
                    studioDirty = true;
                }
            } else if (studioTab === "services") {
                if (val116("o116_s_title") !== null) {
                    d.servicesPage = d.servicesPage || {};
                    d.servicesPage.eyebrow = val116("o116_s_eye").trim();
                    d.servicesPage.title = val116("o116_s_title").trim();
                    d.servicesPage.subEn = val116("o116_s_subEn").trim();
                    d.servicesPage.intro = val116("o116_s_intro").trim();
                    d.servicesPage.features = (d.servicesPage.features || []).map((f, i) => ({
                        icon: (val116(`o116_sf_ic_${i}`) ?? f.icon).trim(),
                        tagEn: (val116(`o116_sf_tag_${i}`) ?? f.tagEn).trim(),
                        title: (val116(`o116_sf_tit_${i}`) ?? f.title).trim(),
                        desc: (val116(`o116_sf_dsc_${i}`) ?? f.desc).trim(),
                        color: val116(`o116_sf_col_${i}`) || f.color || "#0078d4"
                    }));
                    d.winExeUrl = val116("o116_win_url").trim();
                    d.servicesPage.winCard = {
                        tagEn: val116("o116_win_tag").trim(),
                        title: val116("o116_win_tit").trim(),
                        version: val116("o116_win_ver").trim(),
                        desc: val116("o116_win_dsc").trim(),
                        bullets: val116("o116_win_bul").split("\n").map(s => s.trim()).filter(Boolean),
                        btnText: val116("o116_win_btn").trim()
                    };
                    d.apkUrl = val116("o116_apk_url").trim();
                    d.servicesPage.apkCard = {
                        tagEn: val116("o116_apk_tag").trim(),
                        title: val116("o116_apk_tit").trim(),
                        version: val116("o116_apk_ver").trim(),
                        desc: val116("o116_apk_dsc").trim(),
                        bullets: val116("o116_apk_bul").split("\n").map(s => s.trim()).filter(Boolean),
                        btnText: val116("o116_apk_btn").trim()
                    };
                    d.video = {
                        enabled: chk116("o116_vid_on"),
                        url: val116("o116_vid_url").trim(),
                        posterUrl: val116("o116_vid_poster").trim(),
                        title: val116("o116_vid_tit").trim(),
                        subtitle: val116("o116_vid_sub").trim()
                    };
                    studioDirty = true;
                }
            } else if (studioTab === "pricing") {
                if (val116("o116_pr_title") !== null) {
                    d.pricing = d.pricing || {};
                    d.pricing.eyebrow = val116("o116_pr_eye").trim();
                    d.pricing.title = val116("o116_pr_title").trim();
                    d.pricing.subEn = val116("o116_pr_subEn").trim();
                    d.pricing.subtitle = val116("o116_pr_sub").trim();
                    d.pricing.showPrices = chk116("o116_pr_show");
                    d.pricing.currency = val116("o116_pr_cur").trim() || "$";
                    d.pricing.yearlyDiscountPct = Math.max(0, Math.min(90, Number(val116("o116_pr_ypct")) || 20));
                    d.pricing.coupons = val116("o116_pr_cpn").split("\n").map(ln => ln.trim()).filter(Boolean).map(ln => {
                        const [c, p, l] = ln.split("|").map(x => (x || "").trim());
                        return { code: (c || "").toUpperCase(), percent: Math.max(0, Math.min(95, Number(p) || 0)), label: l || "" };
                    }).filter(x => x.code);
                    d.pricing.freeTrial = {
                        enabled: chk116("o116_ft_on"),
                        ribbon: val116("o116_ft_rib").trim(),
                        tierEn: val116("o116_ft_tier").trim(),
                        name: val116("o116_ft_name").trim(),
                        sub: val116("o116_ft_sub").trim(),
                        priceLabel: val116("o116_ft_price").trim() || "$0",
                        periodLabel: val116("o116_ft_per").trim() || "/ 15 يوماً",
                        empLimit: val116("o116_ft_lim").trim(),
                        ctaText: val116("o116_ft_cta").trim(),
                        features: val116("o116_ft_feats").split("\n").map(s => s.trim()).filter(Boolean)
                    };
                    d.pricing.plans = (d.pricing.plans || []).map((pl, i) => ({
                        id: pl.id || ("plan_" + (i + 1)),
                        tierEn: (val116(`o116_pl_tier_${i}`) ?? pl.tierEn ?? "").trim(),
                        name: (val116(`o116_pl_name_${i}`) ?? pl.name).trim(),
                        sub: (val116(`o116_pl_sub_${i}`) ?? pl.sub ?? "").trim(),
                        monthlyPrice: Number(val116(`o116_pl_m_${i}`)) || 0,
                        yearlyPrice: Number(val116(`o116_pl_y_${i}`)) || 0,
                        empLimit: (val116(`o116_pl_lim_${i}`) ?? pl.empLimit ?? "").trim(),
                        badge: (val116(`o116_pl_bdg_${i}`) ?? pl.badge ?? "").trim(),
                        popular: chk116(`o116_pl_pop_${i}`),
                        ctaText: (val116(`o116_pl_cta_${i}`) ?? pl.ctaText ?? "").trim(),
                        features: (val116(`o116_pl_fts_${i}`) || "").split("\n").map(s => s.trim()).filter(Boolean)
                    }));
                    studioDirty = true;
                }
            } else if (studioTab === "auth_pages") {
                if (val116("o116_rg_tit") !== null) {
                    d.registerPage = {
                        eyebrow: val116("o116_rg_eye").trim(),
                        asideTitle: val116("o116_rg_atit").trim(),
                        asideDesc: val116("o116_rg_adsc").trim(),
                        perks: val116("o116_rg_perks").split("\n").map(s => s.trim()).filter(Boolean),
                        formSubEn: val116("o116_rg_subEn").trim(),
                        formTitle: val116("o116_rg_tit").trim(),
                        formSub: val116("o116_rg_sub").trim(),
                        submitText: val116("o116_rg_btn").trim()
                    };
                    d.loginPage = {
                        eyebrow: val116("o116_lg_eye").trim(),
                        asideTitle: val116("o116_lg_atit").trim(),
                        asideDesc: val116("o116_lg_adsc").trim(),
                        perks: val116("o116_lg_perks").split("\n").map(s => s.trim()).filter(Boolean),
                        formSubEn: val116("o116_lg_subEn").trim(),
                        formTitle: val116("o116_lg_tit").trim(),
                        formSub: val116("o116_lg_sub").trim(),
                        submitText: val116("o116_lg_btn").trim()
                    };
                    d.mascot = {
                        name: val116("o116_ms_name").trim(),
                        sub: val116("o116_ms_sub").trim(),
                        welcome: val116("o116_ms_wel").trim(),
                        bubbles: val116("o116_ms_bub").split("\n").map(s => s.trim()).filter(Boolean)
                    };
                    d.maintenance = {
                        enabled: chk116("o116_mnt_on"),
                        text: val116("o116_mnt_txt").trim()
                    };
                    d.customCss = val116("o116_custom_css") || "";
                    studioDirty = true;
                }
            }
        }

        // ==================== 5) النشر الفوري للموقع العام في Supabase + النسخة الاحتياطية ====================
        window.publishOwnerSiteConfigV116 = async function() {
            if (!window.isStrictPlatformOwnerV116()) {
                alert("⛔ هذه الصلاحية محصورة بمالك المنصة الرئيسي فقط.");
                return;
            }
            captureCurrentStudioTabV116();
            const d = ensureStudioDraftV116();

            try { localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(d)); } catch (e) {}
            if (!appData.platformConfig) appData.platformConfig = {};
            appData.platformConfig.promoCmsConfig = JSON.parse(JSON.stringify(d));

            const btn = document.getElementById("v116PublishBtn");
            if (btn) { btn.disabled = true; btn.innerHTML = "<span>⏳ جاري النشر الفوري على basma-hr.com...</span>"; }

            try {
                if (typeof ensureValidAuthTokenV75 === "function") await ensureValidAuthTokenV75();
                const sid = (typeof SUPABASE_STATE_ID !== "undefined" && SUPABASE_STATE_ID) ? SUPABASE_STATE_ID : "main";
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_promo_config`, {
                    method: "POST",
                    headers: getSupabaseHeaders(),
                    body: JSON.stringify({ p_state_id: sid, p_config: d })
                });
                const j = await res.json().catch(() => ({}));
                if (res.ok && j && j.ok) {
                    studioDirty = false;
                    if (typeof persistData === "function") persistData().catch(() => {});
                    showToast("🚀✅ تم حفظ ونشر جميع تعديلات الموقع العام على Supabase بنجاح!");
                } else {
                    alert("⚠️ تم الحفظ محلياً فقط.\nسبب السيرفر: " + (j?.error || j?.message || res.status) + "\nتأكد من تشغيل ملف SQL (12_basma_v116_owner_studio_lock.sql) في Supabase.");
                }
            } catch (e) {
                alert("⚠️ تم الحفظ محلياً — تعذّر الاتصال بالسيرفر حالياً.");
            } finally {
                if (btn) { btn.disabled = false; btn.innerHTML = "<span>🚀 حفظ ونشر تعديلات الموقع الآن</span>"; }
            }
        };

        // دوال مساعدة لإضافة/حذف ميزات وباقات ديناميكياً
        window.ownerAddServiceFeatureV116 = function() {
            captureCurrentStudioTabV116();
            ensureStudioDraftV116().servicesPage.features.push({
                icon: "✨", tagEn: "NEW MODULE", title: "ميزة جديدة", desc: "وصف مختصر للميزة الجديدة...", color: "#0078d4"
            });
            renderOwnerStudioBodyV116();
        };
        window.ownerDelServiceFeatureV116 = function(idx) {
            captureCurrentStudioTabV116();
            ensureStudioDraftV116().servicesPage.features.splice(idx, 1);
            renderOwnerStudioBodyV116();
        };
        window.ownerAddPaidPlanV116 = function() {
            captureCurrentStudioTabV116();
            ensureStudioDraftV116().pricing.plans.push({
                id: "plan_" + Date.now(), tierEn: "CUSTOM PLAN", name: "باقة جديدة", sub: "وصف مختصر للباقة",
                monthlyPrice: 49, yearlyPrice: 470, empLimit: "حتى 50 موظفاً", badge: "", popular: false,
                ctaText: "اطلب الباقة الآن", features: ["ميزة 1", "ميزة 2", "ميزة 3"]
            });
            renderOwnerStudioBodyV116();
        };
        window.ownerDelPaidPlanV116 = function(idx) {
            captureCurrentStudioTabV116();
            ensureStudioDraftV116().pricing.plans.splice(idx, 1);
            renderOwnerStudioBodyV116();
        };
        window.ownerExportSiteJsonV116 = function() {
            captureCurrentStudioTabV116();
            const blob = new Blob([JSON.stringify(ensureStudioDraftV116(), null, 2)], { type: "application/json;charset=utf-8" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "basma-website-config-v116.json";
            a.click();
            showToast("📥 تم تصدير ملف إعدادات الموقع الكامل (JSON)");
        };
        window.ownerImportSiteJsonV116 = function(ev) {
            const file = ev.target?.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(String(reader.result || "{}"));
                    studioDraft = deepMerge116(JSON.parse(JSON.stringify(DEFAULT_SITE_CFG_V116)), parsed);
                    renderOwnerStudioBodyV116();
                    showToast("📂 تم استيراد إعدادات الموقع — اضغط «🚀 حفظ ونشر» لاعتمادها");
                } catch (e) { alert("❌ ملف JSON غير صالح."); }
            };
            reader.readAsText(file);
        };
        window.ownerResetSiteDefaultsV116 = function() {
            if (!confirm("استعادة جميع نصوص وألوان وباقات الموقع العام إلى الإعدادات الافتراضية؟")) return;
            studioDraft = JSON.parse(JSON.stringify(DEFAULT_SITE_CFG_V116));
            renderOwnerStudioBodyV116();
            showToast("↺ تمت استعادة الإعدادات الافتراضية — اضغط «🚀 حفظ ونشر» للاعتماد");
        };

        // ==================== 6) بناء وعرض لوحة المالك الخارقة ====================
        function ensureOwnerStudioModalDOMV116() {
            if (document.getElementById("basmaOwnerStudioModalV116")) return;
            injectStudioStylesV116();
            document.body.insertAdjacentHTML("beforeend", `
                <div id="basmaOwnerStudioModalV116" dir="rtl" onclick="if(event.target===this) closeBasmaOwnerStudioV116()">
                    <div class="v116-studio-shell">
                        <div class="v116-studio-hdr">
                            <div class="flex items-center gap-3">
                                <div style="width:42px;height:42px;border-radius:12px;background:rgba(251,191,36,0.16);border:1.5px solid #fbbf24;display:flex;align-items:center;justify-content:center;font-size:21px;">👑</div>
                                <div>
                                    <div class="flex flex-wrap items-center gap-2">
                                        <h3 class="text-base md:text-lg font-black text-white">لوحة تحكم المالك الشاملة (Owner Command Studio)</h3>
                                        <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-black" style="background:rgba(251,191,36,0.18);color:#fde68a;border:1px solid #fbbf24;">حصرية للمالك فقط</span>
                                    </div>
                                    <p class="text-[11.5px] text-sky-200 mt-0.5">التحكم المطلق بكل المنشآت وكلمات المرور + تعديل أصغر وأكبر تفصيل في صفحات الموقع العام ونشره فوراً</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <a href="${window.location.protocol === "file:" ? "https://basma-hr.com/" : "./index.html"}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>👁️ معاينة الموقع</span></a>
                                <button type="button" onclick="closeBasmaOwnerStudioV116()" class="btn-lux btn-crimson-lux !py-1.5 !px-4 !text-xs"><span>✕ إغلاق</span></button>
                            </div>
                        </div>

                        <div class="v116-studio-main">
                            <aside id="v116StudioNav" class="v116-studio-nav"></aside>
                            <section id="v116StudioBody" class="v116-studio-body space-y-4"></section>
                        </div>

                        <div class="v116-studio-ftr">
                            <div class="flex flex-wrap items-center gap-2 text-xs font-bold opacity-80">
                                <span>🔐 محمية بـ Supabase RLS (المالك الرئيسي فقط)</span>
                                <span id="v116OwnerEmailBadge" class="num-mono text-sky-700"></span>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <button type="button" onclick="ownerExportSiteJsonV116()" class="btn-lux btn-dark-lux !py-1.5 !px-3 !text-xs"><span>📥 تصدير JSON</span></button>
                                <label class="btn-lux btn-dark-lux !py-1.5 !px-3 !text-xs cursor-pointer"><span>📂 استيراد JSON</span><input type="file" accept=".json" class="hidden" onchange="ownerImportSiteJsonV116(event)"></label>
                                <button type="button" id="v116PublishBtn" onclick="publishOwnerSiteConfigV116()" class="btn-lux btn-azure-primary !py-2 !px-6 !text-xs"><span>🚀 حفظ ونشر تعديلات الموقع الآن</span></button>
                            </div>
                        </div>
                    </div>
                </div>
            `);
        }

        window.openBasmaOwnerStudioV116 = async function(tabKey = "facilities") {
            if (!window.isStrictPlatformOwnerV116()) {
                alert("⛔ لوحة المالك الشاملة محصورة بمالك المنصة الرئيسي فقط.");
                return;
            }
            ensureOwnerStudioModalDOMV116();
            studioTab = tabKey || "facilities";
            document.getElementById("basmaOwnerStudioModalV116").classList.add("open");

            const emEl = document.getElementById("v116OwnerEmailBadge");
            if (emEl) emEl.textContent = (typeof basmaAuthSessionV75 !== "undefined" && basmaAuthSessionV75?.user?.email) ? `(${basmaAuthSessionV75.user.email})` : "";

            renderOwnerStudioNavV116();
            renderOwnerStudioBodyV116();

            // جلب متزامن لآخر بيانات الموقع وكلمات مرور المنشآت والتجربة المجانية
            Promise.all([
                fetchCloudSiteConfigV116(),
                typeof window.fetchFacilityPasswordsFromVaultV104 === "function" ? window.fetchFacilityPasswordsFromVaultV104() : Promise.resolve(),
                typeof window.fetchTrialSignupsFromServerV109 === "function" ? window.fetchTrialSignupsFromServerV109() : Promise.resolve(),
                verifyOwnerWithServerV116()
            ]).then(() => {
                if (document.getElementById("basmaOwnerStudioModalV116")?.classList.contains("open")) {
                    renderOwnerStudioNavV116();
                    renderOwnerStudioBodyV116();
                }
            });
        };

        window.closeBasmaOwnerStudioV116 = function() {
            captureCurrentStudioTabV116();
            document.getElementById("basmaOwnerStudioModalV116")?.classList.remove("open");
        };

        window.setOwnerStudioTabV116 = function(nextTab) {
            captureCurrentStudioTabV116();
            studioTab = nextTab || "facilities";
            renderOwnerStudioNavV116();
            renderOwnerStudioBodyV116();
        };

        function renderOwnerStudioNavV116() {
            const nav = document.getElementById("v116StudioNav");
            if (!nav) return;
            const compsCnt = Object.keys(appData.companies || {}).length;
            const trialCnt = Object.values(appData.companies || {}).filter(c => c.planType === "trial" || String(c.id || "").startsWith("comp_trial_")).length;
            const items = [
                { k: "facilities", lbl: "🏢 المنشآت والاشتراكات", badge: compsCnt },
                { k: "trials",     lbl: "🎁 المسجّلون بالتجربة", badge: trialCnt },
                { k: "brand",      lbl: "🎨 الهوية والألوان والهيدر", badge: "" },
                { k: "home",       lbl: "🏠 الرئيسية (الهيرو والبوابات)", badge: "" },
                { k: "services",   lbl: "⚙️ الخدمات والتطبيقات والفيديو", badge: "" },
                { k: "pricing",    lbl: "💎 الأسعار والباقات والكوبونات", badge: "" },
                { k: "auth_pages", lbl: "📝 التسجيل والدخول والمساعد", badge: "" },
                { k: "security",   lbl: "🔐 الأمان والحسابات والنسخ", badge: "" }
            ];
            nav.innerHTML = items.map(it => `
                <button type="button" class="v116-nav-item ${studioTab === it.k ? "active" : ""}" onclick="setOwnerStudioTabV116('${it.k}')">
                    <span>${it.lbl}</span>
                    ${it.badge !== "" ? `<span class="px-2 py-0.5 rounded-full text-[10px] num-mono" style="background:rgba(255,255,255,0.18);">${it.badge}</span>` : ""}
                </button>
            `).join("");
        }

        function renderOwnerStudioBodyV116() {
            const body = document.getElementById("v116StudioBody");
            if (!body) return;
            const d = ensureStudioDraftV116();

            // ============ TAB 1: FACILITIES & PASSWORDS ============
            if (studioTab === "facilities") {
                const comps = Object.values(appData.companies || {});
                const totalEmps = comps.reduce((s, c) => s + (c.employees || []).length, 0);
                const activeCnt = comps.filter(c => c.status !== "suspended").length;
                const trialCnt = comps.filter(c => c.planType === "trial" || String(c.id || "").startsWith("comp_trial_")).length;
                const q = facSearchQ.trim().toLowerCase();
                const list = comps.filter(c => {
                    if (facStatusFilter === "trial" && c.planType !== "trial") return false;
                    if (facStatusFilter === "suspended" && c.status !== "suspended") return false;
                    if (facStatusFilter === "active" && c.status === "suspended") return false;
                    if (q) {
                        const blob = `${c.name} ${c.ownerName || ""} ${c.ownerEmail || ""} ${c.ownerPhone || ""} ${c.id}`.toLowerCase();
                        if (!blob.includes(q)) return false;
                    }
                    return true;
                });

                body.innerHTML = `
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div class="v116-sec-card"><div class="text-[11px] font-bold opacity-70">إجمالي المنشآت</div><div class="text-2xl font-black num-mono text-sky-600">${comps.length}</div></div>
                        <div class="v116-sec-card"><div class="text-[11px] font-bold opacity-70">منشآت نشطة</div><div class="text-2xl font-black num-mono text-emerald-600">${activeCnt}</div></div>
                        <div class="v116-sec-card"><div class="text-[11px] font-bold opacity-70">حسابات تجربة مجانية</div><div class="text-2xl font-black num-mono text-amber-600">${trialCnt}</div></div>
                        <div class="v116-sec-card"><div class="text-[11px] font-bold opacity-70">إجمالي الموظفين</div><div class="text-2xl font-black num-mono text-indigo-600">${totalEmps}</div></div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h4 class="font-black text-sm text-sky-700">🏢 إدارة جميع المنشآت والاشتراكات وكلمات المرور</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeBasmaOwnerStudioV116(); if(typeof openFacilityEditorModalV76==='function') openFacilityEditorModalV76(null);" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>🏢 + إنشاء منشأة جديدة</span></button>
                                <button type="button" onclick="closeBasmaOwnerStudioV116(); if(typeof openBasmaFacilitiesConsoleV76==='function') openBasmaFacilitiesConsoleV76();" class="btn-lux btn-ocean-royal !py-1.5 !px-4 !text-xs"><span>📊 مركز SaaS المتقدم</span></button>
                            </div>
                        </div>

                        <div class="flex flex-wrap gap-2">
                            <input type="text" id="v116FacSearch" value="${esc116(facSearchQ)}" oninput="window._v116SetFacSearch(this.value)" placeholder="🔍 ابحث باسم المنشأة، الإيميل، المدير، أو الهاتف..." class="flex-1 min-w-[220px] lux-input !h-9">
                            <select onchange="window._v116SetFacFilter(this.value)" class="lux-input !h-9 font-bold">
                                <option value="all" ${facStatusFilter === "all" ? "selected" : ""}>كل المنشآت (${comps.length})</option>
                                <option value="active" ${facStatusFilter === "active" ? "selected" : ""}>🟢 النشطة (${activeCnt})</option>
                                <option value="trial" ${facStatusFilter === "trial" ? "selected" : ""}>🎁 التجريبية (${trialCnt})</option>
                                <option value="suspended" ${facStatusFilter === "suspended" ? "selected" : ""}>🔴 الموقوفة</option>
                            </select>
                        </div>

                        <div class="space-y-2.5">
                            ${list.map(c => {
                                const cid = String(c.id || "");
                                const safeCid = (typeof escAttrJs === "function") ? escAttrJs(cid) : cid.replace(/'/g, "\\'");
                                const isActiveComp = cid === appData.activeCompanyId;
                                const isSusp = c.status === "suspended";
                                const vRec = window._v104FacVaultMap?.[cid] || {};
                                const curEmail = c.ownerEmail || vRec.owner_email || "";
                                const curPass = vRec.facility_password || "";
                                const pInpId = "v104_fpass_" + cid.replace(/[^a-zA-Z0-9_-]/g, "_");
                                const eInpId = "v104_femail_" + cid.replace(/[^a-zA-Z0-9_-]/g, "_");
                                return `
                                <div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--card-bg);border-color:${isActiveComp ? "#0284c7" : (isSusp ? "#e11d48" : "var(--border-col)")};">
                                    <div class="flex flex-wrap items-center justify-between gap-2">
                                        <div class="flex flex-wrap items-center gap-2">
                                            <b class="text-sm">${esc116(c.name)}</b>
                                            ${isActiveComp ? `<span class="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 text-[10px] font-black">المنشأة المفتوحة</span>` : ""}
                                            <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isSusp ? "bg-rose-500/15 text-rose-700" : "bg-emerald-500/15 text-emerald-700"}">${isSusp ? "🔴 موقوفة" : "🟢 نشطة"}</span>
                                            <span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 text-[10px] font-black">${esc116(c.planType || "pro")} • ${c.subscriptionEnd || "مفتوح"}</span>
                                            <span class="text-[11px] font-bold opacity-75 num-mono">👥 ${(c.employees || []).length}${c.maxEmployees ? " / " + c.maxEmployees : ""}</span>
                                        </div>
                                        <span class="text-[10.5px] num-mono opacity-60" dir="ltr">${esc116(cid)}</span>
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                                        <div class="md:col-span-5">
                                            <label class="block text-[10.5px] font-bold opacity-75 mb-0.5">📧 بريد الدخول (Supabase Auth):</label>
                                            <input type="email" id="${eInpId}" value="${esc116(curEmail)}" dir="ltr" placeholder="owner@company.com" class="w-full lux-input !h-9 num-mono text-xs">
                                        </div>
                                        <div class="md:col-span-4">
                                            <label class="block text-[10.5px] font-bold opacity-75 mb-0.5">🔑 كلمة المرور (الخزنة + Auth):</label>
                                            <div class="flex gap-1">
                                                <input type="password" id="${pInpId}" value="${esc116(curPass)}" dir="ltr" placeholder="أدخل أو ولّد كلمة مرور..." class="flex-1 lux-input !h-9 num-mono text-xs">
                                                <button type="button" onclick="toggleV104PassVisibility('${pInpId}', this)" class="btn-lux btn-dark-lux !py-1 !px-2 !text-xs">👁️</button>
                                                <button type="button" onclick="genRandomPassIntoV104('${pInpId}')" class="btn-lux btn-cyan-glass !py-1 !px-2 !text-xs">🎲</button>
                                            </div>
                                        </div>
                                        <div class="md:col-span-3">
                                            <button type="button" onclick="saveSingleFacilityPassFromAdminV104('${safeCid}')" class="w-full btn-lux btn-azure-primary !py-2 !px-3 !text-xs"><span>💾 حفظ وتحديث</span></button>
                                        </div>
                                    </div>

                                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                                        <div class="flex flex-wrap gap-1.5">
                                            <button type="button" onclick="switchCompany('${safeCid}'); closeBasmaOwnerStudioV116(); showToast('🏢 تم فتح منشأة: ${esc116(c.name)}');" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>📂 دخول للمنشأة</span></button>
                                            <button type="button" onclick="closeBasmaOwnerStudioV116(); if(typeof openFacilityEditorModalV76==='function') openFacilityEditorModalV76('${safeCid}');" class="btn-lux btn-ocean-royal !py-1 !px-3 !text-[11px]"><span>✏️ تعديل شامل</span></button>
                                            <button type="button" onclick="if(typeof testFacilityLoginFromAdminV105==='function') testFacilityLoginFromAdminV105('${safeCid}');" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]"><span>🧪 اختبار الدخول</span></button>
                                            <button type="button" onclick="if(typeof copyFacilityCredsV104==='function') copyFacilityCredsV104('${safeCid}');" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]"><span>📋 نسخ الدخول</span></button>
                                            <button type="button" onclick="if(typeof quickExtendFacilityV104==='function') quickExtendFacilityV104('${safeCid}', 30).then(()=>renderOwnerStudioBodyV116());" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]"><span>+30ي</span></button>
                                            <button type="button" onclick="if(typeof quickExtendFacilityV104==='function') quickExtendFacilityV104('${safeCid}', 365).then(()=>renderOwnerStudioBodyV116());" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]"><span>+سنة</span></button>
                                        </div>
                                        <div class="flex flex-wrap gap-1.5">
                                            <button type="button" onclick="if(typeof toggleFacilityStatusV76==='function') toggleFacilityStatusV76('${safeCid}').then(()=>renderOwnerStudioBodyV116());" class="btn-lux ${isSusp ? "btn-emerald-wa" : "btn-basma-advance"} !py-1 !px-3 !text-[11px]"><span>${isSusp ? "▶️ تفعيل" : "⏸️ تعليق"}</span></button>
                                            ${comps.length > 1 ? `<button type="button" onclick="closeBasmaOwnerStudioV116(); if(typeof deleteCompanyEntityV76==='function') deleteCompanyEntityV76('${safeCid}');" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]"><span>🗑️ حذف</span></button>` : ""}
                                        </div>
                                    </div>
                                </div>`;
                            }).join("")}
                        </div>
                    </div>
                `;
                return;
            }

            // ============ TAB 2: FREE TRIAL SIGNUPS CRM ============
            if (studioTab === "trials") {
                const comps = Object.values(appData.companies || {}).filter(c => c.planType === "trial" || String(c.id || "").startsWith("comp_trial_"));
                body.innerHTML = `
                    <div class="v116-sec-card space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h4 class="font-black text-sm text-emerald-700">🎁 المسجّلون الجدد بالتجربة المجانية (10 موظفين • 15 يوماً)</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeBasmaOwnerStudioV116(); openV90AdminControlCenter('trial_signups');" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📊 فتح جدول الإحصائيات التفصيلي</span></button>
                                <button type="button" onclick="if(typeof exportTrialSignupsCsvV109==='function') exportTrialSignupsCsvV109();" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>📥 تصدير CSV</span></button>
                            </div>
                        </div>
                        ${!comps.length ? `<div class="p-6 text-center font-bold opacity-70">لا توجد منشآت تجريبية مسجّلة حتى الآن — ستظهر هنا تلقائياً فور تسجيل أي زائر من صفحة التسجيل المجاني.</div>` : `
                            <div class="space-y-2.5">
                                ${comps.map(c => {
                                    const safeCid = (typeof escAttrJs === "function") ? escAttrJs(c.id) : String(c.id).replace(/'/g, "\\'");
                                    return `
                                    <div class="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                        <div>
                                            <div class="font-black text-sm">${esc116(c.name)} <span class="text-xs font-bold text-amber-700">(${esc116(c.ownerName || "—")})</span></div>
                                            <div class="text-xs opacity-75 num-mono" dir="ltr">${esc116(c.ownerEmail || "—")} • ${esc116(c.ownerPhone || "—")} • ينتهي: ${esc116(c.subscriptionEnd || "—")} • موظفون: ${(c.employees || []).length}/${c.maxEmployees || 10}</div>
                                        </div>
                                        <div class="flex flex-wrap gap-1.5">
                                            <button type="button" onclick="if(typeof openQuickUpgradeTrialModalV109==='function') openQuickUpgradeTrialModalV109('${safeCid}');" class="btn-lux btn-basma-advance !py-1 !px-3 !text-xs"><span>⚡ ترقية لمدفوع</span></button>
                                            <button type="button" onclick="if(typeof sendTrialFollowupWhatsAppV109==='function') sendTrialFollowupWhatsAppV109('${safeCid}');" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-xs"><span>💬 واتساب</span></button>
                                            <button type="button" onclick="switchCompany('${safeCid}'); closeBasmaOwnerStudioV116();" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-xs"><span>📂 دخول</span></button>
                                        </div>
                                    </div>`;
                                }).join("")}
                            </div>
                        `}
                    </div>
                `;
                return;
            }

            // ============ TAB 3: BRAND, COLORS, FONTS, EFFECTS, NAV & CONTACT ============
            if (studioTab === "brand") {
                const ef = d.effects || {};
                const ann = d.announcement || {};
                const nv = d.nav || {};
                body.innerHTML = `
                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>🎨 الهوية العامة، الألوان، الخطوط، والتأثيرات الكريستالية</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div class="md:col-span-2"><label class="block font-bold mb-1">اسم المنصة الرسمي (يظهر بالهيدر والفوتر):</label><input type="text" id="o116_brandName" value="${esc116(d.brandName)}" class="w-full lux-input font-bold"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">الشارة الإنجليزية أسفل الشعار:</label><input type="text" id="o116_brandSub" value="${esc116(d.brandSub)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">الوصف الرسمي في الفوتر:</label><input type="text" id="o116_founderLine" value="${esc116(d.founderLine)}" class="w-full lux-input"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">نص الحقوق المحفوظة (اتركه فارغاً للتلقائي):</label><input type="text" id="o116_copyrightText" value="${esc116(d.copyrightText || "")}" class="w-full lux-input"></div>

                            <div>
                                <label class="block font-bold mb-1">الثيم الافتراضي للزوار:</label>
                                <select id="o116_theme" class="w-full lux-input font-bold">
                                    <option value="mist-sky" ${d.theme === "mist-sky" ? "selected" : ""}>☀️ Windows 11 نهاري (Mica Light)</option>
                                    <option value="midnight-azure" ${d.theme === "midnight-azure" ? "selected" : ""}>🌙 منتصف الليل (Mica Dark)</option>
                                    <option value="deep-sapphire" ${d.theme === "deep-sapphire" ? "selected" : ""}>💎 الياقوتي الملكي (Sapphire)</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">الخط العربي الرسمي للموقع:</label>
                                <select id="o116_fontFamily" class="w-full lux-input font-bold">
                                    ${["Tajawal", "Cairo", "Almarai", "IBM Plex Sans Arabic", "Readex Pro", "Alexandria"].map(f => `<option value="${f}" ${d.fontFamily === f ? "selected" : ""}>${f}</option>`).join("")}
                                </select>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">اللون الأساسي (Accent):</label>
                                <div class="flex gap-2 items-center"><input type="color" id="o116_accentColor" value="${esc116(d.accentColor || "#0067c0")}" class="h-10 w-14 rounded cursor-pointer"><span class="num-mono text-xs">${esc116(d.accentColor || "#0067c0")}</span></div>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">اللون الذهبي (CTA) + مقياس الخط %:</label>
                                <div class="flex gap-2 items-center">
                                    <input type="color" id="o116_goldColor" value="${esc116(d.goldColor || "#d97706")}" class="h-10 w-12 rounded cursor-pointer">
                                    <input type="number" id="o116_fontScale" min="85" max="120" value="${Number(d.fontScale) || 100}" class="flex-1 lux-input num-mono text-center" title="مقياس الخط %">
                                </div>
                            </div>
                        </div>

                        <div class="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2">
                            <label class="p-2.5 rounded-xl border flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" id="o116_ef_bloom" ${ef.bloomBg !== false ? "checked" : ""}><span>🌸 خلفية Bloom المتحركة</span></label>
                            <label class="p-2.5 rounded-xl border flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" id="o116_ef_reveal" ${ef.revealGlow !== false ? "checked" : ""}><span>✨ وميض Reveal Highlight</span></label>
                            <label class="p-2.5 rounded-xl border flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" id="o116_ef_shimmer" ${ef.goldShimmer !== false ? "checked" : ""}><span>🌟 بريق العنوان الذهبي</span></label>
                            <label class="p-2.5 rounded-xl border flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" id="o116_ef_mascot" ${ef.mascotEnabled !== false ? "checked" : ""}><span>🤖 المساعد الذكي «بصمة»</span></label>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title">
                            <span>📣 الشريط الإعلاني العلوي (اختياري)</span>
                            <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" id="o116_ann_on" ${ann.enabled ? "checked" : ""}><span>تفعيل وإظهار الشريط</span></label>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            <div class="md:col-span-2"><label class="block font-bold mb-1">نص الإعلان:</label><input type="text" id="o116_ann_txt" value="${esc116(ann.text || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">كود الخصم:</label><input type="text" id="o116_ann_code" value="${esc116(ann.code || "")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رابط عند الضغط:</label><input type="text" id="o116_ann_url" value="${esc116(ann.linkUrl || "./pricing.html")}" dir="ltr" class="w-full lux-input num-mono"></div>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>🧭 مسميات وإظهار أزرار شريط التنقّل العلوي</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                            <div><label class="block font-bold mb-1">زر الرئيسية:</label><input type="text" id="o116_nav_home" value="${esc116(nv.home || "الرئيسية")}" class="w-full lux-input"></div>
                            <div><label class="flex justify-between font-bold mb-1"><span>زر الخدمات:</span><input type="checkbox" id="o116_nav_show_srv" ${nv.showServices !== false ? "checked" : ""}></label><input type="text" id="o116_nav_services" value="${esc116(nv.services || "الخدمات")}" class="w-full lux-input"></div>
                            <div><label class="flex justify-between font-bold mb-1"><span>زر الأسعار:</span><input type="checkbox" id="o116_nav_show_pr" ${nv.showPricing !== false ? "checked" : ""}></label><input type="text" id="o116_nav_pricing" value="${esc116(nv.pricing || "الأسعار")}" class="w-full lux-input"></div>
                            <div><label class="flex justify-between font-bold mb-1"><span>زر التجربة:</span><input type="checkbox" id="o116_nav_show_reg" ${nv.showRegister !== false ? "checked" : ""}></label><input type="text" id="o116_nav_register" value="${esc116(nv.register || "التجربة المجانية")}" class="w-full lux-input"></div>
                            <div><label class="flex justify-between font-bold mb-1"><span>زر الدخول:</span><input type="checkbox" id="o116_nav_show_log" ${nv.showLogin !== false ? "checked" : ""}></label><input type="text" id="o116_nav_login" value="${esc116(nv.login || "دخول المشتركين")}" class="w-full lux-input"></div>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>📞 أرقام التواصل، الإيميلات الرسمية، وروابط السوشيال ميديا الـ 6</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                            <div><label class="block font-bold mb-1">واتساب (دولي بدون +):</label><input type="text" id="o116_wa" value="${esc116(d.whatsappPhone)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رقم الهاتف المعروض:</label><input type="text" id="o116_phone" value="${esc116(d.displayPhone)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">بريد الاستفسارات:</label><input type="email" id="o116_infoEmail" value="${esc116(d.infoEmail)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">بريد الدعم الفني:</label><input type="email" id="o116_supEmail" value="${esc116(d.supportEmail)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">بريد الإدارة:</label><input type="email" id="o116_alaaEmail" value="${esc116(d.founderEmail)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">فيسبوك:</label><input type="text" id="o116_fb" value="${esc116(d.facebookUrl || "")}" dir="ltr" placeholder="https://facebook.com/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">إنستغرام:</label><input type="text" id="o116_ig" value="${esc116(d.instagramUrl || "")}" dir="ltr" placeholder="https://instagram.com/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">يوتيوب:</label><input type="text" id="o116_yt" value="${esc116(d.youtubeUrl || "")}" dir="ltr" placeholder="https://youtube.com/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">تيليغرام:</label><input type="text" id="o116_tg" value="${esc116(d.telegramUrl || "")}" dir="ltr" placeholder="https://t.me/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">لينكدإن:</label><input type="text" id="o116_li" value="${esc116(d.linkedinUrl || "")}" dir="ltr" placeholder="https://linkedin.com/..." class="w-full lux-input num-mono"></div>
                        </div>
                    </div>
                `;
                return;
            }

            // ============ TAB 4: HOME PAGE (HERO + MEDALLION + 4 GATEWAYS) ============
            if (studioTab === "home") {
                const h = d.home || DEFAULT_SITE_CFG_V116.home;
                body.innerHTML = `
                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>🏠 بانر الهيرو الرئيسي (index.html)</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div><label class="block font-bold mb-1">الشارة العلوية (عربي):</label><input type="text" id="o116_h_pillAr" value="${esc116(h.pillAr)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">الشارة العلوية (إنجليزي):</label><input type="text" id="o116_h_pillEn" value="${esc116(h.pillEn)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">السطر التمهيدي السماوي:</label><input type="text" id="o116_h_kicker" value="${esc116(h.kickerAr)}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">العنوان الرئيسي الذهبي المتوهّج (H1):</label><input type="text" id="o116_h_title" value="${esc116(h.titleMain)}" class="w-full lux-input font-black"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">السطر الفرعي الإنجليزي:</label><input type="text" id="o116_h_subEn" value="${esc116(h.subEn)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">فقرة الوصف الرئيسية:</label><textarea id="o116_h_lead" rows="2" class="w-full lux-input !h-auto py-2">${esc116(h.leadAr)}</textarea></div>
                            <div><label class="block font-bold mb-1">نص الزر الذهبي الرئيسي:</label><input type="text" id="o116_h_btn1Txt" value="${esc116(h.primaryBtnText)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">رابط الزر الذهبي:</label><input type="text" id="o116_h_btn1Url" value="${esc116(h.primaryBtnUrl)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">نص الزر الثانوي:</label><input type="text" id="o116_h_btn2Txt" value="${esc116(h.secondaryBtnText)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">رابط الزر الثانوي:</label><input type="text" id="o116_h_btn2Url" value="${esc116(h.secondaryBtnUrl)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">نقاط الشريط السفلي للهيرو (كل نقطة في سطر):</label><textarea id="o116_h_meta" rows="3" class="w-full lux-input !h-auto py-1.5">${esc116((h.metaBullets || []).join("\n"))}</textarea></div>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>👆 بطاقة البصمة المتحركة داخل الهيرو</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            <div><label class="block font-bold mb-1">العنوان الإنجليزي العلوي:</label><input type="text" id="o116_h_fpSuite" value="${esc116(h.fpSuiteEn)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">الاسم العربي:</label><input type="text" id="o116_h_fpTitle" value="${esc116(h.fpTitleAr)}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">سطر المنصات الإنجليزي:</label><input type="text" id="o116_h_fpPlat" value="${esc116(h.fpPlatformsEn)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">نص زر العرض المرئي:</label><input type="text" id="o116_h_fpVidBtn" value="${esc116(h.fpVideoBtnText)}" class="w-full lux-input"></div>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>🧭 بطاقات البوابات الأربع أسفل الهيرو</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <div><label class="block font-bold mb-1">شارة القسم:</label><input type="text" id="o116_h_dEye" value="${esc116(h.destEyebrow)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">العنوان العربي:</label><input type="text" id="o116_h_dTitle" value="${esc116(h.destTitle)}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">الوصف الإنجليزي:</label><input type="text" id="o116_h_dSubEn" value="${esc116(h.destSubEn)}" dir="ltr" class="w-full lux-input num-mono"></div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            ${(h.gateways || []).map((g, i) => `
                                <div class="p-3 rounded-xl border space-y-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <div class="flex items-center justify-between">
                                        <b class="text-sky-700">البطاقة #${i + 1}</b>
                                        <label class="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"><input type="checkbox" id="o116_gw_on_${i}" ${g.enabled !== false ? "checked" : ""}><span>إظهار</span></label>
                                    </div>
                                    <div class="grid grid-cols-4 gap-2">
                                        <input type="text" id="o116_gw_ic_${i}" value="${esc116(g.icon)}" class="lux-input text-center" title="الأيقونة">
                                        <input type="text" id="o116_gw_tag_${i}" value="${esc116(g.tagEn)}" dir="ltr" class="col-span-2 lux-input num-mono" placeholder="EN TAG">
                                        <input type="color" id="o116_gw_col_${i}" value="${esc116(g.accent || "#0067c0")}" class="h-10 w-full rounded cursor-pointer">
                                    </div>
                                    <input type="text" id="o116_gw_tit_${i}" value="${esc116(g.title)}" class="w-full lux-input font-bold" placeholder="عنوان البطاقة">
                                    <textarea id="o116_gw_dsc_${i}" rows="2" class="w-full lux-input !h-auto py-1.5">${esc116(g.desc)}</textarea>
                                    <div class="grid grid-cols-2 gap-2">
                                        <input type="text" id="o116_gw_lnk_${i}" value="${esc116(g.linkText)}" class="lux-input" placeholder="نص الرابط السفلي">
                                        <input type="text" id="o116_gw_url_${i}" value="${esc116(g.url)}" dir="ltr" class="lux-input num-mono" placeholder="./services.html">
                                    </div>
                                </div>
                            `).join("")}
                        </div>
                    </div>
                `;
                return;
            }

            // ============ TAB 5: SERVICES, APPS DOWNLOADS & VIDEO ============
            if (studioTab === "services") {
                const sp = d.servicesPage || DEFAULT_SITE_CFG_V116.servicesPage;
                const wc = sp.winCard || DEFAULT_SITE_CFG_V116.servicesPage.winCard;
                const ac = sp.apkCard || DEFAULT_SITE_CFG_V116.servicesPage.apkCard;
                const vd = d.video || DEFAULT_SITE_CFG_V116.video;
                body.innerHTML = `
                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>⚙️ ترويسة صفحة الخدمات والتطبيقات (services.html)</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div><label class="block font-bold mb-1">الشارة العلوية:</label><input type="text" id="o116_s_eye" value="${esc116(sp.eyebrow)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">العنوان الرئيسي:</label><input type="text" id="o116_s_title" value="${esc116(sp.title)}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">السطر الإنجليزي:</label><input type="text" id="o116_s_subEn" value="${esc116(sp.subEn)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">المقدمة العربية:</label><input type="text" id="o116_s_intro" value="${esc116(sp.intro)}" class="w-full lux-input"></div>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title">
                            <span>🧩 بطاقات الوحدات والميزات (${(sp.features || []).length})</span>
                            <button type="button" onclick="ownerAddServiceFeatureV116()" class="btn-lux btn-azure-primary !py-1 !px-3 !text-xs"><span>➕ إضافة ميزة</span></button>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            ${(sp.features || []).map((f, i) => `
                                <div class="p-3 rounded-xl border space-y-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <div class="flex items-center justify-between">
                                        <b class="text-sky-700">وحدة #${i + 1}</b>
                                        <button type="button" onclick="ownerDelServiceFeatureV116(${i})" class="btn-lux btn-crimson-lux !py-0.5 !px-2 !text-[10.5px]">حذف</button>
                                    </div>
                                    <div class="grid grid-cols-4 gap-2">
                                        <input type="text" id="o116_sf_ic_${i}" value="${esc116(f.icon)}" class="lux-input text-center">
                                        <input type="text" id="o116_sf_tag_${i}" value="${esc116(f.tagEn)}" dir="ltr" class="col-span-2 lux-input num-mono">
                                        <input type="color" id="o116_sf_col_${i}" value="${esc116(f.color || "#0078d4")}" class="h-10 w-full rounded cursor-pointer">
                                    </div>
                                    <input type="text" id="o116_sf_tit_${i}" value="${esc116(f.title)}" class="w-full lux-input font-bold">
                                    <textarea id="o116_sf_dsc_${i}" rows="2" class="w-full lux-input !h-auto py-1.5">${esc116(f.desc)}</textarea>
                                </div>
                            `).join("")}
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div class="v116-sec-card space-y-2">
                            <div class="v116-sec-title"><span>💻 بطاقة تحميل برنامج Windows (.exe)</span></div>
                            <input type="text" id="o116_win_url" value="${esc116(d.winExeUrl || "")}" dir="ltr" placeholder="رابط التحميل المباشر لـ Basma-HR-Setup.exe" class="w-full lux-input num-mono">
                            <div class="grid grid-cols-2 gap-2">
                                <input type="text" id="o116_win_tag" value="${esc116(wc.tagEn)}" dir="ltr" class="lux-input num-mono">
                                <input type="text" id="o116_win_ver" value="${esc116(wc.version)}" dir="ltr" class="lux-input num-mono">
                            </div>
                            <input type="text" id="o116_win_tit" value="${esc116(wc.title)}" class="w-full lux-input font-bold">
                            <textarea id="o116_win_dsc" rows="2" class="w-full lux-input !h-auto py-1.5">${esc116(wc.desc)}</textarea>
                            <textarea id="o116_win_bul" rows="3" class="w-full lux-input !h-auto py-1.5" placeholder="كل ميزة في سطر">${esc116((wc.bullets || []).join("\n"))}</textarea>
                            <input type="text" id="o116_win_btn" value="${esc116(wc.btnText)}" class="w-full lux-input">
                        </div>

                        <div class="v116-sec-card space-y-2">
                            <div class="v116-sec-title"><span>📲 بطاقة تحميل تطبيق الأندرويد (.apk)</span></div>
                            <input type="text" id="o116_apk_url" value="${esc116(d.apkUrl || "")}" dir="ltr" placeholder="رابط التحميل المباشر لـ basma-hr.apk" class="w-full lux-input num-mono">
                            <div class="grid grid-cols-2 gap-2">
                                <input type="text" id="o116_apk_tag" value="${esc116(ac.tagEn)}" dir="ltr" class="lux-input num-mono">
                                <input type="text" id="o116_apk_ver" value="${esc116(ac.version)}" dir="ltr" class="lux-input num-mono">
                            </div>
                            <input type="text" id="o116_apk_tit" value="${esc116(ac.title)}" class="w-full lux-input font-bold">
                            <textarea id="o116_apk_dsc" rows="2" class="w-full lux-input !h-auto py-1.5">${esc116(ac.desc)}</textarea>
                            <textarea id="o116_apk_bul" rows="3" class="w-full lux-input !h-auto py-1.5" placeholder="كل ميزة في سطر">${esc116((ac.bullets || []).join("\n"))}</textarea>
                            <input type="text" id="o116_apk_btn" value="${esc116(ac.btnText)}" class="w-full lux-input">
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-2.5">
                        <div class="v116-sec-title">
                            <span>🎬 نافذة العرض المرئي (MP4 / YouTube / Vimeo / Drive)</span>
                            <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" id="o116_vid_on" ${vd.enabled !== false ? "checked" : ""}><span>إظهار قسم الفيديو</span></label>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div><label class="block font-bold mb-1">رابط الفيديو:</label><input type="text" id="o116_vid_url" value="${esc116(vd.url || "")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">صورة الغلاف (Poster):</label><input type="text" id="o116_vid_poster" value="${esc116(vd.posterUrl || "")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">عنوان الفيديو:</label><input type="text" id="o116_vid_tit" value="${esc116(vd.title || "")}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">الوصف:</label><input type="text" id="o116_vid_sub" value="${esc116(vd.subtitle || "")}" class="w-full lux-input"></div>
                        </div>
                    </div>
                `;
                return;
            }

            // ============ TAB 6: PRICING, FREE TRIAL CARD, PAID PLANS & COUPONS ============
            if (studioTab === "pricing") {
                const pr = d.pricing || DEFAULT_SITE_CFG_V116.pricing;
                const ft = pr.freeTrial || DEFAULT_SITE_CFG_V116.pricing.freeTrial;
                const cpnLines = (pr.coupons || []).map(c => `${c.code} | ${c.percent} | ${c.label || ""}`).join("\n");
                body.innerHTML = `
                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title">
                            <span>💎 الإعدادات العامة لصفحة الأسعار (pricing.html)</span>
                            <label class="inline-flex items-center gap-2 text-xs cursor-pointer"><input type="checkbox" id="o116_pr_show" ${pr.showPrices !== false ? "checked" : ""}><span>إظهار الأرقام السعرية</span></label>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            <div><label class="block font-bold mb-1">الشارة:</label><input type="text" id="o116_pr_eye" value="${esc116(pr.eyebrow || "")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">العنوان:</label><input type="text" id="o116_pr_title" value="${esc116(pr.title || "")}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">العملة:</label><input type="text" id="o116_pr_cur" value="${esc116(pr.currency || "$")}" class="w-full lux-input num-mono text-center font-bold"></div>
                            <div><label class="block font-bold mb-1">نسبة التوفير السنوي (%):</label><input type="number" id="o116_pr_ypct" value="${Number(pr.yearlyDiscountPct) || 20}" class="w-full lux-input num-mono text-center"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">السطر الإنجليزي:</label><input type="text" id="o116_pr_subEn" value="${esc116(pr.subEn || "")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">الوصف العربي:</label><input type="text" id="o116_pr_sub" value="${esc116(pr.subtitle || "")}" class="w-full lux-input"></div>
                        </div>
                        <div>
                            <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                                <label class="font-bold">🏷️ أكواد الخصم (كل كود بسطر: CODE | النسبة | الوصف):</label>
                                <button type="button" onclick="if(typeof copyV98CouponShareLink==='function') copyV98CouponShareLink('${esc116((pr.coupons?.[0]?.code) || "BASMA20")}');" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-xs">🔗 نسخ رابط الخصم</button>
                            </div>
                            <textarea id="o116_pr_cpn" rows="2" dir="ltr" class="w-full lux-input !h-auto py-1.5 num-mono">${esc116(cpnLines)}</textarea>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-2.5">
                        <div class="v116-sec-title">
                            <span>🎁 بطاقة التجربة المجانية (تظهر أول بطاقة في صفحة الأسعار)</span>
                            <label class="inline-flex items-center gap-1.5 text-xs cursor-pointer"><input type="checkbox" id="o116_ft_on" ${ft.enabled !== false ? "checked" : ""}><span>إظهار البطاقة</span></label>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2">
                            <input type="text" id="o116_ft_rib" value="${esc116(ft.ribbon)}" placeholder="الشريط العلوي" class="lux-input">
                            <input type="text" id="o116_ft_tier" value="${esc116(ft.tierEn)}" dir="ltr" placeholder="EN TIER" class="lux-input num-mono">
                            <input type="text" id="o116_ft_name" value="${esc116(ft.name)}" placeholder="اسم الباقة" class="lux-input font-bold">
                            <input type="text" id="o116_ft_sub" value="${esc116(ft.sub)}" placeholder="الوصف المختصر" class="lux-input">
                            <input type="text" id="o116_ft_price" value="${esc116(ft.priceLabel)}" dir="ltr" placeholder="$0" class="lux-input num-mono">
                            <input type="text" id="o116_ft_per" value="${esc116(ft.periodLabel)}" placeholder="/ 15 يوماً" class="lux-input">
                            <input type="text" id="o116_ft_lim" value="${esc116(ft.empLimit)}" placeholder="حتى 10 موظفين" class="lux-input">
                            <input type="text" id="o116_ft_cta" value="${esc116(ft.ctaText)}" placeholder="نص الزر" class="lux-input">
                        </div>
                        <textarea id="o116_ft_feats" rows="3" class="w-full lux-input !h-auto py-1.5" placeholder="ميزات التجربة المجانية (سطر لكل ميزة)">${esc116((ft.features || []).join("\n"))}</textarea>
                    </div>

                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title">
                            <span>💳 الباقات المدفوعة (${(pr.plans || []).length})</span>
                            <button type="button" onclick="ownerAddPaidPlanV116()" class="btn-lux btn-azure-primary !py-1 !px-3 !text-xs"><span>➕ إضافة باقة جديدة</span></button>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                            ${(pr.plans || []).map((pl, i) => `
                                <div class="p-3 rounded-xl border space-y-2" style="background:var(--card-bg);border-color:${pl.popular ? "#f59e0b" : "var(--border-col)"};">
                                    <div class="flex items-center justify-between gap-2">
                                        <b class="text-sky-700">باقة #${i + 1}</b>
                                        <div class="flex items-center gap-2">
                                            <label class="inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"><input type="checkbox" id="o116_pl_pop_${i}" ${pl.popular ? "checked" : ""}><span>⭐ مميزة</span></label>
                                            ${(pr.plans || []).length > 1 ? `<button type="button" onclick="ownerDelPaidPlanV116(${i})" class="btn-lux btn-crimson-lux !py-0.5 !px-2 !text-[10px]">حذف</button>` : ""}
                                        </div>
                                    </div>
                                    <input type="text" id="o116_pl_tier_${i}" value="${esc116(pl.tierEn || "")}" dir="ltr" placeholder="EN TIER LABEL" class="w-full lux-input num-mono">
                                    <input type="text" id="o116_pl_name_${i}" value="${esc116(pl.name)}" placeholder="اسم الباقة" class="w-full lux-input font-bold">
                                    <input type="text" id="o116_pl_sub_${i}" value="${esc116(pl.sub || "")}" placeholder="وصف مختصر" class="w-full lux-input">
                                    <div class="grid grid-cols-2 gap-2">
                                        <div><label class="text-[10px] font-bold">شهري:</label><input type="number" id="o116_pl_m_${i}" value="${Number(pl.monthlyPrice) || 0}" class="w-full lux-input num-mono"></div>
                                        <div><label class="text-[10px] font-bold">سنوي:</label><input type="number" id="o116_pl_y_${i}" value="${Number(pl.yearlyPrice) || 0}" class="w-full lux-input num-mono"></div>
                                    </div>
                                    <div class="grid grid-cols-2 gap-2">
                                        <input type="text" id="o116_pl_lim_${i}" value="${esc116(pl.empLimit || "")}" placeholder="حد الموظفين" class="lux-input">
                                        <input type="text" id="o116_pl_bdg_${i}" value="${esc116(pl.badge || "")}" placeholder="شارة الشريط" class="lux-input">
                                    </div>
                                    <input type="text" id="o116_pl_cta_${i}" value="${esc116(pl.ctaText || "")}" placeholder="نص زر الطلب" class="w-full lux-input">
                                    <textarea id="o116_pl_fts_${i}" rows="4" class="w-full lux-input !h-auto py-1.5" placeholder="ميزة في كل سطر">${esc116((pl.features || []).join("\n"))}</textarea>
                                </div>
                            `).join("")}
                        </div>
                    </div>
                `;
                return;
            }

            // ============ TAB 7: REGISTER, LOGIN, MASCOT AI, MAINTENANCE & CUSTOM CSS ============
            if (studioTab === "auth_pages") {
                const rg = d.registerPage || DEFAULT_SITE_CFG_V116.registerPage;
                const lg = d.loginPage || DEFAULT_SITE_CFG_V116.loginPage;
                const ms = d.mascot || DEFAULT_SITE_CFG_V116.mascot;
                const mnt = d.maintenance || {};
                body.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div class="v116-sec-card space-y-2">
                            <div class="v116-sec-title"><span>🎁 صفحة التسجيل المجاني (register.html)</span></div>
                            <input type="text" id="o116_rg_eye" value="${esc116(rg.eyebrow)}" dir="ltr" class="w-full lux-input num-mono" placeholder="EN EYEBROW">
                            <input type="text" id="o116_rg_atit" value="${esc116(rg.asideTitle)}" class="w-full lux-input font-bold" placeholder="عنوان اللوحة الجانبية">
                            <textarea id="o116_rg_adsc" rows="2" class="w-full lux-input !h-auto py-1.5">${esc116(rg.asideDesc)}</textarea>
                            <textarea id="o116_rg_perks" rows="4" class="w-full lux-input !h-auto py-1.5" placeholder="المزايا الأربع (سطر لكل ميزة)">${esc116((rg.perks || []).join("\n"))}</textarea>
                            <input type="text" id="o116_rg_subEn" value="${esc116(rg.formSubEn)}" dir="ltr" class="w-full lux-input num-mono">
                            <input type="text" id="o116_rg_tit" value="${esc116(rg.formTitle)}" class="w-full lux-input font-bold">
                            <input type="text" id="o116_rg_sub" value="${esc116(rg.formSub)}" class="w-full lux-input">
                            <input type="text" id="o116_rg_btn" value="${esc116(rg.submitText)}" class="w-full lux-input">
                        </div>

                        <div class="v116-sec-card space-y-2">
                            <div class="v116-sec-title"><span>🔐 صفحة دخول المشتركين (login.html)</span></div>
                            <input type="text" id="o116_lg_eye" value="${esc116(lg.eyebrow)}" dir="ltr" class="w-full lux-input num-mono" placeholder="EN EYEBROW">
                            <input type="text" id="o116_lg_atit" value="${esc116(lg.asideTitle)}" class="w-full lux-input font-bold">
                            <textarea id="o116_lg_adsc" rows="2" class="w-full lux-input !h-auto py-1.5">${esc116(lg.asideDesc)}</textarea>
                            <textarea id="o116_lg_perks" rows="3" class="w-full lux-input !h-auto py-1.5" placeholder="النقاط الجانبية (سطر لكل نقطة)">${esc116((lg.perks || []).join("\n"))}</textarea>
                            <input type="text" id="o116_lg_subEn" value="${esc116(lg.formSubEn)}" dir="ltr" class="w-full lux-input num-mono">
                            <input type="text" id="o116_lg_tit" value="${esc116(lg.formTitle)}" class="w-full lux-input font-bold">
                            <input type="text" id="o116_lg_sub" value="${esc116(lg.formSub)}" class="w-full lux-input">
                            <input type="text" id="o116_lg_btn" value="${esc116(lg.submitText)}" class="w-full lux-input">
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-2.5">
                        <div class="v116-sec-title"><span>🤖 المساعد الذكي «بصمة» (شخصية البصمة المتحركة)</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div><label class="block font-bold mb-1">اسم المساعد:</label><input type="text" id="o116_ms_name" value="${esc116(ms.name)}" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-bold mb-1">الوصف المختصر:</label><input type="text" id="o116_ms_sub" value="${esc116(ms.sub)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">رسالة الترحيب الأولى عند فتح المحادثة:</label><textarea id="o116_ms_wel" rows="3" class="w-full lux-input !h-auto py-1.5">${esc116(ms.welcome)}</textarea></div>
                            <div><label class="block font-bold mb-1">الفقاعات العائمة المتغيّرة (سطر لكل جملة):</label><textarea id="o116_ms_bub" rows="3" class="w-full lux-input !h-auto py-1.5">${esc116((ms.bubbles || []).join("\n"))}</textarea></div>
                        </div>
                    </div>

                    <div class="v116-sec-card space-y-2.5">
                        <div class="v116-sec-title">
                            <span>🛠️ شريط تنبيه/صيانة طارئة + CSS مخصّص متقدم</span>
                            <div class="flex items-center gap-3">
                                <label class="inline-flex items-center gap-1.5 text-xs cursor-pointer"><input type="checkbox" id="o116_mnt_on" ${mnt.enabled ? "checked" : ""}><span>تفعيل شريط الصيانة</span></label>
                                <button type="button" onclick="ownerResetSiteDefaultsV116()" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-xs"><span>↺ استعادة الافتراضي</span></button>
                            </div>
                        </div>
                        <input type="text" id="o116_mnt_txt" value="${esc116(mnt.text || "")}" placeholder="رسالة شريط الصيانة أو التنبيه الطارئ..." class="w-full lux-input">
                        <div>
                            <label class="block font-bold mb-1">كود CSS مخصّص (اختياري — يُحقن في كل صفحات الموقع لتعديل أي تفصيل دقيق):</label>
                            <textarea id="o116_custom_css" rows="4" dir="ltr" placeholder="/* مثال: .hero-h1 { font-size: 48px; } */" class="w-full lux-input !h-auto py-2 num-mono">${esc116(d.customCss || "")}</textarea>
                        </div>
                    </div>
                `;
                return;
            }

            // ============ TAB 8: SECURITY, SERVER ACCOUNTS & FULL BACKUPS ============
            if (studioTab === "security") {
                const srvInfo = window._v116ServerOwnerInfo || {};
                const curEmail = srvInfo.email || (typeof basmaAuthSessionV75 !== "undefined" ? basmaAuthSessionV75?.user?.email : "") || "—";
                body.innerHTML = `
                    <div class="v116-sec-card space-y-3">
                        <div class="v116-sec-title"><span>👑 حالة صلاحية المالك الرئيسي (Server RLS Verified)</span></div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-bold">
                            <div class="p-3 rounded-xl border" style="background:var(--card-bg);border-color:var(--border-col);">📧 البريد الموثّق:<div class="num-mono text-sky-700 mt-1" dir="ltr">${esc116(curEmail)}</div></div>
                            <div class="p-3 rounded-xl border" style="background:var(--card-bg);border-color:var(--border-col);">🛡️ الدور الخادمي:<div class="text-emerald-700 mt-1">Platform Owner (company_id = NULL)</div></div>
                            <div class="p-3 rounded-xl border" style="background:var(--card-bg);border-color:var(--border-col);">🔒 حالة القفل:<div class="text-emerald-700 mt-1">الزر واللوحة مخفيان 100% عن العملاء</div></div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div class="v116-sec-card space-y-2.5">
                            <div class="v116-sec-title"><span>🔐 أمان الحساب وإدارة مستخدمي السيرفر</span></div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeBasmaOwnerStudioV116(); openChangePasswordModal();" class="btn-lux btn-azure-primary !py-2 !px-4 !text-xs"><span>🔑 تغيير كلمة مرور حسابي</span></button>
                                <button type="button" onclick="closeBasmaOwnerStudioV116(); openV90AdminControlCenter('security');" class="btn-lux btn-ocean-royal !py-2 !px-4 !text-xs"><span>👥 إدارة حسابات Supabase Auth</span></button>
                                <button type="button" onclick="closeBasmaOwnerStudioV116(); openV90AdminControlCenter('branding');" class="btn-lux btn-dark-lux !py-2 !px-4 !text-xs"><span>🎨 هوية المنصة الداخلية</span></button>
                            </div>
                        </div>

                        <div class="v116-sec-card space-y-2.5">
                            <div class="v116-sec-title"><span>☁️ النسخ الاحتياطي الشامل لكل قاعدة البيانات</span></div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="if(typeof exportFullBasmaBackup==='function') exportFullBasmaBackup();" class="btn-lux btn-emerald-wa !py-2 !px-4 !text-xs"><span>📥 تحميل نسخة كاملة (JSON)</span></button>
                                <button type="button" onclick="if(typeof openSupabaseBackupsModal==='function') { closeBasmaOwnerStudioV116(); openSupabaseBackupsModal(); }" class="btn-lux btn-cyan-glass !py-2 !px-4 !text-xs"><span>☁️ لقطات Supabase</span></button>
                                <button type="button" onclick="pullFromCloud(true)" class="btn-lux btn-dark-lux !py-2 !px-4 !text-xs"><span>🔄 مزامنة فورية</span></button>
                            </div>
                        </div>
                    </div>
                `;
            }
        }

        window._v116SetFacSearch = function(v) {
            facSearchQ = String(v || "");
            renderOwnerStudioBodyV116();
            const inp = document.getElementById("v116FacSearch");
            if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        };
        window._v116SetFacFilter = function(v) {
            facStatusFilter = v || "all";
            renderOwnerStudioBodyV116();
        };

        // اختصار لوحة مفاتيح سري للمالك فقط (Ctrl + Shift + Alt + B)
        window.addEventListener("keydown", (ev) => {
            if (ev.ctrlKey && ev.shiftKey && ev.altKey && ev.key.toLowerCase() === "b") {
                if (window.isStrictPlatformOwnerV116()) {
                    ev.preventDefault();
                    window.openBasmaOwnerStudioV116("facilities");
                }
            }
        });

        // ربط التحديث التلقائي للزر الحصري مع جميع دوال العرض والداشبورد والتبديل والمزامنة (حتى لا يُمسح الزر أبداً)
        const _v116OrigRenderDash = window.renderSmartIndexDashboardV90;
        if (typeof _v116OrigRenderDash === "function") {
            window.renderSmartIndexDashboardV90 = function() {
                const res = _v116OrigRenderDash.apply(this, arguments);
                syncOwnerExclusiveEntryButtonsV116();
                return res;
            };
        }
        const _v116OrigSwitchTab = window.switchTab;
        if (typeof _v116OrigSwitchTab === "function") {
            window.switchTab = function() {
                const res = _v116OrigSwitchTab.apply(this, arguments);
                syncOwnerExclusiveEntryButtonsV116();
                return res;
            };
        }
        const _v116OrigMobSheet = window.openV97MobileMoreSheet;
        if (typeof _v116OrigMobSheet === "function") {
            window.openV97MobileMoreSheet = function() {
                const res = _v116OrigMobSheet.apply(this, arguments);
                syncOwnerExclusiveEntryButtonsV116();
                return res;
            };
        }
        const _v116OrigRenderAll = window.renderAllViews;
        if (typeof _v116OrigRenderAll === "function") {
            window.renderAllViews = function() {
                const res = _v116OrigRenderAll.apply(this, arguments);
                syncOwnerExclusiveEntryButtonsV116();
                return res;
            };
        }
        const _v116OrigComplete = window.completeUnifiedLogin;
        if (typeof _v116OrigComplete === "function") {
            window.completeUnifiedLogin = function() {
                const res = _v116OrigComplete.apply(this, arguments);
                ownerServerVerified = null;
                syncOwnerExclusiveEntryButtonsV116();
                setTimeout(syncOwnerExclusiveEntryButtonsV116, 120);
                verifyOwnerWithServerV116();
                return res;
            };
        }
        const _v116OrigPull = window.pullFromCloud;
        if (typeof _v116OrigPull === "function") {
            window.pullFromCloud = async function() {
                const res = await _v116OrigPull.apply(this, arguments);
                if (res === true && typeof isLoggedIn !== "undefined" && isLoggedIn) {
                    syncOwnerExclusiveEntryButtonsV116();
                    if (ownerServerVerified === null) verifyOwnerWithServerV116();
                }
                return res;
            };
        }
        const _v116OrigLock = window.lockSystem;
        if (typeof _v116OrigLock === "function") {
            window.lockSystem = async function() {
                ownerServerVerified = false;
                syncOwnerExclusiveEntryButtonsV116();
                return await _v116OrigLock.apply(this, arguments);
            };
        }

        // فحص دوري خفيف خلال الثواني الأولى للاتصالات البطيئة (يتوقف فور ظهور الزر أو التحقق الخادمي)
        [600, 1600, 3200].forEach(ms => {
            setTimeout(() => {
                syncOwnerExclusiveEntryButtonsV116();
                if (typeof isLoggedIn !== "undefined" && isLoggedIn && ownerServerVerified === null) {
                    verifyOwnerWithServerV116();
                }
            }, ms);
        });
    } catch (err) {
        console.error("[Basma v116 Owner Command Studio warning]", err);
    }
})();
