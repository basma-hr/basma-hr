// ==================== 0. دوال الأمان وتعقيم المدخلات المبكّرة (v90 Security Core) ====================
function escapeHtmlV75(str) {
    return String(str == null ? "" : str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
function sanitizeUserTextV75(str, maxLen = 400) {
    return String(str == null ? "" : str)
        .replace(/[\u0000-\u001F\u007F]/g, " ")
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, maxLen);
}

// ==================== 01. النواة الأساسية، المتغيرات العامة، والجداول والرواتب الأولية ====================
const BASMA_CLIENT_SLUG = (new URLSearchParams(window.location.search).get("c") || "").trim().toLowerCase().replace(/[^a-z0-9_\-]/g, "");
        const BASMA_STORAGE_KEY = BASMA_CLIENT_SLUG ? ("hr_royal_os_v26_c_" + BASMA_CLIENT_SLUG) : "hr_royal_os_v26";
        const OWNER_NAME = "علاء الدين العبود";
        const OWNER_ROLE = "مدير الموارد البشرية (HR)";
        const OWNER_PHONE = "0997811005";
        const STANDARD_MONTHLY_HOURS = 208;

        // ==================== 1. مولد صوت الإنذار التفاعلي (Web Audio Alarm) ====================
        function playAlertAlarmSound() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                const notes = [880, 1174.66, 880, 1318.51];
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = "triangle";
                    osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
                    gain.gain.setValueAtTime(0.22, ctx.currentTime + idx * 0.14);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.13);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + idx * 0.14);
                    osc.stop(ctx.currentTime + idx * 0.14 + 0.13);
                });
            } catch (e) {}
        }

        // ==================== 2. محرك التواصل عبر واتساب مع رسالة تعريفية ====================
        function formatSyrianWhatsAppNumber(rawPhone) {
            if (!rawPhone) return "";
            let digits = String(rawPhone).replace(/\D/g, "");
            if (digits.startsWith("00")) digits = digits.slice(2);
            if (digits.startsWith("09") && digits.length === 10) {
                digits = "963" + digits.slice(1);
            } else if (digits.startsWith("9") && digits.length === 9) {
                digits = "963" + digits;
            }
            return digits;
        }

        function buildWhatsAppBadgeHTML(emp) {
            const cleanNum = formatSyrianWhatsAppNumber(emp.phone);
            if (!cleanNum) return "";
            const senderIdentity = (sessionRole === "dept_head" && sessionDept)
                ? `رئيس قسم (${sessionDept}) في ${curComp().name}`
                : `${OWNER_NAME} — ${OWNER_ROLE} في ${curComp().name}`;
            const msg = `مرحباً ${emp.name}،\nمعك ${senderIdentity}.\nنتواصل معك بخصوص العمل في قسم (${emp.mainDept} - ${emp.subDept}).`;
            const url = `https://wa.me/${cleanNum}?text=${encodeURIComponent(msg)}`;
            return `
                <a href="${url}" target="_blank" rel="noopener noreferrer" class="wa-inline-btn no-print" title="مراسلة ${emp.name} عبر واتساب (${emp.phone})">
                    <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 fill-current"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.126.556 4.122 1.528 5.854l-1.528 5.576 5.713-1.498c1.681.916 3.606 1.439 5.657 1.439 6.627 0 12-5.373 12-12s-5.373-12-11.37-11.371z"/></svg>
                </a>
            `;
        }

        // ==================== 3. تفعيل تثبيت الموقع كتطبيق (PWA) ====================
        let deferredPwaPrompt = null;
        (function initPWA() {
            const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="110" fill="#07101e"/><circle cx="256" cy="256" r="200" fill="none" stroke="#38bdf8" stroke-width="16"/><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" fill="#38bdf8" font-family="sans-serif" font-weight="900" font-size="175">HR</text></svg>`;
            const iconUrl = "data:image/svg+xml;utf8," + encodeURIComponent(svgIcon);
            const manifestObj = {
                name: "منظومة علاء الدين العبود — الموارد البشرية (HR)",
                short_name: "منظومة HR",
                start_url: window.location.href,
                display: "standalone",
                background_color: "#07101e",
                theme_color: "#07101e",
                orientation: "any",
                icons: [
                    { src: iconUrl, sizes: "192x192", type: "image/svg+xml", purpose: "any maskable" },
                    { src: iconUrl, sizes: "512x512", type: "image/svg+xml", purpose: "any maskable" }
                ]
            };
            const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: "application/manifest+json" });
            document.getElementById("pwaManifestLink").setAttribute("href", URL.createObjectURL(manifestBlob));

            if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
                const swCode = `
                    self.addEventListener('install', e => self.skipWaiting());
                    self.addEventListener('activate', e => e.waitUntil(clients.claim()));
                    self.addEventListener('fetch', e => {});
                `;
                const swBlob = new Blob([swCode], { type: "application/javascript" });
                navigator.serviceWorker.register(URL.createObjectURL(swBlob)).catch(() => {});
            }

            window.addEventListener("beforeinstallprompt", (e) => {
                e.preventDefault();
                deferredPwaPrompt = e;
            });
        })();

        async function installPWAApp() {
            if (deferredPwaPrompt) {
                deferredPwaPrompt.prompt();
                const { outcome } = await deferredPwaPrompt.userChoice;
                if (outcome === "accepted") showToast("📲 جاري تثبيت المنظومة كتطبيق على جهازك");
                deferredPwaPrompt = null;
            } else {
                alert("📲 لتثبيت المنظومة كتطبيق على هاتفك:\n\n• في متصفح Chrome (أندرويد): اضغط على النقاط الثلاث (⋮) أعلى المتصفح واختر (تثبيت التطبيق / الإضافة إلى الشاشة الرئيسية).\n• في متصفح Safari (آيفون): اضغط على زر المشاركة (Share) بالأسفل واختر (إضافة إلى الشاشة الرئيسية / Add to Home Screen).");
            }
        }

        const defaultFieldLabels = {
            id: "رقم الموظف (ID)", name: "الاسم الكامل للموظف", mainDept: "القسم الرئيسي", subDept: "القسم الفرعي",
            natId: "الرقم الوطني", dob: "تاريخ الميلاد", phone: "رقم الهاتف", hireDate: "تاريخ التعيين",
            endDate: "تاريخ الانتهاء", shift: "نظام الوردية", salary: "الراتب الأساسي", custom: "زمرة الدم", notes: "ملاحظات إضافية"
        };

        const excelHandles = {};
        let activeMasterFilter = "الكل";
        let currentSearchedEmpId = null;
        let currentFilteredReportList = [];
        let toastTimer = null;
        let sessionRole = "hr";
        let sessionDept = null;
        let urlLockedDept = null;
        let isLoggedIn = false;

        function showToast(msg) {
            const el = document.getElementById("futuristicToast");
            document.getElementById("toastText").innerText = msg;
            el.classList.add("show");
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => el.classList.remove("show"), 3500);
        }

        const defaultMultiState = {
            isDefaultSeed: true,
            updatedAt: 0,
            activeCompanyId: "orontes",
            theme: "mist-sky",
                        cloudUrl: "",
            autoSync: true,
            fieldLabels: { ...defaultFieldLabels },
            companies: {
                "orontes": {
                    id: "orontes",
                    name: "مطعم أورانتس (Orontes Restaurant)",
                    cloudUrl: "",
                    autoSync: true,
                    deptPasswords: {
                        "المطبخ": "kitchen2026",
                        "الصالة": "hall2026",
                        "البار": "bar2026",
                        "الاراكيل": "shisha2026",
                        "التنظيف": "clean2026",
                        "المحاسبة": "acc2026"
                    },
                    hrAlerts: [],
                    departments: {
                        "المطبخ": ["موظفين رئيسيين", "عمال جلي", "عمال نظافة"],
                        "الصالة": ["الكابتن", "الكوميك"],
                        "البار": ["باريستا", "تحضير مشروبات وعصائر", "موظف بار", "مشرف بار"],
                        "الاراكيل": ["معلم أراكيل", "مساعد أراكيل", "موظف أراكيل"],
                        "التنظيف": ["عمال نظافة صالات", "عمال نظافة مرافق", "موظف تنظيف", "نظافة عامة"],
                        "المحاسبة": ["محاسب", "كاشير"]
                    },
                    employees: []
                }
            }
        };

        try { localStorage.removeItem(BASMA_STORAGE_KEY); } catch(e) {}
        let appData = JSON.parse(JSON.stringify(defaultMultiState));
        if (!appData.fieldLabels) appData.fieldLabels = { ...defaultFieldLabels };
                        Object.values(appData.companies).forEach(c => {
                        if (c.autoSync === undefined) c.autoSync = true;
            if (!c.deptPasswords) c.deptPasswords = {};
            const defaultDepts = defaultMultiState.companies[c.id]?.deptPasswords || {};
            Object.keys(c.departments).forEach((d, idx) => {
                /* deptPasswords managed via Supabase secure vault */
            });
            if (!c.hrAlerts) c.hrAlerts = [];
            (c.employees || []).forEach(emp => {
                if (emp.workHours === undefined) emp.workHours = STANDARD_MONTHLY_HOURS;
                if (emp.bonus === undefined) emp.bonus = 0;
                if (emp.deductions === undefined) emp.deductions = 0;
            });
        });
        if (!["midnight-azure", "mist-sky", "deep-sapphire"].includes(appData.theme)) appData.theme = "midnight-azure";

        // mousemove spotlight disabled for 60fps performance

        function curComp() { return appData.companies[appData.activeCompanyId]; }
        function L(key) { return appData.fieldLabels[key] || defaultFieldLabels[key]; }

        function detectUrlDeptParam() {
            const params = new URLSearchParams(window.location.search);
            const deptParam = params.get("dept");
            const compParam = params.get("comp");
            if (compParam && appData.companies[compParam]) appData.activeCompanyId = compParam;
            if (deptParam && curComp().departments[deptParam]) {
                urlLockedDept = deptParam;
                document.getElementById("loginRolePill").innerText = `بوابة رئيس قسم: ${deptParam}`;
                document.getElementById("loginSubTitle").innerText = `الدخول المخصص لرئيس قسم (${deptParam}) — إضافة وتعديل عمال القسم فقط`;
                document.getElementById("loginPassLabel").innerText = `🔒 كلمة سر رئيس قسم (${deptParam}):`;
            } else {
                urlLockedDept = null;
            }
        }

        function getActiveCloudEndpoint() {
            return (curComp().cloudUrl || appData.cloudUrl || "").trim();
        }

