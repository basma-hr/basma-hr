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
            } else {
                retryStepV93 = Math.min(retryStepV93 + 1, RETRY_DELAYS_MS.length - 1);
                window.scheduleBasmaAutoRetryV93(false);
            }
        }, delay);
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

            const ok = await window.pushToCloud(true, false);
            if (!ok) {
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
    const _v93OrigOpenDeptModalForBadge = window.openDeptHeadsModal;
    if (typeof _v93OrigOpenDeptModalForBadge === "function") {
        window.openDeptHeadsModal = function() {
            const res = _v93OrigOpenDeptModalForBadge.apply(this, arguments);
            try {
                const comp = curComp();
                const syncedSet = window._v93VaultSyncedDepts?.[comp?.id];
                const norm = (s) => String(s || "").trim().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").toLowerCase();
                document.querySelectorAll("#deptHeadsList [data-dept-pass]").forEach(inp => {
                    const d = inp.getAttribute("data-dept-pass") || "";
                    const card = inp.closest(".rounded-xl");
                    const titleEl = card?.querySelector("b.font-title");
                    if (!titleEl || titleEl.querySelector(".v93-vault-pill")) return;
                    const ok = Boolean(syncedSet && syncedSet.has(norm(d)));
                    titleEl.insertAdjacentHTML("beforeend", ok
                        ? ` <span class="v93-vault-pill px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10px] font-black mr-1">🔐 محفوظة بالخزنة</span>`
                        : ` <span class="v93-vault-pill px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-black mr-1">⏳ اضغط حفظ</span>`
                    );
                });
            } catch (e) {}
            return res;
        };
    }
})();
