// ==================== حزمة الترقية v95: مؤشر المزامنة الحي + النسخ الاحتياطي الفوري (JSON) + المزامنة الصفّية المستقلة ====================
(function initBasmaV95RelationalSyncAndBackup() {
    const stateV95 = {
        mode: "idle", // "saved" | "syncing" | "error" | "offline"
        lastSavedAt: 0,
        lastLabel: "حفظ تلقائي",
        relationalActive: false,
        sqlMissing: false,
        serverCounts: null,
        lastJsonBackupAt: 0,
        rowSnapshots: {} // { compId: { empId: { finance: Set, loan: Set, leave: Set, custody: Set } } }
    };
    window._basmaV95State = stateV95;

    function formatTimeV95(ts) {
        if (!ts) return "—";
        try {
            return new Date(ts).toLocaleTimeString("ar-SY", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
        } catch (e) {
            return new Date(ts).toLocaleTimeString();
        }
    }

    function stableHashV95(str) {
        const s = String(str || "");
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(36);
    }

    function ensureStableRecordIdV95(prefix, empId, rec, keyParts) {
        if (rec && rec.id && String(rec.id).trim()) return String(rec.id).trim();
        if (rec && rec._v95Id && String(rec._v95Id).trim()) {
            rec.id = String(rec._v95Id).trim();
            return rec.id;
        }
        const sig = [empId, ...keyParts.map(x => String(x ?? "").trim())].join("|");
        const gen = `${prefix}_${stableHashV95(sig)}`;
        if (rec && typeof rec === "object") {
            rec.id = gen;
            rec._v95Id = gen;
        }
        return gen;
    }

    // ==================== 1) ترقية مؤشر الحالة العلوي + زر النسخة الاحتياطية الفورية ====================
    function injectHeaderQuickBackupBtnV95() {
        const wrap = document.getElementById("hrExcelControls");
        if (!wrap || document.getElementById("v95QuickBackupBtn")) return;
        const badge = document.getElementById("excelStatusBadge");
        const btn = document.createElement("button");
        btn.id = "v95QuickBackupBtn";
        btn.type = "button";
        btn.className = "btn-lux btn-dark-lux !py-1.5 !px-3";
        btn.title = "تحميل نسخة احتياطية كاملة (JSON) على جهازك فوراً";
        btn.innerHTML = "<span>💾 نسخة فورية</span>";
        btn.onclick = () => window.downloadInstantJsonBackupV95();
        if (badge && badge.nextSibling) {
            wrap.insertBefore(btn, badge.nextSibling);
        } else {
            wrap.prepend(btn);
        }
        if (badge) {
            badge.style.cursor = "pointer";
            badge.title = "اضغط لفتح مركز حالة المزامنة السحابية والنسخ الاحتياطي";
            badge.onclick = () => window.openV95SyncCenterModal();
        }
    }

    function renderSyncPillV95() {
        injectHeaderQuickBackupBtnV95();
        const badge = document.getElementById("excelStatusBadge");
        if (!badge) return;

        let dotColor = "#10b981";
        let bgStyle = "rgba(16, 185, 129, 0.14)";
        let borderStyle = "rgba(16, 185, 129, 0.45)";
        let textColor = "#a7f3d0";
        let pulse = "";
        let text = stateV95.lastLabel;

        if (!navigator.onLine || stateV95.mode === "offline") {
            dotColor = "#ef4444";
            bgStyle = "rgba(239, 68, 68, 0.18)";
            borderStyle = "rgba(239, 68, 68, 0.55)";
            textColor = "#fecaca";
            text = "غير متصل — بانتظار الإنترنت";
        } else if (stateV95.mode === "error") {
            dotColor = "#ef4444";
            bgStyle = "rgba(239, 68, 68, 0.18)";
            borderStyle = "rgba(239, 68, 68, 0.55)";
            textColor = "#fecaca";
            text = stateV95.lastLabel || "تعذر الحفظ — اضغط للمحاولة";
        } else if (stateV95.mode === "syncing" || (typeof basmaPendingPush !== "undefined" && basmaPendingPush) || (typeof basmaSbPushing !== "undefined" && basmaSbPushing)) {
            dotColor = "#f59e0b";
            bgStyle = "rgba(245, 158, 11, 0.18)";
            borderStyle = "rgba(245, 158, 11, 0.55)";
            textColor = "#fde68a";
            pulse = "animation: pulse 1s infinite;";
            text = "جاري الرفع للسحابة...";
        } else if (stateV95.mode === "saved") {
            const relTag = stateV95.relationalActive ? " ⚡ صفّي" : "";
            const t = stateV95.lastSavedAt ? ` • ${formatTimeV95(stateV95.lastSavedAt)}` : "";
            text = `محفوظ سحابياً${relTag}${t}`;
        }

        badge.style.background = bgStyle;
        badge.style.borderColor = borderStyle;
        badge.style.color = textColor;
        badge.innerHTML = `<span class="inline-flex items-center gap-1.5"><span style="width:8px;height:8px;border-radius:999px;display:inline-block;background:${dotColor};box-shadow:0 0 8px ${dotColor};${pulse}"></span><span>${text}</span></span>`;
    }

    // اعتراض كل تحديثات الشارة في المنصة وتوجيهها للشارة الذكية الجديدة
    window.setSupabaseBadgeStatus = function(ok, labelText) {
        const lbl = String(labelText || "");
        stateV95.lastLabel = lbl;
        if (!navigator.onLine || lbl.includes("غير متصل") || lbl.includes("انقطع الإنترنت")) {
            stateV95.mode = "offline";
        } else if (lbl.includes("جاري الحفظ") || lbl.includes("بانتظار")) {
            stateV95.mode = "syncing";
        } else if (!ok) {
            stateV95.mode = "error";
        } else {
            stateV95.mode = "saved";
            stateV95.lastSavedAt = Date.now();
        }
        renderSyncPillV95();
    };

    // ==================== 2) النسخة الاحتياطية الفورية (تصدير + استعادة JSON) ====================
    function computeBackupStatsV95(companiesObj) {
        const comps = Object.values(companiesObj || {});
        let employees = 0, finance = 0, leaves = 0, custody = 0;
        comps.forEach(c => {
            (c?.employees || []).forEach(e => {
                employees++;
                finance += (Array.isArray(e.financeLogs) ? e.financeLogs.length : 0) + (Array.isArray(e.loanPlans) ? e.loanPlans.length : 0);
                leaves += Array.isArray(e.leaveLogs) ? e.leaveLogs.length : 0;
                custody += Array.isArray(e.custodyItems) ? e.custodyItems.length : 0;
            });
        });
        return { companies: comps.length, employees, finance, leaves, custody };
    }

    window.downloadInstantJsonBackupV95 = function() {
        try {
            const payload = (typeof buildBasmaStatePayload === "function") ? buildBasmaStatePayload() : appData;
            const stats = computeBackupStatsV95(payload.companies);
            const now = new Date();
            const pad = (n) => String(n).padStart(2, "0");
            const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
            const envelope = {
                format: "basma-hr-backup-v95",
                appVersion: "v95",
                stateId: (typeof SUPABASE_STATE_ID !== "undefined") ? SUPABASE_STATE_ID : "main",
                exportedAt: now.toISOString(),
                exportedTimestamp: now.getTime(),
                stats,
                data: payload
            };
            const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: "application/json;charset=utf-8" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `Basma_HR_Backup_${stamp}.json`;
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
                URL.revokeObjectURL(url);
                a.remove();
            }, 300);
            stateV95.lastJsonBackupAt = Date.now();
            if (typeof recordAuditLog === "function") {
                recordAuditLog("النسخ الاحتياطي", "تحميل نسخة احتياطية فورية (JSON)", "النظام", "", `${stats.companies} منشأة | ${stats.employees} موظف`);
            }
            if (typeof showToast === "function") {
                showToast(`💾 تم حفظ النسخة الاحتياطية على جهازك (${stats.companies} منشأة، ${stats.employees} موظف)`);
            }
        } catch (e) {
            if (typeof showToast === "function") showToast("⚠️ تعذر إنشاء ملف النسخة الاحتياطية: " + (e.message || e));
        }
    };

    window.restoreFromJsonBackupFileV95 = async function(ev) {
        const file = ev?.target?.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            const restoredData = (parsed && parsed.format === "basma-hr-backup-v95" && parsed.data) ? parsed.data : parsed;
            if (!restoredData || typeof restoredData.companies !== "object" || Object.keys(restoredData.companies).length === 0) {
                alert("❌ ملف النسخة الاحتياطية غير صالح أو لا يحتوي على بيانات منشآت.");
                return;
            }
            const stats = computeBackupStatsV95(restoredData.companies);
            const dt = parsed.exportedAt ? new Date(parsed.exportedAt).toLocaleString("ar-SY") : "غير محدد";
            const confirmed = confirm(
                "⚠️ تأكيد استعادة النسخة الاحتياطية:\n" +
                `• تاريخ النسخة: ${dt}\n` +
                `• المنشآت: ${stats.companies} | الموظفون: ${stats.employees}\n` +
                `• السلف والمالية: ${stats.finance} | الإجازات: ${stats.leaves} | العُهد: ${stats.custody}\n\n` +
                "سيتم أخذ لقطة أمان سحابية أولاً ثم استعادة هذه النسخة ورفعها للسحابة. هل تريد المتابعة؟"
            );
            if (!confirmed) return;

            if (typeof window.saveSupabaseBackupSnapshot === "function") {
                await window.saveSupabaseBackupSnapshot(true).catch(() => {});
            }

            appData.companies = restoredData.companies;
            if (restoredData.theme) appData.theme = restoredData.theme;
            if (restoredData.fieldLabels) appData.fieldLabels = restoredData.fieldLabels;
            if (restoredData.platformConfig) appData.platformConfig = restoredData.platformConfig;
            if (restoredData.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = restoredData.customEmployeeFieldDefs;
            if (restoredData.activeCompanyId && appData.companies[restoredData.activeCompanyId]) {
                appData.activeCompanyId = restoredData.activeCompanyId;
            } else {
                appData.activeCompanyId = Object.keys(appData.companies)[0];
            }
            appData.updatedAt = Date.now();
            appData.isDefaultSeed = false;
            if (typeof ensureDataIntegrity === "function") ensureDataIntegrity();

            window._basmaBypassSmartMerge = true;
            try {
                await window.pushToCloud(false, true);
            } finally {
                window._basmaBypassSmartMerge = false;
            }
            if (typeof renderAllViews === "function") renderAllViews();
            window.closeV95SyncCenterModal();
            if (typeof showToast === "function") showToast("✅ تمت استعادة النسخة الاحتياطية ومزامنتها سحابياً بنجاح!");
        } catch (e) {
            alert("❌ تعذر قراءة ملف النسخة الاحتياطية: " + (e.message || e));
        } finally {
            if (ev && ev.target) ev.target.value = "";
        }
    };

    // ==================== 3) نافذة مركز حالة المزامنة والنسخ الاحتياطي ====================
    function ensureSyncCenterModalV95() {
        if (document.getElementById("v95SyncCenterModal")) return;
        const html = `
        <div id="v95SyncCenterModal" class="fixed inset-0 z-[90] bg-slate-950/80 hidden items-center justify-center p-4 backdrop-blur-sm">
            <div class="w-full max-w-xl rounded-2xl border border-sky-400/25 bg-slate-900/95 text-white p-5 shadow-2xl">
                <div class="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                    <div class="flex items-center gap-2">
                        <span class="text-xl">🛡️</span>
                        <div>
                            <h3 class="font-title font-bold text-base text-sky-200">مركز حالة المزامنة والنسخ الاحتياطي (v95)</h3>
                            <p class="text-[11px] text-slate-400">مراقبة فورية للحفظ السحابي والجداول المستقلة والنسخ المحلية</p>
                        </div>
                    </div>
                    <button type="button" onclick="closeV95SyncCenterModal()" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs">✕</button>
                </div>
                <div id="v95SyncCenterBody" class="space-y-3 text-xs"></div>
                <div class="flex flex-wrap items-center gap-2 mt-5 pt-3 border-t border-white/10">
                    <button type="button" onclick="forceV95SyncNow()" class="btn-lux btn-azure-primary !py-2 !px-3.5 !text-xs"><span>🔄 مزامنة وفحص الآن</span></button>
                    <button type="button" onclick="downloadInstantJsonBackupV95()" class="btn-lux btn-ocean-royal !py-2 !px-3.5 !text-xs"><span>💾 تحميل نسخة JSON فورية</span></button>
                    <button type="button" onclick="if(typeof saveSupabaseBackupSnapshot==='function') saveSupabaseBackupSnapshot(true);" class="btn-lux btn-cyan-glass !py-2 !px-3.5 !text-xs"><span>☁️ لقطة سحابية</span></button>
                    <label class="btn-lux btn-dark-lux !py-2 !px-3.5 !text-xs cursor-pointer">
                        <span>📂 استعادة من JSON</span>
                        <input type="file" accept=".json,application/json" class="hidden" onchange="restoreFromJsonBackupFileV95(event)">
                    </label>
                </div>
            </div>
        </div>`;
        document.body.insertAdjacentHTML("beforeend", html);
    }

    window.closeV95SyncCenterModal = function() {
        const el = document.getElementById("v95SyncCenterModal");
        if (el) { el.classList.add("hidden"); el.classList.remove("flex"); }
    };

    // حماية نافذة مركز المزامنة من السحب الخلفي
    const _v95OrigShouldSkip = window.shouldSkipAutoCloudPullV81;
    window.shouldSkipAutoCloudPullV81 = function() {
        const m = document.getElementById("v95SyncCenterModal");
        if (m && !m.classList.contains("hidden")) return true;
        if (typeof _v95OrigShouldSkip === "function") return _v95OrigShouldSkip.apply(this, arguments);
        return false;
    };

    async function refreshV95ServerStatus() {
        if (IS_VIP_HR_DEMO || !isLoggedIn || sessionRole !== "hr") return null;
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_v95_status`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID }),
                cache: "no-store"
            });
            if (res.status === 404) {
                stateV95.relationalActive = false;
                stateV95.sqlMissing = true;
                return null;
            }
            if (res.ok) {
                const json = await res.json();
                if (json && json.ok) {
                    stateV95.relationalActive = true;
                    stateV95.sqlMissing = false;
                    stateV95.serverCounts = json;
                    renderSyncPillV95();
                    return json;
                }
            }
        } catch (e) {}
        return null;
    }

    function renderSyncCenterBodyV95() {
        const body = document.getElementById("v95SyncCenterBody");
        if (!body) return;
        const localStats = computeBackupStatsV95(appData?.companies);
        const srv = stateV95.serverCounts;
        const onlineHtml = navigator.onLine
            ? `<span class="text-emerald-300 font-bold">🟢 متصل بالإنترنت</span>`
            : `<span class="text-rose-300 font-bold">🔴 غير متصل بالإنترنت</span>`;
        const relHtml = stateV95.relationalActive
            ? `<span class="text-emerald-300 font-bold">⚡ مفعّلة (حفظ صفّي مستقل لكل سجل)</span>`
            : `<span class="text-amber-300 font-bold">⏳ بانتظار تنفيذ ملف 03_basma_v95_relational_tables_rpc.sql في Supabase</span>`;

        body.innerHTML = `
            <div class="grid grid-cols-2 gap-2.5">
                <div class="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div class="text-slate-400 mb-1">حالة الاتصال</div>
                    <div>${onlineHtml}</div>
                </div>
                <div class="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div class="text-slate-400 mb-1">آخر حفظ سحابي ناجح</div>
                    <div class="font-bold text-sky-200 num-mono">${formatTimeV95(stateV95.lastSavedAt)}</div>
                </div>
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10">
                <div class="flex items-center justify-between mb-2">
                    <span class="text-slate-300 font-semibold">الجداول المستقلة في Supabase (v95)</span>
                    <span>${relHtml}</span>
                </div>
                ${srv ? `
                <div class="grid grid-cols-5 gap-1.5 text-center mt-2">
                    <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-emerald-300 font-bold num-mono">${srv.employees}</div><div class="text-[10px] text-slate-400">موظف</div></div>
                    <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-sky-300 font-bold num-mono">${srv.finance}</div><div class="text-[10px] text-slate-400">سلف ومالية</div></div>
                    <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-amber-300 font-bold num-mono">${srv.leaves}</div><div class="text-[10px] text-slate-400">إجازات</div></div>
                    <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-purple-300 font-bold num-mono">${srv.custody}</div><div class="text-[10px] text-slate-400">عُهد</div></div>
                    <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-cyan-300 font-bold num-mono">${srv.dept_passwords}</div><div class="text-[10px] text-slate-400">كلمات أقسام</div></div>
                </div>` : `
                <div class="text-[11px] text-slate-400">البيانات الحالية على جهازك: ${localStats.companies} منشأة • ${localStats.employees} موظف • ${localStats.finance} سجل مالي • ${localStats.leaves} إجازة • ${localStats.custody} عهدة.</div>`}
            </div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span class="text-slate-300">آخر نسخة JSON محمّلة على جهازك:</span>
                <span class="text-sky-200 font-bold num-mono">${stateV95.lastJsonBackupAt ? formatTimeV95(stateV95.lastJsonBackupAt) : "لم تُحمّل في هذه الجلسة"}</span>
            </div>
        `;
    }

    window.openV95SyncCenterModal = async function() {
        ensureSyncCenterModalV95();
        const el = document.getElementById("v95SyncCenterModal");
        el.classList.remove("hidden");
        el.classList.add("flex");
        renderSyncCenterBodyV95();
        await refreshV95ServerStatus();
        renderSyncCenterBodyV95();
    };

    window.forceV95SyncNow = async function() {
        stateV95.sqlMissing = false;
        stateV95.mode = "syncing";
        renderSyncPillV95();
        if (typeof basmaPendingPush !== "undefined" && basmaPendingPush) {
            await window.pushToCloud(false, true);
        } else {
            await window.pullFromCloud(true, false);
        }
        await refreshV95ServerStatus();
        renderSyncCenterBodyV95();
    };

    // ==================== 4) محرك المزامنة الصفّية المستقلة (Row-Level Sync Engine) ====================
    function snapshotCompanyRowsV95(cid, comp) {
        if (!comp) return;
        const map = {};
        (comp.employees || []).forEach(emp => {
            if (!emp || !emp.id) return;
            const eid = String(emp.id).trim();
            const fin = new Set(), loan = new Set(), lv = new Set(), cus = new Set();
            (emp.financeLogs || []).forEach(r => fin.add(ensureStableRecordIdV95("fl", eid, r, [r.time, r.type, r.amount, r.note, r.by])));
            (emp.loanPlans || []).forEach(r => loan.add(ensureStableRecordIdV95("ln", eid, r, [r.createdAt, r.totalAmount, r.months, r.note])));
            (emp.leaveLogs || []).forEach(r => lv.add(ensureStableRecordIdV95("lv", eid, r, [r.time, r.mode, r.amount, r.equivDays, r.reason, r.by])));
            (emp.custodyItems || []).forEach(r => cus.add(ensureStableRecordIdV95("cs", eid, r, [r.itemName, r.serialNo, r.handoverDate, r.qty])));
            map[eid] = { finance: fin, loan, leave: lv, custody: cus };
        });
        stateV95.rowSnapshots[cid] = map;
    }

    function extractCompanyRowsPayloadV95(cid, comp) {
        const now = Date.now();
        const prevSnap = stateV95.rowSnapshots[cid] || {};
        const employees = [];
        const finance_records = [];
        const leave_records = [];
        const custody_records = [];
        const deleted_child_ids = { finance: [], leaves: [], custody: [] };

        (comp.employees || []).forEach(emp => {
            if (!emp || !emp.id) return;
            const eid = String(emp.id).trim();
            const empTs = Number(emp._empUpdatedAt) || now;
            const cleanEmp = { ...emp };
            delete cleanEmp.financeLogs;
            delete cleanEmp.loanPlans;
            delete cleanEmp.leaveLogs;
            delete cleanEmp.custodyItems;

            employees.push({
                emp_id: eid,
                emp_name: emp.name || "",
                main_dept: emp.mainDept || "",
                sub_dept: emp.subDept || "",
                job_title: emp.jobTitle || "",
                salary: Number(emp.salary) || 0,
                updated_at: empTs,
                emp_data: cleanEmp
            });

            const curFin = new Set(), curLoan = new Set(), curLv = new Set(), curCus = new Set();

            (emp.financeLogs || []).forEach(r => {
                const rid = ensureStableRecordIdV95("fl", eid, r, [r.time, r.type, r.amount, r.note, r.by]);
                curFin.add(rid);
                const rTs = Number(r._v95UpdatedAt) || empTs;
                r._v95UpdatedAt = rTs;
                finance_records.push({
                    emp_id: eid, record_kind: "finance_log", record_id: rid,
                    entry_type: r.type || "", amount: Number(r.amount) || 0,
                    updated_at: rTs, record_data: r
                });
            });

            (emp.loanPlans || []).forEach(r => {
                const rid = ensureStableRecordIdV95("ln", eid, r, [r.createdAt, r.totalAmount, r.months, r.note]);
                curLoan.add(rid);
                const rTs = Number(r._v95UpdatedAt) || empTs;
                r._v95UpdatedAt = rTs;
                finance_records.push({
                    emp_id: eid, record_kind: "loan_plan", record_id: rid,
                    entry_type: "قسط سلفة", amount: Number(r.remainingAmount ?? r.totalAmount) || 0,
                    updated_at: rTs, record_data: r
                });
            });

            (emp.leaveLogs || []).forEach(r => {
                const rid = ensureStableRecordIdV95("lv", eid, r, [r.time, r.mode, r.amount, r.equivDays, r.reason, r.by]);
                curLv.add(rid);
                const rTs = Number(r._v95UpdatedAt) || empTs;
                r._v95UpdatedAt = rTs;
                leave_records.push({
                    emp_id: eid, record_id: rid, leave_mode: r.mode || "",
                    equiv_days: Number(r.equivDays) || 0, updated_at: rTs, record_data: r
                });
            });

            (emp.custodyItems || []).forEach(r => {
                const rid = ensureStableRecordIdV95("cs", eid, r, [r.itemName, r.serialNo, r.handoverDate, r.qty]);
                curCus.add(rid);
                const rTs = Number(r._v95UpdatedAt) || empTs;
                r._v95UpdatedAt = rTs;
                custody_records.push({
                    emp_id: eid, record_id: rid, item_name: r.itemName || "",
                    status: r.status || "مستلم", qty: Number(r.qty) || 1,
                    estimated_value: Number(r.estimatedValue) || 0,
                    updated_at: rTs, record_data: r
                });
            });

            // رصد الحذوفات الصريحة فقط مقارنة بآخر لقطة متزامنة على هذا الجهاز
            const ps = prevSnap[eid];
            if (ps) {
                ps.finance.forEach(id => { if (!curFin.has(id)) deleted_child_ids.finance.push({ emp_id: eid, record_kind: "finance_log", record_id: id, deleted_at: now }); });
                ps.loan.forEach(id => { if (!curLoan.has(id)) deleted_child_ids.finance.push({ emp_id: eid, record_kind: "loan_plan", record_id: id, deleted_at: now }); });
                ps.leave.forEach(id => { if (!curLv.has(id)) deleted_child_ids.leaves.push({ emp_id: eid, record_id: id, deleted_at: now }); });
                ps.custody.forEach(id => { if (!curCus.has(id)) deleted_child_ids.custody.push({ emp_id: eid, record_id: id, deleted_at: now }); });
            }
        });

        return {
            p_state_id: SUPABASE_STATE_ID,
            p_company_id: cid,
            p_employees: employees,
            p_deleted_emp_ids: comp.deletedEmpIds || {},
            p_finance_records: finance_records,
            p_leave_records: leave_records,
            p_custody_records: custody_records,
            p_deleted_child_ids: deleted_child_ids
        };
    }

    function mergeChildArrayV95(localArr, remoteRows, prefix, empId, keyFn) {
        const localMap = new Map();
        (Array.isArray(localArr) ? localArr : []).forEach(r => {
            const rid = ensureStableRecordIdV95(prefix, empId, r, keyFn(r));
            localMap.set(rid, r);
        });
        const remoteMap = new Map();
        (Array.isArray(remoteRows) ? remoteRows : []).forEach(rr => {
            remoteMap.set(String(rr.record_id), rr);
        });
        const allIds = new Set([...remoteMap.keys(), ...localMap.keys()]);
        const merged = [];
        allIds.forEach(id => {
            const l = localMap.get(id);
            const r = remoteMap.get(id);
            if (r && r.is_deleted) {
                const lTs = Number(l?._v95UpdatedAt) || 0;
                const dTs = Number(r.deleted_at) || 0;
                if (!l || dTs >= lTs) return;
                merged.push(l);
                return;
            }
            if (l && !r) {
                merged.push(l);
            } else if (!l && r) {
                const obj = { ...(r.record_data || {}), id: r.record_id, _v95Id: r.record_id, _v95UpdatedAt: Number(r.updated_at) || Date.now() };
                merged.push(obj);
            } else if (l && r) {
                const lTs = Number(l._v95UpdatedAt) || 0;
                const rTs = Number(r.updated_at) || 0;
                merged.push(rTs > lTs ? { ...(r.record_data || {}), id: r.record_id, _v95Id: r.record_id, _v95UpdatedAt: rTs } : l);
            }
        });
        return merged;
    }

    function reconcileCompanyFromRowsV95(cid, comp, remotePayload) {
        if (!comp || !remotePayload || !remotePayload.ok || remotePayload.empty) return false;
        let changed = false;

        const delMap = { ...(comp.deletedEmpIds || {}) };
        Object.entries(remotePayload.deleted_emp_ids || {}).forEach(([eid, ts]) => {
            delMap[eid] = Math.max(Number(delMap[eid]) || 0, Number(ts) || 0);
        });
        comp.deletedEmpIds = delMap;

        const finByEmp = {}, loanByEmp = {}, lvByEmp = {}, cusByEmp = {};
        (remotePayload.finance_records || []).forEach(r => {
            const bucket = r.record_kind === "loan_plan" ? loanByEmp : finByEmp;
            if (!bucket[r.emp_id]) bucket[r.emp_id] = [];
            bucket[r.emp_id].push(r);
        });
        (remotePayload.leave_records || []).forEach(r => {
            if (!lvByEmp[r.emp_id]) lvByEmp[r.emp_id] = [];
            lvByEmp[r.emp_id].push(r);
        });
        (remotePayload.custody_records || []).forEach(r => {
            if (!cusByEmp[r.emp_id]) cusByEmp[r.emp_id] = [];
            cusByEmp[r.emp_id].push(r);
        });

        const localEmpMap = new Map();
        (comp.employees || []).forEach(e => { if (e && e.id) localEmpMap.set(String(e.id).trim(), e); });
        const remoteEmpMap = new Map();
        (remotePayload.employees || []).forEach(re => { if (re && re.emp_id) remoteEmpMap.set(String(re.emp_id).trim(), re); });

        const allEmpIds = new Set([...remoteEmpMap.keys(), ...localEmpMap.keys()]);
        const nextEmployees = [];

        allEmpIds.forEach(eid => {
            const lEmp = localEmpMap.get(eid);
            const rWrap = remoteEmpMap.get(eid);
            const delTs = Number(delMap[eid]) || 0;
            const lTs = Number(lEmp?._empUpdatedAt) || 0;
            const rTs = Number(rWrap?.updated_at) || 0;

            if (delTs > 0 && delTs >= Math.max(lTs, rTs)) {
                if (lEmp) changed = true;
                return;
            }

            let baseEmp;
            if (lEmp && !rWrap) {
                baseEmp = lEmp;
            } else if (!lEmp && rWrap) {
                baseEmp = { ...(rWrap.emp_data || {}), id: eid, _empUpdatedAt: rTs };
                changed = true;
            } else {
                baseEmp = rTs > lTs ? { ...(rWrap.emp_data || {}), id: eid, _empUpdatedAt: rTs } : lEmp;
                if (rTs > lTs) changed = true;
            }

            const prevFinLen = (lEmp?.financeLogs || []).length;
            const prevLoanLen = (lEmp?.loanPlans || []).length;
            const prevLvLen = (lEmp?.leaveLogs || []).length;
            const prevCusLen = (lEmp?.custodyItems || []).length;

            baseEmp.financeLogs = mergeChildArrayV95(lEmp?.financeLogs, finByEmp[eid], "fl", eid, r => [r.time, r.type, r.amount, r.note, r.by]);
            baseEmp.loanPlans = mergeChildArrayV95(lEmp?.loanPlans, loanByEmp[eid], "ln", eid, r => [r.createdAt, r.totalAmount, r.months, r.note]);
            baseEmp.leaveLogs = mergeChildArrayV95(lEmp?.leaveLogs, lvByEmp[eid], "lv", eid, r => [r.time, r.mode, r.amount, r.equivDays, r.reason, r.by]);
            baseEmp.custodyItems = mergeChildArrayV95(lEmp?.custodyItems, cusByEmp[eid], "cs", eid, r => [r.itemName, r.serialNo, r.handoverDate, r.qty]);

            if (
                baseEmp.financeLogs.length !== prevFinLen ||
                baseEmp.loanPlans.length !== prevLoanLen ||
                baseEmp.leaveLogs.length !== prevLvLen ||
                baseEmp.custodyItems.length !== prevCusLen
            ) {
                changed = true;
            }
            nextEmployees.push(baseEmp);
        });

        comp.employees = nextEmployees;
        snapshotCompanyRowsV95(cid, comp);
        return changed;
    }

    async function pushRelationalRowsV95() {
        if (IS_VIP_HR_DEMO || !isLoggedIn || sessionRole !== "hr" || stateV95.sqlMissing) return false;
        const comps = appData?.companies || {};
        let anyOk = false;
        for (const [cid, comp] of Object.entries(comps)) {
            if (!comp) continue;
            try {
                const body = extractCompanyRowsPayloadV95(cid, comp);
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_v95_sync_company_rows`, {
                    method: "POST",
                    headers: getSupabaseHeaders(),
                    body: JSON.stringify(body)
                });
                if (res.status === 404) {
                    stateV95.sqlMissing = true;
                    stateV95.relationalActive = false;
                    return false;
                }
                if (res.ok) {
                    const j = await res.json();
                    if (j && j.ok) {
                        anyOk = true;
                        stateV95.relationalActive = true;
                        stateV95.sqlMissing = false;
                        snapshotCompanyRowsV95(cid, comp);
                    }
                }
            } catch (e) {}
        }
        return anyOk;
    }

    async function pullRelationalRowsV95() {
        if (IS_VIP_HR_DEMO || !isLoggedIn || sessionRole !== "hr" || stateV95.sqlMissing) return false;
        const comps = appData?.companies || {};
        let anyChanged = false;
        let needsInitialSeed = false;

        for (const [cid, comp] of Object.entries(comps)) {
            if (!comp) continue;
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_v95_fetch_company_rows`, {
                    method: "POST",
                    headers: getSupabaseHeaders(),
                    body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID, p_company_id: cid }),
                    cache: "no-store"
                });
                if (res.status === 404) {
                    stateV95.sqlMissing = true;
                    stateV95.relationalActive = false;
                    return false;
                }
                if (res.ok) {
                    const j = await res.json();
                    if (j && j.ok) {
                        stateV95.relationalActive = true;
                        stateV95.sqlMissing = false;
                        if (j.empty && (comp.employees || []).length > 0) {
                            needsInitialSeed = true;
                        } else if (!j.empty) {
                            if (reconcileCompanyFromRowsV95(cid, comp, j)) anyChanged = true;
                        }
                    }
                }
            } catch (e) {}
        }

        // ترحيل تلقائي آمن أول مرة فور تفعيل ملف SQL في Supabase
        if (needsInitialSeed) {
            await pushRelationalRowsV95();
        }
        return anyChanged;
    }

    // ==================== 5) ربط المحرك الصفّي مع pushToCloud و pullFromCloud بدون كسر التوافق ====================
    if (!IS_VIP_HR_DEMO) {
        const _v95OrigPush = window.pushToCloud;
        if (typeof _v95OrigPush === "function") {
            window.pushToCloud = async function(silent = true, forceSave = false) {
                stateV95.mode = "syncing";
                renderSyncPillV95();

                // 1) دفع صفّي ذري أولاً للجداول الأربعة المستقلة (إن كانت مفعّلة)
                if (isLoggedIn && sessionRole === "hr" && !stateV95.sqlMissing) {
                    await pushRelationalRowsV95();
                    if (!window._basmaBypassSmartMerge) {
                        await pullRelationalRowsV95();
                    }
                }

                // 2) الحفظ القياسي في basma_state لضمان التوافق التام مع روابط رؤساء الأقسام والإعدادات
                const ok = await _v95OrigPush.apply(this, arguments);
                if (ok) {
                    stateV95.mode = "saved";
                    stateV95.lastSavedAt = Date.now();
                } else {
                    stateV95.mode = navigator.onLine ? "error" : "offline";
                }
                renderSyncPillV95();
                return ok;
            };
        }

        const _v95OrigPull = window.pullFromCloud;
        if (typeof _v95OrigPull === "function") {
            window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
                const res = await _v95OrigPull.apply(this, arguments);
                if (res === true && isLoggedIn && sessionRole === "hr" && window.basmaCloudLoadedOnce && !stateV95.sqlMissing) {
                    const changed = await pullRelationalRowsV95();
                    if (changed && typeof renderAllViews === "function") {
                        renderAllViews();
                    }
                    stateV95.mode = "saved";
                    if (!stateV95.lastSavedAt) stateV95.lastSavedAt = Date.now();
                    renderSyncPillV95();
                }
                return res;
            };
        }
    }

    window.addEventListener("online", () => renderSyncPillV95());
    window.addEventListener("offline", () => { stateV95.mode = "offline"; renderSyncPillV95(); });

    setTimeout(() => {
        injectHeaderQuickBackupBtnV95();
        renderSyncPillV95();
    }, 350);
})();