/* [v90 dedup: pushToCloud] */

/* [v90 dedup: pullFromCloud] */

        function recordDeptHeadAlert(actionType, emp) {
            if (sessionRole !== "dept_head" || !sessionDept) return;
            const alertItem = {
                id: "alt_" + Date.now(),
                time: new Date().toLocaleString("ar-SY"),
                dept: sessionDept,
                action: actionType,
                empId: emp.id,
                empName: emp.name,
                subDept: emp.subDept || "",
                read: false
            };
            curComp().hrAlerts.unshift(alertItem);
            if (curComp().hrAlerts.length > 100) curComp().hrAlerts = curComp().hrAlerts.slice(0, 100);
            /* cloud-only: no localStorage */
            renderAlertsUI();
            playAlertAlarmSound();
            showToast(`🔔 تم إرسال التنبيه وحفظ العملية (${actionType}: ${emp.name}) لدى الإدارة`);
        }

        function renderAlertsUI() {
            const alerts = curComp().hrAlerts || [];
            const unread = alerts.filter(a => !a.read).length;
            const badge = document.getElementById("hrUnreadBadge");
            const dashCount = document.getElementById("dashAlertCount");
            const latestText = document.getElementById("dashLatestAlertText");
            if (badge) badge.innerText = unread;
            if (dashCount) dashCount.innerText = unread;
            if (latestText) {
                if (alerts.length > 0) {
                    const top = alerts[0];
                    latestText.innerHTML = `رئيس قسم <b>(${top.dept})</b> قام بـ <b class="text-sky-400">${top.action}</b> العامل: <b>${top.empName}</b> (ID: <span class="num-mono">${top.empId}</span>) — <span class="text-slate-400 num-mono">${top.time}</span>`;
                } else {
                    latestText.innerText = "لا توجد تنبيهات جديدة من رؤساء الأقسام حتى الآن";
                }
            }
        }

        function openAlertsModal() {
            const alerts = curComp().hrAlerts || [];
            const box = document.getElementById("alertsListContainer");
            box.innerHTML = !alerts.length
                ? `<p class="text-center text-slate-400 py-6">لا توجد تنبيهات مسجلة حالياً.</p>`
                : alerts.map(a => `
                    <div class="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${a.read ? 'opacity-75' : 'border-sky-400/50 bg-sky-500/10'}" style="border-color: var(--border-subtle);">
                        <div>
                            <div class="flex items-center gap-2">
                                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${a.action === 'حذف' ? 'bg-rose-500/20 text-rose-300' : 'bg-sky-500/20 text-sky-300'}">${a.action} عامل</span>
                                <b class="text-sky-300">رئيس قسم (${a.dept})</b><span>—</span><b>${a.empName}</b><span class="num-mono text-slate-400">(ID: ${a.empId})</span>
                            </div>
                            <p class="text-[11px] text-slate-400 mt-1">القسم الفرعي: ${a.subDept || '—'} | الوقت: <span class="num-mono">${a.time}</span></p>
                        </div>
                        ${!a.read ? `<span class="px-2 py-0.5 rounded bg-sky-500 text-slate-950 text-[10px] font-bold">جديد</span>` : ''}
                    </div>
                `).join("");
            document.getElementById("alertsModal").classList.remove("hidden");
            document.getElementById("alertsModal").classList.add("flex");
        }
/* [v90 dedup: closeAlertsModal] */
        async function markAllAlertsRead() {
            (curComp().hrAlerts || []).forEach(a => a.read = true);
            await persistData();
        }
        async function clearAllAlerts() {
            curComp().hrAlerts = [];
            await persistData();
            openAlertsModal();
        }

/* [v90 dedup: openDeptHeadsModal] */
        function closeDeptHeadsModal() {
            document.getElementById("deptHeadsModal").classList.add("hidden");
            document.getElementById("deptHeadsModal").classList.remove("flex");
        }
        async function saveDeptHeadsConfig() {
            document.querySelectorAll("[data-dept-pass]").forEach(inp => {
                const d = inp.getAttribute("data-dept-pass"), v = inp.value.trim();
                if (v) curComp().deptPasswords[d] = v;
            });
            closeDeptHeadsModal();
            await persistData();
            showToast("✅ تم حفظ ومزامنة كلمات سر رؤساء الأقسام على السيرفر فوراً");
        }
        function copyDeptLink(link) {
            if (navigator.clipboard) navigator.clipboard.writeText(link);
            showToast("تم نسخ رابط رئيس القسم إلى الحافظة");
        }

        function openCloudModal() {
            document.getElementById("cloud_scriptUrl").value = curComp().cloudUrl || "";
            document.getElementById("cloud_autoSync").checked = curComp().autoSync !== false;
            document.getElementById("cloudModal").classList.remove("hidden");
            document.getElementById("cloudModal").classList.add("flex");
        }
        function closeCloudModal() {
            document.getElementById("cloudModal").classList.add("hidden");
            document.getElementById("cloudModal").classList.remove("flex");
        }
        async function saveCloudConfig() {
            const val = document.getElementById("cloud_scriptUrl").value.trim();
            curComp().cloudUrl = val;
            appData.cloudUrl = val;
            curComp().autoSync = document.getElementById("cloud_autoSync").checked;
            closeCloudModal();
            await persistData();
            showToast("☁️ تم حفظ إعدادات السحابة ومزامنة القاعدة");
        }

