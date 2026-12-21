// ==================== حزمة الترقية v106: موجّه الروابط الموحّد + العزل التام لبوابات التوظيف (ATS) والخدمة الذاتية (ESS) ====================
// • يعزل روابط الشواغر (?apply=1&job=...) وروابط الموظفين (?ess=1) 100% عن الموقع الأساسي وشاشة دخول الإدارة
// • يقرأ الشواغر ويستقبل الطلبات مباشرة عبر دوال Supabase المعزولة (بدون الحاجة لتسجيل دخول مدير HR)
// • يمنع رجوع الزائر إلى الموقع الأساسي عند الضغط على «إغلاق» — يعرض شاشة وداع/شواغر معزولة للمنشأة فقط
// • يوحّد بناء جميع روابط المنصة (الرئيسية، Promo، الديمو، الشواغر، الموظفين، الأقسام، المنشآت، الإدخال السريع) بدون أي خلط
(function initBasmaV106LinksRouterAndPublicPortals() {
    try {
        const URL_PARAMS = new URLSearchParams(window.location.search);
        const IS_PUBLIC_APPLY_URL = URL_PARAMS.get("apply") === "1";
        const IS_PUBLIC_ESS_URL = URL_PARAMS.get("ess") === "1";
        const IS_ISOLATED_PUBLIC_PORTAL = IS_PUBLIC_APPLY_URL || IS_PUBLIC_ESS_URL;
        const REQ_COMP_ID = (URL_PARAMS.get("comp") || URL_PARAMS.get("facility") || "").trim();
        const REQ_JOB_ID = (URL_PARAMS.get("job") || "").trim();
        const REQ_STATE_ID = (typeof BASMA_CLIENT_SLUG !== "undefined" && BASMA_CLIENT_SLUG) ? BASMA_CLIENT_SLUG : "main";

        window._v106PublicApplyCtx = null; // { companyId, companyName, platformName, departments, job, openJobs, sqlMissing }
        window._v106EssSession = null;    // { stateId, companyId, companyName, empId, pin, employee, essRequests }

        function esc106(s) {
            if (typeof window.escapeHtmlV75 === "function") return window.escapeHtmlV75(s);
            return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
        }

        function normDigits106(raw) {
            return String(raw ?? "")
                .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
                .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
                .trim();
        }

        function localTodayIso106() {
            const d = new Date();
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        }

        function isJobClosedV106(job) {
            if (!job) return true;
            if (job.status !== "مفتوح") return true;
            const dl = String(job.deadline || "").trim();
            if (dl && /^\d{4}-\d{2}-\d{2}$/.test(dl) && localTodayIso106() > dl) return true;
            return false;
        }

        // ==================== 1) مُولّد الروابط الموحّد النظيف لجميع روابط المنصة (صفر خلط بين المعاملات) ====================
        window.getBasmaCleanBaseUrlV106 = function() {
            try {
                if (window.location.protocol === "file:") {
                    return window.location.href.split("?")[0].split("#")[0];
                }
                const dirPath = (window.location.pathname || "/").replace(/\/(index|app|promo|demo)\.html$/i, "/");
                return window.location.origin + dirPath.replace(/\/?$/, "/") + "app.html";
            } catch (e) {
                return window.location.origin + window.location.pathname;
            }
        };

        window.buildBasmaPortalUrlV106 = function(kind, opts = {}) {
            const appBase = window.getBasmaCleanBaseUrlV106();
            const rootDir = appBase.replace(/(index|app|promo|demo)\.html$/i, "").replace(/\/?$/, "/");
            const base = appBase;
            const slug = (typeof BASMA_CLIENT_SLUG !== "undefined" && BASMA_CLIENT_SLUG) ? BASMA_CLIENT_SLUG : "";
            const cid = String(opts.compId || (typeof curComp === "function" ? curComp()?.id : "") || "").trim();
            const q = new URLSearchParams();

            if (kind === "promo") {
                if (opts.code) q.set("code", String(opts.code).trim().toUpperCase());
                const qs = q.toString();
                return qs ? `${rootDir}?${qs}` : rootDir;
            }
            if (kind === "demo") {
                return `${rootDir}demo.html`;
            }
            if (kind === "main") {
                return slug ? `${appBase}?c=${encodeURIComponent(slug)}` : appBase;
            }

            if (slug) q.set("c", slug);
            if (cid) q.set("comp", cid);

            if (kind === "job") {
                q.set("apply", "1");
                if (opts.jobId) q.set("job", String(opts.jobId).trim());
            } else if (kind === "careers") {
                q.set("apply", "1");
            } else if (kind === "ess") {
                q.set("ess", "1");
            } else if (kind === "dept") {
                if (opts.deptName) q.set("dept", String(opts.deptName).trim());
            } else if (kind === "entry") {
                q.set("mode", "entry");
            }
            // kind === "facility" keeps only c + comp cleanly
            const qs = q.toString();
            return qs ? `${base}?${qs}` : base;
        };

        // توحيد الدوال المستدعاة في بقية ملفات المنصة
        window.getPublicApplyLinkV87 = function(jobId = "") {
            return jobId
                ? window.buildBasmaPortalUrlV106("job", { jobId })
                : window.buildBasmaPortalUrlV106("careers");
        };
        window.getEssPortalLinkV87 = function() {
            return window.buildBasmaPortalUrlV106("ess");
        };

        // ==================== 2) بوابة التوظيف والشواغر العامة المعزولة (?apply=1 & ?apply=1&job=...) ====================
        async function fetchPublicJobsFromSupabaseV106(compId, jobId) {
            if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") {
                return { ok: false, sqlMissing: false, error: "إعدادات الاتصال غير متوفرة" };
            }
            try {
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_public_get_jobs`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({
                        p_state_id: REQ_STATE_ID,
                        p_company_id: compId || "",
                        p_job_id: jobId || ""
                    }),
                    cache: "no-store"
                });
                if (res.status === 404) {
                    return { ok: false, sqlMissing: true };
                }
                const j = await res.json().catch(() => null);
                if (res.ok && j && j.ok) {
                    return {
                        ok: true,
                        companyId: j.company_id || compId || "",
                        companyName: j.company_name || "منصة بصمة",
                        platformName: j.platform_name || "منصة بصمة",
                        departments: Array.isArray(j.departments) ? j.departments : [],
                        job: j.job || null,
                        openJobs: Array.isArray(j.open_jobs) ? j.open_jobs : []
                    };
                }
                return { ok: false, sqlMissing: false, error: j?.error || j?.message || `رمز الخطأ ${res.status}` };
            } catch (e) {
                return { ok: false, sqlMissing: false, networkError: true, error: "تعذر الاتصال بالإنترنت" };
            }
        }

        function renderIsolatedGoodbyeScreenV106(kind, ctx) {
            const screenId = kind === "ess" ? "v87EssPortalScreen" : "v87PublicApplyScreen";
            const compName = ctx?.companyName || "بوابة التوظيف";
            const openJobs = Array.isArray(ctx?.openJobs) ? ctx.openJobs : [];
            const esc = esc106;
            document.getElementById(screenId)?.remove();

            // محاولة إغلاق التبويب إن كان المتصفح يسمح بذلك، مع عرض شاشة وداع معزولة تماماً (لا تعرض الموقع الأساسي أبداً!)
            try { window.close(); } catch (e) {}

            document.body.insertAdjacentHTML("beforeend", `
                <div id="${screenId}">
                    <div class="max-w-lg mx-auto mt-12 v88-closed-job-card space-y-4">
                        <div class="flex justify-center"><span class="basma-oval-emblem">${typeof BASMA_OVAL_FP_SVG !== "undefined" ? BASMA_OVAL_FP_SVG : "🛡️"}</span></div>
                        <span class="v87-stage-pill v87-st-green">✅ تم إغلاق النموذج بنجاح</span>
                        <h2 class="font-title text-xl font-black text-sky-900">شكراً لزيارتك بوابة ${esc(compName)}</h2>
                        <p class="text-sm font-bold leading-relaxed opacity-85">
                            يمكنك الآن إغلاق نافذة المتصفح بأمان، أو تصفّح الشواغر المفتوحة لدى <b>${esc(compName)}</b> أدناه.
                        </p>
                        <div class="flex flex-wrap items-center justify-center gap-2 pt-2">
                            ${openJobs.length ? `<button type="button" onclick="openV87PublicApplyScreen('')" class="btn-lux btn-azure-primary !py-2 !px-5 !text-xs"><span>📋 استعراض الشواغر المتاحة (${openJobs.length})</span></button>` : ""}
                            ${REQ_JOB_ID ? `<button type="button" onclick="openV87PublicApplyScreen('${esc(REQ_JOB_ID)}')" class="btn-lux btn-dark-lux !py-2 !px-5 !text-xs"><span>↩️ العودة إلى صفحة الشاغر</span></button>` : ""}
                        </div>
                    </div>
                </div>
            `);
        }

        window.closeV106PublicApplyScreen = function() {
            if (!IS_PUBLIC_APPLY_URL) {
                // وضع المعاينة من داخل لوحة الإدارة -> إغلاق عادي والعودة للوحة الإدارة
                document.getElementById("v87PublicApplyScreen")?.remove();
                return;
            }
            // رابط عام خارجي -> عزل تام: لا نكشف الموقع الأساسي أو شاشة دخول HR أبداً!
            renderIsolatedGoodbyeScreenV106("apply", window._v106PublicApplyCtx || {});
        };

        function showPublicPortalLoaderV106(titleTxt) {
            document.getElementById("v87PublicApplyScreen")?.remove();
            document.getElementById("v87EssPortalScreen")?.remove();
            const id = IS_PUBLIC_ESS_URL ? "v87EssPortalScreen" : "v87PublicApplyScreen";
            document.body.insertAdjacentHTML("beforeend", `
                <div id="${id}">
                    <div class="max-w-md mx-auto mt-16 lux-card p-8 text-center space-y-3 border-2 border-sky-500">
                        <div class="flex justify-center"><span class="basma-oval-emblem">${typeof BASMA_OVAL_FP_SVG !== "undefined" ? BASMA_OVAL_FP_SVG : "🛡️"}</span></div>
                        <div class="font-title font-black text-base text-sky-800">⏳ ${esc106(titleTxt)}</div>
                        <div class="text-xs font-bold opacity-70">جاري تحميل البيانات المعزولة بأمان...</div>
                    </div>
                </div>
            `);
        }

        window.openV87PublicApplyScreen = async function(preJobId = "") {
            const esc = esc106;
            const lockedId = String(preJobId || "").trim();
            let compId = "", compName = "منصة بصمة", depts = [], openJobs = [], lockedJob = null;

            if (IS_PUBLIC_APPLY_URL) {
                // رابط عام خارجي: نجلب البيانات الحقيقية من Supabase عبر RPC المعزول (بدون الحاجة لتسجيل دخول HR)
                showPublicPortalLoaderV106("جاري فتح بوابة التوظيف...");
                const remote = await fetchPublicJobsFromSupabaseV106(REQ_COMP_ID, lockedId);

                if (remote.sqlMissing) {
                    document.getElementById("v87PublicApplyScreen")?.remove();
                    document.body.insertAdjacentHTML("beforeend", `
                        <div id="v87PublicApplyScreen">
                            <div class="max-w-lg mx-auto mt-12 v88-closed-job-card space-y-4">
                                <div class="text-4xl">⚙️</div>
                                <h2 class="font-title text-lg font-black text-amber-800">بوابة التوظيف قيد التفعيل</h2>
                                <p class="text-xs font-bold leading-relaxed opacity-85">
                                    يرجى من مسؤول المنصة تنفيذ ملف <b>08_basma_v106_public_links_isolated_rpcs.sql</b> مرة واحدة في Supabase لتفعيل الروابط العامة المعزولة.
                                </p>
                            </div>
                        </div>
                    `);
                    return;
                }

                if (!remote.ok) {
                    document.getElementById("v87PublicApplyScreen")?.remove();
                    document.body.insertAdjacentHTML("beforeend", `
                        <div id="v87PublicApplyScreen">
                            <div class="max-w-lg mx-auto mt-12 v88-closed-job-card space-y-4">
                                <div class="text-4xl">⚠️</div>
                                <h2 class="font-title text-lg font-black text-rose-700">تعذر تحميل صفحة التوظيف حالياً</h2>
                                <p class="text-xs font-bold opacity-80">${esc(remote.error || "يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً")}</p>
                                <button type="button" onclick="openV87PublicApplyScreen('${esc(lockedId)}')" class="btn-lux btn-azure-primary !py-2 !px-5 !text-xs"><span>🔄 إعادة المحاولة</span></button>
                            </div>
                        </div>
                    `);
                    return;
                }

                window._v106PublicApplyCtx = remote;
                compId = remote.companyId;
                compName = remote.companyName;
                depts = remote.departments;
                openJobs = remote.openJobs;
                lockedJob = remote.job;
                document.title = lockedJob ? `التقديم على شاغر ${lockedJob.title} — ${compName}` : `بوابة التوظيف — ${compName}`;
            } else {
                // وضع المعاينة من داخل لوحة مدير الـ HR
                const comp = typeof ensureV87StrategicData === "function" ? ensureV87StrategicData() : curComp();
                const allJobs = comp?.atsJobs || [];
                compId = comp?.id || "";
                compName = comp?.name || "منصة بصمة";
                depts = Object.keys(comp?.departments || {});
                openJobs = allJobs.filter(j => !isJobClosedV106(j));
                lockedJob = lockedId ? allJobs.find(j => String(j.id) === lockedId) : null;
                window._v106PublicApplyCtx = { companyId: compId, companyName: compName, departments: depts, job: lockedJob, openJobs };
            }

            document.getElementById("v87PublicApplyScreen")?.remove();

            // الحالة 1: الرابط مخصّص لشاغر محدد والشاغر مغلق فعلياً أو منتهي أو محذوف
            if (lockedId && (!lockedJob || isJobClosedV106(lockedJob))) {
                const jobNameTxt = lockedJob ? `«${esc(lockedJob.title)}»` : "هذا الشاغر الوظيفي";
                document.body.insertAdjacentHTML("beforeend", `
                    <div id="v87PublicApplyScreen">
                        <div class="max-w-xl mx-auto mt-10 v88-closed-job-card space-y-4">
                            <div class="flex justify-center"><span class="basma-oval-emblem">${typeof BASMA_OVAL_FP_SVG !== "undefined" ? BASMA_OVAL_FP_SVG : "🛡️"}</span></div>
                            <span class="v87-stage-pill v87-st-amber">💐 شكراً لزيارتك واهتمامك</span>
                            <h2 class="font-title text-xl font-black text-sky-900">انتهى التقديم على شاغر ${jobNameTxt}</h2>
                            <p class="text-sm font-bold leading-relaxed opacity-90">
                                أهلاً بك في <b>${esc(compName)}</b> 🤍<br>
                                نعتذر منك بلطف، لقد اكتمل استقبال الطلبات وانتهت فترة التقديم على شاغر <b>${jobNameTxt}</b> في الوقت الحالي.
                            </p>
                            <div class="p-4 rounded-2xl border border-sky-200 bg-sky-50/70 text-xs font-extrabold text-sky-950 leading-relaxed">
                                نقدّر وقتك وطموحك وشغفك بالانضمام إلى فريقنا؛ أبوابنا تبقى دائماً مفتوحة للكفاءات المميزة في الفرص القادمة.
                                نتمنى لك كل التوفيق والنجاح والتألّق في مسيرتك المهنية! 🌟
                            </div>
                            ${openJobs.length ? `
                            <div class="pt-3 border-t space-y-2.5 text-right" style="border-color:var(--border-col);">
                                <div class="text-xs font-black text-sky-800 text-center">✨ توجد شواغر أخرى متاحة حالياً في ${esc(compName)}:</div>
                                <div class="space-y-2">
                                    ${openJobs.map(oj => `
                                        <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                            <div class="text-xs">
                                                <b class="text-sky-800">${esc(oj.title)}</b>
                                                <div class="text-[10.5px] opacity-75">🏢 ${esc(oj.mainDept)} • 🕒 ${esc(oj.shift || "دوام كامل")}${oj.location ? " • 📍 " + esc(oj.location) : ""}</div>
                                            </div>
                                            <button type="button" onclick="openV87PublicApplyScreen('${esc(oj.id)}')" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>التقديم على هذا الشاغر ⬅️</span></button>
                                        </div>
                                    `).join("")}
                                </div>
                            </div>` : ""}
                            <div class="pt-2">
                                <button type="button" onclick="closeV106PublicApplyScreen()" class="btn-lux btn-dark-lux !py-1.5 !px-5 !text-xs"><span>${IS_PUBLIC_APPLY_URL ? "إغلاق الصفحة" : "✕ العودة للوحة الإدارة"}</span></button>
                            </div>
                        </div>
                    </div>
                `);
                return;
            }

            // الحالة 2: شاغر مفتوح محدد أو بوابة كل الشواغر للمنشأة
            const isLockedOpen = Boolean(lockedJob);
            const jobDetailsCard = isLockedOpen ? `
                <div class="v88-job-hero-card space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="px-3 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/25 border border-emerald-300/70">🟢 شاغر مفتوح للتقديم الآن</span>
                        ${lockedJob.deadline ? `<span class="text-[11px] font-black text-amber-200">⏳ آخر موعد: <span class="num-mono">${esc(lockedJob.deadline)}</span></span>` : ""}
                    </div>
                    <div>
                        <h2 class="font-title text-xl font-black">${esc(lockedJob.title)}</h2>
                        <p class="text-xs opacity-85 mt-0.5">${esc(compName)} — قسم ${esc(lockedJob.mainDept)}${lockedJob.subDept ? " (" + esc(lockedJob.subDept) + ")" : ""}</p>
                    </div>
                    <div class="v88-job-meta-grid">
                        <div class="v88-job-meta-pill">🏢 القسم: ${esc(lockedJob.mainDept)}</div>
                        <div class="v88-job-meta-pill">🕒 الوردية: ${esc(lockedJob.shift || "دوام كامل")}</div>
                        <div class="v88-job-meta-pill">👥 العدد المطلوب: ${lockedJob.neededCount || 1}</div>
                        ${lockedJob.location ? `<div class="v88-job-meta-pill">📍 الموقع: ${esc(lockedJob.location)}</div>` : ""}
                        ${lockedJob.salaryRange ? `<div class="v88-job-meta-pill">💰 الراتب: ${esc(lockedJob.salaryRange)}</div>` : ""}
                    </div>
                    ${lockedJob.description ? `<div class="text-xs bg-white/10 rounded-xl p-2.5 leading-relaxed"><b class="text-amber-200">📝 الوصف والمهام:</b> ${esc(lockedJob.description)}</div>` : ""}
                    ${lockedJob.requirements ? `<div class="text-xs bg-white/10 rounded-xl p-2.5 leading-relaxed"><b class="text-sky-200">✅ الشروط والمؤهلات:</b> ${esc(lockedJob.requirements)}</div>` : ""}
                    ${lockedJob.benefits ? `<div class="text-xs bg-white/10 rounded-xl p-2.5 leading-relaxed"><b class="text-emerald-200">🎁 المزايا المقدّمة:</b> ${esc(lockedJob.benefits)}</div>` : ""}
                </div>
            ` : "";

            document.body.insertAdjacentHTML("beforeend", `
                <div id="v87PublicApplyScreen">
                    <div class="max-w-2xl mx-auto mt-4 lux-card p-5 md:p-6 space-y-4 border-2 border-sky-500 text-right">
                        <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color:var(--border-col);">
                            <div class="flex items-center gap-2.5">
                                <span class="basma-oval-emblem sm-emblem">${typeof BASMA_OVAL_FP_SVG !== "undefined" ? BASMA_OVAL_FP_SVG : "🛡️"}</span>
                                <div>
                                    <div class="text-base font-black text-sky-800">${isLockedOpen ? "🎯 طلب توظيف: " + esc(lockedJob.title) : "🎯 بوابة التوظيف — " + esc(compName)}</div>
                                    <div class="text-[11px] font-bold opacity-75">أهلاً بك في ${esc(compName)}! عبّئ بياناتك بدقة ليصل طلبك مباشرة إلى إدارة الموارد البشرية</div>
                                </div>
                            </div>
                            <button type="button" onclick="closeV106PublicApplyScreen()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-xs"><span>${IS_PUBLIC_APPLY_URL ? "✕ إغلاق" : "✕ عودة للوحة"}</span></button>
                        </div>

                        ${jobDetailsCard}

                        <div id="v87PubApplyForm" class="space-y-3 text-xs">
                            ${isLockedOpen
                                ? `<input type="hidden" id="v87_pubJob" value="${esc(lockedJob.id)}">`
                                : `<div>
                                    <label class="block font-extrabold mb-1">📋 اختر الشاغر المطلوب:</label>
                                    <select id="v87_pubJob" class="w-full lux-input font-extrabold">
                                        ${openJobs.length
                                            ? openJobs.map(j => `<option value="${esc(j.id)}">${esc(j.title)} — قسم ${esc(j.mainDept)} (${esc(j.shift || "دوام كامل")})</option>`).join("")
                                            : `<option value="">تقديم طلب توظيف عام (قائمة الانتظار)</option>`
                                        }
                                    </select>
                                   </div>
                                   ${!openJobs.length ? `<div><label class="block font-bold mb-1">القسم المطلوب:</label><select id="v87_pubDept" class="w-full lux-input font-bold">${(depts.length ? depts : ["عام"]).map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}</select></div>` : ""}`
                            }

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                <div><label class="block font-extrabold mb-1">👤 الاسم الثلاثي الكامل *:</label><input type="text" id="v87_pubName" placeholder="اكتب اسمك الثلاثي الكامل..." class="w-full lux-input font-bold"></div>
                                <div><label class="block font-extrabold mb-1">📱 رقم الهاتف (واتساب) *:</label><input type="text" id="v87_pubPhone" placeholder="09XXXXXXXX" dir="ltr" class="w-full lux-input num-mono text-center font-bold"></div>
                            </div>

                            <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                                <div><label class="block font-extrabold mb-1">🎂 العمر *:</label><input type="number" id="v87_pubAge" min="15" max="70" placeholder="مثال: 24" class="w-full lux-input num-mono text-center font-bold"></div>
                                <div><label class="block font-extrabold mb-1">👤 الجنس:</label><select id="v87_pubGender" class="w-full lux-input font-bold"><option value="ذكر">ذكر</option><option value="أنثى">أنثى</option></select></div>
                                <div><label class="block font-extrabold mb-1">💍 الحالة الاجتماعية:</label><select id="v87_pubMarital" class="w-full lux-input font-bold"><option value="عازب">عازب / عزباء</option><option value="متزوج">متزوج / متزوجة</option></select></div>
                                <div><label class="block font-extrabold mb-1">🎓 المؤهل العلمي:</label><select id="v87_pubEdu" class="w-full lux-input font-bold"><option>ثانوي</option><option>إعدادي</option><option>معهد متوسط</option><option>جامعي</option><option>تدريب مهني</option><option>دراسات عليا</option><option>أخرى</option></select></div>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                <div><label class="block font-extrabold mb-1">📍 مكان السكن / العنوان *:</label><input type="text" id="v87_pubAddr" placeholder="المدينة — الحي..." class="w-full lux-input font-bold"></div>
                                <div><label class="block font-extrabold mb-1">💼 سنوات الخبرة:</label><select id="v87_pubExpY" class="w-full lux-input font-bold"><option>بدون خبرة</option><option>أقل من سنة</option><option>1 - 2 سنة</option><option>3 - 5 سنوات</option><option>أكثر من 5 سنوات</option></select></div>
                                <div><label class="block font-extrabold mb-1">💰 الراتب المتوقع (اختياري):</label><input type="text" id="v87_pubExpSal" placeholder="مثال: 1500000" class="w-full lux-input num-mono text-center font-bold"></div>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                <div><label class="block font-extrabold mb-1">⚡ متى يمكنك المباشرة بالعمل؟</label><select id="v87_pubAvail" class="w-full lux-input font-bold"><option>فوري</option><option>خلال أسبوع</option><option>خلال أسبوعين</option><option>خلال شهر</option></select></div>
                                <div><label class="block font-extrabold mb-1">🕒 الوردية المناسبة لك:</label><select id="v87_pubShift" class="w-full lux-input font-bold"><option>مرن / أي وردية</option><option>دوام كامل</option><option>وردية صباحية</option><option>وردية مسائية</option><option>مناوبات</option></select></div>
                            </div>

                            <div><label class="block font-extrabold mb-1">🛠️ الخبرات العملية السابقة والمهارات:</label><textarea id="v87_pubExp" rows="3" placeholder="اذكر أماكن عملك السابقة، مهاراتك، وأي شهادات مهنية أو صحية لديك..." class="w-full lux-input !h-auto py-2"></textarea></div>
                            <div><label class="block font-bold mb-1">💬 نبذة قصيرة عنك أو ملاحظات إضافية (اختياري):</label><input type="text" id="v87_pubNote" placeholder="أي معلومة إضافية تحب مشاركتها مع الإدارة..." class="w-full lux-input"></div>

                            <button type="button" id="v106SubmitPubAppBtn" onclick="submitV87PublicApplication()" class="w-full btn-lux btn-azure-primary !py-3 !text-sm"><span>📤 إرسال طلب التوظيف الآن</span></button>
                        </div>
                    </div>
                </div>
            `);
        };

        window.submitV87PublicApplication = async function() {
            const esc = esc106;
            const name = (document.getElementById("v87_pubName")?.value || "").trim();
            const phone = (document.getElementById("v87_pubPhone")?.value || "").trim();
            const addr = (document.getElementById("v87_pubAddr")?.value || "").trim();
            if (!name || !phone) { alert("⚠️ يرجى إدخال الاسم الثلاثي الكامل ورقم الهاتف!"); return; }

            const jobId = (document.getElementById("v87_pubJob")?.value || "").trim();
            const ctx = window._v106PublicApplyCtx || {};
            const btn = document.getElementById("v106SubmitPubAppBtn");
            if (btn) { btn.disabled = true; btn.innerHTML = "<span>⏳ جاري إرسال طلبك إلى إدارة الموارد البشرية...</span>"; }

            const applicantPayload = {
                name,
                phone,
                mainDept: document.getElementById("v87_pubDept")?.value || "",
                age: Number(document.getElementById("v87_pubAge")?.value) || "",
                gender: document.getElementById("v87_pubGender")?.value || "ذكر",
                maritalStatus: document.getElementById("v87_pubMarital")?.value || "عازب",
                education: document.getElementById("v87_pubEdu")?.value || "",
                address: addr,
                expYears: document.getElementById("v87_pubExpY")?.value || "",
                expectedSalary: (document.getElementById("v87_pubExpSal")?.value || "").trim(),
                availability: document.getElementById("v87_pubAvail")?.value || "فوري",
                preferredShift: document.getElementById("v87_pubShift")?.value || "مرن / أي وردية",
                experience: (document.getElementById("v87_pubExp")?.value || "").trim(),
                notes: (document.getElementById("v87_pubNote")?.value || "").trim()
            };

            try {
                if (IS_PUBLIC_APPLY_URL || (!IS_VIP_HR_DEMO && !isLoggedIn)) {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_public_submit_application`, {
                        method: "POST",
                        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                        body: JSON.stringify({
                            p_state_id: REQ_STATE_ID,
                            p_company_id: ctx.companyId || REQ_COMP_ID || "",
                            p_job_id: jobId,
                            p_applicant: applicantPayload
                        }),
                        cache: "no-store"
                    });
                    const j = await res.json().catch(() => null);
                    if (res.status === 404) {
                        alert("⚠️ تعذر إرسال الطلب: يرجى من مسؤول المنصة تشغيل ملف 08_basma_v106_public_links_isolated_rpcs.sql في Supabase.");
                        if (btn) { btn.disabled = false; btn.innerHTML = "<span>📤 إرسال طلب التوظيف الآن</span>"; }
                        return;
                    }
                    if (!res.ok || !j || !j.ok) {
                        if (j?.closed) {
                            window.openV87PublicApplyScreen(jobId);
                            return;
                        }
                        alert("⚠️ " + (j?.error || "تعذر إرسال الطلب — يرجى المحاولة مرة أخرى"));
                        if (btn) { btn.disabled = false; btn.innerHTML = "<span>📤 إرسال طلب التوظيف الآن</span>"; }
                        return;
                    }

                    const box = document.getElementById("v87PubApplyForm");
                    if (box) {
                        box.innerHTML = `
                            <div class="p-6 text-center space-y-3">
                                <div class="text-5xl">🎉</div>
                                <h4 class="font-title font-black text-lg text-emerald-700">تم استلام طلبك بنجاح!</h4>
                                <p class="font-bold text-sm">شكراً جزيلاً لك <b>${esc(name)}</b> على تقديمك لشاغر <b>${esc(j.job_title || "التوظيف العام")}</b>.</p>
                                <div class="inline-block px-4 py-1.5 rounded-full bg-sky-100 border border-sky-300 text-sky-900 font-black">رقم الطلب المرجعي: <span class="num-mono">${esc(j.ref_code)}</span></div>
                                <p class="text-xs opacity-80 leading-relaxed">وصل طلبك مباشرة إلى إدارة الموارد البشرية في <b>${esc(j.company_name || ctx.companyName || "المنشأة")}</b> وسيتم التواصل معك عبر هاتفك عند التطابق. نتمنى لك كل التوفيق! 💐</p>
                                <div class="pt-2">
                                    <button type="button" onclick="closeV106PublicApplyScreen()" class="btn-lux btn-dark-lux !py-2 !px-6 !text-xs"><span>إغلاق الصفحة</span></button>
                                </div>
                            </div>
                        `;
                    }
                    return;
                }

                // وضع المعاينة من داخل لوحة HR (أو الديمو)
                const comp = typeof ensureV87StrategicData === "function" ? ensureV87StrategicData() : curComp();
                const job = (comp.atsJobs || []).find(j => String(j.id) === String(jobId));
                if (job && isJobClosedV106(job)) {
                    window.openV87PublicApplyScreen(job.id);
                    return;
                }
                const refCode = "ATS-" + String(Date.now()).slice(-5);
                comp.atsApplicants.unshift({
                    id: "app_" + Date.now(),
                    jobId: job?.id || "",
                    jobTitle: job?.title || "تقديم عام",
                    mainDept: job?.mainDept || applicantPayload.mainDept || Object.keys(comp.departments || {})[0] || "عام",
                    subDept: job?.subDept || "عام",
                    ...applicantPayload,
                    notes: (applicantPayload.notes ? applicantPayload.notes + " — " : "") + `تقديم إلكتروني (${refCode})`,
                    stage: "جديد",
                    interviewScore: 0,
                    interviewNote: "",
                    appliedAt: localTodayIso106(),
                    convertedEmpId: ""
                });
                await persistData();
                const box = document.getElementById("v87PubApplyForm");
                if (box) {
                    box.innerHTML = `
                        <div class="p-6 text-center space-y-3">
                            <div class="text-5xl">🎉</div>
                            <h4 class="font-title font-black text-lg text-emerald-700">تم حفظ طلب المعاينة بنجاح!</h4>
                            <div class="inline-block px-4 py-1.5 rounded-full bg-sky-100 border border-sky-300 text-sky-900 font-black">رقم الطلب: <span class="num-mono">${refCode}</span></div>
                            <div class="pt-2">
                                <button type="button" onclick="closeV106PublicApplyScreen()" class="btn-lux btn-azure-primary !py-2 !px-6 !text-xs"><span>العودة للوحة التوظيف</span></button>
                            </div>
                        </div>
                    `;
                }
            } catch (err) {
                alert("⚠️ تعذر الاتصال بالسيرفر — تحقق من الإنترنت وحاول مرة أخرى");
                if (btn) { btn.disabled = false; btn.innerHTML = "<span>📤 إرسال طلب التوظيف الآن</span>"; }
            }
        };

        // ==================== 3) بوابة الخدمة الذاتية للموظف المعزولة (?ess=1) عبر RPC الآمن ====================
        const _v106OrigOpenEssLogin = window.openV87EssLoginModal;
        window.openV87EssLoginModal = function() {
            const esc = esc106;
            const compName = window._v106EssSession?.companyName || (isLoggedIn ? curComp()?.name : "") || "بوابة الخدمة الذاتية للموظفين";
            document.getElementById("v87EssPortalScreen")?.remove();
            document.body.insertAdjacentHTML("beforeend", `
                <div id="v87EssPortalScreen">
                    <div class="max-w-md mx-auto mt-10 lux-card p-6 space-y-4 border-2 border-sky-500 text-right">
                        <div class="flex items-center justify-between pb-3 border-b" style="border-color:var(--border-col);">
                            <div class="flex items-center gap-2.5">
                                <span class="basma-oval-emblem sm-emblem">${typeof BASMA_OVAL_FP_SVG !== "undefined" ? BASMA_OVAL_FP_SVG : "🛡️"}</span>
                                <div>
                                    <div class="text-base font-black text-sky-800">👤 بوابة الموظف (الخدمة الذاتية ESS)</div>
                                    <div class="text-[11px] font-bold opacity-75">${esc(compName)}</div>
                                </div>
                            </div>
                            ${!IS_PUBLIC_ESS_URL ? `<button type="button" onclick="closeV87EssPortal()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-xs">✕ إغلاق</button>` : ""}
                        </div>
                        <div class="space-y-3 text-xs">
                            <div>
                                <label class="block font-extrabold mb-1">🔢 الرقم الوظيفي (ID) *:</label>
                                <input type="text" id="v87_essLoginId" inputmode="numeric" dir="ltr" placeholder="مثال: 1001" class="w-full lux-input num-mono text-center font-black !h-11" onkeydown="if(event.key==='Enter') document.getElementById('v87_essLoginPin')?.focus()">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">🔑 رمز الدخول الشخصي (PIN) *:</label>
                                <input type="password" id="v87_essLoginPin" inputmode="numeric" dir="ltr" placeholder="أدخل رمز PIN..." class="w-full lux-input num-mono text-center font-black !h-11" onkeydown="if(event.key==='Enter') attemptV87EssLogin()">
                                <p class="text-[10.5px] font-bold opacity-70 mt-1">💡 الرمز الافتراضي هو آخر 4 أرقام من هاتفك المسجّل لدى الإدارة (أو 1234).</p>
                            </div>
                            <p id="v87_essLoginErr" class="hidden text-center text-rose-600 font-black"></p>
                            <button type="button" id="v106EssLoginBtn" onclick="attemptV87EssLogin()" class="w-full btn-lux btn-azure-primary !py-3 !text-sm"><span>🔓 دخول إلى بوابتي الوظيفية</span></button>
                        </div>
                    </div>
                </div>
            `);
            setTimeout(() => document.getElementById("v87_essLoginId")?.focus(), 60);
        };

        function hydrateSingleEssCompanyIntoAppDataV106(payload) {
            const cid = payload.company_id;
            appData.companies = appData.companies || {};
            appData.companies[cid] = {
                ...(appData.companies[cid] || {}),
                id: cid,
                name: payload.company_name || "منصة بصمة",
                departments: appData.companies[cid]?.departments || { [payload.employee?.mainDept || "عام"]: [payload.employee?.subDept || "عام"] },
                employees: [payload.employee],
                essRequests: Array.isArray(payload.ess_requests) ? payload.ess_requests : [],
                trainingRecords: Array.isArray(payload.training_records) ? payload.training_records : [],
                performanceReviews: Array.isArray(payload.performance_reviews) ? payload.performance_reviews : []
            };
            appData.activeCompanyId = cid;
        }

        const _v106OrigAttemptEss = window.attemptV87EssLogin;
        window.attemptV87EssLogin = async function() {
            const id = normDigits106(document.getElementById("v87_essLoginId")?.value);
            const pin = normDigits106(document.getElementById("v87_essLoginPin")?.value);
            const err = document.getElementById("v87_essLoginErr");
            const btn = document.getElementById("v106EssLoginBtn");
            if (!id || !pin) {
                if (err) { err.innerText = "⚠️ يرجى إدخال الرقم الوظيفي ورمز PIN!"; err.classList.remove("hidden"); }
                return;
            }
            if (err) err.classList.add("hidden");

            // إذا كان دخولاً عاماً عبر ?ess=1 أو غير مسجل دخول HR -> نستخدم RPC المعزول basma_ess_login_get_profile
            if (IS_PUBLIC_ESS_URL || (!isLoggedIn && !IS_VIP_HR_DEMO)) {
                if (btn) { btn.disabled = true; btn.innerHTML = "<span>⏳ جاري التحقق وجلب ملفك الوظيفي...</span>"; }
                try {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_ess_login_get_profile`, {
                        method: "POST",
                        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                        body: JSON.stringify({
                            p_state_id: REQ_STATE_ID,
                            p_company_id: REQ_COMP_ID || appData.activeCompanyId || "",
                            p_emp_id: id,
                            p_pin: pin
                        }),
                        cache: "no-store"
                    });
                    if (res.status === 404) {
                        if (err) { err.innerText = "⚠️ يرجى من مسؤول المنصة تشغيل ملف 08_basma_v106_public_links_isolated_rpcs.sql في Supabase."; err.classList.remove("hidden"); }
                        return;
                    }
                    const j = await res.json().catch(() => null);
                    if (!res.ok || !j || !j.ok || !j.employee) {
                        if (err) { err.innerText = j?.error || "❌ الرقم الوظيفي أو رمز PIN غير صحيح!"; err.classList.remove("hidden"); }
                        return;
                    }
                    window._v106EssSession = {
                        stateId: REQ_STATE_ID,
                        companyId: j.company_id,
                        companyName: j.company_name,
                        empId: id,
                        pin: pin,
                        employee: j.employee,
                        essRequests: j.ess_requests || []
                    };
                    hydrateSingleEssCompanyIntoAppDataV106(j);
                    window.v87EssLoggedEmpId = j.employee.id;
                    window.v88EssActiveTab = "attendance";
                    window.v88EssSelectedMonth = "";
                    document.title = `بوابة الموظف: ${j.employee.name} — ${j.company_name}`;
                    window.renderV87EssPortalBody();
                } catch (e) {
                    if (err) { err.innerText = "⚠️ تعذر الاتصال بالسيرفر — تحقق من الإنترنت"; err.classList.remove("hidden"); }
                } finally {
                    if (btn) { btn.disabled = false; btn.innerHTML = "<span>🔓 دخول إلى بوابتي الوظيفية</span>"; }
                }
                return;
            }

            if (typeof _v106OrigAttemptEss === "function") {
                return await _v106OrigAttemptEss.apply(this, arguments);
            }
        };

        const _v106OrigRefreshEss = window.refreshV88EssCloudData;
        window.refreshV88EssCloudData = async function() {
            if (window._v106EssSession) {
                showToast("🔄 جاري تحديث ساعات دوامك وطلباتك من السيرفر...");
                try {
                    const s = window._v106EssSession;
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_ess_login_get_profile`, {
                        method: "POST",
                        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                        body: JSON.stringify({ p_state_id: s.stateId, p_company_id: s.companyId, p_emp_id: s.empId, p_pin: s.pin }),
                        cache: "no-store"
                    });
                    const j = await res.json().catch(() => null);
                    if (res.ok && j && j.ok && j.employee) {
                        hydrateSingleEssCompanyIntoAppDataV106(j);
                        window.renderV87EssPortalBody();
                        showToast("✅ تم تحديث بياناتك بنجاح");
                        return;
                    }
                } catch (e) {}
                showToast("⚠️ تعذر التحديث حالياً");
                return;
            }
            if (typeof _v106OrigRefreshEss === "function") return await _v106OrigRefreshEss.apply(this, arguments);
        };

        const _v106OrigSubmitEss = window.submitV87EssRequest;
        window.submitV87EssRequest = async function() {
            if (window._v106EssSession) {
                const s = window._v106EssSession;
                const emp = s.employee;
                const type = document.getElementById("v87_essReqType")?.value || "إجازة";
                const reason = (document.getElementById("v87_essReqReason")?.value || "").trim();
                let details = "", amount = 0, leaveMode = "", leaveAmount = 0;

                if (type === "إجازة") {
                    leaveMode = document.getElementById("v87_essLvMode")?.value || "يومي";
                    leaveAmount = Number(document.getElementById("v87_essLvAmt")?.value) || 0;
                    if (leaveAmount <= 0) { alert("يرجى إدخال مدة الإجازة!"); return; }
                    details = `${leaveAmount} ${leaveMode === "ساعي" ? "ساعة" : "يوم"}`;
                } else if (type === "سلفة") {
                    amount = Number(document.getElementById("v87_essAdvAmt")?.value) || 0;
                    if (amount <= 0) { alert("يرجى إدخال مبلغ السلفة المطلوب!"); return; }
                    details = `${amount.toLocaleString()} ${emp.currency || "ل.س قديم"}`;
                } else if (type === "تصحيح بصمة") {
                    const pDate = (document.getElementById("v87_essPunchDate")?.value || "").trim();
                    const pTime = (document.getElementById("v87_essPunchTime")?.value || "").trim();
                    if (!pDate) { alert("يرجى تحديد تاريخ البصمة الناقصة!"); return; }
                    details = `تاريخ ${pDate}${pTime ? " — " + pTime : ""}`;
                } else {
                    details = "طلب رسمي لشهادة عمل / بيان راتب";
                }

                showToast("⏳ جاري إرسال طلبك إلى رئيس القسم وإدارة الموارد البشرية...");
                try {
                    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_ess_submit_request`, {
                        method: "POST",
                        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                        body: JSON.stringify({
                            p_state_id: s.stateId,
                            p_company_id: s.companyId,
                            p_emp_id: s.empId,
                            p_pin: s.pin,
                            p_request: { type, details, amount, leaveMode, leaveAmount, reason }
                        }),
                        cache: "no-store"
                    });
                    const j = await res.json().catch(() => null);
                    if (!res.ok || !j || !j.ok) {
                        alert("⚠️ " + (j?.error || "تعذر إرسال الطلب حالياً"));
                        return;
                    }
                    if (j.request && curComp()) {
                        curComp().essRequests = [j.request, ...(curComp().essRequests || [])];
                    }
                    window.renderV87EssPortalBody();
                    showToast("✅ تم إرسال طلبك بنجاح وحفظه سحابياً!");
                } catch (e) {
                    alert("⚠️ تعذر الاتصال بالسيرفر — تحقق من الإنترنت");
                }
                return;
            }
            if (typeof _v106OrigSubmitEss === "function") return await _v106OrigSubmitEss.apply(this, arguments);
        };

        window.closeV87EssPortal = function() {
            window.v87EssLoggedEmpId = null;
            window._v106EssSession = null;
            if (IS_PUBLIC_ESS_URL) {
                // في رابط ESS المعزول: الخروج يعود دائماً لشاشة دخول الموظف فقط ولا يكشف الموقع الأساسي أبداً!
                window.openV87EssLoginModal();
                return;
            }
            document.getElementById("v87EssPortalScreen")?.remove();
        };

        // ==================== 4) حماية زر الخروج في وضع VIP Demo ليعود إلى promo.html بدل شاشة دخول المالك ====================
        if (typeof IS_VIP_HR_DEMO !== "undefined" && IS_VIP_HR_DEMO) {
            const _v106OrigLock = window.lockSystem;
            window.lockSystem = function() {
                window.location.href = window.buildBasmaPortalUrlV106("promo");
            };
        }

        // ==================== 5) إضافة بطاقة «🔗 مركز جميع روابط المنصة المعزولة» داخل تبويب الأمان/الهوية في لوحة الإدارة ====================
        window.openV106AllLinksDirectoryModal = function() {
            const comp = curComp();
            const esc = esc106;
            const links = [
                { icon: "🌐", title: "الواجهة التسويقية الرسمية (Promo)", desc: "للمنشورات والإعلانات والعملاء الجدد", url: window.buildBasmaPortalUrlV106("promo") },
                { icon: "🎬", title: "رابط النسخة التجريبية (VIP Demo)", desc: "تجربة حية ببيانات وهمية معزولة تماماً عن بياناتك", url: window.buildBasmaPortalUrlV106("demo") },
                { icon: "🎯", title: `بوابة التوظيف والشواغر (${comp?.name || ""})`, desc: "معزولة 100% للمتقدمين — لا تكشف موقعك الأساسي أبداً", url: window.buildBasmaPortalUrlV106("careers") },
                { icon: "👤", title: `بوابة الخدمة الذاتية للموظفين ESS (${comp?.name || ""})`, desc: "دخول الموظف بـ ID + PIN لمعرفة ساعاته وتقديم طلباته", url: window.buildBasmaPortalUrlV106("ess") },
                { icon: "🏢", title: `الرابط المباشر لمنشأة (${comp?.name || ""})`, desc: "رابط دخول محصور بهذه المنشأة فقط", url: window.buildBasmaPortalUrlV106("facility") },
                { icon: "⚡", title: `رابط الإدخال السريع النظيف (${comp?.name || ""})`, desc: "لإدخال بيانات الموظفين والصور بسرعة", url: window.buildBasmaPortalUrlV106("entry") },
                { icon: "🛡️", title: "بوابة الإدارة الرئيسية", desc: "دخول مالك المنصة ومدراء الموارد البشرية", url: window.buildBasmaPortalUrlV106("main") }
            ];
            document.getElementById("v106AllLinksModal")?.remove();
            document.body.insertAdjacentHTML("beforeend", `
                <div id="v106AllLinksModal" class="fixed inset-0 z-[9999] bg-slate-950/80 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                    <div class="lux-card max-w-2xl w-full max-h-[88vh] overflow-y-auto p-5 text-right space-y-3 border-2 border-sky-500">
                        <div class="flex items-center justify-between pb-3 border-b" style="border-color:var(--border-col);">
                            <div>
                                <h3 class="font-title text-base font-black text-sky-700">🔗 مركز جميع روابط منصة بصمة HR المعزولة</h3>
                                <p class="text-[11px] font-bold opacity-75">كل رابط مفصول ومعزول لوظيفته فقط بدون أي تداخل مع الموقع الأساسي</p>
                            </div>
                            <button type="button" onclick="document.getElementById('v106AllLinksModal')?.remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                        </div>
                        <div class="space-y-2.5 text-xs">
                            ${links.map((lk, i) => `
                                <div class="p-3 rounded-xl border space-y-1.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div class="font-black text-sky-800">${lk.icon} ${esc(lk.title)}</div>
                                    <div class="text-[11px] opacity-75">${esc(lk.desc)}</div>
                                    <div class="flex flex-wrap items-center gap-1.5 pt-1">
                                        <input type="text" readonly value="${esc(lk.url)}" dir="ltr" class="flex-1 lux-input !h-8 num-mono text-[11px]">
                                        <button type="button" onclick="copyTextV87('${lk.url.replace(/'/g, "\\'")}', '📋 تم نسخ: ${esc(lk.title)}')" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]"><span>📋 نسخ</span></button>
                                        <a href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px] no-underline"><span>↗ فتح</span></a>
                                    </div>
                                </div>
                            `).join("")}
                        </div>
                    </div>
                </div>
            `);
        };

        // حقن زر «🔗 مركز الروابط» في هيدر لوحة الإدارة الشاملة
        const _v106OrigOpenAdmin = window.openV90AdminControlCenter;
        if (typeof _v106OrigOpenAdmin === "function") {
            window.openV90AdminControlCenter = function() {
                const res = _v106OrigOpenAdmin.apply(this, arguments);
                setTimeout(() => {
                    const actWrap = document.querySelector("#v90AdminControlModal .v104-admin-hdr-actions");
                    if (actWrap && !document.getElementById("v106AllLinksHdrBtn")) {
                        actWrap.insertAdjacentHTML("afterbegin", `
                            <button type="button" id="v106AllLinksHdrBtn" onclick="openV106AllLinksDirectoryModal()" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs"><span>🔗 كل الروابط</span></button>
                        `);
                    }
                }, 40);
                return res;
            };
            window.openV90AdminControlPanel = window.openV90AdminControlCenter;
        }

        // ==================== 6) الإقلاع الفوري للروابط العامة المعزولة (?apply=1 و ?ess=1) ====================
        window.bootIsolatedPublicPortalV106 = function() {
            if (!IS_ISOLATED_PUBLIC_PORTAL) return;
            document.documentElement.classList.add("basma-public-portal-mode");
            document.getElementById("basmaSplashIntro")?.remove();
            if (IS_PUBLIC_APPLY_URL) {
                window.openV87PublicApplyScreen(REQ_JOB_ID);
            } else if (IS_PUBLIC_ESS_URL) {
                window.openV87EssLoginModal();
            }
        };

        if (IS_ISOLATED_PUBLIC_PORTAL) {
            setTimeout(() => window.bootIsolatedPublicPortalV106(), 30);
        }
    } catch (err) {
        console.error("[Basma v106 Links Router & Public Portals warning]", err);
    }
})();
