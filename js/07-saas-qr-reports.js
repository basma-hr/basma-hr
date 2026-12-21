// ==================== 07. إدارة المنشآت SaaS v76، بطاقة وماسح QR v77، مركز التقارير v78–v83، الاستثناء المتعدد، والإيقاف/العودة ====================
// ==================== 76. حزمة الترقية v76: مركز إدارة المنشآت والاشتراكات الاحترافي (SaaS) + ربط إيميل المالك + إصلاح جذري لحذف المنشأة ====================

    const V76_PLANS = {
        trial:   { label: "تجريبي مجاني (10 موظفين • 15 يوم)", pill: "v76-pill-amber", defaultMax: 10, defaultDays: 15 },
        starter: { label: "أساسي (Starter)",  pill: "v76-pill-blue",  defaultMax: 50,  defaultDays: 365 },
        pro:     { label: "احترافي (Pro)",    pill: "v76-pill-green", defaultMax: 150, defaultDays: 365 },
        vip:     { label: "مؤسسي (VIP)",      pill: "v76-pill-vip",   defaultMax: 0,   defaultDays: 365 }
    };

    const V76_DEPT_TEMPLATES = {
        restaurant: "المطبخ، الصالة، البار، الأراكيل، التنظيف، المحاسبة",
        factory:    "الإنتاج، المستودعات، الجودة، الصيانة، المبيعات، الإدارة والمحاسبة",
        company:    "الإدارة العامة، الموارد البشرية، المحاسبة والمالية، المبيعات والتسويق، خدمة العملاء",
        medical:    "الاستقبال، الأطباء، التمريض، المخبر والأشعة، التعقيم، الإدارة والمحاسبة"
    };

    let v76CachedAccessMap = { active: [], pending: [] }; // من basma_list_all_access

    window.isPlatformOwnerV76 = function() {
        if (IS_VIP_HR_DEMO) return true;
        if (sessionRole !== "hr") return false;
        if (basmaServerRoleV75 && basmaServerRoleV75.company_id && String(basmaServerRoleV75.company_id).trim() !== "") {
            return false;
        }
        return true;
    };

    function ensureV76CompanySchemas() {
        if (!appData.deletedCompanyIds || typeof appData.deletedCompanyIds !== "object") {
            appData.deletedCompanyIds = {};
        }
        Object.values(appData.companies || {}).forEach(c => {
            if (!c.status) c.status = "active";
            if (!c.planType || !V76_PLANS[c.planType]) c.planType = "vip";
            if (c.maxEmployees === undefined || c.maxEmployees === null) c.maxEmployees = 0;
            if (c.ownerEmail === undefined) c.ownerEmail = "";
            if (c.ownerName === undefined) c.ownerName = "";
            if (c.ownerPhone === undefined) c.ownerPhone = "";
            if (c.subscriptionEnd === undefined) c.subscriptionEnd = "";
            if (c.saasNotes === undefined) c.saasNotes = "";
            if (!c.createdAt) c.createdAt = getBasmaLocalDateIso();
        });
    }
    ensureV76CompanySchemas();

    // ضمان حفظ deletedCompanyIds داخل الحزمة المرسلة لـ Supabase حتى لا ترجع المنشآت المحذوفة أبداً
    const _v76OrigBuildPayload = buildBasmaStatePayload;
    buildBasmaStatePayload = function() {
        const p = _v76OrigBuildPayload.apply(this, arguments);
        if (appData.deletedCompanyIds && typeof appData.deletedCompanyIds === "object") {
            p.deletedCompanyIds = appData.deletedCompanyIds;
        }
        return p;
    };

    function addDaysIsoV76(days) {
        const d = new Date();
        d.setDate(d.getDate() + Number(days || 0));
        return getBasmaLocalDateIso(d);
    }

    function calcDaysLeftV76(dateStr) {
        if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const end = new Date(dateStr + "T00:00:00");
        return Math.round((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    }

    // ==================== (1) جلب قائمة الحسابات المرتبطة والمعلّقة من السيرفر ====================
    window.fetchServerAccessListV76 = async function() {
        if (IS_VIP_HR_DEMO || !basmaServerRpcActiveV75) return v76CachedAccessMap;
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_list_all_access`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID })
            });
            if (res.ok) {
                const json = await res.json();
                v76CachedAccessMap = {
                    active: Array.isArray(json?.active) ? json.active : [],
                    pending: Array.isArray(json?.pending) ? json.pending : []
                };
                return v76CachedAccessMap;
            }
            // fallback لدالة v75 القديمة إن لم يُشغّل SQL v76 بعد
            const res2 = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_list_users`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID })
            });
            if (res2.ok) {
                const arr = await res2.json();
                v76CachedAccessMap = { active: Array.isArray(arr) ? arr : [], pending: [] };
            }
        } catch (e) {}
        return v76CachedAccessMap;
    };

    // ربط بريد إلكتروني بمنشأة محددة على السيرفر + إنشاء اختياري في Supabase Auth بدون المساس بجلسة المدير!
    async function bindOwnerEmailToFacilityV76({ compId, email, displayName, initPassword = "" }) {
        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!cleanEmail) return { ok: true, status: "none", msg: "بدون بريد إلكتروني" };

        let authCreatedNote = "";
        // إذا أدخل المدير كلمة مرور أولية، نحاول إنشاء الحساب في Supabase Auth (بطلب مستقل لا يمس جلسة المدير!)
        if (initPassword && initPassword.length >= 6 && !IS_VIP_HR_DEMO) {
            try {
                const suRes = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: cleanEmail,
                        password: initPassword,
                        data: { display_name: displayName || "", company_id: compId }
                    })
                });
                if (suRes.ok) {
                    authCreatedNote = " + تم إرسال/إنشاء حساب الدخول في Supabase Auth";
                }
            } catch (e) {}
        }

        if (IS_VIP_HR_DEMO) return { ok: true, status: "active", msg: "وضع المعاينة" };

        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_assign_user_role`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({
                    p_email: cleanEmail,
                    p_role: "hr",
                    p_state_id: SUPABASE_STATE_ID,
                    p_company_id: compId,
                    p_dept_name: null,
                    p_display_name: displayName || null
                })
            });
            const json = await res.json().catch(() => ({}));
            if (res.ok && json.ok) {
                if (json.status === "pending") {
                    return {
                        ok: true,
                        status: "pending",
                        msg: `⏳ تم حفظ الربط المسبق للإيميل (${cleanEmail}) — سيُفعّل تلقائياً فور إنشاء الحساب في Supabase Auth${authCreatedNote}`
                    };
                }
                return {
                    ok: true,
                    status: "active",
                    msg: `✅ تم ربط الحساب (${cleanEmail}) بالمنشأة وتفعيله فوراً على السيرفر${authCreatedNote}`
                };
            }
            return {
                ok: false,
                status: "error",
                msg: json.message || "تعذر ربط الحساب — تأكد من تشغيل ملف basma_security_setup_v76.sql"
            };
        } catch (e) {
            return { ok: false, status: "error", msg: "تعذر الاتصال بالسيرفر لربط الإيميل" };
        }
    }

    // ==================== (2) نافذة إنشاء وتعديل المنشأة الاحترافية (تربط المنشأة بإيميل صاحبها) ====================
    window.applyV76PlanPreset = function(planKey) {
        const p = V76_PLANS[planKey];
        if (!p) return;
        const maxInp = document.getElementById("v76_f_maxEmps");
        const endInp = document.getElementById("v76_f_subEnd");
        if (maxInp) maxInp.value = String(p.defaultMax);
        if (endInp) endInp.value = addDaysIsoV76(p.defaultDays);
    };

    window.applyV76DeptTemplate = function(tplKey) {
        const inp = document.getElementById("v76_f_depts");
        if (inp && V76_DEPT_TEMPLATES[tplKey]) inp.value = V76_DEPT_TEMPLATES[tplKey];
    };

    window.openFacilityEditorModalV76 = function(editCompId = null) {
        if (!window.isPlatformOwnerV76()) {
            alert("⛔ إدارة وإنشاء المنشآت محصورة بمالك المنصة فقط.");
            return;
        }
        ensureV76CompanySchemas();
        document.getElementById("v76FacilityEditorModal")?.remove();

        const isEdit = Boolean(editCompId && appData.companies?.[editCompId]);
        const comp = isEdit ? appData.companies[editCompId] : null;
        const curDeptsStr = isEdit ? Object.keys(comp.departments || {}).join("، ") : V76_DEPT_TEMPLATES.restaurant;

        document.body.insertAdjacentHTML("beforeend", `
            <div id="v76FacilityEditorModal" class="fixed inset-0 z-[9996] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm">
                <div class="lux-card max-w-2xl w-full p-0 text-right max-h-[92vh] overflow-y-auto border-2 border-sky-500">
                    <div class="v76-saas-header flex items-center justify-between gap-3">
                        <div>
                            <h3 class="text-base md:text-lg font-black">${isEdit ? '✏️ تعديل إعدادات المنشأة والاشتراك' : '🏢 إنشاء منشأة جديدة وربط حساب صاحبها'}</h3>
                            <p class="text-[11.5px] opacity-85 mt-0.5">${isEdit ? 'تحديث بيانات العميل، ربط الإيميل، الباقة، وحد الموظفين' : 'كل منشأة معزولة 100% على مستوى السيرفر وتُربط مباشرة بإيميل صاحبها'}</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v76FacilityEditorModal')?.remove()" class="btn-lux btn-dark-lux !py-1 !px-3"><span>إغلاق ✕</span></button>
                    </div>

                    <div class="p-5 space-y-4 text-xs">
                        <input type="hidden" id="v76_f_editId" value="${isEdit ? window.escapeHtmlV75(editCompId) : ''}">

                        <!-- بيانات المنشأة والعميل -->
                        <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="font-black text-sky-700 text-xs">1. هوية المنشأة وحساب صاحبها (للعزل الكامل)</div>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div class="md:col-span-2">
                                    <label class="block font-extrabold mb-1">🏢 اسم المنشأة / الشركة *:</label>
                                    <input type="text" id="v76_f_name" value="${isEdit ? window.escapeHtmlV75(comp.name) : ''}" placeholder="مثال: مطعم الشام الحديث / شركة النور التجارية" class="w-full lux-input font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">👤 اسم صاحب المنشأة / المدير:</label>
                                    <input type="text" id="v76_f_ownerName" value="${isEdit ? window.escapeHtmlV75(comp.ownerName || '') : ''}" placeholder="الاسم الكامل للمدير المسؤول..." class="w-full lux-input font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">📱 رقم الهاتف / واتساب العميل:</label>
                                    <input type="text" id="v76_f_ownerPhone" value="${isEdit ? window.escapeHtmlV75(comp.ownerPhone || '') : ''}" placeholder="09XXXXXXXX" dir="ltr" class="w-full lux-input num-mono text-center font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1 text-emerald-700">📧 البريد الإلكتروني لصاحب المنشأة (للربط المعزول) *:</label>
                                    <input type="email" id="v76_f_ownerEmail" value="${isEdit ? window.escapeHtmlV75(comp.ownerEmail || '') : ''}" placeholder="owner@company.com" dir="ltr" class="w-full lux-input num-mono text-center font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1 text-sky-700">🔑 ${isEdit ? 'كلمة مرور المنشأة (تحديث الخزنة + Auth):' : 'كلمة مرور المنشأة (8+ أحرف):'}</label>
                                    <div class="flex items-center gap-1.5">
                                        <input type="text" id="v76_f_initPass" value="${isEdit ? window.escapeHtmlV75(window._v104FacVaultMap?.[editCompId]?.password || comp.facilityPass || '') : ''}" placeholder="${isEdit ? 'اكتب كلمة المرور الجديدة للتحديث...' : 'كلمة مرور الدخول (8+ أحرف)'}" dir="ltr" class="flex-1 lux-input num-mono text-center font-bold">
                                        <button type="button" onclick="const i=document.getElementById('v76_f_initPass'); i.type=(i.type==='password'?'text':'password');" class="v104-eye-btn" title="إظهار / إخفاء">👁️</button>
                                        <button type="button" onclick="document.getElementById('v76_f_initPass').value='Bs'+Math.floor(100000+Math.random()*900000)+'!'; document.getElementById('v76_f_initPass').type='text';" class="v104-eye-btn" title="توليد كلمة مرور قوية">🎲</button>
                                    </div>
                                </div>
                            </div>
                            <div class="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold">
                                🛡️ <b>عزل تلقائي ذكي:</b> فور الحفظ يرتبط هذا البريد بالمنشأة على سيرفر Supabase؛ عند تسجيل صاحب المنشأة دخوله بالمنصة أو <b>أداة النسخ الاحتياطي v5</b> لن يرى أو يزامن إلا بيانات وصور منشأته فقط!
                            </div>
                        </div>

                        <!-- الباقة والاشتراك -->
                        <div class="p-3.5 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="font-black text-amber-700 text-xs">2. الباقة والاشتراك وحدود المنشأة</div>
                            <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                                <div>
                                    <label class="block font-extrabold mb-1">💎 نوع الباقة:</label>
                                    <select id="v76_f_plan" onchange="applyV76PlanPreset(this.value)" class="w-full lux-input font-bold">
                                        <option value="trial" ${(comp?.planType || 'trial') === 'trial' ? 'selected' : ''}>تجريبي (Trial)</option>
                                        <option value="starter" ${comp?.planType === 'starter' ? 'selected' : ''}>أساسي (Starter)</option>
                                        <option value="pro" ${comp?.planType === 'pro' ? 'selected' : ''}>احترافي (Pro)</option>
                                        <option value="vip" ${comp?.planType === 'vip' ? 'selected' : ''}>مؤسسي (VIP)</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">📌 حالة الاشتراك:</label>
                                    <select id="v76_f_status" class="w-full lux-input font-bold">
                                        <option value="active" ${(comp?.status || 'active') === 'active' ? 'selected' : ''}>🟢 نشطة ومفعّلة</option>
                                        <option value="suspended" ${comp?.status === 'suspended' ? 'selected' : ''}>🔴 موقوفة مؤقتاً</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">👥 حد الموظفين (0=مفتوح):</label>
                                    <input type="number" id="v76_f_maxEmps" min="0" value="${isEdit ? Number(comp.maxEmployees || 0) : 25}" class="w-full lux-input num-mono text-center font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">📅 انتهاء الاشتراك:</label>
                                    <input type="date" id="v76_f_subEnd" value="${isEdit ? window.escapeHtmlV75(comp.subscriptionEnd || '') : addDaysIsoV76(14)}" class="w-full lux-input num-mono text-center font-bold">
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <span class="text-[11px] font-bold opacity-75">تمديد سريع:</span>
                                <button type="button" onclick="document.getElementById('v76_f_subEnd').value='${addDaysIsoV76(14)}'" class="v76-template-chip">+14 يوم</button>
                                <button type="button" onclick="document.getElementById('v76_f_subEnd').value='${addDaysIsoV76(30)}'" class="v76-template-chip">+شهر</button>
                                <button type="button" onclick="document.getElementById('v76_f_subEnd').value='${addDaysIsoV76(180)}'" class="v76-template-chip">+6 أشهر</button>
                                <button type="button" onclick="document.getElementById('v76_f_subEnd').value='${addDaysIsoV76(365)}'" class="v76-template-chip">+سنة كاملة</button>
                                <button type="button" onclick="document.getElementById('v76_f_subEnd').value=''" class="v76-template-chip">♾️ مفتوح بدون انتهاء</button>
                            </div>
                        </div>

                        ${!isEdit ? `
                        <!-- الأقسام الرئيسية -->
                        <div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <span class="font-black text-sky-700 text-xs">3. الأقسام الرئيسية للمنشأة (قوالب جاهزة)</span>
                                <div class="flex flex-wrap gap-1.5">
                                    <button type="button" onclick="applyV76DeptTemplate('restaurant')" class="v76-template-chip">🍽️ مطعم وكافيه</button>
                                    <button type="button" onclick="applyV76DeptTemplate('factory')" class="v76-template-chip">🏭 مصنع ومعمل</button>
                                    <button type="button" onclick="applyV76DeptTemplate('company')" class="v76-template-chip">🏢 شركة تجارية</button>
                                    <button type="button" onclick="applyV76DeptTemplate('medical')" class="v76-template-chip">🏥 مركز طبي</button>
                                </div>
                            </div>
                            <input type="text" id="v76_f_depts" value="${window.escapeHtmlV75(curDeptsStr)}" class="w-full lux-input font-bold">
                        </div>
                        ` : ''}

                        <div>
                            <label class="block font-extrabold mb-1">📝 ملاحظات إدارية / تفاصيل الاتفاق (تظهر لمالك المنصة فقط):</label>
                            <input type="text" id="v76_f_notes" value="${isEdit ? window.escapeHtmlV75(comp.saasNotes || '') : ''}" placeholder="مثال: اشتراك سنوي مدفوع شام كاش / فترة تجريبية مجانية..." class="w-full lux-input">
                        </div>

                        <div class="flex flex-wrap items-center justify-end gap-2 pt-3 border-t" style="border-color:var(--border-col);">
                            <button type="button" onclick="document.getElementById('v76FacilityEditorModal')?.remove()" class="btn-lux btn-dark-lux"><span>إلغاء</span></button>
                            <button type="button" id="v76SaveFacBtn" onclick="saveFacilityFromEditorV76()" class="btn-lux btn-azure-primary !px-6">
                                <span>${isEdit ? '💾 حفظ التعديلات وتحديث الربط' : '🚀 إنشاء المنشأة وربط حساب المالك'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `);
        setTimeout(() => document.getElementById("v76_f_name")?.focus(), 40);
    };

    // توجيه زر «+ منشأة» القديم لفتح نافذة إنشاء المنشآت الاحترافية الجديدة
    window.openNewCompanyModal = function() {
        window.openFacilityEditorModalV76(null);
    };

    window.saveFacilityFromEditorV76 = async function() {
        if (!window.isPlatformOwnerV76()) return;
        const editId = (document.getElementById("v76_f_editId")?.value || "").trim();
        const name = window.sanitizeUserTextV75(document.getElementById("v76_f_name")?.value || "");
        const ownerName = window.sanitizeUserTextV75(document.getElementById("v76_f_ownerName")?.value || "");
        const ownerPhone = window.sanitizeUserTextV75(document.getElementById("v76_f_ownerPhone")?.value || "");
        const ownerEmail = (document.getElementById("v76_f_ownerEmail")?.value || "").trim().toLowerCase();
        const initPass = (document.getElementById("v76_f_initPass")?.value || "").trim();
        const planType = document.getElementById("v76_f_plan")?.value || "trial";
        const status = document.getElementById("v76_f_status")?.value || "active";
        const maxEmployees = Math.max(0, parseInt(document.getElementById("v76_f_maxEmps")?.value || "0", 10) || 0);
        const subscriptionEnd = (document.getElementById("v76_f_subEnd")?.value || "").trim();
        const saasNotes = window.sanitizeUserTextV75(document.getElementById("v76_f_notes")?.value || "");

        if (!name) { alert("⚠️ يرجى إدخال اسم المنشأة!"); return; }
        if (ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
            alert("⚠️ صيغة البريد الإلكتروني غير صحيحة!");
            return;
        }
        if (!editId && !ownerEmail) {
            if (!confirm("لم تدخل بريداً إلكترونياً لصاحب المنشأة. هل تريد إنشاءها بدون ربط إيميل حالياً (يمكنك ربطه لاحقاً)؟")) return;
        }
        if (initPass && initPass.length < 8) {
            alert("⚠️ إذا أدخلت كلمة مرور أولية، يجب أن تكون 8 أحرف على الأقل.");
            return;
        }

        const btn = document.getElementById("v76SaveFacBtn");
        if (btn) btn.disabled = true;

        try {
            let targetCompId = editId;
            if (editId && appData.companies?.[editId]) {
                const c = appData.companies[editId];
                c.name = name;
                c.ownerName = ownerName;
                c.ownerPhone = ownerPhone;
                c.ownerEmail = ownerEmail;
                c.planType = planType;
                c.status = status;
                c.maxEmployees = maxEmployees;
                c.subscriptionEnd = subscriptionEnd;
                c.saasNotes = saasNotes;
                if (typeof recordAuditLog === "function") {
                    recordAuditLog("إدارة المنشآت", "تعديل منشأة واشتراك", name, editId, `المالك: ${ownerEmail || '—'} | الباقة: ${planType} | الحالة: ${status}`);
                }
            } else {
                const deptsRaw = (document.getElementById("v76_f_depts")?.value || "").trim();
                const deptList = deptsRaw.split(/[،,|]/).map(s => window.sanitizeUserTextV75(s)).filter(Boolean);
                const deptObj = {};
                const deptPerms = {};
                (deptList.length ? deptList : ["الإدارة العامة", "المحاسبة", "التشغيل"]).forEach(d => {
                    deptObj[d] = [`موظف رئيسي - ${d}`, `مساعد - ${d}`];
                    deptPerms[d] = { ...defaultDeptPerms };
                });
                targetCompId = "comp_" + Date.now();
                appData.companies[targetCompId] = {
                    id: targetCompId,
                    name,
                    ownerName,
                    ownerPhone,
                    ownerEmail,
                    planType,
                    status,
                    maxEmployees,
                    subscriptionEnd,
                    saasNotes,
                    createdAt: getBasmaLocalDateIso(),
                    cloudUrl: "sync.php",
                    autoSync: true,
                    deptPermissions: deptPerms,
                    hrAlerts: [],
                    auditLogs: [],
                    monthlyArchives: [],
                    departments: deptObj,
                    employees: [] // تبدأ المنشأة نظيفة 100% لبيانات العميل فقط!
                };
                if (appData.deletedCompanyIds && appData.deletedCompanyIds[targetCompId]) {
                    delete appData.deletedCompanyIds[targetCompId];
                }
                if (typeof recordAuditLog === "function") {
                    recordAuditLog("إدارة المنشآت", "إنشاء منشأة جديدة", name, targetCompId, `المالك: ${ownerEmail || '—'} | الباقة: ${planType}`);
                }
            }

            // 1. حفظ القاعدة على السيرفر أولاً حتى تكون المنشأة موجودة قبل ربط الدور
            await persistData();

            // 2. ربط البريد الإلكتروني بالمنشأة وحفظ كلمة المرور في الخزنة + Supabase Auth
            let bindMsg = "";
            if (initPass && appData.companies[targetCompId]) {
                appData.companies[targetCompId].facilityPass = initPass;
            }
            if (ownerEmail) {
                const bindRes = await bindOwnerEmailToFacilityV76({
                    compId: targetCompId,
                    email: ownerEmail,
                    displayName: ownerName || name,
                    initPassword: editId ? "" : initPass
                });
                bindMsg = bindRes.msg;
            }
            if (initPass && typeof window.saveFacilityPasswordToVaultV104 === "function") {
                const vRes = await window.saveFacilityPasswordToVaultV104(targetCompId, ownerEmail, initPass, true);
                if (vRes?.note) bindMsg = (bindMsg ? bindMsg + "\n" : "") + "🔐 " + vRes.note;
            }

            document.getElementById("v76FacilityEditorModal")?.remove();
            if (document.getElementById("v76FacilitiesConsoleModal")) {
                await window.renderFacilitiesConsoleListV76();
            }
            if (document.getElementById("basmaMasterControlModal")) {
                window.openBasmaMasterControl(true);
            }
            showToast(editId ? `✅ تم تحديث منشأة (${name})` : `🏢 تم إنشاء منشأة (${name}) بنجاح!`);
            if (bindMsg) {
                setTimeout(() => showToast(bindMsg), 900);
            }
        } finally {
            if (btn) btn.disabled = false;
        }
    };

    // ==================== (3) الإصلاح الجذري لحذف المنشأة (نافذة تأكيد آمنة + إيقاف إحياء smartMerge + سحب صلاحياتها بالسيرفر) ====================
    window.deleteCompanyEntityV76 = function(compId) {
        if (!window.isPlatformOwnerV76()) {
            alert("⛔ حذف المنشآت محصور بمالك المنصة فقط.");
            return;
        }
        const compIds = Object.keys(appData.companies || {});
        if (compIds.length <= 1) {
            alert("⛔ لا يمكن حذف المنشأة الوحيدة المتبقية في المنصة! أنشئ منشأة أخرى أولاً.");
            return;
        }
        const target = appData.companies?.[compId];
        if (!target) {
            alert("⚠️ المنشأة غير موجودة.");
            return;
        }
        const empCnt = (target.employees || []).length;
        document.getElementById("v76DeleteCompanyConfirmModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v76DeleteCompanyConfirmModal" class="fixed inset-0 z-[9998] bg-slate-950/85 flex items-center justify-center p-4 backdrop-blur-sm">
                <div class="lux-card max-w-md w-full p-6 text-right space-y-4 border-2 border-rose-500">
                    <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                        <h3 class="text-base font-black text-rose-600">🗑️ تأكيد حذف منشأة نهائياً</h3>
                        <button type="button" onclick="document.getElementById('v76DeleteCompanyConfirmModal')?.remove()" class="btn-lux btn-dark-lux !py-1 !px-3"><span>✕</span></button>
                    </div>
                    <div class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs space-y-1.5">
                        <div>اسم المنشأة: <b class="text-rose-700">${window.escapeHtmlV75(target.name)}</b></div>
                        <div>إيميل المالك المرتبط: <b class="num-mono" dir="ltr">${window.escapeHtmlV75(target.ownerEmail || 'غير محدد')}</b></div>
                        <div>عدد الموظفين بداخلها: <b class="num-mono">${empCnt}</b> موظف</div>
                        <div class="text-[11px] font-extrabold text-rose-600 pt-1">⚠️ سيتم حذف المنشأة وسحب صلاحية الدخول عن صاحبها ورؤساء أقسامها فوراً من السيرفر!</div>
                    </div>
                    <div class="space-y-1.5 text-xs">
                        <label class="block font-extrabold">🔐 أدخل كلمة مرور حسابك (مالك المنصة) للتأكيد:</label>
                        <input type="password" id="v76DelCompPass" placeholder="كلمة مرور حسابك في Supabase..." class="w-full lux-input num-mono text-center font-bold"
                            onkeydown="if(event.key==='Enter') executeDeleteCompanyConfirmedV76('${window.escapeHtmlV75(compId)}')">
                        <p id="v76DelCompErr" class="text-rose-600 font-extrabold text-center hidden"></p>
                    </div>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="document.getElementById('v76DeleteCompanyConfirmModal')?.remove()" class="btn-lux btn-dark-lux"><span>إلغاء</span></button>
                        <button type="button" id="v76ConfirmDelBtn" onclick="executeDeleteCompanyConfirmedV76('${window.escapeHtmlV75(compId)}')" class="btn-lux btn-crimson-lux !px-5"><span>🗑️ تأكيد الحذف النهائي</span></button>
                    </div>
                </div>
            </div>
        `);
        setTimeout(() => document.getElementById("v76DelCompPass")?.focus(), 40);
    };

    window.executeDeleteCompanyConfirmedV76 = async function(compId) {
        const passInp = document.getElementById("v76DelCompPass");
        const errEl = document.getElementById("v76DelCompErr");
        const btn = document.getElementById("v76ConfirmDelBtn");
        const pass = passInp?.value || "";

        if (!pass) {
            if (errEl) { errEl.innerText = "⚠️ أدخل كلمة المرور أولاً"; errEl.classList.remove("hidden"); }
            return;
        }
        if (errEl) errEl.classList.add("hidden");
        if (btn) { btn.disabled = true; btn.innerHTML = "<span>⏳ جاري التحقق والحذف...</span>"; }

        try {
            const okPass = await window.verifyCurrentAuthPasswordV75(pass);
            if (!okPass) {
                if (errEl) { errEl.innerText = "❌ كلمة المرور غير صحيحة!"; errEl.classList.remove("hidden"); }
                if (passInp) { passInp.value = ""; passInp.focus(); }
                return;
            }

            const target = appData.companies?.[compId];
            if (!target) return;
            const deletedName = target.name;
            const empCnt = (target.employees || []).length;

            // 1. تسجيل الحذف الصريح لمنع smartMerge من إعادتها أبداً
            if (!appData.deletedCompanyIds || typeof appData.deletedCompanyIds !== "object") {
                appData.deletedCompanyIds = {};
            }
            appData.deletedCompanyIds[compId] = Date.now();
            delete appData.companies[compId];

            if (appData.activeCompanyId === compId) {
                const remaining = Object.keys(appData.companies);
                appData.activeCompanyId = remaining[0];
                activeMasterFilter = "الكل";
                currentSearchedEmpId = (curComp()?.employees || [])[0]?.id || null;
                if (typeof clearEmployeeForm === "function") clearEmployeeForm();
            }

            // 2. سحب صلاحيات كافة المستخدمين المرتبطين بهذه المنشأة من سيرفر Supabase
            if (!IS_VIP_HR_DEMO && basmaServerRpcActiveV75) {
                try {
                    await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_delete_company_access`, {
                        method: "POST",
                        headers: getSupabaseHeaders(),
                        body: JSON.stringify({ p_company_id: compId, p_state_id: SUPABASE_STATE_ID })
                    });
                } catch (e) {}
            }

            if (typeof recordAuditLog === "function") {
                recordAuditLog("إدارة المنشآت", "حذف منشأة نهائياً", deletedName, compId, `تم حذف المنشأة (${empCnt} موظف) وسحب صلاحياتها من السيرفر`);
            }

            // 3. حفظ فوري مع تجاوز الدمج الذكي لمرة واحدة لضمان مسح المنشأة نهائياً من Supabase!
            window._basmaBypassSmartMerge = true;
            try {
                appData.updatedAt = Date.now();
                renderAllViews();
                const saved = await window.pushToCloud(true, true);
                if (!saved && !IS_VIP_HR_DEMO) {
                    alert("⚠️ تم حذف المنشأة محلياً لكن تعذر المزامنة مع السيرفر؛ تحقق من الإنترنت ثم اضغط مزامنة.");
                }
            } finally {
                window._basmaBypassSmartMerge = false;
            }

            document.getElementById("v76DeleteCompanyConfirmModal")?.remove();
            if (document.getElementById("v76FacilitiesConsoleModal")) {
                await window.renderFacilitiesConsoleListV76();
            }
            if (document.getElementById("basmaMasterControlModal")) {
                window.openBasmaMasterControl(true);
            }
            showToast(`🗑️ تم حذف منشأة (${deletedName}) نهائياً وسحب صلاحياتها من السيرفر!`);
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = "<span>🗑️ تأكيد الحذف النهائي</span>"; }
        }
    };

    // ربط الدالة القديمة بالجديدة حتى يعمل أي زر حذف قديم أيضاً بلا أي مشاكل
    window.deleteCompanyEntityV73 = window.deleteCompanyEntityV76;

    // ==================== (4) تعليق/تفعيل منشأة + رسالة ترحيب واتساب للعميل ====================
    window.toggleFacilityStatusV76 = async function(compId) {
        if (!window.isPlatformOwnerV76()) return;
        const c = appData.companies?.[compId];
        if (!c) return;
        const nextStatus = (c.status === "suspended") ? "active" : "suspended";
        const verb = nextStatus === "suspended" ? "تعليق" : "تفعيل";
        if (!confirm(`هل تريد ${verb} اشتراك منشأة «${c.name}»؟`)) return;
        c.status = nextStatus;
        if (typeof recordAuditLog === "function") {
            recordAuditLog("إدارة المنشآت", `${verb} اشتراك منشأة`, c.name, compId, `الحالة الجديدة: ${nextStatus}`);
        }
        await persistData();
        if (document.getElementById("v76FacilitiesConsoleModal")) await window.renderFacilitiesConsoleListV76();
        showToast(nextStatus === "suspended" ? `⏸️ تم تعليق منشأة (${c.name}) على السيرفر` : `▶️ تم تفعيل منشأة (${c.name}) بنجاح`);
    };

    window.sendFacilityWelcomeWhatsAppV76 = function(compId) {
        const c = appData.companies?.[compId];
        if (!c) return;
        const baseUrl = window.location.origin + window.location.pathname;
        const planLbl = V76_PLANS[c.planType]?.label || c.planType || "VIP";
        const subTxt = c.subscriptionEnd ? `صلاحية الاشتراك حتى: ${c.subscriptionEnd}` : "اشتراك مفتوح المدة";
        const maxTxt = Number(c.maxEmployees || 0) > 0 ? `${c.maxEmployees} موظف` : "غير محدود";
        const msg =
            `مرحباً ${c.ownerName || 'بك'}،\n` +
            `تم تفعيل حساب منشأتكم بنجاح على *منصة بصمة لإدارة الموارد البشرية والرواتب* ✅\n\n` +
            `🏢 *المنشأة:* ${c.name}\n` +
            `📧 *البريد الإلكتروني للدخول:* ${c.ownerEmail || 'سيتم تزويدكم به'}\n` +
            `💎 *الباقة:* ${planLbl} (حد الموظفين: ${maxTxt})\n` +
            `📅 *${subTxt}*\n` +
            `🌐 *رابط المنصة المباشر:* ${baseUrl}\n\n` +
            `🔒 بيانات منشأتكم وصور الوثائق معزولة ومحمية بالكامل على السيرفر، ويمكنكم أيضاً استخدام أداة النسخ الاحتياطي والمزامنة مع Excel بنفس بريدكم الإلكتروني.\n` +
            `للدعم الفني: support@basma-hr.com | الاستفسارات: info@basma-hr.com | الإدارة: alaa@basma-hr.com | هاتف: 0997811005`;

        if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
        const phone = typeof formatSyrianWhatsAppNumber === "function" ? formatSyrianWhatsAppNumber(c.ownerPhone || "") : "";
        if (phone) {
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
            showToast("💬 تم فتح واتساب العميل ونسخ رسالة الترحيب");
        } else {
            showToast("📋 تم نسخ رسالة الترحيب وبيانات الدخول — الصقها في واتساب العميل");
        }
    };

    // ==================== (5) مركز إدارة المنشآت والاشتراكات الاحترافي (Commercial SaaS Console) ====================
    window.renderFacilitiesConsoleListV76 = async function() {
        ensureV76CompanySchemas();
        await window.fetchServerAccessListV76();

        const comps = Object.values(appData.companies || {});
        const q = (document.getElementById("v76FacSearch")?.value || "").trim().toLowerCase();
        const stFilter = document.getElementById("v76FacStatusFilter")?.value || "all";

        // تحديث إحصائيات KPIs العليا
        let activeCnt = 0, suspendedCnt = 0, expiredCnt = 0, totalEmpsAll = 0;
        comps.forEach(c => {
            totalEmpsAll += (c.employees || []).length;
            const daysLeft = calcDaysLeftV76(c.subscriptionEnd);
            if (c.status === "suspended") suspendedCnt++;
            else if (daysLeft !== null && daysLeft < 0) expiredCnt++;
            else activeCnt++;
        });
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
        setTxt("v76_kpi_total", comps.length);
        setTxt("v76_kpi_active", activeCnt);
        setTxt("v76_kpi_issues", suspendedCnt + expiredCnt);
        setTxt("v76_kpi_emps", totalEmpsAll);

        const filtered = comps.filter(c => {
            const daysLeft = calcDaysLeftV76(c.subscriptionEnd);
            const isExp = daysLeft !== null && daysLeft < 0;
            if (stFilter === "active" && (c.status === "suspended" || isExp)) return false;
            if (stFilter === "trial" && c.planType !== "trial") return false;
            if (stFilter === "suspended" && c.status !== "suspended") return false;
            if (stFilter === "expired" && !isExp) return false;
            if (q) {
                const blob = `${c.name} ${c.ownerEmail} ${c.ownerName} ${c.ownerPhone} ${c.id} ${c.saasNotes}`.toLowerCase();
                if (!blob.includes(q)) return false;
            }
            return true;
        });

        const host = document.getElementById("v76FacCardsGrid");
        if (!host) return;
        if (!filtered.length) {
            host.innerHTML = `<div class="p-8 text-center text-xs font-bold opacity-70">لا توجد منشآت مطابقة لخيارات البحث الحالية.</div>`;
            return;
        }

        const totalCompsCount = comps.length;
        host.innerHTML = filtered.map(c => {
            const isCur = c.id === appData.activeCompanyId;
            const empCnt = (c.employees || []).length;
            const maxEmps = Number(c.maxEmployees || 0);
            const pct = maxEmps > 0 ? Math.min(100, Math.round((empCnt / maxEmps) * 100)) : 0;
            const daysLeft = calcDaysLeftV76(c.subscriptionEnd);
            const isExp = daysLeft !== null && daysLeft < 0;
            const isSusp = c.status === "suspended";
            const planInfo = V76_PLANS[c.planType] || V76_PLANS.vip;

            // فحص حالة الربط الفعلية على سيرفر Supabase
            const emailLow = String(c.ownerEmail || "").trim().toLowerCase();
            const activeLinked = (v76CachedAccessMap.active || []).filter(u => u.company_id === c.id);
            const pendingLinked = (v76CachedAccessMap.pending || []).filter(u => u.company_id === c.id);
            const ownerIsActive = emailLow && activeLinked.some(u => String(u.email || "").toLowerCase() === emailLow);
            const ownerIsPending = emailLow && pendingLinked.some(u => String(u.email || "").toLowerCase() === emailLow);

            let authStatusPill = `<span class="v76-pill v76-pill-amber">⚠️ بدون إيميل مالك</span>`;
            if (ownerIsActive) authStatusPill = `<span class="v76-pill v76-pill-green">✅ مربوط ومفعّل بالسيرفر</span>`;
            else if (ownerIsPending) authStatusPill = `<span class="v76-pill v76-pill-blue">⏳ ربط مسبق (بانتظار إنشاء الحساب)</span>`;
            else if (emailLow) authStatusPill = `<span class="v76-pill v76-pill-amber">🔄 اضغط تعديل لتأكيد الربط</span>`;

            let statusPill = `<span class="v76-pill v76-pill-green">🟢 نشطة</span>`;
            if (isSusp) statusPill = `<span class="v76-pill v76-pill-red">🔴 موقوفة</span>`;
            else if (isExp) statusPill = `<span class="v76-pill v76-pill-red">⌛ منتهي الاشتراك</span>`;
            else if (daysLeft !== null && daysLeft <= 7) statusPill = `<span class="v76-pill v76-pill-amber">⚠️ ينتهي خلال ${daysLeft} يوم</span>`;

            const delDisabled = totalCompsCount <= 1 ? 'disabled style="opacity:0.45;cursor:not-allowed;" title="لا يمكن حذف المنشأة الوحيدة"' : '';

            return `
                <div class="v76-fac-card ${isCur ? 'is-active-fac' : ''} ${isSusp ? 'is-suspended-fac' : ''} space-y-3 text-xs">
                    <div class="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b" style="border-color:var(--border-col);">
                        <div>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <h4 class="text-sm font-black">${window.escapeHtmlV75(c.name)}</h4>
                                ${isCur ? `<span class="v76-pill v76-pill-vip">★ مفتوحة الآن</span>` : ''}
                                ${statusPill}
                                <span class="v76-pill ${planInfo.pill}">${planInfo.label}</span>
                            </div>
                            <div class="text-[11px] opacity-75 mt-1 flex flex-wrap items-center gap-2">
                                <span>المعرّف: <b class="num-mono">${window.escapeHtmlV75(c.id)}</b></span>
                                <span>•</span>
                                <span>الأقسام: <b class="num-mono">${Object.keys(c.departments || {}).length}</b></span>
                                <span>•</span>
                                <span>حسابات الدخول المرتبطة: <b class="num-mono">${activeLinked.length}</b> مفعّل / <b class="num-mono">${pendingLinked.length}</b> معلّق</span>
                            </div>
                        </div>
                        <div class="text-left">
                            ${authStatusPill}
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="block text-[10.5px] opacity-75">👤 صاحب المنشأة والإيميل المعزول:</span>
                            <div class="font-black mt-0.5">${window.escapeHtmlV75(c.ownerName || '—')}</div>
                            <div class="num-mono text-[11px] text-sky-700 font-bold" dir="ltr">${window.escapeHtmlV75(c.ownerEmail || 'غير مرتبط بعد')}</div>
                            ${c.ownerPhone ? `<div class="num-mono text-[10.5px] opacity-80" dir="ltr">📱 ${window.escapeHtmlV75(c.ownerPhone)}</div>` : ''}
                            <div class="mt-1.5 pt-1.5 border-t flex items-center gap-1" style="border-color:var(--border-col);">
                                <span class="text-[10px] font-extrabold opacity-75">🔑</span>
                                <input type="password" id="v76_card_pass_${c.id}" readonly value="${window.escapeHtmlV75(window._v104FacVaultMap?.[c.id]?.password || c.facilityPass || '')}" placeholder="غير محفوظة بعد" dir="ltr" class="flex-1 bg-transparent border-0 text-[11px] num-mono font-bold outline-none" style="min-width:0;">
                                <button type="button" onclick="const el=document.getElementById('v76_card_pass_${c.id}'); if(el) el.type=(el.type==='password'?'text':'password');" class="v104-eye-btn !w-6 !h-6 !text-[11px]" title="إظهار / إخفاء كلمة المرور">👁️</button>
                            </div>
                        </div>

                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="flex items-center justify-between">
                                <span class="text-[10.5px] opacity-75">👥 استهلاك الموظفين:</span>
                                <b class="num-mono font-black">${empCnt} ${maxEmps > 0 ? '/ ' + maxEmps : '(مفتوح)'}</b>
                            </div>
                            ${maxEmps > 0 ? `
                                <div class="v76-progress-track mt-2">
                                    <div class="v76-progress-fill" style="width:${pct}%;${pct >= 90 ? 'background:#e11d48;' : ''}"></div>
                                </div>
                                <span class="block text-[10px] opacity-75 mt-1">نسبة الاستهلاك: ${pct}%</span>
                            ` : `<span class="block text-[10.5px] text-emerald-700 font-bold mt-1.5">♾️ عدد موظفين غير محدود</span>`}
                        </div>

                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="block text-[10.5px] opacity-75">📅 صلاحية الاشتراك:</span>
                            <div class="font-black num-mono mt-0.5">${c.subscriptionEnd ? window.escapeHtmlV75(c.subscriptionEnd) : '♾️ مفتوح بدون انتهاء'}</div>
                            <div class="text-[10.5px] font-bold mt-0.5 ${isExp ? 'text-rose-600' : 'text-emerald-700'}">
                                ${daysLeft === null ? 'مفعّل بشكل دائم' : (isExp ? `منتهي منذ ${Math.abs(daysLeft)} يوم` : `متبقي ${daysLeft} يوم`)}
                            </div>
                        </div>
                    </div>

                    ${c.saasNotes ? `<div class="text-[11px] font-bold opacity-80 px-1">📝 ${window.escapeHtmlV75(c.saasNotes)}</div>` : ''}

                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <button type="button" onclick="switchCompany('${escAttrJs(c.id)}'); document.getElementById('v76FacilitiesConsoleModal')?.remove();" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>👁️ فتح المنشأة</span></button>
                            <button type="button" onclick="openFacilityEditorModalV76('${escAttrJs(c.id)}')" class="btn-lux btn-ocean-royal !py-1 !px-3.5 !text-[11px]"><span>✏️ تعديل / ربط إيميل</span></button>
                            <button type="button" onclick="toggleFacilityStatusV76('${escAttrJs(c.id)}')" class="btn-lux ${isSusp ? 'btn-emerald-wa' : 'btn-basma-advance'} !py-1 !px-3.5 !text-[11px]"><span>${isSusp ? '▶️ تفعيل الاشتراك' : '⏸️ تعليق مؤقت'}</span></button>
                            <button type="button" onclick="sendFacilityWelcomeWhatsAppV76('${escAttrJs(c.id)}')" class="btn-lux btn-emerald-wa !py-1 !px-3.5 !text-[11px]"><span>💬 ترحيب واتساب</span></button>
                        </div>
                        <button type="button" ${delDisabled} onclick="deleteCompanyEntityV76('${escAttrJs(c.id)}')" class="btn-lux btn-crimson-lux !py-1 !px-3.5 !text-[11px]"><span>🗑️ حذف المنشأة</span></button>
                    </div>
                </div>
            `;
        }).join("");
    };

    window.openBasmaFacilitiesConsoleV76 = async function() {
        if (!window.isPlatformOwnerV76()) {
            alert("⛔ مركز إدارة المنشآت والاشتراكات محصور بمالك المنصة فقط.");
            return;
        }
        document.getElementById("v76FacilitiesConsoleModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v76FacilitiesConsoleModal" class="fixed inset-0 z-[9993] bg-slate-950/80 flex items-center justify-center p-3 md:p-4 backdrop-blur-sm">
                <div class="lux-card v76-saas-modal-shell text-right">
                    <div class="v76-saas-header flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <div class="basma-oval-emblem sm-emblem">${BASMA_OVAL_FP_SVG}</div>
                            <div>
                                <h3 class="text-base md:text-lg font-black">🏢 مركز إدارة المنشآت والاشتراكات الاحترافي (Basma SaaS Console)</h3>
                                <p class="text-[11.5px] opacity-85 mt-0.5">إنشاء منشآت العملاء، ربط إيميل المالك بعزل تام، التحكم بالاشتراكات وحدود الموظفين، والحذف الآمن</p>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="openFacilityEditorModalV76(null)" class="btn-lux btn-basma-advance !py-1.5 !px-4 !text-xs"><span>🏢 + إنشاء منشأة جديدة</span></button>
                            <button type="button" onclick="document.getElementById('v76FacilitiesConsoleModal')?.remove()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>إغلاق ✕</span></button>
                        </div>
                    </div>

                    <div class="p-5 space-y-4">
                        <div class="v76-kpi-grid">
                            <div class="v76-kpi-card" style="--kpi-bar:#0284c7;">
                                <span class="text-[11px] font-bold opacity-75 block">إجمالي المنشآت</span>
                                <b id="v76_kpi_total" class="text-2xl num-mono font-black text-sky-700">0</b>
                            </div>
                            <div class="v76-kpi-card" style="--kpi-bar:#10b981;">
                                <span class="text-[11px] font-bold opacity-75 block">منشآت نشطة</span>
                                <b id="v76_kpi_active" class="text-2xl num-mono font-black text-emerald-700">0</b>
                            </div>
                            <div class="v76-kpi-card" style="--kpi-bar:#e11d48;">
                                <span class="text-[11px] font-bold opacity-75 block">موقوفة / منتهية</span>
                                <b id="v76_kpi_issues" class="text-2xl num-mono font-black text-rose-600">0</b>
                            </div>
                            <div class="v76-kpi-card" style="--kpi-bar:#d97706;">
                                <span class="text-[11px] font-bold opacity-75 block">إجمالي الموظفين بالمنصة</span>
                                <b id="v76_kpi_emps" class="text-2xl num-mono font-black text-amber-700">0</b>
                            </div>
                        </div>

                        <div class="flex flex-wrap items-center gap-2.5 text-xs">
                            <input type="text" id="v76FacSearch" oninput="renderFacilitiesConsoleListV76()" placeholder="🔍 ابحث باسم المنشأة أو إيميل المالك أو رقم الهاتف..." class="flex-1 min-w-[220px] lux-input">
                            <select id="v76FacStatusFilter" onchange="renderFacilitiesConsoleListV76()" class="lux-input font-bold">
                                <option value="all">كل الحالات</option>
                                <option value="active">🟢 النشطة فقط</option>
                                <option value="trial">🟡 التجريبية فقط</option>
                                <option value="suspended">🔴 الموقوفة فقط</option>
                                <option value="expired">⌛ المنتهية فقط</option>
                            </select>
                            <button type="button" onclick="renderFacilitiesConsoleListV76()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5"><span>🔄 تحديث</span></button>
                        </div>

                        <div id="v76FacCardsGrid" class="space-y-3"></div>
                    </div>
                </div>
            </div>
        `);
        await window.renderFacilitiesConsoleListV76();
    };

    // حقن زر «🏢 إدارة المنشآت» في الهيدر العلوي لمالك المنصة فقط
    function ensureFacilitiesConsoleHeaderBtnV76() {
        const hdr = document.getElementById("hrHeaderControls");
        if (!hdr) return;
        const isOwner = window.isPlatformOwnerV76();
        document.body.classList.toggle("basma-isolated-facility", sessionRole === "hr" && !isOwner);

        let btn = document.getElementById("btnOpenFacilitiesConsoleV76");
        if (!isOwner) {
            if (btn) btn.remove();
            return;
        }
        if (!btn) {
            const compBox = document.getElementById("companySwitcherBox") || document.getElementById("companySelector")?.closest("div");
            const btnHtml = `<button type="button" id="btnOpenFacilitiesConsoleV76" onclick="openBasmaFacilitiesConsoleV76()" class="btn-lux btn-basma-advance !py-1.5 !px-3.5" title="مركز إدارة المنشآت والاشتراكات وربط إيميلات العملاء"><span>🏢 إدارة المنشآت</span></button>`;
            if (compBox) compBox.insertAdjacentHTML("afterend", btnHtml);
            else hdr.insertAdjacentHTML("afterbegin", btnHtml);
        }
    }

    // ==================== (6) فرض الحد الأقصى للموظفين في الباقة (Client + Server) ====================
    const _v76OrigSaveNewEmp = window.saveNewEmployee;
    if (typeof _v76OrigSaveNewEmp === "function") {
        window.saveNewEmployee = async function() {
            const comp = curComp();
            const maxEmps = Number(comp?.maxEmployees || 0);
            const empId = (document.getElementById("f_id")?.value || "").trim();
            const isExisting = (comp?.employees || []).some(e => String(e.id).trim() === empId);
            if (!window.isPlatformOwnerV76() && maxEmps > 0 && !isExisting && (comp?.employees || []).length >= maxEmps) {
                alert(`⛔ وصلت منشأتك للحد الأقصى المسموح به في باقتك الحالية (${maxEmps} موظف).\nيرجى التواصل مع إدارة منصة بصمة (0997811005) لترقية الباقة.`);
                return;
            }
            return await _v76OrigSaveNewEmp.apply(this, arguments);
        };
    }

    // ==================== (7) ترقية قسم «2. إدارة المنشآت» ولوحة المستخدمين داخل الإعدادات ====================
    const _v76OrigOpenMaster = window.openBasmaMasterControl;
    if (typeof _v76OrigOpenMaster === "function") {
        window.openBasmaMasterControl = function() {
            const res = _v76OrigOpenMaster.apply(this, arguments);
            const modal = document.getElementById("basmaMasterControlModal");
            if (!modal) return res;

            const isOwner = window.isPlatformOwnerV76();

            // 1. ترقية قسم المنشآت داخل الإعدادات (إخفاؤه تماماً عن أصحاب المنشآت الفرعية، وترقيته للمالك)
            const facList = document.getElementById("mc_facilitiesList");
            if (facList) {
                const facSection = facList.closest(".p-4.rounded-xl");
                if (facSection) {
                    facSection.id = "v76MasterFacilitiesSection";
                    if (!isOwner) {
                        facSection.style.display = "none";
                    } else {
                        const comps = Object.values(appData.companies || {});
                        facList.innerHTML = `
                            <div class="p-3 rounded-xl border bg-sky-500/10 border-sky-400/40 flex flex-wrap items-center justify-between gap-2">
                                <span class="font-bold">إجمالي المنشآت المسجلة: <b class="num-mono">${comps.length}</b> منشأة — تحكم بالاشتراكات وربط الإيميلات والحذف الآمن من المركز الاحترافي</span>
                                <button type="button" onclick="closeBasmaMasterControl(); openBasmaFacilitiesConsoleV76();" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>🏢 فتح مركز إدارة المنشآت (SaaS)</span></button>
                            </div>
                        ` + comps.map(c => {
                            const delDis = comps.length <= 1 ? 'disabled style="opacity:0.45;cursor:not-allowed;"' : '';
                            return `
                                <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <div>
                                        <div class="font-black text-xs">${window.escapeHtmlV75(c.name)} <span class="opacity-65 num-mono">(${(c.employees || []).length} موظف)</span></div>
                                        <div class="text-[11px] opacity-80 num-mono" dir="ltr">📧 ${window.escapeHtmlV75(c.ownerEmail || 'بدون إيميل')} | ${c.status === 'suspended' ? '🔴 موقوفة' : '🟢 نشطة'}</div>
                                    </div>
                                    <div class="flex flex-wrap items-center gap-1.5">
                                        <button type="button" onclick="openFacilityEditorModalV76('${escAttrJs(c.id)}')" class="btn-lux btn-ocean-royal !py-1 !px-3 !text-[11px]"><span>✏️ تعديل وربط إيميل</span></button>
                                        <button type="button" onclick="switchCompany('${escAttrJs(c.id)}'); closeBasmaMasterControl();" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]"><span>فتح</span></button>
                                        <button type="button" ${delDis} onclick="deleteCompanyEntityV76('${escAttrJs(c.id)}')" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]"><span>🗑️ حذف المنشأة</span></button>
                                    </div>
                                </div>
                            `;
                        }).join("");
                    }
                }
            }

            // 2. إذا كان المستخدم صاحب منشأة فرعية (وليس مالك المنصة):
            //    نخفي عنه تعديل هوية المنصة العامة + نحصر إضافة المستخدمين في «رئيس قسم لمنشأته فقط»
            if (!isOwner) {
                const platNameInp = document.getElementById("mc_platformName");
                const brandSec = platNameInp?.closest(".p-4.rounded-xl");
                if (brandSec) brandSec.style.display = "none";

                const roleSel = document.getElementById("v75_u_role");
                if (roleSel) {
                    roleSel.innerHTML = `<option value="dept_head">👥 رئيس قسم في منشأتي</option>`;
                    roleSel.value = "dept_head";
                }
                const compSel = document.getElementById("v75_u_comp");
                if (compSel) {
                    compSel.innerHTML = `<option value="${curComp().id}">${window.escapeHtmlV75(curComp().name)}</option>`;
                    compSel.value = curComp().id;
                    if (typeof window.refreshV75RoleDeptPicker === "function") window.refreshV75RoleDeptPicker();
                }
            }

            // 3. تحديث قائمة المستخدمين لعرض المفعّلين + المعلّقين (pending)
            window.loadServerUsersPanelV76();
            return res;
        };
    }

    window.loadServerUsersPanelV76 = async function() {
        const host = document.getElementById("v75ServerUsersList");
        if (!host) return;
        if (!basmaServerRpcActiveV75) return;
        host.innerHTML = `<div class="text-xs opacity-70 py-2">جاري جلب الحسابات المرتبطة والمعلّقة من السيرفر...</div>`;
        const data = await window.fetchServerAccessListV76();
        const activeList = data.active || [];
        const pendingList = data.pending || [];

        if (!activeList.length && !pendingList.length) {
            host.innerHTML = `<div class="text-xs opacity-70">لا توجد حسابات مرتبطة بعد.</div>`;
            return;
        }

        const activeHtml = activeList.map(u => {
            const isSelf = u.user_id === basmaAuthSessionV75?.user?.id;
            const compName = u.company_id ? (appData.companies?.[u.company_id]?.name || u.company_id) : "كل المنشآت (مالك المنصة)";
            const roleBadge = u.role === "hr"
                ? `<span class="v75-role-chip v75-role-hr">🛡️ مدير HR</span>`
                : `<span class="v75-role-chip v75-role-dh">👥 رئيس قسم: ${window.escapeHtmlV75(u.dept_name || '')}</span>`;
            return `
                <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--card-bg);border-color:var(--border-col);">
                    <div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <b class="num-mono" dir="ltr">${window.escapeHtmlV75(u.email)}</b>
                            ${roleBadge}
                            <span class="v76-pill v76-pill-green">✅ مفعّل</span>
                            ${isSelf ? `<span class="v76-pill v76-pill-vip">حسابك</span>` : ''}
                        </div>
                        <div class="text-[11px] opacity-75 mt-0.5">${window.escapeHtmlV75(u.display_name || '')} • المنشأة: <b>${window.escapeHtmlV75(compName)}</b></div>
                    </div>
                    ${!isSelf ? `<button type="button" onclick="revokeServerUserRoleV75('${escAttrJs(u.user_id)}', '${window.escapeHtmlV75(u.email)}')" class="btn-lux btn-crimson-lux !py-0.5 !px-3 !text-[10.5px]"><span>سحب الصلاحية</span></button>` : ''}
                </div>
            `;
        }).join("");

        const pendingHtml = pendingList.map(p => {
            const compName = p.company_id ? (appData.companies?.[p.company_id]?.name || p.company_id) : "كل المنشآت";
            return `
                <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs" style="background:rgba(245,158,11,0.08);border-color:rgba(245,158,11,0.4);">
                    <div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <b class="num-mono" dir="ltr">${window.escapeHtmlV75(p.email)}</b>
                            <span class="v76-pill v76-pill-amber">⏳ ربط مسبق (بانتظار إنشاء الحساب في Auth)</span>
                        </div>
                        <div class="text-[11px] opacity-75 mt-0.5">${p.role === 'hr' ? 'مدير منشأة HR' : 'رئيس قسم: ' + window.escapeHtmlV75(p.dept_name || '')} • المنشأة: <b>${window.escapeHtmlV75(compName)}</b></div>
                    </div>
                    <button type="button" onclick="revokePendingRoleV76('${window.escapeHtmlV75(p.email)}')" class="btn-lux btn-crimson-lux !py-0.5 !px-3 !text-[10.5px]"><span>إلغاء الربط</span></button>
                </div>
            `;
        }).join("");

        host.innerHTML = activeHtml + pendingHtml;
    };

    window.loadServerUsersPanelV75 = window.loadServerUsersPanelV76;

    window.revokePendingRoleV76 = async function(email) {
        if (!confirm(`هل تريد إلغاء الربط المسبق للبريد (${email})؟`)) return;
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_revoke_pending_role`, {
            method: "POST",
            headers: getSupabaseHeaders(),
            body: JSON.stringify({ p_email: email, p_state_id: SUPABASE_STATE_ID })
        });
        if (res.ok) {
            showToast(`🗑️ تم إلغاء الربط المسبق لـ (${email})`);
            window.loadServerUsersPanelV76();
        }
    };

    // ربط الترقية v76 بدورة العرض
    const _v76OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV76CompanySchemas();
        const res = _v76OrigRenderAll.apply(this, arguments);
        if (isLoggedIn) ensureFacilitiesConsoleHeaderBtnV76();
        return res;
    };

    setTimeout(() => {
        ensureV76CompanySchemas();
        if (isLoggedIn) ensureFacilitiesConsoleHeaderBtnV76();
    }, 200);


    // ==================== 77. حزمة الترقية v77: نظام بطاقة دوام QR وماسح الكاميرا الفوري للمنشآت بدون جهاز بصمة ====================

    const V77_ATT_MODES = {
        biometric: { label: "👆 جهاز بصمة", pill: "v76-pill-blue",  desc: "يوجد جهاز بصمة (إخفاء بطاقة وماسح QR)" },
        qr_card:   { label: "📲 بطاقة دوام QR", pill: "v76-pill-green", desc: "بدون جهاز بصمة (تفعيل بطاقة دوام QR وماسح الكاميرا)" },
        both:      { label: "🔄 بصمة + QR بديل", pill: "v76-pill-amber", desc: "الاثنان معاً (QR مفعّل كحل بديل / طوارئ)" }
    };

    window.getFacilityAttendanceModeV77 = function(comp = null) {
        const c = comp || (typeof curComp === "function" ? curComp() : null);
        const m = String(c?.attendanceMode || "biometric").trim().toLowerCase();
        return V77_ATT_MODES[m] ? m : "biometric";
    };

    window.isQrAttendanceEnabledV77 = function(comp = null) {
        const m = window.getFacilityAttendanceModeV77(comp);
        return m === "qr_card" || m === "both";
    };

    function syncFacilityQrVisibilityBodyClassV77() {
        const enabled = window.isQrAttendanceEnabledV77();
        document.body.classList.toggle("basma-qr-att-enabled", enabled);
        injectQrScannerActionButtonsV77(enabled);
    }

    // توقيع أمني حتمي لربط بطاقة الـ QR بالمنشأة والموظف ومنع تزوير الرموز
    window.computeQrCardSigV77 = function(compId, empId) {
        const raw = `${String(compId || "").trim()}::${String(empId || "").trim()}::BASMA_HR_QR_2026`;
        let h1 = 0x811c9dc5;
        let h2 = 0x1b873593;
        for (let i = 0; i < raw.length; i++) {
            const ch = raw.charCodeAt(i);
            h1 ^= ch;
            h1 = Math.imul(h1, 0x01000193);
            h2 ^= (ch + i);
            h2 = Math.imul(h2, 0x85ebca6b);
        }
        return ((h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0")).slice(0, 10).toUpperCase();
    };

    window.buildEmployeeQrPayloadV77 = function(compId, empId) {
        const cid = String(compId || "").trim();
        const eid = String(empId || "").trim();
        const sig = window.computeQrCardSigV77(cid, eid);
        return `BSM77|${cid}|${eid}|${sig}`;
    };

    window.parseEmployeeQrPayloadV77 = function(rawText) {
        const txt = String(rawText || "").trim();
        if (!txt) return null;
        if (txt.startsWith("BSM77|")) {
            const parts = txt.split("|");
            if (parts.length !== 4) return { error: "رمز QR غير مكتمل أو تالف!" };
            const [, cid, eid, sig] = parts;
            const expected = window.computeQrCardSigV77(cid, eid);
            if (sig.toUpperCase() !== expected) {
                return { error: "⛔ رمز QR غير صالح أو لا يتطابق مع التوقيع الأمني للمنصة!" };
            }
            return { compId: cid, empId: eid };
        }
        // دعم باج الموظف الرقمي (v71) الصادر من نفس المنشأة أيضاً لمنع أي لبس بين البطاقتين
        if (txt.startsWith("BASMA HR |")) {
            const mId = txt.match(/ID:\s*#?([^\r\n]+)/i);
            const firstLine = txt.split(/\r?\n/)[0] || "";
            const badgeCompName = firstLine.replace(/^BASMA HR \|\s*/i, "").trim();
            const curCompObj = typeof curComp === "function" ? curComp() : null;
            if (mId && mId[1] && curCompObj) {
                if (badgeCompName && curCompObj.name && badgeCompName !== String(curCompObj.name).trim()) {
                    return { error: "⛔ هذه البطاقة تابعة لمنشأة أخرى (" + badgeCompName + ")!" };
                }
                return { compId: curCompObj.id, empId: mId[1].trim() };
            }
        }
        return { error: "⚠️ هذا الرمز ليس بطاقة دوام معتمدة من منصة بصمة!" };
    };

    // ==================== (1) التحكم بنوع جهاز البصمة عند إنشاء/تعديل المنشأة ومن مركز المنشآت ====================
    if (typeof window.openFacilityEditorModalV76 === "function") {
        const _v77OrigOpenFacEditor = window.openFacilityEditorModalV76;
        window.openFacilityEditorModalV76 = function(editCompId = null) {
            const res = _v77OrigOpenFacEditor.apply(this, arguments);
            const modal = document.getElementById("v76FacilityEditorModal");
            if (!modal || document.getElementById("v77_f_attModeWrap")) return res;

            const isEdit = Boolean(editCompId && appData.companies?.[editCompId]);
            const comp = isEdit ? appData.companies[editCompId] : null;
            // عند إنشاء منشأة جديدة نجعل الخيار الافتراضي واضحاً ليحدده المالك
            const curMode = isEdit ? window.getFacilityAttendanceModeV77(comp) : "biometric";

            const notesInp = document.getElementById("v76_f_notes");
            const notesDiv = notesInp?.closest("div");
            if (notesDiv) {
                notesDiv.insertAdjacentHTML("beforebegin", `
                    <div id="v77_f_attModeWrap" class="p-3.5 rounded-xl border-2 space-y-2.5" style="background:var(--card-elevated);border-color:rgba(13,148,136,0.45);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="font-black text-teal-800 text-xs">👆 / 📲 نظام تسجيل دوام الموظفين في هذه المنشأة *:</span>
                            <span class="text-[10.5px] font-bold opacity-75">يمكنك تغييره لاحقاً بنقرة واحدة كحل بديل</span>
                        </div>
                        <select id="v77_f_attMode" class="w-full lux-input font-black">
                            <option value="biometric" ${curMode === "biometric" ? "selected" : ""}>👆 يوجد جهاز بصمة (إخفاء بطاقة وماسح دوام QR)</option>
                            <option value="qr_card" ${curMode === "qr_card" ? "selected" : ""}>📲 لا يوجد جهاز بصمة (تفعيل بطاقة دوام QR ومسح الكاميرا)</option>
                            <option value="both" ${curMode === "both" ? "selected" : ""}>🔄 الاثنان معاً (تفعيل QR كحل بديل / طوارئ عند تعطل الجهاز)</option>
                        </select>
                        <div class="text-[11px] font-bold opacity-80 leading-relaxed">
                            • عند اختيار <b>«يوجد جهاز بصمة»</b> تختفي أزرار بطاقة دوام QR والكاميرا تماماً من واجهة المنشأة.<br>
                            • عند اختيار <b>«لا يوجد جهاز بصمة»</b> أو <b>«الاثنان معاً»</b> يتفعّل إصدار <b>بطاقة دوام QR</b> لكل موظف و<b>ماسح الكاميرا الفوري</b> لهاتف المدير.
                        </div>
                    </div>
                `);
            }
            return res;
        };
    }

    if (typeof window.saveFacilityFromEditorV76 === "function") {
        const _v77OrigSaveFacEditor = window.saveFacilityFromEditorV76;
        window.saveFacilityFromEditorV76 = async function() {
            const chosenMode = document.getElementById("v77_f_attMode")?.value || "biometric";
            const editId = (document.getElementById("v76_f_editId")?.value || "").trim();
            const beforeIds = new Set(Object.keys(appData.companies || {}));

            const res = await _v77OrigSaveFacEditor.apply(this, arguments);

            if (editId && appData.companies?.[editId]) {
                appData.companies[editId].attendanceMode = chosenMode;
                await persistData();
            } else {
                const newId = Object.keys(appData.companies || {}).find(id => !beforeIds.has(id));
                if (newId && appData.companies?.[newId]) {
                    appData.companies[newId].attendanceMode = chosenMode;
                    await persistData();
                }
            }
            syncFacilityQrVisibilityBodyClassV77();
            return res;
        };
    }

    // زر تبديل سريع بمركز إدارة المنشآت (SaaS Console) لتفعيل QR كحل بديل عند تعطل الجهاز أو العكس
    window.cycleFacilityAttendanceModeV77 = async function(compId) {
        if (typeof window.isPlatformOwnerV76 === "function" && !window.isPlatformOwnerV76()) return;
        const c = appData.companies?.[compId];
        if (!c) return;
        const cur = window.getFacilityAttendanceModeV77(c);
        const nextMap = { biometric: "both", both: "qr_card", qr_card: "biometric" };
        const nextMode = nextMap[cur] || "both";
        c.attendanceMode = nextMode;
        if (typeof recordAuditLog === "function") {
            recordAuditLog("إدارة المنشآت", "تغيير نظام البصمة/QR", c.name, compId, `الوضع الجديد: ${V77_ATT_MODES[nextMode].label}`);
        }
        await persistData();
        if (document.getElementById("v76FacilitiesConsoleModal") && typeof window.renderFacilitiesConsoleListV76 === "function") {
            await window.renderFacilitiesConsoleListV76();
        }
        syncFacilityQrVisibilityBodyClassV77();
        showToast(`✅ تم تحويل نظام الدوام في (${c.name}) إلى: ${V77_ATT_MODES[nextMode].label}`);
    };

    if (typeof window.renderFacilitiesConsoleListV76 === "function") {
        const _v77OrigRenderConsole = window.renderFacilitiesConsoleListV76;
        window.renderFacilitiesConsoleListV76 = async function() {
            const res = await _v77OrigRenderConsole.apply(this, arguments);
            const grid = document.getElementById("v76FacCardsGrid");
            if (!grid) return res;
            grid.querySelectorAll(".v76-fac-card").forEach(card => {
                if (card.querySelector(".v77-fac-att-pill")) return;
                const editBtn = card.querySelector('button[onclick*="openFacilityEditorModalV76"]');
                const m = editBtn?.getAttribute("onclick")?.match(/openFacilityEditorModalV76\('([^']+)'\)/);
                if (!m) return;
                const cid = m[1];
                const comp = appData.companies?.[cid];
                if (!comp) return;
                const mode = window.getFacilityAttendanceModeV77(comp);
                const info = V77_ATT_MODES[mode];

                const badgeRow = card.querySelector(".flex.flex-wrap.items-center.gap-1\\.5");
                if (badgeRow) {
                    badgeRow.insertAdjacentHTML("beforeend", `<span class="v77-fac-att-pill v76-pill ${info.pill}">${info.label}</span>`);
                }
                const actionsRow = editBtn.parentElement;
                if (actionsRow) {
                    const toggleLbl = mode === "biometric"
                        ? "📲 تفعيل QR كحل بديل"
                        : (mode === "both" ? "📲 حصر الدوام بـ QR" : "👆 تحويل لجهاز بصمة");
                    actionsRow.insertAdjacentHTML("beforeend", `
                        <button type="button" onclick="cycleFacilityAttendanceModeV77('${cid}')" class="btn-lux btn-v77-qr-card !py-1 !px-3.5 !text-[11px]" title="تبديل فوري بين جهاز البصمة وبطاقة دوام QR كحل بديل"><span>${toggleLbl}</span></button>
                    `);
                }
            });
            return res;
        };
    }

    // ==================== (2) حقن أزرار «📷 ماسح دوام QR» و «🪪 بطاقة دوام QR» في الواجهة عند التفعيل ====================
    function injectQrScannerActionButtonsV77(enabled) {
        // 1. زر شريط التنقل العلوي (يظهر للمدير ولرئيس القسم عندما تكون الميزة مفعّلة للمنشأة)
        const nav = document.querySelector("nav");
        if (nav) {
            let navBtn = document.getElementById("btnOpenQrScannerNavV77");
            if (!enabled) {
                if (navBtn) navBtn.remove();
            } else if (!navBtn) {
                const syncBtn = nav.querySelector('button[onclick*="pullFromCloud"]');
                const htmlBtn = `<button type="button" id="btnOpenQrScannerNavV77" onclick="openQrAttendanceScannerV77()" class="v77-qr-att-only btn-lux btn-v77-qr-scan !py-1.5 !px-3.5 !text-xs" title="فتح الكاميرا لمسح بطاقات دوام QR وتسجيل الدخول والانصراف تلقائياً"><span>📷 ماسح دوام QR</span></button>`;
                if (syncBtn) syncBtn.insertAdjacentHTML("beforebegin", htmlBtn);
                else nav.insertAdjacentHTML("beforeend", htmlBtn);
            }
        }

        // 2. زر في مسير الرواتب (#view-payroll)
        const payToolbar = document.querySelector("#view-payroll .flex.flex-wrap.items-center.gap-2");
        if (payToolbar) {
            let payBtn = document.getElementById("btnOpenQrScannerPayV77");
            if (!enabled) {
                if (payBtn) payBtn.remove();
            } else if (!payBtn) {
                payToolbar.insertAdjacentHTML("afterbegin", `
                    <button type="button" id="btnOpenQrScannerPayV77" onclick="openQrAttendanceScannerV77()" class="v77-qr-att-only btn-lux btn-v77-qr-scan !py-1.5 !px-3.5 !text-xs"><span>📷 ماسح دوام QR</span></button>
                `);
            }
        }

        // 3. زر بطاقة دوام QR داخل نموذج بيانات الموظف (#view-form)
        const formActions = document.querySelector('#view-form button[onclick="saveNewEmployee()"]')?.parentElement;
        if (formActions) {
            let fQrBtn = document.getElementById("btnFormEmpQrCardV77");
            if (!enabled) {
                if (fQrBtn) fQrBtn.remove();
            } else if (!fQrBtn) {
                formActions.insertAdjacentHTML("beforeend", `
                    <button type="button" id="btnFormEmpQrCardV77" onclick="openFormEmployeeQrCardV77()" class="v77-qr-att-only btn-lux btn-v77-qr-card !px-5 !py-3"><span>🪪 بطاقة دوام QR</span></button>
                `);
            }
        }
    }

    window.openFormEmployeeQrCardV77 = function() {
        const eid = (document.getElementById("f_id")?.value || "").trim();
        if (!eid) {
            alert("⚠️ يرجى اختيار موظف أو حفظ بياناته أولاً لإصدار بطاقة دوام QR الخاصة به.");
            return;
        }
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === eid);
        if (!emp) {
            alert("⚠️ احفظ بيانات الموظف أولاً ثم اضغط على «🪪 بطاقة دوام QR».");
            return;
        }
        window.openEmployeeQrAttendanceCardV77(emp.id);
    };

    // حقن زر «🪪 بطاقة دوام QR» داخل بطاقة الموظف الذكية 360° (#employeeProfileCard) عند الاستعلام
    if (typeof window.runSmartSearch === "function") {
        const _v77OrigRunSmartSearch = window.runSmartSearch;
        window.runSmartSearch = function() {
            const res = _v77OrigRunSmartSearch.apply(this, arguments);
            if (!window.isQrAttendanceEnabledV77() || !currentSearchedEmpId) return res;
            const card = document.getElementById("employeeProfileCard");
            if (!card || card.querySelector("#btnProfileQrAttCardV77")) return res;
            const editBtn = card.querySelector('button[onclick*="loadEmployeeToForm"]');
            if (editBtn) {
                editBtn.insertAdjacentHTML("beforebegin", `
                    <button type="button" id="btnProfileQrAttCardV77" onclick="openEmployeeQrAttendanceCardV77('${window.escapeHtmlV75(currentSearchedEmpId)}')"
                        class="v77-qr-att-only px-3.5 py-1.5 rounded-full text-xs font-black cursor-pointer"
                        style="background:linear-gradient(135deg,#0d9488,#0284c7);border:1px solid #99f6e4;color:#ffffff !important;">
                        🪪 بطاقة دوام QR
                    </button>
                `);
            }
            return res;
        };
    }

    // حقن زر «🪪 بطاقة دوام QR» في جدول عمال رئيس القسم + قائمة الإجراءات المنسدلة للجدول
    if (typeof window.renderDeptHeadRoster === "function") {
        const _v77OrigDhRoster = window.renderDeptHeadRoster;
        window.renderDeptHeadRoster = function() {
            const res = _v77OrigDhRoster.apply(this, arguments);
            if (!window.isQrAttendanceEnabledV77()) return res;
            const tbody = document.getElementById("deptHeadRosterBody");
            if (!tbody) return res;
            tbody.querySelectorAll("tr").forEach(tr => {
                if (tr.querySelector(".v77-dh-qr-btn")) return;
                const editBtn = tr.querySelector('button[onclick*="loadEmployeeToForm"]');
                const m = editBtn?.getAttribute("onclick")?.match(/loadEmployeeToForm\('([^']+)'\)/);
                if (m && editBtn.parentElement) {
                    editBtn.parentElement.insertAdjacentHTML("afterbegin", `
                        <button type="button" onclick="openEmployeeQrAttendanceCardV77('${m[1]}')" class="v77-qr-att-only v77-dh-qr-btn btn-lux btn-v77-qr-card !py-1 !px-2.5 !text-[11px]"><span>🪪 QR الدوام</span></button>
                    `);
                }
            });
            return res;
        };
    }

    // مراقبة القائمة المنسدلة لصفوف الجداول (v70RowActionPopover) لإضافة خيار «🪪 بطاقة دوام QR»
    (function hookRowPopoverForQrV77() {
        const obs = new MutationObserver(() => {
            if (!window.isQrAttendanceEnabledV77()) return;
            const pop = document.getElementById("v70RowActionPopover");
            if (!pop || !pop.classList.contains("open") || pop.querySelector(".v77-pop-qr-btn")) return;
            const anyItem = pop.querySelector("button[onclick]");
            const m = anyItem?.getAttribute("onclick")?.match(/\('([^']+)'\)/);
            if (m && m[1]) {
                const eid = m[1];
                pop.insertAdjacentHTML("afterbegin", `
                    <button type="button" class="v77-pop-item v77-pop-qr-btn" onclick="document.getElementById('v70RowActionPopover')?.classList.remove('open'); openEmployeeQrAttendanceCardV77('${eid}');">
                        <span>🪪 بطاقة دوام QR للموظف</span><span>📲</span>
                    </button>
                `);
            }
        });
        const startObs = () => {
            const pop = document.getElementById("v70RowActionPopover");
            if (pop) obs.observe(pop, { attributes: true, attributeFilter: ["class"] });
            else setTimeout(startObs, 500);
        };
        startObs();
    })();

    // ==================== (3) نافذة إصدار وحفظ وطباعة بطاقة دوام QR الفردية للموظف ====================
    window.openEmployeeQrAttendanceCardV77 = async function(empId) {
        if (!window.isQrAttendanceEnabledV77()) {
            alert("ℹ️ هذه المنشأة مضبوطة على «يوجد جهاز بصمة». لتفعيل بطاقة دوام QR كحل بديل يرجى التواصل مع إدارة المنصة.");
            return;
        }
        const comp = curComp();
        const emp = (comp.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;

        document.getElementById("v77EmpQrCardModal")?.remove();

        // جلب الصورة الشخصية بدقة عالية
        let photoSrc = (emp.personalImg && emp.personalImg !== "__IDB__") ? emp.personalImg : "";
        if ((!photoSrc || photoSrc === "__IDB__") && typeof getMediaFromDB === "function") {
            photoSrc = await getMediaFromDB(comp.id, emp.id, "personal");
        }
        const initials = String(emp.name || "م").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("");
        const qrPayload = window.buildEmployeeQrPayloadV77(comp.id, emp.id);

        document.body.insertAdjacentHTML("beforeend", `
            <div id="v77EmpQrCardModal" class="fixed inset-0 z-[9997] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm">
                <div class="lux-card max-w-md w-full p-5 text-right space-y-4 border-2 border-teal-500 max-h-[94vh] overflow-y-auto">
                    <div class="flex items-center justify-between pb-2.5 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="text-base font-black text-teal-800">🪪 بطاقة تسجيل الدوام اليومي (QR)</h3>
                            <p class="text-[11px] opacity-75">يمسحها المدير أو رئيس القسم بالكاميرا لتسجيل الدخول والانصراف تلقائياً</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v77EmpQrCardModal')?.remove()" class="btn-lux btn-dark-lux !py-1 !px-3"><span>✕</span></button>
                    </div>

                    <!-- البطاقة القابلة للتصوير والطباعة -->
                    <div id="v77PrintableEmpQrCard" class="v77-att-card-wrap">
                        <div class="v77-att-card-hdr">
                            <div class="text-[10px] font-extrabold tracking-wide opacity-85" style="color:#fde68a !important;">منصة بصمة HR — بطاقة دوام معتمدة</div>
                            <div class="text-sm font-black mt-0.5">${window.escapeHtmlV75(comp.name)}</div>
                        </div>

                        <div class="v77-att-card-avatar">
                            ${photoSrc
                                ? `<img src="${photoSrc}" alt="${window.escapeHtmlV75(emp.name)}">`
                                : `<div class="v77-att-card-initials">${window.escapeHtmlV75(initials)}</div>`}
                        </div>

                        <div class="px-4 pt-2 pb-4 space-y-2">
                            <div>
                                <span class="inline-block px-3 py-0.5 rounded-full text-[11px] font-black num-mono" style="background:#e0f2fe;color:#0369a1 !important;border:1px solid #7dd3fc;">ID #${window.escapeHtmlV75(emp.id)}</span>
                                <h4 class="text-lg font-black mt-1" style="color:#0f172a !important;">${window.escapeHtmlV75(emp.name)}</h4>
                                <p class="text-xs font-bold" style="color:#334155 !important;">${window.escapeHtmlV75(emp.mainDept)} — ${window.escapeHtmlV75(emp.subDept || "عام")}</p>
                            </div>

                            <div id="v77_qr_canvas_box" class="v77-qr-frame"></div>

                            <div class="text-[10.5px] font-extrabold px-2 py-1 rounded-lg" style="background:#f0fdf4;color:#065f46 !important;border:1px solid #bbf7d0;">
                                📷 وجّه كاميرا هاتف المدير إلى الرمز لتسجيل الحضور والانصراف
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2 text-xs no-print">
                        <button type="button" onclick="downloadEmployeeQrCardPngV77('${window.escapeHtmlV75(emp.id)}')" class="btn-lux btn-azure-primary !py-2.5"><span>📥 حفظ صورة PNG</span></button>
                        <button type="button" onclick="printSingleEmployeeQrCardV77()" class="btn-lux btn-ocean-royal !py-2.5"><span>🖨️ طباعة البطاقة</span></button>
                        <button type="button" onclick="sendEmployeeQrCardWhatsAppV77('${window.escapeHtmlV75(emp.id)}')" class="btn-lux btn-emerald-wa !py-2.5"><span>📲 إرسال واتساب</span></button>
                        <button type="button" onclick="document.getElementById('v77EmpQrCardModal')?.remove(); openQrAttendanceScannerV77();" class="btn-lux btn-v77-qr-scan !py-2.5"><span>📷 فتح الماسح الآن</span></button>
                    </div>
                </div>
            </div>
        `);

        const qrBox = document.getElementById("v77_qr_canvas_box");
        if (qrBox && typeof QRCode !== "undefined") {
            new QRCode(qrBox, {
                text: qrPayload,
                width: 182,
                height: 182,
                colorDark: "#061326",
                colorLight: "#ffffff",
                correctLevel: QRCode.CorrectLevel.H
            });
        } else if (qrBox) {
            qrBox.innerHTML = `<div class="num-mono font-black text-sm">${window.escapeHtmlV75(qrPayload)}</div>`;
        }
    };

    window.downloadEmployeeQrCardPngV77 = async function(empId) {
        const cardEl = document.getElementById("v77PrintableEmpQrCard");
        if (!cardEl) return;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (typeof html2canvas === "undefined") {
            alert("⚠️ مكتبة تصدير الصور غير محملة، يمكنك استخدام زر الطباعة.");
            return;
        }
        try {
            const canvas = await html2canvas(cardEl, { scale: 3, backgroundColor: "#ffffff", useCORS: true });
            const a = document.createElement("a");
            const safeName = String(emp?.name || empId).replace(/[\\/:*?"<>|]+/g, "_");
            a.download = `بطاقة_دوام_QR_${safeName}_${empId}.png`;
            a.href = canvas.toDataURL("image/png");
            a.click();
            showToast(`📥 تم حفظ بطاقة دوام QR للموظف (${emp?.name || empId}) كصورة عالية الدقة`);
        } catch (e) {
            alert("تعذر تصدير الصورة: " + e.message);
        }
    };

    window.printSingleEmployeeQrCardV77 = function() {
        const cardEl = document.getElementById("v77PrintableEmpQrCard");
        if (!cardEl) return;
        // تحويل canvas إلى img داخل النسخة المطبوعة حتى يظهر QR في نافذة الطباعة
        const clone = cardEl.cloneNode(true);
        const origCanvas = cardEl.querySelector("canvas");
        const cloneQrBox = clone.querySelector("#v77_qr_canvas_box");
        if (origCanvas && cloneQrBox) {
            cloneQrBox.innerHTML = `<img src="${origCanvas.toDataURL("image/png")}" style="width:182px;height:182px;">`;
        }
        const win = window.open("", "_blank", "width=520,height=720");
        if (!win) { window.print(); return; }
        win.document.write(`
            <!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>طباعة بطاقة دوام QR</title>
            <style>
                body { font-family: Arial, Tahoma, sans-serif; display:flex; justify-content:center; align-items:center; min-height:95vh; margin:0; background:#fff; }
                .v77-att-card-wrap { width: 320px; border-radius: 22px; overflow: hidden; border: 2.5px solid #0284c7; text-align: center; }
                .v77-att-card-hdr { background: #0c274d; color: #fff; padding: 15px 14px 44px; border-bottom: 3px solid #fbbf24; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .v77-att-card-avatar { width: 86px; height: 86px; border-radius: 22px; margin: -43px auto 0; border: 3px solid #fbbf24; overflow: hidden; background: #0c2344; }
                .v77-att-card-avatar img { width:100%; height:100%; object-fit:cover; }
                .v77-att-card-initials { width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#fde68a; font-size:26px; font-weight:900; }
                .v77-qr-frame { width: 204px; height: 204px; margin: 10px auto; padding: 9px; border-radius: 18px; border: 2px solid #0284c7; display:flex; align-items:center; justify-content:center; }
            </style></head><body>${clone.outerHTML}
            <scr` + `ipt>window.onload=function(){setTimeout(function(){window.print();window.close();},250);};<\/script>
            </body></html>
        `);
        win.document.close();
    };

    window.sendEmployeeQrCardWhatsAppV77 = async function(empId) {
        const comp = curComp();
        const emp = (comp.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        await window.downloadEmployeeQrCardPngV77(empId);
        const cleanNum = typeof formatSyrianWhatsAppNumber === "function" ? formatSyrianWhatsAppNumber(emp.phone || "") : "";
        const msg =
            `مرحباً *${emp.name}*،\n` +
            `مرفق لكم *بطاقة تسجيل الدوام اليومي (QR)* الخاصة بكم في *${comp.name}* ✅\n` +
            `• الرقم الوظيفي: *#${emp.id}*\n` +
            `• القسم: ${emp.mainDept} (${emp.subDept || "عام"})\n\n` +
            `📲 يرجى حفظ صورة البطاقة على هاتفكم (أو طباعتها) وإظهارها للمسؤول عند الحضور والانصراف لتسجيل وقت دوامكم تلقائياً.`;
        if (cleanNum) {
            window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
        } else {
            if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
            showToast("📋 تم تنزيل صورة البطاقة ونسخ رسالة واتساب — أرسلها للموظف");
        }
    };

    // طباعة جماعية A4 لجميع بطاقات دوام QR (8 بطاقات في الصفحة)
    window.printAllFacilityQrCardsA4V77 = function() {
        if (!window.isQrAttendanceEnabledV77()) return;
        const comp = curComp();
        let emps = (comp.employees || []).filter(e => !e.endDate);
        if (sessionRole === "dept_head" && sessionDept) {
            emps = emps.filter(e => e.mainDept === sessionDept);
        }
        if (!emps.length) {
            alert("لا يوجد موظفون نشطون لطباعة بطاقاتهم.");
            return;
        }
        const win = window.open("", "_blank", "width=950,height=800");
        if (!win) { alert("يرجى السماح بالنوافذ المنبثقة للطباعة."); return; }

        const cardsHtml = emps.map((e, idx) => `
            <div class="a4-qr-card">
                <div class="hdr">
                    <div class="sub">${window.escapeHtmlV75(comp.name)}</div>
                    <div class="title">بطاقة دوام QR</div>
                </div>
                <div class="emp-name">${window.escapeHtmlV75(e.name)}</div>
                <div class="emp-meta">ID #${window.escapeHtmlV75(e.id)} • ${window.escapeHtmlV75(e.mainDept)}</div>
                <div id="a4_qr_${idx}" class="qr-box"></div>
            </div>
        `).join("");

        const payloadsJson = JSON.stringify(emps.map(e => window.buildEmployeeQrPayloadV77(comp.id, e.id)));

        win.document.write(`
            <!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>طباعة بطاقات دوام QR — ${window.escapeHtmlV75(comp.name)}</title>
            <scr` + `ipt src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>
            <style>
                @page { size: A4 portrait; margin: 8mm; }
                body { font-family: Arial, Tahoma, sans-serif; margin: 0; background: #fff; color: #0f172a; }
                .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10mm; }
                .a4-qr-card { border: 1.5px dashed #64748b; border-radius: 14px; padding: 10px; text-align: center; page-break-inside: avoid; }
                .hdr { background: #0c274d; color: #fff; padding: 6px 10px; border-radius: 9px; margin-bottom: 6px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                .hdr .sub { font-size: 10px; color: #fde68a; font-weight: bold; }
                .hdr .title { font-size: 13px; font-weight: 900; }
                .emp-name { font-size: 15px; font-weight: 900; margin-top: 4px; }
                .emp-meta { font-size: 11px; color: #334155; font-weight: bold; margin-bottom: 6px; }
                .qr-box { width: 150px; height: 150px; margin: 4px auto; display: flex; align-items: center; justify-content: center; }
            </style></head><body>
            <div class="grid">${cardsHtml}</div>
            <scr` + `ipt>
                window.onload = function() {
                    var list = ${payloadsJson};
                    list.forEach(function(txt, i) {
                        var el = document.getElementById("a4_qr_" + i);
                        if (el && typeof QRCode !== "undefined") {
                            new QRCode(el, { text: txt, width: 146, height: 146, correctLevel: QRCode.CorrectLevel.H });
                        }
                    });
                    setTimeout(function() { window.print(); }, 550);
                };
            <\/script></body></html>
        `);
        win.document.close();
    };

    // ==================== (4) محرك ماسح الكاميرا الفوري وتسجيل الدوام التلقائي ====================
    let v77CamStream = null;
    let v77ScanTimer = null;
    let v77FacingMode = "environment"; // الكاميرا الخلفية للهاتف افتراضياً
    let v77ScanMode = "auto"; // "auto" | "in" | "out"
    let v77TodayScanHistory = [];
    const v77RecentScanLocks = {}; // empId -> timestamp لمنع التكرار بالخطأ

    function playQrToneV77(type = "ok") {
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const ctx = new AC();
            const now = ctx.currentTime;
            if (type === "ok") {
                [880, 1318.5].forEach((f, idx) => {
                    const osc = ctx.createOscillator();
                    const g = ctx.createGain();
                    osc.type = "sine";
                    osc.frequency.setValueAtTime(f, now + idx * 0.09);
                    g.gain.setValueAtTime(0.22, now + idx * 0.09);
                    g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.14);
                    osc.connect(g); g.connect(ctx.destination);
                    osc.start(now + idx * 0.09); osc.stop(now + idx * 0.09 + 0.15);
                });
            } else {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(240, now);
                g.gain.setValueAtTime(0.16, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(now); osc.stop(now + 0.25);
            }
        } catch (e) {}
    }

    function stopQrScannerCameraV77() {
        if (v77ScanTimer) {
            clearTimeout(v77ScanTimer);
            v77ScanTimer = null;
        }
        if (v77CamStream) {
            try { v77CamStream.getTracks().forEach(t => t.stop()); } catch (e) {}
            v77CamStream = null;
        }
    }

    window.closeQrAttendanceScannerV77 = function() {
        stopQrScannerCameraV77();
        document.getElementById("v77QrScannerModal")?.remove();
    };

    window.switchQrScannerCameraV77 = async function() {
        v77FacingMode = (v77FacingMode === "environment") ? "user" : "environment";
        await startQrScannerCameraLoopV77();
    };

    window.setQrScannerModeV77 = function(mode) {
        v77ScanMode = mode;
        ["auto", "in", "out"].forEach(m => {
            const b = document.getElementById("v77_sm_" + m);
            if (b) b.className = `btn-lux ${m === mode ? "btn-azure-primary" : "btn-dark-lux"} !py-1 !px-3 !text-[11px]`;
        });
    };

    function getLocalTodayStringsV77() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        const hh = String(now.getHours()).padStart(2, "0");
        const mi = String(now.getMinutes()).padStart(2, "0");

        const yest = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const yYyyy = yest.getFullYear();
        const yMm = String(yest.getMonth() + 1).padStart(2, "0");
        const yDd = String(yest.getDate()).padStart(2, "0");

        return {
            ym: `${yyyy}-${mm}`,
            ds: `${yyyy}-${mm}-${dd}`,
            hhmm: `${hh}:${mi}`,
            yestYm: `${yYyyy}-${yMm}`,
            yestDs: `${yYyyy}-${yMm}-${yDd}`
        };
    }

    function calcHoursDiffV77(inStr, outStr) {
        const mIn = String(inStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
        const mOut = String(outStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
        if (!mIn || !mOut) return { hours: 0, isNightShift: false };
        let min1 = parseInt(mIn[1], 10) * 60 + parseInt(mIn[2], 10);
        let min2 = parseInt(mOut[1], 10) * 60 + parseInt(mOut[2], 10);
        let isNight = false;
        if (min2 < min1) {
            min2 += 24 * 60;
            isNight = true;
        }
        return { hours: Number(((min2 - min1) / 60).toFixed(2)), isNightShift: isNight };
    }

    function ensurePayMonthSyncedToCurrentV77(forceYm = null) {
        const payInp = document.getElementById("pay_month");
        if (!payInp) return;
        const curYm = forceYm || getLocalTodayStringsV77().ym;
        if (forceYm || !payInp.value) {
            payInp.value = curYm;
        }
    }

    function recalcEmployeeMonthStatsV77(emp, ym) {
        if (!emp.monthlyAttendance?.[ym]) return;
        const daysObj = emp.monthlyAttendance[ym].days || {};
        let totH = 0, miss = 0;
        Object.values(daysObj).forEach(v => {
            totH += Number(v.hours) || 0;
            if (v.missingOut) miss++;
        });
        emp.monthlyAttendance[ym].totalHours = Number(totH.toFixed(1));
        emp.monthlyAttendance[ym].daysPresent = Object.keys(daysObj).length;
        emp.monthlyAttendance[ym].missingOutDays = miss;
        emp.monthlyAttendance[ym].updatedAt = new Date().toLocaleString("ar-SY");

        // تثبيت الطابع الزمني للموظف لمنع أي دمج سحابي من تجاوز حركة البصمة الجديدة
        emp._empUpdatedAt = Date.now();
        if (emp._manualHoursOverrideMonth === ym) delete emp._manualHoursOverrideMonth;

        // مزامنة شهر مسير الرواتب تلقائياً إلى شهر البصمة الحالية حتى تظهر في زر (🕒 الحركات) ومسير الرواتب فوراً!
        ensurePayMonthSyncedToCurrentV77(ym);
        const activePayM = document.getElementById("pay_month")?.value || ym;
        if (activePayM === ym) {
            if (emp.calcMode === "أيام") emp.workDays = emp.monthlyAttendance[ym].daysPresent;
            else emp.workHours = emp.monthlyAttendance[ym].totalHours;
        }
    }

    window.recordEmployeeAttendancePunchV77 = async function(empId, bypassLock = false, forceOverwriteOut = false) {
        const comp = curComp();
        const emp = (comp.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const banner = document.getElementById("v77ScanResultBanner");

        if (!emp) {
            playQrToneV77("err");
            if (banner) {
                banner.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-700 font-black text-xs text-center">❌ لم يتم العثور على موظف برقم (${window.escapeHtmlV75(empId)}) في هذه المنشأة!</div>`;
            }
            return;
        }

        if (sessionRole === "dept_head" && sessionDept && emp.mainDept !== sessionDept) {
            playQrToneV77("err");
            if (banner) {
                banner.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-700 font-black text-xs text-center">⛔ الموظف (${window.escapeHtmlV75(emp.name)}) يتبع لقسم (${window.escapeHtmlV75(emp.mainDept)}) وليس لقسمك!</div>`;
            }
            return;
        }

        if (emp.endDate && String(emp.endDate).trim() !== "") {
            playQrToneV77("err");
            if (banner) {
                banner.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-700 font-black text-xs text-center">⛔ الموظف (${window.escapeHtmlV75(emp.name)}) مسجّل كمتوقف عن العمل بتاريخ (${window.escapeHtmlV75(emp.endDate)})!</div>`;
            }
            return;
        }

        const nowMs = Date.now();
        const lastLock = v77RecentScanLocks[emp.id] || 0;
        if (!bypassLock && !forceOverwriteOut && (nowMs - lastLock) < 5 * 60 * 1000) {
            const secsAgo = Math.max(1, Math.round((nowMs - lastLock) / 1000));
            if (banner && !banner.dataset.lockedForEmp) {
                banner.dataset.lockedForEmp = emp.id;
                playQrToneV77("err");
                banner.innerHTML = `
                    <div class="p-3 rounded-xl bg-amber-500/20 border border-amber-500 text-amber-900 text-xs space-y-2 text-center">
                        <div class="font-black">⏳ تم مسح بطاقة (${window.escapeHtmlV75(emp.name)}) قبل (${secsAgo}) ثانية — وجّه الكاميرا للموظف التالي</div>
                        <button type="button" onclick="recordEmployeeAttendancePunchV77('${window.escapeHtmlV75(emp.id)}', true, false)" class="btn-lux btn-basma-advance !py-1 !px-3 !text-[11px]"><span>تسجيل حركة جديدة الآن رغم ذلك</span></button>
                    </div>
                `;
            }
            return;
        }
        if (banner) delete banner.dataset.lockedForEmp;

        const { ym, ds, hhmm, yestYm, yestDs } = getLocalTodayStringsV77();
        if (!emp.monthlyAttendance) emp.monthlyAttendance = {};

        // التحقق أولاً من وجود وردية ليلية مفتوحة من الأمس (دخول بدون انصراف خلال أقل من 16 ساعة)
        const yestRec = emp.monthlyAttendance[yestYm]?.days?.[yestDs];
        if (v77ScanMode === "auto" && yestRec && yestRec.in && yestRec.in !== "—" && (yestRec.missingOut || !yestRec.out || yestRec.out === "—")) {
            const diffObj = calcHoursDiffV77(yestRec.in, hhmm);
            if (diffObj.hours > 0 && diffObj.hours <= 16) {
                emp.monthlyAttendance[yestYm].days[yestDs] = {
                    in: yestRec.in,
                    out: hhmm,
                    hours: diffObj.hours,
                    missingOut: false,
                    isNightShift: true,
                    source: "QR"
                };
                recalcEmployeeMonthStatsV77(emp, yestYm);
                v77RecentScanLocks[emp.id] = nowMs;
                playQrToneV77("ok");
                if (navigator.vibrate) try { navigator.vibrate(180); } catch (e) {}

                const entry = { time: hhmm, empId: emp.id, name: emp.name, dept: emp.mainDept, action: "انصراف وردية ليلية 🌙", detail: `${yestRec.in} ⬅️ ${hhmm} (${diffObj.hours} س)` };
                v77TodayScanHistory.unshift(entry);
                renderQrScannerHistoryListV77();
                if (banner) {
                    banner.innerHTML = `
                        <div class="p-3.5 rounded-xl bg-emerald-500/20 border-2 border-emerald-500 text-emerald-950 text-xs text-center space-y-1">
                            <div class="text-sm font-black text-emerald-800">✅ تم تسجيل انصراف وردية ليلية (${hhmm})</div>
                            <div class="font-black">${window.escapeHtmlV75(emp.name)} <span class="num-mono">(#${window.escapeHtmlV75(emp.id)})</span></div>
                            <div class="font-bold">دخول الأمس: <b class="num-mono">${yestRec.in}</b> • انصراف: <b class="num-mono">${hhmm}</b> • الصافي: <b class="num-mono">${diffObj.hours} ساعة</b></div>
                        </div>
                    `;
                }
                if (typeof recordAuditLog === "function") {
                    recordAuditLog("بصمة QR", "انصراف وردية ليلية", emp.name, emp.id, `${yestRec.in} -> ${hhmm} (${diffObj.hours} س)`);
                }
                await persistData();
                return;
            }
        }

        if (!emp.monthlyAttendance[ym]) {
            emp.monthlyAttendance[ym] = { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        }
        const todayDay = emp.monthlyAttendance[ym].days[ds];
        let actionLabel = "";
        let detailLabel = "";

        if (v77ScanMode === "in" || (!todayDay && v77ScanMode !== "out")) {
            // تسجيل دخول جديد
            emp.monthlyAttendance[ym].days[ds] = {
                in: hhmm,
                out: "—",
                hours: 0,
                missingOut: true,
                isNightShift: false,
                source: "QR"
            };
            actionLabel = "دخول 🟢";
            detailLabel = `وقت الدخول: ${hhmm}`;
        } else if (v77ScanMode === "out" && !todayDay) {
            // تسجيل انصراف بدون دخول مسبق
            emp.monthlyAttendance[ym].days[ds] = {
                in: "—",
                out: hhmm,
                hours: 0,
                missingOut: true,
                isNightShift: false,
                source: "QR"
            };
            actionLabel = "انصراف 🔴";
            detailLabel = `وقت الانصراف: ${hhmm} (بدون دخول)`;
        } else if (todayDay && (todayDay.missingOut || !todayDay.out || todayDay.out === "—" || v77ScanMode === "out" || forceOverwriteOut)) {
            // تسجيل انصراف واحتساب الساعات تلقائياً
            const diffObj = calcHoursDiffV77(todayDay.in, hhmm);
            emp.monthlyAttendance[ym].days[ds] = {
                in: todayDay.in,
                out: hhmm,
                hours: diffObj.hours,
                missingOut: todayDay.in === "—",
                isNightShift: diffObj.isNightShift,
                source: "QR"
            };
            actionLabel = "انصراف 🔴";
            detailLabel = `${todayDay.in} ⬅️ ${hhmm} (${diffObj.hours} س)`;
        } else {
            // الموظف لديه دخول وانصراف مكتملان اليوم بالفعل
            v77RecentScanLocks[emp.id] = nowMs;
            playQrToneV77("err");
            if (banner) {
                banner.innerHTML = `
                    <div class="p-3 rounded-xl bg-sky-500/15 border border-sky-500 text-sky-900 text-xs text-center space-y-2">
                        <div class="font-black">ℹ️ الموظف (${window.escapeHtmlV75(emp.name)}) أتمّ بصمة الدخول والانصراف اليوم (${todayDay.in} ⬅️ ${todayDay.out} = ${todayDay.hours} س)</div>
                        <button type="button" onclick="recordEmployeeAttendancePunchV77('${window.escapeHtmlV75(emp.id)}', true, true)" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>🔄 تحديث وقت الانصراف إلى (${hhmm})</span></button>
                    </div>
                `;
            }
            return;
        }

        recalcEmployeeMonthStatsV77(emp, ym);
        v77RecentScanLocks[emp.id] = nowMs;
        playQrToneV77("ok");
        if (navigator.vibrate) try { navigator.vibrate(180); } catch (e) {}

        v77TodayScanHistory.unshift({
            time: hhmm,
            empId: emp.id,
            name: emp.name,
            dept: emp.mainDept,
            action: actionLabel,
            detail: detailLabel
        });
        renderQrScannerHistoryListV77();

        if (typeof recordAuditLog === "function") {
            recordAuditLog("بصمة QR", actionLabel, emp.name, emp.id, detailLabel);
        }
        const savedOk = await persistData();
        if (typeof window.syncBasmaAttendanceButtons === "function") {
            try { window.syncBasmaAttendanceButtons(); } catch (e) {}
        }
        // تحديث نافذة الحركات تلقائياً إذا كانت مفتوحة
        const openAttSel = document.getElementById("ema_monthSelect");
        if (openAttSel && typeof window.renderEmpAttendanceModalBody === "function") {
            if (openAttSel.value === ym) window.renderEmpAttendanceModalBody(emp.id, ym);
        }

        if (banner) {
            const safeEid = window.escapeHtmlV75(emp.id).replace(/'/g, "\\'");
            const saveNote = savedOk === false
                ? `<div class="text-[11px] font-black text-amber-800">⏳ تم التسجيل محلياً وجاري إعادة المزامنة مع السيرفر...</div>`
                : `<div class="text-[11px] font-black text-emerald-700">☁️ تم الحفظ والمزامنة في سجل حركات شهر (${ym}) بنجاح</div>`;
            banner.innerHTML = `
                <div class="p-3.5 rounded-xl bg-emerald-500/20 border-2 border-emerald-500 text-emerald-950 text-xs text-center space-y-1.5">
                    <div class="text-sm font-black text-emerald-800">✅ تم تسجيل (${actionLabel}) الساعة <span class="num-mono">${hhmm}</span> — يوم <span class="num-mono">${ds}</span></div>
                    <div class="font-black text-sm">${window.escapeHtmlV75(emp.name)} <span class="num-mono">(#${window.escapeHtmlV75(emp.id)})</span> — ${window.escapeHtmlV75(emp.mainDept)}</div>
                    <div class="font-bold opacity-85">${window.escapeHtmlV75(detailLabel)} • مجموع الشهر (${ym}): <b class="num-mono">${emp.monthlyAttendance[ym].totalHours} س</b></div>
                    ${saveNote}
                    <div class="pt-1">
                        <button type="button" onclick="closeQrAttendanceScannerV77(); openEmployeeAttendanceModal('${safeEid}', '${escAttrJs(ym)}');" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>🕒 عرض سجل حركات (${window.escapeHtmlV75(emp.name)}) لشهر ${ym}</span></button>
                    </div>
                </div>
            `;
        }
    };

    function renderQrScannerHistoryListV77() {
        const box = document.getElementById("v77ScannerHistoryBox");
        if (!box) return;
        if (!v77TodayScanHistory.length) {
            box.innerHTML = `<div class="text-center text-[11px] opacity-65 py-2">لم تُسجّل حركات مسح بالكاميرا في هذه الجلسة بعد.</div>`;
            return;
        }
        box.innerHTML = v77TodayScanHistory.slice(0, 15).map(item => `
            <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-[11.5px]" style="background:var(--card-elevated);border-color:var(--border-col);">
                <div>
                    <b>${window.escapeHtmlV75(item.name)}</b> <span class="num-mono opacity-75">(#${window.escapeHtmlV75(item.empId)})</span>
                    <span class="opacity-70">• ${window.escapeHtmlV75(item.dept)}</span>
                </div>
                <div class="flex items-center gap-2">
                    <span class="font-black">${item.action}</span>
                    <span class="num-mono font-bold opacity-85">${window.escapeHtmlV75(item.detail)}</span>
                </div>
            </div>
        `).join("");
    }

    async function startQrScannerCameraLoopV77() {
        stopQrScannerCameraV77();
        const video = document.getElementById("v77ScannerVideo");
        const statusEl = document.getElementById("v77ScannerCamStatus");
        if (!video) return;

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            if (statusEl) statusEl.innerText = "⚠️ المتصفح لا يدعم فتح الكاميرا (تأكد من فتح المنصة عبر رابط HTTPS). يمكنك استخدام الإدخال اليدوي أدناه.";
            return;
        }

        try {
            if (statusEl) statusEl.innerText = "⏳ جاري تشغيل الكاميرا...";
            v77CamStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: v77FacingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false
            });
            video.srcObject = v77CamStream;
            await video.play();
            if (statusEl) statusEl.innerText = "🟢 الكاميرا نشطة — وجّه رمز QR الخاص بالموظف داخل المربع الذهبي";

            let nativeDetector = null;
            if ("BarcodeDetector" in window) {
                try { nativeDetector = new window.BarcodeDetector({ formats: ["qr_code"] }); } catch (e) {}
            }
            const offCanvas = document.createElement("canvas");
            const offCtx = offCanvas.getContext("2d", { willReadFrequently: true });

            let v77ScanBusy = false;
            const tick = async () => {
                if (!v77CamStream || !document.getElementById("v77ScannerVideo")) return;
                if (v77ScanBusy) { v77ScanTimer = setTimeout(tick, 180); return; }
                if (video.readyState >= 2) {
                    let decodedText = "";
                    // 1) محرك المتصفح المدمج السريع (Android / Edge / Windows)
                    if (nativeDetector) {
                        try {
                            const codes = await nativeDetector.detect(video);
                            if (codes && codes.length > 0 && codes[0].rawValue) {
                                decodedText = codes[0].rawValue;
                            }
                        } catch (e) {}
                    }
                    // 2) محرك jsQR الاحتياطي (iPhone Safari / Firefox / All Browsers)
                    if (!decodedText && typeof window.jsQR === "function" && video.videoWidth > 0) {
                        const scale = Math.min(1, 560 / video.videoWidth);
                        offCanvas.width = Math.round(video.videoWidth * scale);
                        offCanvas.height = Math.round(video.videoHeight * scale);
                        offCtx.drawImage(video, 0, 0, offCanvas.width, offCanvas.height);
                        const imgData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
                        const code = window.jsQR(imgData.data, offCanvas.width, offCanvas.height, { inversionAttempts: "dontInvert" });
                        if (code && code.data) decodedText = code.data;
                    }

                    if (decodedText) {
                        const parsed = window.parseEmployeeQrPayloadV77(decodedText);
                        const banner = document.getElementById("v77ScanResultBanner");
                        if (parsed?.error) {
                            if (banner && banner.dataset.lastErr !== decodedText) {
                                banner.dataset.lastErr = decodedText;
                                playQrToneV77("err");
                                banner.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-700 font-black text-xs text-center">${window.escapeHtmlV75(parsed.error)}</div>`;
                            }
                        } else if (parsed?.compId !== curComp().id) {
                            if (banner && banner.dataset.lastErr !== decodedText) {
                                banner.dataset.lastErr = decodedText;
                                playQrToneV77("err");
                                banner.innerHTML = `<div class="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-700 font-black text-xs text-center">⛔ هذه البطاقة تابعة لمنشأة أخرى ولا يمكن مسحها هنا!</div>`;
                            }
                        } else if (parsed?.empId) {
                            if (banner) delete banner.dataset.lastErr;
                            v77ScanBusy = true;
                            try {
                                await window.recordEmployeeAttendancePunchV77(parsed.empId, false, false);
                            } finally {
                                v77ScanBusy = false;
                            }
                        }
                    }
                }
                v77ScanTimer = setTimeout(tick, 160);
            };
            tick();
        } catch (err) {
            if (statusEl) statusEl.innerText = "⚠️ تعذر الوصول للكاميرا (يرجى منح إذن الكاميرا للمتصفح أو استخدام الإدخال اليدوي بالأسفل).";
        }
    }

    window.openQrAttendanceScannerV77 = async function() {
        if (!window.isQrAttendanceEnabledV77()) {
            alert("ℹ️ هذه المنشأة مضبوطة على «يوجد جهاز بصمة». لتفعيل ماسح QR يرجى التواصل مع إدارة المنصة.");
            return;
        }
        document.getElementById("v77QrScannerModal")?.remove();
        v77ScanMode = "auto";

        document.body.insertAdjacentHTML("beforeend", `
            <div id="v77QrScannerModal" class="fixed inset-0 z-[9997] bg-slate-950/85 flex items-center justify-center p-3 md:p-4 backdrop-blur-sm">
                <div class="lux-card max-w-2xl w-full p-5 text-right space-y-3.5 border-2 border-teal-500 max-h-[94vh] overflow-y-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="text-base font-black text-teal-800">📷 ماسح دوام الموظفين الفوري (QR Camera)</h3>
                            <p class="text-[11px] opacity-75">وجّه كاميرا هاتفك نحو بطاقة دوام الموظف — يُسجّل الوقت تلقائياً في مسير الرواتب</p>
                        </div>
                        <div class="flex items-center gap-1.5">
                            <button type="button" onclick="printAllFacilityQrCardsA4V77()" class="btn-lux btn-ocean-royal !py-1 !px-3 !text-[11px]"><span>🖨️ طباعة بطاقات QR جماعياً A4</span></button>
                            <button type="button" onclick="closeQrAttendanceScannerV77()" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]"><span>إغلاق ✕</span></button>
                        </div>
                    </div>

                    <!-- أزرار وضع المسح -->
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-1.5">
                            <button type="button" id="v77_sm_auto" onclick="setQrScannerModeV77('auto')" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]"><span>🤖 تلقائي ذكي (دخول ثم انصراف)</span></button>
                            <button type="button" id="v77_sm_in" onclick="setQrScannerModeV77('in')" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>🟢 دخول فقط</span></button>
                            <button type="button" id="v77_sm_out" onclick="setQrScannerModeV77('out')" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>🔴 انصراف فقط</span></button>
                        </div>
                        <button type="button" onclick="switchQrScannerCameraV77()" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]"><span>🔄 تبديل الكاميرا</span></button>
                    </div>

                    <!-- شاشة الكاميرا -->
                    <div class="v77-scanner-viewport">
                        <video id="v77ScannerVideo" playsinline muted></video>
                        <div class="v77-scan-reticle">
                            <div class="v77-scan-laser"></div>
                        </div>
                    </div>
                    <div id="v77ScannerCamStatus" class="text-center text-[11px] font-bold opacity-80"></div>

                    <!-- نتيجة آخر مسح -->
                    <div id="v77ScanResultBanner"></div>

                    <!-- إدخال يدوي احتياطي برقم الموظف -->
                    <div class="flex items-center gap-2 pt-1">
                        <input type="text" id="v77ManualEmpIdInput" placeholder="إدخال يدوي سريع برقم الموظف (ID)..." class="flex-1 lux-input num-mono text-center font-bold"
                            onkeydown="if(event.key==='Enter'){ const v=this.value.trim(); if(v){ recordEmployeeAttendancePunchV77(v, true, false); this.value=''; } }">
                        <button type="button" onclick="const inp=document.getElementById('v77ManualEmpIdInput'); const v=inp?.value.trim(); if(v){ recordEmployeeAttendancePunchV77(v, true, false); inp.value=''; }" class="btn-lux btn-azure-primary !py-2 !px-4 !text-xs"><span>✅ تسجيل الوقت الآن</span></button>
                    </div>

                    <!-- سجل حركات المسح المباشر -->
                    <div class="space-y-1.5 pt-2 border-t" style="border-color:var(--border-col);">
                        <div class="text-xs font-black text-sky-800">📋 سجل حركات المسح المباشر في هذه الجلسة:</div>
                        <div id="v77ScannerHistoryBox" class="space-y-1.5 max-h-40 overflow-y-auto"></div>
                    </div>
                </div>
            </div>
        `);

        renderQrScannerHistoryListV77();
        await startQrScannerCameraLoopV77();
    };

    // ربط تحديث إظهار/إخفاء ميزات QR بدورة العرض الرئيسية
    const _v77OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v77OrigRenderAll.apply(this, arguments);
        syncFacilityQrVisibilityBodyClassV77();
        return res;
    };

    ensurePayMonthSyncedToCurrentV77();
    setTimeout(() => {
        ensurePayMonthSyncedToCurrentV77();
        syncFacilityQrVisibilityBodyClassV77();
    }, 250);


    // ==================== 78. حزمة الترقية v78: مركز التقارير الاحترافي الشامل + تنسيق الاسم الأخضر الكبير والـ ID الأحمر الكبير ====================

    let v78ActiveReportTemplate = "full"; // "full" | "punches_summary" | "compact_status" | "departments_breakdown"
    let v78LastReportContext = {
        template: "full",
        month: "",
        title: "",
        refNo: "",
        dateStr: "",
        list: [],
        deptStats: []
    };

    function getCurrentYearMonthV78() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    }

    window.getEmpAttendanceSummaryV78 = function(emp, ym) {
        const monthKey = ym || document.getElementById("rep_punchMonth")?.value || document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        const rec = emp?.monthlyAttendance?.[monthKey];
        const daysObj = (rec && rec.days && typeof rec.days === "object") ? rec.days : {};
        const dayEntries = Object.values(daysObj);
        const daysPresent = dayEntries.length;
        let totalHours = 0;
        let missingOutDays = 0;
        if (daysPresent > 0) {
            dayEntries.forEach(v => {
                totalHours += Number(v?.hours) || 0;
                if (v?.missingOut) missingOutDays++;
            });
            totalHours = Number(totalHours.toFixed(1));
        } else if (rec && Number(rec.totalHours) > 0) {
            totalHours = Number(Number(rec.totalHours).toFixed(1));
            missingOutDays = Number(rec.missingOutDays) || 0;
        }
        return {
            month: monthKey,
            hasPunches: daysPresent > 0,
            daysPresent,
            totalHours,
            missingOutDays
        };
    };

    window.getEmpAdvancesTotalV78 = function(emp) {
        const totalDed = Number(emp?.deductions) || 0;
        const logs = Array.isArray(emp?.financeLogs) ? emp.financeLogs : [];
        let advancesFromLogs = 0;
        logs.forEach(l => {
            if (l && l.type === "سلفة") advancesFromLogs += Number(l.amount) || 0;
        });
        return {
            totalDeductions: totalDed,
            advancesLogged: advancesFromLogs,
            currency: emp?.currency || "ل.س قديم"
        };
    };

    function formatCurrencyTotalsMapV78(mapObj) {
        const parts = [];
        Object.entries(mapObj || {}).forEach(([curr, val]) => {
            const n = Math.round(Number(val) || 0);
            if (n > 0) parts.push(`${n.toLocaleString()} ${curr}`);
        });
        return parts.length ? parts.join(" + ") : "0 ل.س";
    }

    function sortReportEmployeesV78(list, sortKey, ym) {
        const arr = [...(list || [])];
        const cmpId = (a, b) => {
            const na = parseInt(a.id, 10), nb = parseInt(b.id, 10);
            if (!isNaN(na) && !isNaN(nb)) return na - nb;
            return String(a.id || "").localeCompare(String(b.id || ""), "ar", { numeric: true });
        };
        if (sortKey === "id_desc") return arr.sort((a, b) => cmpId(b, a));
        if (sortKey === "name_asc") return arr.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"));
        if (sortKey === "dept_sub") {
            return arr.sort((a, b) => {
                const d = String(a.mainDept || "").localeCompare(String(b.mainDept || ""), "ar");
                if (d !== 0) return d;
                const s = String(a.subDept || "").localeCompare(String(b.subDept || ""), "ar");
                if (s !== 0) return s;
                return String(a.name || "").localeCompare(String(b.name || ""), "ar");
            });
        }
        if (sortKey === "hours_desc") {
            return arr.sort((a, b) => window.getEmpAttendanceSummaryV78(b, ym).totalHours - window.getEmpAttendanceSummaryV78(a, ym).totalHours);
        }
        if (sortKey === "advances_desc") {
            return arr.sort((a, b) => (Number(b.deductions) || 0) - (Number(a.deductions) || 0));
        }
        if (sortKey === "salary_desc") {
            return arr.sort((a, b) => (Number(b.salary) || 0) - (Number(a.salary) || 0));
        }
        if (sortKey === "id_photo_first" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            return arr.sort((a, b) => {
                const ea = window.evaluateEmpDocsAndDataV86(a), eb = window.evaluateEmpDocsAndDataV86(b);
                if (ea.hasIdPhoto !== eb.hasIdPhoto) return eb.hasIdPhoto ? 1 : -1;
                if (eb.pct !== ea.pct) return eb.pct - ea.pct;
                return cmpId(a, b);
            });
        }
        if (sortKey === "no_id_first" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            return arr.sort((a, b) => {
                const ea = window.evaluateEmpDocsAndDataV86(a), eb = window.evaluateEmpDocsAndDataV86(b);
                if (ea.hasIdPhoto !== eb.hasIdPhoto) return ea.hasIdPhoto ? 1 : -1;
                if (ea.pct !== eb.pct) return ea.pct - eb.pct;
                return cmpId(a, b);
            });
        }
        if (sortKey === "completeness_desc" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            return arr.sort((a, b) => (window.evaluateEmpDocsAndDataV86(b).pct - window.evaluateEmpDocsAndDataV86(a).pct) || cmpId(a, b));
        }
        if (sortKey === "completeness_asc" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            return arr.sort((a, b) => (window.evaluateEmpDocsAndDataV86(a).pct - window.evaluateEmpDocsAndDataV86(b).pct) || cmpId(a, b));
        }
        return arr.sort(cmpId);
    }

    // ==================== (1) بناء واجهة مركز التقارير الاحترافي داخل #view-reports ====================
    function ensureReportsCenterUIV78() {
        const viewRep = document.getElementById("view-reports");
        if (!viewRep) return;

        // 1. حقن شريط قوالب التقارير الاحترافية الأربعة في أعلى صفحة التقارير
        const topCard = viewRep.querySelector(".lux-card.no-print");
        if (topCard && !document.getElementById("v78RepTemplatesBar")) {
            topCard.insertAdjacentHTML("afterbegin", `
                <div id="v78RepTemplatesBar" class="mb-3.5 pb-3 border-b" style="border-color:var(--border-col);">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span class="text-xs font-black text-sky-700">📑 اختر نوع التقرير الرسمي الاحترافي (الاسم بالأخضر الكبير • رقم ID بالأحمر الكبير):</span>
                        <span class="text-[11px] font-bold opacity-75">كل التقارير تدعم الطباعة A4 النظيفة وتصدير Excel المنسّق بنفس الألوان</span>
                    </div>
                    <div class="v78-rep-templates-grid">
                        <button type="button" id="v78_tpl_full" onclick="selectReportTemplateV78('full')" class="v78-rep-tpl-card tpl-active">
                            <span class="v78-tpl-icon">📋</span>
                            <div>
                                <div class="text-xs font-black">التقرير الشامل الكامل</div>
                                <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">كافة البيانات والرواتب والتأمينات</div>
                            </div>
                        </button>
                        <button type="button" id="v78_tpl_punches_summary" onclick="selectReportTemplateV78('punches_summary')" class="v78-rep-tpl-card">
                            <span class="v78-tpl-icon">🕒</span>
                            <div>
                                <div class="text-xs font-black">أصحاب البصمات والساعات والسلف</div>
                                <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">الاسم + ID + إجمالي الساعات + السلف</div>
                            </div>
                        </button>
                        <button type="button" id="v78_tpl_compact_status" onclick="selectReportTemplateV78('compact_status')" class="v78-rep-tpl-card">
                            <span class="v78-tpl-icon">🆔</span>
                            <div>
                                <div class="text-xs font-black">التقرير المختصر (الحالة والأقسام)</div>
                                <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">الاسم + ID + متوقف/نشط + الرئيسي والفرعي</div>
                            </div>
                        </button>
                        <button type="button" id="v78_tpl_departments_breakdown" onclick="selectReportTemplateV78('departments_breakdown')" class="v78-rep-tpl-card">
                            <span class="v78-tpl-icon">🏢</span>
                            <div>
                                <div class="text-xs font-black">تقرير الأقسام الرئيسية والفرعية</div>
                                <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">إحصائيات وتفصيل الموظفين لكل قسم</div>
                            </div>
                        </button>
                    </div>
                </div>
            `);
        }

        // 2. حقن فلاتر «لديهم بصمات في الحركات» + «شهر البصمات» + «الفرز» داخل شبكة الفلاتر
        const filtersGrid = viewRep.querySelector(".grid.grid-cols-2.md\\:grid-cols-4");
        if (filtersGrid && !document.getElementById("rep_punchFilter")) {
            const curYm = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
            filtersGrid.insertAdjacentHTML("beforeend", `
                <div>
                    <label class="font-extrabold block mb-1 text-teal-700">🕒 بصمات الحركات:</label>
                    <select id="rep_punchFilter" onchange="generateCustomReport()" class="w-full lux-input !py-1.5 font-bold">
                        <option value="الكل">الكل</option>
                        <option value="has_punches">✅ لديهم بصمات بالحركات فقط</option>
                        <option value="no_punches">🔴 بدون بصمات بالحركات</option>
                        <option value="missing_out">⚠️ لديهم بصمات ناقصة</option>
                    </select>
                </div>
                <div>
                    <label class="font-extrabold block mb-1 text-sky-700">📅 شهر الحركات:</label>
                    <input type="month" id="rep_punchMonth" value="${curYm}" onchange="generateCustomReport()" class="w-full lux-input num-mono !py-1.5 font-bold">
                </div>
                <div>
                    <label class="font-extrabold block mb-1 text-indigo-700">↕️ فرز التقرير:</label>
                    <select id="rep_sortBy" onchange="generateCustomReport()" class="w-full lux-input !py-1.5 font-bold">
                        <option value="id_asc">الرقم ID (تصاعدي)</option>
                        <option value="id_desc">الرقم ID (تنازلي)</option>
                        <option value="name_asc">الاسم (أبجدي أ-ي)</option>
                        <option value="dept_sub">القسم الرئيسي ثم الفرعي</option>
                        <option value="hours_desc">الأعلى ساعات دوام</option>
                        <option value="advances_desc">الأعلى سلفاً وخصماً</option>
                        <option value="salary_desc">الأعلى راتباً</option>
                    </select>
                </div>
            `);
        }

        // 3. حاوية تفصيل تقرير الأقسام الرئيسية والفرعية وتواقيع الاعتماد أسفل #reportPaper
        const paper = document.getElementById("reportPaper");
        if (paper && !document.getElementById("v78DeptDetailSectionsHost")) {
            paper.insertAdjacentHTML("beforeend", `
                <div id="v78DeptDetailSectionsHost" class="hidden space-y-4"></div>
                <div id="v78ReportSignatureFooter" class="grid grid-cols-3 gap-6 pt-5 mt-4 border-t-2 border-dashed border-slate-400 text-center text-xs text-slate-900">
                    <div class="space-y-1">
                        <p class="font-bold">إعداد واعتماد مدير الموارد البشرية (HR)</p>
                        <p id="v78_sig_owner" class="font-black text-sky-900 text-sm">${OWNER_NAME}</p>
                        <div class="mx-auto" style="width:145px;height:52px;">${typeof RED_OFFICIAL_HR_STAMP_HTML !== "undefined" ? RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "") : ""}</div>
                    </div>
                    <div class="space-y-8"><p class="font-bold">تدقيق المحاسبة والشؤون المالية</p><p class="text-slate-500 font-semibold border-t border-slate-400 pt-2 w-44 mx-auto">الاسم والتوقيع</p></div>
                    <div class="space-y-8"><p class="font-bold">اعتماد الإدارة العامة</p><p class="text-slate-500 font-semibold border-t border-slate-400 pt-2 w-44 mx-auto">الختم والتوقيع الرسمي</p></div>
                </div>
            `);
        }
    }

    window.selectReportTemplateV78 = function(tplKey) {
        v78ActiveReportTemplate = tplKey || "full";
        ensureReportsCenterUIV78();
        ["full", "punches_summary", "compact_status", "departments_breakdown"].forEach(k => {
            const btn = document.getElementById("v78_tpl_" + k);
            if (btn) btn.classList.toggle("tpl-active", k === v78ActiveReportTemplate);
        });

        const punchSel = document.getElementById("rep_punchFilter");
        const sortSel = document.getElementById("rep_sortBy");
        const pmInp = document.getElementById("rep_punchMonth");
        if (pmInp && !pmInp.value) pmInp.value = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();

        if (v78ActiveReportTemplate === "punches_summary") {
            if (punchSel) punchSel.value = "has_punches";
            if (sortSel) sortSel.value = "hours_desc";
        } else if (v78ActiveReportTemplate === "departments_breakdown") {
            if (punchSel && punchSel.value === "has_punches") punchSel.value = "الكل";
            if (sortSel) sortSel.value = "dept_sub";
        } else if (v78ActiveReportTemplate === "compact_status") {
            if (punchSel && punchSel.value === "has_punches") punchSel.value = "الكل";
            if (sortSel) sortSel.value = "dept_sub";
        }

        window.generateCustomReport();
    };

    window.openPunchesSummaryReportQuickV78 = function() {
        switchTab("reports");
        setTimeout(() => window.selectReportTemplateV78("punches_summary"), 80);
    };

    // ==================== (2) المحرك الموحّد لتوليد وعرض التقارير الرسمية الأربعة بدقة 100% بدون أخطاء ====================
    window.generateCustomReport = function() {
        ensureReportsCenterUIV78();
        if (typeof ensureReportSocialSecurityFilterV73 === "function") ensureReportSocialSecurityFilterV73();

        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const emps = comp.employees || [];

        const fMain = document.getElementById("rep_mainDept")?.value || "الكل";
        const fSub = document.getElementById("rep_subDept")?.value || "الكل";
        const fStat = document.getElementById("rep_status")?.value || "الكل";
        const fAgeCat = document.getElementById("rep_ageCat")?.value || "الكل";
        const fShift = document.getElementById("rep_shift")?.value || "الكل";
        const fSS = document.getElementById("rep_ssFilter")?.value || "الكل";
        const fPunch = document.getElementById("rep_punchFilter")?.value || "الكل";
        const punchMonth = document.getElementById("rep_punchMonth")?.value || document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        const sortBy = document.getElementById("rep_sortBy")?.value || "id_asc";
        const fMinSal = Number(document.getElementById("rep_minSal")?.value) || 0;
        const fText = (document.getElementById("rep_text")?.value || "").trim().toLowerCase();
        const extraTitle = (document.getElementById("rep_extraTitle")?.value || "").trim();

        const filteredRaw = emps.filter(e => {
            const st = getStatus(e.endDate), age = calcAge(e.dob);
            const att = window.getEmpAttendanceSummaryV78(e, punchMonth);
            if (fMain !== "الكل" && e.mainDept !== fMain) return false;
            if (fSub === "__EXCLUDE__") {
                if (typeof window.isSubDeptExcludedV80 === "function" && window.isSubDeptExcludedV80("rep", e.mainDept, e.subDept)) return false;
            } else if (fSub !== "الكل" && (e.subDept || "عام") !== fSub) return false;
            if (fStat !== "الكل" && st !== fStat) return false;
            if (fShift !== "الكل" && e.shift !== fShift) return false;
            if (fSS === "insured" && !e.socialSecurityRegistered) return false;
            if (fSS === "uninsured" && e.socialSecurityRegistered) return false;
            if (fPunch === "has_punches" && !att.hasPunches) return false;
            if (fPunch === "no_punches" && att.hasPunches) return false;
            if (fPunch === "missing_out" && att.missingOutDays <= 0) return false;
            if (fMinSal > 0 && (Number(e.salary) || 0) < fMinSal) return false;
            if (fAgeCat === "u15" && !(age !== "" && age < 15)) return false;
            if (fAgeCat === "u18" && !(age !== "" && age >= 15 && age < 18)) return false;
            if (fAgeCat === "all_minors" && !(age !== "" && age < 18)) return false;
            if (fAgeCat === "adults" && !(age !== "" && age >= 18)) return false;
            const fIdComp = document.getElementById("rep_idCompFilter")?.value || "الكل";
            if (fIdComp !== "الكل" && typeof window.matchesIdAndDataFilterV86 === "function") {
                if (!window.matchesIdAndDataFilterV86(e, fIdComp)) return false;
            }
            if (fText) {
                const blob = `${e.id} ${e.name} ${e.mainDept} ${e.subDept} ${e.natId} ${e.phone} ${e.custom} ${e.notes}`.toLowerCase();
                if (!blob.includes(fText)) return false;
            }
            return true;
        });

        const filtered = sortReportEmployeesV78(filteredRaw, sortBy, punchMonth);
        currentFilteredReportList = filtered;

        let actCnt = 0, inactCnt = 0, u15 = 0, u18 = 0, punchedCnt = 0, totalHoursAll = 0, totalDaysAll = 0, totalMissAll = 0;
        const salByCurr = {}, advByCurr = {};

        filtered.forEach(e => {
            const st = getStatus(e.endDate), age = calcAge(e.dob);
            const att = window.getEmpAttendanceSummaryV78(e, punchMonth);
            const adv = window.getEmpAdvancesTotalV78(e);
            const c = adv.currency;
            if (st === "على رأس عمله") actCnt++; else inactCnt++;
            if (age !== "" && age < 15) u15++; else if (age !== "" && age >= 15 && age < 18) u18++;
            if (att.hasPunches) punchedCnt++;
            totalHoursAll += att.totalHours;
            totalDaysAll += att.daysPresent;
            totalMissAll += att.missingOutDays;
            salByCurr[c] = (salByCurr[c] || 0) + (Number(e.salary) || 0);
            advByCurr[c] = (advByCurr[c] || 0) + adv.totalDeductions;
        });
        totalHoursAll = Number(totalHoursAll.toFixed(1));

        // بناء عنوان التقرير الديناميكي حسب القالب المختار والفلاتر
        const tplTitleMap = {
            full: "التقرير الشامل المعتمد لكافة موظفي المنشأة",
            punches_summary: `تقرير أصحاب البصمات وإجمالي الساعات والسلف — شهر (${punchMonth})`,
            compact_status: "التقرير المختصر للموظفين (الاسم + ID + الحالة + الأقسام)",
            departments_breakdown: "التقرير الرسمي الشامل للأقسام الرئيسية والفرعية"
        };
        let title = tplTitleMap[v78ActiveReportTemplate] || tplTitleMap.full;
        if (fMain !== "الكل") title += ` — قسم ${fMain}`;
        const repExclLabels = (fSub === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("rep", fMain) : [];
        if (fSub === "__EXCLUDE__") {
            if (repExclLabels.length) title += ` (باستثناء: ${repExclLabels.join("، ")})`;
        } else if (fSub !== "الكل") {
            title += ` (${fSub})`;
        }
        if (fStat !== "الكل") title += ` — ${fStat}`;
        if (fPunch === "has_punches" && v78ActiveReportTemplate !== "punches_summary") title += ` — لديهم بصمات (${punchMonth})`;
        if (fPunch === "no_punches") title += ` — بدون بصمات (${punchMonth})`;
        if (fPunch === "missing_out") title += ` — بصمات ناقصة (${punchMonth})`;
        if (fSS === "insured") title += " — المسجّلون بالتأمينات";
        if (fSS === "uninsured") title += " — غير المسجّلين بالتأمينات";
        if (extraTitle) title += ` (${extraTitle})`;

        const nowStr = getBasmaLocalDateIso();
        const refNo = `REF-HR-${nowStr.replace(/-/g, "")}-${filtered.length}`;

        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
        setTxt("rep_orgHeader", comp.name);
        setTxt("reportDynamicTitle", title);
        setTxt("reportDateSub", nowStr);
        setTxt("rep_refNo", refNo);
        setTxt("v78_sig_owner", pCfg.ownerName || OWNER_NAME);

        const punchLabelMap = { "الكل": "الكل", has_punches: "لديهم بصمات فقط", no_punches: "بدون بصمات", missing_out: "بصمات ناقصة" };
        const filtersBar = document.getElementById("rep_appliedFiltersBar");
        if (filtersBar) {
            filtersBar.innerHTML = `
                <span><b>المنشأة:</b> ${window.escapeHtmlV75(comp.name)} | <b>القسم:</b> (${window.escapeHtmlV75(fMain)}${fSub === '__EXCLUDE__' ? (repExclLabels.length ? ' / الكل باستثناء: ' + window.escapeHtmlV75(repExclLabels.join('، ')) : ' / كل الأقسام الفرعية') : (fSub !== 'الكل' ? ' / ' + window.escapeHtmlV75(fSub) : '')}) | <b>الحالة:</b> (${fStat}) | <b>البصمات (${punchMonth}):</b> (${punchLabelMap[fPunch] || fPunch})</span>
                <span><b>${pCfg.ownerRole || OWNER_ROLE}:</b> ${pCfg.ownerName || OWNER_NAME} (<span dir="ltr" class="num-mono">${pCfg.ownerPhone || OWNER_PHONE}</span>)</span>
            `;
        }

        // تحديث شريط مؤشرات KPI في أعلى التقرير
        setTxt("rep_count", filtered.length);
        setTxt("rep_activeCount", actCnt);
        setTxt("rep_inactiveCount", inactCnt);
        setTxt("rep_u18", u18);
        setTxt("rep_u15", u15);
        setTxt("rep_payroll", v78ActiveReportTemplate === "punches_summary"
            ? `${totalHoursAll} س | سلف: ${formatCurrencyTotalsMapV78(advByCurr)}`
            : formatCurrencyTotalsMapV78(salByCurr));

        const headRow = document.getElementById("reportTableHeadRow");
        const tbody = document.getElementById("reportTableBody");
        const tfoot = document.querySelector("#officialReportTable tfoot");
        const deptDetailHost = document.getElementById("v78DeptDetailSectionsHost");
        if (!headRow || !tbody || !tfoot) return;

        if (deptDetailHost) {
            deptDetailHost.classList.add("hidden");
            deptDetailHost.innerHTML = "";
        }

        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const deptStatsList = [];

        // ---- القالب 2: تقرير أصحاب البصمات وإجمالي الساعات والسلف ----
        if (v78ActiveReportTemplate === "punches_summary") {
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600">الرقم (ID)</th>
                <th class="p-2 border border-slate-600 text-right">اسم الموظف</th>
                <th class="p-2 border border-slate-600">القسم الرئيسي</th>
                <th class="p-2 border border-slate-600">القسم الفرعي</th>
                <th class="p-2 border border-slate-600">أيام الحضور<br><span class="text-[9.5px] opacity-80">(${punchMonth})</span></th>
                <th class="p-2 border border-slate-600">إجمالي الساعات</th>
                <th class="p-2 border border-slate-600">السلف والخصومات</th>
                <th class="p-2 border border-slate-600">حالة البصمات</th>
            `;
            tbody.innerHTML = !filtered.length
                ? `<tr><td colspan="9" class="p-6 text-center font-bold text-slate-600">لا يوجد موظفون لديهم بصمات مسجّلة في شهر (${punchMonth}) وفق الفلاتر الحالية.</td></tr>`
                : filtered.map((e, idx) => {
                    const age = calcAge(e.dob), st = getStatus(e.endDate);
                    const att = window.getEmpAttendanceSummaryV78(e, punchMonth);
                    const adv = window.getEmpAdvancesTotalV78(e);
                    const punchBadge = !att.hasPunches
                        ? `<span class="v78-status-pill-stop">🔴 بلا بصمات</span>`
                        : (att.missingOutDays > 0
                            ? `<span style="display:inline-block;padding:2px 8px;border-radius:99px;background:#fef3c7;color:#92400e;border:1px solid #fcd34d;font-weight:900;font-size:10.5px;">⚠️ ناقصة (${att.missingOutDays})</span>`
                            : `<span class="v78-status-pill-act">✅ مكتملة</span>`);
                    return `
                        <tr class="${getRowColorClass(age, st)} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.mainDept)}</td>
                            <td class="p-2 border border-slate-400 font-semibold">${esc(e.subDept || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-sky-900">${att.daysPresent} يوم</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-emerald-800" style="font-size:13.5px;">${att.totalHours} س</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-rose-700" style="font-size:13px;">${adv.totalDeductions.toLocaleString()} ${esc(adv.currency)}</td>
                            <td class="p-2 border border-slate-400">${punchBadge}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="5" class="p-2.5 border border-slate-600 text-left">الإجمالي العام لتقرير أصحاب البصمات (${filtered.length} موظف):</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-sky-300">${totalDaysAll} يوم</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-emerald-300 text-sm">${totalHoursAll} س</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-amber-300 text-sm">${formatCurrencyTotalsMapV78(advByCurr)}</td>
                    <td class="p-2.5 border border-slate-600 num-mono">ناقص: ${totalMissAll}</td>
                </tr>
            `;

        // ---- القالب 3: التقرير المختصر (الاسم + ID + الحالة + القسم الرئيسي والفرعي) ----
        } else if (v78ActiveReportTemplate === "compact_status") {
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600" style="width:6%;">م</th>
                <th class="p-2 border border-slate-600" style="width:14%;">الرقم (ID)</th>
                <th class="p-2 border border-slate-600 text-right" style="width:30%;">اسم الموظف</th>
                <th class="p-2 border border-slate-600" style="width:18%;">حالة العمل</th>
                <th class="p-2 border border-slate-600" style="width:16%;">القسم الرئيسي</th>
                <th class="p-2 border border-slate-600" style="width:16%;">القسم الفرعي</th>
            `;
            tbody.innerHTML = !filtered.length
                ? `<tr><td colspan="6" class="p-6 text-center font-bold text-slate-600">لا توجد سجلات مطابقة للفلاتر الحالية.</td></tr>`
                : filtered.map((e, idx) => {
                    const age = calcAge(e.dob), st = getStatus(e.endDate);
                    const isAct = st === "على رأس عمله";
                    const stPill = isAct
                        ? `<span class="v78-status-pill-act">✅ على رأس عمله</span>`
                        : `<span class="v78-status-pill-stop">🔴 متوقف عن العمل${e.endDate ? ' (' + esc(e.endDate) + ')' : ''}</span>`;
                    return `
                        <tr class="${getRowColorClass(age, st)} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}</td>
                            <td class="p-2 border border-slate-400">${stPill}</td>
                            <td class="p-2 border border-slate-400 font-extrabold">${esc(e.mainDept)}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.subDept || "—")}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="3" class="p-2.5 border border-slate-600 text-left">ملخص التقرير المختصر: إجمالي الموظفين (${filtered.length})</td>
                    <td class="p-2.5 border border-slate-600 text-emerald-300">نشطون: ${actCnt}</td>
                    <td class="p-2.5 border border-slate-600 text-rose-300">متوقفون: ${inactCnt}</td>
                    <td class="p-2.5 border border-slate-600 text-sky-300">الأقسام: ${new Set(filtered.map(e => e.mainDept)).size}</td>
                </tr>
            `;

        // ---- القالب 4: تقرير الأقسام الرئيسية والفرعية (تجميعي + تفصيلي لكل قسم) ----
        } else if (v78ActiveReportTemplate === "departments_breakdown") {
            const deptNames = Object.keys(comp.departments || {}).filter(d => fMain === "الكل" || d === fMain);
            // إضافة أي قسم موجود لدى الموظفين وغير مدرج بالقائمة
            filtered.forEach(e => { if (e.mainDept && !deptNames.includes(e.mainDept)) deptNames.push(e.mainDept); });

            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600 text-right">القسم الرئيسي</th>
                <th class="p-2 border border-slate-600 text-right">القسم الفرعي</th>
                <th class="p-2 border border-slate-600">إجمالي الكادر</th>
                <th class="p-2 border border-slate-600">على رأس عملهم</th>
                <th class="p-2 border border-slate-600">متوقفون</th>
                <th class="p-2 border border-slate-600">لديهم بصمات (${punchMonth})</th>
                <th class="p-2 border border-slate-600">إجمالي الساعات</th>
                <th class="p-2 border border-slate-600">إجمالي السلف</th>
                <th class="p-2 border border-slate-600">كتلة الرواتب</th>
            `;

            let rowIdx = 0;
            const summaryRowsHtml = [];
            const detailCardsHtml = [];

            deptNames.forEach(mainD => {
                const subSet = new Set(Array.isArray(comp.departments?.[mainD]) ? comp.departments[mainD] : []);
                filtered.filter(e => e.mainDept === mainD).forEach(e => { if (e.subDept) subSet.add(e.subDept); });
                let subList = Array.from(subSet);
                if (fSub === "__EXCLUDE__") {
                    subList = subList.filter(s => !(typeof window.isSubDeptExcludedV80 === "function" && window.isSubDeptExcludedV80("rep", mainD, s)));
                    if (!subList.length) return;
                } else if (fSub !== "الكل") {
                    subList = subList.filter(s => s === fSub);
                    if (!subList.length) return;
                } else if (!subList.length) {
                    subList = ["عام"];
                }

                const mainEmps = filtered.filter(e => e.mainDept === mainD);
                subList.forEach(subD => {
                    const subEmps = mainEmps.filter(e => (e.subDept || "عام") === subD);
                    if (fPunch !== "الكل" && subEmps.length === 0) return;
                    rowIdx++;
                    let sAct = 0, sStop = 0, sPunched = 0, sHours = 0;
                    const sSal = {}, sAdv = {};
                    subEmps.forEach(e => {
                        const st = getStatus(e.endDate);
                        const att = window.getEmpAttendanceSummaryV78(e, punchMonth);
                        const adv = window.getEmpAdvancesTotalV78(e);
                        if (st === "على رأس عمله") sAct++; else sStop++;
                        if (att.hasPunches) sPunched++;
                        sHours += att.totalHours;
                        sSal[adv.currency] = (sSal[adv.currency] || 0) + (Number(e.salary) || 0);
                        sAdv[adv.currency] = (sAdv[adv.currency] || 0) + adv.totalDeductions;
                    });
                    sHours = Number(sHours.toFixed(1));
                    deptStatsList.push({
                        seq: rowIdx,
                        mainDept: mainD,
                        subDept: subD,
                        total: subEmps.length,
                        active: sAct,
                        stopped: sStop,
                        punched: sPunched,
                        hours: sHours,
                        advancesText: formatCurrencyTotalsMapV78(sAdv),
                        salaryText: formatCurrencyTotalsMapV78(sSal)
                    });
                    summaryRowsHtml.push(`
                        <tr class="border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${rowIdx}</td>
                            <td class="p-2 border border-slate-400 text-right font-black text-sky-900" style="color:#0c4a6e !important;font-size:13px !important;">${esc(mainD)}</td>
                            <td class="p-2 border border-slate-400 text-right font-extrabold text-slate-900" style="color:#0f172a !important;font-size:12.5px !important;">${esc(subD)}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black">${subEmps.length}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-emerald-700">${sAct}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-rose-700">${sStop}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-teal-800">${sPunched}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-sky-800">${sHours} س</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-rose-700">${formatCurrencyTotalsMapV78(sAdv)}</td>
                            <td class="p-2 border border-slate-400 num-mono font-extrabold text-slate-900">${formatCurrencyTotalsMapV78(sSal)}</td>
                        </tr>
                    `);
                });

                if (mainEmps.length > 0) {
                    const empRows = mainEmps.map((e, idx) => {
                        const st = getStatus(e.endDate);
                        const att = window.getEmpAttendanceSummaryV78(e, punchMonth);
                        const adv = window.getEmpAdvancesTotalV78(e);
                        const stPill = st === "على رأس عمله"
                            ? `<span class="v78-status-pill-act">✅ على رأس عمله</span>`
                            : `<span class="v78-status-pill-stop">🔴 متوقف</span>`;
                        return `
                            <tr class="${getRowColorClass(calcAge(e.dob), st)} border-b border-slate-300">
                                <td class="p-1.5 border border-slate-300 num-mono font-bold">${idx + 1}</td>
                                <td class="p-1.5 border border-slate-300 rep-id-red">${esc(e.id)}</td>
                                <td class="p-1.5 border border-slate-300 text-right rep-name-green">${esc(e.name)}</td>
                                <td class="p-1.5 border border-slate-300 font-bold">${esc(e.subDept || "—")}</td>
                                <td class="p-1.5 border border-slate-300">${stPill}</td>
                                <td class="p-1.5 border border-slate-300 num-mono font-bold text-sky-900">${att.totalHours} س (${att.daysPresent} ي)</td>
                                <td class="p-1.5 border border-slate-300 num-mono font-bold text-rose-700">${adv.totalDeductions.toLocaleString()} ${esc(adv.currency)}</td>
                            </tr>
                        `;
                    }).join("");

                    detailCardsHtml.push(`
                        <div class="v78-dept-detail-card">
                            <div class="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-300">
                                <div class="text-sm font-black text-sky-900">🏢 القسم الرئيسي: ${esc(mainD)}</div>
                                <div class="text-xs font-extrabold text-slate-700">عدد الموظفين: <b class="num-mono">${mainEmps.length}</b> | نشط: <b class="num-mono text-emerald-700">${mainEmps.filter(x => getStatus(x.endDate) === "على رأس عمله").length}</b></div>
                            </div>
                            <div class="overflow-x-auto">
                                <table class="w-full text-xs text-center border-collapse border border-slate-400">
                                    <thead>
                                        <tr class="bg-slate-800 text-white">
                                            <th class="p-1.5 border border-slate-600">م</th>
                                            <th class="p-1.5 border border-slate-600">ID</th>
                                            <th class="p-1.5 border border-slate-600 text-right">اسم الموظف</th>
                                            <th class="p-1.5 border border-slate-600">القسم الفرعي</th>
                                            <th class="p-1.5 border border-slate-600">الحالة</th>
                                            <th class="p-1.5 border border-slate-600">ساعات (${punchMonth})</th>
                                            <th class="p-1.5 border border-slate-600">السلف والخصومات</th>
                                        </tr>
                                    </thead>
                                    <tbody>${empRows}</tbody>
                                </table>
                            </div>
                        </div>
                    `);
                }
            });

            tbody.innerHTML = summaryRowsHtml.length
                ? summaryRowsHtml.join("")
                : `<tr><td colspan="10" class="p-6 text-center font-bold text-slate-600">لا توجد أقسام مطابقة للفلاتر الحالية.</td></tr>`;

            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="3" class="p-2.5 border border-slate-600 text-left">الإجمالي العام للأقسام الرئيسية والفرعية:</td>
                    <td class="p-2.5 border border-slate-600 num-mono">${filtered.length}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-emerald-300">${actCnt}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-rose-300">${inactCnt}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-teal-300">${punchedCnt}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-sky-300">${totalHoursAll} س</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-amber-300">${formatCurrencyTotalsMapV78(advByCurr)}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-sky-200">${formatCurrencyTotalsMapV78(salByCurr)}</td>
                </tr>
            `;

            if (deptDetailHost && detailCardsHtml.length) {
                deptDetailHost.innerHTML = `
                    <div class="pt-3">
                        <h3 class="text-sm font-black text-sky-900 mb-3 border-r-4 border-sky-700 pr-3">📑 الكشف التفصيلي للموظفين حسب كل قسم رئيسي وفرعي</h3>
                        ${detailCardsHtml.join("")}
                    </div>
                `;
                deptDetailHost.classList.remove("hidden");
            }

        // ---- القالب 1: التقرير الشامل الكامل ----
        } else {
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600">${L('id')}</th>
                <th class="p-2 border border-slate-600 text-right">${L('name')}</th>
                <th class="p-2 border border-slate-600">${L('mainDept')}</th>
                <th class="p-2 border border-slate-600">${L('subDept')}</th>
                <th class="p-2 border border-slate-600">${L('natId')}</th>
                <th class="p-2 border border-slate-600">${L('phone')}</th>
                <th class="p-2 border border-slate-600">${L('dob')}</th>
                <th class="p-2 border border-slate-600">العمر</th>
                <th class="p-2 border border-slate-600">${L('hireDate')}</th>
                <th class="p-2 border border-slate-600">${L('endDate')}</th>
                <th class="p-2 border border-slate-600">الحالة</th>
                <th class="p-2 border border-slate-600">${L('shift')}</th>
                <th class="p-2 border border-slate-600">${L('salary')}</th>
                <th class="p-2 border border-slate-600">${L('custom')}</th>
            `;
            tbody.innerHTML = !filtered.length
                ? `<tr><td colspan="15" class="p-6 text-center font-bold text-slate-600">لا توجد سجلات مطابقة للفلاتر الحالية.</td></tr>`
                : filtered.map((e, idx) => {
                    const age = calcAge(e.dob), st = getStatus(e.endDate);
                    const ssNote = e.socialSecurityRegistered
                        ? `<div class="rep-sub-note" style="color:#0369a1 !important;">🛡️ تأمينات${e.socialSecurityNumber ? ': ' + esc(e.socialSecurityNumber) : ''}</div>`
                        : "";
                    return `
                        <tr class="${getRowColorClass(age, st)} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}${ssNote}</td>
                            <td class="p-2 border border-slate-400 font-semibold">${esc(e.mainDept)}</td>
                            <td class="p-2 border border-slate-400">${esc(e.subDept || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono">${esc(e.natId || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono">${esc(e.phone || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono">${esc(e.dob || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold">${age !== "" ? age + " سنة" : "—"}</td>
                            <td class="p-2 border border-slate-400 num-mono">${esc(e.hireDate || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono">${esc(e.endDate || "—")}</td>
                            <td class="p-2 border border-slate-400 font-bold">${st}</td>
                            <td class="p-2 border border-slate-400">${esc(e.shift || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono font-extrabold">${(Number(e.salary) || 0).toLocaleString()} ${esc(e.currency || "ل.س")}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.custom || "—")}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="13" class="p-2.5 border border-slate-600 text-left">الإجمالي العام للرواتب (${filtered.length} موظف):</td>
                    <td colspan="2" id="rep_footerTotalSal" class="p-2.5 border border-slate-600 num-mono text-sky-300 text-sm">${formatCurrencyTotalsMapV78(salByCurr)}</td>
                </tr>
            `;
        }

        v78LastReportContext = {
            template: v78ActiveReportTemplate,
            month: punchMonth,
            title,
            refNo,
            dateStr: nowStr,
            list: filtered,
            deptStats: deptStatsList,
            totals: { actCnt, inactCnt, u15, u18, punchedCnt, totalHoursAll, totalDaysAll, totalMissAll, salByCurr, advByCurr }
        };
    };

    // تحديث زر إعادة ضبط فلاتر التقارير ليشمل فلاتر v78
    const _v78OrigResetRep = window.resetReportFilters;
    window.resetReportFilters = function() {
        ["rep_mainDept", "rep_subDept", "rep_status", "rep_ageCat", "rep_shift", "rep_ssFilter", "rep_punchFilter"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = "الكل";
        });
        const sortEl = document.getElementById("rep_sortBy");
        if (sortEl) sortEl.value = "id_asc";
        const pmEl = document.getElementById("rep_punchMonth");
        if (pmEl) pmEl.value = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        if (typeof populateSubDeptDropdown === "function") populateSubDeptDropdown("rep_mainDept", "rep_subDept", true);
        ["rep_minSal", "rep_text", "rep_extraTitle"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = "";
        });
        window.generateCustomReport();
    };

    // ==================== (3) طباعة PDF / A4 احترافية نظيفة 100% لجميع قوالب مركز التقارير ====================
    window.printOfficialReportV78 = function() {
        window.generateCustomReport();
        const ctx = v78LastReportContext;
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const orientation = (ctx.template === "compact_status" || ctx.template === "punches_summary") ? "portrait" : "landscape";

        const tblClone = document.getElementById("officialReportTable")?.cloneNode(true);
        if (!tblClone) return;
        tblClone.className = "pro-rep";
        tblClone.removeAttribute("id");
        // تنظيف ألوان الصفوف داخل ترويسة الجدول لضمان تباين مثالي
        const detailHost = document.getElementById("v78DeptDetailSectionsHost");
        let extraDetailsHtml = "";
        if (ctx.template === "departments_breakdown" && detailHost && !detailHost.classList.contains("hidden")) {
            const dClone = detailHost.cloneNode(true);
            dClone.querySelectorAll("table").forEach(t => { t.className = "pro-rep"; });
            dClone.querySelectorAll(".v78-dept-detail-card").forEach(c => { c.className = "dept-block-box"; });
            extraDetailsHtml = dClone.innerHTML;
        }

        const kpiCardsHtml = ctx.template === "punches_summary"
            ? `
                <div class="kpi-print-grid">
                    <div class="kpi-print-box"><span>عدد أصحاب البصمات</span><b>${ctx.list.length} موظف</b></div>
                    <div class="kpi-print-box"><span>إجمالي أيام الحضور</span><b>${ctx.totals.totalDaysAll} يوم</b></div>
                    <div class="kpi-print-box"><span>إجمالي الساعات الكلي</span><b style="color:#15803d;">${ctx.totals.totalHoursAll} ساعة</b></div>
                    <div class="kpi-print-box"><span>إجمالي السلف والخصومات</span><b style="color:#dc2626;">${formatCurrencyTotalsMapV78(ctx.totals.advByCurr)}</b></div>
                    <div class="kpi-print-box"><span>بصمات ناقصة</span><b>${ctx.totals.totalMissAll}</b></div>
                </div>
            `
            : `
                <div class="kpi-print-grid">
                    <div class="kpi-print-box"><span>إجمالي السجلات</span><b>${ctx.list.length}</b></div>
                    <div class="kpi-print-box"><span>على رأس عملهم</span><b style="color:#15803d;">${ctx.totals.actCnt}</b></div>
                    <div class="kpi-print-box"><span>متوقفون عن العمل</span><b style="color:#dc2626;">${ctx.totals.inactCnt}</b></div>
                    <div class="kpi-print-box"><span>لديهم بصمات (${ctx.month})</span><b>${ctx.totals.punchedCnt}</b></div>
                    <div class="kpi-print-box"><span>إجمالي الرواتب</span><b>${formatCurrencyTotalsMapV78(ctx.totals.salByCurr)}</b></div>
                </div>
            `;

        const stampHtml = typeof RED_OFFICIAL_HR_STAMP_HTML !== "undefined"
            ? RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")
            : "";

        const bodyHtml = `
            <div class="doc-hdr" style="border-bottom:3px solid #0c274d;padding-bottom:8px;margin-bottom:8px;">
                <div style="border-right:4px solid #0284c7;padding-right:10px;">
                    <div style="font-size:11px;font-weight:900;color:#0369a1;">${esc(pCfg.platformName || "منصة بصمة")} — ${esc(comp.name)}</div>
                    <h1 style="font-size:16px;margin:2px 0 3px;">${esc(ctx.title)}</h1>
                    <div style="font-size:10px;font-weight:800;color:#334155;">إعداد واعتماد: <b>${esc(pCfg.ownerName || OWNER_NAME)}</b> — ${esc(pCfg.ownerRole || OWNER_ROLE)} | هاتف: <span dir="ltr">${esc(pCfg.ownerPhone || OWNER_PHONE)}</span></div>
                </div>
                <div style="text-align:left;font-size:10px;font-weight:800;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;line-height:1.7;">
                    <div>الرقم المرجعي: <b style="color:#0369a1;">${esc(ctx.refNo)}</b></div>
                    <div>تاريخ الإصدار: <b>${esc(ctx.dateStr)}</b></div>
                    <div>دورة الحركات: <b>${esc(ctx.month)}</b></div>
                </div>
            </div>
            ${kpiCardsHtml}
            ${tblClone.outerHTML}
            ${extraDetailsHtml}
            <div class="doc-ftr" style="margin-top:16px;padding-top:10px;align-items:center;">
                <div style="text-align:center;">
                    <div>مدير الموارد البشرية (HR): <b>${esc(pCfg.ownerName || OWNER_NAME)}</b></div>
                    <div style="width:140px;height:52px;margin:4px auto 0;">${stampHtml}</div>
                </div>
                <div style="text-align:center;">تدقيق المحاسبة والمالية<br><br>.................................</div>
                <div style="text-align:center;">اعتماد الإدارة العامة والختم<br><br>.................................</div>
            </div>
        `;

        openCleanPrintDocument(ctx.title.replace(/[\\/:*?"<>|]/g, "-"), orientation, bodyHtml);
    };

    // ==================== (4) تصدير Excel احترافي متطابق لكل قالب من القوالب الأربعة (الاسم أخضر كبير + ID أحمر كبير) ====================
    window.exportOfficialReportExcelV78 = async function() {
        window.generateCustomReport();
        const ctx = v78LastReportContext;
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const workbook = new ExcelJS.Workbook();
        workbook.creator = `${pCfg.ownerName || OWNER_NAME} - ${pCfg.ownerRole || OWNER_ROLE}`;

        const styleHeaderBanner = (ws, colCount, colLetter, titleText, subText, headers) => {
            const r1 = ws.addRow([titleText]);
            r1.height = 30;
            ws.mergeCells(`A1:${colLetter}1`);
            r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
            r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF7DD3FC" } };
            r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

            const r2 = ws.addRow([subText]);
            r2.height = 22;
            ws.mergeCells(`A2:${colLetter}2`);
            r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
            r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

            const r3 = ws.addRow(headers);
            r3.height = 26;
            r3.eachCell(cell => {
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
                cell.font = { name: "Arial", size: 10.5, bold: true, color: { argb: "FFFFFFFF" } };
                cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
                cell.border = { top: { style: "thin", color: { argb: "FF0C4A6E" } }, bottom: { style: "medium", color: { argb: "FF0C4A6E" } }, left: { style: "thin", color: { argb: "FF0C4A6E" } }, right: { style: "thin", color: { argb: "FF0C4A6E" } } };
            });
        };

        const applyDataRowStyle = (row, idx, status, idCol, nameCol, numCols = []) => {
            row.height = 24;
            const bg = status === "متوقف عن العمل" ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
            row.eachCell({ includeEmpty: true }, (cell, cNum) => {
                let colArgb = status === "متوقف عن العمل" ? "FF9F1239" : "FF0F172A";
                let sz = 10.5;
                let isBold = [1, idCol, nameCol].includes(cNum);
                if (cNum === idCol) { colArgb = "FFDC2626"; sz = 12.5; isBold = true; }
                else if (cNum === nameCol) { colArgb = "FF15803D"; sz = 12.5; isBold = true; }
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
                cell.font = { name: "Arial", size: sz, bold: isBold, color: { argb: colArgb } };
                cell.alignment = { horizontal: cNum === nameCol ? "right" : "center", vertical: "middle" };
                cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                if (numCols.includes(cNum)) cell.numFmt = "#,##0";
            });
        };

        if (ctx.template === "punches_summary") {
            const ws = workbook.addWorksheet("أصحاب_البصمات_والساعات_والسلف", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            ws.columns = [
                { width: 7 }, { width: 15 }, { width: 30 }, { width: 18 },
                { width: 20 }, { width: 14 }, { width: 16 }, { width: 18 }, { width: 14 }, { width: 16 }
            ];
            styleHeaderBanner(
                ws, 10, "J",
                `${comp.name} — ${ctx.title}`,
                `عدد الموظفين: ${ctx.list.length} | مجموع الأيام: ${ctx.totals.totalDaysAll} | إجمالي الساعات: ${ctx.totals.totalHoursAll} س | إجمالي السلف: ${formatCurrencyTotalsMapV78(ctx.totals.advByCurr)}`,
                ["م", "الرقم (ID)", "اسم الموظف", "القسم الرئيسي", "القسم الفرعي", "أيام الحضور", "إجمالي الساعات", "السلف والخصومات", "العملة", "حالة البصمات"]
            );
            ctx.list.forEach((e, idx) => {
                const att = window.getEmpAttendanceSummaryV78(e, ctx.month);
                const adv = window.getEmpAdvancesTotalV78(e);
                const pStat = !att.hasPunches ? "بلا بصمات" : (att.missingOutDays > 0 ? `ناقصة (${att.missingOutDays})` : "مكتملة");
                const row = ws.addRow([idx + 1, e.id, e.name, e.mainDept, e.subDept || "", att.daysPresent, att.totalHours, adv.totalDeductions, adv.currency, pStat]);
                applyDataRowStyle(row, idx, getStatus(e.endDate), 2, 3, [8]);
            });
            const fRow = ws.addRow(["", "", `الإجمالي العام (${ctx.list.length} موظف):`, "", "", ctx.totals.totalDaysAll, ctx.totals.totalHoursAll, formatCurrencyTotalsMapV78(ctx.totals.advByCurr), "", `ناقص: ${ctx.totals.totalMissAll}`]);
            fRow.height = 26;
            fRow.eachCell(c => {
                c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
                c.font = { name: "Arial", size: 11, bold: true, color: { argb: "FFFDE047" } };
                c.alignment = { horizontal: "center", vertical: "middle" };
            });

        } else if (ctx.template === "compact_status") {
            const ws = workbook.addWorksheet("التقرير_المختصر_للموظفين", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            ws.columns = [{ width: 7 }, { width: 15 }, { width: 32 }, { width: 22 }, { width: 20 }, { width: 22 }];
            styleHeaderBanner(
                ws, 6, "F",
                `${comp.name} — ${ctx.title}`,
                `إجمالي السجلات: ${ctx.list.length} | على رأس عملهم: ${ctx.totals.actCnt} | متوقفون: ${ctx.totals.inactCnt} | تاريخ الإصدار: ${ctx.dateStr}`,
                ["م", "الرقم (ID)", "اسم الموظف", "حالة العمل", "القسم الرئيسي", "القسم الفرعي"]
            );
            ctx.list.forEach((e, idx) => {
                const st = getStatus(e.endDate);
                const row = ws.addRow([idx + 1, e.id, e.name, st === "على رأس عمله" ? "على رأس عمله" : `متوقف عن العمل${e.endDate ? ' (' + e.endDate + ')' : ''}`, e.mainDept, e.subDept || ""]);
                applyDataRowStyle(row, idx, st, 2, 3, []);
            });

        } else if (ctx.template === "departments_breakdown") {
            const ws1 = workbook.addWorksheet("ملخص_الأقسام_والفرعية", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            ws1.columns = [{ width: 7 }, { width: 22 }, { width: 24 }, { width: 13 }, { width: 13 }, { width: 12 }, { width: 15 }, { width: 15 }, { width: 20 }, { width: 22 }];
            styleHeaderBanner(
                ws1, 10, "J",
                `${comp.name} — ${ctx.title}`,
                `إجمالي الكادر: ${ctx.list.length} | نشط: ${ctx.totals.actCnt} | متوقف: ${ctx.totals.inactCnt} | ساعات (${ctx.month}): ${ctx.totals.totalHoursAll} س`,
                ["م", "القسم الرئيسي", "القسم الفرعي", "إجمالي الكادر", "على رأس عملهم", "متوقفون", `لديهم بصمات (${ctx.month})`, "إجمالي الساعات", "إجمالي السلف", "كتلة الرواتب"]
            );
            ctx.deptStats.forEach((d, idx) => {
                const row = ws1.addRow([d.seq, d.mainDept, d.subDept, d.total, d.active, d.stopped, d.punched, d.hours, d.advancesText, d.salaryText]);
                row.height = 23;
                row.eachCell((c, cn) => {
                    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF" } };
                    c.font = { name: "Arial", size: cn === 2 ? 11.5 : 10, bold: [1, 2, 3, 4].includes(cn), color: { argb: cn === 2 ? "FF0C4A6E" : "FF0F172A" } };
                    c.alignment = { horizontal: [2, 3].includes(cn) ? "right" : "center", vertical: "middle" };
                    c.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                });
            });

            const ws2 = workbook.addWorksheet("تفصيل_الموظفين_حسب_القسم", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            ws2.columns = [{ width: 7 }, { width: 15 }, { width: 30 }, { width: 20 }, { width: 22 }, { width: 18 }, { width: 15 }, { width: 18 }];
            styleHeaderBanner(
                ws2, 8, "H",
                `${comp.name} — تفصيل الموظفين حسب الأقسام الرئيسية والفرعية`,
                `إجمالي السجلات: ${ctx.list.length} | تاريخ الإصدار: ${ctx.dateStr}`,
                ["م", "الرقم (ID)", "اسم الموظف", "القسم الرئيسي", "القسم الفرعي", "حالة العمل", `ساعات (${ctx.month})`, "السلف والخصومات"]
            );
            const sortedByDept = sortReportEmployeesV78(ctx.list, "dept_sub", ctx.month);
            sortedByDept.forEach((e, idx) => {
                const st = getStatus(e.endDate);
                const att = window.getEmpAttendanceSummaryV78(e, ctx.month);
                const adv = window.getEmpAdvancesTotalV78(e);
                const row = ws2.addRow([idx + 1, e.id, e.name, e.mainDept, e.subDept || "", st, att.totalHours, adv.totalDeductions]);
                applyDataRowStyle(row, idx, st, 2, 3, [8]);
            });

        } else {
            addFormattedSheetToExcelJS(workbook, "التقرير_الرسمي_الشامل", ctx.title, ctx.list);
        }

        const buf = await workbook.xlsx.writeBuffer();
        const safeTitle = ctx.title.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 75);
        triggerBufferDownload(buf, `${safeTitle}_${ctx.dateStr}.xlsx`);
        showToast("📥 تم تصدير التقرير الاحترافي إلى Excel (الاسم أخضر كبير + ID أحمر كبير)");
    };
    window.exportStyledReportExcel = window.exportOfficialReportExcelV78;

    // ترقية exportPayrollExcel المباشر ليطابق الألوان الموحدة (الاسم أخضر كبير + ID أحمر كبير) والعملات الصحيحة والشهر الفعلي
    window.exportPayrollExcel = async function() {
        const workbook = new ExcelJS.Workbook();
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        workbook.creator = `${pCfg.ownerName || OWNER_NAME} - ${pCfg.ownerRole || OWNER_ROLE}`;
        const ws = workbook.addWorksheet("مسير_الرواتب_الرسمي", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });

        ws.columns = [
            { width: 6 }, { width: 15 }, { width: 30 }, { width: 18 },
            { width: 16 }, { width: 14 }, { width: 15 }, { width: 14 },
            { width: 16 }, { width: 14 }, { width: 16 }, { width: 15 },
            { width: 16 }, { width: 19 }, { width: 12 }
        ];

        const period = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        const list = getFilteredPayrollEmployees();

        const r1 = ws.addRow([`${comp.name} — مسير الرواتب الشهرية وساعات الدوام والإضافي والسلف (${period}) | ${pCfg.ownerRole || OWNER_ROLE}: ${pCfg.ownerName || OWNER_NAME}`]);
        r1.height = 30; ws.mergeCells("A1:O1");
        r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
        r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF7DD3FC" } };
        r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r2 = ws.addRow([`معيار الدوام الكامل: 208 ساعات / 30 يوم | الإضافي × 1.5 | عدد الموظفين بالمسير: ${list.length}`]);
        r2.height = 22; ws.mergeCells("A2:O2");
        r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
        r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r3 = ws.addRow([
            "م", "الرقم (ID)", "اسم الموظف", "القسم", "الراتب الأساسي",
            "أجر الوحدة", "الدوام الفعلي", "وحدات الإضافي",
            "مبلغ الإضافي (1.5x)", "نقص الدوام", "حسم النقص",
            "مكافآت إضافية", "السلف والخصومات", "صافي الراتب المستحق", "العملة"
        ]);
        r3.height = 26;
        r3.eachCell(cell => {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        });

        const netByCurr = {};
        list.forEach((e, idx) => {
            const p = calculateEmployeePayroll(e);
            const c = p.currency || e.currency || "ل.س قديم";
            netByCurr[c] = (netByCurr[c] || 0) + p.netSalary;
            const row = ws.addRow([
                idx + 1, e.id, e.name, e.mainDept, p.base, p.unitRate || p.hourlyRate,
                `${p.workedUnits !== undefined ? p.workedUnits : p.workedHours} ${p.unitLabel || "س"}`,
                p.overtimeUnits !== undefined ? p.overtimeUnits : p.overtimeHours,
                p.overtimePay,
                p.shortageUnits !== undefined ? p.shortageUnits : p.shortageHours,
                p.shortageDed, p.bonus, p.manualDed, p.netSalary, c
            ]);
            row.height = 24;
            const bg = getStatus(e.endDate) === "متوقف عن العمل" ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
            row.eachCell((cell, colNum) => {
                let colArgb = "FF0F172A", sz = 10;
                if (colNum === 2) { colArgb = "FFDC2626"; sz = 12.5; }
                else if (colNum === 3) { colArgb = "FF15803D"; sz = 12.5; }
                else if (colNum === 14) { colArgb = "FF92400E"; sz = 11; }
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
                cell.font = { name: "Arial", size: sz, bold: [1, 2, 3, 5, 13, 14].includes(colNum), color: { argb: colArgb } };
                cell.alignment = { horizontal: colNum === 3 ? "right" : "center", vertical: "middle" };
                cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                if ([5, 6, 9, 11, 12, 13, 14].includes(colNum)) cell.numFmt = "#,##0";
            });
        });

        const footRow = ws.addRow(["", "", `إجمالي صافي الرواتب المستحقة (${list.length} موظف):`, "", "", "", "", "", "", "", "", "", "", formatCurrencyTotalsMapV78(netByCurr), ""]);
        footRow.height = 26;
        footRow.eachCell((c, colNum) => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
            c.font = { name: "Arial", size: 11, bold: true, color: { argb: colNum === 14 ? "FFFDE047" : "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle" };
        });

        const buf = await workbook.xlsx.writeBuffer();
        triggerBufferDownload(buf, `مسير_رواتب_${comp.name.replace(/[\\/:*?"<>|]/g, "-")}_${period}.xlsx`);
        showToast("📥 تم تصدير مسير الرواتب الرسمي إلى Excel بنجاح");
    };

    // ==================== (5) إضافة زر فلتر «🕒 لديهم بصمات فقط» و «📋 تقرير البصمات والساعات والسلف» لأشرطة الفرز العامة ====================
    let v78SortBarPunchesOnly = false;
    window.toggleSortBarPunchesOnlyV78 = function() {
        v78SortBarPunchesOnly = !v78SortBarPunchesOnly;
        document.querySelectorAll(".v78-punch-filter-pill").forEach(btn => {
            btn.classList.toggle("active-sort", v78SortBarPunchesOnly);
        });
        applyPunchesFilterToVisibleTablesV78();
        showToast(v78SortBarPunchesOnly ? "🕒 تم تصفية الجدول على أصحاب البصمات بالحركات فقط" : "📋 تم عرض جميع الموظفين");
    };

    function applyPunchesFilterToVisibleTablesV78() {
        const ym = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        ["masterTableBody", "payrollTableBody", "dashboardQuickTable"].forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb) return;
            tb.querySelectorAll("tr").forEach(tr => {
                if (!v78SortBarPunchesOnly) {
                    if (tr.dataset.v78HiddenByPunch === "1") {
                        tr.style.display = "";
                        delete tr.dataset.v78HiddenByPunch;
                    }
                    return;
                }
                const idCell = tr.querySelector("td:nth-child(2)");
                if (!idCell) return;
                const eid = idCell.textContent.trim();
                const emp = (curComp().employees || []).find(e => String(e.id).trim() === eid);
                if (!emp) return;
                const hasP = window.getEmpAttendanceSummaryV78(emp, ym).hasPunches;
                if (!hasP) {
                    tr.style.display = "none";
                    tr.dataset.v78HiddenByPunch = "1";
                } else if (tr.dataset.v78HiddenByPunch === "1") {
                    tr.style.display = "";
                    delete tr.dataset.v78HiddenByPunch;
                }
            });
        });
    }

    function injectPunchesSortToolsV78() {
        if (sessionRole !== "hr") return;
        document.querySelectorAll(".basma-universal-sort-bar").forEach(bar => {
            if (bar.querySelector(".v78-punch-filter-pill")) return;
            const pillsHost = bar.querySelector(".sort-pills-scroll") || bar;
            pillsHost.insertAdjacentHTML("beforeend", `
                <button type="button" onclick="toggleSortBarPunchesOnlyV78()" class="sort-pill-btn v78-punch-filter-pill ${v78SortBarPunchesOnly ? 'active-sort' : ''}" title="تصفية الجدول على الموظفين الذين لديهم بصمات في الحركات فقط">🕒 لديهم بصمات فقط</button>
                <button type="button" onclick="openPunchesSummaryReportQuickV78()" class="sort-pill-btn" style="border-color:#0d9488;color:#0f766e !important;" title="فتح تقرير أصحاب البصمات والساعات والسلف مباشرة">📑 تقرير أصحاب البصمات</button>
            `);
        });
        applyPunchesFilterToVisibleTablesV78();
    }

    const _v78OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureReportsCenterUIV78();
        const res = _v78OrigRenderAll.apply(this, arguments);
        injectPunchesSortToolsV78();
        return res;
    };

    setTimeout(() => {
        ensureReportsCenterUIV78();
        injectPunchesSortToolsV78();
    }, 300);


    // ==================== 79. حزمة الترقية v79: تطوير الطباعة الاقتصادية للحركات (الحالة + البصمات + نمط 4 + Excel) + خيارات وقوالب تقارير احترافية جديدة ====================

    // -------------------- (أ) محرك تصفية وفرز الطباعة الاقتصادية الموحّد --------------------
    function getEconFilteredEmployeesV79() {
        const ym = document.getElementById("ep_monthSel")?.value || document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        const deptF = document.getElementById("ep_deptSel")?.value || "الكل";
        const subDeptF = document.getElementById("ep_subDeptSel")?.value || "الكل";
        const statusF = document.getElementById("ep_statusSel")?.value || "على رأس عمله";
        const punchF = document.getElementById("ep_punchSel")?.value || "has_punches";
        const sortBy = document.getElementById("ep_sortBy")?.value || "dept_sub_name";
        const excOnly = document.getElementById("ep_exceptionsOnly")?.checked || false;

        let emps = (curComp().employees || []).filter(e => {
            const st = getStatus(e.endDate);
            if (statusF !== "الكل" && st !== statusF) return false;
            if (deptF !== "الكل" && e.mainDept !== deptF) return false;
            if (subDeptF === "__EXCLUDE__") {
                if (typeof window.isSubDeptExcludedV80 === "function" && window.isSubDeptExcludedV80("ep", e.mainDept, e.subDept)) return false;
            } else if (subDeptF !== "الكل" && (e.subDept || "عام") !== subDeptF) return false;

            const att = window.getEmpAttendanceSummaryV78(e, ym);
            if (punchF === "has_punches" && !att.hasPunches) return false;
            if (punchF === "no_punches" && att.hasPunches) return false;
            if (punchF === "missing_out" && att.missingOutDays <= 0) return false;

            const idCompF = document.getElementById("ep_idCompFilter")?.value || "الكل";
            if (idCompF !== "الكل" && typeof window.matchesIdAndDataFilterV86 === "function") {
                if (!window.matchesIdAndDataFilterV86(e, idCompF)) return false;
            }
            if (excOnly) {
                if (!att.hasPunches) return true;
                return att.missingOutDays > 0 || att.totalHours < 180;
            }
            return true;
        });

        // الفرز الاحترافي
        emps = [...emps];
        if (sortBy === "id_photo_first" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            emps.sort((a, b) => {
                const ea = window.evaluateEmpDocsAndDataV86(a), eb = window.evaluateEmpDocsAndDataV86(b);
                if (ea.hasIdPhoto !== eb.hasIdPhoto) return eb.hasIdPhoto ? 1 : -1;
                return (eb.pct - ea.pct) || String(a.name || "").localeCompare(String(b.name || ""), "ar");
            });
        } else if (sortBy === "no_id_first" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            emps.sort((a, b) => {
                const ea = window.evaluateEmpDocsAndDataV86(a), eb = window.evaluateEmpDocsAndDataV86(b);
                if (ea.hasIdPhoto !== eb.hasIdPhoto) return ea.hasIdPhoto ? 1 : -1;
                return (ea.pct - eb.pct) || String(a.name || "").localeCompare(String(b.name || ""), "ar");
            });
        } else if (sortBy === "completeness_desc" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            emps.sort((a, b) => (window.evaluateEmpDocsAndDataV86(b).pct - window.evaluateEmpDocsAndDataV86(a).pct) || String(a.name || "").localeCompare(String(b.name || ""), "ar"));
        } else if (sortBy === "completeness_asc" && typeof window.evaluateEmpDocsAndDataV86 === "function") {
            emps.sort((a, b) => (window.evaluateEmpDocsAndDataV86(a).pct - window.evaluateEmpDocsAndDataV86(b).pct) || String(a.name || "").localeCompare(String(b.name || ""), "ar"));
        } else if (sortBy === "hours_desc") {
            emps.sort((a, b) => window.getEmpAttendanceSummaryV78(b, ym).totalHours - window.getEmpAttendanceSummaryV78(a, ym).totalHours);
        } else if (sortBy === "status_dept") {
            emps.sort((a, b) => {
                const sa = getStatus(a.endDate) === "على رأس عمله" ? 0 : 1;
                const sb = getStatus(b.endDate) === "على رأس عمله" ? 0 : 1;
                if (sa !== sb) return sa - sb;
                const dm = String(a.mainDept || "").localeCompare(String(b.mainDept || ""), "ar");
                if (dm !== 0) return dm;
                return String(a.name || "").localeCompare(String(b.name || ""), "ar");
            });
        } else {
            emps = sortEmpsForPrint(emps, sortBy);
        }

        return { emps, ym, deptF, subDeptF, statusF, punchF, sortBy, excOnly };
    }

    window.refreshEconLiveSummaryV79 = function() {
        const box = document.getElementById("ep_liveMatchBadge");
        if (!box) return;
        const { emps, ym } = getEconFilteredEmployeesV79();
        let act = 0, stop = 0, withP = 0, totH = 0;
        emps.forEach(e => {
            if (getStatus(e.endDate) === "على رأس عمله") act++; else stop++;
            const att = window.getEmpAttendanceSummaryV78(e, ym);
            if (att.hasPunches) withP++;
            totH += att.totalHours;
        });
        totH = Number(totH.toFixed(1));
        if (!emps.length) {
            box.innerHTML = `<span class="text-rose-700 font-black">⚠️ لا يوجد موظفون مطابقون للفلاتر الحالية في شهر (${ym}) — جرّب تغيير حالة العمل أو فلتر البصمات.</span>`;
            return;
        }
        box.innerHTML = `
            <span class="text-emerald-800">✅ جاهز للطباعة: <b class="num-mono text-sm">${emps.length}</b> موظف</span>
            <span class="opacity-50">|</span>
            <span>نشط: <b class="num-mono text-emerald-700">${act}</b></span>
            <span>متوقف: <b class="num-mono text-rose-700">${stop}</b></span>
            <span>ببصمات: <b class="num-mono text-teal-800">${withP}</b></span>
            <span>إجمالي الساعات: <b class="num-mono text-sky-800">${totH} س</b></span>
        `;
    };

    window.selectEconPrintMode = function(mode) {
        selectedEconPrintMode = mode;
        ["matrix_hours", "matrix_inout", "quad_cards", "summary_hours_adv"].forEach(m => {
            document.getElementById("econCard_" + m)?.classList.toggle("econ-active", m === mode);
        });
    };

    window.openEconomicalAttendancePrintModal = function() {
        if (sessionRole === "dept_head") return;
        ensureV10AttendanceFields();
        const curM = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        const monthsSet = new Set([curM]);
        (curComp().employees || []).forEach(e => Object.keys(e.monthlyAttendance || {}).forEach(m => monthsSet.add(m)));
        const months = Array.from(monthsSet).sort().reverse();
        const depts = Object.keys(curComp().departments || {});

        document.getElementById("econPrintAttModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="econPrintAttModal" class="fixed inset-0 z-[9995] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-4xl w-full p-6 text-right space-y-4 border-2 border-teal-500 max-h-[93vh] overflow-y-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black text-teal-800">🖨️ محرك الطباعة الاقتصادية الاحترافية لحركات الدوام</h3>
                            <p class="text-xs font-bold opacity-80">تحكم كامل بحالة الموظف (على رأس عمله / متوقف / الكل) + فلتر البصمات + الاسم بالأخضر الكبير وID بالأحمر الكبير</p>
                        </div>
                        <button type="button" onclick="document.getElementById('econPrintAttModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>

                    <!-- الصف الأول: الشهر + القسم الرئيسي + القسم الفرعي -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1">📅 الشهر المطلوب طباعته:</label>
                            <select id="ep_monthSel" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input num-mono font-bold">
                                ${months.map(m => `<option value="${m}" ${m === curM ? 'selected' : ''}>${m}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">🏢 القسم الرئيسي:</label>
                            <select id="ep_deptSel" onchange="populateEpSubDepts(); refreshEconLiveSummaryV79();" class="w-full lux-input font-bold">
                                <option value="الكل">كل الأقسام الرئيسية</option>
                                ${depts.map(d => `<option value="${d}">${d}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">📂 القسم الفرعي:</label>
                            <select id="ep_subDeptSel" onchange="onEpSubDeptChangeV80()" class="w-full lux-input font-bold">
                                <option value="الكل">كل الأقسام الفرعية</option>
                                <option value="__EXCLUDE__">🚫 كل الأقسام الفرعية باستثناء... (اختيار متعدد)</option>
                            </select>
                        </div>
                    </div>
                    <div id="v80_ep_excludeBox" class="hidden"></div>

                    <!-- الصف الثاني الجديد: حالة العمل + فلتر البصمات + الفرز -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1 text-sky-800">👤 حالة الموظفين المشمولين:</label>
                            <select id="ep_statusSel" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-extrabold">
                                <option value="على رأس عمله">✅ على رأس عملهم فقط</option>
                                <option value="الكل">📋 الجميع (على رأس عمله + متوقف)</option>
                                <option value="متوقف عن العمل">🔴 المتوقفون عن العمل فقط</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1 text-teal-800">🕒 فلتر البصمات بالحركات:</label>
                            <select id="ep_punchSel" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-extrabold">
                                <option value="has_punches">✅ لديهم بصمات بالحركات فقط</option>
                                <option value="الكل">📋 الجميع (ببصمات أو بدون)</option>
                                <option value="no_punches">🔴 بدون بصمات بالحركات فقط</option>
                                <option value="missing_out">⚠️ لديهم بصمات ناقصة فقط</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">⇅ ترتيب (فرز) الطباعة:</label>
                            <select id="ep_sortBy" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-bold">
                                <option value="dept_sub_name">قسم رئيسي ⬅️ فرعي ⬅️ الاسم</option>
                                <option value="dept_sub_id">قسم رئيسي ⬅️ فرعي ⬅️ الرقم (ID)</option>
                                <option value="status_dept">الحالة (نشط ثم متوقف) ⬅️ القسم</option>
                                <option value="hours_desc">الأعلى ساعات دوام أولاً</option>
                                <option value="id">الرقم الوظيفي (ID)</option>
                                <option value="name">الاسم أبجدياً</option>
                            </select>
                        </div>
                    </div>

                    <!-- الصف الثالث: خيارات التنسيق -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="ep_splitByDept" checked class="w-4 h-4 accent-sky-600">
                            <span>📄 فصل كل قسم رئيسي بصفحة مستقلة</span>
                        </label>
                        <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="ep_exceptionsOnly" onchange="refreshEconLiveSummaryV79()" class="w-4 h-4 accent-amber-600">
                            <span>⚠️ الاستثناءات فقط (نقص ساعات / غياب)</span>
                        </label>
                        <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="ep_showStamp" checked class="w-4 h-4 accent-teal-600">
                            <span>🖋️ تضمين الختم الرسمي وتوقيع HR</span>
                        </label>
                    </div>

                    <!-- مؤشر العدد المطابق الحي قبل الطباعة -->
                    <div id="ep_liveMatchBadge" class="v79-live-count-pill"></div>

                    <!-- أنماط الطباعة الأربعة -->
                    <div class="space-y-2 text-xs">
                        <div class="font-black">اختر نمط الطباعة الاحترافي:</div>
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            <div id="econCard_matrix_hours" onclick="selectEconPrintMode('matrix_hours')" class="econ-mode-card econ-active">
                                <div class="text-sm font-black mb-1">📊 1. المصفوفة فائقة التوفير</div>
                                <p class="text-[11px] font-bold opacity-85">الأيام 1–31 أعمدة، الموظفون صفوف (ساعات اليوم + المجموع).</p>
                                <div class="mt-2 inline-block px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 font-black text-[10px]">100 موظف ≈ 3–4 أوراق A4</div>
                            </div>
                            <div id="econCard_matrix_inout" onclick="selectEconPrintMode('matrix_inout')" class="econ-mode-card">
                                <div class="text-sm font-black mb-1">🕒 2. مصفوفة الدخول والخروج</div>
                                <p class="text-[11px] font-bold opacity-85">الأيام 1–31 مع عرض وقت الدخول فوق وقت الانصراف لكل يوم.</p>
                                <div class="mt-2 inline-block px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-800 font-black text-[10px]">تفاصيل كاملة بسماكة مدمجة</div>
                            </div>
                            <div id="econCard_quad_cards" onclick="selectEconPrintMode('quad_cards')" class="econ-mode-card">
                                <div class="text-sm font-black mb-1">✂️ 3. البطاقات الرباعية للقص</div>
                                <p class="text-[11px] font-bold opacity-85">4 كشوف دوام كاملة في كل ورقة A4 بخطوط قص لتسليمها للعمال.</p>
                                <div class="mt-2 inline-block px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 font-black text-[10px]">4 موظفين في كل ورقة A4</div>
                            </div>
                            <div id="econCard_summary_hours_adv" onclick="selectEconPrintMode('summary_hours_adv')" class="econ-mode-card">
                                <div class="text-sm font-black mb-1">💰 4. ملخص الساعات والسلف</div>
                                <p class="text-[11px] font-bold opacity-85">الاسم + ID + الحالة + الأيام + الساعات + الفرق عن 208 س + السلف.</p>
                                <div class="mt-2 inline-block px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-800 font-black text-[10px]">مثالي للتدقيق المالي والإداري</div>
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="exportEconomicalPrintExcelV79()" class="btn-lux btn-cyan-glass !px-5"><span>📥 تصدير نفس الفلاتر إلى Excel</span></button>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="document.getElementById('econPrintAttModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                            <button type="button" onclick="launchEconomicalPrintWindow()" class="btn-lux btn-azure-primary !px-7"><span>🖨️ معاينة وطباعة الآن</span></button>
                        </div>
                    </div>
                </div>
            </div>
        `);
        selectedEconPrintMode = "matrix_hours";
        populateEpSubDepts();
        refreshEconLiveSummaryV79();
    };

    window.launchEconomicalPrintWindow = function() {
        const { emps, ym, deptF, subDeptF, statusF, punchF, excOnly } = getEconFilteredEmployeesV79();
        if (!emps.length) {
            alert("⚠️ لا يوجد موظفون مطابقون لخيارات الطباعة الحالية! عدّل فلتر الحالة أو البصمات.");
            return;
        }
        const splitByDept = document.getElementById("ep_splitByDept")?.checked || false;
        const showStamp = document.getElementById("ep_showStamp")?.checked !== false;
        const pCfg = appData.platformConfig || {};
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const statusLbl = statusF === "الكل" ? "الجميع (نشط + متوقف)" : statusF;
        const punchLblMap = { has_punches: "أصحاب البصمات فقط", "الكل": "الكل", no_punches: "بدون بصمات", missing_out: "بصمات ناقصة" };
        const punchLbl = punchLblMap[punchF] || punchF;

        const groups = [];
        if (splitByDept && deptF === "الكل") {
            const byDept = {};
            emps.forEach(e => {
                const d = e.mainDept || "غير مصنف";
                if (!byDept[d]) byDept[d] = [];
                byDept[d].push(e);
            });
            const epExclAll = (subDeptF === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("ep", deptF) : [];
            const epSubSuffix = subDeptF === "__EXCLUDE__"
                ? (epExclAll.length ? ` — باستثناء: ${epExclAll.join("، ")}` : "")
                : (subDeptF !== "الكل" ? ` — ${subDeptF}` : "");
            Object.keys(byDept).sort((a, b) => a.localeCompare(b, "ar")).forEach(d => {
                groups.push({ label: `قسم: ${d}${epSubSuffix}`, list: byDept[d] });
            });
        } else {
            const epExclAll = (subDeptF === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("ep", deptF) : [];
            const epSubSuffix = subDeptF === "__EXCLUDE__"
                ? (epExclAll.length ? ` — باستثناء: ${epExclAll.join("، ")}` : "")
                : (subDeptF !== "الكل" ? ` — ${subDeptF}` : "");
            groups.push({ label: `القسم: ${deptF}${epSubSuffix}`, list: emps });
        }

        const stampHtml = (showStamp && typeof RED_OFFICIAL_HR_STAMP_HTML !== "undefined")
            ? `<div style="width:130px;height:48px;">${RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")}</div>`
            : `<span>معتمد عبر ${esc(pCfg.platformName || "منصة بصمة")}</span>`;

        const buildHdr = (grpLabel, count) => `
            <div class="doc-hdr">
                <div>
                    <h1>${esc(pCfg.platformName || 'منصة بصمة')} — ${esc(curComp().name)}</h1>
                    <div class="sub">كشف حركات الدوام الشهري (${ym}) | ${esc(grpLabel)} | الحالة: (${statusLbl}) | البصمات: (${punchLbl})${excOnly ? ' | الاستثناءات فقط' : ''}</div>
                </div>
                <div style="text-align:left;font-size:9.5px;font-weight:800;">
                    <div>إعداد: ${esc(pCfg.ownerName || OWNER_NAME)} — ${esc(pCfg.ownerPhone || OWNER_PHONE)}</div>
                    <div>عدد الموظفين: ${count} | تاريخ الطباعة: ${getBasmaLocalDateIso()}</div>
                </div>
            </div>
        `;
        const ftrHtml = `
            <div class="doc-ftr" style="align-items:center;">
                <span>اعتماد مدير الموارد البشرية (HR): ${esc(pCfg.ownerName || OWNER_NAME)} (${esc(pCfg.ownerPhone || OWNER_PHONE)})</span>
                ${stampHtml}
                <span>توقيع الإدارة العامة: ............................</span>
            </div>
        `;

        if (selectedEconPrintMode === "matrix_hours" || selectedEconPrintMode === "matrix_inout") {
            const isInOut = (selectedEconPrintMode === "matrix_inout");
            const dayHeaders = Array.from({ length: daysCount }, (_, i) => `<th style="width:2.25%;">${i + 1}</th>`).join("");

            const sectionsHtml = groups.map(grp => {
                let grpDaysSum = 0, grpHoursSum = 0;
                const rowsHtml = grp.list.map((e, idx) => {
                    const att = window.getEmpAttendanceSummaryV78(e, ym);
                    const recDays = e.monthlyAttendance?.[ym]?.days || {};
                    const st = getStatus(e.endDate);
                    const isStop = st === "متوقف عن العمل";
                    grpDaysSum += att.daysPresent;
                    grpHoursSum += att.totalHours;

                    const cells = [];
                    for (let d = 1; d <= daysCount; d++) {
                        const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                        const dr = recDays[ds];
                        if (!dr) cells.push(`<td class="cell-abs">-</td>`);
                        else if (isInOut) cells.push(`<td class="${dr.missingOut ? 'cell-miss' : ''}"><span class="io-in">${dr.in}</span><span class="io-out">${dr.out}</span></td>`);
                        else cells.push(`<td class="${dr.missingOut ? 'cell-miss' : ''}">${dr.missingOut ? dr.hours + '!' : dr.hours}</td>`);
                    }
                    const stopTag = isStop ? ` <span class="v79-badge-stopped-inline">متوقف</span>` : "";
                    return `
                        <tr class="${isStop ? 'row-inactive' : ''}">
                            <td>${idx + 1}</td>
                            <td class="rep-id-red" style="font-size:11.5px !important;">${esc(e.id)}</td>
                            <td class="td-name"><span class="rep-name-green" style="font-size:11.5px !important;">${esc(e.name)}</span>${stopTag}<span class="sub-dept-tiny">${esc(e.mainDept)} — ${esc(e.subDept || '')}</span></td>
                            ${cells.join("")}
                            <td class="cell-tot">${att.daysPresent}</td>
                            <td class="cell-tot">${att.totalHours}</td>
                        </tr>
                    `;
                }).join("");
                grpHoursSum = Number(grpHoursSum.toFixed(1));
                return `
                    <div class="dept-section-page">
                        ${buildHdr(grp.label, grp.list.length)}
                        <table class="matrix">
                            <thead>
                                <tr>
                                    <th style="width:2.2%;">م</th>
                                    <th style="width:4.2%;">ID</th>
                                    <th style="width:14.5%;">الاسم / القسم الفرعي</th>
                                    ${dayHeaders}
                                    <th style="width:3.4%;">أيام</th>
                                    <th style="width:4.5%;">ساعات</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr style="background:#0f294a;color:#fff;font-weight:900;">
                                    <td colspan="${daysCount + 3}" style="text-align:left;padding:4px 8px;color:#fff;">إجمالي المجموعة (${grp.list.length} موظف):</td>
                                    <td style="color:#7dd3fc;">${grpDaysSum}</td>
                                    <td style="color:#fde047;">${grpHoursSum}</td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`مصفوفة_الدوام_${ym}`, "landscape", sectionsHtml);

        } else if (selectedEconPrintMode === "summary_hours_adv") {
            const sectionsHtml = groups.map(grp => {
                let sDays = 0, sHours = 0;
                const advMap = {};
                const rowsHtml = grp.list.map((e, idx) => {
                    const att = window.getEmpAttendanceSummaryV78(e, ym);
                    const adv = window.getEmpAdvancesTotalV78(e);
                    const st = getStatus(e.endDate);
                    const isStop = st === "متوقف عن العمل";
                    const diff208 = Number((att.totalHours - 208).toFixed(1));
                    sDays += att.daysPresent;
                    sHours += att.totalHours;
                    advMap[adv.currency] = (advMap[adv.currency] || 0) + adv.totalDeductions;
                    return `
                        <tr class="${isStop ? 'row-inactive' : ''}">
                            <td>${idx + 1}</td>
                            <td class="rep-id-red">${esc(e.id)}</td>
                            <td style="text-align:right;"><span class="rep-name-green">${esc(e.name)}</span></td>
                            <td>${isStop ? '<span class="status-pill-stop">متوقف</span>' : '<span class="status-pill-act">على رأس عمله</span>'}</td>
                            <td>${esc(e.mainDept)} — ${esc(e.subDept || '—')}</td>
                            <td style="font-weight:900;">${att.daysPresent} يوم</td>
                            <td style="font-weight:900;color:#065f46;font-size:12px;">${att.totalHours} س</td>
                            <td style="font-weight:900;color:${diff208 >= 0 ? '#0369a1' : '#be123c'};">${att.hasPunches ? ((diff208 >= 0 ? '+' : '') + diff208 + ' س') : '—'}</td>
                            <td style="font-weight:900;color:#be123c;">${adv.totalDeductions.toLocaleString()} ${esc(adv.currency)}</td>
                            <td style="width:14%;"></td>
                        </tr>
                    `;
                }).join("");
                sHours = Number(sHours.toFixed(1));
                return `
                    <div class="dept-section-page">
                        ${buildHdr(grp.label + " — ملخص الساعات والسلف", grp.list.length)}
                        <table class="pro-rep">
                            <thead>
                                <tr>
                                    <th style="width:4%;">م</th>
                                    <th style="width:9%;">ID</th>
                                    <th style="width:21%;text-align:right;">اسم الموظف</th>
                                    <th style="width:10%;">الحالة</th>
                                    <th style="width:14%;">القسم</th>
                                    <th style="width:7%;">أيام</th>
                                    <th style="width:8%;">الساعات</th>
                                    <th style="width:8%;">الفرق / 208</th>
                                    <th style="width:11%;">السلف والخصم</th>
                                    <th style="width:8%;">توقيع</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="5" style="text-align:left;">الإجمالي (${grp.list.length} موظف):</td>
                                    <td>${sDays} يوم</td>
                                    <td style="color:#6ee7b7 !important;">${sHours} س</td>
                                    <td>—</td>
                                    <td style="color:#fde047 !important;">${formatCurrencyTotalsMapV78(advMap)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`ملخص_الساعات_والسلف_${ym}`, "landscape", sectionsHtml);

        } else {
            const pages = [];
            groups.forEach(grp => {
                for (let i = 0; i < grp.list.length; i += 4) {
                    const chunk = grp.list.slice(i, i + 4);
                    const cardsHtml = chunk.map(e => {
                        const att = window.getEmpAttendanceSummaryV78(e, ym);
                        const recDays = e.monthlyAttendance?.[ym]?.days || {};
                        const st = getStatus(e.endDate);
                        const isStop = st === "متوقف عن العمل";
                        const half = Math.ceil(daysCount / 2);
                        const buildHalfTbl = (startD, endD) => {
                            let r = "";
                            for (let d = startD; d <= endD; d++) {
                                const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                                const dr = recDays[ds];
                                r += `<tr class="${dr?.missingOut ? 'cell-miss' : ''}"><td>${d}</td><td>${dr ? dr.in : '-'}</td><td>${dr ? dr.out : '-'}</td><td>${dr ? dr.hours : '-'}</td></tr>`;
                            }
                            return `<table class="quad-tbl"><thead><tr><th>ي</th><th>دخول</th><th>خروج</th><th>س</th></tr></thead><tbody>${r}</tbody></table>`;
                        };
                        return `
                            <div class="quad-card" style="${isStop ? 'border-color:#e11d48;background:#fff1f2;' : ''}">
                                <div>
                                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #0369a1;padding-bottom:3px;margin-bottom:4px;">
                                        <span><b class="rep-name-green" style="font-size:12px !important;">${esc(e.name)}</b> <b class="rep-id-red" style="font-size:12px !important;">(#${esc(e.id)})</b>${isStop ? ' <span class="v79-badge-stopped-inline">متوقف</span>' : ''}</span>
                                        <span style="font-size:8px;font-weight:800;color:#0369a1;">${esc(e.mainDept)} / ${esc(e.subDept || '')} | ${ym}</span>
                                    </div>
                                    <div class="quad-grid-2">
                                        ${buildHalfTbl(1, half)}
                                        ${buildHalfTbl(half + 1, daysCount)}
                                    </div>
                                </div>
                                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #94a3b8;padding-top:3px;margin-top:4px;font-size:8.5px;font-weight:900;">
                                    <span>الحضور: ${att.daysPresent} يوم | الساعات: ${att.totalHours} س | سلف: ${(Number(e.deductions)||0).toLocaleString()}</span>
                                    <span>توقيع: ...........</span>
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

    window.exportEconomicalPrintExcelV79 = async function() {
        const { emps, ym, deptF, statusF, punchF } = getEconFilteredEmployeesV79();
        if (!emps.length) { alert("⚠️ لا يوجد موظفون مطابقون للتصدير!"); return; }
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const wb = new ExcelJS.Workbook();
        wb.creator = `${pCfg.ownerName || OWNER_NAME} - ${pCfg.ownerRole || OWNER_ROLE}`;
        const ws = wb.addWorksheet(`حركات_${ym}`, { views: [{ rightToLeft: true, state: "frozen", ySplit: 3, xSplit: 3 }] });

        const cols = [
            { width: 6 }, { width: 13 }, { width: 28 }, { width: 14 }, { width: 16 },
            ...Array.from({ length: daysCount }, () => ({ width: 6.5 })),
            { width: 10 }, { width: 12 }, { width: 15 }
        ];
        ws.columns = cols;
        const totalCols = cols.length;
        const epSubVal = document.getElementById("ep_subDeptSel")?.value || "الكل";
        const epExclXl = (epSubVal === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("ep", deptF) : [];
        const epExclNote = epExclXl.length ? ` | باستثناء: ${epExclXl.join("، ")}` : (epSubVal !== "الكل" && epSubVal !== "__EXCLUDE__" ? ` / ${epSubVal}` : "");
        const r1 = ws.addRow([`${comp.name} — كشف حركات الدوام الاقتصادي (${ym}) | القسم: ${deptF}${epExclNote} | الحالة: ${statusF}`]);
        r1.height = 28;
        ws.mergeCells(1, 1, 1, totalCols);
        r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
        r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF7DD3FC" } };
        r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r2 = ws.addRow([`عدد الموظفين: ${emps.length} | فلتر البصمات: ${punchF} | إعداد: ${pCfg.ownerName || OWNER_NAME}`]);
        r2.height = 21;
        ws.mergeCells(2, 1, 2, totalCols);
        r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
        r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const dayCols = Array.from({ length: daysCount }, (_, i) => String(i + 1));
        const r3 = ws.addRow(["م", "ID", "اسم الموظف", "الحالة", "القسم", ...dayCols, "أيام", "ساعات", "السلف"]);
        r3.height = 24;
        r3.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle" };
        });

        emps.forEach((e, idx) => {
            const att = window.getEmpAttendanceSummaryV78(e, ym);
            const recDays = e.monthlyAttendance?.[ym]?.days || {};
            const st = getStatus(e.endDate);
            const dayVals = [];
            for (let d = 1; d <= daysCount; d++) {
                const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                const dr = recDays[ds];
                dayVals.push(dr ? (dr.missingOut ? `${dr.hours}!` : dr.hours) : "-");
            }
            const row = ws.addRow([idx + 1, e.id, e.name, st, e.mainDept, ...dayVals, att.daysPresent, att.totalHours, Number(e.deductions) || 0]);
            row.height = 23;
            const bg = st === "متوقف عن العمل" ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
            row.eachCell((cell, cn) => {
                let colArgb = "FF0F172A", sz = 9.5;
                if (cn === 2) { colArgb = "FFDC2626"; sz = 12; }
                else if (cn === 3) { colArgb = "FF15803D"; sz = 12; }
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
                cell.font = { name: "Arial", size: sz, bold: [1, 2, 3, totalCols - 2, totalCols - 1, totalCols].includes(cn), color: { argb: colArgb } };
                cell.alignment = { horizontal: cn === 3 ? "right" : "center", vertical: "middle" };
                cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                if (cn === totalCols) cell.numFmt = "#,##0";
            });
        });

        const buf = await wb.xlsx.writeBuffer();
        triggerBufferDownload(buf, `حركات_الدوام_الاقتصادية_${comp.name.replace(/[\\/:*?"<>|]/g, "-")}_${ym}.xlsx`);
        showToast("📥 تم تصدير مصفوفة حركات الدوام إلى Excel بنجاح");
    };

    // -------------------- (ب) ترقية مركز التقارير الاحترافي بـ 4 قوالب جديدة + شريط التخصيص المتقدم --------------------
    function upgradeReportsCenterV79() {
        const grid = document.querySelector("#v78RepTemplatesBar .v78-rep-templates-grid");
        if (grid && !document.getElementById("v78_tpl_overtime_shortage")) {
            grid.insertAdjacentHTML("beforeend", `
                <button type="button" id="v78_tpl_overtime_shortage" onclick="selectReportTemplateV78('overtime_shortage')" class="v78-rep-tpl-card">
                    <span class="v78-tpl-icon">⚖️</span>
                    <div>
                        <div class="text-xs font-black">الإضافي ونقص الساعات (208 س)</div>
                        <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">مقارنة الساعات الفعلية بالمعيار ومبلغ الإضافي/الحسم</div>
                    </div>
                </button>
                <button type="button" id="v78_tpl_financial_movements" onclick="selectReportTemplateV78('financial_movements')" class="v78-rep-tpl-card">
                    <span class="v78-tpl-icon">💳</span>
                    <div>
                        <div class="text-xs font-black">تقرير السلف والمكافآت والخصومات</div>
                        <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">كشف مالي تفصيلي للسلف والخصومات والمكافآت</div>
                    </div>
                </button>
                <button type="button" id="v78_tpl_social_security" onclick="selectReportTemplateV78('social_security')" class="v78-rep-tpl-card">
                    <span class="v78-tpl-icon">🛡️</span>
                    <div>
                        <div class="text-xs font-black">تقرير التأمينات الاجتماعية (24.1%)</div>
                        <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">أرقام التأمينات ومستحقات 24.1% الشهرية</div>
                    </div>
                </button>
                <button type="button" id="v78_tpl_compliance_audit" onclick="selectReportTemplateV78('compliance_audit')" class="v78-rep-tpl-card">
                    <span class="v78-tpl-icon">⚠️</span>
                    <div>
                        <div class="text-xs font-black">الرقابة والنواقص والاستثناءات</div>
                        <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">بصمات ناقصة، قاصرون، أو وثائق غير مكتملة</div>
                    </div>
                </button>
            `);
        }

        const tplBar = document.getElementById("v78RepTemplatesBar");
        if (tplBar && !document.getElementById("v79ProPrintOptsBar")) {
            tplBar.insertAdjacentHTML("beforeend", `
                <div id="v79ProPrintOptsBar" class="v79-pro-opts-bar">
                    <div class="flex flex-wrap items-center gap-3">
                        <span class="font-black text-sky-800">⚙️ خيارات الطباعة والتصدير الاحترافية:</span>
                        <label class="inline-flex items-center gap-1.5 font-extrabold cursor-pointer">
                            <input type="checkbox" id="rep_v79_splitDept" class="w-4 h-4 accent-sky-600">
                            <span>📄 فصل كل قسم بصفحة مستقلة</span>
                        </label>
                        <label class="inline-flex items-center gap-1.5 font-extrabold cursor-pointer">
                            <input type="checkbox" id="rep_v79_showStamp" checked class="w-4 h-4 accent-teal-600">
                            <span>🖋️ إظهار التواقيع والختم الرسمي</span>
                        </label>
                        <label class="inline-flex items-center gap-1.5 font-extrabold">
                            <span>📐 الورق:</span>
                            <select id="rep_v79_orient" class="lux-input !h-7 !py-0 !px-2 !text-[11px] font-bold">
                                <option value="auto">تلقائي ذكي</option>
                                <option value="landscape">أفقي (A4 Landscape)</option>
                                <option value="portrait">عمودي (A4 Portrait)</option>
                            </select>
                        </label>
                    </div>
                    <button type="button" onclick="openEconomicalAttendancePrintModal()" class="btn-lux btn-basma-att !py-1 !px-3.5 !text-[11px]"><span>🖨️ الطباعة الاقتصادية للحركات</span></button>
                </div>
            `);
        }
    }

    const _v79OrigSelectTpl = window.selectReportTemplateV78;
    window.selectReportTemplateV78 = function(tplKey) {
        upgradeReportsCenterV79();
        v78ActiveReportTemplate = tplKey || "full";
        ["full", "punches_summary", "compact_status", "departments_breakdown", "overtime_shortage", "financial_movements", "social_security", "compliance_audit"].forEach(k => {
            document.getElementById("v78_tpl_" + k)?.classList.toggle("tpl-active", k === v78ActiveReportTemplate);
        });

        const punchSel = document.getElementById("rep_punchFilter");
        const ssSel = document.getElementById("rep_ssFilter");
        const sortSel = document.getElementById("rep_sortBy");
        const pmInp = document.getElementById("rep_punchMonth");
        if (pmInp && !pmInp.value) pmInp.value = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();

        if (v78ActiveReportTemplate === "punches_summary" || v78ActiveReportTemplate === "overtime_shortage") {
            if (punchSel) punchSel.value = "has_punches";
            if (sortSel) sortSel.value = "hours_desc";
        } else if (v78ActiveReportTemplate === "financial_movements") {
            if (punchSel && punchSel.value === "has_punches") punchSel.value = "الكل";
            if (sortSel) sortSel.value = "advances_desc";
        } else if (v78ActiveReportTemplate === "social_security") {
            if (punchSel && punchSel.value === "has_punches") punchSel.value = "الكل";
            if (ssSel) ssSel.value = "insured";
            if (sortSel) sortSel.value = "dept_sub";
        } else if (v78ActiveReportTemplate === "compliance_audit") {
            if (punchSel && punchSel.value === "has_punches") punchSel.value = "الكل";
            if (ssSel) ssSel.value = "الكل";
            if (sortSel) sortSel.value = "dept_sub";
        } else {
            if (punchSel && punchSel.value === "has_punches") punchSel.value = "الكل";
            if (ssSel && v78ActiveReportTemplate !== "social_security") ssSel.value = "الكل";
            if (sortSel && (v78ActiveReportTemplate === "departments_breakdown" || v78ActiveReportTemplate === "compact_status")) sortSel.value = "dept_sub";
        }
        window.generateCustomReport();
    };

    function getComplianceIssuesV79(emp, ym) {
        const issues = [];
        const age = calcAge(emp.dob);
        const st = getStatus(emp.endDate);
        const att = window.getEmpAttendanceSummaryV78(emp, ym);
        if (st === "متوقف عن العمل") issues.push("🔴 متوقف عن العمل");
        if (age !== "" && age < 15) issues.push("🟢 قاصر تحت 15 سنة");
        else if (age !== "" && age < 18) issues.push("🟠 قاصر (15-17 سنة)");
        if (att.missingOutDays > 0) issues.push(`⚠️ بصمات ناقصة (${att.missingOutDays})`);
        if (!att.hasPunches && st === "على رأس عمله") issues.push("🕒 بدون بصمات هذا الشهر");
        if (!emp.natId || String(emp.natId).trim().length < 8) issues.push("🪪 نقص الرقم الوطني");
        if (!emp.phone || String(emp.phone).trim().length < 7) issues.push("📱 نقص رقم الهاتف");
        if (!emp.idFrontImg) issues.push("📄 نقص صورة الهوية");
        return issues;
    }

    const _v79OrigGenReport = window.generateCustomReport;
    window.generateCustomReport = function() {
        upgradeReportsCenterV79();
        const res = _v79OrigGenReport.apply(this, arguments);

        const tpl = v78ActiveReportTemplate;
        if (!["overtime_shortage", "financial_movements", "social_security", "compliance_audit"].includes(tpl)) {
            return res;
        }

        const ctx = v78LastReportContext;
        const comp = curComp();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const headRow = document.getElementById("reportTableHeadRow");
        const tbody = document.getElementById("reportTableBody");
        const tfoot = document.querySelector("#officialReportTable tfoot");
        if (!headRow || !tbody || !tfoot) return res;

        let list = ctx.list || [];
        let customTitle = "";

        if (tpl === "overtime_shortage") {
            customTitle = `تقرير الإضافي ونقص الساعات مقارنة بمعيار 208 ساعات — شهر (${ctx.month})`;
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600">الرقم (ID)</th>
                <th class="p-2 border border-slate-600 text-right">اسم الموظف</th>
                <th class="p-2 border border-slate-600">القسم</th>
                <th class="p-2 border border-slate-600">الراتب الأساسي</th>
                <th class="p-2 border border-slate-600">الساعات الفعلية</th>
                <th class="p-2 border border-slate-600">الإضافي (&gt;208)</th>
                <th class="p-2 border border-slate-600">مبلغ الإضافي (×1.5)</th>
                <th class="p-2 border border-slate-600">نقص (&lt;208)</th>
                <th class="p-2 border border-slate-600">حسم النقص</th>
                <th class="p-2 border border-slate-600">السلف</th>
            `;
            let sumHrs = 0, sumOtH = 0, sumShortH = 0;
            const otPayByC = {}, shDedByC = {}, advByC = {};
            tbody.innerHTML = !list.length
                ? `<tr><td colspan="11" class="p-6 text-center font-bold text-slate-600">لا توجد سجلات مطابقة.</td></tr>`
                : list.map((e, idx) => {
                    const att = window.getEmpAttendanceSummaryV78(e, ctx.month);
                    const base = Number(e.salary) || 0;
                    const hrRate = base / 208;
                    const otH = att.totalHours > 208 ? Number((att.totalHours - 208).toFixed(1)) : 0;
                    const otPay = Math.round(otH * hrRate * 1.5);
                    const shH = (att.hasPunches && att.totalHours < 208) ? Number((208 - att.totalHours).toFixed(1)) : 0;
                    const shDed = Math.round(shH * hrRate);
                    const adv = window.getEmpAdvancesTotalV78(e);
                    const c = adv.currency;
                    sumHrs += att.totalHours; sumOtH += otH; sumShortH += shH;
                    otPayByC[c] = (otPayByC[c] || 0) + otPay;
                    shDedByC[c] = (shDedByC[c] || 0) + shDed;
                    advByC[c] = (advByC[c] || 0) + adv.totalDeductions;
                    return `
                        <tr class="${getRowColorClass(calcAge(e.dob), getStatus(e.endDate))} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.mainDept)}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold">${base.toLocaleString()} ${esc(c)}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-sky-900">${att.totalHours} س</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-emerald-700">${otH > 0 ? '+' + otH + ' س' : '0'}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-emerald-800">${otPay > 0 ? '+' + otPay.toLocaleString() : '0'}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-rose-700">${shH > 0 ? '-' + shH + ' س' : '0'}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-rose-800">${shDed > 0 ? '-' + shDed.toLocaleString() : '0'}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-amber-900">${adv.totalDeductions.toLocaleString()}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="5" class="p-2.5 border border-slate-600 text-left">الإجمالي (${list.length} موظف):</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-sky-300">${Number(sumHrs.toFixed(1))} س</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-emerald-300">+${Number(sumOtH.toFixed(1))} س</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-emerald-300">${formatCurrencyTotalsMapV78(otPayByC)}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-rose-300">-${Number(sumShortH.toFixed(1))} س</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-rose-300">${formatCurrencyTotalsMapV78(shDedByC)}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-amber-300">${formatCurrencyTotalsMapV78(advByC)}</td>
                </tr>
            `;

        } else if (tpl === "financial_movements") {
            customTitle = `تقرير السلف والخصومات والمكافآت المالية للموظفين — (${ctx.month})`;
            const finList = list.filter(e => (Number(e.deductions) || 0) > 0 || (Number(e.bonus) || 0) > 0 || (e.financeLogs || []).length > 0);
            const activeList = finList.length ? finList : list;
            list = activeList;
            currentFilteredReportList = list;
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600">الرقم (ID)</th>
                <th class="p-2 border border-slate-600 text-right">اسم الموظف</th>
                <th class="p-2 border border-slate-600">القسم الرئيسي / الفرعي</th>
                <th class="p-2 border border-slate-600">الراتب الأساسي</th>
                <th class="p-2 border border-slate-600">المكافآت والإضافي</th>
                <th class="p-2 border border-slate-600">السلف والخصومات</th>
                <th class="p-2 border border-slate-600">العملة</th>
                <th class="p-2 border border-slate-600 text-right">آخر حركة / ملاحظات</th>
            `;
            const bonByC = {}, dedByC = {};
            tbody.innerHTML = !list.length
                ? `<tr><td colspan="9" class="p-6 text-center font-bold text-slate-600">لا توجد حركات مالية (سلف أو مكافآت) مسجّلة.</td></tr>`
                : list.map((e, idx) => {
                    const bon = Number(e.bonus) || 0;
                    const ded = Number(e.deductions) || 0;
                    const c = e.currency || "ل.س قديم";
                    bonByC[c] = (bonByC[c] || 0) + bon;
                    dedByC[c] = (dedByC[c] || 0) + ded;
                    const topLog = (e.financeLogs || [])[0];
                    const logDesc = topLog ? `${topLog.type}: ${(Number(topLog.amount)||0).toLocaleString()}${topLog.note ? ' — ' + topLog.note : ''} (${topLog.time || ''})` : (e.notes || "—");
                    return `
                        <tr class="${getRowColorClass(calcAge(e.dob), getStatus(e.endDate))} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.mainDept)} — ${esc(e.subDept || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold">${(Number(e.salary)||0).toLocaleString()}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-emerald-700">${bon > 0 ? '+' + bon.toLocaleString() : '0'}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-rose-700">${ded > 0 ? '-' + ded.toLocaleString() : '0'}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(c)}</td>
                            <td class="p-2 border border-slate-400 text-right text-[11px]">${esc(logDesc)}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="5" class="p-2.5 border border-slate-600 text-left">إجمالي المكافآت والسلف (${list.length} موظف):</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-emerald-300">${formatCurrencyTotalsMapV78(bonByC)}</td>
                    <td class="p-2.5 border border-slate-600 num-mono text-amber-300">${formatCurrencyTotalsMapV78(dedByC)}</td>
                    <td colspan="2" class="p-2.5 border border-slate-600"></td>
                </tr>
            `;

        } else if (tpl === "social_security") {
            customTitle = `تقرير التأمينات الاجتماعية ومستحقات الاشتراك الشهري (24.1%)`;
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600">الرقم (ID)</th>
                <th class="p-2 border border-slate-600 text-right">اسم الموظف</th>
                <th class="p-2 border border-slate-600">القسم</th>
                <th class="p-2 border border-slate-600">الرقم الوطني</th>
                <th class="p-2 border border-slate-600">حالة التأمينات</th>
                <th class="p-2 border border-slate-600">الرقم التأميني</th>
                <th class="p-2 border border-slate-600">الراتب الخاضع</th>
                <th class="p-2 border border-slate-600">اشتراك 24.1% شهرياً</th>
            `;
            const ssByC = {};
            let insCnt = 0;
            tbody.innerHTML = !list.length
                ? `<tr><td colspan="9" class="p-6 text-center font-bold text-slate-600">لا يوجد موظفون مطابقون لفلتر التأمينات.</td></tr>`
                : list.map((e, idx) => {
                    const isIns = Boolean(e.socialSecurityRegistered);
                    if (isIns) insCnt++;
                    const fee = (isIns && typeof calcEmpSocialSecurityMonthlyV73 === "function") ? calcEmpSocialSecurityMonthlyV73(e) : (isIns ? Math.round((Number(e.salary)||0) * 0.241) : 0);
                    const c = e.currency || "ل.س قديم";
                    ssByC[c] = (ssByC[c] || 0) + fee;
                    return `
                        <tr class="${getRowColorClass(calcAge(e.dob), getStatus(e.endDate))} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.mainDept)}</td>
                            <td class="p-2 border border-slate-400 num-mono">${esc(e.natId || "—")}</td>
                            <td class="p-2 border border-slate-400">${isIns ? '<span class="v78-status-pill-act">🛡️ مسجّل</span>' : '<span class="v78-status-pill-stop">غير مسجّل</span>'}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold text-indigo-800">${esc(e.socialSecurityNumber || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold">${(Number(e.salary)||0).toLocaleString()} ${esc(c)}</td>
                            <td class="p-2 border border-slate-400 num-mono font-black text-emerald-800">${fee.toLocaleString()} ${esc(c)}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="5" class="p-2.5 border border-slate-600 text-left">إجمالي اشتراكات التأمينات الاجتماعية (24.1%):</td>
                    <td colspan="2" class="p-2.5 border border-slate-600 text-sky-300">مسجّلون: ${insCnt} من ${list.length}</td>
                    <td colspan="2" class="p-2.5 border border-slate-600 num-mono text-amber-300 text-sm">${formatCurrencyTotalsMapV78(ssByC)}</td>
                </tr>
            `;

        } else if (tpl === "compliance_audit") {
            customTitle = `تقرير الرقابة الإدارية والقانونية والاستثناءات — (${ctx.month})`;
            const withIssues = list.map(e => ({ emp: e, issues: getComplianceIssuesV79(e, ctx.month) })).filter(x => x.issues.length > 0);
            list = withIssues.map(x => x.emp);
            currentFilteredReportList = list;
            headRow.innerHTML = `
                <th class="p-2 border border-slate-600">م</th>
                <th class="p-2 border border-slate-600">الرقم (ID)</th>
                <th class="p-2 border border-slate-600 text-right">اسم الموظف</th>
                <th class="p-2 border border-slate-600">القسم الرئيسي / الفرعي</th>
                <th class="p-2 border border-slate-600">العمر</th>
                <th class="p-2 border border-slate-600">حالة العمل</th>
                <th class="p-2 border border-slate-600 text-right">الملاحظات الرقابية والنواقص المكتشفة</th>
            `;
            tbody.innerHTML = !withIssues.length
                ? `<tr><td colspan="7" class="p-6 text-center font-black text-emerald-700">✅ ممتاز! جميع ملفات وبصمات الموظفين مكتملة 100% ولا توجد استثناءات.</td></tr>`
                : withIssues.map(({ emp: e, issues }, idx) => {
                    const age = calcAge(e.dob), st = getStatus(e.endDate);
                    return `
                        <tr class="${getRowColorClass(age, st)} border-b border-slate-400">
                            <td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td>
                            <td class="p-2 border border-slate-400 rep-id-red">${esc(e.id)}</td>
                            <td class="p-2 border border-slate-400 text-right rep-name-green">${esc(e.name)}</td>
                            <td class="p-2 border border-slate-400 font-bold">${esc(e.mainDept)} — ${esc(e.subDept || "—")}</td>
                            <td class="p-2 border border-slate-400 num-mono font-bold">${age !== "" ? age + " سنة" : "—"}</td>
                            <td class="p-2 border border-slate-400">${st === "على رأس عمله" ? '<span class="v78-status-pill-act">نشط</span>' : '<span class="v78-status-pill-stop">متوقف</span>'}</td>
                            <td class="p-2 border border-slate-400 text-right font-extrabold text-amber-900">${issues.map(it => esc(it)).join(" • ")}</td>
                        </tr>
                    `;
                }).join("");
            tfoot.innerHTML = `
                <tr class="bg-slate-900 text-white font-bold text-xs">
                    <td colspan="7" class="p-2.5 border border-slate-600 text-center">إجمالي الملفات التي تحتاج متابعة أو استكمال: <span class="text-amber-300 num-mono">${withIssues.length}</span> ملف</td>
                </tr>
            `;
        }

        const titleEl = document.getElementById("reportDynamicTitle");
        if (titleEl && customTitle) titleEl.innerText = customTitle;
        const cntEl = document.getElementById("rep_count");
        if (cntEl) cntEl.innerText = list.length;
        v78LastReportContext.title = customTitle || v78LastReportContext.title;
        v78LastReportContext.list = list;
        return res;
    };

    // ترقية طباعة مركز التقارير v79 لدعم اتجاه الورق، إظهار/إخفاء الختم، وفصل الأقسام بصفحات مستقلة
    window.printOfficialReportV78 = function() {
        window.generateCustomReport();
        const ctx = v78LastReportContext;
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));

        const orientPref = document.getElementById("rep_v79_orient")?.value || "auto";
        const splitDept = document.getElementById("rep_v79_splitDept")?.checked || false;
        const showStamp = document.getElementById("rep_v79_showStamp")?.checked !== false;

        const orientation = orientPref !== "auto"
            ? orientPref
            : ((ctx.template === "compact_status" || ctx.template === "punches_summary") ? "portrait" : "landscape");

        const stampHtml = (showStamp && typeof RED_OFFICIAL_HR_STAMP_HTML !== "undefined")
            ? RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")
            : "";

        const buildHeader = (subSuffix = "", countVal = ctx.list.length) => `
            <div class="doc-hdr" style="border-bottom:3px solid #0c274d;padding-bottom:8px;margin-bottom:8px;">
                <div style="border-right:4px solid #0284c7;padding-right:10px;">
                    <div style="font-size:11px;font-weight:900;color:#0369a1;">${esc(pCfg.platformName || "منصة بصمة")} — ${esc(comp.name)}</div>
                    <h1 style="font-size:16px;margin:2px 0 3px;">${esc(ctx.title)}${subSuffix ? ' — ' + esc(subSuffix) : ''}</h1>
                    <div style="font-size:10px;font-weight:800;color:#334155;">إعداد واعتماد: <b>${esc(pCfg.ownerName || OWNER_NAME)}</b> — ${esc(pCfg.ownerRole || OWNER_ROLE)} | هاتف: <span dir="ltr">${esc(pCfg.ownerPhone || OWNER_PHONE)}</span></div>
                </div>
                <div style="text-align:left;font-size:10px;font-weight:800;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;line-height:1.7;">
                    <div>الرقم المرجعي: <b style="color:#0369a1;">${esc(ctx.refNo)}</b></div>
                    <div>التاريخ: <b>${esc(ctx.dateStr)}</b> | العدد: <b>${countVal}</b></div>
                    <div>دورة الحركات: <b>${esc(ctx.month)}</b></div>
                </div>
            </div>
        `;

        const sigFooter = showStamp ? `
            <div class="doc-ftr" style="margin-top:14px;padding-top:8px;align-items:center;">
                <div style="text-align:center;">
                    <div>مدير الموارد البشرية (HR): <b>${esc(pCfg.ownerName || OWNER_NAME)}</b></div>
                    <div style="width:140px;height:50px;margin:3px auto 0;">${stampHtml}</div>
                </div>
                <div style="text-align:center;">تدقيق المحاسبة والمالية<br><br>.................................</div>
                <div style="text-align:center;">اعتماد الإدارة العامة والختم<br><br>.................................</div>
            </div>
        ` : "";

        // إذا طلب المستخدم فصل كل قسم رئيسي بصفحة مستقلة (للتقارير الجدولية العادية)
        if (splitDept && ctx.template !== "departments_breakdown") {
            const origTbl = document.getElementById("officialReportTable");
            const theadHtml = origTbl?.querySelector("thead")?.innerHTML || "";
            const rowsArr = Array.from(origTbl?.querySelectorAll("tbody tr") || []);
            const byDept = {};
            rowsArr.forEach((tr, idx) => {
                const empObj = ctx.list[idx];
                const dName = empObj?.mainDept || "عام";
                if (!byDept[dName]) byDept[dName] = [];
                byDept[dName].push(tr.outerHTML);
            });
            const deptPages = Object.keys(byDept).sort((a, b) => a.localeCompare(b, "ar")).map(d => `
                <div class="dept-section-page">
                    ${buildHeader("قسم: " + d, byDept[d].length)}
                    <table class="pro-rep"><thead>${theadHtml}</thead><tbody>${byDept[d].join("")}</tbody></table>
                    ${sigFooter}
                </div>
            `).join("");
            openCleanPrintDocument(ctx.title.replace(/[\\/:*?"<>|]/g, "-"), orientation, deptPages || "<p>لا توجد بيانات</p>");
            return;
        }

        const tblClone = document.getElementById("officialReportTable")?.cloneNode(true);
        if (!tblClone) return;
        tblClone.className = "pro-rep";
        tblClone.removeAttribute("id");

        const detailHost = document.getElementById("v78DeptDetailSectionsHost");
        let extraDetailsHtml = "";
        if (ctx.template === "departments_breakdown" && detailHost && !detailHost.classList.contains("hidden")) {
            const dClone = detailHost.cloneNode(true);
            dClone.querySelectorAll("table").forEach(t => { t.className = "pro-rep"; });
            dClone.querySelectorAll(".v78-dept-detail-card").forEach(c => { c.className = splitDept ? "dept-section-page dept-block-box" : "dept-block-box"; });
            extraDetailsHtml = dClone.innerHTML;
        }

        const kpiCardsHtml = ctx.template === "punches_summary"
            ? `<div class="kpi-print-grid">
                    <div class="kpi-print-box"><span>أصحاب البصمات</span><b>${ctx.list.length} موظف</b></div>
                    <div class="kpi-print-box"><span>أيام الحضور</span><b>${ctx.totals.totalDaysAll} يوم</b></div>
                    <div class="kpi-print-box"><span>إجمالي الساعات</span><b style="color:#15803d;">${ctx.totals.totalHoursAll} س</b></div>
                    <div class="kpi-print-box"><span>إجمالي السلف</span><b style="color:#dc2626;">${formatCurrencyTotalsMapV78(ctx.totals.advByCurr)}</b></div>
                    <div class="kpi-print-box"><span>بصمات ناقصة</span><b>${ctx.totals.totalMissAll}</b></div>
               </div>`
            : `<div class="kpi-print-grid">
                    <div class="kpi-print-box"><span>إجمالي السجلات</span><b>${ctx.list.length}</b></div>
                    <div class="kpi-print-box"><span>على رأس عملهم</span><b style="color:#15803d;">${ctx.totals.actCnt}</b></div>
                    <div class="kpi-print-box"><span>متوقفون</span><b style="color:#dc2626;">${ctx.totals.inactCnt}</b></div>
                    <div class="kpi-print-box"><span>لديهم بصمات (${ctx.month})</span><b>${ctx.totals.punchedCnt}</b></div>
                    <div class="kpi-print-box"><span>إجمالي الرواتب</span><b>${formatCurrencyTotalsMapV78(ctx.totals.salByCurr)}</b></div>
               </div>`;

        const bodyHtml = `${buildHeader("", ctx.list.length)}${kpiCardsHtml}${tblClone.outerHTML}${extraDetailsHtml}${sigFooter}`;
        openCleanPrintDocument(ctx.title.replace(/[\\/:*?"<>|]/g, "-"), orientation, bodyHtml);
    };

    // ترقية تصدير Excel ليدعم القوالب الأربعة الجديدة بسلاسة وبنفس الألوان (الاسم أخضر كبير + ID أحمر كبير)
    const _v79OrigExportExcel = window.exportOfficialReportExcelV78;
    window.exportOfficialReportExcelV78 = async function() {
        window.generateCustomReport();
        const tpl = v78ActiveReportTemplate;
        if (!["overtime_shortage", "financial_movements", "social_security", "compliance_audit"].includes(tpl)) {
            return await _v79OrigExportExcel.apply(this, arguments);
        }

        const ctx = v78LastReportContext;
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const tbl = document.getElementById("officialReportTable");
        if (!tbl) return;

        const wb = new ExcelJS.Workbook();
        wb.creator = `${pCfg.ownerName || OWNER_NAME} - ${pCfg.ownerRole || OWNER_ROLE}`;
        const sheetNameMap = {
            overtime_shortage: "الإضافي_ونقص_الساعات",
            financial_movements: "السلف_والمكافآت",
            social_security: "التأمينات_الاجتماعية",
            compliance_audit: "الرقابة_والاستثناءات"
        };
        const ws = wb.addWorksheet(sheetNameMap[tpl] || "التقرير_الرسمي", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });

        const headers = Array.from(tbl.querySelectorAll("thead th")).map(th => th.innerText.replace(/\s+/g, " ").trim());
        ws.columns = headers.map((h, i) => ({ width: i === 0 ? 7 : (i === 1 ? 15 : (i === 2 ? 30 : (i === headers.length - 1 ? 30 : 17))) }));

        const r1 = ws.addRow([`${comp.name} — ${ctx.title}`]);
        r1.height = 30; ws.mergeCells(1, 1, 1, headers.length);
        r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
        r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF7DD3FC" } };
        r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r2 = ws.addRow([`عدد السجلات: ${ctx.list.length} | تاريخ الإصدار: ${ctx.dateStr} | إعداد: ${pCfg.ownerName || OWNER_NAME}`]);
        r2.height = 22; ws.mergeCells(2, 1, 2, headers.length);
        r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
        r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r3 = ws.addRow(headers);
        r3.height = 26;
        r3.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        });

        const bodyTrs = Array.from(tbl.querySelectorAll("tbody tr"));
        bodyTrs.forEach((tr, idx) => {
            const cells = Array.from(tr.querySelectorAll("td"));
            if (cells.length < headers.length) return;
            const vals = cells.map(td => td.innerText.replace(/\s+/g, " ").trim());
            const row = ws.addRow(vals);
            row.height = 24;
            const isStop = tr.classList.contains("row-inactive");
            const bg = isStop ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
            row.eachCell((cell, cn) => {
                let colArgb = isStop ? "FF9F1239" : "FF0F172A", sz = 10.5;
                if (cn === 2) { colArgb = "FFDC2626"; sz = 12.5; }
                else if (cn === 3) { colArgb = "FF15803D"; sz = 12.5; }
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
                cell.font = { name: "Arial", size: sz, bold: [1, 2, 3].includes(cn), color: { argb: colArgb } };
                cell.alignment = { horizontal: (cn === 3 || cn === headers.length) ? "right" : "center", vertical: "middle", wrapText: cn === headers.length };
                cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
            });
        });

        const buf = await wb.xlsx.writeBuffer();
        const safeTitle = ctx.title.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 75);
        triggerBufferDownload(buf, `${safeTitle}_${ctx.dateStr}.xlsx`);
        showToast("📥 تم تصدير التقرير الاحترافي إلى Excel بنجاح");
    };
    window.exportStyledReportExcel = window.exportOfficialReportExcelV78;

    const _v79OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v79OrigRenderAll.apply(this, arguments);
        upgradeReportsCenterV79();
        return res;
    };
    setTimeout(upgradeReportsCenterV79, 320);


    // ==================== 80. حزمة الترقية v80: خيار «كل الأقسام الفرعية باستثناء قسم أو عدة أقسام» باختيار متعدد ====================
    const V80_EXCL_VAL = "__EXCLUDE__";
    const v80ExcludedSubDepts = {
        ep: new Set(),
        rep: new Set(),
        pay: new Set()
    };

    function makeSubDeptKeyV80(mainDept, subDept) {
        return `${String(mainDept || "").trim()}|||${String(subDept || "عام").trim()}`;
    }

    function getAvailableSubDeptPairsV80(mainDeptVal) {
        const comp = curComp();
        const pairsMap = new Map();
        const addPair = (m, s) => {
            const mn = String(m || "").trim();
            const sn = String(s || "عام").trim();
            if (!mn) return;
            if (mainDeptVal && mainDeptVal !== "الكل" && mn !== mainDeptVal) return;
            const k = makeSubDeptKeyV80(mn, sn);
            if (!pairsMap.has(k)) pairsMap.set(k, { key: k, mainDept: mn, subDept: sn });
        };

        Object.entries(comp?.departments || {}).forEach(([m, arr]) => {
            (Array.isArray(arr) ? arr : []).forEach(s => addPair(m, s));
        });
        (comp?.employees || []).forEach(e => {
            if (e?.mainDept) addPair(e.mainDept, e.subDept || "عام");
        });

        return Array.from(pairsMap.values()).sort((a, b) => {
            const cm = a.mainDept.localeCompare(b.mainDept, "ar");
            if (cm !== 0) return cm;
            return a.subDept.localeCompare(b.subDept, "ar");
        });
    }

    window.isSubDeptExcludedV80 = function(scope, mainDept, subDept) {
        const set = v80ExcludedSubDepts[scope];
        if (!set || set.size === 0) return false;
        return set.has(makeSubDeptKeyV80(mainDept, subDept));
    };

    window.getExcludedLabelsListV80 = function(scope, mainDeptVal) {
        const set = v80ExcludedSubDepts[scope];
        if (!set || set.size === 0) return [];
        const avail = getAvailableSubDeptPairsV80(mainDeptVal || "الكل");
        const showMain = (!mainDeptVal || mainDeptVal === "الكل");
        return avail
            .filter(p => set.has(p.key))
            .map(p => showMain ? `${p.subDept} (${p.mainDept})` : p.subDept);
    };

    window.renderSubDeptExcludePanelV80 = function(scope, containerId, mainDeptId, subDeptId, callbackName) {
        const host = document.getElementById(containerId);
        const subSel = document.getElementById(subDeptId);
        if (!host || !subSel) return;

        if (subSel.value !== V80_EXCL_VAL) {
            host.classList.add("hidden");
            host.innerHTML = "";
            return;
        }

        const mainVal = document.getElementById(mainDeptId)?.value || "الكل";
        const pairs = getAvailableSubDeptPairsV80(mainVal);
        const set = v80ExcludedSubDepts[scope];
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const activeExclCount = pairs.filter(p => set.has(p.key)).length;
        const showMainTag = (mainVal === "الكل");

        host.classList.remove("hidden");
        host.innerHTML = `
            <div class="v80-excl-panel space-y-2 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-black text-rose-700">🚫 اختر الأقسام الفرعية المراد استثناؤها (يُشمل الجميع ما عدا المحدّد بالأحمر):</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black ${activeExclCount > 0 ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'}">مستثنى: <span class="num-mono">${activeExclCount}</span> من <span class="num-mono">${pairs.length}</span></span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="clearExcludedSubDeptsV80('${scope}','${containerId}','${mainDeptId}','${subDeptId}','${callbackName}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[10.5px] !min-h-[26px]"><span>إلغاء كل الاستثناءات</span></button>
                        <button type="button" onclick="excludeAllSubDeptsV80('${scope}','${containerId}','${mainDeptId}','${subDeptId}','${callbackName}')" class="btn-lux btn-crimson-lux !py-0.5 !px-2.5 !text-[10.5px] !min-h-[26px]"><span>استثناء الكل</span></button>
                    </div>
                </div>
                <div class="v80-excl-chips-wrap">
                    ${pairs.length ? pairs.map(p => {
                        const checked = set.has(p.key);
                        const safeKey = p.key.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                        return `
                            <label class="v80-excl-chip ${checked ? 'is-excluded' : ''}">
                                <input type="checkbox" ${checked ? 'checked' : ''} onchange="toggleExcludedSubDeptV80('${scope}','${safeKey}','${containerId}','${mainDeptId}','${subDeptId}','${callbackName}')">
                                <span>${esc(p.subDept)}</span>
                                ${showMainTag ? `<span class="v80-excl-main-tag">${esc(p.mainDept)}</span>` : ''}
                            </label>
                        `;
                    }).join("") : `<span class="opacity-75 font-bold">لا توجد أقسام فرعية متاحة.</span>`}
                </div>
            </div>
        `;
    };

    window.toggleExcludedSubDeptV80 = function(scope, key, containerId, mainDeptId, subDeptId, callbackName) {
        const set = v80ExcludedSubDepts[scope];
        if (!set) return;
        if (set.has(key)) set.delete(key);
        else set.add(key);
        window.renderSubDeptExcludePanelV80(scope, containerId, mainDeptId, subDeptId, callbackName);
        if (typeof window[callbackName] === "function") window[callbackName]();
    };

    window.clearExcludedSubDeptsV80 = function(scope, containerId, mainDeptId, subDeptId, callbackName) {
        v80ExcludedSubDepts[scope]?.clear();
        window.renderSubDeptExcludePanelV80(scope, containerId, mainDeptId, subDeptId, callbackName);
        if (typeof window[callbackName] === "function") window[callbackName]();
    };

    window.excludeAllSubDeptsV80 = function(scope, containerId, mainDeptId, subDeptId, callbackName) {
        const mainVal = document.getElementById(mainDeptId)?.value || "الكل";
        const set = v80ExcludedSubDepts[scope];
        if (!set) return;
        getAvailableSubDeptPairsV80(mainVal).forEach(p => set.add(p.key));
        window.renderSubDeptExcludePanelV80(scope, containerId, mainDeptId, subDeptId, callbackName);
        if (typeof window[callbackName] === "function") window[callbackName]();
    };

    window.onEpSubDeptChangeV80 = function() {
        window.renderSubDeptExcludePanelV80("ep", "v80_ep_excludeBox", "ep_deptSel", "ep_subDeptSel", "refreshEconLiveSummaryV79");
        if (typeof window.refreshEconLiveSummaryV79 === "function") window.refreshEconLiveSummaryV79();
    };

    function ensureExcludeContainersV80() {
        const repView = document.getElementById("view-reports");
        if (repView && !document.getElementById("v80_rep_excludeBox")) {
            const repGrid = repView.querySelector(".grid.grid-cols-2.md\\:grid-cols-4");
            if (repGrid) repGrid.insertAdjacentHTML("afterend", `<div id="v80_rep_excludeBox" class="hidden mt-3"></div>`);
        }

        const payView = document.getElementById("view-payroll");
        if (payView && !document.getElementById("v80_pay_excludeBox")) {
            const payGrid = payView.querySelector(".grid.grid-cols-2.md\\:grid-cols-6");
            if (payGrid) payGrid.insertAdjacentHTML("afterend", `<div id="v80_pay_excludeBox" class="hidden mt-2.5"></div>`);
        }
    }

    const _v80OrigGenReport = window.generateCustomReport;
    window.generateCustomReport = function() {
        ensureExcludeContainersV80();
        window.renderSubDeptExcludePanelV80("rep", "v80_rep_excludeBox", "rep_mainDept", "rep_subDept", "generateCustomReport");
        return _v80OrigGenReport.apply(this, arguments);
    };

    const _v80OrigResetRep = window.resetReportFilters;
    window.resetReportFilters = function() {
        v80ExcludedSubDepts.rep.clear();
        return _v80OrigResetRep.apply(this, arguments);
    };

    const _v80OrigRenderPayroll = window.renderPayrollView;
    window.renderPayrollView = function() {
        ensureExcludeContainersV80();
        const res = _v80OrigRenderPayroll.apply(this, arguments);
        window.renderSubDeptExcludePanelV80("pay", "v80_pay_excludeBox", "pay_deptFilter", "pay_subDeptFilter", "renderPayrollView");
        return res;
    };

    const _v80OrigSwitchComp = window.switchCompany;
    if (typeof _v80OrigSwitchComp === "function") {
        window.switchCompany = async function() {
            v80ExcludedSubDepts.ep.clear();
            v80ExcludedSubDepts.rep.clear();
            v80ExcludedSubDepts.pay.clear();
            return await _v80OrigSwitchComp.apply(this, arguments);
        };
    }

    const _v80OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureExcludeContainersV80();
        const res = _v80OrigRenderAll.apply(this, arguments);
        window.renderSubDeptExcludePanelV80("rep", "v80_rep_excludeBox", "rep_mainDept", "rep_subDept", "generateCustomReport");
        window.renderSubDeptExcludePanelV80("pay", "v80_pay_excludeBox", "pay_deptFilter", "pay_subDeptFilter", "renderPayrollView");
        return res;
    };

    setTimeout(ensureExcludeContainersV80, 350);


    // ==================== 81. حزمة الترقية v81: إلغاء OCR + تثبيت التحديد + إظهار حقل الصورة المختارة فقط + عزل الشغالين والمتوقفين + حفظ التأمينات + إيقاف/عودة للعمل ====================

    window.v81MasterStatusMode = "active"; // "active" | "stopped"
    window._v81PauseBgPull = false;

    function getLocalTodayIsoV81() {
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const dd = String(now.getDate()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd}`;
    }

    // ---- (1) حارس منع السحب الخلفي المزعج أثناء الإضافة/التعديل أو فتح النوافذ أو الكتابة ----
    window.shouldSkipAutoCloudPullV81 = function() {
        if (!window.basmaCloudLoadedOnce) return false;
        if (window._v81PauseBgPull) return true;
        if (document.getElementById("v81SocialSecModal")) return true;
        if (document.getElementById("v77QrScannerModal")) return true;
        if (document.getElementById("econPrintAttModal")) return true;
        if (document.getElementById("empMonthlyAttModal")) return true;

        // إذا كان المستخدم داخل تبويب إضافة/تعديل موظف (سواء HR أو رئيس قسم) لا نعيد رسم النموذج تلقائياً!
        const formView = document.getElementById("view-form");
        if (formView && !formView.classList.contains("hidden")) {
            return true;
        }

        const ae = document.activeElement;
        if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT")) {
            return true;
        }
        if (typeof lastUserKeystrokeTime !== "undefined" && (Date.now() - lastUserKeystrokeTime) < 4000) {
            return true;
        }
        return false;
    };

    // ---- (2) إلغاء OCR وتفريغ البيانات التلقائي نهائياً ----
    window.runSmartIdOcrExtraction = async function() { return false; };
    window.checkSavedFormDraft = function() {
        document.getElementById("smartDraftRecoveryBox")?.classList.add("hidden");
    };
    window.saveFormDraftCache = function() {};
    window.restoreFormDraftCache = function() {};

    // ---- (3) إظهار حقل الصورة المختارة فقط بدقة 100% (هوية / إخراج قيد / صورة شخصية) ----
    function assignStrictDocZoneIdsV81() {
        const bioSec = document.getElementById("basmaPersonalExtraFieldsWrap");
        if (!bioSec) return;

        // إزالة شريط OCR إن وُجد
        document.getElementById("ocrActionToolbar")?.remove();

        const mapByInput = [
            ["inp_personalFile", "zone_personalCard"],
            ["inp_idFrontFile", "zone_idFrontCard"],
            ["inp_idBackFile", "zone_idBackCard"],
            ["inp_civilRegFile", "zone_civilRegCard"]
        ];
        let gridEl = document.getElementById("basmaDocUploadGrid");
        mapByInput.forEach(([inpId, zoneId]) => {
            const inp = document.getElementById(inpId);
            const card = inp ? inp.closest(".id-upload-zone") : null;
            if (card) {
                card.id = zoneId;
                if (!gridEl && card.parentElement) {
                    gridEl = card.parentElement;
                    gridEl.id = "basmaDocUploadGrid";
                }
            }
        });

        const exportIdBtn = bioSec.querySelector('button[onclick*="exportCurrentFormEmpIdToPdf"]');
        if (exportIdBtn && exportIdBtn.parentElement) {
            exportIdBtn.parentElement.id = "btnFormExportIdWrap";
        }

        const sel = document.getElementById("f_docTypeSelector");
        if (sel && !sel.hasAttribute("data-v81-strict")) {
            const prev = sel.value;
            sel.setAttribute("data-v81-strict", "1");
            sel.innerHTML = `
                <option value="">— اختر نوع الصورة / الوثيقة لإظهار حقلها فقط —</option>
                <option value="id">🪪 الهوية الشخصية (وجه + قفا فقط)</option>
                <option value="civil">📜 إخراج القيد فقط</option>
                <option value="personal">👤 الصورة الشخصية فقط</option>
            `;
            sel.value = ["id", "civil", "personal"].includes(prev) ? prev : "";
            window.toggleFormDocUploadZones(sel.value);
        }
    }

    window.toggleFormDocUploadZones = function(mode) {
        assignStrictDocZoneIdsV81();
        const grid = document.getElementById("basmaDocUploadGrid");
        const pCard = document.getElementById("zone_personalCard");
        const fCard = document.getElementById("zone_idFrontCard");
        const bCard = document.getElementById("zone_idBackCard");
        const cCard = document.getElementById("zone_civilRegCard");
        const cBtns = document.getElementById("civilPdfExportBtns");
        const idExportWrap = document.getElementById("btnFormExportIdWrap");

        const setVis = (el, show) => {
            if (!el) return;
            el.classList.toggle("hidden", !show);
            el.classList.toggle("v81-doc-hidden", !show);
        };

        // إخفاء كافة الحقول أولاً
        [pCard, fCard, bCard, cCard, cBtns, idExportWrap].forEach(el => setVis(el, false));
        document.getElementById("ocrActionToolbar")?.remove();

        if (!mode || !["id", "civil", "personal"].includes(mode)) {
            setVis(grid, false);
            return;
        }

        setVis(grid, true);
        if (mode === "id") {
            setVis(fCard, true);
            setVis(bCard, true);
            if (sessionRole !== "dept_head") setVis(idExportWrap, true);
        } else if (mode === "civil") {
            setVis(cCard, true);
            if (sessionRole !== "dept_head") setVis(cBtns, true);
        } else if (mode === "personal") {
            setVis(pCard, true);
        }
    };

    const _v81OrigLoadEmpForm = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await _v81OrigLoadEmpForm.apply(this, arguments);
        assignStrictDocZoneIdsV81();
        const sel = document.getElementById("f_docTypeSelector");
        if (sel) {
            sel.value = "";
            window.toggleFormDocUploadZones("");
        }
    };

    // ---- (4) إصلاح حفظ التأمينات الاجتماعية والرقم التأميني مباشرة من السجل الشامل بدون prompt ----
    window.closeV81SocialSecModal = function() {
        window._v81PauseBgPull = false;
        document.getElementById("v81SocialSecModal")?.remove();
    };

    window.openV81SocialSecModal = function(empId, preChecked = null) {
        if (typeof ensureV73SocialSecuritySchema === "function") ensureV73SocialSecuritySchema();
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;

        window._v81PauseBgPull = true;
        document.getElementById("v81SocialSecModal")?.remove();

        const isIns = preChecked !== null ? Boolean(preChecked) : Boolean(emp.socialSecurityRegistered);
        const curNum = String(emp.socialSecurityNumber || "").trim();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const safeId = esc(emp.id).replace(/'/g, "\\'");
        const fee = Math.round((Number(emp.salary) || 0) * 0.241);
        const cur = emp.currency || "ل.س قديم";

        document.body.insertAdjacentHTML("beforeend", `
            <div id="v81SocialSecModal" onclick="if(event.target===this) closeV81SocialSecModal()">
                <div class="lux-card max-w-md w-full p-5 text-right space-y-4 border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2.5 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="text-sm font-black text-sky-700">🛡️ بيانات التأمينات الاجتماعية — <span style="color:#15803d;">${esc(emp.name)}</span></h3>
                            <p class="text-[11px] font-bold opacity-80">الرقم الوظيفي: <b class="num-mono" style="color:#dc2626;">#${esc(emp.id)}</b> | القسم: ${esc(emp.mainDept)}</p>
                        </div>
                        <button type="button" onclick="closeV81SocialSecModal()" class="btn-lux btn-dark-lux !py-1 !px-2.5">✕</button>
                    </div>

                    <div class="space-y-3 text-xs">
                        <label class="flex items-center gap-3 p-3 rounded-xl border cursor-pointer font-extrabold" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <input type="checkbox" id="v81_ss_chk" ${isIns ? "checked" : ""} class="w-5 h-5 accent-sky-600 cursor-pointer">
                            <div>
                                <span class="block text-sm font-black">مسجّل في التأمينات الاجتماعية (مؤمّن)</span>
                                <span class="block text-[11px] font-bold opacity-75">اشتراك شهري 24.1% للعرض: <b class="num-mono text-emerald-700">${fee.toLocaleString()} ${esc(cur)}</b></span>
                            </div>
                        </label>

                        <div>
                            <label class="block font-extrabold mb-1.5 text-sky-800">🔢 الرقم التأميني للموظف:</label>
                            <input type="text" id="v81_ss_num" value="${esc(curNum)}" placeholder="أدخل الرقم التأميني هنا..." class="w-full lux-input num-mono text-center font-black !text-sm"
                                onkeydown="if(event.key==='Enter'){ event.preventDefault(); saveV81SocialSecModal('${safeId}'); }">
                        </div>
                    </div>

                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="closeV81SocialSecModal()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveV81SocialSecModal('${safeId}')" class="btn-lux btn-azure-primary !px-6"><span>💾 حفظ وتأكيد التأمينات</span></button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV81SocialSecModal = async function(empId) {
        const chk = document.getElementById("v81_ss_chk");
        const numInp = document.getElementById("v81_ss_num");
        const isIns = chk ? Boolean(chk.checked) : true;
        const ssNum = String(numInp?.value || "").trim();

        // جلب الكائن الحي مباشرة من المصفوفة الحالية قبل الحفظ لضمان عدم ضياع أي تعديل
        const liveEmp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!liveEmp) {
            closeV81SocialSecModal();
            return;
        }

        liveEmp.socialSecurityRegistered = isIns || Boolean(ssNum);
        liveEmp.socialSecurityNumber = liveEmp.socialSecurityRegistered ? ssNum : "";
        liveEmp._empUpdatedAt = Date.now();
        appData.isDefaultSeed = false;

        // مزامنة الحقول إذا كان نفس الموظف مفتوحاً في نموذج التعديل
        if (String(document.getElementById("f_id")?.value || "").trim() === String(liveEmp.id).trim()) {
            const fChk = document.getElementById("f_socialSecurityRegistered");
            const fNum = document.getElementById("f_socialSecurityNumber");
            if (fChk) fChk.checked = liveEmp.socialSecurityRegistered;
            if (fNum) fNum.value = liveEmp.socialSecurityNumber;
            if (typeof updateFormSocialSecurityPreviewV73 === "function") updateFormSocialSecurityPreviewV73();
        }

        if (typeof recordAuditLog === "function") {
            recordAuditLog(
                "التأمينات الاجتماعية",
                liveEmp.socialSecurityRegistered ? "حفظ وتحديث التأمينات" : "إلغاء التأمينات",
                liveEmp.name,
                liveEmp.id,
                liveEmp.socialSecurityRegistered ? `الرقم التأميني: ${liveEmp.socialSecurityNumber || "بدون رقم"}` : "غير مسجّل"
            );
        }

        closeV81SocialSecModal();
        const ok = await persistData();
        showToast(ok === false
            ? `⏳ تم تحديث التأمينات محلياً لـ (${liveEmp.name}) وجاري المزامنة...`
            : `✅ تم حفظ حالة التأمينات والرقم التأميني لـ (${liveEmp.name}) بنجاح`
        );
    };

    window.toggleEmpSocialSecurityV73 = async function(empId, isChecked) {
        if (typeof ensureV73SocialSecuritySchema === "function") ensureV73SocialSecuritySchema();
        const liveEmp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!liveEmp) return;

        const checkedVal = Boolean(isChecked);
        liveEmp.socialSecurityRegistered = checkedVal;
        liveEmp._empUpdatedAt = Date.now();
        appData.isDefaultSeed = false;

        if (String(document.getElementById("f_id")?.value || "").trim() === String(liveEmp.id).trim()) {
            const fChk = document.getElementById("f_socialSecurityRegistered");
            if (fChk) fChk.checked = checkedVal;
        }

        // حفظ فوري أولاً قبل فتح نافذة إدخال الرقم التأميني حتى لا يضيع التفعيل أبداً
        await persistData();

        if (checkedVal && !String(liveEmp.socialSecurityNumber || "").trim()) {
            window.openV81SocialSecModal(liveEmp.id, true);
        } else {
            showToast(checkedVal ? `🛡️ تم تفعيل وحفظ التأمينات لـ (${liveEmp.name})` : `✅ تم إلغاء وحفظ حالة التأمينات لـ (${liveEmp.name})`);
        }
    };

    window.editEmpSocialSecurityNumberV73 = async function(empId) {
        window.openV81SocialSecModal(empId, null);
    };

    // ---- (5) إيقاف عن العمل / عودة للعمل بتاريخ اليوم تلقائياً ----
    window.stopEmployeeWorkV81 = async function(empId) {
        const liveEmp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!liveEmp) return;
        if (sessionRole === "dept_head" && liveEmp.mainDept !== sessionDept) return;

        const todayIso = getLocalTodayIsoV81();
        if (!confirm(`⛔ هل تريد إيقاف الموظف (${liveEmp.name} — #${liveEmp.id}) عن العمل بتاريخ اليوم (${todayIso})؟\nسيتم نقله تلقائياً إلى قائمة «المتوقفون عن العمل».`)) return;

        liveEmp.endDate = todayIso;
        if (!Array.isArray(liveEmp.statusHistory)) liveEmp.statusHistory = [];
        liveEmp.statusHistory.unshift({
            action: "إيقاف عن العمل",
            date: todayIso,
            time: new Date().toLocaleString("ar-SY")
        });
        liveEmp._empUpdatedAt = Date.now();
        appData.isDefaultSeed = false;

        if (typeof recordAuditLog === "function") {
            recordAuditLog("حالة العمل", "إيقاف عن العمل", liveEmp.name, liveEmp.id, `تاريخ الإيقاف التلقائي: ${todayIso}`);
        }
        await persistData();
        showToast(`⛔ تم إيقاف (${liveEmp.name}) عن العمل بتاريخ ${todayIso} ونقله لقائمة المتوقفين`);
    };

    window.returnEmployeeToWorkV81 = async function(empId) {
        const liveEmp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!liveEmp) return;
        if (sessionRole === "dept_head" && liveEmp.mainDept !== sessionDept) return;

        const todayIso = getLocalTodayIsoV81();
        if (!confirm(`🔄 هل تريد تسجيل عودة الموظف (${liveEmp.name} — #${liveEmp.id}) إلى العمل بتاريخ اليوم (${todayIso})؟\nسيتم نقله تلقائياً إلى قائمة «القائمون على رأس عملهم».`)) return;

        const prevEnd = liveEmp.endDate || "";
        liveEmp.endDate = "";
        liveEmp.returnDate = todayIso;
        if (!liveEmp.hireDate) liveEmp.hireDate = todayIso;
        if (!Array.isArray(liveEmp.statusHistory)) liveEmp.statusHistory = [];
        liveEmp.statusHistory.unshift({
            action: "عودة للعمل",
            date: todayIso,
            prevEndDate: prevEnd,
            time: new Date().toLocaleString("ar-SY")
        });
        liveEmp._empUpdatedAt = Date.now();
        appData.isDefaultSeed = false;

        if (typeof recordAuditLog === "function") {
            recordAuditLog("حالة العمل", "عودة للعمل", liveEmp.name, liveEmp.id, `تاريخ العودة التلقائي: ${todayIso}${prevEnd ? " (بعد توقف " + prevEnd + ")" : ""}`);
        }
        await persistData();
        showToast(`🔄 تم تسجيل عودة (${liveEmp.name}) للعمل بتاريخ ${todayIso} ونقله للقائمين على رأس عملهم`);
    };

    function injectStopReturnButtonsV81() {
        if (sessionRole !== "hr") return;
        const emps = curComp()?.employees || [];

        ["masterTableBody", "dashboardQuickTable", "payrollTableBody"].forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb) return;
            tb.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const nameCell = tr.querySelector("td:nth-child(3)");
                const lastTd = tr.lastElementChild;
                if (!idCell || !lastTd) return;
                const empId = idCell.textContent.trim();
                const emp = emps.find(e => String(e.id).trim() === empId);
                if (!emp) return;

                const isStopped = getStatus(emp.endDate) === "متوقف عن العمل";
                const safeId = String(emp.id).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

                // إظهار شارة تاريخ العودة للعمل تحت الاسم إذا عاد للعمل مؤخراً
                if (nameCell && emp.returnDate && !isStopped && !nameCell.querySelector(".v81-return-date-pill")) {
                    const holder = nameCell.querySelector(".basma-bio-badges-holder") || nameCell;
                    holder.insertAdjacentHTML("beforeend", ` <span class="v81-return-date-pill num-mono no-print" title="تاريخ آخر عودة للعمل">🔄 عودة: ${emp.returnDate}</span>`);
                }

                // إزالة أي زر قديم وإعادة بنائه حسب الحالة الحالية بدقة (لا يظهر زر العودة للشغالين ولا زر الإيقاف للمتوقفين)
                lastTd.querySelectorAll(".v81-status-toggle-btn").forEach(b => b.remove());
                const actBox = lastTd.querySelector("div") || lastTd;
                const btnHtml = isStopped
                    ? `<button type="button" onclick="returnEmployeeToWorkV81('${safeId}')" class="v81-status-toggle-btn v81-btn-return-work no-print" title="إعادة الموظف للعمل بتاريخ اليوم تلقائياً"><span>🔄 عودة للعمل</span></button>`
                    : `<button type="button" onclick="stopEmployeeWorkV81('${safeId}')" class="v81-status-toggle-btn v81-btn-stop-work no-print" title="إيقاف الموظف عن العمل بتاريخ اليوم تلقائياً"><span>⛔ إيقاف عن العمل</span></button>`;

                actBox.insertAdjacentHTML("afterbegin", btnHtml);
            });
        });

        // إعادة تشغيل التنظيم الخفيف لصفوف الجدول مع إبقاء زر الإيقاف/العودة ظاهراً دائماً
        if (typeof compactTableActionRowsV70 === "function") {
            try { compactTableActionRowsV70(); } catch (e) {}
        }
    }

    // ---- (6) عزل القائمين على رأس عملهم والمتوقفين عن العمل بزرَّين مستقلين في السجل الشامل ومسير الرواتب ----
    window.setMasterStatusModeV81 = function(mode) {
        window.v81MasterStatusMode = (mode === "stopped") ? "stopped" : "active";
        window.renderMasterTable();
    };

    window.setPayrollStatusModeV81 = function(mode) {
        const sel = document.getElementById("pay_statusFilter");
        if (sel) {
            sel.value = (mode === "stopped") ? "متوقف عن العمل" : "على رأس عمله";
        }
        window.renderPayrollView();
    };

    function ensureAndSyncStatusSplitBarsV81() {
        if (sessionRole !== "hr") return;
        const emps = curComp()?.employees || [];
        const activeEmps = emps.filter(e => getStatus(e.endDate) === "على رأس عمله");
        const stoppedEmps = emps.filter(e => getStatus(e.endDate) === "متوقف عن العمل");

        // 1) شريط العزل في السجل الشامل (#view-master)
        const masterSec = document.getElementById("view-master");
        if (masterSec) {
            if (!document.getElementById("v81MasterStatusSplitBar")) {
                masterSec.insertAdjacentHTML("afterbegin", `
                    <div id="v81MasterStatusSplitBar" class="v81-status-split-bar no-print">
                        <div class="v81-status-tabs-group">
                            <button type="button" id="v81BtnMasterActive" onclick="setMasterStatusModeV81('active')" class="v81-split-btn">
                                <span>✅ القائمون على رأس عملهم</span>
                                <span id="v81MasterActiveCnt" class="v81-cnt-pill num-mono">0</span>
                            </button>
                            <button type="button" id="v81BtnMasterStopped" onclick="setMasterStatusModeV81('stopped')" class="v81-split-btn">
                                <span>🔴 المتوقفون عن العمل</span>
                                <span id="v81MasterStoppedCnt" class="v81-cnt-pill num-mono">0</span>
                            </button>
                        </div>
                        <span id="v81MasterSplitHint" class="text-xs font-extrabold opacity-80"></span>
                    </div>
                `);
            }
            const isAct = window.v81MasterStatusMode !== "stopped";
            document.getElementById("v81BtnMasterActive")?.classList.toggle("is-active-working", isAct);
            document.getElementById("v81BtnMasterStopped")?.classList.toggle("is-active-stopped", !isAct);
            const cA = document.getElementById("v81MasterActiveCnt");
            const cS = document.getElementById("v81MasterStoppedCnt");
            const hEl = document.getElementById("v81MasterSplitHint");
            if (cA) cA.innerText = activeEmps.length;
            if (cS) cS.innerText = stoppedEmps.length;
            if (hEl) hEl.innerText = isAct
                ? "معروض حالياً: القائمون على رأس عملهم فقط — أي إيقاف عن العمل ينقل الموظف تلقائياً لقائمة المتوقفين"
                : "معروض حالياً: المتوقفون عن العمل فقط — اضغط «🔄 عودة للعمل» لإرجاع أي موظف للقائمين على رأس عملهم";

            // تحديث عدادات أزرار الأقسام في السجل الشامل لتطابق الفئة المعروضة فقط (شغالين أو متوقفين)
            const targetSubset = isAct ? activeEmps : stoppedEmps;
            const depts = ["الكل", ...Object.keys(curComp().departments || {})];
            const bar = document.getElementById("sheetTabsBar");
            if (bar) {
                bar.innerHTML = depts.map(d => {
                    const cnt = d === "الكل" ? targetSubset.length : targetSubset.filter(e => e.mainDept === d).length;
                    const lbl = d === "الكل" ? (isAct ? "كل الشغالين" : "كل المتوقفين") : d;
                    return `<button onclick="activeMasterFilter='${escAttrJs(d)}'; renderMasterTable();" class="btn-lux ${activeMasterFilter === d ? 'btn-azure-primary' : 'btn-dark-lux'} !py-1.5 !px-4 !text-xs"><span>${lbl} (${cnt})</span></button>`;
                }).join("");
            }
        }

        // 2) شريط العزل في مسير الرواتب (#view-payroll)
        const paySec = document.getElementById("view-payroll");
        if (paySec) {
            const topCard = paySec.querySelector(".lux-card.no-print");
            if (topCard && !document.getElementById("v81PayrollStatusSplitBar")) {
                topCard.insertAdjacentHTML("afterbegin", `
                    <div id="v81PayrollStatusSplitBar" class="v81-status-split-bar mb-3 no-print" style="background:var(--card-elevated);">
                        <div class="v81-status-tabs-group">
                            <button type="button" id="v81BtnPayActive" onclick="setPayrollStatusModeV81('active')" class="v81-split-btn">
                                <span>✅ القائمون على رأس عملهم</span>
                                <span id="v81PayActiveCnt" class="v81-cnt-pill num-mono">0</span>
                            </button>
                            <button type="button" id="v81BtnPayStopped" onclick="setPayrollStatusModeV81('stopped')" class="v81-split-btn">
                                <span>🔴 المتوقفون عن العمل</span>
                                <span id="v81PayStoppedCnt" class="v81-cnt-pill num-mono">0</span>
                            </button>
                        </div>
                        <span id="v81PaySplitHint" class="text-xs font-extrabold opacity-80"></span>
                    </div>
                `);
            }
            const payStatVal = document.getElementById("pay_statusFilter")?.value || "على رأس عمله";
            const isPayAct = payStatVal === "على رأس عمله";
            const isPayStop = payStatVal === "متوقف عن العمل";
            document.getElementById("v81BtnPayActive")?.classList.toggle("is-active-working", isPayAct);
            document.getElementById("v81BtnPayStopped")?.classList.toggle("is-active-stopped", isPayStop);
            const pA = document.getElementById("v81PayActiveCnt");
            const pS = document.getElementById("v81PayStoppedCnt");
            const pH = document.getElementById("v81PaySplitHint");
            if (pA) pA.innerText = activeEmps.length;
            if (pS) pS.innerText = stoppedEmps.length;
            if (pH) pH.innerText = isPayStop
                ? "مسير رواتب المتوقفين عن العمل (للتصفية النهائية)"
                : (isPayAct ? "مسير رواتب القائمين على رأس عملهم فقط" : "عرض جميع الموظفين (نشط + متوقف)");
        }
    }

    function applyMasterStatusIsolationV81() {
        if (sessionRole !== "hr") return;
        const tbody = document.getElementById("masterTableBody");
        if (!tbody) return;
        const emps = curComp()?.employees || [];
        const wantStopped = window.v81MasterStatusMode === "stopped";
        let visIdx = 0;

        Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
            if (tr.classList.contains("master-id-empty-row") || tr.classList.contains("v81-empty-status-row")) return;
            const idCell = tr.querySelector("td:nth-child(2)");
            if (!idCell) return;
            const empId = idCell.textContent.trim();
            const emp = emps.find(e => String(e.id).trim() === empId);
            if (!emp) return;

            const isStopped = getStatus(emp.endDate) === "متوقف عن العمل";
            if (wantStopped !== isStopped) {
                tr.style.display = "none";
                tr.dataset.v81HiddenByStatus = "1";
            } else {
                if (tr.dataset.v81HiddenByStatus === "1") {
                    delete tr.dataset.v81HiddenByStatus;
                }
                if (tr.style.display !== "none") {
                    visIdx++;
                    const seqCell = tr.querySelector("td:nth-child(1)");
                    if (seqCell) seqCell.textContent = String(visIdx);
                }
            }
        });

        tbody.querySelectorAll(".v81-empty-status-row").forEach(r => r.remove());
        if (visIdx === 0) {
            tbody.insertAdjacentHTML("beforeend", `
                <tr class="v81-empty-status-row">
                    <td colspan="18" class="p-6 text-center font-black opacity-75">
                        ${wantStopped ? "لا يوجد موظفون متوقفون عن العمل في هذا العرض." : "لا يوجد موظفون قائمون على رأس عملهم في هذا العرض."}
                    </td>
                </tr>
            `);
        }
    }

    // ربط حزمة v81 بدورات العرض
    const _v81OrigRenderMaster = window.renderMasterTable;
    window.renderMasterTable = function() {
        const res = _v81OrigRenderMaster.apply(this, arguments);
        ensureAndSyncStatusSplitBarsV81();
        applyMasterStatusIsolationV81();
        injectStopReturnButtonsV81();
        return res;
    };

    const _v81OrigRenderPayroll = window.renderPayrollView;
    window.renderPayrollView = function() {
        const res = _v81OrigRenderPayroll.apply(this, arguments);
        ensureAndSyncStatusSplitBarsV81();
        injectStopReturnButtonsV81();
        return res;
    };

    const _v81OrigRenderDash = window.renderDashboard;
    if (typeof _v81OrigRenderDash === "function") {
        window.renderDashboard = function() {
            const res = _v81OrigRenderDash.apply(this, arguments);
            injectStopReturnButtonsV81();
            return res;
        };
    }

    const _v81OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v81OrigRenderAll.apply(this, arguments);
        assignStrictDocZoneIdsV81();
        ensureAndSyncStatusSplitBarsV81();
        applyMasterStatusIsolationV81();
        injectStopReturnButtonsV81();
        return res;
    };

    setTimeout(() => {
        assignStrictDocZoneIdsV81();
        ensureAndSyncStatusSplitBarsV81();
        applyMasterStatusIsolationV81();
        injectStopReturnButtonsV81();
    }, 360);


    // ==================== 82. حزمة الترقية v82: تطوير تقارير الحركات الاقتصادية الذكية (تكبير مصفوفة الدخول والخروج + تمييز البصمة الواحدة + عمود العطل + التقرير المالي الدوامي الشامل + 3 تقارير ذكية جديدة) ====================

    function isDaySinglePunchV82(dr) {
        if (!dr) return false;
        if (dr.missingOut) return true;
        const inT = String(dr.in || "").trim();
        const outT = String(dr.out || "").trim();
        const emptyOut = !outT || outT === "-" || outT === "—" || outT === "?" || outT === "ناقص" || outT.includes("?");
        const emptyIn = !inT || inT === "-" || inT === "—" || inT === "?" || inT.includes("?");
        if ((inT && !emptyIn && emptyOut) || (outT && !emptyOut && emptyIn)) return true;
        if (inT && outT && !emptyIn && inT === outT) return true;
        return false;
    }

    function analyzeEmpMonthAttendanceV82(emp, ym, daysCount) {
        const rec = emp?.monthlyAttendance?.[ym];
        const recDays = (rec && rec.days && typeof rec.days === "object") ? rec.days : {};
        const [yr, mo] = ym.split("-").map(Number);

        let daysPresent = 0;
        let totalHours = 0;
        let nightShiftCount = 0;
        const singlePunchList = [];

        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const dr = recDays[ds];
            if (!dr) continue;
            daysPresent++;
            const hrs = Number(dr.hours) || 0;
            totalHours += hrs;
            if (dr.isNightShift) nightShiftCount++;
            if (isDaySinglePunchV82(dr)) {
                const inT = String(dr.in || "").trim();
                const outT = String(dr.out || "").trim();
                const shownTime = (inT && inT !== "-" && inT !== "—") ? inT : outT;
                singlePunchList.push({ day: d, dateStr: ds, time: shownTime || "—", hours: hrs });
            }
        }

        totalHours = Number(totalHours.toFixed(1));
        const offDays = Math.max(0, daysCount - daysPresent);
        const hasPunches = daysPresent > 0;
        const attendancePct = daysCount > 0 ? Math.round((daysPresent / daysCount) * 100) : 0;
        const baseSal = Number(emp?.salary) || 0;
        const hourlyRate = baseSal / 208;
        const overtimeHours = totalHours > 208 ? Number((totalHours - 208).toFixed(1)) : 0;
        const shortageHours = (hasPunches && totalHours < 208) ? Number((208 - totalHours).toFixed(1)) : 0;
        const overtimePayEst = Math.round(overtimeHours * hourlyRate * 1.5);
        const shortageDedEst = Math.round(shortageHours * hourlyRate);
        const advObj = window.getEmpAdvancesTotalV78 ? window.getEmpAdvancesTotalV78(emp) : { totalDeductions: Number(emp?.deductions) || 0, currency: emp?.currency || "ل.س قديم" };
        const advances = Number(advObj.totalDeductions) || 0;
        const bonuses = Number(emp?.bonus) || 0;
        const currency = advObj.currency || emp?.currency || "ل.س قديم";

        return {
            recDays,
            hasPunches,
            daysPresent,
            offDays,
            totalHours,
            singlePunchList,
            singlePunchCount: singlePunchList.length,
            nightShiftCount,
            attendancePct,
            baseSal,
            overtimeHours,
            shortageHours,
            overtimePayEst,
            shortageDedEst,
            advances,
            bonuses,
            currency
        };
    }

    const V82_ECON_MODES = [
        "matrix_hours",
        "matrix_inout",
        "quad_cards",
        "summary_hours_adv",
        "smart_single_punch_audit",
        "smart_overtime_night",
        "smart_dept_exec"
    ];

    window.selectEconPrintMode = function(mode) {
        selectedEconPrintMode = V82_ECON_MODES.includes(mode) ? mode : "matrix_hours";
        V82_ECON_MODES.forEach(m => {
            document.getElementById("econCard_" + m)?.classList.toggle("econ-active", m === selectedEconPrintMode);
        });
    };

    window.openEconomicalAttendancePrintModal = function() {
        if (sessionRole === "dept_head") return;
        ensureV10AttendanceFields();
        const curM = document.getElementById("pay_month")?.value || getCurrentYearMonthV78();
        const monthsSet = new Set([curM]);
        (curComp().employees || []).forEach(e => Object.keys(e.monthlyAttendance || {}).forEach(m => monthsSet.add(m)));
        const months = Array.from(monthsSet).sort().reverse();
        const depts = Object.keys(curComp().departments || {});

        document.getElementById("econPrintAttModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="econPrintAttModal" class="fixed inset-0 z-[9995] bg-slate-950/80 flex items-center justify-center p-3 md:p-4 backdrop-blur-sm" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-5xl w-full p-5 md:p-6 text-right space-y-3.5 border-2 border-teal-500 max-h-[94vh] overflow-y-auto">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black text-teal-800">🖨️ محرك تقارير الحركات الاقتصادية والذكية (7 أنماط احترافية)</h3>
                            <p class="text-xs font-bold opacity-80">مصفوفة الدخول والخروج المكبّرة + تمييز أيام البصمة الواحدة + عمود أيام العطل + التقرير المالي والدوامي + تقارير ذكية للتدقيق والإدارة</p>
                        </div>
                        <button type="button" onclick="document.getElementById('econPrintAttModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>

                    <!-- الصف الأول: الشهر + القسم الرئيسي + القسم الفرعي (مع اختيار متعدد للاستثناء v80) -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1">📅 الشهر المطلوب طباعته:</label>
                            <select id="ep_monthSel" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input num-mono font-bold">
                                ${months.map(m => `<option value="${m}" ${m === curM ? 'selected' : ''}>${m}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">🏢 القسم الرئيسي:</label>
                            <select id="ep_deptSel" onchange="populateEpSubDepts(); refreshEconLiveSummaryV79();" class="w-full lux-input font-bold">
                                <option value="الكل">كل الأقسام الرئيسية</option>
                                ${depts.map(d => `<option value="${d}">${d}</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">📂 القسم الفرعي:</label>
                            <select id="ep_subDeptSel" onchange="onEpSubDeptChangeV80()" class="w-full lux-input font-bold">
                                <option value="الكل">كل الأقسام الفرعية</option>
                                <option value="__EXCLUDE__">🚫 كل الأقسام الفرعية باستثناء... (اختيار متعدد)</option>
                            </select>
                        </div>
                    </div>
                    <div id="v80_ep_excludeBox" class="hidden"></div>

                    <!-- الصف الثاني: حالة العمل + فلتر البصمات + الفرز -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1 text-sky-800">👤 حالة الموظفين المشمولين:</label>
                            <select id="ep_statusSel" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-extrabold">
                                <option value="على رأس عمله">✅ على رأس عملهم فقط</option>
                                <option value="الكل">📋 الجميع (على رأس عمله + متوقف)</option>
                                <option value="متوقف عن العمل">🔴 المتوقفون عن العمل فقط</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1 text-teal-800">🕒 فلتر البصمات بالحركات:</label>
                            <select id="ep_punchSel" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-extrabold">
                                <option value="has_punches">✅ لديهم بصمات بالحركات فقط</option>
                                <option value="الكل">📋 الجميع (ببصمات أو بدون)</option>
                                <option value="no_punches">🔴 بدون بصمات بالحركات فقط</option>
                                <option value="missing_out">⚠️ لديهم بصمات مفردة/ناقصة فقط</option>
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">⇅ ترتيب (فرز) الطباعة:</label>
                            <select id="ep_sortBy" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-bold">
                                <option value="dept_sub_name">قسم رئيسي ⬅️ فرعي ⬅️ الاسم</option>
                                <option value="dept_sub_id">قسم رئيسي ⬅️ فرعي ⬅️ الرقم (ID)</option>
                                <option value="status_dept">الحالة (نشط ثم متوقف) ⬅️ القسم</option>
                                <option value="hours_desc">الأعلى ساعات دوام أولاً</option>
                                <option value="id">الرقم الوظيفي (ID)</option>
                                <option value="name">الاسم أبجدياً</option>
                            </select>
                        </div>
                    </div>

                    <!-- الصف الثالث: خيارات التنسيق -->
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                        <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="ep_splitByDept" checked class="w-4 h-4 accent-sky-600">
                            <span>📄 فصل كل قسم رئيسي بصفحة مستقلة</span>
                        </label>
                        <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="ep_exceptionsOnly" onchange="refreshEconLiveSummaryV79()" class="w-4 h-4 accent-amber-600">
                            <span>⚠️ الاستثناءات فقط (نقص ساعات / بصمة مفردة)</span>
                        </label>
                        <label class="flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <input type="checkbox" id="ep_showStamp" checked class="w-4 h-4 accent-teal-600">
                            <span>🖋️ تضمين الختم الرسمي وتوقيع HR</span>
                        </label>
                    </div>

                    <!-- مؤشر العدد المطابق الحي -->
                    <div id="ep_liveMatchBadge" class="v79-live-count-pill"></div>

                    <!-- أنماط وتقارير الطباعة السبعة -->
                    <div class="space-y-2 text-xs">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="font-black">اختر التقرير أو نمط الطباعة الذكي:</span>
                            <span class="text-[11px] font-bold opacity-75">الاسم بالأخضر الكبير • ID بالأحمر الكبير • البصمة الواحدة باللون البرتقالي</span>
                        </div>
                        <div class="v82-econ-modes-grid">
                            <div id="econCard_matrix_hours" onclick="selectEconPrintMode('matrix_hours')" class="econ-mode-card econ-active">
                                <div>
                                    <div class="text-xs font-black mb-1">📊 1. مصفوفة الساعات + العطل</div>
                                    <p class="text-[10.5px] font-bold opacity-85">الأيام 1–31 ساعات + تمييز البصمة الواحدة + عمود أيام الدوام وعمود العطل.</p>
                                </div>
                                <div class="mt-2"><span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 font-black text-[9.5px]">اقتصادي فائق التوفير</span></div>
                            </div>

                            <div id="econCard_matrix_inout" onclick="selectEconPrintMode('matrix_inout')" class="econ-mode-card">
                                <div>
                                    <div class="text-xs font-black mb-1">🕒 2. مصفوفة الدخول والخروج (مكبّرة)</div>
                                    <p class="text-[10.5px] font-bold opacity-85">خط وخانات أكبر + تلوين الأيام ببصمة واحدة بالبرتقالي + عمود أيام العطل.</p>
                                </div>
                                <div class="mt-2"><span class="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-800 font-black text-[9.5px]">محدّث • واضح ومكبّر</span></div>
                            </div>

                            <div id="econCard_summary_hours_adv" onclick="selectEconPrintMode('summary_hours_adv')" class="econ-mode-card">
                                <div>
                                    <div class="text-xs font-black mb-1">💰 3. كشف الدوام والعطل والسلف والمكافآت</div>
                                    <p class="text-[10.5px] font-bold opacity-85">الاسم + ID + الساعات + أيام الدوام + أيام العطل + قيمة السلف + المكافآت.</p>
                                </div>
                                <div class="mt-2"><span class="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-800 font-black text-[9.5px]">شامل ومالي جاهز للتدقيق</span></div>
                            </div>

                            <div id="econCard_quad_cards" onclick="selectEconPrintMode('quad_cards')" class="econ-mode-card">
                                <div>
                                    <div class="text-xs font-black mb-1">✂️ 4. البطاقات الرباعية للقص</div>
                                    <p class="text-[10.5px] font-bold opacity-85">4 كشوف كاملة بكل ورقة A4 مع الدوام والعطل والسلف والمكافآت وتوقيع العامل.</p>
                                </div>
                                <div class="mt-2"><span class="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-800 font-black text-[9.5px]">4 موظفين في ورقة A4</span></div>
                            </div>

                            <div id="econCard_smart_single_punch_audit" onclick="selectEconPrintMode('smart_single_punch_audit')" class="econ-mode-card">
                                <div>
                                    <div class="text-xs font-black mb-1">🚨 5. تدقيق البصمات المفردة والغياب</div>
                                    <p class="text-[10.5px] font-bold opacity-85">يكشف تلقائياً كل يوم ببصمة واحدة مع تاريخه ووقته الدقيق لمعالجته قبل الرواتب.</p>
                                </div>
                                <div class="mt-2"><span class="v82-smart-tag">✨ تقرير ذكي جديد</span></div>
                            </div>

                            <div id="econCard_smart_overtime_night" onclick="selectEconPrintMode('smart_overtime_night')" class="econ-mode-card">
                                <div>
                                    <div class="text-xs font-black mb-1">🌙 6. الورديات الليلية والإضافي (208 س)</div>
                                    <p class="text-[10.5px] font-bold opacity-85">عدد الورديات الليلية + ساعات الإضافي فوق 208 أو النقص + مبلغ الإضافي ×1.5.</p>
                                </div>
                                <div class="mt-2"><span class="v82-smart-tag">✨ تقرير ذكي جديد</span></div>
                            </div>

                            <div id="econCard_smart_dept_exec" onclick="selectEconPrintMode('smart_dept_exec')" class="econ-mode-card md:col-span-2">
                                <div>
                                    <div class="text-xs font-black mb-1">🏆 7. التقرير التنفيذي المقارن للأقسام والالتزام (للإدارة العليا)</div>
                                    <p class="text-[10.5px] font-bold opacity-85">مقارنة شاملة لكل قسم (عدد الموظفين، الدوام، العطل، نسبة الالتزام %، الساعات، البصمات المفردة، السلف والمكافآت) + قائمة أعلى 5 موظفين التزاماً.</p>
                                </div>
                                <div class="mt-2"><span class="v82-smart-tag">✨ تقرير ذكي جديد • ملخص تنفيذي فاخر</span></div>
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="exportEconomicalPrintExcelV79()" class="btn-lux btn-cyan-glass !px-5"><span>📥 تصدير هذا التقرير إلى Excel</span></button>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="document.getElementById('econPrintAttModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                            <button type="button" onclick="launchEconomicalPrintWindow()" class="btn-lux btn-azure-primary !px-7"><span>🖨️ معاينة وطباعة الآن</span></button>
                        </div>
                    </div>
                </div>
            </div>
        `);
        selectedEconPrintMode = "matrix_inout";
        selectEconPrintMode("matrix_inout");
        populateEpSubDepts();
        refreshEconLiveSummaryV79();
    };

    window.launchEconomicalPrintWindow = function() {
        const { emps, ym, deptF, subDeptF, statusF, punchF, excOnly } = getEconFilteredEmployeesV79();
        if (!emps.length) {
            alert("⚠️ لا يوجد موظفون مطابقون لخيارات الطباعة الحالية! عدّل فلتر الحالة أو البصمات.");
            return;
        }
        const splitByDept = document.getElementById("ep_splitByDept")?.checked || false;
        const showStamp = document.getElementById("ep_showStamp")?.checked !== false;
        const pCfg = appData.platformConfig || {};
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const statusLbl = statusF === "الكل" ? "الجميع (نشط + متوقف)" : statusF;
        const punchLblMap = { has_punches: "أصحاب البصمات فقط", "الكل": "الكل", no_punches: "بدون بصمات", missing_out: "بصمات مفردة/ناقصة" };
        const punchLbl = punchLblMap[punchF] || punchF;

        const epExclAll = (subDeptF === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("ep", deptF) : [];
        const epSubSuffix = subDeptF === "__EXCLUDE__"
            ? (epExclAll.length ? ` — باستثناء: ${epExclAll.join("، ")}` : "")
            : (subDeptF !== "الكل" ? ` — ${subDeptF}` : "");

        const groups = [];
        if (splitByDept && deptF === "الكل" && selectedEconPrintMode !== "smart_dept_exec") {
            const byDept = {};
            emps.forEach(e => {
                const d = e.mainDept || "غير مصنف";
                if (!byDept[d]) byDept[d] = [];
                byDept[d].push(e);
            });
            Object.keys(byDept).sort((a, b) => a.localeCompare(b, "ar")).forEach(d => {
                groups.push({ label: `قسم: ${d}${epSubSuffix}`, list: byDept[d] });
            });
        } else {
            groups.push({ label: `القسم: ${deptF}${epSubSuffix}`, list: emps });
        }

        const stampHtml = (showStamp && typeof RED_OFFICIAL_HR_STAMP_HTML !== "undefined")
            ? `<div style="width:130px;height:48px;">${RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")}</div>`
            : `<span>معتمد عبر ${esc(pCfg.platformName || "منصة بصمة")}</span>`;

        const buildHdr = (titleSub, grpLabel, count, mainDeptOverride, subNoteOverride) => {
            const rawClean = String(grpLabel || "").replace(/^(?:القسم|قسم):\s*/, "").trim();
            let heroDept = mainDeptOverride || rawClean.split(" — ")[0].trim();
            if (!heroDept || heroDept === "الكل") {
                const uniqD = Array.from(new Set(emps.map(e => e.mainDept).filter(Boolean)));
                heroDept = uniqD.length === 1 ? uniqD[0] : "جميع الأقسام";
            }
            const heroSub = subNoteOverride !== undefined
                ? subNoteOverride
                : (rawClean.includes(" — ") ? rawClean.split(" — ").slice(1).join(" — ") : "");
            return `
            <div class="doc-hdr">
                <div style="flex:1;min-width:0;">
                    <h1>${esc(pCfg.platformName || 'منصة بصمة')} — ${esc(curComp().name)}</h1>
                    <div class="sub">${esc(titleSub)} (${ym}) | الحالة: (${statusLbl}) | البصمات: (${punchLbl})${excOnly ? ' | الاستثناءات فقط' : ''}</div>
                </div>
                <div class="doc-hdr-dept-hero">
                    <span class="doc-hdr-dept-kicker">القسم الرئيسي</span>
                    <span class="doc-hdr-dept-name">${esc(heroDept)}</span>
                    ${heroSub ? `<span class="doc-hdr-dept-sub">${esc(heroSub)}</span>` : ""}
                </div>
                <div style="flex:1;text-align:left;font-size:9.5px;font-weight:800;">
                    <div>إعداد: ${esc(pCfg.ownerName || OWNER_NAME)} — ${esc(pCfg.ownerPhone || OWNER_PHONE)}</div>
                    <div>عدد الموظفين: ${count} | أيام الشهر: ${daysCount} | الطباعة: ${getBasmaLocalDateIso()}</div>
                </div>
            </div>
            `;
        };
        const ftrHtml = `
            <div class="doc-ftr" style="align-items:center;">
                <span>اعتماد مدير الموارد البشرية (HR): ${esc(pCfg.ownerName || OWNER_NAME)} (${esc(pCfg.ownerPhone || OWNER_PHONE)})</span>
                ${stampHtml}
                <span>توقيع الإدارة العامة: ............................</span>
            </div>
        `;

        // ==================== النمط 1 و 2: مصفوفة الساعات / مصفوفة الدخول والخروج المكبّرة + البصمة الواحدة + عمود العطل ====================
        if (selectedEconPrintMode === "matrix_hours" || selectedEconPrintMode === "matrix_inout") {
            const isInOut = (selectedEconPrintMode === "matrix_inout");
            const dayHeaders = Array.from({ length: daysCount }, (_, i) => `<th style="width:2.32%;">${i + 1}</th>`).join("");
            const legendBar = `
                <div class="matrix-legend-bar">
                    <span>دليل الألوان:</span>
                    <span><i class="lg-dot lg-dot-ok"></i> دوام مكتمل (دخول + خروج)</span>
                    <span><i class="lg-dot lg-dot-single"></i> يوم ببصمة واحدة فقط (ناقص — برتقالي)</span>
                    <span><i class="lg-dot lg-dot-night"></i> وردية ليلية</span>
                    <span><i class="lg-dot lg-dot-off"></i> عطلة / غياب (محسوبة في عمود العطل)</span>
                </div>
            `;

            const sectionsHtml = groups.map(grp => {
                let grpWorkSum = 0, grpOffSum = 0, grpHoursSum = 0, grpSingleSum = 0;
                const rowsHtml = grp.list.map((e, idx) => {
                    const stInfo = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    const isStop = getStatus(e.endDate) === "متوقف عن العمل";
                    grpWorkSum += stInfo.daysPresent;
                    grpOffSum += stInfo.offDays;
                    grpHoursSum += stInfo.totalHours;
                    grpSingleSum += stInfo.singlePunchCount;

                    const cells = [];
                    for (let d = 1; d <= daysCount; d++) {
                        const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                        const dr = stInfo.recDays[ds];
                        if (!dr) {
                            cells.push(`<td class="cell-abs">-</td>`);
                        } else {
                            const isSingle = isDaySinglePunchV82(dr);
                            const cls = isSingle ? "cell-single-punch" : (dr.isNightShift ? "cell-night-shift" : "");
                            if (isInOut) {
                                const inVal = esc(dr.in || "—");
                                const outVal = isSingle ? "⚠️بصمة1" : esc(dr.out || "—");
                                cells.push(`<td class="${cls}"><span class="io-in">${inVal}</span><span class="io-out">${outVal}</span></td>`);
                            } else {
                                cells.push(`<td class="${cls}">${isSingle ? (dr.hours + '⚠️') : dr.hours}</td>`);
                            }
                        }
                    }
                    const stopTag = isStop ? ` <span class="v79-badge-stopped-inline">متوقف</span>` : "";
                    const singleTag = stInfo.singlePunchCount > 0 ? ` <span style="color:#c2410c;font-size:7.5px;font-weight:900;">(⚠️${stInfo.singlePunchCount})</span>` : "";
                    return `
                        <tr class="${isStop ? 'row-inactive' : ''}">
                            <td>${idx + 1}</td>
                            <td class="rep-id-red" style="font-size:${isInOut ? '12px' : '11.5px'} !important;">${esc(e.id)}</td>
                            <td class="td-name"><span class="rep-name-green" style="font-size:${isInOut ? '12px' : '11.5px'} !important;">${esc(e.name)}</span>${stopTag}${singleTag}<span class="sub-dept-tiny">${esc(e.mainDept)} — ${esc(e.subDept || '')}</span></td>
                            ${cells.join("")}
                            <td class="cell-work-lg">${stInfo.daysPresent}</td>
                            <td class="cell-off">${stInfo.offDays}</td>
                            <td class="cell-tot-lg">${stInfo.totalHours}</td>
                        </tr>
                    `;
                }).join("");
                grpHoursSum = Number(grpHoursSum.toFixed(1));
                return `
                    <div class="dept-section-page">
                        ${buildHdr(isInOut ? "مصفوفة الدخول والخروج المكبّرة (مع تمييز البصمة الواحدة والعطل)" : "مصفوفة ساعات الدوام والعطل الشهرية", grp.label, grp.list.length)}
                        ${legendBar}
                        <table class="matrix ${isInOut ? 'matrix-inout-lg' : 'matrix-hours-v82'}">
                            <thead>
                                <tr>
                                    <th style="width:1.9%;">م</th>
                                    <th style="width:3.8%;">ID</th>
                                    <th style="width:12.6%;">الاسم / القسم الفرعي</th>
                                    ${dayHeaders}
                                    <th style="width:3.0%;">دوام</th>
                                    <th style="width:3.0%;background:#9f1239;">عطل</th>
                                    <th style="width:4.1%;">ساعات</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr style="background:#0f294a;color:#fff;font-weight:900;">
                                    <td colspan="${daysCount + 3}" style="text-align:left;padding:5px 8px;color:#fff;font-size:9.5px;">إجمالي المجموعة (${grp.list.length} موظف${grpSingleSum > 0 ? ' | إجمالي أيام البصمة الواحدة: ' + grpSingleSum : ''}):</td>
                                    <td style="color:#6ee7b7;font-size:9.5px;">${grpWorkSum}</td>
                                    <td style="color:#fda4af;font-size:9.5px;">${grpOffSum}</td>
                                    <td style="color:#fde047;font-size:9.5px;">${grpHoursSum}</td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`${isInOut ? 'مصفوفة_الدخول_والخروج' : 'مصفوفة_الساعات'}_${ym}`, "landscape", sectionsHtml);

        // ==================== النمط 3: التقرير الشامل (الاسم + ID + الساعات + أيام الدوام + العطل + السلف + المكافآت) ====================
        } else if (selectedEconPrintMode === "summary_hours_adv") {
            const sectionsHtml = groups.map(grp => {
                let sWork = 0, sOff = 0, sHours = 0, sSingle = 0;
                const advMap = {}, bonMap = {};
                const rowsHtml = grp.list.map((e, idx) => {
                    const stInfo = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    const isStop = getStatus(e.endDate) === "متوقف عن العمل";
                    sWork += stInfo.daysPresent;
                    sOff += stInfo.offDays;
                    sHours += stInfo.totalHours;
                    sSingle += stInfo.singlePunchCount;
                    advMap[stInfo.currency] = (advMap[stInfo.currency] || 0) + stInfo.advances;
                    bonMap[stInfo.currency] = (bonMap[stInfo.currency] || 0) + stInfo.bonuses;

                    return `
                        <tr class="${isStop ? 'row-inactive' : ''}">
                            <td>${idx + 1}</td>
                            <td class="rep-id-red">${esc(e.id)}</td>
                            <td style="text-align:right;">
                                <span class="rep-name-green">${esc(e.name)}</span>
                                ${isStop ? ' <span class="v79-badge-stopped-inline">متوقف</span>' : ''}
                                <div style="font-size:9px;color:#475569;font-weight:700;">${esc(e.mainDept)} — ${esc(e.subDept || '—')}</div>
                            </td>
                            <td style="font-weight:900;color:#166534;background:#ecfdf5;font-size:12px;">${stInfo.daysPresent} يوم</td>
                            <td style="font-weight:900;color:#be123c;background:#fff1f2;font-size:12px;">${stInfo.offDays} يوم</td>
                            <td style="font-weight:900;color:#0c4a6e;background:#f0f9ff;font-size:12.5px;">
                                ${stInfo.totalHours} س
                                ${stInfo.singlePunchCount > 0 ? `<div style="font-size:8.5px;color:#c2410c;">⚠️ ${stInfo.singlePunchCount} بصمة مفردة</div>` : ''}
                            </td>
                            <td style="font-weight:900;color:#be123c;font-size:11.5px;">${stInfo.advances.toLocaleString()} ${esc(stInfo.currency)}</td>
                            <td style="font-weight:900;color:#047857;font-size:11.5px;">${stInfo.bonuses.toLocaleString()} ${esc(stInfo.currency)}</td>
                            <td style="width:12%;"></td>
                        </tr>
                    `;
                }).join("");
                sHours = Number(sHours.toFixed(1));
                const kpiHtml = `
                    <div class="kpi-print-grid">
                        <div class="kpi-print-box"><span>عدد الموظفين</span><b>${grp.list.length} موظف</b></div>
                        <div class="kpi-print-box"><span>إجمالي أيام الدوام</span><b style="color:#15803d;">${sWork} يوم</b></div>
                        <div class="kpi-print-box"><span>إجمالي أيام العطل</span><b style="color:#be123c;">${sOff} يوم</b></div>
                        <div class="kpi-print-box"><span>إجمالي الساعات</span><b style="color:#0369a1;">${sHours} س</b></div>
                        <div class="kpi-print-box"><span>إجمالي السلف</span><b style="color:#dc2626;">${formatCurrencyTotalsMapV78(advMap)}</b></div>
                        <div class="kpi-print-box"><span>إجمالي المكافآت</span><b style="color:#047857;">${formatCurrencyTotalsMapV78(bonMap)}</b></div>
                    </div>
                `;
                return `
                    <div class="dept-section-page">
                        ${buildHdr("تقرير الساعات وأيام الدوام والعطل والسلف والمكافآت", grp.label, grp.list.length)}
                        ${kpiHtml}
                        <table class="pro-rep">
                            <thead>
                                <tr>
                                    <th style="width:4%;">م</th>
                                    <th style="width:9%;">ID</th>
                                    <th style="width:24%;text-align:right;">اسم الموظف / القسم</th>
                                    <th style="width:9%;">أيام الدوام</th>
                                    <th style="width:9%;">أيام العطل</th>
                                    <th style="width:11%;">عدد الساعات</th>
                                    <th style="width:12%;">قيمة السلف</th>
                                    <th style="width:12%;">قيمة المكافآت</th>
                                    <th style="width:10%;">توقيع / ملاحظة</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="3" style="text-align:left;">الإجمالي العام (${grp.list.length} موظف${sSingle > 0 ? ' | ' + sSingle + ' بصمة مفردة' : ''}):</td>
                                    <td style="color:#6ee7b7 !important;">${sWork} يوم</td>
                                    <td style="color:#fda4af !important;">${sOff} يوم</td>
                                    <td style="color:#7dd3fc !important;">${sHours} س</td>
                                    <td style="color:#fde047 !important;">${formatCurrencyTotalsMapV78(advMap)}</td>
                                    <td style="color:#6ee7b7 !important;">${formatCurrencyTotalsMapV78(bonMap)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`تقرير_الدوام_والعطل_والسلف_والمكافآت_${ym}`, "landscape", sectionsHtml);

        // ==================== النمط 5 (ذكي جديد): تقرير تدقيق البصمات المفردة والغياب ====================
        } else if (selectedEconPrintMode === "smart_single_punch_audit") {
            const sectionsHtml = groups.map(grp => {
                const enriched = grp.list.map(e => ({ emp: e, info: analyzeEmpMonthAttendanceV82(e, ym, daysCount) }));
                // نعرض أصحاب البصمات المفردة أولاً، ثم الغائبين كلياً
                const flagged = enriched
                    .filter(x => x.info.singlePunchCount > 0 || !x.info.hasPunches)
                    .sort((a, b) => b.info.singlePunchCount - a.info.singlePunchCount);

                let totalSingles = 0, noPunchCnt = 0;
                const rowsHtml = !flagged.length
                    ? `<tr><td colspan="8" style="padding:18px;font-weight:900;color:#15803d;font-size:12px;">✅ ممتاز! لا توجد أي أيام ببصمة واحدة أو غياب كامل في هذه المجموعة لشهر ${ym}.</td></tr>`
                    : flagged.map(({ emp: e, info }, idx) => {
                        totalSingles += info.singlePunchCount;
                        if (!info.hasPunches) noPunchCnt++;
                        const chipsHtml = info.singlePunchList.length
                            ? info.singlePunchList.map(sp => `<span class="v82-single-chip">يوم ${sp.day} (${sp.time})</span>`).join(" ")
                            : `<span style="color:#dc2626;font-weight:900;">🔴 بدون أي بصمة مسجّلة طوال الشهر</span>`;
                        return `
                            <tr class="${!info.hasPunches ? 'row-inactive' : ''}">
                                <td>${idx + 1}</td>
                                <td class="rep-id-red">${esc(e.id)}</td>
                                <td style="text-align:right;">
                                    <span class="rep-name-green">${esc(e.name)}</span>
                                    <div style="font-size:9px;color:#475569;">${esc(e.mainDept)} — ${esc(e.subDept || '—')}</div>
                                </td>
                                <td style="font-weight:900;color:#166534;">${info.daysPresent} يوم</td>
                                <td style="font-weight:900;color:#be123c;">${info.offDays} يوم</td>
                                <td style="font-weight:900;color:#c2410c;background:#ffedd5;font-size:12px;">${info.singlePunchCount}</td>
                                <td style="text-align:right;line-height:1.6;">${chipsHtml}</td>
                                <td style="width:11%;"></td>
                            </tr>
                        `;
                    }).join("");

                return `
                    <div class="dept-section-page">
                        ${buildHdr("🚨 التقرير الذكي لتدقيق البصمات المفردة (بصمة واحدة) والغياب", grp.label, flagged.length)}
                        <div class="kpi-print-grid">
                            <div class="kpi-print-box"><span>إجمالي مفحوص</span><b>${grp.list.length} موظف</b></div>
                            <div class="kpi-print-box"><span>موظفون بحاجة لتدقيق</span><b style="color:#c2410c;">${flagged.length} موظف</b></div>
                            <div class="kpi-print-box"><span>إجمالي أيام البصمة الواحدة</span><b style="color:#ea580c;">${totalSingles} يوم</b></div>
                            <div class="kpi-print-box"><span>بدون بصمات نهائياً</span><b style="color:#dc2626;">${noPunchCnt} موظف</b></div>
                        </div>
                        <table class="pro-rep">
                            <thead>
                                <tr>
                                    <th style="width:4%;">م</th>
                                    <th style="width:8%;">ID</th>
                                    <th style="width:20%;text-align:right;">اسم الموظف / القسم</th>
                                    <th style="width:8%;">الدوام</th>
                                    <th style="width:8%;">العطل</th>
                                    <th style="width:9%;background:#c2410c;">بصمات مفردة</th>
                                    <th style="width:32%;text-align:right;">التواريخ والأوقات الدقيقة للبصمات الواحدة</th>
                                    <th style="width:11%;">قرار المدير</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="5" style="text-align:left;">إجمالي حالات التدقيق (${flagged.length} موظف):</td>
                                    <td style="color:#fed7aa !important;">${totalSingles} يوم</td>
                                    <td colspan="2" style="text-align:right;">يرجى استكمال أوقات الانصراف الناقصة قبل اعتماد الرواتب</td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`تدقيق_البصمات_المفردة_${ym}`, "landscape", sectionsHtml);

        // ==================== النمط 6 (ذكي جديد): تقرير الورديات الليلية والساعات الإضافية (208 س) ====================
        } else if (selectedEconPrintMode === "smart_overtime_night") {
            const sectionsHtml = groups.map(grp => {
                let sHrs = 0, sNight = 0, sOtH = 0, sShortH = 0;
                const otPayMap = {}, shDedMap = {};
                const rowsHtml = grp.list.map((e, idx) => {
                    const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    sHrs += info.totalHours;
                    sNight += info.nightShiftCount;
                    sOtH += info.overtimeHours;
                    sShortH += info.shortageHours;
                    otPayMap[info.currency] = (otPayMap[info.currency] || 0) + info.overtimePayEst;
                    shDedMap[info.currency] = (shDedMap[info.currency] || 0) + info.shortageDedEst;

                    return `
                        <tr>
                            <td>${idx + 1}</td>
                            <td class="rep-id-red">${esc(e.id)}</td>
                            <td style="text-align:right;">
                                <span class="rep-name-green">${esc(e.name)}</span>
                                <div style="font-size:9px;color:#475569;">${esc(e.mainDept)} — ${esc(e.subDept || '—')}</div>
                            </td>
                            <td style="font-weight:900;">${info.daysPresent} ي / <span style="color:#be123c;">${info.offDays} ع</span></td>
                            <td style="font-weight:900;color:#4338ca;background:#eef2ff;">${info.nightShiftCount} ليلة</td>
                            <td style="font-weight:900;color:#0c4a6e;font-size:12px;">${info.totalHours} س</td>
                            <td style="font-weight:900;color:#047857;background:#ecfdf5;">${info.overtimeHours > 0 ? '+' + info.overtimeHours + ' س' : '0'}</td>
                            <td style="font-weight:900;color:#065f46;background:#ecfdf5;">${info.overtimePayEst > 0 ? '+' + info.overtimePayEst.toLocaleString() + ' ' + esc(info.currency) : '0'}</td>
                            <td style="font-weight:900;color:#be123c;background:#fff1f2;">${info.shortageHours > 0 ? '-' + info.shortageHours + ' س' : '0'}</td>
                            <td style="font-weight:900;color:#9f1239;background:#fff1f2;">${info.shortageDedEst > 0 ? '-' + info.shortageDedEst.toLocaleString() + ' ' + esc(info.currency) : '0'}</td>
                            <td style="font-weight:900;">${info.attendancePct}%</td>
                        </tr>
                    `;
                }).join("");
                sHrs = Number(sHrs.toFixed(1));
                sOtH = Number(sOtH.toFixed(1));
                sShortH = Number(sShortH.toFixed(1));

                return `
                    <div class="dept-section-page">
                        ${buildHdr("🌙 التقرير الذكي للورديات الليلية والساعات الإضافية (معيار 208 ساعات)", grp.label, grp.list.length)}
                        <div class="kpi-print-grid">
                            <div class="kpi-print-box"><span>إجمالي الساعات</span><b style="color:#0369a1;">${sHrs} س</b></div>
                            <div class="kpi-print-box"><span>إجمالي الورديات الليلية</span><b style="color:#4338ca;">${sNight} ليلة</b></div>
                            <div class="kpi-print-box"><span>ساعات إضافية (&gt;208)</span><b style="color:#047857;">+${sOtH} س</b></div>
                            <div class="kpi-print-box"><span>تقدير الإضافي (×1.5)</span><b style="color:#065f46;">${formatCurrencyTotalsMapV78(otPayMap)}</b></div>
                            <div class="kpi-print-box"><span>تقدير حسم النقص</span><b style="color:#be123c;">${formatCurrencyTotalsMapV78(shDedMap)}</b></div>
                        </div>
                        <table class="pro-rep">
                            <thead>
                                <tr>
                                    <th style="width:3.5%;">م</th>
                                    <th style="width:7.5%;">ID</th>
                                    <th style="width:20%;text-align:right;">اسم الموظف / القسم</th>
                                    <th style="width:9%;">دوام / عطل</th>
                                    <th style="width:8%;">ورديات ليلية</th>
                                    <th style="width:9%;">إجمالي الساعات</th>
                                    <th style="width:8%;">إضافي (&gt;208)</th>
                                    <th style="width:11%;">مبلغ الإضافي (×1.5)</th>
                                    <th style="width:8%;">نقص (&lt;208)</th>
                                    <th style="width:10%;">حسم النقص</th>
                                    <th style="width:6%;">الالتزام</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="4" style="text-align:left;">الإجمالي (${grp.list.length} موظف):</td>
                                    <td style="color:#c7d2fe !important;">${sNight} ليلة</td>
                                    <td style="color:#7dd3fc !important;">${sHrs} س</td>
                                    <td style="color:#6ee7b7 !important;">+${sOtH} س</td>
                                    <td style="color:#6ee7b7 !important;">${formatCurrencyTotalsMapV78(otPayMap)}</td>
                                    <td style="color:#fda4af !important;">-${sShortH} س</td>
                                    <td style="color:#fda4af !important;">${formatCurrencyTotalsMapV78(shDedMap)}</td>
                                    <td>—</td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`تقرير_الورديات_الليلية_والإضافي_${ym}`, "landscape", sectionsHtml);

        // ==================== النمط 7 (ذكي جديد): التقرير التنفيذي المقارن للأقسام والالتزام ====================
        } else if (selectedEconPrintMode === "smart_dept_exec") {
            const deptMap = {};
            const allEnriched = [];
            let gEmps = 0, gWork = 0, gOff = 0, gHours = 0, gSingle = 0, gNight = 0;
            const gAdvMap = {}, gBonMap = {};

            emps.forEach(e => {
                const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                allEnriched.push({ emp: e, info });
                const dKey = e.mainDept || "غير مصنف";
                if (!deptMap[dKey]) {
                    deptMap[dKey] = { dept: dKey, count: 0, work: 0, off: 0, hours: 0, single: 0, night: 0, advMap: {}, bonMap: {} };
                }
                const dm = deptMap[dKey];
                dm.count++; dm.work += info.daysPresent; dm.off += info.offDays;
                dm.hours += info.totalHours; dm.single += info.singlePunchCount; dm.night += info.nightShiftCount;
                dm.advMap[info.currency] = (dm.advMap[info.currency] || 0) + info.advances;
                dm.bonMap[info.currency] = (dm.bonMap[info.currency] || 0) + info.bonuses;

                gEmps++; gWork += info.daysPresent; gOff += info.offDays;
                gHours += info.totalHours; gSingle += info.singlePunchCount; gNight += info.nightShiftCount;
                gAdvMap[info.currency] = (gAdvMap[info.currency] || 0) + info.advances;
                gBonMap[info.currency] = (gBonMap[info.currency] || 0) + info.bonuses;
            });
            gHours = Number(gHours.toFixed(1));
            const gAvgPct = (gEmps * daysCount) > 0 ? Math.round((gWork / (gEmps * daysCount)) * 100) : 0;

            const deptRows = Object.values(deptMap)
                .sort((a, b) => b.hours - a.hours)
                .map((dm, idx) => {
                    const pct = (dm.count * daysCount) > 0 ? Math.round((dm.work / (dm.count * daysCount)) * 100) : 0;
                    const avgHrs = dm.count > 0 ? (dm.hours / dm.count).toFixed(1) : "0";
                    return `
                        <tr>
                            <td>${idx + 1}</td>
                            <td style="text-align:right;font-weight:900;color:#0f294a;font-size:12px;">🏢 ${esc(dm.dept)}</td>
                            <td style="font-weight:900;">${dm.count}</td>
                            <td style="font-weight:900;color:#166534;">${dm.work} يوم</td>
                            <td style="font-weight:900;color:#be123c;">${dm.off} يوم</td>
                            <td style="font-weight:900;color:#0369a1;font-size:12px;">${Number(dm.hours.toFixed(1))} س</td>
                            <td style="font-weight:800;">${avgHrs} س/موظف</td>
                            <td style="font-weight:900;">${pct}% <span class="v82-pct-bar"><span class="v82-pct-fill" style="width:${pct}%;"></span></span></td>
                            <td style="font-weight:900;color:${dm.single > 0 ? '#c2410c' : '#15803d'};">${dm.single}</td>
                            <td style="font-weight:900;color:#be123c;">${formatCurrencyTotalsMapV78(dm.advMap)}</td>
                            <td style="font-weight:900;color:#047857;">${formatCurrencyTotalsMapV78(dm.bonMap)}</td>
                        </tr>
                    `;
                }).join("");

            const top5 = [...allEnriched]
                .filter(x => x.info.hasPunches)
                .sort((a, b) => b.info.totalHours - a.info.totalHours)
                .slice(0, 5);
            const top5Html = top5.length ? `
                <div class="v82-top-box">
                    <h3>🏆 لوحة الشرف — أعلى 5 موظفين التزاماً وساعات عمل خلال شهر (${ym})</h3>
                    <div class="v82-top-list">
                        ${top5.map((x, i) => `
                            <div class="v82-top-item">
                                <span style="color:#d97706;">#${i + 1}</span>
                                <span class="rep-name-green" style="font-size:11.5px !important;">${esc(x.emp.name)}</span>
                                <span class="rep-id-red" style="font-size:11px !important;">(${esc(x.emp.id)})</span>
                                <div style="font-size:9px;color:#334155;margin-top:2px;">${esc(x.emp.mainDept)} | <b>${x.info.totalHours} س</b> | دوام: ${x.info.daysPresent} ي | عطل: ${x.info.offDays} ي</div>
                            </div>
                        `).join("")}
                    </div>
                </div>
            ` : "";

            const execHtml = `
                <div class="dept-section-page">
                    ${buildHdr("🏆 التقرير التنفيذي المقارن للأقسام ومؤشرات الالتزام والمالية", `القسم: ${deptF}${epSubSuffix}`, gEmps)}
                    <div class="kpi-print-grid">
                        <div class="kpi-print-box"><span>إجمالي الكادر</span><b>${gEmps} موظف</b></div>
                        <div class="kpi-print-box"><span>إجمالي أيام الدوام</span><b style="color:#15803d;">${gWork} يوم</b></div>
                        <div class="kpi-print-box"><span>إجمالي أيام العطل</span><b style="color:#be123c;">${gOff} يوم</b></div>
                        <div class="kpi-print-box"><span>متوسط الالتزام العام</span><b style="color:#0369a1;">${gAvgPct}%</b></div>
                        <div class="kpi-print-box"><span>إجمالي الساعات</span><b style="color:#0c4a6e;">${gHours} س</b></div>
                        <div class="kpi-print-box"><span>بصمات مفردة</span><b style="color:#c2410c;">${gSingle}</b></div>
                        <div class="kpi-print-box"><span>إجمالي السلف</span><b style="color:#dc2626;">${formatCurrencyTotalsMapV78(gAdvMap)}</b></div>
                        <div class="kpi-print-box"><span>إجمالي المكافآت</span><b style="color:#047857;">${formatCurrencyTotalsMapV78(gBonMap)}</b></div>
                    </div>
                    <table class="pro-rep">
                        <thead>
                            <tr>
                                <th style="width:4%;">م</th>
                                <th style="width:16%;text-align:right;">القسم الرئيسي</th>
                                <th style="width:6%;">العدد</th>
                                <th style="width:8%;">أيام الدوام</th>
                                <th style="width:8%;">أيام العطل</th>
                                <th style="width:9%;">إجمالي الساعات</th>
                                <th style="width:9%;">المتوسط</th>
                                <th style="width:12%;">نسبة الالتزام</th>
                                <th style="width:7%;">بصمات مفردة</th>
                                <th style="width:11%;">إجمالي السلف</th>
                                <th style="width:10%;">إجمالي المكافآت</th>
                            </tr>
                        </thead>
                        <tbody>${deptRows}</tbody>
                        <tfoot>
                            <tr>
                                <td colspan="2" style="text-align:left;">الإجمالي التنفيذي العام:</td>
                                <td>${gEmps}</td>
                                <td style="color:#6ee7b7 !important;">${gWork} يوم</td>
                                <td style="color:#fda4af !important;">${gOff} يوم</td>
                                <td style="color:#7dd3fc !important;">${gHours} س</td>
                                <td>${gEmps ? (gHours / gEmps).toFixed(1) : '0'} س</td>
                                <td style="color:#fde047 !important;">${gAvgPct}%</td>
                                <td style="color:#fed7aa !important;">${gSingle}</td>
                                <td style="color:#fde047 !important;">${formatCurrencyTotalsMapV78(gAdvMap)}</td>
                                <td style="color:#6ee7b7 !important;">${formatCurrencyTotalsMapV78(gBonMap)}</td>
                            </tr>
                        </tfoot>
                    </table>
                    ${top5Html}
                    ${ftrHtml}
                </div>
            `;

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`التقرير_التنفيذي_للأقسام_${ym}`, "landscape", execHtml);

        // ==================== النمط 4: البطاقات الرباعية للقص (محدّثة بالبصمة الواحدة والعطل والمكافآت) ====================
        } else {
            const pages = [];
            groups.forEach(grp => {
                for (let i = 0; i < grp.list.length; i += 4) {
                    const chunk = grp.list.slice(i, i + 4);
                    const cardsHtml = chunk.map(e => {
                        const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                        const isStop = getStatus(e.endDate) === "متوقف عن العمل";
                        const half = Math.ceil(daysCount / 2);
                        const buildHalfTbl = (startD, endD) => {
                            let r = "";
                            for (let d = startD; d <= endD; d++) {
                                const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                                const dr = info.recDays[ds];
                                const isSingle = isDaySinglePunchV82(dr);
                                r += `<tr class="${isSingle ? 'cell-single-punch' : ''}"><td>${d}</td><td>${dr ? (dr.in || '-') : '-'}</td><td>${dr ? (isSingle ? '⚠️بصمة1' : (dr.out || '-')) : '-'}</td><td>${dr ? dr.hours : '-'}</td></tr>`;
                            }
                            return `<table class="quad-tbl"><thead><tr><th>ي</th><th>دخول</th><th>خروج</th><th>س</th></tr></thead><tbody>${r}</tbody></table>`;
                        };
                        return `
                            <div class="quad-card" style="${isStop ? 'border-color:#e11d48;background:#fff1f2;' : ''}">
                                <div>
                                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #0369a1;padding-bottom:3px;margin-bottom:4px;">
                                        <span><b class="rep-name-green" style="font-size:12px !important;">${esc(e.name)}</b> <b class="rep-id-red" style="font-size:12px !important;">(#${esc(e.id)})</b>${isStop ? ' <span class="v79-badge-stopped-inline">متوقف</span>' : ''}</span>
                                        <span style="font-size:8px;font-weight:800;color:#0369a1;">${esc(e.mainDept)} / ${esc(e.subDept || '')} | ${ym}</span>
                                    </div>
                                    <div class="quad-grid-2">
                                        ${buildHalfTbl(1, half)}
                                        ${buildHalfTbl(half + 1, daysCount)}
                                    </div>
                                </div>
                                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;border-top:1px solid #94a3b8;padding-top:3px;margin-top:4px;font-size:8px;font-weight:900;gap:3px;">
                                    <span>دوام: ${info.daysPresent} ي | عطل: <b style="color:#be123c;">${info.offDays} ي</b> | ساعات: ${info.totalHours} س | سلف: ${info.advances.toLocaleString()} | مكافأة: ${info.bonuses.toLocaleString()}</span>
                                    <span>توقيع: .........</span>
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

    // ==================== ترقية تصدير Excel في الطباعة الاقتصادية ليتوافق مع التقرير المختار (يشمل العطل والمكافآت وتلوين البصمة الواحدة) ====================
    window.exportEconomicalPrintExcelV79 = async function() {
        const { emps, ym, deptF, statusF, punchF } = getEconFilteredEmployeesV79();
        if (!emps.length) { alert("⚠️ لا يوجد موظفون مطابقون للتصدير!"); return; }
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);
        const epSubVal = document.getElementById("ep_subDeptSel")?.value || "الكل";
        const epExclXl = (epSubVal === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("ep", deptF) : [];
        const epExclNote = epExclXl.length ? ` | باستثناء: ${epExclXl.join("، ")}` : (epSubVal !== "الكل" && epSubVal !== "__EXCLUDE__" ? ` / ${epSubVal}` : "");

        const wb = new ExcelJS.Workbook();
        wb.creator = `${pCfg.ownerName || OWNER_NAME} - ${pCfg.ownerRole || OWNER_ROLE}`;

        const styleHeader = (ws, titleTxt, subTxt, headers) => {
            const colCnt = headers.length;
            const r1 = ws.addRow([titleTxt]);
            r1.height = 28; ws.mergeCells(1, 1, 1, colCnt);
            r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
            r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF7DD3FC" } };
            r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

            const r2 = ws.addRow([subTxt]);
            r2.height = 21; ws.mergeCells(2, 1, 2, colCnt);
            r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
            r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

            const r3 = ws.addRow(headers);
            r3.height = 26;
            r3.eachCell(c => {
                c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
                c.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
                c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
            });
        };

        const mode = selectedEconPrintMode || "matrix_inout";
        const safeComp = comp.name.replace(/[\\/:*?"<>|]/g, "-");

        if (mode === "summary_hours_adv") {
            const ws = wb.addWorksheet(`ملخص_الدوام_والمالية_${ym}`, { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            const headers = ["م", "ID", "اسم الموظف", "القسم الرئيسي", "القسم الفرعي", "الحالة", "أيام الدوام", "أيام العطل", "عدد الساعات", "بصمات مفردة", "قيمة السلف", "قيمة المكافآت", "العملة"];
            ws.columns = [{ width: 6 }, { width: 13 }, { width: 28 }, { width: 16 }, { width: 16 }, { width: 14 }, { width: 12 }, { width: 12 }, { width: 13 }, { width: 13 }, { width: 15 }, { width: 15 }, { width: 12 }];
            styleHeader(ws, `${comp.name} — تقرير الدوام والعطل والساعات والسلف والمكافآت (${ym}) | ${deptF}${epExclNote}`, `العدد: ${emps.length} | الحالة: ${statusF} | أيام الشهر: ${daysCount}`, headers);

            emps.forEach((e, idx) => {
                const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                const st = getStatus(e.endDate);
                const row = ws.addRow([idx + 1, e.id, e.name, e.mainDept, e.subDept || "—", st, info.daysPresent, info.offDays, info.totalHours, info.singlePunchCount, info.advances, info.bonuses, info.currency]);
                row.height = 24;
                const bg = st === "متوقف عن العمل" ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
                row.eachCell((cell, cn) => {
                    let colArgb = "FF0F172A", sz = 10.5, fillBg = bg;
                    if (cn === 2) { colArgb = "FFDC2626"; sz = 12.5; }
                    else if (cn === 3) { colArgb = "FF15803D"; sz = 12.5; }
                    else if (cn === 8) { colArgb = "FFBE123C"; fillBg = "FFFFF1F2"; }
                    else if (cn === 10 && info.singlePunchCount > 0) { colArgb = "FF9A3412"; fillBg = "FFFFEDD5"; }
                    else if (cn === 11) { colArgb = "FFBE123C"; }
                    else if (cn === 12) { colArgb = "FF047857"; }
                    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
                    cell.font = { name: "Arial", size: sz, bold: [1, 2, 3, 7, 8, 9, 10, 11, 12].includes(cn), color: { argb: colArgb } };
                    cell.alignment = { horizontal: cn === 3 ? "right" : "center", vertical: "middle" };
                    cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                    if (cn === 11 || cn === 12) cell.numFmt = "#,##0";
                });
            });
            const buf = await wb.xlsx.writeBuffer();
            triggerBufferDownload(buf, `تقرير_الدوام_والعطل_والسلف_والمكافآت_${safeComp}_${ym}.xlsx`);
            showToast("📥 تم تصدير تقرير الدوام والعطل والسلف والمكافآت إلى Excel بنجاح");
            return;
        }

        if (mode === "smart_single_punch_audit") {
            const ws = wb.addWorksheet(`تدقيق_البصمات_المفردة_${ym}`, { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            const headers = ["م", "ID", "اسم الموظف", "القسم", "أيام الدوام", "أيام العطل", "عدد البصمات المفردة", "تواريخ وأوقات البصمات الواحدة"];
            ws.columns = [{ width: 6 }, { width: 13 }, { width: 28 }, { width: 18 }, { width: 12 }, { width: 12 }, { width: 16 }, { width: 48 }];
            styleHeader(ws, `${comp.name} — تقرير تدقيق البصمات المفردة والغياب (${ym}) | ${deptF}${epExclNote}`, `إعداد: ${pCfg.ownerName || OWNER_NAME}`, headers);

            const flagged = emps.map(e => ({ emp: e, info: analyzeEmpMonthAttendanceV82(e, ym, daysCount) }))
                .filter(x => x.info.singlePunchCount > 0 || !x.info.hasPunches)
                .sort((a, b) => b.info.singlePunchCount - a.info.singlePunchCount);

            flagged.forEach(({ emp: e, info }, idx) => {
                const detailTxt = info.singlePunchList.length
                    ? info.singlePunchList.map(sp => `يوم ${sp.day} (${sp.time})`).join(" • ")
                    : "بدون أي بصمة مسجّلة طوال الشهر";
                const row = ws.addRow([idx + 1, e.id, e.name, `${e.mainDept} — ${e.subDept || ''}`, info.daysPresent, info.offDays, info.singlePunchCount, detailTxt]);
                row.height = 24;
                row.eachCell((cell, cn) => {
                    let colArgb = "FF0F172A", sz = 10.5, fillBg = idx % 2 === 0 ? "FFFFFFFF" : "FFFFF7ED";
                    if (cn === 2) { colArgb = "FFDC2626"; sz = 12.5; }
                    else if (cn === 3) { colArgb = "FF15803D"; sz = 12.5; }
                    else if (cn === 7 || cn === 8) { colArgb = "FF9A3412"; fillBg = "FFFFEDD5"; }
                    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
                    cell.font = { name: "Arial", size: sz, bold: [1, 2, 3, 7].includes(cn), color: { argb: colArgb } };
                    cell.alignment = { horizontal: (cn === 3 || cn === 8) ? "right" : "center", vertical: "middle", wrapText: cn === 8 };
                    cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                });
            });
            const buf = await wb.xlsx.writeBuffer();
            triggerBufferDownload(buf, `تدقيق_البصمات_المفردة_${safeComp}_${ym}.xlsx`);
            showToast("📥 تم تصدير تقرير تدقيق البصمات المفردة إلى Excel بنجاح");
            return;
        }

        if (mode === "smart_overtime_night" || mode === "smart_dept_exec") {
            const ws = wb.addWorksheet(mode === "smart_overtime_night" ? `الليلي_والإضافي_${ym}` : `مقارنة_الأقسام_${ym}`, { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            if (mode === "smart_overtime_night") {
                const headers = ["م", "ID", "اسم الموظف", "القسم", "أيام الدوام", "أيام العطل", "ورديات ليلية", "إجمالي الساعات", "ساعات إضافية (>208)", "مبلغ الإضافي (×1.5)", "نقص ساعات (<208)", "حسم النقص", "الالتزام %"];
                ws.columns = [{ width: 6 }, { width: 13 }, { width: 28 }, { width: 18 }, { width: 11 }, { width: 11 }, { width: 12 }, { width: 13 }, { width: 14 }, { width: 16 }, { width: 14 }, { width: 15 }, { width: 11 }];
                styleHeader(ws, `${comp.name} — تقرير الورديات الليلية والساعات الإضافية (${ym}) | ${deptF}${epExclNote}`, `المعيار الشهري: 208 ساعات (الإضافي × 1.5)`, headers);
                emps.forEach((e, idx) => {
                    const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    const row = ws.addRow([idx + 1, e.id, e.name, e.mainDept, info.daysPresent, info.offDays, info.nightShiftCount, info.totalHours, info.overtimeHours, info.overtimePayEst, info.shortageHours, info.shortageDedEst, `${info.attendancePct}%`]);
                    row.height = 23;
                    row.eachCell((cell, cn) => {
                        let colArgb = "FF0F172A", sz = 10.5;
                        if (cn === 2) { colArgb = "FFDC2626"; sz = 12; }
                        else if (cn === 3) { colArgb = "FF15803D"; sz = 12; }
                        cell.font = { name: "Arial", size: sz, bold: [1, 2, 3, 8, 10, 12].includes(cn), color: { argb: colArgb } };
                        cell.alignment = { horizontal: cn === 3 ? "right" : "center", vertical: "middle" };
                        if (cn === 10 || cn === 12) cell.numFmt = "#,##0";
                    });
                });
            } else {
                const headers = ["م", "القسم الرئيسي", "عدد الموظفين", "أيام الدوام", "أيام العطل", "إجمالي الساعات", "نسبة الالتزام %", "بصمات مفردة", "إجمالي السلف", "إجمالي المكافآت"];
                ws.columns = [{ width: 6 }, { width: 24 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 15 }, { width: 14 }, { width: 14 }, { width: 18 }, { width: 18 }];
                styleHeader(ws, `${comp.name} — التقرير التنفيذي المقارن للأقسام والالتزام (${ym})`, `إعداد: ${pCfg.ownerName || OWNER_NAME}`, headers);
                const dMap = {};
                emps.forEach(e => {
                    const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    const dk = e.mainDept || "غير مصنف";
                    if (!dMap[dk]) dMap[dk] = { dept: dk, count: 0, work: 0, off: 0, hours: 0, single: 0, advMap: {}, bonMap: {} };
                    dMap[dk].count++; dMap[dk].work += info.daysPresent; dMap[dk].off += info.offDays;
                    dMap[dk].hours += info.totalHours; dMap[dk].single += info.singlePunchCount;
                    dMap[dk].advMap[info.currency] = (dMap[dk].advMap[info.currency] || 0) + info.advances;
                    dMap[dk].bonMap[info.currency] = (dMap[dk].bonMap[info.currency] || 0) + info.bonuses;
                });
                Object.values(dMap).sort((a, b) => b.hours - a.hours).forEach((dm, idx) => {
                    const pct = (dm.count * daysCount) > 0 ? Math.round((dm.work / (dm.count * daysCount)) * 100) : 0;
                    const row = ws.addRow([idx + 1, dm.dept, dm.count, dm.work, dm.off, Number(dm.hours.toFixed(1)), `${pct}%`, dm.single, formatCurrencyTotalsMapV78(dm.advMap), formatCurrencyTotalsMapV78(dm.bonMap)]);
                    row.height = 24;
                    row.eachCell((cell, cn) => {
                        cell.font = { name: "Arial", size: 10.5, bold: [1, 2, 6, 7].includes(cn) };
                        cell.alignment = { horizontal: cn === 2 ? "right" : "center", vertical: "middle" };
                    });
                });
            }
            const buf = await wb.xlsx.writeBuffer();
            triggerBufferDownload(buf, `${mode === "smart_overtime_night" ? "الليلي_والإضافي" : "التقرير_التنفيذي_للأقسام"}_${safeComp}_${ym}.xlsx`);
            showToast("📥 تم تصدير التقرير الذكي إلى Excel بنجاح");
            return;
        }

        // المصفوفة الافتراضية (matrix_hours أو matrix_inout) مع تلوين البصمة الواحدة بالبرتقالي + العطل + السلف + المكافآت
        const isInOutXl = (mode === "matrix_inout");
        const ws = wb.addWorksheet(`حركات_${ym}`, { views: [{ rightToLeft: true, state: "frozen", ySplit: 3, xSplit: 3 }] });
        const dayCols = Array.from({ length: daysCount }, (_, i) => String(i + 1));
        const headers = ["م", "ID", "اسم الموظف", "الحالة", "القسم", ...dayCols, "أيام الدوام", "أيام العطل", "الساعات", "بصمات مفردة", "السلف", "المكافآت"];
        ws.columns = [
            { width: 6 }, { width: 13 }, { width: 28 }, { width: 14 }, { width: 16 },
            ...Array.from({ length: daysCount }, () => ({ width: isInOutXl ? 11 : 6.5 })),
            { width: 11 }, { width: 11 }, { width: 11 }, { width: 12 }, { width: 14 }, { width: 14 }
        ];
        styleHeader(ws, `${comp.name} — ${isInOutXl ? 'مصفوفة الدخول والخروج' : 'مصفوفة الساعات'} (${ym}) | القسم: ${deptF}${epExclNote} | الحالة: ${statusF}`, `عدد الموظفين: ${emps.length} | فلتر البصمات: ${punchF} | الأيام البرتقالية = بصمة واحدة فقط`, headers);

        const totalCols = headers.length;
        emps.forEach((e, idx) => {
            const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
            const st = getStatus(e.endDate);
            const dayVals = [];
            const singleDayColNums = new Set();
            for (let d = 1; d <= daysCount; d++) {
                const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                const dr = info.recDays[ds];
                if (!dr) {
                    dayVals.push("-");
                } else {
                    const isSingle = isDaySinglePunchV82(dr);
                    if (isSingle) singleDayColNums.add(5 + d);
                    if (isInOutXl) dayVals.push(isSingle ? `${dr.in || '—'}\n—` : `${dr.in || '—'}\n${dr.out || '—'}`);
                    else dayVals.push(dr.hours);
                }
            }
            const row = ws.addRow([idx + 1, e.id, e.name, st, e.mainDept, ...dayVals, info.daysPresent, info.offDays, info.totalHours, info.singlePunchCount, info.advances, info.bonuses]);
            row.height = isInOutXl ? 30 : 23;
            const baseBg = st === "متوقف عن العمل" ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
            row.eachCell((cell, cn) => {
                let colArgb = "FF0F172A", sz = isInOutXl ? 9.5 : 9.5, fillBg = baseBg;
                if (cn === 2) { colArgb = "FFDC2626"; sz = 12; }
                else if (cn === 3) { colArgb = "FF15803D"; sz = 12; }
                else if (singleDayColNums.has(cn)) { colArgb = "FF9A3412"; fillBg = "FFFFEDD5"; }
                else if (cn === totalCols - 4) { colArgb = "FFBE123C"; fillBg = "FFFFF1F2"; } // أيام العطل
                else if (cn === totalCols - 2 && info.singlePunchCount > 0) { colArgb = "FF9A3412"; fillBg = "FFFFEDD5"; }
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fillBg } };
                cell.font = { name: "Arial", size: sz, bold: [1, 2, 3, totalCols - 5, totalCols - 4, totalCols - 3, totalCols - 2, totalCols - 1, totalCols].includes(cn) || singleDayColNums.has(cn), color: { argb: colArgb } };
                cell.alignment = { horizontal: cn === 3 ? "right" : "center", vertical: "middle", wrapText: isInOutXl && cn > 5 && cn <= 5 + daysCount };
                cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                if (cn === totalCols - 1 || cn === totalCols) cell.numFmt = "#,##0";
            });
        });

        const buf = await wb.xlsx.writeBuffer();
        triggerBufferDownload(buf, `حركات_الدوام_الاقتصادية_${safeComp}_${ym}.xlsx`);
        showToast("📥 تم تصدير مصفوفة حركات الدوام والعطل والمالية إلى Excel بنجاح");
    };


    // ==================== 83. حزمة الترقية v83: مصمّم التقارير المفصّلة (اختيار الأعمدة بحرية) + تحسين مصفوفة الدوام (تلوين فقط للبصمة الناقصة + اسم كامل مضغوط + خانات بصمة أكبر) ====================

    // -------------------- (أ) كتالوج الأعمدة القابلة للتفصيل والاختيار (34 عموداً منظّمة في 4 مجموعات) --------------------
    const V83_CUSTOM_COL_GROUPS = [
        {
            id: "identity",
            title: "👤 الهوية والبيانات الأساسية",
            cols: [
                { key: "id", label: "الرقم الوظيفي (ID)", width: 13 },
                { key: "name", label: "اسم الموظف", width: 28, align: "right" },
                { key: "mainDept", label: "القسم الرئيسي", width: 16 },
                { key: "subDept", label: "القسم الفرعي", width: 17 },
                { key: "status", label: "حالة العمل", width: 15 },
                { key: "phone", label: "رقم الهاتف", width: 15 },
                { key: "natId", label: "الرقم الوطني", width: 16 },
                { key: "dob", label: "تاريخ الميلاد", width: 13 },
                { key: "age", label: "العمر", width: 10 },
                { key: "gender", label: "الجنس", width: 10 },
                { key: "maritalStatus", label: "الحالة الاجتماعية", width: 14 },
                { key: "custom", label: "زمرة الدم", width: 11 }
            ]
        },
        {
            id: "attendance",
            title: "🕒 التوظيف والدوام والبصمات",
            cols: [
                { key: "hireDate", label: "تاريخ التعيين", width: 13 },
                { key: "endDate", label: "تاريخ الانتهاء", width: 13 },
                { key: "returnDate", label: "تاريخ العودة", width: 13 },
                { key: "service", label: "مدة الخدمة", width: 17 },
                { key: "shift", label: "نظام الوردية", width: 14 },
                { key: "biometric", label: "مسجّل بالبصمة", width: 13 },
                { key: "daysPresent", label: "أيام الدوام", width: 11, sumType: "int", unit: "يوم" },
                { key: "offDays", label: "أيام العطل", width: 11, sumType: "int", unit: "يوم" },
                { key: "totalHours", label: "عدد الساعات", width: 12, sumType: "float", unit: "س" },
                { key: "singlePunches", label: "بصمات مفردة", width: 12, sumType: "int", unit: "" },
                { key: "nightShifts", label: "ورديات ليلية", width: 12, sumType: "int", unit: "ليلة" },
                { key: "overtimeHours", label: "ساعات إضافية (>208)", width: 14, sumType: "float", unit: "س" },
                { key: "shortageHours", label: "ساعات نقص (<208)", width: 14, sumType: "float", unit: "س" }
            ]
        },
        {
            id: "finance",
            title: "💰 الرواتب والمالية والتأمينات",
            cols: [
                { key: "salary", label: "الراتب الأساسي", width: 15, sumType: "currency" },
                { key: "currency", label: "العملة", width: 11 },
                { key: "overtimePay", label: "مبلغ الإضافي (×1.5)", width: 15, sumType: "currency" },
                { key: "advances", label: "السلف والخصومات", width: 15, sumType: "currency" },
                { key: "bonuses", label: "المكافآت", width: 14, sumType: "currency" },
                { key: "netSalary", label: "صافي الراتب المستحق", width: 17, sumType: "currency" },
                { key: "ssStatus", label: "حالة التأمينات", width: 14 },
                { key: "ssNumber", label: "الرقم التأميني", width: 15 },
                { key: "ssFee", label: "اشتراك التأمينات (24.1%)", width: 16, sumType: "currency" }
            ]
        },
        {
            id: "docs_completeness",
            title: "🪪 صورة الهوية واكتمال البيانات",
            cols: [
                { key: "idPhotoStatus", label: "صورة الهوية / القيد", width: 18 },
                { key: "dataCompleteness", label: "اكتمال البيانات %", width: 14 },
                { key: "missingDataDetails", label: "النواقص في الملف", width: 28, align: "right" }
            ]
        },
        {
            id: "extra",
            title: "📝 الملاحظات والتوقيع",
            cols: [
                { key: "notes", label: "الملاحظات", width: 24, align: "right" },
                { key: "signature", label: "التوقيع", width: 16 }
            ]
        }
    ];

    const V83_ALL_COLS_MAP = {};
    const V83_ALL_COLS_ORDER = [];
    V83_CUSTOM_COL_GROUPS.forEach(g => {
        g.cols.forEach(c => {
            V83_ALL_COLS_MAP[c.key] = c;
            V83_ALL_COLS_ORDER.push(c.key);
        });
    });

    const V83_PRESETS = {
        basic: ["id", "name", "mainDept", "subDept", "status", "phone"],
        attendance: ["id", "name", "mainDept", "daysPresent", "offDays", "totalHours", "singlePunches", "advances", "bonuses"],
        finance: ["id", "name", "mainDept", "salary", "totalHours", "overtimePay", "advances", "bonuses", "netSalary", "signature"],
        insurance: ["id", "name", "mainDept", "natId", "dob", "hireDate", "ssStatus", "ssNumber", "salary", "ssFee"],
        id_audit: ["id", "name", "mainDept", "subDept", "status", "idPhotoStatus", "dataCompleteness", "missingDataDetails", "phone", "natId"],
        all: [...V83_ALL_COLS_ORDER]
    };

    window.v83SelectedCols = {
        rep: new Set(["id", "name", "mainDept", "subDept", "daysPresent", "offDays", "totalHours", "advances", "bonuses", "signature"]),
        ep: new Set(["id", "name", "mainDept", "daysPresent", "offDays", "totalHours", "advances", "bonuses", "signature"])
    };

    function getOrderedPickedColsV83(scope) {
        const set = window.v83SelectedCols[scope] || window.v83SelectedCols.rep;
        const picked = V83_ALL_COLS_ORDER.filter(k => set.has(k));
        return picked.length ? picked : ["id", "name"];
    }

    function getCustomColValueV83(emp, colKey, ym, daysCount) {
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const info = analyzeEmpMonthAttendanceV82(emp, ym, daysCount);
        const st = getStatus(emp.endDate);
        const age = calcAge(emp.dob);
        const cur = info.currency;
        const isIns = Boolean(emp.socialSecurityRegistered);
        const ssFee = isIns ? (typeof calcEmpSocialSecurityMonthlyV73 === "function" ? calcEmpSocialSecurityMonthlyV73(emp) : Math.round((Number(emp.salary) || 0) * 0.241)) : 0;
        const payObj = typeof calculateEmployeePayroll === "function" ? calculateEmployeePayroll(emp) : { netSalary: info.baseSal };

        switch (colKey) {
            case "id": return { text: String(emp.id || ""), html: esc(emp.id || ""), cls: "rep-id-red", rawNum: 0 };
            case "name": return { text: String(emp.name || ""), html: esc(emp.name || ""), cls: "rep-name-green text-right", rawNum: 0 };
            case "mainDept": return { text: emp.mainDept || "—", html: esc(emp.mainDept || "—"), cls: "font-bold" };
            case "subDept": return { text: emp.subDept || "—", html: esc(emp.subDept || "—") };
            case "status": return {
                text: st,
                html: st === "على رأس عمله" ? `<span class="v78-status-pill-act status-pill-act">على رأس عمله</span>` : `<span class="v78-status-pill-stop status-pill-stop">متوقف</span>`
            };
            case "phone": return { text: emp.phone || "—", html: esc(emp.phone || "—"), cls: "num-mono" };
            case "natId": return { text: emp.natId || "—", html: esc(emp.natId || "—"), cls: "num-mono" };
            case "dob": return { text: emp.dob || "—", html: esc(emp.dob || "—"), cls: "num-mono" };
            case "age": return { text: age !== "" ? `${age} سنة` : "—", html: age !== "" ? `${age} سنة` : "—", cls: "num-mono font-bold" };
            case "gender": return { text: emp.gender || "—", html: esc(emp.gender || "—") };
            case "maritalStatus": return { text: emp.maritalStatus || "—", html: esc(emp.maritalStatus || "—") };
            case "custom": return { text: emp.custom || "—", html: esc(emp.custom || "—"), cls: "font-bold" };
            case "hireDate": return { text: emp.hireDate || "—", html: esc(emp.hireDate || "—"), cls: "num-mono" };
            case "endDate": return { text: emp.endDate || "—", html: esc(emp.endDate || "—"), cls: "num-mono" };
            case "returnDate": return { text: emp.returnDate || "—", html: esc(emp.returnDate || "—"), cls: "num-mono" };
            case "service": { const sv = calcService(emp.hireDate, emp.endDate); return { text: sv, html: esc(sv) }; }
            case "shift": return { text: emp.shift || "—", html: esc(emp.shift || "—") };
            case "biometric": return { text: emp.biometricRegistered ? "مسجّل" : "غير مسجّل", html: emp.biometricRegistered ? "✅ مسجّل" : "❌ غير مسجّل" };
            case "daysPresent": return { text: `${info.daysPresent} يوم`, html: `<b style="color:#166534;">${info.daysPresent} يوم</b>`, cls: "num-mono", rawNum: info.daysPresent };
            case "offDays": return { text: `${info.offDays} يوم`, html: `<b style="color:#be123c;">${info.offDays} يوم</b>`, cls: "num-mono", rawNum: info.offDays };
            case "totalHours": return { text: `${info.totalHours} س`, html: `<b style="color:#0369a1;">${info.totalHours} س</b>`, cls: "num-mono", rawNum: info.totalHours };
            case "singlePunches": return { text: String(info.singlePunchCount), html: info.singlePunchCount > 0 ? `<b style="color:#c2410c;">${info.singlePunchCount}</b>` : "0", cls: "num-mono", rawNum: info.singlePunchCount };
            case "nightShifts": return { text: `${info.nightShiftCount} ليلة`, html: `<b style="color:#4338ca;">${info.nightShiftCount}</b>`, cls: "num-mono", rawNum: info.nightShiftCount };
            case "overtimeHours": return { text: info.overtimeHours > 0 ? `+${info.overtimeHours} س` : "0", html: info.overtimeHours > 0 ? `<b style="color:#047857;">+${info.overtimeHours} س</b>` : "0", cls: "num-mono", rawNum: info.overtimeHours };
            case "shortageHours": return { text: info.shortageHours > 0 ? `-${info.shortageHours} س` : "0", html: info.shortageHours > 0 ? `<b style="color:#be123c;">-${info.shortageHours} س</b>` : "0", cls: "num-mono", rawNum: info.shortageHours };
            case "salary": return { text: `${info.baseSal.toLocaleString()} ${cur}`, html: `<b>${info.baseSal.toLocaleString()}</b> <span style="font-size:9px;opacity:.75;">${esc(cur)}</span>`, cls: "num-mono", rawNum: info.baseSal, currency: cur };
            case "currency": return { text: cur, html: esc(cur), cls: "font-bold" };
            case "overtimePay": return { text: info.overtimePayEst > 0 ? `+${info.overtimePayEst.toLocaleString()} ${cur}` : "0", html: info.overtimePayEst > 0 ? `<b style="color:#047857;">+${info.overtimePayEst.toLocaleString()}</b>` : "0", cls: "num-mono", rawNum: info.overtimePayEst, currency: cur };
            case "advances": return { text: `${info.advances.toLocaleString()} ${cur}`, html: `<b style="color:#be123c;">${info.advances.toLocaleString()}</b> <span style="font-size:9px;opacity:.75;">${esc(cur)}</span>`, cls: "num-mono", rawNum: info.advances, currency: cur };
            case "bonuses": return { text: `${info.bonuses.toLocaleString()} ${cur}`, html: `<b style="color:#047857;">${info.bonuses.toLocaleString()}</b> <span style="font-size:9px;opacity:.75;">${esc(cur)}</span>`, cls: "num-mono", rawNum: info.bonuses, currency: cur };
            case "netSalary": { const n = Number(payObj.netSalary) || 0; return { text: `${n.toLocaleString()} ${cur}`, html: `<b style="color:#0f294a;">${n.toLocaleString()}</b> <span style="font-size:9px;opacity:.75;">${esc(cur)}</span>`, cls: "num-mono", rawNum: n, currency: cur }; }
            case "ssStatus": return { text: isIns ? "مسجّل" : "غير مسجّل", html: isIns ? `<span class="v78-status-pill-act status-pill-act">🛡️ مسجّل</span>` : `<span class="v78-status-pill-stop status-pill-stop">غير مسجّل</span>` };
            case "ssNumber": return { text: emp.socialSecurityNumber || "—", html: esc(emp.socialSecurityNumber || "—"), cls: "num-mono font-bold" };
            case "ssFee": return { text: `${ssFee.toLocaleString()} ${cur}`, html: `<b style="color:#047857;">${ssFee.toLocaleString()}</b>`, cls: "num-mono", rawNum: ssFee, currency: cur };
            case "idPhotoStatus": {
                const ev = typeof window.evaluateEmpDocsAndDataV86 === "function" ? window.evaluateEmpDocsAndDataV86(emp) : { hasIdPhoto: false, idLabel: "—", idBadgeCls: "" };
                return { text: ev.idLabel, html: `<span class="${ev.idBadgeCls}">${esc(ev.idLabel)}</span>`, rawNum: ev.hasIdPhoto ? 1 : 0 };
            }
            case "dataCompleteness": {
                const ev = typeof window.evaluateEmpDocsAndDataV86 === "function" ? window.evaluateEmpDocsAndDataV86(emp) : { pct: 0, isCompleteAll: false };
                const clr = ev.isCompleteAll ? "#047857" : (ev.pct >= 70 ? "#b45309" : "#be123c");
                const txt = ev.isCompleteAll ? `100% مكتمل` : `${ev.pct}% ناقص`;
                return { text: txt, html: `<b style="color:${clr};">${txt}</b>`, cls: "num-mono", rawNum: ev.pct };
            }
            case "missingDataDetails": {
                const ev = typeof window.evaluateEmpDocsAndDataV86 === "function" ? window.evaluateEmpDocsAndDataV86(emp) : { missingText: "—" };
                const clr = ev.missingFields && ev.missingFields.length === 0 ? "#047857" : "#be123c";
                return { text: ev.missingText, html: `<span style="color:${clr};font-weight:800;font-size:10.5px;">${esc(ev.missingText)}</span>`, cls: "text-right" };
            }
            case "notes": return { text: emp.notes || "—", html: esc(emp.notes || "—"), cls: "text-right" };
            case "signature": return { text: "", html: "", cls: "" };
            default: return { text: "—", html: "—" };
        }
    }

    window.renderColumnBuilderPanelV83 = function(scope, containerId, onChangeCallbackName) {
        const host = document.getElementById(containerId);
        if (!host) return;
        const set = window.v83SelectedCols[scope];
        const pickedCount = V83_ALL_COLS_ORDER.filter(k => set.has(k)).length;
        const titleInputId = `v83_customTitle_${scope}`;
        const prevTitleVal = document.getElementById(titleInputId)?.value || "";

        host.classList.remove("hidden");
        host.innerHTML = `
            <div class="v83-col-builder-panel space-y-2.5 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--border-col);">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-black text-sky-800 text-xs">🧩 فصّل تقريرك — اختر الأعمدة المطلوبة بحرية:</span>
                        <span class="px-2.5 py-0.5 rounded-full bg-sky-600 text-white font-black text-[10.5px]">المحدّد: <span class="num-mono">${pickedCount}</span> عمود</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="applyColPresetV83('${scope}','basic','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip">📋 أساسي</button>
                        <button type="button" onclick="applyColPresetV83('${scope}','attendance','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip">🕒 دوام وعطل وسلف</button>
                        <button type="button" onclick="applyColPresetV83('${scope}','finance','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip">💰 مالي ورواتب</button>
                        <button type="button" onclick="applyColPresetV83('${scope}','insurance','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip">🛡️ تأمينات</button>
                        <button type="button" onclick="applyColPresetV83('${scope}','id_audit','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip" style="border-color:#0d9488;color:#0f766e !important;">🪪 فحص الهوية والبيانات</button>
                        <button type="button" onclick="applyColPresetV83('${scope}','all','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip">✅ تحديد الكل</button>
                        <button type="button" onclick="clearColSelectionV83('${scope}','${containerId}','${onChangeCallbackName}')" class="v83-preset-chip" style="border-color:#e11d48;color:#be123c !important;">✕ مسح الكل</button>
                    </div>
                </div>

                ${(() => {
                    const allE = (curComp()?.employees || []);
                    let cHasId = 0, cNoId = 0, cFull = 0;
                    allE.forEach(em => {
                        const ev = typeof window.evaluateEmpDocsAndDataV86 === "function" ? window.evaluateEmpDocsAndDataV86(em) : { hasIdPhoto: false, isCompleteAll: false };
                        if (ev.hasIdPhoto) cHasId++; else cNoId++;
                        if (ev.isCompleteAll) cFull++;
                    });
                    const idSelId = scope === "ep" ? "ep_idCompFilter" : "rep_idCompFilter";
                    const sortSelId = scope === "ep" ? "ep_sortBy" : "rep_sortBy";
                    const curIdVal = document.getElementById(idSelId)?.value || "الكل";
                    const curSortVal = document.getElementById(sortSelId)?.value || (scope === "ep" ? "dept_sub_name" : "id_asc");
                    return `
                    <div class="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl border border-emerald-500/45 bg-emerald-50/50">
                        <div class="flex flex-wrap items-center gap-2">
                            <div class="v86-dd-item">
                                <label>🪪 تصفية الهوية والبيانات:</label>
                                <select onchange="syncBuilderIdFilterV86('${scope}', this.value, '${onChangeCallbackName}')">
                                    <option value="الكل" ${curIdVal==='الكل'?'selected':''}>📋 الجميع (${allE.length})</option>
                                    <option value="has_id" ${curIdVal==='has_id'?'selected':''}>✅ لديهم صورة هوية / قيد (${cHasId})</option>
                                    <option value="no_id" ${curIdVal==='no_id'?'selected':''}>❌ بدون صورة هوية / قيد (${cNoId})</option>
                                    <option value="complete_all" ${curIdVal==='complete_all'?'selected':''}>🌟 هوية + بيانات كاملة 100% (${cFull})</option>
                                    <option value="incomplete_any" ${curIdVal==='incomplete_any'?'selected':''}>⚠️ ناقص هوية أو بيانات (${allE.length - cFull})</option>
                                </select>
                            </div>
                            <div class="v86-dd-item">
                                <label>↕️ فرز التقرير:</label>
                                <select onchange="syncBuilderSortV86('${scope}', this.value, '${onChangeCallbackName}')">
                                    <option value="${scope==='ep'?'dept_sub_name':'dept_sub'}" ${(curSortVal==='dept_sub'||curSortVal==='dept_sub_name')?'selected':''}>🏢 القسم والفرع</option>
                                    <option value="id_photo_first" ${curSortVal==='id_photo_first'?'selected':''}>🪪 أصحاب الهوية أولاً</option>
                                    <option value="no_id_first" ${curSortVal==='no_id_first'?'selected':''}>🔴 بدون هوية أولاً</option>
                                    <option value="completeness_desc" ${curSortVal==='completeness_desc'?'selected':''}>📊 الأعلى اكتمالاً %</option>
                                    <option value="completeness_asc" ${curSortVal==='completeness_asc'?'selected':''}>⚠️ الأقل اكتمالاً %</option>
                                    <option value="${scope==='ep'?'id':'id_asc'}" ${(curSortVal==='id'||curSortVal==='id_asc')?'selected':''}>🔢 الرقم ID</option>
                                    <option value="${scope==='ep'?'name':'name_asc'}" ${(curSortVal==='name'||curSortVal==='name_asc')?'selected':''}>🔤 الاسم أبجدياً</option>
                                </select>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5 text-[10.5px] font-black">
                            <span class="v86-id-pill-ok">هوية: ${cHasId}</span>
                            <span class="v86-id-pill-miss">بدون هوية: ${cNoId}</span>
                            <span class="v86-id-pill-warn">مكتمل 100%: ${cFull}</span>
                        </div>
                    </div>`;
                })()}
                <div class="flex flex-wrap items-center gap-2">
                    <label class="font-extrabold text-[11px] shrink-0">🏷️ عنوان التقرير المخصّص (اختياري):</label>
                    <input type="text" id="${titleInputId}" value="${(window.escapeHtmlV75 || (s => s))(prevTitleVal)}"
                        oninput="if('${onChangeCallbackName}' && typeof window['${onChangeCallbackName}']==='function') window['${onChangeCallbackName}']();"
                        placeholder="مثال: كشف دوام وسلف قسم المطبخ — شهر 11..." class="flex-1 min-w-[200px] lux-input !h-8 !text-xs font-bold">
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    ${V83_CUSTOM_COL_GROUPS.map(g => `
                        <div class="p-2 rounded-xl border" style="background: var(--card-bg); border-color: var(--border-col);">
                            <div class="v83-col-group-title">${g.title}</div>
                            <div class="v83-col-chips">
                                ${g.cols.map(c => {
                                    const on = set.has(c.key);
                                    return `
                                        <label class="v83-col-chip ${on ? 'is-picked' : ''}">
                                            <input type="checkbox" ${on ? 'checked' : ''} onchange="toggleCustomColV83('${scope}','${c.key}','${containerId}','${onChangeCallbackName}')">
                                            <span>${c.label}</span>
                                        </label>
                                    `;
                                }).join("")}
                            </div>
                        </div>
                    `).join("")}
                </div>
            </div>
        `;
    };

    window.toggleCustomColV83 = function(scope, colKey, containerId, cbName) {
        const set = window.v83SelectedCols[scope];
        if (!set) return;
        if (set.has(colKey)) set.delete(colKey);
        else set.add(colKey);
        window.renderColumnBuilderPanelV83(scope, containerId, cbName);
        if (cbName && typeof window[cbName] === "function") window[cbName]();
    };

    window.applyColPresetV83 = function(scope, presetKey, containerId, cbName) {
        const list = V83_PRESETS[presetKey] || V83_PRESETS.basic;
        window.v83SelectedCols[scope] = new Set(list);
        window.renderColumnBuilderPanelV83(scope, containerId, cbName);
        if (cbName && typeof window[cbName] === "function") window[cbName]();
    };

    window.clearColSelectionV83 = function(scope, containerId, cbName) {
        window.v83SelectedCols[scope] = new Set(["id", "name"]);
        window.renderColumnBuilderPanelV83(scope, containerId, cbName);
        if (cbName && typeof window[cbName] === "function") window[cbName]();
        showToast("تم الإبقاء على (ID والاسم) فقط — اختر باقي الأعمدة التي تريدها");
    };

    function buildCustomColsTableHtmlV83(emps, scope, ym, daysCount, isPrintDoc) {
        const cols = getOrderedPickedColsV83(scope);
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const colDefs = cols.map(k => V83_ALL_COLS_MAP[k]);

        // تجميع الإجماليات التلقائية للأعمدة الرقمية
        const totals = {};
        cols.forEach(k => {
            const def = V83_ALL_COLS_MAP[k];
            if (def?.sumType === "currency") totals[k] = {};
            else if (def?.sumType) totals[k] = 0;
        });

        const theadHtml = `
            <tr>
                <th class="${isPrintDoc ? '' : 'p-2 border border-slate-600'}" style="width:3.5%;">م</th>
                ${colDefs.map(c => `<th class="${isPrintDoc ? '' : 'p-2 border border-slate-600'}${c.align === 'right' ? ' text-right' : ''}">${esc(c.label)}</th>`).join("")}
            </tr>
        `;

        const tbodyHtml = !emps.length
            ? `<tr><td colspan="${cols.length + 1}" style="padding:18px;text-align:center;font-weight:900;">لا توجد سجلات مطابقة للفلاتر الحالية.</td></tr>`
            : emps.map((e, idx) => {
                const rowCls = getRowColorClass(calcAge(e.dob), getStatus(e.endDate));
                const tds = cols.map(k => {
                    const v = getCustomColValueV83(e, k, ym, daysCount);
                    const def = V83_ALL_COLS_MAP[k];
                    if (def?.sumType === "currency" && v.rawNum) {
                        const c = v.currency || "ل.س قديم";
                        totals[k][c] = (totals[k][c] || 0) + v.rawNum;
                    } else if ((def?.sumType === "int" || def?.sumType === "float") && v.rawNum) {
                        totals[k] += v.rawNum;
                    }
                    const baseCls = isPrintDoc ? (v.cls || "") : `p-2 border border-slate-400 ${v.cls || ""}`;
                    const styleAttr = def?.align === "right" ? ` style="text-align:right;"` : "";
                    return `<td class="${baseCls}"${styleAttr}>${v.html}</td>`;
                }).join("");
                return `<tr class="${rowCls}${isPrintDoc ? '' : ' border-b border-slate-400'}"><td class="${isPrintDoc ? '' : 'p-2 border border-slate-400 num-mono font-bold'}">${idx + 1}</td>${tds}</tr>`;
            }).join("");

        const hasAnySum = cols.some(k => Boolean(V83_ALL_COLS_MAP[k]?.sumType));
        const tfootHtml = hasAnySum ? `
            <tr class="${isPrintDoc ? '' : 'bg-slate-900 text-white font-bold text-xs'}">
                <td class="${isPrintDoc ? '' : 'p-2 border border-slate-600'}">Σ</td>
                ${cols.map((k, ci) => {
                    const def = V83_ALL_COLS_MAP[k];
                    let val = ci === 0 ? `الإجمالي (${emps.length})` : "—";
                    if (def?.sumType === "currency") val = formatCurrencyTotalsMapV78(totals[k]);
                    else if (def?.sumType === "int") val = `${totals[k]}${def.unit ? ' ' + def.unit : ''}`;
                    else if (def?.sumType === "float") val = `${Number(totals[k].toFixed(1))}${def.unit ? ' ' + def.unit : ''}`;
                    return `<td class="${isPrintDoc ? '' : 'p-2 border border-slate-600 num-mono'}">${val}</td>`;
                }).join("")}
            </tr>
        ` : `
            <tr class="${isPrintDoc ? '' : 'bg-slate-900 text-white font-bold text-xs'}">
                <td colspan="${cols.length + 1}" class="${isPrintDoc ? '' : 'p-2 border border-slate-600 text-center'}">إجمالي السجلات المعروضة: ${emps.length} موظف</td>
            </tr>
        `;

        return { theadHtml, tbodyHtml, tfootHtml, cols, colDefs };
    }

    // -------------------- (ب) دمج قالب «تقرير مفصّل (اختيار الأعمدة)» في مركز التقارير الرسمية (#view-reports) --------------------
    function upgradeReportsCenterV83() {
        const grid = document.querySelector("#v78RepTemplatesBar .v78-rep-templates-grid");
        if (grid && !document.getElementById("v78_tpl_custom_builder")) {
            grid.insertAdjacentHTML("beforeend", `
                <button type="button" id="v78_tpl_custom_builder" onclick="selectReportTemplateV78('custom_builder')" class="v78-rep-tpl-card" style="border-style:dashed;border-color:#0284c7;">
                    <span class="v78-tpl-icon">🧩</span>
                    <div>
                        <div class="text-xs font-black">تقرير مفصّل (اختر الأعمدة بنفسك)</div>
                        <div class="v78-tpl-desc text-[10.5px] font-bold opacity-75">فصّل التقرير وحدّد البيانات والأعمدة التي تريدها بدقة</div>
                    </div>
                </button>
            `);
        }

        const tplBar = document.getElementById("v78RepTemplatesBar");
        if (tplBar && !document.getElementById("v83RepColBuilderHost")) {
            tplBar.insertAdjacentHTML("beforeend", `<div id="v83RepColBuilderHost" class="hidden"></div>`);
        }
    }

    const _v83OrigSelectTpl = window.selectReportTemplateV78;
    window.selectReportTemplateV78 = function(tplKey) {
        upgradeReportsCenterV83();
        const res = _v83OrigSelectTpl.apply(this, arguments);
        document.getElementById("v78_tpl_custom_builder")?.classList.toggle("tpl-active", v78ActiveReportTemplate === "custom_builder");
        return res;
    };

    const _v83OrigGenReport = window.generateCustomReport;
    window.generateCustomReport = function() {
        upgradeReportsCenterV83();
        const res = _v83OrigGenReport.apply(this, arguments);
        const host = document.getElementById("v83RepColBuilderHost");
        const tbl = document.getElementById("officialReportTable");
        const headRow = document.getElementById("reportTableHeadRow");
        const tbody = document.getElementById("reportTableBody");
        const tfoot = document.querySelector("#officialReportTable tfoot");

        if (v78ActiveReportTemplate !== "custom_builder") {
            if (host) { host.classList.add("hidden"); }
            tbl?.classList.remove("v83-custom-cols-table");
            return res;
        }

        if (host && host.classList.contains("hidden")) {
            window.renderColumnBuilderPanelV83("rep", "v83RepColBuilderHost", "generateCustomReport");
        } else if (host && !host.innerHTML.trim()) {
            window.renderColumnBuilderPanelV83("rep", "v83RepColBuilderHost", "generateCustomReport");
        }

        const ctx = v78LastReportContext;
        const daysCount = getDaysInYearMonth(ctx.month);
        const built = buildCustomColsTableHtmlV83(ctx.list || [], "rep", ctx.month, daysCount, false);

        if (tbl) tbl.classList.add("v83-custom-cols-table");
        if (headRow) headRow.outerHTML = built.theadHtml.replace("<tr>", `<tr class="bg-slate-900 text-white" id="reportTableHeadRow">`);
        if (tbody) tbody.innerHTML = built.tbodyHtml;
        if (tfoot) tfoot.innerHTML = built.tfootHtml;

        const customInpTitle = (document.getElementById("v83_customTitle_rep")?.value || "").trim();
        const finalTitle = customInpTitle || `تقرير مخصّص ومفصّل (${built.cols.length} أعمدة) — (${ctx.month})`;
        const titleEl = document.getElementById("reportDynamicTitle");
        if (titleEl) titleEl.innerText = finalTitle;
        v78LastReportContext.title = finalTitle;
        return res;
    };

    const _v83OrigExportRepExcel = window.exportOfficialReportExcelV78;
    window.exportOfficialReportExcelV78 = async function() {
        if (v78ActiveReportTemplate !== "custom_builder") {
            return await _v83OrigExportRepExcel.apply(this, arguments);
        }
        window.generateCustomReport();
        const ctx = v78LastReportContext;
        await exportCustomColsExcelV83(ctx.list || [], "rep", ctx.month, ctx.title);
    };
    window.exportStyledReportExcel = window.exportOfficialReportExcelV78;

    async function exportCustomColsExcelV83(emps, scope, ym, titleTxt) {
        if (!emps.length) { alert("⚠️ لا توجد سجلات للتصدير!"); return; }
        const comp = curComp();
        const pCfg = appData.platformConfig || {};
        const daysCount = getDaysInYearMonth(ym);
        const cols = getOrderedPickedColsV83(scope);
        const colDefs = cols.map(k => V83_ALL_COLS_MAP[k]);

        const wb = new ExcelJS.Workbook();
        wb.creator = `${pCfg.ownerName || OWNER_NAME} - ${pCfg.ownerRole || OWNER_ROLE}`;
        const ws = wb.addWorksheet("تقرير_مفصّل", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
        const headers = ["م", ...colDefs.map(c => c.label)];
        ws.columns = [{ width: 6 }, ...colDefs.map(c => ({ width: c.width || 15 }))];

        const r1 = ws.addRow([`${comp.name} — ${titleTxt}`]);
        r1.height = 28; ws.mergeCells(1, 1, 1, headers.length);
        r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
        r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FF7DD3FC" } };
        r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r2 = ws.addRow([`عدد الموظفين: ${emps.length} | عدد الأعمدة المختارة: ${cols.length} | دورة: ${ym} | إعداد: ${pCfg.ownerName || OWNER_NAME}`]);
        r2.height = 21; ws.mergeCells(2, 1, 2, headers.length);
        r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
        r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r3 = ws.addRow(headers);
        r3.height = 26;
        r3.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        });

        emps.forEach((e, idx) => {
            const st = getStatus(e.endDate);
            const vals = [idx + 1, ...cols.map(k => {
                const v = getCustomColValueV83(e, k, ym, daysCount);
                const def = V83_ALL_COLS_MAP[k];
                if (def?.sumType === "currency" || def?.sumType === "int" || def?.sumType === "float") return v.rawNum ?? 0;
                return v.text;
            })];
            const row = ws.addRow(vals);
            row.height = 24;
            const bg = st === "متوقف عن العمل" ? "FFFFF1F2" : (idx % 2 === 0 ? "FFFFFFFF" : "FFF0F9FF");
            row.eachCell((cell, cn) => {
                const colKey = cn >= 2 ? cols[cn - 2] : "";
                const def = colKey ? V83_ALL_COLS_MAP[colKey] : null;
                let colArgb = "FF0F172A", sz = 10.5;
                if (colKey === "id") { colArgb = "FFDC2626"; sz = 12.5; }
                else if (colKey === "name") { colArgb = "FF15803D"; sz = 12.5; }
                else if (colKey === "offDays" || colKey === "advances") { colArgb = "FFBE123C"; }
                else if (colKey === "bonuses" || colKey === "daysPresent") { colArgb = "FF047857"; }
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
                cell.font = { name: "Arial", size: sz, bold: cn === 1 || colKey === "id" || colKey === "name" || Boolean(def?.sumType), color: { argb: colArgb } };
                cell.alignment = { horizontal: def?.align === "right" ? "right" : "center", vertical: "middle", wrapText: colKey === "notes" };
                cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                if (def?.sumType === "currency") cell.numFmt = "#,##0";
            });
        });

        const buf = await wb.xlsx.writeBuffer();
        const safeName = titleTxt.replace(/[\\/:*?"<>|]+/g, "-").slice(0, 70);
        triggerBufferDownload(buf, `${safeName}_${ym}.xlsx`);
        showToast("📥 تم تصدير التقرير المفصّل إلى Excel بنجاح");
    }

    // -------------------- (ج) ترقية نافذة الطباعة الاقتصادية (إضافة النمط 8 المفصّل + خيار تقسيم المصفوفة 1–15 / 16–31 + تنظيف البصمة الناقصة) --------------------
    const V83_ECON_MODES = [
        "matrix_hours",
        "matrix_inout",
        "quad_cards",
        "summary_hours_adv",
        "smart_single_punch_audit",
        "smart_overtime_night",
        "smart_dept_exec",
        "custom_builder"
    ];

    const _v83OrigSelectEconMode = window.selectEconPrintMode;
    window.selectEconPrintMode = function(mode) {
        selectedEconPrintMode = V83_ECON_MODES.includes(mode) ? mode : "matrix_inout";
        V83_ECON_MODES.forEach(m => {
            document.getElementById("econCard_" + m)?.classList.toggle("econ-active", m === selectedEconPrintMode);
        });
        const epColHost = document.getElementById("v83EpColBuilderHost");
        if (epColHost) {
            if (selectedEconPrintMode === "custom_builder") {
                window.renderColumnBuilderPanelV83("ep", "v83EpColBuilderHost", "");
            } else {
                epColHost.classList.add("hidden");
            }
        }
        const splitWrap = document.getElementById("v83EpSplitHalfWrap");
        if (splitWrap) {
            splitWrap.classList.toggle("hidden", !(selectedEconPrintMode === "matrix_inout" || selectedEconPrintMode === "matrix_hours"));
        }
    };

    const _v83OrigOpenEconModal = window.openEconomicalAttendancePrintModal;
    window.openEconomicalAttendancePrintModal = function() {
        _v83OrigOpenEconModal.apply(this, arguments);
        const modal = document.getElementById("econPrintAttModal");
        if (!modal) return;

        // 1. شارة توضيحية لنظام v84: كامل أيام الشهر في نفس الصف + تكبير عمودي للخانات
        const stampLbl = document.getElementById("ep_showStamp")?.closest("label");
        if (stampLbl && !document.getElementById("v83EpSplitHalfWrap")) {
            stampLbl.parentElement.insertAdjacentHTML("afterend", `
                <div id="v83EpSplitHalfWrap" class="text-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border font-extrabold" style="background: rgba(224, 242, 254, 0.45); border-color: rgba(2, 132, 199, 0.45);">
                        <span>📏 نظام المصفوفة الكاملة: كل موظف وصفّه يحتوي كامل أيام الشهر (1–31) مع تكبير عمودي للخانات وإبراز القسم الرئيسي في البار العلوي.</span>
                        <label class="inline-flex items-center gap-1.5 shrink-0">
                            <span>ارتفاع خانة البصمة:</span>
                            <select id="ep_rowHeightMode" class="lux-input !h-7 !py-0 !px-2 !text-[11px] font-black">
                                <option value="48" selected>كبير ومريح (48px — افتراضي)</option>
                                <option value="56">كبير جداً (56px)</option>
                                <option value="40">متوسط (40px)</option>
                            </select>
                        </label>
                    </div>
                </div>
            `);
        }

        // 2. تعديل بطاقة 7 لتأخذ عموداً واحداً وإضافة بطاقة 8 «تقرير مفصّل (اختر الأعمدة بنفسك)» بجانبها
        const c7 = document.getElementById("econCard_smart_dept_exec");
        if (c7) c7.classList.remove("md:col-span-2");
        const grid = modal.querySelector(".v82-econ-modes-grid");
        if (grid && !document.getElementById("econCard_custom_builder")) {
            grid.insertAdjacentHTML("beforeend", `
                <div id="econCard_custom_builder" onclick="selectEconPrintMode('custom_builder')" class="econ-mode-card" style="border-style:dashed;">
                    <div>
                        <div class="text-xs font-black mb-1">🧩 8. تقرير مفصّل (اختر الأعمدة)</div>
                        <p class="text-[10.5px] font-bold opacity-85">فصّل التقرير على مقاسك واختر البيانات والأعمدة التي تريد طباعتها أو تصديرها.</p>
                    </div>
                    <div class="mt-2"><span class="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-800 font-black text-[9.5px]">تفصيل حر 100%</span></div>
                </div>
            `);
            grid.insertAdjacentHTML("afterend", `<div id="v83EpColBuilderHost" class="hidden"></div>`);
        }

        window.selectEconPrintMode(selectedEconPrintMode || "matrix_inout");
    };

    // -------------------- (د) ترقية طباعة مصفوفة الدوام + التقرير المفصّل 8 (بدون كلمة بصمة1 المشوهة + اسم مضغوط كامل + خانات بصمات أكبر) --------------------
    const _v83OrigLaunchEcon = window.launchEconomicalPrintWindow;
    window.launchEconomicalPrintWindow = function() {
        const mode = selectedEconPrintMode || "matrix_inout";
        if (!["matrix_hours", "matrix_inout", "quad_cards", "custom_builder"].includes(mode)) {
            return _v83OrigLaunchEcon.apply(this, arguments);
        }

        const { emps, ym, deptF, subDeptF, statusF, punchF, excOnly } = getEconFilteredEmployeesV79();
        if (!emps.length) {
            alert("⚠️ لا يوجد موظفون مطابقون لخيارات الطباعة الحالية! عدّل فلتر الحالة أو البصمات.");
            return;
        }
        const splitByDept = document.getElementById("ep_splitByDept")?.checked || false;
        const showStamp = document.getElementById("ep_showStamp")?.checked !== false;
        const pCfg = appData.platformConfig || {};
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const daysCount = getDaysInYearMonth(ym);
        const [yr, mo] = ym.split("-").map(Number);

        const statusLbl = statusF === "الكل" ? "الجميع (نشط + متوقف)" : statusF;
        const punchLblMap = { has_punches: "أصحاب البصمات فقط", "الكل": "الكل", no_punches: "بدون بصمات", missing_out: "بصمات مفردة/ناقصة" };
        const punchLbl = punchLblMap[punchF] || punchF;

        const epExclAll = (subDeptF === "__EXCLUDE__" && typeof window.getExcludedLabelsListV80 === "function") ? window.getExcludedLabelsListV80("ep", deptF) : [];
        const epSubSuffix = subDeptF === "__EXCLUDE__"
            ? (epExclAll.length ? ` — باستثناء: ${epExclAll.join("، ")}` : "")
            : (subDeptF !== "الكل" ? ` — ${subDeptF}` : "");

        const groups = [];
        if (splitByDept && deptF === "الكل") {
            const byDept = {};
            emps.forEach(e => {
                const d = e.mainDept || "غير مصنف";
                if (!byDept[d]) byDept[d] = [];
                byDept[d].push(e);
            });
            Object.keys(byDept).sort((a, b) => a.localeCompare(b, "ar")).forEach(d => {
                groups.push({ label: `قسم: ${d}${epSubSuffix}`, list: byDept[d] });
            });
        } else {
            groups.push({ label: `القسم: ${deptF}${epSubSuffix}`, list: emps });
        }

        const stampHtml = (showStamp && typeof RED_OFFICIAL_HR_STAMP_HTML !== "undefined")
            ? `<div style="width:130px;height:48px;">${RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")}</div>`
            : `<span>معتمد عبر ${esc(pCfg.platformName || "منصة بصمة")}</span>`;

        const buildHdr = (titleSub, grpLabel, count, mainDeptOverride, subNoteOverride) => {
            const rawClean = String(grpLabel || "").replace(/^(?:القسم|قسم):\s*/, "").trim();
            let heroDept = mainDeptOverride || rawClean.split(" — ")[0].trim();
            if (!heroDept || heroDept === "الكل") {
                const uniqD = Array.from(new Set(emps.map(e => e.mainDept).filter(Boolean)));
                heroDept = uniqD.length === 1 ? uniqD[0] : "جميع الأقسام";
            }
            const heroSub = subNoteOverride !== undefined
                ? subNoteOverride
                : (rawClean.includes(" — ") ? rawClean.split(" — ").slice(1).join(" — ") : "");
            return `
            <div class="doc-hdr">
                <div style="flex:1;min-width:0;">
                    <h1>${esc(pCfg.platformName || 'منصة بصمة')} — ${esc(curComp().name)}</h1>
                    <div class="sub">${esc(titleSub)} (${ym}) | الحالة: (${statusLbl}) | البصمات: (${punchLbl})${excOnly ? ' | الاستثناءات فقط' : ''}</div>
                </div>
                <div class="doc-hdr-dept-hero">
                    <span class="doc-hdr-dept-kicker">القسم الرئيسي</span>
                    <span class="doc-hdr-dept-name">${esc(heroDept)}</span>
                    ${heroSub ? `<span class="doc-hdr-dept-sub">${esc(heroSub)}</span>` : ""}
                </div>
                <div style="flex:1;text-align:left;font-size:9.5px;font-weight:800;">
                    <div>إعداد: ${esc(pCfg.ownerName || OWNER_NAME)} — ${esc(pCfg.ownerPhone || OWNER_PHONE)}</div>
                    <div>عدد الموظفين: ${count} | أيام الشهر: ${daysCount} | الطباعة: ${getBasmaLocalDateIso()}</div>
                </div>
            </div>
            `;
        };
        const ftrHtml = `
            <div class="doc-ftr" style="align-items:center;">
                <span>اعتماد مدير الموارد البشرية (HR): ${esc(pCfg.ownerName || OWNER_NAME)} (${esc(pCfg.ownerPhone || OWNER_PHONE)})</span>
                ${stampHtml}
                <span>توقيع الإدارة العامة: ............................</span>
            </div>
        `;

        // === النمط 8: التقرير المفصّل حسب الطلب (اختيار الأعمدة بحرية) ===
        if (mode === "custom_builder") {
            const customTitleInp = (document.getElementById("v83_customTitle_ep")?.value || "").trim();
            const pickedCols = getOrderedPickedColsV83("ep");
            const repTitle = customTitleInp || `تقرير مفصّل ومخصّص (${pickedCols.length} أعمدة)`;
            const orient = pickedCols.length <= 7 ? "portrait" : "landscape";

            const sectionsHtml = groups.map(grp => {
                const built = buildCustomColsTableHtmlV83(grp.list, "ep", ym, daysCount, true);
                return `
                    <div class="dept-section-page">
                        ${buildHdr(repTitle, grp.label, grp.list.length)}
                        <table class="pro-rep v83-custom-cols-table">
                            <thead>${built.theadHtml}</thead>
                            <tbody>${built.tbodyHtml}</tbody>
                            <tfoot>${built.tfootHtml}</tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`${repTitle.replace(/[\\/:*?"<>|]+/g, "-")}_${ym}`, orient, sectionsHtml);
            return;
        }

        // === النمط 1 و 2 (v84): كامل أيام الشهر (1–31) في صف واحد لكل موظف + تكبير عمودي للخانات لتحت + قسم رئيسي كبير ومميز بالترويسة ===
        if (mode === "matrix_hours" || mode === "matrix_inout") {
            const isInOut = (mode === "matrix_inout");
            const chosenCellH = parseInt(document.getElementById("ep_rowHeightMode")?.value || "48", 10) || 48;
            const legendBar = `
                <div class="matrix-legend-bar">
                    <span>دليل الألوان:</span>
                    <span><i class="lg-dot lg-dot-ok"></i> دوام مكتمل (دخول + خروج)</span>
                    <span><i class="lg-dot lg-dot-single"></i> يوم ببصمة واحدة فقط (بصمة ناقصة — ملوّن بالبرتقالي فقط)</span>
                    <span><i class="lg-dot lg-dot-night"></i> وردية ليلية</span>
                    <span><i class="lg-dot lg-dot-off"></i> عطلة / غياب (محسوبة في عمود العطل)</span>
                </div>
            `;

            // كامل أيام الشهر (1..daysCount) في نفس الصف + تصغير خانة الاسم مع احتواء الاسم كامل + تكبير عمودي للخانات
            const wSeq = 1.3;
            const wId = 2.7;
            const wName = 8.2;
            const wWork = 2.2;
            const wOff = 2.2;
            const wHrs = 2.8;
            const remPct = 100 - (wSeq + wId + wName + wWork + wOff + wHrs);
            const wDay = (remPct / daysCount).toFixed(2);

            const dayHeaders = Array.from({ length: daysCount }, (_, i) => `<th style="width:${wDay}%;">${i + 1}</th>`).join("");
            const cellHeightInline = isInOut ? `height:${chosenCellH}px !important;` : `height:32px !important;`;

            const sectionsHtml = groups.map(grp => {
                let grpWorkSum = 0, grpOffSum = 0, grpHoursSum = 0, grpSingleSum = 0;

                const rowsHtml = grp.list.map((e, idx) => {
                    const stInfo = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    const isStop = getStatus(e.endDate) === "متوقف عن العمل";
                    grpWorkSum += stInfo.daysPresent;
                    grpOffSum += stInfo.offDays;
                    grpHoursSum += stInfo.totalHours;
                    grpSingleSum += stInfo.singlePunchCount;

                    const cells = [];
                    for (let d = 1; d <= daysCount; d++) {
                        const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                        const dr = stInfo.recDays[ds];
                        if (!dr) {
                            cells.push(`<td class="cell-abs" style="${cellHeightInline}">-</td>`);
                        } else {
                            const isSingle = isDaySinglePunchV82(dr);
                            const cls = isSingle ? "cell-single-punch" : (dr.isNightShift ? "cell-night-shift" : "");
                            if (isInOut) {
                                const rawIn = String(dr.in || "").trim();
                                const rawOut = String(dr.out || "").trim();
                                const cleanIn = (rawIn && rawIn !== "-" && rawIn !== "—" && !rawIn.includes("?") && !rawIn.includes("ناقص")) ? esc(rawIn) : "";
                                const cleanOut = (rawOut && rawOut !== "-" && rawOut !== "—" && !rawOut.includes("?") && !rawOut.includes("ناقص")) ? esc(rawOut) : "";
                                if (isSingle) {
                                    const onlyTime = cleanIn || cleanOut || "—";
                                    cells.push(`<td class="${cls}" style="${cellHeightInline}"><span class="io-in">${onlyTime}</span><span class="io-out io-empty">—</span></td>`);
                                } else {
                                    cells.push(`<td class="${cls}" style="${cellHeightInline}"><span class="io-in">${cleanIn || "—"}</span><span class="io-out">${cleanOut || "—"}</span></td>`);
                                }
                            } else {
                                cells.push(`<td class="${cls}" style="${cellHeightInline}">${dr.hours}</td>`);
                            }
                        }
                    }
                    const stopTag = isStop ? ` <span class="v79-badge-stopped-inline">متوقف</span>` : "";
                    return `
                        <tr class="${isStop ? 'row-inactive' : ''}">
                            <td style="${cellHeightInline}">${idx + 1}</td>
                            <td class="rep-id-red" style="${cellHeightInline}font-size:10px !important;">${esc(e.id)}</td>
                            <td class="td-name" style="${cellHeightInline}"><span class="rep-name-green" style="font-size:9.6px !important;">${esc(e.name)}</span>${stopTag}</td>
                            ${cells.join("")}
                            <td class="cell-work-lg" style="${cellHeightInline}">${stInfo.daysPresent}</td>
                            <td class="cell-off" style="${cellHeightInline}">${stInfo.offDays}</td>
                            <td class="cell-tot-lg" style="${cellHeightInline}">${stInfo.totalHours}</td>
                        </tr>
                    `;
                }).join("");

                grpHoursSum = Number(grpHoursSum.toFixed(1));
                const tblClasses = isInOut ? "matrix matrix-inout-fullmonth" : "matrix matrix-hours-v82 matrix-hours-fullmonth";
                return `
                    <div class="dept-section-page">
                        ${buildHdr(isInOut ? "مصفوفة الدخول والخروج الكاملة (جميع أيام الشهر)" : "مصفوفة ساعات الدوام والعطل الشهرية", grp.label, grp.list.length)}
                        ${legendBar}
                        <table class="${tblClasses}">
                            <thead>
                                <tr>
                                    <th style="width:${wSeq}%;">م</th>
                                    <th style="width:${wId}%;">ID</th>
                                    <th style="width:${wName}%;">الاسم</th>
                                    ${dayHeaders}
                                    <th style="width:${wWork}%;">دوام</th>
                                    <th style="width:${wOff}%;background:#9f1239;">عطل</th>
                                    <th style="width:${wHrs}%;">ساعات</th>
                                </tr>
                            </thead>
                            <tbody>${rowsHtml}</tbody>
                            <tfoot>
                                <tr style="background:#0f294a;color:#fff;font-weight:900;">
                                    <td colspan="${daysCount + 3}" style="height:28px !important;text-align:left;padding:5px 8px;color:#fff;font-size:9.5px;">إجمالي المجموعة (${grp.list.length} موظف${grpSingleSum > 0 ? ' | أيام ببصمة واحدة: ' + grpSingleSum : ''}):</td>
                                    <td style="height:28px !important;color:#6ee7b7;font-size:9.5px;">${grpWorkSum}</td>
                                    <td style="height:28px !important;color:#fda4af;font-size:9.5px;">${grpOffSum}</td>
                                    <td style="height:28px !important;color:#fde047;font-size:9.5px;">${grpHoursSum}</td>
                                </tr>
                            </tfoot>
                        </table>
                        ${ftrHtml}
                    </div>
                `;
            }).join("");

            document.getElementById("econPrintAttModal")?.remove();
            openCleanPrintDocument(`${isInOut ? 'مصفوفة_الدخول_والخروج' : 'مصفوفة_الساعات'}_${ym}`, "landscape", sectionsHtml);
            return;
        }

        // === النمط 4: البطاقات الرباعية للقص (تلوين البصمة الناقصة بدون نص مشوّه) ===
        const pages = [];
        groups.forEach(grp => {
            for (let i = 0; i < grp.list.length; i += 4) {
                const chunk = grp.list.slice(i, i + 4);
                const cardsHtml = chunk.map(e => {
                    const info = analyzeEmpMonthAttendanceV82(e, ym, daysCount);
                    const isStop = getStatus(e.endDate) === "متوقف عن العمل";
                    const half = Math.ceil(daysCount / 2);
                    const buildHalfTbl = (startD, endD) => {
                        let r = "";
                        for (let d = startD; d <= endD; d++) {
                            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                            const dr = info.recDays[ds];
                            const isSingle = isDaySinglePunchV82(dr);
                            r += `<tr class="${isSingle ? 'cell-single-punch' : ''}"><td>${d}</td><td>${dr ? (dr.in || '—') : '-'}</td><td>${dr ? (isSingle ? '—' : (dr.out || '—')) : '-'}</td><td>${dr ? dr.hours : '-'}</td></tr>`;
                        }
                        return `<table class="quad-tbl"><thead><tr><th>ي</th><th>دخول</th><th>خروج</th><th>س</th></tr></thead><tbody>${r}</tbody></table>`;
                    };
                    return `
                        <div class="quad-card" style="${isStop ? 'border-color:#e11d48;background:#fff1f2;' : ''}">
                            <div>
                                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #0369a1;padding-bottom:3px;margin-bottom:4px;">
                                    <span><b class="rep-name-green" style="font-size:11.5px !important;">${esc(e.name)}</b> <b class="rep-id-red" style="font-size:11.5px !important;">(#${esc(e.id)})</b>${isStop ? ' <span class="v79-badge-stopped-inline">متوقف</span>' : ''}</span>
                                    <span style="font-size:8px;font-weight:800;color:#0369a1;">${esc(e.mainDept)} / ${esc(e.subDept || '')} | ${ym}</span>
                                </div>
                                <div class="quad-grid-2">
                                    ${buildHalfTbl(1, half)}
                                    ${buildHalfTbl(half + 1, daysCount)}
                                </div>
                            </div>
                            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;border-top:1px solid #94a3b8;padding-top:3px;margin-top:4px;font-size:8px;font-weight:900;gap:3px;">
                                <span>دوام: ${info.daysPresent} ي | عطل: <b style="color:#be123c;">${info.offDays} ي</b> | ساعات: ${info.totalHours} س | سلف: ${info.advances.toLocaleString()} | مكافأة: ${info.bonuses.toLocaleString()}</span>
                                <span>توقيع: .........</span>
                            </div>
                        </div>
                    `;
                }).join("");
                pages.push(`<div class="quad-page">${cardsHtml}</div>`);
            }
        });
        document.getElementById("econPrintAttModal")?.remove();
        openCleanPrintDocument(`بطاقات_دوام_رباعية_${ym}`, "portrait", pages.join(""));
    };

    // -------------------- (هـ) ترقية تصدير Excel للنمط المفصّل 8 وتنظيف نص البصمة الواحدة في Excel المصفوفة --------------------
    const _v83OrigExportEconExcel = window.exportEconomicalPrintExcelV79;
    window.exportEconomicalPrintExcelV79 = async function() {
        const mode = selectedEconPrintMode || "matrix_inout";
        if (mode === "custom_builder") {
            const { emps, ym } = getEconFilteredEmployeesV79();
            const customTitleInp = (document.getElementById("v83_customTitle_ep")?.value || "").trim();
            const pickedCols = getOrderedPickedColsV83("ep");
            await exportCustomColsExcelV83(emps, "ep", ym, customTitleInp || `تقرير مفصّل (${pickedCols.length} أعمدة)`);
            return;
        }
        return await _v83OrigExportEconExcel.apply(this, arguments);
    };

    const _v83OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v83OrigRenderAll.apply(this, arguments);
        upgradeReportsCenterV83();
        return res;
    };
    setTimeout(upgradeReportsCenterV83, 380);