/* [v90 dedup: applyRolePermissionsToUI] */

        // عرض جدول عمال القسم لرئيس القسم (مع أيقونة واتساب وتلوين أحمر للمتوقف)
        function renderDeptHeadRoster() {
            if (sessionRole !== "dept_head" || !sessionDept) return;
            const list = curComp().employees.filter(e => e.mainDept === sessionDept);
            document.getElementById("deptHeadCountBadge").innerText = list.length;
            document.getElementById("deptHeadRosterBody").innerHTML = list.map(e => {
                const age = calcAge(e.dob);
                const st = getStatus(e.endDate);
                return `
                <tr class="${getRowColorClass(age, st)}">
                    <td class="p-2 border num-mono font-bold text-sky-400" style="border-color: var(--border-subtle);">${e.id}</td>
                    <td class="p-2 border text-right font-bold" style="border-color: var(--border-subtle);">
                        <div class="flex items-center justify-between gap-2">
                            <span>${e.name}</span>
                            ${buildWhatsAppBadgeHTML(e)}
                        </div>
                    </td>
                    <td class="p-2 border" style="border-color: var(--border-subtle);">${e.subDept}</td>
                    <td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.phone || '—'}</td>
                    <td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.hireDate || '—'}</td>
                    <td class="p-2 border num-mono font-bold" style="border-color: var(--border-subtle);">${e.endDate || '—'}</td>
                    <td class="p-2 border font-bold" style="border-color: var(--border-subtle);">${st}</td>
                    <td class="p-2 border" style="border-color: var(--border-subtle);">
                        <div class="flex items-center justify-center gap-1.5">
                            <button onclick="loadEmployeeToForm('${e.id}')" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]"><span>تعديل</span></button>
                            <button onclick="deleteEmployeeById('${e.id}')" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]"><span>حذف</span></button>
                        </div>
                    </td>
                </tr>`;
            }).join("");
        }

        async function deleteEmployeeById(empId) {
            const cleanTargetId = String(empId || "").trim();
            const emp = curComp().employees.find(e => String(e.id || "").trim() === cleanTargetId);
            if (!emp) return;
            if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) {
                alert("غير مسموح لك بحذف موظف خارج قسمك!");
                return;
            }
            if (!confirm(`هل أنت متأكد من حذف سجل الموظف (${emp.name} - ID: ${emp.id}) نهائياً؟`)) return;
            curComp().employees = curComp().employees.filter(e => String(e.id || "").trim() !== cleanTargetId);
            recordDeptHeadAlert("حذف", emp);
            if (document.getElementById("f_id").value.trim() === empId) clearEmployeeForm();
            if (currentSearchedEmpId === empId) currentSearchedEmpId = curComp().employees[0]?.id || null;
            await persistData();
            showToast(`🗑️ تم حذف سجل الموظف (${emp.name}) بنجاح`);
        }

        async function deleteEmployeeFromForm() {
            const empId = document.getElementById("f_id").value.trim();
            if (!empId) {
                alert("يرجى اختيار موظف للتعديل أولاً أو كتابة رقم الموظف (ID) المراد حذفه!");
                return;
            }
            await deleteEmployeeById(empId);
        }

        // ==================== 4. محرك حساب الرواتب والساعات (208 ساعات + إضافي 1.5x) ====================
/* [v90 dedup: calculateEmployeePayroll] */

        function getFilteredPayrollEmployees() {
            const emps = curComp().employees;
            const deptF = document.getElementById("pay_deptFilter")?.value || "الكل";
            const subDeptF = document.getElementById("pay_subDeptFilter")?.value || "الكل";
            const statF = document.getElementById("pay_statusFilter")?.value || "على رأس عمله";
            const q = (document.getElementById("pay_search")?.value || "").trim().toLowerCase();

            return emps.filter(e => {
                const st = getStatus(e.endDate);
                if (deptF !== "الكل" && e.mainDept !== deptF) return false;
                if (subDeptF === "__EXCLUDE__") {
                    if (typeof window.isSubDeptExcludedV80 === "function" && window.isSubDeptExcludedV80("pay", e.mainDept, e.subDept)) return false;
                } else if (subDeptF !== "الكل" && (e.subDept || "عام") !== subDeptF) return false;
                if (statF !== "الكل" && st !== statF) return false;
                if (q) {
                    const blob = `${e.id} ${e.name} ${e.mainDept} ${e.subDept} ${e.phone}`.toLowerCase();
                    if (!blob.includes(q)) return false;
                }
                return true;
            });
        }

/* [v90 dedup: renderPayrollView] */

        async function updateEmpPayrollField(empId, fieldName, rawVal) {
            const emp = curComp().employees.find(e => e.id === empId);
            if (!emp) return;
            emp[fieldName] = Number(rawVal) || 0;
            await persistData();
            showToast(`💰 تم تحديث مسير راتب الموظف (${emp.name})`);
        }

        async function resetAllPayrollHoursTo208() {
            if (!confirm("هل تريد ضبط ساعات الدوام الفعلي لجميع الموظفين على 208 ساعات وتصفير السلف والمكافآت لدورة شهر جديد؟")) return;
            curComp().employees.forEach(e => {
                e.workHours = STANDARD_MONTHLY_HOURS;
                e.bonus = 0;
                e.deductions = 0;
            });
            await persistData();
            showToast("⏱️ تم ضبط 208 ساعات قياسية لكافة الموظفين");
        }

/* [v90 dedup: exportPayrollExcel] */

        function applyFieldLabelsToUI() {
            Object.keys(defaultFieldLabels).forEach(k => { const el = document.getElementById("lbl_" + k); if (el) el.innerText = L(k); });
            document.getElementById("dashTableHeadRow").innerHTML = `<th class="p-2.5 border border-slate-700/60">م</th><th class="p-2.5 border border-slate-700/60">${L('id')}</th><th class="p-2.5 border border-slate-700/60 text-right">${L('name')}</th><th class="p-2.5 border border-slate-700/60">${L('mainDept')}</th><th class="p-2.5 border border-slate-700/60">${L('subDept')}</th><th class="p-2.5 border border-slate-700/60">العمر</th><th class="p-2.5 border border-slate-700/60">${L('hireDate')}</th><th class="p-2.5 border border-slate-700/60">الحالة</th><th class="p-2.5 border border-slate-700/60">${L('shift')}</th><th class="p-2.5 border border-slate-700/60">${L('salary')}</th><th class="p-2.5 border border-slate-700/60">إجراءات</th>`;
            document.getElementById("reportTableHeadRow").innerHTML = `<th class="p-2 border border-slate-600">م</th><th class="p-2 border border-slate-600">${L('id')}</th><th class="p-2 border border-slate-600 text-right">${L('name')}</th><th class="p-2 border border-slate-600">${L('mainDept')}</th><th class="p-2 border border-slate-600">${L('subDept')}</th><th class="p-2 border border-slate-600">${L('natId')}</th><th class="p-2 border border-slate-600">${L('phone')}</th><th class="p-2 border border-slate-600">${L('dob')}</th><th class="p-2 border border-slate-600">العمر</th><th class="p-2 border border-slate-600">${L('hireDate')}</th><th class="p-2 border border-slate-600">${L('endDate')}</th><th class="p-2 border border-slate-600">الحالة</th><th class="p-2 border border-slate-600">${L('shift')}</th><th class="p-2 border border-slate-600">${L('salary')}</th><th class="p-2 border border-slate-600">${L('custom')}</th>`;
            document.getElementById("masterTableHeadRow").innerHTML = `<th class="p-2 border border-slate-700/60">م</th><th class="p-2 border border-slate-700/60">${L('id')}</th><th class="p-2 border border-slate-700/60 text-right">${L('name')}</th><th class="p-2 border border-slate-700/60">${L('mainDept')}</th><th class="p-2 border border-slate-700/60">${L('subDept')}</th><th class="p-2 border border-slate-700/60">${L('natId')}</th><th class="p-2 border border-slate-700/60">${L('dob')}</th><th class="p-2 border border-slate-700/60">${L('phone')}</th><th class="p-2 border border-slate-700/60">${L('hireDate')}</th><th class="p-2 border border-slate-700/60">${L('endDate')}</th><th class="p-2 border border-slate-700/60">الحالة</th><th class="p-2 border border-slate-700/60">العمر</th><th class="p-2 border border-slate-700/60">مدة الخدمة</th><th class="p-2 border border-slate-700/60">${L('shift')}</th><th class="p-2 border border-slate-700/60">${L('salary')}</th><th class="p-2 border border-slate-700/60">${L('custom')}</th><th class="p-2 border border-slate-700/60">${L('notes')}</th><th class="p-2 border border-slate-700/60">إجراءات</th>`;
        }

