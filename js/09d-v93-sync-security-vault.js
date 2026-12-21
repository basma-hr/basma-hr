// ==================== حزمة الترقية v93: محرك المزامنة والحفظ التلقائي المؤمّن + حماية التعديلات المعلقة ====================
(function initBasmaV93SyncSecurityEngine() {
    let retryTimerV93 = null;
    let retryStepV93 = 0;
    const RETRY_DELAYS_MS = [3000, 6000, 12000, 20000, 30000];

    window.clearBasmaAutoRetryV93 = function() {
        if (retryTimerV93) {
            clearTimeout(retryTimerV93);
            retryTimerV93 = null;
        }
        retryStepV93 = 0;
    };

    window.scheduleBasmaAutoRetryV93 = function(immediate = false) {
        if (IS_VIP_HR_DEMO || !isLoggedIn) return;
        if (retryTimerV93) {
            if (!immediate) return;
            clearTimeout(retryTimerV93);
            retryTimerV93 = null;
        }
        const delay = immediate ? 600 : RETRY_DELAYS_MS[Math.min(retryStepV93, RETRY_DELAYS_MS.length - 1)];
        retryTimerV93 = setTimeout(async () => {
            retryTimerV93 = null;
            if (!isLoggedIn || !basmaPendingPush || IS_VIP_HR_DEMO) {
                window.clearBasmaAutoRetryV93();
                return;
            }
            if (!navigator.onLine) {
                setSupabaseBadgeStatus(false, "📴 غير متصل — بانتظار الإنترنت للحفظ...");
                retryStepV93 = Math.min(retryStepV93 + 1, RETRY_DELAYS_MS.length - 1);
                window.scheduleBasmaAutoRetryV93(false);
                return;
            }
            const ok = await window.pushToCloud(true, false);
            if (ok) {
                window.clearBasmaAutoRetryV93();
                await window.clearPendingDraftFromIdbV111();
                updatePendingSyncBannerV111(false);
            } else {
                retryStepV93 = Math.min(retryStepV93 + 1, RETRY_DELAYS_MS.length - 1);
                window.scheduleBasmaAutoRetryV93(false);
            }
        }, delay);
    };


    // ==================== v111: طابور حفظ محلي متين في IndexedDB (بلا كلمات مرور) + شريط تنبيه فشل الحفظ ====================
    const V111_DRAFT_DB = "BasmaHR_PendingSync_DB";
    const V111_DRAFT_STORE = "pending_drafts";

    function getDraftKeyV111() {
        const uid = (typeof basmaAuthSessionV75 !== "undefined" && basmaAuthSessionV75?.user?.id) ? basmaAuthSessionV75.user.id : "";
        const sid = (typeof SUPABASE_STATE_ID !== "undefined" && SUPABASE_STATE_ID) ? SUPABASE_STATE_ID : "main";
        return uid ? `${sid}__${uid}` : "";
    }

    function openPendingDraftDbV111() {
        return new Promise((resolve) => {
            try {
                if (!window.indexedDB) return resolve(null);
                const req = indexedDB.open(V111_DRAFT_DB, 1);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(V111_DRAFT_STORE)) {
                        db.createObjectStore(V111_DRAFT_STORE, { keyPath: "key" });
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => resolve(null);
            } catch (e) { resolve(null); }
        });
    }

    function buildSanitizedDraftSnapshotV111() {
        const raw = typeof buildBasmaStatePayload === "function" ? buildBasmaStatePayload() : JSON.parse(JSON.stringify(appData));
        delete raw.adminPass;
        Object.values(raw.companies || {}).forEach(c => {
            delete c.deptPasswords;
            delete c.facilityPass;
        });
        return raw;
    }

    window.savePendingDraftToIdbV111 = async function() {
        if (IS_VIP_HR_DEMO || !isLoggedIn) return;
        const key = getDraftKeyV111();
        if (!key) return;
        const db = await openPendingDraftDbV111();
        if (!db) return;
        try {
            const payload = buildSanitizedDraftSnapshotV111();
            await new Promise((resolve) => {
                const tx = db.transaction(V111_DRAFT_STORE, "readwrite");
                tx.objectStore(V111_DRAFT_STORE).put({
                    key,
                    updatedAt: Number(appData.updatedAt) || Date.now(),
                    savedAt: Date.now(),
                    data: payload
                });
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    };

    window.clearPendingDraftFromIdbV111 = async function() {
        const key = getDraftKeyV111();
        const db = await openPendingDraftDbV111();
        if (!db) return;
        try {
            await new Promise((resolve) => {
                const tx = db.transaction(V111_DRAFT_STORE, "readwrite");
                const store = tx.objectStore(V111_DRAFT_STORE);
                if (key) store.delete(key); else store.clear();
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        } catch (e) {}
    };

    window.recoverPendingDraftFromIdbV111 = async function() {
        if (IS_VIP_HR_DEMO || !isLoggedIn) return false;
        const key = getDraftKeyV111();
        if (!key) return false;
        const db = await openPendingDraftDbV111();
        if (!db) return false;
        try {
            const rec = await new Promise((resolve) => {
                const tx = db.transaction(V111_DRAFT_STORE, "readonly");
                const req = tx.objectStore(V111_DRAFT_STORE).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
            });
            if (rec && rec.data && rec.data.companies && Number(rec.updatedAt) > (Number(window._basmaLastServerTs) || 0)) {
                if (typeof smartMergeAllCompanies === "function") {
                    appData.companies = smartMergeAllCompanies(rec.data.companies, appData.companies);
                } else {
                    appData.companies = rec.data.companies;
                }
                appData.updatedAt = Math.max(Date.now(), Number(rec.updatedAt) || 0);
                basmaPendingPush = true;
                if (typeof ensureDataIntegrity === "function") ensureDataIntegrity();
                if (typeof renderAllViews === "function") renderAllViews();
                updatePendingSyncBannerV111(true, "تمت استعادة تعديلات محلية معلّقة من الجلسة السابقة — جاري رفعها للسحابة...");
                window.scheduleBasmaAutoRetryV93(true);
                return true;
            }
        } catch (e) {}
        return false;
    };

    window.hidePendingSyncBannerV111 = function() {
        document.getElementById("v111PendingSyncBanner")?.remove();
    };

    function updatePendingSyncBannerV111(show, msgText = "") {
        let bar = document.getElementById("v111PendingSyncBanner");
        if (!show || IS_VIP_HR_DEMO || !isLoggedIn) {
            if (bar) bar.remove();
            return;
        }
        const safeTxt = (typeof escHtml === "function" ? escHtml(msgText) : String(msgText || "")) || "تعذّر حفظ آخر تعديل على السحابة — تم حفظ نسخة محلية مؤقتة آمنة وستُرفع تلقائياً.";
        if (!bar) {
            bar = document.createElement("div");
            bar.id = "v111PendingSyncBanner";
            bar.className = "no-print";
            bar.style.cssText = "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:99995;background:linear-gradient(135deg,#9f1239,#be123c);color:#ffffff;padding:9px 16px;border-radius:999px;border:2px solid #fbbf24;box-shadow:0 14px 32px rgba(0,0,0,0.45);display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:12px;font-weight:800;max-width:94vw;";
            document.body.appendChild(bar);
        }
        bar.innerHTML = `
            <span>⚠️ ${safeTxt}</span>
            <button type="button" onclick="window.retryPendingSyncNowV111()" style="background:#fbbf24;color:#061326;border:0;border-radius:999px;padding:4px 12px;font-size:11px;font-weight:900;cursor:pointer;">🔄 إعادة المحاولة الآن</button>
        `;
    }

    window.retryPendingSyncNowV111 = async function() {
        if (!isLoggedIn || IS_VIP_HR_DEMO) return;
        updatePendingSyncBannerV111(true, "جاري إعادة محاولة الحفظ على السحابة...");
        const ok = await window.pushToCloud(false, false);
        if (ok) {
            await window.clearPendingDraftFromIdbV111();
            updatePendingSyncBannerV111(false);
        } else {
            updatePendingSyncBannerV111(true, "ما زال السيرفر غير متاح — تعديلاتك محفوظة محلياً بأمان.");
        }
    };

    // 1) ترقية persistData لتكون ذرية وموثوقة مع حفظ تلقائي وإعادة محاولة مضمونة عند انقطاع الشبكة
    if (!IS_VIP_HR_DEMO) {
        window.persistData = async function() {
            appData.isDefaultSeed = false;
            appData.updatedAt = Math.max(Date.now(), (Number(appData.updatedAt) || 0) + 25);
            basmaPendingPush = true;

            if (typeof setSupabaseBadgeStatus === "function") {
                setSupabaseBadgeStatus(true, "⏳ جاري الحفظ والمزامنة...");
            }

            if (typeof renderAllViews === "function") {
                renderAllViews();
            }

            try {
                const activeHandle = (typeof excelHandles !== "undefined") ? excelHandles[appData.activeCompanyId] : null;
                if (activeHandle && typeof syncStyledWorkbookToHandle === "function") {
                    syncStyledWorkbookToHandle(activeHandle).catch(() => {});
                }
            } catch (e) {}

            // حفظ نسخة احتياطية فورية للتعديل المعلّق في IndexedDB (بدون كلمات مرور) قبل الرفع
            await window.savePendingDraftToIdbV111();
            const ok = await window.pushToCloud(true, false);
            if (ok) {
                await window.clearPendingDraftFromIdbV111();
                updatePendingSyncBannerV111(false);
            } else if (window._v77QueuedPush) {
                if (typeof setSupabaseBadgeStatus === "function") {
                    setSupabaseBadgeStatus(true, "⏳ جاري مزامنة التعديل...");
                }
            } else {
                updatePendingSyncBannerV111(true, navigator.onLine
                    ? "تعذّر تأكيد الحفظ السحابي — تعديلاتك محفوظة محلياً بأمان وستُعاد المحاولة تلقائياً."
                    : "لا يوجد اتصال بالإنترنت — تعديلاتك محفوظة محلياً بأمان وستُرفع فور عودة الاتصال.");
                window.scheduleBasmaAutoRetryV93(false);
            }
            return ok;
        };
    }

    // 2) توسيع حارس منع السحب الخلفي لحماية كل نوافذ التعديل والتعديلات المعلقة
    const _v93OrigShouldSkipPull = window.shouldSkipAutoCloudPullV81;
    window.shouldSkipAutoCloudPullV81 = function() {
        if (basmaPendingPush || basmaSbPushing || window._basmaPullInFlight) return true;
        const guardedModals = [
            "deptHeadsModal",
            "cloudModal",
            "newCompanyModal",
            "custodyModal",
            "v89CustodyModal"
        ];
        for (const id of guardedModals) {
            const el = document.getElementById(id);
            if (el && !el.classList.contains("hidden")) return true;
        }
        const adminModal = document.getElementById("v90AdminControlModal");
        if (adminModal && adminModal.classList.contains("open")) return true;

        if (typeof _v93OrigShouldSkipPull === "function") {
            return _v93OrigShouldSkipPull.apply(this, arguments);
        }
        return false;
    };

    // 3) توحيد حلقة المزامنة الخلفية في مؤقت واحد نظيف كل 20 ثانية (دفع المعلّق أولاً، وإلا سحب التحديثات)
    if (window._basmaSmartSyncTimer) {
        clearInterval(window._basmaSmartSyncTimer);
    }
    window._basmaSmartSyncTimer = setInterval(() => {
        if (!isLoggedIn || IS_VIP_HR_DEMO) return;
        if (basmaPendingPush) {
            if (!basmaSbPushing && navigator.onLine) {
                window.pushToCloud(true, false);
            }
            return;
        }
        if (basmaSbPushing || window._basmaPullInFlight) return;
        if (typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()) return;
        window.pullFromCloud(false, false);
    }, 20000);

    // 4) حماية إغلاق الصفحة أو تبديل التطبيق على الموبايل عند وجود تعديلات لم تُرفع بعد
    window.addEventListener("beforeunload", (ev) => {
        if ((basmaPendingPush || basmaSbPushing) && isLoggedIn && !IS_VIP_HR_DEMO) {
            ev.preventDefault();
            ev.returnValue = "يوجد تعديلات قيد الحفظ السحابي — يُفضّل الانتظار لحظة حتى يكتمل الحفظ.";
            return ev.returnValue;
        }
    });

    document.addEventListener("visibilitychange", () => {
        if (!isLoggedIn || IS_VIP_HR_DEMO) return;
        if (document.visibilityState === "hidden") {
            if (basmaPendingPush && !basmaSbPushing && navigator.onLine) {
                window.pushToCloud(true, false);
            }
        } else if (document.visibilityState === "visible") {
            if (basmaPendingPush && !basmaSbPushing && navigator.onLine) {
                window.pushToCloud(true, false);
            } else if (!basmaPendingPush && !basmaSbPushing && !(typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81())) {
                window.pullFromCloud(false, false);
            }
        }
    });

    window.addEventListener("online", () => {
        if (!isLoggedIn || IS_VIP_HR_DEMO) return;
        if (basmaPendingPush) {
            showToast("🌐 عاد الاتصال — جاري حفظ التعديلات المعلّقة على السيرفر...");
            window.scheduleBasmaAutoRetryV93(true);
        }
    });

    window.addEventListener("offline", () => {
        if (isLoggedIn && !IS_VIP_HR_DEMO && typeof setSupabaseBadgeStatus === "function") {
            setSupabaseBadgeStatus(false, "📴 انقطع الإنترنت — سيتم الحفظ فور العودة");
        }
    });

    // 5) تحسين عرض شارة حالة المزامنة لكل قسم في نافذة «👥 رؤساء الأقسام» أيضاً
    window.renderDeptHeadsVaultBadgesV93 = function() {
        try {
            const comp = curComp();
            const syncedSet = window._v93VaultSyncedDepts?.[comp?.id];
            const norm = (s) => String(s || "").trim().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").toLowerCase();
            document.querySelectorAll("#deptHeadsList [data-dept-pass]").forEach(inp => {
                const d = inp.getAttribute("data-dept-pass") || "";
                const card = inp.closest(".rounded-xl");
                const titleEl = card?.querySelector("b.font-title");
                if (!titleEl) return;
                titleEl.querySelectorAll(".v93-vault-pill").forEach(el => el.remove());
                const ok = Boolean(syncedSet && syncedSet.has(norm(d)));
                titleEl.insertAdjacentHTML("beforeend", ok
                    ? ` <span class="v93-vault-pill px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10px] font-black mr-1">🔐 محفوظة بالخزنة</span>`
                    : ` <span class="v93-vault-pill px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-black mr-1">⏳ اضغط حفظ</span>`
                );
            });
        } catch (e) {}
    };

    const _v111OrigCompleteLogin = window.completeUnifiedLogin;
    if (typeof _v111OrigCompleteLogin === "function") {
        window.completeUnifiedLogin = function() {
            const res = _v111OrigCompleteLogin.apply(this, arguments);
            setTimeout(() => window.recoverPendingDraftFromIdbV111(), 450);
            return res;
        };
    }
    const _v111OrigLock = window.lockSystem;
    if (typeof _v111OrigLock === "function") {
        window.lockSystem = async function() {
            updatePendingSyncBannerV111(false);
            await window.clearPendingDraftFromIdbV111();
            return await _v111OrigLock.apply(this, arguments);
        };
    }
})();
