// ==================== 09. حزمة v89: إخفاء ومضة المدير + روابط الأقسام بكلمة مرور فقط + إصلاح تواريخ العقد + نظام العُهد وسند العُهدة PDF ====================
// ==================== 89. حزمة الترقية v89: إخفاء شاشة المدير قبل الدخول + روابط الأقسام بكلمة مرور فقط + إصلاح مسح التواريخ بالعقد والإضبارة + نظام استلام العُهد وسند العُهدة PDF ====================

    // -------------------------------------------------------------------------
    // 89.1 إلغاء ومضة شاشة المدير قبل تسجيل الدخول (Auth Body Class Guard)
    // -------------------------------------------------------------------------
    function syncAuthBodyClassV89() {
        const authed = Boolean(isLoggedIn || IS_VIP_HR_DEMO);
        document.body.classList.toggle("basma-authenticated", authed);
        const ls = document.getElementById("loginScreen");
        if (ls) ls.classList.toggle("hidden", authed);
    }

    if (IS_VIP_HR_DEMO) {
        document.body.classList.add("basma-authenticated");
    }

    const _v89OrigCompleteLogin = typeof completeUnifiedLogin === "function" ? completeUnifiedLogin : null;
    if (_v89OrigCompleteLogin) {
        completeUnifiedLogin = function(msg) {
            isLoggedIn = true;
            document.body.classList.add("basma-authenticated");
            return _v89OrigCompleteLogin.apply(this, arguments);
        };
    }

    const _v89OrigLockSystem = window.lockSystem;
    window.lockSystem = async function(reasonMsg = "") {
        document.body.classList.remove("basma-authenticated");
        try { sessionStorage.removeItem("basma_v89_dept_session"); } catch (e) {}
        window._v89DeptSession = null;
        window._v89DeptRpcActive = false;
        const res = _v89OrigLockSystem ? await _v89OrigLockSystem.apply(this, arguments) : undefined;
        document.body.classList.remove("basma-authenticated");
        syncAuthBodyClassV89();
        if (getUrlDeptParamV89()) {
            renderV89DeptPasswordOnlyLogin();
        }
        return res;
    };

    // -------------------------------------------------------------------------
    // 89.2 روابط رؤساء الأقسام بكلمة مرور فقط يحددها المدير
    // -------------------------------------------------------------------------
    const V89_DEPT_SESSION_KEY = "basma_v89_dept_session";
    window._v89DeptSession = null;     // { stateId, companyId, deptName, password }
    window._v89DeptRpcActive = false;

    function getUrlDeptParamV89() {
        const p = new URLSearchParams(window.location.search);
        return (p.get("dept") || "").trim();
    }

    function getUrlCompParamV89() {
        const p = new URLSearchParams(window.location.search);
        return (p.get("comp") || p.get("facility") || "").trim();
    }

    function saveV89DeptSession(obj) {
        window._v89DeptSession = obj || null;
        try {
            if (obj) sessionStorage.setItem(V89_DEPT_SESSION_KEY, JSON.stringify(obj));
            else sessionStorage.removeItem(V89_DEPT_SESSION_KEY);
        } catch (e) {}
    }

    function loadV89DeptSession() {
        try {
            const raw = sessionStorage.getItem(V89_DEPT_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.deptName && parsed.password) return parsed;
        } catch (e) {}
        return null;
    }

    // ==================== 89.2.B دوال RPC المباشرة لحفظ وقراءة كلمات سر الأقسام في الخزنة المحمية (v89.1) ====================
    window.fetchHrDeptPasswordsDirectV89 = async function(compId) {
        if (IS_VIP_HR_DEMO) return { ok: true, passwords: curComp()?.deptPasswords || {} };
        try {
            if (typeof ensureValidAuthTokenV75 === "function") await ensureValidAuthTokenV75();
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_hr_get_dept_passwords`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({
                    p_state_id: SUPABASE_STATE_ID,
                    p_company_id: compId || curComp()?.id || "orontes"
                }),
                cache: "no-store"
            });
            if (res.status === 404) return { ok: false, rpcMissing: true };
            const json = await res.json().catch(() => ({}));
            if (res.ok && json && json.ok && json.passwords && typeof json.passwords === "object") {
                return { ok: true, passwords: json.passwords };
            }
            return { ok: false, error: json?.error || json?.message || ("HTTP " + res.status) };
        } catch (e) {
            return { ok: false, error: "تعذر الاتصال بالسيرفر" };
        }
    };

    window.saveHrDeptPasswordsDirectV89 = async function(compId, passMap) {
        if (IS_VIP_HR_DEMO) return { ok: true, saved_count: Object.keys(passMap || {}).length, passwords: passMap };
        try {
            if (typeof ensureValidAuthTokenV75 === "function") await ensureValidAuthTokenV75();
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_hr_save_dept_passwords`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({
                    p_state_id: SUPABASE_STATE_ID,
                    p_company_id: compId || curComp()?.id || "orontes",
                    p_passwords: passMap || {}
                }),
                cache: "no-store"
            });
            if (res.status === 404) return { ok: false, rpcMissing: true };
            const json = await res.json().catch(() => ({}));
            if (res.ok && json && json.ok) {
                return { ok: true, saved_count: json.saved_count || Object.keys(passMap || {}).length, passwords: json.passwords || passMap };
            }
            return { ok: false, error: json?.error || json?.message || ("HTTP " + res.status) };
        } catch (e) {
            return { ok: false, error: "تعذر الاتصال بالسيرفر لحفظ كلمات المرور" };
        }
    };

    // ترقية نافذة «👥 رؤساء الأقسام» لدى المدير لضبط كلمة السر ونسخ/مشاركة الرابط بسهولة (تجلب القيم الحقيقية من السيرفر فوراً)
    window.openDeptHeadsModal = async function() {
        const comp = curComp();
        if (!comp) return;
        if (!comp.deptPasswords || typeof comp.deptPasswords !== "object") comp.deptPasswords = {};
        const depts = Object.keys(comp.departments || {});
        const safeOrigin = (window.location.origin && window.location.origin !== "null") ? window.location.origin : "file://";
        const baseUrl = safeOrigin + window.location.pathname;
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));

        const host = document.getElementById("deptHeadsList");
        const modal = document.getElementById("deptHeadsModal");
        if (!host) return;

        if (modal) {
            modal.classList.remove("hidden");
            modal.classList.add("flex");
        }
        host.innerHTML = `<div class="p-6 text-center text-xs font-extrabold text-sky-700">⏳ جاري جلب كلمات مرور الأقسام المحفوظة من السيرفر...</div>`;

        // جلب الكلمات الحقيقية المحفوظة في خزنة Supabase أولاً
        const serverRes = await window.fetchHrDeptPasswordsDirectV89(comp.id);
        let statusBannerHtml = "";
        if (serverRes.ok && serverRes.passwords) {
            Object.entries(serverRes.passwords).forEach(([k, v]) => {
                if (k && String(v || "").trim()) comp.deptPasswords[k] = String(v).trim();
            });
            const savedCount = Object.keys(serverRes.passwords).length;
            statusBannerHtml = `
                <div class="p-3 rounded-xl border border-emerald-400/60 bg-emerald-50/80 text-[11.5px] font-bold text-emerald-950 mb-2">
                    ✅ <b>متصل بالخزنة المحمية على السيرفر (${savedCount} قسم محفوظ):</b> عدّل كلمة المرور لأي قسم واضغط <b>«💾 حفظ ومزامنة»</b> — تُحفظ مباشرة في Supabase ولا تعود للافتراضية أبداً.
                </div>
            `;
        } else if (serverRes.rpcMissing) {
            statusBannerHtml = `
                <div class="p-3 rounded-xl border-2 border-amber-500 bg-amber-50 text-[11.5px] font-black text-amber-950 mb-2">
                    ⚠️ <b>خطوة واحدة مطلوبة في Supabase:</b> نفّذ ملف <code>04_basma_v89_direct_dept_passwords_rpc.sql</code> مرة واحدة في <b>Supabase ← SQL Editor ← Run</b> حتى تُحفظ كلمات مرور الأقسام بشكل دائم ولا تعود للافتراضية.
                </div>
            `;
        } else {
            statusBannerHtml = `
                <div class="p-3 rounded-xl border border-emerald-400/50 bg-emerald-50/70 text-[11.5px] font-bold text-emerald-950 mb-2">
                    🔐 <b>روابط رؤساء الأقسام بكلمة مرور فقط:</b> حدّد كلمة مرور لكل قسم واضغط <b>«حفظ ومزامنة»</b>.
                </div>
            `;
        }

        host.innerHTML = statusBannerHtml + depts.map((dept, idx) => {
            const pass = comp.deptPasswords[dept] || `dept${idx + 1}2026`;
            comp.deptPasswords[dept] = pass;
            const cPrefix = BASMA_CLIENT_SLUG ? `c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&` : "";
            const shareLink = `${baseUrl}?${cPrefix}comp=${encodeURIComponent(comp.id)}&dept=${encodeURIComponent(dept)}`;
            const safeDeptJs = dept.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            const safeLinkJs = shareLink.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            return `
                <div class="p-4 rounded-xl border space-y-2.5" style="background-color: var(--card-elevated); border-color: var(--border-col);">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <b class="text-sm text-sky-700 font-title">📂 قسم: ${esc(dept)}</b>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="font-bold opacity-80">كلمة مرور القسم:</span>
                            <input type="text" data-dept-pass="${esc(dept)}" id="v89_dpass_${idx}" value="${esc(pass)}" placeholder="ضع كلمة سر..." class="lux-input !h-8 !py-1 !px-3 num-mono text-center font-black w-40">
                            <button type="button" onclick="generateQuickDeptPassV89(${idx})" class="btn-lux btn-basma-advance !py-1 !px-2.5 !text-[11px]" title="توليد كلمة مرور عشوائية"><span>🔑 توليد</span></button>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--border-col);">
                        <input type="text" readonly value="${esc(shareLink)}" class="flex-1 min-w-[200px] lux-input !h-8 !py-1 !px-3 num-mono text-[11px]" dir="ltr">
                        <button type="button" onclick="copyDeptLink('${safeLinkJs}')" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-xs"><span>📋 نسخ الرابط</span></button>
                        <button type="button" onclick="shareDeptLinkWhatsAppV89('${safeDeptJs}', '${safeLinkJs}', ${idx})" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-xs"><span>💬 إرسال واتساب</span></button>
                    </div>
                </div>
            `;
        }).join("");
    };

    window.generateQuickDeptPassV89 = function(idx) {
        const inp = document.getElementById("v89_dpass_" + idx);
        if (!inp) return;
        const rnd = String(Math.floor(100000 + Math.random() * 900000));
        inp.value = rnd;
        showToast("🔑 تم توليد كلمة مرور جديدة — اضغط حفظ لاعتمادها");
    };

    window.shareDeptLinkWhatsAppV89 = function(deptName, linkUrl, idx) {
        const passVal = (document.getElementById("v89_dpass_" + idx)?.value || curComp()?.deptPasswords?.[deptName] || "").trim();
        const compName = curComp()?.name || "منصة بصمة";
        const msg =
            `🔐 *بوابة رئيس قسم (${deptName}) — ${compName}*\n` +
            `يمكنك الدخول مباشرة لإدارة موظفي قسمك باستخدام كلمة المرور فقط:\n\n` +
            `🔗 *رابط القسم:*\n${linkUrl}\n\n` +
            `🔑 *كلمة المرور:* \`${passVal}\`\n\n` +
            `— إدارة الموارد البشرية (${OWNER_NAME})`;
        if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
        showToast("💬 تم تجهيز رسالة واتساب ونسخها للحافظة");
    };

    window.saveDeptHeadsConfig = async function() {
        const comp = curComp();
        if (!comp) return;
        if (!comp.deptPasswords || typeof comp.deptPasswords !== "object") comp.deptPasswords = {};
        const passMap = {};
        document.querySelectorAll("[data-dept-pass]").forEach(inp => {
            const d = inp.getAttribute("data-dept-pass");
            const v = (inp.value || "").trim();
            if (d && v) {
                comp.deptPasswords[d] = v;
                passMap[d] = v;
            }
        });

        // الحفظ المباشر والمؤكد في خزنة Supabase المحمية
        const directRes = await window.saveHrDeptPasswordsDirectV89(comp.id, passMap);
        if (directRes.rpcMissing) {
            alert("⚠️ لم يتم تشغيل ملف SQL المحدّث بعد!\nيرجى تشغيل ملف (04_basma_v89_direct_dept_passwords_rpc.sql) في Supabase -> SQL Editor -> Run ثم إعادة الضغط على حفظ.");
            return;
        }
        if (!directRes.ok) {
            alert("❌ تعذر حفظ كلمات مرور الأقسام على السيرفر:\n" + (directRes.error || "خطأ غير معروف"));
            return;
        }

        if (directRes.passwords && typeof directRes.passwords === "object") {
            comp.deptPasswords = { ...comp.deptPasswords, ...directRes.passwords };
        }
        closeDeptHeadsModal();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("الأمان والصلاحيات", "تحديث كلمات مرور روابط الأقسام", "رؤساء الأقسام", comp.id, `تم الحفظ المباشر لـ (${directRes.saved_count}) قسم في السيرفر`);
        }
        await persistData();
        showToast(`✅ تم حفظ وتأكيد كلمات مرور (${directRes.saved_count}) أقسام على السيرفر بنجاح!`);
    };

    // ربط «⚙️ إعدادات وصلاحيات بصمة» أيضاً بالخزنة المحمية عند الفتح والحفظ
    const _v89OrigMasterOpen = window.openBasmaMasterControl;
    if (typeof _v89OrigMasterOpen === "function") {
        window.openBasmaMasterControl = function() {
            const res = _v89OrigMasterOpen.apply(this, arguments);
            const comp = curComp();
            if (comp && !IS_VIP_HR_DEMO) {
                window.fetchHrDeptPasswordsDirectV89(comp.id).then(sv => {
                    if (sv.ok && sv.passwords) {
                        Object.entries(sv.passwords).forEach(([k, v]) => {
                            if (k && String(v || "").trim()) comp.deptPasswords[k] = String(v).trim();
                        });
                        document.querySelectorAll("[data-mc-dept-pass]").forEach(inp => {
                            const d = inp.getAttribute("data-mc-dept-pass");
                            if (d && comp.deptPasswords[d]) inp.value = comp.deptPasswords[d];
                        });
                    }
                }).catch(() => {});
            }
            return res;
        };
    }

    const _v89OrigMasterSave = window.saveBasmaMasterControl;
    if (typeof _v89OrigMasterSave === "function") {
        window.saveBasmaMasterControl = async function() {
            const comp = curComp();
            const passMap = {};
            document.querySelectorAll("[data-mc-dept-pass]").forEach(inp => {
                const d = inp.getAttribute("data-mc-dept-pass");
                const v = (inp.value || "").trim();
                if (d && v) passMap[d] = v;
            });
            if (comp && Object.keys(passMap).length) {
                await window.saveHrDeptPasswordsDirectV89(comp.id, passMap);
            }
            return await _v89OrigMasterSave.apply(this, arguments);
        };
    }

    // بناء شاشة دخول رئيس القسم (كلمة مرور فقط — بدون بريد إلكتروني)
    window.renderV89DeptPasswordOnlyLogin = function() {
        const deptParam = getUrlDeptParamV89();
        if (!deptParam) return false;
        const loginCard = document.querySelector("#loginScreen > .lux-card");
        if (!loginCard) return false;

        const compParam = getUrlCompParamV89();
        if (compParam && appData.companies?.[compParam]) {
            appData.activeCompanyId = compParam;
        }
        const matchedDept = (typeof findMatchingDeptKey === "function" && findMatchingDeptKey(curComp(), deptParam)) || deptParam;
        urlLockedDept = matchedDept;

        const pCfg = appData.platformConfig || {};
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const compTitle = curComp()?.name || "منصة بصمة HR";
        const waSupport = `https://wa.me/963997811005?text=${encodeURIComponent("مرحباً أستاذ علاء الدين، أحتاج مساعدة في الدخول إلى بوابة قسم (" + matchedDept + ").")}`;

        loginCard.classList.remove("basma-split-login-card");
        loginCard.style.maxWidth = "460px";
        loginCard.innerHTML = `
            <div id="basmaStableLoginBuilt" class="text-right space-y-5">
                <span id="basmaCleanDeptLoginReady" class="hidden"></span>
                <span id="basmaV89DeptPassLoginReady" class="hidden"></span>

                <div class="flex items-center justify-center gap-3 pb-4 border-b" style="border-color: var(--border-col);">
                    <div class="basma-oval-emblem" style="width:46px;height:60px;">${BASMA_OVAL_FP_SVG}</div>
                    <div class="text-right">
                        <h1 class="text-2xl basma-gold-title">${esc(pCfg.platformName || "منصة بصمة")}</h1>
                        <p class="text-xs font-bold mt-0.5 opacity-80">${esc(compTitle)}</p>
                    </div>
                </div>

                <div class="p-3.5 rounded-2xl border-2 border-sky-500 text-center" style="background: var(--card-elevated);">
                    <span class="block text-[11px] font-extrabold text-sky-700">بوابة الدخول المخصصة لرئيس القسم</span>
                    <div class="text-xl font-black mt-1">📂 قسم: ${esc(matchedDept)}</div>
                </div>

                <div class="space-y-3">
                    <div>
                        <label id="loginPassLabel" class="block text-xs font-extrabold mb-1.5">🔒 أدخل كلمة مرور قسم (${esc(matchedDept)}):</label>
                        <div class="relative">
                            <input type="password" id="loginPass" placeholder="أدخل كلمة المرور..." autocomplete="off"
                                class="w-full lux-input num-mono text-center !text-lg !h-12 !pl-11 tracking-widest font-black"
                                onkeydown="if(event.key==='Enter') handleV89DeptPasswordLogin()">
                            <button type="button" id="v62ToggleEye" onclick="toggleV62PassVisibility()" class="basma-pass-eye-btn" title="إظهار / إخفاء كلمة المرور">👁️</button>
                        </div>
                    </div>
                    <p id="loginError" class="text-xs font-black text-center hidden p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-700"></p>
                    <button type="button" id="v89DeptLoginBtn" onclick="handleV89DeptPasswordLogin()" class="w-full btn-lux btn-azure-primary !py-3.5 !text-sm font-black">
                        <span id="v89DeptLoginBtnText">🔓 دخول إلى قسم ${esc(matchedDept)}</span>
                    </button>
                </div>

                <div class="flex items-center justify-between pt-3 border-t text-[11px] font-bold opacity-80" style="border-color: var(--border-col);">
                    <span>🛡️ دخول آمن ومحصور بقسمك فقط</span>
                    <a href="${waSupport}" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-extrabold no-underline">💬 تواصل مع الإدارة</a>
                </div>
            </div>
        `;
        setTimeout(() => document.getElementById("loginPass")?.focus(), 80);
        return true;
    };

    // دالة مساعدة: تطبيق بيانات قسم واحد واردة من RPC الخادمي
    function applyDeptRpcPayloadV89(payload, compId, deptName) {
        if (!payload || !payload.data) return false;
        const remote = payload.data;
        if (remote.companies && typeof remote.companies === "object") {
            appData.companies = remote.companies;
        }
        if (remote.fieldLabels) appData.fieldLabels = remote.fieldLabels;
        if (remote.platformConfig) appData.platformConfig = remote.platformConfig;
        if (remote.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = remote.customEmployeeFieldDefs;

        const targetCompId = (compId && appData.companies?.[compId])
            ? compId
            : (Object.keys(appData.companies || {})[0] || appData.activeCompanyId);
        if (targetCompId && appData.companies?.[targetCompId]) {
            appData.activeCompanyId = targetCompId;
        }
        appData.updatedAt = Number(payload.updated_at || remote.updatedAt) || Date.now();
        appData.isDefaultSeed = false;
        ensureDataIntegrity();
        window.basmaCloudLoadedOnce = true;

        const resolvedDept = (typeof findMatchingDeptKey === "function" && findMatchingDeptKey(curComp(), deptName)) || payload.dept_name || deptName;
        sessionRole = "dept_head";
        sessionDept = resolvedDept;
        urlLockedDept = resolvedDept;
        dhActiveSubView = "list";
        isMasterOwnerSession = false;
        if (typeof snapshotCurrentEmployeeHashes === "function") snapshotCurrentEmployeeHashes();
        return true;
    }

    // استدعاء RPC دخول وسحب بيانات رئيس القسم بكلمة المرور فقط
    async function fetchDeptStateByPasswordV89(compId, deptName, rawPassword) {
        // 1) المحاولة الأساسية الآمنة عبر RPC الخادمي (يعمل حتى مع تفعيل RLS الكامل في v75!)
        try {
            const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_dept_login_get_state`, {
                method: "POST",
                headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                body: JSON.stringify({
                    p_state_id: SUPABASE_STATE_ID,
                    p_company_id: compId || appData.activeCompanyId || "orontes",
                    p_dept_name: deptName,
                    p_password: rawPassword
                }),
                cache: "no-store"
            });

            if (rpcRes.ok) {
                const payload = await rpcRes.json();
                window._v89DeptRpcActive = true;
                if (payload && payload.ok === false) {
                    return { ok: false, error: payload.error || "❌ كلمة مرور القسم غير صحيحة!" };
                }
                if (payload && payload.ok && payload.data) {
                    return { ok: true, mode: "rpc", payload };
                }
            } else if (rpcRes.status === 401 || rpcRes.status === 403) {
                const j = await rpcRes.json().catch(() => ({}));
                return { ok: false, error: j.message || "❌ كلمة مرور القسم غير صحيحة!" };
            }
        } catch (e) {}

        // 2) مسار بديل تلقائي إذا لم يُشغّل المستخدم سكربت SQL v89 بعد وكانت القاعدة مفتوحة القراءة
        try {
            const fbRes = await fetch(`${SUPABASE_URL}/rest/v1/basma_state?id=eq.${encodeURIComponent(SUPABASE_STATE_ID)}&select=data,updated_at`, {
                method: "GET",
                headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                cache: "no-store"
            });
            if (fbRes.ok) {
                const rows = await fbRes.json();
                if (Array.isArray(rows) && rows[0]?.data?.companies) {
                    const remote = rows[0].data;
                    const cId = (compId && remote.companies[compId]) ? compId : (Object.keys(remote.companies)[0] || "orontes");
                    const comp = remote.companies[cId];
                    const dKey = (typeof findMatchingDeptKey === "function" && findMatchingDeptKey(comp, deptName)) || deptName;
                    const expectedNorm = typeof normalizeAuthPassword === "function"
                        ? normalizeAuthPassword(comp?.deptPasswords?.[dKey] || "")
                        : String(comp?.deptPasswords?.[dKey] || "").trim().toLowerCase();
                    const enteredNorm = typeof normalizeAuthPassword === "function"
                        ? normalizeAuthPassword(rawPassword)
                        : String(rawPassword || "").trim().toLowerCase();

                    if (expectedNorm && enteredNorm === expectedNorm) {
                        window._v89DeptRpcActive = false;
                        return { ok: true, mode: "table", payload: { data: remote, updated_at: rows[0].updated_at, dept_name: dKey } };
                    }
                    return { ok: false, error: `❌ كلمة مرور قسم (${dKey}) غير صحيحة!` };
                }
            }
        } catch (e) {}

        return {
            ok: false,
            error: "⚠️ لتفعيل دخول رؤساء الأقسام بكلمة مرور فقط مع حماية RLS، شغّل ملف (02_basma_v89_dept_password_rpc.sql) مرة واحدة في Supabase SQL Editor ثم احفظ كلمات مرور الأقسام من حساب المدير."
        };
    }

    window.handleV89DeptPasswordLogin = async function() {
        const deptParam = getUrlDeptParamV89();
        const compParam = getUrlCompParamV89() || appData.activeCompanyId || "orontes";
        const passInp = document.getElementById("loginPass");
        const errEl = document.getElementById("loginError");
        const btn = document.getElementById("v89DeptLoginBtn");
        const btnTxt = document.getElementById("v89DeptLoginBtnText");
        const passVal = (passInp?.value || "").trim();

        if (!passVal) {
            if (errEl) { errEl.innerText = "⚠️ يرجى إدخال كلمة مرور القسم!"; errEl.classList.remove("hidden"); }
            passInp?.focus();
            return;
        }

        if (errEl) errEl.classList.add("hidden");
        if (btn) btn.disabled = true;
        if (btnTxt) btnTxt.innerText = "⏳ جاري التحقق من كلمة مرور القسم...";

        try {
            const res = await fetchDeptStateByPasswordV89(compParam, deptParam, passVal);
            if (!res.ok) {
                if (errEl) { errEl.innerText = res.error; errEl.classList.remove("hidden"); }
                if (passInp) { passInp.value = ""; passInp.focus(); }
                return;
            }

            applyDeptRpcPayloadV89(res.payload, compParam, deptParam);
            saveV89DeptSession({
                stateId: SUPABASE_STATE_ID,
                companyId: appData.activeCompanyId,
                deptName: sessionDept,
                password: passVal
            });
            completeUnifiedLogin(`مرحباً بك، رئيس قسم (${sessionDept})`);
        } finally {
            if (btn) btn.disabled = false;
            if (btnTxt) btnTxt.innerText = `🔓 دخول إلى قسم ${urlLockedDept || deptParam}`;
        }
    };

    // توجيه upgradeLoginScreenV62 و attemptLogin لرابط القسم
    const _v89OrigUpgradeLogin = upgradeLoginScreenV62;
    upgradeLoginScreenV62 = function() {
        if (getUrlDeptParamV89()) {
            renderV89DeptPasswordOnlyLogin();
            return;
        }
        return _v89OrigUpgradeLogin.apply(this, arguments);
    };

    const _v89OrigAttemptLogin = window.attemptLogin;
    window.attemptLogin = async function() {
        if (getUrlDeptParamV89()) {
            return await window.handleV89DeptPasswordLogin();
        }
        return await _v89OrigAttemptLogin.apply(this, arguments);
    };

    // دعم السحب والحفظ السحابي لجلسة رئيس القسم بكلمة المرور فقط (بدون مساس بأقسام أخرى!)
    const _v89OrigPullCloud = window.pullFromCloud;
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        if (window._v89DeptSession && !IS_VIP_HR_DEMO) {
            if (!forceApply && !showFeedback && typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()) return false;
            const s = window._v89DeptSession;
            const res = await fetchDeptStateByPasswordV89(s.companyId, s.deptName, s.password);
            if (res.ok) {
                const remoteTs = Number(res.payload?.updated_at || res.payload?.data?.updatedAt) || 0;
                if (forceApply || !window.basmaCloudLoadedOnce || remoteTs > (Number(appData.updatedAt) || 0)) {
                    applyDeptRpcPayloadV89(res.payload, s.companyId, s.deptName);
                    if (isLoggedIn) renderAllViews();
                }
                if (showFeedback) showToast("☁️ تم تحديث بيانات قسمك من السيرفر بنجاح");
                return true;
            }
            return false;
        }
        return await _v89OrigPullCloud.apply(this, arguments);
    };

    const _v89OrigPushCloud = window.pushToCloud;
    window.pushToCloud = async function(silent = true, forceSave = false) {
        if (window._v89DeptSession && !IS_VIP_HR_DEMO) {
            if (!isLoggedIn && !forceSave) return false;
            const s = window._v89DeptSession;
            if (typeof stampLocallyChangedEmployees === "function") stampLocallyChangedEmployees();
            const nowTs = Date.now();
            appData.updatedAt = nowTs;
            const comp = curComp();
            const deptEmployees = (comp?.employees || []).filter(e => e.mainDept === sessionDept);
            const deptAlerts = (comp?.hrAlerts || []).slice(0, 60);
            const deptDeleted = comp?.deletedEmpIds || {};

            if (window._v89DeptRpcActive) {
                try {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_dept_save_state`, {
                        method: "POST",
                        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                        body: JSON.stringify({
                            p_state_id: s.stateId || SUPABASE_STATE_ID,
                            p_company_id: s.companyId || comp.id,
                            p_dept_name: sessionDept,
                            p_password: s.password,
                            p_dept_employees: deptEmployees,
                            p_hr_alerts: deptAlerts,
                            p_deleted_ids: deptDeleted,
                            p_updated_at: nowTs
                        })
                    });
                    if (res.ok) {
                        const j = await res.json().catch(() => ({ ok: true }));
                        if (j && j.ok !== false) {
                            if (typeof snapshotCurrentEmployeeHashes === "function") snapshotCurrentEmployeeHashes();
                            if (!silent) showToast("☁️ تم حفظ تعديلات قسمك على السيرفر بنجاح");
                            return true;
                        }
                    }
                    if (!silent) showToast("⚠️ تعذر حفظ التعديلات على السيرفر");
                    return false;
                } catch (e) {
                    if (!silent) showToast("⚠️ انقطاع الاتصال بالسيرفر");
                    return false;
                }
            } else {
                // مسار بديل إذا كانت basma_state مفتوحة بدون RPC
                try {
                    const payload = buildBasmaStatePayload();
                    payload.updatedAt = nowTs;
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_state`, {
                        method: "POST",
                        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json", "Prefer": "resolution=merge-duplicates,return=minimal" },
                        body: JSON.stringify({ id: SUPABASE_STATE_ID, data: payload, updated_at: nowTs })
                    });
                    return res.ok;
                } catch (e) {
                    return false;
                }
            }
        }
        return await _v89OrigPushCloud.apply(this, arguments);
    };

    // استعادة جلسة رئيس القسم تلقائياً عند التحديث داخل نفس التبويب
    (async function bootDeptPasswordSessionV89() {
        const deptParam = getUrlDeptParamV89();
        if (!deptParam || IS_VIP_HR_DEMO) return;
        const stored = loadV89DeptSession();
        if (stored && stored.deptName) {
            const compParam = getUrlCompParamV89() || stored.companyId;
            const res = await fetchDeptStateByPasswordV89(compParam, deptParam, stored.password);
            if (res.ok) {
                applyDeptRpcPayloadV89(res.payload, compParam, deptParam);
                saveV89DeptSession({
                    stateId: SUPABASE_STATE_ID,
                    companyId: appData.activeCompanyId,
                    deptName: sessionDept,
                    password: stored.password
                });
                completeUnifiedLogin(`مرحباً بعودتك، رئيس قسم (${sessionDept})`);
                return;
            }
            saveV89DeptSession(null);
        }
        renderV89DeptPasswordOnlyLogin();
    })();

    // -------------------------------------------------------------------------
    // 89.3 نظام استلام العُهد وإدارتها (Custody & Assets Management)
    // -------------------------------------------------------------------------
    const V89_CUSTODY_CATEGORIES = [
        "لباس ومظهر",
        "مفاتيح وأقفال",
        "أجهزة وإلكترونيات",
        "أدوات ومعدات عمل",
        "مركبات وتوصيل",
        "وثائق وبطاقات",
        "عهدة مالية / صندوق",
        "أخرى"
    ];

    const V89_CUSTODY_PRESETS = [
        { name: "لباس عمل رسمي (طقم كامل)", cat: "لباس ومظهر", spec: "قميص + بنطال + مريول" },
        { name: "مفاتيح المنشأة / القسم", cat: "مفاتيح وأقفال", spec: "نسخة أساسية" },
        { name: "جهاز طلبات / تابلت (PDA)", cat: "أجهزة وإلكترونيات", spec: "مع الشاحن والغلاف" },
        { name: "هاتف عمل وشريحة اتصال", cat: "أجهزة وإلكترونيات", spec: "هاتف + خط عمل" },
        { name: "بطاقة عمل رسمية (ID Badge)", cat: "وثائق وبطاقات", spec: "بطاقة + تعليقة" },
        { name: "عدة وأدوات مطبخ / بار", cat: "أدوات ومعدات عمل", spec: "مجموعة أدوات كاملة" },
        { name: "دراجة توصيل ومعدات سلامة", cat: "مركبات وتوصيل", spec: "دراجة + خوذة + صندوق" },
        { name: "عهدة صندوق نقدي (فكّة)", cat: "عهدة مالية / صندوق", spec: "عهدة صندوق يومية" }
    ];

    function ensureV89CustodySchema() {
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (!Array.isArray(emp.custodyItems)) emp.custodyItems = [];
            });
        });
    }
    ensureV89CustodySchema();

    window.getEmpActiveCustodyItemsV89 = function(emp) {
        if (!emp || !Array.isArray(emp.custodyItems)) return [];
        return emp.custodyItems.filter(it => it && it.status === "مستلم");
    };

    window.applyCustodyPresetV89 = function(idx) {
        const p = V89_CUSTODY_PRESETS[idx];
        if (!p) return;
        const nEl = document.getElementById("v89_cs_name");
        const cEl = document.getElementById("v89_cs_cat");
        const sEl = document.getElementById("v89_cs_spec");
        if (nEl) nEl.value = p.name;
        if (cEl) cEl.value = p.cat;
        if (sEl) sEl.value = p.spec;
        nEl?.focus();
    };

    window.openCustodyDrawerV89 = function(empId, editItemId = "") {
        ensureV89CustodySchema();
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) { alert("⚠️ لم يتم العثور على الموظف!"); return; }
        if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) return;

        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const items = Array.isArray(emp.custodyItems) ? emp.custodyItems : [];
        const heldItems = items.filter(it => it.status === "مستلم");
        const retItems = items.filter(it => it.status === "مُعاد");
        const totalHeldVal = heldItems.reduce((s, it) => s + (Number(it.estimatedValue) || 0) * (Number(it.qty) || 1), 0);
        const editObj = editItemId ? items.find(it => String(it.id) === String(editItemId)) : null;
        const today = new Date().toISOString().slice(0, 10);
        const cur = emp.currency || "ل.س قديم";
        const safeEmpId = esc(emp.id).replace(/'/g, "\\'");

        document.getElementById("v89CustodyDrawer")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v89CustodyDrawer" onclick="if(event.target===this) this.remove()">
                <div class="lux-card p-6 text-right space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black text-amber-800">📦 سجل استلام العُهد والأصول — ${esc(emp.name)}</h3>
                            <p class="text-xs font-bold opacity-80 mt-0.5">الرقم الوظيفي: <b class="num-mono">#${esc(emp.id)}</b> — ${esc(emp.mainDept)} (${esc(emp.subDept || 'عام')})</p>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" onclick="openEmpCustodyPdfDirectV89('${safeEmpId}')" class="btn-lux btn-basma-dossier !py-1 !px-3 !text-xs"><span>📄 سند عُهدة PDF للتوقيع</span></button>
                            <button type="button" onclick="document.getElementById('v89CustodyDrawer').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                        </div>
                    </div>

                    <!-- مؤشرات سريعة للعُهد -->
                    <div class="grid grid-cols-3 gap-2.5 text-center text-xs">
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:rgba(217,119,6,0.45);">
                            <span class="opacity-75 block font-bold">بذمة الموظف حالياً</span>
                            <b class="text-lg num-mono font-black text-amber-700">${heldItems.length} عُهدة</b>
                        </div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:rgba(16,185,129,0.4);">
                            <span class="opacity-75 block font-bold">عُهد مُعادة ومُصفّاة</span>
                            <b class="text-lg num-mono font-black text-emerald-700">${retItems.length}</b>
                        </div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="opacity-75 block font-bold">القيمة التقديرية بذمته</span>
                            <b class="text-sm num-mono font-black text-sky-700 basma-fin-sensitive">${totalHeldVal.toLocaleString()} ${esc(cur)}</b>
                        </div>
                    </div>

                    <!-- نموذج تسليم عهدة جديدة / تعديل -->
                    <div class="p-4 rounded-2xl border space-y-3 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="font-black text-sky-800">${editObj ? '✏️ تعديل بيانات العُهدة المحدّدة' : '➕ تسليم عُهدة جديدة للموظف'}</span>
                            ${editObj ? `<button type="button" onclick="openCustodyDrawerV89('${safeEmpId}')" class="text-[11px] font-black text-rose-600 underline bg-transparent border-0 cursor-pointer">إلغاء التعديل</button>` : ''}
                        </div>

                        ${!editObj ? `
                        <div class="flex flex-wrap gap-1.5">
                            ${V89_CUSTODY_PRESETS.map((p, i) => `<button type="button" onclick="applyCustodyPresetV89(${i})" class="v89-custody-preset">${esc(p.name)}</button>`).join("")}
                        </div>` : ''}

                        <input type="hidden" id="v89_cs_editId" value="${esc(editObj?.id || '')}">
                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <div class="sm:col-span-6">
                                <label class="block font-extrabold mb-1">بيان العُهدة / اسم الأداة *:</label>
                                <input type="text" id="v89_cs_name" value="${esc(editObj?.itemName || '')}" placeholder="مثال: لباس عمل رسمي / مفتاح مستودع..." class="w-full lux-input font-bold">
                            </div>
                            <div class="sm:col-span-4">
                                <label class="block font-extrabold mb-1">التصنيف:</label>
                                <select id="v89_cs_cat" class="w-full lux-input font-bold">
                                    ${V89_CUSTODY_CATEGORIES.map(c => `<option value="${esc(c)}" ${(editObj?.category || '') === c ? 'selected' : ''}>${esc(c)}</option>`).join("")}
                                </select>
                            </div>
                            <div class="sm:col-span-2">
                                <label class="block font-extrabold mb-1">العدد:</label>
                                <input type="number" id="v89_cs_qty" min="1" value="${Number(editObj?.qty) || 1}" class="w-full lux-input num-mono text-center font-black">
                            </div>

                            <div class="sm:col-span-5">
                                <label class="block font-bold mb-1">الرقم التسلسلي / المواصفة / المقاس:</label>
                                <input type="text" id="v89_cs_spec" value="${esc(editObj?.serialOrSpec || '')}" placeholder="مثال: مقاس L / رقم 04 / موديل..." class="w-full lux-input">
                            </div>
                            <div class="sm:col-span-3">
                                <label class="block font-bold mb-1">الحالة عند التسليم:</label>
                                <select id="v89_cs_cond" class="w-full lux-input font-bold">
                                    ${["جديد", "جيد جداً", "مستعمل بحالة جيدة", "يحتاج صيانة"].map(st => `<option value="${st}" ${(editObj?.condition || 'جديد') === st ? 'selected' : ''}>${st}</option>`).join("")}
                                </select>
                            </div>
                            <div class="sm:col-span-4">
                                <label class="block font-bold mb-1">تاريخ التسليم:</label>
                                <input type="date" id="v89_cs_date" value="${esc(editObj?.handoverDate || today)}" class="w-full lux-input num-mono text-center">
                            </div>

                            <div class="sm:col-span-4">
                                <label class="block font-bold mb-1">القيمة التقديرية للقطعة (${esc(cur)}):</label>
                                <input type="number" id="v89_cs_val" min="0" step="1000" value="${Number(editObj?.estimatedValue) || 0}" class="w-full lux-input num-mono text-center font-bold">
                            </div>
                            <div class="sm:col-span-8">
                                <label class="block font-bold mb-1">ملاحظات إضافية (اختياري):</label>
                                <input type="text" id="v89_cs_notes" value="${esc(editObj?.notes || '')}" placeholder="أي شرط أو تفصيل حول العُهدة..." class="w-full lux-input" onkeydown="if(event.key==='Enter') saveCustodyItemV89('${safeEmpId}')">
                            </div>
                        </div>

                        <div class="flex flex-wrap justify-end gap-2 pt-1">
                            <button type="button" onclick="saveCustodyItemV89('${safeEmpId}')" class="btn-lux btn-azure-primary !py-2 !px-5">
                                <span>💾 ${editObj ? 'حفظ تعديل العُهدة' : 'تسجيل تسليم العُهدة'}</span>
                            </button>
                        </div>
                    </div>

                    <!-- قائمة العُهد المسجّلة للموظف -->
                    <div class="space-y-2 text-xs">
                        <div class="font-black text-sky-900">📋 سجل العُهد المسجّلة للموظف (${items.length}):</div>
                        ${!items.length
                            ? `<div class="p-6 text-center opacity-70 font-bold rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">لا توجد عُهد مسلّمة لهذا الموظف بعد. يمكنك الإضافة من الأعلى أو طباعة سند عُهدة فارغ للتعبئة اليدوية.</div>`
                            : items.map(it => {
                                const stCls = it.status === "مُعاد" ? "v89-st-ret" : (it.status === "تالف / مفقود" ? "v89-st-dmg" : "v89-st-held");
                                const stIcon = it.status === "مُعاد" ? "✅ مُعاد" : (it.status === "تالف / مفقود" ? "⚠️ تالف / مفقود" : "📦 بذمة الموظف");
                                const totalLineVal = (Number(it.estimatedValue) || 0) * (Number(it.qty) || 1);
                                return `
                                    <div class="p-3 rounded-xl border space-y-2" style="background:var(--card-elevated);border-color:var(--border-col);">
                                        <div class="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                                <div class="flex flex-wrap items-center gap-2">
                                                    <b class="text-sm font-black">${esc(it.itemName)}</b>
                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${stCls}">${stIcon}</span>
                                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-800">العدد: ${Number(it.qty) || 1}</span>
                                                </div>
                                                <div class="text-[11px] font-bold opacity-80 mt-0.5">
                                                    التصنيف: ${esc(it.category || 'عام')}
                                                    ${it.serialOrSpec ? ' • المواصفة: <b>' + esc(it.serialOrSpec) + '</b>' : ''}
                                                    • الحالة: ${esc(it.condition || 'جديد')}
                                                    • تسليم: <span class="num-mono">${esc(it.handoverDate || '—')}</span>
                                                </div>
                                                ${totalLineVal > 0 ? `<div class="text-[11px] font-extrabold text-amber-800 mt-0.5 basma-fin-sensitive">القيمة التقديرية: <span class="num-mono">${totalLineVal.toLocaleString()} ${esc(it.currency || cur)}</span></div>` : ''}
                                                ${it.returnDate ? `<div class="text-[10.5px] font-bold text-emerald-700 mt-0.5">تاريخ الاسترجاع: <span class="num-mono">${esc(it.returnDate)}</span>${it.returnCondition ? ' — ' + esc(it.returnCondition) : ''}</div>` : ''}
                                                ${it.notes ? `<div class="text-[10.5px] opacity-75 mt-0.5">📝 ${esc(it.notes)}</div>` : ''}
                                            </div>
                                            <div class="flex flex-wrap items-center gap-1">
                                                ${it.status === "مستلم" ? `
                                                    <button type="button" onclick="changeCustodyStatusV89('${safeEmpId}', '${esc(it.id)}', 'مُعاد')" class="btn-lux btn-emerald-wa !py-1 !px-2.5 !text-[10.5px]"><span>✅ استرجاع</span></button>
                                                    <button type="button" onclick="changeCustodyStatusV89('${safeEmpId}', '${esc(it.id)}', 'تالف / مفقود')" class="btn-lux btn-basma-advance !py-1 !px-2.5 !text-[10.5px]"><span>⚠️ تالف/مفقود</span></button>
                                                ` : `
                                                    <button type="button" onclick="changeCustodyStatusV89('${safeEmpId}', '${esc(it.id)}', 'مستلم')" class="btn-lux btn-cyan-glass !py-1 !px-2.5 !text-[10.5px]"><span>🔄 إعادة للذمة</span></button>
                                                `}
                                                <button type="button" onclick="openCustodyDrawerV89('${safeEmpId}', '${esc(it.id)}')" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[10.5px]"><span>✏️</span></button>
                                                <button type="button" onclick="deleteCustodyItemV89('${safeEmpId}', '${esc(it.id)}')" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[10.5px]"><span>🗑️</span></button>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            }).join("")
                        }
                    </div>
                </div>
            </div>
        `);
    };

    window.saveCustodyItemV89 = async function(empId) {
        ensureV89CustodySchema();
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const itemName = (document.getElementById("v89_cs_name")?.value || "").trim();
        if (!itemName) { alert("⚠️ يرجى كتابة اسم/بيان العُهدة أولاً!"); return; }

        const editId = (document.getElementById("v89_cs_editId")?.value || "").trim();
        const rec = {
            id: editId || ("cst_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
            itemName,
            category: document.getElementById("v89_cs_cat")?.value || "أخرى",
            qty: Math.max(1, parseInt(document.getElementById("v89_cs_qty")?.value || "1", 10)),
            serialOrSpec: (document.getElementById("v89_cs_spec")?.value || "").trim(),
            condition: document.getElementById("v89_cs_cond")?.value || "جديد",
            handoverDate: (document.getElementById("v89_cs_date")?.value || "").trim() || new Date().toISOString().slice(0, 10),
            estimatedValue: Math.max(0, Number(document.getElementById("v89_cs_val")?.value) || 0),
            currency: emp.currency || "ل.س قديم",
            notes: (document.getElementById("v89_cs_notes")?.value || "").trim(),
            status: "مستلم",
            returnDate: "",
            returnCondition: "",
            createdBy: sessionRole === "dept_head" ? `رئيس قسم (${sessionDept})` : OWNER_NAME
        };

        if (!Array.isArray(emp.custodyItems)) emp.custodyItems = [];
        if (editId) {
            const idx = emp.custodyItems.findIndex(x => String(x.id) === editId);
            if (idx !== -1) {
                rec.status = emp.custodyItems[idx].status || "مستلم";
                rec.returnDate = emp.custodyItems[idx].returnDate || "";
                rec.returnCondition = emp.custodyItems[idx].returnCondition || "";
                emp.custodyItems[idx] = rec;
            }
        } else {
            emp.custodyItems.unshift(rec);
        }

        emp._empUpdatedAt = Date.now();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("العُهد والأصول", editId ? "تعديل عُهدة" : "تسليم عُهدة", emp.name, emp.id, `${rec.itemName} (العدد: ${rec.qty})`);
        }
        await persistData();
        openCustodyDrawerV89(emp.id);
        showToast(editId ? `✅ تم تحديث بيانات العُهدة للموظف (${emp.name})` : `📦 تم تسجيل استلام عُهدة (${rec.itemName}) للموظف (${emp.name})`);
    };

    window.changeCustodyStatusV89 = async function(empId, itemId, newStatus) {
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.custodyItems)) return;
        const item = emp.custodyItems.find(x => String(x.id) === String(itemId));
        if (!item) return;

        if (newStatus === "مُعاد") {
            const condNote = prompt(`✅ تأكيد استرجاع العُهدة (${item.itemName}) من (${emp.name})\nاكتب حالة العُهدة عند الاسترجاع (اختياري):`, "سليمة وكاملة");
            if (condNote === null) return;
            item.status = "مُعاد";
            item.returnDate = new Date().toISOString().slice(0, 10);
            item.returnCondition = condNote.trim();
        } else if (newStatus === "تالف / مفقود") {
            const note = prompt(`⚠️ تسجيل العُهدة (${item.itemName}) كـ (تالف / مفقود) — اكتب السبب أو الملاحظة:`, "");
            if (note === null) return;
            item.status = "تالف / مفقود";
            item.returnDate = new Date().toISOString().slice(0, 10);
            item.returnCondition = note.trim() || "تالف / مفقود";
        } else {
            item.status = "مستلم";
            item.returnDate = "";
            item.returnCondition = "";
        }

        emp._empUpdatedAt = Date.now();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("العُهد والأصول", `تغيير حالة عُهدة إلى (${newStatus})`, emp.name, emp.id, item.itemName);
        }
        await persistData();
        openCustodyDrawerV89(emp.id);
        showToast(`✅ تم تحديث حالة العُهدة (${item.itemName}) إلى: ${newStatus}`);
    };

    window.deleteCustodyItemV89 = async function(empId, itemId) {
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.custodyItems)) return;
        const item = emp.custodyItems.find(x => String(x.id) === String(itemId));
        if (!item || !confirm(`هل أنت متأكد من حذف العُهدة (${item.itemName}) من سجل (${emp.name})؟`)) return;
        emp.custodyItems = emp.custodyItems.filter(x => String(x.id) !== String(itemId));
        emp._empUpdatedAt = Date.now();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("العُهد والأصول", "حذف عُهدة", emp.name, emp.id, item.itemName);
        }
        await persistData();
        openCustodyDrawerV89(emp.id);
        showToast(`🗑️ تم حذف العُهدة (${item.itemName})`);
    };

    window.openEmpCustodyPdfDirectV89 = async function(empId) {
        document.getElementById("v89CustodyDrawer")?.remove();
        await window.generateWorkDossierPdf(empId);
        setTimeout(() => {
            if (typeof window.applyDossierPresetV72 === "function") {
                window.applyDossierPresetV72("custody");
            }
        }, 60);
    };

    // نافذة «📦 سجل العُهد العام للمنشأة» لعرض من لديه عهد غير معادة دفعة واحدة
    window.openGlobalCustodyOverviewV89 = function() {
        ensureV89CustodySchema();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const depts = Object.keys(curComp()?.departments || {});
        document.getElementById("v89GlobalCustodyModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v89GlobalCustodyModal" class="fixed inset-0 z-[9995] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-5xl w-full p-5 text-right space-y-4 max-h-[92vh] overflow-y-auto border-2 border-amber-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="font-title text-base font-black text-amber-800">📦 سجل العُهد والأصول العام — ${esc(curComp()?.name || '')}</h3>
                            <p class="text-xs font-bold opacity-80">متابعة كافة العُهد المسلّمة للعمال في المنشأة (المستلمة والمُعادة والتالفة)</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v89GlobalCustodyModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <select id="v89_gc_status" onchange="renderGlobalCustodyRowsV89()" class="lux-input font-bold">
                            <option value="مستلم">📦 بذمة الموظفين حالياً فقط</option>
                            <option value="الكل">📋 جميع العُهد (الكل)</option>
                            <option value="مُعاد">✅ المُعادة فقط</option>
                            <option value="تالف / مفقود">⚠️ التالفة / المفقودة</option>
                        </select>
                        <select id="v89_gc_dept" onchange="renderGlobalCustodyRowsV89()" class="lux-input font-bold">
                            <option value="الكل">🏢 كل الأقسام</option>
                            ${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}
                        </select>
                        <input type="text" id="v89_gc_search" oninput="renderGlobalCustodyRowsV89()" placeholder="🔍 ابحث باسم الموظف أو اسم العُهدة..." class="lux-input">
                    </div>
                    <div class="overflow-x-auto rounded-xl border" style="border-color: var(--border-col);">
                        <table class="w-full text-xs text-center border-collapse">
                            <thead>
                                <tr class="soft-table-head">
                                    <th class="p-2">ID</th>
                                    <th class="p-2 text-right">الموظف والقسم</th>
                                    <th class="p-2 text-right">العُهدة والمواصفة</th>
                                    <th class="p-2">العدد</th>
                                    <th class="p-2">تاريخ التسليم</th>
                                    <th class="p-2">القيمة</th>
                                    <th class="p-2">الحالة</th>
                                    <th class="p-2">إجراء</th>
                                </tr>
                            </thead>
                            <tbody id="v89GlobalCustodyBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        `);
        renderGlobalCustodyRowsV89();
    };

    window.renderGlobalCustodyRowsV89 = function() {
        const stF = document.getElementById("v89_gc_status")?.value || "مستلم";
        const dF = document.getElementById("v89_gc_dept")?.value || "الكل";
        const q = (document.getElementById("v89_gc_search")?.value || "").trim().toLowerCase();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const rows = [];
        (curComp()?.employees || []).forEach(emp => {
            if (dF !== "الكل" && emp.mainDept !== dF) return;
            (emp.custodyItems || []).forEach(it => {
                if (stF !== "الكل" && it.status !== stF) return;
                if (q && !`${emp.id} ${emp.name} ${emp.mainDept} ${it.itemName} ${it.category} ${it.serialOrSpec}`.toLowerCase().includes(q)) return;
                rows.push({ emp, it });
            });
        });
        const tbody = document.getElementById("v89GlobalCustodyBody");
        if (!tbody) return;
        if (!rows.length) {
            tbody.innerHTML = `<tr><td colspan="8" class="p-6 text-center font-bold opacity-70">لا توجد عُهد مطابقة للفلتر الحالي.</td></tr>`;
            return;
        }
        tbody.innerHTML = rows.map(({ emp, it }) => {
            const stCls = it.status === "مُعاد" ? "v89-st-ret" : (it.status === "تالف / مفقود" ? "v89-st-dmg" : "v89-st-held");
            const val = (Number(it.estimatedValue) || 0) * (Number(it.qty) || 1);
            const safeId = esc(emp.id).replace(/'/g, "\\'");
            return `
                <tr>
                    <td class="p-2 num-mono font-black text-rose-600">#${esc(emp.id)}</td>
                    <td class="p-2 text-right font-black">${esc(emp.name)}<div class="text-[10px] opacity-75">${esc(emp.mainDept)}</div></td>
                    <td class="p-2 text-right font-bold">${esc(it.itemName)}${it.serialOrSpec ? `<div class="text-[10px] opacity-75">${esc(it.serialOrSpec)}</div>` : ''}</td>
                    <td class="p-2 num-mono font-bold">${Number(it.qty) || 1}</td>
                    <td class="p-2 num-mono">${esc(it.handoverDate || '—')}</td>
                    <td class="p-2 num-mono font-bold">${val > 0 ? val.toLocaleString() : '—'}</td>
                    <td class="p-2"><span class="px-2 py-0.5 rounded-full text-[10px] font-black ${stCls}">${esc(it.status)}</span></td>
                    <td class="p-2">
                        <button type="button" onclick="document.getElementById('v89GlobalCustodyModal')?.remove(); openCustodyDrawerV89('${safeId}');" class="btn-lux btn-azure-primary !py-0.5 !px-2.5 !text-[10.5px]"><span>📦 إدارة</span></button>
                    </td>
                </tr>
            `;
        }).join("");
    };

    // تنبيه ذكي بالعُهد غير المُعادة عند إيقاف موظف عن العمل أو فتح براءة الذمة
    const _v89OrigStopWork = window.stopEmployeeWorkV81;
    if (typeof _v89OrigStopWork === "function") {
        window.stopEmployeeWorkV81 = async function(empId) {
            const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
            const activeCustody = window.getEmpActiveCustodyItemsV89(emp);
            if (emp && activeCustody.length > 0) {
                const listTxt = activeCustody.map((c, i) => `${i + 1}. ${c.itemName} (العدد: ${c.qty || 1})`).join("\n");
                const goAhead = confirm(`⚠️ تنبيه عُهد غير مُعادة للموظف (${emp.name})!\n\nيوجد (${activeCustody.length}) عُهدة ما زالت بذمة الموظف:\n${listTxt}\n\nاضغط «موافق» للمتابعة في إيقاف العمل، أو «إلغاء» لتصفية العُهد أولاً.`);
                if (!goAhead) {
                    openCustodyDrawerV89(emp.id);
                    return;
                }
            }
            return await _v89OrigStopWork.apply(this, arguments);
        };
    }

    const _v89OrigOpenClearance = window.openClearanceDrawerV71;
    if (typeof _v89OrigOpenClearance === "function") {
        window.openClearanceDrawerV71 = function(empId) {
            const res = _v89OrigOpenClearance.apply(this, arguments);
            const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
            const held = window.getEmpActiveCustodyItemsV89(emp);
            const drawerCard = document.querySelector("#v71ClearanceDrawer > .lux-card");
            if (drawerCard && held.length > 0 && !document.getElementById("v89ClearanceCustodyAlert")) {
                const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
                const safeId = esc(emp.id).replace(/'/g, "\\'");
                const hdr = drawerCard.querySelector(".border-b");
                const alertHtml = `
                    <div id="v89ClearanceCustodyAlert" class="p-3 rounded-xl bg-amber-500/15 border-2 border-amber-500 text-xs space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <b class="text-amber-900">⚠️ تنبيه: يوجد (${held.length}) عُهدة ما زالت بذمة الموظف ولم تُسترجع بعد!</b>
                            <button type="button" onclick="document.getElementById('v71ClearanceDrawer')?.remove(); openCustodyDrawerV89('${safeId}');" class="btn-lux btn-basma-advance !py-0.5 !px-3 !text-[10.5px]"><span>📦 مراجعة واسترجاع العُهد</span></button>
                        </div>
                        <div class="font-bold opacity-90">${held.map(c => `• ${esc(c.itemName)} (×${c.qty || 1})`).join("  |  ")}</div>
                    </div>
                `;
                if (hdr) hdr.insertAdjacentHTML("afterend", alertHtml);
            }
            return res;
        };
    }

    // -------------------------------------------------------------------------
    // 89.4 إصلاح جذري لمسح وتعديل حقول/تواريخ عقد العمل والإضبارة + إضافة «📦 سند استلام عُهدة وتعهّد» للإضبارة PDF
    // -------------------------------------------------------------------------
    window.clearContractDatesInDossierModalV89 = function() {
        ["dp_startDate", "dp_endDate", "dp_signDate"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = "";
        });
        showToast("🧹 تم مسح تواريخ العقد — ستظهر فارغة في ملف الـ PDF المولّد");
    };

    // بناء ورقة «📦 سند استلام عُهدة وتعهّد» الرسمية بصيغة A4 (تطبع العُهد المسجّلة أو خانات فارغة للتعبئة اليدوية)
    function buildDossierCustodyHtmlV89(emp, fp) {
        const compName = fp.facility || (curComp()?.name || "المنشأة").split("(")[0].trim();
        const facAddr = fp.facilityAddress || "حماة";
        const fpName = fp.name || `إدارة منشأة ${compName}`;
        const jobFull = emp._strictEdited
            ? ([emp.contractWorkType, emp.contractJob].filter(Boolean).join(" — ") || "........................")
            : (emp.contractJob ? `${emp.contractWorkType || emp.mainDept || ''} — ${emp.contractJob}` : (emp.subDept ? `${emp.mainDept || ''} — ${emp.subDept}` : (emp.mainDept || '—')));
        const rawSignDate = emp._strictEdited ? (emp.contractSignDate || emp.contractStartDate || "") : (emp.contractSignDate || emp.contractStartDate || new Date().toISOString().slice(0, 10));
        const dateDisplay = rawSignDate ? escDossierHtml(rawSignDate) : "........ / ........ / 202....";

        const allCustody = Array.isArray(emp.custodyItems) ? emp.custodyItems : [];
        const activeItems = allCustody.filter(it => it && it.status === "مستلم");
        const extraBlankRows = activeItems.length > 0 ? Math.max(2, 6 - activeItems.length) : 6;
        const cur = emp.currency || "ل.س قديم";

        let rowsHtml = activeItems.map((it, idx) => {
            const val = (Number(it.estimatedValue) || 0) * (Number(it.qty) || 1);
            return `
                <tr style="${idx % 2 === 1 ? 'background:#f8fafc;' : ''}">
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;font-weight:700;">${idx + 1}</td>
                    <td style="padding:8px 9px;border:1px solid #64748b;font-weight:700;text-align:right;">${escDossierHtml(it.itemName || '')}</td>
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;">${escDossierHtml(it.category || '—')}</td>
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;font-weight:700;">${Number(it.qty) || 1}</td>
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;">${escDossierHtml(it.serialOrSpec || '—')}</td>
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;">${escDossierHtml(it.condition || 'جديد')}</td>
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;font-weight:700;">${val > 0 ? (val.toLocaleString() + ' ' + escDossierHtml(it.currency || cur)) : '—'}</td>
                    <td style="padding:8px 6px;border:1px solid #64748b;text-align:center;">${escDossierHtml(it.handoverDate || '')}</td>
                </tr>
            `;
        }).join("");

        for (let b = 0; b < extraBlankRows; b++) {
            const n = activeItems.length + b + 1;
            rowsHtml += `
                <tr style="${(n - 1) % 2 === 1 ? 'background:#f8fafc;' : ''}">
                    <td style="padding:11px 6px;border:1px solid #64748b;text-align:center;font-weight:700;color:#64748b;">${n}</td>
                    <td style="padding:11px 9px;border:1px solid #64748b;"></td>
                    <td style="padding:11px 6px;border:1px solid #64748b;"></td>
                    <td style="padding:11px 6px;border:1px solid #64748b;"></td>
                    <td style="padding:11px 6px;border:1px solid #64748b;"></td>
                    <td style="padding:11px 6px;border:1px solid #64748b;"></td>
                    <td style="padding:11px 6px;border:1px solid #64748b;"></td>
                    <td style="padding:11px 6px;border:1px solid #64748b;"></td>
                </tr>
            `;
        }

        const extraNoteTxt = (emp.custodyExtraNote || "").trim();

        return `
            <div dir="rtl" style="width:794px;height:1123px;padding:36px 42px;background:#ffffff;color:#0f172a;font-family:Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;border:2px solid #1e3a5f;letter-spacing:0;">
                <div>
                    <!-- الترويسة الرسمية -->
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px double #1e3a5f;padding-bottom:11px;">
                        <div style="line-height:1.65;">
                            <div style="font-size:14px;font-weight:700;color:#1e3a5f;">الجمهورية العربية السورية</div>
                            <div style="font-size:19px;font-weight:700;color:#0f172a;">منشأة ${escDossierHtml(compName)}</div>
                            <div style="font-size:12px;font-weight:700;color:#475569;">إدارة الموارد البشرية والمستودعات — ${escDossierHtml(facAddr)}</div>
                        </div>
                        <div style="text-align:left;font-size:12px;font-weight:700;border:1.5px solid #1e3a5f;border-radius:8px;padding:7px 14px;background:#f8fafc;line-height:1.75;">
                            <div>الرقم الوظيفي: #${escDossierHtml(emp.id || '—')}</div>
                            <div>التاريخ: ${dateDisplay}</div>
                        </div>
                    </div>

                    <!-- العنوان -->
                    <div style="text-align:center;margin:18px 0 16px;">
                        <div style="display:inline-block;padding:8px 34px;border:2.5px solid #1e3a5f;border-radius:10px;background:#f8fafc;font-size:21px;font-weight:700;color:#0f172a;">سند استلام عُهدة وتعهّد بالمحافظة عليها</div>
                        <div style="font-size:12px;font-weight:700;color:#475569;margin-top:5px;">وثيقة رسمية تُحفظ في إضبارة العامل وتُعتمد عند براءة الذمة ونهاية الخدمة</div>
                    </div>

                    <!-- بيانات العامل المستلم -->
                    <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:13px;margin-bottom:16px;">
                        <tr>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:22%;">اسم العامل المستلم:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;font-size:14.5px;width:36%;">${escDossierHtml(emp.name || '................................')}</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:18%;">الرقم الوطني:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;width:24%;">${escDossierHtml(emp.natId || '......................')}</td>
                        </tr>
                        <tr>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">القسم والعمل:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(jobFull)}</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">رقم الهاتف:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;" dir="ltr">${escDossierHtml(emp.phone || '—')}</td>
                        </tr>
                    </table>

                    <!-- جدول العُهد المستلمة -->
                    <div style="font-size:14px;font-weight:700;color:#1e3a5f;margin-bottom:7px;border-right:4px solid #1e3a5f;padding-right:10px;">
                        أولاً: بيان المواد والأدوات والعُهد المسلّمة للعامل
                    </div>
                    <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:12px;margin-bottom:16px;">
                        <tr style="background:#1e3a5f;color:#ffffff;">
                            <th style="padding:7px 4px;border:1px solid #1e3a5f;width:6%;text-align:center;">م</th>
                            <th style="padding:7px 8px;border:1px solid #1e3a5f;width:24%;text-align:right;">بيان العُهدة / الأداة</th>
                            <th style="padding:7px 5px;border:1px solid #1e3a5f;width:13%;text-align:center;">التصنيف</th>
                            <th style="padding:7px 4px;border:1px solid #1e3a5f;width:7%;text-align:center;">العدد</th>
                            <th style="padding:7px 6px;border:1px solid #1e3a5f;width:15%;text-align:center;">المواصفة / الرقم</th>
                            <th style="padding:7px 5px;border:1px solid #1e3a5f;width:11%;text-align:center;">الحالة</th>
                            <th style="padding:7px 5px;border:1px solid #1e3a5f;width:13%;text-align:center;">القيمة التقديرية</th>
                            <th style="padding:7px 5px;border:1px solid #1e3a5f;width:11%;text-align:center;">التاريخ</th>
                        </tr>
                        ${rowsHtml}
                    </table>

                    ${extraNoteTxt ? `<div style="margin-bottom:12px;padding:8px 12px;border:1px solid #94a3b8;border-radius:8px;background:#f8fafc;font-size:12px;font-weight:700;">ملاحظات إضافية حول العُهد: ${escDossierHtml(extraNoteTxt)}</div>` : ''}

                    <!-- نص الإقرار والتعهّد القانوني -->
                    <div style="font-size:14px;font-weight:700;color:#1e3a5f;margin-bottom:7px;border-right:4px solid #1e3a5f;padding-right:10px;">
                        ثانياً: إقرار الاستلام والتعهّد بالمسؤولية
                    </div>
                    <div style="border:1.5px solid #1e3a5f;border-radius:10px;padding:13px 16px;background:#f8fafc;font-size:13px;line-height:1.95;text-align:justify;">
                        أقرّ أنا الموقّع أدناه <b>(${escDossierHtml(emp.name || '................................')})</b> بأنني قد استلمت جميع المواد والأدوات والعُهد المبينة في الجدول أعلاه من <b>منشأة ${escDossierHtml(compName)}</b> بحالة سليمة وصالحة للاستعمال، وأتعهّد بالمحافظة عليها واستخدامها حصراً لأغراض العمل، وعدم تسليمها للغير أو التصرف بها، كما أتعهّد بإعادتها كاملة وسليمة عند طلب الإدارة أو عند انتهاء علاقة العمل لأي سبب كان، وأتحمّل كامل المسؤولية المادية والقانونية عن أي فقدان أو تلف ناتج عن الإهمال أو سوء الاستعمال، مع حق الإدارة في استيفاء قيمتها عند التصفية أو براءة الذمة.
                    </div>
                </div>

                <!-- التواقيع -->
                <div style="border-top:2px solid #1e3a5f;padding-top:14px;display:flex;justify-content:space-between;text-align:center;font-size:13px;font-weight:700;">
                    <div style="width:32%;">
                        <div>المستلم (توقيع وبصمة العامل)</div>
                        <div style="margin-top:5px;">${escDossierHtml(emp.name || '')}</div>
                        <div style="margin-top:34px;color:#64748b;">..................................</div>
                    </div>
                    <div style="width:32%;">
                        <div>مسؤول تسليم العُهد / المستودع</div>
                        <div style="margin-top:5px;">المطابقة والتسليم</div>
                        <div style="margin-top:34px;color:#64748b;">..................................</div>
                    </div>
                    <div style="width:32%;">
                        <div>اعتماد إدارة المنشأة (HR)</div>
                        <div style="margin-top:5px;">${escDossierHtml(fpName)}</div>
                        <div style="margin-top:34px;color:#64748b;">..................................</div>
                    </div>
                </div>
            </div>
        `;
    }

    // ترقية نافذة معاينة الإضبارة v72 لإضافة: (1) زر مسح تواريخ العقد، (2) خيار سند استلام عُهدة وتعهّد، (3) معاينة العُهد المسجّلة
    const _v89OrigEnsureDossierModal = ensureDossierPreviewModalV72;
    ensureDossierPreviewModalV72 = function() {
        _v89OrigEnsureDossierModal.apply(this, arguments);
        const modal = document.getElementById("basmaDossierPreviewModal");
        if (!modal || modal.hasAttribute("data-v89-upgraded")) return;
        modal.setAttribute("data-v89-upgraded", "1");

        // 1) زر preset «📦 سند عُهدة فقط»
        const offBtn = modal.querySelector('button[onclick*="applyDossierPresetV72(\'offboard\')"]');
        if (offBtn) {
            offBtn.insertAdjacentHTML("afterend", `<button type="button" onclick="applyDossierPresetV72('custody')" class="v72-preset-btn">📦 سند عُهدة فقط</button>`);
        }

        // 2) بطاقة اختيار «📦 سند استلام عُهدة وتعهّد» داخل شبكة المستندات
        const docGrid = modal.querySelector(".v72-doc-grid");
        if (docGrid && !document.getElementById("dp_inc_custody")) {
            docGrid.insertAdjacentHTML("beforeend", `
                <label class="v72-doc-card is-checked">
                    <input type="checkbox" id="dp_inc_custody" checked onchange="syncDossierDocCardsV72()">
                    <span>📦 سند استلام عُهدة <small id="dp_hint_custody" class="opacity-70"></small></span>
                </label>
            `);
        }

        // 3) زر تفريغ تواريخ العقد بضغطة زر فوق حقول التواريخ الثلاثة
        const startInp = document.getElementById("dp_startDate");
        if (startInp && !document.getElementById("btnClearContractDatesV89")) {
            const datesGrid = startInp.closest(".grid");
            if (datesGrid) {
                datesGrid.insertAdjacentHTML("afterend", `
                    <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-amber-400/50 bg-amber-50/60 text-[11px] font-bold">
                        <span>💡 أي حقل أو تاريخ تمسحه أو تعدّله بالأعلى سيظهر <b>تماماً كما عدّلته أو فارغاً</b> في ملف الـ PDF المولّد دون أن يرجع تلقائياً.</span>
                        <button type="button" id="btnClearContractDatesV89" onclick="clearContractDatesInDossierModalV89()" class="btn-lux btn-basma-advance !py-1 !px-3 !text-[11px]"><span>🧹 مسح تواريخ العقد (تركها فارغة)</span></button>
                    </div>
                `);
            }
        }

        // 4) شريط العُهد المسلّمة للموظف داخل نافذة الإضبارة
        const extraWrap = document.getElementById("dp_extraDocsFieldsWrap");
        if (extraWrap && !document.getElementById("dp_custodySectionWrapV89")) {
            extraWrap.insertAdjacentHTML("afterend", `
                <div id="dp_custodySectionWrapV89" class="p-3.5 rounded-2xl border space-y-2 text-xs" style="background:var(--card-elevated);border-color:rgba(217,119,6,0.45);">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="font-black text-amber-800">📦 5. بيانات سند استلام العُهدة والتعهّد:</span>
                        <button type="button" onclick="const e=window._basmaPendingDossierEmp; if(e?.id){ closeDossierPreviewModal(); openCustodyDrawerV89(e.id); }" class="btn-lux btn-basma-advance !py-1 !px-3 !text-[11px]"><span>✏️ إضافة / تعديل عُهد الموظف</span></button>
                    </div>
                    <div id="dp_custodySummaryListV89" class="text-[11px] font-bold opacity-85"></div>
                    <div>
                        <label class="block font-extrabold mb-1">ملاحظة إضافية تُطبع في سند استلام العُهدة (اختياري):</label>
                        <input type="text" id="dp_custodyExtraNote" placeholder="مثال: تُعاد العُهدة للمستودع فور الطلب أو عند انتهاء الخدمة..." class="w-full lux-input">
                    </div>
                </div>
            `);
        }
    };

    // تحديث syncDossierDocCardsV72 و applyDossierPresetV72 لتشمل dp_inc_custody
    window.syncDossierDocCardsV72 = function() {
        const ids = ["cover", "contract", "idCard", "civilReg", "resignation", "clearance", "experience", "custody"];
        let cnt = 0;
        ids.forEach(k => {
            const cb = document.getElementById("dp_inc_" + k);
            if (!cb) return;
            cb.closest(".v72-doc-card")?.classList.toggle("is-checked", cb.checked);
            if (cb.checked) cnt++;
        });
        const sumEl = document.getElementById("dp_selectedSummaryCount");
        if (sumEl) sumEl.innerText = cnt === 0 ? "⚠️ لم يتم تحديد أي مستند!" : `المستندات المحددة للتوليد: ${cnt} ${cnt === 1 ? 'مستند' : 'مستندات'}`;
        const btnLbl = document.getElementById("dp_generateBtnLabel");
        if (btnLbl) btnLbl.innerText = cnt > 0 ? `📄 توليد (${cnt}) ${cnt === 1 ? 'مستند' : 'مستندات'} بصيغة PDF` : "📄 اختر مستنداً واحداً على الأقل";

        const needExtra = Boolean(
            document.getElementById("dp_inc_resignation")?.checked ||
            document.getElementById("dp_inc_clearance")?.checked ||
            document.getElementById("dp_inc_experience")?.checked
        );
        const extraWrap = document.getElementById("dp_extraDocsFieldsWrap");
        if (extraWrap) extraWrap.style.display = needExtra ? "block" : "none";

        const custWrap = document.getElementById("dp_custodySectionWrapV89");
        if (custWrap) custWrap.style.display = document.getElementById("dp_inc_custody")?.checked ? "block" : "none";
    };

    window.applyDossierPresetV72 = function(preset) {
        const hasCivil = Boolean(window._basmaPendingDossierEmp?.civilRegImg);
        const map = {
            all:      { cover: true,  contract: true,  idCard: true,  civilReg: hasCivil, resignation: true,  clearance: true,  experience: true,  custody: true },
            basic:    { cover: true,  contract: true,  idCard: true,  civilReg: hasCivil, resignation: false, clearance: false, experience: false, custody: true },
            contract: { cover: false, contract: true,  idCard: false, civilReg: false,    resignation: false, clearance: false, experience: false, custody: false },
            id:       { cover: false, contract: false, idCard: true,  civilReg: false,    resignation: false, clearance: false, experience: false, custody: false },
            offboard: { cover: false, contract: false, idCard: false, civilReg: false,    resignation: true,  clearance: true,  experience: true,  custody: false },
            custody:  { cover: false, contract: false, idCard: false, civilReg: false,    resignation: false, clearance: false, experience: false, custody: true }
        };
        const cfg = map[preset] || map.all;
        Object.entries(cfg).forEach(([k, v]) => {
            const cb = document.getElementById("dp_inc_" + k);
            if (cb) cb.checked = Boolean(v);
        });
        syncDossierDocCardsV72();
    };

    const _v89OrigOpenDossierModal = window.openDossierPreviewModal;
    window.openDossierPreviewModal = function(empData) {
        _v89OrigOpenDossierModal.apply(this, arguments);
        const held = window.getEmpActiveCustodyItemsV89(empData);
        const cHint = document.getElementById("dp_hint_custody");
        if (cHint) cHint.innerText = held.length ? `(${held.length} عُهدة ✓)` : "(نموذج فارغ للتعبئة)";
        const cSum = document.getElementById("dp_custodySummaryListV89");
        if (cSum) {
            const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
            cSum.innerHTML = held.length
                ? `العُهد المسجّلة بذمة الموظف حالياً (${held.length}): ` + held.map(c => `<span class="v89-custody-pill">${esc(c.itemName)} ×${c.qty || 1}</span>`).join(" ")
                : `لا توجد عُهد مسجّلة في النظام حالياً — سيُطبع جدول من 6 أسطر فارغة جاهزة للتعبئة اليدوية وتوقيع الموظف.`;
        }
        const cNote = document.getElementById("dp_custodyExtraNote");
        if (cNote) cNote.value = "";
        syncDossierDocCardsV72();
    };

    // دالة تنسيق تاريخ العقد الحرفية: إذا مسحه المستخدم يخرج فراغاً نظيفاً ولا يرجع أبداً!
    function formatContractDateStrictV89(rawVal, isStrict) {
        const clean = String(rawVal ?? "").trim();
        if (!clean) {
            return {
                blank: true,
                htmlSlash: `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`,
                d: `&nbsp;&nbsp;&nbsp;`, m: `&nbsp;&nbsp;&nbsp;`, y: `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`
            };
        }
        const parts = parseDatePartsDMY(clean);
        if (parts) {
            const d = toArabicDigits(parts.d), m = toArabicDigits(parts.m), y = toArabicDigits(parts.y);
            return {
                blank: false,
                htmlSlash: `&nbsp;&nbsp;${d}&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${m}&nbsp;&nbsp;/&nbsp;&nbsp;${y}`,
                d, m, y
            };
        }
        // إذا أدخل المستخدم صيغة نصية مخصّصة نطبعها حرفياً كما كتبها
        const exact = toArabicDigits(escDossierHtml(clean));
        return { blank: false, htmlSlash: exact, custom: exact };
    }

    // استبدال buildExactWordContractHtmlV72 بنسخة v89 التي تحترم كل تعديل أو مسح حرفياً 100%
    buildExactWordContractHtmlV72 = function(emp, fp) {
        const strict = Boolean(emp?._strictEdited);

        // بيانات الطرف الأول
        const fpNameTxt = fp.name ? escDossierHtml(fp.name) : "..................................";
        const fpFacTxt = fp.facility ? escDossierHtml(fp.facility) : "........................";
        const fpFacAddrTxt = fp.facilityAddress ? toArabicDigits(escDossierHtml(fp.facilityAddress)) : "....................................";
        const fpRepTxt = fp.repName ? escDossierHtml(fp.repName) : "..........................................";
        const fpNatTxt = fp.nationality ? escDossierHtml(fp.nationality) : "................";
        const fpRegTxt = fp.idRegistry ? escDossierHtml(fp.idRegistry) : "............";
        const fpKhanaTxt = fp.khana ? toArabicDigits(escDossierHtml(fp.khana)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const fpIssFmt = formatContractDateStrictV89(fp.idIssueDate, true).htmlSlash;
        const fpNatIdTxt = fp.natId ? toArabicDigits(escDossierHtml(fp.natId)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const fpBpTxt = fp.birthPlace ? escDossierHtml(fp.birthPlace) : "........";
        const fpDobParts = parseDatePartsDMY(fp.dob);
        const fpDobFmt = fp.dob
            ? (fpDobParts ? toArabicDigits(`${fpDobParts.d}/${fpDobParts.m}/${fpDobParts.y}`) : toArabicDigits(escDossierHtml(fp.dob)))
            : "   /   /      ";
        const fpAddrTxt = fp.address ? toArabicDigits(escDossierHtml(fp.address)) : fpFacAddrTxt;

        // بيانات الطرف الثاني (العامل) — احترام الحرفي 100% لأي مسح أو تعديل
        const nameTxt = emp.name ? escDossierHtml(emp.name) : "..................................";
        const motherTxt = emp.motherName ? escDossierHtml(emp.motherName) : "....................";
        const birthPlaceTxt = strict
            ? (emp.birthPlace ? escDossierHtml(emp.birthPlace) : "............")
            : escDossierHtml(emp.birthPlace || "حماة");
        const idRegistryTxt = strict
            ? (emp.idRegistry ? escDossierHtml(emp.idRegistry) : "............")
            : escDossierHtml(emp.idRegistry || emp.birthPlace || "حماة");

        const dobParts = parseDatePartsDMY(emp.dob);
        const dobFmt = emp.dob
            ? (dobParts ? toArabicDigits(`${dobParts.d}/${dobParts.m}/${dobParts.y}`) : toArabicDigits(escDossierHtml(emp.dob)))
            : "   /   /      ";
        const khanaTxt = emp.khana ? toArabicDigits(escDossierHtml(emp.khana)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const issueFmt = formatContractDateStrictV89(emp.idIssueDate, true).htmlSlash;
        const natIdTxt = emp.natId ? toArabicDigits(escDossierHtml(emp.natId)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const addrTxt = strict
            ? (emp.address ? toArabicDigits(escDossierHtml(emp.address)) : "................................................")
            : (emp.address ? toArabicDigits(escDossierHtml(emp.address)) : "حماة – ........................................");
        const jobTxt = strict
            ? (emp.contractJob ? toArabicDigits(escDossierHtml(emp.contractJob)) : "....................................")
            : (emp.contractJob ? toArabicDigits(escDossierHtml(emp.contractJob)) : (emp.subDept ? toArabicDigits(escDossierHtml(emp.subDept)) : "...................................."));
        const deptWorkTxt = strict
            ? (emp.contractWorkType ? toArabicDigits(escDossierHtml(emp.contractWorkType)) : "....................................")
            : (emp.contractWorkType ? toArabicDigits(escDossierHtml(emp.contractWorkType)) : (emp.mainDept ? toArabicDigits(escDossierHtml(emp.mainDept)) : "...................................."));

        // التواريخ الثلاثة بالعقد: إذا كانت فارغة بعد المسح تبقى فارغة تماماً ولا ترجع أبداً!
        let startFmtObj, endFmtObj, signFmtObj;
        if (strict) {
            startFmtObj = formatContractDateStrictV89(emp.contractStartDate, true);
            endFmtObj = formatContractDateStrictV89(emp.contractEndDate, true);
            signFmtObj = formatContractDateStrictV89(emp.contractSignDate, true);
        } else {
            const sp = parseDatePartsDMY(emp.contractStartDate || emp.hireDate) || parseDatePartsDMY(new Date().toISOString().slice(0, 10));
            const ep = parseDatePartsDMY(emp.contractEndDate) || { d: sp.d, m: sp.m, y: sp.y + 1 };
            const gp = parseDatePartsDMY(emp.contractSignDate) || sp;
            startFmtObj = { d: toArabicDigits(sp.d), m: toArabicDigits(sp.m), y: toArabicDigits(sp.y) };
            endFmtObj = { d: toArabicDigits(ep.d), m: toArabicDigits(ep.m), y: toArabicDigits(ep.y) };
            signFmtObj = { d: toArabicDigits(gp.d), m: toArabicDigits(gp.m), y: toArabicDigits(gp.y) };
        }

        const startDateHtml = startFmtObj.custom
            ? `&nbsp;&nbsp;${startFmtObj.custom}&nbsp;&nbsp;`
            : `&nbsp;&nbsp;&nbsp;&nbsp;${startFmtObj.d}&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${startFmtObj.m}&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${startFmtObj.y}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`;
        const endDateHtml = endFmtObj.custom
            ? `&nbsp;&nbsp;${endFmtObj.custom}&nbsp;&nbsp;`
            : `&nbsp;&nbsp;&nbsp;${endFmtObj.d}&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${endFmtObj.m}&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;${endFmtObj.y}`;
        const signDateHtml = signFmtObj.custom
            ? `&nbsp;&nbsp;${signFmtObj.custom}&nbsp;&nbsp;`
            : `&nbsp;&nbsp;&nbsp;${signFmtObj.d}&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;${signFmtObj.m}&nbsp;&nbsp;&nbsp;/ ${signFmtObj.y}`;

        // الأجر الشهري: إذا مسحه المستخدم يبقى فارغاً ولا يرجع لراتب البطاقة!
        const salRaw = strict
            ? String(emp.contractSalary ?? "").trim()
            : (emp.contractSalary !== undefined && emp.contractSalary !== "" ? emp.contractSalary : ((Number(emp.salary) || 0) > 0 ? String(emp.salary) : ""));
        const salTxt = salRaw ? toArabicDigits(escDossierHtml(salRaw)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";

        const pParty = "margin:0 0 1.6px 0;font-size:12.66px;line-height:1.18;font-weight:700;text-align:right;font-family:Arial,sans-serif !important;letter-spacing:0 !important;";
        const pArt = "margin:0 0 1.4px 0;font-size:11.33px;line-height:1.18;font-weight:700;text-align:right;font-family:Arial,sans-serif !important;letter-spacing:0 !important;";

        return `
            <div dir="rtl" class="dossier-exact-contract" style="width:794px;height:1123px;padding:36px 43px 32px 43px;background:#ffffff;color:#000000;font-family:Arial,sans-serif !important;font-weight:700;box-sizing:border-box;letter-spacing:0 !important;">
                <div style="text-align:center;font-size:15.33px;font-weight:700;line-height:1.15;margin:0 0 1px 0;">عقد عمل فردي</div>
                <div style="text-align:center;font-size:14px;font-weight:700;line-height:1.15;margin:0 0 6px 0;">وفق أحكام قانون العمل رقم (١٧) لعام - ٢٠١٠ -</div>

                <p style="${pParty}"><span style="text-decoration:underline;">الطرف الأول :</span> السيد/ة .${fpNameTxt} &nbsp;&nbsp;&nbsp;&nbsp; صاحب منشأة &nbsp;${fpFacTxt}</p>
                <p style="${pParty}">عنوان المنشأة : .${fpFacAddrTxt}</p>
                <p style="${pParty}">يمثله السيد/ة ${fpRepTxt} بموجب سند التوكيل الخاص رقم عام /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ خاص /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ سجل /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/</p>
                <p style="${pParty}">جنسيته ${fpNatTxt} يحمل البطاقة الشخصية الصادرة عن أمين السجل المدني في &nbsp;${fpRegTxt} خــــ &nbsp;&nbsp;${fpKhanaTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; تاريخ المنح ${fpIssFmt}</p>
                <p style="${pParty}">الرقم الوطني /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${fpNatIdTxt}&nbsp;&nbsp;&nbsp;&nbsp;/ مكان وتاريخ الولادة : ${fpBpTxt} /${fpDobFmt}</p>
                <p style="${pParty}">أو يحمل جواز السفر رقم /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ صادر عن ..................................... بتاريخ &nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</p>
                <p style="${pParty}margin-bottom:5.5px;">عنوانه في معرض تنفيذ هذا العقد : ${fpAddrTxt}</p>

                <p style="${pParty}"><span style="text-decoration:underline;">الطرف الثاني :</span> السيد/ة .${nameTxt} &nbsp; والدته/ .${motherTxt} مكان وتاريخ الولادة ${birthPlaceTxt} ${dobFmt}</p>
                <p style="${pParty}">جنسيته عربي سوري يحمل البطاقة الشخصية الصادرة عن أمين السجل المدني في ${idRegistryTxt} &nbsp;خــــــــ &nbsp;${khanaTxt}&nbsp;&nbsp;&nbsp;&nbsp; تاريخ المنح ${issueFmt}</p>
                <p style="${pParty}">الرقم الوطني /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${natIdTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ أو يحمل جواز السفر الصادر عن/ .............................. / برقم &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; وتاريخ &nbsp;&nbsp;/&nbsp;&nbsp;/ ٢٠٠</p>
                <p style="${pParty}margin-bottom:4.5px;">عنوانه في معرض تنفيذ هذا العقد : ${addrTxt}</p>

                <p style="${pParty}margin-bottom:1.5px;"><span style="text-decoration:underline;">مقدمة العقد :</span></p>
                <p style="${pArt}">لما كان الطرف الأول بصفته المبينة آنفاً ، يرغب بالتعاقد مع الطرف الثاني للعمل في المنشأة المذكورة بمهنة ${jobTxt} أو بعمل عامل ${deptWorkTxt} وكان الطرف الثاني يرغب بذلك وقد اطلع على أنظمة العمل النافذة لديها وقبل الالتزام بها ( مع مراعاة أحكام المادة ( ٤ / ب ) من قانون العمل ) .</p>
                <p style="${pArt}margin-bottom:2.5px;">فإن الطرفين قد اتفقا على ما يلي :</p>

                <p style="${pArt}">مادة ١ - تعتبر مقدمة هذا العقد جزءاً لا يتجزأ منه .</p>
                <p style="${pArt}">مادة ٢ - تبدأ مدة العقد بتاريخ ${startDateHtml}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; وتنتهي بتاريخ ${endDateHtml}<br>(أما إذا كان العقد بقصد إنجاز عمل معين ، فإن العقد ينتهي بإنجاز العمل المذكور ) .</p>
                <p style="${pArt}">مادة ٣ - تعتبر الأشهر الثلاثة الأولى من عمل الطرف الثاني مدة اختبار لا يجوز تكرارها أو زيادتها ولكل من الطرفين إنهاء العقد خلال هذه المدة دون إخطار مسبق أو التزام بتعويض ، ولا يترتب على الطرف الأول أي مسؤولية في حال إنهاء العقد خلال المدة المذكورة .</p>
                <p style="${pArt}">مادة ٤ - <span style="text-decoration:underline;">أ-</span> اتفق الطرفان على تحديد الأجر الشهري للطرف الثاني بمبلغ قدره /&nbsp;&nbsp;&nbsp;${salTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ ليرة سورية يؤدى إليه مكان عمله خلال ساعات الدوام الرسمي في موعد لا يتجاوز اليوم السادس من الشهر التالي . يجب أن لا يقل الأجر المتفق عليه عن الحد الأدنى للأجور ( الحد الأدنى لأجر المهنة – الحد الأدنى العام للأجور ) .</p>
                <p style="${pArt}"><span style="text-decoration:underline;">ب-</span> اتفق الطرفان على منح الطرف الثاني – إضافة للأجر الشهري – المزايا النقدية أو العينية التالية : ........................................................................</p>
                <p style="${pArt}"><span style="text-decoration:underline;">ج-</span> اتفق الطرفان على منح الطرف الثاني ترفيعة دورية كل سنتين بنسبة ٩% . أما إذا كان صاحب العمل يستخدم أكثر من خمسة عشر عاملاً فيجب ذكر الترفيعة الدورية في النظام الداخلي للمنشأة ( لا تدخل المزايا بنوعيها في مفهوم الأجر ) .</p>
                <p style="${pArt}">مادة ٥ - <span style="text-decoration:underline;">أ-</span> اتفق الطرفان على تحديد ساعات التشغيل الفعلي للطرف الثاني بـ ( ٨ ) ساعات يومياً ، لا تدخل فيها الفترات المخصصة للطعام والراحة . ( يجب ألا تتجاوز ساعات التشغيل الفعلي المتفق عليها / ٤٨ / ساعة أسبوعياً ، كما يجب على الطرف الأول تنظيم ساعات العمل وفترات الراحة على نحو يحقق عدم وجود العامل في مكان العمل أكثر من عشر ساعات في اليوم الواحد ) . <span style="text-decoration:underline;">ب-</span> يجوز زيادة ساعات العمل اليومي إلى تسع ساعات وفق أحكام المادة / ١٠٧ / من قانون العمل .</p>
                <p style="${pArt}">مادة ٦ - مع مراعاة أحكام المادة / ٥٢ / من قانون العمل يجوز / لا يجوز للطرف الأول نقل عمل الطرف الثاني من مكان العمل المتفق عليه إلى مكان آخر يعود للطرف الأول .</p>
                <p style="${pArt}">مادة ٧ - <span style="text-decoration:underline;">أ-</span> يجوز للطرف الأول في العقود المحددة المدة أن ينهي هذا العقد في أي وقت خلال مدة سريانه شريطة أن يدفع للطرف الثاني أجوره عن المدة المتبقية من العقد .</p>
                <p style="${pArt}"><span style="text-decoration:underline;">ب-</span> يجوز للطرف الثاني في العقد المحدد المدة أن ينهي هذا العقد في أي وقت شريطة إخطار الطرف الأول – خطياً – بذلك قبل شهرين من الموعد الذي حدده للانتهاء تحت طائلة دفع تعويض إلى الطرف الأول يعادل بدل أجر الطرف الثاني عن مدة الإخطار أو الجزء الباقي منها .</p>
                <p style="${pArt}">مادة ٨ - يحق للطرف الأول إنهاء عقد العمل سواء أكان محدد المدة أو غير محدد المدة أو لإنجاز عمل معين دون إخطار أو مكافأة أو تعويض في حال ثبوت ارتكاب الطرف الثاني مخالفة من المخالفات المحددة في المادة / ٦٤ / من قانون العمل .</p>
                <p style="${pArt}">مادة ٩ - يجوز للطرف الثاني ترك العمل قبل نهاية العقد وبدون إخطار صاحب العمل في الحالات المحددة في المادة / ٦٦ / من قانون العمل ، وله أن يرفع ضد الطرف الأول دعوى تسريح غير مبرر أمام القضاء ، ويقع عليه عبء إثبات وقوع الحالة التي يستند إليها .</p>
                <p style="${pArt}">مادة ١٠ - لا يجوز للطرف الأول أن يسرح الطرف الثاني لأي من الأسباب المحددة في المادة / ٦٧ / من قانون العمل ، تحت طائلة اعتبار التسريح غير مبرر .</p>
                <p style="${pArt}">مادة ١١ - يسأل الطرف الثاني تأديبياً في حال مخالفته واجباته بموجب قانون العمل أو عقد العمل أو النظام الداخلي للعمل ، وذلك وفق لائحة الجزاءات وأحكام الفصل الرابع من الباب السادس من قانون العمل .</p>
                <p style="${pArt}">مادة ١٢ - <span style="text-decoration:underline;">أ-</span> يستحق الطرف الثاني يوم راحة أسبوعية مأجورة مدتها / ٢٤ / ساعة متواصلة بعد ستة أيام عمل متواصلة . <span style="text-decoration:underline;">ب-</span> إذا دعت الحاجة الطرف الأول إلى تشغيل الطرف الثاني في يوم الراحة الأسبوعية يستحق الطرف الثاني – إضافة لأجره اليومي – مثل الأجر ويوم راحة بديل خلال الأسبوع التالي .</p>
                <p style="${pArt}">مادة ١٣ - <span style="text-decoration:underline;">أ-</span> يستحق الطرف الثاني الإجازات التالية ، وفق أحكام قانون العمل الناظمة لاستحقاقها : الإجازة السنوية ، إجازة الأعياد والمناسبات الرسمية ، الإجازة المرضية ، الإجازة الدراسية والدورات التدريبية والإجازة بلا أجر ، إجازات الحج والزواج والوفاة . <span style="text-decoration:underline;">ب-</span> إذا اقتضت ظروف العمل تشغيل الطرف الثاني في أيام إجازة الأعياد أو المناسبات الرسمية ، يستحق الطرف الثاني – إضافة لأجره اليومي – مثلي الأجر .</p>
                <p style="${pArt}">مادة ١٤ - محكمة البداية المدنية في مركز المحافظة التي تقع فيها المنشأة ، هي المختصة في تسوية النزاعات التي تنشأ بين طرفي هذا العقد حول تطبيق شروطه أو تطبيق أحكام قانون العمل .</p>
                <p style="${pArt}">مادة ١٥ - يجب أن يتضمن العقد حقوق وواجبات الطرفين ، ويرجع في شأن ما تضمنه ، وفيما لم يرد عليه نص فيه ، إلى أحكام قانون العمل رقم (١٧) لعام ٢٠١٠ التي تعتبر دنيا لحقوق العمال المشمولين بأحكامه فلا يجوز التنازل عنها .</p>
                <p style="${pArt}">مادة ١٦ - نظم هذا العقد على ثلاث نسخ ، نسخة لكل من الطرفين ، ويلتزم الطرف الأول إيداع النسخة الثالثة لدى مديرية التأمينات الاجتماعية في المحافظة التي تقع فيها المنشأة خلال ثلاثة أشهر من تاريخ تحرير العقد ( على صاحب العمل تنظيم نسخة عن عقد العمل باللغة الأجنبية في حال كان العامل المتعاقد غير عربي ) .</p>

                <p style="${pParty}margin-top:4px;margin-bottom:8px;">حرر في &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ ١٤ هـ &nbsp; و ${signDateHtml} م .</p>

                <div style="display:flex;justify-content:space-between;align-items:flex-start;width:100%;margin-top:4px;padding:0;">
                    <div style="width:50%;text-align:right;font-size:12.66px;font-weight:700;text-decoration:underline;line-height:1.2;">الطرف الثاني</div>
                    <div style="width:50%;text-align:right;font-size:12.66px;font-weight:700;text-decoration:underline;line-height:1.2;">الطرف الأول</div>
                </div>
            </div>
        `;
    };

    // احترام المسح والتعديل أيضاً في غلاف الإضبارة والاستقالة وبراءة الذمة وشهادة الخبرة + إدراج سند العُهدة بالفهرس
    const _v89OrigCoverV72 = buildDossierCoverHtmlV72;
    buildDossierCoverHtmlV72 = function(emp, fp, opts, personalDataUrl, hasIdDoc, hasCivilDoc) {
        const safeEmp = emp?._strictEdited
            ? { ...emp, hireDate: emp.contractStartDate || "", mainDept: emp.contractWorkType || "", subDept: emp.contractJob || "" }
            : emp;
        let out = _v89OrigCoverV72(safeEmp, fp, opts, personalDataUrl, hasIdDoc, hasCivilDoc);
        // إضافة سطر سند استلام العُهدة في فهرس الإضبارة
        const custodyRowHtml = `
            <tr style="background:#f8fafc;">
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;">★</td>
                <td style="padding:8px 12px;border:1px solid #94a3b8;font-weight:700;">سند استلام العُهد والتعهّد بالمحافظة عليها</td>
                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;color:${opts?.custody ? '#047857' : '#64748b'};">${opts?.custody ? '☑ مرفق' : '☐ غير مرفق'}</td>
            </tr>
        `;
        const lastTblEnd = out.lastIndexOf("</table>");
        if (lastTblEnd !== -1) out = out.slice(0, lastTblEnd) + custodyRowHtml + out.slice(lastTblEnd);
        return out;
    };

    const _v89OrigResignV72 = buildDossierResignationHtmlV72;
    buildDossierResignationHtmlV72 = function(emp, fp) {
        const safeEmp = emp?._strictEdited
            ? { ...emp, hireDate: emp.contractStartDate || "", resignReason: emp.resignReason || "........................................................" }
            : emp;
        return _v89OrigResignV72(safeEmp, fp);
    };

    const _v89OrigClearanceV72 = buildDossierClearanceHtmlV72;
    buildDossierClearanceHtmlV72 = function(emp, fp) {
        const safeEmp = emp?._strictEdited
            ? { ...emp, hireDate: emp.contractStartDate || "" }
            : emp;
        return _v89OrigClearanceV72(safeEmp, fp);
    };

    const _v89OrigExpV72 = buildDossierExperienceHtmlV72;
    buildDossierExperienceHtmlV72 = function(emp, fp) {
        const safeEmp = emp?._strictEdited
            ? { ...emp, hireDate: emp.contractStartDate || "" }
            : emp;
        return _v89OrigExpV72(safeEmp, fp);
    };

    // ترقية generateWorkDossierPdfFromObjV72 لتوليد صفحة «📦 سند استلام عُهدة وتعهّد» أيضاً
    generateWorkDossierPdfFromObjV72 = async function(empData, fp, opts) {
        if (!window.jspdf || !window.jspdf.jsPDF) {
            alert("⚠️ تعذر تحميل مكتبة توليد PDF، تأكد من الاتصال بالإنترنت!");
            return;
        }
        const anySelected = Boolean(opts.cover || opts.contract || opts.idCard || opts.civilReg || opts.resignation || opts.clearance || opts.experience || opts.custody);
        if (!anySelected) {
            alert("⚠️ يرجى تحديد مستند واحد على الأقل للتوليد!");
            return;
        }

        showToast(`📁 جاري توليد المستندات المحددة للموظف (${empData.name || 'الموظف'}) بصيغة PDF...`);

        let stage = document.getElementById("basmaDossierRenderStage");
        if (!stage) {
            stage = document.createElement("div");
            stage.id = "basmaDossierRenderStage";
            stage.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;height:1123px;background:#ffffff;color:#000000;z-index:-1;";
            document.body.appendChild(stage);
        }

        try {
            const realEmp = empData.id
                ? (curComp().employees || []).find(e => String(e.id).trim() === String(empData.id).trim())
                : null;
            if (realEmp && !Array.isArray(empData.custodyItems)) {
                empData.custodyItems = Array.isArray(realEmp.custodyItems) ? realEmp.custodyItems : [];
            }

            const needPersonal = opts.cover;
            const needIdImgs = opts.idCard || opts.cover;
            const needCivilImg = opts.civilReg || opts.cover;

            let rawPersonal = needPersonal ? (empData.personalImg || (realEmp ? await resolveEmpMedia(realEmp, "personal") : "")) : "";
            let rawFront = needIdImgs ? (empData.idFrontImg || (realEmp ? await resolveEmpMedia(realEmp, "front") : "")) : "";
            let rawBack = needIdImgs ? (empData.idBackImg || (realEmp ? await resolveEmpMedia(realEmp, "back") : "")) : "";
            let rawCivil = "";
            if (needCivilImg) {
                rawCivil = empData.civilRegImg || "";
                if (!rawCivil && realEmp) {
                    const idbC = await getMediaFromDB(curComp().id, realEmp.id, "civil");
                    rawCivil = (realEmp.civilRegImg && (realEmp.civilRegImg.startsWith("http") || realEmp.civilRegImg.startsWith("data:image")))
                        ? realEmp.civilRegImg
                        : (idbC || realEmp.civilRegImg || "");
                }
            }

            const personalSafe = needPersonal ? await fetchImageAsSafeDataUrl(rawPersonal) : "";
            const frontSafe = needIdImgs ? await fetchImageAsSafeDataUrl(rawFront) : "";
            const backSafe = needIdImgs ? await fetchImageAsSafeDataUrl(rawBack) : "";
            const civilSafe = needCivilImg ? await fetchImageAsSafeDataUrl(rawCivil) : "";

            const hasIdDoc = Boolean(frontSafe || backSafe);
            const hasCivilDoc = Boolean(civilSafe);

            const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
            let pagesAdded = 0;
            const nextPage = () => {
                if (pagesAdded > 0) pdf.addPage();
                pagesAdded++;
            };

            if (opts.cover) {
                nextPage();
                stage.innerHTML = buildDossierCoverHtmlV72(empData, fp, opts, personalSafe, hasIdDoc, hasCivilDoc);
                const coverStageRect = stage.getBoundingClientRect();
                const personalSlotEl = document.getElementById("dossierPersonalSlot");
                const personalSlotRect = personalSlotEl ? personalSlotEl.getBoundingClientRect() : null;
                const c1 = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(c1.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297, undefined, "FAST");

                if (personalSafe && personalSafe.startsWith("data:image") && personalSlotRect) {
                    try {
                        const imP = await loadImgAsync(personalSafe);
                        const pxToMmX = 210 / 794, pxToMmY = 297 / 1123;
                        const boxX = (personalSlotRect.left - coverStageRect.left) * pxToMmX + 1;
                        const boxY = (personalSlotRect.top - coverStageRect.top) * pxToMmY + 1;
                        const boxW = personalSlotRect.width * pxToMmX - 2;
                        const boxH = personalSlotRect.height * pxToMmY - 2;
                        const ratio = Math.min(boxW / imP.width, boxH / imP.height);
                        const drawW = imP.width * ratio, drawH = imP.height * ratio;
                        pdf.addImage(personalSafe, "JPEG", boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH, undefined, "FAST");
                    } catch (pErr) {}
                }
            }

            if (opts.contract) {
                nextPage();
                stage.innerHTML = buildExactWordContractHtmlV72(empData, fp);
                const c2 = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(c2.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            if (opts.custody) {
                nextPage();
                stage.innerHTML = buildDossierCustodyHtmlV89(empData, fp);
                const cCust = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cCust.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            if (opts.idCard) {
                nextPage();
                const compTitleBak = curComp().name;
                stage.innerHTML = buildDossierIdPageHtml(empData, Boolean(frontSafe), Boolean(backSafe))
                    .replace(`منشأة ${escDossierHtml(compTitleBak.split("(")[0].trim())}`, `منشأة ${escDossierHtml(fp.facility || compTitleBak.split("(")[0].trim())}`);
                const stageRect = stage.getBoundingClientRect();
                const frontRect = document.getElementById("dossierFrontSlot").getBoundingClientRect();
                const backRect = document.getElementById("dossierBackSlot").getBoundingClientRect();
                const pxToMmX = 210 / 794, pxToMmY = 297 / 1123;

                const c3 = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(c3.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297, undefined, "FAST");

                const useBw = !opts.idColorMode;
                async function drawHdInSlotV89(imgSrc, slotRect) {
                    if (!imgSrc || !imgSrc.startsWith("data:image")) return;
                    try {
                        const proc = await smartCropAndOrientIDCard(imgSrc, { autoCrop: true, forceLandscape: true, blackAndWhite: useBw });
                        const im = await loadImgAsync(proc);
                        const boxX = (slotRect.left - stageRect.left) * pxToMmX + 2;
                        const boxY = (slotRect.top - stageRect.top) * pxToMmY + 2;
                        const boxW = slotRect.width * pxToMmX - 4;
                        const boxH = slotRect.height * pxToMmY - 4;
                        const ratio = Math.min(boxW / im.width, boxH / im.height);
                        const drawW = im.width * ratio, drawH = im.height * ratio;
                        pdf.addImage(proc, "JPEG", boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH, undefined, "FAST");
                    } catch (imgErr) {}
                }
                await drawHdInSlotV89(frontSafe, frontRect);
                await drawHdInSlotV89(backSafe, backRect);
            }

            if (opts.civilReg && hasCivilDoc && civilSafe.startsWith("data:image")) {
                try {
                    nextPage();
                    const procCivil = await smartCropAndOrientIDCard(civilSafe, { autoCrop: true, forceLandscape: false, blackAndWhite: false });
                    const imC = await loadImgAsync(procCivil);
                    const maxW = 190, maxH = 277;
                    const ratio = Math.min(maxW / imC.width, maxH / imC.height);
                    const wMm = imC.width * ratio, hMm = imC.height * ratio;
                    pdf.addImage(procCivil, "JPEG", (210 - wMm) / 2, (297 - hMm) / 2, wMm, hMm, undefined, "FAST");
                } catch (civErr) {}
            }

            if (opts.resignation) {
                nextPage();
                stage.innerHTML = buildDossierResignationHtmlV72(empData, fp);
                const cRes = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cRes.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            if (opts.clearance) {
                nextPage();
                stage.innerHTML = buildDossierClearanceHtmlV72(empData, fp);
                const cCl = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cCl.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            if (opts.experience) {
                nextPage();
                stage.innerHTML = buildDossierExperienceHtmlV72(empData, fp);
                const cExp = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cExp.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            if (pagesAdded === 0) {
                alert("⚠️ لم تتوفر صفحات صالحة للتوليد.");
                return;
            }

            const safeName = String(empData.name || "موظف").trim().replace(/[\\/:*?"<>|\s]+/g, "_");
            let filePrefix = "اضبارة_عمل";
            if (pagesAdded === 1) {
                if (opts.contract) filePrefix = "عقد_عمل";
                else if (opts.custody) filePrefix = "سند_استلام_عهدة";
                else if (opts.idCard) filePrefix = "صورة_هوية";
                else if (opts.resignation) filePrefix = "نموذج_استقالة";
                else if (opts.clearance) filePrefix = "براءة_ذمة";
                else if (opts.experience) filePrefix = "شهادة_خبرة";
                else if (opts.cover) filePrefix = "غلاف_اضبارة";
                else if (opts.civilReg) filePrefix = "اخراج_قيد";
            }
            const fileName = `${filePrefix}_${safeName}.pdf`;
            pdf.save(fileName);
            showToast(`✅ تم توليد (${fileName}) بنجاح (${pagesAdded} ${pagesAdded === 1 ? 'صفحة' : 'صفحات'})`);
        } catch (err) {
            console.error("Dossier v89 PDF error:", err);
            alert("حدث خطأ أثناء توليد ملف PDF: " + (err?.message || err));
        }
    };

    // استبدال confirmAndGenerateDossierPdf لقراءة كل الحقول حرفياً بدون أي fallback تلقائي يفسد المسح
    window.confirmAndGenerateDossierPdf = async function() {
        const base = window._basmaPendingDossierEmp || {};
        const opts = {
            cover: Boolean(document.getElementById("dp_inc_cover")?.checked),
            contract: Boolean(document.getElementById("dp_inc_contract")?.checked),
            idCard: Boolean(document.getElementById("dp_inc_idCard")?.checked),
            civilReg: Boolean(document.getElementById("dp_inc_civilReg")?.checked),
            resignation: Boolean(document.getElementById("dp_inc_resignation")?.checked),
            clearance: Boolean(document.getElementById("dp_inc_clearance")?.checked),
            experience: Boolean(document.getElementById("dp_inc_experience")?.checked),
            custody: Boolean(document.getElementById("dp_inc_custody")?.checked),
            idColorMode: Boolean(document.getElementById("dp_idColorMode")?.checked)
        };

        if (!opts.cover && !opts.contract && !opts.idCard && !opts.civilReg && !opts.resignation && !opts.clearance && !opts.experience && !opts.custody) {
            alert("⚠️ يرجى تحديد مستند واحد على الأقل لتوليده!");
            return;
        }

        const valOf = (id) => {
            const el = document.getElementById(id);
            return el ? String(el.value || "").trim() : "";
        };

        const fp = readFirstPartyFromModalV72();
        const edited = {
            ...base,
            _strictEdited: true,
            name: valOf("dp_name"),
            motherName: valOf("dp_motherName"),
            natId: valOf("dp_natId"),
            birthPlace: valOf("dp_birthPlace"),
            idRegistry: valOf("dp_idRegistry"),
            dob: valOf("dp_dob"),
            khana: valOf("dp_khana"),
            idIssueDate: valOf("dp_idIssueDate"),
            address: valOf("dp_address"),
            contractJob: valOf("dp_job"),
            contractWorkType: valOf("dp_workType"),
            contractSalary: valOf("dp_salary"),
            contractStartDate: valOf("dp_startDate"),
            contractEndDate: valOf("dp_endDate"),
            contractSignDate: valOf("dp_signDate"),
            resignDate: valOf("dp_resignDate"),
            resignReason: valOf("dp_resignReason"),
            clearanceAmount: valOf("dp_clearanceAmount"),
            custodyExtraNote: valOf("dp_custodyExtraNote")
        };

        let needPersist = false;
        if (document.getElementById("fp_saveAsCompanyDefault")?.checked) {
            curComp().contractFirstParty = fp;
            needPersist = true;
        }

        // حفظ التعديلات غير الفارغة فقط إلى بطاقة الموظف حتى لا يؤدي مسح التواريخ لغرض الطباعة إلى حذف بيانات الموظف الحقيقية!
        if (document.getElementById("dp_saveToProfile")?.checked && edited.id) {
            const realEmp = (curComp().employees || []).find(e => String(e.id).trim() === String(edited.id).trim());
            if (realEmp) {
                if (edited.name) realEmp.name = edited.name;
                if (edited.motherName) realEmp.motherName = edited.motherName;
                if (edited.natId) realEmp.natId = edited.natId;
                if (edited.birthPlace) realEmp.birthPlace = edited.birthPlace;
                if (edited.idRegistry) realEmp.idRegistry = edited.idRegistry;
                if (edited.dob) realEmp.dob = edited.dob;
                if (edited.khana) realEmp.khana = edited.khana;
                if (edited.idIssueDate) realEmp.idIssueDate = edited.idIssueDate;
                if (edited.address) realEmp.address = edited.address;
                if (edited.contractStartDate) realEmp.hireDate = edited.contractStartDate;
                const numSal = Number(String(edited.contractSalary).replace(/,/g, ""));
                if (!isNaN(numSal) && numSal > 0) realEmp.salary = numSal;
                realEmp._empUpdatedAt = Date.now();
                needPersist = true;
            }
        }
        if (needPersist) await persistData();

        closeDossierPreviewModal();
        await generateWorkDossierPdfFromObjV72(edited, fp, opts);
    };

    // -------------------------------------------------------------------------
    // 89.5 حقن أزرار وشارات «📦 العُهد» في الجداول، الاستمارة، البطاقة 360°، ولوحة القيادة
    // -------------------------------------------------------------------------
    function injectCustodyUiHooksV89() {
        ensureV89CustodySchema();
        if (sessionRole !== "hr") return;

        // 1. زر «📦 العُهد» في استمارة الموظف بجانب الإنذارات وبراءة الذمة
        const discFormBtn = document.querySelector('#view-form button[onclick*="openDisciplinaryDrawerV71"]');
        if (discFormBtn && !document.getElementById("v89FormCustodyBtn")) {
            discFormBtn.insertAdjacentHTML("afterend", `
                <button type="button" id="v89FormCustodyBtn" onclick="const id=document.getElementById('f_id')?.value.trim(); if(id) openCustodyDrawerV89(id); else alert('اختر موظفاً أولاً');" class="btn-lux btn-basma-advance !h-[37px] !text-xs"><span>📦 العُهد المستلمة</span></button>
            `);
        }

        // 2. زر «📦 سجل العُهد العام» في شريط النبض التنفيذي بلوحة القيادة
        const rosterQuickBtn = document.getElementById("v71QuickRosterBtn");
        if (rosterQuickBtn && !document.getElementById("btnGlobalCustodyOverviewV89")) {
            const totalHeld = (curComp()?.employees || []).reduce((s, e) => s + window.getEmpActiveCustodyItemsV89(e).length, 0);
            rosterQuickBtn.insertAdjacentHTML("afterend", `
                <button type="button" id="btnGlobalCustodyOverviewV89" onclick="openGlobalCustodyOverviewV89()" class="btn-lux btn-dark-lux !py-1 !px-3.5 !text-xs">
                    <span>📦 سجل العُهد (<span id="v89GlobalCustodyCnt" class="num-mono">${totalHeld}</span>)</span>
                </button>
            `);
        } else {
            const cntEl = document.getElementById("v89GlobalCustodyCnt");
            if (cntEl) {
                const totalHeld = (curComp()?.employees || []).reduce((s, e) => s + window.getEmpActiveCustodyItemsV89(e).length, 0);
                cntEl.innerText = totalHeld;
            }
        }

        // 3. شارة عدد العُهد النشطة تحت اسم الموظف في السجل الشامل ولوحة القيادة
        const emps = curComp()?.employees || [];
        ["masterTableBody", "dashboardQuickTable"].forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb) return;
            tb.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const nameCell = tr.querySelector("td:nth-child(3)");
                if (!idCell || !nameCell) return;
                const emp = emps.find(e => String(e.id).trim() === idCell.textContent.trim());
                if (!emp) return;
                const heldCnt = window.getEmpActiveCustodyItemsV89(emp).length;
                nameCell.querySelectorAll(".v89-custody-pill").forEach(x => x.remove());
                if (heldCnt > 0) {
                    const holder = nameCell.querySelector(".basma-bio-badges-holder") || nameCell;
                    const safeId = String(emp.id).replace(/'/g, "\\'");
                    holder.insertAdjacentHTML("beforeend", ` <span onclick="openCustodyDrawerV89('${safeId}')" class="v89-custody-pill no-print" title="اضغط لعرض وإدارة العُهد بذمة الموظف">📦 ${heldCnt} عُهدة</span>`);
                }
            });
        });
    }

    // حقن زر «📦 العُهد» في قائمة الإجراءات المنسدلة «⋯» بجدول السجل الشامل
    const _v89OrigCompactRows = compactTableActionRowsV70;
    compactTableActionRowsV70 = function() {
        ["masterTableBody", "dashboardQuickTable"].forEach(tbId => {
            const tbody = document.getElementById(tbId);
            if (!tbody) return;
            tbody.querySelectorAll("tr").forEach(tr => {
                const idTd = tr.children[1];
                const lastTd = tr.lastElementChild;
                if (!idTd || !lastTd) return;
                const empId = idTd.innerText.trim();
                const wrap = lastTd.querySelector("div") || lastTd;
                if (!wrap.querySelector(".v89-row-custody-btn")) {
                    wrap.insertAdjacentHTML("beforeend", `<button type="button" onclick="openCustodyDrawerV89('${empId.replace(/'/g, "\\'")}')" class="v89-row-custody-btn v70-tucked-btn">📦 العُهد المستلمة</button>`);
                }
            });
        });
        return _v89OrigCompactRows.apply(this, arguments);
    };

    // حقن زر «📦 العُهد» في بطاقة الموظف البصرية 360°
    const _v89OrigSmartSearch = window.runSmartSearch;
    window.runSmartSearch = function() {
        const res = _v89OrigSmartSearch.apply(this, arguments);
        if (!currentSearchedEmpId) return res;
        const emp = (curComp()?.employees || []).find(e => String(e.id) === String(currentSearchedEmpId));
        const strip = document.getElementById("v71P360QuickStrip");
        if (emp && strip && !document.getElementById("v89P360CustodyBtn")) {
            const heldCnt = window.getEmpActiveCustodyItemsV89(emp).length;
            const leftGrp = strip.firstElementChild;
            if (leftGrp) {
                leftGrp.insertAdjacentHTML("beforeend", `
                    <button type="button" id="v89P360CustodyBtn" onclick="openCustodyDrawerV89('${String(emp.id).replace(/'/g, "\\'")}')" class="btn-lux btn-basma-advance !py-1 !px-3.5 !text-[11px]">
                        <span>📦 العُهد (${heldCnt})</span>
                    </button>
                `);
            }
        }
        return res;
    };

    const _v89OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV89CustodySchema();
        const res = _v89OrigRenderAll.apply(this, arguments);
        syncAuthBodyClassV89();
        injectCustodyUiHooksV89();
        return res;
    };

    syncAuthBodyClassV89();
