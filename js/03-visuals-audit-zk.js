// ==================== 03. الإقلاع، بطاقة المالك، الرادار، الأرشفة، استيراد ZK، الطباعة الاقتصادية، التقسيط، والعملات ====================
// ==================== 21. حزمة الإضافات البصرية المبهرة v5 (الإقلاع البيومتري + بطاقة المالك + QR + التوقيع + الساعة + الدعم العائم) ====================

    // 21.1 شاشة الإقلاع البيومترية الذكية (ثانية ونصف فقط عند فتح المنصة)
    function launchBiometricSplashIntro() {
        if (sessionStorage.getItem("basma_splash_shown") || document.getElementById("basmaSplashIntro")) return;
        sessionStorage.setItem("basma_splash_shown", "1");
        const pCfg = appData.platformConfig || {};
        document.body.insertAdjacentHTML("afterbegin", `
            <div id="basmaSplashIntro" onclick="this.classList.add('splash-done')">
                <div style="position:relative;display:flex;align-items:center;justify-content:center;">
                    <div class="splash-radar"></div>
                    <div class="splash-fp-wrap">${BASMA_OVAL_FP_SVG}</div>
                </div>
                <div class="splash-title">${pCfg.platformName || 'منصة بصمة'}</div>
                <div class="splash-owner-sub">إدارة وإشراف: ${pCfg.ownerName || 'علاء الدين العبود'} — ${pCfg.ownerPhone || '0997811005'}</div>
            </div>
        `);
        setTimeout(() => {
            const el = document.getElementById("basmaSplashIntro");
            if (el) {
                el.classList.add("splash-done");
                setTimeout(() => el.remove(), 600);
            }
        }, 1450);
    }

    // 21.2 التوقيع الرقمي الرسمي المرسوم (Calligraphic Signature SVG)
    const OWNER_SIGNATURE_SVG = `
    <svg viewBox="0 0 220 56" class="owner-animated-sig" xmlns="http://www.w3.org/2000/svg">
        <path d="M195 34 C185 16, 165 18, 158 32 C152 44, 136 42, 128 28 C120 14, 102 18, 96 32 C90 45, 72 40, 62 28 C52 16, 36 22, 22 36 M30 44 C78 39, 142 38, 198 43" />
    </svg>`;

    // 21.3 ترقية شارة اسم المالك ورقم الهاتف في الهيدر لتكون تفاعلية (بطاقة المالك + قائمة الهاتف الذكية)
    function upgradeHeaderFounderAndPhone() {
        const pCfg = appData.platformConfig || {};
        const headerDiv = document.getElementById("basmaHeaderBrandBuilt")?.parentElement;
        if (!headerDiv) return;

        const phoneClean = formatSyrianWhatsAppNumber(pCfg.ownerPhone || "0997811005");
        const rawPhone = pCfg.ownerPhone || "0997811005";
        const isDeptHead = (sessionRole === "dept_head" && Boolean(sessionDept));

        headerDiv.innerHTML = `
            <div id="basmaHeaderBrandBuilt" class="basma-oval-emblem" onclick="openFounderDigitalCard()" title="منصة بصمة — اضغط لعرض البطاقة الرقمية">${BASMA_OVAL_FP_SVG}</div>
            <div>
                <div class="flex flex-wrap items-center gap-2">
                    <span id="ui_headerPlatformTitle" class="text-xl md:text-2xl basma-gold-title cursor-pointer" onclick="openFounderDigitalCard()">${pCfg.platformName || 'منصة بصمة'}</span>

                    <!-- اسم المنصة بالإنكليزية المتحرك مكان اسم المالك -->
                    <span id="basmaV17EnBrand" class="basma-en-animated-badge" onclick="openFounderDigitalCard()" title="Basma HR Platform">
                        <span class="basma-en-text">BASMA PLATFORM</span>
                    </span>

                    <!-- الصفة الوظيفية: مدير الموارد البشرية مطور المنصة -->
                    <span id="headerRoleBadge" onclick="openFounderDigitalCard()" class="px-3 py-0.5 rounded-full text-[11px] font-extrabold border cursor-pointer" style="background: var(--card-elevated); border-color: var(--border-col); color: var(--text-main);">
                        ${isDeptHead ? ('رئيس قسم (' + sessionDept + ')') : 'مدير الموارد البشرية HR | مطور المنصة'}
                    </span>

                    <!-- رقم الهاتف بجانب مدير الموارد البشرية مطور المنصة -->
                    <div class="smart-phone-chip-wrap">
                        <button type="button" onclick="toggleSmartPhonePopover(event)" class="smart-phone-chip" title="خيارات التواصل السريع">
                            <span class="text-xs">📞</span>
                            <span id="ui_headerOwnerPhone" class="num-mono text-[12px] owner-shimmer-phone" dir="ltr">${rawPhone}</span>
                        </button>
                        <div id="smartPhonePopover" onclick="event.stopPropagation()">
                            <a href="tel:${rawPhone}" class="btn-lux btn-azure-primary !py-1.5 !text-xs w-full"><span>📞 اتصال مباشر</span></a>
                            <a href="https://wa.me/${phoneClean}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-emerald-wa !py-1.5 !text-xs w-full"><span>💬 مراسلة واتساب</span></a>
                            <button type="button" onclick="navigator.clipboard?.writeText('${rawPhone}'); toggleSmartPhonePopover(); showToast('📋 تم نسخ الرقم ${rawPhone}');" class="btn-lux btn-dark-lux !py-1.5 !text-xs w-full"><span>📋 نسخ الرقم</span></button>
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-2 mt-0.5">
                    <span class="w-2 h-2 rounded-full bg-sky-400"></span>
                    <h2 id="headerCompanyTitle" class="font-bold text-xs md:text-sm">${curComp().name}</h2>
                </div>
            </div>
        `;
    }

    // 21.4 بطاقة الأعمال الرقمية المنبثقة للمالك (Founder Digital Card + QR Code)
    window.openFounderDigitalCard = function() {
        document.getElementById("founderDigitalCardModal")?.remove();
        const pCfg = appData.platformConfig || {};
        const oName = pCfg.ownerName || "علاء الدين العبود";
        const oRole = pCfg.ownerRole || "مدير الموارد البشرية (HR) — مالك المنصة";
        const oPhone = pCfg.ownerPhone || "0997811005";
        const pName = pCfg.platformName || "منصة بصمة";
        const waNum = formatSyrianWhatsAppNumber(oPhone);
        const waDirectUrl = `https://wa.me/${waNum}`;
        const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&color=0369a1&bgcolor=ffffff&data=${encodeURIComponent(waDirectUrl)}`;

        document.body.insertAdjacentHTML("beforeend", `
            <div id="founderDigitalCardModal" class="fixed inset-0 z-[130] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-md w-full p-6 text-center space-y-4 border-2 border-amber-400">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div class="flex items-center gap-2">
                            <span class="verified-owner-badge">✓</span>
                            <span class="text-xs font-black">بطاقة المالك الرسمية المعتمدة</span>
                        </div>
                        <button type="button" onclick="document.getElementById('founderDigitalCardModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    <div class="flex flex-col items-center gap-2 pt-1">
                        <div class="basma-oval-emblem" style="width:58px;height:74px;">${BASMA_OVAL_FP_SVG}</div>
                        <div class="text-xl basma-gold-title">${pName}</div>
                        <div class="text-lg founder-dual-shimmer">${oName}</div>
                        <div class="text-xs font-bold opacity-85">${oRole}</div>
                        <div class="num-mono text-sm font-black px-3 py-1 rounded-lg border" style="background: var(--card-elevated); border-color: var(--border-col);" dir="ltr">${oPhone}</div>
                        <div class="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px] num-mono font-bold" dir="ltr">
                            <a href="mailto:alaa@basma-hr.com" class="px-2.5 py-0.5 rounded-full border no-underline text-amber-700" style="background:var(--card-elevated);border-color:var(--border-col);" title="الإدارة والمؤسّس">alaa@basma-hr.com</a>
                            <a href="mailto:info@basma-hr.com" class="px-2.5 py-0.5 rounded-full border no-underline text-sky-700" style="background:var(--card-elevated);border-color:var(--border-col);" title="الاستفسارات">info@basma-hr.com</a>
                            <a href="mailto:support@basma-hr.com" class="px-2.5 py-0.5 rounded-full border no-underline text-emerald-700" style="background:var(--card-elevated);border-color:var(--border-col);" title="الدعم الفني">support@basma-hr.com</a>
                        </div>
                    </div>

                    <div class="p-3 rounded-xl border inline-block bg-white shadow-sm" style="border-color: var(--border-col);">
                        <img src="${qrImgUrl}" alt="QR WhatsApp" class="w-36 h-36 mx-auto rounded" onerror="this.style.display='none'">
                        <div class="text-[11px] font-extrabold text-slate-700 mt-1.5">امسح الرمز للتواصل المباشر عبر واتساب</div>
                    </div>

                    <div>
                        <span class="text-[10.5px] font-bold opacity-70 block">التوقيع الرقمي المعتمد:</span>
                        ${OWNER_SIGNATURE_SVG}
                    </div>

                    <div class="grid grid-cols-3 gap-2 pt-2 border-t" style="border-color: var(--border-col);">
                        <a href="tel:${oPhone}" class="btn-lux btn-azure-primary !text-xs"><span>📞 اتصال</span></a>
                        <a href="${waDirectUrl}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-emerald-wa !text-xs"><span>💬 واتساب</span></a>
                        <button type="button" onclick="copyOwnerPhoneDirect()" class="btn-lux btn-dark-lux !text-xs"><span>📋 نسخ</span></button>
                    </div>
                </div>
            </div>
        `);
    };

    // 21.5 شريط الترحيب الذكي حسب الوقت + الساعة الرقمية والتاريخ الهجري والميلادي
    function injectLiveGreetingBanner() {
        const dashSec = document.getElementById("view-dashboard");
        if (!dashSec || document.getElementById("basmaGreetingBanner")) return;
        dashSec.insertAdjacentHTML("afterbegin", `
            <div id="basmaGreetingBanner" class="no-print">
                <div class="flex items-center gap-3">
                    <span id="greetTimeIcon" class="text-2xl">✨</span>
                    <div>
                        <h3 id="greetDynamicText" class="text-sm md:text-base font-black">مرحباً بك في منصة بصمة</h3>
                        <p id="greetDateSub" class="text-xs font-bold opacity-80 mt-0.5"></p>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <div class="live-clock-pill" dir="ltr">
                        <span>🕒</span>
                        <span id="basmaLiveClock">--:--:--</span>
                    </div>
                    <button type="button" onclick="openFounderDigitalCard()" class="btn-lux btn-basma-advance !py-1.5 !px-3 !text-xs">
                        <span>🪪 بطاقة المالك QR</span>
                    </button>
                </div>
            </div>
        `);

        let _v104CachedDateMin = -1;
        let _v104CachedDateText = "";
        let _v104LastGreetKey = "";
        function updateLiveClockAndGreeting() {
            if (document.body.classList.contains("v90-smart-dash-active")) return;
            const cEl = document.getElementById("basmaLiveClock");
            const gEl = document.getElementById("greetDynamicText");
            if (!cEl && !gEl) return;
            if (cEl && cEl.offsetParent === null && (!gEl || gEl.offsetParent === null)) return;

            const now = new Date();
            const h = now.getHours();
            const oName = appData.platformConfig?.ownerName || "علاء الدين العبود";
            const pName = appData.platformConfig?.platformName || "منصة بصمة";
            const firstName = oName.split(" ").slice(0, 2).join(" ");
            let greet = "مساء الخير", icon = "🌙";
            if (h >= 5 && h < 12) { greet = "صباح الخير والبركة"; icon = "☀️"; }
            else if (h >= 12 && h < 17) { greet = "طاب يومك بكل خير"; icon = "🌤️"; }

            const greetKey = `${greet}|${firstName}|${pName}`;
            if (gEl && _v104LastGreetKey !== greetKey) {
                _v104LastGreetKey = greetKey;
                gEl.innerHTML = `${greet} أستاذ <span class="founder-dual-shimmer">${firstName}</span> — أهلاً بك في <span class="basma-gold-title">${pName}</span>`;
                const iEl = document.getElementById("greetTimeIcon");
                if (iEl) iEl.innerText = icon;
            }
            if (cEl) cEl.innerText = now.toLocaleTimeString("en-US", { hour12: true });
            const dEl = document.getElementById("greetDateSub");
            if (dEl) {
                const curMin = now.getHours() * 60 + now.getMinutes();
                if (_v104CachedDateMin !== curMin || !_v104CachedDateText) {
                    _v104CachedDateMin = curMin;
                    let hijri = "";
                    try {
                        hijri = new Intl.DateTimeFormat("ar-SA-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(now);
                    } catch (e) {}
                    const greg = now.toLocaleDateString("ar-SY", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
                    _v104CachedDateText = hijri ? `${greg}  |  ${hijri}` : greg;
                }
                if (dEl.innerText !== _v104CachedDateText) dEl.innerText = _v104CachedDateText;
            }
        }
        updateLiveClockAndGreeting();
        if (!window._basmaClockInterval) {
            window._basmaClockInterval = setInterval(updateLiveClockAndGreeting, window.innerWidth <= 860 ? 15000 : 5000);
        }
    }

    // 21.6 زر الدعم الفني العائم لرؤساء الأقسام + العلامة المائية والتوقيع في التقارير
    function injectDeptSupportFabAndPaperSeals() {
        const pCfg = appData.platformConfig || {};
        const waNum = formatSyrianWhatsAppNumber(pCfg.ownerPhone || "0997811005");
        if (!document.getElementById("deptHeadSupportFab")) {
            const msg = `مرحباً أستاذ ${pCfg.ownerName || 'علاء الدين العبود'}، أتواصل معك من بوابة رئيس القسم في ${pCfg.platformName || 'منصة بصمة'}.`;
            document.body.insertAdjacentHTML("beforeend", `
                <a id="deptHeadSupportFab" class="no-print" href="https://wa.me/${waNum}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer">
                    <span>💬</span>
                    <span>تواصل مع الإدارة — ${pCfg.ownerName || 'علاء الدين العبود'}</span>
                </a>
            `);
        }

        // العلامة المائية الرسمية داخل ورق مسير الرواتب والتقارير
        ["payrollPaper", "reportPaper"].forEach(pid => {
            const paper = document.getElementById(pid);
            if (paper && !paper.querySelector(".official-paper-watermark")) {
                paper.insertAdjacentHTML("afterbegin", `
                    <div class="official-paper-watermark">معتمد عبر ${pCfg.platformName || 'منصة بصمة'} — ${pCfg.ownerName || 'علاء الدين العبود'}</div>
                `);
            }
        });

        // إضافة التوقيع الرقمي المرسوم بجانب اسم المالك في تذييل مسير الرواتب
        const paySigBox = document.querySelector("#payrollPaper .grid.grid-cols-3 > div:first-child");
        if (paySigBox && !paySigBox.querySelector(".owner-animated-sig")) {
            paySigBox.insertAdjacentHTML("beforeend", OWNER_SIGNATURE_SVG);
        }

        // جعل اسم المالك في الفوتر السفلي يفتح بطاقة المالك الرقمية أيضاً
        const footerName = document.querySelector("#basmaOfficialFooter .owner-shimmer-name");
        if (footerName && !footerName.hasAttribute("data-card-bound")) {
            footerName.setAttribute("data-card-bound", "1");
            footerName.style.cursor = "pointer";
            footerName.title = "اضغط لفتح بطاقة المالك الرقمية ورمز QR";
            footerName.onclick = () => openFounderDigitalCard();
        }
    }

    // ربط حزمة v5 بدورة العرض
    const v4RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        v4RenderAll();
        upgradeHeaderFounderAndPhone();
        injectLiveGreetingBanner();
        injectDeptSupportFabAndPaperSeals();
    };

    launchBiometricSplashIntro();
    upgradeHeaderFounderAndPhone();
    injectLiveGreetingBanner();
    injectDeptSupportFabAndPaperSeals();


    // ==================== 22. حزمة الترقية v6: إخفاء التصدير بالأقسام + مربعات الوثائق حسب الاختيار + قراءة الهوية بالذكاء الاصطناعي OCR + مزامنة فورية ====================

    // 22.1 ترقية قائمة اختيار نوع الوثيقة: لا تظهر مربعات الرفع إلا بعد اختيار نوع الوثيقة
    function upgradeDocSelectorToStrictConditional() {
        const sel = document.getElementById("f_docTypeSelector");
        const bioSec = document.getElementById("basmaPersonalExtraFieldsWrap");
        if (!sel || !bioSec) return;

        // إعطاء معرّف لحاوية أزرار تصدير الهوية في الاستمارة لإخفائها في الأقسام
        const exportIdBtn = bioSec.querySelector('button[onclick*="exportCurrentFormEmpIdToPdf"]');
        if (exportIdBtn && exportIdBtn.parentElement) {
            exportIdBtn.parentElement.id = "btnFormExportIdWrap";
            exportIdBtn.parentElement.classList.add("dept-hide-export");
        }

        // إعطاء معرّف لبطاقة الصورة الشخصية أيضاً
        const uploadGrid = bioSec.querySelector(".grid.grid-cols-1.md\\:grid-cols-3.gap-3\\.5");
        if (uploadGrid) {
            uploadGrid.id = "basmaDocUploadGrid";
            const cards = uploadGrid.querySelectorAll(":scope > .id-upload-zone");
            if (cards[0]) cards[0].id = "zone_personalCard";
        }

        if (!sel.hasAttribute("data-v6-strict")) {
            sel.setAttribute("data-v6-strict", "1");
            sel.innerHTML = `
                <option value="">— اختر نوع الوثيقة لإظهار مربع التحميل —</option>
                <option value="id">🪪 الهوية الشخصية (وجه + قفا + قراءة تلقائية OCR)</option>
                <option value="civil">📜 إخراج قيد (فردي / عائلي)</option>
                <option value="personal">👤 الصورة الشخصية للموظف</option>
                <option value="both">📂 عرض جميع الوثائق معاً</option>
            `;
            sel.value = "";

            // إضافة شريط حالة الوثائق المرفوعة + زر استخراج البيانات بالذكاء الاصطناعي OCR
            const bar = document.getElementById("docTypeSelectorBar");
            if (bar && !document.getElementById("ocrActionToolbar")) {
                bar.insertAdjacentHTML("afterend", `
                    <div id="ocrActionToolbar" class="hidden flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-emerald-500/40" style="background: rgba(16, 185, 129, 0.08);">
                        <div class="flex items-center gap-2 text-xs font-extrabold">
                            <span>🤖</span>
                            <span id="ocrStatusLabel">ارفع صورة الهوية لاستخراج (الاسم، الرقم الوطني، تاريخ الميلاد) وتفريغها تلقائياً في الحقول</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <button type="button" id="btnManualRunOcr" onclick="runSmartIdOcrExtraction()" class="btn-lux btn-emerald-wa !py-1 !px-3.5 !text-[11px]">
                                <span>✨ استخراج البيانات من الهوية الآن (OCR)</span>
                            </button>
                        </div>
                    </div>
                `);
            }
            toggleFormDocUploadZones("");
        }
    }

    window.toggleFormDocUploadZones = function(mode) {
        const grid = document.getElementById("basmaDocUploadGrid");
        const pCard = document.getElementById("zone_personalCard");
        const fCard = document.getElementById("zone_idFrontCard");
        const bCard = document.getElementById("zone_idBackCard");
        const cCard = document.getElementById("zone_civilRegCard");
        const cBtns = document.getElementById("civilPdfExportBtns");
        const ocrBar = document.getElementById("ocrActionToolbar");

        // إخفاء الكل أولاً
        [pCard, fCard, bCard, cCard].forEach(el => el?.classList.add("hidden"));
        cBtns?.classList.add("hidden");
        ocrBar?.classList.add("hidden");

        if (!mode) {
            grid?.classList.add("hidden");
            return;
        }

        grid?.classList.remove("hidden");
        if (mode === "id") {
            fCard?.classList.remove("hidden");
            bCard?.classList.remove("hidden");
            ocrBar?.classList.remove("hidden");
        } else if (mode === "civil") {
            cCard?.classList.remove("hidden");
            if (sessionRole !== "dept_head") cBtns?.classList.remove("hidden");
        } else if (mode === "personal") {
            pCard?.classList.remove("hidden");
        } else if (mode === "both") {
            [pCard, fCard, bCard, cCard].forEach(el => el?.classList.remove("hidden"));
            ocrBar?.classList.remove("hidden");
            if (sessionRole !== "dept_head") cBtns?.classList.remove("hidden");
        }
    };

    // تحديث loadEmployeeToForm و clearEmployeeForm بحيث لا تظهر المربعات إلا بعد الاختيار من القائمة المنسدلة
    const v5LoadEmpForm = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await v5LoadEmpForm(empId);
        upgradeDocSelectorToStrictConditional();
        const sel = document.getElementById("f_docTypeSelector");
        if (sel) {
            sel.value = "";
            toggleFormDocUploadZones("");
        }
        updateEmpCompletenessMeter();
    };

    const v5ClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        v5ClearForm();
        upgradeDocSelectorToStrictConditional();
        const sel = document.getElementById("f_docTypeSelector");
        if (sel) {
            sel.value = "";
            toggleFormDocUploadZones("");
        }
        clearFormDraftCache();
        updateEmpCompletenessMeter();
    };

    // 22.2 محرك استخراج البيانات من صورة الهوية الشخصية تلقائياً (Syrian ID Smart OCR Engine via Tesseract.js)
    let tesseractLoadPromise = null;
    function ensureTesseractLoaded() {
        if (window.Tesseract) return Promise.resolve(window.Tesseract);
        if (!tesseractLoadPromise) {
            tesseractLoadPromise = new Promise((resolve, reject) => {
                const sc = document.createElement("script");
                sc.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
                sc.onload = () => resolve(window.Tesseract);
                sc.onerror = () => reject(new Error("تعذر تحميل محرك القراءة الذكية (تحقق من الاتصال بالإنترنت)"));
                document.head.appendChild(sc);
            });
        }
        return tesseractLoadPromise;
    }

    function normalizeArabicDigits(str) {
        const map = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9',
                      '۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9' };
        return String(str || "").replace(/[٠-٩۰-۹]/g, ch => map[ch] || ch);
    }

    async function preprocessImageForOcr(dataUrl) {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(2, Math.max(1, 1400 / Math.max(img.width, img.height)));
                const c = document.createElement("canvas");
                c.width = Math.round(img.width * scale);
                c.height = Math.round(img.height * scale);
                const ctx = c.getContext("2d", { willReadFrequently: true });
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, c.width, c.height);
                ctx.drawImage(img, 0, 0, c.width, c.height);
                const idata = ctx.getImageData(0, 0, c.width, c.height);
                const d = idata.data;
                for (let i = 0; i < d.length; i += 4) {
                    let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                    g = Math.max(0, Math.min(255, (g - 128) * 1.45 + 135));
                    d[i] = d[i + 1] = d[i + 2] = g;
                }
                ctx.putImageData(idata, 0, 0);
                resolve(c.toDataURL("image/png"));
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
        });
    }

    function parseSyrianIdCardText(rawText) {
        const text = normalizeArabicDigits(rawText || "");
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const result = { natId: "", dob: "", name: "", gender: "", blood: "" };

        // 1. استخراج الرقم الوطني (11 رقماً متتالية أو مفصولة بمسافة خفيفة)
        const digitsOnlyMatches = text.match(/\b\d{11}\b/g);
        if (digitsOnlyMatches && digitsOnlyMatches.length) {
            result.natId = digitsOnlyMatches[0];
        } else {
            const compact11 = text.replace(/[^\d\n]/g, " ").match(/\d{11}/);
            if (compact11) result.natId = compact11[0];
        }

        // 2. استخراج تاريخ الميلاد (يدعم DD/MM/YYYY أو YYYY/MM/DD أو DD-MM-YYYY)
        const dateMatches = text.match(/\b(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2}|\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\b/g) || [];
        for (const dm of dateMatches) {
            const p = dm.split(/[\/\-\.]/).map(s => s.trim());
            let yyyy, mm, dd;
            if (p[0].length === 4) { [yyyy, mm, dd] = p; }
            else { [dd, mm, yyyy] = p; }
            const yNum = parseInt(yyyy, 10), mNum = parseInt(mm, 10), dNum = parseInt(dd, 10);
            if (yNum >= 1945 && yNum <= 2015 && mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
                result.dob = `${yyyy}-${String(mNum).padStart(2, "0")}-${String(dNum).padStart(2, "0")}`;
                break;
            }
        }

        // 3. استخراج الاسم الكامل (الاسم + الأب + النسبة من البطاقة السورية)
        const cleanAr = (s) => s.replace(/[^\u0600-\u06FF\s]/g, " ").replace(/\s+/g, " ").trim();
        let firstName = "", fatherName = "", surName = "";
        for (const ln of lines) {
            const c = cleanAr(ln);
            if (!firstName && /(الاسم|الإسم)\s*[:\-]?\s*/.test(ln)) {
                firstName = cleanAr(ln.replace(/.*(الاسم|الإسم)\s*[:\-]?\s*/, ""));
            } else if (!surName && /(النسبة|الكنية|الشهرة)\s*[:\-]?\s*/.test(ln)) {
                surName = cleanAr(ln.replace(/.*(النسبة|الكنية|الشهرة)\s*[:\-]?\s*/, ""));
            } else if (!fatherName && /(الأب|الاب|اسم الأب|اسم الاب)\s*[:\-]?\s*/.test(ln)) {
                fatherName = cleanAr(ln.replace(/.*(اسم\s*)?(الأب|الاب)\s*[:\-]?\s*/, ""));
            }
        }
        const combined = [firstName, fatherName, surName].filter(Boolean).join(" ").trim();
        if (combined.split(" ").length >= 2) {
            result.name = combined;
        } else {
            // محاولة ذكية لاستخراج سطر اسم عربي نظيف
            const stopWords = /الجمهورية|العربية|السورية|بطاقة|شخصية|وزارة|الداخلية|الشؤون|المدنية|تاريخ|الميلاد|الولادة|الأمانة|القيد|الرقم|الوطني|العنوان|الموطن|الجنسية|الأم|الام/;
            const cand = lines.map(cleanAr).find(l => {
                const words = l.split(" ").filter(w => w.length >= 2);
                return words.length >= 2 && words.length <= 4 && !stopWords.test(l);
            });
            if (cand) result.name = cand;
        }

        // 4. الجنس
        if (/أنثى|انثى/.test(text)) result.gender = "أنثى";
        else if (/ذكر/.test(text)) result.gender = "ذكر";

        // 5. زمرة الدم
        const bloodMatch = text.match(/\b(AB|A|B|O)\s*[\+\-]\b/i);
        if (bloodMatch) result.blood = bloodMatch[0].replace(/\s+/g, "").toUpperCase();

        return result;
    }

    function setFieldWithGlow(elId, val, overwrite = false) {
        const el = document.getElementById(elId);
        if (!el || !val) return false;
        if (!overwrite && el.value && el.value.trim() !== "") return false;
        el.value = val;
        el.classList.remove("ocr-filled-glow");
        void el.offsetWidth;
        el.classList.add("ocr-filled-glow");
        return true;
    }

    window.runSmartIdOcrExtraction = async function(targetDataUrl = null) {
        const imagesToScan = [];
        if (targetDataUrl) imagesToScan.push(targetDataUrl);
        else {
            if (tempIdFrontData) imagesToScan.push(tempIdFrontData);
            if (tempIdBackData) imagesToScan.push(tempIdBackData);
        }
        if (!imagesToScan.length) {
            alert("⚠️ يرجى رفع صورة الوجه الأول أو القفا للهوية الشخصية أولاً!");
            return;
        }

        const statusLbl = document.getElementById("ocrStatusLabel");
        const runBtn = document.getElementById("btnManualRunOcr");
        if (runBtn) runBtn.disabled = true;
        if (statusLbl) statusLbl.innerText = "⏳ جاري تشغيل محرك الذكاء الاصطناعي لقراءة الهوية...";
        showToast("🤖 جاري قراءة بيانات الهوية وتفريغها تلقائياً...");

        try {
            const Tesseract = await ensureTesseractLoaded();
            let combinedText = "";
            for (let i = 0; i < imagesToScan.length; i++) {
                const prepped = await preprocessImageForOcr(imagesToScan[i]);
                const { data } = await Tesseract.recognize(prepped, "ara+eng", {
                    logger: m => {
                        if (m.status === "recognizing text" && statusLbl) {
                            const pct = Math.round((m.progress || 0) * 100);
                            statusLbl.innerText = `🤖 جاري قراءة الهوية (${i + 1}/${imagesToScan.length})... ${pct}%`;
                        }
                    }
                });
                combinedText += "\n" + (data?.text || "");
            }

            const parsed = parseSyrianIdCardText(combinedText);
            const filled = [];
            if (setFieldWithGlow("f_natId", parsed.natId, false)) filled.push("الرقم الوطني");
            if (setFieldWithGlow("f_dob", parsed.dob, false)) {
                filled.push("تاريخ الميلاد");
                const qa = document.getElementById("f_quickAge");
                if (qa) qa.value = calcAge(parsed.dob);
            }
            if (setFieldWithGlow("f_name", parsed.name, false)) filled.push("الاسم");
            if (parsed.gender && document.getElementById("f_gender")) {
                document.getElementById("f_gender").value = parsed.gender;
                filled.push("الجنس");
            }
            if (setFieldWithGlow("f_custom", parsed.blood, false)) filled.push("زمرة الدم");

            updateLiveFormPreview();
            checkEmployeeDuplicateLive();
            updateEmpCompletenessMeter();

            if (filled.length > 0) {
                if (statusLbl) statusLbl.innerText = `✅ تم تفريغ البيانات تلقائياً بنجاح: (${filled.join("، ")}) — يرجى مراجعتها`;
                showToast(`✨ تم استخراج وتفريغ: ${filled.join("، ")}`);
            } else {
                if (statusLbl) statusLbl.innerText = `ℹ️ لم يتم رصد حقول فارغة جديدة (أو الصورة بحاجة لإضاءة أوضح) — يمكنك تعديل الحقول يدوياً`;
                showToast("ℹ️ تمت القراءة — تأكد من وضوح الصورة أو تفريغ الحقول المستهدفة");
            }
        } catch (err) {
            if (statusLbl) statusLbl.innerText = "⚠️ تعذر تشغيل القراءة التلقائية (تأكد من الاتصال بالإنترنت)";
            showToast("⚠️ تعذر تشغيل OCR — تحقق من الإنترنت");
        } finally {
            if (runBtn) runBtn.disabled = false;
        }
    };

    // تم إلغاء القراءة التلقائية للهوية (OCR) بناءً على طلب v81 — رفع الصور فقط بدون تعديل أو تفريغ الحقول
    const v5HandleMediaUpload = window.handleEmpMediaUpload;
    window.handleEmpMediaUpload = async function(ev, type) {
        await v5HandleMediaUpload(ev, type);
        if (typeof updateEmpCompletenessMeter === "function") updateEmpCompletenessMeter();
    };

    // 22.3 حل جذري لتأخر تحديث أكواد وصلاحيات الأقسام (مزامنة فورية فائقة السرعة بدون كاش)
    let lastRemoteConfigDigest = "";
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        reloadFromLocalStorageIfNewer(true);
        const url = getActiveCloudEndpoint();
        if (!url) return;
        try {
            const sep = url.includes("?") ? "&" : "?";
            const res = await fetch(`${url}${sep}t=${Date.now()}&_r=${Math.random().toString(36).slice(2)}`, {
                method: "GET",
                cache: "no-store",
                headers: { "Cache-Control": "no-cache, no-store, must-revalidate", "Pragma": "no-cache" }
            });
            if (!res.ok) return;
            const json = await res.json();
            if (!json || json.empty) { await pushToCloud(true); return; }

            if (json.companies) {
                const remoteTime = Number(json.updatedAt) || 0;
                const localTime = Number(appData.updatedAt) || 0;

                // حساب بصمة سريعة لأكواد وصلاحيات الأقسام والثيم والخط لتطبيقها فوراً حتى لو اختلفت ساعة الجهازين
                const cfgDigest = JSON.stringify({
                    t: json.theme,
                    p: json.adminPass,
                    f: json.platformConfig?.fontFamily,
                    dp: Object.fromEntries(Object.entries(json.companies).map(([k, c]) => [k, { pw: c.deptPasswords, pr: c.deptPermissions }]))
                });
                const configChanged = (cfgDigest !== lastRemoteConfigDigest);

                if (forceApply || remoteTime > localTime || configChanged || showFeedback) {
                    lastRemoteConfigDigest = cfgDigest;
                    const prevUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;

                    if (forceApply || remoteTime > localTime || showFeedback) {
                        appData.companies = json.companies;
                    } else if (configChanged) {
                        // دمج فوري لأكواد الأقسام والصلاحيات دون المساس بما يكتبه المستخدم
                        Object.keys(json.companies).forEach(cid => {
                            if (appData.companies[cid]) {
                                appData.companies[cid].deptPasswords = json.companies[cid].deptPasswords || appData.companies[cid].deptPasswords;
                                appData.companies[cid].deptPermissions = json.companies[cid].deptPermissions || appData.companies[cid].deptPermissions;
                                appData.companies[cid].facilityPass = json.companies[cid].facilityPass || appData.companies[cid].facilityPass;
                            } else {
                                appData.companies[cid] = json.companies[cid];
                            }
                        });
                    }

                    if (json.theme) appData.theme = json.theme;
                    if (json.adminPass) appData.adminPass = json.adminPass;
                    if (json.fieldLabels) appData.fieldLabels = json.fieldLabels;
                    if (json.platformConfig) appData.platformConfig = json.platformConfig;
                    if (json.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = json.customEmployeeFieldDefs;
                    if (remoteTime > localTime) appData.updatedAt = remoteTime;

                    ensureDataIntegrity();
                    safeSaveAppDataToLocalStorage();

                    // تطبيق فوري للثيم والخط حتى على شاشة الدخول
                    if (appData.theme) document.documentElement.setAttribute("data-theme", appData.theme);
                    if (appData.platformConfig?.fontFamily) document.documentElement.style.setProperty("--basma-font", appData.platformConfig.fontFamily);

                    const newUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                    if (isLoggedIn) {
                        if (Date.now() - lastUserKeystrokeTime > 2000 || showFeedback || configChanged) {
                            renderAllViews();
                        }
                        if (sessionRole === "hr" && newUnread > prevUnread) {
                            playAlertAlarmSound();
                            const latest = curComp().hrAlerts[0];
                            if (latest) showToast(`🔔 تنبيه جديد: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                        }
                    }
                }
                if (showFeedback) showToast("⚡ تمت المزامنة الفورية مع السيرفر بنجاح");
            }
        } catch (err) {
            if (showFeedback) showToast("💾 تمت المزامنة عبر التخزين المحلي");
        }
    };

    // مزامنة فائقة السرعة كل 2.5 ثانية (حتى على شاشة الدخول) + فورية عند العودة للنافذة
    if (!window._basmaFastSyncBound) {
        window._basmaFastSyncBound = true;
        /* removed 2500ms loop that closed mobile keyboard on login screen */
        window.addEventListener("focus", () => {
            if (isLoggedIn && !(typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81())) {
                pullFromCloud(false, false);
            }
        });
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible" && isLoggedIn && !(typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81())) {
                pullFromCloud(false, false);
            }
        });
    }

    // إجبار pullFromCloud(false, true) داخل attemptLogin قبل التحقق من كلمة السر
    const v5AttemptLogin = window.attemptLogin;
    window.attemptLogin = async function() {
        await pullFromCloud(false, true);
        return await v5AttemptLogin();
    };

    // 22.4 الإضافات الذكية المفيدة: (1) كاشف التكرار الفوري + (2) مؤشر اكتمال ملف الموظف % + (3) حفظ مسودة تلقائي
    function injectSmartFormAssistants() {
        const previewBox = document.getElementById("liveFormPreview");
        if (!previewBox || document.getElementById("empCompletenessBarWrap")) return;

        previewBox.insertAdjacentHTML("afterend", `
            <div id="empCompletenessBarWrap" class="space-y-1.5 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="font-extrabold">📊 مؤشر اكتمال ملف الموظف الذكي:</span>
                    <div class="flex items-center gap-2">
                        <span id="empMissingHints" class="text-[11px] font-bold opacity-80"></span>
                        <b id="empCompletenessPct" class="num-mono font-black text-sky-600">0%</b>
                    </div>
                </div>
                <div class="w-full h-2 rounded-full bg-slate-300/60 overflow-hidden">
                    <div id="empCompletenessFill" class="h-full rounded-full transition-all duration-300" style="width:0%; background: linear-gradient(90deg, #0284c7, #10b981);"></div>
                </div>
                <div id="smartDuplicateAlertBox" class="hidden p-2 rounded-lg bg-rose-500/15 border border-rose-500 text-rose-700 font-extrabold text-[11.5px]"></div>
                <div id="smartDraftRecoveryBox" class="hidden p-2 rounded-lg bg-amber-500/15 border border-amber-500 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-bold">
                    <span>💾 توجد مسودة غير محفوظة من جلستك السابقة!</span>
                    <div class="flex gap-1.5">
                        <button type="button" onclick="restoreFormDraftCache()" class="btn-lux btn-basma-advance !py-0.5 !px-3 !text-[11px]">استعادة المسودة</button>
                        <button type="button" onclick="clearFormDraftCache()" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[11px]">تجاهل</button>
                    </div>
                </div>
            </div>
        `);

        // ربط الأحداث بالحقول
        ["f_id", "f_name", "f_natId", "f_phone", "f_dob", "f_hireDate", "f_salary"].forEach(fid => {
            const el = document.getElementById(fid);
            if (el && !el.hasAttribute("data-v6-smart")) {
                el.setAttribute("data-v6-smart", "1");
                el.addEventListener("input", () => {
                    checkEmployeeDuplicateLive();
                    updateEmpCompletenessMeter();
                    saveFormDraftCache();
                });
            }
        });
        checkSavedFormDraft();
    }

    window.checkEmployeeDuplicateLive = function() {
        const box = document.getElementById("smartDuplicateAlertBox");
        if (!box) return;
        const curId = (document.getElementById("f_id")?.value || "").trim();
        const nat = (document.getElementById("f_natId")?.value || "").trim();
        const phone = (document.getElementById("f_phone")?.value || "").trim();
        const warnings = [];

        (curComp().employees || []).forEach(e => {
            if (String(e.id).trim() === curId) return;
            if (nat && nat.length >= 7 && String(e.natId || "").trim() === nat) {
                warnings.push(`⚠️ الرقم الوطني (${nat}) مسجل مسبقاً للموظف: ${e.name} (ID #${e.id})`);
            }
            if (phone && phone.length >= 8 && String(e.phone || "").trim() === phone) {
                warnings.push(`⚠️ رقم الهاتف (${phone}) مسجل مسبقاً للموظف: ${e.name} (ID #${e.id})`);
            }
        });

        if (warnings.length) {
            box.innerHTML = warnings.join("<br>");
            box.classList.remove("hidden");
        } else {
            box.classList.add("hidden");
        }
    };

    window.updateEmpCompletenessMeter = function() {
        const pctEl = document.getElementById("empCompletenessPct");
        const fillEl = document.getElementById("empCompletenessFill");
        const hintEl = document.getElementById("empMissingHints");
        if (!pctEl || !fillEl) return;

        const checks = [
            { ok: Boolean(document.getElementById("f_name")?.value.trim()), lbl: "الاسم" },
            { ok: Boolean(document.getElementById("f_natId")?.value.trim()), lbl: "الرقم الوطني" },
            { ok: Boolean(document.getElementById("f_phone")?.value.trim()), lbl: "الهاتف" },
            { ok: Boolean(document.getElementById("f_dob")?.value.trim()), lbl: "الميلاد" },
            { ok: Boolean(document.getElementById("f_hireDate")?.value.trim()), lbl: "التعيين" },
            { ok: Boolean(tempIdFrontData || tempCivilRegData), lbl: "صورة الهوية/القيد" }
        ];
        const done = checks.filter(c => c.ok).length;
        const pct = Math.round((done / checks.length) * 100);
        const missing = checks.filter(c => !c.ok).map(c => c.lbl);

        pctEl.innerText = pct + "%";
        fillEl.style.width = pct + "%";
        fillEl.style.background = pct === 100
            ? "linear-gradient(90deg, #059669, #10b981)"
            : (pct >= 60 ? "linear-gradient(90deg, #0284c7, #38bdf8)" : "linear-gradient(90deg, #d97706, #f59e0b)");
        if (hintEl) hintEl.innerText = missing.length ? `ينقص: ${missing.slice(0, 3).join("، ")}` : "ملف مكتمل 100% ✅";
    };

    const DRAFT_KEY = "basma_emp_form_draft_v6";
    function saveFormDraftCache() {
        const nameVal = document.getElementById("f_name")?.value.trim();
        if (!nameVal) return;
        const draft = {};
        ["f_id","f_name","f_natId","f_phone","f_dob","f_hireDate","f_endDate","f_salary","f_custom","f_notes"].forEach(id => {
            draft[id] = document.getElementById(id)?.value || "";
        });
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {}
    }
    function checkSavedFormDraft() {
        try {
            const raw = localStorage.getItem(DRAFT_KEY);
            const box = document.getElementById("smartDraftRecoveryBox");
            if (raw && box && !document.getElementById("f_name")?.value.trim()) {
                box.classList.remove("hidden");
            }
        } catch (e) {}
    }
    window.restoreFormDraftCache = function() {
        try {
            const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}");
            Object.entries(draft).forEach(([id, val]) => {
                const el = document.getElementById(id);
                if (el && val) el.value = val;
            });
            document.getElementById("smartDraftRecoveryBox")?.classList.add("hidden");
            updateLiveFormPreview();
            updateEmpCompletenessMeter();
            showToast("💾 تمت استعادة المسودة بنجاح");
        } catch (e) {}
    };
    window.clearFormDraftCache = function() {
        try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
        document.getElementById("smartDraftRecoveryBox")?.classList.add("hidden");
    };

    // ربط حزمة v6 بدورة العرض
    const v5RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        v5RenderAll();
        upgradeDocSelectorToStrictConditional();
        injectSmartFormAssistants();
        updateEmpCompletenessMeter();
    };

    upgradeDocSelectorToStrictConditional();
    injectSmartFormAssistants();
    updateEmpCompletenessMeter();


    // ==================== 23. حزمة الترقية v7: الرقابة الذكية + سجل التدقيق + إغلاق وأرشفة الشهر + تقييم الموظف وموظف الشهر ====================

    function ensureV7CompanyFields() {
        Object.values(appData.companies || {}).forEach(comp => {
            if (!Array.isArray(comp.auditLogs)) comp.auditLogs = [];
            if (!Array.isArray(comp.monthlyArchives)) comp.monthlyArchives = [];
            (comp.employees || []).forEach(emp => {
                if (emp.rating === undefined) emp.rating = 0;
                if (emp.ratingNote === undefined) emp.ratingNote = "";
                if (emp.ratingPeriod === undefined) emp.ratingPeriod = "";
                if (emp.ratingBy === undefined) emp.ratingBy = "";
                if (!Array.isArray(emp.ratingCriteria)) emp.ratingCriteria = [];
                if (!Array.isArray(emp.ratingLogs)) emp.ratingLogs = [];
            });
        });
    }
    ensureV7CompanyFields();

    // ---------- 23.1 سجل التدقيق الكامل (Audit Trail) ----------
    window.recordAuditLog = function(category, action, empName, empId, details) {
        ensureV7CompanyFields();
        const actor = (sessionRole === "dept_head" && sessionDept)
            ? `رئيس قسم (${sessionDept})`
            : `${appData.platformConfig?.ownerName || 'مدير HR'} (HR)`;
        const entry = {
            id: "aud_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            time: new Date().toLocaleString("ar-SY"),
            iso: new Date().toISOString(),
            actor,
            category: category || "عام",
            action: action || "تعديل",
            empName: empName || "—",
            empId: empId || "—",
            details: details || ""
        };
        curComp().auditLogs.unshift(entry);
        if (curComp().auditLogs.length > 350) curComp().auditLogs = curComp().auditLogs.slice(0, 350);
    };

    // ربط التدقيق التلقائي بكافة العمليات الحساسة
    const v6UpdatePayrollField = window.updateEmpPayrollField;
    window.updateEmpPayrollField = async function(empId, fieldName, rawVal) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const oldVal = emp ? emp[fieldName] : "";
        const fieldArabic = { workHours: "ساعات الدوام", workDays: "أيام الدوام", bonus: "المكافآت", deductions: "السلف والخصومات" }[fieldName] || fieldName;
        if (emp && String(oldVal) !== String(Number(rawVal) || 0)) {
            recordAuditLog("رواتب وساعات", `تعديل ${fieldArabic}`, emp.name, emp.id, `من (${oldVal ?? 0}) إلى (${Number(rawVal) || 0})`);
        }
        return await v6UpdatePayrollField(empId, fieldName, rawVal);
    };

    const v6ChangeCalcMode = window.changeEmpCalcMode;
    window.changeEmpCalcMode = async function(empId, newMode) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp && emp.calcMode !== newMode) {
            recordAuditLog("رواتب وساعات", "تغيير نظام الاحتساب", emp.name, emp.id, `من (${emp.calcMode || 'ساعات'}) إلى (${newMode})`);
        }
        return await v6ChangeCalcMode(empId, newMode);
    };

    const v6SaveFinance = window.saveDeptActiveFinanceEntry;
    window.saveDeptActiveFinanceEntry = async function() {
        const empId = document.getElementById("daf_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const amount = Number(document.getElementById("daf_amountInput")?.value) || 0;
        const note = document.getElementById("daf_note")?.value.trim() || "";
        if (emp && amount > 0) {
            recordAuditLog("سلف ومالية", `تسجيل ${selectedFinType}`, emp.name, emp.id, `المبلغ: ${amount.toLocaleString()} ل.س${note ? ' | ' + note : ''}`);
        }
        return await v6SaveFinance();
    };

    const v6SaveLeave = window.saveJustifiedLeaveEntry;
    window.saveJustifiedLeaveEntry = async function() {
        const empId = document.getElementById("jl_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const num = Number(document.getElementById("jl_amount")?.value) || 0;
        const reason = document.getElementById("jl_reason")?.value.trim() || "";
        if (emp && num > 0) {
            recordAuditLog("إجازات", `إجازة (${selectedLeaveMode})`, emp.name, emp.id, `المدة: ${num} ${selectedLeaveMode === 'ساعي' ? 'ساعة' : 'يوم'}${reason ? ' | ' + reason : ''}`);
        }
        return await v6SaveLeave();
    };

    const v6SaveNewEmp = window.saveNewEmployee;
    window.saveNewEmployee = async function() {
        const empId = document.getElementById("f_id")?.value.trim();
        const empName = document.getElementById("f_name")?.value.trim();
        const newSal = Number(document.getElementById("f_salary")?.value) || 0;
        const existing = (curComp().employees || []).find(e => String(e.id).trim() === String(empId));
        if (empId && empName) {
            if (existing) {
                const salDiff = (existing.salary !== newSal && sessionRole === "hr")
                    ? ` | تعديل الراتب: ${(Number(existing.salary)||0).toLocaleString()} ⬅️ ${newSal.toLocaleString()}`
                    : "";
                recordAuditLog("بيانات الموظفين", "تعديل بطاقة موظف", empName, empId, `القسم: ${document.getElementById("f_mainDept")?.value || existing.mainDept}${salDiff}`);
            } else {
                recordAuditLog("بيانات الموظفين", "إضافة موظف جديد", empName, empId, `القسم: ${document.getElementById("f_mainDept")?.value || ''} | الراتب: ${newSal.toLocaleString()} ل.س`);
            }
        }
        return await v6SaveNewEmp();
    };

    const v6DeleteEmp = window.deleteEmployeeById;
    window.deleteEmployeeById = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const beforeLen = (curComp().employees || []).length;
        await v6DeleteEmp(empId);
        if (emp && (curComp().employees || []).length < beforeLen) {
            recordAuditLog("بيانات الموظفين", "حذف سجل موظف", emp.name, emp.id, `كان في قسم (${emp.mainDept})`);
            safeSaveAppDataToLocalStorage();
        }
    };

    window.openAuditTrailModal = function() {
        if (sessionRole === "dept_head") return;
        ensureV7CompanyFields();
        document.getElementById("basmaAuditTrailModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaAuditTrailModal" class="fixed inset-0 z-[128] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-5xl w-full p-5 text-right max-h-[92vh] overflow-y-auto space-y-4 border-2 border-sky-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">🛡️ سجل التدقيق والرقابة الشامل (Audit Trail)</h3>
                            <p class="text-xs font-bold opacity-80">توثيق سري ودقيق لجميع التعديلات على الرواتب، الساعات، السلف، الإجازات، والتقييمات</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="clearAuditTrailSecure()" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-xs"><span>🗑️ مسح السجل</span></button>
                            <button type="button" onclick="document.getElementById('basmaAuditTrailModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-xs"><span>إغلاق ✕</span></button>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <select id="aud_catFilter" onchange="renderAuditTrailRows()" class="lux-input font-bold">
                            <option value="الكل">كل التصنيفات</option>
                            <option value="رواتب وساعات">💰 رواتب وساعات</option>
                            <option value="سلف ومالية">💳 سلف ومالية</option>
                            <option value="إجازات">🌴 إجازات</option>
                            <option value="تقييم">⭐ تقييم الأداء</option>
                            <option value="بيانات الموظفين">👤 بيانات الموظفين</option>
                            <option value="أرشفة شهر">🔒 أرشفة وإغلاق الأشهر</option>
                        </select>
                        <input type="text" id="aud_search" oninput="renderAuditTrailRows()" placeholder="🔍 ابحث باسم الموظف، الرقم، أو المنفّذ..." class="md:col-span-2 lux-input">
                    </div>
                    <div class="overflow-x-auto rounded-xl border" style="border-color: var(--border-col);">
                        <table class="w-full text-xs text-center border-collapse">
                            <thead>
                                <tr class="soft-table-head">
                                    <th class="p-2">الوقت والتاريخ</th>
                                    <th class="p-2">المنفّذ</th>
                                    <th class="p-2">التصنيف</th>
                                    <th class="p-2">العملية</th>
                                    <th class="p-2">الموظف</th>
                                    <th class="p-2 text-right">التفاصيل (قبل ⬅️ بعد)</th>
                                </tr>
                            </thead>
                            <tbody id="auditTrailTableBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        `);
        renderAuditTrailRows();
    };

    window.renderAuditTrailRows = function() {
        const cat = document.getElementById("aud_catFilter")?.value || "الكل";
        const q = (document.getElementById("aud_search")?.value || "").trim().toLowerCase();
        const logs = (curComp().auditLogs || []).filter(l => {
            if (cat !== "الكل" && l.category !== cat) return false;
            if (q && !`${l.actor} ${l.category} ${l.action} ${l.empName} ${l.empId} ${l.details}`.toLowerCase().includes(q)) return false;
            return true;
        });
        const tbody = document.getElementById("auditTrailTableBody");
        if (!tbody) return;
        if (!logs.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="p-6 text-center opacity-70 font-bold">لا توجد حركات مسجلة في سجل التدقيق مطابقة للبحث حالياً.</td></tr>`;
            return;
        }
        tbody.innerHTML = logs.map(l => `
            <tr>
                <td class="p-2 num-mono text-[11px]">${l.time}</td>
                <td class="p-2 font-extrabold">${l.actor}</td>
                <td class="p-2"><span class="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-[10.5px] font-extrabold">${l.category}</span></td>
                <td class="p-2 font-black">${l.action}</td>
                <td class="p-2 font-bold">${l.empName} <span class="num-mono opacity-70">(#${l.empId})</span></td>
                <td class="p-2 text-right font-semibold">${l.details || '—'}</td>
            </tr>
        `).join("");
    };

    window.clearAuditTrailSecure = async function() {
        const pass = prompt("🔒 لتصفير سجل التدقيق السري، أدخل كلمة مرور المدير:");
        if (pass === null) return;
        if (pass.trim() !== String(appData.adminPass).trim()) { alert("❌ كلمة المرور غير صحيحة!"); return; }
        curComp().auditLogs = [];
        await persistData();
        renderAuditTrailRows();
        showToast("🗑️ تم مسح سجل التدقيق بنجاح");
    };

    // ---------- 23.2 رادار الرقابة الذكية في لوحة القيادة ----------
    function renderSmartRadarPanel() {
        if (sessionRole === "dept_head") return;
        const dash = document.getElementById("view-dashboard");
        if (!dash) return;
        ensureV7CompanyFields();

        let panel = document.getElementById("basmaSmartRadarPanel");
        if (!panel) {
            const kpiGrid = dash.querySelector(".grid.grid-cols-2.md\\:grid-cols-6");
            const anchor = kpiGrid || dash.firstElementChild;
            if (!anchor) return;
            anchor.insertAdjacentHTML("afterend", `<div id="basmaSmartRadarPanel" class="lux-card p-4 space-y-3 no-print"></div>`);
            panel = document.getElementById("basmaSmartRadarPanel");
        }

        const emps = (curComp().employees || []).filter(e => getStatus(e.endDate) === "على رأس عمله");
        const today = new Date();

        const probationSoon = [];
        const noBiometric = [];
        const missingDocs = [];
        const ageOrLeaveFlags = [];

        emps.forEach(e => {
            if (e.hireDate) {
                const hd = new Date(e.hireDate);
                if (!isNaN(hd)) {
                    const days = Math.floor((today - hd) / 86400000);
                    if (days >= 70 && days <= 95) probationSoon.push({ emp: e, days });
                }
            }
            if (e.biometricRegistered === false) noBiometric.push(e);
            const hasDoc = Boolean((e.idFrontImg && e.idFrontImg !== "") || (e.civilRegImg && e.civilRegImg !== ""));
            if (!hasDoc) missingDocs.push(e);

            const age = calcAge(e.dob);
            const p = calculateEmployeePayroll(e);
            if (age !== "" && age < 18) ageOrLeaveFlags.push({ emp: e, tag: `قاصر (${age} سنة)` });
            if (p.excessLeaveDays > 0) ageOrLeaveFlags.push({ emp: e, tag: `تجاوز إجازات (+${p.excessLeaveDays}ي)` });
        });

        const totalFlags = probationSoon.length + noBiometric.length + missingDocs.length + ageOrLeaveFlags.length;
        const auditCount = (curComp().auditLogs || []).length;

        const renderChips = (list, labelFn) => {
            if (!list.length) return `<span class="text-[11px] font-bold text-emerald-600">✅ الوضع مثالي — لا توجد ملاحظات</span>`;
            return `<div class="flex flex-wrap gap-1.5 mt-1">${list.slice(0, 6).map(item => {
                const emp = item.emp || item;
                return `<button type="button" onclick="loadEmployeeToForm('${escAttrJs(emp.id)}')" class="radar-emp-chip" title="اضغط لفتح ملف الموظف"><span>#${emp.id}</span><span>${emp.name}</span>${labelFn ? `<span class="opacity-75">(${labelFn(item)})</span>` : ''}</button>`;
            }).join("")}${list.length > 6 ? `<span class="text-[10.5px] font-extrabold opacity-75">+${list.length - 6} آخرين</span>` : ''}</div>`;
        };

        panel.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b" style="border-color: var(--border-col);">
                <div class="flex items-center gap-2">
                    <span class="text-lg">📡</span>
                    <div>
                        <h3 class="text-sm font-black">رادار الرقابة الذكية والتنبيهات الاستباقية</h3>
                        <p class="text-[11px] font-bold opacity-80">رصد تلقائي لانتهاء فترة التجربة، نقص الوثائق، حالة البصمة، وتجاوز الإجازات</p>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black ${totalFlags > 0 ? 'bg-amber-500/20 text-amber-700 border border-amber-400' : 'bg-emerald-500/20 text-emerald-700 border border-emerald-400'}">${totalFlags} تنبيه</span>
                </div>
                <button type="button" onclick="openAuditTrailModal()" class="btn-lux btn-ocean-royal !py-1.5 !px-4 !text-xs">
                    <span>🛡️ سجل التدقيق الكامل (${auditCount})</span>
                </button>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div class="radar-item-card border-r-4 border-r-amber-500">
                    <div class="flex items-center justify-between font-black"><span>⏳ نهاية التجربة (90 يوم)</span><b class="num-mono">${probationSoon.length}</b></div>
                    ${renderChips(probationSoon, x => `${x.days} يوم`)}
                </div>
                <div class="radar-item-card border-r-4 border-r-rose-500">
                    <div class="flex items-center justify-between font-black"><span>👆 غير مسجل بالبصمة</span><b class="num-mono">${noBiometric.length}</b></div>
                    ${renderChips(noBiometric, null)}
                </div>
                <div class="radar-item-card border-r-4 border-r-sky-500">
                    <div class="flex items-center justify-between font-black"><span>🪪 بدون هوية / إخراج قيد</span><b class="num-mono">${missingDocs.length}</b></div>
                    ${renderChips(missingDocs, null)}
                </div>
                <div class="radar-item-card border-r-4 border-r-purple-500">
                    <div class="flex items-center justify-between font-black"><span>⚠️ قاصرون / تجاوز إجازات</span><b class="num-mono">${ageOrLeaveFlags.length}</b></div>
                    ${renderChips(ageOrLeaveFlags, x => x.tag)}
                </div>
            </div>
        `;
    }

    // ---------- 23.3 إغلاق وأرشفة الشهر في مسير الرواتب ----------
    function injectMonthlyArchiveButtons() {
        const resetBtn = document.querySelector('#view-payroll button[onclick="resetAllPayrollHoursTo208()"]');
        if (!resetBtn || document.getElementById("btnCloseArchiveMonth")) return;
        const archCount = (curComp().monthlyArchives || []).length;
        resetBtn.insertAdjacentHTML("beforebegin", `
            <button type="button" id="btnCloseArchiveMonth" onclick="openCloseMonthModal()" class="btn-lux btn-crimson-lux !py-1.5 !px-4 !text-xs">
                <span>🔒 إغلاق وأرشفة الشهر</span>
            </button>
            <button type="button" id="btnViewMonthlyArchives" onclick="openMonthlyArchivesModal()" class="btn-lux btn-basma-leave !py-1.5 !px-4 !text-xs">
                <span>📚 أرشيف الأشهر (<span id="lblArchiveMonthCount" class="num-mono">${archCount}</span>)</span>
            </button>
        `);
    }

    function updateArchiveCountBadge() {
        const el = document.getElementById("lblArchiveMonthCount");
        if (el) el.innerText = (curComp().monthlyArchives || []).length;
    }

    function getNextMonthStr(ym) {
        const parts = String(ym || "").split("-");
        if (parts.length !== 2) return ym;
        let y = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
        if (isNaN(y) || isNaN(m)) return ym;
        m++;
        if (m > 12) { m = 1; y++; }
        return `${y}-${String(m).padStart(2, "0")}`;
    }

    window.openCloseMonthModal = function() {
        ensureV7CompanyFields();
        const period = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const list = (curComp().employees || []).filter(e => getStatus(e.endDate) === "على رأس عمله");
        let sumBase = 0, sumOt = 0, sumBon = 0, sumDed = 0, sumNet = 0;
        list.forEach(e => {
            const p = calculateEmployeePayroll(e);
            sumBase += p.base; sumOt += p.overtimePay; sumBon += p.bonus;
            sumDed += (p.shortageDed + p.manualDed); sumNet += p.netSalary;
        });

        const exists = (curComp().monthlyArchives || []).some(a => a.period === period);
        document.getElementById("closeMonthConfirmModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="closeMonthConfirmModal" class="fixed inset-0 z-[126] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-lg w-full p-6 text-right space-y-4 border-2 border-rose-500">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">🔒 إغلاق وأرشفة شهر (${period})</h3>
                            <p class="text-xs font-bold opacity-80">حفظ نسخة تاريخية ثابتة لمسير الرواتب وتهيئة الشهر الجديد</p>
                        </div>
                        <button type="button" onclick="document.getElementById('closeMonthConfirmModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    ${exists ? `<div class="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500 text-xs font-extrabold">⚠️ يوجد أرشيف محفوظ مسبقاً لشهر (${period}) — سيؤدي الاعتماد إلى تحديث نسخته بأحدث الأرقام.</div>` : ''}

                    <div class="grid grid-cols-2 gap-2.5 text-xs text-center">
                        <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الموظفون النشطون</span><b class="num-mono text-base font-black">${list.length}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الرواتب الأساسية</span><b class="num-mono text-sm font-black">${sumBase.toLocaleString()} ل.س</b></div>
                        <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الإضافي والمكافآت</span><b class="num-mono text-sm font-black text-emerald-600">+${(sumOt + sumBon).toLocaleString()} ل.س</b></div>
                        <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الحسميات والسلف</span><b class="num-mono text-sm font-black text-rose-600">-${sumDed.toLocaleString()} ل.س</b></div>
                        <div class="col-span-2 p-3 rounded-xl border-2 border-amber-400 bg-amber-500/15"><span class="block font-bold">💰 صافي الرواتب المؤرشفة للدفع</span><b class="num-mono text-xl font-black">${sumNet.toLocaleString()} ل.س</b></div>
                    </div>

                    <div class="space-y-2 text-xs">
                        <label class="flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="chkPrepareNextMonth" checked class="w-4 h-4 accent-sky-600">
                            <span class="font-extrabold">تهيئة الشهر التالي (${getNextMonthStr(period)}) تلقائياً (ضبط 208 س / 30 يوم وتصفير السلف والمكافآت)</span>
                        </label>
                        <div>
                            <label class="block font-bold mb-1">📝 ملاحظة إغلاق الشهر (اختياري):</label>
                            <input type="text" id="cm_archiveNote" placeholder="مثال: تم تسليم كافة الرواتب نقداً..." class="w-full lux-input">
                        </div>
                    </div>

                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="document.getElementById('closeMonthConfirmModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="executeCloseAndArchiveMonth()" class="btn-lux btn-crimson-lux !px-6">🔒 اعتماد الإغلاق والأرشفة</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.executeCloseAndArchiveMonth = async function() {
        ensureV7CompanyFields();
        const period = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const prepNext = document.getElementById("chkPrepareNextMonth")?.checked;
        const note = document.getElementById("cm_archiveNote")?.value.trim() || "";
        const list = (curComp().employees || []).filter(e => getStatus(e.endDate) === "على رأس عمله");

        let sumBase = 0, sumOt = 0, sumBon = 0, sumDed = 0, sumNet = 0;
        const rows = list.map(e => {
            const p = calculateEmployeePayroll(e);
            sumBase += p.base; sumOt += p.overtimePay; sumBon += p.bonus;
            sumDed += (p.shortageDed + p.manualDed); sumNet += p.netSalary;
            return {
                id: e.id, name: e.name, mainDept: e.mainDept, subDept: e.subDept,
                calcMode: p.calcMode, base: p.base, workedUnits: p.workedUnits, unitLabel: p.unitLabel,
                overtimeUnits: p.overtimeUnits, overtimePay: p.overtimePay,
                shortageDed: p.shortageDed, bonus: p.bonus, manualDed: p.manualDed,
                usedLeaveDays: p.usedLeaveDays, netSalary: p.netSalary, rating: Number(e.rating) || 0
            };
        });

        const snapshot = {
            id: "arc_" + Date.now(),
            period,
            archivedAt: new Date().toLocaleString("ar-SY"),
            note,
            empCount: rows.length,
            sumBase, sumOt, sumBon, sumDed, sumNet,
            rows
        };

        curComp().monthlyArchives = (curComp().monthlyArchives || []).filter(a => a.period !== period);
        curComp().monthlyArchives.unshift(snapshot);
        curComp().monthlyArchives.sort((a, b) => String(b.period).localeCompare(String(a.period)));

        if (prepNext) {
            curComp().employees.forEach(e => {
                e.workHours = 208;
                e.workDays = 30;
                e.bonus = 0;
                e.deductions = 0;
                e.extraOvertime = 0;
                e.absenceUnits = 0;
                if (Array.isArray(e.financeLogs)) {
                    e.financeLogs.forEach(lg => {
                        if (lg && !lg.archivedInPeriod) lg.archivedInPeriod = period;
                    });
                }
                e._empUpdatedAt = Math.max(Date.now(), (Number(e._empUpdatedAt) || 0) + 1000);
            });
            const nextP = getNextMonthStr(period);
            const mInp = document.getElementById("pay_month");
            if (mInp) mInp.value = nextP;
        }

        recordAuditLog("أرشفة شهر", `إغلاق وأرشفة شهر (${period})`, `${rows.length} موظف`, period, `صافي الرواتب: ${sumNet.toLocaleString()} ل.س${prepNext ? ' | تمت تهيئة الشهر التالي' : ''}`);
        document.getElementById("closeMonthConfirmModal")?.remove();
        await persistData();
        showToast(`🔒 تم إغلاق وأرشفة شهر (${period}) بنجاح!`);
    };

    window.openMonthlyArchivesModal = function() {
        ensureV7CompanyFields();
        const archives = curComp().monthlyArchives || [];
        document.getElementById("monthlyArchivesModal")?.remove();

        const cardsHtml = !archives.length
            ? `<div class="p-8 text-center font-bold opacity-75">لا توجد أشهر مؤرشفة حتى الآن. اضغط على زر «🔒 إغلاق وأرشفة الشهر» لحفظ أول شهر.</div>`
            : archives.map((arc, idx) => {
                const prev = archives[idx + 1];
                let diffBadge = `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-sky-500/15">أول شهر مؤرشف</span>`;
                if (prev && prev.sumNet > 0) {
                    const diff = arc.sumNet - prev.sumNet;
                    const pct = ((diff / prev.sumNet) * 100).toFixed(1);
                    const cls = diff >= 0 ? "bg-amber-500/20 text-amber-800 border-amber-400" : "bg-emerald-500/20 text-emerald-800 border-emerald-400";
                    diffBadge = `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black border ${cls}">${diff >= 0 ? '▲' : '▼'} ${diff >= 0 ? '+' : ''}${pct}% عن ${prev.period}</span>`;
                }
                return `
                    <div class="p-4 rounded-xl border space-y-2.5" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="px-3 py-1 rounded-full bg-sky-600 text-white num-mono font-black text-xs">📅 ${arc.period}</span>
                                <span class="text-xs font-extrabold">الموظفون: <b class="num-mono">${arc.empCount}</b></span>
                                ${diffBadge}
                            </div>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <button type="button" onclick="toggleArchiveDetailTable('${arc.id}')" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]"><span>👁️ التفاصيل</span></button>
                                <button type="button" onclick="exportArchivedMonthExcel('${arc.id}')" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]"><span>📥 Excel</span></button>
                                <button type="button" onclick="deleteArchivedMonth('${arc.id}')" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[11px]"><span>🗑️</span></button>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-2 text-center text-xs">
                            <div class="p-2 rounded-lg border" style="background: var(--card-bg); border-color: var(--border-col);"><span class="block opacity-70 text-[10.5px]">الأساسي</span><b class="num-mono">${arc.sumBase.toLocaleString()}</b></div>
                            <div class="p-2 rounded-lg border" style="background: var(--card-bg); border-color: var(--border-col);"><span class="block opacity-70 text-[10.5px]">الإضافي والمكافآت</span><b class="num-mono text-emerald-600">+${(arc.sumOt + arc.sumBon).toLocaleString()}</b></div>
                            <div class="p-2 rounded-lg border" style="background: var(--card-bg); border-color: var(--border-col);"><span class="block opacity-70 text-[10.5px]">السلف والحسميات</span><b class="num-mono text-rose-600">-${arc.sumDed.toLocaleString()}</b></div>
                            <div class="p-2 rounded-lg border border-amber-400 bg-amber-500/15"><span class="block opacity-80 text-[10.5px] font-bold">صافي الشهر</span><b class="num-mono font-black">${arc.sumNet.toLocaleString()} ل.س</b></div>
                        </div>
                        <div class="text-[11px] opacity-75 font-bold">تاريخ الأرشفة: <span class="num-mono">${arc.archivedAt}</span>${arc.note ? ' | 📝 ' + arc.note : ''}</div>
                        <div id="arcDetail_${arc.id}" class="hidden overflow-x-auto rounded-lg border mt-2" style="border-color: var(--border-col);">
                            <table class="w-full text-[11px] text-center border-collapse">
                                <thead><tr class="soft-table-head"><th class="p-1.5">ID</th><th class="p-1.5 text-right">الموظف</th><th class="p-1.5">القسم</th><th class="p-1.5">الأساسي</th><th class="p-1.5">الدوام</th><th class="p-1.5">إضافي ومكافآت</th><th class="p-1.5">سلف وحسم</th><th class="p-1.5">الصافي</th></tr></thead>
                                <tbody>${(arc.rows || []).map(r => `<tr><td class="p-1.5 num-mono">${r.id}</td><td class="p-1.5 text-right font-bold">${r.name}</td><td class="p-1.5">${r.mainDept}</td><td class="p-1.5 num-mono">${r.base.toLocaleString()}</td><td class="p-1.5 num-mono">${r.workedUnits} ${r.unitLabel}</td><td class="p-1.5 num-mono text-emerald-600">+${(r.overtimePay + r.bonus).toLocaleString()}</td><td class="p-1.5 num-mono text-rose-600">-${(r.shortageDed + r.manualDed).toLocaleString()}</td><td class="p-1.5 num-mono font-black">${r.netSalary.toLocaleString()}</td></tr>`).join("")}</tbody>
                            </table>
                        </div>
                    </div>
                `;
            }).join("");

        document.body.insertAdjacentHTML("beforeend", `
            <div id="monthlyArchivesModal" class="fixed inset-0 z-[127] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-5xl w-full p-5 text-right max-h-[92vh] overflow-y-auto space-y-4 border-2 border-purple-500">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">📚 أرشيف الأشهر المغلقة والمقارنة الشهرية (${curComp().name})</h3>
                            <p class="text-xs font-bold opacity-80">نسخ تاريخية ثابتة لمسيرات الرواتب مع نسبة التغيّر عن الشهر السابق وإمكانية التصدير</p>
                        </div>
                        <button type="button" onclick="document.getElementById('monthlyArchivesModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>
                    <div class="space-y-3">${cardsHtml}</div>
                </div>
            </div>
        `);
    };

    window.toggleArchiveDetailTable = function(arcId) {
        document.getElementById("arcDetail_" + arcId)?.classList.toggle("hidden");
    };

    window.deleteArchivedMonth = async function(arcId) {
        if (!confirm("هل أنت متأكد من حذف هذا الشهر من الأرشيف نهائياً؟")) return;
        curComp().monthlyArchives = (curComp().monthlyArchives || []).filter(a => a.id !== arcId);
        await persistData();
        openMonthlyArchivesModal();
        showToast("🗑️ تم حذف الشهر من الأرشيف");
    };

    window.exportArchivedMonthExcel = async function(arcId) {
        const arc = (curComp().monthlyArchives || []).find(a => a.id === arcId);
        if (!arc) return;
        const wb = new ExcelJS.Workbook();
        const ws = wb.addWorksheet(`أرشيف_${arc.period}`, { views: [{ rightToLeft: true, state: "frozen", ySplit: 2 }] });
        ws.columns = [{ width: 10 }, { width: 24 }, { width: 16 }, { width: 14 }, { width: 14 }, { width: 16 }, { width: 16 }, { width: 18 }];
        const r1 = ws.addRow([`${curComp().name} — أرشيف مسير رواتب شهر (${arc.period}) | صافي الشهر: ${arc.sumNet.toLocaleString()} ل.س`]);
        ws.mergeCells("A1:H1"); r1.height = 26;
        r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
        r1.getCell(1).font = { name: "Segoe UI", size: 11, bold: true, color: { argb: "FF7DD3FC" } };
        r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
        const r2 = ws.addRow(["ID", "الاسم", "القسم", "الراتب الأساسي", "الدوام الفعلي", "الإضافي والمكافآت", "السلف والحسميات", "صافي الراتب"]);
        r2.eachCell(c => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } }; c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.alignment = { horizontal: "center" }; });
        (arc.rows || []).forEach(r => {
            const row = ws.addRow([r.id, r.name, r.mainDept, r.base, `${r.workedUnits} ${r.unitLabel}`, r.overtimePay + r.bonus, r.shortageDed + r.manualDed, r.netSalary]);
            row.height = 24;
            row.eachCell((c, i) => {
                c.alignment = { horizontal: i === 2 ? "right" : "center", vertical: "middle" };
                c.font = { name: "Arial", size: (i === 1 || i === 2) ? 12 : 10, bold: [1, 2, 8].includes(i), color: i === 1 ? { argb: "FFDC2626" } : (i === 2 ? { argb: "FF15803D" } : { argb: "FF0F172A" }) };
                if ([4,6,7,8].includes(i)) c.numFmt = "#,##0";
            });
        });
        const buf = await wb.xlsx.writeBuffer();
        triggerBufferDownload(buf, `أرشيف_رواتب_${arc.period}_${curComp().name.replace(/[\\/:*?"<>|]/g, "-")}.xlsx`);
        showToast(`📥 تم تصدير أرشيف شهر (${arc.period}) إلى Excel`);
    };

    // ---------- 23.4 تقييم أداء الموظف (5 نجوم) + موظف الشهر + شهادة التقدير PDF A4 ----------
    let tempRatingStars = 5;
    let tempRatingCriteria = [];
    const RATING_CRITERIA_LIST = ["⏰ الالتزام بالوقت", "💎 جودة العمل", "🤝 التعاون مع الفريق", "👔 الانضباط والمظهر", "🚀 المبادرة والسرعة"];
    const RATING_LABELS = { 0: "غير مقيّم", 1: "يحتاج لتحسين", 2: "مقبول", 3: "جيد", 4: "جيد جداً", 5: "ممتاز — مرشح لموظف الشهر 🏆" };

    window.buildEmpRatingBadgeHTML = function(emp) {
        const r = Number(emp.rating) || 0;
        if (r <= 0) {
            return `<button type="button" onclick="openEmpRatingModal('${escAttrJs(emp.id)}')" class="star-rating-badge opacity-75 no-print" title="إضافة تقييم للموظف">☆ تقييم</button>`;
        }
        return `<button type="button" onclick="openEmpRatingModal('${escAttrJs(emp.id)}')" class="star-rating-badge no-print" title="التقييم: ${r}/5 — ${emp.ratingNote || 'اضغط لتعديل التقييم'}">${'★'.repeat(r)} <span class="num-mono">${r}/5</span></button>`;
    };

    window.openEmpRatingModal = function(empId) {
        ensureV7CompanyFields();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) { alert("لا يمكنك تقييم موظف خارج قسمك!"); return; }

        tempRatingStars = Number(emp.rating) || 5;
        tempRatingCriteria = Array.isArray(emp.ratingCriteria) ? [...emp.ratingCriteria] : [];

        document.getElementById("empRatingModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="empRatingModal" class="fixed inset-0 z-[129] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-md w-full p-6 text-right space-y-4 border-2 border-amber-400">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">⭐ تقييم أداء الموظف</h3>
                            <p class="text-xs font-bold opacity-85 mt-0.5">${emp.name} (#${emp.id}) — قسم ${emp.mainDept}</p>
                        </div>
                        <button type="button" onclick="document.getElementById('empRatingModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <input type="hidden" id="rt_empId" value="${emp.id}">

                    <div class="p-3 rounded-xl border text-center space-y-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div id="rt_starsContainer" class="flex items-center justify-center gap-1" dir="ltr">
                            ${[1,2,3,4,5].map(n => `<button type="button" data-star="${n}" onclick="setModalRatingStars(${n})" class="star-picker-btn ${n <= tempRatingStars ? 'star-active' : ''}">⭐</button>`).join("")}
                        </div>
                        <div id="rt_starLabel" class="text-xs font-black text-amber-600">${RATING_LABELS[tempRatingStars]}</div>
                    </div>

                    <div class="space-y-1.5 text-xs">
                        <label class="block font-extrabold">نقاط القوة والتميز (اختياري):</label>
                        <div id="rt_criteriaWrap" class="flex flex-wrap gap-1.5">
                            ${RATING_CRITERIA_LIST.map(cr => `<button type="button" onclick="toggleRatingCriteriaChip(this, '${cr}')" class="criteria-chip ${tempRatingCriteria.includes(cr) ? 'chip-on' : ''}">${cr}</button>`).join("")}
                        </div>
                    </div>

                    <div class="text-xs">
                        <label class="block font-extrabold mb-1">📝 ملاحظة التقييم الشهري:</label>
                        <input type="text" id="rt_note" value="${(emp.ratingNote || '').replace(/"/g, '&quot;')}" placeholder="مثال: ملتزم جداً ومتعاون مع الزملاء..." class="w-full lux-input" onkeydown="if(event.key==='Enter') saveEmpRatingEntry()">
                    </div>

                    ${(emp.ratingLogs || []).length ? `
                    <div class="text-[11px] p-2.5 rounded-xl border max-h-24 overflow-y-auto space-y-1" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div class="font-black opacity-80">سجل التقييمات السابقة:</div>
                        ${emp.ratingLogs.slice(0, 4).map(lg => `<div>• <b>${lg.stars}/5 ★</b> (${lg.period}) — ${lg.by}${lg.note ? ': ' + lg.note : ''}</div>`).join("")}
                    </div>` : ''}

                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="document.getElementById('empRatingModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveEmpRatingEntry()" class="btn-basma-star !px-6">💾 حفظ التقييم</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.setModalRatingStars = function(n) {
        tempRatingStars = n;
        document.querySelectorAll("#rt_starsContainer .star-picker-btn").forEach(btn => {
            btn.classList.toggle("star-active", Number(btn.getAttribute("data-star")) <= n);
        });
        const lbl = document.getElementById("rt_starLabel");
        if (lbl) lbl.innerText = RATING_LABELS[n] || "";
    };

    window.toggleRatingCriteriaChip = function(btn, cr) {
        if (tempRatingCriteria.includes(cr)) {
            tempRatingCriteria = tempRatingCriteria.filter(x => x !== cr);
            btn.classList.remove("chip-on");
        } else {
            tempRatingCriteria.push(cr);
            btn.classList.add("chip-on");
        }
    };

    window.saveEmpRatingEntry = async function() {
        const empId = document.getElementById("rt_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const note = document.getElementById("rt_note")?.value.trim() || "";
        const period = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const by = (sessionRole === "dept_head" && sessionDept) ? `رئيس قسم (${sessionDept})` : "إدارة HR";

        emp.rating = tempRatingStars;
        emp.ratingNote = note;
        emp.ratingPeriod = period;
        emp.ratingBy = by;
        emp.ratingCriteria = [...tempRatingCriteria];
        if (!Array.isArray(emp.ratingLogs)) emp.ratingLogs = [];
        emp.ratingLogs.unshift({ time: new Date().toLocaleString("ar-SY"), period, stars: tempRatingStars, note, by });

        recordAuditLog("تقييم", `تقييم أداء (${tempRatingStars}/5 نجوم)`, emp.name, emp.id, `${note || RATING_LABELS[tempRatingStars]}`);
        recordDeptHeadAlert(`تقييم أداء (${tempRatingStars}/5 ★)`, emp);
        document.getElementById("empRatingModal")?.remove();
        await persistData();
        showToast(`⭐ تم حفظ تقييم (${emp.name}): ${tempRatingStars}/5 نجوم`);
    };

    // لوحة «🏆 موظف الشهر المقترح» في لوحة القيادة
    function renderEmployeeOfMonthPanel() {
        if (sessionRole === "dept_head") return;
        const dash = document.getElementById("view-dashboard");
        if (!dash) return;
        ensureV7CompanyFields();

        let panel = document.getElementById("basmaEmpOfMonthPanel");
        if (!panel) {
            const radar = document.getElementById("basmaSmartRadarPanel") || dash.firstElementChild;
            if (!radar) return;
            radar.insertAdjacentHTML("afterend", `<div id="basmaEmpOfMonthPanel" class="lux-card eom-trophy-card p-4 space-y-3 no-print"></div>`);
            panel = document.getElementById("basmaEmpOfMonthPanel");
        }

        const activeEmps = (curComp().employees || []).filter(e => getStatus(e.endDate) === "على رأس عمله");
        const scoreEmp = (e) => {
            const p = calculateEmployeePayroll(e);
            return (Number(e.rating) || 0) * 1000 + (p.overtimeUnits * 5) - (p.shortageUnits * 10) - (p.excessLeaveDays * 30);
        };
        const ratedEmps = activeEmps.filter(e => Number(e.rating) > 0).sort((a, b) => scoreEmp(b) - scoreEmp(a));
        const winner = ratedEmps[0] || null;

        // أفضل موظف في كل قسم
        const deptWinners = Object.keys(curComp().departments || {}).map(d => {
            const top = ratedEmps.find(e => e.mainDept === d);
            return top ? { dept: d, emp: top } : null;
        }).filter(Boolean);

        if (!winner) {
            panel.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                        <span class="text-2xl">🏆</span>
                        <div>
                            <h3 class="text-sm font-black">لوحة موظف الشهر وتقييم الأداء</h3>
                            <p class="text-xs font-bold opacity-80">ابدأ بتقييم الموظفين بالنجوم (من الجداول أو عبر رؤساء الأقسام) ليقترح النظام تلقائياً «موظف الشهر» ويجهّز شهادة التقدير</p>
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        panel.innerHTML = `
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center text-2xl shadow-lg flex-shrink-0">🏆</div>
                    <div>
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-500">موظف الشهر المقترح</span>
                            <h3 class="text-base md:text-lg font-black">${winner.name} <span class="num-mono text-xs opacity-75">(#${winner.id})</span></h3>
                            <span class="star-rating-badge">${'★'.repeat(Number(winner.rating))} ${winner.rating}/5</span>
                        </div>
                        <p class="text-xs font-bold opacity-85 mt-0.5">
                            القسم: <b>${winner.mainDept} — ${winner.subDept}</b>
                            ${winner.ratingNote ? ` | 📝 «${winner.ratingNote}»` : ''}
                            ${(winner.ratingCriteria || []).length ? ` | ${winner.ratingCriteria.join(' • ')}` : ''}
                        </p>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="exportEmployeeOfMonthCertPdf('${winner.id}')" class="btn-basma-star">
                        <span>🏅 شهادة تقدير (PDF A4)</span>
                    </button>
                    <button type="button" onclick="openEmpRatingModal('${winner.id}')" class="btn-lux btn-dark-lux !text-xs">
                        <span>⭐ تعديل التقييم</span>
                    </button>
                </div>
            </div>
            ${deptWinners.length > 1 ? `
            <div class="pt-2.5 border-t flex flex-wrap items-center gap-2 text-xs" style="border-color: var(--border-col);">
                <span class="font-black opacity-80">🌟 الأوائل على الأقسام:</span>
                ${deptWinners.map(dw => `
                    <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-white/60" style="border-color: var(--border-col);">
                        <span class="font-extrabold">${dw.dept}:</span>
                        <span class="font-black">${dw.emp.name}</span>
                        <span class="text-amber-600 font-black">${dw.emp.rating}★</span>
                        <button type="button" onclick="exportEmployeeOfMonthCertPdf('${dw.emp.id}')" class="text-[10.5px] font-black text-sky-700 underline mr-1">شهادة</button>
                    </div>
                `).join("")}
            </div>` : ''}
        `;
    }

    // توليد شهادة تقدير رسمية فاخرة (PDF A4 Landscape) لموظف الشهر
    window.exportEmployeeOfMonthCertPdf = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        showToast(`🏅 جاري إصدار شهادة التقدير الرسمية للموظف (${emp.name})...`);

        let stage = document.getElementById("eomCertStage");
        if (!stage) {
            stage = document.createElement("div");
            stage.id = "eomCertStage";
            stage.style.cssText = "position:fixed;left:-9999px;top:0;width:1123px;height:794px;background:#ffffff;z-index:-1;";
            document.body.appendChild(stage);
        }

        const pCfg = appData.platformConfig || {};
        const period = emp.ratingPeriod || document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const stars = Number(emp.rating) || 5;

        stage.innerHTML = `
            <div dir="rtl" style="width:1123px;height:794px;padding:34px;background:linear-gradient(135deg,#fffbeb 0%,#ffffff 45%,#f0f9ff 100%);font-family:'Tajawal','Almarai',sans-serif;color:#0f172a;display:flex;align-items:center;justify-content:center;">
                <div style="width:100%;height:100%;border:6px double #b45309;border-radius:20px;padding:36px 54px;display:flex;flex-direction:column;justify-content:space-between;text-align:center;position:relative;background:rgba(255,255,255,0.92);">
                    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #d97706;padding-bottom:14px;">
                        <div style="text-align:right;">
                            <div style="font-size:22px;font-weight:900;color:#0369a1;">${pCfg.platformName || 'منصة بصمة'}</div>
                            <div style="font-size:15px;font-weight:800;color:#334155;">${curComp().name}</div>
                        </div>
                        <div style="font-size:44px;">🏆</div>
                        <div style="text-align:left;font-size:13px;font-weight:800;color:#475569;">
                            <div>دورة التميز: ${period}</div>
                            <div>التاريخ: ${getBasmaLocalDateIso()}</div>
                        </div>
                    </div>

                    <div style="space-y:14px;">
                        <div style="font-size:42px;font-weight:900;color:#b45309;letter-spacing:1px;">شهادة شكر وتقدير وتميّز</div>
                        <div style="font-size:18px;font-weight:800;color:#0369a1;margin-top:6px;">لقب «موظف الشهر المثالي»</div>
                        <div style="font-size:18px;font-weight:700;color:#334155;margin-top:22px;">تتقدم إدارة <b>${curComp().name}</b> بجزيل الشكر والتقدير إلى الموظف المتميز:</div>
                        <div style="font-size:38px;font-weight:900;color:#0f172a;margin:14px 0;padding:8px 28px;display:inline-block;border-bottom:3px solid #d97706;">${emp.name}</div>
                        <div style="font-size:17px;font-weight:800;color:#0369a1;">القسم: ${emp.mainDept} — ${emp.subDept} &nbsp;|&nbsp; الرقم الوظيفي: #${emp.id}</div>
                        <div style="font-size:24px;color:#d97706;margin:10px 0;">${'★'.repeat(stars)} (${stars}/5)</div>
                        <div style="font-size:16px;font-weight:700;color:#334155;max-width:780px;margin:8px auto 0;line-height:1.7;">
                            وذلك تقديراً لتفانيه في أداء مهامه والتزامه المهني العالي خلال شهر (${period})،
                            ${emp.ratingNote ? `«${emp.ratingNote}»` : 'متمنين له دوام التقدم والنجاح والعطاء.'}
                        </div>
                    </div>

                    <div style="display:flex;align-items:flex-end;justify-content:space-between;border-top:2px solid #cbd5e1;padding-top:16px;font-size:14px;font-weight:800;">
                        <div style="text-align:center;min-width:240px;">
                            <div style="color:#0369a1;">${pCfg.ownerRole || 'مدير الموارد البشرية (HR)'}</div>
                            <div style="font-size:17px;font-weight:900;margin-top:3px;">${pCfg.ownerName || 'علاء الدين العبود'}</div>
                            ${typeof OWNER_SIGNATURE_SVG !== 'undefined' ? OWNER_SIGNATURE_SVG : ''}
                        </div>
                        <div style="font-size:12px;color:#64748b;">معتمد إلكترونياً عبر ${pCfg.platformName || 'منصة بصمة'}</div>
                        <div style="text-align:center;min-width:240px;">
                            <div style="color:#0369a1;">اعتماد الإدارة العامة</div>
                            <div style="margin-top:34px;border-top:1.5px dashed #94a3b8;padding-top:4px;color:#64748b;">الختم والتوقيع الرسمي</div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        try {
            const canvas = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
            const imgData = canvas.toDataURL("image/jpeg", 0.95);
            if (window.jspdf && window.jspdf.jsPDF) {
                const pdf = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
                pdf.addImage(imgData, "JPEG", 0, 0, 297, 210);
                pdf.save(`شهادة_تقدير_${emp.name.replace(/\s+/g, "_")}_${period}.pdf`);
                showToast(`🏅 تم تحميل شهادة التقدير للموظف (${emp.name}) بنجاح!`);
            }
        } catch (err) {
            alert("حدث خطأ أثناء إصدار شهادة التقدير!");
        }
    };

    // حقن زر التقييم وشارة النجوم في بوابة رئيس القسم + الجداول
    function injectRatingsIntoLists() {
        // 1. بوابة رئيس القسم
        if (sessionRole === "dept_head") {
            const dhList = document.getElementById("dhEmployeesClickableList");
            if (dhList) {
                dhList.querySelectorAll(".dept-emp-row").forEach(row => {
                    if (row.hasAttribute("data-v7-rated")) return;
                    const idBadge = row.querySelector(".num-mono");
                    const empId = idBadge ? idBadge.textContent.replace("#", "").trim() : "";
                    const emp = (curComp().employees || []).find(e => String(e.id).trim() === empId);
                    if (!emp) return;
                    row.setAttribute("data-v7-rated", "1");
                    const titleRow = row.querySelector(".flex.flex-wrap.items-center.gap-2");
                    if (titleRow) titleRow.insertAdjacentHTML("beforeend", buildEmpRatingBadgeHTML(emp));
                    const actBox = row.lastElementChild;
                    if (actBox) {
                        actBox.insertAdjacentHTML("beforeend", `<button type="button" onclick="openEmpRatingModal('${escAttrJs(emp.id)}')" class="btn-basma-star"><span>⭐ تقييم</span></button>`);
                    }
                });
            }
        }

        // 2. تم إزالة زر التقييم من جداول الإدارة (HR) والإبقاء عليه في بوابة رؤساء الأقسام فقط
    }

    // ربط حزمة v7 بدورة العرض
    const v6RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV7CompanyFields();
        v6RenderAll();
        injectMonthlyArchiveButtons();
        updateArchiveCountBadge();
        renderSmartRadarPanel();
        renderEmployeeOfMonthPanel();
        injectRatingsIntoLists();
    };

    const v6RenderDhList = window.renderDhEmployeesNamesList;
    window.renderDhEmployeesNamesList = function() {
        v6RenderDhList();
        injectRatingsIntoLists();
    };

    injectMonthlyArchiveButtons();
    updateArchiveCountBadge();
    renderSmartRadarPanel();
    renderEmployeeOfMonthPanel();
    injectRatingsIntoLists();


    // ==================== 24. حزمة الترقية v10: استيراد ZK/PDF الخالي من الأخطاء + صفحة الحركات الشهرية لكل موظف + الطباعة الاقتصادية ====================
    let zkRawTableRows = [];      // للجدول الخام من Excel/CSV لتصحيح الأعمدة يدوياً عند الحاجة
    let zkRawTableHeaders = [];
    let zkIsTabularSource = false;
    let zkRawPunches = [];        // [{ id, name, ts, dateStr, monthStr }]
    let zkRawUsers = {};          // { id: name }
    let zkSourceFileName = "";
    let zkComputedSummary = [];   // [{ id, name, emp, isNew, daysPresent, totalHours, missingOutDays, totalPunches, dailyMap }]
    let pdfJsLoadPromise = null;

    function ensureV10AttendanceFields() {
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (!emp.monthlyAttendance || typeof emp.monthlyAttendance !== "object") {
                    emp.monthlyAttendance = {};
                }
            });
        });
    }
    ensureV10AttendanceFields();

    function injectZkAndPrintButtons() {
        const excelImportBtn = document.getElementById("btnImportPayrollHours") || document.querySelector('#view-payroll button[onclick="exportPayrollExcel()"]');
        if (excelImportBtn && !document.getElementById("btnImportZkDirect")) {
            excelImportBtn.insertAdjacentHTML("beforebegin", `
                <label id="btnImportZkDirect" class="btn-lux btn-emerald-wa !py-1.5 !px-4 cursor-pointer" title="استيراد الأسماء و ID وحركات الدخول والانصراف من جهاز ZK أو برنامج ZKBio Time (Excel / CSV / DAT / PDF)">
                    <span>👆 استيراد بصمة ZK / PDF</span>
                    <input type="file" id="importZkDirectInput" accept=".dat,.txt,.csv,.xlsx,.xls,.pdf" class="hidden" onchange="handleZkDirectFile(event)">
                </label>
                <button type="button" id="btnEconomicalPrintAtt" onclick="openEconomicalAttendancePrintModal()" class="btn-lux btn-basma-att !py-1.5 !px-4 !text-xs" title="طباعة حركات دوام كافة الموظفين بأقل عدد أوراق (3 أنماط احترافية)">
                    <span>🖨️ طباعة الحركات الاقتصادية</span>
                </button>
            `);
        }
    }

    function normalizeDigitsV10(str) {
        const map = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9',
                      '۰':'0','۱':'1','۲':'2','۳':'3','۴':'4','۵':'5','۶':'6','۷':'7','۸':'8','۹':'9' };
        return String(str ?? "").replace(/[٠-٩۰-۹]/g, ch => map[ch] || ch);
    }

    function formatDateYMD(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    }

    function formatTimeHM(d) {
        return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }

    function parseExcelSerialToDate(num) {
        if (typeof num !== "number" || isNaN(num) || num < 25000 || num > 65000) return null;
        const utcDays = Math.floor(num - 25569);
        const fracDay = num - Math.floor(num);
        const totalSec = Math.round(fracDay * 86400);
        const d = new Date(utcDays * 86400000);
        return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(totalSec / 3600), Math.floor((totalSec % 3600) / 60), totalSec % 60);
    }

    function parseZkTimestamp(rawDate, rawTimeOnly = "") {
        if (rawDate === undefined || rawDate === null || rawDate === "") return null;
        if (rawDate instanceof Date && !isNaN(rawDate)) {
            if (rawTimeOnly !== "" && rawTimeOnly !== undefined && rawTimeOnly !== null) {
                const tStr = normalizeDigitsV10(rawTimeOnly).trim();
                const tm = tStr.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
                if (tm) {
                    return new Date(rawDate.getFullYear(), rawDate.getMonth(), rawDate.getDate(), parseInt(tm[1], 10), parseInt(tm[2], 10), parseInt(tm[3] || "0", 10));
                }
            }
            return rawDate;
        }
        if (typeof rawDate === "number") {
            const dObj = parseExcelSerialToDate(rawDate);
            if (dObj) {
                if (typeof rawTimeOnly === "number" && rawTimeOnly >= 0 && rawTimeOnly < 1) {
                    const totalSec = Math.round(rawTimeOnly * 86400);
                    return new Date(dObj.getFullYear(), dObj.getMonth(), dObj.getDate(), Math.floor(totalSec / 3600), Math.floor((totalSec % 3600) / 60), totalSec % 60);
                }
                if (rawTimeOnly) return parseZkTimestamp(dObj, rawTimeOnly);
                return dObj;
            }
        }

        let s = normalizeDigitsV10(rawDate).trim();
        if (rawTimeOnly !== "" && rawTimeOnly !== undefined && rawTimeOnly !== null) {
            if (typeof rawTimeOnly === "number" && rawTimeOnly >= 0 && rawTimeOnly < 1) {
                const totalSec = Math.round(rawTimeOnly * 86400);
                const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
                const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
                const ss = String(totalSec % 60).padStart(2, "0");
                s = `${s} ${hh}:${mm}:${ss}`;
            } else {
                s = `${s} ${normalizeDigitsV10(rawTimeOnly).trim()}`;
            }
        }

        // دعم AM / PM
        const isPM = /\b(pm|م|مساء)\b/i.test(s);
        const isAM = /\b(am|ص|صباح)\b/i.test(s);
        const adjustH = (h) => {
            if (isPM && h < 12) return h + 12;
            if (isAM && h === 12) return 0;
            return h;
        };

        // YYYY-MM-DD HH:MM(:SS)
        let m = s.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})[\sT,]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
        if (m) {
            return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10), adjustH(parseInt(m[4], 10)), parseInt(m[5], 10), parseInt(m[6] || "0", 10));
        }
        // DD/MM/YYYY HH:MM(:SS)
        m = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})[\sT,]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
        if (m) {
            return new Date(parseInt(m[3], 10), parseInt(m[2], 10) - 1, parseInt(m[1], 10), adjustH(parseInt(m[4], 10)), parseInt(m[5], 10), parseInt(m[6] || "0", 10));
        }
        const d = new Date(s);
        return isNaN(d) ? null : d;
    }

    function ensurePdfJsLoaded() {
        if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
        if (!pdfJsLoadPromise) {
            pdfJsLoadPromise = new Promise((resolve, reject) => {
                const sc = document.createElement("script");
                sc.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
                sc.onload = () => {
                    if (window.pdfjsLib) {
                        window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
                        resolve(window.pdfjsLib);
                    } else reject(new Error("PDF.js failed"));
                };
                sc.onerror = () => reject(new Error("تعذر تحميل مكتبة قراءة PDF"));
                document.head.appendChild(sc);
            });
        }
        return pdfJsLoadPromise;
    }

    async function extractPunchesFromPdfBuffer(arrayBuffer) {
        const pdfjsLib = await ensurePdfJsLoaded();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const punches = [];
        const usersMap = {};

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const content = await page.getTextContent();
            // تجميع العناصر حسب الإحداثي العمودي Y لتكوين أسطر نظيفة
            const rowsByY = {};
            content.items.forEach(item => {
                const yKey = Math.round((item.transform?.[5] || 0) / 3) * 3;
                if (!rowsByY[yKey]) rowsByY[yKey] = [];
                rowsByY[yKey].push({ x: item.transform?.[4] || 0, str: item.str || "" });
            });

            const sortedYs = Object.keys(rowsByY).map(Number).sort((a, b) => b - a);
            let activeBlockId = "";
            let activeBlockName = "";

            for (const y of sortedYs) {
                const lineText = normalizeDigitsV10(rowsByY[y].sort((a, b) => a.x - b.x).map(i => i.str).join(" ").replace(/\s+/g, " ").trim());
                if (!lineText) continue;

                // رصد ترويسة موظف داخل PDF (مثل: ID: 66 Name: أحمد)
                const hdrIdMatch = lineText.match(/(?:AC-No|Emp\s*ID|User\s*ID|ID|الرقم)\s*[:#\-]?\s*(\d{1,8})/i);
                if (hdrIdMatch) {
                    activeBlockId = hdrIdMatch[1].trim();
                    const arName = lineText.replace(/[^\u0600-\u06FF\s]/g, " ").replace(/\b(الرقم|الاسم|القسم|التاريخ|الوقت|الموظف|كود)\b/g, "").replace(/\s+/g, " ").trim();
                    if (arName.length >= 3) activeBlockName = arName;
                    if (!usersMap[activeBlockId]) usersMap[activeBlockId] = activeBlockName;
                }

                // رصد تاريخ + وقت في السطر
                const dtMatches = lineText.match(/(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})/g);
                const timeMatches = lineText.match(/\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g);

                if (dtMatches && timeMatches) {
                    // استخراج ID من نفس السطر إن وجد، وإلا استخدام activeBlockId
                    let rowId = activeBlockId;
                    const leadingId = lineText.match(/^(\d{1,8})\b/);
                    if (leadingId && leadingId[1].length <= 6 && !dtMatches[0].startsWith(leadingId[1])) {
                        rowId = leadingId[1];
                    }
                    if (!rowId) continue;

                    const arWords = lineText.replace(/[^\u0600-\u06FF\s]/g, " ").replace(/\b(السبت|الأحد|الاحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة|حضور|انصراف|دخول|خروج)\b/g, "").replace(/\s+/g, " ").trim();
                    if (arWords.length >= 3 && !usersMap[rowId]) usersMap[rowId] = arWords;
                    else if (!usersMap[rowId]) usersMap[rowId] = activeBlockName || "";

                    const datePart = dtMatches[0];
                    timeMatches.forEach(tm => {
                        const dt = parseZkTimestamp(datePart, tm);
                        if (dt) {
                            const ds = formatDateYMD(dt);
                            punches.push({ id: rowId, name: usersMap[rowId] || "", ts: dt.getTime(), dateStr: ds, monthStr: ds.slice(0, 7) });
                        }
                    });
                }
            }
        }
        return { punches, usersMap };
    }

    function parseZkRawText(text) {
        const punches = [];
        const usersMap = {};
        const lines = normalizeDigitsV10(text || "").split(/\r?\n/).filter(l => l.trim() !== "");
        if (!lines.length) return { punches, usersMap, isTabular: false };

        // هل الملف CSV بفاصلة أو فاصلة منقوطة؟
        const first = lines[0];
        if ((first.includes(",") || first.includes(";")) && lines.length >= 2) {
            const sep = first.includes(";") ? ";" : ",";
            const tableRows = lines.map(ln => ln.split(sep).map(c => c.replace(/^"|"$/g, "").trim()));
            return { isTabular: true, tableRows };
        }

        // ملف فلاشة ZKTeco الخام (.dat / .txt)
        for (const rawLine of lines) {
            const line = rawLine.trim();
            const tabParts = line.split(/\t+/);
            if (tabParts.length >= 2) {
                const id = tabParts[0].trim();
                const dt = parseZkTimestamp(tabParts[1].trim());
                if (id && dt) {
                    const ds = formatDateYMD(dt);
                    if (!usersMap[id]) usersMap[id] = "";
                    punches.push({ id, name: "", ts: dt.getTime(), dateStr: ds, monthStr: ds.slice(0, 7) });
                    continue;
                }
            }
            const m = line.match(/^"?([^",\s\t]+)"?[\s,;]+["']?(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}[\sT]+\d{1,2}:\d{1,2}(?::\d{1,2})?|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}[\sT]+\d{1,2}:\d{1,2}(?::\d{1,2})?)["']?/);
            if (m) {
                const id = m[1].trim();
                const dt = parseZkTimestamp(m[2].trim());
                if (id && dt) {
                    const ds = formatDateYMD(dt);
                    if (!usersMap[id]) usersMap[id] = "";
                    punches.push({ id, name: "", ts: dt.getTime(), dateStr: ds, monthStr: ds.slice(0, 7) });
                }
            }
        }
        return { punches, usersMap, isTabular: false };
    }

    function autoDetectTabularColumns(tableRows) {
        let hdrIdx = 0;
        for (let r = 0; r < Math.min(8, tableRows.length); r++) {
            const j = tableRows[r].join(" ").toLowerCase();
            if (j.includes("id") || j.includes("ac-no") || j.includes("name") || j.includes("الاسم") || j.includes("رقم") || j.includes("time") || j.includes("تاريخ")) {
                hdrIdx = r;
                break;
            }
        }
        const headers = tableRows[hdrIdx].map((h, i) => String(h || "").trim() || `عمود ${i + 1}`);
        const dataRows = tableRows.slice(hdrIdx + 1).filter(r => r.some(c => String(c ?? "").trim() !== ""));

        const findCol = (hints) => headers.findIndex(h => hints.some(k => h.toLowerCase().includes(k)));
        let idCol = findCol(["ac-no", "emp id", "user id", "id", "رقم الموظف", "الرقم", "كود", "no."]);
        let nameCol = findCol(["name", "الاسم", "اسم الموظف", "الموظف"]);
        let dtCol = findCol(["datetime", "date/time", "punch time", "time", "تاريخ ووقت", "وقت البصمة", "التاريخ", "date"]);
        let timeCol = -1;

        if (idCol < 0) idCol = 0;
        // فحص إن كان هناك عمود منفصل للتاريخ وآخر للوقت
        const pureDateCol = findCol(["date", "التاريخ", "اليوم"]);
        const pureTimeCol = findCol(["clock", "time", "الوقت", "الساعة"]);
        if (pureDateCol >= 0 && pureTimeCol >= 0 && pureDateCol !== pureTimeCol) {
            dtCol = pureDateCol;
            timeCol = pureTimeCol;
        }
        if (dtCol < 0 && dataRows[0]) {
            for (let c = 0; c < dataRows[0].length; c++) {
                if (c !== idCol && c !== nameCol && parseZkTimestamp(dataRows[0][c])) {
                    dtCol = c;
                    break;
                }
            }
        }
        return { headers, dataRows, idCol, nameCol, dtCol, timeCol };
    }

    function extractPunchesFromTabularSelection(idCol, nameCol, dtCol, timeCol) {
        const punches = [];
        const usersMap = {};
        for (const row of zkRawTableRows) {
            const id = normalizeDigitsV10(row[idCol] ?? "").trim();
            if (!id || id.toLowerCase() === "id" || id.includes("المجموع") || id.includes("الإجمالي")) continue;
            const name = nameCol >= 0 ? String(row[nameCol] ?? "").trim() : "";
            if (name && !usersMap[id]) usersMap[id] = name;
            else if (!usersMap[id]) usersMap[id] = "";

            if (dtCol >= 0) {
                const rawDt = row[dtCol];
                const rawTm = timeCol >= 0 ? row[timeCol] : "";
                // دعم وجود عدة أوقات في نفس الخلية (مثل: 08:05 16:10)
                if (typeof rawTm === "string" && rawTm.match(/\d{1,2}:\d{2}/g)?.length > 1) {
                    rawTm.match(/\d{1,2}:\d{2}(?::\d{2})?/g).forEach(tPart => {
                        const dt = parseZkTimestamp(rawDt, tPart);
                        if (dt) {
                            const ds = formatDateYMD(dt);
                            punches.push({ id, name: usersMap[id] || name, ts: dt.getTime(), dateStr: ds, monthStr: ds.slice(0, 7) });
                        }
                    });
                } else {
                    const dt = parseZkTimestamp(rawDt, rawTm);
                    if (dt) {
                        const ds = formatDateYMD(dt);
                        punches.push({ id, name: usersMap[id] || name, ts: dt.getTime(), dateStr: ds, monthStr: ds.slice(0, 7) });
                    }
                }
            }
        }
        return { punches, usersMap };
    }

    window.handleZkDirectFile = async function(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        zkSourceFileName = file.name;
        const ext = file.name.split(".").pop().toLowerCase();

        if (ext === "pdf") {
            showToast("📄 جاري قراءة واستخراج حركات البصمة من ملف PDF...");
            const reader = new FileReader();
            reader.onload = async function(e) {
                try {
                    zkIsTabularSource = false;
                    const { punches, usersMap } = await extractPunchesFromPdfBuffer(e.target.result);
                    openZkImportPreviewModal(punches, usersMap, null);
                } catch (err) {
                    alert("❌ تعذر قراءة ملف PDF! نصيحة: تصدير ملف Excel أو CSV من برنامج ZK يعطي دقة 100%.");
                }
                event.target.value = "";
            };
            reader.readAsArrayBuffer(file);
        } else if (ext === "xlsx" || ext === "xls") {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array", cellDates: true });
                    const tableRows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
                    const calParsed = typeof parseZkCalendarGridExcel === "function" ? parseZkCalendarGridExcel(tableRows) : null;
                    if (calParsed && calParsed.isCalendar) {
                        zkIsTabularSource = false;
                        window.zkDirectDailyMap = calParsed.directDailyByUser || null;
                        openZkImportPreviewModal(calParsed.punches, calParsed.usersMap, null);
                        event.target.value = "";
                        return;
                    }
                    const det = autoDetectTabularColumns(tableRows);
                    zkIsTabularSource = true;
                    zkRawTableHeaders = det.headers;
                    zkRawTableRows = det.dataRows;
                    const { punches, usersMap } = extractPunchesFromTabularSelection(det.idCol, det.nameCol, det.dtCol, det.timeCol);
                    openZkImportPreviewModal(punches, usersMap, det);
                } catch (err) {
                    alert("❌ تعذر قراءة ملف الإكسل!");
                }
                event.target.value = "";
            };
            reader.readAsArrayBuffer(file);
        } else {
            const reader = new FileReader();
            reader.onload = function(e) {
                const parsed = parseZkRawText(e.target.result);
                if (parsed.isTabular) {
                    const det = autoDetectTabularColumns(parsed.tableRows);
                    zkIsTabularSource = true;
                    zkRawTableHeaders = det.headers;
                    zkRawTableRows = det.dataRows;
                    const { punches, usersMap } = extractPunchesFromTabularSelection(det.idCol, det.nameCol, det.dtCol, det.timeCol);
                    openZkImportPreviewModal(punches, usersMap, det);
                } else {
                    zkIsTabularSource = false;
                    openZkImportPreviewModal(parsed.punches, parsed.usersMap, null);
                }
                event.target.value = "";
            };
            reader.readAsText(file);
        }
    };

    window.onZkTabularColumnChanged = function() {
        if (!zkIsTabularSource) return;
        const idCol = parseInt(document.getElementById("zk_mapIdCol")?.value ?? "0", 10);
        const nameCol = parseInt(document.getElementById("zk_mapNameCol")?.value ?? "-1", 10);
        const dtCol = parseInt(document.getElementById("zk_mapDtCol")?.value ?? "-1", 10);
        const timeCol = parseInt(document.getElementById("zk_mapTimeCol")?.value ?? "-1", 10);
        const { punches, usersMap } = extractPunchesFromTabularSelection(idCol, nameCol, dtCol, timeCol);
        zkRawPunches = punches;
        zkRawUsers = usersMap;

        // تحديث قائمة الأشهر تلقائياً
        const monthCounts = {};
        zkRawPunches.forEach(p => { monthCounts[p.monthStr] = (monthCounts[p.monthStr] || 0) + 1; });
        const months = Object.keys(monthCounts).sort().reverse();
        const mSel = document.getElementById("zk_monthSel");
        if (mSel) {
            const cur = mSel.value;
            mSel.innerHTML = `<option value="الكل">كل الحركات / قائمة الأسماء</option>` + months.map(m => `<option value="${m}">${m} (${monthCounts[m]} بصمة)</option>`).join("");
            if (months.includes(cur)) mSel.value = cur;
            else if (months[0]) mSel.value = months[0];
        }
        recalculateZkSummary();
    };

    function openZkImportPreviewModal(punches, usersMap, tabDet) {
        const totalUserIds = Object.keys(usersMap || {}).length;
        if ((!punches || !punches.length) && totalUserIds === 0 && !zkIsTabularSource) {
            alert("⚠️ لم يتم العثور على حركات بصمة أو أسماء في الملف!\nتأكد من صيغة الملف (Excel / CSV / DAT / PDF).");
            return;
        }
        zkRawPunches = punches || [];
        zkRawUsers = usersMap || {};

        const monthCounts = {};
        zkRawPunches.forEach(p => { monthCounts[p.monthStr] = (monthCounts[p.monthStr] || 0) + 1; });
        const months = Object.keys(monthCounts).sort().reverse();
        const activePayMonth = document.getElementById("pay_month")?.value || "";
        const defaultMonth = months.includes(activePayMonth) ? activePayMonth : (months[0] || "الكل");
        const depts = Object.keys(curComp().departments || {});

        const buildColOpts = (selIdx, allowNone = true) => {
            let out = allowNone ? `<option value="-1" ${selIdx < 0 ? 'selected' : ''}>— غير محدد —</option>` : "";
            zkRawTableHeaders.forEach((h, i) => {
                const sample = zkRawTableRows[0]?.[i] !== undefined ? String(zkRawTableRows[0][i]).slice(0, 18) : "";
                out += `<option value="${i}" ${selIdx === i ? 'selected' : ''}>(${i + 1}) ${h}${sample ? ' [' + sample + ']' : ''}</option>`;
            });
            return out;
        };

        document.getElementById("zkDirectImportModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="zkDirectImportModal" class="fixed inset-0 z-[130] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-6xl w-full p-5 text-right max-h-[93vh] overflow-y-auto space-y-4 border-2 border-emerald-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">👆 الاستيراد الذكي الدقيق من جهاز البصمة ZK / PDF (حفظ الحركات اليومية لكل موظف)</h3>
                            <p class="text-xs font-bold opacity-85">الملف: <b>${zkSourceFileName}</b> | يطابق الـ ID ويحفظ الحركات اليومية داخل أرشيف الشهر تلقائياً</p>
                        </div>
                        <button type="button" onclick="document.getElementById('zkDirectImportModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>

                    ${zkIsTabularSource && tabDet ? `
                    <div class="p-3 rounded-xl border border-sky-400/60 space-y-2 text-xs" style="background: rgba(2, 132, 199, 0.08);">
                        <div class="font-black">🎯 التحقق الدقيق من الأعمدة (لضمان عدم وجود أي خطأ بالاستيراد):</div>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            <div><label class="block font-bold mb-1">عمود رقم الموظف (ID) *:</label><select id="zk_mapIdCol" onchange="onZkTabularColumnChanged()" class="w-full lux-input !h-8 !text-xs">${buildColOpts(tabDet.idCol, false)}</select></div>
                            <div><label class="block font-bold mb-1">عمود اسم الموظف:</label><select id="zk_mapNameCol" onchange="onZkTabularColumnChanged()" class="w-full lux-input !h-8 !text-xs">${buildColOpts(tabDet.nameCol, true)}</select></div>
                            <div><label class="block font-bold mb-1">عمود التاريخ (أو التاريخ والوقت):</label><select id="zk_mapDtCol" onchange="onZkTabularColumnChanged()" class="w-full lux-input !h-8 !text-xs">${buildColOpts(tabDet.dtCol, true)}</select></div>
                            <div><label class="block font-bold mb-1">عمود الوقت (إذا كان منفصلاً):</label><select id="zk_mapTimeCol" onchange="onZkTabularColumnChanged()" class="w-full lux-input !h-8 !text-xs">${buildColOpts(tabDet.timeCol, true)}</select></div>
                        </div>
                    </div>` : ''}

                    <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs p-3 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div>
                            <label class="block font-extrabold mb-1">📅 الشهر المطلوب أرشفته:</label>
                            <select id="zk_monthSel" onchange="recalculateZkSummary()" class="w-full lux-input num-mono font-bold">
                                <option value="الكل" ${defaultMonth === 'الكل' ? 'selected' : ''}>كل الحركات / قائمة الأسماء</option>
                                ${months.map(m => `<option value="${m}" ${m === defaultMonth ? 'selected' : ''}>${m} (${monthCounts[m]} بصمة)</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">🏢 القسم الافتراضي للجدد:</label>
                            <select id="zk_defaultDeptSel" class="w-full lux-input font-bold">
                                ${depts.map(d => `<option value="${d}">${d}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">🌙 نظام الورديات:</label>
                            <select id="zk_shiftMode" onchange="recalculateZkSummary()" class="w-full lux-input font-bold">
                                <option value="smart_night">ذكي (يدعم الوردية الليلية بعد منتصف الليل)</option>
                                <option value="daily_minmax">يومي قياسي (أول بصمة ⬅️ آخر بصمة)</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">⚠️ عند نقص بصمة الخروج:</label>
                            <select id="zk_missingFallback" onchange="recalculateZkSummary()" class="w-full lux-input font-bold">
                                <option value="8">احتساب 8 ساعات افتراضياً</option>
                                <option value="9">احتساب 9 ساعات افتراضياً</option>
                                <option value="0">احتساب 0 ساعة (مع تنبيه)</option>
                            </select>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div id="zk_matchCounter" class="px-3 py-1.5 rounded-full border font-black bg-emerald-500/15 border-emerald-500/40"></div>
                        <label class="flex items-center gap-2 font-extrabold cursor-pointer">
                            <input type="checkbox" id="zk_chkSelectAll" checked onchange="document.querySelectorAll('.zk-emp-chk').forEach(c => c.checked = this.checked)" class="w-4 h-4 accent-emerald-600">
                            <span>تحديد / إلغاء تحديد الكل</span>
                        </label>
                    </div>

                    <div class="overflow-x-auto rounded-xl border" style="border-color: var(--border-col);">
                        <table class="w-full text-xs text-center border-collapse">
                            <thead>
                                <tr class="soft-table-head">
                                    <th class="p-2">تضمين</th>
                                    <th class="p-2">الحالة</th>
                                    <th class="p-2">ID</th>
                                    <th class="p-2 text-right">اسم الموظف</th>
                                    <th class="p-2">أيام الحضور</th>
                                    <th class="p-2">البصمات</th>
                                    <th class="p-2">بصمات ناقصة</th>
                                    <th class="p-2">إجمالي الساعات</th>
                                </tr>
                            </thead>
                            <tbody id="zkPreviewTableBody"></tbody>
                        </table>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <span class="text-[11px] font-bold opacity-80">✅ تُحفظ الحركات اليومية داخل أرشيف الشهر المحدد لكل موظف دون مسح الأشهر السابقة.</span>
                        <div class="flex gap-2">
                            <button type="button" onclick="document.getElementById('zkDirectImportModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                            <button type="button" onclick="applyZkHoursToPayroll()" class="btn-lux btn-emerald-wa !px-6">✅ اعتماد وحفظ الحركات والساعات</button>
                        </div>
                    </div>
                </div>
            </div>
        `);

        recalculateZkSummary();
    }

    window.recalculateZkSummary = function() {
        const selMonth = document.getElementById("zk_monthSel")?.value || "الكل";
        const shiftMode = document.getElementById("zk_shiftMode")?.value || "smart_night";
        const missingFallback = Number(document.getElementById("zk_missingFallback")?.value || "8");

        const filteredPunches = selMonth === "الكل" ? zkRawPunches : zkRawPunches.filter(p => p.monthStr === selMonth);

        const byKey = {};
        const ensureBucket = (rawId, rawName) => {
            const existingEmp = findEmployeeByFlexibleId(rawId);
            const canonicalId = existingEmp ? String(existingEmp.id).trim() : String(rawId).trim();
            if (!byKey[canonicalId]) {
                byKey[canonicalId] = {
                    id: canonicalId,
                    name: existingEmp ? existingEmp.name : (rawName || `موظف بصمة #${canonicalId}`),
                    emp: existingEmp || null,
                    isNew: !existingEmp,
                    timestamps: []
                };
            } else if (byKey[canonicalId].isNew && rawName && byKey[canonicalId].name.startsWith("موظف بصمة #")) {
                byKey[canonicalId].name = rawName;
            }
            return byKey[canonicalId];
        };

        if (selMonth === "الكل" || !zkRawPunches.length) {
            Object.entries(zkRawUsers).forEach(([id, name]) => ensureBucket(id, name));
        }
        filteredPunches.forEach(p => {
            const b = ensureBucket(p.id, p.name || zkRawUsers[p.id] || "");
            b.timestamps.push(p.ts);
        });

        zkComputedSummary = [];
        Object.values(byKey).forEach(entry => {
            entry.timestamps.sort((a, b) => a - b);
            const cleanTs = [];
            for (const ts of entry.timestamps) {
                if (!cleanTs.length || (ts - cleanTs[cleanTs.length - 1]) > 5 * 60 * 1000) {
                    cleanTs.push(ts);
                }
            }

            let totalHours = 0;
            let missingOutDays = 0;
            const dailyMap = {}; // { "YYYY-MM-DD": { in, out, hours, missingOut, isNightShift } }

            if (cleanTs.length > 0) {
                if (shiftMode === "smart_night") {
                    let i = 0;
                    // تخطي بصمة الخروج اليتيمة بعد منتصف الليل (00:00 - 04:30) التابعة لوردية نهاية الشهر السابق
                    if (cleanTs.length >= 2) {
                        const firstD = new Date(cleanTs[0]);
                        const secondD = new Date(cleanTs[1]);
                        if (firstD.getHours() < 5 && (secondD - firstD) / 3600000 > 6) {
                            i = 1;
                        }
                    }
                    while (i < cleanTs.length) {
                        const dIn = new Date(cleanTs[i]);
                        const dayKey = formatDateYMD(dIn);
                        if (i + 1 < cleanTs.length) {
                            const dOut = new Date(cleanTs[i + 1]);
                            const diffHrs = (cleanTs[i + 1] - cleanTs[i]) / 3600000;
                            if (diffHrs >= 0.25 && diffHrs <= 14.5) {
                                const hRounded = Number(diffHrs.toFixed(2));
                                totalHours += hRounded;
                                const isNight = formatDateYMD(dOut) !== dayKey;
                                if (!dailyMap[dayKey]) {
                                    dailyMap[dayKey] = { in: formatTimeHM(dIn), out: formatTimeHM(dOut), hours: hRounded, missingOut: false, isNightShift: isNight };
                                } else {
                                    dailyMap[dayKey].out = formatTimeHM(dOut);
                                    dailyMap[dayKey].hours = Number((dailyMap[dayKey].hours + hRounded).toFixed(2));
                                }
                                i += 2;
                                continue;
                            }
                        }
                        missingOutDays++;
                        totalHours += missingFallback;
                        dailyMap[dayKey] = { in: formatTimeHM(dIn), out: "—", hours: missingFallback, missingOut: true, isNightShift: false };
                        i += 1;
                    }
                } else {
                    const byDay = {};
                    cleanTs.forEach(ts => {
                        const ds = formatDateYMD(new Date(ts));
                        if (!byDay[ds]) byDay[ds] = [];
                        byDay[ds].push(ts);
                    });
                    Object.keys(byDay).sort().forEach(ds => {
                        const arr = byDay[ds];
                        const dFirst = new Date(arr[0]);
                        if (arr.length >= 2) {
                            const dLast = new Date(arr[arr.length - 1]);
                            const hrs = Number(Math.min(20, (arr[arr.length - 1] - arr[0]) / 3600000).toFixed(2));
                            totalHours += hrs;
                            dailyMap[ds] = { in: formatTimeHM(dFirst), out: formatTimeHM(dLast), hours: hrs, missingOut: false, isNightShift: false };
                        } else {
                            missingOutDays++;
                            totalHours += missingFallback;
                            dailyMap[ds] = { in: formatTimeHM(dFirst), out: "—", hours: missingFallback, missingOut: true, isNightShift: false };
                        }
                    });
                }
            }

            zkComputedSummary.push({
                id: entry.id,
                name: entry.name,
                emp: entry.emp,
                isNew: entry.isNew,
                daysPresent: Object.keys(dailyMap).length,
                totalPunches: cleanTs.length,
                missingOutDays,
                totalHours: Number(totalHours.toFixed(1)),
                dailyMap
            });
        });

        zkComputedSummary.sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));

        const existingCnt = zkComputedSummary.filter(x => !x.isNew).length;
        const newCnt = zkComputedSummary.filter(x => x.isNew).length;
        const counterEl = document.getElementById("zk_matchCounter");
        if (counterEl) {
            counterEl.innerText = `✅ موجودون: ${existingCnt}  |  🆕 جدد: ${newCnt}  |  إجمالي الحركات: ${filteredPunches.length.toLocaleString()}`;
        }

        const tbody = document.getElementById("zkPreviewTableBody");
        if (!tbody) return;
        if (!zkComputedSummary.length) {
            tbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-rose-600 font-bold">⚠️ لم يتم العثور على بيانات مطابقة — تأكد من اختيار الأعمدة الصحيحة بالأعلى.</td></tr>`;
            return;
        }

        tbody.innerHTML = zkComputedSummary.map(row => `
            <tr class="${row.isNew ? 'bg-amber-500/10' : ''}">
                <td class="p-2"><input type="checkbox" class="zk-emp-chk w-4 h-4 accent-emerald-600" value="${row.id}" checked></td>
                <td class="p-2">${row.isNew ? `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-amber-500/20 text-amber-800 border border-amber-400">🆕 جديد</span>` : `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/20 text-emerald-800 border border-emerald-400">✅ موجود</span>`}</td>
                <td class="p-2 num-mono font-black">#${row.id}</td>
                <td class="p-2 text-right font-extrabold">${row.name}</td>
                <td class="p-2 num-mono font-bold">${row.daysPresent} يوم</td>
                <td class="p-2 num-mono">${row.totalPunches}</td>
                <td class="p-2 num-mono ${row.missingOutDays > 0 ? 'text-amber-600 font-black' : 'opacity-60'}">${row.missingOutDays}</td>
                <td class="p-2 num-mono font-black text-emerald-700 text-sm">${row.totalPunches > 0 ? row.totalHours + ' ساعة' : '208 (افتراضي)'}</td>
            </tr>
        `).join("");
    };

    window.applyZkHoursToPayroll = async function() {
        ensureV10AttendanceFields();
        const selectedIds = new Set(Array.from(document.querySelectorAll(".zk-emp-chk:checked")).map(c => c.value));
        const toApply = zkComputedSummary.filter(r => selectedIds.has(String(r.id)));
        if (!toApply.length) { alert("⚠️ يرجى تحديد موظف واحد على الأقل!"); return; }

        const selMonth = document.getElementById("zk_monthSel")?.value || "";
        const targetMonth = (selMonth && selMonth !== "الكل") ? selMonth : (document.getElementById("pay_month")?.value || getBasmaLocalMonthIso());
        const mInp = document.getElementById("pay_month");
        if (mInp && targetMonth) mInp.value = targetMonth;

        const defMainDept = document.getElementById("zk_defaultDeptSel")?.value || Object.keys(curComp().departments || {})[0] || "الإدارة";
        const defSubDept = (curComp().departments?.[defMainDept] || [])[0] || `عام - ${defMainDept}`;

        let updatedExisting = 0, addedNew = 0;

        toApply.forEach(row => {
            let emp = row.emp;
            if (row.isNew) {
                if (!(row.totalPunches > 0)) return;
                if (curComp()?.deletedEmpIds) delete curComp().deletedEmpIds[String(row.id).trim()];
                emp = {
                    id: String(row.id), name: row.name, mainDept: defMainDept, subDept: defSubDept,
                    natId: "", dob: "", phone: "", hireDate: getBasmaLocalDateIso(), endDate: "",
                    shift: "دوام كامل", salary: 0, gender: "ذكر", maritalStatus: "عازب", calcMode: "ساعات",
                    workHours: row.totalPunches > 0 ? row.totalHours : 208,
                    workDays: row.totalPunches > 0 ? row.daysPresent : 30,
                    bonus: 0, deductions: 0, justifiedLeaveDays: 0, biometricRegistered: true,
                    personalImg: "", idFrontImg: "", idBackImg: "", custom: "",
                    notes: "مستورد تلقائياً من جهاز البصمة ZK — يرجى إكمال البيانات",
                    monthlyAttendance: {}
                };
                curComp().employees.push(emp);
                addedNew++;
            } else if (emp) {
                if (row.totalPunches > 0) {
                    if (emp.calcMode === "أيام") emp.workDays = row.daysPresent;
                    else emp.workHours = row.totalHours;
                }
                emp.biometricRegistered = true;
                updatedExisting++;
            }

            if (emp && row.totalPunches > 0) {
                if (!emp.monthlyAttendance) emp.monthlyAttendance = {};
                emp.monthlyAttendance[targetMonth] = {
                    days: row.dailyMap,
                    totalHours: row.totalHours,
                    daysPresent: row.daysPresent,
                    missingOutDays: row.missingOutDays,
                    updatedAt: new Date().toLocaleString("ar-SY")
                };
            }
        });

        recordAuditLog("رواتب وساعات", `استيراد حركات ZK (${targetMonth})`, `${addedNew} جديد | ${updatedExisting} محدث`, targetMonth, `الملف: ${zkSourceFileName}`);
        document.getElementById("zkDirectImportModal")?.remove();
        await persistData();
        showToast(`👆 تم حفظ حركات شهر (${targetMonth}): إضافة (${addedNew}) جديد + تحديث (${updatedExisting}) موظف!`);
    };

    // ==================== 25. صفحة حركات الدوام الشهرية الخاصة بكل موظف (مؤرشفة حسب الشهر) ====================
    const ARABIC_WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

    function getDaysInYearMonth(ym) {
        const [y, m] = String(ym || "2026-11").split("-").map(Number);
        if (!y || !m) return 30;
        return new Date(y, m, 0).getDate();
    }

    window.openEmployeeAttendanceModal = function(empId, requestedMonth = null) {
        ensureV10AttendanceFields();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) return;

        const curPayMonth = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const archivedMonths = Object.keys(emp.monthlyAttendance || {}).sort().reverse();
        const allMonths = Array.from(new Set([curPayMonth, ...archivedMonths])).sort().reverse();
        const activeMonth = requestedMonth || (archivedMonths.includes(curPayMonth) ? curPayMonth : (allMonths[0] || curPayMonth));

        document.getElementById("empMonthlyAttModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="empMonthlyAttModal" class="fixed inset-0 z-[132] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-4xl w-full p-5 text-right max-h-[92vh] overflow-y-auto space-y-4 border-2 border-teal-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">🕒 كشف حركات الدخول والانصراف الشهري — ${emp.name} <span class="num-mono text-sky-600">(#${emp.id})</span></h3>
                            <p class="text-xs font-bold opacity-80">القسم: ${emp.mainDept} — ${emp.subDept} | محفوظ تلقائياً في أرشيف كل شهر بشكل مستقل</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <select id="ema_monthSelect" onchange="renderEmpAttendanceModalBody('${emp.id}', this.value)" class="lux-input !h-8 !text-xs num-mono font-black">
                                ${allMonths.map(m => `<option value="${m}" ${m === activeMonth ? 'selected' : ''}>📅 شهر ${m}${emp.monthlyAttendance[m] ? ' (مؤرشف)' : ' (فارغ)'}</option>`).join("")}
                            </select>
                            <button type="button" id="btnEmpAttPrintPdf" onclick="printSingleEmployeeAttendanceSheet('${escAttrJs(emp.id)}', document.getElementById('ema_monthSelect').value)" class="btn-lux btn-azure-primary !py-1 !px-3 !text-xs"><span>🖨️ طباعة كشف الموظف</span></button>
                            <button type="button" onclick="shareEmployeeAttendanceWhatsApp('${escAttrJs(emp.id)}', document.getElementById('ema_monthSelect').value)" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-xs"><span>💬 مشاركة واتساب</span></button>
                            <button type="button" onclick="document.getElementById('empMonthlyAttModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-xs"><span>إغلاق ✕</span></button>
                        </div>
                    </div>
                    <div id="ema_kpisBox" class="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-center text-xs"></div>
                    <div class="overflow-x-auto rounded-xl border" style="border-color: var(--border-col);">
                        <table class="w-full text-xs text-center border-collapse">
                            <thead>
                                <tr class="soft-table-head">
                                    <th class="p-2">التاريخ</th>
                                    <th class="p-2">اليوم</th>
                                    <th class="p-2">وقت الدخول</th>
                                    <th class="p-2">وقت الانصراف</th>
                                    <th class="p-2">ساعات اليوم</th>
                                    <th class="p-2">الحالة</th>
                                    <th class="p-2">تعديل يدوي</th>
                                </tr>
                            </thead>
                            <tbody id="ema_tableBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        `);
        renderEmpAttendanceModalBody(emp.id, activeMonth);
    };

    window.renderEmpAttendanceModalBody = function(empId, ym) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const rec = emp.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const diff208 = Number(((rec.totalHours || 0) - 208).toFixed(1));
        document.getElementById("ema_kpisBox").innerHTML = `
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">أيام الحضور</span><b class="num-mono text-base font-black">${rec.daysPresent || 0} يوم</b></div>
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">إجمالي الساعات</span><b class="num-mono text-base font-black text-emerald-700">${rec.totalHours || 0} ساعة</b></div>
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">بصمات ناقصة</span><b class="num-mono text-base font-black ${(rec.missingOutDays || 0) > 0 ? 'text-rose-600' : ''}">${rec.missingOutDays || 0}</b></div>
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الفرق عن 208 س</span><b class="num-mono text-base font-black ${diff208 >= 0 ? 'text-sky-700' : 'text-rose-600'}">${diff208 >= 0 ? '+' : ''}${diff208} س</b></div>
        `;

        const rowsHtml = [];
        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const wd = ARABIC_WEEKDAYS[new Date(yr, mo - 1, d).getDay()];
            const dayRec = rec.days?.[ds];
            if (dayRec) {
                const stBadge = dayRec.missingOut
                    ? `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-amber-500/20 text-amber-800 border border-amber-400">⚠️ بصمة ناقصة</span>`
                    : (dayRec.isNightShift
                        ? `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-purple-500/20 text-purple-800 border border-purple-400">🌙 وردية ليلية</span>`
                        : `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/20 text-emerald-800 border border-emerald-400">✅ حضور</span>`);
                rowsHtml.push(`
                    <tr class="${dayRec.missingOut ? 'bg-amber-500/10' : ''}">
                        <td class="p-1.5 num-mono font-bold">${ds}</td>
                        <td class="p-1.5 font-bold">${wd}</td>
                        <td class="p-1.5 num-mono font-extrabold text-emerald-700">${dayRec.in || '—'}</td>
                        <td class="p-1.5 num-mono font-extrabold text-sky-700">${dayRec.out || '—'}</td>
                        <td class="p-1.5 num-mono font-black">${dayRec.hours} س</td>
                        <td class="p-1.5">${stBadge}</td>
                        <td class="p-1.5"><button type="button" onclick="editSingleDayAttendance('${escAttrJs(emp.id)}','${escAttrJs(ym)}','${escAttrJs(ds)}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10.5px]">✏️ تعديل</button></td>
                    </tr>
                `);
            } else {
                rowsHtml.push(`
                    <tr class="opacity-65">
                        <td class="p-1.5 num-mono">${ds}</td>
                        <td class="p-1.5">${wd}</td>
                        <td class="p-1.5">—</td>
                        <td class="p-1.5">—</td>
                        <td class="p-1.5 num-mono">0</td>
                        <td class="p-1.5 text-[10.5px] font-bold opacity-75">عطلة / غياب</td>
                        <td class="p-1.5"><button type="button" onclick="editSingleDayAttendance('${escAttrJs(emp.id)}','${escAttrJs(ym)}','${escAttrJs(ds)}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10.5px]">➕ إضافة</button></td>
                    </tr>
                `);
            }
        }
        document.getElementById("ema_tableBody").innerHTML = rowsHtml.join("");
    };

    window.editSingleDayAttendance = async function(empId, ym, ds) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        if (!emp.monthlyAttendance) emp.monthlyAttendance = {};
        if (!emp.monthlyAttendance[ym]) emp.monthlyAttendance[ym] = { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const cur = emp.monthlyAttendance[ym].days[ds] || { in: "08:00", out: "16:00", hours: 8 };

        const inStr = prompt(`أدخل وقت الدخول ليوم (${ds}) بصيغة HH:MM (أو اتركه فارغاً لحذف اليوم):`, cur.in === "—" ? "08:00" : cur.in);
        if (inStr === null) return;
        if (!inStr.trim()) {
            delete emp.monthlyAttendance[ym].days[ds];
        } else {
            const outStr = prompt(`أدخل وقت الانصراف ليوم (${ds}) بصيغة HH:MM:`, cur.out === "—" ? "16:00" : cur.out);
            if (outStr === null) return;
            let hrs = Number(cur.hours) || 8;
            const mIn = inStr.trim().match(/^(\d{1,2}):(\d{2})$/);
            const mOut = outStr.trim().match(/^(\d{1,2}):(\d{2})$/);
            let isNight = false;
            if (mIn && mOut) {
                let min1 = parseInt(mIn[1], 10) * 60 + parseInt(mIn[2], 10);
                let min2 = parseInt(mOut[1], 10) * 60 + parseInt(mOut[2], 10);
                if (min2 < min1) { min2 += 24 * 60; isNight = true; }
                hrs = Number(((min2 - min1) / 60).toFixed(2));
            }
            emp.monthlyAttendance[ym].days[ds] = {
                in: inStr.trim(),
                out: outStr.trim() || "—",
                hours: hrs,
                missingOut: !outStr.trim(),
                isNightShift: isNight
            };
        }

        // إعادة حساب مجموع الشهر وتحديث مسير الرواتب إذا كان نفس الشهر
        const daysObj = emp.monthlyAttendance[ym].days;
        let totH = 0, miss = 0;
        Object.values(daysObj).forEach(v => { totH += Number(v.hours) || 0; if (v.missingOut) miss++; });
        emp.monthlyAttendance[ym].totalHours = Number(totH.toFixed(1));
        emp.monthlyAttendance[ym].daysPresent = Object.keys(daysObj).length;
        emp.monthlyAttendance[ym].missingOutDays = miss;

        const activePayM = document.getElementById("pay_month")?.value || "";
        if (activePayM === ym) {
            if (emp.calcMode === "أيام") emp.workDays = emp.monthlyAttendance[ym].daysPresent;
            else emp.workHours = emp.monthlyAttendance[ym].totalHours;
        }
        recordAuditLog("رواتب وساعات", `تعديل حركة يوم (${ds})`, emp.name, emp.id, `إجمالي شهر ${ym}: ${emp.monthlyAttendance[ym].totalHours} س`);
        await persistData();
        renderEmpAttendanceModalBody(emp.id, ym);
        showToast(`✅ تم تحديث حركة يوم (${ds}) وإعادة حساب ساعات الشهر`);
    };

    window.shareEmployeeAttendanceWhatsApp = function(empId, ym) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const cleanNum = formatSyrianWhatsAppNumber(emp.phone);
        if (!cleanNum) { alert("⚠️ لا يوجد رقم هاتف مسجل للموظف!"); return; }
        const rec = emp.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const pCfg = appData.platformConfig || {};
        const msg =
            `🕒 *${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}*\n` +
            `*ملخص حركات الدوام الشهري (${ym})*\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `👤 *الموظف:* ${emp.name} (ID: #${emp.id})\n` +
            `🏢 *القسم:* ${emp.mainDept}\n` +
            `• أيام الحضور: *${rec.daysPresent || 0} يوم*\n` +
            `• إجمالي الساعات: *${rec.totalHours || 0} ساعة*\n` +
            `• أيام البصمة الناقصة: *${rec.missingOutDays || 0}*\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `إدارة الموارد البشرية: ${pCfg.ownerName || 'علاء الدين العبود'}`;
        window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    };

    // ==================== 26. محرك الطباعة الاقتصادية الذكية v11 (فرز قسم رئيسي وفرعي + فصل كل قسم بصفحة مستقلة) ====================
    let selectedEconPrintMode = "matrix_hours";

    window.populateEpSubDepts = function() {
        const mainVal = document.getElementById("ep_deptSel")?.value || "الكل";
        const subSel = document.getElementById("ep_subDeptSel");
        if (!subSel) return;
        const prevVal = subSel.value;
        let subs = [];
        if (mainVal === "الكل") {
            Object.values(curComp().departments || {}).forEach(arr => subs.push(...arr));
            subs = Array.from(new Set(subs));
        } else {
            subs = Array.from(new Set(curComp().departments?.[mainVal] || []));
        }
        subSel.innerHTML = `<option value="الكل">كل الأقسام الفرعية</option><option value="__EXCLUDE__">🚫 كل الأقسام الفرعية باستثناء... (اختيار متعدد)</option>` + subs.map(s => `<option value="${s}">${s}</option>`).join("");
        if (prevVal === "__EXCLUDE__" || subs.includes(prevVal)) subSel.value = prevVal;
        if (typeof window.renderSubDeptExcludePanelV80 === "function") {
            window.renderSubDeptExcludePanelV80("ep", "v80_ep_excludeBox", "ep_deptSel", "ep_subDeptSel", "refreshEconLiveSummaryV79");
        }
    };

    window.openEconomicalAttendancePrintModal = function() {
        if (sessionRole === "dept_head") return;
        ensureV10AttendanceFields();
        const curM = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const monthsSet = new Set([curM]);
        (curComp().employees || []).forEach(e => Object.keys(e.monthlyAttendance || {}).forEach(m => monthsSet.add(m)));
        const months = Array.from(monthsSet).sort().reverse();
        const depts = Object.keys(curComp().departments || {});

        document.getElementById("econPrintAttModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="econPrintAttModal" class="fixed inset-0 z-[133] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-3xl w-full p-6 text-right space-y-4 border-2 border-teal-500 max-h-[92vh] overflow-y-auto">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">🖨️ محرك الطباعة الاقتصادية الذكية لحركات الدوام</h3>
                            <p class="text-xs font-bold opacity-80">فرز حسب القسم الرئيسي والفرعي + خيار فصل كل قسم بصفحة مستقلة لتسليمها للمدير!</p>
                        </div>
                        <button type="button" onclick="document.getElementById('econPrintAttModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1">📅 الشهر المطلوب طباعته:</label>
                            <select id="ep_monthSel" class="w-full lux-input num-mono font-bold">
                                ${months.map(m => `<option value="${m}" ${m === curM ? 'selected' : ''}>${m}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">🏢 القسم الرئيسي:</label>
                            <select id="ep_deptSel" onchange="populateEpSubDepts()" class="w-full lux-input font-bold">
                                <option value="الكل">كل الأقسام الرئيسية</option>
                                ${depts.map(d => `<option value="${d}">${d}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">📂 القسم الفرعي:</label>
                            <select id="ep_subDeptSel" class="w-full lux-input font-bold">
                                <option value="الكل">كل الأقسام الفرعية</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1">⇅ ترتيب (فرز) الطباعة:</label>
                            <select id="ep_sortBy" class="w-full lux-input font-bold">
                                <option value="dept_sub_name">قسم رئيسي ⬅️ فرعي ⬅️ الاسم</option>
                                <option value="dept_sub_id">قسم رئيسي ⬅️ فرعي ⬅️ الرقم (ID)</option>
                                <option value="id">الرقم الوظيفي (ID)</option>
                                <option value="name">الاسم أبجدياً</option>
                            </select>
                        </div>
                        <div class="flex items-end">
                            <label class="flex items-center gap-2 p-2 rounded-xl border w-full cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                                <input type="checkbox" id="ep_splitByDept" checked class="w-4 h-4 accent-sky-600">
                                <span>📄 فصل كل قسم رئيسي بصفحة مستقلة</span>
                            </label>
                        </div>
                        <div class="flex items-end">
                            <label class="flex items-center gap-2 p-2 rounded-xl border w-full cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                                <input type="checkbox" id="ep_exceptionsOnly" class="w-4 h-4 accent-amber-600">
                                <span>⚠️ الاستثناءات فقط (نقص/غياب)</span>
                            </label>
                        </div>
                    </div>

                    <div class="space-y-2.5 text-xs">
                        <div class="font-black">اختر نمط الطباعة الاحترافي:</div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div id="econCard_matrix_hours" onclick="selectEconPrintMode('matrix_hours')" class="econ-mode-card econ-active">
                                <div class="text-base font-black mb-1">📊 1. المصفوفة فائقة التوفير</div>
                                <p class="font-bold opacity-85">الأيام 1–31 أعمدة، الموظفون صفوف (ساعات اليوم + المجموع).</p>
                                <div class="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 font-black text-[10.5px]">100 موظف ≈ 3–4 أوراق A4</div>
                            </div>
                            <div id="econCard_matrix_inout" onclick="selectEconPrintMode('matrix_inout')" class="econ-mode-card">
                                <div class="text-base font-black mb-1">🕒 2. مصفوفة الدخول والخروج</div>
                                <p class="font-bold opacity-85">الأيام 1–31 مع عرض وقت الدخول فوق وقت الانصراف لكل يوم.</p>
                                <div class="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-800 font-black text-[10.5px]">100 موظف ≈ 7–8 أوراق A4</div>
                            </div>
                            <div id="econCard_quad_cards" onclick="selectEconPrintMode('quad_cards')" class="econ-mode-card">
                                <div class="text-base font-black mb-1">✂️ 3. البطاقات الرباعية للقص</div>
                                <p class="font-bold opacity-85">4 كشوف دوام كاملة في كل ورقة A4 مع خطوط قص متقطعة لتسليمها للموظفين.</p>
                                <div class="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 font-black text-[10.5px]">4 موظفين في كل ورقة A4</div>
                            </div>
                        </div>
                    </div>

                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="document.getElementById('econPrintAttModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="launchEconomicalPrintWindow()" class="btn-lux btn-azure-primary !px-7"><span>🖨️ معاينة وطباعة الآن</span></button>
                    </div>
                </div>
            </div>
        `);
        selectedEconPrintMode = "matrix_hours";
        populateEpSubDepts();
    };

    window.selectEconPrintMode = function(mode) {
        selectedEconPrintMode = mode;
        ["matrix_hours", "matrix_inout", "quad_cards"].forEach(m => {
            document.getElementById("econCard_" + m)?.classList.toggle("econ-active", m === mode);
        });
    };

    function sortEmpsForPrint(list, sortBy) {
        const arr = [...list];
        arr.sort((a, b) => {
            if (sortBy === "dept_sub_name" || sortBy === "dept_sub_id") {
                const cMain = String(a.mainDept || "").localeCompare(String(b.mainDept || ""), "ar");
                if (cMain !== 0) return cMain;
                const cSub = String(a.subDept || "").localeCompare(String(b.subDept || ""), "ar");
                if (cSub !== 0) return cSub;
                if (sortBy === "dept_sub_id") return (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0);
                return String(a.name || "").localeCompare(String(b.name || ""), "ar");
            }
            if (sortBy === "name") return String(a.name || "").localeCompare(String(b.name || ""), "ar");
            return (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0);
        });
        return arr;
    }

    function openCleanPrintDocument(title, pageOrientation, bodyHtml) {
        const win = window.open("", "_blank", "width=1180,height=820");
        if (!win) { alert("⚠️ يرجى السماح بالنوافذ المنبثقة (Pop-ups) في المتصفح لفتح شاشة الطباعة الاحترافية!"); return; }
        win.document.open();
        win.document.write(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&family=Tajawal:wght@500;700;800;900&display=swap" rel="stylesheet">
<style>
    @page { size: A4 ${pageOrientation}; margin: 4mm; }
    * { box-sizing: border-box; font-family: 'Tajawal', 'Cairo', sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 10px; background: #ffffff; color: #0f172a; font-size: 10px; }
    .print-toolbar { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; background: #0f294a; color: #fff; border-radius: 10px; margin-bottom: 10px; }
    .print-toolbar button { background: #0284c7; color: #fff; border: none; padding: 6px 18px; border-radius: 99px; font-weight: 800; cursor: pointer; font-size: 12px; }
    .dept-section-page { page-break-after: always; }
    .dept-section-page:last-child { page-break-after: auto; }
    .doc-hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #0369a1; padding-bottom: 6px; margin-bottom: 8px; }
    .doc-hdr h1 { margin: 0; font-size: 15px; font-weight: 900; color: #0f172a; }
    .doc-hdr .sub { font-size: 10.5px; font-weight: 700; color: #0369a1; }
    table.matrix { width: 100%; border-collapse: collapse; table-layout: fixed; }
    table.matrix th { background: #0f294a; color: #ffffff; font-weight: 800; font-size: 8.5px; padding: 3px 1px; border: 1px solid #334155; text-align: center; }
    table.matrix td { border: 1px solid #cbd5e1; text-align: center; padding: 2px 1px; font-size: 8px; font-weight: 700; vertical-align: middle; line-height: 1.15; }
    table.matrix tr:nth-child(even) td { background: #f8fafc; }
    table.matrix tr { page-break-inside: avoid; }
    thead { display: table-header-group; }
    .td-name { text-align: right !important; padding-right: 4px !important; font-size: 8.5px !important; font-weight: 800 !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sub-dept-tiny { display: block; font-size: 6.8px; color: #475569; font-weight: 700; }
    .cell-miss { background: #fef3c7 !important; color: #92400e !important; font-weight: 900 !important; }
    .cell-abs { color: #cbd5e1 !important; }
    .cell-tot { background: #e0f2fe !important; color: #0c4a6e !important; font-weight: 900 !important; font-size: 8.5px !important; }
    .io-in { display: block; color: #065f46; font-size: 7px; font-weight: 800; }
    .io-out { display: block; color: #0369a1; font-size: 7px; font-weight: 800; border-top: 1px dotted #cbd5e1; }
    .quad-page { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 6mm; page-break-after: always; height: 278mm; }
    .quad-card { border: 1.5px dashed #475569; border-radius: 8px; padding: 6px 8px; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; }
    .quad-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
    .quad-tbl { width: 100%; border-collapse: collapse; font-size: 7.5px; }
    .quad-tbl th { background: #0f294a; color: #fff; padding: 1.5px; border: 1px solid #475569; }
    .quad-tbl td { border: 1px solid #cbd5e1; padding: 1px 2px; text-align: center; font-weight: 700; }
    .doc-ftr { margin-top: 8px; padding-top: 5px; border-top: 1.5px dashed #94a3b8; display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 800; color: #334155; }
    .rep-id-red { color: #dc2626 !important; font-weight: 900 !important; font-size: 13.5px !important; font-family: 'Cairo', 'Tajawal', monospace !important; letter-spacing: 0.3px; }
    .rep-name-green { color: #15803d !important; font-weight: 900 !important; font-size: 13.5px !important; }
    .rep-id-red-lg { color: #dc2626 !important; font-weight: 900 !important; font-size: 15px !important; font-family: 'Cairo', 'Tajawal', monospace !important; }
    .rep-name-green-lg { color: #15803d !important; font-weight: 900 !important; font-size: 15px !important; }
    table.pro-rep { width: 100%; border-collapse: collapse; margin-top: 6px; }
    table.pro-rep th { background: #0f294a; color: #ffffff !important; font-weight: 900; font-size: 10.5px; padding: 6px 5px; border: 1px solid #334155; text-align: center; }
    table.pro-rep td { border: 1px solid #cbd5e1; padding: 5px 6px; font-size: 10.5px; font-weight: 700; text-align: center; vertical-align: middle; color: #0f172a; }
    table.pro-rep tr:nth-child(even) td { background: #f8fafc; }
    table.pro-rep tr.row-inactive td { background: #fff1f2 !important; }
    table.pro-rep tr.row-under18 td { background: #fffbeb !important; }
    table.pro-rep tr.row-under15 td { background: #ecfdf5 !important; }
    table.pro-rep tr { page-break-inside: avoid; }
    table.pro-rep tfoot td { background: #0f294a !important; color: #ffffff !important; font-weight: 900 !important; font-size: 11px !important; padding: 7px 6px !important; border: 1px solid #334155 !important; }
    .kpi-print-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 6px; margin: 8px 0 10px; }
    .kpi-print-box { border: 1.5px solid #cbd5e1; border-radius: 9px; padding: 6px 8px; text-align: center; background: #f8fafc; }
    .kpi-print-box span { display: block; font-size: 9px; font-weight: 800; color: #475569; }
    .kpi-print-box b { font-size: 13px; font-weight: 900; color: #0f172a; }
    .dept-block-box { border: 1.5px solid #0284c7; border-radius: 10px; padding: 8px 10px; margin-bottom: 12px; page-break-inside: avoid; }
    .dept-block-hdr { display: flex; justify-content: space-between; align-items: center; background: #e0f2fe; border-right: 4px solid #0284c7; padding: 6px 10px; border-radius: 7px; margin-bottom: 6px; }
    .status-pill-act { display: inline-block; padding: 2px 9px; border-radius: 99px; background: #dcfce7; color: #166534 !important; border: 1px solid #86efac; font-weight: 900; font-size: 10px; }
    .status-pill-stop { display: inline-block; padding: 2px 9px; border-radius: 99px; background: #fee2e2; color: #991b1b !important; border: 1px solid #fca5a5; font-weight: 900; font-size: 10px; }

    /* === ترقية v82: تكبير خط وخانات مصفوفة الدخول والخروج + تمييز البصمة الواحدة + عمود العطل + التقارير الذكية === */
    .matrix-legend-bar {
        display: flex; flex-wrap: wrap; align-items: center; gap: 10px;
        padding: 4px 10px; margin-bottom: 6px; border-radius: 7px;
        background: #f8fafc; border: 1px solid #cbd5e1; font-size: 9px; font-weight: 800; color: #334155;
    }
    .lg-dot { display: inline-block; width: 10px; height: 10px; border-radius: 3px; vertical-align: middle; margin-left: 3px; border: 1px solid #94a3b8; }
    .lg-dot-single { background: #fed7aa; border-color: #ea580c; }
    .lg-dot-night { background: #e0e7ff; border-color: #4f46e5; }
    .lg-dot-off { background: #ffe4e6; border-color: #e11d48; }
    .lg-dot-ok { background: #ecfdf5; border-color: #059669; }

    /* مصفوفة الساعات المحدّثة */
    table.matrix.matrix-hours-v82 th { font-size: 9px; padding: 4px 1px; }
    table.matrix.matrix-hours-v82 td { font-size: 8.8px; padding: 3px 1px; }

    /* مصفوفة الدخول والخروج المكبّرة والواضحة جداً */
    table.matrix.matrix-inout-lg { width: 100%; border-collapse: collapse; table-layout: fixed; }
    table.matrix.matrix-inout-lg th {
        background: #0f294a; color: #ffffff; font-weight: 900;
        font-size: 9.5px; padding: 5px 1px; border: 1px solid #334155; text-align: center;
    }
    table.matrix.matrix-inout-lg td {
        border: 1px solid #94a3b8; text-align: center;
        padding: 3.5px 1px; font-size: 8.8px; font-weight: 800;
        vertical-align: middle; line-height: 1.28; height: 30px;
    }
    table.matrix.matrix-inout-lg .td-name {
        font-size: 10.5px !important; padding: 3px 5px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    table.matrix.matrix-inout-lg .sub-dept-tiny { font-size: 7.5px; color: #475569; margin-top: 1px; }
    table.matrix.matrix-inout-lg .io-in {
        display: block; color: #065f46; font-size: 8.4px; font-weight: 900; letter-spacing: -0.25px;
    }
    table.matrix.matrix-inout-lg .io-out {
        display: block; color: #0369a1; font-size: 8.4px; font-weight: 900; letter-spacing: -0.25px;
        border-top: 1px dashed #cbd5e1; margin-top: 1px; padding-top: 1px;
    }

    /* تمييز بارز ولافت للأيام التي فيها بصمة واحدة فقط */
    .cell-single-punch {
        background: #ffedd5 !important;
        color: #9a3412 !important;
        border: 1.5px solid #ea580c !important;
        font-weight: 900 !important;
    }
    .cell-single-punch .io-in { color: #9a3412 !important; font-weight: 900 !important; }
    .cell-single-punch .io-out {
        color: #dc2626 !important; font-weight: 900 !important; font-size: 7.8px !important;
        border-top: 1px dashed #fb923c !important;
    }

    /* تمييز خفيف للوردية الليلية */
    .cell-night-shift { background: #eef2ff !important; }

    /* عمود عدد أيام العطل */
    .cell-off {
        background: #fff1f2 !important;
        color: #be123c !important;
        font-weight: 900 !important;
        font-size: 9.5px !important;
    }
    .cell-tot-lg {
        background: #e0f2fe !important;
        color: #0c4a6e !important;
        font-weight: 900 !important;
        font-size: 9.5px !important;
    }
    .cell-work-lg {
        background: #dcfce7 !important;
        color: #166534 !important;
        font-weight: 900 !important;
        font-size: 9.5px !important;
    }

    /* تنسيق شارات التقارير الذكية */
    .v82-single-chip {
        display: inline-block; padding: 2px 7px; margin: 2px; border-radius: 6px;
        background: #ffedd5; border: 1px solid #ea580c; color: #9a3412 !important;
        font-size: 9.5px; font-weight: 900; font-family: 'Cairo', monospace;
    }
    .v82-pct-bar {
        display: inline-block; width: 46px; height: 7px; background: #e2e8f0; border-radius: 99px; overflow: hidden; vertical-align: middle; margin-right: 4px;
    }
    .v82-pct-fill { display: block; height: 100%; background: #059669; }
    .v82-top-box {
        margin-top: 10px; border: 1.5px solid #d97706; border-radius: 10px; padding: 8px 12px;
        background: #fffbeb; page-break-inside: avoid;
    }
    .v82-top-box h3 { margin: 0 0 6px 0; font-size: 11.5px; font-weight: 900; color: #92400e; }
    .v82-top-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 6px; }
    .v82-top-item { background: #ffffff; border: 1px solid #fcd34d; border-radius: 8px; padding: 5px 8px; font-size: 9.5px; font-weight: 800; }

    /* === ترقية v83: تصغير خانة الاسم مع احتواء الاسم كامل + تكبير خانات البصمات + تلوين البصمة الناقصة بدون نص مشوّه + جدول التقرير المفصّل === */
    table.matrix.matrix-inout-lg th {
        font-size: 10px !important; padding: 5px 1px !important;
    }
    table.matrix.matrix-inout-lg td {
        padding: 3px 1px !important; height: 36px !important; line-height: 1.25 !important;
    }
    table.matrix.matrix-inout-lg .td-name,
    table.matrix.matrix-hours-v82 .td-name {
        white-space: normal !important;
        word-break: break-word !important;
        overflow: visible !important;
        text-overflow: clip !important;
        text-align: right !important;
        padding: 2px 4px !important;
        line-height: 1.18 !important;
    }
    table.matrix.matrix-inout-lg .io-in {
        display: block; color: #065f46; font-size: 9.2px !important; font-weight: 900 !important; letter-spacing: -0.2px;
    }
    table.matrix.matrix-inout-lg .io-out {
        display: block; color: #0369a1; font-size: 9.2px !important; font-weight: 900 !important; letter-spacing: -0.2px;
        border-top: 1px dashed #cbd5e1; margin-top: 1.5px; padding-top: 1.5px;
    }
    table.matrix.matrix-inout-lg .io-empty {
        color: #c2410c !important; opacity: 0.7;
    }

    /* النمط المكبّر بنصف شهر (1–15 ثم 16–31): خانات بصمة عملاقة ومريحة جداً للقراءة */
    table.matrix.matrix-inout-split th {
        font-size: 11px !important; padding: 6px 2px !important;
    }
    table.matrix.matrix-inout-split td {
        height: 40px !important; padding: 4px 2px !important; font-size: 10.5px !important;
    }
    table.matrix.matrix-inout-split .io-in,
    table.matrix.matrix-inout-split .io-out {
        font-size: 11px !important; letter-spacing: 0 !important;
    }
    table.matrix.matrix-hours-v82 td {
        height: 25px !important; font-size: 9.5px !important; padding: 3px 1px !important;
    }
    table.matrix.matrix-hours-v82.matrix-inout-split td {
        height: 30px !important; font-size: 11px !important; padding: 4px 2px !important;
    }

    /* تلوين نقي وواضح جداً لأيام البصمة الواحدة بدون أي نص زائد */
    .cell-single-punch {
        background: #fed7aa !important;
        color: #9a3412 !important;
        border: 1.5px solid #ea580c !important;
        font-weight: 900 !important;
    }
    .cell-single-punch .io-in { color: #7c2d12 !important; font-weight: 900 !important; }
    .cell-single-punch .io-out { color: #9a3412 !important; border-top: 1px dashed #ea580c !important; }


    /* === ترقية v84: صف كامل لكل أيام الشهر (1–31) مع تكبير الخانات عمودياً لتحت + شارة القسم الرئيسي الكبيرة والمميزة في البار العلوي === */
    .doc-hdr {
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
        gap: 10px !important;
        border-bottom: 2.5px solid #0369a1 !important;
        padding-bottom: 7px !important;
        margin-bottom: 8px !important;
    }
    .doc-hdr-dept-hero {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 5px 22px;
        border-radius: 12px;
        background: linear-gradient(135deg, #0f294a 0%, #0369a1 100%) !important;
        border: 2px solid #f59e0b !important;
        box-shadow: 0 2px 6px rgba(15, 41, 74, 0.18);
        text-align: center;
        min-width: 175px;
        flex-shrink: 0;
    }
    .doc-hdr-dept-kicker {
        font-size: 8.5px;
        font-weight: 800;
        color: #fde68a !important;
        letter-spacing: 0.2px;
        line-height: 1.1;
    }
    .doc-hdr-dept-name {
        font-size: 19px !important;
        font-weight: 900 !important;
        color: #ffffff !important;
        line-height: 1.22 !important;
        margin-top: 1px;
    }
    .doc-hdr-dept-sub {
        font-size: 8.5px;
        font-weight: 800;
        color: #bae6fd !important;
        margin-top: 1px;
    }

    /* مصفوفة الدخول والخروج: كل أيام الشهر في صف واحد + تكبير الخانات عمودياً لتحت */
    table.matrix.matrix-inout-fullmonth {
        width: 100% !important;
        border-collapse: collapse !important;
        table-layout: fixed !important;
    }
    table.matrix.matrix-inout-fullmonth thead {
        display: table-header-group !important;
    }
    table.matrix.matrix-inout-fullmonth tbody tr {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
    }
    table.matrix.matrix-inout-fullmonth th {
        background: #0f294a !important;
        color: #ffffff !important;
        font-size: 9.5px !important;
        font-weight: 900 !important;
        padding: 6px 1px !important;
        border: 1px solid #334155 !important;
        text-align: center !important;
    }
    table.matrix.matrix-inout-fullmonth td {
        border: 1px solid #94a3b8 !important;
        text-align: center !important;
        vertical-align: middle !important;
        height: 48px !important;
        padding: 5px 1px !important;
        line-height: 1.32 !important;
    }
    table.matrix.matrix-inout-fullmonth .td-name {
        white-space: normal !important;
        word-break: break-word !important;
        overflow: visible !important;
        text-overflow: clip !important;
        text-align: right !important;
        padding: 4px 4px !important;
        line-height: 1.28 !important;
    }
    table.matrix.matrix-inout-fullmonth .io-in {
        display: block !important;
        color: #065f46 !important;
        font-size: 8.9px !important;
        font-weight: 900 !important;
        letter-spacing: -0.2px !important;
        padding-bottom: 3px !important;
    }
    table.matrix.matrix-inout-fullmonth .io-out {
        display: block !important;
        color: #0369a1 !important;
        font-size: 8.9px !important;
        font-weight: 900 !important;
        letter-spacing: -0.2px !important;
        border-top: 1px dashed #94a3b8 !important;
        margin-top: 2px !important;
        padding-top: 4px !important;
    }
    table.matrix.matrix-inout-fullmonth .io-empty {
        color: #c2410c !important;
        opacity: 0.75 !important;
    }
    table.matrix.matrix-hours-fullmonth thead {
        display: table-header-group !important;
    }
    table.matrix.matrix-hours-fullmonth tbody tr {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
    }
    table.matrix.matrix-hours-fullmonth td {
        height: 32px !important;
        padding: 4px 1px !important;
        font-size: 9.5px !important;
    }
    table.matrix.matrix-hours-fullmonth .td-name {
        white-space: normal !important;
        word-break: break-word !important;
        overflow: visible !important;
        text-overflow: clip !important;
        text-align: right !important;
        padding: 3px 4px !important;
        line-height: 1.24 !important;
    }

    /* التقرير المفصّل: احترام ألوان الـ ID والاسم أينما وقعا */
    table.pro-rep.v83-custom-cols-table td { font-size: 11px; padding: 6px 6px; }
    @media print { .print-toolbar { display: none !important; } body { padding: 0; } }


</style>
</head>
<body>
    <div class="print-toolbar">
        <span>🖨️ معاينة الطباعة الاحترافية — ${title}</span>
        <button onclick="window.print()">طباعة / حفظ PDF الآن</button>
    </div>
    ${bodyHtml}
</body>
</html>`);
        win.document.close();
        setTimeout(() => { try { win.focus(); win.print(); } catch (e) {} }, 550);
    }

    window.launchEconomicalPrintWindow = function() {
        const ym = document.getElementById("ep_monthSel")?.value || getBasmaLocalMonthIso();
        const deptF = document.getElementById("ep_deptSel")?.value || "الكل";
        const subDeptF = document.getElementById("ep_subDeptSel")?.value || "الكل";
        const sortBy = document.getElementById("ep_sortBy")?.value || "dept_sub_name";
        const splitByDept = document.getElementById("ep_splitByDept")?.checked || false;
        const excOnly = document.getElementById("ep_exceptionsOnly")?.checked || false;
        const pCfg = appData.platformConfig || {};
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        let emps = (curComp().employees || []).filter(e =>
            getStatus(e.endDate) === "على رأس عمله" &&
            (deptF === "الكل" || e.mainDept === deptF) &&
            (subDeptF === "الكل" || e.subDept === subDeptF)
        );
        if (excOnly) {
            emps = emps.filter(e => {
                const rec = e.monthlyAttendance?.[ym];
                if (!rec) return true;
                return (rec.missingOutDays || 0) > 0 || (rec.totalHours || 0) < 180;
            });
        }
        if (!emps.length) { alert("⚠️ لا يوجد موظفون مطابقون لخيارات الطباعة!"); return; }
        emps = sortEmpsForPrint(emps, sortBy);

        // تقسيم المجموعات: إما كل قسم رئيسي بصفحة مستقلة أو مجموعة واحدة
        const groups = [];
        if (splitByDept && deptF === "الكل") {
            const byDept = {};
            emps.forEach(e => {
                const d = e.mainDept || "غير مصنف";
                if (!byDept[d]) byDept[d] = [];
                byDept[d].push(e);
            });
            Object.keys(byDept).sort((a, b) => a.localeCompare(b, "ar")).forEach(d => {
                groups.push({ label: `قسم: ${d}${subDeptF !== 'الكل' ? ' — ' + subDeptF : ''}`, list: byDept[d] });
            });
        } else {
            groups.push({ label: `القسم: ${deptF}${subDeptF !== 'الكل' ? ' — ' + subDeptF : ''}`, list: emps });
        }

        const buildHdr = (grpLabel, count) => `
            <div class="doc-hdr">
                <div>
                    <h1>${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}</h1>
                    <div class="sub">كشف حركات الدوام الشهري (${ym}) | ${grpLabel}${excOnly ? ' (الاستثناءات فقط)' : ''}</div>
                </div>
                <div style="text-align:left;font-size:9.5px;font-weight:800;">
                    <div>إعداد: ${pCfg.ownerName || 'علاء الدين العبود'} — ${pCfg.ownerPhone || '0997811005'}</div>
                    <div>عدد الموظفين: ${count} | تاريخ الطباعة: ${getBasmaLocalDateIso()}</div>
                </div>
            </div>
        `;
        const ftrHtml = `
            <div class="doc-ftr">
                <span>اعتماد مدير الموارد البشرية (HR): ${pCfg.ownerName || 'علاء الدين العبود'} (${pCfg.ownerPhone || '0997811005'})</span>
                <span>معتمد عبر ${pCfg.platformName || 'منصة بصمة'}</span>
                <span>توقيع الإدارة العامة: ............................</span>
            </div>
        `;

        if (selectedEconPrintMode === "matrix_hours" || selectedEconPrintMode === "matrix_inout") {
            const isInOut = (selectedEconPrintMode === "matrix_inout");
            const dayHeaders = Array.from({ length: daysCount }, (_, i) => `<th style="width:2.3%;">${i + 1}</th>`).join("");

            const sectionsHtml = groups.map(grp => {
                const rowsHtml = grp.list.map((e, idx) => {
                    const rec = e.monthlyAttendance?.[ym] || { days: {}, totalHours: e.workHours || 0, daysPresent: 0, missingOutDays: 0 };
                    const cells = [];
                    for (let d = 1; d <= daysCount; d++) {
                        const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                        const dr = rec.days?.[ds];
                        if (!dr) cells.push(`<td class="cell-abs">-</td>`);
                        else if (isInOut) cells.push(`<td class="${dr.missingOut ? 'cell-miss' : ''}"><span class="io-in">${dr.in}</span><span class="io-out">${dr.out}</span></td>`);
                        else cells.push(`<td class="${dr.missingOut ? 'cell-miss' : ''}">${dr.missingOut ? dr.hours + '!' : dr.hours}</td>`);
                    }
                    return `
                        <tr>
                            <td>${idx + 1}</td>
                            <td class="rep-id-red" style="font-size:11px !important;">${e.id}</td>
                            <td class="td-name"><span class="rep-name-green" style="font-size:11px !important;">${e.name}</span><span class="sub-dept-tiny">${e.mainDept} — ${e.subDept || ''}</span></td>
                            ${cells.join("")}
                            <td class="cell-tot">${rec.daysPresent || 0}</td>
                            <td class="cell-tot">${rec.totalHours || 0}</td>
                        </tr>
                    `;
                }).join("");
                return `
                    <div class="dept-section-page">
                        ${buildHdr(grp.label, grp.list.length)}
                        <table class="matrix">
                            <thead>
                                <tr>
                                    <th style="width:2.2%;">م</th>
                                    <th style="width:3.8%;">ID</th>
                                    <th style="width:14%;">الاسم / القسم الفرعي</th>
                                    ${dayHeaders}
                                    <th style="width:3.5%;">أيام</th>
                                    <th style="width:4.5%;">ساعات</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`مصفوفة_الدوام_${ym}`, "landscape", sectionsHtml);
        } else {
            const pages = [];
            groups.forEach(grp => {
                for (let i = 0; i < grp.list.length; i += 4) {
                    const chunk = grp.list.slice(i, i + 4);
                    const cardsHtml = chunk.map(e => {
                        const rec = e.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
                        const half = Math.ceil(daysCount / 2);
                        const buildHalfTbl = (startD, endD) => {
                            let r = "";
                            for (let d = startD; d <= endD; d++) {
                                const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                                const dr = rec.days?.[ds];
                                r += `<tr class="${dr?.missingOut ? 'cell-miss' : ''}"><td>${d}</td><td>${dr ? dr.in : '-'}</td><td>${dr ? dr.out : '-'}</td><td>${dr ? dr.hours : '-'}</td></tr>`;
                            }
                            return `<table class="quad-tbl"><thead><tr><th>ي</th><th>دخول</th><th>خروج</th><th>س</th></tr></thead><tbody>${r}</tbody></table>`;
                        };
                        return `
                            <div class="quad-card">
                                <div>
                                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #0369a1;padding-bottom:3px;margin-bottom:4px;">
                                        <span><b class="rep-name-green" style="font-size:12px !important;">${e.name}</b> <b class="rep-id-red" style="font-size:12px !important;">(#${e.id})</b></span>
                                        <span style="font-size:8px;font-weight:800;color:#0369a1;">${e.mainDept} / ${e.subDept || ''} | ${ym}</span>
                                    </div>
                                    <div class="quad-grid-2">
                                        ${buildHalfTbl(1, half)}
                                        ${buildHalfTbl(half + 1, daysCount)}
                                    </div>
                                </div>
                                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #94a3b8;padding-top:3px;margin-top:4px;font-size:8.5px;font-weight:900;">
                                    <span>الحضور: ${rec.daysPresent || 0} يوم | الساعات: ${rec.totalHours || 0} س</span>
                                    <span>توقيع الموظف: ..............</span>
                                </div>
                            </div>
                        `;
                    }).join("");
                    pages.push(`<div class="quad-page">${cardsHtml}</div>`);
                }
            });
            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`بطاقات_دوام_رباعية_${ym}`, "portrait", pages.join(""));
        }
    };

    // ==================== 27. فرز قسم رئيسي + فرعي تلقائياً قبل أي طباعة (الرواتب والتقارير الرسمية) ====================
    function injectDeptSortPrintHelpers() {
        const payPrintBtn = document.querySelector('#view-payroll button[onclick="window.print()"]');
        if (payPrintBtn && !document.getElementById("btnPaySortDeptPrint")) {
            payPrintBtn.insertAdjacentHTML("beforebegin", `
                <button type="button" id="btnPaySortDeptPrint" onclick="sortByDeptMainSubAndPrint()" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs" title="فرز الجدول حسب القسم الرئيسي ثم الفرعي ثم طباعته فوراً">
                    <span>🏢 فرز (رئيسي + فرعي) وطباعة</span>
                </button>
            `);
        }
        const repPrintBtn = document.querySelector('#view-reports button[onclick="window.print()"]');
        if (repPrintBtn && !document.getElementById("btnRepSortDeptPrint")) {
            repPrintBtn.insertAdjacentHTML("beforebegin", `
                <button type="button" id="btnRepSortDeptPrint" onclick="sortByDeptMainSubAndPrint()" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs" title="فرز التقرير حسب القسم الرئيسي ثم الفرعي ثم طباعته فوراً">
                    <span>🏢 فرز (رئيسي + فرعي) وطباعة</span>
                </button>
            `);
        }
    }

    window.sortByDeptMainSubAndPrint = function() {
        applyGlobalTableSort("mainDept", false);
        setTimeout(() => window.print(), 180);
    };

    // ربط أزرار الفرز للطباعة بدورة العرض
    const _v10InjectBtns = injectZkAndPrintButtons;
    injectZkAndPrintButtons = function() {
        _v10InjectBtns();
        injectDeptSortPrintHelpers();
    };

    window.printSingleEmployeeAttendanceSheet = function(empId, ym) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const rec = emp.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);
        const pCfg = appData.platformConfig || {};

        let rows = "";
        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const wd = ARABIC_WEEKDAYS[new Date(yr, mo - 1, d).getDay()];
            const dr = rec.days?.[ds];
            rows += `<tr class="${dr?.missingOut ? 'cell-miss' : ''}"><td>${ds}</td><td>${wd}</td><td>${dr ? dr.in : '—'}</td><td>${dr ? dr.out : '—'}</td><td>${dr ? dr.hours + ' س' : '0'}</td><td>${dr ? (dr.missingOut ? 'بصمة ناقصة' : 'حضور') : 'عطلة/غياب'}</td></tr>`;
        }
        const bodyHtml = `
            <div class="doc-hdr">
                <div><h1>${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}</h1><div class="sub">كشف الدوام الشهري الفردي (${ym}) — <span class="rep-name-green-lg">${emp.name}</span> <span class="rep-id-red-lg">(ID: #${emp.id})</span> — قسم ${emp.mainDept}</div></div>
                <div style="text-align:left;font-size:10px;font-weight:800;"><div>أيام الحضور: ${rec.daysPresent || 0} | الساعات: ${rec.totalHours || 0} س</div><div>البصمات الناقصة: ${rec.missingOutDays || 0}</div></div>
            </div>
            <table class="matrix"><thead><tr><th>التاريخ</th><th>اليوم</th><th>وقت الدخول</th><th>وقت الانصراف</th><th>ساعات اليوم</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
            <div class="doc-ftr"><span>إعداد: ${pCfg.ownerName || 'علاء الدين العبود'} (${pCfg.ownerPhone || '0997811005'})</span><span>توقيع الموظف: ........................</span></div>
        `;
        openCleanPrintDocument(`كشف_دوام_${emp.name}_${ym}`, "portrait", bodyHtml);
    };

    // حقن زر «🕒 الحركات» بجانب كل موظف في مسير الرواتب والسجل الشامل وبوابة القسم
    function injectAttendanceButtonsIntoTables() {
        // 1. مسير الرواتب
        const payBody = document.getElementById("payrollTableBody");
        if (payBody) {
            payBody.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const actBox = tr.querySelector("td:last-child > div");
                if (!idCell || !actBox || actBox.querySelector(".btn-basma-att")) return;
                const empId = idCell.textContent.trim();
                actBox.insertAdjacentHTML("afterbegin", `<button type="button" onclick="openEmployeeAttendanceModal('${empId}')" class="btn-basma-att" title="عرض حركات الدخول والانصراف الشهرية"><span>🕒 الحركات</span></button>`);
            });
        }
        // 2. السجل الشامل ولوحة القيادة
        ["dashboardQuickTable", "masterTableBody"].forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb) return;
            tb.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const actBox = tr.querySelector("td:last-child > div");
                if (!idCell || !actBox || actBox.querySelector(".btn-basma-att")) return;
                const empId = idCell.textContent.trim();
                actBox.insertAdjacentHTML("afterbegin", `<button type="button" onclick="openEmployeeAttendanceModal('${empId}')" class="btn-basma-att" title="كشف حركات الدوام الشهري"><span>🕒 الحركات</span></button>`);
            });
        });
        // 3. بوابة رئيس القسم
        if (sessionRole === "dept_head") {
            const dhList = document.getElementById("dhEmployeesClickableList");
            if (dhList) {
                dhList.querySelectorAll(".dept-emp-row").forEach(row => {
                    const actBox = row.lastElementChild;
                    const idBadge = row.querySelector(".num-mono");
                    if (!actBox || !idBadge || actBox.querySelector(".btn-basma-att")) return;
                    const empId = idBadge.textContent.replace("#", "").trim();
                    actBox.insertAdjacentHTML("beforeend", `<button type="button" onclick="openEmployeeAttendanceModal('${empId}')" class="btn-basma-att"><span>🕒 الحركات</span></button>`);
                });
            }
        }
    }

    // ربط حزمة v10 بدورة العرض
    const v7RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV10AttendanceFields();
        v7RenderAll();
        injectZkAndPrintButtons();
        injectAttendanceButtonsIntoTables();
    };
    const v9RenderDh = window.renderDhEmployeesNamesList;
    window.renderDhEmployeesNamesList = function() {
        v9RenderDh();
        injectAttendanceButtonsIntoTables();
    };
    injectZkAndPrintButtons();
    injectAttendanceButtonsIntoTables();


    // ==================== 28. حزمة الترقية v12: السحابة الكاملة (InfinityFree) + تقسيط السلف + الخصوصية + فئات النقد + كشف التوقيع + النسخ الاحتياطي + Ctrl+K ====================

    function ensureV12Fields() {
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (!Array.isArray(emp.loanPlans)) emp.loanPlans = [];
            });
        });
    }
    ensureV12Fields();

    // ---------- 28.1 رفع الصور مباشرة إلى سيرفر InfinityFree (uploads/) ودعم عرضها من أي جهاز ----------
    async function uploadImageToInfinityFreeServer(empId, type, dataUrl) {
        if (!dataUrl || !dataUrl.startsWith("data:image")) return dataUrl || "";
        const endpoint = getActiveCloudEndpoint();
        if (!endpoint || endpoint.includes("script.google.com")) return dataUrl;
        try {
            const sep = endpoint.includes("?") ? "&" : "?";
            const res = await fetch(`${endpoint}${sep}action=upload_image`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    compId: curComp().id,
                    empId: String(empId || "temp"),
                    type: type,
                    dataUrl: dataUrl
                })
            });
            if (res.ok) {
                const json = await res.json();
                if (json && json.ok && json.url) return json.url;
            }
        } catch (err) {}
        return dataUrl;
    }

    // تحديث دالة جلب صور الموظف لتدعم روابط السيرفر (uploads/...)
    const _v11ResolveEmpMedia = resolveEmpMedia;
    resolveEmpMedia = async function(emp, type) {
        const prop = type === "personal" ? "personalImg" : (type === "front" ? "idFrontImg" : "idBackImg");
        const val = emp?.[prop] || "";
        if (val && (val.startsWith("uploads/") || val.startsWith("http://") || val.startsWith("https://"))) {
            return val;
        }
        return await _v11ResolveEmpMedia(emp, type);
    };

    // رفع الصور للسيرفر تلقائياً عند حفظ الموظف حتى تظهر على كل الأجهزة
    const _v11SaveNewEmp = window.saveNewEmployee;
    window.saveNewEmployee = async function() {
        const empId = document.getElementById("f_id")?.value.trim();
        if (empId) {
            if (tempPersonalData && tempPersonalData.startsWith("data:image")) {
                tempPersonalData = await uploadImageToInfinityFreeServer(empId, "personal", tempPersonalData);
            }
            if (tempIdFrontData && tempIdFrontData.startsWith("data:image")) {
                tempIdFrontData = await uploadImageToInfinityFreeServer(empId, "front", tempIdFrontData);
            }
            if (tempIdBackData && tempIdBackData.startsWith("data:image")) {
                tempIdBackData = await uploadImageToInfinityFreeServer(empId, "back", tempIdBackData);
            }
        }
        return await _v11SaveNewEmp();
    };

    // ---------- 28.2 نظام تقسيط السلف الكبيرة تلقائياً (Loan Installments) ----------
    window.getEmpActiveLoanSummary = function(emp) {
        ensureV12Fields();
        let monthlyInstallment = 0;
        let totalRemaining = 0;
        let activeCount = 0;
        (emp.loanPlans || []).forEach(ln => {
            const rem = Math.max(0, Number(ln.remainingAmount) || 0);
            if (rem > 0) {
                activeCount++;
                totalRemaining += rem;
                const inst = Math.min(rem, Number(ln.monthlyInstallment) || 0);
                monthlyInstallment += inst;
            }
        });
        return { monthlyInstallment: Math.round(monthlyInstallment), totalRemaining: Math.round(totalRemaining), activeCount };
    };

    // دمج قسط السلفة الشهري تلقائياً داخل محرك حساب الرواتب
    const _v11CalcPayroll = window.calculateEmployeePayroll;
    window.calculateEmployeePayroll = function(emp) {
        const p = _v11CalcPayroll(emp);
        const loanInfo = getEmpActiveLoanSummary(emp);
        p.loanInstallment = loanInfo.monthlyInstallment;
        p.loanRemaining = loanInfo.totalRemaining;
        p.loanActiveCount = loanInfo.activeCount;
        if (p.loanInstallment > 0) {
            p.manualDed = (Number(p.manualDed) || 0) + p.loanInstallment;
            p.netSalary = Math.max(0, Math.round(p.base + p.overtimePay - p.shortageDed + p.bonus - p.manualDed));
        }
        return p;
    };

    // خصم القسط الشهري تلقائياً من رصيد السلفة عند إغلاق الشهر
    const _v11ExecCloseMonth = window.executeCloseAndArchiveMonth;
    window.executeCloseAndArchiveMonth = async function() {
        const prepNext = document.getElementById("chkPrepareNextMonth")?.checked;
        if (prepNext) {
            (curComp().employees || []).forEach(emp => {
                (emp.loanPlans || []).forEach(ln => {
                    if ((Number(ln.remainingAmount) || 0) > 0) {
                        const paidNow = Math.min(Number(ln.remainingAmount), Number(ln.monthlyInstallment) || 0);
                        ln.remainingAmount = Math.max(0, Math.round(Number(ln.remainingAmount) - paidNow));
                        ln.paidMonths = (Number(ln.paidMonths) || 0) + 1;
                    }
                });
            });
        }
        return await _v11ExecCloseMonth();
    };

    window.openLoanInstallmentModal = function(empId) {
        ensureV12Fields();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const info = getEmpActiveLoanSummary(emp);

        document.getElementById("basmaLoanModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaLoanModal" class="fixed inset-0 z-[135] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-lg w-full p-6 text-right space-y-4 border-2 border-amber-500 max-h-[92vh] overflow-y-auto">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">📅 تقسيط السلف الكبيرة — ${emp.name} (#${emp.id})</h3>
                            <p class="text-xs font-bold opacity-80">يُقتطع القسط الشهري تلقائياً في مسير الرواتب ويُحدّث الرصيد عند إغلاق الشهر</p>
                        </div>
                        <button type="button" onclick="document.getElementById('basmaLoanModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5 text-center text-xs">
                        <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <span class="block opacity-75">القسط الشهري الحالي</span>
                            <b class="num-mono text-base font-black text-rose-600">-${info.monthlyInstallment.toLocaleString()} ل.س</b>
                        </div>
                        <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <span class="block opacity-75">إجمالي الرصيد المتبقي</span>
                            <b class="num-mono text-base font-black text-amber-700">${info.totalRemaining.toLocaleString()} ل.س</b>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border space-y-2.5 text-xs" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div class="font-black">➕ إضافة سلفة مقسّطة جديدة:</div>
                        <div class="grid grid-cols-2 gap-2.5">
                            <div>
                                <label class="block font-bold mb-1">إجمالي مبلغ السلفة (ل.س) *:</label>
                                <input type="number" id="ln_totalAmt" step="10000" min="1000" placeholder="مثال: 1000000" oninput="previewLoanInstallmentCalc()" class="w-full lux-input num-mono text-center font-black">
                            </div>
                            <div>
                                <label class="block font-bold mb-1">عدد أشهر التقسيط *:</label>
                                <input type="number" id="ln_months" min="1" max="36" value="4" oninput="previewLoanInstallmentCalc()" class="w-full lux-input num-mono text-center font-black">
                            </div>
                        </div>
                        <div id="ln_calcPreview" class="text-center font-black text-sky-700">القسط الشهري التلقائي: 0 ل.س</div>
                        <div>
                            <label class="block font-bold mb-1">📝 ملاحظة (اختياري):</label>
                            <input type="text" id="ln_note" placeholder="مثال: سلفة علاج / سلفة إيجار..." class="w-full lux-input">
                        </div>
                        <button type="button" onclick="saveNewLoanInstallment('${escAttrJs(emp.id)}')" class="w-full btn-basma-advance !py-2"><span>💾 اعتماد خطة التقسيط</span></button>
                    </div>

                    ${(emp.loanPlans || []).length ? `
                    <div class="space-y-2 text-xs">
                        <div class="font-black">📋 السلف المقسّطة المسجلة:</div>
                        ${emp.loanPlans.map(ln => `
                            <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background: var(--card-bg); border-color: var(--border-col);">
                                <div>
                                    <div class="font-black">الإجمالي: <span class="num-mono">${(Number(ln.totalAmount)||0).toLocaleString()}</span> | القسط: <span class="num-mono text-rose-600">${(Number(ln.monthlyInstallment)||0).toLocaleString()} ل.س/شهر</span></div>
                                    <div class="text-[11px] opacity-80">المتبقي: <b class="num-mono">${(Number(ln.remainingAmount)||0).toLocaleString()} ل.س</b> | المدفوع: ${ln.paidMonths || 0}/${ln.months} شهر${ln.note ? ' | ' + ln.note : ''}</div>
                                </div>
                                <button type="button" onclick="deleteLoanPlan('${escAttrJs(emp.id)}', '${escAttrJs(ln.id)}')" class="btn-lux btn-crimson-lux !py-0.5 !px-2.5 !text-[10.5px]"><span>حذف</span></button>
                            </div>
                        `).join("")}
                    </div>` : ''}
                </div>
            </div>
        `);
    };

    window.previewLoanInstallmentCalc = function() {
        const amt = Number(document.getElementById("ln_totalAmt")?.value) || 0;
        const m = Math.max(1, Number(document.getElementById("ln_months")?.value) || 1);
        const el = document.getElementById("ln_calcPreview");
        if (el) el.innerText = `القسط الشهري التلقائي: ${Math.round(amt / m).toLocaleString()} ل.س لمدة ${m} أشهر`;
    };

    window.saveNewLoanInstallment = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const amt = Number(document.getElementById("ln_totalAmt")?.value) || 0;
        const months = Math.max(1, Number(document.getElementById("ln_months")?.value) || 1);
        const note = document.getElementById("ln_note")?.value.trim() || "";
        if (amt <= 0) { alert("يرجى إدخال مبلغ السلفة أولاً!"); return; }
        const monthlyInstallment = Math.round(amt / months);

        if (!Array.isArray(emp.loanPlans)) emp.loanPlans = [];
        emp.loanPlans.unshift({
            id: "ln_" + Date.now(),
            createdAt: getBasmaLocalDateIso(),
            totalAmount: amt,
            remainingAmount: amt,
            months,
            paidMonths: 0,
            monthlyInstallment,
            note
        });
        recordAuditLog("سلف ومالية", "إضافة سلفة مقسّطة", emp.name, emp.id, `المبلغ: ${amt.toLocaleString()} على ${months} أشهر (${monthlyInstallment.toLocaleString()}/شهر)`);
        await persistData();
        openLoanInstallmentModal(emp.id);
        showToast(`📅 تم اعتماد تقسيط سلفة (${amt.toLocaleString()} ل.س) للموظف (${emp.name})`);
    };

    window.deleteLoanPlan = async function(empId, loanId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !confirm("هل تريد حذف خطة التقسيط هذه؟")) return;
        emp.loanPlans = (emp.loanPlans || []).filter(l => l.id !== loanId);
        await persistData();
        openLoanInstallmentModal(emp.id);
    };

    // ---------- 28.3 وضع الخصوصية السريع (👁️ إخفاء الأرقام) ----------
    window.toggleBasmaPrivacyMode = function() {
        document.body.classList.toggle("basma-privacy-blur");
        const isHidden = document.body.classList.contains("basma-privacy-blur");
        const btn = document.getElementById("btnPrivacyToggle");
        if (btn) btn.innerHTML = isHidden ? `<span>👁️ إظهار الأرقام</span>` : `<span>🙈 إخفاء الأرقام</span>`;
        showToast(isHidden ? "🙈 تم تفعيل وضع الخصوصية وإخفاء الأرقام المالية" : "👁️ تم إظهار الأرقام المالية");
    };

    // ---------- 28.4 حاسبة فئات النقد (Cash Denominations) ----------
    window.openCashDenominationsModal = function() {
        const list = getFilteredPayrollEmployees();
        const denoms = [5000, 2000, 1000, 500];
        const totals = { 5000: 0, 2000: 0, 1000: 0, 500: 0 };
        let sumNet = 0, remainder = 0;

        list.forEach(e => {
            let net = calculateEmployeePayroll(e).netSalary;
            sumNet += net;
            denoms.forEach(d => {
                const cnt = Math.floor(net / d);
                totals[d] += cnt;
                net -= cnt * d;
            });
            remainder += net;
        });

        document.getElementById("cashDenomModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="cashDenomModal" class="fixed inset-0 z-[136] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-lg w-full p-6 text-right space-y-4 border-2 border-emerald-500">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">💵 حاسبة فئات النقد لصندوق الرواتب</h3>
                            <p class="text-xs font-bold opacity-80">توزيع الأوراق النقدية المطلوبة لتسليم (${list.length}) موظف بدون أزمة فكّة</p>
                        </div>
                        <button type="button" onclick="document.getElementById('cashDenomModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div class="p-3 rounded-xl border-2 border-amber-400 bg-amber-500/15 text-center">
                        <span class="block text-xs font-bold">إجمالي صافي الرواتب المفلترة</span>
                        <b class="num-mono text-xl font-black">${sumNet.toLocaleString()} ل.س</b>
                    </div>
                    <table class="w-full text-xs text-center border-collapse">
                        <thead><tr class="soft-table-head"><th class="p-2">الفئة النقدية</th><th class="p-2">عدد الأوراق المطلوبة</th><th class="p-2">القيمة الإجمالية</th></tr></thead>
                        <tbody>
                            ${denoms.map(d => `
                                <tr>
                                    <td class="p-2 num-mono font-black">${d.toLocaleString()} ل.س</td>
                                    <td class="p-2 num-mono font-black text-emerald-700 text-sm">${totals[d].toLocaleString()} ورقة</td>
                                    <td class="p-2 num-mono font-bold">${(totals[d] * d).toLocaleString()} ل.س</td>
                                </tr>
                            `).join("")}
                            ${remainder > 0 ? `<tr><td class="p-2 font-bold">فكّة أقل من 500</td><td class="p-2">—</td><td class="p-2 num-mono font-bold">${remainder.toLocaleString()} ل.س</td></tr>` : ''}
                        </tbody>
                    </table>
                </div>
            </div>
        `);
    };

    // ---------- 28.5 كشف استلام الرواتب للتوقيع (مفروز رئيسي + فرعي، كل قسم بورقة) ----------
    window.printSalarySigningSheet = function() {
        const ym = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const list = sortEmpsForPrint(getFilteredPayrollEmployees(), "dept_sub_name");
        if (!list.length) { alert("⚠️ لا يوجد موظفون في مسير الرواتب الحالي!"); return; }
        const pCfg = appData.platformConfig || {};

        const byDept = {};
        list.forEach(e => {
            const d = e.mainDept || "غير مصنف";
            if (!byDept[d]) byDept[d] = [];
            byDept[d].push(e);
        });

        const sections = Object.keys(byDept).sort((a, b) => a.localeCompare(b, "ar")).map(dept => {
            let deptSum = 0;
            const rows = byDept[dept].map((e, idx) => {
                const p = calculateEmployeePayroll(e);
                deptSum += p.netSalary;
                return `
                    <tr>
                        <td>${idx + 1}</td>
                        <td class="rep-id-red">${e.id}</td>
                        <td class="td-name"><span class="rep-name-green">${e.name}</span><span class="sub-dept-tiny">${e.subDept || ''}</span></td>
                        <td class="cell-tot">${p.netSalary.toLocaleString()} ل.س</td>
                        <td style="height:26px;"></td>
                    </tr>
                `;
            }).join("");

            return `
                <div class="dept-section-page">
                    <div class="doc-hdr">
                        <div>
                            <h1>${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}</h1>
                            <div class="sub">كشف استلام الرواتب النقدية والتوقيع (${ym}) — قسم: ${dept}</div>
                        </div>
                        <div style="text-align:left;font-size:10px;font-weight:800;">
                            <div>عدد الموظفين: ${byDept[dept].length}</div>
                            <div>إجمالي القسم: ${deptSum.toLocaleString()} ل.س</div>
                        </div>
                    </div>
                    <table class="matrix">
                        <thead>
                            <tr>
                                <th style="width:6%;">م</th>
                                <th style="width:10%;">ID</th>
                                <th style="width:34%;">اسم الموظف / القسم الفرعي</th>
                                <th style="width:20%;">صافي الراتب المستحق</th>
                                <th style="width:30%;">توقيع الموظف بالاستلام</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                    <div class="doc-ftr">
                        <span>أمين الصندوق / المحاسب: ............................</span>
                        <span>مدير HR: ${pCfg.ownerName || 'علاء الدين العبود'}</span>
                        <span>اعتماد الإدارة: ............................</span>
                    </div>
                </div>
            `;
        }).join("");

        openCleanPrintDocument(`كشف_استلام_الرواتب_${ym}`, "portrait", sections);
    };

    // ---------- 28.6 النسخ الاحتياطي والاستعادة بضغطة زر (JSON Backup) ----------
    window.downloadJsonBackupFile = function() {
        const blob = new Blob([JSON.stringify(appData, null, 2)], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `نسخة_احتياطية_منصة_بصمة_${getBasmaLocalDateIso()}.json`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("💾 تم تنزيل النسخة الاحتياطية الكاملة (JSON) بنجاح");
    };

    window.restoreJsonBackupFile = function(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const parsed = JSON.parse(e.target.result);
                if (!parsed || !parsed.companies) { alert("❌ ملف النسخة الاحتياطية غير صالح!"); return; }
                if (!confirm("⚠️ هل أنت متأكد من استعادة هذه النسخة الاحتياطية ومزامنتها على السيرفر؟")) return;
                appData = parsed;
                ensureDataIntegrity();
                ensureV7CompanyFields();
                ensureV10AttendanceFields();
                ensureV12Fields();
                await persistData();
                showToast("✅ تمت استعادة النسخة الاحتياطية ومزامنتها بنجاح!");
            } catch (err) {
                alert("❌ تعذر قراءة ملف JSON!");
            }
            event.target.value = "";
        };
        reader.readAsText(file);
    };

    // ---------- 28.7 شريط الأوامر والبحث السريع (Ctrl + K) ----------
    function ensureCommandPalette() {
        if (document.getElementById("basmaCmdPaletteModal")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaCmdPaletteModal" onclick="if(event.target===this) closeCommandPalette()">
                <div class="lux-card max-w-xl w-full mx-4 p-4 space-y-3 border-2 border-sky-500">
                    <div class="flex items-center gap-2">
                        <input type="text" id="basmaCmdInput" oninput="renderCommandPaletteResults()" placeholder="🔍 ابحث عن موظف، قسم، أو أمر سريع (رواتب، طباعة، تقسيط، خصوصية)..." class="flex-1 lux-input !h-10 !text-sm font-bold" onkeydown="if(event.key==='Escape') closeCommandPalette()">
                        <button type="button" onclick="closeCommandPalette()" class="btn-lux btn-dark-lux !py-1.5 !px-3">Esc</button>
                    </div>
                    <div id="basmaCmdResults" class="max-h-72 overflow-y-auto space-y-1 text-right"></div>
                </div>
            </div>
        `);
    }

    window.openCommandPalette = function() {
        if (!isLoggedIn || sessionRole === "dept_head") return;
        ensureCommandPalette();
        const modal = document.getElementById("basmaCmdPaletteModal");
        modal.classList.add("open");
        const inp = document.getElementById("basmaCmdInput");
        if (inp) { inp.value = ""; inp.focus(); }
        renderCommandPaletteResults();
    };
    window.closeCommandPalette = function() {
        document.getElementById("basmaCmdPaletteModal")?.classList.remove("open");
    };

    window.renderCommandPaletteResults = function() {
        const q = (document.getElementById("basmaCmdInput")?.value || "").trim().toLowerCase();
        const box = document.getElementById("basmaCmdResults");
        if (!box) return;

        const quickCmds = [
            { lbl: "💰 فتح مسير الرواتب والساعات", fn: "closeCommandPalette(); switchTab('payroll')" },
            { lbl: "➕ إضافة موظف جديد", fn: "closeCommandPalette(); switchTab('form'); clearEmployeeForm()" },
            { lbl: "🖨️ طباعة الحركات الاقتصادية", fn: "closeCommandPalette(); openEconomicalAttendancePrintModal()" },
            { lbl: "✍️ طباعة كشف استلام الرواتب للتوقيع", fn: "closeCommandPalette(); printSalarySigningSheet()" },
            { lbl: "💵 حاسبة فئات النقد لصندوق الرواتب", fn: "closeCommandPalette(); openCashDenominationsModal()" },
            { lbl: "🙈 تبديل وضع الخصوصية (إخفاء/إظهار الأرقام)", fn: "closeCommandPalette(); toggleBasmaPrivacyMode()" },
            { lbl: "🛡️ فتح سجل التدقيق الكامل", fn: "closeCommandPalette(); openAuditTrailModal()" },
            { lbl: "📚 فتح أرشيف الأشهر المغلقة", fn: "closeCommandPalette(); openMonthlyArchivesModal()" },
            { lbl: "💾 تنزيل نسخة احتياطية JSON", fn: "closeCommandPalette(); downloadJsonBackupFile()" }
        ].filter(c => !q || c.lbl.toLowerCase().includes(q));

        const empMatches = (curComp().employees || [])
            .filter(e => !q || `${e.id} ${e.name} ${e.mainDept} ${e.subDept} ${e.phone || ''}`.toLowerCase().includes(q))
            .slice(0, 8);

        let htmlOut = "";
        if (empMatches.length) {
            htmlOut += `<div class="text-[10.5px] font-black opacity-65 px-2 pt-1">👤 الموظفون:</div>`;
            htmlOut += empMatches.map(e => `
                <div class="cmd-item-row" onclick="closeCommandPalette(); loadEmployeeToForm('${escAttrJs(e.id)}')">
                    <span>#${e.id} — ${e.name} <span class="opacity-70 text-[11px]">(${e.mainDept})</span></span>
                    <div class="flex gap-1.5" onclick="event.stopPropagation()">
                        <button type="button" onclick="closeCommandPalette(); openEmployeeAttendanceModal('${escAttrJs(e.id)}')" class="btn-basma-att !py-0.5 !px-2 !text-[10px]">🕒 الحركات</button>
                        <button type="button" onclick="closeCommandPalette(); openLoanInstallmentModal('${escAttrJs(e.id)}')" class="btn-basma-advance !py-0.5 !px-2 !text-[10px]">📅 تقسيط</button>
                    </div>
                </div>
            `).join("");
        }
        if (quickCmds.length) {
            htmlOut += `<div class="text-[10.5px] font-black opacity-65 px-2 pt-2">⚡ أوامر سريعة:</div>`;
            htmlOut += quickCmds.map(c => `<div class="cmd-item-row" onclick="${c.fn}"><span>${c.lbl}</span><span class="opacity-50 text-[10px]">Enter ↵</span></div>`).join("");
        }
        box.innerHTML = htmlOut || `<div class="p-4 text-center text-xs opacity-70 font-bold">لا توجد نتائج مطابقة</div>`;
    };

    window.addEventListener("keydown", (ev) => {
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") {
            ev.preventDefault();
            openCommandPalette();
        }
    });

    // ---------- 28.8 حقن أزرار v12 في الواجهة والجدول ----------
    function injectV12Controls() {
        // 1. زر الخصوصية + البحث السريع + النسخ الاحتياطي في الهيدر
        const headerCtrls = document.getElementById("hrHeaderControls");
        if (headerCtrls && !document.getElementById("btnPrivacyToggle")) {
            headerCtrls.insertAdjacentHTML("beforeend", `
                <button type="button" id="btnPrivacyToggle" onclick="toggleBasmaPrivacyMode()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5" title="إخفاء أو إظهار الرواتب والأرقام المالية"><span>🙈 إخفاء الأرقام</span></button>
                <button type="button" onclick="openCommandPalette()" class="btn-lux btn-dark-lux !py-1.5 !px-3" title="البحث والأوامر السريعة (Ctrl+K)"><span>⌘ بحث سريع</span></button>
                <div id="btnJsonBackupQuick" class="inline-flex items-center gap-1">
                    <button type="button" onclick="downloadJsonBackupFile()" class="btn-lux btn-dark-lux !py-1.5 !px-3" title="تنزيل نسخة احتياطية JSON"><span>💾 نسخ JSON</span></button>
                    <label class="btn-lux btn-dark-lux !py-1.5 !px-3 cursor-pointer" title="استعادة نسخة احتياطية JSON">
                        <span>📂 استعادة</span>
                        <input type="file" accept=".json" class="hidden" onchange="restoreJsonBackupFile(event)">
                    </label>
                </div>
            `);
        }

        // 2. أزرار حاسبة فئات النقد + كشف التوقيع في مسير الرواتب
        const econBtn = document.getElementById("btnEconomicalPrintAtt");
        if (econBtn && !document.getElementById("btnCashDenomCalc")) {
            econBtn.insertAdjacentHTML("afterend", `
                <button type="button" id="btnCashDenomCalc" onclick="openCashDenominationsModal()" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs"><span>💵 فئات النقد</span></button>
                <button type="button" id="btnSigningSheetPrint" onclick="printSalarySigningSheet()" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>✍️ كشف توقيع الرواتب</span></button>
            `);
        }

        // 3. زر تقسيط السلف وشارة الرصيد المتبقي في جدول الرواتب
        const payBody = document.getElementById("payrollTableBody");
        if (payBody) {
            payBody.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const dedCell = tr.querySelector("td:nth-child(12)");
                const actBox = tr.querySelector("td:last-child > div");
                if (!idCell || !actBox) return;
                const emp = (curComp().employees || []).find(e => String(e.id).trim() === idCell.textContent.trim());
                if (!emp) return;

                if (!actBox.querySelector(".btn-loan-plan-v12")) {
                    actBox.insertAdjacentHTML("beforeend", `<button type="button" onclick="openLoanInstallmentModal('${escAttrJs(emp.id)}')" class="btn-loan-plan-v12 btn-basma-advance" title="إدارة وتقسيط السلف الكبيرة"><span>📅 تقسيط</span></button>`);
                }
                const info = getEmpActiveLoanSummary(emp);
                if (info.totalRemaining > 0 && dedCell && !dedCell.querySelector(".loan-pill-badge")) {
                    dedCell.insertAdjacentHTML("beforeend", `<div class="mt-0.5"><span onclick="openLoanInstallmentModal('${escAttrJs(emp.id)}')" class="loan-pill-badge">قسط: ${info.monthlyInstallment.toLocaleString()} | متبقي: ${info.totalRemaining.toLocaleString()}</span></div>`);
                }
            });
        }
    }

    // ربط حزمة v12 بدورة العرض
    const _v11RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV12Fields();
        _v11RenderAll();
        injectV12Controls();
    };
    injectV12Controls();


    // ==================== 29. حزمة الترقية v13: عزل الشركات (Multi-Client SaaS) + بوابة الاشتراكات والتخصيص التلقائي ====================
    let basmaClientStatusMeta = null;

    // توجيه المزامنة تلقائياً إلى مجلد الشركة المعزول (?c=slug)
    const _v12GetEndpoint = window.getActiveCloudEndpoint;
    window.getActiveCloudEndpoint = function() {
        if (BASMA_CLIENT_SLUG) {
            return `sync.php?c=${encodeURIComponent(BASMA_CLIENT_SLUG)}`;
        }
        return _v12GetEndpoint ? _v12GetEndpoint() : "sync.php";
    };

    function showSubscriptionBlockedOverlay(meta) {
        const phone = meta.supportPhone || "0997811005";
        let waDigits = String(phone).replace(/\D/g, "");
        if (waDigits.startsWith("09") && waDigits.length === 10) waDigits = "963" + waDigits.slice(1);
        const isNotFound = meta.reason === "not_found";
        const isSuspended = meta.reason === "suspended";
        const title = isNotFound
            ? "⚠️ رابط الشركة غير مسجّل"
            : (isSuspended ? "⏸️ تم تجميد حساب المنشأة مؤقتاً" : "⌛ انتهت فترة الاشتراك");
        const desc = isNotFound
            ? "يرجى التأكد من الرابط المرسل لك من إدارة منصة بصمة HR."
            : `بيانات منشأتك (${meta.clientName || ''}) محفوظة بالكامل وبأمان تام. لتجديد الاشتراك وتفعيل الرابط فوراً يرجى التواصل مع الدعم الفني.`;
        const waMsg = `مرحباً، أرغب بتجديد/تفعيل اشتراك (${meta.clientName || BASMA_CLIENT_SLUG}) في منصة بصمة HR.`;

        document.getElementById("basmaSubLockOverlay")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaSubLockOverlay" class="fixed inset-0 z-[99999] bg-slate-950/95 flex items-center justify-center p-4">
                <div class="lux-card max-w-md w-full p-7 text-center space-y-4 border-2 border-rose-500">
                    <div class="text-4xl">${isNotFound ? '🔍' : (isSuspended ? '⏸️' : '🔒')}</div>
                    <h2 class="text-xl font-black">${title}</h2>
                    <p class="text-xs font-bold opacity-90 leading-relaxed">${desc}</p>
                    ${meta.expiresAt ? `<div class="p-2.5 rounded-xl border text-xs font-black num-mono" style="background: var(--card-elevated); border-color: var(--border-col);">تاريخ الانتهاء: ${meta.expiresAt}</div>` : ''}
                    <a href="https://wa.me/${waDigits}?text=${encodeURIComponent(waMsg)}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-emerald-wa w-full !py-3 !text-sm">
                        <span>💬 تواصل للتجديد عبر واتساب (${phone})</span>
                    </a>
                </div>
            </div>
        `);
    }

    function showSubscriptionExpiryBanner(meta) {
        if (!meta || meta.blocked || meta.daysLeft === undefined || meta.daysLeft > 5) return;
        if (document.getElementById("basmaSubWarnBar")) return;
        const phone = meta.supportPhone || "0997811005";
        document.body.insertAdjacentHTML("afterbegin", `
            <div id="basmaSubWarnBar" class="no-print w-full px-4 py-2 text-center text-xs font-black bg-amber-500 text-slate-950 flex flex-wrap items-center justify-center gap-3 z-[60] relative">
                <span>⚠️ تنبيه: ينتهي اشتراك منشأتك (${meta.clientName || ''}) خلال <b>${Math.max(0, meta.daysLeft)}</b> أيام (${meta.expiresAt}).</span>
                <span>للتجديد بدون توقف تواصل معنا: <b class="num-mono" dir="ltr">${phone}</b></span>
            </div>
        `);
    }

    async function initClientTenantSession() {
        if (!BASMA_CLIENT_SLUG) return;
        try {
            const res = await fetch(`sync.php?action=check_status&c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&t=${Date.now()}`, { cache: "no-store" });
            if (!res.ok) return;
            const meta = await res.json();
            basmaClientStatusMeta = meta;

            if (meta.blocked) {
                showSubscriptionBlockedOverlay(meta);
                return;
            }

            showSubscriptionExpiryBanner(meta);

            // تطبيق الهوية المخصصة للشركة (White-Label) + عزل قائمة المنشآت
            if (meta.clientName) {
                const dbRes = await fetch(`sync.php?c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&t=${Date.now()}`, { cache: "no-store" });
                const dbJson = dbRes.ok ? await dbRes.json() : { empty: true };
                if (dbJson && dbJson.empty) {
                    // تهيئة أولى نظيفة للشركة الجديدة بدون بيانات تجريبية لشركات أخرى
                    const cleanCompId = BASMA_CLIENT_SLUG;
                    appData.activeCompanyId = cleanCompId;
                    appData.adminPass = meta.adminPass || "2026";
                    appData.platformConfig = {
                        ...(appData.platformConfig || {}),
                        platformName: meta.clientName,
                        platformSub: "منظومة إدارة الموارد البشرية والرواتب — مدعوم من منصة بصمة HR",
                        ownerName: meta.managerName || "مدير الموارد البشرية",
                        ownerRole: "مدير الموارد البشرية (HR)",
                        ownerPhone: meta.managerPhone || ""
                    };
                    appData.companies = {};
                    appData.companies[cleanCompId] = {
                        id: cleanCompId,
                        name: meta.clientName,
                        cloudUrl: `sync.php?c=${encodeURIComponent(BASMA_CLIENT_SLUG)}`,
                        autoSync: true,
                        deptPasswords: { "الإدارة": "admin2026", "التشغيل": "ops2026" },
                        deptPermissions: {},
                        hrAlerts: [],
                        auditLogs: [],
                        monthlyArchives: [],
                        departments: {
                            "الإدارة": ["مدير موارد بشرية", "محاسب", "إداري"],
                            "التشغيل": ["مشرف", "موظف"]
                        },
                        employees: []
                    };
                    ensureDataIntegrity();
                    ensureV7CompanyFields();
                    ensureV10AttendanceFields();
                    ensureV12Fields();
                    safeSaveAppDataToLocalStorage();
                } else if (meta.adminPass) {
                    appData.adminPass = meta.adminPass;
                }
            }

            // إخفاء محوّل المنشآت عن الزبون ليرى منشأته فقط
            const swBox = document.getElementById("companySwitcherBox") || document.getElementById("companySelector")?.parentElement;
            if (swBox) swBox.style.display = "none";
            if (typeof renderAllViews === "function") renderAllViews();
        } catch (err) {}
    }

    // تشغيل فحص الاشتراك عند فتح الرابط المخصص لشركة
    if (BASMA_CLIENT_SLUG) {
        initClientTenantSession();
    }


    
    // ==================== 30. حزمة الترقية v16: حماية البيانات المطلقة + العملات المتعددة + شهري/أسبوعي/نصف شهري + مطابقة ZK الدقيقة + الختم الأحمر الرسمي ====================

    const BASMA_CURRENCIES = ["ل.س قديم", "ل.س جديد", "$", "€", "₺"];
    const BASMA_PAY_CYCLES = {
        "شهري":      { hours: 208, days: 30, label: "شهري" },
        "نصف شهري": { hours: 104, days: 15, label: "نصف شهري" },
        "أسبوعي":   { hours: 48,  days: 7,  label: "أسبوعي" }
    };

    function ensureV16Fields() {
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (!emp.currency || !BASMA_CURRENCIES.includes(emp.currency)) emp.currency = "ل.س";
                if (!emp.payCycle || !BASMA_PAY_CYCLES[emp.payCycle]) emp.payCycle = "شهري";
            });
        });
    }
    ensureV16Fields();

    // ---------- 30.1 محرك المزامنة السحابية الآمن ضد فقدان البيانات (Anti-Loss Sync Engine) ----------
    let basmaCloudPushing = false;
    let basmaPendingPush = false;
    let basmaLastKnownServerTs = Number(appData.updatedAt) || 0;

    // تنظيف الصور الكبيرة (base64) ورفعها لمجلد uploads/ قبل حفظ JSON حتى لا يرفض السيرفر الملف أبداً
    async function offloadBase64ImagesBeforePush() {
        const ep = getActiveCloudEndpoint();
        if (!ep || ep.includes("script.google.com")) return;
        const comps = Object.values(appData.companies || {});
        for (const comp of comps) {
            for (const emp of (comp.employees || [])) {
                for (const [prop, type] of [["personalImg", "personal"], ["idFrontImg", "front"], ["idBackImg", "back"]]) {
                    const val = emp[prop];
                    if (val && typeof val === "string" && val.startsWith("data:image")) {
                        try {
                            const sep = ep.includes("?") ? "&" : "?";
                            const r = await fetch(`${ep}${sep}action=upload_image`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ compId: comp.id, empId: String(emp.id), type, dataUrl: val })
                            });
                            if (r.ok) {
                                const j = await r.json();
                                if (j && j.ok && j.url) {
                                    emp[prop] = j.url;
                                }
                            }
                        } catch (e) {}
                    }
                }
            }
        }
    }

    function buildLeanCloudPayload(forceSave = false) {
        const cloneCompanies = JSON.parse(JSON.stringify(appData.companies || {}));
        // ضمان عدم إرسال أي سلسلة base64 ضخمة داخل ملف JSON الرئيسي
        Object.values(cloneCompanies).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                ["personalImg", "idFrontImg", "idBackImg"].forEach(prop => {
                    if (emp[prop] && typeof emp[prop] === "string" && emp[prop].startsWith("data:image") && emp[prop].length > 8000) {
                        emp[prop] = "";
                    }
                });
            });
        });
        return {
            updatedAt: Number(appData.updatedAt) || 0,
            isDefaultSeed: Boolean(appData.isDefaultSeed),
            forceSave: Boolean(forceSave),
            theme: appData.theme,
            adminPass: appData.adminPass,
            fieldLabels: appData.fieldLabels,
            platformConfig: appData.platformConfig,
            customEmployeeFieldDefs: appData.customEmployeeFieldDefs,
            companies: cloneCompanies,
            companyId: curComp().id,
            employees: cloneCompanies[curComp().id]?.employees || [],
            hrAlerts: cloneCompanies[curComp().id]?.hrAlerts || [],
            deptPasswords: cloneCompanies[curComp().id]?.deptPasswords || {},
            deptPermissions: cloneCompanies[curComp().id]?.deptPermissions || {}
        };
    }

    function setCloudSyncBadgeState(text, isWarn = false) {
        const badge = document.getElementById("excelStatusBadge");
        if (!badge) return;
        badge.innerHTML = `<span class="basma-live-dot" style="background:${isWarn ? '#f59e0b' : '#10b981'};"></span><span>${text}</span>`;
    }

    window.pushToCloud = async function(silent = true, forceSave = false) {
        const url = getActiveCloudEndpoint();
        if (!url || curComp().autoSync === false) return true;
        basmaCloudPushing = true;
        basmaPendingPush = true;
        setCloudSyncBadgeState("⏳ جاري الحفظ بالسحابة...", true);
        try {
            await offloadBase64ImagesBeforePush();
            const isAppsScript = url.includes("script.google.com");
            const payload = buildLeanCloudPayload(forceSave);
            const res = await fetch(url, {
                method: "POST",
                mode: isAppsScript ? "no-cors" : "cors",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (isAppsScript) {
                basmaPendingPush = false;
                basmaLastKnownServerTs = payload.updatedAt;
                setCloudSyncBadgeState("☁️ محفوظ بالسحابة");
                if (!silent) showToast("☁️ تم حفظ ومزامنة البيانات بنجاح");
                return true;
            }

            if (res.ok) {
                const j = await res.json().catch(() => ({ ok: true }));
                if (j && j.stale && j.serverUpdatedAt) {
                    // السيرفر يحتوي نسخة أحدث من جهاز آخر -> ممنوع الكتابة فوقها عشوائياً! نسحب النسخة الأحدث لحماية البيانات
                    basmaPendingPush = false;
                    setCloudSyncBadgeState("⚠️ تحديث من السيرفر...", true);
                    showToast("⚠️ يوجد تعديل أحدث من جهاز آخر — تم جلب أحدث نسخة لحماية البيانات");
                    setTimeout(() => window.pullFromCloud(false, true), 200);
                    return false;
                } else if (j && j.ok !== false) {
                    basmaPendingPush = false;
                    basmaLastKnownServerTs = Number(j.updatedAt) || payload.updatedAt;
                    setCloudSyncBadgeState("☁️ محفوظ بالسحابة");
                    if (!silent) showToast("☁️ تم حفظ ومزامنة البيانات على السيرفر بنجاح");
                    return true;
                }
            }
            setCloudSyncBadgeState("⚠️ إعادة محاولة الحفظ...", true);
            if (!silent) showToast("⚠️ تعذر تأكيد الحفظ على السيرفر — سيتم إعادة المحاولة تلقائياً");
            return false;
        } catch (err) {
            setCloudSyncBadgeState("⚠️ حفظ محلي (بانتظار السيرفر)", true);
            if (!silent) showToast("⚠️ تعذر الاتصال بالسيرفر — بياناتك محفوظة محلياً وسيُعاد رفعها تلقائياً");
            return false;
        } finally {
            basmaCloudPushing = false;
        }
    };

    window.pullFromCloud = async function(showFeedback = false) {
        // ممنوع السحب إذا كان هناك حفظ جارٍ أو تعديلات محلية لم تُرفع بعد!
        if (basmaCloudPushing) return;
        if (basmaPendingPush && !showFeedback) {
            await window.pushToCloud(true);
            return;
        }
        const url = getActiveCloudEndpoint();
        if (!url) return;
        try {
            const sep = url.includes("?") ? "&" : "?";
            const res = await fetch(`${url}${sep}t=${Date.now()}`, { method: "GET", cache: "no-store" });
            if (!res.ok) return;
            const json = await res.json();
            if (!json || json.empty) {
                if ((curComp().employees || []).length > 0) await window.pushToCloud(true, true);
                return;
            }
            if (json.companies) {
                const remoteTs = Number(json.updatedAt) || 0;
                const localTs = Number(appData.updatedAt) || 0;
                // لا تستبدل المحلي إلا إذا كانت نسخة السيرفر أحدث فعلياً (أو ضغط المستخدم زر المزامنة يدوياً)
                if (remoteTs > localTs || (showFeedback && remoteTs >= localTs)) {
                    const prevUnread = (curComp().hrAlerts || []).filter(a => !a.read).length;
                    appData.companies = json.companies;
                    if (json.theme) appData.theme = json.theme;
                    if (json.adminPass) appData.adminPass = json.adminPass;
                    if (json.fieldLabels) appData.fieldLabels = json.fieldLabels;
                    if (json.platformConfig) appData.platformConfig = json.platformConfig;
                    if (json.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = json.customEmployeeFieldDefs;
                    appData.updatedAt = remoteTs;
                    basmaLastKnownServerTs = remoteTs;
                    ensureDataIntegrity();
                    ensureV7CompanyFields();
                    ensureV10AttendanceFields();
                    ensureV12Fields();
                    ensureV16Fields();
                    safeSaveAppDataToLocalStorage();

                    const newUnread = (curComp().hrAlerts || []).filter(a => !a.read).length;
                    if (isLoggedIn) {
                        const activeEl = document.activeElement;
                        const isTyping = activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT");
                        if (!isTyping || showFeedback) renderAllViews();
                        else renderAlertsUI();
                        if (sessionRole === "hr" && newUnread > prevUnread) {
                            playAlertAlarmSound();
                            const latest = curComp().hrAlerts[0];
                            if (latest) showToast(`🔔 تنبيه جديد: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                        }
                    }
                    setCloudSyncBadgeState("☁️ متزامن مع السيرفر");
                } else if (localTs > remoteTs) {
                    // نسختك المحلية أحدث من السيرفر -> ارفعها فوراً ولا تمسحها!
                    await window.pushToCloud(true, true);
                }
                if (showFeedback) showToast("☁️ تمت المزامنة الفورية بأمان");
            }
        } catch (err) {
            if (showFeedback) showToast("⚠️ تعذر الاتصال بالسيرفر حالياً");
        }
    };

    window.persistData = async function() {
        appData.updatedAt = Math.max(Date.now(), (Number(appData.updatedAt) || 0) + 10);
        basmaPendingPush = true;
        safeSaveAppDataToLocalStorage();
        if (syncChannel) syncChannel.postMessage({ type: "SYNC_UPDATE", updatedAt: appData.updatedAt });
        renderAllViews();
        const activeHandle = excelHandles[appData.activeCompanyId];
        if (activeHandle) syncStyledWorkbookToHandle(activeHandle).catch(() => {});
        await window.pushToCloud(true);
    };

    // مزامنة آمنة وفورية للأقسام كل 5 ثوانٍ (تعيد محاولة الرفع إن كان معلقاً، أو تسحب فقط إن كان السيرفر أحدث)
    /* unified sync loop handled in v23 */

    // ---------- 30.2 العملات المتعددة + خيارات الراتب (شهري / نصف شهري / أسبوعي) ----------
    window.calculateEmployeePayroll = function(emp) {
        ensureV16Fields();
        const base = Number(emp.salary) || 0;
        const calcMode = emp.calcMode === "أيام" ? "أيام" : "ساعات";
        const payCycle = BASMA_PAY_CYCLES[emp.payCycle] ? emp.payCycle : "شهري";
        const cycleDef = BASMA_PAY_CYCLES[payCycle];
        const standardUnits = calcMode === "أيام" ? cycleDef.days : cycleDef.hours;
        const unitLabel = calcMode === "أيام" ? "يوم" : "ساعة";
        const unitRate = standardUnits > 0 ? (base / standardUnits) : 0;
        const overtimeRate = unitRate * 1.5;
        const dailySalaryRate = cycleDef.days > 0 ? (base / cycleDef.days) : 0;
        const currency = BASMA_CURRENCIES.includes(emp.currency) ? emp.currency : "ل.س";

        const workedUnits = calcMode === "أيام"
            ? (emp.workDays !== undefined && emp.workDays !== "" ? Number(emp.workDays) : cycleDef.days)
            : (emp.workHours !== undefined && emp.workHours !== "" ? Number(emp.workHours) : cycleDef.hours);

        const bonus = Number(emp.bonus) || 0;
        const loanInfo = typeof getEmpActiveLoanSummary === "function"
            ? getEmpActiveLoanSummary(emp)
            : { monthlyInstallment: 0, totalRemaining: 0, activeCount: 0 };
        const manualDed = (Number(emp.deductions) || 0) + (loanInfo.monthlyInstallment || 0);

        const usedLeaveDays = Number(emp.justifiedLeaveDays) || 0;
        const remainingLeaveDays = Math.max(0, Number((ANNUAL_PAID_LEAVE_DAYS - usedLeaveDays).toFixed(2)));
        const excessLeaveDays = Math.max(0, Number((usedLeaveDays - ANNUAL_PAID_LEAVE_DAYS).toFixed(2)));
        const excessLeaveDed = Math.round(excessLeaveDays * dailySalaryRate);

        let overtimeUnits = 0, overtimePay = 0, shortageUnits = 0, shortageDed = 0;
        if (workedUnits > standardUnits) {
            overtimeUnits = Number((workedUnits - standardUnits).toFixed(2));
            overtimePay = Math.round(overtimeUnits * overtimeRate);
        } else if (workedUnits < standardUnits) {
            shortageUnits = Number((standardUnits - workedUnits).toFixed(2));
            shortageDed = Math.round(shortageUnits * unitRate);
        }

        const totalShortageAndLeaveDed = shortageDed + excessLeaveDed;
        const decimals = (currency === "$" || currency === "€") ? 2 : 0;
        const roundAmt = (v) => decimals ? Number(v.toFixed(2)) : Math.round(v);
        const netSalary = Math.max(0, roundAmt(base + overtimePay - totalShortageAndLeaveDed + bonus - manualDed));

        return {
            calcMode, payCycle, currency, unitLabel, standardUnits, base,
            unitRate: roundAmt(unitRate), hourlyRate: roundAmt(unitRate), overtimeRate: roundAmt(overtimeRate),
            workedUnits, workedHours: workedUnits, overtimeUnits, overtimeHours: overtimeUnits,
            overtimePay: roundAmt(overtimePay),
            shortageUnits, shortageHours: shortageUnits, shortageDed: roundAmt(totalShortageAndLeaveDed),
            usedLeaveDays, remainingLeaveDays, excessLeaveDays, excessLeaveDed: roundAmt(excessLeaveDed),
            bonus, manualDed: roundAmt(manualDed),
            loanInstallment: loanInfo.monthlyInstallment || 0,
            loanRemaining: loanInfo.totalRemaining || 0,
            loanActiveCount: loanInfo.activeCount || 0,
            netSalary
        };
    };

    window.changeEmpPayCycle = async function(empId, newCycle) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !BASMA_PAY_CYCLES[newCycle]) return;
        emp.payCycle = newCycle;
        const def = BASMA_PAY_CYCLES[newCycle];
        if (emp.calcMode === "أيام") emp.workDays = def.days;
        else emp.workHours = def.hours;
        await persistData();
        showToast(`📆 تم تغيير دورية راتب (${emp.name}) إلى (${newCycle})`);
    };

    window.changeEmpCurrency = async function(empId, newCurr) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !BASMA_CURRENCIES.includes(newCurr)) return;
        emp.currency = newCurr;
        await persistData();
        showToast(`💱 تم تغيير عملة راتب (${emp.name}) إلى (${newCurr})`);
    };

    function formatMultiCurrencyTotals(totalsObj, prefix = "") {
        const parts = BASMA_CURRENCIES
            .filter(c => Math.abs(Number(totalsObj[c]) || 0) > 0)
            .map(c => `${prefix}${(Number(totalsObj[c]) || 0).toLocaleString()} ${c}`);
        return parts.length ? parts.join("  |  ") : "0 ل.س";
    }

    // ترقية عرض مسير الرواتب ليدعم العملات + الدورية (شهري/نصف شهري/أسبوعي) + تجميد ID والاسم
    window.renderPayrollView = function() {
        ensureDataIntegrity();
        ensureV16Fields();
        const depts = Object.keys(curComp().departments);
        const deptSel = document.getElementById("pay_deptFilter");
        if (deptSel) {
            const curVal = deptSel.value || "الكل";
            deptSel.innerHTML = `<option value="الكل">كل الأقسام</option>` + depts.map(d => `<option value="${d}">${d}</option>`).join("");
            if (depts.includes(curVal) || curVal === "الكل") deptSel.value = curVal;
        }
        const subDeptSel = document.getElementById("pay_subDeptFilter");
        if (subDeptSel) {
            const curSubVal = subDeptSel.value || "الكل";
            populateSubDeptDropdown("pay_deptFilter", "pay_subDeptFilter", true);
            if (Array.from(subDeptSel.options).some(o => o.value === curSubVal)) subDeptSel.value = curSubVal;
        }
        document.getElementById("pay_orgHeader").innerText = curComp().name;
        document.getElementById("pay_periodLabel").innerText = document.getElementById("pay_month")?.value || "2026-11";
        document.getElementById("pay_issueDate").innerText = getBasmaLocalDateIso();

        const headRow = document.querySelector("#payrollPaper thead tr");
        if (headRow) {
            headRow.innerHTML = `
                <th class="p-2 border">م</th>
                <th class="p-2 border" onclick="triggerTableSort('id')">ID ⇅</th>
                <th class="p-2 border text-right" onclick="triggerTableSort('name')">الاسم ⇅</th>
                <th class="p-2 border" onclick="triggerTableSort('mainDept')">القسم ⇅</th>
                <th class="p-2 border">الدورية / النظام</th>
                <th class="p-2 border">العملة</th>
                <th class="p-2 border" onclick="triggerTableSort('salary')">الراتب الأساسي ⇅</th>
                <th class="p-2 border">الدوام الفعلي</th>
                <th class="p-2 border">الإضافي (×1.5)</th>
                <th class="p-2 border">🌴 إجازات مبررة<br><span class="text-[9.5px]">(15 يوم سنوياً)</span></th>
                <th class="p-2 border">حسم الغياب<br><span class="text-[9.5px]">وتجاوز الإجازة</span></th>
                <th class="p-2 border">المكافآت</th>
                <th class="p-2 border">السلف والخصم</th>
                <th class="p-2 border">صافي الراتب</th>
                <th class="p-2 border no-print">إجراءات سريعة</th>
            `;
        }

        const list = getFilteredPayrollEmployees();
        const sumBaseByC = {}, sumOtByC = {}, sumDedByC = {}, sumNetByC = {}, sumBonusByC = {}, sumManualDedByC = {};
        BASMA_CURRENCIES.forEach(c => { sumBaseByC[c] = 0; sumOtByC[c] = 0; sumDedByC[c] = 0; sumNetByC[c] = 0; sumBonusByC[c] = 0; sumManualDedByC[c] = 0; });

        document.getElementById("payrollTableBody").innerHTML = list.map((e, idx) => {
            const p = calculateEmployeePayroll(e);
            const age = calcAge(e.dob), st = getStatus(e.endDate);
            const workField = p.calcMode === "أيام" ? "workDays" : "workHours";
            const c = p.currency;
            sumBaseByC[c] += p.base;
            sumOtByC[c] += p.overtimePay;
            sumBonusByC[c] += p.bonus;
            sumDedByC[c] += p.shortageDed;
            sumManualDedByC[c] += p.manualDed;
            sumNetByC[c] += p.netSalary;

            return `
            <tr class="${getRowColorClass(age, st)}">
                <td class="p-1.5 border num-mono">${idx + 1}</td>
                <td class="p-1.5 border num-mono font-extrabold">${e.id}</td>
                <td class="p-1.5 border text-right font-extrabold">${e.name}</td>
                <td class="p-1.5 border font-bold">${e.mainDept}</td>
                <td class="p-1.5 border">
                    <div class="flex items-center justify-center gap-1">
                        <select onchange="changeEmpPayCycle('${e.id}', this.value)" class="pay-live-input text-[10.5px] !w-20" title="دورية الراتب">
                            <option value="شهري" ${p.payCycle === 'شهري' ? 'selected' : ''}>شهري</option>
                            <option value="نصف شهري" ${p.payCycle === 'نصف شهري' ? 'selected' : ''}>نصف شهري</option>
                            <option value="أسبوعي" ${p.payCycle === 'أسبوعي' ? 'selected' : ''}>أسبوعي</option>
                        </select>
                        <select onchange="changeEmpCalcMode('${e.id}', this.value)" class="pay-live-input text-[10.5px] !w-16" title="وحدة الحساب">
                            <option value="ساعات" ${p.calcMode === 'ساعات' ? 'selected' : ''}>${BASMA_PAY_CYCLES[p.payCycle].hours} س</option>
                            <option value="أيام" ${p.calcMode === 'أيام' ? 'selected' : ''}>${BASMA_PAY_CYCLES[p.payCycle].days} ي</option>
                        </select>
                    </div>
                </td>
                <td class="p-1.5 border">
                    <select onchange="changeEmpCurrency('${e.id}', this.value)" class="pay-live-input text-[11px] !w-14 font-black">
                        ${BASMA_CURRENCIES.map(cur => `<option value="${cur}" ${c === cur ? 'selected' : ''}>${cur}</option>`).join("")}
                    </select>
                </td>
                <td class="p-1.5 border num-mono font-bold basma-fin-sensitive">
                    <div class="inline-flex items-center justify-center gap-1">
                        <input type="number" step="any" min="0" value="${p.base}"
                            onchange="updatePayrollBaseSalaryV74('${e.id}', this.value)"
                            onkeydown="if(event.key==='Enter'){ this.blur(); }"
                            class="pay-live-input print-input-val v74-base-sal-input num-mono text-center"
                            title="عدّل الراتب الأساسي مباشرة ثم اضغط Enter">
                        <span class="text-[10px] font-extrabold opacity-75">${c}</span>
                    </div>
                </td>
                <td class="p-1.5 border">
                    <input type="number" step="0.5" min="0" value="${p.workedUnits}" onchange="updateEmpPayrollField('${e.id}', '${workField}', this.value)" class="pay-live-input w-16 num-mono">
                    <span class="text-[10px]">${p.unitLabel}</span>
                </td>
                <td class="p-1.5 border num-mono font-bold">+${p.overtimePay.toLocaleString()} ${c}<span class="block text-[9.5px]">(${p.overtimeUnits} ${p.unitLabel})</span></td>
                <td class="p-1.5 border num-mono">
                    <span class="font-extrabold">${p.usedLeaveDays} / 15 يوم</span>
                    ${p.excessLeaveDays > 0 ? `<span class="block text-[10px] text-rose-600 font-black">زائد: ${p.excessLeaveDays}ي (-${p.excessLeaveDed.toLocaleString()} ${c})</span>` : `<span class="block text-[9.5px] text-emerald-700">مأجورة</span>`}
                </td>
                <td class="p-1.5 border num-mono font-bold">-${p.shortageDed.toLocaleString()} ${c}</td>
                <td class="p-1.5 border num-mono font-bold">+${p.bonus.toLocaleString()} ${c}</td>
                <td class="p-1.5 border num-mono font-bold">-${p.manualDed.toLocaleString()} ${c}</td>
                <td class="p-1.5 border num-mono font-black text-sm" style="background: rgba(251, 191, 36, 0.25);">${p.netSalary.toLocaleString()} ${c}</td>
                <td class="p-1.5 border no-print">
                    <div class="inline-flex items-center justify-center gap-1 flex-nowrap">
                        <button onclick="openQuickFinanceModal('${escAttrJs(e.id)}')" class="btn-basma-advance"><span>💰 سلفة</span></button>
                        <button onclick="openJustifiedLeaveModal('${escAttrJs(e.id)}')" class="btn-basma-leave"><span>🌴 إجازة</span></button>
                        ${buildWhatsAppBadgeHTML(e)}
                        <button onclick="sharePayrollReportToWhatsApp('${escAttrJs(e.id)}')" class="btn-basma-holo-card" title="مشاركة كشف الراتب"><span>📲 مشاركة التقرير</span></button>
                    </div>
                </td>
            </tr>`;
        }).join("");

        const combinedOtBonus = {}, combinedAllDed = {};
        BASMA_CURRENCIES.forEach(c => {
            combinedOtBonus[c] = (sumOtByC[c] || 0) + (sumBonusByC[c] || 0);
            combinedAllDed[c] = (sumDedByC[c] || 0) + (sumManualDedByC[c] || 0);
        });

        document.getElementById("pay_kpiCount").innerText = list.length;
        document.getElementById("pay_kpiBase").innerText = formatMultiCurrencyTotals(sumBaseByC);
        document.getElementById("pay_kpiOvertime").innerText = formatMultiCurrencyTotals(combinedOtBonus, "+");
        document.getElementById("pay_kpiDeduct").innerText = formatMultiCurrencyTotals(combinedAllDed, "-");
        document.getElementById("pay_kpiNet").innerText = formatMultiCurrencyTotals(sumNetByC);

        const footRow = document.querySelector("#payrollPaper tfoot tr");
        if (footRow) {
            footRow.innerHTML = `
                <td colspan="6" class="p-2 border text-left font-black">المجموع الكلي لمسير الرواتب:</td>
                <td class="p-2 border num-mono font-black text-[11px]">${formatMultiCurrencyTotals(sumBaseByC)}</td>
                <td class="p-2 border">—</td>
                <td class="p-2 border num-mono font-black text-[11px]">${formatMultiCurrencyTotals(sumOtByC, "+")}</td>
                <td class="p-2 border">—</td>
                <td class="p-2 border num-mono font-black text-[11px]">${formatMultiCurrencyTotals(sumDedByC, "-")}</td>
                <td class="p-2 border num-mono font-black text-[11px]">${formatMultiCurrencyTotals(sumBonusByC, "+")}</td>
                <td class="p-2 border num-mono font-black text-[11px]">${formatMultiCurrencyTotals(sumManualDedByC, "-")}</td>
                <td class="p-2 border num-mono font-black text-xs text-amber-300">${formatMultiCurrencyTotals(sumNetByC)}</td>
                <td class="p-2 border no-print">—</td>
            `;
        }
    };

    // ---------- 30.3 مطابقة ZK فائقة الدقة (ID + الاسم والكنية بدون تكرار بغض النظر عن النقاط والفواصل) ----------
    function normalizeArabicNameStrict(raw) {
        if (!raw) return "";
        return String(raw)
            .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // تشكيل وتطويل
            .replace(/[.,،؛:;_\-\/\\|()\[\]{}"'«»!?؟*+~\x60]/g, " ") // إزالة كافة الفواصل والنقاط والرموز
            .replace(/[أإآٱ]/g, "ا")
            .replace(/ة/g, "ه")
            .replace(/[ىئ]/g, "ي")
            .replace(/ؤ/g, "و")
            .replace(/عبد\s+/g, "عبد")
            .replace(/\s+/g, " ")
            .trim()
            .toLowerCase();
    }

    function getNameFirstLastKey(normName) {
        const tokens = normName.split(" ").filter(t => t.length >= 2);
        if (tokens.length < 2) return normName;
        return `${tokens[0]}|${tokens[tokens.length - 1]}`;
    }

    function findEmployeeByIdOrNormalizedName(rawId, rawName) {
        const emps = curComp().employees || [];
        const cleanId = String(rawId || "").trim();
        const normName = normalizeArabicNameStrict(rawName);
        const flKey = getNameFirstLastKey(normName);

        // 1. مطابقة دقيقة بالـ ID (نصي أو رقمي بدون أصفار بادئة)
        if (cleanId) {
            let byId = emps.find(e => String(e.id).trim() === cleanId);
            if (!byId && /^\d+$/.test(cleanId)) {
                const nId = parseInt(cleanId, 10);
                byId = emps.find(e => /^\d+$/.test(String(e.id).trim()) && parseInt(e.id, 10) === nId);
            }
            if (byId) return byId;
        }

        // اعتماد المطابقة حسب رقم الموظف (ID) فقط لمنع أي اختلاف أو خربطة عند تعديل الأسماء
        return null;
    }

    // ترقية دالة recalculateZkSummary لدمج المطابقة بالـ ID وبالاسم والكنية ومنع أي تكرار
    const _v15RecalcZk = window.recalculateZkSummary;
    window.recalculateZkSummary = function() {
        const selMonth = document.getElementById("zk_monthSel")?.value || "الكل";
        const shiftMode = document.getElementById("zk_shiftMode")?.value || "smart_night";
        const missingFallback = Number(document.getElementById("zk_missingFallback")?.value || "8");

        const filteredPunches = selMonth === "الكل" ? zkRawPunches : zkRawPunches.filter(p => p.monthStr === selMonth);

        const byKey = {};
        const nameToBucketKey = {};

        const ensureBucket = (rawId, rawName) => {
            const existingEmp = findEmployeeByIdOrNormalizedName(rawId, rawName);
            const normName = normalizeArabicNameStrict(rawName);
            const flKey = getNameFirstLastKey(normName);

            let bucketKey = existingEmp
                ? "EMP_" + String(existingEmp.id).trim()
                : ("NEW_" + String(rawId || "").trim());

            if (!byKey[bucketKey]) {
                byKey[bucketKey] = {
                    id: existingEmp ? String(existingEmp.id).trim() : String(rawId || "").trim(),
                    name: existingEmp ? existingEmp.name : (curComp()?.deletedEmpArchive?.[String(rawId || "").trim()]?.name || String(rawName || "").replace(/[.,،]+/g, " ").replace(/\s+/g, " ").trim() || `موظف بصمة #${rawId}`),
                    emp: existingEmp || null,
                    isNew: !existingEmp,
                    timestamps: []
                };
                if (normName) nameToBucketKey[normName] = bucketKey;
                if (flKey.includes("|")) nameToBucketKey[flKey] = bucketKey;
            } else if (byKey[bucketKey].isNew && rawName && byKey[bucketKey].name.startsWith("موظف بصمة #")) {
                byKey[bucketKey].name = String(rawName).replace(/[.,،]+/g, " ").replace(/\s+/g, " ").trim();
            }
            return byKey[bucketKey];
        };

        if (selMonth === "الكل" || !zkRawPunches.length) {
            Object.entries(zkRawUsers).forEach(([id, name]) => ensureBucket(id, name));
        }
        filteredPunches.forEach(p => {
            const b = ensureBucket(p.id, p.name || zkRawUsers[p.id] || "");
            b.timestamps.push(p.ts);
        });

        zkComputedSummary = [];
        Object.values(byKey).forEach(entry => {
            entry.timestamps.sort((a, b) => a - b);
            const cleanTs = [];
            for (const ts of entry.timestamps) {
                if (!cleanTs.length || (ts - cleanTs[cleanTs.length - 1]) > 5 * 60 * 1000) cleanTs.push(ts);
            }
            let totalHours = 0, missingOutDays = 0;
            const dailyMap = {};
            if (cleanTs.length > 0) {
                if (shiftMode === "smart_night") {
                    let i = 0;
                    // تخطي بصمة الخروج اليتيمة بعد منتصف الليل (00:00 - 04:59) التابعة لوردية نهاية الشهر السابق
                    if (cleanTs.length >= 2) {
                        const firstD = new Date(cleanTs[0]);
                        const secondD = new Date(cleanTs[1]);
                        if (firstD.getHours() < 5 && (secondD - firstD) / 3600000 > 6) {
                            i = 1;
                        }
                    }
                    while (i < cleanTs.length) {
                        const dIn = new Date(cleanTs[i]);
                        const dayKey = formatDateYMD(dIn);
                        if (i + 1 < cleanTs.length) {
                            const dOut = new Date(cleanTs[i + 1]);
                            const diffHrs = (cleanTs[i + 1] - cleanTs[i]) / 3600000;
                            // حد الوردية الواحدة 14.5 ساعة حتى لا تتشابك بصمة الخروج مع دخول اليوم التالي (~16 ساعة)
                            if (diffHrs >= 0.25 && diffHrs <= 14.5) {
                                const hRounded = Number(diffHrs.toFixed(2));
                                totalHours += hRounded;
                                const isNight = formatDateYMD(dOut) !== dayKey;
                                if (!dailyMap[dayKey]) dailyMap[dayKey] = { in: formatTimeHM(dIn), out: formatTimeHM(dOut), hours: hRounded, missingOut: false, isNightShift: isNight };
                                else { dailyMap[dayKey].out = formatTimeHM(dOut); dailyMap[dayKey].hours = Number((dailyMap[dayKey].hours + hRounded).toFixed(2)); }
                                i += 2; continue;
                            }
                        }
                        missingOutDays++; totalHours += missingFallback;
                        dailyMap[dayKey] = { in: formatTimeHM(dIn), out: "—", hours: missingFallback, missingOut: true, isNightShift: false };
                        i += 1;
                    }
                } else {
                    const byDay = {};
                    cleanTs.forEach(ts => { const ds = formatDateYMD(new Date(ts)); if (!byDay[ds]) byDay[ds] = []; byDay[ds].push(ts); });
                    Object.keys(byDay).sort().forEach(ds => {
                        const arr = byDay[ds], dFirst = new Date(arr[0]);
                        if (arr.length >= 2) {
                            const dLast = new Date(arr[arr.length - 1]);
                            const hrs = Number(Math.min(20, (arr[arr.length - 1] - arr[0]) / 3600000).toFixed(2));
                            totalHours += hrs;
                            dailyMap[ds] = { in: formatTimeHM(dFirst), out: formatTimeHM(dLast), hours: hrs, missingOut: false, isNightShift: false };
                        } else {
                            missingOutDays++; totalHours += missingFallback;
                            dailyMap[ds] = { in: formatTimeHM(dFirst), out: "—", hours: missingFallback, missingOut: true, isNightShift: false };
                        }
                    });
                }
            }
            zkComputedSummary.push({
                id: entry.id, name: entry.name, emp: entry.emp, isNew: entry.isNew,
                daysPresent: Object.keys(dailyMap).length, totalPunches: cleanTs.length,
                missingOutDays, totalHours: Number(totalHours.toFixed(1)), dailyMap
            });
        });

        zkComputedSummary.sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
        const existingCnt = zkComputedSummary.filter(x => !x.isNew).length;
        const newCnt = zkComputedSummary.filter(x => x.isNew).length;
        const counterEl = document.getElementById("zk_matchCounter");
        if (counterEl) counterEl.innerText = `✅ مطابقون (ID/اسم): ${existingCnt}  |  🆕 جدد فقط: ${newCnt}  |  الحركات: ${filteredPunches.length.toLocaleString()}`;

        const tbody = document.getElementById("zkPreviewTableBody");
        if (!tbody) return;
        if (!zkComputedSummary.length) {
            tbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center text-rose-600 font-bold">⚠️ لم يتم العثور على بيانات مطابقة.</td></tr>`;
            return;
        }
        tbody.innerHTML = zkComputedSummary.map(row => `
            <tr class="${row.isNew ? 'bg-amber-500/10' : ''}">
                <td class="p-2"><input type="checkbox" class="zk-emp-chk w-4 h-4 accent-emerald-600" value="${row.id}" checked></td>
                <td class="p-2">${row.isNew ? `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-amber-500/20 text-amber-800 border border-amber-400">🆕 جديد</span>` : `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/20 text-emerald-800 border border-emerald-400">✅ مطابق</span>`}</td>
                <td class="p-2 num-mono font-black">#${row.id}</td>
                <td class="p-2 text-right font-extrabold">${row.name}</td>
                <td class="p-2 num-mono font-bold">${row.daysPresent} يوم</td>
                <td class="p-2 num-mono">${row.totalPunches}</td>
                <td class="p-2 num-mono ${row.missingOutDays > 0 ? 'text-amber-600 font-black' : 'opacity-60'}">${row.missingOutDays}</td>
                <td class="p-2 num-mono font-black text-emerald-700 text-sm">${row.totalPunches > 0 ? row.totalHours + ' ساعة' : '208 (افتراضي)'}</td>
            </tr>
        `).join("");
    };

    // ---------- 30.4 الختم الرسمي الأحمر العصري (HR.Alaa Aldin Alaboud) وإزالة التوقيع القديم ----------
    const RED_OFFICIAL_HR_STAMP_HTML = `
        <div class="basma-red-official-stamp" title="ختم رسمي معتمد — HR Alaa Aldin Alaboud">
            <svg viewBox="0 0 244 86" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="sapphireFrameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#0b2545"/>
                        <stop offset="45%" stop-color="#0369a1"/>
                        <stop offset="80%" stop-color="#38bdf8"/>
                        <stop offset="100%" stop-color="#0c4a6e"/>
                    </linearGradient>
                    <linearGradient id="sapphireBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#0f294a"/>
                        <stop offset="55%" stop-color="#0284c7"/>
                        <stop offset="100%" stop-color="#38bdf8"/>
                    </linearGradient>
                    <linearGradient id="champagneAccentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stop-color="#b45309"/>
                        <stop offset="45%" stop-color="#f59e0b"/>
                        <stop offset="65%" stop-color="#fde68a"/>
                        <stop offset="100%" stop-color="#d97706"/>
                    </linearGradient>
                    <linearGradient id="stampTopGloss" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
                        <stop offset="48%" stop-color="#ffffff" stop-opacity="0.10"/>
                        <stop offset="52%" stop-color="#ffffff" stop-opacity="0"/>
                        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
                    </linearGradient>
                </defs>
                <!-- خلفية بيضاء لامعة وإطار كحلي-سماوي متدرج -->
                <rect x="4" y="4" width="236" height="78" rx="13" fill="#ffffff" stroke="url(#sapphireFrameGrad)" stroke-width="3.6"/>
                <rect x="9.5" y="9.5" width="225" height="67" rx="9" fill="none" stroke="url(#champagneAccentGrad)" stroke-width="1.3" opacity="0.85"/>
                <!-- شارة HR لامعة بتدرج أزرق ملكي -->
                <rect x="16" y="17" width="46" height="52" rx="9" fill="url(#sapphireBadgeGrad)" stroke="url(#champagneAccentGrad)" stroke-width="1.4"/>
                <rect x="17" y="18" width="44" height="24" rx="8" fill="url(#stampTopGloss)"/>
                <text x="39" y="50" text-anchor="middle" fill="#ffffff" font-size="18.5" font-weight="900" font-family="Arial, Helvetica, sans-serif">HR</text>
                <!-- الاسم والرقم بتناسق كحلي وذهبي لامع -->
                <text x="148" y="39" text-anchor="middle" fill="#0b2545" font-size="14.8" font-weight="900" font-family="Arial, Helvetica, sans-serif" letter-spacing="0.25">Alaa Aldin Alaboud</text>
                <line x1="74" y1="49" x2="220" y2="49" stroke="url(#champagneAccentGrad)" stroke-width="1.6"/>
                <text x="148" y="67" text-anchor="middle" fill="#0369a1" font-size="13.8" font-weight="900" font-family="JetBrains Mono, monospace" letter-spacing="1.7">0997811005</text>
                <!-- لمعة زجاجية علوية ناعمة -->
                <rect x="6" y="6" width="232" height="34" rx="11" fill="url(#stampTopGloss)"/>
            </svg>
        </div>
    `;

    function applyV16DomUpgrades() {
        // 1. استبدال التوقيع بالختم الرسمي الأحمر في مسير الرواتب والتقارير
        document.querySelectorAll(".owner-animated-sig").forEach(el => el.remove());
        const payStampSlot = document.querySelector("#payrollPaper .grid.grid-cols-3 > div:first-child");
        if (payStampSlot && !payStampSlot.querySelector(".basma-red-official-stamp")) {
            payStampSlot.insertAdjacentHTML("beforeend", RED_OFFICIAL_HR_STAMP_HTML);
        }
        const repPaper = document.getElementById("reportPaper");
        if (repPaper && !repPaper.querySelector(".basma-red-official-stamp")) {
            const repFooter = repPaper.querySelector(".grid.grid-cols-3 > div:first-child") || repPaper;
            if (repFooter !== repPaper) {
                repFooter.insertAdjacentHTML("beforeend", RED_OFFICIAL_HR_STAMP_HTML);
            }
        }

        // 2. تنظيف بوابة رئيس القسم: إزالة شريط الفرز وزر الحركات وزر تثبيت التطبيق
        const pwaBtn = document.getElementById("pwaInstallBtn");
        if (pwaBtn) pwaBtn.remove();
        if (sessionRole === "dept_head") {
            document.querySelectorAll(".basma-universal-sort-bar, .btn-basma-att").forEach(el => el.remove());
        } else {
            const dhList = document.getElementById("dhEmployeesClickableList");
            if (dhList && dhList.previousElementSibling && dhList.previousElementSibling.classList.contains("basma-universal-sort-bar")) {
                dhList.previousElementSibling.remove();
            }
        }
    }

    const _v15RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV16Fields();
        _v15RenderAll();
        applyV16DomUpgrades();
    };
    applyV16DomUpgrades();


    // ==================== 31. حزمة الترقية v17: عزل وخفة الأقسام + شعار BASMA PLATFORM الإنجليزي + ترتيب وتعميم الحقول + ربط ساعات ZK بمسير الرواتب ====================

    const DEFAULT_FIELD_ORDER = [
        "id", "name", "natId", "phone", "dob", "mainDept", "subDept", "shift", "hireDate", "endDate", "salary", "custom", "notes"
    ];

    function ensureV17Config() {
        if (!Array.isArray(appData.fieldOrder) || !appData.fieldOrder.length) {
            appData.fieldOrder = [...DEFAULT_FIELD_ORDER];
        } else {
            DEFAULT_FIELD_ORDER.forEach(k => { if (!appData.fieldOrder.includes(k)) appData.fieldOrder.push(k); });
        }
        if (!Array.isArray(appData.customEmployeeFieldDefs)) appData.customEmployeeFieldDefs = [];
        // ضمان تعميم أي حقل مضاف لدى أي موظف على كل الموظفين
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (emp.extraInfo && typeof emp.extraInfo === "object") {
                    Object.keys(emp.extraInfo).forEach(k => {
                        if (k && !appData.customEmployeeFieldDefs.includes(k)) {
                            appData.customEmployeeFieldDefs.push(k);
                        }
                    });
                }
            });
        });
    }
    ensureV17Config();

    // ---------- 31.1 ترقية الهيدر: منصة بصمة + BASMA PLATFORM (متحرك) + علاء الدين العبود مدير الموارد البشرية HR مطور المنصة ----------
    function applyV17HeaderBrandingAndSecurity() {
        const isDeptHead = (sessionRole === "dept_head" && Boolean(sessionDept));
        document.body.classList.toggle("is-dept-head-mode", isDeptHead);

        // إخفاء زر تصفير المنشأة عن الجميع باستثناء المالك الرئيسي فقط
        const resetBtn = document.getElementById("btnResetFactoryNav");
        if (resetBtn) {
            const isMainOwner = (sessionRole === "hr" && !BASMA_CLIENT_SLUG);
            resetBtn.style.display = isMainOwner ? "" : "none";
        }

        // تحديث الهيدر ليعرض منصة بصمة + BASMA PLATFORM + علاء الدين العبود مدير الموارد البشرية HR مطور المنصة
        const hdrBrandWrap = document.querySelector("header .brand-wordmark-wrap") || document.querySelector("header > div:first-child");
        if (hdrBrandWrap && !document.getElementById("basmaV17EnBrand")) {
            const titleEl = hdrBrandWrap.querySelector(".basma-gold-title, .brand-wordmark");
            if (titleEl && titleEl.parentElement) {
                titleEl.parentElement.insertAdjacentHTML("beforeend", `
                    <span id="basmaV17EnBrand" class="basma-en-animated-badge" title="Basma HR Platform">
                        <span class="basma-en-text">BASMA PLATFORM</span>
                    </span>
                    <span id="basmaV17OwnerTitle" class="px-3 py-0.5 rounded-full text-[11px] font-extrabold border" style="background: var(--card-elevated); border-color: var(--border-col); color: var(--text-main);">
                        علاء الدين العبود — مدير الموارد البشرية HR | مطور المنصة
                    </span>
                `);
            }
        }
    }

    // قفل دالة تصفير المنشأة للمالك فقط
    const _v16OpenReset = window.openFactoryResetModal;
    window.openFactoryResetModal = function() {
        if (sessionRole !== "hr" || BASMA_CLIENT_SLUG) {
            alert("⛔ تصفير المنشأة متاح لمالك المنصة فقط!");
            return;
        }
        if (typeof _v16OpenReset === "function") _v16OpenReset();
    };

    // ---------- 31.2 واجهة رؤساء الأقسام الخفيفة والمعزولة 100% (إضافة/تعديل + سلفة/خصم/مكافأة + واتساب + تقييم فقط) ----------
    window.renderDhEmployeesNamesList = function() {
        if (sessionRole !== "dept_head" || !sessionDept) return;
        document.body.classList.add("is-dept-head-mode");

        // إخفاء كافة أقسام الأدمن وإظهار قائمة القسم فقط
        ["view-dashboard", "view-payroll", "view-search", "view-reports", "view-master", "view-stats"].forEach(id => {
            document.getElementById(id)?.classList.add("hidden");
        });
        if (dhActiveSubView === "list") {
            document.getElementById("view-form")?.classList.add("hidden");
            document.getElementById("dhIsolatedListPage")?.classList.remove("hidden");
        }

        const titleDept = document.getElementById("dhPortalTitleDept");
        if (titleDept) titleDept.innerText = sessionDept;

        const q = (document.getElementById("dhQuickSearchInput")?.value || "").trim().toLowerCase();
        const filtered = (curComp().employees || []).filter(e =>
            e.mainDept === sessionDept &&
            (!q || `${e.id} ${e.name} ${e.subDept} ${e.phone || ""}`.toLowerCase().includes(q))
        );
        const cntEl = document.getElementById("dhPortalEmpCount");
        if (cntEl) cntEl.innerText = filtered.length;

        const listBox = document.getElementById("dhEmployeesClickableList");
        if (!listBox) return;
        if (!filtered.length) {
            listBox.innerHTML = `<div class="p-6 text-center text-sm font-bold opacity-70">لا يوجد موظفون في قسم (${sessionDept}).</div>`;
            return;
        }

        listBox.innerHTML = filtered.map(e => {
            const st = getStatus(e.endDate);
            const isStopped = st === "متوقف عن العمل";
            const stars = Number(e.starRating) || 0;
            const starsBadge = stars > 0 ? `<span class="star-rating-badge" onclick="openEmpRatingModal('${escAttrJs(e.id)}')">⭐ ${stars}/5</span>` : "";

            return `
                <div class="dept-emp-row ${isStopped ? 'is-stopped' : ''}">
                    <div class="flex items-center gap-3 min-w-[200px]">
                        <span class="px-2.5 py-1 rounded-lg border num-mono text-xs font-black" style="background: var(--card-elevated); border-color: var(--border-col);">#${e.id}</span>
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <span onclick="openDhEmployeeStandalonePage('${escAttrJs(e.id)}')" class="text-sm font-black cursor-pointer hover:underline">${e.name}</span>
                                <span class="text-[11px] px-2 py-0.5 rounded border font-bold" style="background: var(--card-elevated); border-color: var(--border-col);">${e.subDept || ''}</span>
                                ${starsBadge}
                            </div>
                            <div class="text-[11px] font-bold mt-0.5 opacity-80">
                                <span>الحالة: ${st}</span> |
                                <span>الهاتف: <b class="num-mono">${e.phone || '—'}</b></span>
                            </div>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="openDhEmployeeStandalonePage('${escAttrJs(e.id)}')" class="btn-lux btn-azure-primary"><span>✏️ تعديل</span></button>
                        <button type="button" onclick="openQuickFinanceModal('${escAttrJs(e.id)}')" class="btn-basma-advance"><span>💰 سلفة / خصم / مكافأة</span></button>
                        <button type="button" onclick="openEmpRatingModal('${escAttrJs(e.id)}')" class="btn-basma-star"><span>⭐ تقييم</span></button>
                        ${buildWhatsAppBadgeHTML(e)}
                    </div>
                </div>
            `;
        }).join("");
    };

    // تحديث نص زر "إضافي" داخل نافذة الحركات المالية ليكون "مكافأة / إضافي" بوضوح لرؤساء الأقسام
    const _v16OpenFin = window.openQuickFinanceModal;
    window.openQuickFinanceModal = function(empId) {
        _v16OpenFin(empId);
        const btnOt = document.getElementById("btnChoiceOvertime");
        if (btnOt) btnOt.innerText = "🎁 مكافأة / إضافي";
    };

    // ---------- 31.3 زر «✏️ الحقول»: إعادة ترتيب الحقول + إضافة حقل جديد يعمم على الكل ----------
    window.applyFieldOrderToForm = function() {};

    window.openFieldLabelsModal = function() {
        ensureV17Config();
        const grid = document.getElementById("fieldLabelsGrid");
        if (!grid) return;

        const baseRows = appData.fieldOrder.map((k, idx) => `
            <div class="p-2.5 rounded-xl border flex items-center gap-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div class="flex flex-col gap-0.5">
                    <button type="button" onclick="moveFieldOrder('${k}', -1)" class="px-1.5 py-0.5 rounded bg-sky-500/20 text-[10px] font-black" title="تحريك للأعلى">▲</button>
                    <button type="button" onclick="moveFieldOrder('${k}', 1)" class="px-1.5 py-0.5 rounded bg-sky-500/20 text-[10px] font-black" title="تحريك للأسفل">▼</button>
                </div>
                <div class="flex-1">
                    <label class="block text-[10.5px] opacity-75 font-bold mb-0.5">#${idx + 1} — ${defaultFieldLabels[k] || k}:</label>
                    <input type="text" id="fl_input_${k}" value="${L(k)}" class="w-full lux-input !h-8 !text-xs">
                </div>
            </div>
        `).join("");

        const customSection = `
            <div class="md:col-span-2 p-3 rounded-xl border space-y-2.5 mt-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div class="font-black text-xs text-sky-600">➕ إضافة حقل مخصص جديد (يُعمّم تلقائياً على كافة الموظفين):</div>
                <div class="flex gap-2">
                    <input type="text" id="fl_newGlobalField" placeholder="مثال: العنوان، قياس اليونيفورم، البطاقة الصحية..." class="flex-1 lux-input !h-9 !text-xs">
                    <button type="button" onclick="addGlobalFieldFromModal()" class="btn-lux btn-azure-primary !py-1 !px-4 !text-xs"><span>+ تعميم الحقل للكل</span></button>
                </div>
                ${appData.customEmployeeFieldDefs.length ? `
                <div class="flex flex-wrap gap-1.5 pt-1">
                    ${appData.customEmployeeFieldDefs.map(cf => `
                        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold border" style="background: var(--card-bg); border-color: var(--border-col);">
                            <span>${cf}</span>
                            <button type="button" onclick="removeGlobalFieldFromModal('${cf.replace(/'/g, "\\'")}')" class="text-rose-600 font-black">✕</button>
                        </span>
                    `).join("")}
                </div>` : ''}
            </div>
        `;

        grid.innerHTML = baseRows + customSection;
        const m = document.getElementById("fieldLabelsModal");
        m.classList.remove("hidden"); m.classList.add("flex");
    };

    window.moveFieldOrder = function(key, delta) {
        ensureV17Config();
        const i = appData.fieldOrder.indexOf(key);
        const j = i + delta;
        if (i === -1 || j < 0 || j >= appData.fieldOrder.length) return;
        [appData.fieldOrder[i], appData.fieldOrder[j]] = [appData.fieldOrder[j], appData.fieldOrder[i]];
        openFieldLabelsModal();
    };

    window.addGlobalFieldFromModal = async function() {
        const inp = document.getElementById("fl_newGlobalField");
        const val = (inp?.value || "").trim();
        if (!val) return;
        if (!appData.customEmployeeFieldDefs.includes(val)) {
            appData.customEmployeeFieldDefs.push(val);
            // تعميم الحقل على كافة الموظفين الحاليين في كل المنشآت
            Object.values(appData.companies || {}).forEach(comp => {
                (comp.employees || []).forEach(emp => {
                    if (!emp.extraInfo || typeof emp.extraInfo !== "object") emp.extraInfo = {};
                    if (emp.extraInfo[val] === undefined) emp.extraInfo[val] = "";
                });
            });
            await persistData();
        }
        openFieldLabelsModal();
        showToast(`✅ تم تعميم الحقل (${val}) على كافة الموظفين بنجاح`);
    };

    window.removeGlobalFieldFromModal = async function(fieldName) {
        if (!confirm(`حذف الحقل المعمّم (${fieldName}) من النموذج؟`)) return;
        appData.customEmployeeFieldDefs = appData.customEmployeeFieldDefs.filter(x => x !== fieldName);
        await persistData();
        openFieldLabelsModal();
    };

    const _v16PromptAddField = window.promptAddCustomEmployeeField;
    window.promptAddCustomEmployeeField = async function() {
        const fieldTitle = prompt("✍️ اكتب اسم الحقل الجديد (سيُعمّم تلقائياً على جميع الموظفين):");
        if (!fieldTitle || !fieldTitle.trim()) return;
        const cleanTitle = fieldTitle.trim();
        if (!appData.customEmployeeFieldDefs.includes(cleanTitle)) {
            appData.customEmployeeFieldDefs.push(cleanTitle);
            Object.values(appData.companies || {}).forEach(comp => {
                (comp.employees || []).forEach(emp => {
                    if (!emp.extraInfo || typeof emp.extraInfo !== "object") emp.extraInfo = {};
                    if (emp.extraInfo[cleanTitle] === undefined) emp.extraInfo[cleanTitle] = "";
                });
            });
            await persistData();
        }
        renderDynamicCustomEmpFieldsInForm();
        showToast(`✅ تم تعميم الحقل (${cleanTitle}) على جميع الموظفين`);
    };

    // ---------- 31.4 سحب ساعات الدوام تلقائياً في مسير الرواتب من ملف جهاز البصمة ZK بعد مطابقة ID الموظف ----------
    const _v16CalcPayroll = window.calculateEmployeePayroll;
    window.calculateEmployeePayroll = function(emp) {
        const payMonth = document.getElementById("pay_month")?.value || "";
        const zkMonthRec = (payMonth && emp.monthlyAttendance && emp.monthlyAttendance[payMonth]) ? emp.monthlyAttendance[payMonth] : null;
        // إذا كان للموظف سجل بصمة في الشهر المحدد ولم يُعدّل يدوياً، نعتمد ساعات جهاز البصمة تلقائياً
        let empForCalc = emp;
        if (zkMonthRec && zkMonthRec.totalHours > 0 && !emp._manualHoursOverrideMonth?.[payMonth]) {
            if (emp.calcMode === "أيام") {
                empForCalc = { ...emp, workDays: zkMonthRec.daysPresent || emp.workDays };
            } else {
                empForCalc = { ...emp, workHours: zkMonthRec.totalHours };
            }
        }
        const res = _v16CalcPayroll(empForCalc);
        res.fromZkDevice = Boolean(zkMonthRec && zkMonthRec.totalHours > 0);
        return res;
    };

    const _v16UpdatePayField = window.updateEmpPayrollField;
    window.updateEmpPayrollField = async function(empId, fieldName, rawVal) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp && (fieldName === "workHours" || fieldName === "workDays")) {
            const payMonth = document.getElementById("pay_month")?.value || "";
            if (payMonth) {
                if (!emp._manualHoursOverrideMonth) emp._manualHoursOverrideMonth = {};
                emp._manualHoursOverrideMonth[payMonth] = true;
            }
        }
        return await _v16UpdatePayField(empId, fieldName, rawVal);
    };

    // ربط حزمة v17 بدورة العرض
    const _v16RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV17Config();
        _v16RenderAll();
        applyV17HeaderBrandingAndSecurity();
        applyFieldOrderToForm();
    };
    applyV17HeaderBrandingAndSecurity();
    applyFieldOrderToForm();


    // ==================== 32. حزمة الترقية v18: ترتيب حقول الاستمارة + مكان الولادة + إصلاح ترتيب وتعميم الحقول + مساعد الذكاء الاصطناعي الكرتوني 3D ====================

    defaultFieldLabels.birthPlace = "مكان الولادة";
    const V18_ORDERED_KEYS = [
        "id", "name", "birthPlace", "dob", "natId", "phone", "gender", "maritalStatus",
        "mainDept", "subDept", "shift", "hireDate", "endDate", "salary", "custom", "justifiedLeaveDays", "notes"
    ];

    function ensureV18Schema() {
        if (!appData.fieldLabels) appData.fieldLabels = { ...defaultFieldLabels };
        if (!appData.fieldLabels.birthPlace) appData.fieldLabels.birthPlace = "مكان الولادة";
        if (!appData.fieldLabels.gender) appData.fieldLabels.gender = "الجنس";
        if (!appData.fieldLabels.maritalStatus) appData.fieldLabels.maritalStatus = "الحالة الاجتماعية";
        if (!appData.fieldLabels.justifiedLeaveDays) appData.fieldLabels.justifiedLeaveDays = "الإجازات المبررة (من 15 يوم)";

        if (!Array.isArray(appData.fieldOrder) || !appData.fieldOrder.includes("birthPlace")) {
            appData.fieldOrder = [...V18_ORDERED_KEYS];
        } else {
            V18_ORDERED_KEYS.forEach(k => { if (!appData.fieldOrder.includes(k)) appData.fieldOrder.push(k); });
        }
        if (!Array.isArray(appData.customEmployeeFieldDefs)) appData.customEmployeeFieldDefs = [];
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (emp.birthPlace === undefined) emp.birthPlace = "";
                if (!emp.extraInfo || typeof emp.extraInfo !== "object") emp.extraInfo = {};
                appData.customEmployeeFieldDefs.forEach(cf => {
                    if (emp.extraInfo[cf] === undefined) emp.extraInfo[cf] = "";
                });
            });
        });
    }
    ensureV18Schema();

    // إزالة أي تكرار قديم من v17 في الهيدر وإعادة بناء الهيدر النظيف
    const _v17ApplyHdr = window.applyV17HeaderBrandingAndSecurity;
    function refreshV18HeaderClean() {
        if (typeof upgradeHeaderFounderAndPhone === "function") upgradeHeaderFounderAndPhone();
        const resetBtn = document.getElementById("btnResetFactoryNav");
        if (resetBtn) {
            const isMainOwner = (sessionRole === "hr" && !BASMA_CLIENT_SLUG);
            resetBtn.style.display = isMainOwner ? "" : "none";
        }
    }

    // ---------- 32.1 إعادة بناء وترتيب حقول الاستمارة بدقة (ID، الاسم، مكان الولادة، تاريخ الولادة، الرقم الوطني، الهاتف، الجنس، الحالة الاجتماعية، تحميل الوثائق، باقي المعلومات) ----------
    function ensureBirthPlaceInputExists() {
        if (document.getElementById("f_birthPlace")) return;
        const dobEl = document.getElementById("f_dob");
        if (!dobEl) return;
        let dobCol = dobEl.closest(".md\\:col-span-4") || dobEl.parentElement?.parentElement;
        if (!dobCol || !dobCol.parentElement) return;
        dobCol.insertAdjacentHTML("beforebegin", `
            <div class="md:col-span-4" data-field-key="birthPlace">
                <div class="field-label"><span><span class="kbd-badge">م</span> <span id="lbl_birthPlace">${L('birthPlace')}</span></span></div>
                <input type="text" id="f_birthPlace" placeholder="مثال: حماة / دمشق..." class="kbd-field w-full lux-input text-center">
            </div>
        `);
    }

    function tagAndReorderFormFieldsDOM() {
        if (typeof window.ensureCleanOriginalFormLayout === "function") {
            window.ensureCleanOriginalFormLayout();
        }
    }

    // ربط حقل مكان الولادة بالحفظ والتحميل والتفريغ
    const _v17ReadForm = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v17ReadForm();
        obj.birthPlace = document.getElementById("f_birthPlace")?.value.trim() || "";
        return obj;
    };

    const _v17LoadEmp = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await _v17LoadEmp(empId);
        ensureBirthPlaceInputExists();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp && document.getElementById("f_birthPlace")) {
            document.getElementById("f_birthPlace").value = emp.birthPlace || "";
        }
        tagAndReorderFormFieldsDOM();
        renderDynamicCustomEmpFieldsInForm(emp);
    };

    const _v17ClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        _v17ClearForm();
        if (document.getElementById("f_birthPlace")) document.getElementById("f_birthPlace").value = "";
        tagAndReorderFormFieldsDOM();
        renderDynamicCustomEmpFieldsInForm({ extraInfo: {} });
    };

    // إصلاح حفظ الترتيب وتعميم الحقول في نافذة الحقول
    window.moveFieldOrder = async function(key, delta) {
        ensureV18Schema();
        const i = appData.fieldOrder.indexOf(key);
        const j = i + delta;
        if (i === -1 || j < 0 || j >= appData.fieldOrder.length) return;
        [appData.fieldOrder[i], appData.fieldOrder[j]] = [appData.fieldOrder[j], appData.fieldOrder[i]];
        tagAndReorderFormFieldsDOM();
        openFieldLabelsModal();
        await persistData();
        showToast("✅ تم تحديث ترتيب الحقول وحفظه");
    };

    window.saveFieldLabelsFromModal = async function() {
        ensureV18Schema();
        appData.fieldOrder.forEach(k => {
            const val = document.getElementById("fl_input_" + k)?.value.trim();
            if (val) appData.fieldLabels[k] = val;
        });
        // حفظ أي حقل جديد مكتوب في خانة الإضافة حتى لو لم يضغط المستخدم زر +
        const newInp = document.getElementById("fl_newGlobalField");
        const newVal = (newInp?.value || "").trim();
        if (newVal && !appData.customEmployeeFieldDefs.includes(newVal)) {
            appData.customEmployeeFieldDefs.push(newVal);
            Object.values(appData.companies || {}).forEach(comp => {
                (comp.employees || []).forEach(emp => {
                    if (!emp.extraInfo || typeof emp.extraInfo !== "object") emp.extraInfo = {};
                    if (emp.extraInfo[newVal] === undefined) emp.extraInfo[newVal] = "";
                });
            });
        }
        closeFieldLabelsModal();
        tagAndReorderFormFieldsDOM();
        renderDynamicCustomEmpFieldsInForm();
        await persistData();
        showToast("✅ تم حفظ ترتيب ومسميات الحقول وتعميمها على الجميع");
    };

    // ---------- 32.2 مساعد الذكاء الاصطناعي الكرتوني ثلاثي الأبعاد (مع أصوات وحركات مضحكة) ----------
    function playCartoonAiSound() {
        try {
            const ctx = getBasmaAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            // نغمة كرتونية مرحة (روبوت ذكي يضحك ويرحب)
            const tones = [
                { f1: 520, f2: 880, t: 0.00, d: 0.09 },
                { f1: 740, f2: 1240, t: 0.09, d: 0.09 },
                { f1: 980, f2: 1480, t: 0.18, d: 0.13 }
            ];
            tones.forEach(n => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(n.f1, now + n.t);
                osc.frequency.exponentialRampToValueAtTime(n.f2, now + n.t + n.d);
                g.gain.setValueAtTime(0.11, now + n.t);
                g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(now + n.t);
                osc.stop(now + n.t + n.d + 0.02);
            });
        } catch (e) {}
    }

    const AI_FUNNY_QUIPS = [
        "أهلاً! اضغط عليّ للبحث السريع 🤖✨",
        "أبحث لك عن أي موظف بثانية! ⚡",
        "جاهز للخدمة يا مدير! 😄🔍",
        "اضغط عليّ وشوف السحر! 🚀"
    ];

    function inject3DCartoonAiMascot() {
        if (document.getElementById("basma3dAiMascot")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <div id="basma3dAiMascot" title="مساعد بصمة الذكي — اضغط للبحث السريع (Ctrl+K)" onclick="trigger3dAiMascotAction()">
                <div class="ai-mascot-bubble" id="aiMascotBubbleText">أهلاً! اضغط عليّ للبحث السريع 🤖✨</div>
                <div class="ai-bot-body-wrap">
                    <div class="ai-antenna"></div>
                    <div class="ai-head-3d">
                        <div class="ai-visor-3d">
                            <div class="ai-eyes-row">
                                <span class="ai-eye"></span>
                                <span class="ai-eye"></span>
                            </div>
                            <div class="ai-smile"></div>
                        </div>
                    </div>
                    <div class="ai-torso-3d">AI</div>
                </div>
                <div class="ai-shadow-floor"></div>
            </div>
        `);
    }

    window.trigger3dAiMascotAction = function() {
        const bot = document.getElementById("basma3dAiMascot");
        const bubble = document.getElementById("aiMascotBubbleText");
        playCartoonAiSound();
        if (bot) {
            bot.classList.remove("ai-funny-jump");
            void bot.offsetWidth;
            bot.classList.add("ai-funny-jump", "ai-talking");
            if (bubble) bubble.innerText = AI_FUNNY_QUIPS[Math.floor(Math.random() * AI_FUNNY_QUIPS.length)];
            setTimeout(() => bot.classList.remove("ai-funny-jump"), 700);
            setTimeout(() => bot.classList.remove("ai-talking"), 2200);
        }
        if (typeof openCommandPalette === "function") {
            setTimeout(() => openCommandPalette(), 140);
        }
    };

    // ربط حزمة v18 بدورة العرض
    const _v17RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV18Schema();
        _v17RenderAll();
        refreshV18HeaderClean();
        tagAndReorderFormFieldsDOM();
        renderDynamicCustomEmpFieldsInForm();
        inject3DCartoonAiMascot();
    };
    refreshV18HeaderClean();
    tagAndReorderFormFieldsDOM();
    inject3DCartoonAiMascot();


    // ==================== 33. حزمة الترقية v19: تعديل وحذف السلف والخصومات والمكافآت + مزامنة سحابية تلقائية فورية عند كل تغيير ====================

    let editingFinanceLogIndex = -1;

    function ensureFinanceLogsUIInModal() {
        const modal = document.getElementById("deptActiveFinanceModal");
        if (!modal) return;
        const card = modal.querySelector(".lux-card");
        if (!card) return;
        card.classList.add("max-h-[92vh]", "overflow-y-auto");
        if (!document.getElementById("daf_logsSection")) {
            card.insertAdjacentHTML("beforeend", `
                <div id="daf_logsSection" class="pt-3 mt-2 border-t space-y-2 text-xs" style="border-color: var(--border-col);">
                    <div class="flex items-center justify-between">
                        <span class="font-black text-sky-600">📋 سجل السلف والخصومات والمكافآت (تعديل / حذف):</span>
                        <span id="daf_logsCount" class="px-2 py-0.5 rounded-full bg-sky-500/15 font-black num-mono text-[10.5px]">0</span>
                    </div>
                    <div id="daf_editBanner" class="hidden p-2 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-between text-[11px] font-bold">
                        <span>✏️ وضع تعديل حركة مسجلة — عدّل النوع أو المبلغ واضغط حفظ</span>
                        <button type="button" onclick="cancelEditFinanceLog()" class="px-2 py-0.5 rounded bg-slate-700 text-white text-[10px]">إلغاء التعديل</button>
                    </div>
                    <div id="daf_logsList" class="max-h-48 overflow-y-auto space-y-1.5"></div>
                </div>
            `);
        }
    }

    function renderFinanceLogsInModal(emp) {
        ensureFinanceLogsUIInModal();
        const box = document.getElementById("daf_logsList");
        const cntEl = document.getElementById("daf_logsCount");
        if (!box || !emp) return;
        const logs = Array.isArray(emp.financeLogs) ? emp.financeLogs : [];
        if (cntEl) cntEl.innerText = logs.length;

        if (!logs.length) {
            box.innerHTML = `<div class="p-3 text-center opacity-70 font-bold rounded-lg border" style="background: var(--card-elevated); border-color: var(--border-col);">لا توجد حركات مسجلة في السجل بعد.</div>`;
            return;
        }

        const c = emp.currency || "ل.س";
        box.innerHTML = logs.map((lg, idx) => {
            const isAdd = (lg.type === "إضافي" || lg.type === "مكافأة");
            const badgeCls = isAdd
                ? "bg-emerald-500/20 text-emerald-700 border-emerald-400"
                : (lg.type === "سلفة" ? "bg-amber-500/20 text-amber-800 border-amber-400" : "bg-rose-500/20 text-rose-700 border-rose-400");
            return `
                <div class="p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                    <div class="space-y-0.5">
                        <div class="flex items-center gap-1.5">
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-black border ${badgeCls}">${lg.type}</span>
                            <b class="num-mono font-black text-xs">${isAdd ? '+' : '-'}${(Number(lg.amount) || 0).toLocaleString()} ${lg.unit || c}</b>
                        </div>
                        <div class="text-[10px] opacity-75 font-bold">${lg.note ? lg.note + ' | ' : ''}<span class="num-mono">${lg.time || ''}</span></div>
                    </div>
                    <div class="flex items-center gap-1">
                        <button type="button" onclick="startEditFinanceLog('${escAttrJs(emp.id)}', ${idx})" class="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[10.5px] font-extrabold">✏️ تعديل</button>
                        <button type="button" onclick="deleteFinanceLogEntry('${escAttrJs(emp.id)}', ${idx})" class="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10.5px] font-extrabold">🗑️ حذف</button>
                    </div>
                </div>
            `;
        }).join("");
    }

    function refreshFinanceModalTotals(emp) {
        if (!emp) return;
        const p = calculateEmployeePayroll(emp);
        const c = emp.currency || "ل.س";
        const curDed = document.getElementById("daf_curDed");
        const curBon = document.getElementById("daf_curBon");
        if (curDed) curDed.innerText = (Number(emp.deductions) || 0).toLocaleString() + " " + c;
        if (curBon) curBon.innerText = ((Number(emp.bonus) || 0) + (p.overtimePay || 0)).toLocaleString() + " " + c;
    }

    window.cancelEditFinanceLog = function() {
        editingFinanceLogIndex = -1;
        document.getElementById("daf_editBanner")?.classList.add("hidden");
        const amt = document.getElementById("daf_amountInput");
        const note = document.getElementById("daf_note");
        if (amt) amt.value = "";
        if (note) note.value = "";
        selectFinOperationType("سلفة");
    };

    window.startEditFinanceLog = function(empId, idx) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.financeLogs) || !emp.financeLogs[idx]) return;
        const lg = emp.financeLogs[idx];
        editingFinanceLogIndex = idx;
        selectFinOperationType(lg.type === "مكافأة" ? "إضافي" : (lg.type || "سلفة"));
        const amt = document.getElementById("daf_amountInput");
        const note = document.getElementById("daf_note");
        if (amt) { amt.value = Number(lg.amount) || 0; amt.focus(); }
        if (note) note.value = lg.note || "";
        document.getElementById("daf_editBanner")?.classList.remove("hidden");
    };

    window.deleteFinanceLogEntry = async function(empId, idx) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.financeLogs) || !emp.financeLogs[idx]) return;
        const lg = emp.financeLogs[idx];
        if (!confirm(`هل أنت متأكد من حذف (${lg.type}: ${(Number(lg.amount)||0).toLocaleString()}) من سجل (${emp.name})؟`)) return;

        const oldAmt = Number(lg.amount) || 0;
        if (lg.type === "سلفة" || lg.type === "خصم") {
            emp.deductions = Math.max(0, (Number(emp.deductions) || 0) - oldAmt);
        } else {
            emp.bonus = Math.max(0, (Number(emp.bonus) || 0) - oldAmt);
        }
        emp.financeLogs.splice(idx, 1);
        if (editingFinanceLogIndex === idx) cancelEditFinanceLog();
        else if (editingFinanceLogIndex > idx) editingFinanceLogIndex--;

        recordDeptHeadAlert(`حذف ${lg.type}: ${oldAmt.toLocaleString()}`, emp);
        refreshFinanceModalTotals(emp);
        renderFinanceLogsInModal(emp);
        await persistData();
        showToast(`🗑️ تم حذف (${lg.type}) وتحديث الراتب ومزامنة السحابة تلقائياً`);
    };

    const _v18OpenFinModal = window.openQuickFinanceModal;
    window.openQuickFinanceModal = function(empId) {
        editingFinanceLogIndex = -1;
        _v18OpenFinModal(empId);
        document.getElementById("daf_editBanner")?.classList.add("hidden");
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp) {
            refreshFinanceModalTotals(emp);
            renderFinanceLogsInModal(emp);
        }
    };

    window.saveDeptActiveFinanceEntry = async function() {
        const empId = document.getElementById("daf_empId").value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const amount = Number(document.getElementById("daf_amountInput").value) || 0;
        const note = document.getElementById("daf_note").value.trim();
        if (amount <= 0) { alert(`يرجى إدخال مبلغ (${selectedFinType}) أولاً!`); return; }

        if (!Array.isArray(emp.financeLogs)) emp.financeLogs = [];
        const c = emp.currency || "ل.س";

        if (editingFinanceLogIndex >= 0 && emp.financeLogs[editingFinanceLogIndex]) {
            // تعديل حركة موجودة: نخصم أثر الحركة القديمة ثم نضيف أثر الحركة المعدّلة
            const oldLg = emp.financeLogs[editingFinanceLogIndex];
            const oldAmt = Number(oldLg.amount) || 0;
            if (oldLg.type === "سلفة" || oldLg.type === "خصم") {
                emp.deductions = Math.max(0, (Number(emp.deductions) || 0) - oldAmt);
            } else {
                emp.bonus = Math.max(0, (Number(emp.bonus) || 0) - oldAmt);
            }

            if (selectedFinType === "سلفة" || selectedFinType === "خصم") emp.deductions = (Number(emp.deductions) || 0) + amount;
            else emp.bonus = (Number(emp.bonus) || 0) + amount;

            emp.financeLogs[editingFinanceLogIndex] = {
                ...oldLg,
                type: selectedFinType,
                amount,
                unit: c,
                note,
                time: new Date().toLocaleString("ar-SY") + " (معدّل)"
            };
            cancelEditFinanceLog();
            const summary = `تعديل ${selectedFinType}: ${amount.toLocaleString()} ${c}${note ? ' (' + note + ')' : ''}`;
            recordDeptHeadAlert(summary, emp);
            refreshFinanceModalTotals(emp);
            renderFinanceLogsInModal(emp);
            await persistData();
            showToast(`✅ تم تعديل (${summary}) ومزامنة السحابة تلقائياً`);
            return;
        }

        // إضافة حركة جديدة
        if (selectedFinType === "سلفة" || selectedFinType === "خصم") emp.deductions = (Number(emp.deductions) || 0) + amount;
        else emp.bonus = (Number(emp.bonus) || 0) + amount;

        const sign = selectedFinType === "إضافي" ? "+" : "-";
        const summary = `${selectedFinType}: ${sign}${amount.toLocaleString()} ${c}${note ? ' (' + note + ')' : ''}`;
        emp.financeLogs.unshift({
            time: new Date().toLocaleString("ar-SY"),
            type: selectedFinType,
            amount,
            unit: c,
            note,
            by: sessionRole === "dept_head" ? `قسم ${sessionDept}` : "HR"
        });

        document.getElementById("daf_amountInput").value = "";
        document.getElementById("daf_note").value = "";
        recordDeptHeadAlert(summary, emp);
        refreshFinanceModalTotals(emp);
        renderFinanceLogsInModal(emp);
        await persistData();
        showToast(`✅ تم حفظ (${summary}) ومزامنتها على السحابة تلقائياً`);
    };

    // ---------- 33.2 مزامنة سحابية تلقائية فورية ومضمونة عند كل تغيير (Zero-Manual-Sync Queue) ----------
    let v19NeedsFollowupPush = false;
    const _v18PushToCloud = window.pushToCloud;
    const _v18PersistData = window.persistData;

    function forceEnableAutoSyncEverywhere() {
        appData.autoSync = true;
        Object.values(appData.companies || {}).forEach(c => {
            c.autoSync = true;
            if (!c.cloudUrl) c.cloudUrl = "sync.php";
        });
    }
    forceEnableAutoSyncEverywhere();

    window.pushToCloud = async function(silent = true, forceSave = false) {
        forceEnableAutoSyncEverywhere();
        if (basmaCloudPushing) {
            v19NeedsFollowupPush = true;
            basmaPendingPush = true;
            return false;
        }
        const ok = await _v18PushToCloud(silent, forceSave);
        if (v19NeedsFollowupPush) {
            v19NeedsFollowupPush = false;
            setTimeout(() => window.pushToCloud(true, false), 250);
        }
        return ok;
    };

    window.persistData = async function() {
        forceEnableAutoSyncEverywhere();
        appData.updatedAt = Math.max(Date.now(), (Number(appData.updatedAt) || 0) + 15);
        basmaPendingPush = true;
        safeSaveAppDataToLocalStorage();
        if (syncChannel) syncChannel.postMessage({ type: "SYNC_UPDATE", updatedAt: appData.updatedAt });
        renderAllViews();
        const activeHandle = excelHandles[appData.activeCompanyId];
        if (activeHandle) syncStyledWorkbookToHandle(activeHandle).catch(() => {});
        await window.pushToCloud(true, false);
    };

    // (v93) تم نقل إدارة الإغلاق والحفظ التلقائي إلى محرك المزامنة الموحد في js/09d-v93-sync-security-vault.js


    // ==================== 34. حزمة الترقية v20: استعادة استمارة الموظف الأصلية + مكان الولادة والعنوان + تمرير الرواتب السريع + ألوان خطوط الحركات + زر البيانات + باب الخروج ====================

    defaultFieldLabels.address = "مكان الإقامة / العنوان";

    // ---------- 34.1 استعادة ترتيب استمارة إضافة موظف الأصلية + إضافة مكان الولادة قبل تاريخ الولادة + مكان الإقامة / العنوان ----------
    window.tagAndReorderFormFieldsDOM = function() {
        // إلغاء أي إعادة ترتيب مخربطة من v18 واستعادة الكاردات الثلاثة الأصلية كما كانت
        const formSec = document.getElementById("view-form");
        if (!formSec) return;
        formSec.querySelectorAll(".lux-card.hidden").forEach(card => {
            if (card.id !== "deptHeadRosterCard" && card.id !== "dhBackToListBar") {
                card.classList.remove("hidden");
            }
        });

        // إضافة حقل مكان الولادة قبل تاريخ الولادة وحقل مكان الإقامة/العنوان بعده داخل كارد الهوية الأول
        const dobInput = document.getElementById("f_dob");
        const dobCol = dobInput?.closest(".md\\:col-span-4");
        if (dobCol && !document.getElementById("f_birthPlace")) {
            dobCol.insertAdjacentHTML("beforebegin", `
                <div class="md:col-span-4">
                    <div class="field-label"><span><span class="kbd-badge">م</span> <span id="lbl_birthPlace">مكان الولادة</span></span></div>
                    <input type="text" id="f_birthPlace" placeholder="مثال: حماة / دمشق..." class="kbd-field w-full lux-input text-center">
                </div>
            `);
        }
        if (dobCol && !document.getElementById("f_address")) {
            dobCol.insertAdjacentHTML("afterend", `
                <div class="md:col-span-8">
                    <div class="field-label"><span><span class="kbd-badge">ع</span> <span id="lbl_address">مكان الإقامة / العنوان</span></span></div>
                    <input type="text" id="f_address" placeholder="المدينة — الحي — الشارع..." class="kbd-field w-full lux-input">
                </div>
            `);
        }
    };

    const _v19ReadForm = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v19ReadForm();
        obj.birthPlace = document.getElementById("f_birthPlace")?.value.trim() || "";
        obj.address = document.getElementById("f_address")?.value.trim() || "";
        return obj;
    };

    const _v19LoadEmp = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await _v19LoadEmp(empId);
        window.tagAndReorderFormFieldsDOM();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp) {
            if (document.getElementById("f_birthPlace")) document.getElementById("f_birthPlace").value = emp.birthPlace || "";
            if (document.getElementById("f_address")) document.getElementById("f_address").value = emp.address || "";
        }
    };

    const _v19ClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        _v19ClearForm();
        if (document.getElementById("f_birthPlace")) document.getElementById("f_birthPlace").value = "";
        if (document.getElementById("f_address")) document.getElementById("f_address").value = "";
    };

    // ---------- 34.2 تجميع أزرار (متصل بالسيرفر + ربط Excel + استيراد + تصدير Excel) داخل زر واحد «📊 البيانات» ----------
    function buildUnifiedDataDropdown() {
        const excelControls = document.getElementById("hrExcelControls");
        if (!excelControls || document.getElementById("basmaDataMenuWrap")) return;
        const parent = excelControls.parentElement;
        if (!parent) return;

        // إنشاء زر «📊 البيانات» وقائمته المنسدلة ونقل الأزرار الأصلية داخله
        const wrap = document.createElement("div");
        wrap.id = "basmaDataMenuWrap";
        wrap.innerHTML = `
            <button type="button" id="btnBasmaDataMenu" onclick="toggleBasmaDataMenu(event)" class="btn-lux btn-ocean-royal !py-1.5 !px-4">
                <span class="basma-live-dot"></span>
                <span>📊 البيانات ▾</span>
            </button>
            <div id="basmaDataMenuDropdown" onclick="event.stopPropagation()"></div>
        `;
        parent.insertBefore(wrap, excelControls);

        const dd = wrap.querySelector("#basmaDataMenuDropdown");
        while (excelControls.firstChild) {
            const child = excelControls.firstChild;
            if (child.nodeType === 1) {
                child.style.width = "100%";
                child.style.justifyContent = "center";
            }
            dd.appendChild(child);
        }
        excelControls.style.display = "none";

        document.addEventListener("click", () => {
            document.getElementById("basmaDataMenuDropdown")?.classList.remove("open");
        });
    }

    window.toggleBasmaDataMenu = function(ev) {
        if (ev) ev.stopPropagation();
        document.getElementById("basmaDataMenuDropdown")?.classList.toggle("open");
    };

    // ---------- 34.3 إضافة زر «🔐 الرمز (تغيير كلمة المرور)» داخل «⚙️ إعدادات وصلاحيات بصمة» ----------
    const _v19OpenMasterCtrl = window.openBasmaMasterControl;
    window.openBasmaMasterControl = function(skipPrompt = false) {
        _v19OpenMasterCtrl(skipPrompt);
        const modal = document.getElementById("basmaMasterControlModal");
        if (!modal || modal.querySelector("#btnChangePassInMaster")) return;
        const hdr = modal.querySelector(".border-b");
        if (hdr) {
            hdr.insertAdjacentHTML("beforeend", `
                <button type="button" id="btnChangePassInMaster" onclick="document.getElementById('basmaMasterControlModal')?.remove(); openChangePasswordModal();" class="btn-lux btn-ocean-royal !py-1.5 !px-4 !text-xs">
                    <span>🔐 تغيير كلمة مرور المدير (الرمز)</span>
                </button>
            `);
        }
    };

    // ---------- 34.4 زر الباب المفتوح بالزاوية اليسرى من الشاشة بدلاً من زر خروج / قفل ----------
    function injectCornerOpenDoorExitBtn() {
        if (document.getElementById("basmaCornerExitBtn")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <button type="button" id="basmaCornerExitBtn" onclick="lockSystem()" title="خروج / قفل المنظومة">
                <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M13 4h3a2 2 0 0 1 2 2v14"/>
                    <path d="M2 20h3"/>
                    <path d="M13 20h9"/>
                    <path d="M10 12v.01"/>
                    <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z"/>
                </svg>
            </button>
        `);
    }

    // ---------- 34.5 شريط التمرير السريع العلوي لمسير الرواتب (يمين / يسار / انتقال فوري لأزرار التعديل) ----------
    function ensurePayrollQuickScrollBar() {
        const payPaper = document.getElementById("payrollPaper");
        const tblWrap = payPaper?.querySelector(".overflow-x-auto");
        if (!tblWrap || document.getElementById("payrollQuickScrollBar")) return;
        tblWrap.insertAdjacentHTML("beforebegin", `
            <div id="payrollQuickScrollBar" class="payroll-quick-scroll-bar no-print">
                <div class="flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
                    <span>↔️ تحريك الجدول بسرعة:</span>
                    <button type="button" onclick="scrollPayrollTable(320)" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]">➡️ يمين</button>
                    <button type="button" onclick="scrollPayrollTable(-320)" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]">⬅️ يسار</button>
                    <button type="button" onclick="scrollPayrollToActions()" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">⚡ إظهار أزرار التعديل</button>
                </div>
                <span class="text-[11px] font-bold text-slate-600">📌 عمود (ID) والاسم ورأس الجدول مجمدون دائماً</span>
            </div>
        `);
    }

    window.scrollPayrollTable = function(deltaX) {
        const tblWrap = document.querySelector("#payrollPaper .overflow-x-auto");
        if (tblWrap) tblWrap.scrollBy({ left: deltaX, behavior: "smooth" });
    };

    window.scrollPayrollToActions = function() {
        const tblWrap = document.querySelector("#payrollPaper .overflow-x-auto");
        if (tblWrap) tblWrap.scrollTo({ left: -tblWrap.scrollWidth, behavior: "smooth" });
    };

    // ---------- 34.6 ألوان خطوط تقرير الحركات حسب عدد الساعات والبصمة الناقصة ----------
    function getAttendanceRowFontClass(dayRec) {
        if (!dayRec) return "";
        if (dayRec.missingOut || !dayRec.out || dayRec.out === "—") return "att-font-red";
        const h = Number(dayRec.hours) || 0;
        if (h > 10) return "att-font-purple";
        if (h >= 8 && h <= 10) return "att-font-green";
        if (h < 7) return "att-font-orange";
        return "";
    }

    function getAttendanceRowPrintColor(dayRec) {
        if (!dayRec) return "#64748b";
        if (dayRec.missingOut || !dayRec.out || dayRec.out === "—") return "#dc2626";
        const h = Number(dayRec.hours) || 0;
        if (h > 10) return "#7c3aed";
        if (h >= 8 && h <= 10) return "#15803d";
        if (h < 7) return "#c2410c";
        return "#0f172a";
    }

    window.renderEmpAttendanceModalBody = function(empId, ym) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const rec = emp.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const diff208 = Number(((rec.totalHours || 0) - 208).toFixed(1));
        document.getElementById("ema_kpisBox").innerHTML = `
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">أيام الحضور</span><b class="num-mono text-base font-black">${rec.daysPresent || 0} يوم</b></div>
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">إجمالي الساعات</span><b class="num-mono text-base font-black text-emerald-700">${rec.totalHours || 0} ساعة</b></div>
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">بصمات ناقصة</span><b class="num-mono text-base font-black ${(rec.missingOutDays || 0) > 0 ? 'text-rose-600' : ''}">${rec.missingOutDays || 0}</b></div>
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الفرق عن 208 س</span><b class="num-mono text-base font-black ${diff208 >= 0 ? 'text-sky-700' : 'text-rose-600'}">${diff208 >= 0 ? '+' : ''}${diff208} س</b></div>
        `;

        const rowsHtml = [];
        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const wd = ARABIC_WEEKDAYS[new Date(yr, mo - 1, d).getDay()];
            const dayRec = rec.days?.[ds];
            if (dayRec) {
                const fontCls = getAttendanceRowFontClass(dayRec);
                const statusText = dayRec.missingOut ? "⚠️ دخول فقط (بصمة ناقصة)" : (dayRec.isNightShift ? "🌙 وردية ليلية" : "✅ حضور");
                rowsHtml.push(`
                    <tr class="${fontCls}">
                        <td class="p-1.5 num-mono">${ds}</td>
                        <td class="p-1.5">${wd}</td>
                        <td class="p-1.5 num-mono">${dayRec.in || '—'}</td>
                        <td class="p-1.5 num-mono">${dayRec.out || '—'}</td>
                        <td class="p-1.5 num-mono">${dayRec.hours} س</td>
                        <td class="p-1.5">${statusText}</td>
                    </tr>
                `);
            } else {
                rowsHtml.push(`
                    <tr class="opacity-55">
                        <td class="p-1.5 num-mono">${ds}</td>
                        <td class="p-1.5">${wd}</td>
                        <td class="p-1.5 num-mono">—</td>
                        <td class="p-1.5 num-mono">—</td>
                        <td class="p-1.5 num-mono">0</td>
                        <td class="p-1.5">عطلة / غياب</td>
                    </tr>
                `);
            }
        }
        const tbody = document.getElementById("ema_tableBody");
        if (tbody) tbody.innerHTML = rowsHtml.join("");
    };

    window.printSingleEmployeeAttendanceSheet = function(empId, ym) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const rec = emp.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);
        const pCfg = appData.platformConfig || {};

        let rows = "";
        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const wd = ARABIC_WEEKDAYS[new Date(yr, mo - 1, d).getDay()];
            const dr = rec.days?.[ds];
            const c = getAttendanceRowPrintColor(dr);
            const stText = dr ? (dr.missingOut ? "دخول فقط (ناقصة)" : "حضور") : "عطلة/غياب";
            rows += `<tr style="color:${c};font-weight:${dr ? '800' : '400'};"><td>${ds}</td><td>${wd}</td><td>${dr ? dr.in : '—'}</td><td>${dr ? dr.out : '—'}</td><td>${dr ? dr.hours + ' س' : '0'}</td><td>${stText}</td></tr>`;
        }
        const bodyHtml = `
            <div class="doc-hdr">
                <div><h1>${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}</h1><div class="sub">كشف الدوام الشهري الفردي (${ym}) — <span class="rep-name-green-lg">${emp.name}</span> <span class="rep-id-red-lg">(ID: #${emp.id})</span> — قسم ${emp.mainDept}</div></div>
                <div style="text-align:left;font-size:10px;font-weight:800;"><div>أيام الحضور: ${rec.daysPresent || 0} | الساعات: ${rec.totalHours || 0} س</div><div>البصمات الناقصة: ${rec.missingOutDays || 0}</div></div>
            </div>
            <table class="matrix"><thead><tr><th>التاريخ</th><th>اليوم</th><th>وقت الدخول</th><th>وقت الانصراف</th><th>ساعات اليوم</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
            <div class="doc-ftr" style="align-items:center;">
                <span>إعداد: ${pCfg.ownerName || 'علاء الدين العبود'}</span>
                <div style="width:140px;height:52px;">${RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")}</div>
                <span>توقيع الموظف: ........................</span>
            </div>
        `;
        openCleanPrintDocument(`كشف_دوام_${emp.name}_${ym}`, "portrait", bodyHtml);
    };

    // ربط حزمة v20 بدورة العرض
    const _v19RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        _v19RenderAll();
        buildUnifiedDataDropdown();
        injectCornerOpenDoorExitBtn();
        ensurePayrollQuickScrollBar();
        window.tagAndReorderFormFieldsDOM();
    };
    buildUnifiedDataDropdown();
    injectCornerOpenDoorExitBtn();
    ensurePayrollQuickScrollBar();
    window.tagAndReorderFormFieldsDOM();


    // ==================== 35. حزمة الترقية v21: إصلاح قائمة البيانات + استعادة ترتيب الاستمارة الصحيح من فوق لتحت + الليرة السورية الجديدة والقديمة (حذف صفرين) ====================

    // ---------- 35.1 نقل قائمة «📊 البيانات» إلى body بوضعية fixed حتى لا تختفي تحت شريط التنقل أبداً ----------
    function ensureDataMenuPortal() {
        const dd = document.getElementById("basmaDataMenuDropdown");
        if (dd && dd.parentElement !== document.body) {
            document.body.appendChild(dd);
        }
    }

    window.toggleBasmaDataMenu = function(ev) {
        if (ev) ev.stopPropagation();
        ensureDataMenuPortal();
        const dd = document.getElementById("basmaDataMenuDropdown");
        const btn = document.getElementById("btnBasmaDataMenu");
        if (!dd || !btn) return;
        const willOpen = !dd.classList.contains("open");
        if (willOpen) {
            const rect = btn.getBoundingClientRect();
            const ddW = 240;
            let leftPos = rect.left;
            if (leftPos + ddW > window.innerWidth - 10) leftPos = window.innerWidth - ddW - 10;
            if (leftPos < 10) leftPos = 10;
            dd.style.top = (rect.bottom + 8) + "px";
            dd.style.left = leftPos + "px";
            dd.classList.add("open");
        } else {
            dd.classList.remove("open");
        }
    };

    // ---------- 35.2 ترتيب استمارة إضافة موظف الصحيح 100% من فوق لتحت (ID + الاسم + مكان الولادة + تاريخ الولادة + الرقم الوطني + الهاتف + العنوان + الجنس/الحالة/الوثائق ثم الهيكل ثم التواريخ والراتب) ----------
    window.ensureCleanOriginalFormLayout = function() {
        const formSec = document.getElementById("view-form");
        if (!formSec) return;

        // مسح أي style.order قديم كان يعكس الترتيب
        formSec.querySelectorAll("[style*='order']").forEach(el => { el.style.order = ""; });
        document.getElementById("basmaRestOrderedFieldsGrid")?.remove();

        // إظهار الكاردات الثلاثة الأصلية
        formSec.querySelectorAll(".lux-card.hidden").forEach(card => {
            if (card.id !== "deptHeadRosterCard" && card.id !== "dhBackToListBar") {
                card.classList.remove("hidden");
            }
        });

        const idCol = document.getElementById("f_id")?.closest("div.md\\:col-span-4, div[data-field-key='id']");
        const firstGrid = idCol?.parentElement;
        if (!firstGrid) return;

        // إضافة مكان الولادة قبل تاريخ الولادة، ومكان الإقامة/العنوان بعده إذا لم يكونا موجودين
        const dobCol = document.getElementById("f_dob")?.closest(".md\\:col-span-4, [data-field-key='dob']");
        if (dobCol && !document.getElementById("f_birthPlace")) {
            dobCol.insertAdjacentHTML("beforebegin", `
                <div class="md:col-span-4" data-field-key="birthPlace">
                    <div class="field-label"><span><span class="kbd-badge">م</span> <span id="lbl_birthPlace">مكان الولادة</span></span></div>
                    <input type="text" id="f_birthPlace" placeholder="مثال: حماة / دمشق..." class="kbd-field w-full lux-input text-center">
                </div>
            `);
        }
        if (dobCol && !document.getElementById("f_address")) {
            dobCol.insertAdjacentHTML("afterend", `
                <div class="md:col-span-8" data-field-key="address">
                    <div class="field-label"><span><span class="kbd-badge">ع</span> <span id="lbl_address">مكان الإقامة / العنوان</span></span></div>
                    <input type="text" id="f_address" placeholder="المدينة — الحي — الشارع..." class="kbd-field w-full lux-input">
                </div>
            `);
        }

        // ضمان الترتيب الدقيق داخل كارد الهوية الأول من فوق لتحت:
        // 1. ID | 2. الاسم | 3. مكان الولادة | 4. تاريخ الولادة | 5. الرقم الوطني | 6. رقم الهاتف | 7. مكان الإقامة/العنوان | 8. الجنس والحالة والوثائق
        const getCol = (inpId) => {
            const inp = document.getElementById(inpId);
            if (!inp) return null;
            let c = inp.parentElement;
            while (c && c.parentElement && c.parentElement !== firstGrid) {
                c = c.parentElement;
            }
            return (c && c.parentElement === firstGrid) ? c : null;
        };

        const orderedFirstCardCols = [
            getCol("f_id"),
            getCol("f_name"),
            getCol("f_birthPlace"),
            getCol("f_dob"),
            getCol("f_natId"),
            getCol("f_phone"),
            getCol("f_address"),
            document.getElementById("basmaPersonalExtraFieldsWrap")
        ].filter(Boolean);

        orderedFirstCardCols.forEach(node => {
            if (node.parentElement === firstGrid) firstGrid.appendChild(node);
        });
    };

    // ---------- 35.3 نظام العملتين: الليرة السورية القديمة (ل.س قديم) والليرة السورية الجديدة (ل.س جديد = قديم ÷ 100) ----------
    function migrateLegacySypCurrency() {
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (!emp.currency || emp.currency === "ل.س") emp.currency = "ل.س قديم";
            });
        });
    }
    migrateLegacySypCurrency();

    // التحويل الفوري عند تغيير عملة موظف بين ل.س قديم ⇄ ل.س جديد (حذف/إضافة صفرين)
    window.changeEmpCurrency = async function(empId, newCurr) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !BASMA_CURRENCIES.includes(newCurr)) return;
        const oldCurr = (!emp.currency || emp.currency === "ل.س") ? "ل.س قديم" : emp.currency;

        if (oldCurr === "ل.س قديم" && newCurr === "ل.س جديد") {
            emp.salary = Number(((Number(emp.salary) || 0) / 100).toFixed(2));
            emp.bonus = Number(((Number(emp.bonus) || 0) / 100).toFixed(2));
            emp.deductions = Number(((Number(emp.deductions) || 0) / 100).toFixed(2));
            (emp.financeLogs || []).forEach(lg => {
                lg.amount = Number(((Number(lg.amount) || 0) / 100).toFixed(2));
                lg.unit = "ل.س جديد";
            });
        } else if (oldCurr === "ل.س جديد" && newCurr === "ل.س قديم") {
            emp.salary = Math.round((Number(emp.salary) || 0) * 100);
            emp.bonus = Math.round((Number(emp.bonus) || 0) * 100);
            emp.deductions = Math.round((Number(emp.deductions) || 0) * 100);
            (emp.financeLogs || []).forEach(lg => {
                lg.amount = Math.round((Number(lg.amount) || 0) * 100);
                lg.unit = "ل.س قديم";
            });
        }
        emp.currency = newCurr;
        await persistData();
        showToast(`💱 تم تحويل راتب (${emp.name}) إلى (${newCurr}) بنجاح`);
    };

    // تحويل كافة موظفي المنشأة بين الليرة القديمة والجديدة بضغطة زر
    window.convertAllPayrollSypCurrency = async function(targetCurr) {
        const emps = curComp().employees || [];
        let changed = 0;
        emps.forEach(emp => {
            const cur = (!emp.currency || emp.currency === "ل.س") ? "ل.س قديم" : emp.currency;
            if (cur === "ل.س قديم" && targetCurr === "ل.س جديد") {
                emp.salary = Number(((Number(emp.salary) || 0) / 100).toFixed(2));
                emp.bonus = Number(((Number(emp.bonus) || 0) / 100).toFixed(2));
                emp.deductions = Number(((Number(emp.deductions) || 0) / 100).toFixed(2));
                emp.currency = "ل.س جديد";
                changed++;
            } else if (cur === "ل.س جديد" && targetCurr === "ل.س قديم") {
                emp.salary = Math.round((Number(emp.salary) || 0) * 100);
                emp.bonus = Math.round((Number(emp.bonus) || 0) * 100);
                emp.deductions = Math.round((Number(emp.deductions) || 0) * 100);
                emp.currency = "ل.س قديم";
                changed++;
            }
        });
        if (!changed) {
            showToast(`ℹ️ جميع الموظفين بالليرة مضبوطون مسبقاً على (${targetCurr})`);
            return;
        }
        await persistData();
        showToast(`💱 تم تحويل (${changed}) موظف إلى (${targetCurr}) تلقائياً!`);
    };

    // تحديث حساب الرواتب لدعم الكسور العشرية لليرة الجديدة أيضاً
    const _v20CalcPayroll = window.calculateEmployeePayroll;
    window.calculateEmployeePayroll = function(emp) {
        if (!emp.currency || emp.currency === "ل.س") emp.currency = "ل.س قديم";
        const p = _v20CalcPayroll(emp);
        if (p.currency === "ل.س قديم") {
            p.equivNewSyp = Number((p.netSalary / 100).toFixed(2));
        } else if (p.currency === "ل.س جديد") {
            p.equivOldSyp = Math.round(p.netSalary * 100);
        }
        return p;
    };

    // إظهار المعادل (جديد ⇄ قديم) في عمود صافي الراتب + أزرار التحويل السريع في شريط مسير الرواتب
    const _v20RenderPayroll = window.renderPayrollView;
    window.renderPayrollView = function() {
        migrateLegacySypCurrency();
        _v20RenderPayroll();

        // إضافة أزرار التحويل بين الليرة القديمة والجديدة في شريط مسير الرواتب
        const qBar = document.getElementById("payrollQuickScrollBar");
        if (qBar && !document.getElementById("btnConvAllNewSyp")) {
            qBar.insertAdjacentHTML("beforeend", `
                <div class="flex flex-wrap items-center gap-1.5">
                    <button type="button" id="btnConvAllNewSyp" onclick="convertAllPayrollSypCurrency('ل.س جديد')" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]" title="حذف صفرين: كل 1000 قديم = 10 جديد">💱 تحويل الكل لليرة الجديدة (÷100)</button>
                    <button type="button" id="btnConvAllOldSyp" onclick="convertAllPayrollSypCurrency('ل.س قديم')" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]" title="إرجاع لليرة القديمة (×100)">💱 إرجاع لليرة القديمة (×100)</button>
                </div>
            `);
        }

        // إضافة سطر المعادل (جديد / قديم) داخل خلية صافي الراتب لكل موظف
        const tbody = document.getElementById("payrollTableBody");
        if (tbody) {
            Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const netCell = tr.querySelector("td:nth-child(14)");
                if (!idCell || !netCell || netCell.querySelector(".syp-equiv-sub")) return;
                const emp = (curComp().employees || []).find(e => String(e.id).trim() === idCell.textContent.trim());
                if (!emp) return;
                const p = calculateEmployeePayroll(emp);
                if (p.currency === "ل.س قديم") {
                    netCell.insertAdjacentHTML("beforeend", `<span class="syp-equiv-sub block text-[10px] font-extrabold text-emerald-800 mt-0.5">= ${p.equivNewSyp.toLocaleString()} ل.س جديد</span>`);
                } else if (p.currency === "ل.س جديد") {
                    netCell.insertAdjacentHTML("beforeend", `<span class="syp-equiv-sub block text-[10px] font-extrabold text-sky-800 mt-0.5">= ${p.equivOldSyp.toLocaleString()} ل.س قديم</span>`);
                }
            });
        }
    };

    // ربط حزمة v21 بدورة العرض
    const _v20RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        migrateLegacySypCurrency();
        _v20RenderAll();
        ensureDataMenuPortal();
        window.ensureCleanOriginalFormLayout();
    };
    ensureDataMenuPortal();
    window.ensureCleanOriginalFormLayout();


    // ==================== 36. حزمة الترقية v22: بنية دخول ومزامنة سحابية خالية من الأخطاء + تثبيت الثيم النهاري + شاشة دخول نظيفة للأقسام ====================

    // ---------- 36.1 تثبيت الثيم النهاري (mist-sky) دائماً في الموقع الرئيسي والأقسام ----------
    function enforceDayThemeAlways() {
        let saved = "mist-sky";
        try {
            const st = localStorage.getItem("basma_theme_v70");
            if (st === "midnight-azure" || st === "mist-sky") saved = st;
        } catch (e) {}
        appData.theme = saved;
        document.documentElement.setAttribute("data-theme", saved);
        const sel = document.getElementById("themeSelector");
        if (sel) sel.style.display = "none";
        if (typeof window.syncV70ThemeButton === "function") window.syncV70ThemeButton();
    }
    window.changeTheme = function(tName) {
        const target = (tName === "midnight-azure") ? "midnight-azure" : "mist-sky";
        try { localStorage.setItem("basma_theme_v70", target); } catch (e) {}
        enforceDayThemeAlways();
    };
    enforceDayThemeAlways();

    // ---------- 36.2 تطبيع الأرقام العربية/الفارسية والأحرف لكلمات السر لمنع أي خطأ إدخال ----------
    function normalizeAuthPassword(raw) {
        const arabicNums = "٠١٢٣٤٥٦٧٨٩";
        const persianNums = "۰۱۲۳۴۵۶۷۸۹";
        let s = String(raw || "").trim();
        for (let i = 0; i < 10; i++) {
            s = s.split(arabicNums[i]).join(String(i)).split(persianNums[i]).join(String(i));
        }
        return s.toLowerCase();
    }

    function normalizeDeptName(raw) {
        return String(raw || "").trim().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ");
    }

    function findMatchingDeptKey(comp, deptQuery) {
        if (!comp || !comp.departments || !deptQuery) return null;
        if (comp.departments[deptQuery]) return deptQuery;
        const nq = normalizeDeptName(deptQuery);
        return Object.keys(comp.departments).find(k => normalizeDeptName(k) === nq) || null;
    }

    // ---------- 36.3 شاشة تسجيل الدخول النظيفة جداً للأقسام (اسم المنصة + اسم القسم بوضوح + مربع كلمة السر فقط) ----------
    function rebuildCleanDeptLoginCardIfNeeded() {
        const params = new URLSearchParams(window.location.search);
        const deptParamRaw = params.get("dept");
        const compParam = params.get("comp") || params.get("facility");
        if (compParam && appData.companies[compParam]) {
            appData.activeCompanyId = compParam;
        }
        if (!deptParamRaw) return;

        const matchedDept = findMatchingDeptKey(curComp(), deptParamRaw) || deptParamRaw.trim();
        urlLockedDept = matchedDept;

        const loginCard = document.querySelector("#loginScreen > .lux-card");
        if (!loginCard) return;
        // بناء شاشة دخول القسم مرة واحدة فقط حتى لا تختفي لوحة المفاتيح أثناء الكتابة أبداً
        if (document.getElementById("basmaCleanDeptLoginReady")) return;

        const pCfg = appData.platformConfig || {};
        loginCard.innerHTML = `
            <div id="basmaStableLoginBuilt" class="text-right space-y-5"><span id="basmaCleanDeptLoginReady" class="hidden"></span>
                <!-- الهيدر العلوي لاسم المنصة فقط -->
                <div class="flex items-center justify-center gap-3 pb-4 border-b" style="border-color: var(--border-col);">
                    <div class="basma-oval-emblem" style="width:46px;height:60px;">${BASMA_OVAL_FP_SVG}</div>
                    <div class="text-right">
                        <div class="flex flex-wrap items-center gap-2">
                            <h1 class="text-2xl basma-gold-title">${pCfg.platformName || 'منصة بصمة'}</h1>
                            <span class="basma-en-animated-badge !py-0.5 !px-2.5"><span class="basma-en-text">BASMA PLATFORM</span></span>
                        </div>
                        <p class="text-xs font-bold mt-0.5 opacity-80">${curComp().name}</p>
                    </div>
                </div>

                <!-- ذكر اسم القسم بشكل واضح ومميز -->
                <div class="p-3.5 rounded-2xl border-2 border-sky-500 text-center" style="background: var(--card-elevated);">
                    <span class="block text-xs font-bold text-sky-700">بوابة الدخول المخصصة</span>
                    <div class="text-xl font-black text-slate-900 mt-1">قسم: ${matchedDept}</div>
                </div>

                <!-- مربع إدخال كلمة السر فقط -->
                <div class="space-y-3">
                    <div>
                        <label class="block text-xs font-extrabold mb-1.5">🔒 كلمة سر قسم (${matchedDept}):</label>
                        <input type="password" id="loginPass" placeholder="أدخل كلمة سر القسم..." autocomplete="off"
                            class="w-full lux-input num-mono text-center !text-lg !h-12 tracking-widest"
                            onkeydown="if(event.key==='Enter') attemptLogin()">
                    </div>
                    <p id="loginError" class="text-xs font-black text-center hidden p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-700">
                        ❌ كلمة السر غير صحيحة! يرجى التأكد من كلمة سر قسم (${matchedDept}).
                    </p>
                    <button type="button" onclick="attemptLogin()" class="w-full btn-lux btn-azure-primary !py-3 !text-sm">
                        <span>🔐 دخول إلى قسم ${matchedDept}</span>
                    </button>
                </div>
            </div>
        `;
    }

    // ---------- 36.4 محرك مزامنة سحابية آمن 100% (لا يرفع بيانات افتراضية قبل تسجيل الدخول، ويسحب أحدث كلمات السر فوراً) ----------
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        if (basmaCloudPushing && !forceApply) return false;
        if (basmaPendingPush && isLoggedIn && !showFeedback && !forceApply) {
            await window.pushToCloud(true, false);
            return true;
        }
        const url = getActiveCloudEndpoint();
        if (!url) return false;
        try {
            const sep = url.includes("?") ? "&" : "?";
            const res = await fetch(`${url}${sep}t=${Date.now()}`, { method: "GET", cache: "no-store" });
            if (!res.ok) return false;
            const json = await res.json();
            if (!json || json.empty) {
                // لا نرفع أبداً للسيرفر إلا إذا كان المستخدم مسجلاً دخوله فعلياً
                if (isLoggedIn && (curComp().employees || []).length > 0) {
                    await window.pushToCloud(true, true);
                }
                return false;
            }
            if (json.companies) {
                const remoteTs = Number(json.updatedAt) || 0;
                const localTs = Number(appData.updatedAt) || 0;
                // قبل تسجيل الدخول (forceApply أو !isLoggedIn) نعتمد نسخة السيرفر دائماً لجلب أحدث كلمات السر والبيانات!
                const shouldAcceptServer = forceApply || !isLoggedIn || (remoteTs > localTs) || (showFeedback && remoteTs >= localTs);
                if (shouldAcceptServer) {
                    const prevUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                    appData.companies = json.companies;
                    if (json.adminPass) appData.adminPass = json.adminPass;
                    if (json.fieldLabels) appData.fieldLabels = json.fieldLabels;
                    if (json.platformConfig) appData.platformConfig = json.platformConfig;
                    if (json.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = json.customEmployeeFieldDefs;
                    appData.theme = "mist-sky";
                    appData.updatedAt = remoteTs || Date.now();
                    basmaLastKnownServerTs = appData.updatedAt;
                    ensureDataIntegrity();
                    if (typeof ensureV7CompanyFields === "function") ensureV7CompanyFields();
                    if (typeof ensureV10AttendanceFields === "function") ensureV10AttendanceFields();
                    if (typeof ensureV12Fields === "function") ensureV12Fields();
                    if (typeof ensureV16Fields === "function") ensureV16Fields();
                    enforceDayThemeAlways();
                    safeSaveAppDataToLocalStorage();

                    const newUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                    if (isLoggedIn) {
                        const activeEl = document.activeElement;
                        const isTyping = activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT");
                        if (!isTyping || showFeedback) renderAllViews();
                        else renderAlertsUI();
                        if (sessionRole === "hr" && newUnread > prevUnread) {
                            playAlertAlarmSound();
                            const latest = curComp().hrAlerts[0];
                            if (latest) showToast(`🔔 تنبيه فوري: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                        }
                    } else if (!document.getElementById("basmaCleanDeptLoginReady") && document.activeElement?.id !== "loginPass") {
                        rebuildCleanDeptLoginCardIfNeeded();
                    }
                    if (typeof setCloudSyncBadgeState === "function") setCloudSyncBadgeState("☁️ متزامن مع السيرفر");
                } else if (isLoggedIn && localTs > remoteTs) {
                    await window.pushToCloud(true, false);
                }
                if (showFeedback) showToast("☁️ تمت المزامنة الفورية مع السيرفر بنجاح");
                return true;
            }
        } catch (err) {
            if (showFeedback) showToast("💾 وضع التخزين المحلي");
        }
        return false;
    };

    // ---------- 36.5 محرك تسجيل دخول موحد ومضمون 100% (يدعم الأرقام العربية، بدون حساسية لحالة الأحرف، وبسحب سحابي مضمون قبل التحقق) ----------
    window.attemptLogin = async function() {
        const userInp = (document.getElementById("loginFacilityUser")?.value || "").trim();
        const passRaw = (document.getElementById("loginPass")?.value || "").trim();
        const passNorm = normalizeAuthPassword(passRaw);
        const errEl = document.getElementById("loginError");
        if (!passNorm) return;

        if (errEl) errEl.classList.add("hidden");

        // سحب أحدث كلمات السر من السيرفر فوراً قبل التحقق
        await window.pullFromCloud(false, true);

        const norm = (str) => String(str || "").trim().toLowerCase().replace(/\s+/g, " ");
        const uNorm = norm(userInp);
        const pCfg = appData.platformConfig || {};
        const adminPassNorm = normalizeAuthPassword(appData.adminPass || "2026");

        let matchedCompany = null;
        if (uNorm) {
            matchedCompany = Object.values(appData.companies || {}).find(c =>
                norm(c.name) === uNorm || norm(c.loginUser) === uNorm || norm(c.id) === uNorm || norm(c.name).includes(uNorm)
            );
        }

        const isOwnerAlias = !uNorm || ["بصمة", "منصة بصمة", "basma", "admin", norm(pCfg.ownerName), "علاء الدين العبود", "علاء"].includes(uNorm);

        // 1. الدخول عبر رابط قسم محدد (?dept=...)
        const params = new URLSearchParams(window.location.search);
        const deptParam = params.get("dept");
        const activeLockedDept = urlLockedDept || deptParam;
        if (activeLockedDept) {
            const targetComp = matchedCompany || curComp();
            const deptKey = findMatchingDeptKey(targetComp, activeLockedDept) || activeLockedDept.trim();
            const expectedPassNorm = normalizeAuthPassword(targetComp.deptPasswords?.[deptKey] || "");
            if ((expectedPassNorm && passNorm === expectedPassNorm) || passNorm === adminPassNorm) {
                appData.activeCompanyId = targetComp.id;
                sessionRole = "dept_head";
                sessionDept = deptKey;
                dhActiveSubView = "list";
                isMasterOwnerSession = false;
                completeUnifiedLogin(`مرحباً بك في قسم (${sessionDept})`);
                return;
            }
            if (errEl) errEl.classList.remove("hidden");
            document.getElementById("loginPass").value = "";
            document.getElementById("loginPass").focus();
            return;
        }

        // 2. دخول مالك المنصة (بكلمة سر المدير)
        if (isOwnerAlias && passNorm === adminPassNorm) {
            sessionRole = "hr";
            sessionDept = null;
            isMasterOwnerSession = true;
            completeUnifiedLogin(`أهلاً بك أستاذ ${pCfg.ownerName || 'علاء الدين العبود'} في ${pCfg.platformName || 'منصة بصمة'}`);
            return;
        }

        // 3. دخول منشأة محددة أو قسم بداخلها
        if (matchedCompany) {
            const matchedDept = Object.keys(matchedCompany.departments || {}).find(d => {
                const dp = normalizeAuthPassword(matchedCompany.deptPasswords?.[d] || "");
                return dp && dp === passNorm;
            });
            if (matchedDept) {
                appData.activeCompanyId = matchedCompany.id;
                sessionRole = "dept_head";
                sessionDept = matchedDept;
                dhActiveSubView = "list";
                isMasterOwnerSession = false;
                completeUnifiedLogin(`مرحباً بك، رئيس قسم (${matchedDept}) — ${matchedCompany.name}`);
                return;
            }
            const facPassNorm = normalizeAuthPassword(matchedCompany.facilityPass || appData.adminPass || "2026");
            if (passNorm === adminPassNorm || passNorm === facPassNorm) {
                appData.activeCompanyId = matchedCompany.id;
                sessionRole = "hr";
                sessionDept = null;
                isMasterOwnerSession = (passNorm === adminPassNorm);
                completeUnifiedLogin(`تم الدخول إلى (${matchedCompany.name})`);
                return;
            }
        }

        // 4. دخول رئيس قسم بكتابة كلمة سر القسم مباشرة في الشاشة الرئيسية
        for (const comp of Object.values(appData.companies || {})) {
            const foundDept = Object.keys(comp.departments || {}).find(d => {
                const dp = normalizeAuthPassword(comp.deptPasswords?.[d] || "");
                return dp && dp === passNorm;
            });
            if (foundDept) {
                appData.activeCompanyId = comp.id;
                sessionRole = "dept_head";
                sessionDept = foundDept;
                dhActiveSubView = "list";
                isMasterOwnerSession = false;
                completeUnifiedLogin(`مرحباً بك، رئيس قسم (${foundDept}) — ${comp.name}`);
                return;
            }
        }

        if (errEl) errEl.classList.remove("hidden");
        document.getElementById("loginPass").value = "";
        document.getElementById("loginPass").focus();
    };

    // ربط حزمة v22 بدورة العرض والتشغيل الأولي
    const _v21RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        enforceDayThemeAlways();
        _v21RenderAll();
        enforceDayThemeAlways();
    };

    // (v93) تم توحيد حلقة المزامنة الخلفية في مؤقت ذكي واحد مانع للتعارض داخل js/09d-v93-sync-security-vault.js

    enforceDayThemeAlways();
    rebuildCleanDeptLoginCardIfNeeded();


    // ==================== 37. حزمة الترقية v23: درع حماية البيانات من المسح الافتراضي + توحيد المزامنة السحابية ====================
    const _v22Push = window.pushToCloud;
    window.pushToCloud = async function(silent = true, forceSave = false) {
        // ممنوع نهائياً رفع بيانات افتراضية أو الرفع قبل تسجيل الدخول الفعلي!
        if (!isLoggedIn || appData.isDefaultSeed === true) {
            return false;
        }
        return await _v22Push(silent, forceSave);
    };

    const _v22Persist = window.persistData;
    window.persistData = async function() {
        // أي حفظ حقيقي من المستخدم يزيل علامة البيانات الافتراضية نهائياً
        appData.isDefaultSeed = false;
        return await _v22Persist();
    };

    const _v22Pull = window.pullFromCloud;
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        const ok = await _v22Pull(showFeedback, forceApply);
        if (ok) appData.isDefaultSeed = false;
        return ok;
    };


    // ==================== 38. حزمة الترقية v25: خيار العملة (ليرة سورية جديدة / قديمة) بجانب حقل الراتب في استمارة الموظف ====================
    window.updateFormSalaryEquivHint = function() {
        const hint = document.getElementById("f_salaryEquivHint");
        const salEl = document.getElementById("f_salary");
        const currEl = document.getElementById("f_currency");
        if (!hint || !salEl || !currEl) return;
        const val = Number(salEl.value) || 0;
        const curr = currEl.value;
        if (!val) { hint.innerText = curr; return; }
        if (curr === "ل.س قديم") {
            const newVal = Number((val / 100).toFixed(2));
            hint.innerText = `= ${newVal.toLocaleString()} ل.س جديد`;
        } else if (curr === "ل.س جديد") {
            const oldVal = Math.round(val * 100);
            hint.innerText = `= ${oldVal.toLocaleString()} ل.س قديم`;
        } else {
            hint.innerText = curr;
        }
    };

    window.handleFormCurrencyChange = function(selEl) {
        if (!selEl) return;
        const prev = selEl.getAttribute("data-prev-curr") || "ل.س قديم";
        const next = selEl.value;
        const salEl = document.getElementById("f_salary");
        if (salEl && salEl.value !== "") {
            const val = Number(salEl.value) || 0;
            if (val > 0) {
                if (prev === "ل.س قديم" && next === "ل.س جديد") {
                    salEl.value = Number((val / 100).toFixed(2));
                } else if (prev === "ل.س جديد" && next === "ل.س قديم") {
                    salEl.value = Math.round(val * 100);
                }
            }
        }
        selEl.setAttribute("data-prev-curr", next);
        window.updateFormSalaryEquivHint();
    };

    const _v24ReadForm = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v24ReadForm();
        const currSel = document.getElementById("f_currency");
        obj.currency = currSel ? currSel.value : (obj.currency || "ل.س قديم");
        return obj;
    };

    const _v24LoadEmp = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await _v24LoadEmp(empId);
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const currSel = document.getElementById("f_currency");
        if (emp && currSel) {
            const c = (!emp.currency || emp.currency === "ل.س") ? "ل.س قديم" : emp.currency;
            currSel.value = c;
            currSel.setAttribute("data-prev-curr", c);
        }
        window.updateFormSalaryEquivHint();
    };

    const _v24ClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        _v24ClearForm();
        const currSel = document.getElementById("f_currency");
        if (currSel) {
            currSel.value = "ل.س قديم";
            currSel.setAttribute("data-prev-curr", "ل.س قديم");
        }
        window.updateFormSalaryEquivHint();
    };

    window.updateFormSalaryEquivHint();


    // ==================== 39. حزمة الترقية v26: إلغاء ذاكرة المتصفح localStorage نهائياً (100% سحابي sync.php فقط) + استقرار كامل ====================
    try { localStorage.removeItem(BASMA_STORAGE_KEY); } catch (e) {}

    // تعطيل الحفظ والاسترجاع من localStorage تماماً لمنع أي تضارب بين الأجهزة
    safeSaveAppDataToLocalStorage = function() { /* 100% Cloud-Only: disabled localStorage */ };
    reloadFromLocalStorageIfNewer = function() { /* 100% Cloud-Only: disabled localStorage */ };

    // ضمان تفعيل ظهور الراتب والعملة في الأقسام أيضاً
    const _v25EnsureIntegrity = ensureDataIntegrity;
    ensureDataIntegrity = function() {
        _v25EnsureIntegrity();
        Object.values(appData.companies || {}).forEach(comp => {
            Object.keys(comp.deptPermissions || {}).forEach(d => {
                comp.deptPermissions[d].viewSalary = true;
            });
        });
    };
    ensureDataIntegrity();

    // توحيد persistData ليكون الحفظ سحابياً مباشراً 100% على sync.php بدون ذاكرة المتصفح
    window.persistData = async function() {
        appData.isDefaultSeed = false;
        appData.updatedAt = Math.max(Date.now(), (Number(appData.updatedAt) || 0) + 20);
        basmaPendingPush = true;
        renderAllViews();
        const activeHandle = excelHandles[appData.activeCompanyId];
        if (activeHandle) syncStyledWorkbookToHandle(activeHandle).catch(() => {});
        const ok = await window.pushToCloud(true, false);
        if (!ok) {
            setTimeout(() => window.pushToCloud(true, false), 1500);
        }
        return ok;
    };

    // (v93) تم تعطيل السحب المبكر لـ sync.php قبل تحميل محرك المصادقة السحابية Supabase Auth


    // ==================== 40. حزمة الترقية v27: إصلاح جذري لثغرات الحفظ السحابي (منع الكتابة فوق الأحدث + إرسال isDefaultSeed الحقيقي + حماية sendBeacon) ====================
    window.addEventListener("online", () => {
        if (isLoggedIn && basmaPendingPush && !appData.isDefaultSeed) {
            showToast("🌐 عاد الاتصال بالإنترنت — جاري حفظ التعديلات على السيرفر...");
            window.pushToCloud(false, false);
        }
    });


    // ==================== 41. حزمة الترقية v28: إصلاح زرّي قائمة رقم الهاتف + تحسين دقة قراءة بصمات بعد منتصف الليل (.dat) ====================
    window.toggleSmartPhonePopover = function(ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        const pop = document.getElementById("smartPhonePopover");
        if (!pop) return;
        pop.classList.toggle("open");
    };

    window.copyOwnerPhoneDirect = function() {
        const phone = (appData.platformConfig?.ownerPhone || OWNER_PHONE || "0997811005").trim();
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(phone).catch(() => {});
        }
        showToast("📋 تم نسخ الرقم " + phone);
    };

    document.addEventListener("click", (e) => {
        const pop = document.getElementById("smartPhonePopover");
        if (pop && pop.classList.contains("open") && !e.target.closest(".smart-phone-chip-wrap")) {
            pop.classList.remove("open");
        }
    });


    // ==================== 42. حزمة الترقية v29: الحل الجذري — حذف البيانات الافتراضية نهائياً + قفل الحفظ قبل الاتصال الفعلي بالسيرفر ====================
    window.basmaCloudHydrated = false;

    const _v28Pull = window.pullFromCloud;
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        const url = getActiveCloudEndpoint();
        const ok = await _v28Pull(showFeedback, forceApply);
        if (ok) {
            window.basmaCloudHydrated = true;
            appData.isDefaultSeed = false;
        } else if (url) {
            // تحقق سريع إن كان السيرفر فارغاً فعلاً ({empty:true}) للسماح بأول حفظ فقط
            try {
                const sep = url.includes("?") ? "&" : "?";
                const r = await fetch(`${url}${sep}t=${Date.now()}`, { method: "GET", cache: "no-store" });
                if (r.ok) {
                    const j = await r.json().catch(() => null);
                    if (j && j.empty === true) {
                        window.basmaCloudHydrated = true;
                        appData.isDefaultSeed = false;
                    }
                }
            } catch (e) {}
        }
        return ok;
    };

    const _v28Push = window.pushToCloud;
    window.pushToCloud = async function(silent = true, forceSave = false) {
        if (!isLoggedIn) return false;
        if (!window.basmaCloudHydrated) {
            // محاولة سحب واحدة قبل منع الرفع
            await window.pullFromCloud(false, true);
            if (!window.basmaCloudHydrated) {
                setCloudSyncBadgeState("⚠️ غير متصل بالسيرفر", true);
                if (!silent) showToast("⚠️ تعذر الاتصال بالسيرفر — تم إيقاف الرفع لحماية بياناتك");
                return false;
            }
        }
        return await _v28Push(silent, forceSave);
    };


    // ==================== 43. حزمة الترقية v30: قارئ تقارير الحضور والانصراف الشبكية (Calendar Grid Excel — مثل 1111.xlsx) بدقة 100% ====================
    function parseZkCalendarGridExcel(tableRows) {
        if (!Array.isArray(tableRows) || tableRows.length < 6) return null;
        const normCell = (v) => {
            if (v instanceof Date && !isNaN(v)) {
                const dd = String(v.getDate()).padStart(2, "0");
                const mm = String(v.getMonth() + 1).padStart(2, "0");
                const yyyy = v.getFullYear();
                return `${dd}/${mm}/${yyyy}`;
            }
            return normalizeDigitsV10(String(v ?? "")).trim();
        };
        const parseDMY = (s) => {
            const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
            if (!m) return null;
            return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 0, 0, 0, 0);
        };
        const parseHM = (s) => {
            const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
            if (!m) return null;
            return [Number(m[1]), Number(m[2])];
        };

        // تحقق سريع: هل يحتوي الملف على صفوف "دخول" و "خروج"؟
        let hasCalendarMarkers = false;
        for (let i = 0; i < Math.min(40, tableRows.length); i++) {
            const joined = (tableRows[i] || []).map(normCell).join(" ");
            if (joined.includes("دخول") && joined.includes("خروج")) { hasCalendarMarkers = true; break; }
        }
        if (!hasCalendarMarkers) return null;

        const usersMap = {};
        const punches = [];
        let curId = null;
        let curName = "";

        let r = 0;
        while (r < tableRows.length) {
            const row = (tableRows[r] || []).map(normCell);
            const c0 = row[0] || "";

            // صف عنوان الموظف: العمود 0 رقم ID صريح، وبجانبه الاسم (مثلاً حسن.هلال)
            if (/^\d+$/.test(c0)) {
                let nameCand = "";
                for (let c = 1; c < Math.min(8, row.length); c++) {
                    if (row[c] && !/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(row[c])) {
                        nameCand = row[c].replace(/\./g, " ").replace(/\s+/g, " ").trim();
                        break;
                    }
                }
                if (nameCand) {
                    curId = c0;
                    curName = nameCand;
                    usersMap[curId] = curName;
                    r++;
                    continue;
                }
            }

            // صف التواريخ (يحتوي تاريخين DD/MM/YYYY أو أكثر)
            const dateCols = [];
            for (let c = 0; c < row.length; c++) {
                const dt = parseDMY(row[c]);
                if (dt) dateCols.push({ c, dt });
            }

            if (curId && dateCols.length >= 2 && r + 3 < tableRows.length) {
                const hdrRow = (tableRows[r + 2] || []).map(normCell);
                const timeRow = (tableRows[r + 3] || []).map(normCell);
                if (hdrRow.includes("دخول")) {
                    for (let idx = 0; idx < dateCols.length; idx++) {
                        const cStart = dateCols[idx].c;
                        const dtBase = dateCols[idx].dt;
                        const cEnd = idx + 1 < dateCols.length ? dateCols[idx + 1].c : hdrRow.length;
                        let cIn = -1, cOut = -1;
                        for (let c = cStart; c < cEnd; c++) {
                            if (hdrRow[c] === "دخول" && cIn === -1) cIn = c;
                            else if (hdrRow[c] === "خروج" && cOut === -1) cOut = c;
                        }
                        const tIn = cIn !== -1 ? parseHM(timeRow[cIn] || "") : null;
                        const tOut = cOut !== -1 ? parseHM(timeRow[cOut] || "") : null;

                        if (tIn) {
                            const dIn = new Date(dtBase.getFullYear(), dtBase.getMonth(), dtBase.getDate(), tIn[0], tIn[1], 0, 0);
                            const dsIn = formatDateYMD(dIn);
                            punches.push({ id: curId, name: curName, ts: dIn.getTime(), dateStr: dsIn, monthStr: dsIn.slice(0, 7) });
                        }
                        if (tOut) {
                            const dOut = new Date(dtBase.getFullYear(), dtBase.getMonth(), dtBase.getDate(), tOut[0], tOut[1], 0, 0);
                            if (tIn && (tOut[0] * 60 + tOut[1]) < (tIn[0] * 60 + tIn[1])) {
                                dOut.setDate(dOut.getDate() + 1);
                            }
                            const dsOut = formatDateYMD(dOut);
                            punches.push({ id: curId, name: curName, ts: dOut.getTime(), dateStr: dsOut, monthStr: dsOut.slice(0, 7) });
                        }
                    }
                    r += 4;
                    continue;
                }
            }
            r++;
        }

        if (Object.keys(usersMap).length > 0) {
            return { isCalendar: true, usersMap, punches };
        }
        return null;
    }


    // ==================== 44. حزمة الترقية v31: ضمان نزول وحفظ كافة حركات البصمة لجميع الموظفين فوراً في زر الحركة والتقارير ====================
    window.applyZkHoursToPayroll = async function() {
        ensureV10AttendanceFields();
        const selectedIds = new Set(Array.from(document.querySelectorAll(".zk-emp-chk:checked")).map(c => String(c.value).trim()));
        const toApply = (zkComputedSummary || []).filter(r => selectedIds.has(String(r.id).trim()));
        if (!toApply.length) { alert("⚠️ يرجى تحديد موظف واحد على الأقل!"); return; }

        const selMonth = document.getElementById("zk_monthSel")?.value || "";
        // استخراج الشهر الفعلي من الحركات إذا كان الاختيار "الكل"
        let detectedMonth = "";
        if (selMonth && selMonth !== "الكل") {
            detectedMonth = selMonth;
        } else {
            for (const r of toApply) {
                const firstDayKey = Object.keys(r.dailyMap || {})[0];
                if (firstDayKey && /^\d{4}-\d{2}/.test(firstDayKey)) {
                    detectedMonth = firstDayKey.slice(0, 7);
                    break;
                }
            }
        }
        const targetMonth = detectedMonth || document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const mInp = document.getElementById("pay_month");
        if (mInp && targetMonth) mInp.value = targetMonth;

        const defMainDept = document.getElementById("zk_defaultDeptSel")?.value || Object.keys(curComp().departments || {})[0] || "الإدارة";
        const defSubDept = (curComp().departments?.[defMainDept] || [])[0] || `عام - ${defMainDept}`;

        const normAr = (s) => String(s || "").replace(/[.,،]+/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase();

        let updatedExisting = 0, addedNew = 0, savedAttCount = 0;

        toApply.forEach(row => {
            // إعادة البحث الحي داخل curComp().employees حسب الـ ID فقط
            let emp = findEmployeeByFlexibleId(row.id);

            const dailyEntries = Object.entries(row.dailyMap || {});
            const hasMovements = dailyEntries.length > 0 || (row.totalPunches > 0);

            if (!emp) {
                // إذا لم يكن للموظف أي بصمات في الملف لا يتم استيراده نهائياً
                if (!hasMovements) return;
                const cleanRowId = String(row.id).trim();
                if (curComp()?.deletedEmpIds) delete curComp().deletedEmpIds[cleanRowId];
                const archivedEmp = curComp()?.deletedEmpArchive?.[cleanRowId];
                if (archivedEmp && typeof archivedEmp === "object") {
                    emp = JSON.parse(JSON.stringify(archivedEmp));
                    emp.id = cleanRowId;
                    emp.biometricRegistered = true;
                    emp._empUpdatedAt = Date.now();
                    if (!emp.monthlyAttendance || typeof emp.monthlyAttendance !== "object") emp.monthlyAttendance = {};
                    if (emp.calcMode === "أيام") emp.workDays = row.daysPresent;
                    else emp.workHours = row.totalHours;
                } else emp = {
                    id: String(row.id).trim(),
                    name: String(row.name || `موظف بصمة #${row.id}`).replace(/\./g, " ").replace(/\s+/g, " ").trim(),
                    mainDept: defMainDept,
                    subDept: defSubDept,
                    natId: "", dob: "", phone: "",
                    hireDate: getBasmaLocalDateIso(),
                    endDate: "", shift: "دوام كامل", salary: 0,
                    gender: "ذكر", maritalStatus: "عازب", calcMode: "ساعات",
                    workHours: hasMovements ? row.totalHours : 208,
                    workDays: hasMovements ? row.daysPresent : 30,
                    bonus: 0, deductions: 0, justifiedLeaveDays: 0,
                    biometricRegistered: true,
                    personalImg: "", idFrontImg: "", idBackImg: "", custom: "",
                    notes: "مستورد تلقائياً من جهاز البصمة ZK",
                    monthlyAttendance: {}
                };
                curComp().employees.push(emp);
                addedNew++;
            } else {
                if (hasMovements) {
                    if (emp.calcMode === "أيام") emp.workDays = row.daysPresent;
                    else emp.workHours = row.totalHours;
                }
                emp.biometricRegistered = true;
                updatedExisting++;
            }

            if (emp && dailyEntries.length > 0) {
                if (!emp.monthlyAttendance || typeof emp.monthlyAttendance !== "object") emp.monthlyAttendance = {};

                // توزيع الحركات حسب الشهر الفعلي لكل يوم (YYYY-MM) لضمان ظهورها فوراً في زر الحركة والتقارير
                const byMonth = {};
                dailyEntries.forEach(([dayKey, val]) => {
                    const ym = /^\d{4}-\d{2}/.test(dayKey) ? dayKey.slice(0, 7) : targetMonth;
                    if (!byMonth[ym]) byMonth[ym] = {};
                    byMonth[ym][dayKey] = val;
                });

                Object.entries(byMonth).forEach(([ym, daysObj]) => {
                    let totH = 0, miss = 0;
                    Object.values(daysObj).forEach(v => {
                        totH += Number(v.hours) || 0;
                        if (v.missingOut) miss++;
                    });
                    emp.monthlyAttendance[ym] = {
                        days: daysObj,
                        totalHours: Number(totH.toFixed(1)),
                        daysPresent: Object.keys(daysObj).length,
                        missingOutDays: miss,
                        updatedAt: new Date().toLocaleString("ar-SY")
                    };
                });
                savedAttCount++;
            }
        });

        recordAuditLog("رواتب وساعات", `استيراد حركات ZK (${targetMonth})`, `${addedNew} جديد | ${updatedExisting} محدث | ${savedAttCount} بحركات`, targetMonth, `الملف: ${zkSourceFileName}`);
        document.getElementById("zkDirectImportModal")?.remove();
        await persistData();
        if (typeof window.pushToCloud === "function") {
            await window.pushToCloud(true, true);
        }
        renderAllViews();
        showToast(`✅ تم حفظ ونشر حركات (${savedAttCount}) موظف لشهر (${targetMonth}) فوراً في زر الحركة والتقارير!`);
    };

    // إيقاف السحب التلقائي المؤقت أثناء فتح نافذة معاينة استيراد البصمة فقط لمنع أي تعارض
    const _v30Pull = window.pullFromCloud;
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        if (!forceApply && !showFeedback && document.getElementById("zkDirectImportModal")) {
            return false;
        }
        return await _v30Pull(showFeedback, forceApply);
    };


    // ==================== 45. حزمة الترقية v32: تثبيت زر الحركات الدائم + تلوين الأحمر لمن بلا بصمات + التعديل اليدوي السريع للدخول والخروج ====================
    function employeeHasAttendancePunches(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !emp.monthlyAttendance || typeof emp.monthlyAttendance !== "object") return false;
        const activeMonth = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const curRec = emp.monthlyAttendance[activeMonth];
        if (curRec && curRec.days && Object.keys(curRec.days).length > 0) return true;
        return false;
    }

    window.syncBasmaAttendanceButtons = function() {
        if (sessionRole === "dept_head") return;
        const tableIds = ["payrollTableBody", "dashboardQuickTable", "masterTableBody"];
        tableIds.forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb || tb.offsetParent === null) return;
            tb.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const lastTd = tr.querySelector("td:last-child");
                if (!idCell || !lastTd) return;
                const empId = idCell.textContent.trim();
                if (!empId) return;

                let actBox = lastTd.querySelector(":scope > div");
                if (!actBox) {
                    actBox = lastTd;
                }

                const hasPunches = employeeHasAttendancePunches(empId);
                const stateKey = hasPunches ? "1" : "0";
                let btn = actBox.querySelector(".btn-basma-att");
                if (!btn) {
                    btn = document.createElement("button");
                    btn.type = "button";
                    btn.setAttribute("onclick", `openEmployeeAttendanceModal('${empId.replace(/'/g, "\\'")}')`);
                    actBox.insertAdjacentElement("afterbegin", btn);
                }
                if (btn.dataset.attState === stateKey) return;
                btn.dataset.attState = stateKey;
                if (hasPunches) {
                    btn.className = "btn-basma-att";
                    btn.title = "عرض وتعديل حركات الدخول والانصراف الشهرية";
                    btn.innerHTML = "<span>🕒 الحركات</span>";
                } else {
                    btn.className = "btn-basma-att btn-basma-att-empty";
                    btn.title = "لا توجد بصمات مسجلة لهذا الشهر — اضغط للإضافة اليدوية";
                    btn.innerHTML = "<span>🔴 بلا بصمات</span>";
                }
            });
        });
    };

    // ربط تثبيت زر الحركات بكافة دوال الرسم المباشرة (الرواتب، السجل الشامل، لوحة القيادة، والعرض الشامل) حتى لا يختفي أبداً عند البحث أو الفلترة
    ["renderPayrollView", "renderMasterTable", "renderDashboard", "renderAllViews"].forEach(fnName => {
        const origFn = window[fnName];
        if (typeof origFn === "function") {
            window[fnName] = function() {
                const res = origFn.apply(this, arguments);
                try { window.syncBasmaAttendanceButtons(); } catch (e) {}
                return res;
            };
        }
    });

    // مراقب خفيف لضمان عدم اختفاء زر الحركات بعد أي تحديث DOM
    (function attachAttBtnObserver() {
        let obsTimer = null;
        const obs = new MutationObserver(() => {
            if (sessionRole === "dept_head") return;
            clearTimeout(obsTimer);
            obsTimer = setTimeout(() => {
                try { window.syncBasmaAttendanceButtons(); } catch (e) {}
            }, 60);
        });
        ["payrollTableBody", "dashboardQuickTable", "masterTableBody"].forEach(id => {
            const el = document.getElementById(id);
            if (el) obs.observe(el, { childList: true });
        });
    })();

    // التعديل اليدوي المباشر (دخول + خروج) داخل نافذة حركات الموظف
    window.renderEmpAttendanceModalBody = function(empId, ym) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const rec = emp.monthlyAttendance?.[ym] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const diff208 = Number(((rec.totalHours || 0) - 208).toFixed(1));
        const kpiBox = document.getElementById("ema_kpisBox");
        if (kpiBox) {
            kpiBox.innerHTML = `
                <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">أيام الحضور</span><b class="num-mono text-base font-black">${rec.daysPresent || 0} يوم</b></div>
                <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">إجمالي الساعات</span><b class="num-mono text-base font-black text-emerald-700">${rec.totalHours || 0} ساعة</b></div>
                <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">بصمات ناقصة</span><b class="num-mono text-base font-black ${(rec.missingOutDays || 0) > 0 ? 'text-rose-600' : ''}">${rec.missingOutDays || 0}</b></div>
                <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);"><span class="block opacity-75">الفرق عن 208 س</span><b class="num-mono text-base font-black ${diff208 >= 0 ? 'text-sky-700' : 'text-rose-600'}">${diff208 >= 0 ? '+' : ''}${diff208} س</b></div>
            `;
        }

        const safeEmpId = String(emp.id).replace(/'/g, "\\'");
        const rowsHtml = [];
        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const wd = ARABIC_WEEKDAYS[new Date(yr, mo - 1, d).getDay()];
            const dayRec = rec.days?.[ds];
            const inVal = (dayRec && dayRec.in && dayRec.in !== "—") ? dayRec.in.slice(0, 5) : "";
            const outVal = (dayRec && dayRec.out && dayRec.out !== "—") ? dayRec.out.slice(0, 5) : "";
            const fontCls = dayRec ? getAttendanceRowFontClass(dayRec) : "opacity-75";
            const statusText = dayRec
                ? (dayRec.missingOut ? "⚠️ دخول فقط (ناقصة)" : (dayRec.isNightShift ? "🌙 وردية ليلية" : "✅ حضور"))
                : "عطلة / غياب";

            rowsHtml.push(`
                <tr class="${fontCls}">
                    <td class="p-1.5 num-mono">${ds}</td>
                    <td class="p-1.5">${wd}</td>
                    <td class="p-1.5">
                        <input type="text" dir="ltr" inputmode="numeric" maxlength="5" placeholder="--:--" id="ema_in_${ds}" value="${inVal}" class="att-time-inline"
                            oninput="format24hTimeInput(this, false)" onblur="format24hTimeInput(this, true)"
                            onkeydown="if(event.key==='Enter'){ format24hTimeInput(this, true); saveEmpManualPunchDay('${safeEmpId}','${ym}','${ds}'); }">
                    </td>
                    <td class="p-1.5">
                        <input type="text" dir="ltr" inputmode="numeric" maxlength="5" placeholder="--:--" id="ema_out_${ds}" value="${outVal}" class="att-time-inline"
                            oninput="format24hTimeInput(this, false)" onblur="format24hTimeInput(this, true)"
                            onkeydown="if(event.key==='Enter'){ format24hTimeInput(this, true); saveEmpManualPunchDay('${safeEmpId}','${ym}','${ds}'); }">
                    </td>
                    <td class="p-1.5 num-mono font-black">${dayRec ? (dayRec.hours + ' س') : '0'}</td>
                    <td class="p-1.5">${statusText}</td>
                    <td class="p-1.5">
                        <div class="flex items-center justify-center gap-1">
                            <button type="button" onclick="saveEmpManualPunchDay('${safeEmpId}','${escAttrJs(ym)}','${escAttrJs(ds)}')" class="btn-lux btn-azure-primary !py-0.5 !px-2.5 !text-[10.5px]"><span>💾 حفظ</span></button>
                            ${dayRec ? `<button type="button" onclick="clearEmpManualPunchDay('${safeEmpId}','${escAttrJs(ym)}','${escAttrJs(ds)}')" class="btn-lux btn-crimson-lux !py-0.5 !px-2 !text-[10.5px]" title="مسح بصمة هذا اليوم"><span>✕</span></button>` : ''}
                        </div>
                    </td>
                </tr>
            `);
        }
        const tbody = document.getElementById("ema_tableBody");
        if (tbody) tbody.innerHTML = rowsHtml.join("");
    };

    window.saveEmpManualPunchDay = async function(empId, ym, ds) {
        ensureV10AttendanceFields();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const inEl = document.getElementById(`ema_in_${ds}`);
        const outEl = document.getElementById(`ema_out_${ds}`);
        if (inEl) format24hTimeInput(inEl, true);
        if (outEl) format24hTimeInput(outEl, true);
        const inStr = (inEl?.value || "").trim();
        const outStr = (outEl?.value || "").trim();
        const isValid24 = (s) => !s || /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
        if (!isValid24(inStr) || !isValid24(outStr)) {
            alert("⚠️ يرجى إدخال الوقت بنظام 24 ساعة صحيح (مثال: 08:30 أو 16:00 أو 00:15)");
            return;
        }

        if (!emp.monthlyAttendance || typeof emp.monthlyAttendance !== "object") emp.monthlyAttendance = {};
        if (!emp.monthlyAttendance[ym]) {
            emp.monthlyAttendance[ym] = { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        }

        if (!inStr && !outStr) {
            delete emp.monthlyAttendance[ym].days[ds];
        } else if (inStr && !outStr) {
            emp.monthlyAttendance[ym].days[ds] = {
                in: inStr, out: "—", hours: 8, missingOut: true, isNightShift: false
            };
        } else {
            const [h1, m1] = (inStr || outStr).split(":").map(Number);
            const [h2, m2] = outStr.split(":").map(Number);
            let min1 = (h1 || 0) * 60 + (m1 || 0);
            let min2 = (h2 || 0) * 60 + (m2 || 0);
            let isNight = false;
            if (min2 < min1) {
                min2 += 24 * 60;
                isNight = true;
            }
            const hrs = Number(((min2 - min1) / 60).toFixed(2));
            emp.monthlyAttendance[ym].days[ds] = {
                in: inStr || outStr,
                out: outStr,
                hours: hrs,
                missingOut: !inStr,
                isNightShift: isNight
            };
        }

        // إعادة حساب إجماليات الشهر وتحديث مسير الرواتب
        const daysObj = emp.monthlyAttendance[ym].days;
        let totH = 0, miss = 0;
        Object.values(daysObj).forEach(v => {
            totH += Number(v.hours) || 0;
            if (v.missingOut) miss++;
        });
        emp.monthlyAttendance[ym].totalHours = Number(totH.toFixed(1));
        emp.monthlyAttendance[ym].daysPresent = Object.keys(daysObj).length;
        emp.monthlyAttendance[ym].missingOutDays = miss;
        emp.monthlyAttendance[ym].updatedAt = new Date().toLocaleString("ar-SY");

        const activePayM = document.getElementById("pay_month")?.value || "";
        if (activePayM === ym) {
            if (emp.calcMode === "أيام") emp.workDays = emp.monthlyAttendance[ym].daysPresent;
            else emp.workHours = emp.monthlyAttendance[ym].totalHours;
        }

        recordAuditLog("رواتب وساعات", `تعديل بصمة يدوي (${ds})`, emp.name, emp.id, `دخول: ${inStr || '—'} | خروج: ${outStr || '—'}`);
        await persistData();
        renderEmpAttendanceModalBody(emp.id, ym);
        window.syncBasmaAttendanceButtons();
        showToast(`✅ تم حفظ بصمة يوم (${ds}) للموظف (${emp.name}) بنجاح`);
    };

    window.clearEmpManualPunchDay = async function(empId, ym, ds) {
        const inEl = document.getElementById(`ema_in_${ds}`);
        const outEl = document.getElementById(`ema_out_${ds}`);
        if (inEl) inEl.value = "";
        if (outEl) outEl.value = "";
        await window.saveEmpManualPunchDay(empId, ym, ds);
    };


    // ==================== 46. حزمة الترقية v34: عرض وإدخال البصمات بنظام 24 ساعة صريح (HH:MM) بدون ص/م ====================
    window.format24hTimeInput = function(el, finalize = false) {
        if (!el) return;
        let v = normalizeDigitsV10(el.value || "").replace(/[^\d:]/g, "");
        if (!finalize) {
            if (/^\d{4}$/.test(v)) v = v.slice(0, 2) + ":" + v.slice(2, 4);
            el.value = v.slice(0, 5);
            return;
        }
        v = v.trim();
        if (!v) { el.value = ""; return; }
        if (/^\d{3,4}$/.test(v)) {
            const p = v.padStart(4, "0");
            v = p.slice(0, 2) + ":" + p.slice(2, 4);
        } else if (/^\d{1,2}$/.test(v)) {
            v = v.padStart(2, "0") + ":00";
        } else if (/^\d{1,2}:\d{1,2}$/.test(v)) {
            const [hh, mm] = v.split(":");
            v = hh.padStart(2, "0") + ":" + mm.padStart(2, "0");
        }
        el.value = v;
    };


    // ==================== 47. حزمة الترقية v35: أخذ الدخول والخروج حرفياً من ملف البصمة (1111.xlsx) بدون أي تعديل أو عكس + حماية البصمات عند تعديل بيانات الموظف ====================
    window.zkDirectDailyMap = null;

    parseZkCalendarGridExcel = function(tableRows) {
        if (!Array.isArray(tableRows) || tableRows.length < 6) return null;
        const normCell = (v) => {
            if (v instanceof Date && !isNaN(v)) {
                const dd = String(v.getDate()).padStart(2, "0");
                const mm = String(v.getMonth() + 1).padStart(2, "0");
                const yyyy = v.getFullYear();
                return `${dd}/${mm}/${yyyy}`;
            }
            return normalizeDigitsV10(String(v ?? "")).trim();
        };
        const parseDMY = (s) => {
            const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
            if (!m) return null;
            return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 0, 0, 0, 0);
        };
        const parseHM = (s) => {
            const m = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
            if (!m) return null;
            return [Number(m[1]), Number(m[2])];
        };
        const fmtHM = (hm) => `${String(hm[0]).padStart(2, "0")}:${String(hm[1]).padStart(2, "0")}`;

        let hasCalendarMarkers = false;
        for (let i = 0; i < Math.min(40, tableRows.length); i++) {
            const joined = (tableRows[i] || []).map(normCell).join(" ");
            if (joined.includes("دخول") && joined.includes("خروج")) { hasCalendarMarkers = true; break; }
        }
        if (!hasCalendarMarkers) return null;

        const usersMap = {};
        const punches = [];
        const directDailyByUser = {};
        let curId = null;
        let curName = "";

        let r = 0;
        while (r < tableRows.length) {
            const row = (tableRows[r] || []).map(normCell);
            const c0 = row[0] || "";

            if (/^\d+$/.test(c0)) {
                let nameCand = "";
                for (let c = 1; c < Math.min(8, row.length); c++) {
                    if (row[c] && !/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(row[c])) {
                        nameCand = row[c].replace(/\./g, " ").replace(/\s+/g, " ").trim();
                        break;
                    }
                }
                if (nameCand) {
                    curId = c0;
                    curName = nameCand;
                    usersMap[curId] = curName;
                    if (!directDailyByUser[curId]) directDailyByUser[curId] = {};
                    r++;
                    continue;
                }
            }

            const dateCols = [];
            for (let c = 0; c < row.length; c++) {
                const dt = parseDMY(row[c]);
                if (dt) dateCols.push({ c, dt });
            }

            if (curId && dateCols.length >= 2 && r + 3 < tableRows.length) {
                const hdrRow = (tableRows[r + 2] || []).map(normCell);
                const timeRow = (tableRows[r + 3] || []).map(normCell);
                const hrsRow = (r + 4 < tableRows.length) ? (tableRows[r + 4] || []).map(normCell) : [];
                if (hdrRow.includes("دخول")) {
                    for (let idx = 0; idx < dateCols.length; idx++) {
                        const cStart = dateCols[idx].c;
                        const dtBase = dateCols[idx].dt;
                        const ds = formatDateYMD(dtBase);
                        const cEnd = idx + 1 < dateCols.length ? dateCols[idx + 1].c : hdrRow.length;
                        let cIn = -1, cOut = -1;
                        for (let c = cStart; c < cEnd; c++) {
                            if (hdrRow[c] === "دخول" && cIn === -1) cIn = c;
                            else if (hdrRow[c] === "خروج" && cOut === -1) cOut = c;
                        }
                        const tIn = cIn !== -1 ? parseHM(timeRow[cIn] || "") : null;
                        const tOut = cOut !== -1 ? parseHM(timeRow[cOut] || "") : null;

                        if (!tIn && !tOut) continue;

                        // قراءة الساعات من صف "الساعات" إن وجد، وإلا حسابها مباشرة من دخول وخروج نفس اليوم
                        let fileHrs = null;
                        for (let c = cStart; c < cEnd; c++) {
                            const hm = parseHM(hrsRow[c] || "");
                            if (hm) { fileHrs = Number((hm[0] + hm[1] / 60).toFixed(2)); break; }
                        }

                        let hrs = 0, isNight = false, missingOut = false;
                        if (tIn && tOut) {
                            let m1 = tIn[0] * 60 + tIn[1];
                            let m2 = tOut[0] * 60 + tOut[1];
                            if (m2 < m1) { m2 += 24 * 60; isNight = true; }
                            hrs = fileHrs !== null ? fileHrs : Number(((m2 - m1) / 60).toFixed(2));
                        } else {
                            missingOut = true;
                            hrs = fileHrs !== null ? fileHrs : 8;
                        }

                        // حفظ الحركة حرفياً كما هي في ملف جهاز البصمة بدون أي تغيير أو عكس
                        directDailyByUser[curId][ds] = {
                            in: tIn ? fmtHM(tIn) : "—",
                            out: tOut ? fmtHM(tOut) : "—",
                            hours: hrs,
                            missingOut,
                            isNightShift: isNight
                        };

                        // إضافة بصمة رمزية لاستخراج قائمة الأشهر فقط
                        const refT = tIn || tOut;
                        const dRef = new Date(dtBase.getFullYear(), dtBase.getMonth(), dtBase.getDate(), refT[0], refT[1], 0, 0);
                        punches.push({ id: curId, name: curName, ts: dRef.getTime(), dateStr: ds, monthStr: ds.slice(0, 7) });
                    }
                    r += 4;
                    continue;
                }
            }
            r++;
        }

        if (!punches.length) return null;
        return { isCalendar: true, punches, usersMap, directDailyByUser };
    };

    const _v34Recompute = window.recomputeZkImportSummary;
    window.recomputeZkImportSummary = function() {
        _v34Recompute();
        if (!window.zkDirectDailyMap || !Object.keys(window.zkDirectDailyMap).length) return;
        const selMonth = document.getElementById("zk_monthSel")?.value || "الكل";
        let changed = false;

        (zkComputedSummary || []).forEach(row => {
            const directDays = window.zkDirectDailyMap[String(row.id).trim()];
            if (!directDays) return;
            const filteredMap = {};
            let totH = 0, miss = 0;
            Object.entries(directDays).forEach(([ds, val]) => {
                if (selMonth !== "الكل" && !ds.startsWith(selMonth)) return;
                filteredMap[ds] = val;
                totH += Number(val.hours) || 0;
                if (val.missingOut) miss++;
            });
            row.dailyMap = filteredMap;
            row.daysPresent = Object.keys(filteredMap).length;
            row.totalPunches = row.daysPresent * 2;
            row.missingOutDays = miss;
            row.totalHours = Number(totH.toFixed(1));
            changed = true;
        });

        if (changed) {
            const tbody = document.getElementById("zk_previewTableBody");
            if (tbody && zkComputedSummary.length) {
                tbody.innerHTML = zkComputedSummary.map(row => `
                    <tr class="${row.isNew ? 'bg-amber-500/10' : ''}">
                        <td class="p-2"><input type="checkbox" class="zk-emp-chk w-4 h-4 accent-emerald-600" value="${row.id}" checked></td>
                        <td class="p-2">${row.isNew ? `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-amber-500/20 text-amber-800 border border-amber-400">🆕 جديد</span>` : `<span class="px-2 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/20 text-emerald-800 border border-emerald-400">✅ مطابق</span>`}</td>
                        <td class="p-2 num-mono font-black text-sky-700">${row.id}</td>
                        <td class="p-2 text-right font-extrabold">${row.name}</td>
                        <td class="p-2 num-mono font-bold">${row.daysPresent} يوم</td>
                        <td class="p-2 num-mono font-black text-emerald-700">${row.totalHours} س</td>
                        <td class="p-2 num-mono font-bold ${row.missingOutDays > 0 ? 'text-rose-600' : 'opacity-60'}">${row.missingOutDays}</td>
                        <td class="p-2 num-mono">${row.totalPunches}</td>
                    </tr>
                `).join("");
            }
        }
    };

    // تصفير خريطة الإكسل المباشرة عند استيراد ملف .dat عادي
    const _v34OpenPreview = window.openZkImportPreviewModal;
    if (typeof _v34OpenPreview === "function") {
        window.openZkImportPreviewModal = function(punches, usersMap, tabularRows) {
            if (tabularRows) window.zkDirectDailyMap = null;
            return _v34OpenPreview.apply(this, arguments);
        };
    }


    // ==================== 48. حزمة الترقية v36: التقاط مباشر من الكاميرا داخل إطار الهوية المطابق لملف التصدير بدون حفظ على الجهاز ====================
    let basmaCamStream = null;
    let basmaCamTargetType = "front";
    let basmaCamFacingMode = "environment";

    function ensureBasmaLiveCamModal() {
        if (document.getElementById("basmaLiveCamModal")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaLiveCamModal" onclick="if(event.target===this) closeBasmaLiveCam()">
                <div class="lux-card max-w-2xl w-full p-4 sm:p-5 text-right space-y-3 border-2 border-sky-400">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 id="blc_title" class="text-sm sm:text-base font-black">📷 تصوير مباشر داخل إطار الهوية</h3>
                            <p class="text-[11.5px] font-bold opacity-80">ضع البطاقة داخل الإطار المحدد تماماً — تُقص على المقاس وتُحفظ مباشرة في السجل دون حفظ أي ملف على جهازك</p>
                        </div>
                        <button type="button" onclick="closeBasmaLiveCam()" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-xs"><span>إغلاق ✕</span></button>
                    </div>

                    <div id="blc_stage" class="cam-viewport-stage">
                        <video id="blc_video" autoplay playsinline muted></video>
                        <div id="blc_guide" class="cam-guide-box-id"></div>
                        <span id="blc_badge" class="cam-corner-tag">مطابق لإطار التصدير (A4)</span>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <button type="button" onclick="switchBasmaCamFacing()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>🔄 تبديل الكاميرا</span></button>
                        <div class="flex items-center gap-2">
                            <button type="button" onclick="captureBasmaLiveCamFrame()" class="btn-lux btn-azure-primary !py-2 !px-6 !text-xs"><span>📸 التقاط داخل الإطار</span></button>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    window.openBasmaLiveCam = async function(ev, type) {
        if (ev) ev.stopPropagation();
        basmaCamTargetType = type || "front";
        ensureBasmaLiveCamModal();

        const modal = document.getElementById("basmaLiveCamModal");
        const guide = document.getElementById("blc_guide");
        const titleEl = document.getElementById("blc_title");
        const badgeEl = document.getElementById("blc_badge");

        const stageEl = document.getElementById("blc_stage");
        const labels = {
            front: "🪪 تصوير الوجه الأول للهوية داخل الإطار",
            back: "🪪 تصوير قفا الهوية داخل الإطار",
            personal: "👤 تصوير الصورة الشخصية داخل الإطار",
            civil: "📜 تصوير إخراج القيد داخل إطار ورقة A4"
        };
        if (titleEl) titleEl.innerText = labels[basmaCamTargetType] || "📷 تصوير مباشر";

        if (stageEl) {
            stageEl.classList.toggle("is-portrait-doc", basmaCamTargetType === "civil");
        }
        if (guide) {
            guide.className = (basmaCamTargetType === "personal")
                ? "cam-guide-box-personal"
                : (basmaCamTargetType === "civil" ? "cam-guide-box-civil" : "cam-guide-box-id");
        }
        if (badgeEl) {
            badgeEl.innerText = (basmaCamTargetType === "personal")
                ? "إطار الصورة الشخصية"
                : (basmaCamTargetType === "civil" ? "مطابق لإطار إخراج القيد (A4)" : "مطابق لمربع الهوية في ملف التصدير");
        }

        modal.classList.add("open");
        await startBasmaCamStream();
    };

    async function startBasmaCamStream() {
        stopBasmaCamStream();
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert("⚠️ المتصفح لا يدعم الكاميرا المباشرة هنا؛ يمكنك استخدام رفع الصورة.");
            return;
        }
        try {
            basmaCamStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: basmaCamFacingMode },
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                },
                audio: false
            });
            const vid = document.getElementById("blc_video");
            if (vid) {
                vid.srcObject = basmaCamStream;
                await vid.play().catch(() => {});
            }
        } catch (err) {
            try {
                basmaCamStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                const vid = document.getElementById("blc_video");
                if (vid) { vid.srcObject = basmaCamStream; await vid.play().catch(() => {}); }
            } catch (e2) {
                alert("⚠️ تعذر تشغيل الكاميرا — تأكد من إعطاء صلاحية الكاميرا للمتصفح.");
                closeBasmaLiveCam();
            }
        }
    }

    function stopBasmaCamStream() {
        if (basmaCamStream) {
            basmaCamStream.getTracks().forEach(t => t.stop());
            basmaCamStream = null;
        }
        const vid = document.getElementById("blc_video");
        if (vid) vid.srcObject = null;
    }

    window.closeBasmaLiveCam = function() {
        stopBasmaCamStream();
        const modal = document.getElementById("basmaLiveCamModal");
        if (modal) modal.classList.remove("open");
    };

    window.switchBasmaCamFacing = async function() {
        basmaCamFacingMode = (basmaCamFacingMode === "environment") ? "user" : "environment";
        await startBasmaCamStream();
    };

    window.captureBasmaLiveCamFrame = async function() {
        const vid = document.getElementById("blc_video");
        const stage = document.getElementById("blc_stage");
        const guide = document.getElementById("blc_guide");
        if (!vid || !vid.videoWidth || !vid.videoHeight || !stage || !guide) return;

        // حساب موقع الإطار المحدد نسبةً إلى مساحة الفيديو الظاهرة (object-cover)
        const vw = vid.videoWidth, vh = vid.videoHeight;
        const sr = stage.getBoundingClientRect();
        const gr = guide.getBoundingClientRect();

        const vidAspect = vw / vh;
        const stageAspect = sr.width / sr.height;

        let renderW, renderH, offsetX, offsetY;
        if (stageAspect > vidAspect) {
            renderW = sr.width;
            renderH = sr.width / vidAspect;
            offsetX = 0;
            offsetY = (sr.height - renderH) / 2;
        } else {
            renderH = sr.height;
            renderW = sr.height * vidAspect;
            offsetX = (sr.width - renderW) / 2;
            offsetY = 0;
        }

        const sx = Math.max(0, ((gr.left - sr.left - offsetX) / renderW) * vw);
        const sy = Math.max(0, ((gr.top - sr.top - offsetY) / renderH) * vh);
        const sw = Math.min(vw - sx, (gr.width / renderW) * vw);
        const sh = Math.min(vh - sy, (gr.height / renderH) * vh);

        let outW = 1280, outH = Math.round(1280 * (330 / 540));
        if (basmaCamTargetType === "personal") { outW = 720; outH = 720; }
        else if (basmaCamTargetType === "civil") { outW = 1120; outH = Math.round(1120 * (297 / 210)); }

        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(vid, sx, sy, sw, sh, 0, 0, outW, outH);

        const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.92);
        closeBasmaLiveCam();

        if (basmaCamTargetType === "civil") {
            tempCivilRegData = croppedDataUrl;
            if (typeof updateCivilRegPreviewUI === "function") updateCivilRegPreviewUI(croppedDataUrl);
        } else {
            if (basmaCamTargetType === "personal") tempPersonalData = croppedDataUrl;
            else if (basmaCamTargetType === "front") tempIdFrontData = croppedDataUrl;
            else if (basmaCamTargetType === "back") tempIdBackData = croppedDataUrl;
            updateMediaPreviewUI(basmaCamTargetType, croppedDataUrl);
        }
        showToast("📸 تم التقاط الصورة داخل الإطار مباشرة بدون حفظ على الجهاز");
    };

    function injectLiveCamTriggersIntoUploadZones() {
        const zones = [
            { inpId: "inp_personalFile", type: "personal", label: "📸 كاميرا" },
            { inpId: "inp_idFrontFile", type: "front", label: "📸 كاميرا" },
            { inpId: "inp_idBackFile", type: "back", label: "📸 كاميرا" },
            { inpId: "inp_civilRegFile", type: "civil", label: "📸 كاميرا" }
        ];
        zones.forEach(z => {
            const inp = document.getElementById(z.inpId);
            const zone = inp?.closest(".id-upload-zone");
            if (!zone || zone.querySelector(".blc-open-trigger")) return;
            const hdr = zone.querySelector(".flex.items-center.justify-between");
            if (hdr) {
                hdr.insertAdjacentHTML("beforeend", `
                    <button type="button" onclick="openBasmaLiveCam(event, '${z.type}')" class="blc-open-trigger px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10.5px] font-black shadow">
                        ${z.label}
                    </button>
                `);
            }
        });
    }

    const _v35InjectForm = injectExtendedFormFields;
    if (typeof injectExtendedFormFields === "function") {
        // ربط بعد التهيئة
    }
    const _v35RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v35RenderAll.apply(this, arguments);
        try { injectLiveCamTriggersIntoUploadZones(); } catch (e) {}
        return res;
    };
    setTimeout(injectLiveCamTriggersIntoUploadZones, 400);


    // ==================== 49. حزمة الترقية v37: مربع بحث برقم ID فقط بجانب زر تصاعدي في السجل الشامل (عرض فوري عند الضغط على Enter) ====================
    window.masterExactIdQuery = "";

    function injectMasterIdSearchBox() {
        const masterSec = document.getElementById("view-master");
        if (!masterSec) return;
        const sortBar = masterSec.querySelector(".basma-universal-sort-bar");
        if (!sortBar) return;
        const leftGroup = sortBar.firstElementChild;
        if (!leftGroup) return;

        let wrap = sortBar.querySelector("#masterIdOnlySearchWrap");
        if (!wrap) {
            leftGroup.classList.add("flex-wrap");
            leftGroup.insertAdjacentHTML("beforeend", `
                <div id="masterIdOnlySearchWrap" class="inline-flex items-center gap-1 mr-1">
                    <input type="text" id="masterIdOnlySearch" dir="ltr" inputmode="numeric"
                        value="${window.masterExactIdQuery || ''}"
                        placeholder="رقم ID فقط + Enter"
                        onkeydown="if(event.key==='Enter'){ event.preventDefault(); runMasterIdOnlySearch(); } else if(event.key==='Escape'){ clearMasterIdOnlySearch(); }"
                        oninput="if(!this.value.trim() && window.masterExactIdQuery){ clearMasterIdOnlySearch(); }"
                        class="lux-input num-mono !h-7 !py-0.5 !px-2.5 !text-xs font-black text-center w-36"
                        title="اكتب رقم الموظف (ID) فقط واضغط Enter لعرض بياناته فوراً">
                    <button type="button" onclick="runMasterIdOnlySearch()" class="sort-pill-btn active-sort !py-1 !px-2.5" title="بحث برقم ID">🔍</button>
                    <button type="button" id="btnClearMasterIdSearch" onclick="clearMasterIdOnlySearch()" class="sort-pill-btn !py-1 !px-2 ${window.masterExactIdQuery ? '' : 'hidden'}" title="إلغاء بحث ID">✕</button>
                </div>
            `);
        } else {
            const inp = wrap.querySelector("#masterIdOnlySearch");
            if (inp && document.activeElement !== inp) inp.value = window.masterExactIdQuery || "";
            const clr = wrap.querySelector("#btnClearMasterIdSearch");
            if (clr) clr.classList.toggle("hidden", !window.masterExactIdQuery);
        }
    }

    function applyMasterIdOnlyFilterToDOM() {
        const q = (window.masterExactIdQuery || "").trim();
        if (!q) return;
        const tbody = document.getElementById("masterTableBody");
        if (!tbody) return;
        const rows = Array.from(tbody.querySelectorAll("tr"));
        let matchCount = 0;
        rows.forEach(tr => {
            const idCell = tr.children[1];
            const cellId = normalizeDigitsV10(idCell ? idCell.innerText : "").trim();
            if (cellId === q) {
                tr.style.display = "";
                matchCount++;
            } else {
                tr.style.display = "none";
            }
        });
        if (matchCount === 0) {
            const emptyRow = document.createElement("tr");
            emptyRow.className = "master-id-empty-row";
            emptyRow.innerHTML = `<td colspan="18" class="p-4 text-center font-black text-rose-600">❌ لا يوجد موظف برقم ID (${q}) في السجل الشامل</td>`;
            tbody.appendChild(emptyRow);
        }
    }

    window.runMasterIdOnlySearch = function() {
        const inp = document.getElementById("masterIdOnlySearch");
        const raw = normalizeDigitsV10(inp ? inp.value : "").trim();
        window.masterExactIdQuery = raw;

        if (raw) {
            // إذا كان الموظف في قسم آخر أو ضمن المتوقفين أو مفلتر بفلاتر أخرى، نضبط العرض تلقائياً ليظهر فوراً
            const empMatch = (curComp().employees || []).find(e => normalizeDigitsV10(String(e.id || "")).trim() === raw);
            if (empMatch) {
                if (activeMasterFilter !== "الكل" && empMatch.mainDept !== activeMasterFilter) {
                    activeMasterFilter = "الكل";
                }
                window.basmaBarMainDept = "الكل";
                window.basmaBarSubDept = "الكل";
                window.v86BarQuickFilter = "الكل";
                const isStopped = (typeof getStatus === "function" && getStatus(empMatch.endDate) === "متوقف عن العمل");
                if (typeof window.v81MasterStatusMode !== "undefined") {
                    window.v81MasterStatusMode = isStopped ? "stopped" : "active";
                }
            }
            const quickEl = document.getElementById("masterQuickFilter");
            if (quickEl) quickEl.value = "";
        }

        renderMasterTable();
        const inpAfter = document.getElementById("masterIdOnlySearch");
        if (inpAfter) {
            inpAfter.value = window.masterExactIdQuery;
            inpAfter.focus();
            inpAfter.select();
        }
    };

    window.clearMasterIdOnlySearch = function() {
        window.masterExactIdQuery = "";
        renderMasterTable();
        const inpAfter = document.getElementById("masterIdOnlySearch");
        if (inpAfter) { inpAfter.value = ""; inpAfter.focus(); }
    };

    const _v36RenderMaster = window.renderMasterTable;
    window.renderMasterTable = function() {
        const res = _v36RenderMaster.apply(this, arguments);
        try {
            injectMasterIdSearchBox();
            applyMasterIdOnlyFilterToDOM();
        } catch (e) {}
        return res;
    };

    const _v36RenderAllV37 = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v36RenderAllV37.apply(this, arguments);
        try {
            injectMasterIdSearchBox();
            applyMasterIdOnlyFilterToDOM();
        } catch (e) {}
        return res;
    };
    setTimeout(injectMasterIdSearchBox, 450);
