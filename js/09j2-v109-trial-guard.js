// ==================== حزمة الترقية v109: درع الباقة التجريبية (10 موظفين • 15 يوماً) + شريط الترقية ====================
(function initBasmaV109TrialGuard() {
    try {
        // 1) تحديث معايير الباقة التجريبية الافتراضية إلى 10 موظفين / 15 يوماً
        if (typeof V76_PLANS !== "undefined" && V76_PLANS.trial) {
            V76_PLANS.trial.defaultMax = 10;
            V76_PLANS.trial.defaultDays = 15;
            V76_PLANS.trial.label = "تجريبي مجاني (10 موظفين • 15 يوم)";
        }

        function esc109(s) {
            if (typeof window.escapeHtmlV75 === "function") return window.escapeHtmlV75(s);
            return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
        }

        function getCompanyDaysLeftV109(dateStr) {
            const s = String(dateStr || "").trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const end = new Date(s + "T00:00:00");
            return Math.round((end.getTime() - today.getTime()) / 86400000);
        }

        function isTrialOrCappedClientV109() {
            if (typeof IS_VIP_HR_DEMO !== "undefined" && IS_VIP_HR_DEMO) return false;
            if (typeof isLoggedIn === "undefined" || !isLoggedIn) return false;
            if (typeof window.isPlatformOwnerV76 === "function" && window.isPlatformOwnerV76()) return false;
            return true;
        }

        function buildUpgradeWaUrlV109(comp) {
            const msg = `السلام عليكم أستاذ علاء، أرغب بترقية اشتراك منشأتنا على منصة بصمة HR:\n• المنشأة: ${comp?.name || ""}\n• البريد: ${comp?.ownerEmail || ""}\n• الموظفون الحاليون: ${(comp?.employees || []).length}\n• انتهاء التجربة: ${comp?.subscriptionEnd || "—"}`;
            return `https://wa.me/963997811005?text=${encodeURIComponent(msg)}`;
        }

        // 2) شريط حالة الباقة التجريبية + قفل انتهاء المدة / الإيقاف للمشتركين فقط (مع حفظ حق التصدير)
        function renderTrialBannerAndExpiryGateV109() {
            const oldBar = document.getElementById("basmaV109TrialStatusBar");
            const oldGate = document.getElementById("basmaV109ExpiredOverlay");

            if (!isTrialOrCappedClientV109()) {
                oldBar?.remove();
                oldGate?.remove();
                return;
            }

            const comp = typeof curComp === "function" ? curComp() : null;
            if (!comp) return;

            const daysLeft = getCompanyDaysLeftV109(comp.subscriptionEnd);
            const isExpired = daysLeft !== null && daysLeft < 0;
            const isSuspended = comp.status === "suspended";
            const maxEmps = Number(comp.maxEmployees || 0);
            const curCount = (comp.employees || []).length;
            const waUrl = buildUpgradeWaUrlV109(comp);

            // أ) إذا انتهت الـ 15 يوماً أو تم تعليق المنشأة -> شاشة ترقية واضحة دون فقدان البيانات
            if (isExpired || isSuspended) {
                oldBar?.remove();
                if (!oldGate) {
                    const title = isSuspended
                        ? "⏸️ تم تعليق اشتراك المنشأة مؤقتاً"
                        : "⏳ انتهت الفترة التجريبية المجانية (15 يوماً)";
                    const desc = isSuspended
                        ? "حساب منشأتك موقوف مؤقتاً من قبل الإدارة. جميع بياناتك محفوظة بأمان، تواصل معنا لإعادة التفعيل فوراً."
                        : `انتهت صلاحية التجربة المجانية لمنشأة «${comp.name || ""}» بتاريخ (${comp.subscriptionEnd}). جميع بيانات موظفيك ورواتبك محفوظة بأمان تام ويمكنك متابعة العمل فوراً عند ترقية الباقة.`;

                    document.body.insertAdjacentHTML("beforeend", `
                        <div id="basmaV109ExpiredOverlay" dir="rtl" class="no-print"
                            style="position:fixed;inset:0;z-index:99998;background:rgba(4,12,26,0.94);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:18px;">
                            <div style="width:100%;max-width:520px;background:linear-gradient(150deg,#081933,#040e1f);border:2px solid #fbbf24;border-radius:24px;padding:28px 24px;color:#f8fafc;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,0.65);">
                                <div style="font-size:42px;margin-bottom:8px;">${isSuspended ? "⏸️" : "⏳"}</div>
                                <h3 style="font-size:20px;font-weight:900;color:#fde68a;margin-bottom:10px;">${title}</h3>
                                <p style="font-size:13.5px;color:#cbd5e1;line-height:1.8;margin-bottom:20px;">${esc109(desc)}</p>
                                <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-bottom:14px;">
                                    <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-emerald-wa !py-2.5 !px-5 no-underline"><span>💬 ترقية وتفعيل الباقة عبر واتساب</span></a>
                                    <button type="button" onclick="if(typeof downloadInstantJsonBackupV95==='function') downloadInstantJsonBackupV95();" class="btn-lux btn-cyan-glass !py-2.5 !px-4"><span>💾 تنزيل نسخة احتياطية من بياناتي</span></button>
                                </div>
                                <div style="display:flex;justify-content:center;gap:12px;font-size:12px;margin-top:10px;">
                                    <a href="${window.location.protocol === 'file:' ? 'https://basma-hr.com/pricing.html' : './pricing.html'}" ${window.location.protocol === 'file:' ? 'target="_blank" rel="noopener noreferrer"' : ''} style="color:#7dd3fc;font-weight:800;text-decoration:none;">💎 عرض الباقات والأسعار</a>
                                    <span style="opacity:0.4;">•</span>
                                    <button type="button" onclick="if(typeof lockSystem==='function') lockSystem();" style="background:transparent;border:0;color:#fda4af;font-weight:800;cursor:pointer;">🔒 تسجيل الخروج</button>
                                </div>
                            </div>
                        </div>
                    `);
                }
                return;
            }

            oldGate?.remove();

            // ب) عرض شريط العدّ التنازلي الأنيق للباقة التجريبية أو للباقات التي يقترب انتهاؤها
            const showBar = (comp.planType === "trial") || (daysLeft !== null && daysLeft <= 7);
            if (!showBar) {
                oldBar?.remove();
                return;
            }

            const urgent = daysLeft !== null && daysLeft <= 3;
            const daysTxt = daysLeft === null ? "" : (daysLeft === 0 ? "اليوم الأخير!" : `متبقي ${daysLeft} يوم`);
            const capTxt = maxEmps > 0 ? `الموظفون: ${curCount} / ${maxEmps}` : `الموظفون: ${curCount}`;
            const barHtml = `
                <div id="basmaV109TrialStatusBar" dir="rtl" class="no-print"
                    style="background:${urgent ? 'linear-gradient(90deg,#9f1239,#be123c)' : 'linear-gradient(90deg,#082040,#0369a1)'};color:#ffffff;padding:7px 16px;font-size:12px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid #fbbf24;position:relative;z-index:45;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <span style="background:#fbbf24;color:#061326;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:900;">🎁 باقة تجريبية مجانية</span>
                        <span>${esc109(daysTxt)} ${comp.subscriptionEnd ? `(حتى ${esc109(comp.subscriptionEnd)})` : ""}</span>
                        <span style="opacity:0.5;">•</span>
                        <span class="num-mono" style="background:rgba(255,255,255,0.14);padding:2px 9px;border-radius:999px;">👥 ${esc109(capTxt)}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <a href="${window.location.protocol === 'file:' ? 'https://basma-hr.com/pricing.html' : './pricing.html'}" ${window.location.protocol === 'file:' ? 'target="_blank" rel="noopener noreferrer"' : ''} style="color:#fde68a;font-size:11.5px;text-decoration:none;font-weight:800;">عرض الباقات</a>
                        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="background:#16a34a;color:#ffffff;padding:3px 12px;border-radius:999px;font-size:11px;font-weight:900;text-decoration:none;border:1px solid #bbf7d0;">⚡ ترقية الاشتراك الآن</a>
                    </div>
                </div>
            `;
            if (oldBar) oldBar.outerHTML = barHtml;
            else document.body.prepend(new DOMParser().parseFromString(barHtml, "text/html").body.firstElementChild);
        }

        // 3) فرض حد 10 موظفين أيضاً عند استيراد ZKTeco أو Excel
        const _v109OrigApplyZk = window.applyZkHoursToPayroll;
        if (typeof _v109OrigApplyZk === "function") {
            window.applyZkHoursToPayroll = async function() {
                if (isTrialOrCappedClientV109()) {
                    const comp = curComp();
                    const maxEmps = Number(comp?.maxEmployees || 0);
                    if (maxEmps > 0) {
                        const existingIds = new Set((comp.employees || []).map(e => String(e.id).trim()));
                        const selectedIds = Array.from(document.querySelectorAll(".zk-emp-chk:checked")).map(c => String(c.value).trim());
                        const newToAdd = selectedIds.filter(id => !existingIds.has(id)).length;
                        if ((comp.employees || []).length + newToAdd > maxEmps) {
                            alert(`⛔ الحد الأقصى للموظفين في باقتك التجريبية هو (${maxEmps}) موظفين فقط.\nحدد عدداً ضمن الحد المسموح أو تواصل معنا (0997811005) لترقية الباقة.`);
                            return;
                        }
                    }
                }
                return await _v109OrigApplyZk.apply(this, arguments);
            };
        }

        // 4) إضافة رابط «← العودة إلى الصفحة الرئيسية» في شاشة دخول app.html
        function injectBackToPortalLinkOnLogin() {
            const ls = document.getElementById("loginScreen");
            if (!ls || document.getElementById("v109BackToHomePortalLink")) return;
            const formArea = ls.querySelector(".space-y-3, .space-y-2\\.5, form") || ls.querySelector(".lux-card");
            if (!formArea) return;
            formArea.insertAdjacentHTML("beforeend", `
                <div id="v109BackToHomePortalLink" class="pt-3 mt-2 border-t text-center text-xs" style="border-color:rgba(148,163,184,0.22);">
                    <a href="${window.location.protocol === 'file:' ? 'https://basma-hr.com/' : './index.html'}" ${window.location.protocol === 'file:' ? 'target="_blank" rel="noopener noreferrer"' : ''} class="font-bold text-sky-400 hover:underline no-underline">🌐 العودة إلى الصفحة الرئيسية والتسجيل المجاني (15 يوماً)</a>
                </div>
            `);
        }

        const _v109OrigRenderAll = window.renderAllViews;
        if (typeof _v109OrigRenderAll === "function") {
            window.renderAllViews = function() {
                const res = _v109OrigRenderAll.apply(this, arguments);
                renderTrialBannerAndExpiryGateV109();
                return res;
            };
        }
        const _v109OrigUpgradeLogin = window.upgradeLoginScreenV62;
        if (typeof _v109OrigUpgradeLogin === "function") {
            window.upgradeLoginScreenV62 = function() {
                const res = _v109OrigUpgradeLogin.apply(this, arguments);
                setTimeout(injectBackToPortalLinkOnLogin, 40);
                return res;
            };
        }

        setTimeout(() => {
            renderTrialBannerAndExpiryGateV109();
            injectBackToPortalLinkOnLogin();
        }, 350);
    } catch (err) {
        console.error("[Basma v109 Trial Guard]", err);
    }
})();
