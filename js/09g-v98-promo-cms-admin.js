// ==================== حزمة الترقية v98: لوحة التحكم الشاملة بواجهة promo.html داخل لوحة الإدارة ====================
// • تضيف تبويب «🌐 واجهة Promo» داخل لوحة الإدارة الشاملة (openV90AdminControlCenter) للتحكم الكامل بكل تفاصيل promo.html
// • مزامنة فورية إلى جدول basma_promo_config في Supabase عبر RPC المحمية basma_save_promo_config + حفظ احتياطي داخل appData و localStorage
(function initBasmaV98PromoCmsAdmin() {
    try {
        const LOCAL_MIRROR_KEY = "basma_v98_promo_config_mirror";

        const DEFAULT_PROMO_CFG_V98 = {
            theme: "mist-sky",
            fontPreset: "tajawal",
            brandName: "منصة بصمة HR",
            brandSub: "BASMA CLOUD PLATFORM",
            founderLine: "إدارة وتطوير: علاء الدين العبود — منظومة الموارد البشرية والرواتب السحابية",
            whatsappPhone: "963997811005",
            displayPhone: "0997811005",
            infoEmail: "info@basma-hr.com",
            supportEmail: "support@basma-hr.com",
            founderEmail: "alaa@basma-hr.com",
            demoUrl: "demo.html",
            loginUrl: "app.html",
            apkUrl: "",
            winExeUrl: "",
            facebookUrl: "",
            instagramUrl: "",
            youtubeUrl: "",
            telegramUrl: "",
            linkedinUrl: "",
            announcement: {
                enabled: true,
                text: "✨ عرض الإطلاق الرسمي: فعّل منصة بصمة HR لمنشأتك واحصل على خصم فوري شامل التهيئة وتطبيق الأندرويد",
                code: "BASMA20"
            },
            hero: {
                badge: "BASMA PLATFORM • المنظومة السحابية الأحدث لإدارة الموارد البشرية",
                titleMain: "أدر موظفيك، البصمة، والرواتب",
                titleGold: "بدقة مؤسسية من مكان واحد",
                description: "منظومة سحابية متكاملة تجمع أجهزة البصمة ZKTeco وماسح دوام QR، مسيّر الرواتب والساعات (معيار 208 ساعات)، السُلف، التأمينات الاجتماعية، الإضبارة القانونية والعُهد، وبوابات رؤساء الأقسام — بمزامنة حية على الحاسوب وتطبيق الأندرويد.",
                primaryBtnText: "🚀 جرّب النسخة الحية مجاناً",
                videoBtnText: "▶ شاهد الفيديو التعريفي"
            },
            stats: [
                { num: "208 س", label: "محرك رواتب وإضافي آلي (×1.5)" },
                { num: "100%", label: "عزل وحماية سحابية RLS" },
                { num: "A4", label: "عقود وسندات وتقارير رسمية" },
                { num: "24/7", label: "ويب + تطبيق أندرويد متزامن" }
            ],
            video: {
                enabled: true,
                layout: "cinema16x9",
                url: "promo-video.mp4",
                posterUrl: "icons/screenshot-wide.png",
                title: "جولة سريعة داخل منصة بصمة HR",
                subtitle: "شاهد كيف تختصر ساعات العمل الأسبوعية في الحضور، مسيّر الرواتب، العقود القانونية، ومتابعة الأقسام من الحاسوب وتطبيق الأندرويد.",
                badgeText: "HD • العرض الرسمي",
                autoplayMuted: false,
                loop: false,
                chapters: [
                    { time: "00:00", sec: 0, label: "الواجهة السحابية ولوحة القيادة" },
                    { time: "00:20", sec: 20, label: "الحضور عبر ZKTeco وبطاقات QR" },
                    { time: "00:40", sec: 40, label: "مسيّر الرواتب والسُلف وكشف واتساب" },
                    { time: "01:00", sec: 60, label: "الإضبارة القانونية وتطبيق الأندرويد" }
                ]
            },
            features: [
                { icon: "⏱️", tag: "ZKTeco & QR", title: "الحضور والانصراف الذكي", desc: "ربط مباشر مع أجهزة البصمة ZKTeco / ZKBio Time.Net، بالإضافة إلى بطاقات وماسح دوام QR بالكاميرا للمنشآت التي لا تملك جهاز بصمة." },
                { icon: "💰", tag: "معيار 208 س", title: "محرك الرواتب والسُلف المتكامل", desc: "حساب تلقائي لساعات الدوام، الإضافي (×1.5)، حسم الغياب، السُلف والأقساط، تعدد العملات، وإرسال قسيمة الراتب للموظف عبر واتساب." },
                { icon: "📑", tag: "طباعة A4", title: "الإضبارة القانونية والعُهد", desc: "توليد عقود العمل، سندات استلام العُهد، الإنذارات، براءة الذمة، وحاسبة التأمينات الاجتماعية جاهزة للطباعة الرسمية والتفتيش." },
                { icon: "🔒", tag: "عزل كامل", title: "بوابات مستقلة لرؤساء الأقسام", desc: "رابط وكلمة مرور محمية لكل رئيس قسم لإدارة عمّاله فقط مع عزل كامل لبيانات المنشأة وتنبيهات فورية تصل لمدير الـ HR." },
                { icon: "📡", tag: "تنبيه مبكر", title: "رادارات الرقابة والتنبيهات", desc: "رادارات ذكية تنبّهك تلقائياً قبل انتهاء العقود، فترات التجربة، البطاقات الصحية، أو نواقص وثائق الموظفين." },
                { icon: "☁️", tag: "أمان سحابي", title: "مزامنة فورية ونسخ احتياطي", desc: "حفظ سحابي محمي بسياسات RLS على Supabase مع نسخ احتياطي فوري JSON وتصدير Excel منسّق بضغطة زر." }
            ],
            mobileSection: {
                enabled: true,
                title: "منشأتك في جيبك.. بمزامنة سحابية لحظية",
                description: "واجهة هاتف مصمّمة خصيصاً لشاشات الأندرويد تحوّل الجداول العريضة (السجل الشامل ومسيّر الرواتب) إلى بطاقات ذكية واضحة، مع شريط تنقّل سفلي ومزامنة فورية مع الحاسوب."
            },
            pricing: {
                enabled: true,
                showPrices: true,
                title: "اختر الباقة المناسبة لحجم منشأتك",
                subtitle: "جميع الباقات تشمل التهيئة الكاملة، التدريب، تطبيق الأندرويد، والنسخ الاحتياطي السحابي المستمر.",
                currency: "$",
                yearlyDiscountPct: 20,
                coupons: [
                    { code: "BASMA20", percent: 20, label: "خصم الإطلاق 20%" },
                    { code: "VIP30", percent: 30, label: "خصم خاص 30%" }
                ],
                plans: [
                    {
                        id: "starter",
                        name: "الباقة الأساسية",
                        sub: "للمنشآت الناشئة والعيادات والمكاتب",
                        monthlyPrice: 19,
                        yearlyPrice: 182,
                        empLimit: "حتى 25 موظفاً",
                        badge: "",
                        popular: false,
                        ctaText: "اطلب الباقة الأساسية",
                        features: [
                            "السجل الشامل وبطاقة الموظف الذكية",
                            "مسيّر الرواتب والساعات (208 س) والسُلف",
                            "دوام بطاقات QR عبر كاميرا الهاتف",
                            "تطبيق الأندرويد + نسخة الويب",
                            "نسخ احتياطي فوري JSON و Excel"
                        ]
                    },
                    {
                        id: "pro",
                        name: "الباقة الاحترافية",
                        sub: "الأمثل للمطاعم والشركات المتنامية",
                        monthlyPrice: 39,
                        yearlyPrice: 374,
                        empLimit: "حتى 100 موظف",
                        badge: "⭐ الأكثر طلباً",
                        popular: true,
                        ctaText: "اطلب الباقة الاحترافية",
                        features: [
                            "جميع ميزات الباقة الأساسية بالكامل",
                            "ربط مباشر مع أجهزة البصمة ZKTeco",
                            "بوابات معزولة لرؤساء الأقسام بكلمات مرور",
                            "الإضبارة القانونية، العقود، العُهد، والتأمينات",
                            "رادارات الإنذار المبكر + قسائم واتساب",
                            "تهيئة كاملة وتدريب مباشر للفريق"
                        ]
                    },
                    {
                        id: "enterprise",
                        name: "باقة المؤسسات والفروع",
                        sub: "للمعامل الكبرى والمنشآت متعددة الفروع",
                        monthlyPrice: 79,
                        yearlyPrice: 758,
                        empLimit: "موظفون وفروع غير محدودة",
                        badge: "👑 تحكم مؤسسي",
                        popular: false,
                        ctaText: "اطلب عرض المؤسسات",
                        features: [
                            "إدارة عدة منشآت وفروع من لوحة واحدة",
                            "عدد غير محدود من الموظفين ورؤساء الأقسام",
                            "تخصيص كامل للهوية ومسميات الحقول",
                            "تعدد العملات والتحليل الإحصائي والمالي",
                            "أولوية الدعم الفني والمتابعة المباشرة"
                        ]
                    }
                ]
            },
            faqs: [
                { q: "هل أحتاج إلى جهاز بصمة حتى أستخدم منصة بصمة HR؟", a: "لا يشترط وجود جهاز بصمة؛ تدعم المنصة طريقتين: الربط المباشر مع أجهزة ZKTeco إن كانت متوفرة لديك، أو نظام بطاقات وماسح دوام QR الذكي بكاميرا الهاتف مباشرة دون أي تكاليف أجهزة إضافية." },
                { q: "هل تعمل المنصة على الهاتف الأندرويد والحاسوب معاً؟", a: "نعم، تعمل المنصة على الحاسوب عبر المتصفح مع طباعة رسمية A4 وتصدير Excel، وعلى الهاتف عبر تطبيق أندرويد مخصّص بواجهة بطاقات ذكية وبمزامنة سحابية لحظية بينهما." },
                { q: "هل يمكنني تجربة المنصة قبل الاشتراك؟", a: "بالتأكيد، يمكنك الضغط على زر «جرّب النسخة الحية مجاناً» في أعلى الصفحة للدخول فوراً ببيانات تجريبية كاملة واستعراض كافة الأقسام والرواتب." },
                { q: "كيف يتم حماية بيانات موظفيني ورواتبهم؟", a: "يتم حفظ البيانات سحابياً مع عزل كامل لكل منشأة وصلاحيات مقيّدة لرؤساء الأقسام (كل رئيس قسم يرى عمّاله فقط)، مع إمكانية أخذ نسخة احتياطية فورية JSON أو Excel في أي وقت." }
            ],
            sections: {
                announcement: true,
                video: true,
                features: true,
                mobileApp: true,
                sectors: true,
                pricing: true,
                faq: true,
                floatingWa: true
            },
            finalCta: {
                title: "جاهز لنقل إدارة منشأتك إلى مستوى احترافي جديد؟",
                desc: "جرّب النسخة الحية الآن أو تواصل معنا مباشرة عبر واتساب لتفعيل حساب منشأتك مع تهيئة وتدريب كامل."
            }
        };

        let promoDraft = null;
        let promoSubTab = "hero"; // "hero" | "video" | "pricing" | "sections" | "publish"
        let cloudSyncStatus = { loaded: false, sqlMissing: false, lastPublishedAt: null };

        function esc98(s) {
            return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
        }

        function deepMerge98(target, source) {
            if (!source || typeof source !== "object") return JSON.parse(JSON.stringify(target));
            const out = Array.isArray(target) ? target.slice() : { ...target };
            for (const key of Object.keys(source)) {
                const sv = source[key];
                if (sv === undefined || sv === null) continue;
                if (Array.isArray(sv)) {
                    out[key] = JSON.parse(JSON.stringify(sv));
                } else if (typeof sv === "object" && typeof out[key] === "object" && !Array.isArray(out[key])) {
                    out[key] = deepMerge98(out[key], sv);
                } else {
                    out[key] = sv;
                }
            }
            return out;
        }

        function parseTimeToSec98(timeStr) {
            const parts = String(timeStr || "0:0").trim().split(":").map(x => parseInt(x, 10) || 0);
            if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
            if (parts.length === 2) return parts[0] * 60 + parts[1];
            return parts[0] || 0;
        }

        function ensurePromoDraftV98() {
            if (promoDraft) return promoDraft;
            let seed = JSON.parse(JSON.stringify(DEFAULT_PROMO_CFG_V98));
            try {
                const localRaw = localStorage.getItem(LOCAL_MIRROR_KEY);
                if (localRaw) seed = deepMerge98(seed, JSON.parse(localRaw));
            } catch (e) {}
            if (typeof appData !== "undefined" && appData?.platformConfig?.promoConfig) {
                seed = deepMerge98(seed, appData.platformConfig.promoConfig);
            }
            promoDraft = seed;
            return promoDraft;
        }

        async function fetchCloudPromoConfigV98() {
            if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") return;
            const sid = (typeof SUPABASE_STATE_ID !== "undefined" && SUPABASE_STATE_ID) ? SUPABASE_STATE_ID : "main";
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_promo_config?id=eq.${encodeURIComponent(sid)}&select=config,updated_at`, {
                    headers: { "apikey": SUPABASE_KEY, "Accept": "application/json" },
                    cache: "no-store"
                });
                if (res.status === 404) {
                    cloudSyncStatus.sqlMissing = true;
                    return;
                }
                if (res.ok) {
                    cloudSyncStatus.sqlMissing = false;
                    cloudSyncStatus.loaded = true;
                    const rows = await res.json();
                    if (Array.isArray(rows) && rows[0] && rows[0].config && Object.keys(rows[0].config).length) {
                        promoDraft = deepMerge98(DEFAULT_PROMO_CFG_V98, rows[0].config);
                        cloudSyncStatus.lastPublishedAt = rows[0].updated_at || null;
                        try { localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(promoDraft)); } catch (e) {}
                    }
                }
            } catch (e) {}
        }

        // جمع الحقول الحالية من التبويب الفرعي المفتوح إلى promoDraft قبل التنقل أو الحفظ
        function captureCurrentSubTabV98() {
            const d = ensurePromoDraftV98();
            const val = (id) => {
                const el = document.getElementById(id);
                return el ? el.value : null;
            };
            const chk = (id) => {
                const el = document.getElementById(id);
                return el ? Boolean(el.checked) : null;
            };

            if (promoSubTab === "hero" && document.getElementById("p98_brandName")) {
                d.theme = val("p98_theme") || "mist-sky";
                d.fontPreset = val("p98_fontPreset") || "tajawal";
                d.brandName = val("p98_brandName").trim() || "منصة بصمة HR";
                d.brandSub = val("p98_brandSub").trim() || "BASMA CLOUD PLATFORM";
                d.founderLine = val("p98_founderLine").trim();
                d.whatsappPhone = val("p98_whatsappPhone").trim();
                d.displayPhone = val("p98_displayPhone").trim();
                d.infoEmail = val("p98_infoEmail").trim() || "info@basma-hr.com";
                d.supportEmail = val("p98_supportEmail").trim() || "support@basma-hr.com";
                d.founderEmail = val("p98_founderEmail").trim() || "alaa@basma-hr.com";
                d.demoUrl = val("p98_demoUrl").trim() || "demo.html";
                d.loginUrl = val("p98_loginUrl").trim() || "app.html";
                d.apkUrl = val("p98_apkUrl").trim();
                d.winExeUrl = val("p98_winExeUrl").trim();
                d.facebookUrl = val("p98_facebookUrl").trim();
                d.instagramUrl = val("p98_instagramUrl").trim();
                d.youtubeUrl = val("p98_youtubeUrl").trim();
                d.telegramUrl = val("p98_telegramUrl").trim();
                d.linkedinUrl = val("p98_linkedinUrl").trim();

                d.announcement.enabled = chk("p98_annEnabled");
                d.announcement.text = val("p98_annText").trim();
                d.announcement.code = val("p98_annCode").trim().toUpperCase();

                d.hero.badge = val("p98_heroBadge").trim();
                d.hero.titleMain = val("p98_heroTitleMain").trim();
                d.hero.titleGold = val("p98_heroTitleGold").trim();
                d.hero.description = val("p98_heroDesc").trim();
                d.hero.primaryBtnText = val("p98_heroPrimaryBtn").trim();
                d.hero.videoBtnText = val("p98_heroVideoBtn").trim();

                d.finalCta.title = val("p98_finalTitle").trim();
                d.finalCta.desc = val("p98_finalDesc").trim();

                d.stats = [0, 1, 2, 3].map(i => ({
                    num: (val(`p98_statNum_${i}`) || "").trim(),
                    label: (val(`p98_statLbl_${i}`) || "").trim()
                })).filter(s => s.num || s.label);
            }

            if (promoSubTab === "video" && document.getElementById("p98_vidUrl")) {
                d.video.enabled = chk("p98_vidEnabled");
                d.video.layout = val("p98_vidLayout") || "cinema16x9";
                d.video.url = val("p98_vidUrl").trim();
                d.video.posterUrl = val("p98_vidPoster").trim();
                d.video.title = val("p98_vidTitle").trim();
                d.video.subtitle = val("p98_vidSub").trim();
                d.video.badgeText = val("p98_vidBadge").trim();
                d.video.autoplayMuted = chk("p98_vidAutoplay");
                d.video.loop = chk("p98_vidLoop");

                const chText = val("p98_vidChapters") || "";
                d.video.chapters = chText.split("\n").map(line => line.trim()).filter(Boolean).map(line => {
                    const parts = line.split("|").map(p => p.trim());
                    const t = parts[0] || "00:00";
                    const lbl = parts.slice(1).join(" | ") || t;
                    return { time: t, sec: parseTimeToSec98(t), label: lbl };
                });
            }

            if (promoSubTab === "pricing" && document.getElementById("p98_prCurrency")) {
                d.pricing.enabled = chk("p98_prEnabled");
                d.pricing.showPrices = chk("p98_prShowPrices");
                d.pricing.currency = val("p98_prCurrency").trim() || "$";
                d.pricing.yearlyDiscountPct = Number(val("p98_prYearlyPct")) || 20;
                d.pricing.title = val("p98_prTitle").trim();
                d.pricing.subtitle = val("p98_prSub").trim();

                const cText = val("p98_prCoupons") || "";
                d.pricing.coupons = cText.split("\n").map(l => l.trim()).filter(Boolean).map(l => {
                    const p = l.split("|").map(x => x.trim());
                    const code = (p[0] || "").toUpperCase();
                    const percent = Math.max(1, Math.min(95, Number(p[1]) || 10));
                    const label = p[2] || `خصم ${percent}%`;
                    return { code, percent, label };
                }).filter(c => c.code);

                d.pricing.plans = (d.pricing.plans || []).map((pl, idx) => ({
                    ...pl,
                    name: (val(`p98_plName_${idx}`) || pl.name).trim(),
                    sub: (val(`p98_plSub_${idx}`) || "").trim(),
                    monthlyPrice: Number(val(`p98_plMonth_${idx}`)) || 0,
                    yearlyPrice: Number(val(`p98_plYear_${idx}`)) || 0,
                    empLimit: (val(`p98_plLimit_${idx}`) || "").trim(),
                    badge: (val(`p98_plBadge_${idx}`) || "").trim(),
                    ctaText: (val(`p98_plCta_${idx}`) || "").trim(),
                    popular: Boolean(chk(`p98_plPop_${idx}`)),
                    features: (val(`p98_plFeats_${idx}`) || "").split("\n").map(x => x.trim()).filter(Boolean)
                }));
            }

            if (promoSubTab === "sections" && document.getElementById("p98_sec_video")) {
                ["announcement", "video", "features", "mobileApp", "sectors", "pricing", "faq", "floatingWa"].forEach(k => {
                    d.sections[k] = Boolean(chk(`p98_sec_${k}`));
                });
                d.mobileSection.title = (val("p98_mobTitle") || "").trim();
                d.mobileSection.description = (val("p98_mobDesc") || "").trim();

                const fNodes = document.querySelectorAll("[data-p98-feat-idx]");
                if (fNodes.length) {
                    d.features = Array.from(fNodes).map(box => {
                        const i = box.getAttribute("data-p98-feat-idx");
                        return {
                            icon: (val(`p98_ftIc_${i}`) || "✨").trim(),
                            tag: (val(`p98_ftTag_${i}`) || "").trim(),
                            title: (val(`p98_ftTit_${i}`) || "").trim(),
                            desc: (val(`p98_ftDesc_${i}`) || "").trim()
                        };
                    }).filter(f => f.title);
                }

                const qNodes = document.querySelectorAll("[data-p98-faq-idx]");
                if (qNodes.length) {
                    d.faqs = Array.from(qNodes).map(box => {
                        const i = box.getAttribute("data-p98-faq-idx");
                        return {
                            q: (val(`p98_faqQ_${i}`) || "").trim(),
                            a: (val(`p98_faqA_${i}`) || "").trim()
                        };
                    }).filter(f => f.q);
                }
            }
        }

        window.setV98PromoSubTab = function(sub) {
            captureCurrentSubTabV98();
            promoSubTab = sub || "hero";
            renderPromoCmsBodyV98();
        };

        window.addV98PromoFeatureRow = function() {
            captureCurrentSubTabV98();
            ensurePromoDraftV98().features.push({ icon: "✨", tag: "ميزة جديدة", title: "عنوان الميزة", desc: "وصف مختصر يوضح الفائدة للعميل." });
            renderPromoCmsBodyV98();
        };

        window.removeV98PromoFeatureRow = function(idx) {
            captureCurrentSubTabV98();
            ensurePromoDraftV98().features.splice(idx, 1);
            renderPromoCmsBodyV98();
        };

        window.addV98PromoFaqRow = function() {
            captureCurrentSubTabV98();
            ensurePromoDraftV98().faqs.push({ q: "سؤال جديد؟", a: "إجابة واضحة ومختصرة." });
            renderPromoCmsBodyV98();
        };

        window.removeV98PromoFaqRow = function(idx) {
            captureCurrentSubTabV98();
            ensurePromoDraftV98().faqs.splice(idx, 1);
            renderPromoCmsBodyV98();
        };

        window.copyV98CouponShareLink = function(code) {
            const clean = String(code || "").trim().toUpperCase();
            const base = (window.location.protocol === "file:") ? "https://basma-hr.com/" : (window.location.origin + window.location.pathname.replace(/(index|app)\.html$/i, ""));
            const link = clean ? `${base}?code=${encodeURIComponent(clean)}` : base;
            navigator.clipboard?.writeText(link).then(() => {
                if (typeof showToast === "function") showToast(`📋 تم نسخ رابط العرض: ${link}`);
            }).catch(() => prompt("انسخ رابط العرض:", link));
        };

        window.exportV98PromoJsonFile = function() {
            captureCurrentSubTabV98();
            const d = ensurePromoDraftV98();
            const blob = new Blob([JSON.stringify(d, null, 2)], { type: "application/json;charset=utf-8" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "promo-config.json";
            a.click();
            if (typeof showToast === "function") showToast("📥 تم تحميل ملف promo-config.json الاحتياطي");
        };

        window.resetV98PromoDefaults = function() {
            if (!confirm("استعادة جميع نصوص وباقات وإعدادات صفحة promo.html إلى الوضع الافتراضي؟")) return;
            promoDraft = JSON.parse(JSON.stringify(DEFAULT_PROMO_CFG_V98));
            renderPromoCmsBodyV98();
            if (typeof showToast === "function") showToast("↺ تمت استعادة الإعدادات الافتراضية — اضغط حفظ ونشر لاعتمادها");
        };

        window.saveAndPublishPromoConfigV98 = async function() {
            captureCurrentSubTabV98();
            const d = ensurePromoDraftV98();

            // 1) حفظ محلي فوري للمعاينة السريعة على نفس الجهاز
            try { localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(d)); } catch (e) {}

            // 2) حفظ داخل appData.platformConfig (ينسخ احتياطياً مع بيانات المنصة)
            if (typeof appData !== "undefined") {
                if (!appData.platformConfig) appData.platformConfig = {};
                appData.platformConfig.promoConfig = JSON.parse(JSON.stringify(d));
                if (typeof persistData === "function") {
                    try { await persistData(); } catch (e) {}
                }
            }

            // 3) نشر فوري إلى جدول basma_promo_config في Supabase ليراه جميع الزوار
            if (typeof IS_VIP_HR_DEMO !== "undefined" && IS_VIP_HR_DEMO) {
                if (typeof showToast === "function") showToast("✅ تم حفظ التعديلات محلياً في وضع التجربة — اضغط «معاينة promo.html» لمشاهدتها");
                return;
            }

            if (typeof showToast === "function") showToast("⏳ جاري نشر التعديلات مباشرة إلى صفحة promo.html على Supabase...");
            try {
                if (typeof ensureValidAuthTokenV75 === "function") {
                    await ensureValidAuthTokenV75();
                }
                const sid = (typeof SUPABASE_STATE_ID !== "undefined" && SUPABASE_STATE_ID) ? SUPABASE_STATE_ID : "main";
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_promo_config`, {
                    method: "POST",
                    headers: typeof getSupabaseHeaders === "function" ? getSupabaseHeaders() : {
                        "apikey": SUPABASE_KEY,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        p_state_id: sid,
                        p_config: d
                    })
                });

                if (res.status === 404) {
                    cloudSyncStatus.sqlMissing = true;
                    renderPromoCmsBodyV98();
                    alert("تم الحفظ محلياً للمعاينة الفورية ✅\n\nولكي يرى جميع الزوار التعديلات أونلاين، نفّذ ملف (05_basma_v98_promo_cms_public.sql) مرة واحدة في Supabase SQL Editor ثم اضغط حفظ ونشر مجدداً.");
                    return;
                }

                const json = await res.json().catch(() => ({}));
                if (res.ok && json && json.ok) {
                    cloudSyncStatus.sqlMissing = false;
                    cloudSyncStatus.lastPublishedAt = json.updated_at || Date.now();
                    renderPromoCmsBodyV98();
                    if (typeof showToast === "function") showToast("🚀 تم حفظ ونشر تعديلات واجهة promo.html عالمياً بنجاح!");
                } else {
                    const msg = json?.error || json?.message || `رمز الخطأ ${res.status}`;
                    if (typeof showToast === "function") showToast(`⚠️ حُفظت محلياً، لكن تعذر النشر السحابي: ${msg}`);
                }
            } catch (err) {
                if (typeof showToast === "function") showToast("⚠️ حُفظت التعديلات محلياً — تحقق من الاتصال بالإنترنت للنشر على Supabase");
            }
        };

        function renderPromoCmsBodyV98() {
            const body = document.getElementById("v90AdminBody");
            if (!body) return;
            const d = ensurePromoDraftV98();

            const subTabs = [
                { k: "hero", label: "🎯 الهيرو والهوية والروابط" },
                { k: "video", label: "🎬 نافذة الفيديو الاحترافية" },
                { k: "pricing", label: "💎 الباقات والكوبونات" },
                { k: "sections", label: "🧩 الأقسام والميزات والأسئلة" },
                { k: "publish", label: "🚀 النشر السحابي والمعاينة" }
            ];

            let contentHtml = "";

            if (promoSubTab === "hero") {
                const stats = (d.stats && d.stats.length >= 4) ? d.stats : DEFAULT_PROMO_CFG_V98.stats;
                contentHtml = `
                    
                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">🎨 المظهر الرسمي والخطوط الافتراضية لصفحة promo.html</h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div>
                                <label class="block font-bold mb-1">ثيم الهوية الافتراضي للزوار (مطابق لثيمات المنصة):</label>
                                <select id="p98_theme" class="w-full lux-input font-bold">
                                    <option value="mist-sky" ${(d.theme || "mist-sky") === "mist-sky" ? "selected" : ""}>☁️ الأزرق السماوي الضبابي (الهوية الافتراضية للمنصة)</option>
                                    <option value="midnight-azure" ${d.theme === "midnight-azure" ? "selected" : ""}>🌊 أزرق منتصف الليل (الوضع الداكن الفاخر)</option>
                                    <option value="deep-sapphire" ${d.theme === "deep-sapphire" ? "selected" : ""}>💎 الأزرق الياقوتي الملكي</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">طقم الخطوط العربية:</label>
                                <select id="p98_fontPreset" class="w-full lux-input font-bold">
                                    <option value="tajawal" ${(d.fontPreset || "tajawal") === "tajawal" ? "selected" : ""}>✨ خط المنصة الأصلي (Almarai + Tajawal)</option>
                                    <option value="cairo" ${d.fontPreset === "cairo" ? "selected" : ""}>🖋️ خط Cairo التنفيذي</option>
                                    <option value="readex" ${d.fontPreset === "readex" ? "selected" : ""}>📐 خط Readex Pro + IBM Plex Arabic</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h4 class="font-black text-sm text-sky-700">📣 الشريط الإعلاني العلوي (Announcement Bar)</h4>
                            <label class="inline-flex items-center gap-2 font-bold cursor-pointer">
                                <input type="checkbox" id="p98_annEnabled" ${d.announcement?.enabled !== false ? "checked" : ""}>
                                <span>تفعيل الشريط العلوي</span>
                            </label>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            <div class="md:col-span-3">
                                <label class="block font-bold mb-1">نص الإعلان العلوي:</label>
                                <input type="text" id="p98_annText" value="${esc98(d.announcement?.text || "")}" class="w-full lux-input">
                            </div>
                            <div>
                                <label class="block font-bold mb-1">كود الخصم المعروض:</label>
                                <input type="text" id="p98_annCode" value="${esc98(d.announcement?.code || "")}" dir="ltr" class="w-full lux-input num-mono">
                            </div>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">✨ نصوص واجهة البداية (Hero Section)</h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div><label class="block font-bold mb-1">اسم العلامة في الهيدر:</label><input type="text" id="p98_brandName" value="${esc98(d.brandName)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">الشعار الإنجليزي الفرعي:</label><input type="text" id="p98_brandSub" value="${esc98(d.brandSub)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">الشارة العلوية في الهيرو:</label><input type="text" id="p98_heroBadge" value="${esc98(d.hero?.badge || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">العنوان الرئيسي (السطر الأول أبيض):</label><input type="text" id="p98_heroTitleMain" value="${esc98(d.hero?.titleMain || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">العنوان البارز (السطر الثاني ذهبي متدرّج):</label><input type="text" id="p98_heroTitleGold" value="${esc98(d.hero?.titleGold || "")}" class="w-full lux-input"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">النص التعريفي تحت العنوان:</label><textarea id="p98_heroDesc" rows="2" class="w-full lux-input !h-auto py-2">${esc98(d.hero?.description || "")}</textarea></div>
                            <div><label class="block font-bold mb-1">نص الزر الأساسي (الديمو):</label><input type="text" id="p98_heroPrimaryBtn" value="${esc98(d.hero?.primaryBtnText || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">نص زر مشاهدة الفيديو:</label><input type="text" id="p98_heroVideoBtn" value="${esc98(d.hero?.videoBtnText || "")}" class="w-full lux-input"></div>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">📊 مؤشرات الثقة الأربعة أسفل الهيرو</h4>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            ${[0, 1, 2, 3].map(i => `
                                <div class="p-2.5 rounded-lg border space-y-1.5" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <input type="text" id="p98_statNum_${i}" value="${esc98(stats[i]?.num || "")}" placeholder="الرقم (مثال: 208 س)" class="w-full lux-input num-mono font-black">
                                    <input type="text" id="p98_statLbl_${i}" value="${esc98(stats[i]?.label || "")}" placeholder="الوصف المختصر" class="w-full lux-input">
                                </div>
                            `).join("")}
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">🔗 روابط التواصل، التطبيق، والفوتر</h4>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <div><label class="block font-bold mb-1">رقم واتساب الدولي (بدون +):</label><input type="text" id="p98_whatsappPhone" value="${esc98(d.whatsappPhone)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">الرقم الظاهر في الفوتر:</label><input type="text" id="p98_displayPhone" value="${esc98(d.displayPhone)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">📩 بريد الاستفسارات (Info):</label><input type="email" id="p98_infoEmail" value="${esc98(d.infoEmail || "info@basma-hr.com")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">🛠️ بريد الدعم الفني (Support):</label><input type="email" id="p98_supportEmail" value="${esc98(d.supportEmail || "support@basma-hr.com")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">✉️ بريد المؤسّس (Alaa):</label><input type="email" id="p98_founderEmail" value="${esc98(d.founderEmail || "alaa@basma-hr.com")}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رابط تحميل تطبيق الأندرويد (APK):</label><input type="text" id="p98_apkUrl" value="${esc98(d.apkUrl || "")}" dir="ltr" placeholder="مثال: BasmaHR.apk أو رابط Google Drive" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">💻 رابط تحميل برنامج الكمبيوتر (Windows EXE):</label><input type="text" id="p98_winExeUrl" value="${esc98(d.winExeUrl || "")}" dir="ltr" placeholder="مثال: Basma-HR-Setup-1.0.8.exe أو رابط GitHub Release / Drive" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رابط الديمو الحي:</label><input type="text" id="p98_demoUrl" value="${esc98(d.demoUrl)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رابط دخول المشتركين:</label><input type="text" id="p98_loginUrl" value="${esc98(d.loginUrl)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رابط صفحة فيسبوك:</label><input type="text" id="p98_facebookUrl" value="${esc98(d.facebookUrl || "")}" dir="ltr" placeholder="https://facebook.com/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">رابط إنستغرام (اختياري):</label><input type="text" id="p98_instagramUrl" value="${esc98(d.instagramUrl || "")}" dir="ltr" placeholder="https://instagram.com/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">▶️ رابط قناة يوتيوب:</label><input type="text" id="p98_youtubeUrl" value="${esc98(d.youtubeUrl || "")}" dir="ltr" placeholder="https://youtube.com/@..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">✈️ رابط تيليغرام:</label><input type="text" id="p98_telegramUrl" value="${esc98(d.telegramUrl || "")}" dir="ltr" placeholder="https://t.me/..." class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">💼 رابط لينكدإن:</label><input type="text" id="p98_linkedinUrl" value="${esc98(d.linkedinUrl || "")}" dir="ltr" placeholder="https://linkedin.com/company/..." class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">سطر التعريف بالمؤسس في الفوتر:</label><input type="text" id="p98_founderLine" value="${esc98(d.founderLine || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">عنوان البانر الختامي:</label><input type="text" id="p98_finalTitle" value="${esc98(d.finalCta?.title || "")}" class="w-full lux-input"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">وصف البانر الختامي:</label><input type="text" id="p98_finalDesc" value="${esc98(d.finalCta?.desc || "")}" class="w-full lux-input"></div>
                        </div>
                    </div>
                `;
            } else if (promoSubTab === "video") {
                const v = d.video || {};
                const chLines = (Array.isArray(v.chapters) ? v.chapters : []).map(c => `${c.time || "00:00"} | ${c.label || ""}`).join("\n");
                contentHtml = `
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h4 class="font-black text-sm text-sky-700">🎬 استوديو إعداد نافذة الفيديو الاحترافية</h4>
                            <label class="inline-flex items-center gap-2 font-bold cursor-pointer">
                                <input type="checkbox" id="p98_vidEnabled" ${v.enabled !== false ? "checked" : ""}>
                                <span>إظهار نافذة الفيديو في الصفحة</span>
                            </label>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-bold mb-1">تصميم إطار العرض (Layout):</label>
                                <select id="p98_vidLayout" class="w-full lux-input font-bold">
                                    <option value="cinema16x9" ${v.layout !== "phone9x16" ? "selected" : ""}>🖥️ نافذة سينمائية عريضة (16:9 Cinema Studio)</option>
                                    <option value="phone9x16" ${v.layout === "phone9x16" ? "selected" : ""}>📱 إطار هاتف ذكي للريلز العمودي (9:16 Flagship Phone)</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">شارة الجودة / المدة:</label>
                                <input type="text" id="p98_vidBadge" value="${esc98(v.badgeText || "HD • العرض الرسمي")}" class="w-full lux-input">
                            </div>
                            <div class="md:col-span-2">
                                <label class="block font-bold mb-1">مصدر الفيديو (اسم ملف MP4 مرفوع على GitHub مثل <span class="num-mono">promo-video.mp4</span> أو رابط YouTube / Vimeo / Google Drive):</label>
                                <input type="text" id="p98_vidUrl" value="${esc98(v.url || "")}" dir="ltr" placeholder="promo-video.mp4 أو https://youtu.be/..." class="w-full lux-input num-mono">
                            </div>
                            <div class="md:col-span-2">
                                <label class="block font-bold mb-1">صورة الغلاف قبل التشغيل (Poster Image):</label>
                                <input type="text" id="p98_vidPoster" value="${esc98(v.posterUrl || "icons/screenshot-wide.png")}" dir="ltr" class="w-full lux-input num-mono">
                            </div>
                            <div>
                                <label class="block font-bold mb-1">عنوان قسم الفيديو:</label>
                                <input type="text" id="p98_vidTitle" value="${esc98(v.title || "")}" class="w-full lux-input">
                            </div>
                            <div>
                                <label class="block font-bold mb-1">الوصف أسفل العنوان:</label>
                                <input type="text" id="p98_vidSub" value="${esc98(v.subtitle || "")}" class="w-full lux-input">
                            </div>
                        </div>

                        <div class="flex flex-wrap items-center gap-4 pt-1">
                            <label class="inline-flex items-center gap-2 font-bold cursor-pointer">
                                <input type="checkbox" id="p98_vidAutoplay" ${v.autoplayMuted ? "checked" : ""}>
                                <span>تشغيل تلقائي صامت عند فتح الصفحة (للفيديوهات MP4)</span>
                            </label>
                            <label class="inline-flex items-center gap-2 font-bold cursor-pointer">
                                <input type="checkbox" id="p98_vidLoop" ${v.loop ? "checked" : ""}>
                                <span>تكرار تلقائي مستمر (Loop)</span>
                            </label>
                        </div>

                        <div>
                            <label class="block font-bold mb-1">فصول ونقاط القفز السريع أسفل الفيديو (سطر لكل فصل بصيغة: <span class="num-mono">00:20 | العنوان</span>):</label>
                            <textarea id="p98_vidChapters" rows="4" class="w-full lux-input !h-auto py-2 num-mono">${esc98(chLines)}</textarea>
                        </div>
                    </div>
                `;
            } else if (promoSubTab === "pricing") {
                const pr = d.pricing || {};
                const couponLines = (Array.isArray(pr.coupons) ? pr.coupons : []).map(c => `${c.code} | ${c.percent} | ${c.label || ""}`).join("\n");
                contentHtml = `
                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h4 class="font-black text-sm text-sky-700">💎 الإعدادات العامة للباقات وأكواد الخصم</h4>
                            <div class="flex flex-wrap items-center gap-4">
                                <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input type="checkbox" id="p98_prEnabled" ${pr.enabled !== false ? "checked" : ""}><span>إظهار قسم الباقات</span></label>
                                <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input type="checkbox" id="p98_prShowPrices" ${pr.showPrices !== false ? "checked" : ""}><span>إظهار الأسعار الرقمية</span></label>
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            <div><label class="block font-bold mb-1">العملة:</label><input type="text" id="p98_prCurrency" value="${esc98(pr.currency || "$")}" class="w-full lux-input num-mono font-bold"></div>
                            <div><label class="block font-bold mb-1">نسبة التوفير السنوي (%):</label><input type="number" id="p98_prYearlyPct" value="${Number(pr.yearlyDiscountPct) || 20}" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">عنوان قسم الباقات:</label><input type="text" id="p98_prTitle" value="${esc98(pr.title || "")}" class="w-full lux-input"></div>
                            <div class="md:col-span-4"><label class="block font-bold mb-1">الوصف التعريفي للباقات:</label><input type="text" id="p98_prSub" value="${esc98(pr.subtitle || "")}" class="w-full lux-input"></div>
                        </div>
                        <div>
                            <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                                <label class="font-bold">🏷️ أكواد الخصم الفعّالة (سطر لكل كود بصيغة: <span class="num-mono">CODE | النسبة | الوصف</span>):</label>
                                <button type="button" onclick="copyV98CouponShareLink('${esc98((pr.coupons?.[0]?.code) || "BASMA20")}')" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]">🔗 نسخ رابط العرض مع الكود</button>
                            </div>
                            <textarea id="p98_prCoupons" rows="2" dir="ltr" class="w-full lux-input !h-auto py-2 num-mono">${esc98(couponLines)}</textarea>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                        ${(pr.plans || []).map((pl, idx) => `
                            <div class="p-3.5 rounded-xl border space-y-2" style="background:var(--card-elevated);border-color:${pl.popular ? "#f59e0b" : "var(--border-col)"};">
                                <div class="flex items-center justify-between">
                                    <b class="text-sm text-sky-700">الباقة #${idx + 1}</b>
                                    <label class="inline-flex items-center gap-1.5 font-bold text-[11px] cursor-pointer">
                                        <input type="checkbox" id="p98_plPop_${idx}" ${pl.popular ? "checked" : ""}>
                                        <span>تمييز كـ الأكثر طلباً</span>
                                    </label>
                                </div>
                                <input type="text" id="p98_plName_${idx}" value="${esc98(pl.name)}" placeholder="اسم الباقة" class="w-full lux-input font-bold">
                                <input type="text" id="p98_plSub_${idx}" value="${esc98(pl.sub || "")}" placeholder="وصف مختصر" class="w-full lux-input">
                                <div class="grid grid-cols-2 gap-2">
                                    <div><label class="block text-[10.5px] font-bold">شهري:</label><input type="number" id="p98_plMonth_${idx}" value="${Number(pl.monthlyPrice) || 0}" class="w-full lux-input num-mono"></div>
                                    <div><label class="block text-[10.5px] font-bold">سنوي:</label><input type="number" id="p98_plYear_${idx}" value="${Number(pl.yearlyPrice) || 0}" class="w-full lux-input num-mono"></div>
                                </div>
                                <div class="grid grid-cols-2 gap-2">
                                    <input type="text" id="p98_plLimit_${idx}" value="${esc98(pl.empLimit || "")}" placeholder="حد الموظفين" class="w-full lux-input">
                                    <input type="text" id="p98_plBadge_${idx}" value="${esc98(pl.badge || "")}" placeholder="شارة أعلى البطاقة" class="w-full lux-input">
                                </div>
                                <input type="text" id="p98_plCta_${idx}" value="${esc98(pl.ctaText || "")}" placeholder="نص زر الطلب" class="w-full lux-input">
                                <label class="block text-[10.5px] font-bold">ميزات الباقة (كل ميزة في سطر):</label>
                                <textarea id="p98_plFeats_${idx}" rows="5" class="w-full lux-input !h-auto py-1.5 text-[11.5px]">${esc98((pl.features || []).join("\n"))}</textarea>
                            </div>
                        `).join("")}
                    </div>
                `;
            } else if (promoSubTab === "sections") {
                const secItems = [
                    { k: "announcement", lbl: "📣 الشريط الإعلاني العلوي" },
                    { k: "video", lbl: "🎬 نافذة الفيديو الاحترافية" },
                    { k: "features", lbl: "⚙️ شبكة الميزات (Bento Grid)" },
                    { k: "mobileApp", lbl: "💻 قسم برنامج الكمبيوتر والأندرويد" },
                    { k: "sectors", lbl: "🏢 شريط القطاعات المستهدفة" },
                    { k: "pricing", lbl: "💎 قسم الباقات والأسعار" },
                    { k: "faq", lbl: "❓ قسم الأسئلة الشائعة" },
                    { k: "floatingWa", lbl: "💬 زر واتساب العائم" }
                ];
                contentHtml = `
                    <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">🎛️ إظهار وإخفاء أقسام صفحة promo.html</h4>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                            ${secItems.map(it => `
                                <label class="p-2.5 rounded-xl border flex items-center gap-2 font-bold cursor-pointer" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <input type="checkbox" id="p98_sec_${it.k}" ${d.sections?.[it.k] !== false ? "checked" : ""}>
                                    <span>${it.lbl}</span>
                                </label>
                            `).join("")}
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">📲 نصوص قسم تطبيق الأندرويد</h4>
                        <input type="text" id="p98_mobTitle" value="${esc98(d.mobileSection?.title || "")}" class="w-full lux-input font-bold">
                        <textarea id="p98_mobDesc" rows="2" class="w-full lux-input !h-auto py-1.5">${esc98(d.mobileSection?.description || "")}</textarea>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex items-center justify-between">
                            <h4 class="font-black text-sm text-sky-700">⚙️ بطاقات الميزات الرئيسية (${(d.features || []).length})</h4>
                            <button type="button" onclick="addV98PromoFeatureRow()" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">+ إضافة ميزة</button>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            ${(d.features || []).map((f, i) => `
                                <div data-p98-feat-idx="${i}" class="p-2.5 rounded-xl border space-y-1.5" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <div class="flex gap-1.5">
                                        <input type="text" id="p98_ftIc_${i}" value="${esc98(f.icon)}" class="w-14 lux-input text-center">
                                        <input type="text" id="p98_ftTag_${i}" value="${esc98(f.tag || "")}" placeholder="الوسم" class="w-28 lux-input">
                                        <input type="text" id="p98_ftTit_${i}" value="${esc98(f.title)}" placeholder="عنوان الميزة" class="flex-1 lux-input font-bold">
                                        <button type="button" onclick="removeV98PromoFeatureRow(${i})" class="btn-lux btn-crimson-lux !py-1 !px-2 !text-[11px]">✕</button>
                                    </div>
                                    <textarea id="p98_ftDesc_${i}" rows="2" class="w-full lux-input !h-auto py-1 text-[11.5px]">${esc98(f.desc || "")}</textarea>
                                </div>
                            `).join("")}
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex items-center justify-between">
                            <h4 class="font-black text-sm text-sky-700">❓ الأسئلة الشائعة (${(d.faqs || []).length})</h4>
                            <button type="button" onclick="addV98PromoFaqRow()" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">+ إضافة سؤال</button>
                        </div>
                        <div class="space-y-2">
                            ${(d.faqs || []).map((fq, i) => `
                                <div data-p98-faq-idx="${i}" class="p-2.5 rounded-xl border space-y-1.5" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <div class="flex gap-2">
                                        <input type="text" id="p98_faqQ_${i}" value="${esc98(fq.q)}" placeholder="السؤال" class="flex-1 lux-input font-bold">
                                        <button type="button" onclick="removeV98PromoFaqRow(${i})" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[11px]">حذف</button>
                                    </div>
                                    <textarea id="p98_faqA_${i}" rows="2" class="w-full lux-input !h-auto py-1 text-[11.5px]">${esc98(fq.a)}</textarea>
                                </div>
                            `).join("")}
                        </div>
                    </div>
                `;
            } else {
                const lastStr = cloudSyncStatus.lastPublishedAt ? new Date(Number(cloudSyncStatus.lastPublishedAt)).toLocaleString("ar-SY") : "لم يُنشر بعد من هذه الجلسة";
                contentHtml = `
                    <div class="p-4 rounded-xl border space-y-3 ${cloudSyncStatus.sqlMissing ? "border-amber-400 bg-amber-500/10" : "border-emerald-400/50 bg-emerald-500/5"}">
                        <h4 class="font-black text-sm">☁️ حالة النشر السحابي لصفحة promo.html</h4>
                        <p class="font-bold opacity-85">
                            ${cloudSyncStatus.sqlMissing
                                ? "⚠️ جدول <b>basma_promo_config</b> غير مفعّل بعد على Supabase. نفّذ ملف <b>05_basma_v98_promo_cms_public.sql</b> مرة واحدة في Supabase SQL Editor لتفعيل النشر السحابي الفوري لكل الزوار."
                                : `✅ النشر السحابي جاهز عبر <b>Supabase (basma_promo_config)</b> — أي تعديل تحفظه هنا يظهر فوراً لجميع زوار <b>basma-hr.com/promo.html</b> دون الحاجة لرفع ملفات على GitHub.`}
                        </p>
                        <div class="text-[11.5px] opacity-75">آخر نشر سحابي: <b class="num-mono">${esc98(lastStr)}</b></div>
                        <div class="flex flex-wrap gap-2 pt-2">
                            <button type="button" onclick="saveAndPublishPromoConfigV98()" class="btn-lux btn-azure-primary !py-2.5 !px-5"><span>☁️ حفظ ونشر التعديلات الآن</span></button>
                            <a href="index.html" target="_blank" class="btn-lux btn-ocean-royal !py-2.5 !px-5 no-underline"><span>👁️ فتح ومعاينة promo.html</span></a>
                            <button type="button" onclick="exportV98PromoJsonFile()" class="btn-lux btn-cyan-glass !py-2.5 !px-4"><span>📥 تصدير promo-config.json</span></button>
                            <button type="button" onclick="resetV98PromoDefaults()" class="btn-lux btn-crimson-lux !py-2.5 !px-4"><span>↺ استعادة الافتراضي</span></button>
                        </div>
                    </div>
                `;
            }

            body.innerHTML = `
                <div class="p-3 rounded-xl border bg-sky-500/10 border-sky-400/40 flex flex-wrap items-center justify-between gap-2">
                    <div class="font-bold">
                        🌐 <b>التحكم الكامل بواجهة promo.html</b> — عدّل الهوية، نافذة الفيديو، الباقات، الكوبونات، والأقسام من هنا دون أي أزرار إعداد ظاهرة للزوار.
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <a href="index.html" target="_blank" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs no-underline"><span>👁️ معاينة الصفحة</span></a>
                        <button type="button" onclick="saveAndPublishPromoConfigV98()" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>☁️ حفظ ونشر فوري</span></button>
                    </div>
                </div>

                <div class="flex flex-wrap gap-1.5">
                    ${subTabs.map(t => `
                        <button type="button" onclick="setV98PromoSubTab('${t.k}')" class="v90-admin-tab-btn ${promoSubTab === t.k ? "is-active" : ""}">${t.label}</button>
                    `).join("")}
                </div>

                <div class="space-y-3">${contentHtml}</div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                    <span class="text-[11px] opacity-70 font-bold">التغييرات تُحفظ في Supabase + النسخة الاحتياطية للمنصة تلقائياً</span>
                    <button type="button" onclick="saveAndPublishPromoConfigV98()" class="btn-lux btn-azure-primary !py-2.5 !px-6"><span>💾 حفظ ونشر التعديلات على promo.html</span></button>
                </div>
            `;
        }

        // حقن تبويب «🌐 واجهة Promo» لمالك المنصة الرئيسي فقط
        function ensurePromoTabInAdminModalV98() {
            const isOwn = (typeof window.isStrictPlatformOwnerV116 === "function") ? window.isStrictPlatformOwnerV116() : (typeof window.isPlatformOwnerV76 === "function" && window.isPlatformOwnerV76() && !IS_VIP_HR_DEMO);
            const tabsBar = document.querySelector("#v90AdminControlModal .v90-admin-tabs");
            if (!tabsBar) return;
            if (!isOwn) { tabsBar.querySelector('[data-v90-atab="promo_cms"]')?.remove(); return; }
            if (tabsBar.querySelector('[data-v90-atab="promo_cms"]')) return;
            tabsBar.insertAdjacentHTML("beforeend", `
                <button type="button" data-v90-atab="promo_cms" onclick="setV90AdminTab('promo_cms')" class="v90-admin-tab-btn">🌐 واجهة Promo</button>
            `);
        }

        // إزالة أي أزرار Promo قديمة لغير المالك (أصبحت مدمجة حصراً في لوحة المالك الشاملة v116)
        function injectQuickPromoButtonsV98() {
            document.getElementById("v98QuickPromoAdminBtn")?.remove();
            document.getElementById("v98MobPromoBtn")?.remove();
            return;

            const heroBtnsWrap = document.querySelector(".v91-hero-actions-col > div:first-child");
            if (heroBtnsWrap && !document.getElementById("v98QuickPromoAdminBtn")) {
                heroBtnsWrap.insertAdjacentHTML("beforeend", `
                    <button type="button" id="v98QuickPromoAdminBtn" onclick="openV90AdminControlCenter('promo_cms')" class="btn-lux btn-cyan-glass !py-2.5 !px-4" title="التحكم الكامل بصفحة promo.html">
                        <span>🌐 إدارة صفحة Promo</span>
                    </button>
                `);
            }

            const mobileSheetGrids = document.querySelectorAll("#v97MobileMoreSheet .v97-sheet-grid");
            if (mobileSheetGrids.length >= 2 && !document.getElementById("v98MobPromoBtn")) {
                mobileSheetGrids[1].insertAdjacentHTML("beforeend", `
                    <button type="button" id="v98MobPromoBtn" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); openV90AdminControlCenter('promo_cms');">
                        <span>🌐</span><span>إدارة صفحة Promo</span>
                    </button>
                `);
            }
        }

        // تغليف دوال لوحة الإدارة v90 بسلاسة بدون المساس بعمل أي تبويب آخر
        const _v98OrigOpenAdmin = window.openV90AdminControlCenter;
        if (typeof _v98OrigOpenAdmin === "function") {
            window.openV90AdminControlCenter = function(tabKey = "dept_heads") {
                const res = _v98OrigOpenAdmin.apply(this, arguments);
                ensurePromoTabInAdminModalV98();
                if (tabKey === "promo_cms") {
                    window.setV90AdminTab("promo_cms");
                }
                return res;
            };
            // تصحيح اسم الدالة المستخدم في زر قائمة الهاتف v97
            window.openV90AdminControlPanel = window.openV90AdminControlCenter;
        }

        const _v98OrigSetTab = window.setV90AdminTab;
        if (typeof _v98OrigSetTab === "function") {
            window.setV90AdminTab = function(tabKey) {
                ensurePromoTabInAdminModalV98();
                if (tabKey === "promo_cms") {
                    document.querySelectorAll("[data-v90-atab]").forEach(b => {
                        b.classList.toggle("is-active", b.getAttribute("data-v90-atab") === "promo_cms");
                    });
                    renderPromoCmsBodyV98();
                    fetchCloudPromoConfigV98().then(() => {
                        const modal = document.getElementById("v90AdminControlModal");
                        const activeBtn = document.querySelector('[data-v90-atab="promo_cms"].is-active');
                        if (modal?.classList.contains("open") && activeBtn) {
                            renderPromoCmsBodyV98();
                        }
                    });
                    return;
                }
                return _v98OrigSetTab.apply(this, arguments);
            };
        }

        const _v98OrigRenderDash = window.renderSmartIndexDashboardV90;
        if (typeof _v98OrigRenderDash === "function") {
            window.renderSmartIndexDashboardV90 = function() {
                const res = _v98OrigRenderDash.apply(this, arguments);
                injectQuickPromoButtonsV98();
                return res;
            };
        }

        setTimeout(() => {
            injectQuickPromoButtonsV98();
            fetchCloudPromoConfigV98();
        }, 700);
    } catch (err) {
        console.error("[Basma v98 Promo CMS Admin init warning]", err);
    }
})();
