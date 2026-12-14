// ==================== 05. شاشة الدخول Split-Screen، مركز القيادة، اتصل بنا، التطوير البصري v70، الإنذارات، براءة الذمة، الورديات ====================
// ==================== 63. حزمة الترقية v63: تثبيت صفحة الدخول Split-Screen ومنع استبدالها + تحديث حي للمنشأة والأقسام ====================
    const BASMA_REMEMBER_KEY = "basma_remember_login_v62";
    let v62SelectedLoginRole = "hr";

    function getSmartArabicGreetingV62() {
        const h = new Date().getHours();
        if (h >= 5 && h < 12) return "☀️ صباح الخير، أهلاً بك في";
        if (h >= 12 && h < 18) return "🌤️ طاب يومك، أهلاً بك في";
        return "🌙 مساء الخير، أهلاً بك في";
    }

    function refreshV62LoginMetaOnly() {
        const wrap = document.getElementById("basmaSplitLoginV62");
        if (!wrap) return;
        const pCfg = appData.platformConfig || {};
        const comp = curComp();
        const titleEl = document.getElementById("v62_loginPlatformName");
        const compEl = document.getElementById("v62_loginCompName");
        const ownerEl = document.getElementById("v62_loginOwnerName");
        const phoneEl = document.getElementById("v62_loginOwnerPhone");
        if (titleEl && pCfg.platformName) titleEl.innerText = pCfg.platformName;
        if (compEl && comp?.name) compEl.innerText = "🏢 " + comp.name;
        if (ownerEl && pCfg.ownerName) ownerEl.innerText = pCfg.ownerName;
        if (phoneEl && pCfg.ownerPhone) phoneEl.innerText = pCfg.ownerPhone;

        const deptSel = document.getElementById("v62DeptSelect");
        if (deptSel && comp?.departments) {
            const depts = Object.keys(comp.departments);
            const curVal = deptSel.value;
            const curOptions = Array.from(deptSel.options).map(o => o.value).join("|");
            const newOptions = depts.join("|");
            if (curOptions !== newOptions) {
                const params = new URLSearchParams(window.location.search);
                const deptParam = params.get("dept");
                deptSel.innerHTML = depts.map(d => `<option value="${d}">${'قسم ' + d}</option>`).join("");
                if (deptParam && depts.includes(deptParam)) deptSel.value = deptParam;
                else if (curVal && depts.includes(curVal)) deptSel.value = curVal;
            }
        }
    }

    function upgradeLoginScreenV62() {
        if (IS_VIP_HR_DEMO || document.body.classList.contains("basma-clean-entry-mode")) return;
        const loginCard = document.querySelector("#loginScreen > .lux-card");
        if (!loginCard) return;

        // إذا كانت الشاشة المقسمة مبنية أصلاً نحدّث البيانات النصية فقط بدون إعادة بناء أو وميض
        if (document.getElementById("basmaSplitLoginV62")) {
            refreshV62LoginMetaOnly();
            return;
        }

        const pCfg = appData.platformConfig || {};
        const params = new URLSearchParams(window.location.search);
        const deptParam = params.get("dept");
        const compName = (curComp()?.name || "مطعم أورانتس (Orontes Restaurant)").trim();
        const depts = Object.keys(curComp()?.departments || {});
        const isLockedDept = Boolean(deptParam && (depts.includes(deptParam) || deptParam.trim().length > 0));
        v62SelectedLoginRole = isLockedDept ? "dept_head" : "hr";

        let savedRem = null;
        try { savedRem = JSON.parse(localStorage.getItem(BASMA_REMEMBER_KEY) || "null"); } catch (e) {}
        if (!isLockedDept && savedRem && savedRem.role === "dept_head") {
            v62SelectedLoginRole = "dept_head";
        }

        const waSupport = `https://wa.me/963997811005?text=${encodeURIComponent("مرحباً أستاذ علاء الدين، أحتاج مساعدة في الدخول إلى منصة بصمة HR.")}`;
        const safeDepts = depts.length ? depts : (isLockedDept ? [deptParam] : ["المطبخ", "الصالة", "المحاسبة"]);

        loginCard.classList.add("basma-split-login-card");
        // نحتفظ بالمعرفين basmaStableLoginBuilt و basmaCleanDeptLoginReady لمنع أي كود قديم من استبدال الشاشة المقسمة بعد المزامنة!
        loginCard.innerHTML = `
            <div id="basmaStableLoginBuilt">
                <span id="basmaCleanDeptLoginReady" class="hidden"></span>
                <div id="basmaSplitLoginV62" class="basma-split-grid" dir="rtl">
                    <!-- الجانب الأيمن: نموذج تسجيل الدخول المنظّم -->
                    <div class="basma-split-form-pane text-right">
                        <div class="space-y-4">
                            <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: rgba(2,132,199,0.2);">
                                <div>
                                    <div class="text-[11.5px] font-extrabold text-sky-700">${getSmartArabicGreetingV62()}</div>
                                    <h1 id="v62_loginPlatformName" class="text-2xl font-black basma-gold-title mt-0.5">${pCfg.platformName || "منصة بصمة"}</h1>
                                    <div id="v62_loginCompName" class="text-xs font-bold text-slate-600 mt-0.5">🏢 ${compName}</div>
                                </div>
                                <div class="basma-oval-emblem sm-emblem md:hidden">${BASMA_OVAL_FP_SVG}</div>
                            </div>

                            <!-- تبديل نوع الدخول (الإدارة العامة / رئيس قسم) -->
                            <div class="${isLockedDept ? 'hidden' : ''}">
                                <div class="basma-role-switch">
                                    <button type="button" id="v62RoleBtnHr" onclick="setV62LoginRole('hr')" class="basma-role-btn ${v62SelectedLoginRole === 'hr' ? 'role-active' : ''}">🛡️ الإدارة العامة (HR)</button>
                                    <button type="button" id="v62RoleBtnDept" onclick="setV62LoginRole('dept_head')" class="basma-role-btn ${v62SelectedLoginRole === 'dept_head' ? 'role-active' : ''}">👥 رئيس قسم</button>
                                </div>
                            </div>

                            <!-- شارة القسم المثبّت عند الدخول من رابط قسم مخصص -->
                            ${isLockedDept ? `
                            <div class="p-3 rounded-xl border-2 border-sky-400 bg-sky-50 text-center">
                                <div class="text-[11px] font-bold text-sky-700">بوابة الدخول المخصصة لرئيس القسم</div>
                                <div class="text-base font-black text-slate-900 mt-0.5">📂 قسم ${deptParam}</div>
                            </div>` : ''}

                            <!-- اختيار القسم عند وضع رئيس قسم -->
                            <div id="v62DeptPickerWrap" class="${(v62SelectedLoginRole === 'dept_head' && !isLockedDept) ? '' : 'hidden'} space-y-1.5">
                                <label class="block text-xs font-extrabold text-slate-700">📂 اختر القسم:</label>
                                <select id="v62DeptSelect" class="w-full lux-input !h-10 font-extrabold text-xs">
                                    ${safeDepts.map(d => `<option value="${d}" ${(isLockedDept ? d === deptParam : savedRem?.dept === d) ? 'selected' : ''}>قسم ${d}</option>`).join("")}
                                </select>
                            </div>

                            <!-- حقل كلمة المرور مع زر العين -->
                            <div class="space-y-1.5">
                                <label id="loginPassLabel" class="block text-xs font-extrabold text-slate-700">
                                    ${isLockedDept ? `🔒 كلمة سر رئيس قسم (${deptParam}):` : (v62SelectedLoginRole === 'dept_head' ? '🔒 كلمة سر رئيس القسم:' : '🔒 كلمة مرور مدير الموارد البشرية (HR):')}
                                </label>
                                <div class="relative">
                                    <input type="password" id="loginPass" value="${savedRem?.remember && savedRem?.pass ? savedRem.pass : ''}"
                                        placeholder="أدخل كلمة المرور السرية..." autocomplete="off"
                                        class="w-full lux-input !h-12 !pl-11 num-mono font-black text-center text-base tracking-widest"
                                        onkeydown="if(event.key==='Enter') handleV62LoginClick()">
                                    <button type="button" id="v62ToggleEye" onclick="toggleV62PassVisibility()" class="basma-pass-eye-btn" title="إظهار / إخفاء كلمة المرور">👁️</button>
                                </div>
                                <p id="loginError" class="text-rose-600 text-xs font-extrabold mt-1 hidden text-center">❌ كلمة المرور غير صحيحة! يرجى التأكد والمحاولة مرة أخرى.</p>
                            </div>

                            <!-- تذكرني + شارة التشفير -->
                            <div class="flex items-center justify-between gap-2 text-xs">
                                <label class="inline-flex items-center gap-2 cursor-pointer select-none font-bold text-slate-700">
                                    <input type="checkbox" id="v62RememberChk" ${savedRem?.remember ? 'checked' : ''} class="w-4 h-4 accent-sky-600 rounded">
                                    <span>تذكرني على هذا الجهاز</span>
                                </label>
                                <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-300">🔐 اتصال مشفّر</span>
                            </div>

                            <!-- زر الدخول مع مؤشر التحميل -->
                            <button type="button" id="v62SubmitLoginBtn" onclick="handleV62LoginClick()" class="w-full py-3.5 btn-lux btn-azure-primary text-sm font-black">
                                <span id="v62LoginBtnText">🚀 تسجيل الدخول إلى المنظومة</span>
                            </button>
                        </div>

                        <!-- الشريط السفلي الهادئ -->
                        <div class="basma-login-footer-bar">
                            <span class="inline-flex items-center gap-1.5 text-emerald-700">
                                <span class="basma-live-dot"></span>
                                <span>سحابة Supabase متصلة</span>
                            </span>
                            <div class="flex items-center gap-2">
                                <button type="button" onclick="installPWAApp()" class="text-sky-700 hover:underline font-extrabold bg-transparent border-0 cursor-pointer text-[11px]">📲 تثبيت التطبيق</button>
                                <span class="opacity-40">|</span>
                                <button type="button" onclick="openBasmaContactAboutModal()" class="text-amber-700 hover:underline font-extrabold bg-transparent border-0 cursor-pointer text-[11px]">👤 عن المطور واتصل بنا</button>
                                <span class="opacity-40">|</span>
                                <a href="${waSupport}" target="_blank" rel="noopener noreferrer" class="text-emerald-700 hover:underline font-extrabold text-[11px] no-underline">💬 الدعم الفني</a>
                            </div>
                        </div>
                    </div>

                    <!-- الجانب الأيسر: لوحة الهوية والميزات (تظهر على الحاسوب وتختفي على الموبايل) -->
                    <div class="basma-split-showcase-pane text-right">
                        <div class="flex items-center justify-between gap-2">
                            <span class="px-3 py-1 rounded-full text-[10.5px] font-black" style="background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.55);color:#fde68a;">BASMA ERP • CLOUD HR</span>
                            <span id="v62_loginOwnerPhone" class="text-[11px] font-bold num-mono opacity-85" dir="ltr">${pCfg.ownerPhone || OWNER_PHONE}</span>
                        </div>

                        <div class="my-auto py-4 space-y-4">
                            <div class="flex items-center gap-3.5">
                                <div class="basma-oval-emblem" style="width:52px;height:68px;">${BASMA_OVAL_FP_SVG}</div>
                                <div>
                                    <div class="text-xl font-black" style="color:#ffffff;">منظومة الموارد البشرية الذكية</div>
                                    <div class="text-xs font-bold mt-0.5" style="color:#bae6fd;">إدارة متكاملة للكادر، البصمة، والرواتب في مكان واحد</div>
                                </div>
                            </div>

                            <div class="space-y-2.5">
                                <div class="basma-showcase-feat">
                                    <span class="basma-showcase-icon">👆</span>
                                    <div>
                                        <div class="text-xs font-black" style="color:#ffffff;">معالجة بصمات ZKTeco والورديات الليلية</div>
                                        <div class="text-[11px] opacity-85">استيراد مباشر لملفات البصمة الخام مع ربط تلقائي لبصمات ما بعد منتصف الليل.</div>
                                    </div>
                                </div>
                                <div class="basma-showcase-feat">
                                    <span class="basma-showcase-icon">💰</span>
                                    <div>
                                        <div class="text-xs font-black" style="color:#ffffff;">مسير رواتب ذكي (208 ساعة / 30 يوم)</div>
                                        <div class="text-[11px] opacity-85">احتساب تلقائي للإضافي (1.5x)، السلف، الإجازات، وكشوفات واتساب فورية.</div>
                                    </div>
                                </div>
                                <div class="basma-showcase-feat">
                                    <span class="basma-showcase-icon">🪪</span>
                                    <div>
                                        <div class="text-xs font-black" style="color:#ffffff;">أرشفة الهويات وإضبارة العمل الرسمية PDF</div>
                                        <div class="text-[11px] opacity-85">توليد عقود العمل وإضبارة الموظف بدقة عالية مع مزامنة شاملة لملفات Excel.</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="pt-3 border-t flex items-center justify-between text-[11px]" style="border-color:rgba(125,211,252,0.2);">
                            <span style="color:#bae6fd;">إدارة وملكية: <b id="v62_loginOwnerName" style="color:#fde68a;">${pCfg.ownerName || OWNER_NAME}</b></span>
                            <span style="color:#7dd3fc;">مزامنة فورية آمنة ☁️</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    window.setV62LoginRole = function(role) {
        v62SelectedLoginRole = role;
        const btnHr = document.getElementById("v62RoleBtnHr");
        const btnDept = document.getElementById("v62RoleBtnDept");
        const picker = document.getElementById("v62DeptPickerWrap");
        const lbl = document.getElementById("loginPassLabel");
        if (btnHr) btnHr.classList.toggle("role-active", role === "hr");
        if (btnDept) btnDept.classList.toggle("role-active", role === "dept_head");
        if (picker) picker.classList.toggle("hidden", role !== "dept_head");
        if (lbl) lbl.innerText = role === "dept_head" ? "🔒 كلمة سر رئيس القسم:" : "🔒 كلمة مرور مدير الموارد البشرية (HR):";
        document.getElementById("loginPass")?.focus();
    };

    window.toggleV62PassVisibility = function() {
        const inp = document.getElementById("loginPass");
        const btn = document.getElementById("v62ToggleEye");
        if (!inp) return;
        const isPass = inp.type === "password";
        inp.type = isPass ? "text" : "password";
        if (btn) btn.innerText = isPass ? "🙈" : "👁️";
    };

    window.handleV62LoginClick = async function() {
        const btn = document.getElementById("v62SubmitLoginBtn");
        const txt = document.getElementById("v62LoginBtnText");
        const passVal = document.getElementById("loginPass")?.value.trim() || "";
        const remChk = document.getElementById("v62RememberChk")?.checked;
        const selDept = document.getElementById("v62DeptSelect")?.value || "";

        if (!passVal) {
            document.getElementById("loginPass")?.focus();
            return;
        }

        if (btn) btn.disabled = true;
        if (txt) txt.innerText = "⏳ جاري التحقق والمزامنة مع السحابة...";

        try {
            // إذا اختار المستخدم تبويب «رئيس قسم» وحدد قسماً بعينه نتحقق من كلمة سر ذلك القسم أولاً بدقة
            if (v62SelectedLoginRole === "dept_head" && !urlLockedDept && selDept) {
                await window.pullFromCloud(false, true);
                const comp = curComp();
                const expectedP = typeof normalizeAuthPassword === "function"
                    ? normalizeAuthPassword(comp?.deptPasswords?.[selDept] || "")
                    : String(comp?.deptPasswords?.[selDept] || "").trim();
                const enteredP = typeof normalizeAuthPassword === "function"
                    ? normalizeAuthPassword(passVal)
                    : passVal;
                const adminP = typeof normalizeAuthPassword === "function"
                    ? normalizeAuthPassword(appData.adminPass || "2026")
                    : String(appData.adminPass || "2026").trim();

                if ((expectedP && enteredP === expectedP) || enteredP === adminP) {
                    sessionRole = "dept_head";
                    sessionDept = selDept;
                    dhActiveSubView = "list";
                    isMasterOwnerSession = false;
                    if (typeof completeUnifiedLogin === "function") {
                        completeUnifiedLogin(`مرحباً بك، رئيس قسم (${selDept})`);
                    } else {
                        await attemptLogin();
                    }
                } else {
                    await attemptLogin();
                }
            } else {
                await attemptLogin();
            }

            if (isLoggedIn) {
                if (remChk) {
                    try { localStorage.setItem(BASMA_REMEMBER_KEY, JSON.stringify({ remember: true, role: v62SelectedLoginRole, dept: selDept, pass: passVal })); } catch (e) {}
                } else {
                    try { localStorage.removeItem(BASMA_REMEMBER_KEY); } catch (e) {}
                }
            }
        } finally {
            if (btn) btn.disabled = false;
            if (txt) txt.innerText = "🚀 تسجيل الدخول إلى المنظومة";
        }
    };

    // ربط renderAllViews لتحديث اسم المنشأة والأقسام داخل الشاشة المقسمة بسلاسة دون استبدالها أبداً
    const _v63OrigRenderAll = window.renderAllViews;
    if (typeof _v63OrigRenderAll === "function") {
        window.renderAllViews = function() {
            const res = _v63OrigRenderAll.apply(this, arguments);
            if (!IS_VIP_HR_DEMO) upgradeLoginScreenV62();
            return res;
        };
    }


    // ==================== 64. حزمة الترقية v64: مركز القيادة التنفيذي (إداري / مالي / قانوني / نظرة شاملة) ====================
    const BASMA_PILLAR_STORAGE_KEY = "basma_active_dash_pillar_v64";
    let basmaActiveDashPillar = "admin";
    try {
        const savedP = localStorage.getItem(BASMA_PILLAR_STORAGE_KEY);
        if (["admin", "finance", "legal", "all"].includes(savedP)) basmaActiveDashPillar = savedP;
    } catch (e) {}

    function computeDashboardPillarStatsV64() {
        const comp = curComp() || { employees: [], departments: {}, hrAlerts: [] };
        const emps = comp.employees || [];
        const depts = Object.keys(comp.departments || {});
        const alerts = comp.hrAlerts || [];
        const unreadAlerts = alerts.filter(a => !a.read).length;
        const curMonth = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();

        let activeEmps = [], stoppedEmps = [], minorsU18 = [], minorsU15 = [];
        let missingDocs = [], unregisteredBio = [], missingPunchEmps = [], leaveAlertEmps = [];
        let totalBase = 0, totalNet = 0, totalOvertimeAndBonus = 0, totalDeductAndShort = 0;
        let totalAdvDed = 0, totalOtPayOnly = 0, totalBonusOnly = 0;
        let compliancePoints = 0, complianceMax = 0;

        const deptMap = {};
        depts.forEach(d => { deptMap[d] = { name: d, total: 0, active: 0, net: 0, base: 0 }; });

        emps.forEach(e => {
            const st = getStatus(e.endDate);
            const age = calcAge(e.dob);
            const isAct = (st === "على رأس عمله");
            if (!deptMap[e.mainDept]) deptMap[e.mainDept] = { name: e.mainDept || "غير مصنف", total: 0, active: 0, net: 0, base: 0 };
            deptMap[e.mainDept].total++;

            if (isAct) {
                activeEmps.push(e);
                deptMap[e.mainDept].active++;
                const p = calculateEmployeePayroll(e);
                totalBase += p.base || 0;
                totalNet += p.netSalary || 0;
                totalOtPayOnly += p.overtimePay || 0;
                totalBonusOnly += p.bonus || 0;
                totalOvertimeAndBonus += (p.overtimePay || 0) + (p.bonus || 0);
                totalAdvDed += p.manualDed || 0;
                totalDeductAndShort += (p.shortageDed || 0) + (p.manualDed || 0);
                deptMap[e.mainDept].net += p.netSalary || 0;
                deptMap[e.mainDept].base += p.base || 0;

                if (age !== "" && age < 15) minorsU15.push({ emp: e, age });
                else if (age !== "" && age >= 15 && age < 18) minorsU18.push({ emp: e, age });

                if (e.biometricRegistered === false) unregisteredBio.push(e);

                // فحص بصمات الخروج الناقصة لهذا الشهر
                const ma = (e.monthlyAttendance || {})[curMonth] || {};
                const daysObj = (ma && ma.days) ? ma.days : ma;
                let missOutCnt = 0;
                if (daysObj && typeof daysObj === "object") {
                    Object.values(daysObj).forEach(d => { if (d && d.missingOut) missOutCnt++; });
                }
                if (missOutCnt > 0) missingPunchEmps.push({ emp: e, count: missOutCnt });

                // فحص الامتثال القانوني والوثائق
                const missingList = [];
                complianceMax += 5;
                if (String(e.natId || "").trim().length >= 5) compliancePoints++; else missingList.push("الرقم الوطني");
                if (String(e.hireDate || "").trim()) compliancePoints++; else missingList.push("تاريخ التعيين");
                if (String(e.dob || "").trim()) compliancePoints++; else missingList.push("تاريخ الميلاد");
                if (e.idFrontImg || e.idBackImg) compliancePoints++; else missingList.push("صورة الهوية");
                if (e.personalImg) compliancePoints++; else missingList.push("الصورة الشخصية");
                if (missingList.length > 0) missingDocs.push({ emp: e, missing: missingList });

                // متابعة رصيد الإجازات المأجورة (15 يوماً)
                const usedL = Number(e.justifiedLeaveDays) || 0;
                if (usedL >= 12) leaveAlertEmps.push({ emp: e, used: usedL, excess: Math.max(0, Number((usedL - 15).toFixed(2))) });
            } else {
                stoppedEmps.push(e);
            }
        });

        const stabilityPct = emps.length ? Math.round((activeEmps.length / emps.length) * 100) : 100;
        const compliancePct = complianceMax > 0 ? Math.round((compliancePoints / complianceMax) * 100) : 100;
        const deptFinanceList = Object.values(deptMap).sort((a, b) => b.net - a.net);

        return {
            emps, activeEmps, stoppedEmps, depts, unreadAlerts, curMonth,
            minorsU18, minorsU15, missingDocs, unregisteredBio, missingPunchEmps, leaveAlertEmps,
            totalBase, totalNet, totalOvertimeAndBonus, totalDeductAndShort, totalAdvDed, totalOtPayOnly, totalBonusOnly,
            stabilityPct, compliancePct, deptFinanceList
        };
    }

    function ensureExecutivePillarHubDOMV64() {
        const dash = document.getElementById("view-dashboard");
        if (!dash) return false;
        dash.classList.add("v64-hub-active");

        if (!document.getElementById("basmaExecPulseBar")) {
            const hubShellHTML = `
                <!-- شريط النبض التنفيذي العلوي -->
                <div id="basmaExecPulseBar" class="space-y-3 no-print">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-2">
                            <span class="v64-section-badge">🏛️ مركز القيادة والحوكمة التنفيذية</span>
                            <span id="v64_compLabel" class="text-xs font-extrabold opacity-80"></span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" id="v64PrivacyBtn" onclick="toggleBasmaPrivacyMode(); updateV64PrivacyBtnText();" class="btn-lux btn-dark-lux !py-1 !px-3.5 !text-xs">
                                <span>🙈 إخفاء الأرقام</span>
                            </button>
                            <button type="button" onclick="switchTab('form')" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-xs">
                                <span>➕ إضافة موظف</span>
                            </button>
                        </div>
                    </div>

                    <div class="v64-pulse-strip">
                        <div class="v64-pulse-card" style="--pulse-accent:#0284c7;">
                            <div>
                                <span class="text-[11px] font-bold opacity-75 block">الكادر النشط والاستقرار</span>
                                <div class="flex items-baseline gap-2 mt-0.5">
                                    <b id="v64_pulseActive" class="text-2xl num-mono font-black text-sky-600">0</b>
                                    <span id="v64_pulseTotalSub" class="text-[11px] font-bold opacity-75">من 0</span>
                                </div>
                                <span id="v64_pulseStab" class="text-[10.5px] font-extrabold text-cyan-700">الاستقرار: 0%</span>
                            </div>
                            <span class="v64-pulse-icon">👥</span>
                        </div>

                        <div class="v64-pulse-card" style="--pulse-accent:#059669;">
                            <div>
                                <span class="text-[11px] font-bold opacity-75 block">كتلة صافي الرواتب النشطة</span>
                                <b id="v64_pulseNet" class="text-lg md:text-xl num-mono font-black text-emerald-700 block mt-0.5 basma-fin-sensitive">0</b>
                                <span class="text-[10.5px] font-bold opacity-75">ل.س شهرياً (بعد الإضافي والسلف)</span>
                            </div>
                            <span class="v64-pulse-icon">💰</span>
                        </div>

                        <div class="v64-pulse-card cursor-pointer" onclick="openAlertsModal()" style="--pulse-accent:#f59e0b;" title="اضغط لفتح سجل تنبيهات الأقسام">
                            <div>
                                <span class="text-[11px] font-bold opacity-75 block">تنبيهات رؤساء الأقسام</span>
                                <div class="flex items-baseline gap-2 mt-0.5">
                                    <b id="v64_pulseAlerts" class="text-2xl num-mono font-black text-amber-600">0</b>
                                    <span class="text-[11px] font-bold opacity-75">غير مقروء</span>
                                </div>
                                <span class="text-[10.5px] font-extrabold text-sky-700">اضغط لعرض السجل ⬅️</span>
                            </div>
                            <span class="v64-pulse-icon">🔔</span>
                        </div>

                        <div class="v64-pulse-card cursor-pointer" onclick="setBasmaDashPillarV64('legal')" style="--pulse-accent:#7c3aed;" title="اضغط لفتح المحور القانوني">
                            <div>
                                <span class="text-[11px] font-bold opacity-75 block">نسبة الجاهزية القانونية</span>
                                <div class="flex items-baseline gap-2 mt-0.5">
                                    <b id="v64_pulseLegalPct" class="text-2xl num-mono font-black text-purple-700">100%</b>
                                    <span id="v64_pulseLegalSub" class="text-[10.5px] font-bold opacity-75">ملفات مكتملة</span>
                                </div>
                                <div class="w-28 h-1.5 rounded-full bg-slate-300/60 mt-1 overflow-hidden">
                                    <div id="v64_pulseLegalBar" class="h-full rounded-full bg-emerald-500" style="width:100%;"></div>
                                </div>
                            </div>
                            <span class="v64-pulse-icon">⚖️</span>
                        </div>
                    </div>
                </div>

                <!-- محوّل المحاور الثلاثة التفاعلي + نظرة شاملة -->
                <div id="basmaPillarSwitcher" class="v64-pillar-switcher no-print">
                    <button type="button" id="v64BtnPillar_admin" onclick="setBasmaDashPillarV64('admin')" class="v64-pillar-card">
                        <div class="flex items-center gap-3">
                            <span class="v64-pillar-icon">🏢</span>
                            <div>
                                <div class="text-sm font-black">المحور الإداري والتشغيلي</div>
                                <div class="v64-pillar-sub text-[11px] font-bold opacity-75">الأقسام، التنبيهات، البصمة، والتقييمات</div>
                            </div>
                        </div>
                        <span id="v64Dot_admin" class="v64-pillar-dot v64-dot-info">نشط</span>
                    </button>

                    <button type="button" id="v64BtnPillar_finance" onclick="setBasmaDashPillarV64('finance')" class="v64-pillar-card">
                        <div class="flex items-center gap-3">
                            <span class="v64-pillar-icon">💰</span>
                            <div>
                                <div class="text-sm font-black">المحور المالي والرواتب</div>
                                <div class="v64-pillar-sub text-[11px] font-bold opacity-75">توزيع الرواتب، الإضافي 1.5x، والسلف</div>
                            </div>
                        </div>
                        <span id="v64Dot_finance" class="v64-pillar-dot v64-dot-ok">متوازن</span>
                    </button>

                    <button type="button" id="v64BtnPillar_legal" onclick="setBasmaDashPillarV64('legal')" class="v64-pillar-card">
                        <div class="flex items-center gap-3">
                            <span class="v64-pillar-icon">⚖️</span>
                            <div>
                                <div class="text-sm font-black">المحور القانوني والامتثال</div>
                                <div class="v64-pillar-sub text-[11px] font-bold opacity-75">القاصرون، الوثائق، إضبارة العمل، والإجازات</div>
                            </div>
                        </div>
                        <span id="v64Dot_legal" class="v64-pillar-dot v64-dot-ok">جاهز</span>
                    </button>

                    <button type="button" id="v64BtnPillar_all" onclick="setBasmaDashPillarV64('all')" class="v64-pillar-card v64-overview-btn" title="عرض المحاور الثلاثة معاً في صفحة واحدة">
                        <span class="text-lg">🌐</span>
                        <span class="text-xs font-black">نظرة شاملة</span>
                    </button>
                </div>

                <!-- حاوية المحور الإداري -->
                <div id="pillarPaneAdmin" class="v64-pillar-pane space-y-4">
                    <div id="v64AdminQuickStats" class="grid grid-cols-2 md:grid-cols-4 gap-3"></div>
                </div>

                <!-- حاوية المحور المالي -->
                <div id="pillarPaneFinance" class="v64-pillar-pane space-y-4"></div>

                <!-- حاوية المحور القانوني -->
                <div id="pillarPaneLegal" class="v64-pillar-pane space-y-4">
                    <div id="v64LegalDynamicContent" class="space-y-4"></div>
                </div>
            `;

            const greet = document.getElementById("basmaGreetingBanner");
            if (greet) greet.insertAdjacentHTML("afterend", hubShellHTML);
            else dash.insertAdjacentHTML("afterbegin", hubShellHTML);
        }

        // تنظيم وتوزيع بطاقات لوحة القيادة الأصلية تلقائياً داخل محورها المناسب بدون أي فقدان أو تكرار
        const adminPane = document.getElementById("pillarPaneAdmin");
        const legalPane = document.getElementById("pillarPaneLegal");

        if (adminPane) {
            const alertsBanner = document.getElementById("dashLatestAlertText")?.closest(".lux-card");
            if (alertsBanner && alertsBanner.parentElement !== adminPane) {
                adminPane.prepend(alertsBanner);
            }
            const eomPanel = document.getElementById("basmaEmpOfMonthPanel");
            if (eomPanel && eomPanel.parentElement !== adminPane) {
                adminPane.appendChild(eomPanel);
            }
            const deptCard = document.getElementById("deptCardsGrid")?.closest(".lux-card");
            if (deptCard && deptCard.parentElement !== adminPane) {
                adminPane.appendChild(deptCard);
            }
            const quickTableCard = document.getElementById("dashboardQuickTable")?.closest(".lux-card");
            if (quickTableCard && quickTableCard.parentElement !== adminPane) {
                adminPane.appendChild(quickTableCard);
            }
        }

        if (legalPane) {
            const radarPanel = document.getElementById("basmaSmartRadarPanel");
            if (radarPanel && radarPanel.parentElement !== legalPane) {
                legalPane.appendChild(radarPanel);
            }
        }

        return true;
    }

    window.updateV64PrivacyBtnText = function() {
        const btn = document.getElementById("v64PrivacyBtn");
        if (!btn) return;
        const isHidden = document.body.classList.contains("basma-privacy-blur");
        btn.innerHTML = isHidden ? `<span>👁️ إظهار الأرقام</span>` : `<span>🙈 إخفاء الأرقام</span>`;
    };

    window.setBasmaDashPillarV64 = function(pillar) {
        if (!["admin", "finance", "legal", "all"].includes(pillar)) pillar = "admin";
        basmaActiveDashPillar = pillar;
        try { localStorage.setItem(BASMA_PILLAR_STORAGE_KEY, pillar); } catch (e) {}

        ["admin", "finance", "legal", "all"].forEach(k => {
            document.getElementById("v64BtnPillar_" + k)?.classList.toggle("pillar-active", k === pillar);
        });

        const pAdmin = document.getElementById("pillarPaneAdmin");
        const pFin = document.getElementById("pillarPaneFinance");
        const pLeg = document.getElementById("pillarPaneLegal");
        if (pAdmin) pAdmin.classList.toggle("pane-hidden", pillar !== "admin" && pillar !== "all");
        if (pFin) pFin.classList.toggle("pane-hidden", pillar !== "finance" && pillar !== "all");
        if (pLeg) pLeg.classList.toggle("pane-hidden", pillar !== "legal" && pillar !== "all");
    };

    function renderExecutivePillarHubV64() {
        if (sessionRole !== "hr") return;
        if (!ensureExecutivePillarHubDOMV64()) return;

        const st = computeDashboardPillarStatsV64();
        const compName = curComp()?.name || "";

        // 1. تحديث شريط النبض التنفيذي
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
        setTxt("v64_compLabel", compName);
        setTxt("v64_pulseActive", st.activeEmps.length);
        setTxt("v64_pulseTotalSub", `من ${st.emps.length} مسجل`);
        setTxt("v64_pulseStab", `نسبة الاستقرار: ${st.stabilityPct}%`);
        setTxt("v64_pulseNet", st.totalNet.toLocaleString());
        setTxt("v64_pulseAlerts", st.unreadAlerts);
        setTxt("v64_pulseLegalPct", `${st.compliancePct}%`);
        setTxt("v64_pulseLegalSub", st.missingDocs.length === 0 ? "جميع الملفات مكتملة" : `${st.missingDocs.length} ملف يحتاج استكمال`);

        const legBar = document.getElementById("v64_pulseLegalBar");
        if (legBar) {
            legBar.style.width = `${st.compliancePct}%`;
            legBar.style.background = st.compliancePct >= 85 ? "#10b981" : (st.compliancePct >= 60 ? "#f59e0b" : "#e11d48");
        }
        updateV64PrivacyBtnText();

        // 2. تحديث نقاط الإشعار الذكية على بطاقات المحاور
        const dotAdmin = document.getElementById("v64Dot_admin");
        if (dotAdmin) {
            const adminIssues = st.unreadAlerts + st.unregisteredBio.length + st.missingPunchEmps.length;
            if (adminIssues > 0) {
                dotAdmin.className = "v64-pillar-dot v64-dot-info";
                dotAdmin.innerText = `${adminIssues} متابعة`;
            } else {
                dotAdmin.className = "v64-pillar-dot v64-dot-ok";
                dotAdmin.innerText = "منضبط ✓";
            }
        }
        const dotFin = document.getElementById("v64Dot_finance");
        if (dotFin) {
            if (st.totalDeductAndShort > 0 || st.totalOvertimeAndBonus > 0) {
                dotFin.className = "v64-pillar-dot v64-dot-warn";
                dotFin.innerText = `${st.activeEmps.length} راتب`;
            } else {
                dotFin.className = "v64-pillar-dot v64-dot-ok";
                dotFin.innerText = `${st.activeEmps.length} راتب`;
            }
        }
        const dotLegal = document.getElementById("v64Dot_legal");
        if (dotLegal) {
            const legalAlerts = st.missingDocs.length + st.minorsU18.length + st.minorsU15.length + st.leaveAlertEmps.length;
            if (st.minorsU15.length > 0 || st.missingDocs.length > 0) {
                dotLegal.className = "v64-pillar-dot v64-dot-danger";
                dotLegal.innerText = `${legalAlerts} ملاحظة`;
            } else if (legalAlerts > 0) {
                dotLegal.className = "v64-pillar-dot v64-dot-warn";
                dotLegal.innerText = `${legalAlerts} تنبيه`;
            } else {
                dotLegal.className = "v64-pillar-dot v64-dot-ok";
                dotLegal.innerText = "100% جاهز";
            }
        }

        // 3. محتوى مؤشرات المحور الإداري
        const adminStatsEl = document.getElementById("v64AdminQuickStats");
        if (adminStatsEl) {
            const bioRegCount = st.activeEmps.length - st.unregisteredBio.length;
            adminStatsEl.innerHTML = `
                <div class="lux-card p-3.5 border-r-4 border-r-sky-500">
                    <span class="text-[11px] font-bold opacity-75 block">إجمالي الأقسام والكادر</span>
                    <div class="text-xl num-mono font-black text-sky-600 mt-0.5">${st.emps.length} <span class="text-xs font-bold opacity-75">في ${st.depts.length} أقسام</span></div>
                </div>
                <div class="lux-card p-3.5 border-r-4 border-r-emerald-500">
                    <span class="text-[11px] font-bold opacity-75 block">مسجلو جهاز البصمة</span>
                    <div class="text-xl num-mono font-black text-emerald-600 mt-0.5">${bioRegCount} <span class="text-xs font-bold opacity-75">نشط (${st.unregisteredBio.length} بلا بصمة)</span></div>
                </div>
                <div class="lux-card p-3.5 border-r-4 border-r-amber-500">
                    <span class="text-[11px] font-bold opacity-75 block">بصمات خروج ناقصة (${st.curMonth})</span>
                    <div class="text-xl num-mono font-black text-amber-600 mt-0.5">${st.missingPunchEmps.length} <span class="text-xs font-bold opacity-75">موظف</span></div>
                </div>
                <div class="lux-card p-3.5 border-r-4 border-r-rose-500">
                    <span class="text-[11px] font-bold opacity-75 block">المتوقفون عن العمل</span>
                    <div class="text-xl num-mono font-black text-rose-600 mt-0.5">${st.stoppedEmps.length} <span class="text-xs font-bold opacity-75">ملف أرشيفي</span></div>
                </div>
            `;
        }

        // 4. محتوى المحور المالي والرواتب
        const finPane = document.getElementById("pillarPaneFinance");
        if (finPane) {
            const maxDeptNet = Math.max(1, ...st.deptFinanceList.map(d => d.net));
            const topFinEmps = st.activeEmps
                .map(e => ({ emp: e, p: calculateEmployeePayroll(e) }))
                .filter(x => x.p.overtimePay > 0 || x.p.bonus > 0 || x.p.manualDed > 0 || x.p.shortageDed > 0)
                .sort((a, b) => (b.p.overtimePay + b.p.bonus + b.p.manualDed) - (a.p.overtimePay + a.p.bonus + a.p.manualDed))
                .slice(0, 8);

            finPane.innerHTML = `
                <div class="lux-card p-4 flex flex-wrap items-center justify-between gap-3 border-r-4 border-r-emerald-500">
                    <div>
                        <h3 class="text-sm font-black">💰 لوحة القيادة المالية والرواتب — دورة (${st.curMonth})</h3>
                        <p class="text-[11.5px] font-bold opacity-75 mt-0.5">تحليل فوري للكتلة المالية، الساعات الإضافية (1.5x)، السلف، وتوزيع الرواتب على الأقسام</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="switchTab('payroll')" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs"><span>💰 مسير الرواتب (208 س / 30 يوم)</span></button>
                        <button type="button" onclick="if(typeof openCashDenominationsModal==='function') openCashDenominationsModal()" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs"><span>💵 فئات النقد</span></button>
                        <button type="button" onclick="if(typeof openCloseMonthModal==='function') openCloseMonthModal()" class="btn-lux btn-crimson-lux !py-1.5 !px-3.5 !text-xs"><span>🔒 إغلاق وأرشفة الشهر</span></button>
                        <button type="button" onclick="exportPayrollExcel()" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>📥 تصدير Excel المالي</span></button>
                    </div>
                </div>

                <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                    <div class="lux-card p-4 border-r-4 border-r-sky-500">
                        <span class="text-xs font-bold opacity-75 block">إجمالي الرواتب الأساسية</span>
                        <b class="text-xl num-mono font-black text-sky-700 block mt-1 basma-fin-sensitive">${st.totalBase.toLocaleString()}</b>
                        <span class="text-[11px] font-bold opacity-70">ل.س (${st.activeEmps.length} موظف نشط)</span>
                    </div>
                    <div class="lux-card p-4 border-r-4 border-r-emerald-500">
                        <span class="text-xs font-bold opacity-75 block">الإضافي (1.5x) والمكافآت</span>
                        <b class="text-xl num-mono font-black text-emerald-700 block mt-1 basma-fin-sensitive">+${st.totalOvertimeAndBonus.toLocaleString()}</b>
                        <span class="text-[11px] font-bold opacity-70">إضافي: ${st.totalOtPayOnly.toLocaleString()} | مكافآت: ${st.totalBonusOnly.toLocaleString()}</span>
                    </div>
                    <div class="lux-card p-4 border-r-4 border-r-rose-500">
                        <span class="text-xs font-bold opacity-75 block">السلف وحسم نقص الساعات</span>
                        <b class="text-xl num-mono font-black text-rose-600 block mt-1 basma-fin-sensitive">-${st.totalDeductAndShort.toLocaleString()}</b>
                        <span class="text-[11px] font-bold opacity-70">سلف وخصومات مباشرة: ${st.totalAdvDed.toLocaleString()}</span>
                    </div>
                    <div class="lux-card p-4 border-r-4 border-r-amber-500" style="background:linear-gradient(135deg, rgba(254,243,199,0.35), var(--card-bg)) !important;">
                        <span class="text-xs font-bold opacity-80 block">صافي الرواتب المستحقة للدفع</span>
                        <b class="text-xl num-mono font-black text-amber-700 block mt-1 basma-fin-sensitive">${st.totalNet.toLocaleString()}</b>
                        <span class="text-[11px] font-extrabold opacity-75">ليرة سورية مستحقة</span>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <!-- توزيع الكتلة المالية على الأقسام -->
                    <div class="lg:col-span-7 lux-card p-4 space-y-3">
                        <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                            <h4 class="text-sm font-black">📊 توزيع كتلة الرواتب على الأقسام</h4>
                            <button type="button" onclick="switchTab('stats')" class="text-xs font-extrabold text-sky-700 hover:underline">التحليل الكامل ⬅️</button>
                        </div>
                        <div class="space-y-2.5">
                            ${st.deptFinanceList.map(d => {
                                const sharePct = st.totalNet > 0 ? Math.round((d.net / st.totalNet) * 100) : 0;
                                const barW = Math.max(4, Math.round((d.net / maxDeptNet) * 100));
                                const avgSal = d.active > 0 ? Math.round(d.net / d.active) : 0;
                                return `
                                <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                                        <span class="font-black">${d.name} <span class="opacity-70 font-bold">(${d.active} نشط)</span></span>
                                        <span class="num-mono font-black text-sky-700 basma-fin-sensitive">${d.net.toLocaleString()} ل.س <span class="text-[10.5px] opacity-75">(${sharePct}%)</span></span>
                                    </div>
                                    <div class="w-full h-2.5 rounded-full bg-slate-300/60 overflow-hidden">
                                        <div class="h-full rounded-full" style="width:${barW}%;background:linear-gradient(90deg,#0284c7,#38bdf8,#10b981);"></div>
                                    </div>
                                    <div class="text-[10.5px] font-bold opacity-70 mt-1 basma-fin-sensitive">متوسط صافي الراتب بالقسم: ${avgSal.toLocaleString()} ل.س</div>
                                </div>`;
                            }).join("") || `<p class="text-xs text-center py-4 opacity-70">لا توجد بيانات رواتب بعد.</p>`}
                        </div>
                    </div>

                    <!-- أحدث السلف والإضافي والحسميات -->
                    <div class="lg:col-span-5 lux-card p-4 space-y-3">
                        <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                            <h4 class="text-sm font-black">💳 متابعة السلف والإضافي هذا الشهر</h4>
                            <span class="text-[11px] font-extrabold opacity-75">${topFinEmps.length} حركة نشطة</span>
                        </div>
                        <div class="space-y-2 max-h-[320px] overflow-y-auto">
                            ${topFinEmps.length ? topFinEmps.map(({ emp, p }) => `
                                <div class="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div>
                                        <div class="font-black">${emp.name} <span class="num-mono opacity-70">#${emp.id}</span></div>
                                        <div class="text-[11px] font-bold mt-0.5 flex flex-wrap gap-2 basma-fin-sensitive">
                                            ${(p.overtimePay + p.bonus) > 0 ? `<span class="text-emerald-700">+${(p.overtimePay + p.bonus).toLocaleString()} إضافي</span>` : ''}
                                            ${(p.manualDed + p.shortageDed) > 0 ? `<span class="text-rose-600">-${(p.manualDed + p.shortageDed).toLocaleString()} سلف/حسم</span>` : ''}
                                        </div>
                                    </div>
                                    <button type="button" onclick="openQuickFinanceModal('${escAttrJs(emp.id)}')" class="btn-basma-advance !py-1 !px-2.5 !text-[10.5px]"><span>💳 تعديل</span></button>
                                </div>
                            `).join("") : `<div class="text-center py-8 text-xs font-bold opacity-70">✅ لا توجد سلف أو حسميات أو إضافي مسجل حتى الآن.</div>`}
                        </div>
                    </div>
                </div>
            `;
        }

        // 5. محتوى المحور القانوني والامتثال
        const legDyn = document.getElementById("v64LegalDynamicContent");
        if (legDyn) {
            const allMinors = [...st.minorsU15.map(x => ({ ...x, badge: "تحت 15 سنة", cls: "bg-emerald-100 text-emerald-800 border-emerald-400" })), ...st.minorsU18.map(x => ({ ...x, badge: "قاصر (15-17)", cls: "bg-amber-100 text-amber-800 border-amber-400" }))];

            legDyn.innerHTML = `
                <div class="lux-card p-4 flex flex-wrap items-center justify-between gap-3 border-r-4 border-r-purple-600">
                    <div>
                        <h3 class="text-sm font-black">⚖️ المحور القانوني والامتثال العمالي وتجهيز التفتيش</h3>
                        <p class="text-[11.5px] font-bold opacity-75 mt-0.5">رقابة القاصرين، استكمال الوثائق والهويات، توليد إضبارة العمل الرسمية PDF، ومتابعة الإجازات وبراءة الذمة</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="px-3 py-1 rounded-full text-xs font-black ${st.compliancePct >= 85 ? 'bg-emerald-100 text-emerald-800 border border-emerald-400' : 'bg-amber-100 text-amber-800 border border-amber-400'}">
                            مؤشر الامتثال القانوني: ${st.compliancePct}%
                        </span>
                        <button type="button" onclick="switchTab('reports')" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>📄 التقارير الرسمية للتفتيش</span></button>
                    </div>
                </div>

                <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div class="lux-card p-3.5 border-r-4 border-r-purple-500">
                        <span class="text-[11px] font-bold opacity-75 block">ملفات بها وثائق ناقصة</span>
                        <b class="text-2xl num-mono font-black ${st.missingDocs.length ? 'text-rose-600' : 'text-emerald-600'}">${st.missingDocs.length}</b>
                    </div>
                    <div class="lux-card p-3.5 border-r-4 border-r-amber-500">
                        <span class="text-[11px] font-bold opacity-75 block">قاصرون (15 - 17 سنة)</span>
                        <b class="text-2xl num-mono font-black text-amber-600">${st.minorsU18.length}</b>
                    </div>
                    <div class="lux-card p-3.5 border-r-4 border-r-emerald-500">
                        <span class="text-[11px] font-bold opacity-75 block">أحداث تحت 15 سنة</span>
                        <b class="text-2xl num-mono font-black text-emerald-600">${st.minorsU15.length}</b>
                    </div>
                    <div class="lux-card p-3.5 border-r-4 border-r-rose-500">
                        <span class="text-[11px] font-bold opacity-75 block">متوقفون (لبراءة الذمة)</span>
                        <b class="text-2xl num-mono font-black text-rose-600">${st.stoppedEmps.length}</b>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <!-- تدقيق الوثائق الناقصة وإصدار إضبارة العمل -->
                    <div class="lg:col-span-7 lux-card p-4 space-y-3">
                        <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                            <h4 class="text-sm font-black">🪪 تدقيق الوثائق وإضبارة العمل الرسمية PDF</h4>
                            <span class="text-[11px] font-extrabold opacity-75">${st.missingDocs.length ? `${st.missingDocs.length} بحاجة لاستكمال` : '✅ جميع الوثائق مكتملة'}</span>
                        </div>
                        <div class="space-y-2 max-h-[300px] overflow-y-auto">
                            ${(st.missingDocs.length ? st.missingDocs.slice(0, 12) : st.activeEmps.slice(0, 6).map(e => ({ emp: e, missing: [] }))).map(({ emp, missing }) => `
                                <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div>
                                        <div class="font-black">${emp.name} <span class="num-mono opacity-70">#${emp.id}</span> — <span class="opacity-80">${emp.mainDept}</span></div>
                                        <div class="text-[11px] font-bold mt-0.5 ${missing.length ? 'text-rose-600' : 'text-emerald-700'}">
                                            ${missing.length ? `⚠️ ينقصه: ${missing.join("، ")}` : "✅ الوثائق الأساسية مكتملة وجاهزة للتفتيش"}
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-1.5">
                                        <button type="button" onclick="loadEmployeeToForm('${escAttrJs(emp.id)}')" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[10.5px]"><span>✏️ استكمال</span></button>
                                        <button type="button" onclick="if(typeof generateWorkDossierPdf==='function') generateWorkDossierPdf('${escAttrJs(emp.id)}')" class="btn-basma-dossier !py-1 !px-2.5 !text-[10.5px]"><span>📁 إضبارة PDF</span></button>
                                    </div>
                                </div>
                            `).join("")}
                        </div>
                    </div>

                    <!-- القاصرون + الإجازات المأجورة + براءة الذمة -->
                    <div class="lg:col-span-5 space-y-4">
                        <div class="lux-card p-4 space-y-2.5">
                            <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                                <h4 class="text-sm font-black">🛡️ رقابة القاصرين والأحداث (تحت 18 سنة)</h4>
                                <span class="text-[11px] font-black">${allMinors.length}</span>
                            </div>
                            ${allMinors.length ? `<div class="space-y-2 max-h-[150px] overflow-y-auto">${allMinors.map(m => `
                                <div class="p-2 rounded-xl border flex items-center justify-between gap-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div>
                                        <b class="block">${m.emp.name} <span class="num-mono opacity-70">#${m.emp.id}</span></b>
                                        <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-black border mt-0.5 ${m.cls}">${m.badge} — ${m.age} سنة</span>
                                    </div>
                                    <button type="button" onclick="loadEmployeeToForm('${m.emp.id}')" class="btn-lux btn-azure-primary !py-1 !px-2.5 !text-[10.5px]"><span>ملف</span></button>
                                </div>
                            `).join("")}</div>` : `<p class="text-xs font-bold text-emerald-700 py-2">✅ لا يوجد قاصرون تحت 18 سنة على رأس عملهم حالياً.</p>`}
                        </div>

                        <div class="lux-card p-4 space-y-2.5">
                            <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                                <h4 class="text-sm font-black">🌴 الإجازات المأجورة (15 يوم) وبراءة الذمة</h4>
                            </div>
                            <div class="space-y-2 text-xs">
                                ${st.leaveAlertEmps.length ? st.leaveAlertEmps.slice(0, 4).map(x => `
                                    <div class="p-2 rounded-lg border flex items-center justify-between gap-2" style="background:rgba(139,92,246,0.1);border-color:rgba(139,92,246,0.35);">
                                        <span><b>${x.emp.name}</b>: استهلك <b class="num-mono">${x.used}</b> يوم ${x.excess > 0 ? `(تجاوز ${x.excess} يوم)` : '(اقترب من الحد)'}</span>
                                        <button type="button" onclick="openJustifiedLeaveModal('${x.emp.id}')" class="btn-basma-leave !py-0.5 !px-2 !text-[10px]"><span>إجازة</span></button>
                                    </div>
                                `).join("") : `<div class="text-emerald-700 font-bold">✅ جميع أرصدة الإجازات السنوية ضمن الحد القانوني (15 يوماً).</div>`}
                                ${st.stoppedEmps.length ? `
                                    <div class="pt-2 border-t" style="border-color:var(--border-col);">
                                        <div class="font-extrabold text-rose-600 mb-1.5">📌 أحدث المتوقفين عن العمل (للمتابعة وبراءة الذمة):</div>
                                        ${st.stoppedEmps.slice(0, 4).map(e => `
                                            <div class="flex items-center justify-between py-1 border-b last:border-b-0" style="border-color:var(--border-col);">
                                                <span><b>${e.name}</b> <span class="opacity-70">(${e.mainDept})</span></span>
                                                <span class="num-mono text-[11px] font-bold text-rose-600">${e.endDate || 'متوقف'}</span>
                                            </div>
                                        `).join("")}
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }

        // تطبيق المحور المختار حالياً
        setBasmaDashPillarV64(basmaActiveDashPillar);
    }

    // ربط renderDashboard و renderAllViews لضمان التحديث الفوري لمركز القيادة التنفيذي
    const _v64OrigRenderDashboard = window.renderDashboard;
    if (typeof _v64OrigRenderDashboard === "function") {
        window.renderDashboard = function() {
            const res = _v64OrigRenderDashboard.apply(this, arguments);
            renderExecutivePillarHubV64();
            return res;
        };
    }
    const _v64OrigRenderAll = window.renderAllViews;
    if (typeof _v64OrigRenderAll === "function") {
        window.renderAllViews = function() {
            const res = _v64OrigRenderAll.apply(this, arguments);
            if (sessionRole === "hr") renderExecutivePillarHubV64();
            return res;
        };
    }


    // ==================== 65. حزمة الترقية v65: صفحة عن المطور واتصل بنا الاحترافية مع الصورة الشخصية ====================
    const BASMA_DEV_AVATAR_V65 = "data:image/jpeg;base64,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";
    const BASMA_DEV_CONTACT_V65 = {
        name: "علاء الدين العبود",
        nameEn: "Alaa Aldin Alabboud",
        title: "مؤسس ومطوّر «منصة بصمة HR» — خبير الإدارة والمحاسبة والموارد البشرية والسلامة المهنية",
        location: "حماة — الجمهورية العربية السورية",
        phone: "0997811005",
        whatsapp: "963997811005",
        email: "alaa@basma-hr.com",
        infoEmail: "info@basma-hr.com",
        supportEmail: "support@basma-hr.com",
        telegramHandle: "@Alaaalaboud",
        telegramUrl: "https://t.me/Alaaalaboud",
        facebookUrl: "https://www.facebook.com/share/14wfmrJ8p65/"
    };

    function ensureBasmaContactModalDOMV65() {
        if (document.getElementById("basmaContactAboutModal")) return;
        const c = BASMA_DEV_CONTACT_V65;
        const waDirect = `https://wa.me/${c.whatsapp}?text=${encodeURIComponent("السلام عليكم أستاذ علاء الدين، تواصلت معك من خلال «منصة بصمة HR» للاستفسار حول المنصة والتعاون.")}`;

        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaContactAboutModal" dir="rtl" onclick="if(event.target===this) closeBasmaContactAboutModal()">
                <div class="v65-contact-shell text-right">
                    <!-- الترويسة العلوية الفخمة بالصورة الشخصية -->
                    <div class="v65-hero-banner">
                        <button type="button" onclick="closeBasmaContactAboutModal()" class="v65-close-btn" title="إغلاق">✕</button>
                        <div class="flex flex-col sm:flex-row items-center sm:items-center gap-5">
                            <div class="v65-avatar-frame">
                                <img src="${BASMA_DEV_AVATAR_V65}" alt="${c.name}">
                                <span class="v65-verified-pill" title="المؤسس والمطور المعتمد">✓</span>
                            </div>
                            <div class="text-center sm:text-right space-y-1.5 flex-1">
                                <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                    <span class="px-3 py-0.5 rounded-full text-[10.5px] font-black" style="background:rgba(251,191,36,0.22);border:1px solid rgba(251,191,36,0.6);color:#fde68a;">مؤسس ومطوّر منصة بصمة HR</span>
                                    <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold" style="background:rgba(56,189,248,0.18);border:1px solid rgba(125,211,252,0.4);color:#bae6fd;">📍 ${c.location}</span>
                                </div>
                                <h2 class="text-2xl md:text-3xl font-black" style="color:#ffffff !important;">${c.name} <span class="text-sm font-bold opacity-75 num-mono" dir="ltr">(${c.nameEn})</span></h2>
                                <p class="text-xs md:text-sm font-bold" style="color:#bae6fd !important;">${c.title}</p>
                                <p class="text-xs leading-relaxed opacity-90 pt-1 max-w-2xl" style="color:#e2e8f0 !important;">
                                    أجمع بين الخبرة الميدانية العملية في الإدارة العامة والمحاسبة والموارد البشرية والامتثال لقانون العمل، وبين تطوير الأنظمة السحابية الذكية. صُمّمت «منصة بصمة HR» من واقع احتياجات المنشآت الفعلية لتقديم منظومة متكاملة تربط البصمة والرواتب والأرشفة القانونية بدقة وموثوقية عالية.
                                </p>
                            </div>
                        </div>
                    </div>

                    <!-- المحتوى الرئيسي -->
                    <div class="p-5 md:p-6 space-y-5">
                        <!-- نبذة الخبرات والمؤهلات -->
                        <div>
                            <h3 class="text-sm font-black text-sky-900 mb-3 flex items-center gap-2">
                                <span>🎖️</span><span>الخبرات والمؤهلات المهنية</span>
                            </h3>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                <div class="v65-cred-card">
                                    <div class="font-black text-sky-900 mb-1">📊 الإدارة والمحاسبة والموارد البشرية</div>
                                    <p class="font-bold text-slate-600 leading-relaxed">مدير محاسبة معتمد (الجمعية السورية للمعلوماتية)، خبرة عملية في إدارة المنشآت والموارد البشرية، مسيرات الرواتب، الجرد، وأنظمة البصمة.</p>
                                </div>
                                <div class="v65-cred-card" style="border-right-color:#7c3aed;">
                                    <div class="font-black text-purple-900 mb-1">⚖️ التأهيل القانوني والأكاديمي</div>
                                    <p class="font-bold text-slate-600 leading-relaxed">دراسة الحقوق (الجامعة الافتراضية السورية) وإدارة الأعمال (جامعة الناس الأمريكية)، والامتثال لأحكام قانون العمل السوري رقم 17 لعام 2010.</p>
                                </div>
                                <div class="v65-cred-card" style="border-right-color:#059669;">
                                    <div class="font-black text-emerald-900 mb-1">💻 تطوير الأنظمة والأتمتة الذكية</div>
                                    <p class="font-bold text-slate-600 leading-relaxed">تصميم وتطوير منصات الويب وتطبيقات الأتمتة (JavaScript, Python, Excel VBA) وربط أجهزة ZKTeco السحابية وحلول الذكاء الاصطناعي.</p>
                                </div>
                                <div class="v65-cred-card" style="border-right-color:#d97706;">
                                    <div class="font-black text-amber-900 mb-1">🛡️ السلامة المهنية والإعلام الرقمي</div>
                                    <p class="font-bold text-slate-600 leading-relaxed">شهادات معتمدة في السلامة والصحة المهنية والإسعاف الأولي، التسويق الرقمي (Google)، والإعلام الرقمي (Reuters)، والعمل مع المنظمات الإنسانية.</p>
                                </div>
                            </div>
                        </div>

                        <!-- قنوات التواصل المباشرة + نموذج اطلب نسختك -->
                        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t" style="border-color:rgba(2,132,199,0.2);">
                            <!-- قنوات التواصل -->
                            <div class="lg:col-span-5 space-y-2.5">
                                <h3 class="text-sm font-black text-sky-900 mb-2">📱 قنوات التواصل المباشر</h3>

                                <a href="${waDirect}" target="_blank" rel="noopener noreferrer" class="v65-channel-btn">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#22c55e,#16a34a);">💬</span>
                                        <div>
                                            <div class="font-black text-slate-900">واتساب مباشر</div>
                                            <div class="text-[11px] num-mono text-emerald-700" dir="ltr">${c.phone}</div>
                                        </div>
                                    </div>
                                    <span class="text-[11px] font-black text-emerald-700">مراسلة ⬅️</span>
                                </a>

                                <div class="v65-channel-btn" onclick="copyContactValueV65('${escAttrJs(c.phone)}', 'رقم الهاتف')">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#0ea5e9,#0284c7);">📞</span>
                                        <div>
                                            <div class="font-black text-slate-900">اتصال هاتفي</div>
                                            <div class="text-[11px] num-mono text-sky-700" dir="ltr">${c.phone}</div>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-1.5" onclick="event.stopPropagation()">
                                        <a href="tel:+${c.whatsapp}" class="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[10.5px] font-black no-underline">اتصال</a>
                                        <button type="button" onclick="copyContactValueV65('${escAttrJs(c.phone)}', 'رقم الهاتف')" class="px-2 py-1 rounded-full bg-slate-200 text-slate-800 text-[10.5px] font-black border-0 cursor-pointer">نسخ</button>
                                    </div>
                                </div>

                                <a href="${c.telegramUrl}" target="_blank" rel="noopener noreferrer" class="v65-channel-btn">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#38bdf8,#0284c7);">✈️</span>
                                        <div>
                                            <div class="font-black text-slate-900">تيليغرام (Telegram)</div>
                                            <div class="text-[11px] num-mono text-sky-700" dir="ltr">${c.telegramHandle}</div>
                                        </div>
                                    </div>
                                    <span class="text-[11px] font-black text-sky-700">فتح ⬅️</span>
                                </a>

                                <a href="${c.facebookUrl}" target="_blank" rel="noopener noreferrer" class="v65-channel-btn">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#2563eb,#1d4ed8);">📘</span>
                                        <div>
                                            <div class="font-black text-slate-900">فيسبوك (Facebook)</div>
                                            <div class="text-[11px] text-blue-700">الصفحة الشخصية الرسمية</div>
                                        </div>
                                    </div>
                                    <span class="text-[11px] font-black text-blue-700">زيارة ⬅️</span>
                                </a>

                                <div class="v65-channel-btn" onclick="copyContactValueV65('${escAttrJs(c.infoEmail)}', 'البريد العام والاستفسارات')">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#0ea5e9,#0284c7);">📩</span>
                                        <div>
                                            <div class="font-black text-slate-900">الاستفسارات والمبيعات</div>
                                            <div class="text-[11px] num-mono text-sky-800" dir="ltr">${c.infoEmail}</div>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-1.5" onclick="event.stopPropagation()">
                                        <a href="mailto:${c.infoEmail}" class="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[10.5px] font-black no-underline">إرسال</a>
                                        <button type="button" onclick="copyContactValueV65('${escAttrJs(c.infoEmail)}', 'بريد الاستفسارات')" class="px-2 py-1 rounded-full bg-slate-200 text-slate-800 text-[10.5px] font-black border-0 cursor-pointer">نسخ</button>
                                    </div>
                                </div>

                                <div class="v65-channel-btn" onclick="copyContactValueV65('${escAttrJs(c.supportEmail)}', 'بريد الدعم الفني')">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#10b981,#059669);">🛠️</span>
                                        <div>
                                            <div class="font-black text-slate-900">الدعم الفني للعملاء</div>
                                            <div class="text-[11px] num-mono text-emerald-800" dir="ltr">${c.supportEmail}</div>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-1.5" onclick="event.stopPropagation()">
                                        <a href="mailto:${c.supportEmail}" class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10.5px] font-black no-underline">إرسال</a>
                                        <button type="button" onclick="copyContactValueV65('${escAttrJs(c.supportEmail)}', 'بريد الدعم الفني')" class="px-2 py-1 rounded-full bg-slate-200 text-slate-800 text-[10.5px] font-black border-0 cursor-pointer">نسخ</button>
                                    </div>
                                </div>

                                <div class="v65-channel-btn" onclick="copyContactValueV65('${escAttrJs(c.email)}', 'البريد المباشر للإدارة')">
                                    <div class="flex items-center gap-2.5">
                                        <span class="v65-channel-icon" style="background:linear-gradient(135deg,#f59e0b,#d97706);">✉️</span>
                                        <div>
                                            <div class="font-black text-slate-900">الإدارة والمؤسّس مباشرة</div>
                                            <div class="text-[11px] num-mono text-amber-800" dir="ltr">${c.email}</div>
                                        </div>
                                    </div>
                                    <div class="flex items-center gap-1.5" onclick="event.stopPropagation()">
                                        <a href="mailto:${c.email}" class="px-2.5 py-1 rounded-full bg-amber-600 text-white text-[10.5px] font-black no-underline">إرسال</a>
                                        <button type="button" onclick="copyContactValueV65('${escAttrJs(c.email)}', 'البريد المباشر للمؤسس')" class="px-2 py-1 rounded-full bg-slate-200 text-slate-800 text-[10.5px] font-black border-0 cursor-pointer">نسخ</button>
                                    </div>
                                </div>
                            </div>

                            <!-- نموذج اطلب نسختك الذكي -->
                            <div class="lg:col-span-7 p-4 rounded-2xl border space-y-3" style="background:#f4faff;border-color:rgba(2,132,199,0.28);">
                                <div>
                                    <h3 class="text-sm font-black text-sky-900">🚀 اطلب نسختك المخصصة أو أرسل استفسارك</h3>
                                    <p class="text-[11.5px] font-bold text-slate-600 mt-0.5">املأ البيانات التالية لإرسال رسالة منسّقة مباشرة عبر واتساب أو البريد الإلكتروني:</p>
                                </div>
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                    <div>
                                        <label class="block font-extrabold text-slate-700 mb-1">الاسم / اسم المنشأة *:</label>
                                        <input type="text" id="c65_org" placeholder="مثال: شركة النور / أحمد المحمد" class="w-full lux-input">
                                    </div>
                                    <div>
                                        <label class="block font-extrabold text-slate-700 mb-1">عدد الموظفين التقريبي:</label>
                                        <select id="c65_size" class="w-full lux-input">
                                            <option value="أقل من 20 موظف">أقل من 20 موظف</option>
                                            <option value="من 20 إلى 50 موظف">من 20 إلى 50 موظف</option>
                                            <option value="من 50 إلى 150 موظف">من 50 إلى 150 موظف</option>
                                            <option value="أكثر من 150 موظف">أكثر من 150 موظف</option>
                                            <option value="استفسار عام / استشارة">استفسار عام / استشارة</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="text-xs">
                                    <label class="block font-extrabold text-slate-700 mb-1">وجهة البريد عند الإرسال بالإيميل:</label>
                                    <select id="c65_emailTarget" class="w-full lux-input font-bold" dir="ltr">
                                        <option value="info@basma-hr.com">info@basma-hr.com — الاستفسارات والمبيعات</option>
                                        <option value="support@basma-hr.com">support@basma-hr.com — الدعم الفني</option>
                                        <option value="alaa@basma-hr.com">alaa@basma-hr.com — المؤسّس والإدارة مباشرة</option>
                                    </select>
                                </div>
                                <div class="text-xs">
                                    <label class="block font-extrabold text-slate-700 mb-1">الرسالة أو المطلوب *:</label>
                                    <textarea id="c65_msg" rows="3" placeholder="اكتب استفسارك، ملاحظاتك حول المنصة، أو تفاصيل النسخة المطلوبة لمنشأتك..." class="w-full lux-input !p-3"></textarea>
                                </div>
                                <div class="flex flex-wrap items-center gap-2.5 pt-1">
                                    <button type="button" onclick="sendContactInquiryV65('wa')" class="flex-1 btn-lux btn-emerald-wa !py-2.5 text-xs font-black">
                                        <span>💬 إرسال الطلب عبر واتساب فوراً</span>
                                    </button>
                                    <button type="button" onclick="sendContactInquiryV65('email')" class="btn-lux btn-ocean-royal !py-2.5 !px-4 text-xs font-black">
                                        <span>✉️ إرسال عبر الإيميل</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    window.openBasmaContactAboutModal = function() {
        ensureBasmaContactModalDOMV65();
        const modal = document.getElementById("basmaContactAboutModal");
        if (modal) modal.classList.add("open");
    };

    window.closeBasmaContactAboutModal = function() {
        const modal = document.getElementById("basmaContactAboutModal");
        if (modal) modal.classList.remove("open");
    };

    window.copyContactValueV65 = function(val, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(val).then(() => showToast(`📋 تم نسخ ${label} (${val})`)).catch(() => prompt("انسخ:", val));
        } else {
            prompt("انسخ:", val);
        }
    };

    window.sendContactInquiryV65 = function(channel) {
        const org = (document.getElementById("c65_org")?.value || "").trim() || "زائر عبر منصة بصمة HR";
        const size = document.getElementById("c65_size")?.value || "";
        const msg = (document.getElementById("c65_msg")?.value || "").trim() || "أرغب بالاستفسار عن منصة بصمة HR وإمكانية تخصيص نسخة لمنشأتنا.";
        const c = BASMA_DEV_CONTACT_V65;
        const fullText = `السلام عليكم أستاذ علاء الدين،\nتواصلت معك من صفحة (اتصل بنا) في «منصة بصمة HR»:\n━━━━━━━━━━━━━━\n• الاسم / المنشأة: ${org}\n• حجم الكادر: ${size}\n• الرسالة: ${msg}\n━━━━━━━━━━━━━━`;

        if (channel === "email") {
            const targetEmail = (document.getElementById("c65_emailTarget")?.value || c.infoEmail || c.email).trim();
            const subj = `استفسار عبر منصة بصمة HR — ${org}`;
            window.location.href = `mailto:${targetEmail}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(fullText)}`;
        } else {
            window.open(`https://wa.me/${c.whatsapp}?text=${encodeURIComponent(fullText)}`, "_blank", "noopener,noreferrer");
        }
        showToast("✅ تم تجهيز رسالتك وإرسالها بنجاح");
    };

    document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && document.getElementById("basmaContactAboutModal")?.classList.contains("open")) {
            closeBasmaContactAboutModal();
        }
    });


    // ==================== 70. حزمة التطوير البصري الشامل v70 على أساس v65 (جميع التطويرات الـ 7) ====================
    let v70ProfileActiveTab = "admin"; // admin | finance | leaves | docs

    // ---- (6) مبدل الوضع النهاري البلوري / الليلي الملكي ----
    window.syncV70ThemeButton = function() {
        const btn = document.getElementById("v70ThemeToggleBtn");
        if (!btn) return;
        const isDark = document.documentElement.getAttribute("data-theme") === "midnight-azure";
        btn.innerHTML = isDark ? `<span>☀️ النهاري</span>` : `<span>🌙 الليلي</span>`;
        btn.title = isDark ? "التبديل إلى الوضع النهاري البلوري" : "التبديل إلى الوضع الليلي الملكي";
    };

    window.toggleBasmaDayNightV70 = function() {
        const isDark = document.documentElement.getAttribute("data-theme") === "midnight-azure";
        const nextTheme = isDark ? "mist-sky" : "midnight-azure";
        window.changeTheme(nextTheme);
        showToast(nextTheme === "midnight-azure" ? "🌙 تم تفعيل الوضع الليلي الملكي" : "☀️ تم تفعيل الوضع النهاري البلوري");
    };

    function ensureThemeToggleButtonV70() {
        const hdrCtrl = document.getElementById("hrHeaderControls");
        if (hdrCtrl && !document.getElementById("v70ThemeToggleBtn")) {
            hdrCtrl.insertAdjacentHTML("beforeend", `
                <button type="button" id="v70ThemeToggleBtn" onclick="toggleBasmaDayNightV70()"></button>
            `);
        }
        window.syncV70ThemeButton();
    }

    // ---- (2) التلوين السياقي للشريط العلوي بدون شريط جانبي ----
    function setupContextualTopNavV70() {
        const navTabs = document.getElementById("hrNavTabs");
        if (!navTabs || navTabs.hasAttribute("data-v70-grouped")) return;
        navTabs.setAttribute("data-v70-grouped", "1");

        const tDash = document.getElementById("tab-dashboard");
        const tForm = document.getElementById("tab-form");
        const tSearch = document.getElementById("tab-search");
        const tMaster = document.getElementById("tab-master");
        const tPayroll = document.getElementById("tab-payroll");
        const tStats = document.getElementById("tab-stats");
        const tReports = document.getElementById("tab-reports");
        const tContact = document.getElementById("tab-contact-v65");

        const makeSep = () => {
            const s = document.createElement("span");
            s.className = "v70-nav-sep";
            return s;
        };

        // ترتيب منطقي في 3 مجموعات واضحة مع فواصل رفيعة: الإداري | المالي | القانوني
        const ordered = [tDash, tMaster, tForm, tSearch, makeSep(), tPayroll, tStats, makeSep(), tReports, makeSep(), tContact].filter(Boolean);
        ordered.forEach(el => navTabs.appendChild(el));

        // إضافة شارة السياق الحي بجانب أزرار المزامنة في الشريط العلوي
        const navEl = navTabs.closest("nav");
        const rightGroup = navEl ? navEl.lastElementChild : null;
        if (rightGroup && !document.getElementById("v70NavContextPill")) {
            rightGroup.insertAdjacentHTML("afterbegin", `
                <span id="v70NavContextPill" class="v70-ctx-pill no-print">
                    <span class="v70-ctx-dot"></span>
                    <span id="v70NavContextText">الوضع الإداري</span>
                </span>
            `);
        }
    }

    function updateContextualThemeV70(explicitCtx = null) {
        let ctx = explicitCtx;
        if (!ctx) {
            const isVis = (id) => { const el = document.getElementById("view-" + id); return el && !el.classList.contains("hidden"); };
            if (isVis("payroll") || isVis("stats")) ctx = "finance";
            else if (isVis("reports")) ctx = "legal";
            else if (isVis("dashboard")) {
                if (basmaActiveDashPillar === "finance") ctx = "finance";
                else if (basmaActiveDashPillar === "legal") ctx = "legal";
                else ctx = "admin";
            } else {
                ctx = "admin";
            }
        }
        document.body.setAttribute("data-v70-ctx", ctx);
        const txt = document.getElementById("v70NavContextText");
        if (txt) {
            if (ctx === "finance") txt.innerText = "💰 المحور المالي والرواتب";
            else if (ctx === "legal") txt.innerText = "⚖️ المحور القانوني والتفتيش";
            else txt.innerText = "🏢 المحور الإداري والكادر";
        }
    }

    // ---- (5) ترقية بطاقات الإحصائيات برسوم SVG دائرية وأعمدة مقارنة مصغرة ----
    function buildSvgProgressRingV70(pct, strokeColor) {
        const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
        const r = 21;
        const c = 2 * Math.PI * r;
        const offset = c - (clamped / 100) * c;
        return `
            <span class="v70-ring-wrap">
                <svg viewBox="0 0 52 52">
                    <circle class="v70-ring-bg" cx="26" cy="26" r="${r}"></circle>
                    <circle class="v70-ring-fg" cx="26" cy="26" r="${r}" stroke="${strokeColor}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
                </svg>
                <span class="v70-ring-txt">${clamped}%</span>
            </span>
        `;
    }

    function buildPayrollSparkBarsV70(deptList) {
        const top = (deptList || []).slice(0, 5);
        const maxVal = Math.max(1, ...top.map(d => d.net || 0));
        if (!top.length) {
            return `<span class="v70-spark-wrap" title="توزيع الرواتب على الأقسام"><span class="v70-spark-bar" style="height:28%"></span><span class="v70-spark-bar" style="height:52%"></span><span class="v70-spark-bar" style="height:76%"></span><span class="v70-spark-bar" style="height:44%"></span></span>`;
        }
        return `<span class="v70-spark-wrap" title="مقارنة كتلة الرواتب بين أعلى الأقسام">
            ${top.map(d => {
                const h = Math.max(18, Math.round(((d.net || 0) / maxVal) * 100));
                return `<span class="v70-spark-bar" style="height:${h}%;" title="${d.dept}: ${(d.net || 0).toLocaleString()} ل.س"></span>`;
            }).join("")}
        </span>`;
    }

    function enhanceVisualKpisV70() {
        const pulseBar = document.getElementById("basmaExecPulseBar");
        if (!pulseBar || sessionRole !== "hr") return;
        const st = computeDashboardPillarStatsV64();
        const cards = pulseBar.querySelectorAll(".v64-pulse-card");
        if (cards.length < 4) return;

        // البطاقة 1: حلقة الاستقرار الدائرية SVG
        const icon1 = cards[0].querySelector(".v64-pulse-icon, .v70-ring-wrap");
        if (icon1) {
            const stabColor = st.stabilityPct >= 80 ? "#0284c7" : (st.stabilityPct >= 55 ? "#f59e0b" : "#e11d48");
            icon1.outerHTML = buildSvgProgressRingV70(st.stabilityPct, stabColor);
        }
        // البطاقة 2: أعمدة مصغرة لمقارنة رواتب الأقسام
        const icon2 = cards[1].querySelector(".v64-pulse-icon, .v70-spark-wrap");
        if (icon2) {
            icon2.outerHTML = buildPayrollSparkBarsV70(st.deptFinanceList);
        }
        // البطاقة 4: حلقة الجاهزية القانونية SVG
        const icon4 = cards[3].querySelector(".v64-pulse-icon, .v70-ring-wrap");
        if (icon4) {
            const legColor = st.compliancePct >= 85 ? "#10b981" : (st.compliancePct >= 60 ? "#f59e0b" : "#e11d48");
            icon4.outerHTML = buildSvgProgressRingV70(st.compliancePct, legColor);
        }
    }

    // ---- (4) تخفيف ازدحام صفوف الجداول بزر «⋯» (Row Overflow Menu) ----
    let v70ActiveRowPopoverButtons = [];

    function ensureRowActionPopoverDOMV70() {
        if (!document.getElementById("v70RowActionPopover")) {
            document.body.insertAdjacentHTML("beforeend", `<div id="v70RowActionPopover" class="no-print"></div>`);
            document.addEventListener("click", (ev) => {
                if (!ev.target.closest("#v70RowActionPopover") && !ev.target.closest(".v70-more-trigger")) {
                    document.getElementById("v70RowActionPopover")?.classList.remove("open");
                }
            });
            window.addEventListener("scroll", () => {
                const p = document.getElementById("v70RowActionPopover");
                if (p && p.classList.contains("open")) p.classList.remove("open");
            }, { capture: true, passive: true });
        }
    }

    window.openRowOverflowMenuV70 = function(triggerBtn, ev) {
        if (ev) ev.stopPropagation();
        ensureRowActionPopoverDOMV70();
        const pop = document.getElementById("v70RowActionPopover");
        const container = triggerBtn.parentElement;
        if (!pop || !container) return;

        const tucked = Array.from(container.querySelectorAll(".v70-tucked-btn"));
        if (!tucked.length) return;
        v70ActiveRowPopoverButtons = tucked;

        pop.innerHTML = tucked.map((b, idx) => {
            const label = (b.innerText || b.getAttribute("title") || "إجراء").trim();
            const isDanger = b.classList.contains("btn-crimson-lux") || label.includes("حذف");
            return `<button type="button" onclick="execRowOverflowItemV70(${idx})" class="v70-pop-item ${isDanger ? 'is-danger' : ''}"><span>${label}</span><span class="opacity-50 text-[10px]">⬅</span></button>`;
        }).join("");

        const rect = triggerBtn.getBoundingClientRect();
        pop.classList.add("open");
        const popW = pop.offsetWidth || 205;
        const popH = pop.offsetHeight || 180;
        let left = rect.left;
        if (left + popW > window.innerWidth - 10) left = window.innerWidth - popW - 10;
        if (left < 10) left = 10;
        let top = rect.bottom + 6;
        if (top + popH > window.innerHeight - 10) top = Math.max(10, rect.top - popH - 6);
        pop.style.left = left + "px";
        pop.style.top = top + "px";
    };

    window.execRowOverflowItemV70 = function(idx) {
        const target = v70ActiveRowPopoverButtons[idx];
        document.getElementById("v70RowActionPopover")?.classList.remove("open");
        if (target && typeof target.click === "function") target.click();
    };

    function compactTableActionRowsV70() {
        if (sessionRole !== "hr") return;
        ensureRowActionPopoverDOMV70();
        ["dashboardQuickTable", "masterTableBody"].forEach(tbId => {
            const tbody = document.getElementById(tbId);
            if (!tbody || tbody.offsetParent === null) return;
            tbody.querySelectorAll("tr").forEach(tr => {
                const lastTd = tr.lastElementChild;
                if (!lastTd) return;
                const wrap = lastTd.querySelector("div") || lastTd;
                const btns = Array.from(wrap.querySelectorAll("button, a")).filter(el => !el.classList.contains("v70-more-trigger"));
                if (btns.length <= 2) return;

                let editBtn = btns.find(b => (b.innerText || "").includes("تعديل") || (b.getAttribute("onclick") || "").includes("loadEmployeeToForm"));
                let attBtn = btns.find(b => b.classList.contains("btn-basma-att") || (b.getAttribute("onclick") || "").includes("openEmployeeAttendanceModal"));
                let statusBtn = btns.find(b => b.classList.contains("v81-status-toggle-btn"));
                const keepSet = new Set();
                if (editBtn) keepSet.add(editBtn);
                if (statusBtn) keepSet.add(statusBtn);
                if (attBtn) keepSet.add(attBtn);
                for (const b of btns) {
                    if (keepSet.size >= 3) break;
                    if (!b.classList.contains("btn-crimson-lux")) keepSet.add(b);
                }

                let tuckedCount = 0;
                btns.forEach(b => {
                    if (keepSet.has(b)) {
                        b.classList.remove("v70-tucked-btn");
                    } else {
                        b.classList.add("v70-tucked-btn");
                        tuckedCount++;
                    }
                });

                let moreBtn = wrap.querySelector(".v70-more-trigger");
                if (tuckedCount > 0) {
                    if (!moreBtn) {
                        moreBtn = document.createElement("button");
                        moreBtn.type = "button";
                        moreBtn.className = "v70-more-trigger no-print";
                        moreBtn.title = "المزيد من الإجراءات";
                        moreBtn.innerText = "⋯";
                        moreBtn.onclick = function(ev) { window.openRowOverflowMenuV70(moreBtn, ev); };
                        wrap.appendChild(moreBtn);
                    }
                } else if (moreBtn) {
                    moreBtn.remove();
                }
            });
        });
    }

    let v70CompactTimer = null;
    function scheduleRowCompactV70() {
        clearTimeout(v70CompactTimer);
        v70CompactTimer = setTimeout(compactTableActionRowsV70, 55);
    }

    // ---- (7) تحويل «البطاقة الذكية» إلى ملف موظف بصري 360° ----
    window.setProfile360TabV70 = function(tabName) {
        v70ProfileActiveTab = tabName;
        window.runSmartSearch();
    };

    async function hydrateProfile360MediaV70(emp) {
        const avHolder = document.getElementById("v70_p360_avatar_holder");
        const docPersonal = document.getElementById("v70_doc_personal");
        const docFront = document.getElementById("v70_doc_front");
        const docBack = document.getElementById("v70_doc_back");

        const [pImg, fImg, bImg] = await Promise.all([
            resolveEmpMedia(emp, "personal").catch(() => emp.personalImg || ""),
            resolveEmpMedia(emp, "front").catch(() => emp.idFrontImg || ""),
            resolveEmpMedia(emp, "back").catch(() => emp.idBackImg || "")
        ]);

        if (avHolder && pImg && (pImg.startsWith("data:image") || pImg.startsWith("http") || pImg.startsWith("uploads/"))) {
            avHolder.innerHTML = `<img src="${pImg}" alt="${emp.name}">`;
        }
        const renderDoc = (el, src, emptyTxt) => {
            if (!el) return;
            if (src && (src.startsWith("data:image") || src.startsWith("http") || src.startsWith("uploads/"))) {
                el.innerHTML = `<img src="${src}" class="v70-p360-doc-img" alt="">`;
            } else {
                el.innerHTML = `<div class="py-10 text-xs font-bold opacity-60">${emptyTxt}</div>`;
            }
        };
        renderDoc(docPersonal, pImg, "لم تُرفع الصورة الشخصية بعد");
        renderDoc(docFront, fImg, "لم يُرفع الوجه الأمامي للهوية");
        renderDoc(docBack, bImg, "لم يُرفع الوجه الخلفي للهوية");
    }

    window.runSmartSearch = function() {
        const emps = curComp().employees || [];
        const inputEl = document.getElementById("smartSearchInput");
        const rawInput = (inputEl?.value || "").trim().toLowerCase();
        const q = rawInput || (currentSearchedEmpId ? String(currentSearchedEmpId).toLowerCase() : String(emps[0]?.id || "").toLowerCase());
        const card = document.getElementById("employeeProfileCard");
        if (!card) return;

        const emp = emps.find(e =>
            String(e.id || "").toLowerCase() === q ||
            String(e.name || "").toLowerCase().includes(q) ||
            (e.natId && String(e.natId).toLowerCase().includes(q)) ||
            (e.phone && String(e.phone).toLowerCase().includes(q))
        );
        if (!emp) {
            currentSearchedEmpId = null;
            card.innerHTML = `<p class="text-center text-rose-400 font-semibold text-sm py-6">لا يوجد موظف يطابق عبارة البحث (${rawInput}) في (${curComp().name})</p>`;
            return;
        }

        currentSearchedEmpId = emp.id;
        const age = calcAge(emp.dob);
        const st = getStatus(emp.endDate);
        const srv = calcService(emp.hireDate, emp.endDate);
        const p = calculateEmployeePayroll(emp);
        const curYm = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const attRec = emp.monthlyAttendance?.[curYm] || { daysPresent: 0, totalHours: 0, missingOutDays: 0 };

        const checks = [
            Boolean(emp.natId && String(emp.natId).trim()),
            Boolean(emp.phone && String(emp.phone).trim()),
            Boolean(emp.dob && String(emp.dob).trim()),
            Boolean(emp.hireDate && String(emp.hireDate).trim()),
            Boolean(emp.personalImg),
            Boolean(emp.idFrontImg),
            Boolean(emp.idBackImg),
            emp.biometricRegistered !== false
        ];
        const compPct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
        const initials = String(emp.name || "م").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(" ");
        const stars = Number(emp.rating) || 0;
        const starBadge = `<button type="button" onclick="if(typeof openEmpRatingModal==='function') openEmpRatingModal('${escAttrJs(emp.id)}')" class="px-2.5 py-0.5 rounded-full text-[11px] font-black" style="background:rgba(251,191,36,0.22);border:1px solid rgba(251,191,36,0.55);color:#fde68a !important;">${stars > 0 ? '★'.repeat(stars) + ' ' + stars + '/5' : '☆ أضف تقييم'}</button>`;

        let tabBody = "";
        if (v70ProfileActiveTab === "admin") {
            const extraEntries = Object.entries(emp.extraInfo || {});
            tabBody = `
                <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('mainDept')}</span><b class="text-sm font-black">${emp.mainDept || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('subDept')}</span><b class="text-sm font-black">${emp.subDept || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('natId')}</span><b class="text-sm num-mono font-black">${emp.natId || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('phone')}</span><b class="text-sm num-mono font-black text-sky-400">${emp.phone || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('dob')} والعمر</span><b class="text-sm num-mono font-black">${emp.dob || '—'} (${age !== '' ? age + ' سنة' : '—'})</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">الجنس والحالة</span><b class="text-sm font-black">${emp.gender || 'ذكر'} — ${emp.maritalStatus || 'عازب'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('hireDate')}</span><b class="text-sm num-mono font-black">${emp.hireDate || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">مدة الخدمة الفعلية</span><b class="text-sm font-black text-cyan-400">${srv}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('endDate')}</span><b class="text-sm num-mono font-black">${emp.endDate || 'مستمر على رأس عمله'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('shift')}</span><b class="text-sm font-black">${emp.shift || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('custom')}</span><b class="text-sm font-black">${emp.custom || '—'}</b></div>
                    <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${L('notes')}</span><b class="text-sm font-bold">${emp.notes || '—'}</b></div>
                    ${extraEntries.map(([k, v]) => `<div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">${k}</span><b class="text-sm font-black">${v}</b></div>`).join("")}
                </div>
            `;
        } else if (v70ProfileActiveTab === "finance") {
            const logs = (emp.financeLogs || []).slice(0, 6);
            tabBody = `
                <div class="space-y-4">
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                        <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">الراتب الأساسي (${p.calcMode})</span><b class="text-base num-mono font-black basma-fin-sensitive">${p.base.toLocaleString()} ل.س</b></div>
                        <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">الإضافي والمكافآت</span><b class="text-base num-mono font-black text-emerald-500 basma-fin-sensitive">+${(p.overtimePay + p.bonus).toLocaleString()} ل.س</b></div>
                        <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">السلف والحسميات</span><b class="text-base num-mono font-black text-rose-500 basma-fin-sensitive">-${(p.shortageDed + p.manualDed).toLocaleString()} ل.س</b></div>
                        <div class="p-3 rounded-xl border border-sky-400/50 bg-sky-500/10"><span class="text-sky-400 font-bold block">صافي الراتب المستحق</span><b class="text-lg num-mono font-black text-sky-400 basma-fin-sensitive">${p.netSalary.toLocaleString()} ل.س</b></div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="openQuickFinanceModal('${escAttrJs(emp.id)}')" class="btn-basma-advance !py-1.5 !px-4"><span>💳 تسجيل سلفة / إضافي / خصم</span></button>
                        <button type="button" onclick="if(typeof generateLuxuryPayslipCard==='function') generateLuxuryPayslipCard('${escAttrJs(emp.id)}')" class="btn-lux btn-ocean-royal !py-1.5 !px-4"><span>📄 بطاقة كشف الراتب PNG</span></button>
                    </div>
                    <div class="p-3.5 rounded-xl border space-y-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black">📋 أحدث الحركات المالية المسجلة</div>
                        ${logs.length ? logs.map(l => `<div class="flex items-center justify-between py-1.5 border-b last:border-0" style="border-color:var(--border-col);"><span><b>${l.type}</b> — ${l.note || 'بدون ملاحظة'} <span class="opacity-65">(${l.by || 'HR'})</span></span><span class="num-mono font-black">${Number(l.amount||0).toLocaleString()} ل.س <span class="opacity-60 font-normal text-[10.5px]">${l.time || ''}</span></span></div>`).join("") : `<p class="opacity-65 py-2">لا توجد سلف أو مكافآت مسجلة لهذا الموظف حالياً.</p>`}
                    </div>
                </div>
            `;
        } else if (v70ProfileActiveTab === "leaves") {
            const usedPct = Math.min(100, Math.round((p.usedLeaveDays / ANNUAL_PAID_LEAVE_DAYS) * 100));
            const lLogs = (emp.leaveLogs || []).slice(0, 6);
            tabBody = `
                <div class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div class="p-3.5 rounded-xl border space-y-1.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="flex items-center justify-between"><span class="opacity-70 font-bold">رصيد الإجازات المأجورة (15 يوم)</span><b class="num-mono font-black">${p.usedLeaveDays} / 15 يوم</b></div>
                            <div class="w-full h-2 rounded-full bg-slate-400/25 overflow-hidden"><div class="h-2 rounded-full" style="width:${usedPct}%;background:${p.excessLeaveDays > 0 ? '#e11d48' : '#8b5cf6'};"></div></div>
                            <span class="block text-[11px] font-bold opacity-80">المتبقي المأجور: <b>${p.remainingLeaveDays} يوم</b></span>
                        </div>
                        <div class="p-3.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="opacity-70 block font-bold">حالة جهاز البصمة</span>
                            <b class="text-sm font-black block mt-1 ${emp.biometricRegistered !== false ? 'text-emerald-500' : 'text-amber-500'}">${emp.biometricRegistered !== false ? '✅ مسجّل على جهاز البصمة' : '⚠️ غير مسجّل على الجهاز'}</b>
                        </div>
                        <div class="p-3.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="opacity-70 block font-bold">ملخص دوام شهر (${curYm})</span>
                            <b class="text-sm num-mono font-black block mt-1">${attRec.daysPresent || 0} يوم حضور • ${attRec.totalHours || 0} ساعة</b>
                            <span class="text-[10.5px] font-bold opacity-75">بصمات ناقصة: ${attRec.missingOutDays || 0}</span>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="openEmployeeAttendanceModal('${escAttrJs(emp.id)}')" class="btn-basma-att !py-1.5 !px-4"><span>🕒 فتح سجل حركات الدوام الشهري</span></button>
                        <button type="button" onclick="openJustifiedLeaveModal('${escAttrJs(emp.id)}')" class="btn-basma-leave !py-1.5 !px-4"><span>🌴 تسجيل إجازة يومية / ساعية</span></button>
                    </div>
                    <div class="p-3.5 rounded-xl border space-y-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black">🌴 سجل الإجازات المبررة</div>
                        ${lLogs.length ? lLogs.map(l => `<div class="flex items-center justify-between py-1.5 border-b last:border-0" style="border-color:var(--border-col);"><span><b>${l.mode}</b>: ${l.amount} — ${l.reason || ''}</span><span class="num-mono opacity-70 text-[10.5px]">${l.time || ''}</span></div>`).join("") : `<p class="opacity-65 py-2">لا توجد إجازات مسجلة حتى الآن.</p>`}
                    </div>
                </div>
            `;
        } else {
            tabBody = `
                <div class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div class="v70-p360-doc-box"><div class="font-black">👤 الصورة الشخصية</div><div id="v70_doc_personal"><div class="py-10 opacity-60">جاري التحميل...</div></div></div>
                        <div class="v70-p360-doc-box"><div class="font-black">🪪 الهوية — الوجه الأمامي</div><div id="v70_doc_front"><div class="py-10 opacity-60">جاري التحميل...</div></div></div>
                        <div class="v70-p360-doc-box"><div class="font-black">🪪 الهوية — الوجه الخلفي</div><div id="v70_doc_back"><div class="py-10 opacity-60">جاري التحميل...</div></div></div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="if(typeof generateWorkDossierPdf==='function') generateWorkDossierPdf('${escAttrJs(emp.id)}')" class="btn-basma-dossier !py-2 !px-4"><span>📁 توليد إضبارة عمل رسمية PDF</span></button>
                        <button type="button" onclick="exportEmployeeIdToPdf('${escAttrJs(emp.id)}', false)" class="btn-lux btn-azure-primary !py-2 !px-4"><span>🖨️ تصدير الهوية PDF (ملوّن HD)</span></button>
                        <button type="button" onclick="exportEmployeeIdToPdf('${escAttrJs(emp.id)}', true)" class="btn-lux btn-dark-lux !py-2 !px-4"><span>🖨️ الهوية PDF أبيض وأسود</span></button>
                        <button type="button" onclick="if(typeof openEmployeeIdCardViewer==='function') openEmployeeIdCardViewer('${escAttrJs(emp.id)}')" class="btn-lux btn-ocean-royal !py-2 !px-4"><span>🪪 عارض الهوية</span></button>
                    </div>
                </div>
            `;
        }

        card.innerHTML = `
            <div class="space-y-4">
                <div class="v70-p360-hero">
                    <div class="flex items-center gap-4 min-w-0">
                        <div id="v70_p360_avatar_holder" class="v70-p360-avatar">
                            <span class="v70-p360-initials">${initials}</span>
                        </div>
                        <div class="space-y-1 min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black num-mono" style="background:rgba(56,189,248,0.22);border:1px solid rgba(125,211,252,0.45);">ID #${emp.id}</span>
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black" style="background:${st === 'على رأس عمله' ? 'rgba(16,185,129,0.24)' : 'rgba(225,29,72,0.32)'};border:1px solid ${st === 'على رأس عمله' ? 'rgba(110,231,183,0.5)' : 'rgba(253,164,175,0.55)'};">${st}</span>
                                ${starBadge}
                            </div>
                            <h3 class="text-xl font-black truncate" style="color:#ffffff !important;">${emp.name}</h3>
                            <p class="text-xs font-bold opacity-85" style="color:#bae6fd !important;">${emp.mainDept} — ${emp.subDept || 'عام'} • ${emp.shift || 'دوام كامل'}</p>
                        </div>
                    </div>

                    <div class="flex flex-col items-end gap-2.5 min-w-[200px]">
                        <div class="flex flex-wrap items-center gap-2">
                            ${buildWhatsAppBadgeHTML(emp)}
                            <button type="button" onclick="loadEmployeeToForm('${escAttrJs(emp.id)}')" class="px-3.5 py-1.5 rounded-full text-xs font-black cursor-pointer" style="background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.35);color:#ffffff !important;">✏️ تعديل الملف</button>
                        </div>
                        <div class="w-full max-w-[220px]">
                            <div class="flex items-center justify-between text-[10.5px] font-bold mb-1"><span>اكتمال ملف الموظف</span><span class="num-mono">${compPct}%</span></div>
                            <div class="w-full h-1.5 rounded-full bg-white/15 overflow-hidden"><div class="h-1.5 rounded-full" style="width:${compPct}%;background:${compPct >= 80 ? '#34d399' : '#fbbf24'};"></div></div>
                        </div>
                    </div>
                </div>

                <div class="v70-p360-tabs no-print">
                    <button type="button" onclick="setProfile360TabV70('admin')" class="v70-p360-tab ${v70ProfileActiveTab === 'admin' ? 'is-active' : ''}">🏢 الإداري والوظيفي</button>
                    <button type="button" onclick="setProfile360TabV70('finance')" class="v70-p360-tab ${v70ProfileActiveTab === 'finance' ? 'is-active' : ''}">💰 الراتب والسلف</button>
                    <button type="button" onclick="setProfile360TabV70('leaves')" class="v70-p360-tab ${v70ProfileActiveTab === 'leaves' ? 'is-active' : ''}">🌴 الإجازات والبصمة</button>
                    <button type="button" onclick="setProfile360TabV70('docs')" class="v70-p360-tab ${v70ProfileActiveTab === 'docs' ? 'is-active' : ''}">🪪 الوثائق والهوية</button>
                </div>

                <div class="pt-1">${tabBody}</div>
            </div>
        `;

        hydrateProfile360MediaV70(emp);
    };

    // ---- ربط جميع دوال الترقية v70 بدورة العرض والتنقل بسلاسة ----
    const _v70OrigSwitchTab = window.switchTab;
    window.switchTab = function(tabName) {
        const res = _v70OrigSwitchTab.apply(this, arguments);
        updateContextualThemeV70();
        scheduleRowCompactV70();
        return res;
    };

    const _v70OrigSetPillar = window.setBasmaDashPillarV64;
    if (typeof _v70OrigSetPillar === "function") {
        window.setBasmaDashPillarV64 = function(p) {
            const res = _v70OrigSetPillar.apply(this, arguments);
            updateContextualThemeV70(p === "overview" ? "admin" : p);
            return res;
        };
    }

    const _v70OrigRenderHub = renderExecutivePillarHubV64;
    renderExecutivePillarHubV64 = function() {
        _v70OrigRenderHub.apply(this, arguments);
        enhanceVisualKpisV70();
        updateContextualThemeV70();
    };

    const _v70OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v70OrigRenderAll.apply(this, arguments);
        ensureThemeToggleButtonV70();
        setupContextualTopNavV70();
        updateContextualThemeV70();
        enhanceVisualKpisV70();
        scheduleRowCompactV70();
        return res;
    };

    // مراقب خفيف لضغط أزرار الصفوف حتى بعد حقن أزرار الإضبارة/التقييم/الحركات المتأخرة
    const v70TableObs = new MutationObserver(() => scheduleRowCompactV70());
    ["dashboardQuickTable", "masterTableBody"].forEach(id => {
        const el = document.getElementById(id);
        if (el) v70TableObs.observe(el, { childList: true });
    });

    // تشغيل أولي
    setTimeout(() => {
        enforceDayThemeAlways();
        ensureThemeToggleButtonV70();
        setupContextualTopNavV70();
        updateContextualThemeV70();
        enhanceVisualKpisV70();
        scheduleRowCompactV70();
    }, 100);


    // ==================== 71. حزمة الترقية الشاملة v71 (الإنذارات والشكر + براءة الذمة + رادار التجربة والبطاقة الصحية والمناسبات + التدقيق + باج QR + مخطط 6 أشهر + جدول الورديات) ====================

    function ensureV71CompanyData() {
        const c = curComp();
        if (!c) return;
        if (!Array.isArray(c.auditLogs)) c.auditLogs = [];
        if (!Array.isArray(c.monthlyArchives)) c.monthlyArchives = [];
        if (!c.weeklyRoster || typeof c.weeklyRoster !== "object") c.weeklyRoster = {};
        (c.employees || []).forEach(e => {
            if (!Array.isArray(e.disciplinaryLogs)) e.disciplinaryLogs = [];
            if (e.healthCardExpiry === undefined) e.healthCardExpiry = "";
        });
    }
    ensureV71CompanyData();

    // ==================== (1) حقل تاريخ انتهاء البطاقة الصحية داخل استمارة الموظف + زر تصفية سريعة عند وجود تاريخ انتهاء ====================
    function injectHealthCardAndClearanceInFormV71() {
        const extraWrap = document.getElementById("basmaPersonalExtraFieldsWrap");
        if (extraWrap && !document.getElementById("f_healthCardExpiry")) {
            const topGrid = extraWrap.querySelector(".grid");
            if (topGrid) {
                topGrid.insertAdjacentHTML("afterend", `
                    <div class="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
                        <div class="md:col-span-5">
                            <div class="field-label"><span>🩺 تاريخ انتهاء البطاقة الصحية (للمنشآت الغذائية)</span></div>
                            <div class="relative">
                                <input type="text" id="f_healthCardExpiry" placeholder="YYYY-MM-DD (اختياري)" onblur="smartFormatDateInput(this);" oninput="autoSlashDate(this);" class="w-full lux-input num-mono text-center !pl-7">
                                <button type="button" onclick="document.getElementById('picker_healthCard').showPicker()" class="absolute left-2 top-2.5 text-slate-400 hover:text-sky-400 text-xs">📅</button>
                                <input type="date" id="picker_healthCard" class="sr-only" onchange="document.getElementById('f_healthCardExpiry').value=this.value;">
                            </div>
                        </div>
                        <div class="md:col-span-7 flex flex-wrap items-end gap-2">
                            <button type="button" onclick="const id=document.getElementById('f_id')?.value.trim(); if(id) openDisciplinaryDrawerV71(id); else alert('اختر موظفاً أولاً');" class="btn-lux btn-basma-advance !h-[37px] !text-xs"><span>⚖️ الإنذارات وكتب الشكر</span></button>
                            <button type="button" onclick="const id=document.getElementById('f_id')?.value.trim(); if(id) openClearanceDrawerV71(id); else alert('اختر موظفاً أولاً');" class="btn-lux btn-basma-leave !h-[37px] !text-xs"><span>📑 تصفية وبراءة ذمة</span></button>
                            <button type="button" onclick="const id=document.getElementById('f_id')?.value.trim(); if(id) openEmployeeBadgeModalV71(id); else alert('اختر موظفاً أولاً');" class="btn-lux btn-ocean-royal !h-[37px] !text-xs"><span>🪪 باج الموظف QR</span></button>
                        </div>
                    </div>
                `);
            }
        }
    }

    const _v71OrigReadForm = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v71OrigReadForm.apply(this, arguments);
        const hcInp = document.getElementById("f_healthCardExpiry");
        if (hcInp) {
            smartFormatDateInput(hcInp);
            obj.healthCardExpiry = hcInp.value.trim();
        }
        return obj;
    };

    const _v71OrigLoadForm = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        const res = await _v71OrigLoadForm.apply(this, arguments);
        injectHealthCardAndClearanceInFormV71();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const hcInp = document.getElementById("f_healthCardExpiry");
        if (hcInp) hcInp.value = emp?.healthCardExpiry || "";
        return res;
    };

    const _v71OrigClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        const res = _v71OrigClearForm.apply(this, arguments);
        const hcInp = document.getElementById("f_healthCardExpiry");
        if (hcInp) hcInp.value = "";
        return res;
    };

    // ==================== (2) سجل الإنذارات وكتب الشكر (PDF / Print رسمي) ====================
    window.openDisciplinaryDrawerV71 = function(empId) {
        ensureV71CompanyData();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) { alert("⚠️ لم يتم العثور على الموظف!"); return; }
        if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) return;

        const logs = emp.disciplinaryLogs || [];
        const warnCount = logs.filter(l => l.type.includes("إنذار") || l.type.includes("لفت")).length;
        const hasSecondWarn = logs.some(l => l.type.includes("ثان"));
        const today = getBasmaLocalDateIso();

        document.getElementById("v71DisciplinaryDrawer")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v71DisciplinaryDrawer" onclick="if(event.target===this) this.remove()">
                <div class="lux-card p-6 text-right space-y-4">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">⚖️ سجل الإنذارات وكتب الشكر والتقدير</h3>
                            <p class="text-xs font-bold opacity-80 mt-0.5">${emp.name} (ID #${emp.id}) — ${emp.mainDept}</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v71DisciplinaryDrawer').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    ${hasSecondWarn ? `
                        <div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-xs font-black text-rose-700 dark:text-rose-200">
                            🚨 تنبيه قانوني هام: وصل الموظف إلى «الإنذار الثاني (النهائي)» — يُنصح بمراجعة الملف القانوني قبل اتخاذ أي إجراء إضافي وفق قانون العمل رقم 17 لعام 2010.
                        </div>
                    ` : ''}

                    <div class="grid grid-cols-3 gap-2 text-center text-xs">
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">إجمالي الكتب</span><b class="text-lg num-mono font-black">${logs.length}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">التنبيهات والإنذارات</span><b class="text-lg num-mono font-black text-rose-600">${warnCount}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="opacity-70 block">كتب الشكر</span><b class="text-lg num-mono font-black text-emerald-600">${logs.length - warnCount}</b></div>
                    </div>

                    <!-- نموذج إصدار كتاب جديد -->
                    <div class="p-4 rounded-2xl border space-y-3 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black text-sky-700">✍️ إصدار كتاب جديد (إنذار / لفت نظر / شكر)</div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-bold mb-1">نوع الكتاب *:</label>
                                <select id="v71_discType" class="w-full lux-input">
                                    <option value="لفت نظر">⚠️ لفت نظر خطي</option>
                                    <option value="إنذار أول">🟠 إنذار أول</option>
                                    <option value="إنذار ثانٍ (نهائي)">🔴 إنذار ثانٍ (نهائي)</option>
                                    <option value="كتاب شكر وتقدير">🌟 كتاب شكر وتقدير</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">التاريخ:</label>
                                <input type="date" id="v71_discDate" value="${today}" class="w-full lux-input num-mono">
                            </div>
                        </div>
                        <div>
                            <label class="block font-bold mb-1">الموضوع / السبب الرئيسي *:</label>
                            <input type="text" id="v71_discReason" placeholder="مثال: التأخر المتكرر عن الدوام / التميّز والانضباط المثالي..." class="w-full lux-input">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">التفاصيل والقرار الإداري (اختياري):</label>
                            <textarea id="v71_discDetails" rows="2" placeholder="تفاصيل الواقعة أو التوصية الإدارية..." class="w-full lux-input !p-2.5"></textarea>
                        </div>
                        <div class="flex flex-wrap justify-end gap-2 pt-1">
                            <button type="button" onclick="saveDisciplinaryRecordV71('${escAttrJs(emp.id)}', false)" class="btn-lux btn-azure-primary !py-2 !px-4"><span>💾 حفظ في ملف الموظف</span></button>
                            <button type="button" onclick="saveDisciplinaryRecordV71('${escAttrJs(emp.id)}', true)" class="btn-lux btn-ocean-royal !py-2 !px-4"><span>🖨️ حفظ وطباعة الكتاب الرسمي</span></button>
                        </div>
                    </div>

                    <!-- السجل التاريخي -->
                    <div class="space-y-2 text-xs">
                        <div class="font-black">📚 سجل الكتب والإنذارات السابقة</div>
                        ${!logs.length ? `<p class="text-center opacity-65 py-6">لا توجد إنذارات أو كتب شكر مسجلة لهذا الموظف بعد.</p>` : logs.map((l, idx) => {
                            const isThanks = l.type.includes("شكر");
                            return `
                            <div class="p-3 rounded-xl border space-y-1.5" style="background:var(--card-elevated);border-color:${isThanks ? 'rgba(16,185,129,0.45)' : 'rgba(225,29,72,0.4)'};">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="flex items-center gap-2">
                                        <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-black ${isThanks ? 'bg-emerald-500/20 text-emerald-700' : 'bg-rose-500/20 text-rose-700'}">${l.type}</span>
                                        <b class="text-xs">${l.reason}</b>
                                    </div>
                                    <span class="num-mono text-[11px] opacity-75">${l.date}</span>
                                </div>
                                ${l.details ? `<p class="opacity-80 leading-relaxed">${l.details}</p>` : ''}
                                <div class="flex items-center justify-between pt-1.5 border-t" style="border-color:var(--border-col);">
                                    <span class="text-[10.5px] opacity-70">صادر عن: ${l.issuer || OWNER_NAME}</span>
                                    <div class="flex items-center gap-1.5">
                                        <button type="button" onclick="printDisciplinaryLetterV71('${escAttrJs(emp.id)}', ${idx})" class="btn-lux btn-ocean-royal !py-0.5 !px-3 !text-[10.5px]"><span>🖨️ طباعة / PDF</span></button>
                                        <button type="button" onclick="deleteDisciplinaryRecordV71('${escAttrJs(emp.id)}', ${idx})" class="btn-lux btn-crimson-lux !py-0.5 !px-2.5 !text-[10.5px]"><span>حذف</span></button>
                                    </div>
                                </div>
                            </div>`;
                        }).join("")}
                    </div>
                </div>
            </div>
        `);
    };

    window.saveDisciplinaryRecordV71 = async function(empId, andPrint = false) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const type = document.getElementById("v71_discType")?.value || "لفت نظر";
        const date = document.getElementById("v71_discDate")?.value || getBasmaLocalDateIso();
        const reason = (document.getElementById("v71_discReason")?.value || "").trim();
        const details = (document.getElementById("v71_discDetails")?.value || "").trim();
        if (!reason) { alert("⚠️ يرجى كتابة سبب أو موضوع الكتاب!"); return; }

        if (!Array.isArray(emp.disciplinaryLogs)) emp.disciplinaryLogs = [];
        emp.disciplinaryLogs.unshift({
            id: "disc_" + Date.now(),
            date, type, reason, details,
            issuer: (appData.platformConfig?.ownerName) || OWNER_NAME
        });

        if (typeof recordAuditLog === "function") {
            recordAuditLog("إنذارات وشكر", `إصدار ${type}`, emp.name, emp.id, `${reason} (${date})`);
        }
        await persistData();
        openDisciplinaryDrawerV71(emp.id);
        showToast(`✅ تم حفظ (${type}) في ملف الموظف (${emp.name})`);
        if (andPrint) printDisciplinaryLetterV71(emp.id, 0);
    };

    window.deleteDisciplinaryRecordV71 = async function(empId, idx) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.disciplinaryLogs) || !emp.disciplinaryLogs[idx]) return;
        if (!confirm("هل تريد حذف هذا السجل من ملف الموظف؟")) return;
        const removed = emp.disciplinaryLogs.splice(idx, 1)[0];
        if (typeof recordAuditLog === "function") {
            recordAuditLog("إنذارات وشكر", `حذف ${removed.type}`, emp.name, emp.id, removed.reason);
        }
        await persistData();
        openDisciplinaryDrawerV71(emp.id);
    };

    window.printDisciplinaryLetterV71 = function(empId, idx) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !emp.disciplinaryLogs?.[idx]) return;
        const rec = emp.disciplinaryLogs[idx];
        const isThanks = rec.type.includes("شكر");
        const pCfg = appData.platformConfig || {};
        const accent = isThanks ? "#059669" : "#be123c";
        const refNo = `HR-${isThanks ? 'THK' : 'WRN'}-${rec.date.replace(/-/g, '')}-${emp.id}`;

        const letterBody = isThanks
            ? `تتقدم إدارة <b>${curComp().name}</b> بجزيل الشكر وعظيم التقدير إليكم نظير جهودكم المتميزة وتفانيكم في أداء مهامكم الوظيفية، وتحديداً بخصوص: <b>«${rec.reason}»</b>.${rec.details ? '<br><br>' + rec.details : ''}<br><br>إننا إذ نثمن التزامكم وانضباطكم المهني، نأمل لكم دوام التوفيق والنجاح والارتقاء المستمر في عملكم، وسيُحفظ هذا الكتاب في إضبارتكم الذاتية كوثيقة تقدير رسمية.`
            : `بناءً على أحكام قانون العمل السوري رقم 17 لعام 2010 والنظام الداخلي المعتمد لدى <b>${curComp().name}</b>، تقرّر توجيه <b>(${rec.type})</b> إليكم وذلك بسبب: <b>«${rec.reason}»</b>.${rec.details ? '<br><br><b>تفاصيل القرار:</b> ' + rec.details : ''}<br><br>نرجو منكم الالتزام التام بالتعليمات والأنظمة الداخلية وتلافي تكرار هذه المخالفة مستقبلاً، علماً أن تكرار المخالفة يعرّضكم لإجراءات تأديبية أشد وفق الأصول القانونية، وتُحفظ نسخة من هذا الكتاب في إضبارتكم الذاتية.`;

        const htmlDoc = `
            <div style="border:2.5px solid ${accent};border-radius:14px;padding:24px 28px;min-height:920px;display:flex;flex-direction:column;justify-content:space-between;background:#ffffff;">
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid ${accent};padding-bottom:12px;margin-bottom:20px;">
                        <div>
                            <div style="font-size:18px;font-weight:900;color:#0f172a;">${curComp().name}</div>
                            <div style="font-size:12px;font-weight:700;color:#475569;margin-top:2px;">إدارة الموارد البشرية والشؤون الإدارية</div>
                        </div>
                        <div style="text-align:left;font-size:11px;font-weight:800;line-height:1.7;">
                            <div>الرقم المرجعي: ${refNo}</div>
                            <div>التاريخ: ${rec.date}</div>
                        </div>
                    </div>

                    <div style="text-align:center;margin:20px 0 24px;">
                        <span style="display:inline-block;padding:8px 30px;border-radius:999px;background:${isThanks ? '#ecfdf5' : '#fff1f2'};border:2px solid ${accent};color:${accent};font-size:18px;font-weight:900;">${rec.type}</span>
                    </div>

                    <table class="matrix" style="margin-bottom:22px;font-size:12px;">
                        <tr>
                            <th style="width:18%;background:#f1f5f9;color:#0f172a;">اسم الموظف</th>
                            <td style="width:32%;" class="rep-name-green-lg">${emp.name}</td>
                            <th style="width:18%;background:#f1f5f9;color:#0f172a;">الرقم الوظيفي</th>
                            <td style="width:32%;" class="rep-id-red-lg">#${emp.id}</td>
                        </tr>
                        <tr>
                            <th style="background:#f1f5f9;color:#0f172a;">القسم والاختصاص</th>
                            <td>${emp.mainDept} — ${emp.subDept || 'عام'}</td>
                            <th style="background:#f1f5f9;color:#0f172a;">الرقم الوطني</th>
                            <td>${emp.natId || '—'}</td>
                        </tr>
                    </table>

                    <div style="font-size:14px;line-height:2.1;color:#0f172a;text-align:justify;padding:10px 6px;">
                        <div style="font-weight:900;margin-bottom:10px;">السيد/ة ${emp.name} المحترم/ة،</div>
                        <div>${letterBody}</div>
                    </div>
                </div>

                <div>
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;text-align:center;padding-top:26px;border-top:2px dashed #94a3b8;font-size:12px;font-weight:800;">
                        <div>
                            <div>توقيع الموظف بالعلم والاستلام</div>
                            <div style="margin-top:46px;border-top:1px solid #94a3b8;padding-top:4px;color:#64748b;">الاسم والتوقيع والتاريخ</div>
                        </div>
                        <div>
                            <div>مدير الموارد البشرية (HR)</div>
                            <div style="font-weight:900;color:#0369a1;margin-top:4px;">${pCfg.ownerName || OWNER_NAME}</div>
                            <div style="width:140px;height:52px;margin:4px auto 0;">${typeof RED_OFFICIAL_HR_STAMP_HTML !== 'undefined' ? RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "") : ''}</div>
                        </div>
                        <div>
                            <div>اعتماد الإدارة العامة</div>
                            <div style="margin-top:46px;border-top:1px solid #94a3b8;padding-top:4px;color:#64748b;">الختم والتوقيع الرسمي</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        openCleanPrintDocument(`${rec.type}_${emp.name}_${rec.date}`, "portrait", htmlDoc);
    };

    // ==================== (3) مصفّي نهاية الخدمة وبراءة الذمة (Clearance PDF) ====================
    const V71_CLEARANCE_ITEMS = [
        "تسليم لباس العمل الرسمي والمستلزمات",
        "تسليم المفاتيح وبطاقة الدخول",
        "تسليم البطاقة الصحية / الوثائق",
        "تسوية العُهد المالية وأدوات العمل",
        "إلغاء تعريف البصمة وتسليم المهام"
    ];

    window.openClearanceDrawerV71 = function(empId) {
        ensureV71CompanyData();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) { alert("⚠️ لم يتم العثور على الموظف!"); return; }

        const p = calculateEmployeePayroll(emp);
        const dailyRate = Math.round((Number(emp.salary) || 0) / 30);
        const endDateVal = emp.endDate || getBasmaLocalDateIso();
        const defaultDays = (() => {
            const parts = String(endDateVal).split("-");
            const d = parseInt(parts[2], 10);
            return (!isNaN(d) && d >= 1 && d <= 31) ? Math.min(30, d) : 0;
        })();
        const prev = emp.clearanceRecord || {};
        const workedDays = prev.workedDays !== undefined ? prev.workedDays : defaultDays;
        const leaveDaysPay = prev.leaveDaysPay !== undefined ? prev.leaveDaysPay : p.remainingLeaveDays;
        const gratuity = prev.gratuity !== undefined ? prev.gratuity : 0;
        const deductTotal = prev.deductTotal !== undefined ? prev.deductTotal : (Number(emp.deductions) || 0);
        const checkedItems = Array.isArray(prev.checklist) ? prev.checklist : [];
        const notesVal = prev.notes || "";

        document.getElementById("v71ClearanceDrawer")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v71ClearanceDrawer" onclick="if(event.target===this) this.remove()">
                <div class="lux-card p-6 text-right space-y-4">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">📑 مصفّي نهاية الخدمة وبراءة الذمة المالية</h3>
                            <p class="text-xs font-bold opacity-80 mt-0.5">${emp.name} (ID #${emp.id}) — ${emp.mainDept} | مدة الخدمة: ${calcService(emp.hireDate, endDateVal)}</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v71ClearanceDrawer').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    <input type="hidden" id="v71_cl_empId" value="${emp.id}">
                    <input type="hidden" id="v71_cl_dailyRate" value="${dailyRate}">

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                            <label class="block font-bold mb-1">تاريخ انتهاء الخدمة الفعلي:</label>
                            <input type="date" id="v71_cl_endDate" value="${endDateVal}" class="w-full lux-input num-mono">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">الأجر اليومي المحسوب (الراتب ÷ 30):</label>
                            <input type="text" readonly value="${dailyRate.toLocaleString()} ل.س / يوم" class="w-full lux-input num-mono text-center opacity-80">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">1. أيام الدوام المستحقة بالشهر الأخير:</label>
                            <input type="number" id="v71_cl_days" step="0.5" min="0" max="31" value="${workedDays}" oninput="recalcClearanceTotalsV71()" class="w-full lux-input num-mono text-center font-black">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">2. رصيد الإجازات المأجورة المتبقية (أيام):</label>
                            <input type="number" id="v71_cl_leaveDays" step="0.5" min="0" value="${leaveDaysPay}" oninput="recalcClearanceTotalsV71()" class="w-full lux-input num-mono text-center font-black">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">3. تعويض / مكافأة نهاية خدمة (ل.س):</label>
                            <input type="number" id="v71_cl_gratuity" step="1000" min="0" value="${gratuity}" oninput="recalcClearanceTotalsV71()" class="w-full lux-input num-mono text-center font-black text-emerald-600">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">4. السلف والحسميات المتبقية للخصم (ل.س):</label>
                            <input type="number" id="v71_cl_deduct" step="1000" min="0" value="${deductTotal}" oninput="recalcClearanceTotalsV71()" class="w-full lux-input num-mono text-center font-black text-rose-600">
                        </div>
                    </div>

                    <!-- ملخص التصفية الحي -->
                    <div class="p-4 rounded-2xl border space-y-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex justify-between"><span>مستحق أيام الدوام الأخيرة:</span><b id="v71_cl_daysPay" class="num-mono">0 ل.س</b></div>
                        <div class="flex justify-between"><span>بدل رصيد الإجازات غير المستهلكة:</span><b id="v71_cl_leavePay" class="num-mono">0 ل.س</b></div>
                        <div class="flex justify-between"><span>تعويض / مكافأة نهاية الخدمة:</span><b id="v71_cl_gratPay" class="num-mono text-emerald-600">0 ل.س</b></div>
                        <div class="flex justify-between"><span>حسم السلف والذمم المتبقية:</span><b id="v71_cl_dedPay" class="num-mono text-rose-600">-0 ل.س</b></div>
                        <div class="flex justify-between pt-2 border-t text-sm font-black" style="border-color:var(--border-col);">
                            <span>💰 صافي المستحق النهائي للتصفية:</span>
                            <b id="v71_cl_netPay" class="num-mono text-sky-600">0 ل.س</b>
                        </div>
                    </div>

                    <!-- قائمة التحقق من العهد وبراءة الذمة -->
                    <div class="p-4 rounded-2xl border space-y-2 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black mb-1">✅ قائمة التحقق من تسليم العُهد والممتلكات</div>
                        ${V71_CLEARANCE_ITEMS.map((item, i) => `
                            <label class="flex items-center gap-2.5 cursor-pointer py-1">
                                <input type="checkbox" class="v71-cl-chk w-4 h-4 accent-emerald-600" value="${item}" ${checkedItems.includes(item) ? 'checked' : ''}>
                                <span class="font-bold">${item}</span>
                            </label>
                        `).join("")}
                    </div>

                    <div class="text-xs">
                        <label class="block font-bold mb-1">📝 ملاحظات التصفية وسبب انتهاء الخدمة:</label>
                        <input type="text" id="v71_cl_notes" value="${notesVal}" placeholder="مثال: استقالة طوعية / انتهاء عقد وتمت التسوية بالكامل..." class="w-full lux-input">
                    </div>

                    <div class="flex flex-wrap justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="saveAndPrintClearanceV71(false)" class="btn-lux btn-dark-lux !py-2 !px-4"><span>💾 حفظ بيانات التصفية</span></button>
                        <button type="button" onclick="saveAndPrintClearanceV71(true)" class="btn-lux btn-azure-primary !py-2 !px-5"><span>🖨️ اعتماد وطباعة وثيقة براءة الذمة PDF</span></button>
                    </div>
                </div>
            </div>
        `);
        recalcClearanceTotalsV71();
    };

    window.recalcClearanceTotalsV71 = function() {
        const daily = Number(document.getElementById("v71_cl_dailyRate")?.value) || 0;
        const days = Number(document.getElementById("v71_cl_days")?.value) || 0;
        const lDays = Number(document.getElementById("v71_cl_leaveDays")?.value) || 0;
        const grat = Number(document.getElementById("v71_cl_gratuity")?.value) || 0;
        const ded = Number(document.getElementById("v71_cl_deduct")?.value) || 0;

        const daysPay = Math.round(days * daily);
        const leavePay = Math.round(lDays * daily);
        const net = Math.max(0, Math.round(daysPay + leavePay + grat - ded));

        const setT = (id, t) => { const el = document.getElementById(id); if (el) el.innerText = t; };
        setT("v71_cl_daysPay", daysPay.toLocaleString() + " ل.س");
        setT("v71_cl_leavePay", leavePay.toLocaleString() + " ل.س");
        setT("v71_cl_gratPay", "+" + grat.toLocaleString() + " ل.س");
        setT("v71_cl_dedPay", "-" + ded.toLocaleString() + " ل.س");
        setT("v71_cl_netPay", net.toLocaleString() + " ل.س");
        return { daily, days, lDays, grat, ded, daysPay, leavePay, net };
    };

    window.saveAndPrintClearanceV71 = async function(doPrint = true) {
        const empId = document.getElementById("v71_cl_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;

        const endDate = document.getElementById("v71_cl_endDate")?.value || getBasmaLocalDateIso();
        const calc = recalcClearanceTotalsV71();
        const checklist = Array.from(document.querySelectorAll(".v71-cl-chk:checked")).map(c => c.value);
        const notes = (document.getElementById("v71_cl_notes")?.value || "").trim();

        emp.clearanceRecord = {
            date: getBasmaLocalDateIso(),
            endDate,
            workedDays: calc.days,
            leaveDaysPay: calc.lDays,
            gratuity: calc.grat,
            deductTotal: calc.ded,
            netSettlement: calc.net,
            checklist,
            notes
        };
        if (!emp.endDate && confirm("هل تريد اعتماد تاريخ الانتهاء في بطاقة الموظف ليصبح (متوقف عن العمل)؟")) {
            emp.endDate = endDate;
        }
        if (typeof recordAuditLog === "function") {
            recordAuditLog("براءة ذمة", "تصفية نهاية خدمة ومخالصة", emp.name, emp.id, `صافي التصفية: ${calc.net.toLocaleString()} ل.س | انتهاء: ${endDate}`);
        }
        await persistData();
        showToast(`✅ تم حفظ تصفية نهاية الخدمة للموظف (${emp.name})`);

        if (doPrint) {
            const pCfg = appData.platformConfig || {};
            const checkRows = V71_CLEARANCE_ITEMS.map(it => {
                const ok = checklist.includes(it);
                return `<tr><td style="text-align:right;padding:6px 10px;font-weight:700;">${it}</td><td style="font-weight:900;color:${ok ? '#059669' : '#64748b'};">${ok ? '✓ تم التسليم والاستلام' : '☐ قيد الاستلام'}</td></tr>`;
            }).join("");

            const bodyHtml = `
                <div style="border:2.5px solid #0f294a;border-radius:14px;padding:22px 26px;background:#ffffff;">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0369a1;padding-bottom:10px;margin-bottom:16px;">
                        <div>
                            <div style="font-size:18px;font-weight:900;">${curComp().name}</div>
                            <div style="font-size:12px;font-weight:800;color:#0369a1;">وثيقة تصفية نهاية الخدمة والمخالصة وبراءة الذمة المالية</div>
                        </div>
                        <div style="text-align:left;font-size:11px;font-weight:800;">
                            <div>التاريخ: ${emp.clearanceRecord.date}</div>
                            <div>الرقم الوظيفي: <span class="rep-id-red-lg">#${emp.id}</span></div>
                        </div>
                    </div>

                    <table class="matrix" style="margin-bottom:14px;font-size:11.5px;">
                        <tr><th style="width:18%;">اسم الموظف</th><td style="width:32%;" class="rep-name-green-lg">${emp.name}</td><th style="width:18%;">الرقم الوطني</th><td style="width:32%;">${emp.natId || '—'}</td></tr>
                        <tr><th>القسم والاختصاص</th><td>${emp.mainDept} — ${emp.subDept || 'عام'}</td><th>تاريخ التعيين</th><td>${emp.hireDate || '—'}</td></tr>
                        <tr><th>تاريخ انتهاء الخدمة</th><td style="font-weight:900;color:#be123c;">${endDate}</td><th>مدة الخدمة الفعلية</th><td>${calcService(emp.hireDate, endDate)}</td></tr>
                    </table>

                    <div style="font-size:12px;font-weight:900;color:#0f294a;margin-bottom:6px;">أولاً: بيان التصفية المالية النهائية</div>
                    <table class="matrix" style="margin-bottom:14px;font-size:11.5px;">
                        <thead><tr><th style="width:65%;text-align:right;padding-right:10px;">البند المالي</th><th style="width:35%;">المبلغ (ل.س)</th></tr></thead>
                        <tbody>
                            <tr><td style="text-align:right;padding:6px 10px;">أجر أيام الدوام المستحقة (${calc.days} يوم × ${calc.daily.toLocaleString()} ل.س)</td><td style="font-weight:800;">${calc.daysPay.toLocaleString()}</td></tr>
                            <tr><td style="text-align:right;padding:6px 10px;">بدل رصيد الإجازات المأجورة غير المستهلكة (${calc.lDays} يوم)</td><td style="font-weight:800;">${calc.leavePay.toLocaleString()}</td></tr>
                            <tr><td style="text-align:right;padding:6px 10px;">تعويض / مكافأة نهاية الخدمة</td><td style="font-weight:800;color:#059669;">+${calc.grat.toLocaleString()}</td></tr>
                            <tr><td style="text-align:right;padding:6px 10px;">يُحسم: السلف والذمم والحسميات المتبقية</td><td style="font-weight:800;color:#be123c;">-${calc.ded.toLocaleString()}</td></tr>
                            <tr style="background:#f0f9ff;"><td style="text-align:right;padding:8px 10px;font-weight:900;font-size:13px;">صافي المبلغ المستحق للدفع النهائي</td><td style="font-weight:900;font-size:14px;color:#0369a1;">${calc.net.toLocaleString()} ل.س</td></tr>
                        </tbody>
                    </table>

                    <div style="font-size:12px;font-weight:900;color:#0f294a;margin-bottom:6px;">ثانياً: تسليم العُهد وبراءة الذمة</div>
                    <table class="matrix" style="margin-bottom:14px;font-size:11.5px;">
                        <tbody>${checkRows}</tbody>
                    </table>

                    <div style="padding:10px 12px;border-radius:10px;background:#f8fafc;border:1px solid #cbd5e1;font-size:11.5px;line-height:1.85;margin-bottom:18px;">
                        <b>إقرار ومخالصة نهائية:</b> أقرّ أنا الموقع أدناه <b>(${emp.name})</b> بأنني استلمت كامل حقوقي ومستحقاتي المالية المترتبة لي عن فترة عملي لدى <b>${curComp().name}</b> بمبلغ صافٍ قدره <b>(${calc.net.toLocaleString()} ل.س)</b>، وأُبرئ ذمة المنشأة إبراءً شاملاً ونهائياً لا رجعة فيه عن أي مطالبة حالية أو مستقبلية.${notes ? '<br><b>ملاحظات:</b> ' + notes : ''}
                    </div>

                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;text-align:center;padding-top:16px;border-top:2px dashed #94a3b8;font-size:11.5px;font-weight:800;">
                        <div><div>توقيع وبصمة الموظف</div><div style="margin-top:42px;border-top:1px solid #94a3b8;padding-top:4px;color:#64748b;">الاسم والتوقيع</div></div>
                        <div><div>مدير الموارد البشرية (HR)</div><div style="color:#0369a1;font-weight:900;margin-top:2px;">${pCfg.ownerName || OWNER_NAME}</div><div style="width:135px;height:48px;margin:4px auto 0;">${typeof RED_OFFICIAL_HR_STAMP_HTML !== 'undefined' ? RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "") : ''}</div></div>
                        <div><div>المحاسبة والإدارة العامة</div><div style="margin-top:42px;border-top:1px solid #94a3b8;padding-top:4px;color:#64748b;">الختم والتوقيع</div></div>
                    </div>
                </div>
            `;
            openCleanPrintDocument(`مخالصة_وبراءة_ذمة_${emp.name}_${endDate}`, "portrait", bodyHtml);
        }
    };

    // ==================== (4) رادار فترة التجربة (90 يوم) + البطاقة الصحية + المناسبات وتهنئة واتساب ====================
    function daysUntilAnnualDateV71(dateStr) {
        if (!dateStr) return null;
        const parts = String(dateStr).split("-");
        if (parts.length < 3) return null;
        const mo = parseInt(parts[1], 10), da = parseInt(parts[2], 10);
        if (isNaN(mo) || isNaN(da)) return null;
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let next = new Date(now.getFullYear(), mo - 1, da);
        if (next < today) next = new Date(now.getFullYear() + 1, mo - 1, da);
        return Math.round((next - today) / 86400000);
    }

    window.quickUpdateHealthCardV71 = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const nextVal = prompt(`🩺 أدخل تاريخ انتهاء البطاقة الصحية الجديد للموظف (${emp.name}) بصيغة YYYY-MM-DD:`, emp.healthCardExpiry || getBasmaLocalDateIso(new Date(Date.now() + 180 * 86400000)));
        if (nextVal === null) return;
        emp.healthCardExpiry = nextVal.trim();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("البطاقة الصحية", "تحديث صلاحية البطاقة الصحية", emp.name, emp.id, `الانتهاء: ${emp.healthCardExpiry || 'غير محدد'}`);
        }
        await persistData();
        showToast(`🩺 تم تحديث تاريخ البطاقة الصحية للموظف (${emp.name})`);
    };

    function renderSmartOpsRadarV71() {
        const adminPane = document.getElementById("pillarPaneAdmin");
        if (!adminPane || sessionRole !== "hr") return;
        ensureV71CompanyData();

        let wrap = document.getElementById("v71SmartOpsRadarWrap");
        if (!wrap) {
            const firstBlock = adminPane.firstElementChild;
            if (firstBlock) firstBlock.insertAdjacentHTML("afterend", `<div id="v71SmartOpsRadarWrap" class="space-y-3 no-print"></div>`);
            else adminPane.insertAdjacentHTML("afterbegin", `<div id="v71SmartOpsRadarWrap" class="space-y-3 no-print"></div>`);
            wrap = document.getElementById("v71SmartOpsRadarWrap");
        }
        if (!wrap) return;

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const activeEmps = (curComp().employees || []).filter(e => getStatus(e.endDate) === "على رأس عمله");

        // 1. فترة التجربة (90 يوماً)
        const probationList = [];
        activeEmps.forEach(e => {
            if (!e.hireDate) return;
            const hd = new Date(e.hireDate);
            if (isNaN(hd)) return;
            const elapsed = Math.floor((today - hd) / 86400000);
            if (elapsed >= 0 && elapsed <= 90) {
                probationList.push({ emp: e, elapsed, remaining: 90 - elapsed });
            }
        });
        probationList.sort((a, b) => a.remaining - b.remaining);

        // 2. البطاقة الصحية (منتهية أو تنتهي خلال 30 يوم أو غير مدخلة)
        const healthAlerts = [];
        activeEmps.forEach(e => {
            if (!e.healthCardExpiry) return;
            const exp = new Date(e.healthCardExpiry);
            if (isNaN(exp)) return;
            const diff = Math.ceil((exp - today) / 86400000);
            if (diff <= 30) healthAlerts.push({ emp: e, diff });
        });
        healthAlerts.sort((a, b) => a.diff - b.diff);
        const missingHealthCnt = activeEmps.filter(e => !e.healthCardExpiry).length;

        // 3. المناسبات خلال 21 يوماً (أعياد الميلاد + ذكرى التعيين السنوية)
        const eventsList = [];
        activeEmps.forEach(e => {
            const bDays = daysUntilAnnualDateV71(e.dob);
            if (bDays !== null && bDays <= 21) {
                eventsList.push({ emp: e, kind: "birthday", inDays: bDays, label: bDays === 0 ? "🎂 عيد ميلاده اليوم!" : `🎂 عيد ميلاد بعد ${bDays} يوم` });
            }
            const aDays = daysUntilAnnualDateV71(e.hireDate);
            if (aDays !== null && aDays <= 21 && e.hireDate) {
                const yrs = now.getFullYear() - parseInt(String(e.hireDate).slice(0, 4), 10);
                if (yrs >= 1) {
                    eventsList.push({ emp: e, kind: "anniv", inDays: aDays, label: aDays === 0 ? `🎉 ذكرى التعيين (${yrs} سنة) اليوم!` : `🎉 ذكرى تعيين (${yrs} س) بعد ${aDays} يوم` });
                }
            }
        });
        eventsList.sort((a, b) => a.inDays - b.inDays);

        const buildGreetWa = (ev) => {
            const clean = formatSyrianWhatsAppNumber(ev.emp.phone);
            if (!clean) return "";
            const txt = ev.kind === "birthday"
                ? `🎂 كل عام وأنت بألف خير ${ev.emp.name}!\nباسم إدارة ${curComp().name} نتمنى لك عاماً سعيداً مليئاً بالصحة والنجاح والتوفيق.\n— ${OWNER_NAME} (إدارة الموارد البشرية)`
                : `🎉 مبارك لك ذكرى انضمامك إلى عائلة ${curComp().name} يا ${ev.emp.name}!\nنشكرك على التزامك وجهودك معنا ونتمنى لك مزيداً من التقدم والنجاح.\n— ${OWNER_NAME} (إدارة الموارد البشرية)`;
            return `<a href="https://wa.me/${clean}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-emerald-wa !py-0.5 !px-2.5 !text-[10.5px]"><span>💬 تهنئة</span></a>`;
        };

        wrap.innerHTML = `
            <div class="v71-radar-grid">
                <!-- بطاقة 1: فترة التجربة 90 يوماً -->
                <div class="v71-radar-box" style="border-top:3px solid #0284c7;">
                    <div class="flex items-center justify-between">
                        <h4 class="text-xs font-black">⏳ رادار فترة التجربة (90 يوماً)</h4>
                        <span class="v64-pillar-dot ${probationList.length ? 'v64-dot-info' : 'v64-dot-ok'}">${probationList.length} موظف</span>
                    </div>
                    <div class="space-y-1.5 max-h-40 overflow-y-auto">
                        ${!probationList.length ? `<p class="text-[11px] opacity-70 py-3 text-center">لا يوجد موظفون ضمن فترة التجربة حالياً ✓</p>` : probationList.slice(0, 6).map(x => `
                            <div class="v71-radar-row">
                                <div class="min-w-0">
                                    <b class="block truncate">${x.emp.name}</b>
                                    <span class="text-[10.5px] opacity-75">${x.emp.mainDept} • تعيين ${x.emp.hireDate}</span>
                                </div>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-black num-mono ${x.remaining <= 20 ? 'bg-amber-500/20 text-amber-700' : 'bg-sky-500/15 text-sky-700'}">متبقي ${x.remaining} يوم</span>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <!-- بطاقة 2: صلاحية البطاقة الصحية -->
                <div class="v71-radar-box" style="border-top:3px solid #0d9488;">
                    <div class="flex items-center justify-between">
                        <h4 class="text-xs font-black">🩺 رادار البطاقة الصحية</h4>
                        <span class="v64-pillar-dot ${healthAlerts.length ? 'v64-dot-danger' : 'v64-dot-ok'}">${healthAlerts.length} تنبيه</span>
                    </div>
                    <div class="space-y-1.5 max-h-40 overflow-y-auto">
                        ${!healthAlerts.length ? `
                            <p class="text-[11px] opacity-75 py-2 text-center">
                                لا توجد بطاقات صحية منتهية أو قريبة الانتهاء ✓
                                ${missingHealthCnt > 0 ? `<br><span class="text-[10.5px] opacity-75">(${missingHealthCnt} موظف بدون تاريخ بطاقة صحية مسجّل)</span>` : ''}
                            </p>
                        ` : healthAlerts.slice(0, 6).map(x => `
                            <div class="v71-radar-row">
                                <div class="min-w-0">
                                    <b class="block truncate">${x.emp.name}</b>
                                    <span class="text-[10.5px] num-mono ${x.diff < 0 ? 'text-rose-600 font-black' : 'text-amber-600 font-bold'}">${x.diff < 0 ? 'منتهية منذ ' + Math.abs(x.diff) + ' يوم' : 'تنتهي خلال ' + x.diff + ' يوم'}</span>
                                </div>
                                <button type="button" onclick="quickUpdateHealthCardV71('${x.emp.id}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10px]"><span>🔄 تحديث</span></button>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <!-- بطاقة 3: المناسبات وأعياد الميلاد -->
                <div class="v71-radar-box" style="border-top:3px solid #d97706;">
                    <div class="flex items-center justify-between">
                        <h4 class="text-xs font-black">🎉 المناسبات وأعياد الميلاد</h4>
                        <span class="v64-pillar-dot ${eventsList.length ? 'v64-dot-warn' : 'v64-dot-ok'}">${eventsList.length} مناسبة</span>
                    </div>
                    <div class="space-y-1.5 max-h-40 overflow-y-auto">
                        ${!eventsList.length ? `<p class="text-[11px] opacity-70 py-3 text-center">لا توجد أعياد ميلاد أو ذكرى تعيين خلال الـ 21 يوماً القادمة</p>` : eventsList.slice(0, 6).map(ev => `
                            <div class="v71-radar-row">
                                <div class="min-w-0">
                                    <b class="block truncate">${ev.emp.name}</b>
                                    <span class="text-[10.5px] font-bold text-amber-700">${ev.label}</span>
                                </div>
                                ${buildGreetWa(ev)}
                            </div>
                        `).join("")}
                    </div>
                </div>
            </div>
        `;
    }

    // ==================== (5) باج موظف رقمي مع QR Code حقيقي (وجه + قفا + PNG + طباعة) ====================
    window.openEmployeeBadgeModalV71 = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) { alert("⚠️ لم يتم العثور على الموظف!"); return; }

        const photoSrc = await resolveEmpMedia(emp, "personal").catch(() => emp.personalImg || "");
        const initials = String(emp.name || "م").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(" ");
        const pCfg = appData.platformConfig || {};
        const issueDate = getBasmaLocalDateIso();
        const st = getStatus(emp.endDate);

        document.getElementById("v71EmpBadgeModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v71EmpBadgeModal" class="fixed inset-0 z-[9995] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-3xl w-full p-5 space-y-4 text-right max-h-[94vh] overflow-y-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">🪪 بطاقة العمل الرقمية (Employee ID Badge + QR)</h3>
                            <p class="text-xs font-bold opacity-75">${emp.name} (#${emp.id}) — وجه أمامي وخلفي جاهز للطباعة أو الإرسال عبر واتساب</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v71EmpBadgeModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    <div id="v71BadgeCaptureArea" class="v71-badge-stage">
                        <!-- الوجه الأمامي -->
                        <div class="v71-id-badge-card">
                            <div class="v71-badge-top">
                                <div style="font-size:10.5px;font-weight:800;letter-spacing:0.6px;color:#fde68a !important;">${pCfg.platformName || 'منصة بصمة HR'}</div>
                                <div style="font-size:14px;font-weight:900;margin-top:2px;">${curComp().name}</div>
                            </div>
                            <div class="v71-badge-photo">
                                ${photoSrc && (photoSrc.startsWith("data:image") || photoSrc.startsWith("http") || photoSrc.startsWith("uploads/"))
                                    ? `<img src="${photoSrc}" alt="${emp.name}">`
                                    : `<div class="v71-p360-initials" style="width:100%;height:100%;border-radius:19px;background:#0c2344;color:#fde68a;display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:900;">${initials}</div>`}
                            </div>
                            <div style="padding:12px 16px 14px;flex:1;display:flex;flex-direction:column;justify-content:space-between;">
                                <div>
                                    <div style="font-size:17px;font-weight:900;color:#0f172a;line-height:1.3;">${emp.name}</div>
                                    <div style="font-size:12px;font-weight:800;color:#0369a1;margin-top:3px;">${emp.mainDept} — ${emp.subDept || 'عام'}</div>
                                    <div style="display:inline-block;margin-top:8px;padding:3px 12px;border-radius:999px;background:${st === 'على رأس عمله' ? '#ecfdf5' : '#fff1f2'};color:${st === 'على رأس عمله' ? '#047857' : '#be123c'};border:1px solid ${st === 'على رأس عمله' ? '#6ee7b7' : '#fda4af'};font-size:10.5px;font-weight:900;">${st}</div>
                                </div>
                                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:12px;font-size:11px;text-align:center;">
                                    <div style="padding:6px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;"><span style="display:block;font-size:9.5px;color:#64748b;">الرقم الوظيفي</span><b class="num-mono" style="color:#0f172a;">#${emp.id}</b></div>
                                    <div style="padding:6px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;"><span style="display:block;font-size:9.5px;color:#64748b;">زمرة الدم</span><b style="color:#be123c;">${emp.custom || '—'}</b></div>
                                    <div style="padding:6px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;"><span style="display:block;font-size:9.5px;color:#64748b;">الوردية</span><b style="color:#0f172a;">${emp.shift || 'كامل'}</b></div>
                                    <div style="padding:6px;border-radius:10px;background:#f1f5f9;border:1px solid #cbd5e1;"><span style="display:block;font-size:9.5px;color:#64748b;">تاريخ التعيين</span><b class="num-mono" style="color:#0f172a;">${emp.hireDate || '—'}</b></div>
                                </div>
                            </div>
                            <div style="background:#0c274d;color:#bae6fd;padding:7px;font-size:10px;font-weight:800;">بطاقة تعريف وظيفية معتمدة</div>
                        </div>

                        <!-- الوجه الخلفي مع QR Code -->
                        <div class="v71-id-badge-card">
                            <div style="background:#0c274d;color:#ffffff;padding:12px 14px;border-bottom:3px solid #fbbf24;">
                                <div style="font-size:12.5px;font-weight:900;color:#ffffff !important;">التحقق الرقمي السريع (QR)</div>
                                <div style="font-size:10px;color:#bae6fd !important;">امسح الرمز لعرض بطاقة التعريف</div>
                            </div>
                            <div style="padding:14px 16px;flex:1;display:flex;flex-direction:column;justify-content:space-between;align-items:center;">
                                <div id="v71BadgeQrBox" class="v71-badge-qr-wrap"></div>
                                <div style="font-size:10.5px;color:#334155;line-height:1.7;font-weight:700;">
                                    هذه البطاقة ملك لـ <b>${curComp().name}</b>، وفي حال العثور عليها يُرجى إعادتها أو الاتصال بإدارة الموارد البشرية.
                                </div>
                                <div style="width:100%;padding:8px 10px;border-radius:10px;background:#f0f9ff;border:1px solid #bae6fd;font-size:10.5px;font-weight:800;color:#0f172a;">
                                    <div>إدارة HR: ${pCfg.ownerName || OWNER_NAME}</div>
                                    <div class="num-mono" dir="ltr" style="color:#0369a1;">📞 ${pCfg.ownerPhone || OWNER_PHONE}</div>
                                    <div style="font-size:9.5px;color:#64748b;margin-top:2px;">تاريخ الإصدار: ${issueDate}</div>
                                </div>
                            </div>
                            <div style="background:linear-gradient(90deg,#0284c7,#0369a1,#fbbf24);height:8px;"></div>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                        <button type="button" onclick="downloadEmployeeBadgePngV71('${escAttrJs(emp.name)}', '${escAttrJs(emp.id)}')" class="btn-lux btn-azure-primary !py-2 !px-5"><span>📥 تنزيل الباج PNG عالي الدقة</span></button>
                        <button type="button" onclick="printEmployeeBadgeV71('${escAttrJs(emp.name)}', '${escAttrJs(emp.id)}')" class="btn-lux btn-ocean-royal !py-2 !px-5"><span>🖨️ طباعة الباج</span></button>
                        ${formatSyrianWhatsAppNumber(emp.phone) ? `<a href="https://wa.me/${formatSyrianWhatsAppNumber(emp.phone)}?text=${encodeURIComponent('مرحباً ' + emp.name + '، تم تجهيز بطاقة العمل الرقمية (ID Badge) الخاصة بك لدى ' + curComp().name)}" target="_blank" class="btn-lux btn-emerald-wa !py-2 !px-4"><span>💬 فتح واتساب الموظف</span></a>` : ''}
                    </div>
                </div>
            </div>
        `);

        // توليد QR Code حقيقي قابل للمسح
        const qrBox = document.getElementById("v71BadgeQrBox");
        const qrPayload = `BASMA HR | ${curComp().name}\nID: #${emp.id}\nName: ${emp.name}\nDept: ${emp.mainDept} - ${emp.subDept || ''}\nBlood: ${emp.custom || '-'}\nHR: ${pCfg.ownerPhone || OWNER_PHONE}`;
        if (qrBox && typeof QRCode !== "undefined") {
            try {
                new QRCode(qrBox, {
                    text: qrPayload,
                    width: 126,
                    height: 126,
                    colorDark: "#061326",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.M
                });
            } catch (e) {
                qrBox.innerHTML = `<div class="num-mono font-black text-xs text-sky-900">ID #${emp.id}</div>`;
            }
        } else if (qrBox) {
            qrBox.innerHTML = `<div class="num-mono font-black text-xs text-sky-900">ID #${emp.id}</div>`;
        }
    };

    window.downloadEmployeeBadgePngV71 = async function(empName, empId) {
        const el = document.getElementById("v71BadgeCaptureArea");
        if (!el || typeof html2canvas === "undefined") { alert("تعذر توليد الصورة!"); return; }
        showToast("📸 جاري حفظ الباج بدقة عالية PNG...");
        const canvas = await html2canvas(el, { scale: 2.5, backgroundColor: "#f1f5f9", useCORS: true });
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `باج_موظف_${empName}_${empId}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        showToast("✅ تم تنزيل الباج PNG بنجاح");
    };

    window.printEmployeeBadgeV71 = async function(empName, empId) {
        const el = document.getElementById("v71BadgeCaptureArea");
        if (!el || typeof html2canvas === "undefined") return;
        const canvas = await html2canvas(el, { scale: 2.5, backgroundColor: "#ffffff", useCORS: true });
        const dataUrl = canvas.toDataURL("image/png");
        openCleanPrintDocument(`باج_موظف_${empName}_${empId}`, "landscape", `<div style="text-align:center;padding:24px;"><img src="${dataUrl}" style="max-width:95%;height:auto;border-radius:12px;"></div>`);
    };

    // ==================== (6) مخطط تطوّر الرواتب والإضافي لآخر 6 أشهر (SVG Chart) ====================
    function buildPayrollTrendChartHtmlV71() {
        ensureV71CompanyData();
        const archives = (curComp().monthlyArchives || []).slice();
        const curYm = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const st = computeDashboardPillarStatsV64();

        const pointsMap = {};
        archives.forEach(a => {
            if (!a || !a.period) return;
            pointsMap[a.period] = {
                period: a.period,
                net: Number(a.sumNet) || 0,
                otBon: (Number(a.sumOt) || 0) + (Number(a.sumBon) || 0),
                ded: Number(a.sumDed) || 0,
                isLive: false
            };
        });
        pointsMap[curYm] = {
            period: curYm,
            net: st.totalNet,
            otBon: st.totalOvertimeAndBonus,
            ded: st.totalDeductAndShort,
            isLive: true
        };

        const pts = Object.values(pointsMap).sort((a, b) => String(a.period).localeCompare(String(b.period))).slice(-6);
        const maxVal = Math.max(1, ...pts.map(p => Math.max(p.net, p.otBon, p.ded)));

        let deltaBadge = `<span class="v64-pillar-dot v64-dot-info">الشهر الحالي المباشر</span>`;
        if (pts.length >= 2) {
            const prev = pts[pts.length - 2].net || 1;
            const curr = pts[pts.length - 1].net;
            const diffPct = Math.round(((curr - prev) / prev) * 100);
            deltaBadge = `<span class="v64-pillar-dot ${diffPct > 8 ? 'v64-dot-warn' : 'v64-dot-ok'}">${diffPct >= 0 ? '▲ +' : '▼ '}${diffPct}% عن الشهر السابق</span>`;
        }

        const W = 680, H = 200, padL = 22, padR = 22, padT = 24, padB = 34;
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;
        const slotW = plotW / Math.max(1, pts.length);

        const barsSvg = pts.map((pt, i) => {
            const cx = padL + slotW * i + slotW / 2;
            const netH = Math.max(6, Math.round((pt.net / maxVal) * plotH));
            const otH = Math.max(4, Math.round((pt.otBon / maxVal) * plotH));
            const barW = Math.min(34, slotW * 0.28);
            const yNet = padT + plotH - netH;
            const yOt = padT + plotH - otH;
            const shortVal = pt.net >= 1000000 ? (pt.net / 1000000).toFixed(1) + "M" : (pt.net >= 1000 ? Math.round(pt.net / 1000) + "K" : pt.net);
            return `
                <g class="v71-trend-bar-net">
                    <title>${pt.period} ${pt.isLive ? '(حالي)' : '(مؤرشف)'} | صافي الرواتب: ${pt.net.toLocaleString()} ل.س | الإضافي والمكافآت: +${pt.otBon.toLocaleString()} ل.س | الحسميات: -${pt.ded.toLocaleString()} ل.س</title>
                    <rect x="${(cx - barW - 2).toFixed(1)}" y="${yNet}" width="${barW}" height="${netH}" rx="6" fill="url(#v71NetGrad)"></rect>
                    <rect x="${(cx + 2).toFixed(1)}" y="${yOt}" width="${Math.max(12, barW * 0.7)}" height="${otH}" rx="5" fill="url(#v71OtGrad)"></rect>
                    <text x="${(cx - barW / 2 - 2).toFixed(1)}" y="${Math.max(12, yNet - 6)}" text-anchor="middle" font-size="10" font-weight="800" fill="currentColor" class="basma-fin-sensitive">${shortVal}</text>
                    <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor">${pt.period}${pt.isLive ? ' ●' : ''}</text>
                </g>
            `;
        }).join("");

        return `
            <div class="v71-trend-card space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                    <div>
                        <h4 class="text-sm font-black">📈 مخطط تطوّر كتلة الرواتب والإضافي (آخر ${pts.length} ${pts.length > 1 ? 'أشهر' : 'شهر'})</h4>
                        <p class="text-[11px] font-bold opacity-75">يقرأ تلقائياً من أرشيف الأشهر المغلقة والشهر الحالي المباشر</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        ${deltaBadge}
                        <span class="inline-flex items-center gap-1.5 text-[10.5px] font-bold"><span style="width:10px;height:10px;border-radius:3px;background:#0284c7;display:inline-block;"></span>صافي الرواتب</span>
                        <span class="inline-flex items-center gap-1.5 text-[10.5px] font-bold"><span style="width:10px;height:10px;border-radius:3px;background:#f59e0b;display:inline-block;"></span>الإضافي والمكافآت</span>
                    </div>
                </div>
                <svg viewBox="0 0 ${W} ${H}" class="v71-trend-svg">
                    <defs>
                        <linearGradient id="v71NetGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#38bdf8"/>
                            <stop offset="100%" stop-color="#0284c7"/>
                        </linearGradient>
                        <linearGradient id="v71OtGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stop-color="#fbbf24"/>
                            <stop offset="100%" stop-color="#d97706"/>
                        </linearGradient>
                    </defs>
                    <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.2" stroke-width="1"/>
                    <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="currentColor" stroke-opacity="0.12" stroke-dasharray="4 4"/>
                    ${barsSvg}
                </svg>
                ${pts.length < 2 ? `<div class="text-[11px] font-bold opacity-75 flex flex-wrap items-center justify-between gap-2 pt-1"><span>💡 عند إغلاق وأرشفة كل شهر سيظهر هنا التطور التاريخي التلقائي للمقارنة الشهرية.</span><button type="button" onclick="if(typeof openCloseMonthModal==='function') openCloseMonthModal()" class="btn-lux btn-dark-lux !py-0.5 !px-3 !text-[10.5px]"><span>🔒 أرشفة الشهر الحالي</span></button></div>` : ''}
            </div>
        `;
    }

    function renderFinanceTrendChartsV71() {
        if (sessionRole !== "hr") return;
        const chartHtml = buildPayrollTrendChartHtmlV71();

        const finPane = document.getElementById("pillarPaneFinance");
        if (finPane) {
            let wrap = document.getElementById("v71FinanceTrendWrap");
            if (!wrap) {
                finPane.insertAdjacentHTML("beforeend", `<div id="v71FinanceTrendWrap" class="no-print"></div>`);
                wrap = document.getElementById("v71FinanceTrendWrap");
            }
            if (wrap) wrap.innerHTML = chartHtml;
        }

        const v86TrendSlot = document.getElementById("v86StatsTrendSlot");
        if (v86TrendSlot) {
            v86TrendSlot.innerHTML = chartHtml;
        }
    }

    // ==================== (7) جدول الورديات والعطل الأسبوعية (Weekly Shift Roster + PNG لواتساب القسم) ====================
    const V71_WEEK_DAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
    const V71_SHIFT_CYCLE = [
        { key: "morning", label: "☀️ صباحي", cls: "v71-sh-morning" },
        { key: "evening", label: "🌙 مسائي", cls: "v71-sh-evening" },
        { key: "full", label: "⚡ كامل", cls: "v71-sh-full" },
        { key: "rotate", label: "🔄 مناوبة", cls: "v71-sh-rotate" },
        { key: "off", label: "🏖️ عطلة", cls: "v71-sh-off" }
    ];

    function getShiftMetaV71(key) {
        return V71_SHIFT_CYCLE.find(s => s.key === key) || V71_SHIFT_CYCLE[2];
    }

    function inferDefaultShiftKeyV71(empShiftStr) {
        const s = String(empShiftStr || "");
        if (s.includes("صباح")) return "morning";
        if (s.includes("مسائ")) return "evening";
        if (s.includes("مناوب")) return "rotate";
        return "full";
    }

    function getUpcomingSaturdayISO() {
        const d = new Date();
        const diffToSat = (6 - d.getDay() + 7) % 7;
        d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
        return getBasmaLocalDateIso(d);
    }

    window.openWeeklyRosterModalV71 = function(deptFilter = "الكل") {
        ensureV71CompanyData();
        const depts = Object.keys(curComp().departments || {});
        const weekStart = curComp().weeklyRoster._weekStart || getUpcomingSaturdayISO();

        document.getElementById("v71WeeklyRosterModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v71WeeklyRosterModal" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-6xl w-full p-5 space-y-4 text-right max-h-[94vh] overflow-y-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">📅 جدول الورديات والعطل الأسبوعية (السبت ← الجمعة)</h3>
                            <p class="text-xs font-bold opacity-75">اضغط على أي خلية لتبديل الوردية أو العطلة فوراً، ثم صدّر الجدول كصورة لإرسالها على مجموعة واتساب القسم</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v71WeeklyRosterModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs no-print">
                        <div class="flex flex-wrap items-center gap-2">
                            <select id="v71_ros_dept" onchange="renderWeeklyRosterTableV71()" class="lux-input !h-9 !py-1">
                                <option value="الكل">كل الأقسام</option>
                                ${depts.map(d => `<option value="${d}" ${d === deptFilter ? 'selected' : ''}>${d}</option>`).join("")}
                            </select>
                            <label class="inline-flex items-center gap-1.5 font-bold">
                                <span>بداية الأسبوع (السبت):</span>
                                <input type="date" id="v71_ros_start" value="${weekStart}" onchange="curComp().weeklyRoster._weekStart=this.value; renderWeeklyRosterTableV71();" class="lux-input !h-9 !py-1 num-mono">
                            </label>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="autoFillWeeklyRosterV71()" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs"><span>✨ توزيع تلقائي ذكي</span></button>
                            <button type="button" onclick="saveWeeklyRosterV71()" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>💾 حفظ ومزامنة</span></button>
                            <button type="button" onclick="exportWeeklyRosterPngV71()" class="btn-lux btn-emerald-wa !py-1.5 !px-4 !text-xs"><span>📸 تصدير صورة PNG لواتساب</span></button>
                            <button type="button" onclick="printWeeklyRosterV71()" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>🖨️ طباعة</span></button>
                        </div>
                    </div>

                    <div id="v71RosterCaptureWrap" class="p-3 rounded-2xl border bg-white text-slate-900 overflow-x-auto" style="border-color:var(--border-col);">
                        <div id="v71RosterTableHost"></div>
                    </div>
                </div>
            </div>
        `);
        renderWeeklyRosterTableV71();
    };

    window.renderWeeklyRosterTableV71 = function() {
        ensureV71CompanyData();
        const deptF = document.getElementById("v71_ros_dept")?.value || "الكل";
        const startStr = document.getElementById("v71_ros_start")?.value || getUpcomingSaturdayISO();
        const host = document.getElementById("v71RosterTableHost");
        if (!host) return;

        const baseDate = new Date(startStr);
        const dayHeaders = V71_WEEK_DAYS.map((name, i) => {
            let sub = "";
            if (!isNaN(baseDate)) {
                const d = new Date(baseDate.getTime() + i * 86400000);
                sub = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
            }
            return { name, sub };
        });

        const emps = (curComp().employees || []).filter(e =>
            getStatus(e.endDate) === "على رأس عمله" &&
            (deptF === "الكل" || e.mainDept === deptF)
        );
        const roster = curComp().weeklyRoster;
        const dailyOnDuty = [0, 0, 0, 0, 0, 0, 0];

        const rowsHtml = emps.map((e, idx) => {
            if (!Array.isArray(roster[e.id]) || roster[e.id].length !== 7) {
                const defKey = inferDefaultShiftKeyV71(e.shift);
                const arr = [defKey, defKey, defKey, defKey, defKey, defKey, defKey];
                arr[idx % 7] = "off";
                roster[e.id] = arr;
            }
            const cells = roster[e.id].map((shKey, dIdx) => {
                if (shKey !== "off") dailyOnDuty[dIdx]++;
                const meta = getShiftMetaV71(shKey);
                return `<td class="p-1"><div class="v71-shift-cell ${meta.cls}" onclick="cycleRosterCellV71('${escAttrJs(e.id)}', ${dIdx})">${meta.label}</div></td>`;
            }).join("");

            return `
                <tr>
                    <td class="p-2 num-mono font-bold text-slate-900">${idx + 1}</td>
                    <td class="p-2 text-right"><span class="rep-name-green" style="color:#15803d !important;font-weight:900;font-size:14px;">${e.name}</span> <span class="rep-id-red" style="color:#dc2626 !important;font-weight:900;font-size:13px;">(#${e.id})</span><div class="text-[10px] font-bold text-slate-500">${e.mainDept} — ${e.subDept || ''}</div></td>
                    ${cells}
                </tr>
            `;
        }).join("");

        host.innerHTML = `
            <div class="flex flex-wrap items-center justify-between pb-2.5 mb-2.5 border-b-2 border-sky-800 text-slate-900">
                <div>
                    <div class="text-sm font-black text-sky-900">${curComp().name} — جدول الورديات والعطل الأسبوعي</div>
                    <div class="text-[11px] font-bold text-slate-600">القسم: ${deptF} | يبدأ بتاريخ: <span class="num-mono">${startStr}</span> | إشراف: ${OWNER_NAME} (HR)</div>
                </div>
                <div class="text-[11px] font-extrabold text-sky-800">الكادر المدرج: <span class="num-mono">${emps.length}</span> موظف</div>
            </div>
            <table class="w-full text-xs text-center border-collapse">
                <thead>
                    <tr style="background:#0f294a;color:#ffffff;">
                        <th class="p-2 text-white">م</th>
                        <th class="p-2 text-right text-white">الموظف / القسم</th>
                        ${dayHeaders.map(dh => `<th class="p-2 text-white">${dh.name}<div class="text-[10px] font-normal opacity-80 num-mono">${dh.sub}</div></th>`).join("")}
                    </tr>
                </thead>
                <tbody>${rowsHtml || `<tr><td colspan="9" class="p-6 text-slate-500">لا يوجد موظفون نشطون في هذا القسم</td></tr>`}</tbody>
                <tfoot>
                    <tr style="background:#f0f9ff;color:#0f172a;font-weight:900;">
                        <td colspan="2" class="p-2 text-left">إجمالي المداومين يومياً:</td>
                        ${dailyOnDuty.map(c => `<td class="p-2 num-mono text-sky-800">${c} مداوم</td>`).join("")}
                    </tr>
                </tfoot>
            </table>
        `;
    };

    window.cycleRosterCellV71 = function(empId, dayIdx) {
        const roster = curComp().weeklyRoster;
        if (!Array.isArray(roster[empId])) return;
        const curKey = roster[empId][dayIdx];
        const i = V71_SHIFT_CYCLE.findIndex(s => s.key === curKey);
        const nextKey = V71_SHIFT_CYCLE[(i + 1) % V71_SHIFT_CYCLE.length].key;
        roster[empId][dayIdx] = nextKey;
        renderWeeklyRosterTableV71();
    };

    window.autoFillWeeklyRosterV71 = function() {
        const deptF = document.getElementById("v71_ros_dept")?.value || "الكل";
        const emps = (curComp().employees || []).filter(e =>
            getStatus(e.endDate) === "على رأس عمله" &&
            (deptF === "الكل" || e.mainDept === deptF)
        );
        const roster = curComp().weeklyRoster;
        emps.forEach((e, idx) => {
            const defKey = inferDefaultShiftKeyV71(e.shift);
            const arr = [defKey, defKey, defKey, defKey, defKey, defKey, defKey];
            arr[idx % 7] = "off";
            roster[e.id] = arr;
        });
        renderWeeklyRosterTableV71();
        showToast("✨ تم توزيع الورديات والعطل الأسبوعية بالتوازن تلقائياً");
    };

    window.saveWeeklyRosterV71 = async function() {
        curComp().weeklyRoster._weekStart = document.getElementById("v71_ros_start")?.value || getUpcomingSaturdayISO();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("جدول الورديات", "تحديث جدول الورديات الأسبوعي", document.getElementById("v71_ros_dept")?.value || "الكل", curComp().weeklyRoster._weekStart, "تم الحفظ والمزامنة");
        }
        await persistData();
        showToast("💾 تم حفظ ومزامنة جدول الورديات الأسبوعي بنجاح");
    };

    window.exportWeeklyRosterPngV71 = async function() {
        const el = document.getElementById("v71RosterCaptureWrap");
        if (!el || typeof html2canvas === "undefined") return;
        showToast("📸 جاري تجهيز صورة الجدول عالية الدقة لإرسالها عبر واتساب...");
        const deptF = document.getElementById("v71_ros_dept")?.value || "الكل";
        const startStr = document.getElementById("v71_ros_start")?.value || "";
        const canvas = await html2canvas(el, { scale: 2.2, backgroundColor: "#ffffff", useCORS: true });
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = `جدول_الورديات_${deptF}_${startStr}.png`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        showToast("✅ تم تنزيل صورة الجدول PNG — جاهزة للإرسال على مجموعة واتساب القسم");
    };

    window.printWeeklyRosterV71 = function() {
        const host = document.getElementById("v71RosterTableHost");
        if (!host) return;
        openCleanPrintDocument(`جدول_الورديات_الأسبوعي`, "landscape", host.innerHTML);
    };

    // ==================== (8) ربط سريع في شريط القيادة + القانوني + التدقيق + الملف 360° ====================
    function injectV71QuickActionButtons() {
        if (sessionRole !== "hr") return;

        // 1. أزرار «جدول الورديات» و «سجل التدقيق» في شريط النبض التنفيذي
        const pulseBar = document.getElementById("basmaExecPulseBar");
        if (pulseBar && !document.getElementById("v71QuickRosterBtn")) {
            const privBtn = document.getElementById("v64PrivacyBtn");
            if (privBtn) {
                privBtn.insertAdjacentHTML("beforebegin", `
                    <button type="button" id="v71QuickRosterBtn" onclick="openWeeklyRosterModalV71()" class="btn-lux btn-dark-lux !py-1 !px-3.5 !text-xs">
                        <span>📅 جدول الورديات</span>
                    </button>
                    <button type="button" id="v71QuickAuditBtn" onclick="openAuditTrailModal()" class="btn-lux btn-dark-lux !py-1 !px-3.5 !text-xs">
                        <span>🛡️ سجل التدقيق</span>
                    </button>
                `);
            }
        }

        // 2. حقن زر «براءة الذمة» بجانب كل موظف متوقف في المحور القانوني
        const legPane = document.getElementById("pillarPaneLegal");
        if (legPane && !legPane.hasAttribute("data-v71-clear-hooked")) {
            legPane.setAttribute("data-v71-clear-hooked", "1");
            const stoppedList = (curComp().employees || []).filter(e => getStatus(e.endDate) === "متوقف عن العمل");
            if (stoppedList.length) {
                legPane.querySelectorAll("div.flex.items-center.justify-between").forEach(row => {
                    const bEl = row.querySelector("b");
                    if (!bEl) return;
                    const match = stoppedList.find(e => e.name === bEl.innerText.trim());
                    if (match && !row.querySelector(".v71-clear-mini-btn")) {
                        row.insertAdjacentHTML("beforeend", `<button type="button" onclick="openClearanceDrawerV71('${match.id}')" class="v71-clear-mini-btn btn-lux btn-basma-leave !py-0.5 !px-2.5 !text-[10.5px]"><span>📑 براءة ذمة</span></button>`);
                    }
                });
            }
        }
    }

    // تسجيل تغيير كلمة السر ورؤساء الأقسام في سجل التدقيق تلقائياً
    const _v71OrigSavePass = window.saveNewPassword;
    if (typeof _v71OrigSavePass === "function") {
        window.saveNewPassword = async function() {
            const prevPass = appData.adminPass;
            const res = await _v71OrigSavePass.apply(this, arguments);
            if (appData.adminPass !== prevPass && typeof recordAuditLog === "function") {
                recordAuditLog("الأمان والصلاحيات", "تغيير كلمة مرور المدير (HR)", OWNER_NAME, "ADMIN", "تم تحديث كلمة المرور السرية");
                safeSaveAppDataToLocalStorage();
            }
            return res;
        };
    }

    const _v71OrigSaveDeptPasses = window.saveDeptHeadsConfig;
    if (typeof _v71OrigSaveDeptPasses === "function") {
        window.saveDeptHeadsConfig = async function() {
            const res = await _v71OrigSaveDeptPasses.apply(this, arguments);
            if (typeof recordAuditLog === "function") {
                recordAuditLog("الأمان والصلاحيات", "تحديث كلمات سر رؤساء الأقسام", "كافة الأقسام", "DEPTS", "تمت مزامنة كلمات المرور");
                safeSaveAppDataToLocalStorage();
            }
            return res;
        };
    }

    // ترقية ملف الموظف 360° (v70) لإضافة أزرار الباج QR + الإنذارات والشكر + براءة الذمة + صلاحية البطاقة الصحية
    const _v71OrigSmartSearch = window.runSmartSearch;
    window.runSmartSearch = function() {
        const res = _v71OrigSmartSearch.apply(this, arguments);
        if (!currentSearchedEmpId) return res;
        const emp = (curComp().employees || []).find(e => String(e.id) === String(currentSearchedEmpId));
        if (!emp) return res;

        const hero = document.querySelector("#employeeProfileCard .v70-p360-hero");
        if (hero && !hero.querySelector("#v71P360QuickStrip")) {
            const warnCnt = (emp.disciplinaryLogs || []).filter(l => l.type.includes("إنذار") || l.type.includes("لفت")).length;
            hero.insertAdjacentHTML("afterend", `
                <div id="v71P360QuickStrip" class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border text-xs no-print" style="background:var(--card-elevated);border-color:var(--border-col);">
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="openEmployeeBadgeModalV71('${escAttrJs(emp.id)}')" class="btn-lux btn-ocean-royal !py-1 !px-3.5 !text-[11px]"><span>🪪 باج الموظف QR</span></button>
                        <button type="button" onclick="openDisciplinaryDrawerV71('${escAttrJs(emp.id)}')" class="btn-lux btn-basma-advance !py-1 !px-3.5 !text-[11px]"><span>⚖️ الإنذارات والشكر (${(emp.disciplinaryLogs||[]).length})</span></button>
                        <button type="button" onclick="openClearanceDrawerV71('${escAttrJs(emp.id)}')" class="btn-lux btn-basma-leave !py-1 !px-3.5 !text-[11px]"><span>📑 تصفية وبراءة ذمة</span></button>
                        <button type="button" onclick="quickUpdateHealthCardV71('${escAttrJs(emp.id)}')" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>🩺 البطاقة الصحية: ${emp.healthCardExpiry || 'غير محدد'}</span></button>
                    </div>
                    ${warnCnt >= 2 ? `<span class="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-600 font-black text-[10.5px]">🚨 لديه ${warnCnt} إنذار</span>` : ''}
                </div>
            `);
        }
        return res;
    };

    // ربط أزرار الباج والإنذارات وبراءة الذمة في قائمة «⋯» بالسجل الشامل أيضاً
    const _v71OrigCompactRows = compactTableActionRowsV70;
    compactTableActionRowsV70 = function() {
        ["masterTableBody"].forEach(tbId => {
            const tbody = document.getElementById(tbId);
            if (!tbody) return;
            tbody.querySelectorAll("tr").forEach(tr => {
                const idTd = tr.children[1];
                const lastTd = tr.lastElementChild;
                if (!idTd || !lastTd) return;
                const empId = idTd.innerText.trim();
                const wrap = lastTd.querySelector("div") || lastTd;
                if (!wrap.querySelector(".v71-row-badge-btn")) {
                    wrap.insertAdjacentHTML("beforeend", `
                        <button type="button" onclick="openEmployeeBadgeModalV71('${empId}')" class="v71-row-badge-btn v70-tucked-btn">🪪 باج الموظف QR</button>
                        <button type="button" onclick="openDisciplinaryDrawerV71('${empId}')" class="v71-row-disc-btn v70-tucked-btn">⚖️ الإنذارات والشكر</button>
                        <button type="button" onclick="openClearanceDrawerV71('${empId}')" class="v71-row-clear-btn v70-tucked-btn">📑 تصفية وبراءة ذمة</button>
                    `);
                }
            });
        });
        return _v71OrigCompactRows.apply(this, arguments);
    };

    // ربط دورة التحديث الشاملة
    const _v71OrigRenderHub = renderExecutivePillarHubV64;
    renderExecutivePillarHubV64 = function() {
        _v71OrigRenderHub.apply(this, arguments);
        injectV71QuickActionButtons();
        renderSmartOpsRadarV71();
        renderFinanceTrendChartsV71();
    };

    const _v71OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v71OrigRenderAll.apply(this, arguments);
        injectHealthCardAndClearanceInFormV71();
        injectV71QuickActionButtons();
        renderSmartOpsRadarV71();
        renderFinanceTrendChartsV71();
        return res;
    };

    setTimeout(() => {
        ensureV71CompanyData();
        injectHealthCardAndClearanceInFormV71();
        if (isLoggedIn && sessionRole === "hr") {
            injectV71QuickActionButtons();
            renderSmartOpsRadarV71();
            renderFinanceTrendChartsV71();
        }
    }, 150);