/* [v90 dedup: openFieldLabelsModal] */
        function closeFieldLabelsModal() { document.getElementById("fieldLabelsModal").classList.add("hidden"); document.getElementById("fieldLabelsModal").classList.remove("flex"); }
/* [v90 dedup: saveFieldLabelsFromModal] */
        async function resetFieldLabelsToDefault() { appData.fieldLabels = { ...defaultFieldLabels }; closeFieldLabelsModal(); await persistData(); showToast("تمت استعادة المسميات الافتراضية"); }

        function openChangePasswordModal() {
            ["cp_oldPass", "cp_newPass", "cp_confPass"].forEach(id => document.getElementById(id).value = "");
            document.getElementById("cp_msg").classList.add("hidden");
            document.getElementById("changePasswordModal").classList.remove("hidden"); document.getElementById("changePasswordModal").classList.add("flex");
            document.getElementById("cp_oldPass").focus();
        }
        function closeChangePasswordModal() { document.getElementById("changePasswordModal").classList.add("hidden"); document.getElementById("changePasswordModal").classList.remove("flex"); }
        async function saveNewPassword() {
            const msg = document.getElementById("cp_msg");
            if (msg) {
                msg.classList.remove("hidden");
                msg.innerText = "🔒 تغيير كلمة المرور يتم حصراً عبر نظام المصادقة الآمن (Supabase Auth).";
                msg.className = "text-xs font-semibold text-sky-400 text-center";
            }
        }

