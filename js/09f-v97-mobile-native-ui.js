// ==================== حزمة الترقية v97: تجربة تطبيق الهاتف والأندرويد الأصلية + بطاقات السجل الشامل ومسير الرواتب ====================
(function initBasmaV97MobileNativeExperience() {
    try {
        const stateV97 = {
            isMobileViewport: false,
            isInstalledApp: false,
            forceDesktopTables: false,
            currentSheetMode: "tools", // "tools" | "more"
            expandedEmpIds: new Set(),
            refreshTimer: null
        };
        window._basmaV97Mobile = stateV97;

        function detectMobileOrApp() {
            const isSmall = window.innerWidth <= 900;
            const isStandalone = Boolean(
                (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
                window.navigator.standalone === true ||
                (document.referrer && document.referrer.startsWith("android-app://"))
            );
            stateV97.isMobileViewport = isSmall;
            stateV97.isInstalledApp = isStandalone;
            document.documentElement.classList.toggle("basma-mobile-mode", isSmall);
            document.documentElement.classList.toggle("basma-android-standalone", isStandalone);
            document.documentElement.classList.toggle("v97-force-desktop-tables", stateV97.forceDesktopTables);
            updateRoleClassV97();
        }

        function updateRoleClassV97() {
            const isHr = (typeof sessionRole !== "undefined" && sessionRole === "hr");
            document.documentElement.classList.toggle("v97-role-hr", isHr);
            document.documentElement.classList.toggle("v97-role-dept", !isHr);
        }

        // ==================== 1) حقن الشريط العلوي وشريط التنقل السفلي والقائمة المنزلقة ====================
        function ensureMobileAppShellDOM() {
            if (!document.getElementById("basmaMobileTopBar")) {
                const topBarHtml = `
                <div id="basmaMobileTopBar" class="no-print">
                    <div class="v97-m-brand">
                        <div class="v97-m-logo-badge">ب</div>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5">
                                <span id="v97MobileRoleTitle" class="text-[11px] font-black text-sky-300 truncate">بصمة HR</span>
                            </div>
                            <select id="v97MobileCompanySelect" onchange="if(typeof switchCompany==='function') switchCompany(this.value)" class="v97-m-comp-select mt-0.5"></select>
                            <div id="v97MobileDeptLabel" class="hidden text-xs font-extrabold text-white truncate mt-0.5"></div>
                        </div>
                    </div>
                    <div class="v97-m-top-actions">
                        <button type="button" id="v97MobileSyncPill" onclick="if(typeof openV95SyncCenterModal==='function') openV95SyncCenterModal(); else if(typeof pullFromCloud==='function') pullFromCloud(true);" class="v97-m-sync-btn" title="حالة المزامنة">
                            <span id="v97MobileSyncDot" style="width:7px;height:7px;border-radius:999px;background:#10b981;display:inline-block;"></span>
                            <span id="v97MobileSyncText">متصل</span>
                        </button>
                        <button type="button" onclick="openV97BottomSheet('tools')" class="v97-m-tools-btn">
                            <span>☰</span><span>أدوات</span>
                        </button>
                    </div>
                </div>`;
                document.body.insertAdjacentHTML("afterbegin", topBarHtml);
            }

            if (!document.getElementById("basmaMobileBottomNav")) {
                const bottomNavHtml = `
                <nav id="basmaMobileBottomNav" class="no-print" aria-label="التنقل السريع">
                    <button type="button" class="v97-bnav-item active" data-mtab="dashboard" onclick="v97MobileNavTo('dashboard')">
                        <span class="v97-bnav-ic">🏠</span><span>الرئيسية</span>
                    </button>
                    <button type="button" class="v97-bnav-item" data-mtab="master" onclick="v97MobileNavTo('master')">
                        <span class="v97-bnav-ic">👥</span><span>السجل</span>
                    </button>
                    <button type="button" class="v97-bnav-item" data-mtab="payroll" onclick="v97MobileNavTo('payroll')">
                        <span class="v97-bnav-ic">💰</span><span>الرواتب</span>
                    </button>
                    <button type="button" class="v97-bnav-item" data-mtab="search" onclick="v97MobileNavTo('search')">
                        <span class="v97-bnav-ic">🔍</span><span>استعلام</span>
                    </button>
                    <button type="button" class="v97-bnav-item" data-mtab="more" onclick="openV97BottomSheet('more')">
                        <span class="v97-bnav-ic">☰</span><span>المزيد</span>
                    </button>
                </nav>`;
                document.body.insertAdjacentHTML("beforeend", bottomNavHtml);
            }

            if (!document.getElementById("basmaMobileSheetBackdrop")) {
                const sheetHtml = `
                <div id="basmaMobileSheetBackdrop" class="no-print" onclick="closeV97BottomSheet()"></div>
                <div id="basmaMobileBottomSheet" class="no-print">
                    <div class="v97-sheet-handle" onclick="closeV97BottomSheet()"></div>
                    <div class="flex items-center justify-between mb-3 pb-2 border-b" style="border-color: var(--border-subtle);">
                        <b id="v97SheetTitle" class="font-title text-sm text-sky-400">أدوات الإدارة السريعة</b>
                        <button type="button" onclick="closeV97BottomSheet()" class="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-bold">✕</button>
                    </div>
                    <div id="v97SheetGrid" class="v97-sheet-grid"></div>
                </div>`;
                document.body.insertAdjacentHTML("beforeend", sheetHtml);
            }
        }

        function syncMobileTopBarData() {
            ensureMobileAppShellDOM();
            updateRoleClassV97();

            const isHr = (typeof sessionRole !== "undefined" && sessionRole === "hr");
            const compSel = document.getElementById("v97MobileCompanySelect");
            const deptLbl = document.getElementById("v97MobileDeptLabel");
            const roleTitle = document.getElementById("v97MobileRoleTitle");

            if (isHr) {
                if (roleTitle) roleTitle.textContent = "بصمة HR • إدارة الموارد البشرية";
                if (compSel) {
                    compSel.classList.remove("hidden");
                    const desktopSel = document.getElementById("companySelector");
                    if (desktopSel && desktopSel.options.length > 0) {
                        compSel.innerHTML = desktopSel.innerHTML;
                        compSel.value = desktopSel.value;
                    } else if (typeof appData !== "undefined" && appData.companies) {
                        compSel.innerHTML = Object.values(appData.companies)
                            .map(c => `<option value="${c.id}">${c.name}</option>`).join("");
                        compSel.value = appData.activeCompanyId;
                    }
                }
                if (deptLbl) deptLbl.classList.add("hidden");
            } else {
                if (roleTitle) roleTitle.textContent = (typeof curComp === "function" && curComp()?.name) ? curComp().name : "بوابة رئيس القسم";
                if (compSel) compSel.classList.add("hidden");
                if (deptLbl) {
                    deptLbl.classList.remove("hidden");
                    deptLbl.textContent = `🔒 قسم: ${typeof sessionDept !== "undefined" ? sessionDept : ""}`;
                }
            }

            // مزامنة شارة الاتصال
            const dot = document.getElementById("v97MobileSyncDot");
            const txt = document.getElementById("v97MobileSyncText");
            const pill = document.getElementById("v97MobileSyncPill");
            if (dot && txt && pill) {
                const isPending = (typeof basmaPendingPush !== "undefined" && basmaPendingPush);
                const isPushing = (typeof basmaSbPushing !== "undefined" && basmaSbPushing);
                if (!navigator.onLine) {
                    dot.style.background = "#ef4444";
                    txt.textContent = "أوفلاين";
                    pill.style.borderColor = "rgba(239,68,68,0.55)";
                    pill.style.color = "#fecaca";
                } else if (isPending || isPushing) {
                    dot.style.background = "#f59e0b";
                    txt.textContent = "جاري الحفظ";
                    pill.style.borderColor = "rgba(245,158,11,0.55)";
                    pill.style.color = "#fde68a";
                } else {
                    dot.style.background = "#10b981";
                    txt.textContent = "محفوظ";
                    pill.style.borderColor = "rgba(16,185,129,0.45)";
                    pill.style.color = "#a7f3d0";
                }
            }
        }

        window.v97MobileNavTo = function(tabName) {
            closeV97BottomSheet();
            if (typeof switchTab === "function") {
                switchTab(tabName);
            }
            updateBottomNavActive(tabName);
        };

        function updateBottomNavActive(tabName) {
            const primaryTabs = new Set(["dashboard", "master", "payroll", "search"]);
            const activeKey = primaryTabs.has(tabName) ? tabName : "more";
            document.querySelectorAll("#basmaMobileBottomNav .v97-bnav-item").forEach(btn => {
                btn.classList.toggle("active", btn.dataset.mtab === activeKey);
            });
        }

        window.toggleV97MobileTableMode = function() {
            stateV97.forceDesktopTables = !stateV97.forceDesktopTables;
            document.documentElement.classList.toggle("v97-force-desktop-tables", stateV97.forceDesktopTables);
            refreshAllMobileCardsV97();
            if (typeof showToast === "function") {
                showToast(stateV97.forceDesktopTables ? "📊 تم التبديل إلى عرض الجدول الكامل" : "📱 تم التبديل إلى عرض البطاقات المناسب للهاتف");
            }
        };

        window.openV97BottomSheet = function(mode) {
            ensureMobileAppShellDOM();
            stateV97.currentSheetMode = mode || "tools";
            const titleEl = document.getElementById("v97SheetTitle");
            const gridEl = document.getElementById("v97SheetGrid");
            const isHr = (typeof sessionRole !== "undefined" && sessionRole === "hr");
            const unread = (typeof curComp === "function" && Array.isArray(curComp()?.hrAlerts))
                ? curComp().hrAlerts.filter(a => !a.read).length : 0;

            if (mode === "more" && isHr) {
                titleEl.textContent = "الأقسام والصفحات الإضافية";
                const items = [
                    { ic: "➕", label: "إضافة / تعديل موظف", fn: "v97MobileNavTo('form')" },
                    { ic: "📡", label: "الرادارات والتنبيهات", fn: "v97MobileNavTo('radars')" },
                    { ic: "📑", label: "التقارير الرسمية A4", fn: "v97MobileNavTo('reports')" },
                    { ic: "📊", label: "التحليل الإحصائي", fn: "v97MobileNavTo('stats')" },
                    { ic: "🎯", label: "المواهب والخدمة الذاتية", fn: "v97MobileNavTo('talent')" },
                    { ic: "📞", label: "عن المطور واتصل بنا", fn: "closeV97BottomSheet(); if(typeof openBasmaContactAboutModal==='function') openBasmaContactAboutModal();" },
                    { ic: "🔄", label: "مزامنة فورية الآن", fn: "closeV97BottomSheet(); if(typeof pullFromCloud==='function') pullFromCloud(true);" },
                    { ic: "🚪", label: "تسجيل خروج / قفل", fn: "closeV97BottomSheet(); if(typeof lockSystem==='function') lockSystem();", danger: true }
                ];
                gridEl.innerHTML = items.map(it => `
                    <button type="button" onclick="${it.fn}" class="v97-sheet-btn" style="${it.danger ? 'border-color:rgba(244,63,94,0.45);color:#fda4af;' : ''}">
                        <span class="text-base">${it.ic}</span><span>${it.label}</span>
                    </button>
                `).join("");
            } else {
                titleEl.textContent = isHr ? "أدوات الإدارة السريعة" : "أدوات رئيس القسم";
                const items = isHr ? [
                    { ic: stateV97.forceDesktopTables ? "📱" : "📊", label: stateV97.forceDesktopTables ? "تفعيل بطاقات الهاتف" : "عرض الجدول العريض", fn: "closeV97BottomSheet(); toggleV97MobileTableMode();" },
                    { ic: "👥", label: "رؤساء الأقسام", fn: "closeV97BottomSheet(); if(typeof openDeptHeadsModal==='function') openDeptHeadsModal();" },
                    { ic: "🔔", label: `تنبيهات الأقسام (${unread})`, fn: "closeV97BottomSheet(); if(typeof openAlertsModal==='function') openAlertsModal();" },
                    { ic: "🏢", label: "+ إضافة منشأة", fn: "closeV97BottomSheet(); if(typeof openNewCompanyModal==='function') openNewCompanyModal();" },
                    { ic: "💾", label: "نسخة احتياطية JSON", fn: "closeV97BottomSheet(); if(typeof downloadInstantJsonBackupV95==='function') downloadInstantJsonBackupV95();" },
                    { ic: "📥", label: "تصدير Excel المنشأة", fn: "closeV97BottomSheet(); if(typeof exportStyledDatabaseExcel==='function') exportStyledDatabaseExcel();" },
                    { ic: "☁️", label: "مركز المزامنة والسحابة", fn: "closeV97BottomSheet(); if(typeof openV95SyncCenterModal==='function') openV95SyncCenterModal(); else if(typeof openCloudModal==='function') openCloudModal();" },
                    { ic: "✏️", label: "تخصيص مسميات الحقول", fn: "closeV97BottomSheet(); if(typeof openFieldLabelsModal==='function') openFieldLabelsModal();" },
                    { ic: "🔐", label: "تغيير رمز الدخول", fn: "closeV97BottomSheet(); if(typeof openChangePasswordModal==='function') openChangePasswordModal();" },
                    { ic: "🎨", label: "تبديل الثيم (نهاري/ليلي)", fn: "closeV97BottomSheet(); if(typeof changeTheme==='function') changeTheme(appData.theme==='midnight-azure'?'mist-sky':'midnight-azure');" },
                    { ic: "📲", label: "تثبيت التطبيق", fn: "closeV97BottomSheet(); if(typeof installPWAApp==='function') installPWAApp();" },
                    { ic: "🚪", label: "تسجيل خروج / قفل", fn: "closeV97BottomSheet(); if(typeof lockSystem==='function') lockSystem();", danger: true }
                ] : [
                    { ic: "🔄", label: "مزامنة وتحديث القسم", fn: "closeV97BottomSheet(); if(typeof pullFromCloud==='function') pullFromCloud(true);" },
                    { ic: "🎨", label: "تبديل الثيم (نهاري/ليلي)", fn: "closeV97BottomSheet(); if(typeof changeTheme==='function') changeTheme(appData.theme==='midnight-azure'?'mist-sky':'midnight-azure');" },
                    { ic: "📲", label: "تثبيت التطبيق", fn: "closeV97BottomSheet(); if(typeof installPWAApp==='function') installPWAApp();" },
                    { ic: "🚪", label: "تسجيل خروج", fn: "closeV97BottomSheet(); if(typeof lockSystem==='function') lockSystem();", danger: true }
                ];
                gridEl.innerHTML = items.map(it => `
                    <button type="button" onclick="${it.fn}" class="v97-sheet-btn" style="${it.danger ? 'border-color:rgba(244,63,94,0.45);color:#fda4af;' : ''}">
                        <span class="text-base">${it.ic}</span><span>${it.label}</span>
                    </button>
                `).join("");
            }

            document.getElementById("basmaMobileSheetBackdrop").classList.add("open");
            document.getElementById("basmaMobileBottomSheet").classList.add("open");
        };

        window.closeV97BottomSheet = function() {
            document.getElementById("basmaMobileSheetBackdrop")?.classList.remove("open");
            document.getElementById("basmaMobileBottomSheet")?.classList.remove("open");
        };

        // ==================== 2) بناء بطاقات الهاتف للسجل الشامل (#view-master) ====================
        function buildMasterMobileCardsFromTable() {
            const tbody = document.getElementById("masterTableBody");
            if (!tbody) return;
            const tableWrap = tbody.closest(".lux-card") || tbody.parentElement;
            if (!tableWrap) return;

            let viewBar = document.getElementById("v97MasterViewBar");
            if (!viewBar) {
                viewBar = document.createElement("div");
                viewBar.id = "v97MasterViewBar";
                viewBar.className = "v97-mobile-view-bar no-print";
                tableWrap.insertBefore(viewBar, tableWrap.firstChild);
            }

            let cardsWrap = document.getElementById("v97MasterMobileCards");
            if (!cardsWrap) {
                cardsWrap = document.createElement("div");
                cardsWrap.id = "v97MasterMobileCards";
                cardsWrap.className = "v97-mobile-cards-wrap";
                tableWrap.insertBefore(cardsWrap, viewBar.nextSibling);
            }

            const visibleRows = Array.from(tbody.querySelectorAll("tr")).filter(tr => tr.style.display !== "none" && tr.children.length >= 15);
            viewBar.innerHTML = `
                <span class="text-xs font-extrabold text-sky-400">📋 المعروض: <b class="num-mono">${visibleRows.length}</b> موظف</span>
                <div class="v97-mode-pills">
                    <button type="button" onclick="if(window._basmaV97Mobile.forceDesktopTables) toggleV97MobileTableMode()" class="v97-mode-pill ${!stateV97.forceDesktopTables ? 'active' : ''}">📱 بطاقات</button>
                    <button type="button" onclick="if(!window._basmaV97Mobile.forceDesktopTables) toggleV97MobileTableMode()" class="v97-mode-pill ${stateV97.forceDesktopTables ? 'active' : ''}">📊 جدول</button>
                </div>
            `;

            if (visibleRows.length === 0) {
                cardsWrap.innerHTML = `<div class="p-6 text-center text-xs opacity-75">لا يوجد موظفون مطابقون لخيارات البحث أو التصفية الحالية.</div>`;
                return;
            }

            cardsWrap.innerHTML = "";
            const frag = document.createDocumentFragment();

            visibleRows.forEach((tr) => {
                const cells = tr.children;
                const empId = (cells[1]?.textContent || "").trim();
                const nameCell = cells[2];
                const mainDept = (cells[3]?.textContent || "").trim();
                const subDept = (cells[4]?.textContent || "").trim();
                const natId = (cells[5]?.textContent || "—").trim();
                const dob = (cells[6]?.textContent || "—").trim();
                const phone = (cells[7]?.textContent || "—").trim();
                const hireDate = (cells[8]?.textContent || "—").trim();
                const endDate = (cells[9]?.textContent || "—").trim();
                const statusTxt = (cells[10]?.textContent || "").trim();
                const ageTxt = (cells[11]?.textContent || "—").trim();
                const serviceTxt = (cells[12]?.textContent || "—").trim();
                const shiftTxt = (cells[13]?.textContent || "—").trim();
                const salaryTxt = (cells[14]?.textContent || "0").trim();
                const customTxt = (cells[15]?.textContent || "—").trim();
                const notesTxt = (cells[16]?.textContent || "—").trim();
                const actionCell = cells[cells.length - 1];

                const isStopped = statusTxt.includes("متوقف");
                const isExpanded = stateV97.expandedEmpIds.has(empId);

                const card = document.createElement("div");
                card.className = `v97-emp-card ${isStopped ? "v97-card-stopped" : "v97-card-active"}`;

                const topDiv = document.createElement("div");
                topDiv.className = "v97-card-top";

                const titleWrap = document.createElement("div");
                titleWrap.className = "v97-card-title-wrap";

                const nameRow = document.createElement("div");
                nameRow.className = "v97-card-name-row";
                const idChip = document.createElement("span");
                idChip.className = "v97-id-chip num-mono";
                idChip.textContent = `#${empId}`;
                nameRow.appendChild(idChip);

                // استنساخ محتوى خلية الاسم مع الشارات وأيقونة الواتساب
                if (nameCell) {
                    const clonedName = nameCell.cloneNode(true);
                    clonedName.style.display = "inline-flex";
                    clonedName.style.alignItems = "center";
                    clonedName.style.flexWrap = "wrap";
                    clonedName.style.gap = "5px";
                    nameRow.appendChild(clonedName);
                }
                titleWrap.appendChild(nameRow);

                const metaChips = document.createElement("div");
                metaChips.className = "v97-meta-chips";
                metaChips.innerHTML = `
                    <span class="v97-meta-pill">🏢 ${mainDept}${subDept && subDept !== "—" ? " • " + subDept : ""}</span>
                    <span class="v97-meta-pill" style="${isStopped ? 'color:#f43f5e;border-color:rgba(244,63,94,0.4);' : 'color:#10b981;border-color:rgba(16,185,129,0.4);'}">${statusTxt || "نشط"}</span>
                    <span class="v97-meta-pill">🕒 ${shiftTxt}</span>
                    ${phone && phone !== "—" ? `<span class="v97-meta-pill num-mono" dir="ltr">📞 ${phone}</span>` : ""}
                `;
                titleWrap.appendChild(metaChips);

                const salChip = document.createElement("div");
                salChip.className = "v97-salary-chip num-mono";
                salChip.textContent = `${salaryTxt} ل.س`;

                topDiv.appendChild(titleWrap);
                topDiv.appendChild(salChip);
                card.appendChild(topDiv);

                // زر توسيع بقية الأعمدة المخفية
                const toggleBtn = document.createElement("button");
                toggleBtn.type = "button";
                toggleBtn.className = "v97-details-toggle";
                toggleBtn.textContent = isExpanded ? "▲ إخفاء التفاصيل الإضافية" : "▼ عرض الهوية والتواريخ والعمر والملاحظات";

                const detailsBox = document.createElement("div");
                detailsBox.className = "v97-details-grid";
                if (!isExpanded) detailsBox.style.display = "none";
                detailsBox.innerHTML = `
                    <div class="v97-detail-item"><span>الرقم الوطني</span><b class="num-mono">${natId}</b></div>
                    <div class="v97-detail-item"><span>تاريخ الميلاد / العمر</span><b class="num-mono">${dob} (${ageTxt})</b></div>
                    <div class="v97-detail-item"><span>تاريخ التعيين</span><b class="num-mono">${hireDate}</b></div>
                    <div class="v97-detail-item"><span>مدة الخدمة</span><b>${serviceTxt}</b></div>
                    <div class="v97-detail-item"><span>تاريخ الانفكاك</span><b class="num-mono">${endDate}</b></div>
                    <div class="v97-detail-item"><span>زمرة الدم / إضافي</span><b>${customTxt}</b></div>
                    ${notesTxt && notesTxt !== "—" ? `<div class="v97-detail-item" style="grid-column: span 2;"><span>ملاحظات</span><b>${notesTxt}</b></div>` : ""}
                `;

                toggleBtn.onclick = () => {
                    if (stateV97.expandedEmpIds.has(empId)) {
                        stateV97.expandedEmpIds.delete(empId);
                        detailsBox.style.display = "none";
                        toggleBtn.textContent = "▼ عرض الهوية والتواريخ والعمر والملاحظات";
                    } else {
                        stateV97.expandedEmpIds.add(empId);
                        detailsBox.style.display = "grid";
                        toggleBtn.textContent = "▲ إخفاء التفاصيل الإضافية";
                    }
                };

                card.appendChild(toggleBtn);
                card.appendChild(detailsBox);

                // استنساخ جميع أزرار الإجراءات من الصف الأصلي وربطها مباشرة
                if (actionCell) {
                    const actionsBar = document.createElement("div");
                    actionsBar.className = "v97-card-actions";
                    const origButtons = Array.from(actionCell.querySelectorAll("button, a"));
                    origButtons.forEach(origBtn => {
                        if (origBtn.style.display === "none") return;
                        const cloneBtn = origBtn.cloneNode(true);
                        cloneBtn.removeAttribute("onclick");
                        cloneBtn.addEventListener("click", (ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            origBtn.click();
                        });
                        actionsBar.appendChild(cloneBtn);
                    });
                    if (actionsBar.children.length > 0) {
                        card.appendChild(actionsBar);
                    }
                }

                frag.appendChild(card);
            });

            cardsWrap.appendChild(frag);
        }

        // ==================== 3) بناء بطاقات الهاتف لمسير الرواتب (#view-payroll) ====================
        function buildPayrollMobileCardsFromTable() {
            const tbody = document.getElementById("payrollTableBody");
            if (!tbody) return;
            const tableContainer = tbody.closest(".overflow-x-auto");
            if (!tableContainer) return;

            let viewBar = document.getElementById("v97PayrollViewBar");
            if (!viewBar) {
                viewBar = document.createElement("div");
                viewBar.id = "v97PayrollViewBar";
                viewBar.className = "v97-mobile-view-bar no-print";
                tableContainer.insertBefore(viewBar, tableContainer.firstChild);
            }

            let cardsWrap = document.getElementById("v97PayrollMobileCards");
            if (!cardsWrap) {
                cardsWrap = document.createElement("div");
                cardsWrap.id = "v97PayrollMobileCards";
                cardsWrap.className = "v97-mobile-cards-wrap";
                tableContainer.insertBefore(cardsWrap, viewBar.nextSibling);
            }

            const visibleRows = Array.from(tbody.querySelectorAll("tr")).filter(tr => tr.style.display !== "none" && tr.children.length >= 13);
            viewBar.innerHTML = `
                <span class="text-xs font-extrabold text-slate-800">💰 كشف الرواتب: <b class="num-mono text-sky-800">${visibleRows.length}</b> موظف</span>
                <div class="v97-mode-pills" style="background:#e2e8f0;border-color:#cbd5e1;">
                    <button type="button" onclick="if(window._basmaV97Mobile.forceDesktopTables) toggleV97MobileTableMode()" class="v97-mode-pill ${!stateV97.forceDesktopTables ? 'active' : ''}" style="${stateV97.forceDesktopTables ? 'color:#334155;' : ''}">📱 بطاقات</button>
                    <button type="button" onclick="if(!window._basmaV97Mobile.forceDesktopTables) toggleV97MobileTableMode()" class="v97-mode-pill ${stateV97.forceDesktopTables ? 'active' : ''}" style="${!stateV97.forceDesktopTables ? 'color:#334155;' : ''}">📊 جدول</button>
                </div>
            `;

            if (visibleRows.length === 0) {
                cardsWrap.innerHTML = `<div class="p-6 text-center text-xs text-slate-600 font-bold">لا يوجد موظفون في مسير الرواتب حسب التصفية الحالية.</div>`;
                return;
            }

            cardsWrap.innerHTML = "";
            const frag = document.createDocumentFragment();

            visibleRows.forEach((tr) => {
                const cells = tr.children;
                const rankTxt = (cells[0]?.textContent || "").trim();
                const empId = (cells[1]?.textContent || "").trim();
                const nameCell = cells[2];
                const deptTxt = (cells[3]?.textContent || "").trim();
                const origSelect = cells[4]?.querySelector("select");
                const baseSalTxt = (cells[5]?.textContent || "0").trim();
                const origHoursInput = cells[6]?.querySelector("input");
                const unitLabel = (cells[6]?.querySelector("span")?.textContent || "ساعة").trim();
                const otHtml = cells[7]?.innerHTML || "0";
                const leaveHtml = cells[8]?.innerHTML || "0 / 15";
                const shortDedTxt = (cells[9]?.textContent || "0").trim();
                const bonusTxt = (cells[10]?.textContent || "0").trim();
                const manualDedTxt = (cells[11]?.textContent || "0").trim();
                const netSalTxt = (cells[12]?.textContent || "0").trim();
                const actionCell = cells[cells.length - 1];

                const card = document.createElement("div");
                card.className = "v97-pay-card";

                // رأس البطاقة
                const top = document.createElement("div");
                top.className = "flex items-start justify-between gap-2";
                const leftInfo = document.createElement("div");
                leftInfo.className = "flex flex-col gap-1 min-w-0";

                const nameLine = document.createElement("div");
                nameLine.className = "flex items-center flex-wrap gap-1.5 font-black text-sm text-slate-950";
                nameLine.innerHTML = `<span class="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] num-mono">${rankTxt}</span><span class="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[11px] num-mono font-extrabold">#${empId}</span>`;
                if (nameCell) {
                    const nc = nameCell.cloneNode(true);
                    nc.style.display = "inline-flex";
                    nc.style.alignItems = "center";
                    nc.style.flexWrap = "wrap";
                    nc.style.gap = "4px";
                    nameLine.appendChild(nc);
                }
                leftInfo.appendChild(nameLine);

                const deptSub = document.createElement("div");
                deptSub.className = "text-[11px] font-bold text-slate-600";
                deptSub.textContent = `🏢 القسم: ${deptTxt}`;
                leftInfo.appendChild(deptSub);

                top.appendChild(leftInfo);
                card.appendChild(top);

                // شريط صافي الراتب المستحق البارز
                const netBanner = document.createElement("div");
                netBanner.className = "v97-pay-net-box";
                netBanner.innerHTML = `
                    <span class="text-xs font-extrabold text-amber-950">💰 صافي الراتب المستحق:</span>
                    <b class="text-base num-mono font-black text-amber-950">${netSalTxt} ل.س</b>
                `;
                card.appendChild(netBanner);

                // صف التحكم المباشر بالنظام وساعات/أيام الدوام الفعلي (مرتبط حياً بالمدخلات الأصلية)
                if (origSelect && origHoursInput) {
                    const ctrlRow = document.createElement("div");
                    ctrlRow.className = "v97-pay-controls-row";

                    const modeDiv = document.createElement("div");
                    modeDiv.innerHTML = `<label class="block text-[10px] font-extrabold text-slate-600 mb-1">نظام الحساب</label>`;
                    const mSel = document.createElement("select");
                    mSel.className = "w-full h-[34px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-extrabold text-slate-900";
                    mSel.innerHTML = origSelect.innerHTML;
                    mSel.value = origSelect.value;
                    mSel.onchange = () => {
                        origSelect.value = mSel.value;
                        origSelect.dispatchEvent(new Event("change", { bubbles: true }));
                    };
                    modeDiv.appendChild(mSel);

                    const hoursDiv = document.createElement("div");
                    hoursDiv.innerHTML = `<label class="block text-[10px] font-extrabold text-sky-900 mb-1">الدوام الفعلي (${unitLabel})</label>`;
                    const stepper = document.createElement("div");
                    stepper.className = "v97-stepper-wrap";

                    const btnMinus = document.createElement("button");
                    btnMinus.type = "button";
                    btnMinus.className = "v97-step-btn";
                    btnMinus.textContent = "−";

                    const hInput = document.createElement("input");
                    hInput.type = "number";
                    hInput.step = origHoursInput.step || "0.5";
                    hInput.min = "0";
                    hInput.className = "v97-step-input num-mono";
                    hInput.value = origHoursInput.value;

                    const btnPlus = document.createElement("button");
                    btnPlus.type = "button";
                    btnPlus.className = "v97-step-btn";
                    btnPlus.textContent = "+";

                    const commitVal = (newVal) => {
                        const clean = Math.max(0, Number(newVal) || 0);
                        hInput.value = clean;
                        origHoursInput.value = clean;
                        origHoursInput.dispatchEvent(new Event("change", { bubbles: true }));
                    };

                    btnMinus.onclick = () => commitVal((Number(hInput.value) || 0) - 1);
                    btnPlus.onclick = () => commitVal((Number(hInput.value) || 0) + 1);
                    hInput.onchange = () => commitVal(hInput.value);

                    stepper.appendChild(btnMinus);
                    stepper.appendChild(hInput);
                    stepper.appendChild(btnPlus);
                    hoursDiv.appendChild(stepper);

                    ctrlRow.appendChild(modeDiv);
                    ctrlRow.appendChild(hoursDiv);
                    card.appendChild(ctrlRow);
                }

                // شبكة التفاصيل المالية 2×3
                const grid = document.createElement("div");
                grid.className = "v97-pay-grid";
                grid.innerHTML = `
                    <div class="v97-pay-cell"><span>الراتب الأساسي</span><b class="num-mono text-slate-900">${baseSalTxt}</b></div>
                    <div class="v97-pay-cell"><span>الإضافي (×1.5)</span><b class="num-mono text-emerald-700">${otHtml}</b></div>
                    <div class="v97-pay-cell"><span>إجازات مبررة</span><b class="num-mono text-sky-900">${leaveHtml}</b></div>
                    <div class="v97-pay-cell"><span>حسم الغياب</span><b class="num-mono text-rose-700">${shortDedTxt}</b></div>
                    <div class="v97-pay-cell"><span>المكافآت</span><b class="num-mono text-emerald-700">${bonusTxt}</b></div>
                    <div class="v97-pay-cell"><span>السلف والخصم</span><b class="num-mono text-rose-700">${manualDedTxt}</b></div>
                `;
                card.appendChild(grid);

                // أزرار الإجراءات السريعة (سلفة / إجازة / واتساب / مشاركة التقرير)
                if (actionCell) {
                    const actionsBar = document.createElement("div");
                    actionsBar.className = "v97-card-actions";
                    actionsBar.style.borderTopColor = "#e2e8f0";
                    const origButtons = Array.from(actionCell.querySelectorAll("button, a"));
                    origButtons.forEach(origBtn => {
                        if (origBtn.style.display === "none") return;
                        const cloneBtn = origBtn.cloneNode(true);
                        cloneBtn.removeAttribute("onclick");
                        cloneBtn.addEventListener("click", (ev) => {
                            ev.preventDefault();
                            ev.stopPropagation();
                            origBtn.click();
                        });
                        actionsBar.appendChild(cloneBtn);
                    });
                    if (actionsBar.children.length > 0) {
                        card.appendChild(actionsBar);
                    }
                }

                frag.appendChild(card);
            });

            cardsWrap.appendChild(frag);
        }

        function injectTableSwipeHints() {
            ["view-stats", "view-reports"].forEach(secId => {
                const sec = document.getElementById(secId);
                if (!sec) return;
                sec.querySelectorAll(".overflow-x-auto").forEach(box => {
                    if (box.previousElementSibling && box.previousElementSibling.classList.contains("v97-swipe-hint")) return;
                    const hint = document.createElement("div");
                    hint.className = "v97-swipe-hint no-print";
                    hint.textContent = "↔ اسحب الجدول أفقياً لعرض كافة الأعمدة";
                    box.parentNode.insertBefore(hint, box);
                });
            });
        }

        function refreshAllMobileCardsV97() {
            syncMobileTopBarData();
            injectTableSwipeHints();
            if (!stateV97.isMobileViewport) return;
            buildMasterMobileCardsFromTable();
            buildPayrollMobileCardsFromTable();
        }

        function scheduleMobileRefreshV97() {
            clearTimeout(stateV97.refreshTimer);
            stateV97.refreshTimer = setTimeout(refreshAllMobileCardsV97, 75);
        }

        // ==================== 4) ربط دورة التحديث والتنقل تلقائياً ====================
        const _v97OrigSwitchTab = window.switchTab;
        if (typeof _v97OrigSwitchTab === "function") {
            window.switchTab = function(tabName) {
                const res = _v97OrigSwitchTab.apply(this, arguments);
                updateBottomNavActive(tabName);
                scheduleMobileRefreshV97();
                return res;
            };
        }

        const _v97OrigRenderAll = window.renderAllViews;
        if (typeof _v97OrigRenderAll === "function") {
            window.renderAllViews = function() {
                const res = _v97OrigRenderAll.apply(this, arguments);
                scheduleMobileRefreshV97();
                return res;
            };
        }

        const _v97OrigRenderMaster = window.renderMasterTable;
        if (typeof _v97OrigRenderMaster === "function") {
            window.renderMasterTable = function() {
                const res = _v97OrigRenderMaster.apply(this, arguments);
                scheduleMobileRefreshV97();
                return res;
            };
        }

        const _v97OrigRenderPayroll = window.renderPayrollView;
        if (typeof _v97OrigRenderPayroll === "function") {
            window.renderPayrollView = function() {
                const res = _v97OrigRenderPayroll.apply(this, arguments);
                scheduleMobileRefreshV97();
                return res;
            };
        }

        window.addEventListener("resize", () => {
            detectMobileOrApp();
            scheduleMobileRefreshV97();
        });
        window.addEventListener("online", syncMobileTopBarData);
        window.addEventListener("offline", syncMobileTopBarData);

        // مراقبة تغيرات الجداول لضمان تحديث البطاقات بعد كل فلتر أو إضافة شارة من الوحدات الأخرى
        setTimeout(() => {
            detectMobileOrApp();
            ensureMobileAppShellDOM();
            refreshAllMobileCardsV97();

            const obs = new MutationObserver(() => scheduleMobileRefreshV97());
            ["masterTableBody", "payrollTableBody"].forEach(id => {
                const el = document.getElementById(id);
                if (el) obs.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
            });
        }, 300);
    } catch (err) {
        console.error("[Basma v97 Mobile UI warning]", err);
    }
})();
