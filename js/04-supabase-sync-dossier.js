// ==================== 04. الربط السحابي Supabase، الدمج الذكي، Storage، نموذج الإضبارة، الوضع النظيف، مزامنة Excel، والديمو ====================
// ==================== 50. حزمة الترقية v40: الربط السحابي الكامل مع قاعدة بيانات Supabase PostgreSQL + النسخ الاحتياطي التلقائي والاستعادة ====================
    const SUPABASE_URL = "https://xzddmkthttuyumdwggjg.supabase.co";
    const SUPABASE_KEY = "sb_publishable_6xn9h42Dirm_2GhY6PhXVA_ksQ2i45U";
    const SUPABASE_STATE_ID = BASMA_CLIENT_SLUG || "main";
    let basmaLastAutoBackupTs = 0;
    let basmaSbPushing = false;

function getSupabaseHeaders(extra = {}) {
        const h = {
            "apikey": SUPABASE_KEY,
            "Content-Type": "application/json",
            ...extra
        };
        // المفاتيح الجديدة sb_publishable_ ليست JWT؛ إرسالها في Authorization يسبب خطأ 401 في PostgREST
        if (SUPABASE_KEY && !SUPABASE_KEY.startsWith("sb_publishable_")) {
            h["Authorization"] = "Bearer " + SUPABASE_KEY;
        }
        return h;
    }

    function countAllEmployeesInObj(companiesObj) {
        if (!companiesObj || typeof companiesObj !== "object") return 0;
        return Object.values(companiesObj).reduce((sum, c) => sum + ((c && Array.isArray(c.employees)) ? c.employees.length : 0), 0);
    }

    function buildBasmaStatePayload() {
        return {
            updatedAt: Number(appData.updatedAt) || Date.now(),
            isDefaultSeed: false,
            theme: appData.theme,
                        fieldLabels: appData.fieldLabels,
            platformConfig: appData.platformConfig,
            customEmployeeFieldDefs: appData.customEmployeeFieldDefs,
            companies: appData.companies,
            activeCompanyId: appData.activeCompanyId
        };
    }

    function setSupabaseBadgeStatus(ok, labelText) {
        const badge = document.getElementById("excelStatusBadge");
        if (badge) {
            badge.innerHTML = `<span class="basma-live-dot" style="background:${ok ? '#10b981' : '#f59e0b'};box-shadow:0 0 8px ${ok ? '#10b981' : '#f59e0b'};"></span><span>${labelText}</span>`;
        }
    }

    // حفظ نسخة احتياطية في جدول basma_backups
    window.saveSupabaseBackupSnapshot = async function(manual = false) {
        const totalEmps = countAllEmployeesInObj(appData.companies);
        if (totalEmps === 0 && !manual) return false;
        try {
            const payload = buildBasmaStatePayload();
            const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_backups`, {
                method: "POST",
                headers: getSupabaseHeaders({ "Prefer": "return=minimal" }),
                body: JSON.stringify({
                    client_id: SUPABASE_STATE_ID,
                    data: payload
                })
            });
            if (res.ok) {
                basmaLastAutoBackupTs = Date.now();
                if (manual) showToast(`💾 تم حفظ نسخة احتياطية سحابية في Supabase (${totalEmps} موظف)`);
                return true;
            }
            const errTxt = await res.text().catch(() => "");
            if (manual) showToast(`⚠️ تعذر الحفظ في Supabase (${res.status}): ${errTxt.slice(0, 80)}`);
            return false;
        } catch (e) {
            if (manual) showToast("⚠️ تعذر الاتصال بسيرفر Supabase — تحقق من الإنترنت");
        }
        return false;
    };

    // عرض واستعادة النسخ الاحتياطية من Supabase
    window.openSupabaseBackupsModal = async function() {
        let modal = document.getElementById("sbBackupsModal");
        if (!modal) {
            document.body.insertAdjacentHTML("beforeend", `
                <div id="sbBackupsModal" class="fixed inset-0 z-[9995] bg-slate-950/80 hidden items-center justify-center p-4 backdrop-blur-sm">
                    <div class="lux-card max-w-2xl w-full p-5 text-right space-y-4 max-h-[88vh] overflow-y-auto border-2 border-sky-500">
                        <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                            <div>
                                <h3 class="text-base font-black text-sky-600">🕰️ النسخ الاحتياطية السحابية (Supabase)</h3>
                                <p class="text-xs font-bold opacity-75">يمكنك استعادة أي نسخة سابقة بضغطة زر دون فقدان أي بيانات</p>
                            </div>
                            <button type="button" onclick="document.getElementById('sbBackupsModal').classList.add('hidden'); document.getElementById('sbBackupsModal').classList.remove('flex');" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                        </div>
                        <div id="sbBackupsList" class="space-y-2.5 text-xs">جاري تحميل النسخ الاحتياطية...</div>
                    </div>
                </div>
            `);
            modal = document.getElementById("sbBackupsModal");
        }
        modal.classList.remove("hidden");
        modal.classList.add("flex");
        const box = document.getElementById("sbBackupsList");
        box.innerHTML = `<p class="text-center py-6 font-bold">⏳ جاري جلب النسخ الاحتياطية من Supabase...</p>`;
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_backups?client_id=eq.${encodeURIComponent(SUPABASE_STATE_ID)}&select=backup_id,created_at,data&order=backup_id.desc&limit=15`, {
                method: "GET",
                headers: getSupabaseHeaders(),
                cache: "no-store"
            });
            if (!res.ok) throw new Error("HTTP " + res.status);
            const rows = await res.json();
            if (!Array.isArray(rows) || !rows.length) {
                box.innerHTML = `<p class="text-center py-6 font-bold opacity-70">لا توجد نسخ احتياطية محفوظة بعد. اضغط «حفظ نسخة احتياطية الآن» لإنشاء أول نسخة.</p>`;
                return;
            }
            window._sbLoadedBackups = rows;
            box.innerHTML = rows.map((r, idx) => {
                const empCnt = countAllEmployeesInObj(r.data?.companies);
                const dtStr = r.created_at ? new Date(r.created_at).toLocaleString("ar-SY") : "—";
                return `
                    <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div>
                            <div class="font-black text-sky-700">نسخة #${r.backup_id} — <span class="num-mono">${empCnt} موظف</span></div>
                            <div class="text-[11px] opacity-75 num-mono">${dtStr}</div>
                        </div>
                        <button type="button" onclick="restoreSupabaseBackupByIdx(${idx})" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-xs"><span>♻️ استعادة هذه النسخة</span></button>
                    </div>
                `;
            }).join("");
        } catch (err) {
            box.innerHTML = `<p class="text-center py-6 font-bold text-rose-600">❌ تعذر الاتصال بجدول النسخ الاحتياطية في Supabase</p>`;
        }
    };

    window.restoreSupabaseBackupByIdx = async function(idx) {
        const rec = (window._sbLoadedBackups || [])[idx];
        if (!rec || !rec.data || !rec.data.companies) return;
        const empCnt = countAllEmployeesInObj(rec.data.companies);
        if (!confirm(`هل أنت متأكد من استعادة النسخة الاحتياطية #${rec.backup_id} (${empCnt} موظف) واعتمادها كبيانات حالية؟`)) return;
        appData.companies = rec.data.companies;
        if (rec.data.adminPass) appData.adminPass = rec.data.adminPass;
        if (rec.data.fieldLabels) appData.fieldLabels = rec.data.fieldLabels;
        if (rec.data.platformConfig) appData.platformConfig = rec.data.platformConfig;
        if (rec.data.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = rec.data.customEmployeeFieldDefs;
        appData.isDefaultSeed = false;
        appData.updatedAt = Date.now();
        window.basmaCloudLoadedOnce = true;
        ensureDataIntegrity();
        document.getElementById("sbBackupsModal")?.classList.add("hidden");
        document.getElementById("sbBackupsModal")?.classList.remove("flex");
        await window.pushToCloud(false, true);
        renderAllViews();
        showToast(`✅ تمت استعادة النسخة #${rec.backup_id} بنجاح`);
    };

    // ترحيل البيانات من sync.php القديم إلى Supabase بضغطة زر
/* [v90 cleaned: migrateLegacySyncPhpToSupabase] */

    // دالة الحفظ الرئيسية إلى Supabase PostgreSQL
/* [v90 dedup: pushToCloud] */

    // دالة السحب الرئيسية من Supabase PostgreSQL
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        if (!forceApply && !showFeedback && document.getElementById("zkImportPreviewModal")) return false;
        if (basmaSbPushing && !forceApply) return false;

        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_state?id=eq.${encodeURIComponent(SUPABASE_STATE_ID)}&select=data,updated_at`, {
                method: "GET",
                headers: getSupabaseHeaders(),
                cache: "no-store"
            });

            if (!res.ok) {
                setSupabaseBadgeStatus(false, "⚠️ خطأ اتصال Supabase");
                if (showFeedback) showToast("⚠️ تعذر جلب البيانات من Supabase");
                return false;
            }

            const rows = await res.json();
            if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.data?.companies) {
                // Supabase فارغ لأول مرة — جاهز للعمل مباشرة
                const migrated = false;
                window.basmaCloudLoadedOnce = true;
                setSupabaseBadgeStatus(true, "☁️ Supabase متصل");
                if (showFeedback) {
                    showToast(migrated ? "🚀 تم ترحيل بياناتك تلقائياً إلى Supabase بنجاح" : "☁️ متصل بـ Supabase (قاعدة جديدة جاهزة)");
                }
                return true;
            }

            const remote = rows[0].data;
            const remoteTime = Number(rows[0].updated_at || remote.updatedAt) || 0;
            const localTime = Number(appData.updatedAt) || 0;

            if (!window.basmaCloudLoadedOnce || remoteTime > localTime || forceApply || showFeedback) {
                const prevUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                appData.companies = remote.companies;
                /* v90: never hydrate plaintext adminPass from remote */
                if (remote.fieldLabels) appData.fieldLabels = remote.fieldLabels;
                if (remote.platformConfig) appData.platformConfig = remote.platformConfig;
                if (remote.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = remote.customEmployeeFieldDefs;
                if (remote.activeCompanyId && appData.companies[remote.activeCompanyId]) {
                    appData.activeCompanyId = remote.activeCompanyId;
                }
                appData.isDefaultSeed = false;
                appData.updatedAt = remoteTime || Date.now();
                window.basmaCloudLoadedOnce = true;
                ensureDataIntegrity();

                const newUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                if (isLoggedIn) {
                    const activeEl = document.activeElement;
                    const isTyping = activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT");
                    if (!isTyping || forceApply || showFeedback) renderAllViews();
                    else renderAlertsUI();

                    if (sessionRole === "hr" && newUnread > prevUnread) {
                        playAlertAlarmSound();
                        const latest = curComp().hrAlerts[0];
                        if (latest) showToast(`🔔 تنبيه جديد: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                    }
                }
            }

            setSupabaseBadgeStatus(true, "☁️ Supabase متصل");
            if (showFeedback) showToast("☁️ تمت المزامنة الفورية مع Supabase بنجاح");
            return true;
        } catch (err) {
            setSupabaseBadgeStatus(false, "⚠️ تعذر الاتصال بـ Supabase");
            if (showFeedback) showToast("⚠️ تحقق من اتصال الإنترنت للاتصال بـ Supabase");
            return false;
        }
    };

    // ترقية نافذة السحابة (#cloudModal) لإضافة أزرار النسخ الاحتياطي والاستعادة والترحيل
    const _v39OpenCloudModal = window.openCloudModal;
    window.openCloudModal = function() {
        if (typeof _v39OpenCloudModal === "function") _v39OpenCloudModal();
        const modal = document.getElementById("cloudModal");
        if (!modal || modal.querySelector("#sbCloudPanelBox")) return;
        const card = modal.querySelector(".lux-card");
        if (!card) return;
        card.insertAdjacentHTML("beforeend", `
            <div id="sbCloudPanelBox" class="mt-4 pt-4 border-t space-y-2.5 text-xs" style="border-color: var(--border-col);">
                <div class="p-3 rounded-xl border bg-emerald-500/10 border-emerald-500/40 font-extrabold text-emerald-700">
                    ✅ المنصة مربوطة مباشرة بقاعدة بيانات Supabase PostgreSQL (نسخ احتياطي تلقائي وحماية 100%)
                </div>
                <div class="flex flex-wrap gap-2">
                    <button type="button" onclick="saveSupabaseBackupSnapshot(true)" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs"><span>💾 حفظ نسخة احتياطية الآن</span></button>
                    <button type="button" onclick="openSupabaseBackupsModal()" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>🕰️ استعادة نسخة احتياطية</span></button>
                    
                </div>
            </div>
        `);
    };

    // تحديث شارة الحالة إلى Supabase
    const _v39RenderCompSel = window.renderCompanySelector;
    if (typeof _v39RenderCompSel === "function") {
        window.renderCompanySelector = function() {
            const res = _v39RenderCompSel.apply(this, arguments);
            setSupabaseBadgeStatus(true, "☁️ Supabase متصل");
            return res;
        };
    }

    // سحب أولي فوري من Supabase عند فتح الصفحة
    /* [v90: initial pull runs strictly after Auth in 06/09] */


    // ==================== 51. حزمة الترقية v42: محرك الدمج التلقائي الذكي (Smart Merge) لمنع التضارب بين الأقسام ====================
    window._basmaEmpHashes = {};
    window._basmaBypassSmartMerge = false;
    let basmaSmartMergeQueue = false;

    function computeSimpleHash(obj) {
        try {
            const copy = { ...obj };
            delete copy._empUpdatedAt;
            const str = JSON.stringify(copy);
            let h = 5381;
            for (let i = 0; i < str.length; i++) {
                h = ((h << 5) + h) ^ str.charCodeAt(i);
            }
            return (h >>> 0).toString(36) + "_" + str.length;
        } catch (e) {
            return String(Date.now());
        }
    }

    function snapshotCurrentEmployeeHashes() {
        const map = {};
        Object.entries(appData.companies || {}).forEach(([cid, comp]) => {
            (comp.employees || []).forEach(emp => {
                if (!emp || !emp.id) return;
                map[cid + "::" + String(emp.id).trim()] = computeSimpleHash(emp);
            });
        });
        window._basmaEmpHashes = map;
    }

    function stampLocallyChangedEmployees() {
        const now = Date.now();
        Object.entries(appData.companies || {}).forEach(([cid, comp]) => {
            if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
            (comp.employees || []).forEach(emp => {
                if (!emp || !emp.id) return;
                const key = cid + "::" + String(emp.id).trim();
                const curHash = computeSimpleHash(emp);
                const prevHash = window._basmaEmpHashes[key];
                if (!prevHash || prevHash !== curHash) {
                    emp._empUpdatedAt = now;
                    // إذا أعيدت إضافة موظف كان محذوفاً سابقاً، نزيله من قائمة المحذوفات
                    if (comp.deletedEmpIds[String(emp.id).trim()]) {
                        delete comp.deletedEmpIds[String(emp.id).trim()];
                    }
                } else if (!emp._empUpdatedAt) {
                    emp._empUpdatedAt = Number(appData.updatedAt) || now - 1000;
                }
            });
        });
    }

    function mergeDeletedTombstones(localDel, remoteDel) {
        const merged = {};
        const cutoff = Date.now() - (30 * 24 * 60 * 60 * 1000); // الاحتفاظ بسجل الحذف لمدة 30 يوماً
        const allKeys = new Set([...Object.keys(localDel || {}), ...Object.keys(remoteDel || {})]);
        allKeys.forEach(k => {
            const ts = Math.max(Number((localDel || {})[k]) || 0, Number((remoteDel || {})[k]) || 0);
            if (ts > cutoff) merged[k] = ts;
        });
        return merged;
    }

    function mergeAlertsArrays(localAlerts, remoteAlerts) {
        const byId = new Map();
        const combined = [...(Array.isArray(remoteAlerts) ? remoteAlerts : []), ...(Array.isArray(localAlerts) ? localAlerts : [])];
        combined.forEach(a => {
            if (!a) return;
            const key = a.id || `${a.time}_${a.dept}_${a.empId}_${a.action}`;
            const existing = byId.get(key);
            if (!existing) {
                byId.set(key, { ...a });
            } else {
                // إذا تم تحديد التنبيه كمقروء في أي طرف، نبقيه مقروءاً
                byId.set(key, { ...existing, ...a, read: Boolean(existing.read || a.read) });
            }
        });
        return Array.from(byId.values()).slice(0, 120);
    }

    function smartMergeSingleCompany(localComp, remoteComp, cid) {
        if (!remoteComp) return localComp;
        if (!localComp) return remoteComp;

        const mergedDeleted = mergeDeletedTombstones(localComp.deletedEmpIds, remoteComp.deletedEmpIds);
        const localMap = new Map();
        const remoteMap = new Map();

        (localComp.employees || []).forEach(e => { if (e && e.id) localMap.set(String(e.id).trim(), e); });
        (remoteComp.employees || []).forEach(e => { if (e && e.id) remoteMap.set(String(e.id).trim(), e); });

        const allEmpIds = new Set([...remoteMap.keys(), ...localMap.keys()]);
        const mergedEmployees = [];

        allEmpIds.forEach(empId => {
            const lEmp = localMap.get(empId);
            const rEmp = remoteMap.get(empId);
            const delTs = Number(mergedDeleted[empId]) || 0;

            const lTs = Number(lEmp?._empUpdatedAt) || 0;
            const rTs = Number(rEmp?._empUpdatedAt) || 0;

            // إذا كان الموظف محذوفاً بتاريخ أحدث من آخر تعديل له في الطرفين، لا يُعاد
            if (delTs > 0 && delTs >= Math.max(lTs, rTs)) {
                return;
            }

            if (lEmp && !rEmp) {
                mergedEmployees.push(lEmp);
            } else if (!lEmp && rEmp) {
                mergedEmployees.push(rEmp);
            } else if (lEmp && rEmp) {
                const protKey = cid + "::" + empId;
                const protInfo = window._v85ProtectedFinanceEmps && window._v85ProtectedFinanceEmps[protKey];
                if (protInfo && Date.now() <= protInfo.until) {
                    lEmp._empUpdatedAt = Math.max(Number(lEmp._empUpdatedAt) || 0, rTs + 1000, Date.now());
                    mergedEmployees.push(lEmp);
                } else if (lTs > rTs) {
                    mergedEmployees.push(lEmp);
                } else if (rTs > lTs) {
                    mergedEmployees.push(rEmp);
                } else {
                    // تساوي الطابع الزمني: نتحقق إن تغير محلياً عن اللقطة الأخيرة
                    const key = cid + "::" + empId;
                    const changedLocally = window._basmaEmpHashes[key] && (computeSimpleHash(lEmp) !== window._basmaEmpHashes[key]);
                    mergedEmployees.push(changedLocally ? lEmp : rEmp);
                }
            }
        });

        // دمج الأقسام والصلاحيات وكلمات السر
        const mergedDepts = { ...(remoteComp.departments || {}), ...(localComp.departments || {}) };
        Object.keys(mergedDepts).forEach(d => {
            const rSubs = Array.isArray(remoteComp.departments?.[d]) ? remoteComp.departments[d] : [];
            const lSubs = Array.isArray(localComp.departments?.[d]) ? localComp.departments[d] : [];
            mergedDepts[d] = Array.from(new Set([...rSubs, ...lSubs]));
        });

        const mergedAlerts = mergeAlertsArrays(localComp.hrAlerts, remoteComp.hrAlerts);

        return {
            ...remoteComp,
            ...localComp,
            departments: mergedDepts,
            deptPasswords: { ...(remoteComp.deptPasswords || {}), ...(localComp.deptPasswords || {}) },
            deptPermissions: { ...(remoteComp.deptPermissions || {}), ...(localComp.deptPermissions || {}) },
            deletedEmpIds: mergedDeleted,
            deletedEmpArchive: { ...(remoteComp.deletedEmpArchive || {}), ...(localComp.deletedEmpArchive || {}) },
            hrAlerts: mergedAlerts,
            employees: mergedEmployees
        };
    }

    function smartMergeAllCompanies(localCompanies, remoteCompanies) {
        if (!remoteCompanies || typeof remoteCompanies !== "object") return localCompanies;
        if (!localCompanies || typeof localCompanies !== "object") return remoteCompanies;
        const deletedMap = (appData && appData.deletedCompanyIds && typeof appData.deletedCompanyIds === "object")
            ? appData.deletedCompanyIds
            : {};
        const result = {};
        const allCompIds = new Set([...Object.keys(remoteCompanies), ...Object.keys(localCompanies)]);
        allCompIds.forEach(cid => {
            if (deletedMap[cid]) return;
            result[cid] = smartMergeSingleCompany(localCompanies[cid], remoteCompanies[cid], cid);
        });
        return result;
    }

    // تسجيل الحذف الصريح في deletedEmpIds قبل الرفع لـ Supabase حتى لا يعيد الدمج الذكي الموظف المحذوف
    const _v41DeleteEmp = window.deleteEmployeeById;
    if (typeof _v41DeleteEmp === "function") {
        window.deleteEmployeeById = async function(empId) {
            const cleanId = String(empId || "").trim();
            const comp = curComp();
            const targetEmpObj = (comp?.employees || []).find(e => String(e.id || "").trim() === cleanId);
            const existed = Boolean(targetEmpObj);
            const hadPrevDel = Boolean(comp?.deletedEmpIds && comp.deletedEmpIds[cleanId]);
            const prevDelTs = hadPrevDel ? comp.deletedEmpIds[cleanId] : null;
            const prevArch = comp?.deletedEmpArchive?.[cleanId] || null;
            if (existed && comp) {
                if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
                if (!comp.deletedEmpArchive || typeof comp.deletedEmpArchive !== "object") comp.deletedEmpArchive = {};
                comp.deletedEmpIds[cleanId] = Date.now() + 5000;
                try { comp.deletedEmpArchive[cleanId] = JSON.parse(JSON.stringify(targetEmpObj)); } catch (e) {}
            }
            const res = await _v41DeleteEmp.apply(this, arguments);
            const stillExists = (comp?.employees || []).some(e => String(e.id || "").trim() === cleanId);
            if (existed && stillExists && comp && comp.deletedEmpIds) {
                // ألغى المستخدم نافذة التأكيد — نعيد الحالة كما كانت
                if (hadPrevDel) comp.deletedEmpIds[cleanId] = prevDelTs;
                else delete comp.deletedEmpIds[cleanId];
                if (comp.deletedEmpArchive) {
                    if (prevArch) comp.deletedEmpArchive[cleanId] = prevArch;
                    else delete comp.deletedEmpArchive[cleanId];
                }
            } else if (existed && !stillExists && comp) {
                if (typeof renderAllViews === "function") renderAllViews();
            }
            return res;
        };
    }

    // تجاوز الدمج عند استعادة نسخة احتياطية أو تصفير المنشأة عمداً
    const _v41RestoreBackup = window.restoreSupabaseBackupByIdx;
    if (typeof _v41RestoreBackup === "function") {
        window.restoreSupabaseBackupByIdx = async function(idx) {
            window._basmaBypassSmartMerge = true;
            try { return await _v41RestoreBackup.apply(this, arguments); }
            finally { window._basmaBypassSmartMerge = false; }
        };
    }

    const _v41FactoryReset = window.executeFactoryReset;
    if (typeof _v41FactoryReset === "function") {
        window.executeFactoryReset = async function() {
            window._basmaBypassSmartMerge = true;
            try { return await _v41FactoryReset.apply(this, arguments); }
            finally { window._basmaBypassSmartMerge = false; }
        };
    }

    // ترقية pushToCloud لتنفيذ الدمج التلقائي الذكي قبل الرفع إلى Supabase
    window.pushToCloud = async function(silent = true, forceSave = false) {
        if (!isLoggedIn && !forceSave) return false;
        if (appData.isDefaultSeed && !forceSave) return false;
        if (basmaSbPushing) {
            basmaSmartMergeQueue = true;
            return false;
        }

        basmaSbPushing = true;
        try {
            stampLocallyChangedEmployees();

            // 1. سحب أحدث نسخة من Supabase ودمجها ذكياً قبل الكتابة (ما لم يكن استعادة نسخة احتياطية)
            if (!window._basmaBypassSmartMerge) {
                try {
                    const preRes = await fetch(`${SUPABASE_URL}/rest/v1/basma_state?id=eq.${encodeURIComponent(SUPABASE_STATE_ID)}&select=data,updated_at`, {
                        method: "GET",
                        headers: getSupabaseHeaders(),
                        cache: "no-store"
                    });
                    if (preRes.ok) {
                        const preRows = await preRes.json();
                        if (Array.isArray(preRows) && preRows.length > 0 && preRows[0]?.data?.companies) {
                            const remoteData = preRows[0].data;
                            appData.companies = smartMergeAllCompanies(appData.companies, remoteData.companies);
                            ensureDataIntegrity();
                        }
                    }
                } catch (preErr) {}
            }

            // 2. تجهيز الحزمة المدمجة ورفعها إلى Supabase
            const payload = buildBasmaStatePayload();
            const nowTs = Date.now();
            payload.updatedAt = nowTs;
            appData.updatedAt = nowTs;
            appData.isDefaultSeed = false;

            const res = await fetch(`${SUPABASE_URL}/rest/v1/basma_state`, {
                method: "POST",
                headers: getSupabaseHeaders({ "Prefer": "resolution=merge-duplicates,return=minimal" }),
                body: JSON.stringify({
                    id: SUPABASE_STATE_ID,
                    data: payload,
                    updated_at: nowTs
                })
            });

            if (!res.ok) {
                setSupabaseBadgeStatus(false, "⚠️ خطأ حفظ Supabase");
                if (!silent) showToast("⚠️ تعذر الحفظ في Supabase (رمز: " + res.status + ")");
                return false;
            }

            snapshotCurrentEmployeeHashes();
            setSupabaseBadgeStatus(true, "☁️ Supabase متصل (دمج ذكي)");
            if (Date.now() - basmaLastAutoBackupTs > 15 * 60 * 1000) {
                window.saveSupabaseBackupSnapshot(false);
            }
            if (!silent) showToast("☁️ تم الحفظ والدمج الذكي في Supabase بنجاح");
            return true;
        } catch (err) {
            setSupabaseBadgeStatus(false, "⚠️ انقطاع الاتصال بالسحابة");
            if (!silent) showToast("⚠️ تعذر الاتصال بسيرفر Supabase");
            return false;
        } finally {
            basmaSbPushing = false;
            if (basmaSmartMergeQueue) {
                basmaSmartMergeQueue = false;
                setTimeout(() => window.pushToCloud(true, false), 300);
            }
        }
    };

    // تحديث لقطة البصمات بعد كل سحب من Supabase
    const _v41PullFromCloud = window.pullFromCloud;
    window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
        const ok = await _v41PullFromCloud.apply(this, arguments);
        if (ok) {
            snapshotCurrentEmployeeHashes();
            setSupabaseBadgeStatus(true, "☁️ Supabase متصل (دمج ذكي)");
        }
        return ok;
    };

    // مزامنة خلفية خفيفة كل 20 ثانية لتحديث الشاشات تلقائياً بين الأقسام والإدارة
    if (!window._basmaSmartSyncTimer) {
        window._basmaSmartSyncTimer = setInterval(() => {
            if (!isLoggedIn || basmaSbPushing) return;
            if (typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()) return;
            const activeEl = document.activeElement;
            const isTyping = activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT");
            if (!isTyping) {
                window.pullFromCloud(false, false);
            }
        }, 20000);
    }


    // ==================== 52. حزمة الترقية v43: نقل صور الهويات وإخراج القيد والصور الشخصية إلى Supabase Storage ====================
    const SUPABASE_STORAGE_BUCKET = "emp-docs";

    function sanitizeStorageSegment(str) {
        const clean = String(str || "item").trim().replace(/[^a-zA-Z0-9_\-]/g, "_");
        return clean || "item";
    }

    function dataUrlToBlobInfo(dataUrl) {
        const parts = String(dataUrl || "").split(",");
        if (parts.length < 2) return null;
        const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
        const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
        const ext = mime.includes("png") ? "png" : (mime.includes("webp") ? "webp" : "jpg");
        const binStr = atob(parts[1]);
        const len = binStr.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
        return { blob: new Blob([bytes], { type: mime }), mime, ext };
    }

    window.uploadImageToSupabaseStorage = async function(compId, empId, type, dataUrl) {
        if (!dataUrl || typeof dataUrl !== "string") return "";
        if (!dataUrl.startsWith("data:image")) return dataUrl; // رابط جاهز مسبقاً
        try {
            const info = dataUrlToBlobInfo(dataUrl);
            if (!info) return dataUrl;

            const safeSlug = sanitizeStorageSegment(SUPABASE_STATE_ID);
            const safeComp = sanitizeStorageSegment(compId || curComp()?.id || "orontes");
            const safeEmp = sanitizeStorageSegment(empId || "emp");
            const safeType = sanitizeStorageSegment(type || "img");
            const objectPath = `${safeSlug}/${safeComp}/${safeEmp}/${safeType}.${info.ext}`;

            const headers = {
                "apikey": SUPABASE_KEY,
                "Content-Type": info.mime,
                "x-upsert": "true"
            };
            if (SUPABASE_KEY && !SUPABASE_KEY.startsWith("sb_publishable_")) {
                headers["Authorization"] = "Bearer " + SUPABASE_KEY;
            }

            const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_STORAGE_BUCKET}/${objectPath}`, {
                method: "POST",
                headers,
                body: info.blob
            });

            if (res.ok) {
                return `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/${objectPath}?v=${Date.now()}`;
            } else {
                const errTxt = await res.text().catch(() => "");
                console.warn("Supabase Storage upload failed:", res.status, errTxt);
                return dataUrl;
            }
        } catch (err) {
            console.warn("Supabase Storage upload error:", err);
            return dataUrl;
        }
    };

    // توجيه دالة الرفع القديمة (InfinityFree) تلقائياً إلى Supabase Storage
    uploadImageToInfinityFreeServer = async function(empId, type, dataUrl) {
        return await window.uploadImageToSupabaseStorage(curComp()?.id, empId, type, dataUrl);
    };

    // رفع الصور الأربع (الشخصية + الهوية وجه/قفا + إخراج القيد) تلقائياً إلى Supabase Storage عند حفظ الموظف
    const _v42SaveNewEmployee = window.saveNewEmployee;
    window.saveNewEmployee = async function() {
        const empId = document.getElementById("f_id")?.value.trim();
        const cid = curComp()?.id || "orontes";
        if (empId) {
            let uploadingAny = false;
            if ((tempPersonalData && tempPersonalData.startsWith("data:image")) ||
                (tempIdFrontData && tempIdFrontData.startsWith("data:image")) ||
                (tempIdBackData && tempIdBackData.startsWith("data:image")) ||
                (typeof tempCivilRegData !== "undefined" && tempCivilRegData && tempCivilRegData.startsWith("data:image"))) {
                uploadingAny = true;
                showToast("☁️ جاري رفع صور الموظف إلى Supabase Storage...");
            }
            if (tempPersonalData && tempPersonalData.startsWith("data:image")) {
                tempPersonalData = await window.uploadImageToSupabaseStorage(cid, empId, "personal", tempPersonalData);
            }
            if (tempIdFrontData && tempIdFrontData.startsWith("data:image")) {
                tempIdFrontData = await window.uploadImageToSupabaseStorage(cid, empId, "front", tempIdFrontData);
            }
            if (tempIdBackData && tempIdBackData.startsWith("data:image")) {
                tempIdBackData = await window.uploadImageToSupabaseStorage(cid, empId, "back", tempIdBackData);
            }
            if (typeof tempCivilRegData !== "undefined" && tempCivilRegData && tempCivilRegData.startsWith("data:image")) {
                tempCivilRegData = await window.uploadImageToSupabaseStorage(cid, empId, "civil", tempCivilRegData);
            }
            if (uploadingAny) {
                updateMediaPreviewUI("personal", tempPersonalData);
                updateMediaPreviewUI("front", tempIdFrontData);
                updateMediaPreviewUI("back", tempIdBackData);
                if (typeof updateCivilRegPreviewUI === "function" && typeof tempCivilRegData !== "undefined") {
                    updateCivilRegPreviewUI(tempCivilRegData);
                }
            }
        }
        return await _v42SaveNewEmployee.apply(this, arguments);
    };

    // رفع الصورة تلقائياً إلى Supabase Storage بعد التدوير من نافذة عرض الهوية
    const _v42RotateSavedEmpPhoto = window.rotateSavedEmpPhoto;
    if (typeof _v42RotateSavedEmpPhoto === "function") {
        window.rotateSavedEmpPhoto = async function(empId, type) {
            const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
            if (!emp) return;
            const cur = await resolveEmpMedia(emp, type);
            if (!cur) return;
            const rotated = await rotateImage90(cur);
            const finalUrl = await window.uploadImageToSupabaseStorage(curComp().id, emp.id, type, rotated);
            if (type === "personal") emp.personalImg = finalUrl;
            else if (type === "front") emp.idFrontImg = finalUrl;
            else if (type === "back") emp.idBackImg = finalUrl;
            await saveMediaToDB(curComp().id, emp.id, type, finalUrl);
            await persistData();
            openEmployeeIdCardViewer(emp.id);
            showToast("🔄 تم تدوير الصورة ورفعها إلى Supabase Storage بنجاح");
        };
    }

    // أداة نقل جميع الصور الحالية (Base64 / IndexedDB) إلى Supabase Storage بضغطة زر
    window.migrateAllPhotosToSupabaseStorage = async function(silent = false) {
        const comps = Object.entries(appData.companies || {});
        let uploaded = 0, alreadyCloud = 0, failed = 0;
        if (!silent) showToast("🖼️ جاري فحص ونقل صور الهويات إلى Supabase Storage...");

        const mediaMap = [
            ["personalImg", "personal"],
            ["idFrontImg", "front"],
            ["idBackImg", "back"],
            ["civilRegImg", "civil"]
        ];

        for (const [cid, comp] of comps) {
            for (const emp of (comp.employees || [])) {
                if (!emp || !emp.id) continue;
                for (const [prop, type] of mediaMap) {
                    let val = emp[prop] || "";
                    if (!val || val === "__IDB__") {
                        const idbVal = await getMediaFromDB(cid, emp.id, type);
                        if (idbVal && idbVal.startsWith("data:image")) val = idbVal;
                    }
                    if (!val) continue;
                    if (val.startsWith("http://") || val.startsWith("https://")) {
                        alreadyCloud++;
                        continue;
                    }
                    if (val.startsWith("data:image")) {
                        const newUrl = await window.uploadImageToSupabaseStorage(cid, emp.id, type, val);
                        if (newUrl && newUrl.startsWith("https://")) {
                            emp[prop] = newUrl;
                            emp._empUpdatedAt = Date.now();
                            await saveMediaToDB(cid, emp.id, type, newUrl);
                            uploaded++;
                        } else {
                            failed++;
                        }
                    }
                }
            }
        }

        if (uploaded > 0) {
            await window.pushToCloud(true, true);
            renderAllViews();
        }

        if (!silent) {
            if (failed > 0 && uploaded === 0) {
                alert(`⚠️ تعذر رفع (${failed}) صورة إلى Supabase Storage!\n\nتأكد من إنشاء مجلد (Bucket) باسم: emp-docs في Supabase وجعله Public مع تفعيل صلاحية الرفع.`);
            } else {
                showToast(`✅ اكتمل النقل: تم رفع (${uploaded}) صورة جديدة | (${alreadyCloud}) محفوظة مسبقاً${failed ? ' | فشل: ' + failed : ''}`);
            }
        }
        return { uploaded, alreadyCloud, failed };
    };

    // إضافة زر نقل الصور إلى نافذة ☁️ السحابة
    const _v42OpenCloudModal = window.openCloudModal;
    window.openCloudModal = function() {
        if (typeof _v42OpenCloudModal === "function") _v42OpenCloudModal();
        const box = document.querySelector("#sbCloudPanelBox .flex.flex-wrap");
        if (box && !document.getElementById("btnMigratePhotosSbStorage")) {
            box.insertAdjacentHTML("beforeend", `
                <button type="button" id="btnMigratePhotosSbStorage" onclick="migrateAllPhotosToSupabaseStorage(false)" class="btn-lux btn-emerald-wa !py-1.5 !px-3.5 !text-xs">
                    <span>🖼️ نقل صور الهويات إلى Supabase Storage</span>
                </button>
            `);
        }
    };


    // ==================== 53. حزمة الترقية v46: حقل الخانة + نافذة معاينة وتعديل بيانات الإضبارة والعقد + عقد Arial مطابق 100% للوورد ====================
    function ensureDossierFieldsInForm() {
        const addrEl = document.getElementById("f_address");
        const anchorCol = addrEl ? (addrEl.closest("div.md\\:col-span-8") || addrEl.parentElement) : document.getElementById("f_dob")?.closest("div.md\\:col-span-4");
        if (anchorCol && !document.getElementById("f_khana")) {
            anchorCol.insertAdjacentHTML("afterend", `
                <div class="md:col-span-4" data-field-key="khana">
                    <div class="field-label"><span><span class="kbd-badge">خ</span> <span id="lbl_khana">الخانة (للعقد والإضبارة)</span></span></div>
                    <input type="text" id="f_khana" placeholder="مثال: شرقية 54 / الحاضر 12..." class="kbd-field w-full lux-input text-center font-bold">
                </div>
                <div class="md:col-span-4" data-field-key="motherName">
                    <div class="field-label"><span><span class="kbd-badge">أ</span> <span id="lbl_motherName">اسم الأم (للعقد)</span></span></div>
                    <input type="text" id="f_motherName" placeholder="مثال: عائشة..." class="kbd-field w-full lux-input text-center">
                </div>
                <div class="md:col-span-4" data-field-key="idIssueDate">
                    <div class="field-label"><span><span class="kbd-badge">ت</span> <span id="lbl_idIssueDate">تاريخ منح الهوية (للعقد)</span></span></div>
                    <input type="text" id="f_idIssueDate" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" oninput="autoSlashDate(this)" class="kbd-field w-full lux-input num-mono text-center">
                </div>
            `);
        }

        const formIdPdfBtn = document.querySelector('button[onclick*="exportCurrentFormEmpIdToPdf(false)"]');
        if (formIdPdfBtn && !document.getElementById("btnFormGenerateDossierPdf")) {
            formIdPdfBtn.insertAdjacentHTML("beforebegin", `
                <button type="button" id="btnFormGenerateDossierPdf" onclick="generateCurrentFormWorkDossierPdf()" class="btn-lux btn-basma-dossier !py-2 !px-4">
                    <span>📁 معاينة وتوليد إضبارة عمل (PDF)</span>
                </button>
            `);
        }
    }

    const _v43ReadFormObj = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v43ReadFormObj();
        obj.khana = document.getElementById("f_khana")?.value.trim() || "";
        obj.motherName = document.getElementById("f_motherName")?.value.trim() || "";
        obj.idIssueDate = document.getElementById("f_idIssueDate")?.value.trim() || "";
        return obj;
    };

    const _v43LoadEmpToForm = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await _v43LoadEmpToForm(empId);
        ensureDossierFieldsInForm();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp) {
            if (document.getElementById("f_khana")) document.getElementById("f_khana").value = emp.khana || "";
            if (document.getElementById("f_motherName")) document.getElementById("f_motherName").value = emp.motherName || "";
            if (document.getElementById("f_idIssueDate")) document.getElementById("f_idIssueDate").value = emp.idIssueDate || "";
        }
    };

    const _v43ClearEmpForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        _v43ClearEmpForm();
        ensureDossierFieldsInForm();
        ["f_khana", "f_motherName", "f_idIssueDate"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = "";
        });
    };

    const _v43BuildBioHtml = window.buildBiometricCheckboxHTML;
    if (typeof _v43BuildBioHtml === "function") {
        window.buildBiometricCheckboxHTML = function(emp) {
            let out = _v43BuildBioHtml(emp);
            const btnHtml = `<button type="button" onclick="generateWorkDossierPdf('${emp.id}')" class="px-2 py-0.5 rounded text-[10.5px] font-extrabold btn-basma-dossier" title="معاينة وتعديل البيانات وتوليد إضبارة عمل PDF">📁 إضبارة</button>`;
            const idx = out.lastIndexOf("</div>");
            if (idx !== -1) return out.slice(0, idx) + btnHtml + out.slice(idx);
            return out + btnHtml;
        };
    }

    const _v43OpenIdViewer = window.openEmployeeIdCardViewer;
    if (typeof _v43OpenIdViewer === "function") {
        window.openEmployeeIdCardViewer = async function(empId) {
            await _v43OpenIdViewer(empId);
            const colorBtn = document.getElementById("btnModalExportIdColorPdf");
            if (colorBtn) {
                let dBtn = document.getElementById("btnModalGenerateDossierPdf");
                if (!dBtn) {
                    colorBtn.insertAdjacentHTML("beforebegin", `<button type="button" id="btnModalGenerateDossierPdf" class="btn-lux btn-basma-dossier"><span>📁 معاينة وتوليد إضبارة عمل PDF</span></button>`);
                    dBtn = document.getElementById("btnModalGenerateDossierPdf");
                }
                if (dBtn) dBtn.onclick = () => window.generateWorkDossierPdf(empId);
            }
        };
    }

    function escDossierHtml(v) {
        return String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function toArabicDigits(v) {
        return String(v ?? "").replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
    }

    function parseDatePartsDMY(dateStr) {
        if (!dateStr) return null;
        const clean = String(dateStr).trim();
        let m = clean.match(/^(\d{4})[-/\.](\d{1,2})[-/\.](\d{1,2})$/);
        if (m) return { d: parseInt(m[3], 10), m: parseInt(m[2], 10), y: parseInt(m[1], 10) };
        m = clean.match(/^(\d{1,2})[-/\.](\d{1,2})[-/\.](\d{4})$/);
        if (m) return { d: parseInt(m[1], 10), m: parseInt(m[2], 10), y: parseInt(m[3], 10) };
        return null;
    }

    async function fetchImageAsSafeDataUrl(src) {
        if (!src || typeof src !== "string") return "";
        const clean = src.trim();
        if (!clean || clean === "__IDB__") return "";
        if (clean.startsWith("data:image")) return clean;

        // المحاولة 1: تحميل الصورة مباشرة عبر Image + Canvas (يعمل مع Supabase Storage حتى لو كان Content-Type غير قياسي ويحوّلها لـ JPEG صافية)
        try {
            const im = await loadImgAsync(clean);
            if (im && im.width > 0 && im.height > 0) {
                const c = document.createElement("canvas");
                c.width = im.width;
                c.height = im.height;
                const ctx = c.getContext("2d");
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(0, 0, c.width, c.height);
                ctx.drawImage(im, 0, 0);
                return c.toDataURL("image/jpeg", 0.94);
            }
        } catch (e1) {}

        // المحاولة 2: عبر fetch + FileReader (مع تجاهل صفحات 404 HTML فقط)
        try {
            const resp = await fetch(clean, { mode: "cors", cache: "no-store" });
            if (!resp.ok) return "";
            const ct = (resp.headers.get("content-type") || "").toLowerCase();
            if (ct.includes("text/html") || ct.includes("application/json")) return "";
            const blob = await resp.blob();
            if (!blob || blob.size < 200) return "";
            const dataUrl = await new Promise((resolve) => {
                const fr = new FileReader();
                fr.onloadend = () => resolve(typeof fr.result === "string" ? fr.result : "");
                fr.onerror = () => resolve("");
                fr.readAsDataURL(blob);
            });
            if (!dataUrl) return "";
            if (dataUrl.startsWith("data:image")) return dataUrl;
            // إذا كان application/octet-stream نتحقق منه كصورة ونحوله لـ JPEG
            const im2 = await loadImgAsync(dataUrl.replace(/^data:[^;]+;/, "data:image/jpeg;"));
            if (im2 && im2.width > 0) {
                const c2 = document.createElement("canvas");
                c2.width = im2.width;
                c2.height = im2.height;
                const ctx2 = c2.getContext("2d");
                ctx2.fillStyle = "#ffffff";
                ctx2.fillRect(0, 0, c2.width, c2.height);
                ctx2.drawImage(im2, 0, 0);
                return c2.toDataURL("image/jpeg", 0.94);
            }
        } catch (e2) {}
        return "";
    }

    // ==================== نافذة معاينة وتعديل بيانات إضبارة العمل والعقد قبل التوليد ====================
    window._basmaPendingDossierEmp = null;

/* [v90 cleaned: ensureDossierPreviewModal] */

    window.closeDossierPreviewModal = function() {
        const m = document.getElementById("basmaDossierPreviewModal");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    };

/* [v90 dedup: openDossierPreviewModal] */

/* [v90 dedup: confirmAndGenerateDossierPdf] */

    // الصفحة 1: غلاف إضبارة عمل رسمي (بدون شعار المنصة + بدون أي letter-spacing لمنع تقطع الحروف العربية)
/* [v90 cleaned: buildDossierCoverHtml] */

    // الصفحة 2: عقد العمل الفردي المطابق 100% لملف الوورد (Arial Bold — نفس الهوامش والأحجام والتسطير والمسافات بالحرف)
/* [v90 cleaned: buildExactWordContractHtml] */

    // الصفحة 3: صورة الهوية الشخصية (HD) بدون شعار المنصة
    function buildDossierIdPageHtml(emp, hasFront, hasBack) {
        const compName = (curComp()?.name || "مطعم أورانتس").split("(")[0].trim();
        const issueDate = new Date().toISOString().slice(0, 10);
        return `
            <div dir="rtl" style="width:794px;height:1123px;padding:34px 42px;background:#ffffff;color:#0f172a;font-family:Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;border:1px solid #cbd5e1;letter-spacing:0;">
                <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2.5px solid #1e3a5f;padding-bottom:10px;">
                    <div>
                        <div style="font-size:19px;font-weight:700;color:#0f172a;">منشأة ${escDossierHtml(compName)}</div>
                        <div style="font-size:13.5px;font-weight:700;color:#1e3a5f;margin-top:2px;">مرفق إضبارة العمل — صورة البطاقة الشخصية</div>
                    </div>
                    <div style="text-align:left;font-size:12px;font-weight:700;border:1.5px solid #1e3a5f;padding:6px 12px;border-radius:8px;background:#f8fafc;">
                        <div>الاسم: ${escDossierHtml(emp.name || '—')}</div>
                        <div>الرقم الوطني: ${escDossierHtml(emp.natId || '—')} | ${issueDate}</div>
                    </div>
                </div>
                <div style="text-align:center;">
                    <div style="font-size:13.5px;font-weight:700;margin-bottom:6px;text-align:right;border-right:4px solid #1e3a5f;padding-right:8px;">أولاً: الوجه الأمامي للهوية الشخصية</div>
                    <div id="dossierFrontSlot" style="width:540px;height:330px;margin:0 auto;border:2px solid #1e3a5f;border-radius:10px;background:#ffffff;display:flex;align-items:center;justify-content:center;">
                        ${!hasFront ? '<span style="font-size:13px;font-weight:700;color:#64748b;">(لم تُرفق صورة الوجه الأمامي)</span>' : ''}
                    </div>
                </div>
                <div style="text-align:center;">
                    <div style="font-size:13.5px;font-weight:700;margin-bottom:6px;text-align:right;border-right:4px solid #1e3a5f;padding-right:8px;">ثانياً: الوجه الخلفي (القفا) للهوية الشخصية</div>
                    <div id="dossierBackSlot" style="width:540px;height:330px;margin:0 auto;border:2px solid #1e3a5f;border-radius:10px;background:#ffffff;display:flex;align-items:center;justify-content:center;">
                        ${!hasBack ? '<span style="font-size:13px;font-weight:700;color:#64748b;">(لم تُرفق صورة القفا)</span>' : ''}
                    </div>
                </div>
                <div style="border-top:1.5px solid #1e3a5f;padding-top:8px;display:flex;justify-content:space-between;font-size:12px;font-weight:700;">
                    <span>الاسم: ${escDossierHtml(emp.name || '—')} | الخانة: ${escDossierHtml(emp.khana || '—')}</span>
                    <span>القسم: ${escDossierHtml(emp.mainDept || '—')} — ${escDossierHtml(emp.subDept || '—')}</span>
                </div>
            </div>
        `;
    }

/* [v90 cleaned: generateWorkDossierPdfFromObj] */

    // فتح نافذة المعاينة والتعديل أولاً عند الضغط على زر الإضبارة من الجدول أو عارض الهوية
    window.generateWorkDossierPdf = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) { alert("⚠️ لم يتم العثور على بيانات الموظف!"); return; }
        const personal = await resolveEmpMedia(emp, "personal");
        const front = await resolveEmpMedia(emp, "front");
        const back = await resolveEmpMedia(emp, "back");
        const idbCivil = await getMediaFromDB(curComp().id, emp.id, "civil");
        const civil = (emp.civilRegImg && (emp.civilRegImg.startsWith("http://") || emp.civilRegImg.startsWith("https://") || emp.civilRegImg.startsWith("uploads/")))
            ? emp.civilRegImg
            : ((idbCivil && idbCivil.startsWith("data:image")) ? idbCivil : (emp.civilRegImg || ""));
        window.openDossierPreviewModal({
            ...emp,
            personalImg: personal,
            idFrontImg: front,
            idBackImg: back,
            civilRegImg: civil
        });
    };

    // فتح نافذة المعاينة والتعديل أولاً عند الضغط على زر الإضبارة من استمارة الموظف
    window.generateCurrentFormWorkDossierPdf = async function() {
        const empObj = window.readFormObject();
        if (!empObj.name) {
            alert("⚠️ يرجى اختيار موظف أو كتابة اسمه أولاً قبل توليد إضبارة العمل!");
            return;
        }
        window.openDossierPreviewModal({
            ...empObj,
            personalImg: tempPersonalData || empObj.personalImg || "",
            idFrontImg: tempIdFrontData || empObj.idFrontImg || "",
            idBackImg: tempIdBackData || empObj.idBackImg || "",
            civilRegImg: (typeof tempCivilRegData !== "undefined" ? tempCivilRegData : "") || empObj.civilRegImg || ""
        });
    };

    setTimeout(ensureDossierFieldsInForm, 400);


    // ==================== 54. حزمة الترقية v48: وضع إدخال البيانات السريع النظيف (?mode=entry) + إضافته في لوحة تحكم المالك ====================
    const BASMA_CLEAN_ENTRY_MODE = (new URLSearchParams(window.location.search).get("mode") || "").trim().toLowerCase() === "entry";

    function getCleanEntryModeUrl() {
        const baseUrl = window.location.origin + window.location.pathname;
        const cPrefix = BASMA_CLIENT_SLUG ? `c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&` : "";
        return `${baseUrl}?${cPrefix}mode=entry`;
    }

    window.copyCleanEntryLink = function() {
        const url = getCleanEntryModeUrl();
        if (navigator.clipboard) navigator.clipboard.writeText(url);
        showToast("📋 تم نسخ رابط إدخال البيانات السريع (الوضع النظيف)");
    };

    // إضافة رابط الوضع النظيف لإدخال البيانات داخل لوحة تحكم المالك
    const _v47OpenMasterControl = window.openBasmaMasterControl;
    if (typeof _v47OpenMasterControl === "function") {
        window.openBasmaMasterControl = function() {
            const res = _v47OpenMasterControl.apply(this, arguments);
            const modal = document.getElementById("basmaMasterControlModal");
            if (modal && !document.getElementById("basmaCleanEntryLinkCard")) {
                const card = modal.querySelector(".lux-card");
                const hdr = card?.querySelector(".border-b");
                const entryUrl = getCleanEntryModeUrl();
                const boxHtml = `
                    <div id="basmaCleanEntryLinkCard" class="p-3.5 rounded-xl border-2 border-teal-500/60 bg-teal-50/70 space-y-2 text-xs">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div class="font-black text-sm text-teal-900">⚡ رابط إدخال وتعديل بيانات الموظفين (الوضع النظيف بدون مؤثرات)</div>
                                <div class="text-[11px] font-bold text-slate-600 mt-0.5">رابط خاص سريع وخفيف بدون شعارات متحركة أو أقسام — مخصص لإدخال وتعديل الموظفين ومزامنة صور الهوية مع Supabase مباشرة</div>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <input type="text" readonly value="${entryUrl}" dir="ltr" class="flex-1 lux-input num-mono !text-xs !h-9 bg-white text-left">
                            <button type="button" onclick="copyCleanEntryLink()" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>📋 نسخ الرابط</span></button>
                            <a href="${entryUrl}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-basma-dossier !py-1.5 !px-3.5 !text-xs"><span>🚀 فتح الآن</span></a>
                        </div>
                    </div>
                `;
                if (hdr) hdr.insertAdjacentHTML("afterend", boxHtml);
                else if (card) card.insertAdjacentHTML("afterbegin", boxHtml);
            }
            return res;
        };
    }

    function renderCleanEntryEmpPicker() {
        if (!BASMA_CLEAN_ENTRY_MODE) return;
        const sel = document.getElementById("cleanEntryEmpSelect");
        const cntEl = document.getElementById("cleanEntryCountBadge");
        if (!sel) return;
        const emps = [...(curComp()?.employees || [])].sort((a, b) => {
            const na = parseInt(a.id, 10), nb = parseInt(b.id, 10);
            if (!isNaN(na) && !isNaN(nb)) return na - nb;
            return String(a.id).localeCompare(String(b.id));
        });
        if (cntEl) cntEl.innerText = emps.length;
        const curSelected = document.getElementById("f_id")?.value.trim() || "";
        const q = (document.getElementById("cleanEntryQuickSearch")?.value || "").trim().toLowerCase();
        const filtered = q
            ? emps.filter(e => `${e.id} ${e.name} ${e.mainDept} ${e.phone || ''}`.toLowerCase().includes(q))
            : emps;
        sel.innerHTML = `<option value="">— اختر موظفاً للتعديل (${filtered.length}) —</option>` +
            filtered.map(e => `<option value="${e.id}" ${String(e.id) === curSelected ? 'selected' : ''}>#${e.id} — ${e.name} (${e.mainDept || ''})</option>`).join("");
    }

    function ensureCleanEntryTopBar() {
        if (!BASMA_CLEAN_ENTRY_MODE) return;
        if (document.getElementById("basmaCleanEntryTopBar")) {
            renderCleanEntryEmpPicker();
            return;
        }
        const mainEl = document.querySelector("main");
        if (!mainEl) return;
        mainEl.insertAdjacentHTML("afterbegin", `
            <div id="basmaCleanEntryTopBar" class="lux-card p-3.5 mb-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-title font-black text-sm text-slate-900">⚡ إدخال وتعديل بيانات الموظفين (الوضع النظيف)</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">☁️ Supabase + Storage</span>
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-sky-100 text-sky-900 border border-sky-300">العدد: <b id="cleanEntryCountBadge" class="num-mono">0</b></span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        <button type="button" onclick="clearEmployeeForm(); generateNextEmpId();" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs"><span>➕ موظف جديد</span></button>
                        <button type="button" onclick="pullFromCloud(true, true)" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>🔄 تحديث من السحابة</span></button>
                        <button type="button" onclick="lockSystem()" class="btn-lux btn-crimson-lux !py-1.5 !px-3.5 !text-xs"><span>🔒 خروج</span></button>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-xs">
                    <div class="md:col-span-5">
                        <input type="text" id="cleanEntryQuickSearch" oninput="renderCleanEntryEmpPicker()" placeholder="🔍 بحث سريع بالاسم أو الرقم أو القسم لتعديل موظف..." class="w-full lux-input !h-9">
                    </div>
                    <div class="md:col-span-7">
                        <select id="cleanEntryEmpSelect" onchange="if(this.value) loadEmployeeToForm(this.value);" class="w-full lux-input !h-9 font-bold"></select>
                    </div>
                </div>
            </div>
        `);
        renderCleanEntryEmpPicker();
    }

    if (BASMA_CLEAN_ENTRY_MODE) {
        document.body.classList.add("basma-clean-entry-mode");
        // إيقاف الصوت التفاعلي تلقائياً في الوضع النظيف
        if (appData.platformConfig) appData.platformConfig.soundEnabled = false;
        // تحديث نصوص شاشة الدخول للوضع النظيف
        const pill = document.getElementById("loginRolePill");
        if (pill) pill.innerText = "⚡ بوابة إدخال البيانات السريعة (الوضع النظيف)";
        const sub = document.getElementById("loginSubTitle");
        if (sub) sub.innerText = "إدخال وتعديل بيانات الموظفين ومزامنة صور الهوية مباشرة بدون مؤثرات";

        // توجيه الدخول مباشرةً إلى استمارة الإدخال والتعديل
        const _v47SwitchTab = window.switchTab;
        window.switchTab = function(tabName) {
            return _v47SwitchTab("form");
        };

        const _v47RenderAllViews = window.renderAllViews;
        window.renderAllViews = function() {
            const res = _v47RenderAllViews.apply(this, arguments);
            if (isLoggedIn) {
                ensureCleanEntryTopBar();
                renderCleanEntryEmpPicker();
            }
            return res;
        };

        setTimeout(() => {
            const sp = document.getElementById("basmaSplashIntro");
            if (sp) sp.remove();
        }, 50);
    }


    // ==================== 55. حزمة الترقية v52: مزامنة فورية مضمونة بين رابط الإدخال السريع (?mode=entry) والموقع الأساسي ====================
    // 1. ختم كل موظف يُحفظ من الاستمارة بطابع زمني فوري لضمان فوز التعديل في الدمج الذكي مع Supabase
    const _v51ReadFormObj = window.readFormObject;
    if (typeof _v51ReadFormObj === "function") {
        window.readFormObject = function() {
            const obj = _v51ReadFormObj.apply(this, arguments);
            if (obj && typeof obj === "object") {
                obj._empUpdatedAt = Date.now();
            }
            return obj;
        };
    }

    // 2. بث إشارة فورية لجميع التبويبات المفتوحة فور نجاح الرفع إلى Supabase
    const _v51PushToCloud = window.pushToCloud;
    if (typeof _v51PushToCloud === "function") {
        window.pushToCloud = async function(silent = true, forceSave = false) {
            const ok = await _v51PushToCloud.call(this, silent, forceSave);
            if (ok) {
                window.basmaCloudLoadedOnce = true;
                try {
                    if (syncChannel) {
                        syncChannel.postMessage({ type: "SUPABASE_PUSHED", updatedAt: appData.updatedAt || Date.now() });
                    }
                } catch (e) {}
            }
            return ok;
        };
    }

    // 3. استلام الإشارة في الموقع الأساسي (أو أي تبويب مفتوح) وسحب التعديلات فوراً من Supabase
    if (syncChannel) {
        const _v51OnMsg = syncChannel.onmessage;
        syncChannel.onmessage = (ev) => {
            if (ev.data && ev.data.type === "SUPABASE_PUSHED") {
                if (isLoggedIn && typeof window.pullFromCloud === "function") {
                    window.pullFromCloud(false, true).then(() => {
                        if (typeof renderAllViews === "function") renderAllViews();
                    }).catch(() => {});
                }
                return;
            }
            if (typeof _v51OnMsg === "function") _v51OnMsg(ev);
        };
    }

    // 4. تأكيد الرفع الفوري وإظهار رسالة واضحة للمستخدم بعد الحفظ في رابط الإدخال السريع
    const _v51SaveNewEmp = window.saveNewEmployee;
    if (typeof _v51SaveNewEmp === "function") {
        window.saveNewEmployee = async function() {
            const empNameBefore = document.getElementById("f_name")?.value.trim() || "";
            const res = await _v51SaveNewEmp.apply(this, arguments);
            if (BASMA_CLEAN_ENTRY_MODE && empNameBefore) {
                const synced = await window.pushToCloud(true, true);
                if (synced) {
                    showToast(`☁️ تم حفظ (${empNameBefore}) ومزامنته فوراً مع الموقع الأساسي`);
                } else {
                    showToast(`⚠️ تعذر الرفع الفوري إلى Supabase — تأكد من الإنترنت واضغط 🔄 تحديث`);
                }
            }
            return res;
        };
    }


    // ==================== 56. حزمة الترقية v56: إصلاح فوري لأزرار الإضبارة والهوية + عزل المنشآت + تنظيم القوائم + فلترة القسم/الفرعي + تأكيد التصفير ====================

    // 1. عزل المنشآت تماماً عند الدخول عبر رابط منشأة (?comp= أو ?facility= أو ?c=)
    const BASMA_URL_PARAMS_V56 = new URLSearchParams(window.location.search);
    const BASMA_LOCKED_COMP_ID = (BASMA_URL_PARAMS_V56.get("comp") || BASMA_URL_PARAMS_V56.get("facility") || "").trim();
    const BASMA_IS_ISOLATED_TENANT = Boolean(BASMA_LOCKED_COMP_ID || BASMA_CLIENT_SLUG);

    function enforceFacilityIsolationV56() {
        const shouldIsolate = BASMA_IS_ISOLATED_TENANT || (isLoggedIn && !isMasterOwnerSession && appData.platformConfig?.hideCompanySwitcherForSubUsers !== false);
        if (BASMA_LOCKED_COMP_ID && appData.companies && appData.companies[BASMA_LOCKED_COMP_ID]) {
            appData.activeCompanyId = BASMA_LOCKED_COMP_ID;
        }
        document.body.classList.toggle("basma-isolated-facility", shouldIsolate);
        const swBox = document.getElementById("companySwitcherBox") || document.getElementById("companySelector")?.parentElement;
        if (swBox) {
            if (shouldIsolate) {
                swBox.classList.add("hidden");
                swBox.style.setProperty("display", "none", "important");
            }
        }
        const compSel = document.getElementById("companySelector");
        if (compSel && shouldIsolate && curComp()) {
            compSel.innerHTML = `<option value="${curComp().id}" selected>${curComp().name}</option>`;
            compSel.disabled = true;
        } else if (compSel && !shouldIsolate) {
            compSel.disabled = false;
        }
    }

    const _v55SwitchCompany = window.switchCompany;
    if (typeof _v55SwitchCompany === "function") {
        window.switchCompany = async function(compId) {
            if (BASMA_LOCKED_COMP_ID && compId !== BASMA_LOCKED_COMP_ID) {
                showToast("🔒 هذا الرابط مخصص لهذه المنشأة فقط");
                return;
            }
            if (BASMA_IS_ISOLATED_TENANT && !isMasterOwnerSession) return;
            return await _v55SwitchCompany.apply(this, arguments);
        };
    }

    const _v55PullFromCloudV56 = window.pullFromCloud;
    if (typeof _v55PullFromCloudV56 === "function") {
        window.pullFromCloud = async function() {
            const res = await _v55PullFromCloudV56.apply(this, arguments);
            if (BASMA_LOCKED_COMP_ID && appData.companies && appData.companies[BASMA_LOCKED_COMP_ID]) {
                appData.activeCompanyId = BASMA_LOCKED_COMP_ID;
            }
            enforceFacilityIsolationV56();
            return res;
        };
    }

    // 2. إصلاح فوري لمشكلة اختفاء/تأخر أزرار الإضبارة والهوية عند التنقل بين الأقسام + فلترة فورية حسب القسم والقسم الفرعي في صف الفرز
    window.basmaBarMainDept = "الكل";
    window.basmaBarSubDept = "الكل";

    function injectBiometricBadgesImmediatelyV56() {
        if (sessionRole !== "hr") return;
        ["dashboardQuickTable", "masterTableBody"].forEach(tbodyId => {
            const tbody = document.getElementById(tbodyId);
            if (!tbody) return;
            Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const nameCell = tr.querySelector("td:nth-child(3)");
                if (!idCell || !nameCell) return;
                const empId = idCell.textContent.trim();
                const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === empId);
                if (!emp) return;
                const oldHolder = nameCell.querySelector(".basma-bio-badges-holder");
                if (oldHolder) oldHolder.remove();
                const oldLegacy = nameCell.querySelector(".fp-check-label")?.parentElement;
                if (oldLegacy) oldLegacy.remove();
                nameCell.insertAdjacentHTML("beforeend", `<div class="mt-1 basma-bio-badges-holder">${window.buildBiometricCheckboxHTML(emp)}</div>`);
            });
        });
    }

    function applyDeptSubDeptFilterToAdminTablesV56() {
        if (sessionRole !== "hr") return;
        const mDept = window.basmaBarMainDept || "الكل";
        const sDept = window.basmaBarSubDept || "الكل";

        ["dashboardQuickTable", "masterTableBody"].forEach(tbodyId => {
            const tbody = document.getElementById(tbodyId);
            if (!tbody) return;
            let visibleIdx = 0;
            Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                if (!idCell) return;
                const empId = idCell.textContent.trim();
                const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === empId);
                if (!emp) return;
                let show = true;
                if (mDept !== "الكل" && emp.mainDept !== mDept) show = false;
                if (sDept !== "الكل" && emp.subDept !== sDept) show = false;
                if (window.masterExactIdQuery && tbodyId === "masterTableBody") {
                    if (String(emp.id).trim() !== String(window.masterExactIdQuery).trim()) show = false;
                }
                tr.style.display = show ? "" : "none";
                if (show) {
                    visibleIdx++;
                    const seqCell = tr.querySelector("td:nth-child(1)");
                    if (seqCell) seqCell.textContent = String(visibleIdx);
                }
            });
        });
    }

    window.onBasmaBarMainDeptChange = function(val) {
        window.basmaBarMainDept = val || "الكل";
        window.basmaBarSubDept = "الكل";
        if (typeof activeMasterFilter !== "undefined") {
            activeMasterFilter = window.basmaBarMainDept;
        }
        if (typeof window.renderMasterTable === "function") window.renderMasterTable();
        if (typeof window.renderDashboard === "function") window.renderDashboard();
        injectDeptFilterControlsInSortBarsV56();
        applyDeptSubDeptFilterToAdminTablesV56();
    };

    window.onBasmaBarSubDeptChange = function(val) {
        window.basmaBarSubDept = val || "الكل";
        injectDeptFilterControlsInSortBarsV56();
        applyDeptSubDeptFilterToAdminTablesV56();
    };

    window.resetBasmaBarDeptFilters = function() {
        window.basmaBarMainDept = "الكل";
        window.basmaBarSubDept = "الكل";
        if (typeof activeMasterFilter !== "undefined") activeMasterFilter = "الكل";
        if (typeof window.renderMasterTable === "function") window.renderMasterTable();
        if (typeof window.renderDashboard === "function") window.renderDashboard();
        injectDeptFilterControlsInSortBarsV56();
        applyDeptSubDeptFilterToAdminTablesV56();
    };

    function injectDeptFilterControlsInSortBarsV56() {
        if (sessionRole !== "hr") return;
        const deptsObj = curComp()?.departments || {};
        const mainDepts = Object.keys(deptsObj);
        const curMain = window.basmaBarMainDept || "الكل";
        const curSub = window.basmaBarSubDept || "الكل";

        let subDepts = [];
        if (curMain === "الكل") {
            Object.values(deptsObj).forEach(arr => { if (Array.isArray(arr)) subDepts.push(...arr); });
            subDepts = Array.from(new Set(subDepts));
        } else if (Array.isArray(deptsObj[curMain])) {
            subDepts = deptsObj[curMain];
        }

        document.querySelectorAll(".basma-universal-sort-bar").forEach(bar => {
            let wrap = bar.querySelector(".basma-dept-filter-inline");
            const filterHtml = `
                <div class="basma-dept-filter-inline flex flex-wrap items-center gap-1.5 px-2 py-1 rounded-xl border border-sky-400/50 bg-sky-50/80">
                    <span class="font-black text-[11px] text-sky-900">🎯 تصفية فورية:</span>
                    <select onchange="onBasmaBarMainDeptChange(this.value)" class="lux-input !h-7 !py-0.5 !px-2 !text-xs font-extrabold" title="اختر القسم الرئيسي للعرض الفوري">
                        <option value="الكل" ${curMain === 'الكل' ? 'selected' : ''}>🏢 كل الأقسام</option>
                        ${mainDepts.map(d => `<option value="${d}" ${curMain === d ? 'selected' : ''}>${d}</option>`).join("")}
                    </select>
                    <select onchange="onBasmaBarSubDeptChange(this.value)" class="lux-input !h-7 !py-0.5 !px-2 !text-xs font-extrabold" title="اختر القسم الفرعي للعرض الفوري">
                        <option value="الكل" ${curSub === 'الكل' ? 'selected' : ''}>📂 كل الفروع</option>
                        ${subDepts.map(s => `<option value="${s}" ${curSub === s ? 'selected' : ''}>${s}</option>`).join("")}
                    </select>
                    ${(curMain !== "الكل" || curSub !== "الكل") ? `<button type="button" onclick="resetBasmaBarDeptFilters()" class="sort-pill-btn !py-0.5 !px-2 !text-[10.5px]" style="background:#e11d48;color:#fff !important;border-color:#be123c;" title="إلغاء التصفية">✕ الكل</button>` : ''}
                </div>
            `;
            if (wrap) wrap.outerHTML = filterHtml;
            else bar.insertAdjacentHTML("afterbegin", filterHtml);
        });
    }

    // ربط التحديث الفوري لأزرار الإضبارة والهوية والفلترة مباشرة بعد renderMasterTable و renderDashboard
    const _v55RenderMaster = window.renderMasterTable;
    if (typeof _v55RenderMaster === "function") {
        window.renderMasterTable = function() {
            const res = _v55RenderMaster.apply(this, arguments);
            if (typeof activeMasterFilter !== "undefined" && activeMasterFilter !== window.basmaBarMainDept) {
                window.basmaBarMainDept = activeMasterFilter;
                window.basmaBarSubDept = "الكل";
            }
            injectBiometricBadgesImmediatelyV56();
            injectDeptFilterControlsInSortBarsV56();
            applyDeptSubDeptFilterToAdminTablesV56();
            return res;
        };
    }

    const _v55RenderDash = window.renderDashboard;
    if (typeof _v55RenderDash === "function") {
        window.renderDashboard = function() {
            const res = _v55RenderDash.apply(this, arguments);
            injectBiometricBadgesImmediatelyV56();
            injectDeptFilterControlsInSortBarsV56();
            applyDeptSubDeptFilterToAdminTablesV56();
            return res;
        };
    }

    // 3. نقل أزرار (السحابة + نسخ JSON + استعادة) إلى قائمة «📊 البيانات»
    function organizeDataDropdownV56() {
        const dd = document.getElementById("basmaDataMenuDropdown");
        if (!dd) return;

        // نقل زر السحابة
        if (!dd.querySelector("#ddCloudBtnV56")) {
            dd.insertAdjacentHTML("beforeend", `
                <button type="button" id="ddCloudBtnV56" onclick="document.getElementById('basmaDataMenuDropdown')?.classList.remove('open'); openCloudModal();" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !w-full">
                    <span>☁️ السحابة والنسخ الاحتياطي</span>
                </button>
            `);
        }
        // نقل زر نسخ JSON
        if (!dd.querySelector("#ddJsonDownloadBtnV56")) {
            dd.insertAdjacentHTML("beforeend", `
                <button type="button" id="ddJsonDownloadBtnV56" onclick="document.getElementById('basmaDataMenuDropdown')?.classList.remove('open'); downloadJsonBackupFile();" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !w-full">
                    <span>💾 نسخ JSON</span>
                </button>
            `);
        }
        // نقل زر استعادة JSON
        if (!dd.querySelector("#ddJsonRestoreLblV56")) {
            dd.insertAdjacentHTML("beforeend", `
                <label id="ddJsonRestoreLblV56" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !w-full cursor-pointer">
                    <span>📂 استعادة JSON</span>
                    <input type="file" accept=".json" class="hidden" onchange="document.getElementById('basmaDataMenuDropdown')?.classList.remove('open'); restoreJsonBackupFile(event);">
                </label>
            `);
        }
        // نقل زر استعادة نسخة احتياطية من Supabase
        if (!dd.querySelector("#ddSbRestoreBtnV56") && typeof window.openSupabaseBackupsModal === "function") {
            dd.insertAdjacentHTML("beforeend", `
                <button type="button" id="ddSbRestoreBtnV56" onclick="document.getElementById('basmaDataMenuDropdown')?.classList.remove('open'); openSupabaseBackupsModal();" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !w-full">
                    <span>🕰️ استعادة نسخة Supabase</span>
                </button>
            `);
        }
    }

    // 4. نقل زر «تصفير المنشأة» إلى لوحة الإعدادات + إضافة رسالة تأكيد إضافية حتى بعد كلمة السر
    const _v55OpenMasterCtrlV56 = window.openBasmaMasterControl;
    if (typeof _v55OpenMasterCtrlV56 === "function") {
        window.openBasmaMasterControl = function(skipPrompt = false) {
            const res = _v55OpenMasterCtrlV56.apply(this, arguments);
            const modal = document.getElementById("basmaMasterControlModal");
            if (modal && !modal.querySelector("#btnFactoryResetInMasterV56")) {
                const hdr = modal.querySelector(".border-b");
                if (hdr) {
                    hdr.insertAdjacentHTML("beforeend", `
                        <button type="button" id="btnFactoryResetInMasterV56" onclick="document.getElementById('basmaMasterControlModal')?.remove(); openFactoryResetModal();" class="btn-lux btn-crimson-lux !py-1.5 !px-3.5 !text-xs">
                            <span>⚠️ تصفير المنشأة</span>
                        </button>
                    `);
                }
            }
            return res;
        };
    }

    const _v55ExecFactoryReset = window.executeFactoryReset;
    if (typeof _v55ExecFactoryReset === "function") {
        window.executeFactoryReset = async function() {
            if (sessionRole === "dept_head" || urlLockedDept) return;
            const enteredPass = document.getElementById("resetPassInput")?.value.trim() || "";
            if (enteredPass !== appData.adminPass) {
                document.getElementById("resetErrorMsg")?.classList.remove("hidden");
                return;
            }
            const compName = curComp()?.name || "المنشأة الحالية";
            const empCnt = (curComp()?.employees || []).length;
            const sure = confirm(`⚠️ تأكيد نهائي قبل التصفير!\n\nهل أنت متأكد تماماً من حذف كافة سجلات الموظفين (${empCnt} موظف) في منشأة (${compName})؟\nهذا الإجراء لا يمكن التراجع عنه إلا عبر نسخة احتياطية!`);
            if (!sure) {
                showToast("🛡️ تم إلغاء تصفير المنشأة — بياناتك محفوظة بأمان");
                return;
            }
            return await _v55ExecFactoryReset.apply(this, arguments);
        };
    }

    // 5. مسير الرواتب: حذف أزرار اليمين واليسار ووضع زر إخفاء الأرقام مكانهما + تجميع أزرار الطباعة والتقارير في قائمة «🖨️ التقارير والطباعة»
    window.togglePayrollReportsMenu = function(ev) {
        if (ev) ev.stopPropagation();
        const dd = document.getElementById("payrollReportsDropdown");
        const btn = document.getElementById("btnPayrollReportsMenu");
        if (!dd || !btn) return;
        const willOpen = !dd.classList.contains("open");
        if (willOpen) {
            const rect = btn.getBoundingClientRect();
            dd.style.top = (rect.bottom + 8) + "px";
            dd.style.left = Math.max(10, Math.min(rect.left, window.innerWidth - 260)) + "px";
            dd.classList.add("open");
        } else {
            dd.classList.remove("open");
        }
    };

    document.addEventListener("click", () => {
        document.getElementById("payrollReportsDropdown")?.classList.remove("open");
    });

    function upgradePayrollToolbarV56() {
        // أ. تحديث شريط التمرير السريع: حذف اليمين واليسار ووضع زر إخفاء الأرقام بدلاً منهما
        const qBar = document.getElementById("payrollQuickScrollBar");
        if (qBar) {
            qBar.querySelectorAll('button[onclick*="scrollPayrollTable"]').forEach(b => b.remove());
            const leftGrp = qBar.firstElementChild;
            if (leftGrp) {
                // إزالة نص "تحريك الجدول بسرعة:" إن وجد
                const lblSpan = leftGrp.querySelector("span");
                if (lblSpan && lblSpan.textContent.includes("تحريك")) lblSpan.textContent = "🎛️ أدوات المسير:";

                if (!leftGrp.querySelector("#btnPayrollPrivacyV56")) {
                    const isHidden = document.body.classList.contains("basma-privacy-blur");
                    const privBtn = document.createElement("button");
                    privBtn.type = "button";
                    privBtn.id = "btnPayrollPrivacyV56";
                    privBtn.className = "btn-lux btn-dark-lux !py-1 !px-3.5 !text-[11px]";
                    privBtn.innerHTML = isHidden ? `<span>👁️ إظهار الأرقام</span>` : `<span>🙈 إخفاء الأرقام</span>`;
                    privBtn.onclick = () => {
                        if (typeof window.toggleBasmaPrivacyMode === "function") window.toggleBasmaPrivacyMode();
                        const hiddenNow = document.body.classList.contains("basma-privacy-blur");
                        privBtn.innerHTML = hiddenNow ? `<span>👁️ إظهار الأرقام</span>` : `<span>🙈 إخفاء الأرقام</span>`;
                    };
                    leftGrp.insertBefore(privBtn, leftGrp.querySelector("button") || null);
                }
            }
        }

        // ب. تجميع جميع أزرار الطباعة والتقارير بالمسير داخل قائمة موحدة اسمها «🖨️ التقارير والطباعة»
        const payTopBar = document.querySelector("#view-payroll > .lux-card .flex.flex-wrap.items-center.gap-2");
        if (!payTopBar) return;

        let menuWrap = document.getElementById("payrollReportsMenuWrap");
        if (!menuWrap) {
            menuWrap = document.createElement("div");
            menuWrap.id = "payrollReportsMenuWrap";
            menuWrap.innerHTML = `
                <button type="button" id="btnPayrollReportsMenu" onclick="togglePayrollReportsMenu(event)" class="btn-lux btn-ocean-royal !py-1.5 !px-4 !text-xs">
                    <span>🖨️ التقارير والطباعة ▾</span>
                </button>
                <div id="payrollReportsDropdown" onclick="event.stopPropagation()"></div>
            `;
            payTopBar.appendChild(menuWrap);
        }

        const dd = document.getElementById("payrollReportsDropdown");
        if (!dd) return;

        // نقل أزرار الطباعة والتقارير والتصدير الموجودة في شريط مسير الرواتب إلى داخل القائمة
        const selectorsToMove = [
            'button[onclick*="window.print"]',
            'button[onclick*="exportPayrollExcel"]',
            '#btnEconomicalPrintAtt',
            '#btnSigningSheetPrint',
            '#btnCashDenomCalc'
        ];
        selectorsToMove.forEach(sel => {
            const el = payTopBar.querySelector(sel);
            if (el && el.parentElement !== dd) {
                el.addEventListener("click", () => dd.classList.remove("open"));
                dd.appendChild(el);
            }
        });
    }

    // ربط تحسينات v56 بدورة العرض الشاملة
    const _v55RenderAllV56 = window.renderAllViews;
    if (typeof _v55RenderAllV56 === "function") {
        window.renderAllViews = function() {
            const res = _v55RenderAllV56.apply(this, arguments);
            enforceFacilityIsolationV56();
            organizeDataDropdownV56();
            upgradePayrollToolbarV56();
            injectBiometricBadgesImmediatelyV56();
            injectDeptFilterControlsInSortBarsV56();
            applyDeptSubDeptFilterToAdminTablesV56();
            return res;
        };
    }

    // تشغيل أولي فوري بعد التحميل
    setTimeout(() => {
        enforceFacilityIsolationV56();
        organizeDataDropdownV56();
        upgradePayrollToolbarV56();
        injectBiometricBadgesImmediatelyV56();
        injectDeptFilterControlsInSortBarsV56();
    }, 250);


    // ==================== 59. حزمة الترقية v59: المزامنة الشاملة المباشرة مع Excel من داخل المنصة (بيانات + رواتب بمعادلات + بصمات + سلف وإجازات + صور مصغّرة) ====================
    async function compressImageToJpegBase64V59(src, maxW = 140, maxH = 140, quality = 0.72) {
        if (!src || typeof src !== "string") return "";
        if (!src.startsWith("data:image") && !src.startsWith("http")) return "";
        return new Promise((resolve) => {
            try {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => {
                    try {
                        let w = img.width, h = img.height;
                        const ratio = Math.min(1, maxW / w, maxH / h);
                        w = Math.max(20, Math.round(w * ratio));
                        h = Math.max(20, Math.round(h * ratio));
                        const c = document.createElement("canvas");
                        c.width = w; c.height = h;
                        const ctx = c.getContext("2d");
                        ctx.fillStyle = "#ffffff";
                        ctx.fillRect(0, 0, w, h);
                        ctx.drawImage(img, 0, 0, w, h);
                        resolve(c.toDataURL("image/jpeg", quality));
                    } catch (e) { resolve(""); }
                };
                img.onerror = () => resolve("");
                img.src = src;
            } catch (e) { resolve(""); }
        });
    }

    const _v58BuildExcelBuf = window.buildStyledExcelBuffer;
    window.buildStyledExcelBuffer = async function(onlyReport = false) {
        if (onlyReport && typeof _v58BuildExcelBuf === "function") {
            return await _v58BuildExcelBuf(true);
        }

        const workbook = new ExcelJS.Workbook();
        workbook.creator = `${OWNER_NAME} - ${OWNER_ROLE}`;
        const comp = curComp();
        const emps = comp.employees || [];
        const period = document.getElementById("pay_month")?.value || new Date().toISOString().slice(0, 7);

        // 1. ورقة السجل الشامل (بتنسيق المنصة المعتمد)
        addFormattedSheetToExcelJS(workbook, "السجل_الشامل", "السجل الشامل لكافة الموظفين", emps);

        // 2. ورقة مسير الرواتب الشهرية (بمعادلات Excel حقيقية)
        const wsPay = workbook.addWorksheet("مسير_الرواتب", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
        wsPay.columns = [
            { width: 6 }, { width: 11 }, { width: 25 }, { width: 15 },
            { width: 16 }, { width: 13 }, { width: 14 }, { width: 14 },
            { width: 16 }, { width: 14 }, { width: 16 }, { width: 14 },
            { width: 14 }, { width: 18 }, { width: 11 }
        ];
        const pr1 = wsPay.addRow([`${comp.name} — مسير الرواتب الشهرية (${period}) | ${OWNER_ROLE}: ${OWNER_NAME}`]);
        pr1.height = 28; wsPay.mergeCells("A1:O1");
        pr1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
        pr1.getCell(1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FF7DD3FC" } };
        pr1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const activeEmps = emps.filter(e => getStatus(e.endDate) === "على رأس عمله");
        const pr2 = wsPay.addRow([`معيار الدوام: 208 ساعات شهرياً | الإضافي × 1.5 | عدد الموظفين النشطين: ${activeEmps.length}`]);
        pr2.height = 22; wsPay.mergeCells("A2:O2");
        pr2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F2340" } };
        pr2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        pr2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const pr3 = wsPay.addRow([
            "م", "ID", "الاسم الكامل", "القسم", "الراتب الأساسي", "أجر الساعة",
            "ساعات الدوام", "ساعات الإضافي", "مبلغ الإضافي (1.5x)", "نقص الساعات",
            "حسم النقص", "مكافآت", "سلف وحسميات", "صافي الراتب المستحق", "العملة"
        ]);
        pr3.height = 26;
        pr3.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        });

        activeEmps.forEach((e, idx) => {
            const r = idx + 4;
            const base = Number(e.salary) || 0;
            const hrs = (e.workHours !== undefined && e.workHours !== "") ? Number(e.workHours) : 208;
            const bon = Number(e.bonus) || 0;
            const ded = Number(e.deductions) || 0;
            const row = wsPay.addRow([
                idx + 1, e.id, e.name, e.mainDept, base,
                { formula: `ROUND(E${r}/208,0)` },
                hrs,
                { formula: `MAX(0,G${r}-208)` },
                { formula: `ROUND(H${r}*(E${r}/208)*1.5,0)` },
                { formula: `MAX(0,208-G${r})` },
                { formula: `ROUND(J${r}*(E${r}/208),0)` },
                bon, ded,
                { formula: `MAX(0,ROUND(E${r}+I${r}-K${r}+L${r}-M${r},0))` },
                e.currency || "ل.س قديم"
            ]);
            row.height = 21;
            row.eachCell((c, col) => {
                c.font = { name: "Arial", size: (col === 2 || col === 3) ? 12 : 10, bold: [1, 2, 3, 5, 14].includes(col), color: col === 2 ? { argb: "FFDC2626" } : (col === 3 ? { argb: "FF15803D" } : { argb: "FF0F172A" }) };
                c.alignment = { horizontal: col === 3 ? "right" : "center", vertical: "middle" };
                if ([5, 6, 9, 11, 12, 13, 14].includes(col)) c.numFmt = "#,##0";
                if (col === 14) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
            });
        });

        if (activeEmps.length > 0) {
            const lastR = activeEmps.length + 3;
            const totRow = wsPay.addRow([
                "", "", "المجموع الكلي:", "",
                { formula: `SUM(E4:E${lastR})` }, "", { formula: `SUM(G4:G${lastR})` },
                { formula: `SUM(H4:H${lastR})` }, { formula: `SUM(I4:I${lastR})` },
                { formula: `SUM(J4:J${lastR})` }, { formula: `SUM(K4:K${lastR})` },
                { formula: `SUM(L4:L${lastR})` }, { formula: `SUM(M4:M${lastR})` },
                { formula: `SUM(N4:N${lastR})` }, "ل.س"
            ]);
            totRow.height = 25;
            totRow.eachCell((c, col) => {
                c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
                c.font = { name: "Arial", size: 10, bold: true, color: { argb: col === 14 ? "FFFDE047" : "FFFFFFFF" } };
                c.alignment = { horizontal: "center", vertical: "middle" };
                if ([5, 9, 11, 12, 13, 14].includes(col)) c.numFmt = "#,##0";
            });
        }

        // 3. ورقة حركات البصمة اليومية للشهر الحالي
        const wsAtt = workbook.addWorksheet("حركات_البصمة", { views: [{ rightToLeft: true, state: "frozen", ySplit: 2 }] });
        wsAtt.columns = [
            { width: 10 }, { width: 25 }, { width: 15 }, { width: 14 },
            { width: 12 }, { width: 12 }, { width: 13 }, { width: 12 }, { width: 20 }
        ];
        const ar1 = wsAtt.addRow([`${comp.name} — سجل حركات البصمة اليومية (${period})`]);
        ar1.height = 26; wsAtt.mergeCells("A1:I1");
        ar1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F2340" } };
        ar1.getCell(1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
        ar1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const ar2 = wsAtt.addRow(["ID", "الاسم الكامل", "القسم", "التاريخ", "دخول", "خروج", "ساعات الدوام", "وردية ليلية", "ملاحظة"]);
        ar2.height = 24;
        ar2.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle" };
        });

        emps.forEach(e => {
            const ma = (e.monthlyAttendance || {})[period];
            const days = (ma && ma.days) ? ma.days : (ma && typeof ma === "object" ? ma : {});
            Object.keys(days).sort().forEach(dayStr => {
                const d = days[dayStr];
                if (!d || typeof d !== "object") return;
                const row = wsAtt.addRow([
                    e.id, e.name, e.mainDept, dayStr, d.in || "—", d.out || "—",
                    Number(d.hours) || 0, d.isNightShift ? "نعم" : "لا",
                    d.missingOut ? "⚠️ بصمة خروج ناقصة" : "مكتمل"
                ]);
                row.height = 20;
                row.eachCell((c, col) => {
                    c.font = { name: "Arial", size: 9.5, bold: [1, 2, 7].includes(col) };
                    c.alignment = { horizontal: col === 2 ? "right" : "center", vertical: "middle" };
                    if (d.missingOut) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFEDD5" } };
                });
            });
        });

        // 4. ورقة السلف والمكافآت والإجازات
        const wsFin = workbook.addWorksheet("السلف_والإجازات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 2 }] });
        wsFin.columns = [
            { width: 10 }, { width: 24 }, { width: 15 }, { width: 13 },
            { width: 13 }, { width: 15 }, { width: 28 }, { width: 20 }, { width: 14 }
        ];
        const fr1 = wsFin.addRow([`${comp.name} — سجل السلف والمكافآت والإجازات المبررة`]);
        fr1.height = 26; wsFin.mergeCells("A1:I1");
        fr1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F2340" } };
        fr1.getCell(1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
        fr1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const fr2 = wsFin.addRow(["ID", "الاسم الكامل", "القسم", "التصنيف", "النوع", "المبلغ / المدة", "البيان", "الوقت", "بواسطة"]);
        fr2.height = 24;
        fr2.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle" };
        });

        emps.forEach(e => {
            (e.financeLogs || []).forEach(fl => {
                const r = wsFin.addRow([e.id, e.name, e.mainDept, "حركة مالية", fl.type || "", Number(fl.amount) || 0, fl.note || "", fl.time || "", fl.by || ""]);
                r.eachCell((c, col) => {
                    c.font = { name: "Arial", size: 9.5 };
                    c.alignment = { horizontal: [2, 7].includes(col) ? "right" : "center", vertical: "middle" };
                    if (col === 6) c.numFmt = "#,##0";
                });
            });
            (e.leaveLogs || []).forEach(ll => {
                const r = wsFin.addRow([e.id, e.name, e.mainDept, "إجازة", ll.mode || "", Number(ll.amount) || 0, ll.reason || "", ll.time || "", ll.by || ""]);
                r.eachCell((c, col) => {
                    c.font = { name: "Arial", size: 9.5 };
                    c.alignment = { horizontal: [2, 7].includes(col) ? "right" : "center", vertical: "middle" };
                });
            });
        });

        // 5. ورقة أرشيف الصور والهويات (صور مضغوطة وخفيفة داخل Excel)
        const wsPhotos = workbook.addWorksheet("أرشيف_الصور_والهويات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 2 }] });
        wsPhotos.columns = [
            { width: 10 }, { width: 24 }, { width: 15 },
            { width: 18 }, { width: 26 }, { width: 26 }
        ];
        const phr1 = wsPhotos.addRow([`${comp.name} — أرشيف الصور الشخصية والهويات (متزامن تلقائياً مع المنصة)`]);
        phr1.height = 26; wsPhotos.mergeCells("A1:F1");
        phr1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F2340" } };
        phr1.getCell(1).font = { name: "Arial", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
        phr1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const phr2 = wsPhotos.addRow(["ID", "الاسم الكامل", "القسم", "الصورة الشخصية", "الهوية — الوجه الأول", "الهوية — الوجه الثاني"]);
        phr2.height = 24;
        phr2.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 9.5, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle" };
        });

        for (let i = 0; i < emps.length; i++) {
            const e = emps[i];
            const hasAny = Boolean(e.personalImg || e.idFrontImg || e.idBackImg);
            if (!hasAny) continue;
            const row = wsPhotos.addRow([e.id, e.name, e.mainDept, "", "", ""]);
            const rIdx = row.number;
            row.height = 78;
            row.eachCell((c, col) => {
                c.font = { name: "Arial", size: 9.5, bold: [1, 2].includes(col) };
                c.alignment = { horizontal: col === 2 ? "right" : "center", vertical: "middle" };
            });

            const slots = [
                { src: e.personalImg, colIdx: 3, w: 72, h: 72 },
                { src: e.idFrontImg, colIdx: 4, w: 128, h: 78 },
                { src: e.idBackImg, colIdx: 5, w: 128, h: 78 }
            ];
            for (const sl of slots) {
                if (!sl.src) continue;
                const b64 = await compressImageToJpegBase64V59(sl.src, sl.w * 2, sl.h * 2, 0.72);
                if (b64) {
                    try {
                        const imgId = workbook.addImage({ base64: b64, extension: "jpeg" });
                        wsPhotos.addImage(imgId, {
                            tl: { col: sl.colIdx + 0.12, row: (rIdx - 1) + 0.1 },
                            ext: { width: sl.w, height: sl.h }
                        });
                    } catch (err) {}
                }
            }
        }

        // 6. أوراق الأقسام + تنبيهات الأقسام
        Object.keys(comp.departments || {}).forEach(dept => {
            addFormattedSheetToExcelJS(workbook, dept.slice(0, 31), `أرشيف قسم: ${dept}`, emps.filter(e => e.mainDept === dept));
        });
        const alertWs = workbook.addWorksheet("تنبيهات_الأقسام", { views: [{ rightToLeft: true }] });
        alertWs.columns = [{ width: 22 }, { width: 18 }, { width: 16 }, { width: 15 }, { width: 26 }, { width: 22 }];
        alertWs.addRow(["الوقت", "القسم", "نوع العملية", "رقم العامل", "اسم العامل", "القسم الفرعي"]);
        (comp.hrAlerts || []).forEach(a => alertWs.addRow([a.time, a.dept, a.action, a.empId, a.empName, a.subDept]));

        return await workbook.xlsx.writeBuffer();
    };


    // ==================== 60. حزمة الترقية v60: رابط المعاينة والتقييم الخصوصي لمدراء الموارد البشرية (?demo=hr) ====================
    const _v60Params = new URLSearchParams(window.location.search);
    const IS_VIP_HR_DEMO = ["hr", "1", "true", "vip"].includes((_v60Params.get("demo") || _v60Params.get("preview") || "").trim().toLowerCase());

    function buildVipDemoAttendanceDays(monthStr, mode) {
        const days = {};
        const totalDays = mode === "overtime" ? 27 : (mode === "shortage" ? 19 : 25);
        for (let d = 1; d <= totalDays; d++) {
            if (d % 7 === 5) continue; // عطلة أسبوعية
            const dd = String(d).padStart(2, "0");
            const dateKey = `${monthStr}-${dd}`;
            if (mode === "night") {
                const miss = (d === 14);
                days[dateKey] = {
                    in: "16:15",
                    out: miss ? "—" : "00:35",
                    hours: miss ? 8 : 8.33,
                    missingOut: miss,
                    isNightShift: !miss
                };
            } else if (mode === "overtime") {
                days[dateKey] = { in: "08:00", out: "18:00", hours: 10.0, missingOut: false, isNightShift: false };
            } else if (mode === "shortage") {
                days[dateKey] = { in: "09:10", out: "16:40", hours: 7.5, missingOut: false, isNightShift: false };
            } else {
                days[dateKey] = { in: "08:30", out: "16:50", hours: 8.33, missingOut: false, isNightShift: false };
            }
        }
        return { days };
    }

    function createVipDemoStateV60() {
        const curMonth = new Date().toISOString().slice(0, 7);
        const todayStr = new Date().toISOString().slice(0, 10);
        const demoEmps = [
            {
                id: "101", name: "طارق محمود الأحمد", mainDept: "الإدارة والموارد البشرية", subDept: "شؤون الموظفين",
                natId: "04010022114", dob: "1990-04-12", birthPlace: "حماة", phone: "0991112233",
                hireDate: "2024-01-10", endDate: "", shift: "دوام كامل", salary: 2400000, currency: "ل.س قديم",
                gender: "ذكر", maritalStatus: "متزوج", calcMode: "ساعات", workHours: 224, workDays: 26,
                bonus: 150000, deductions: 0, justifiedLeaveDays: 2, biometricRegistered: true,
                rating: 5, ratingNote: "التزام ممتاز وسرعة في الإنجاز وتعاون مع كافة الأقسام", ratingCriteria: ["الالتزام بالدوام", "جودة العمل", "العمل الجماعي"], ratingPeriod: curMonth,
                custom: "O+", notes: "موظف الشهر — نموذج إضافي (1.5x)",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "overtime") },
                financeLogs: [{ time: todayStr + " 11:20", type: "إضافي", amount: 150000, unit: "ل.س", note: "مكافأة أداء مميز", by: "HR" }],
                leaveLogs: [{ time: todayStr + " 09:00", mode: "يومي", amount: 2, equivDays: 2, reason: "إجازة إدارية مبررة", by: "HR" }]
            },
            {
                id: "102", name: "سارة خالد المصطفى", mainDept: "المحاسبة والمالية", subDept: "محاسبة عامة",
                natId: "04020088991", dob: "1994-08-22", birthPlace: "دمشق", phone: "0992223344",
                hireDate: "2024-06-01", endDate: "", shift: "وردية صباحية", salary: 2100000, currency: "ل.س قديم",
                gender: "أنثى", maritalStatus: "عازب", calcMode: "ساعات", workHours: 208, workDays: 26,
                bonus: 0, deductions: 100000, justifiedLeaveDays: 1, biometricRegistered: true,
                rating: 5, ratingNote: "دقة عالية في المطابقات المالية الشهرية", ratingCriteria: ["دقة العمل", "الالتزام بالدوام"], ratingPeriod: curMonth,
                custom: "A+", notes: "نموذج دوام قياسي 208 ساعات + سلفة",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "standard") },
                financeLogs: [{ time: todayStr + " 13:10", type: "سلفة", amount: 100000, unit: "ل.س", note: "سلفة منتصف الشهر", by: "HR" }],
                leaveLogs: []
            },
            {
                id: "103", name: "رامي عبد الله الحسن", mainDept: "التشغيل والضيافة", subDept: "مشرف وردية",
                natId: "04030055662", dob: "1992-11-05", birthPlace: "حماة", phone: "0993334455",
                hireDate: "2023-09-15", endDate: "", shift: "وردية مسائية", salary: 1950000, currency: "ل.س قديم",
                gender: "ذكر", maritalStatus: "متزوج", calcMode: "ساعات", workHours: 218, workDays: 25,
                bonus: 75000, deductions: 50000, justifiedLeaveDays: 0, biometricRegistered: true,
                rating: 4, ratingNote: "أداء قوي في الورديات الليلية", ratingCriteria: ["القيادة", "الالتزام بالدوام"], ratingPeriod: curMonth,
                custom: "B+", notes: "نموذج وردية ليلية (بصمات بعد منتصف الليل + بصمة ناقصة)",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "night") },
                financeLogs: [], leaveLogs: []
            },
            {
                id: "104", name: "نور الهدى العلي", mainDept: "التقنية والتطوير", subDept: "دعم فني وأنظمة",
                natId: "04040077441", dob: "1997-02-18", birthPlace: "حمص", phone: "0994445566",
                hireDate: "2025-02-01", endDate: "", shift: "دوام كامل", salary: 2200000, currency: "ل.س قديم",
                gender: "أنثى", maritalStatus: "عازب", calcMode: "ساعات", workHours: 186, workDays: 22,
                bonus: 0, deductions: 0, justifiedLeaveDays: 3, biometricRegistered: true,
                rating: 4, ratingNote: "إنجاز ممتاز للمهام التقنية", ratingCriteria: ["جودة العمل"], ratingPeriod: curMonth,
                custom: "AB+", notes: "نموذج نقص ساعات (حسم تلقائي تحت 208 س)",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "shortage") },
                financeLogs: [], leaveLogs: []
            },
            {
                id: "105", name: "مازن فؤاد السعيد", mainDept: "التشغيل والضيافة", subDept: "خدمة العملاء",
                natId: "04050033229", dob: "1996-07-30", birthPlace: "حماة", phone: "0995556677",
                hireDate: "2025-05-10", endDate: "", shift: "مناوبات", salary: 1650000, currency: "ل.س قديم",
                gender: "ذكر", maritalStatus: "عازب", calcMode: "أيام", workHours: 208, workDays: 28,
                bonus: 50000, deductions: 0, justifiedLeaveDays: 0, biometricRegistered: true,
                rating: 4, ratingNote: "", ratingCriteria: [], ratingPeriod: curMonth,
                custom: "O-", notes: "نموذج احتساب الراتب بنظام الأيام (30 يوم)",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "standard") },
                financeLogs: [], leaveLogs: []
            },
            {
                id: "106", name: "عمر ياسر الخطيب", mainDept: "التشغيل والضيافة", subDept: "مساعد تشغيل",
                natId: "04060099118", dob: "2009-06-15", birthPlace: "حماة", phone: "0996667788",
                hireDate: "2026-06-01", endDate: "", shift: "وردية صباحية", salary: 1200000, currency: "ل.س قديم",
                gender: "ذكر", maritalStatus: "عازب", calcMode: "ساعات", workHours: 208, workDays: 26,
                bonus: 0, deductions: 0, justifiedLeaveDays: 0, biometricRegistered: true,
                rating: 4, ratingNote: "متدرب ملتزم", ratingCriteria: ["الالتزام بالدوام"], ratingPeriod: curMonth,
                custom: "A-", notes: "نموذج تنبيه القاصرين (تحت 18 سنة — تلوين برتقالي تلقائي)",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "standard") },
                financeLogs: [], leaveLogs: []
            },
            {
                id: "107", name: "وسيم نزار الدرويش", mainDept: "الأمن والسلامة", subDept: "مشرف أمن وسلامة",
                natId: "04070044551", dob: "1988-09-10", birthPlace: "حماة", phone: "0997778899",
                hireDate: "2023-03-01", endDate: "", shift: "مناوبات", salary: 1850000, currency: "ل.س قديم",
                gender: "ذكر", maritalStatus: "متزوج", calcMode: "ساعات", workHours: 232, workDays: 27,
                bonus: 100000, deductions: 0, justifiedLeaveDays: 4, biometricRegistered: true,
                rating: 5, ratingNote: "انضباط أمني عالٍ والتزام بإجراءات السلامة المهنية", ratingCriteria: ["الالتزام بالدوام", "السلامة المهنية"], ratingPeriod: curMonth,
                custom: "B-", notes: "ورديات ليلية وإضافي",
                monthlyAttendance: { [curMonth]: buildVipDemoAttendanceDays(curMonth, "night") },
                financeLogs: [], leaveLogs: []
            },
            {
                id: "108", name: "لينا سامر بركات", mainDept: "المحاسبة والمالية", subDept: "صندوق وكاشير",
                natId: "04080066113", dob: "1998-12-01", birthPlace: "حلب", phone: "0998889900",
                hireDate: "2024-11-15", endDate: "2026-10-30", shift: "وردية صباحية", salary: 1700000, currency: "ل.س قديم",
                gender: "أنثى", maritalStatus: "عازب", calcMode: "ساعات", workHours: 160, workDays: 20,
                bonus: 0, deductions: 0, justifiedLeaveDays: 5, biometricRegistered: false,
                rating: 3, ratingNote: "انتهاء عقد بالتراضي", ratingCriteria: [], ratingPeriod: curMonth,
                custom: "O+", notes: "نموذج موظف متوقف عن العمل (تلوين أحمر تلقائي)",
                monthlyAttendance: {}, financeLogs: [], leaveLogs: []
            }
        ];

        return {
            isDefaultSeed: false,
            updatedAt: Date.now(),
            activeCompanyId: "demo_horizon",
            theme: "mist-sky",
            adminPass: "demo",
            cloudUrl: "",
            autoSync: false,
            fieldLabels: { ...defaultFieldLabels },
            platformConfig: {
                platformName: "منصة بصمة",
                platformSub: "نسخة معاينة وتقييم خاصة لمدراء الموارد البشرية",
                ownerName: OWNER_NAME,
                ownerRole: OWNER_ROLE,
                ownerPhone: OWNER_PHONE,
                soundEnabled: false
            },
            customEmployeeFieldDefs: ["الشهادة العلمية", "عنوان السكن"],
            companies: {
                demo_horizon: {
                    id: "demo_horizon",
                    name: "شركة الأفق الذكي (نسخة معاينة وتقييم VIP)",
                    cloudUrl: "",
                    autoSync: false,
                    deptPasswords: {
                        "الإدارة والموارد البشرية": "demo1",
                        "المحاسبة والمالية": "demo2",
                        "التشغيل والضيافة": "demo3",
                        "التقنية والتطوير": "demo4",
                        "الأمن والسلامة": "demo5"
                    },
                    hrAlerts: [
                        { id: "d_alt_1", time: todayStr + " 14:30", dept: "التشغيل والضيافة", action: "تسجيل سلفة 50,000 ل.س", empId: "103", empName: "رامي عبد الله الحسن", subDept: "مشرف وردية", read: false },
                        { id: "d_alt_2", time: todayStr + " 11:15", dept: "المحاسبة والمالية", action: "إضافة موظف وتحديث بيانات", empId: "102", empName: "سارة خالد المصطفى", subDept: "محاسبة عامة", read: false }
                    ],
                    departments: {
                        "الإدارة والموارد البشرية": ["شؤون الموظفين", "التدريب والتطوير"],
                        "المحاسبة والمالية": ["محاسبة عامة", "صندوق وكاشير"],
                        "التشغيل والضيافة": ["مشرف وردية", "خدمة العملاء", "مساعد تشغيل"],
                        "التقنية والتطوير": ["دعم فني وأنظمة", "تحليل بيانات"],
                        "الأمن والسلامة": ["مشرف أمن وسلامة", "حراسة"]
                    },
                    employees: demoEmps
                }
            }
        };
    }

    function injectVipDemoBannerV60() {
        if (document.getElementById("vipDemoBannerBar")) return;
        const waMsg = encodeURIComponent("مرحباً أستاذ علاء الدين، اطّلعت على نسخة المعاينة الخاصة بمنصة بصمة HR ولدي الملاحظات التالية:");
        const waUrl = `https://wa.me/963997811005?text=${waMsg}`;
        const bar = document.createElement("div");
        bar.id = "vipDemoBannerBar";
        bar.className = "no-print";
        bar.style.cssText = "background:linear-gradient(135deg,#0f294a 0%,#0369a1 60%,#0284c7 100%);color:#ffffff;padding:8px 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:12px;font-weight:800;border-bottom:2px solid #fbbf24;position:relative;z-index:50;";
        bar.innerHTML = `
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="background:#fbbf24;color:#0f172a;padding:2px 10px;border-radius:999px;font-weight:900;font-size:11px;">🌟 نسخة معاينة وتقييم خاصة (VIP Demo)</span>
                <span style="color:#e0f2fe;">هذه بيانات افتراضية آمنة ومعزولة تماماً لتجربة كافة ميزات «منصة بصمة HR» بحرية كاملة (الرواتب، البصمات، التقارير، إضبارة العمل، Excel، والرادار الذكي).</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <button type="button" onclick="resetVipDemoDataV60()" style="background:rgba(255,255,255,0.16);color:#ffffff;border:1px solid rgba(255,255,255,0.45);padding:4px 12px;border-radius:999px;font-size:11px;font-weight:800;cursor:pointer;">🔄 استعادة بيانات التجربة</button>
                <a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="background:linear-gradient(135deg,#22c55e,#16a34a);color:#ffffff;border:1px solid #bbf7d0;padding:4px 14px;border-radius:999px;font-size:11px;font-weight:900;text-decoration:none;">💬 تواصل مع المطور (علاء الدين العبود)</a>
            </div>
        `;
        document.body.prepend(bar);
    }

    window.resetVipDemoDataV60 = function() {
        appData = createVipDemoStateV60();
        renderAllViews();
        showToast("🔄 تمت استعادة البيانات التجريبية الافتراضية بنجاح");
    };

    if (IS_VIP_HR_DEMO) {
        // عزل تام 100% عن السحابة (Supabase) وعن أي بيانات حقيقية
        window.pushToCloud = async function() { return true; };
        window.pullFromCloud = async function() { return true; };
        window.basmaBackupToSupabase = async function() { return true; };
        window.persistData = async function() {
            appData.updatedAt = Date.now();
            renderAllViews();
        };

        appData = createVipDemoStateV60();
        sessionRole = "hr";
        sessionDept = null;
        urlLockedDept = null;
        isLoggedIn = true;

        document.getElementById("loginScreen")?.classList.add("hidden");
        document.getElementById("basmaSplashIntro")?.classList.add("splash-done");
        injectVipDemoBannerV60();

        setTimeout(() => {
            const mInp = document.getElementById("pay_month");
            if (mInp) mInp.value = new Date().toISOString().slice(0, 7);
            document.getElementById("loginScreen")?.classList.add("hidden");
            switchTab("dashboard");
            showToast("🌟 أهلاً بك في نسخة المعاينة الخاصة لمنصة بصمة HR — يمكنك تجربة جميع الميزات بحرية");
        }, 250);
    }


    // ==================== 61. دوال نسخ ومشاركة رابط المعاينة الخصوصي من الإعدادات ====================
    window.copyVipDemoLinkV61 = function() {
        const url = document.getElementById("mc_vipDemoLinkInput")?.value || (window.location.origin + window.location.pathname + "?demo=hr");
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(() => showToast("📋 تم نسخ رابط المعاينة الخصوصي (VIP Demo) بنجاح")).catch(() => {
                prompt("انسخ الرابط:", url);
            });
        } else {
            prompt("انسخ الرابط:", url);
        }
    };

    window.shareVipDemoWhatsAppV61 = function() {
        const url = document.getElementById("mc_vipDemoLinkInput")?.value || (window.location.origin + window.location.pathname + "?demo=hr");
        const msg = `السلام عليكم، يسعد أوقاتك بكل خير.\nطوّرت منظومة متكاملة لإدارة الموارد البشرية والرواتب والبصمة باسم *«منصة بصمة HR»* (معالجة بصمات ZKTeco والورديات الليلية، مسير رواتب مزدوج 208 ساعة / 30 يوم، أرشفة الهويات وتوليد إضبارة العمل PDF، صلاحيات رؤساء الأقسام، ومزامنة Excel).\n\nجهزت لك *رابط معاينة خصوصي (VIP Demo)* ببيانات افتراضية ودخول مباشر بدون كلمة سر لتجربة كافة الميزات بحرية، ويسعدني جداً سماع رأيك وملاحظاتك:\n\n🔗 ${url}\n\nعلاء الدين العبود — 0997811005`;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
    };