/* [v90 dedup: changeTheme] */

        function autoSlashDate(input) { let v = input.value.replace(/[^\d-]/g, ""); if (/^\d{8}$/.test(v)) input.value = `${v.slice(0,4)}-${v.slice(4,6)}-${v.slice(6,8)}`; }
        function smartFormatDateInput(input) {
            let raw = input.value.trim(); if (!raw) return;
            if (/^\d{4}$/.test(raw)) { input.value = `${raw}-01-01`; return; }
            if (/^\d{8}$/.test(raw)) { input.value = `${raw.slice(0,4)}-${raw.slice(4,6)}-${raw.slice(6,8)}`; return; }
            let parts = raw.split(/[\/\-\.]/);
            if (parts.length === 3) input.value = parts[2].length === 4 ? `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}` : `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
        }
        function calcDobFromQuickAge(ageVal) { const age = parseInt(ageVal, 10); if (!isNaN(age) && age > 5 && age < 100) { document.getElementById("f_dob").value = `${new Date().getFullYear() - age}-01-01`; updateLiveFormPreview(); } }
        function setQuickDate(fieldId, mode) {
            const el = document.getElementById(fieldId), now = new Date(), yyyy = now.getFullYear(), mm = String(now.getMonth() + 1).padStart(2, "0"), dd = String(now.getDate()).padStart(2, "0");
            if (mode === "clear") el.value = ""; else if (mode === "today") el.value = `${yyyy}-${mm}-${dd}`; else if (mode === "monthStart") el.value = `${yyyy}-${mm}-01`; else if (mode === "yearStart") el.value = `${yyyy}-01-01`;
            updateLiveFormPreview(); el.focus();
        }
        function calcAge(dobStr) {
            if (!dobStr) return ""; const dob = new Date(dobStr); if (isNaN(dob)) return "";
            const today = new Date(); let age = today.getFullYear() - dob.getFullYear(), m = today.getMonth() - dob.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--; return age;
        }
        function calcService(hireStr, endStr) {
            if (!hireStr) return "-"; const start = new Date(hireStr), end = endStr ? new Date(endStr) : new Date();
            if (isNaN(start) || isNaN(end) || end < start) return "-";
            let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
            return `${Math.floor(months / 12)} سنة و ${months % 12} شهر`;
        }
        function getStatus(endStr) { return (!endStr || String(endStr).trim() === "") ? "على رأس عمله" : "متوقف عن العمل"; }
        function getRowColorClass(age, status) {
            if (status === "متوقف عن العمل") return "row-inactive";
            if (age !== "" && age < 15) return "row-under15";
            if (age !== "" && age >= 15 && age < 18) return "row-under18";
            return "hover:bg-sky-500/5";
        }

/* [v90 dedup: persistData] */

        function renderCompanySelector() {
            const sel = document.getElementById("companySelector");
            sel.innerHTML = Object.values(appData.companies).map(c => `<option value="${c.id}" ${c.id === appData.activeCompanyId ? 'selected' : ''}>${c.name} (${c.employees.length})</option>`).join("");
            document.getElementById("headerCompanyTitle").innerText = curComp().name;
            document.getElementById("rep_orgHeader").innerText = curComp().name;
            const badge = document.getElementById("excelStatusBadge"), handle = excelHandles[appData.activeCompanyId];
            if (getActiveCloudEndpoint()) { badge.innerHTML = `<span class="basma-live-dot"></span><span>☁️ متصل بالسيرفر</span>`; }
            else if (handle) { badge.innerHTML = `<span class="basma-live-dot"></span><span>متزامن: ${handle.name}</span>`; }
            else { badge.innerHTML = `<span class="basma-live-dot"></span><span>حفظ تلقائي</span>`; }
        }
        async function switchCompany(compId) {
            if (!appData.companies[compId]) return;
            appData.activeCompanyId = compId; activeMasterFilter = "الكل"; currentSearchedEmpId = curComp().employees[0]?.id || null;
            /* cloud-only: no localStorage */
            clearEmployeeForm(); renderAllViews();
            showToast(`تم الانتقال إلى منشأة: ${curComp().name}`);
        }
/* [v90 dedup: openNewCompanyModal] */
        function closeNewCompanyModal() { document.getElementById("newCompanyModal").classList.add("hidden"); document.getElementById("newCompanyModal").classList.remove("flex"); }
        async function createNewCompanyEntity() {
            const name = document.getElementById("modal_compName").value.trim(), deptsRaw = document.getElementById("modal_compDepts").value.trim();
            if (!name) { alert("يرجى إدخال اسم المنشأة الجديدة!"); return; }
            const compId = "comp_" + Date.now(), deptList = deptsRaw.split(/[،,|]/).map(s => s.trim()).filter(Boolean), deptObj = {}, deptPasses = {};
            (deptList.length ? deptList : ["الإدارة العامة", "المحاسبة", "التشغيل"]).forEach((d, idx) => { deptObj[d] = [`موظف رئيسي - ${d}`, `مساعد - ${d}`]; deptPasses[d] = `dept${idx + 1}2026`; });
            appData.companies[compId] = { id: compId, name: name, cloudUrl: "", autoSync: true, deptPasswords: deptPasses, hrAlerts: [], departments: deptObj, employees: [{ id: "1001", name: OWNER_NAME, mainDept: Object.keys(deptObj)[0], subDept: Object.values(deptObj)[0][0], natId: "07220015406", dob: "1989-03-15", phone: OWNER_PHONE, hireDate: new Date().toISOString().slice(0,10), endDate: "", shift: "دوام كامل", salary: 2500000, workHours: 208, bonus: 0, deductions: 0, custom: "B+", notes: OWNER_ROLE }] };
            appData.activeCompanyId = compId; activeMasterFilter = "الكل"; closeNewCompanyModal(); await persistData(); showToast(`تم إنشاء منشأة (${name}) بنجاح`);
        }

/* [v90 dedup: attemptLogin] */

/* [v90 dedup: lockSystem] */

        function switchTab(tabName) {
            if (sessionRole === "dept_head" && tabName !== "form") tabName = "form";
            ["dashboard", "form", "payroll", "search", "reports", "master", "stats", "talent"].forEach(t => {
                document.getElementById("view-" + t)?.classList.add("hidden");
                const tabBtn = document.getElementById("tab-" + t);
                if (tabBtn) tabBtn.classList.remove("active");
            });
            document.getElementById("view-" + tabName)?.classList.remove("hidden");
            const activeBtn = document.getElementById("tab-" + tabName);
            if (activeBtn) activeBtn.classList.add("active");
            renderAllViews();
            // v81/v82.1: إلغاء تحريك التحديد التلقائي عند فتح نموذج الإضافة أو التعديل
            if (tabName === "search") setTimeout(() => document.getElementById("smartSearchInput").focus(), 60);
        }

        function refreshDepartmentDropdowns() {
            const depts = Object.keys(curComp().departments), fMain = document.getElementById("f_mainDept"), rMain = document.getElementById("rep_mainDept");
            const curF = fMain.value, curR = rMain.value || "الكل";
            if (sessionRole === "dept_head" && sessionDept) {
                fMain.innerHTML = `<option value="${sessionDept}">${sessionDept}</option>`;
                fMain.value = sessionDept; fMain.disabled = true;
            } else {
                fMain.disabled = false;
                fMain.innerHTML = depts.map(d => `<option value="${d}">${d}</option>`).join("");
                if (depts.includes(curF)) fMain.value = curF;
            }
            rMain.innerHTML = `<option value="الكل">الكل</option>` + depts.map(d => `<option value="${d}">${d}</option>`).join("");
            if (depts.includes(curR) || curR === "الكل") rMain.value = curR;
            document.getElementById("existingDeptsList").innerHTML = depts.map(d => `<option value="${d}">`).join("");
            document.getElementById("empNamesList").innerHTML = curComp().employees.map(e => `<option value="${e.id}">${e.name}</option>`).join("");
            populateSubDeptDropdown("f_mainDept", "f_subDept", false);
            populateSubDeptDropdown("rep_mainDept", "rep_subDept", true);
        }
        function populateSubDeptDropdown(mainId, subId, includeAll) {
            const mainVal = document.getElementById(mainId).value, subSel = document.getElementById(subId), curSub = subSel.value;
            let subs = [];
            if (mainVal === "الكل") {
                Object.values(curComp().departments || {}).forEach(arr => subs.push(...arr));
                subs = Array.from(new Set(subs));
            } else if (curComp().departments?.[mainVal]) {
                subs = Array.from(new Set(curComp().departments[mainVal]));
            }
            const prefix = includeAll
                ? `<option value="الكل">الكل</option><option value="__EXCLUDE__">🚫 كل الأقسام الفرعية باستثناء... (اختيار متعدد)</option>`
                : "";
            subSel.innerHTML = prefix + subs.map(s => `<option value="${s}">${s}</option>`).join("");
            if (subs.includes(curSub) || (includeAll && (curSub === "الكل" || curSub === "__EXCLUDE__"))) subSel.value = curSub;
        }
        function generateNextEmpId() {
            const maxId = curComp().employees.reduce((max, e) => { const n = parseInt(e.id, 10); return (!isNaN(n) && n > max) ? n : max; }, 1000);
            document.getElementById("f_id").value = String(maxId + 1); updateLiveFormPreview(); document.getElementById("f_name").focus();
        }
        function updateLiveFormPreview() {
            const dob = document.getElementById("f_dob").value, hire = document.getElementById("f_hireDate").value, end = document.getElementById("f_endDate").value;
            const age = calcAge(dob), srv = calcService(hire, end), st = getStatus(end);
            document.getElementById("prev_seq").innerText = `#${curComp().employees.length + 1}`;
            document.getElementById("prev_age").innerText = age !== "" ? `${age} سنة` : "—";
            document.getElementById("prev_srv").innerText = srv;
            const badge = document.getElementById("prev_status");
            if (st === "متوقف عن العمل") { badge.innerText = "متوقف عن العمل (أحمر)"; badge.className = "px-3 py-0.5 rounded-full bg-rose-600 text-white text-[11px]"; }
            else if (age !== "" && age < 15) { badge.innerText = "تحت 15 سنة (أخضر)"; badge.className = "px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[11px]"; }
            else if (age !== "" && age < 18) { badge.innerText = "قاصر تحت 18 سنة (برتقالي)"; badge.className = "px-3 py-0.5 rounded-full bg-amber-600 text-white text-[11px]"; }
            else { badge.innerText = "على رأس عمله (نشط)"; badge.className = "px-3 py-0.5 rounded-full bg-sky-600 text-white text-[11px]"; }
        }

        function renderAllViews() {
            if (appData.theme) { document.documentElement.setAttribute("data-theme", appData.theme); document.getElementById("themeSelector").value = appData.theme; }
            applyRolePermissionsToUI(); applyFieldLabelsToUI(); renderCompanySelector(); refreshDepartmentDropdowns(); updateLiveFormPreview(); renderAlertsUI();
            if (sessionRole === "hr") {
                renderDashboard();
                renderPayrollView();
                renderMasterTable();
                generateCustomReport();
                renderStats();
                renderQuickEmployeeChips();
                runSmartSearch();
            } else {
                renderDeptHeadRoster();
            }
        }

        function renderDashboard() {
            const emps = curComp().employees; let active = 0, inactive = 0, u18 = 0, u15 = 0, payroll = 0;
            emps.forEach(e => { const st = getStatus(e.endDate), age = calcAge(e.dob); if (st === "على رأس عمله") { active++; payroll += calculateEmployeePayroll(e).netSalary; } else inactive++; if (age !== "" && age < 15) u15++; else if (age !== "" && age >= 15 && age < 18) u18++; });
            const total = emps.length, retPct = total ? Math.round((active / total) * 100) : 0;
            document.getElementById("kpi-total").innerText = total;
            document.getElementById("kpi-depts-sub").innerText = `في ${Object.keys(curComp().departments).length} أقسام رئيسية`;
            document.getElementById("kpi-active").innerText = active;
            document.getElementById("kpi-ret-sub").innerText = `نسبة الاستقرار: ${retPct}%`;
            document.getElementById("kpi-inactive").innerText = inactive;
            document.getElementById("kpi-u18").innerText = u18;
            document.getElementById("kpi-u15").innerText = u15;
            document.getElementById("kpi-payroll").innerText = payroll.toLocaleString();
            document.getElementById("deptCardsGrid").innerHTML = Object.keys(curComp().departments).map(dept => {
                const list = emps.filter(e => e.mainDept === dept), act = list.filter(e => getStatus(e.endDate) === "على رأس عمله").length, minors = list.filter(e => { const a = calcAge(e.dob); return a !== "" && a < 18; }).length;
                return `<div onclick="openDeptArchive('${dept}')" class="lux-card lux-card-hover p-3.5 cursor-pointer"><div class="flex items-center justify-between mb-2"><span class="font-title font-bold text-xs">${dept}</span><span class="px-2.5 py-0.5 rounded-full text-xs num-mono font-bold bg-sky-500/20 text-sky-400 border border-sky-400/30">${list.length}</span></div><p class="text-[11px] text-slate-400 font-semibold">نشط: <b class="text-cyan-400 num-mono">${act}</b> | متوقف: <b class="text-rose-400 num-mono">${list.length - act}</b> | قاصر: <b class="text-amber-400 num-mono">${minors}</b></p></div>`;
            }).join("");
            document.getElementById("dashboardQuickTable").innerHTML = emps.map((e, idx) => {
                const age = calcAge(e.dob), st = getStatus(e.endDate);
                return `<tr class="${getRowColorClass(age, st)}"><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${idx + 1}</td><td class="p-2 border num-mono font-bold text-sky-400" style="border-color: var(--border-subtle);">${e.id}</td><td class="p-2 border text-right font-bold" style="border-color: var(--border-subtle);"><div class="flex items-center justify-between gap-2"><span>${e.name}</span>${buildWhatsAppBadgeHTML(e)}</div></td><td class="p-2 border font-semibold" style="border-color: var(--border-subtle);">${e.mainDept}</td><td class="p-2 border" style="border-color: var(--border-subtle);">${e.subDept}</td><td class="p-2 border num-mono font-bold" style="border-color: var(--border-subtle);">${age !== "" ? age + " سنة" : "-"}</td><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.hireDate || "-"}</td><td class="p-2 border font-bold" style="border-color: var(--border-subtle);">${st}</td><td class="p-2 border" style="border-color: var(--border-subtle);">${e.shift}</td><td class="p-2 border num-mono font-bold text-sky-300" style="border-color: var(--border-subtle);">${(Number(e.salary)||0).toLocaleString()}</td><td class="p-2 border" style="border-color: var(--border-subtle);"><div class="flex items-center justify-center gap-1.5"><button onclick="loadEmployeeToForm('${e.id}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[11px]"><span>تعديل</span></button><button onclick="deleteEmployeeById('${e.id}')" class="btn-lux btn-crimson-lux !py-0.5 !px-2.5 !text-[11px]"><span>حذف</span></button></div></td></tr>`;
            }).join("");
        }

        function openDeptArchive(deptName) { activeMasterFilter = deptName; switchTab("master"); }

