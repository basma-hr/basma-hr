// ==================== حزمة الترقية v90/v91: حفظ كلمات مرور الأقسام + الفهرس الذكي الإبداعي بشعار البصمة الكبير المتحرك وشارة BASMA PLATFORM + سهم الرجوع بكل الصفحات + صفحة الرادارات + لوحة الإدارة الموسّعة ====================
(function initBasmaV90Upgrade() {
    function esc90(s) {
        if (typeof window.escapeHtmlV75 === "function") return window.escapeHtmlV75(s);
        return String(s ?? "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
    }

    // تنظيف فوري لأي كلمات مرور مخزّنة بنص صريح سابقاً في localStorage (أمان v93)
    function purgeLegacyDeptPassLocalCacheV93() {
        try {
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith("basma_v90_dept_pass_cache_")) localStorage.removeItem(k);
            });
        } catch (e) {}
    }
    purgeLegacyDeptPassLocalCacheV93();

    window._v93VaultSyncedDepts = window._v93VaultSyncedDepts || {}; // compId -> Set(normalizedDept)

    function normDeptKeyV93(raw) {
        return String(raw || "").trim().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").toLowerCase();
    }

    window.fetchDeptPasswordsFromVaultV93 = async function(comp) {
        if (!comp || IS_VIP_HR_DEMO || sessionRole !== "hr") return { ok: false, sqlMissing: false };
        try {
            if (typeof ensureValidAuthTokenV75 === "function") {
                const okAuth = await ensureValidAuthTokenV75();
                if (!okAuth) return { ok: false, sqlMissing: false };
            }
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_get_dept_passwords`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({
                    p_state_id: SUPABASE_STATE_ID,
                    p_company_id: comp.id
                }),
                cache: "no-store"
            });
            if (res.status === 404) return { ok: false, sqlMissing: true };
            if (!res.ok) return { ok: false, sqlMissing: false };
            const json = await res.json();
            if (json && json.ok && json.deptPasswords && typeof json.deptPasswords === "object") {
                if (!comp.deptPasswords || typeof comp.deptPasswords !== "object") comp.deptPasswords = {};
                // مطابقة مفاتيح السحابة مع أسماء الأقسام الموجودة (حتى مع اختلاف الهمزات)
                const existingDepts = Object.keys(comp.departments || {});
                Object.entries(json.deptPasswords).forEach(([k, v]) => {
                    const cleanV = String(v || "").trim();
                    if (!cleanV) return;
                    const matchD = existingDepts.find(d => normDeptKeyV93(d) === normDeptKeyV93(k)) || k;
                    comp.deptPasswords[matchD] = cleanV;
                });
                const syncedSet = new Set((Array.isArray(json.vaultKeys) ? json.vaultKeys : []).map(normDeptKeyV93));
                window._v93VaultSyncedDepts[comp.id] = syncedSet;
                return { ok: true, sqlMissing: false };
            }
        } catch (e) {}
        return { ok: false, sqlMissing: false };
    };

    // ==================== (1) الحفظ الآمن المباشر في خزنة Supabase المحمية بـ RLS (v93) ====================
    async function forceSaveDeptPasswordsV90(comp, newMap, deleteMissing = false) {
        if (!comp) return { ok: false, vaultOk: false, sqlMissing: false, error: "" };
        if (!comp.deptPasswords || typeof comp.deptPasswords !== "object") comp.deptPasswords = {};
        if (deleteMissing) {
            comp.deptPasswords = {};
        }
        Object.entries(newMap || {}).forEach(([d, v]) => {
            const clean = String(v || "").trim();
            if (d && clean) comp.deptPasswords[d] = clean;
        });

        appData.isDefaultSeed = false;
        appData.updatedAt = Date.now();

        let vaultOk = false;
        let sqlMissing = false;
        let serverErr = "";

        if (!IS_VIP_HR_DEMO) {
            try {
                if (typeof ensureValidAuthTokenV75 === "function") {
                    const authed = await ensureValidAuthTokenV75();
                    if (!authed) serverErr = "انتهت جلسة المصادقة — أعد تسجيل الدخول بحساب المدير";
                }
                if (!serverErr) {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_dept_passwords`, {
                        method: "POST",
                        headers: getSupabaseHeaders(),
                        body: JSON.stringify({
                            p_state_id: SUPABASE_STATE_ID,
                            p_company_id: comp.id,
                            p_dept_passwords: comp.deptPasswords,
                            p_delete_missing: Boolean(deleteMissing)
                        })
                    });
                    if (res.status === 404) {
                        sqlMissing = true;
                    } else if (res.ok) {
                        const json = await res.json().catch(() => ({}));
                        if (json && json.ok) {
                            vaultOk = true;
                            window._v93VaultSyncedDepts[comp.id] = new Set(Object.keys(comp.deptPasswords).map(normDeptKeyV93));
                        } else {
                            serverErr = json?.error || "رفض السيرفر حفظ كلمات المرور";
                        }
                    } else {
                        const errJ = await res.json().catch(() => ({}));
                        serverErr = errJ?.message || ("HTTP " + res.status);
                    }
                }
            } catch (e) {
                serverErr = "تعذر الاتصال بسيرفر Supabase";
            }
        } else {
            vaultOk = true;
        }

        // مزامنة الحالة العامة أيضاً (لضمان توافق الأقسام والهيكل مع كل الأجهزة)
        const prevBypass = window._basmaBypassSmartMerge;
        window._basmaBypassSmartMerge = true;
        let pushOk = false;
        try {
            if (typeof window.pushToCloud === "function") {
                pushOk = await window.pushToCloud(true, true);
            }
        } finally {
            window._basmaBypassSmartMerge = prevBypass;
        }

        renderAllViews();
        return { ok: vaultOk || (!sqlMissing && pushOk && !serverErr), vaultOk, pushOk, sqlMissing, error: serverErr };
    }

    window.saveDeptHeadsConfig = async function() {
        const comp = curComp();
        if (!comp) return;
        const collected = {};
        document.querySelectorAll("[data-dept-pass]").forEach(inp => {
            const d = inp.getAttribute("data-dept-pass");
            const v = (inp.value || "").trim();
            if (d && v) collected[d] = v;
        });
        showToast("⏳ جاري حفظ كلمات مرور الأقسام في الخزنة السحابية المؤمّنة...");
        const res = await forceSaveDeptPasswordsV90(comp, collected, false);
        if (typeof recordAuditLog === "function") {
            recordAuditLog("الأمان والصلاحيات", "تحديث كلمات مرور روابط الأقسام", "رؤساء الأقسام", comp.id, res.vaultOk ? "تم الحفظ في الخزنة السحابية (v93)" : (res.error || "حفظ عام"));
        }
        if (res.vaultOk) {
            if (typeof closeDeptHeadsModal === "function") closeDeptHeadsModal();
            showToast("✅ تم حفظ ومزامنة كلمات مرور الأقسام في الخزنة السحابية بنجاح — تعمل فوراً من كل الأجهزة!");
        } else if (res.sqlMissing) {
            alert("⚠️ لتفعيل الخزنة الدائمة لكلمات مرور الأقسام، يرجى تنفيذ ملف:\n02_basma_v93_dept_password_vault_rpc.sql\nمرة واحدة في Supabase -> SQL Editor -> Run ثم اضغط حفظ مجدداً.");
        } else {
            showToast("⚠️ " + (res.error || "تعذر الحفظ في الخزنة السحابية — تحقق من الاتصال بـ Supabase"));
        }
    };

    // جلب أحدث كلمات المرور الحقيقية من الخزنة فور فتح نافذة «👥 رؤساء الأقسام»
    const _v93OrigOpenDeptHeadsModal = window.openDeptHeadsModal;
    if (typeof _v93OrigOpenDeptHeadsModal === "function") {
        window.openDeptHeadsModal = function() {
            _v93OrigOpenDeptHeadsModal.apply(this, arguments);
            if (typeof window.renderDeptHeadsVaultBadgesV93 === "function") window.renderDeptHeadsVaultBadgesV93();
            const comp = curComp();
            if (comp && sessionRole === "hr") {
                window.fetchDeptPasswordsFromVaultV93(comp).then(r => {
                    const modal = document.getElementById("deptHeadsModal");
                    if (r.ok && modal && !modal.classList.contains("hidden")) {
                        _v93OrigOpenDeptHeadsModal.apply(this, arguments);
                        if (typeof window.renderDeptHeadsVaultBadgesV93 === "function") window.renderDeptHeadsVaultBadgesV93();
                    }
                });
            }
        };
    }

    const _v90OrigPull = window.pullFromCloud;
    if (typeof _v90OrigPull === "function") {
        window.pullFromCloud = async function() {
            const res = await _v90OrigPull.apply(this, arguments);
            const comp = curComp();
            if (res && comp && sessionRole === "hr" && !IS_VIP_HR_DEMO) {
                await window.fetchDeptPasswordsFromVaultV93(comp);
            }
            return res;
        };
    }

    // ==================== (2) نظام سهم الرجوع الذكي الموحد في كل الصفحات (v91) ====================
    window._v91CurrentTab = "dashboard";
    window._v91TabHistory = [];

    const V91_PAGE_TITLES = {
        form: "➕ إضافة وتعديل موظف",
        payroll: "💰 مسير الرواتب والساعات (208 س)",
        search: "🔍 الاستعلام والبطاقة الذكية 360°",
        reports: "📑 التقارير الرسمية والطباعة",
        master: "🗂️ السجل الشامل والأقسام",
        stats: "📊 التحليل الإحصائي والمالي",
        talent: "🌟 المواهب والخدمة الذاتية (ESS/ATS)",
        radars: "📡 الرادارات والتنبيهات الذكية"
    };

    window.v91GoBack = function() {
        if (sessionRole !== "hr") return;
        const prev = window._v91TabHistory.length ? window._v91TabHistory.pop() : "dashboard";
        window._v91NavigatingBack = true;
        try {
            window.switchTab(prev || "dashboard");
        } finally {
            window._v91NavigatingBack = false;
        }
    };

    function ensureUniversalBackBarsV91() {
        if (sessionRole !== "hr") return;
        Object.entries(V91_PAGE_TITLES).forEach(([tabKey, title]) => {
            const sec = document.getElementById("view-" + tabKey);
            if (!sec) return;
            let bar = sec.querySelector(":scope > .v91-page-back-bar");
            const prevTab = window._v91TabHistory.length ? window._v91TabHistory[window._v91TabHistory.length - 1] : "dashboard";
            const prevLabel = prevTab === "dashboard" ? "لوحة القيادة" : (V91_PAGE_TITLES[prevTab] || "السابق").replace(/^[^\u0600-\u06FF]+/, "").trim();

            if (!bar) {
                sec.insertAdjacentHTML("afterbegin", `
                    <div class="v91-page-back-bar no-print" data-v91-back-for="${tabKey}">
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="v91GoBack()" class="v91-back-btn-main" title="الرجوع للصفحة السابقة">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                                <span>رجوع</span>
                            </button>
                            <button type="button" onclick="switchTab('dashboard')" class="v91-home-btn-mini" title="العودة مباشرة إلى الفهرس الذكي">
                                <span>🏠 الفهرس الذكي</span>
                            </button>
                        </div>
                        <div class="v91-breadcrumb-pill">
                            <span class="cursor-pointer hover:underline" onclick="switchTab('dashboard')">لوحة القيادة</span>
                            <span class="opacity-50">‹</span>
                            <b>${esc90(title)}</b>
                        </div>
                    </div>
                `);
                bar = sec.querySelector(":scope > .v91-page-back-bar");
            }
            const btnSpan = bar?.querySelector(".v91-back-btn-main span");
            if (btnSpan) {
                btnSpan.innerText = prevTab && prevTab !== tabKey ? `رجوع إلى ${prevLabel}` : "رجوع للوحة القيادة";
            }
        });
    }

    // ==================== (3) إضافة تبويب وصفحة «📡 الرادارات والتنبيهات» المستقلة ====================
    function ensureRadarsTabAndViewV90() {
        const navTabs = document.getElementById("hrNavTabs");
        if (navTabs && !document.getElementById("tab-radars")) {
            const statsTab = document.getElementById("tab-stats");
            const btnHtml = `
                <button onclick="switchTab('radars')" id="tab-radars" class="nav-tab">
                    📡 الرادارات والتنبيهات
                    <span id="v90RadarsNavBadge" class="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] num-mono font-bold">0</span>
                </button>
            `;
            if (statsTab) statsTab.insertAdjacentHTML("afterend", btnHtml);
            else navTabs.insertAdjacentHTML("beforeend", btnHtml);
        }

        const mainEl = document.querySelector("main");
        if (mainEl && !document.getElementById("view-radars")) {
            mainEl.insertAdjacentHTML("beforeend", `<section id="view-radars" class="hidden space-y-5"></section>`);
        }
    }

    function computeRadarsDataV90() {
        const comp = curComp() || { employees: [], hrAlerts: [], departments: {} };
        const emps = comp.employees || [];
        const alerts = comp.hrAlerts || [];
        const unreadAlerts = alerts.filter(a => !a.read);

        const activeEmps = emps.filter(e => getStatus(e.endDate) === "على رأس عمله");
        const stoppedEmps = emps.filter(e => getStatus(e.endDate) === "متوقف عن العمل");
        const minors = activeEmps.filter(e => { const a = calcAge(e.dob); return a !== "" && a < 18; });
        const missingDocs = activeEmps.filter(e => !e.natId || !e.phone || !e.dob || (!e.idFrontImg && !e.civilRegImg));
        const uninsured = activeEmps.filter(e => !e.socialSecurityRegistered);
        const probationSoon = activeEmps.filter(e => {
            if (!e.hireDate) return false;
            const d = new Date(e.hireDate);
            if (isNaN(d)) return false;
            const diffDays = Math.floor((Date.now() - d.getTime()) / 86400000);
            return diffDays >= 60 && diffDays <= 95;
        });

        const topRated = [...activeEmps]
            .filter(e => Number(e.rating || 0) > 0)
            .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
            .slice(0, 5);

        const totalRadarCount = unreadAlerts.length + minors.length + probationSoon.length;
        const badge = document.getElementById("v90RadarsNavBadge");
        if (badge) {
            badge.innerText = unreadAlerts.length;
            badge.style.display = unreadAlerts.length > 0 ? "inline-flex" : "none";
        }
        return { comp, emps, activeEmps, stoppedEmps, alerts, unreadAlerts, minors, missingDocs, uninsured, probationSoon, topRated, totalRadarCount };
    }

    window.renderRadarsPageV90 = function() {
        ensureRadarsTabAndViewV90();
        const sec = document.getElementById("view-radars");
        if (!sec || sessionRole !== "hr") return;
        const d = computeRadarsDataV90();

        sec.innerHTML = `
            <div class="lux-card p-5 flex flex-wrap items-center justify-between gap-3 border-r-4 border-r-sky-500">
                <div>
                    <h2 class="font-title text-lg font-black text-sky-700">📡 مركز الرادارات والتنبيهات والرقابة الذكية</h2>
                    <p class="text-xs font-bold opacity-75 mt-0.5">متابعة لحظية لتنبيهات رؤساء الأقسام، نواقص الملفات، القاصرين، فترة التجربة، والتأمينات الاجتماعية في صفحة واحدة مستقلة</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="playAlertAlarmSound()" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>🔊 تجربة صوت الإنذار</span></button>
                    <button type="button" onclick="markAllAlertsRead().then(()=>renderRadarsPageV90())" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>✓ تحديد التنبيهات كمقروءة</span></button>
                </div>
            </div>

            <div class="lux-card p-5 space-y-3 border-r-4 border-r-rose-500">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b" style="border-color:var(--border-col);">
                    <div class="flex items-center gap-2">
                        <h3 class="font-title text-sm font-black">🔔 سجل تنبيهات رؤساء الأقسام</h3>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-500/15 text-rose-700 border border-rose-400/40">${d.unreadAlerts.length} غير مقروء</span>
                    </div>
                    ${d.alerts.length ? `<button type="button" onclick="if(confirm('مسح جميع التنبيهات؟')) clearAllAlerts().then(()=>renderRadarsPageV90())" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]"><span>🗑️ مسح السجل</span></button>` : ''}
                </div>
                <div class="space-y-2 max-h-72 overflow-y-auto">
                    ${!d.alerts.length ? `<div class="p-6 text-center text-xs font-bold opacity-65">لا توجد تنبيهات واردة من رؤساء الأقسام حالياً.</div>` : d.alerts.slice(0, 30).map(a => `
                        <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${a.read ? 'opacity-75' : 'border-sky-400 bg-sky-500/10'}" style="border-color:var(--border-col);">
                            <div>
                                <span class="px-2 py-0.5 rounded-full text-[10.5px] font-black ${a.action === 'حذف' ? 'bg-rose-500/20 text-rose-700' : 'bg-sky-500/20 text-sky-800'}">${esc90(a.action)}</span>
                                <b class="mr-1.5">قسم (${esc90(a.dept)})</b> — <b>${esc90(a.empName)}</b> <span class="num-mono opacity-75">(#${esc90(a.empId)})</span>
                            </div>
                            <span class="num-mono text-[11px] opacity-70">${esc90(a.time || '')}</span>
                        </div>
                    `).join("")}
                </div>
            </div>

            <div class="v90-radars-grid">
                <div class="v90-radar-card" style="--radar-color:#f59e0b;">
                    <div class="flex items-center justify-between">
                        <h4 class="font-black text-sm">🪪 رادار نواقص الملفات والوثائق</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black bg-amber-500/15 text-amber-800">${d.missingDocs.length}</span>
                    </div>
                    <div class="v90-radar-list">
                        ${!d.missingDocs.length ? `<div class="text-xs font-bold text-emerald-700 p-3">✅ جميع ملفات الموظفين مكتملة!</div>` : d.missingDocs.slice(0, 20).map(e => `
                            <div class="v90-radar-row">
                                <div><b>${esc90(e.name)}</b> <span class="num-mono opacity-70">(#${esc90(e.id)})</span><div class="text-[10.5px] opacity-75">${esc90(e.mainDept)}</div></div>
                                <button type="button" onclick="loadEmployeeToForm('${esc90(e.id)}')" class="btn-lux btn-azure-primary !py-0.5 !px-2.5 !text-[10.5px]">استكمال</button>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="v90-radar-card" style="--radar-color:#e11d48;">
                    <div class="flex items-center justify-between">
                        <h4 class="font-black text-sm">⚠️ رادار القاصرين (تحت 18 سنة)</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black bg-rose-500/15 text-rose-700">${d.minors.length}</span>
                    </div>
                    <div class="v90-radar-list">
                        ${!d.minors.length ? `<div class="text-xs font-bold text-emerald-700 p-3">✅ لا يوجد قاصرون على رأس العمل.</div>` : d.minors.map(e => `
                            <div class="v90-radar-row">
                                <div><b>${esc90(e.name)}</b> <span class="num-mono text-rose-700 font-black">(${calcAge(e.dob)} سنة)</span><div class="text-[10.5px] opacity-75">${esc90(e.mainDept)}</div></div>
                                <button type="button" onclick="loadEmployeeToForm('${esc90(e.id)}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10.5px]">ملف</button>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="v90-radar-card" style="--radar-color:#0284c7;">
                    <div class="flex items-center justify-between">
                        <h4 class="font-black text-sm">⏳ رادار انتهاء فترة التجربة (60-95 يوم)</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black bg-sky-500/15 text-sky-800">${d.probationSoon.length}</span>
                    </div>
                    <div class="v90-radar-list">
                        ${!d.probationSoon.length ? `<div class="text-xs font-bold opacity-70 p-3">لا توجد فترات تجربة قريبة الانتهاء حالياً.</div>` : d.probationSoon.map(e => `
                            <div class="v90-radar-row">
                                <div><b>${esc90(e.name)}</b><div class="text-[10.5px] opacity-75">مباشرة: ${esc90(e.hireDate)} — ${esc90(e.mainDept)}</div></div>
                                <button type="button" onclick="openEmpRatingModal('${esc90(e.id)}')" class="btn-basma-star !py-0.5 !px-2.5 !text-[10.5px]">تقييم</button>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="v90-radar-card" style="--radar-color:#7c3aed;">
                    <div class="flex items-center justify-between">
                        <h4 class="font-black text-sm">🛡️ رادار غير المسجلين بالتأمينات</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black bg-purple-500/15 text-purple-800">${d.uninsured.length}</span>
                    </div>
                    <div class="v90-radar-list">
                        ${!d.uninsured.length ? `<div class="text-xs font-bold text-emerald-700 p-3">✅ جميع الموظفين مسجلون بالتأمينات!</div>` : d.uninsured.slice(0, 20).map(e => `
                            <div class="v90-radar-row">
                                <div><b>${esc90(e.name)}</b> <span class="num-mono opacity-70">(#${esc90(e.id)})</span><div class="text-[10.5px] opacity-75">${esc90(e.mainDept)}</div></div>
                                <button type="button" onclick="loadEmployeeToForm('${esc90(e.id)}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10.5px]">تعديل</button>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="v90-radar-card" style="--radar-color:#eab308;">
                    <div class="flex items-center justify-between">
                        <h4 class="font-black text-sm">🏆 الأعلى تقييماً (مرشحو موظف الشهر)</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black bg-amber-500/15 text-amber-800">${d.topRated.length}</span>
                    </div>
                    <div class="v90-radar-list">
                        ${!d.topRated.length ? `<div class="text-xs font-bold opacity-70 p-3">لم يتم تقييم أي موظف بعد.</div>` : d.topRated.map(e => `
                            <div class="v90-radar-row">
                                <div><b>${esc90(e.name)}</b><div class="text-[10.5px] opacity-75">${esc90(e.mainDept)}</div></div>
                                <span class="star-rating-badge" onclick="openEmpRatingModal('${esc90(e.id)}')">⭐ ${e.rating}/5</span>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="v90-radar-card" style="--radar-color:#059669;">
                    <div class="flex items-center justify-between">
                        <h4 class="font-black text-sm">🛑 المتوقفون عن العمل</h4>
                        <span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-black bg-rose-500/15 text-rose-700">${d.stoppedEmps.length}</span>
                    </div>
                    <div class="v90-radar-list">
                        ${!d.stoppedEmps.length ? `<div class="text-xs font-bold text-emerald-700 p-3">لا يوجد موظفون متوقفون.</div>` : d.stoppedEmps.slice(0, 20).map(e => `
                            <div class="v90-radar-row">
                                <div><b>${esc90(e.name)}</b><div class="text-[10.5px] opacity-75">انتهاء: ${esc90(e.endDate || '—')} — ${esc90(e.mainDept)}</div></div>
                                <button type="button" onclick="loadEmployeeToForm('${esc90(e.id)}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10.5px]">فتح</button>
                            </div>
                        `).join("")}
                    </div>
                </div>
            </div>
        `;
        ensureUniversalBackBarsV91();
    };

    // ==================== (4) لوحة القيادة الإبداعية v91: شعار البصمة الكبير المتحرك + شارة BASMA PLATFORM + الفهرس الذكي ====================
    function buildSmartIndexCategoriesHtmlV91(d, queryStr) {
        const q = String(queryStr || "").trim().toLowerCase();
        const categories = [
            {
                title: "👥 شؤون الموظفين والملفات",
                cards: [
                    { icon: "➕", title: "إضافة وتعديل موظف", desc: "بطاقة الإدخال الذكية، صور الهوية، والعُهد", badge: "إدخال سريع", accent: "linear-gradient(90deg,#38bdf8,#0284c7)", action: "switchTab('form')" },
                    { icon: "🗂️", title: "السجل الشامل والأقسام", desc: "استعراض كافة الموظفين وفرزهم حسب الأقسام", badge: `${d.emps.length} موظف`, accent: "linear-gradient(90deg,#0ea5e9,#1d4ed8)", action: "switchTab('master')" },
                    { icon: "🔍", title: "الاستعلام والبطاقة 360°", desc: "بحث فوري بملف الموظف، وثائقه، وعُهده", badge: "ملف 360°", accent: "linear-gradient(90deg,#0284c7,#0369a1)", action: "switchTab('search')" },
                    { icon: "📅", title: "جدول الورديات الأسبوعي", desc: "توزيع الورديات والعطل الأسبوعية للفرق", badge: "جدولة", accent: "linear-gradient(90deg,#0d9488,#0f766e)", action: "if(typeof openWeeklyRosterModalV71==='function') openWeeklyRosterModalV71(); else switchTab('master');" }
                ]
            },
            {
                title: "💰 الرواتب، الدوام، والرقابة الذكية",
                cards: [
                    { icon: "💰", title: "مسير الرواتب والساعات (208 س)", desc: "احتساب الساعات، الإضافي 1.5x، السلف، وكشوف واتساب", badge: `${d.activeEmps.length} نشط`, accent: "linear-gradient(90deg,#10b981,#059669)", action: "switchTab('payroll')" },
                    { icon: "📡", title: "الرادارات والتنبيهات المستقلة", desc: "تنبيهات الأقسام، نواقص الملفات، القاصرون، والتجربة", badge: d.unreadAlerts.length ? `${d.unreadAlerts.length} جديد` : "مستقر", accent: "linear-gradient(90deg,#f43f5e,#e11d48)", action: "switchTab('radars')" },
                    { icon: "📑", title: "التقارير الرسمية والطباعة", desc: "مصمّم التقارير، قوالب جاهزة، وتصدير PDF و Excel", badge: "تقارير HD", accent: "linear-gradient(90deg,#6366f1,#4f46e5)", action: "switchTab('reports')" },
                    { icon: "📊", title: "التحليل الإحصائي والمالي", desc: "مؤشرات الاستقرار، توزيع الكادر، ومخطط الرواتب", badge: "تحليل", accent: "linear-gradient(90deg,#8b5cf6,#6d28d9)", action: "switchTab('stats')" }
                ]
            },
            {
                title: "⚙️ الإدارة العليا، المواهب، والتحكم الكامل",
                cards: [
                    { icon: "🛠️", title: "لوحة الإدارة والتحكم الشامل", desc: "إدارة كل شيء: كلمات سر الأقسام، الهيكل، الهوية، والأمان", badge: "تحكم كامل", accent: "linear-gradient(90deg,#f59e0b,#d97706)", action: "openV90AdminControlCenter('dept_heads')" },
                    { icon: "👥", title: "روابط وكلمات سر رؤساء الأقسام", desc: "تعديل كلمات المرور ونسخ روابط الأقسام المعزولة", badge: `${Object.keys(d.comp.departments || {}).length} أقسام`, accent: "linear-gradient(90deg,#0284c7,#2563eb)", action: "openDeptHeadsModal()" },
                    { icon: "🌟", title: "المواهب والخدمة الذاتية (ESS/ATS)", desc: "التوظيف، طلبات الموظفين، التدريب، وتقييم الأداء", badge: "مواهب", accent: "linear-gradient(90deg,#14b8a6,#0d9488)", action: "switchTab('talent')" },
                    ...(typeof window.isPlatformOwnerV76 === "function" && window.isPlatformOwnerV76() && !IS_VIP_HR_DEMO ? [{ icon: "👑", title: "لوحة المالك الخارقة (التحكم الكامل)", desc: "إدارة جميع المنشآت، كلمات المرور، وتعديل كل تفاصيل الموقع العام", badge: `${Object.keys(appData.companies || {}).length} منشآت`, accent: "linear-gradient(90deg,#d97706,#0067c0)", action: "if(typeof openBasmaOwnerStudioV116==='function') openBasmaOwnerStudioV116('facilities'); else openV90AdminControlCenter('facilities');" }] : [])
                ]
            }
        ];

        const html = categories.map(cat => {
            const visibleCards = cat.cards.filter(c => !q || (c.title + " " + c.desc + " " + c.badge).toLowerCase().includes(q));
            if (!visibleCards.length) return "";
            return `
                <div class="v90-cat-block">
                    <div class="v90-cat-header">
                        <span class="v90-cat-title">${cat.title}</span>
                        <span class="text-[11px] font-bold opacity-65">${visibleCards.length} وحدات</span>
                    </div>
                    <div class="v90-cards-grid">
                        ${visibleCards.map(c => `
                            <div onclick="${c.action}" class="v90-hub-card" style="--card-accent:${c.accent};">
                                <div class="flex items-start justify-between gap-2">
                                    <span class="v90-hub-icon">${c.icon}</span>
                                    <span class="v90-hub-badge">${c.badge}</span>
                                </div>
                                <div>
                                    <h3 class="font-title text-sm font-black">${c.title}</h3>
                                    <p class="text-[11.5px] font-semibold opacity-75 mt-1 leading-relaxed">${c.desc}</p>
                                </div>
                                <div class="v91-hub-card-foot">
                                    <span>فتح الوحدة</span>
                                    <span class="v91-hub-arrow">←</span>
                                </div>
                            </div>
                        `).join("")}
                    </div>
                </div>
            `;
        }).join("");

        return html || `<div class="lux-card p-8 text-center text-sm font-bold opacity-70">لا توجد وحدة مطابقة للبحث.</div>`;
    }

    window.filterV91SmartIndexCards = function() {
        const host = document.getElementById("v91CardsHost");
        if (!host) return;
        const q = document.getElementById("v90IndexSearchInput")?.value || "";
        const d = computeRadarsDataV90();
        host.innerHTML = buildSmartIndexCategoriesHtmlV91(d, q);
    };

    window.renderSmartIndexDashboardV90 = function() {
        if (sessionRole !== "hr") return;
        document.body.classList.add("v90-smart-dash-active");
        const dash = document.getElementById("view-dashboard");
        if (!dash) return;

        let root = document.getElementById("v90SmartIndexRoot");
        if (!root) {
            dash.insertAdjacentHTML("afterbegin", `<div id="v90SmartIndexRoot"></div>`);
            root = document.getElementById("v90SmartIndexRoot");
        }

        const prevQ = document.getElementById("v90IndexSearchInput")?.value || "";
        const d = computeRadarsDataV90();
        const payrollSum = d.activeEmps.reduce((s, e) => s + (typeof calculateEmployeePayroll === "function" ? calculateEmployeePayroll(e).netSalary : (Number(e.salary) || 0)), 0);
        const now = new Date();
        const hr = now.getHours();
        const greet = hr < 12 ? "☀️ صباح الخير" : (hr < 18 ? "🌤️ مساء الخير" : "🌙 مساء النور");
        const dateLabel = now.toLocaleDateString("ar-SY", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
        const pCfg = appData.platformConfig || {};
        const fpSvg = (typeof BASMA_OVAL_FP_SVG !== "undefined") ? BASMA_OVAL_FP_SVG : "👆";

        root.innerHTML = `
            <div class="v90-hero-banner">
                <div class="v91-hero-brand-cluster">
                    <!-- شعار البصمة الكبير والمتحرك -->
                    <div class="v91-hero-fp-stage" onclick="if(typeof openFounderDigitalCard==='function') openFounderDigitalCard();" title="منصة بصمة HR — اضغط لعرض البطاقة الرقمية">
                        <div class="v91-hero-fp-radar"></div>
                        <div class="v91-hero-fp-radar r2"></div>
                        <div class="v91-hero-fp-orbit"></div>
                        <div class="v91-hero-fp-medallion">
                            ${fpSvg}
                            <div class="v91-hero-fp-laser"></div>
                        </div>
                    </div>

                    <!-- هوية المنصة + شارة BASMA PLATFORM الإنجليزية المتحركة -->
                    <div class="space-y-2">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="v91-en-hero-badge" onclick="if(typeof openFounderDigitalCard==='function') openFounderDigitalCard();">
                                <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                <span class="v91-en-hero-text">BASMA PLATFORM</span>
                            </span>
                            <span class="v91-hero-clock-pill">
                                <span>📅</span>
                                <span>${esc90(dateLabel)}</span>
                            </span>
                        </div>

                        <h1 class="font-title text-2xl md:text-3xl font-black" style="color:#ffffff;">
                            <span class="basma-gold-title" style="-webkit-text-fill-color:transparent;">${esc90(pCfg.platformName || "منصة بصمة")}</span>
                            <span class="text-base md:text-lg font-extrabold opacity-90 mr-1" style="color:#bae6fd;">— الفهرس التنفيذي الذكي</span>
                        </h1>

                        <p class="text-xs md:text-sm font-bold" style="color:#e0f2fe;">
                            <span style="color:#fde68a;">${greet}، ${esc90(pCfg.ownerName || OWNER_NAME)}</span>
                            <span class="mx-1.5 opacity-50">•</span>
                            <span>المنشأة النشطة: <b>${esc90(d.comp.name || "")}</b></span>
                        </p>
                    </div>
                </div>

                <div class="v91-hero-actions-col">
                    <div class="flex flex-wrap items-center justify-center gap-2">
                        <button type="button" onclick="openV90AdminControlCenter('dept_heads')" class="btn-lux btn-basma-advance !py-2.5 !px-4"><span>🛠️ لوحة الإدارة الشاملة</span></button>
                        <button type="button" onclick="switchTab('radars')" class="btn-lux btn-crimson-lux !py-2.5 !px-4"><span>📡 الرادارات (${d.unreadAlerts.length})</span></button>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 text-[11px] font-bold opacity-85">
                        <span class="px-2.5 py-0.5 rounded-full bg-white/10 border border-sky-300/30">☁️ متزامن مع Supabase</span>
                        <span class="px-2.5 py-0.5 rounded-full bg-white/10 border border-amber-300/30">✨ الإصدار v91</span>
                    </div>
                </div>
            </div>

            <div class="v90-kpi-row">
                <div onclick="switchTab('master')" class="v90-kpi-pill" style="--kpi-accent:#0284c7;">
                    <div><span class="text-[11px] font-bold opacity-75 block">إجمالي الكادر</span><b class="text-2xl num-mono font-black text-sky-700">${d.emps.length}</b></div>
                    <span class="text-2xl">👥</span>
                </div>
                <div onclick="switchTab('master')" class="v90-kpi-pill" style="--kpi-accent:#10b981;">
                    <div><span class="text-[11px] font-bold opacity-75 block">نشطون على رأس العمل</span><b class="text-2xl num-mono font-black text-emerald-700">${d.activeEmps.length}</b></div>
                    <span class="text-2xl">✅</span>
                </div>
                <div onclick="switchTab('payroll')" class="v90-kpi-pill" style="--kpi-accent:#f59e0b;">
                    <div><span class="text-[11px] font-bold opacity-75 block">كتلة الرواتب النشطة</span><b class="text-lg num-mono font-black text-amber-700 basma-fin-sensitive">${payrollSum.toLocaleString()}</b></div>
                    <span class="text-2xl">💰</span>
                </div>
                <div onclick="switchTab('radars')" class="v90-kpi-pill" style="--kpi-accent:#e11d48;">
                    <div><span class="text-[11px] font-bold opacity-75 block">تنبيهات الأقسام الجديدة</span><b class="text-2xl num-mono font-black text-rose-700">${d.unreadAlerts.length}</b></div>
                    <span class="text-2xl">🔔</span>
                </div>
            </div>

            <div class="v90-index-search-wrap">
                <div class="flex items-center gap-2 flex-1 min-w-[240px]">
                    <span class="text-base">🔎</span>
                    <input type="text" id="v90IndexSearchInput" value="${esc90(prevQ)}" oninput="filterV91SmartIndexCards()" placeholder="ابحث في فهرس المنصة (رواتب، تقارير، عهد، رادارات، أقسام، أمان...)" class="flex-1 lux-input !h-9">
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs">
                    <button type="button" onclick="switchTab('form')" class="btn-lux btn-azure-primary !py-1.5 !px-3.5"><span>+ موظف جديد</span></button>
                    <button type="button" onclick="pullFromCloud(true)" class="btn-lux btn-dark-lux !py-1.5 !px-3.5"><span>🔄 مزامنة</span></button>
                </div>
            </div>

            <div id="v91CardsHost" class="space-y-5">
                ${buildSmartIndexCategoriesHtmlV91(d, prevQ)}
            </div>
        `;
    };

    // ==================== (5) لوحة الإدارة والتحكم الشامل الموسّعة (5 تبويبات للتحكم بكل شيء) ====================
    let v90AdminActiveTab = "dept_heads";

    function ensureV90AdminModalDOM() {
        if (document.getElementById("v90AdminControlModal")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v90AdminControlModal" onclick="if(event.target===this) closeV90AdminControlCenter()">
                <div class="v90-admin-shell text-right">
                    <div class="v90-admin-hdr">
                        <div>
                            <h3 class="font-title text-base md:text-lg font-black">🛠️ لوحة الإدارة والتحكم الشامل — منصة بصمة HR</h3>
                            <p class="text-[11.5px] opacity-80">تحكّم كامل بكلمات مرور الأقسام، الهيكل الوظيفي، الهوية، الأمان، والسحابة من مكان واحد</p>
                        </div>
                        <button type="button" onclick="closeV90AdminControlCenter()" class="btn-lux btn-crimson-lux !py-1.5 !px-4 !text-xs">✕ إغلاق</button>
                    </div>
                    <div class="v90-admin-tabs">
                        <button type="button" data-v90-atab="dept_heads" onclick="setV90AdminTab('dept_heads')" class="v90-admin-tab-btn is-active">👥 رؤساء الأقسام وكلمات المرور</button>
                        <button type="button" data-v90-atab="structure" onclick="setV90AdminTab('structure')" class="v90-admin-tab-btn">🏢 الأقسام والمنشآت</button>
                        <button type="button" data-v90-atab="branding" onclick="setV90AdminTab('branding')" class="v90-admin-tab-btn">🎨 الهوية والواجهة</button>
                        <button type="button" data-v90-atab="security" onclick="setV90AdminTab('security')" class="v90-admin-tab-btn">🔐 الأمان والصلاحيات</button>
                        <button type="button" data-v90-atab="data" onclick="setV90AdminTab('data')" class="v90-admin-tab-btn">☁️ السحابة والبيانات</button>
                    </div>
                    <div id="v90AdminBody" class="v90-admin-body space-y-4 text-xs"></div>
                </div>
            </div>
        `);
    }

    window.openV90AdminControlCenter = function(tabKey = "dept_heads") {
        if (sessionRole === "dept_head") return;
        ensureV90AdminModalDOM();
        v90AdminActiveTab = tabKey || "dept_heads";
        document.getElementById("v90AdminControlModal").classList.add("open");
        window.setV90AdminTab(v90AdminActiveTab);
    };

    window.closeV90AdminControlCenter = function() {
        document.getElementById("v90AdminControlModal")?.classList.remove("open");
    };

    window.setV90AdminTab = function(tabKey) {
        v90AdminActiveTab = tabKey;
        document.querySelectorAll("[data-v90-atab]").forEach(b => {
            b.classList.toggle("is-active", b.getAttribute("data-v90-atab") === tabKey);
        });
        renderV90AdminTabBody();
        if (tabKey === "dept_heads" && sessionRole === "hr" && typeof window.fetchDeptPasswordsFromVaultV93 === "function") {
            const comp = curComp();
            window.fetchDeptPasswordsFromVaultV93(comp).then(r => {
                if (r.ok && v90AdminActiveTab === "dept_heads" && document.getElementById("v90AdminControlModal")?.classList.contains("open")) {
                    renderV90AdminTabBody();
                }
            });
        }
    };

    function renderV90AdminTabBody() {
        const body = document.getElementById("v90AdminBody");
        if (!body) return;
        const comp = curComp();
        const pCfg = appData.platformConfig || {};

        if (v90AdminActiveTab === "dept_heads") {
            const depts = Object.keys(comp.departments || {});
            const baseUrl = window.location.origin + window.location.pathname;
            const cPrefix = (typeof BASMA_CLIENT_SLUG !== "undefined" && BASMA_CLIENT_SLUG) ? `c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&` : "";
            body.innerHTML = `
                <div class="p-3 rounded-xl border bg-sky-500/10 border-sky-400/40 font-bold">
                    🔒 عدّل كلمة مرور أي قسم ثم اضغط <b>«💾 حفظ ومزامنة كلمات المرور»</b> — يتم الحفظ فوراً على Supabase مع حماية كاملة من الضياع عند تحديث الصفحة.
                </div>
                <div class="space-y-2.5">
                    ${depts.map((dept, idx) => {
                        const pass = comp.deptPasswords?.[dept] || `dept${idx + 1}2026`;
                        const isVaultSaved = Boolean(window._v93VaultSyncedDepts?.[comp.id]?.has(normDeptKeyV93(dept)));
                        const syncPill = isVaultSaved
                            ? `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10px] font-black">🔐 محفوظة بالخزنة</span>`
                            : `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-black">⏳ اضغط حفظ لتفعيلها</span>`;
                        const shareLink = `${baseUrl}?${cPrefix}comp=${encodeURIComponent(comp.id)}&dept=${encodeURIComponent(dept)}`;
                        const safeJs = dept.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                        return `
                        <div class="p-3.5 rounded-xl border space-y-2" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div class="flex items-center gap-2"><b class="text-sm font-black text-sky-700">قسم: ${esc90(dept)}</b>${syncPill}</div>
                                <div class="flex flex-wrap items-center gap-2">
                                    <span class="font-bold">كلمة المرور:</span>
                                    <input type="text" id="v90_apass_${idx}" data-v90-dept-pass="${esc90(dept)}" value="${esc90(pass)}" class="lux-input !h-8 !w-40 num-mono text-center font-black">
                                    <button type="button" onclick="document.getElementById('v90_apass_${idx}').value='d'+Math.floor(100000+Math.random()*900000)" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]">🎲 توليد</button>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                                <input type="text" readonly value="${esc90(shareLink)}" class="flex-1 lux-input !h-8 num-mono text-[11px]" dir="ltr">
                                <button type="button" onclick="copyDeptLink('${shareLink.replace(/'/g, "\\'")}')" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]">📋 نسخ الرابط</button>
                                <button type="button" onclick="shareDeptLinkWhatsAppV89('${safeJs}','${shareLink.replace(/'/g, "\\'")}',${idx})" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]">💬 واتساب</button>
                            </div>
                        </div>`;
                    }).join("")}
                </div>
                <div class="flex justify-end pt-2">
                    <button type="button" onclick="saveV90AdminDeptPasswords()" class="btn-lux btn-azure-primary !py-2.5 !px-6"><span>💾 حفظ ومزامنة كلمات المرور الآن</span></button>
                </div>
            `;
        } else if (v90AdminActiveTab === "structure") {
            const depts = Object.keys(comp.departments || {});
            body.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">➕ إضافة قسم رئيسي أو فرعي جديد</h4>
                        <div><label class="block font-bold mb-1">القسم الرئيسي:</label><input type="text" id="v90_st_main" list="existingDeptsList" placeholder="مثال: المطبخ أو قسم جديد" class="w-full lux-input"></div>
                        <div><label class="block font-bold mb-1">القسم الفرعي:</label><input type="text" id="v90_st_sub" placeholder="مثال: مشرف وردية" class="w-full lux-input"></div>
                        <button type="button" onclick="addDeptFromV90Admin()" class="w-full btn-lux btn-azure-primary !py-2">✅ إضافة القسم وحفظه</button>
                    </div>
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">🏢 إدارة المنشآت والاشتراكات</h4>
                        <p class="opacity-80 font-bold">المنشأة الحالية: <b>${esc90(comp.name)}</b> (إجمالي المنشآت: ${Object.keys(appData.companies || {}).length})</p>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="closeV90AdminControlCenter(); openNewCompanyModal();" class="btn-lux btn-azure-primary">🏢 + منشأة جديدة</button>
                            <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openBasmaFacilitiesConsoleV76==='function') openBasmaFacilitiesConsoleV76();" class="btn-lux btn-ocean-royal">🌐 مركز إدارة المنشآت (SaaS)</button>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                    <h4 class="font-black text-sm">📋 الأقسام الحالية في (${esc90(comp.name)}):</h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        ${depts.map(d => {
                            const subs = comp.departments[d] || [];
                            const cnt = (comp.employees || []).filter(e => e.mainDept === d).length;
                            const safeJs = d.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                            return `
                            <div class="p-3 rounded-xl border flex items-center justify-between gap-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                <div>
                                    <b class="text-sm">${esc90(d)}</b> <span class="num-mono opacity-70">(${cnt} موظف)</span>
                                    <div class="text-[10.5px] opacity-75 mt-0.5">${subs.map(esc90).join(" • ")}</div>
                                </div>
                                ${cnt === 0 ? `<button type="button" onclick="deleteEmptyDeptV90('${safeJs}')" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[10.5px]">حذف</button>` : ''}
                            </div>`;
                        }).join("")}
                    </div>
                </div>
            `;
        } else if (v90AdminActiveTab === "branding") {
            body.innerHTML = `
                <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                    <h4 class="font-black text-sm text-sky-700">🎨 هوية المنصة والخطوط والمظهر</h4>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div><label class="block font-bold mb-1">اسم المنصة:</label><input type="text" id="v90_br_plat" value="${esc90(pCfg.platformName || 'منصة بصمة')}" class="w-full lux-input"></div>
                        <div><label class="block font-bold mb-1">اسم المالك / المدير:</label><input type="text" id="v90_br_owner" value="${esc90(pCfg.ownerName || OWNER_NAME)}" class="w-full lux-input"></div>
                        <div><label class="block font-bold mb-1">رقم الهاتف:</label><input type="text" id="v90_br_phone" value="${esc90(pCfg.ownerPhone || OWNER_PHONE)}" class="w-full lux-input num-mono text-center" dir="ltr"></div>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 pt-2">
                        <button type="button" onclick="changeTheme(document.documentElement.getAttribute('data-theme')==='midnight-azure'?'mist-sky':'midnight-azure')" class="btn-lux btn-dark-lux">🌓 تبديل الثيم (نهاري / ليلي)</button>
                        <button type="button" onclick="document.body.classList.toggle('basma-privacy-blur'); showToast('👁️ تم تبديل وضع إخفاء الأرقام والرواتب');" class="btn-lux btn-dark-lux">👁️ وضع الخصوصية (إخفاء الرواتب)</button>
                        <button type="button" onclick="closeV90AdminControlCenter(); openFieldLabelsModal();" class="btn-lux btn-dark-lux">✏️ تخصيص مسميات الحقول</button>
                    </div>
                    <div class="flex justify-end pt-2">
                        <button type="button" onclick="saveV90AdminBranding()" class="btn-lux btn-azure-primary !px-6">💾 حفظ الهوية</button>
                    </div>
                </div>
            `;
        } else if (v90AdminActiveTab === "security") {
            body.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-emerald-700">🔐 أمان الحساب وكلمة المرور</h4>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="closeV90AdminControlCenter(); openChangePasswordModal();" class="btn-lux btn-azure-primary">🔑 تغيير كلمة مرور المدير</button>
                            <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openAuditTrailModal==='function') openAuditTrailModal();" class="btn-lux btn-ocean-royal">📜 سجل التدقيق والعمليات</button>
                        </div>
                    </div>
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">🛡️ حسابات Supabase Auth و RLS</h4>
                        <p class="opacity-80 font-bold">لإدارة الحسابات المرتبطة بالبريد الإلكتروني وصلاحيات RLS المتقدمة على السيرفر:</p>
                        <button type="button" onclick="closeV90AdminControlCenter(); if(typeof window._v90LegacyMasterControl==='function') window._v90LegacyMasterControl(true);" class="btn-lux btn-cyan-glass">🛡️ فتح إعدادات Supabase المتقدمة</button>
                    </div>
                </div>
            `;
        } else {
            body.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">☁️ المزامنة السحابية والنسخ الاحتياطي</h4>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="pullFromCloud(true)" class="btn-lux btn-azure-primary">🔄 سحب أحدث البيانات الآن</button>
                            <button type="button" onclick="pushToCloud(false, true)" class="btn-lux btn-ocean-royal">☁️ رفع وحفظ فوري على السيرفر</button>
                            <button type="button" onclick="if(typeof exportFullBasmaBackup==='function') exportFullBasmaBackup()" class="btn-lux btn-cyan-glass">📥 تحميل نسخة احتياطية JSON</button>
                            <button type="button" onclick="exportStyledDatabaseExcel()" class="btn-lux btn-emerald-wa">📊 تصدير قاعدة Excel كاملة</button>
                        </div>
                    </div>
                    <div class="p-4 rounded-xl border space-y-3 border-rose-400/50 bg-rose-500/5">
                        <h4 class="font-black text-sm text-rose-700">⚠️ منطقة الإجراءات الحساسة</h4>
                        <p class="opacity-80 font-bold">تصفير سجلات الموظفين للمنشأة الحالية فقط (يتطلب كلمة مرور المدير وتأكيد مزدوج):</p>
                        <button type="button" onclick="closeV90AdminControlCenter(); openFactoryResetModal();" class="btn-lux btn-crimson-lux">⚠️ تصفير المنشأة الحالية</button>
                    </div>
                </div>
            `;
        }
    }

    window.saveV90AdminDeptPasswords = async function() {
        const comp = curComp();
        const map = {};
        document.querySelectorAll("[data-v90-dept-pass]").forEach(inp => {
            const d = inp.getAttribute("data-v90-dept-pass");
            const v = (inp.value || "").trim();
            if (d && v) map[d] = v;
        });
        showToast("⏳ جاري حفظ كلمات مرور الأقسام في الخزنة السحابية...");
        const res = await forceSaveDeptPasswordsV90(comp, map, false);
        if (res.vaultOk) {
            renderV90AdminTabBody();
            showToast("✅ تم حفظ ومزامنة كلمات المرور في الخزنة السحابية بنجاح!");
        } else if (res.sqlMissing) {
            alert("⚠️ يرجى تنفيذ ملف (02_basma_v93_dept_password_vault_rpc.sql) مرة واحدة في Supabase SQL Editor ثم الضغط على حفظ.");
        } else {
            showToast("⚠️ " + (res.error || "تعذر الحفظ — تحقق من الاتصال بـ Supabase"));
        }
    };

    window.addDeptFromV90Admin = async function() {
        const m = (document.getElementById("v90_st_main")?.value || "").trim();
        const s = (document.getElementById("v90_st_sub")?.value || "").trim();
        if (!m) { alert("يرجى كتابة اسم القسم الرئيسي!"); return; }
        const comp = curComp();
        if (!comp.departments[m]) {
            comp.departments[m] = s ? [s] : [`عام - ${m}`];
            if (!comp.deptPasswords) comp.deptPasswords = {};
            comp.deptPasswords[m] = "";
        } else if (s && !comp.departments[m].includes(s)) {
            comp.departments[m].push(s);
        }
        await forceSaveDeptPasswordsV90(comp, comp.deptPasswords);
        renderV90AdminTabBody();
        showToast(`✅ تم اعتماد القسم (${m}) وحفظه`);
    };

    window.deleteEmptyDeptV90 = async function(deptName) {
        if (!confirm(`حذف القسم الفارغ (${deptName})؟`)) return;
        const comp = curComp();
        delete comp.departments[deptName];
        if (comp.deptPasswords) delete comp.deptPasswords[deptName];
        await forceSaveDeptPasswordsV90(comp, comp.deptPasswords, true);
        renderV90AdminTabBody();
        showToast(`🗑️ تم حذف القسم (${deptName}) وتنظيف كلمة مروره من الخزنة`);
    };

    window.saveV90AdminBranding = async function() {
        if (!appData.platformConfig) appData.platformConfig = {};
        appData.platformConfig.platformName = document.getElementById("v90_br_plat")?.value.trim() || "منصة بصمة";
        appData.platformConfig.ownerName = document.getElementById("v90_br_owner")?.value.trim() || OWNER_NAME;
        appData.platformConfig.ownerPhone = document.getElementById("v90_br_phone")?.value.trim() || OWNER_PHONE;
        await persistData();
        showToast("✅ تم حفظ هوية المنصة ومزامنتها");
    };

    window._v90LegacyMasterControl = window.openBasmaMasterControl;
    window.openBasmaMasterControl = function() {
        window.openV90AdminControlCenter("dept_heads");
    };

    // ==================== (6) ربط switchTab و renderAllViews بدورة v91 مع تتبّع تاريخ الصفحات للرجوع ====================
    const _v90OrigSwitchTab = window.switchTab;
    window.switchTab = function(tabName) {
        ensureRadarsTabAndViewV90();
        if (sessionRole === "hr" && !window._v91NavigatingBack && window._v91CurrentTab && window._v91CurrentTab !== tabName) {
            window._v91TabHistory.push(window._v91CurrentTab);
            if (window._v91TabHistory.length > 25) window._v91TabHistory.shift();
        }
        window._v91CurrentTab = tabName;
        if (tabName === "dashboard") window._v91TabHistory = [];

        if (tabName === "radars" && sessionRole === "hr") {
            ["dashboard", "form", "payroll", "search", "reports", "master", "stats", "talent", "radars"].forEach(t => {
                document.getElementById("view-" + t)?.classList.toggle("hidden", t !== "radars");
                document.getElementById("tab-" + t)?.classList.toggle("active", t === "radars");
            });
            window.renderRadarsPageV90();
            ensureUniversalBackBarsV91();
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        document.getElementById("view-radars")?.classList.add("hidden");
        document.getElementById("tab-radars")?.classList.remove("active");
        const res = _v90OrigSwitchTab.apply(this, arguments);
        if (sessionRole === "hr") {
            if (tabName === "dashboard") {
                window.renderSmartIndexDashboardV90();
            } else {
                ensureUniversalBackBarsV91();
            }
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return res;
    };

    const _v90OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureRadarsTabAndViewV90();
        const res = _v90OrigRenderAll.apply(this, arguments);
        if (sessionRole === "hr") {
            const _dSec = document.getElementById("view-dashboard");
            if (_dSec && !_dSec.classList.contains("hidden")) window.renderSmartIndexDashboardV90();
            const radSec = document.getElementById("view-radars");
            if (radSec && !radSec.classList.contains("hidden")) {
                window.renderRadarsPageV90();
            } else {
                computeRadarsDataV90();
            }
            ensureUniversalBackBarsV91();
        }
        return res;
    };

    setTimeout(() => {
        ensureRadarsTabAndViewV90();
        if (sessionRole === "hr") {
            window.renderSmartIndexDashboardV90();
            ensureUniversalBackBarsV91();
        }
    }, 200);
})();
