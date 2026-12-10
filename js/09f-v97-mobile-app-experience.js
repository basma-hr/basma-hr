// ==================== حزمة الترقية v97: تجربة تطبيق الأندرويد والهاتف الأصلية (Mobile App Shell + Smart Cards) ====================
// • تحوّل السجل الشامل ومسير الرواتب ولوحة القيادة والتقارير إلى بطاقات هاتف ذكية دون تعديل أي دالة حفظ أو حساب
// • تضيف شريط تطبيق علوي مضغوط + شريط تنقّل سفلي ثابت + قائمة أدوات سفلية (Bottom Sheet)
(function initBasmaV97MobileAppExperience() {
    try {
        const VIEW_MODE_KEY = "basma_v97_mobile_view_mode"; // "cards" | "table"
        const EXPAND_ALL_KEY = "basma_v97_mobile_expand_all";
        let mobileViewMode = localStorage.getItem(VIEW_MODE_KEY) || "cards";
        let expandAllCards = localStorage.getItem(EXPAND_ALL_KEY) === "1";
        let currentMobileTab = "dashboard";
        let enhanceTimer = null;

        function isMobileViewportV97() {
            return window.innerWidth <= 860;
        }

        function applyMobileModeClassesV97() {
            document.body.classList.toggle("v97-mobile-cards", mobileViewMode !== "table");
            document.body.classList.toggle("v97-mobile-table", mobileViewMode === "table");
            document.querySelectorAll(".v97-mv-mode-btn").forEach(btn => {
                btn.classList.toggle("active", btn.dataset.mode === mobileViewMode);
            });
            document.querySelectorAll(".v97-mv-expand-btn").forEach(btn => {
                btn.textContent = expandAllCards ? "🔼 وضع مختصر" : "🔽 إظهار كل التفاصيل";
                btn.classList.toggle("active", expandAllCards);
            });
        }

        window.setBasmaMobileViewModeV97 = function(mode) {
            mobileViewMode = (mode === "table") ? "table" : "cards";
            try { localStorage.setItem(VIEW_MODE_KEY, mobileViewMode); } catch (e) {}
            applyMobileModeClassesV97();
            if (typeof showToast === "function") {
                showToast(mobileViewMode === "cards" ? "📱 تم التبديل إلى عرض البطاقات المريح للهاتف" : "📊 تم التبديل إلى عرض الجدول الأفقي");
            }
        };

        window.toggleBasmaMobileExpandAllV97 = function() {
            expandAllCards = !expandAllCards;
            try { localStorage.setItem(EXPAND_ALL_KEY, expandAllCards ? "1" : "0"); } catch (e) {}
            document.querySelectorAll("tbody tr.v97-card-row").forEach(tr => {
                tr.classList.toggle("v97-card-expanded", expandAllCards);
                const btn = tr.querySelector(".v97-expand-trigger");
                if (btn) btn.textContent = expandAllCards ? "إخفاء التفاصيل ▴" : "التفاصيل ▾";
            });
            applyMobileModeClassesV97();
        };

        // ==================== 1) حقن شريط التبديل فوق السجل الشامل ومسير الرواتب ====================
        function ensureMobileViewBarsV97() {
            const targets = [
                { id: "v97BarMaster", parentSel: "#view-master .overflow-x-auto" },
                { id: "v97BarPayroll", parentSel: "#payrollPaper .overflow-x-auto" },
                { id: "v97BarReports", parentSel: "#officialReportTable" }
            ];
            targets.forEach(t => {
                if (document.getElementById(t.id)) return;
                const el = document.querySelector(t.parentSel);
                if (!el) return;
                const anchor = el.tagName === "TABLE" ? el.parentElement : el;
                if (!anchor || !anchor.parentElement) return;
                const bar = document.createElement("div");
                bar.id = t.id;
                bar.className = "v97-mobile-view-bar no-print";
                bar.innerHTML = `
                    <div class="v97-mv-group">
                        <button type="button" data-mode="cards" onclick="setBasmaMobileViewModeV97('cards')" class="v97-mv-btn v97-mv-mode-btn">📱 بطاقات الهاتف</button>
                        <button type="button" data-mode="table" onclick="setBasmaMobileViewModeV97('table')" class="v97-mv-btn v97-mv-mode-btn">📊 جدول أفقي</button>
                    </div>
                    <button type="button" onclick="toggleBasmaMobileExpandAllV97()" class="v97-mv-btn v97-mv-expand-btn">🔽 إظهار كل التفاصيل</button>
                `;
                anchor.prepend(bar);
            });
            applyMobileModeClassesV97();
        }

        // ==================== 2) تصنيف خلايا الجداول العريضة تلقائياً إلى بطاقات ذكية ====================
        function cleanHeaderLabelV97(th) {
            if (!th) return "";
            return String(th.innerText || th.textContent || "")
                .replace(/⇅|▲|▼/g, "")
                .replace(/\s+/g, " ")
                .trim();
        }

        function classifyCellRoleV97(tableKind, idx, totalCols, label, td) {
            const lbl = label.toLowerCase();
            if (idx === 0 && (lbl === "م" || lbl === "#" || lbl.length <= 2)) return "seq";
            if (idx === totalCols - 1 && (lbl.includes("إجراء") || lbl.includes("اجراء") || lbl.includes("واتساب") || lbl.includes("خيارات") || td.querySelector("button"))) {
                return "actions";
            }
            if (lbl.includes("الاسم")) return "hero";
            if (lbl === "id" || lbl.includes("رقم الموظف") || lbl.includes("الرقم الوظيفي") || idx === 1) return "id";
            if (lbl.includes("صافي الراتب")) return "net";
            if (lbl.includes("القسم الرئيسي") || lbl === "القسم") return "dept";
            if (lbl.includes("الحالة")) return "status";

            if (tableKind === "payroll") {
                // الحقول الأهم تظهر دائماً، والتفاصيل الثانوية تُطوى وتُفتح بضغطة
                if (
                    lbl.includes("الراتب الأساسي") ||
                    lbl.includes("الراتب الاساسي") ||
                    lbl.includes("الدوام الفعلي") ||
                    lbl.includes("ساعات الدوام") ||
                    lbl.includes("السلف") ||
                    lbl.includes("الخصم")
                ) {
                    return "primary";
                }
                return "detail";
            }

            if (tableKind === "master" || tableKind === "dashboard" || tableKind === "reports") {
                if (
                    lbl.includes("هاتف") ||
                    lbl.includes("راتب") ||
                    lbl.includes("القسم الفرعي") ||
                    lbl.includes("وردية")
                ) {
                    return "primary";
                }
                if (lbl.includes("ملاحظ")) return "detail-wide";
                return "detail";
            }

            return "primary";
        }

        let _v104EnhancingTables = false;
        function enhanceSingleTableV97(tableEl, tableKind) {
            if (!tableEl || tableEl.offsetParent === null) return;
            const headRow = tableEl.querySelector("thead tr");
            const headers = headRow ? Array.from(headRow.children).map(cleanHeaderLabelV97) : [];
            const tbody = tableEl.querySelector("tbody");
            if (!tbody) return;

            const rows = Array.from(tbody.querySelectorAll("tr"));
            rows.forEach((tr) => {
                if (tr.dataset.v97Done === "1") return;
                const cells = Array.from(tr.children).filter(c => c.tagName === "TD");
                if (cells.length <= 1) {
                    tr.classList.add("v97-empty-row");
                    tr.dataset.v97Done = "1";
                    return; // صف فارغ مثل "لا يوجد موظفون"
                }
                tr.dataset.v97Done = "1";
                tr.classList.add("v97-card-row");
                if (expandAllCards) tr.classList.add("v97-card-expanded");

                let hasDetailCells = false;
                let heroTd = null;

                cells.forEach((td, idx) => {
                    const label = headers[idx] || "";
                    if (label) td.setAttribute("data-m-label", label);

                    td.classList.remove("v97-cell-seq", "v97-cell-hero", "v97-cell-id", "v97-cell-dept", "v97-cell-status", "v97-cell-net", "v97-cell-primary", "v97-cell-detail", "v97-cell-wide", "v97-cell-actions");

                    const role = classifyCellRoleV97(tableKind, idx, cells.length, label, td);
                    if (role === "detail-wide") {
                        td.classList.add("v97-cell-detail", "v97-cell-wide");
                        hasDetailCells = true;
                    } else if (role === "detail") {
                        td.classList.add("v97-cell-detail");
                        hasDetailCells = true;
                    } else {
                        td.classList.add("v97-cell-" + role);
                    }
                    if (role === "hero") heroTd = td;
                });

                // إضافة زر "التفاصيل ▾" داخل خلية الاسم دون إضافة أي <td> جديد (يحافظ 100% على عدد الأعمدة)
                if (heroTd && hasDetailCells && !heroTd.querySelector(".v97-expand-trigger")) {
                    const btn = document.createElement("button");
                    btn.type = "button";
                    btn.className = "v97-expand-trigger no-print";
                    btn.textContent = tr.classList.contains("v97-card-expanded") ? "إخفاء التفاصيل ▴" : "التفاصيل ▾";
                    btn.addEventListener("click", (ev) => {
                        ev.stopPropagation();
                        const open = tr.classList.toggle("v97-card-expanded");
                        btn.textContent = open ? "إخفاء التفاصيل ▴" : "التفاصيل ▾";
                    });
                    heroTd.appendChild(btn);
                }
            });

            // تحسين تذييل جدول الرواتب (tfoot) لبطاقة مجاميع مقروءة على الهاتف
            if (tableKind === "payroll") {
                const footRow = tableEl.querySelector("tfoot tr");
                if (footRow) {
                    const footCells = Array.from(footRow.children);
                    const footLabels = ["", "إجمالي الأساسي", "", "إجمالي الإضافي", "", "حسم الغياب", "إجمالي المكافآت", "إجمالي السلف والخصم", "صافي الرواتب الكلي", ""];
                    footCells.forEach((td, i) => {
                        const txt = String(td.textContent || "").trim();
                        if (i > 0 && (txt === "—" || txt === "-" || txt === "ل.س" || txt === "")) {
                            td.classList.add("v97-foot-empty");
                        } else {
                            td.classList.remove("v97-foot-empty");
                            if (footLabels[i]) td.setAttribute("data-m-label", footLabels[i]);
                        }
                    });
                }
            }
        }

        function enhanceAllMobileTablesV97() {
            if (_v104EnhancingTables || !isMobileViewportV97()) return;
            _v104EnhancingTables = true;
            try {
                ensureMobileViewBarsV97();
                const isVis = (id) => { const el = document.getElementById(id); return Boolean(el && !el.classList.contains("hidden")); };
                if (isVis("view-master")) enhanceSingleTableV97(document.querySelector("#view-master table"), "master");
                if (isVis("view-payroll")) enhanceSingleTableV97(document.querySelector("#payrollPaper table"), "payroll");
                if (isVis("view-dashboard")) enhanceSingleTableV97(document.querySelector("#view-dashboard table"), "dashboard");
                if (isVis("view-reports")) enhanceSingleTableV97(document.getElementById("officialReportTable"), "reports");
            } finally {
                _v104EnhancingTables = false;
            }
        }

        function scheduleEnhanceTablesV97() {
            if (enhanceTimer) clearTimeout(enhanceTimer);
            enhanceTimer = setTimeout(() => {
                enhanceTimer = null;
                enhanceAllMobileTablesV97();
            }, 60);
        }

        // ==================== 3) شريط التطبيق العلوي + الشريط السفلي + قائمة الأدوات (Bottom Sheet) ====================
        function syncMobileHeaderInfoV97() {
            const compName = (typeof curComp === "function" && curComp()?.name) ? curComp().name : (document.getElementById("headerCompanyTitle")?.textContent || "منصة بصمة HR");
            const isDept = (typeof sessionRole !== "undefined" && sessionRole === "dept_head");
            const roleSub = isDept
                ? `رئيس قسم: ${typeof sessionDept !== "undefined" && sessionDept ? sessionDept : ""}`
                : "مدير الموارد البشرية (HR)";

            const compEl = document.getElementById("v97TopCompName");
            const subEl = document.getElementById("v97TopRoleSub");
            if (compEl) compEl.textContent = compName;
            if (subEl) subEl.textContent = roleSub;

            // مزامنة عدّاد التنبيهات
            const srcUnread = document.getElementById("hrUnreadBadge");
            const dstUnread = document.getElementById("v97TopUnreadCount");
            if (srcUnread && dstUnread) {
                const n = parseInt(srcUnread.textContent || "0", 10) || 0;
                dstUnread.textContent = String(n);
                dstUnread.classList.toggle("is-zero", n <= 0);
            }

            // مزامنة لون نقطة حالة الحفظ السحابي
            const dot = document.getElementById("v97TopSyncDot");
            if (dot) {
                const v95 = window._basmaV95State;
                let col = "#10b981";
                if (!navigator.onLine || v95?.mode === "offline" || v95?.mode === "error") col = "#ef4444";
                else if (v95?.mode === "syncing" || (typeof basmaPendingPush !== "undefined" && basmaPendingPush)) col = "#f59e0b";
                dot.style.background = col;
                dot.style.boxShadow = `0 0 8px ${col}`;
            }

            // تحديث زر الجرس حسب الدور
            const alertBtn = document.getElementById("v97TopAlertsBtn");
            if (alertBtn) alertBtn.style.display = isDept ? "none" : "inline-flex";

            // تحديث الشريط السفلي حسب الدور (HR مقابل رئيس قسم)
            renderMobileBottomNavV97(isDept);
        }

        function renderMobileBottomNavV97(isDept) {
            const nav = document.getElementById("v97MobileBottomNav");
            if (!nav) return;
            const roleKey = isDept ? "dept" : "hr";
            if (nav.dataset.roleKey !== roleKey) {
                nav.dataset.roleKey = roleKey;
                if (isDept) {
                    nav.innerHTML = `
                        <button type="button" class="v97-bnav-btn active" onclick="switchTab('form'); window.scrollTo({top:0,behavior:'smooth'});">
                            <span class="v97-bnav-ic">👥</span><span class="v97-bnav-lbl">موظفو القسم</span>
                        </button>
                        <button type="button" class="v97-bnav-btn" onclick="if(typeof pullFromCloud==='function') pullFromCloud(true);">
                            <span class="v97-bnav-ic">🔄</span><span class="v97-bnav-lbl">مزامنة</span>
                        </button>
                        <button type="button" class="v97-bnav-btn" onclick="if(typeof lockSystem==='function') lockSystem();">
                            <span class="v97-bnav-ic">🔒</span><span class="v97-bnav-lbl">خروج</span>
                        </button>
                    `;
                } else {
                    nav.innerHTML = `
                        <button type="button" data-v97tab="dashboard" class="v97-bnav-btn" onclick="v97GoTab('dashboard')">
                            <span class="v97-bnav-ic">🏠</span><span class="v97-bnav-lbl">الرئيسية</span>
                        </button>
                        <button type="button" data-v97tab="master" class="v97-bnav-btn" onclick="v97GoTab('master')">
                            <span class="v97-bnav-ic">👥</span><span class="v97-bnav-lbl">السجل</span>
                        </button>
                        <button type="button" data-v97tab="payroll" class="v97-bnav-btn" onclick="v97GoTab('payroll')">
                            <span class="v97-bnav-ic">💰</span><span class="v97-bnav-lbl">الرواتب</span>
                        </button>
                        <button type="button" data-v97tab="form" class="v97-bnav-btn" onclick="v97GoTab('form')">
                            <span class="v97-bnav-ic">➕</span><span class="v97-bnav-lbl">موظف</span>
                        </button>
                        <button type="button" data-v97tab="more" class="v97-bnav-btn" onclick="openV97MobileMoreSheet()">
                            <span class="v97-bnav-ic">☰</span><span class="v97-bnav-lbl">المزيد</span>
                        </button>
                    `;
                }
            }
            if (!isDept) {
                const primaryTabs = ["dashboard", "master", "payroll", "form"];
                nav.querySelectorAll(".v97-bnav-btn").forEach(b => {
                    const t = b.dataset.v97tab;
                    const active = (t === currentMobileTab) || (t === "more" && !primaryTabs.includes(currentMobileTab));
                    b.classList.toggle("active", active);
                });
            }
        }

        window.v97GoTab = function(tabName) {
            window.closeV97MobileMoreSheet();
            currentMobileTab = tabName;
            if (typeof window.switchTab === "function") {
                window.switchTab(tabName);
            }
            const mainEl = document.querySelector("main");
            if (mainEl) mainEl.scrollTop = 0;
            window.scrollTo({ top: 0, behavior: "smooth" });
            syncMobileHeaderInfoV97();
            scheduleEnhanceTablesV97();
        };

        window.openV97MobileMoreSheet = function() {
            const sheet = document.getElementById("v97MobileMoreSheet");
            if (!sheet) return;
            // مزامنة قائمة المنشآت والثيم داخل القائمة السفلية
            const srcComp = document.getElementById("companySelector");
            const dstComp = document.getElementById("v97SheetCompSelect");
            if (srcComp && dstComp) {
                dstComp.innerHTML = srcComp.innerHTML;
                dstComp.value = srcComp.value;
            }
            const srcTheme = document.getElementById("themeSelector");
            const dstTheme = document.getElementById("v97SheetThemeSelect");
            if (srcTheme && dstTheme) {
                dstTheme.value = srcTheme.value;
            }
            sheet.classList.add("open");
        };

        window.closeV97MobileMoreSheet = function() {
            const sheet = document.getElementById("v97MobileMoreSheet");
            if (sheet) sheet.classList.remove("open");
        };

        function injectMobileAppShellV97() {
            if (!document.getElementById("v97MobileTopBar")) {
                const topBar = document.createElement("div");
                topBar.id = "v97MobileTopBar";
                topBar.className = "no-print";
                topBar.innerHTML = `
                    <div class="v97-top-brand" onclick="openV97MobileMoreSheet()" style="cursor:pointer;">
                        <div class="v97-top-logo">🛡️</div>
                        <div class="v97-top-titles">
                            <div id="v97TopCompName" class="v97-top-comp">منصة بصمة HR</div>
                            <div id="v97TopRoleSub" class="v97-top-sub">مدير الموارد البشرية (HR)</div>
                        </div>
                    </div>
                    <div class="v97-top-actions">
                        <button type="button" class="v97-icon-btn" title="حالة المزامنة والنسخ الاحتياطي" onclick="if(typeof openV95SyncCenterModal==='function') openV95SyncCenterModal(); else if(typeof pullFromCloud==='function') pullFromCloud(true);">
                            <span id="v97TopSyncDot" class="v97-sync-dot"></span>
                            <span style="font-size:11px;">حفظ</span>
                        </button>
                        <button type="button" id="v97TopAlertsBtn" class="v97-icon-btn" title="تنبيهات الأقسام" onclick="if(typeof openAlertsModal==='function') openAlertsModal();">
                            <span>🔔</span>
                            <span id="v97TopUnreadCount" class="v97-alert-count is-zero">0</span>
                        </button>
                        <button type="button" class="v97-icon-btn" title="القائمة والأدوات" onclick="openV97MobileMoreSheet()">☰</button>
                    </div>
                `;
                document.body.prepend(topBar);
            }

            if (!document.getElementById("v97MobileBottomNav")) {
                const bnav = document.createElement("div");
                bnav.id = "v97MobileBottomNav";
                bnav.className = "no-print";
                document.body.appendChild(bnav);
            }

            if (!document.getElementById("v97MobileMoreSheet")) {
                const sheet = document.createElement("div");
                sheet.id = "v97MobileMoreSheet";
                sheet.className = "no-print";
                sheet.addEventListener("click", (e) => { if (e.target === sheet) window.closeV97MobileMoreSheet(); });
                sheet.innerHTML = `
                    <div class="v97-sheet-panel">
                        <div class="v97-sheet-handle"></div>
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                            <strong style="font-size:14px;">📱 القائمة السريعة والأدوات</strong>
                            <button type="button" onclick="closeV97MobileMoreSheet()" style="border:0;background:rgba(148,163,184,0.2);color:inherit;border-radius:10px;padding:4px 10px;font-weight:800;">✕</button>
                        </div>

                        <div style="display:flex;gap:6px;margin-bottom:8px;">
                            <select id="v97SheetCompSelect" onchange="if(typeof switchCompany==='function'){ switchCompany(this.value); closeV97MobileMoreSheet(); }" class="lux-input" style="flex:1;padding:8px 10px;"></select>
                            <button type="button" onclick="closeV97MobileMoreSheet(); if(typeof openNewCompanyModal==='function') openNewCompanyModal();" class="btn-lux btn-azure-primary !py-2 !px-3 !text-xs"><span>+ منشأة</span></button>
                        </div>

                        <div class="v97-sheet-sec-title">الأقسام والشاشات</div>
                        <div class="v97-sheet-grid">
                            <button type="button" class="v97-sheet-item" onclick="v97GoTab('search')"><span>🔍</span><span>الاستعلام والبطاقة</span></button>
                            <button type="button" class="v97-sheet-item" onclick="v97GoTab('reports')"><span>📄</span><span>التقارير الرسمية</span></button>
                            <button type="button" class="v97-sheet-item" onclick="v97GoTab('stats')"><span>📊</span><span>التحليل الإحصائي</span></button>
                            <button type="button" class="v97-sheet-item" onclick="v97GoTab('radars')"><span>📡</span><span>الرادارات والتنبيهات</span></button>
                            <button type="button" class="v97-sheet-item" onclick="v97GoTab('talent')"><span>🎯</span><span>المواهب والخدمة الذاتية</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof openQrAttendanceScannerModalV77==='function') openQrAttendanceScannerModalV77(); else v97GoTab('dashboard');"><span>📷</span><span>ماسح دوام QR</span></button>
                        </div>

                        <div class="v97-sheet-sec-title">الإدارة والأمان والنسخ الاحتياطي</div>
                        <div class="v97-sheet-grid">
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof openDeptHeadsModal==='function') openDeptHeadsModal();"><span>👥</span><span>رؤساء الأقسام</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof openV95SyncCenterModal==='function') openV95SyncCenterModal();"><span>🛡️</span><span>مركز المزامنة</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof downloadInstantJsonBackupV95==='function') downloadInstantJsonBackupV95();"><span>💾</span><span>نسخة فورية JSON</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof pullFromCloud==='function') pullFromCloud(true);"><span>🔄</span><span>مزامنة فورية</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof exportStyledDatabaseExcel==='function') exportStyledDatabaseExcel();"><span>📥</span><span>تصدير Excel</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof openCloudModal==='function') openCloudModal();"><span>☁️</span><span>إعدادات السحابة</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof openV90AdminControlPanel==='function') openV90AdminControlPanel(); else if(typeof openFieldLabelsModal==='function') openFieldLabelsModal();"><span>⚙️</span><span>لوحة التحكم الشاملة</span></button>
                            <button type="button" class="v97-sheet-item" onclick="closeV97MobileMoreSheet(); if(typeof openChangePasswordModal==='function') openChangePasswordModal();"><span>🔐</span><span>تغيير الرمز</span></button>
                        </div>

                        <div class="v97-sheet-sec-title">المظهر والجلسة</div>
                        <div style="display:flex;gap:8px;align-items:center;">
                            <select id="v97SheetThemeSelect" onchange="if(typeof changeTheme==='function') changeTheme(this.value);" class="lux-input" style="flex:1;padding:8px 10px;">
                                <option value="midnight-azure">🌊 أزرق منتصف الليل</option>
                                <option value="mist-sky">☁️ الأزرق السماوي الضبابي</option>
                                <option value="deep-sapphire">💎 الأزرق الياقوتي الملكي</option>
                            </select>
                            <button type="button" class="v97-sheet-item danger" style="padding:10px 14px;" onclick="closeV97MobileMoreSheet(); if(typeof lockSystem==='function') lockSystem();"><span>🔒</span><span>خروج</span></button>
                        </div>
                    </div>
                `;
                document.body.appendChild(sheet);
            }
        }

        // ==================== 4) ربط المراقبة التلقائية مع جميع دوال العرض ====================
        const _v97OrigSwitchTab = window.switchTab;
        if (typeof _v97OrigSwitchTab === "function") {
            window.switchTab = function(tabName) {
                currentMobileTab = tabName || currentMobileTab;
                const res = _v97OrigSwitchTab.apply(this, arguments);
                syncMobileHeaderInfoV97();
                scheduleEnhanceTablesV97();
                return res;
            };
        }

        const _v97OrigRenderAll = window.renderAllViews;
        if (typeof _v97OrigRenderAll === "function") {
            window.renderAllViews = function() {
                const res = _v97OrigRenderAll.apply(this, arguments);
                syncMobileHeaderInfoV97();
                scheduleEnhanceTablesV97();
                return res;
            };
        }

        const _v97OrigRenderMaster = window.renderMasterTable;
        if (typeof _v97OrigRenderMaster === "function") {
            window.renderMasterTable = function() {
                const res = _v97OrigRenderMaster.apply(this, arguments);
                scheduleEnhanceTablesV97();
                return res;
            };
        }

        const _v97OrigRenderPayroll = window.renderPayrollView;
        if (typeof _v97OrigRenderPayroll === "function") {
            window.renderPayrollView = function() {
                const res = _v97OrigRenderPayroll.apply(this, arguments);
                scheduleEnhanceTablesV97();
                return res;
            };
        }

        const _v97OrigSetBadge = window.setSupabaseBadgeStatus;
        if (typeof _v97OrigSetBadge === "function") {
            window.setSupabaseBadgeStatus = function() {
                const res = _v97OrigSetBadge.apply(this, arguments);
                syncMobileHeaderInfoV97();
                return res;
            };
        }

        function attachTableObserversV97() {
            if (typeof MutationObserver === "undefined") return;
            const obs = new MutationObserver(() => scheduleEnhanceTablesV97());
            ["masterTableBody", "payrollTableBody", "dashboardQuickTable", "reportTableBody"].forEach(id => {
                const el = document.getElementById(id);
                if (el) obs.observe(el, { childList: true });
            });
        }

        let _v104LastWinW = window.innerWidth;
        window.addEventListener("resize", () => {
            const w = window.innerWidth;
            if (Math.abs(w - _v104LastWinW) < 4) return;
            _v104LastWinW = w;
            if (isMobileViewportV97()) {
                applyMobileModeClassesV97();
                scheduleEnhanceTablesV97();
            }
        }, { passive: true });

        setTimeout(() => {
            injectMobileAppShellV97();
            applyMobileModeClassesV97();
            syncMobileHeaderInfoV97();
            enhanceAllMobileTablesV97();
            attachTableObserversV97();
        }, 380);

        // ==================== 5) توحيد شريط الفرز والتصفية في السجل الشامل (صف واحد فقط) + تثبيت البحث بـ ID + ضبط الأندرويد (v103) ====================
        function unifySortBarsAndMasterIdSearchV103() {
            // 1) إبقاء صف فرز وتصفية واحد فقط في كل قسم ومنع أي صف مكرّر
            ["view-master", "view-payroll", "view-reports", "view-dashboard"].forEach(secId => {
                const sec = document.getElementById(secId);
                if (!sec) return;
                const bars = Array.from(sec.querySelectorAll(".basma-universal-sort-bar"));
                if (bars.length > 1) {
                    bars.slice(1).forEach(dup => dup.remove());
                }
                const mainBar = bars[0];
                if (mainBar) {
                    mainBar.querySelectorAll(".basma-dept-filter-inline, .sort-pills-scroll").forEach(el => el.remove());
                    // إضافة رأس طيّ وفتح خيارات الفرز على شاشات الهاتف فقط
                    if (!mainBar.querySelector(".v103-mob-sort-head")) {
                        const isMaster = (secId === "view-master");
                        mainBar.insertAdjacentHTML("afterbegin", `
                            <div class="v103-mob-sort-head">
                                <span class="font-black text-xs">${isMaster ? "🔎 البحث بـ ID والفرز والتصفية" : "⇅ خيارات الفرز والتصفية"}</span>
                                <button type="button" class="v103-mob-filter-toggle" onclick="const b=this.closest('.basma-universal-sort-bar'); b.classList.toggle('v103-filters-open'); this.textContent=b.classList.contains('v103-filters-open')?'إخفاء الفلاتر ▴':'خيارات الفرز ▾';">خيارات الفرز ▾</button>
                            </div>
                        `);
                    }
                }
            });

            // 2) السجل الشامل: توحيد البحث بـ ID والبحث النصي والتقارير وزر دمج المكرّرين داخل الشريط الواحد وإخفاء البطاقة العلوية المكرّرة
            const masterSec = document.getElementById("view-master");
            if (masterSec && sessionRole === "hr") {
                const sortBar = masterSec.querySelector(".basma-universal-sort-bar");
                const quickInput = document.getElementById("masterQuickFilter");
                const topCard = document.getElementById("sheetTabsBar")?.closest(".lux-card") || quickInput?.closest(".lux-card");
                const repBtn = document.getElementById("v86BtnRep_master");
                const dupBtn = document.getElementById("v102DupCleanerBtn");

                if (sortBar) {
                    const grp = sortBar.querySelector(".v86-dropdown-sort-group") || sortBar;

                    // ضمان وجود خانة البحث برقم ID أولاً بشكل واضح وعملي
                    let idWrap = sortBar.querySelector("#masterIdOnlySearchWrap");
                    if (!idWrap) {
                        grp.insertAdjacentHTML("afterbegin", `
                            <div id="masterIdOnlySearchWrap" class="v103-id-search-pill">
                                <span class="v103-id-lbl">🆔 بحث ID:</span>
                                <input type="text" id="masterIdOnlySearch" dir="ltr" inputmode="numeric"
                                    value="${window.masterExactIdQuery || ""}"
                                    placeholder="رقم ID + Enter"
                                    onkeydown="if(event.key==='Enter'){ event.preventDefault(); runMasterIdOnlySearch(); } else if(event.key==='Escape'){ clearMasterIdOnlySearch(); }"
                                    oninput="if(!this.value.trim() && window.masterExactIdQuery){ clearMasterIdOnlySearch(); }"
                                    class="lux-input num-mono text-center font-black">
                                <button type="button" onclick="runMasterIdOnlySearch()" class="btn-lux btn-azure-primary !py-1 !px-2.5 !min-h-[30px] !text-xs" title="بحث برقم ID"><span>🔍</span></button>
                                <button type="button" id="btnClearMasterIdSearch" onclick="clearMasterIdOnlySearch()" class="btn-lux btn-crimson-lux !py-1 !px-2 !min-h-[30px] !text-xs ${window.masterExactIdQuery ? "" : "hidden"}" title="إلغاء بحث ID"><span>✕</span></button>
                            </div>
                        `);
                    } else {
                        idWrap.classList.add("v103-id-search-pill");
                        if (!idWrap.querySelector(".v103-id-lbl")) {
                            idWrap.insertAdjacentHTML("afterbegin", `<span class="v103-id-lbl">🆔 بحث ID:</span>`);
                        }
                        if (grp.firstElementChild !== idWrap) grp.prepend(idWrap);
                    }

                    // نقل البحث النصي السريع وزر التقارير وزر دمج المكرّرين إلى نفس الشريط الواحد
                    if (quickInput && quickInput.parentElement !== grp) {
                        quickInput.placeholder = "🔍 بحث بالاسم أو الهاتف أو الفرع...";
                        quickInput.classList.add("v103-quick-filter-inp");
                        grp.insertBefore(quickInput, grp.children[1] || null);
                    }
                    if (repBtn && repBtn.parentElement !== grp) grp.appendChild(repBtn);
                    if (dupBtn && dupBtn.parentElement !== grp) grp.appendChild(dupBtn);

                    // إخفاء الصف العلوي المكرّر بعد نقل عناصره للشريط الموحّد
                    if (topCard && topCard !== sortBar) {
                        topCard.classList.add("v103-merged-hidden-card");
                    }
                }
            }
        }

        let _v104UnifyTimer = null;
        function scheduleUnifyV104() {
            if (_v104UnifyTimer) clearTimeout(_v104UnifyTimer);
            _v104UnifyTimer = setTimeout(() => {
                _v104UnifyTimer = null;
                try { unifySortBarsAndMasterIdSearchV103(); } catch (e) {}
            }, 60);
        }
        ["renderAllViews", "renderMasterTable", "renderPayrollView", "onBasmaBarMainDeptChange", "onBasmaBarSubDeptChange", "resetBasmaBarDeptFilters", "setMasterStatusModeV81", "onBasmaBarQuickFilterV86", "applyGlobalTableSort"].forEach(fnName => {
            const orig = window[fnName];
            if (typeof orig === "function") {
                window[fnName] = function() {
                    const res = orig.apply(this, arguments);
                    scheduleUnifyV104();
                    return res;
                };
            }
        });
        setTimeout(() => { try { unifySortBarsAndMasterIdSearchV103(); } catch (e) {} }, 460);

    } catch (err) {
        console.error("[Basma v97 Mobile App init warning]", err);
    }
})();