/* [v90 dedup: readFormObject] */
        async function saveNewEmployee() {
            const emp = readFormObject(), emps = curComp().employees;
            if (!emp.id || !emp.name || !emp.mainDept || !emp.subDept) { alert(`يرجى إدخال (${L('id')}، ${L('name')}، ${L('mainDept')}، و${L('subDept')})!`); return; }
            const existingIdx = emps.findIndex(e => e.id === emp.id);
            if (existingIdx !== -1) {
                if (sessionRole === "dept_head" && emps[existingIdx].mainDept !== sessionDept) { alert("لا يمكنك تعديل موظف يتبع لقسم آخر!"); return; }
                if (confirm(`${L('id')} (${emp.id}) موجود مسبقاً باسم (${emps[existingIdx].name}). هل تريد تحديث بياناته؟`)) {
                    emps[existingIdx] = emp; recordDeptHeadAlert("تعديل", emp); await persistData(); clearEmployeeForm();
                }
                return;
            }
            emps.push(emp); recordDeptHeadAlert("إضافة", emp); await persistData(); clearEmployeeForm(); document.getElementById("f_id").focus();
            if (sessionRole === "hr") showToast(`تمت إضافة الموظف (${emp.name}) بنجاح`);
        }
/* [v90 dedup: updateExistingEmployee] */
/* [v90 dedup: loadEmployeeToForm] */
/* [v90 dedup: clearEmployeeForm] */
        async function addNewDepartment() {
            if (sessionRole !== "hr") return;
            const mainD = document.getElementById("new_mainDept").value.trim(), subD = document.getElementById("new_subDept").value.trim();
            if (!mainD) { alert("يرجى كتابة اسم القسم الرئيسي أولاً!"); return; }
            const depts = curComp().departments;
            if (!depts[mainD]) { depts[mainD] = subD ? [subD] : [`عام - ${mainD}`]; /* v90: dept password managed via Supabase vault */ }
            else if (subD && !depts[mainD].includes(subD)) depts[mainD].push(subD);
            document.getElementById("new_mainDept").value = ""; document.getElementById("new_subDept").value = "";
            await persistData(); showToast(`تم اعتماد قسم (${mainD}) بنجاح`);
        }

        function renderQuickEmployeeChips() {
            const container = document.getElementById("quickEmployeeChips"); if (!container) return;
            container.innerHTML = curComp().employees.slice(0, 12).map(e => `<button type="button" onclick="selectEmployeeFromChip('${e.id}')" class="date-chip"><span class="num-mono font-bold">${e.id}</span> — ${e.name}</button>`).join("");
        }
        function selectEmployeeFromChip(empId) { document.getElementById("smartSearchInput").value = empId; currentSearchedEmpId = empId; runSmartSearch(); }
        function triggerExplicitSearch() { const inputEl = document.getElementById("smartSearchInput"); if (!inputEl.value.trim() && curComp().employees[0]) inputEl.value = curComp().employees[0].id; runSmartSearch(); inputEl.focus(); }
        function clearSmartSearch() { document.getElementById("smartSearchInput").value = ""; currentSearchedEmpId = curComp().employees[0]?.id || null; runSmartSearch(); document.getElementById("smartSearchInput").focus(); }
