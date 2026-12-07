// ==================== حزمة الترقية v95 (النسخة الآمنة): مؤشر المزامنة الحي + النسخ الاحتياطي الفوري (JSON) ====================
// • لا تعدّل أو تعترض دوال pushToCloud / pullFromCloud الأساسية (تعمل بنفس استقرار v94 تماماً)
// • تؤجّل المزامنة الصفّية مؤقتاً لتفادي أي تعارض أو بطء أثناء التحميل
(function initBasmaV95SafeSyncUIAndBackup() {
    try {
        const stateV95 = {
            mode: "idle", // "saved" | "syncing" | "error" | "offline"
            lastSavedAt: 0,
            lastLabel: "حفظ تلقائي",
            lastJsonBackupAt: 0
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

        // ==================== 1) زر النسخة الاحتياطية الفورية + مؤشر الحالة الملوّن في الشريط العلوي ====================
        function injectHeaderQuickBackupBtnV95() {
            const wrap = document.getElementById("hrExcelControls");
            if (!wrap) return;
            const badge = document.getElementById("excelStatusBadge");
            if (!document.getElementById("v95QuickBackupBtn")) {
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
            }
            if (badge && !badge.dataset.v95Bound) {
                badge.dataset.v95Bound = "1";
                badge.style.cursor = "pointer";
                badge.title = "اضغط لفتح مركز حالة المزامنة السحابية والنسخ الاحتياطي";
                badge.onclick = () => window.openV95SyncCenterModal();
            }
        }

        function renderSyncPillV95() {
            try {
                injectHeaderQuickBackupBtnV95();
                const badge = document.getElementById("excelStatusBadge");
                if (!badge) return;

                let dotColor = "#10b981";
                let bgStyle = "rgba(16, 185, 129, 0.14)";
                let borderStyle = "rgba(16, 185, 129, 0.45)";
                let textColor = "#a7f3d0";
                let pulse = "";
                let text = stateV95.lastLabel || "حفظ تلقائي";

                const isPending = (typeof basmaPendingPush !== "undefined" && basmaPendingPush);
                const isPushing = (typeof basmaSbPushing !== "undefined" && basmaSbPushing);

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
                } else if (stateV95.mode === "syncing" || isPending || isPushing) {
                    dotColor = "#f59e0b";
                    bgStyle = "rgba(245, 158, 11, 0.18)";
                    borderStyle = "rgba(245, 158, 11, 0.55)";
                    textColor = "#fde68a";
                    pulse = "animation: pulse 1s infinite;";
                    text = "جاري الرفع للسحابة...";
                } else if (stateV95.mode === "saved") {
                    const t = stateV95.lastSavedAt ? ` • ${formatTimeV95(stateV95.lastSavedAt)}` : "";
                    text = `محفوظ سحابياً${t}`;
                }

                badge.style.background = bgStyle;
                badge.style.borderColor = borderStyle;
                badge.style.color = textColor;
                badge.innerHTML = `<span class="inline-flex items-center gap-1.5"><span style="width:8px;height:8px;border-radius:999px;display:inline-block;background:${dotColor};box-shadow:0 0 8px ${dotColor};${pulse}"></span><span>${text}</span></span>`;
            } catch (e) {}
        }

        // تحديث الشارة تلقائياً عبر مراقبة setSupabaseBadgeStatus دون لمس منطق المزامنة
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
        window.downloadInstantJsonBackupV95 = function() {
            try {
                const payload = (typeof buildBasmaStatePayload === "function") ? buildBasmaStatePayload() : appData;
                const stats = computeBackupStatsV95(payload?.companies);
                const now = new Date();
                const pad = (n) => String(n).padStart(2, "0");
                const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
                const envelope = {
                    format: "basma-hr-backup-v95",
                    appVersion: "v95-safe",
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
                    if (typeof window.pushToCloud === "function") {
                        await window.pushToCloud(false, true);
                    }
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
                                <h3 class="font-title font-bold text-base text-sky-200">مركز حالة المزامنة والنسخ الاحتياطي</h3>
                                <p class="text-[11px] text-slate-400">مراقبة مباشرة للحفظ السحابي والنسخ الاحتياطي المحلي (الوضع الآمن المستقر)</p>
                            </div>
                        </div>
                        <button type="button" onclick="closeV95SyncCenterModal()" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs">✕</button>
                    </div>
                    <div id="v95SyncCenterBody" class="space-y-3 text-xs"></div>
                    <div class="flex flex-wrap items-center gap-2 mt-5 pt-3 border-t border-white/10">
                        <button type="button" onclick="forceV95SyncNow()" class="btn-lux btn-azure-primary !py-2 !px-3.5 !text-xs"><span>🔄 مزامنة الآن</span></button>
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

        const _v95OrigShouldSkip = window.shouldSkipAutoCloudPullV81;
        window.shouldSkipAutoCloudPullV81 = function() {
            const m = document.getElementById("v95SyncCenterModal");
            if (m && !m.classList.contains("hidden")) return true;
            if (typeof _v95OrigShouldSkip === "function") return _v95OrigShouldSkip.apply(this, arguments);
            return false;
        };

        function renderSyncCenterBodyV95() {
            const body = document.getElementById("v95SyncCenterBody");
            if (!body) return;
            const localStats = computeBackupStatsV95(appData?.companies);
            const onlineHtml = navigator.onLine
                ? `<span class="text-emerald-300 font-bold">🟢 متصل بالإنترنت</span>`
                : `<span class="text-rose-300 font-bold">🔴 غير متصل بالإنترنت</span>`;
            const isPending = (typeof basmaPendingPush !== "undefined" && basmaPendingPush);
            const syncHtml = isPending
                ? `<span class="text-amber-300 font-bold">🟡 يوجد تعديل بانتظار الرفع</span>`
                : `<span class="text-emerald-300 font-bold">🟢 جميع التعديلات محفوظة سحابياً</span>`;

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
                        <span class="text-slate-300 font-semibold">حالة البيانات الحالية</span>
                        <span>${syncHtml}</span>
                    </div>
                    <div class="grid grid-cols-5 gap-1.5 text-center mt-2">
                        <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-cyan-300 font-bold num-mono">${localStats.companies}</div><div class="text-[10px] text-slate-400">منشأة</div></div>
                        <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-emerald-300 font-bold num-mono">${localStats.employees}</div><div class="text-[10px] text-slate-400">موظف</div></div>
                        <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-sky-300 font-bold num-mono">${localStats.finance}</div><div class="text-[10px] text-slate-400">سلف ومالية</div></div>
                        <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-amber-300 font-bold num-mono">${localStats.leaves}</div><div class="text-[10px] text-slate-400">إجازات</div></div>
                        <div class="p-2 rounded-lg bg-slate-950/60"><div class="text-purple-300 font-bold num-mono">${localStats.custody}</div><div class="text-[10px] text-slate-400">عُهد</div></div>
                    </div>
                </div>
                <div class="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <span class="text-slate-300">آخر نسخة JSON محمّلة على جهازك:</span>
                    <span class="text-sky-200 font-bold num-mono">${stateV95.lastJsonBackupAt ? formatTimeV95(stateV95.lastJsonBackupAt) : "لم تُحمّل في هذه الجلسة"}</span>
                </div>
            `;
        }

        window.openV95SyncCenterModal = function() {
            ensureSyncCenterModalV95();
            const el = document.getElementById("v95SyncCenterModal");
            el.classList.remove("hidden");
            el.classList.add("flex");
            renderSyncCenterBodyV95();
        };

        window.forceV95SyncNow = async function() {
            stateV95.mode = "syncing";
            renderSyncPillV95();
            try {
                if (typeof basmaPendingPush !== "undefined" && basmaPendingPush) {
                    if (typeof window.pushToCloud === "function") await window.pushToCloud(false, true);
                } else {
                    if (typeof window.pullFromCloud === "function") await window.pullFromCloud(true, false);
                }
            } catch (e) {}
            renderSyncPillV95();
            renderSyncCenterBodyV95();
        };

        window.addEventListener("online", () => renderSyncPillV95());
        window.addEventListener("offline", () => { stateV95.mode = "offline"; renderSyncPillV95(); });

        setTimeout(() => {
            injectHeaderQuickBackupBtnV95();
            renderSyncPillV95();
        }, 350);
    } catch (err) {
        console.error("[Basma v95-safe init warning]", err);
    }
})();