/* [v90 dedup: runSmartSearch] */
        function transferSearchedToEdit() { if (currentSearchedEmpId) loadEmployeeToForm(currentSearchedEmpId); }
        async function deleteSearchedEmployee() {
            if (!currentSearchedEmpId) return;
            await deleteEmployeeById(currentSearchedEmpId);
        }

        function renderMasterTable() {
            const emps = curComp().employees, depts = ["الكل", ...Object.keys(curComp().departments)];
            document.getElementById("sheetTabsBar").innerHTML = depts.map(d => { const cnt = d === "الكل" ? emps.length : emps.filter(e => e.mainDept === d).length; return `<button onclick="activeMasterFilter='${d}'; renderMasterTable();" class="btn-lux ${activeMasterFilter === d ? 'btn-azure-primary' : 'btn-dark-lux'} !py-1.5 !px-4 !text-xs"><span>${d === 'الكل' ? 'السجل الشامل' : d} (${cnt})</span></button>`; }).join("");
            const q = (document.getElementById("masterQuickFilter")?.value || "").trim().toLowerCase();
            const list = emps.filter(e => { if (activeMasterFilter !== "الكل" && e.mainDept !== activeMasterFilter) return false; if (q) { const blob = `${e.id} ${e.name} ${e.subDept} ${e.natId} ${e.phone} ${e.notes}`.toLowerCase(); if (!blob.includes(q)) return false; } return true; });
            document.getElementById("masterTableBody").innerHTML = list.map((e, idx) => {
                const age = calcAge(e.dob), st = getStatus(e.endDate), srv = calcService(e.hireDate, e.endDate);
                return `<tr class="${getRowColorClass(age, st)}"><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${idx + 1}</td><td class="p-2 border num-mono font-bold text-sky-400" style="border-color: var(--border-subtle);">${e.id}</td><td class="p-2 border text-right font-bold" style="border-color: var(--border-subtle);"><div class="flex items-center justify-between gap-2"><span>${e.name}</span>${buildWhatsAppBadgeHTML(e)}</div></td><td class="p-2 border font-semibold" style="border-color: var(--border-subtle);">${e.mainDept}</td><td class="p-2 border" style="border-color: var(--border-subtle);">${e.subDept}</td><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.natId || "—"}</td><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.dob || "—"}</td><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.phone || "—"}</td><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.hireDate || "—"}</td><td class="p-2 border num-mono" style="border-color: var(--border-subtle);">${e.endDate || "—"}</td><td class="p-2 border font-bold" style="border-color: var(--border-subtle);">${st}</td><td class="p-2 border num-mono font-bold" style="border-color: var(--border-subtle);">${age !== "" ? age + " سنة" : "—"}</td><td class="p-2 border" style="border-color: var(--border-subtle);">${srv}</td><td class="p-2 border" style="border-color: var(--border-subtle);">${e.shift}</td><td class="p-2 border num-mono font-bold text-sky-300" style="border-color: var(--border-subtle);">${(Number(e.salary)||0).toLocaleString()}</td><td class="p-2 border font-bold" style="border-color: var(--border-subtle);">${e.custom || "—"}</td><td class="p-2 border text-right" style="border-color: var(--border-subtle);">${e.notes || "—"}</td><td class="p-2 border" style="border-color: var(--border-subtle);"><div class="flex items-center justify-center gap-1.5"><button onclick="loadEmployeeToForm('${e.id}')" class="btn-lux btn-dark-lux !py-0.5 !px-2.5 !text-[11px]"><span>تعديل</span></button><button onclick="deleteEmployeeById('${e.id}')" class="btn-lux btn-crimson-lux !py-0.5 !px-2.5 !text-[11px]"><span>حذف</span></button></div></td></tr>`;
            }).join("");
        }

        function generateCustomReport() {
            const emps = curComp().employees, fMain = document.getElementById("rep_mainDept").value || "الكل", fSub = document.getElementById("rep_subDept").value || "الكل";
            const fStat = document.getElementById("rep_status").value || "الكل", fAgeCat = document.getElementById("rep_ageCat").value || "الكل";
            const fShift = document.getElementById("rep_shift").value || "الكل", fMinSal = Number(document.getElementById("rep_minSal").value) || 0;
            const fText = document.getElementById("rep_text").value.trim().toLowerCase(), extraTitle = document.getElementById("rep_extraTitle").value.trim();
            let actCnt = 0, inactCnt = 0, u15 = 0, u18 = 0, payroll = 0;
            const filtered = emps.filter(e => {
                const st = getStatus(e.endDate), age = calcAge(e.dob);
                if (fMain !== "الكل" && e.mainDept !== fMain) return false;
                if (fSub !== "الكل" && e.subDept !== fSub) return false;
                if (fStat !== "الكل" && st !== fStat) return false;
                if (fShift !== "الكل" && e.shift !== fShift) return false;
                if (fMinSal > 0 && (Number(e.salary) || 0) < fMinSal) return false;
                if (fAgeCat === "u15" && !(age !== "" && age < 15)) return false;
                if (fAgeCat === "u18" && !(age !== "" && age >= 15 && age < 18)) return false;
                if (fAgeCat === "all_minors" && !(age !== "" && age < 18)) return false;
                if (fAgeCat === "adults" && !(age !== "" && age >= 18)) return false;
                if (fText) { const blob = `${e.id} ${e.name} ${e.natId} ${e.phone} ${e.custom} ${e.notes}`.toLowerCase(); if (!blob.includes(fText)) return false; }
                return true;
            });
            currentFilteredReportList = filtered;
            filtered.forEach(e => { const st = getStatus(e.endDate), age = calcAge(e.dob); if (st === "على رأس عمله") actCnt++; else inactCnt++; if (age !== "" && age < 15) u15++; else if (age !== "" && age >= 15 && age < 18) u18++; payroll += Number(e.salary) || 0; });
            let title = "تقرير الموظفين";
            if (fMain !== "الكل") title += ` — قسم ${fMain}`; if (fSub !== "الكل") title += ` (${fSub})`; if (fStat !== "الكل") title += ` — ${fStat}`;
            if (extraTitle) title += ` (${extraTitle})`;
            if (title === "تقرير الموظفين") title = "التقرير الشامل المعتمد لكافة موظفي المنشأة";
            const nowStr = new Date().toISOString().slice(0, 10);
            document.getElementById("reportDynamicTitle").innerText = title; document.getElementById("reportDateSub").innerText = nowStr;
            document.getElementById("rep_refNo").innerText = `REF-HR-${nowStr.replace(/-/g,"")}-${filtered.length}`;
            document.getElementById("rep_appliedFiltersBar").innerHTML = `<span><b>المنشأة:</b> ${curComp().name} | <b>القسم:</b> (${fMain}) | <b>الحالة:</b> (${fStat})</span><span><b>${OWNER_ROLE}:</b> ${OWNER_NAME} (<span dir="ltr" class="num-mono">${OWNER_PHONE}</span>)</span>`;
            document.getElementById("rep_count").innerText = filtered.length; document.getElementById("rep_activeCount").innerText = actCnt; document.getElementById("rep_inactiveCount").innerText = inactCnt;
            document.getElementById("rep_u18").innerText = u18; document.getElementById("rep_u15").innerText = u15;
            document.getElementById("rep_payroll").innerText = payroll.toLocaleString() + " ل.س"; document.getElementById("rep_footerTotalSal").innerText = payroll.toLocaleString();
            document.getElementById("reportTableBody").innerHTML = filtered.map((e, idx) => {
                const age = calcAge(e.dob), st = getStatus(e.endDate);
                return `<tr class="${getRowColorClass(age, st)} border-b border-slate-400"><td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td><td class="p-2 border border-slate-400 num-mono font-extrabold">${e.id}</td><td class="p-2 border border-slate-400 text-right font-bold">${e.name}</td><td class="p-2 border border-slate-400 font-semibold">${e.mainDept}</td><td class="p-2 border border-slate-400">${e.subDept}</td><td class="p-2 border border-slate-400 num-mono">${e.natId || "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.phone || "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.dob || "—"}</td><td class="p-2 border border-slate-400 num-mono font-bold">${age !== "" ? age + " سنة" : "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.hireDate || "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.endDate || "—"}</td><td class="p-2 border border-slate-400 font-bold">${st}</td><td class="p-2 border border-slate-400">${e.shift}</td><td class="p-2 border border-slate-400 num-mono font-extrabold">${(Number(e.salary)||0).toLocaleString()}</td><td class="p-2 border border-slate-400 font-bold">${e.custom || "—"}</td></tr>`;
            }).join("");
        }
        function resetReportFilters() {
            ["rep_mainDept", "rep_subDept", "rep_status", "rep_ageCat", "rep_shift"].forEach(id => document.getElementById(id).value = "الكل");
            populateSubDeptDropdown("rep_mainDept", "rep_subDept", true);
            ["rep_minSal", "rep_text", "rep_extraTitle"].forEach(id => document.getElementById(id).value = "");
            generateCustomReport();
        }

/* [v90 dedup: renderStats] */

        function openFactoryResetModal() { document.getElementById("factoryResetModal").classList.remove("hidden"); document.getElementById("factoryResetModal").classList.add("flex"); document.getElementById("resetPassInput").value = ""; document.getElementById("resetErrorMsg").classList.add("hidden"); document.getElementById("resetPassInput").focus(); }
        function closeFactoryResetModal() { document.getElementById("factoryResetModal").classList.add("hidden"); document.getElementById("factoryResetModal").classList.remove("flex"); }
        async function executeFactoryReset() {
            const passVal = document.getElementById("resetPassInput").value.trim();
            const okAuth = typeof window.verifyCurrentAuthPasswordV75 === "function" ? await window.verifyCurrentAuthPasswordV75(passVal) : false;
            if (!okAuth) { document.getElementById("resetErrorMsg").classList.remove("hidden"); return; }
            curComp().employees = []; closeFactoryResetModal(); clearEmployeeForm(); await persistData(); showToast("تم تصفير ومزامنة سجلات المنشأة الحالية");
        }

        function addFormattedSheetToExcelJS(workbook, sheetName, bannerTitle, empList) {
            const ws = workbook.addWorksheet(sheetName, { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
            ws.columns = [{ key: "seq", width: 7 }, { key: "id", width: 15 }, { key: "name", width: 26 }, { key: "mainDept", width: 16 }, { key: "subDept", width: 22 }, { key: "natId", width: 16 }, { key: "dob", width: 14 }, { key: "phone", width: 15 }, { key: "hireDate", width: 14 }, { key: "endDate", width: 14 }, { key: "status", width: 17 }, { key: "age", width: 11 }, { key: "service", width: 18 }, { key: "shift", width: 16 }, { key: "salary", width: 16 }, { key: "custom", width: 14 }, { key: "notes", width: 24 }];
            const r1 = ws.addRow([`${curComp().name} — ${bannerTitle}  |  ${OWNER_ROLE}: ${OWNER_NAME} (هـ: ${OWNER_PHONE})`]);
            r1.height = 28; ws.mergeCells("A1:Q1");
            r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07101E" } };
            r1.getCell(1).font = { name: "Segoe UI", size: 11, bold: true, color: { argb: "FF7DD3FC" } };
            r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
            const actCount = empList.filter(e => getStatus(e.endDate) === "على رأس عمله").length, totalSal = empList.reduce((s, e) => s + (Number(e.salary) || 0), 0);
            const r2 = ws.addRow([`إجمالي السجلات: ${empList.length}  |  نشط: ${actCount}  |  متوقف: ${empList.length - actCount}  |  إجمالي الرواتب: ${totalSal.toLocaleString()} ل.س`]);
            r2.height = 22; ws.mergeCells("A2:Q2");
            r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F2340" } };
            r2.getCell(1).font = { name: "Segoe UI", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
            const headers = ["م", L('id'), L('name'), L('mainDept'), L('subDept'), L('natId'), L('dob'), L('phone'), L('hireDate'), L('endDate'), "حالة الموظف", "العمر", "مدة الخدمة", L('shift'), L('salary'), L('custom'), L('notes')];
            const r3 = ws.addRow(headers); r3.height = 26;
            r3.eachCell((cell) => {
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
                cell.font = { name: "Segoe UI", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
                cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
            });
            empList.forEach((e, idx) => {
                const age = calcAge(e.dob), st = getStatus(e.endDate), srv = calcService(e.hireDate, e.endDate);
                const row = ws.addRow([idx + 1, e.id, e.name, e.mainDept, e.subDept, e.natId || "", e.dob || "", e.phone || "", e.hireDate || "", e.endDate || "", st, age !== "" ? age : "", srv, e.shift, Number(e.salary) || 0, e.custom || "", e.notes || ""]);
                row.height = 21;
                let rowBg = idx % 2 === 0 ? "FFFFFFFF" : "FFF0F7FF", fontColor = "FF0F172A";
                if (st === "متوقف عن العمل") { rowBg = "FFFEE2E2"; fontColor = "FF991B1B"; } else if (age !== "" && age < 15) { rowBg = "FFDCFCE7"; fontColor = "FF166534"; } else if (age !== "" && age >= 15 && age < 18) { rowBg = "FFFFEDD5"; fontColor = "FF9A3412"; }
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
                    let cellColor = fontColor;
                    let cellSize = 10;
                    if (colNumber === 2) { cellColor = "FFDC2626"; cellSize = 12; }
                    else if (colNumber === 3) { cellColor = "FF15803D"; cellSize = 12; }
                    cell.font = { name: "Arial", size: cellSize, bold: [1, 2, 3, 11, 15].includes(colNumber), color: { argb: cellColor } };
                    cell.alignment = { horizontal: [3, 17].includes(colNumber) ? "right" : "center", vertical: "middle" };
                    cell.border = { top: { style: "thin", color: { argb: "FFCBD5E1" } }, bottom: { style: "thin", color: { argb: "FFCBD5E1" } }, left: { style: "thin", color: { argb: "FFCBD5E1" } }, right: { style: "thin", color: { argb: "FFCBD5E1" } } };
                    if (colNumber === 15) cell.numFmt = "#,##0";
                });
            });
        }

        async function buildStyledExcelBuffer(onlyReport = false) {
            const workbook = new ExcelJS.Workbook(); workbook.creator = `${OWNER_NAME} - ${OWNER_ROLE}`;
            if (onlyReport) addFormattedSheetToExcelJS(workbook, "التقرير_الرسمي", document.getElementById("reportDynamicTitle").innerText, currentFilteredReportList);
            else {
                addFormattedSheetToExcelJS(workbook, "السجل_الشامل", "السجل الشامل لكافة الموظفين", curComp().employees);
                Object.keys(curComp().departments).forEach(dept => addFormattedSheetToExcelJS(workbook, dept.slice(0, 31), `أرشيف قسم: ${dept}`, curComp().employees.filter(e => e.mainDept === dept)));
                const alertWs = workbook.addWorksheet("تنبيهات_الأقسام", { views: [{ rightToLeft: true }] });
                alertWs.columns = [{ width: 22 }, { width: 18 }, { width: 16 }, { width: 15 }, { width: 26 }, { width: 22 }];
                alertWs.addRow(["الوقت", "القسم", "نوع العملية", "رقم العامل", "اسم العامل", "القسم الفرعي"]);
                (curComp().hrAlerts || []).forEach(a => alertWs.addRow([a.time, a.dept, a.action, a.empId, a.empName, a.subDept]));
            }
            return await workbook.xlsx.writeBuffer();
        }
        function triggerBufferDownload(buffer, filename) {
            const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
            const url = URL.createObjectURL(blob), a = document.createElement("a");
            a.href = url; a.download = filename; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
        }
        async function exportStyledDatabaseExcel() { const buf = await buildStyledExcelBuffer(false); triggerBufferDownload(buf, `قاعدة_بيانات_${curComp().name.replace(/[\\/:*?"<>|]/g, "-")}_علاء_الدين_العبود_HR.xlsx`); showToast("تم تصدير قاعدة بيانات Excel بنجاح"); }
        async function exportStyledReportExcel() { const buf = await buildStyledExcelBuffer(true); triggerBufferDownload(buf, `${document.getElementById("reportDynamicTitle").innerText.replace(/[\\/:*?"<>|]/g, "-")}_علاء_الدين_العبود_HR.xlsx`); showToast("تم تصدير التقرير الرسمي إلى Excel"); }
        async function connectLiveExcelFile() {
            if (!window.showSaveFilePicker) { await exportStyledDatabaseExcel(); return; }
            try {
                const handle = await window.showSaveFilePicker({ suggestedName: `${curComp().name.replace(/[\\/:*?"<>|]/g, "_")}_Alaa_Alabboud_HR.xlsx`, types: [{ description: "Excel Workbook", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }] });
                excelHandles[appData.activeCompanyId] = handle; await syncStyledWorkbookToHandle(handle); renderCompanySelector(); showToast("تم ربط ملف Excel للمزامنة الفورية");
            } catch (e) {}
        }
        async function syncStyledWorkbookToHandle(handle) {
            try { const buf = await buildStyledExcelBuffer(false), writable = await handle.createWritable(); await writable.write(new Blob([buf], { type: "application/octet-stream" })); await writable.close(); } catch (err) {}
        }
/* [v90 dedup: importFromExcel] */

        window.onload = async () => {
            detectUrlDeptParam();
            const kbdFields = Array.from(document.querySelectorAll(".kbd-field"));
            kbdFields.forEach((el, idx) => {
                el.addEventListener("keydown", (ev) => {
                    if (ev.key === "Enter" && el.tagName !== "TEXTAREA") {
                        ev.preventDefault();
                        if (idx === kbdFields.length - 1) saveNewEmployee();
                        else { const nextEl = kbdFields[idx + 1]; if (nextEl) nextEl.focus(); }
                    }
                });
            });
            window.addEventListener("keydown", (ev) => { if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s" && !document.getElementById("view-form").classList.contains("hidden")) { ev.preventDefault(); saveNewEmployee(); } });
            renderAllViews();
            document.getElementById("loginPass")?.focus();

            /* unified sync loop handled in v23 */
        };
