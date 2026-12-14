// ==================== 08. تصفير السلف v85، الترويسات المجمدة والتحليل الإحصائي v86، والمواهب والخدمة الذاتية ESS/ATS/L&D v87–v88 ====================
// ==================== 85. حزمة الترقية v85: الحل النهائي لبقاء السلفة بالمسير بعد حذفها + زر تصفير السلف + درع حماية الحذف ضد المزامنة السحابية ====================
    window._v85ProtectedFinanceEmps = window._v85ProtectedFinanceEmps || {};
    window._v85BlockPullUntil = 0;

    function roundAmountForEmpV85(emp, val) {
        const num = Math.max(0, Number(val) || 0);
        const cur = String(emp?.currency || "ل.س قديم").trim();
        if (cur === "ل.س جديد" || cur === "$" || cur === "€" || cur === "₺") {
            return Number(num.toFixed(2));
        }
        return Math.round(num);
    }

    function isDeductionLogTypeV85(typeStr) {
        const t = String(typeStr || "").trim();
        return (t === "سلفة" || t === "خصم");
    }

    // وسم الموظف كـ «أولوية محلية محمية» حتى لا تعيد السحابة السلفة المحذوفة عند التزامن السريع
    window.markEmpFinanceLocalPriorityV85 = function(emp) {
        if (!emp || !emp.id) return;
        const cid = appData.activeCompanyId || "orontes";
        const key = cid + "::" + String(emp.id).trim();
        const nextTs = Math.max(Date.now() + 2000, (Number(emp._empUpdatedAt) || 0) + 2000);
        emp._empUpdatedAt = nextTs;
        appData.updatedAt = Math.max(nextTs, (Number(appData.updatedAt) || 0) + 100);
        appData.isDefaultSeed = false;
        window._v85ProtectedFinanceEmps[key] = { ts: nextTs, until: Date.now() + 30000 };
        window._v85BlockPullUntil = Date.now() + 15000;
    };

    // حظر السحب الخلفي التلقائي أثناء فتح نافذة السلف/التقسيط أو خلال 15 ثانية من أي تعديل/حذف مالي
    const _v85OrigShouldSkipPull = window.shouldSkipAutoCloudPullV81;
    window.shouldSkipAutoCloudPullV81 = function() {
        if (Date.now() < (Number(window._v85BlockPullUntil) || 0)) return true;
        const finModal = document.getElementById("deptActiveFinanceModal");
        if (finModal && !finModal.classList.contains("hidden")) return true;
        if (document.getElementById("basmaLoanModal") || document.getElementById("loanInstallmentModal")) return true;
        if (typeof _v85OrigShouldSkipPull === "function") return _v85OrigShouldSkipPull.apply(this, arguments);
        return false;
    };

    // تحسين واجهة نافذة السلفة بإضافة زر «تصفير السلف» وصندوق تنبيه قسط التقسيط الشهري إن وُجد
    function ensureV85FinanceModalEnhancements() {
        ensureFinanceLogsUIInModal();
        const sec = document.getElementById("daf_logsSection");
        if (sec && !document.getElementById("daf_v85LoanNoticeHost")) {
            sec.insertAdjacentHTML("beforebegin", `<div id="daf_v85LoanNoticeHost" class="hidden"></div>`);
        }
        const hdrRow = sec?.querySelector(":scope > div:first-child");
        if (hdrRow && !document.getElementById("btnV85ResetAdvances")) {
            const cntSpan = document.getElementById("daf_logsCount");
            const btnHtml = `<button type="button" id="btnV85ResetAdvances" onclick="resetEmpAdvancesV85()" class="v85-reset-adv-btn" title="تصفير إجمالي السلف والخصومات لهذا الموظف فوراً">🧹 تصفير السلف</button>`;
            if (cntSpan) cntSpan.insertAdjacentHTML("beforebegin", btnHtml);
            else hdrRow.insertAdjacentHTML("beforeend", btnHtml);
        }
    }

    function refreshV85FinanceModalDisplay(emp) {
        if (!emp) return;
        ensureV85FinanceModalEnhancements();
        const p = calculateEmployeePayroll(emp);
        const c = emp.currency || "ل.س قديم";
        const directDed = roundAmountForEmpV85(emp, emp.deductions);
        const loanInst = Number(p.loanInstallment) || 0;
        const totalInPayroll = roundAmountForEmpV85(emp, directDed + loanInst);

        const curDed = document.getElementById("daf_curDed");
        const curBon = document.getElementById("daf_curBon");
        if (curDed) {
            curDed.innerHTML = loanInst > 0
                ? `${totalInPayroll.toLocaleString()} ${c} <span class="block text-[9.5px] text-amber-700 font-bold">(سلف: ${directDed.toLocaleString()} + قسط: ${loanInst.toLocaleString()})</span>`
                : `${directDed.toLocaleString()} ${c}`;
        }
        if (curBon) {
            curBon.innerText = roundAmountForEmpV85(emp, (Number(emp.bonus) || 0) + (Number(p.overtimePay) || 0)).toLocaleString() + " " + c;
        }

        // تنبيه واضح إذا كان للموظف قسط شهري من «📅 تقسيط»
        const loanHost = document.getElementById("daf_v85LoanNoticeHost");
        if (loanHost) {
            if (loanInst > 0) {
                loanHost.classList.remove("hidden");
                loanHost.innerHTML = `
                    <div class="v85-loan-warn-box">
                        <span>📅 يوجد <b>قسط سلفة مقسّطة</b> بقيمة <b class="num-mono">${loanInst.toLocaleString()} ${c}</b> يُجمع تلقائياً في عمود السلف بالمسير.</span>
                        <button type="button" onclick="if(typeof switchFinDrawerTabV86==='function'){ switchFinDrawerTabV86('loan'); } else { closeDeptActiveFinanceModal(); openLoanInstallmentModal('${emp.id}'); }" class="px-2.5 py-1 rounded-full bg-amber-600 text-white text-[10px] font-black">إدارة / حذف القسط</button>
                    </div>
                `;
            } else {
                loanHost.classList.add("hidden");
                loanHost.innerHTML = "";
            }
        }

        // إعادة رسم قائمة الحركات مع إظهار وسم الأرشفة للقديمة
        const box = document.getElementById("daf_logsList");
        const cntEl = document.getElementById("daf_logsCount");
        const logs = Array.isArray(emp.financeLogs) ? emp.financeLogs : [];
        if (cntEl) cntEl.innerText = logs.length;
        if (box) {
            if (!logs.length) {
                box.innerHTML = `<div class="p-3 text-center opacity-70 font-bold rounded-lg border" style="background: var(--card-elevated); border-color: var(--border-col);">لا توجد حركات مسجلة في السجل بعد.</div>`;
            } else {
                const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
                box.innerHTML = logs.map((lg, idx) => {
                    const isAdd = !isDeductionLogTypeV85(lg.type);
                    const badgeCls = isAdd
                        ? "bg-emerald-500/20 text-emerald-700 border-emerald-400"
                        : (lg.type === "سلفة" ? "bg-amber-500/20 text-amber-800 border-amber-400" : "bg-rose-500/20 text-rose-700 border-rose-400");
                    const arcTag = lg.archivedInPeriod ? `<span class="v85-archived-log-tag">أرشيف ${esc(lg.archivedInPeriod)}</span>` : "";
                    return `
                        <div class="p-2 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <div class="space-y-0.5">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-black border ${badgeCls}">${esc(lg.type)}</span>
                                    <b class="num-mono font-black text-xs">${isAdd ? '+' : '-'}${(Number(lg.amount) || 0).toLocaleString()} ${esc(lg.unit || c)}</b>
                                    ${arcTag}
                                </div>
                                <div class="text-[10px] opacity-75 font-bold">${lg.note ? esc(lg.note) + ' | ' : ''}<span class="num-mono">${esc(lg.time || '')}</span></div>
                            </div>
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="startEditFinanceLog('${emp.id}', ${idx})" class="px-2.5 py-1 rounded-full bg-sky-600 text-white text-[10.5px] font-extrabold">✏️ تعديل</button>
                                <button type="button" onclick="deleteFinanceLogEntry('${emp.id}', ${idx})" class="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10.5px] font-extrabold">🗑️ حذف</button>
                            </div>
                        </div>
                    `;
                }).join("");
            }
        }
    }

    // تحديث فتح نافذة السلفة لاستخدام العرض الدقيق v85
    const _v85OrigOpenFinModal = window.openQuickFinanceModal;
    window.openQuickFinanceModal = function(empId) {
        _v85OrigOpenFinModal(empId);
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (emp) refreshV85FinanceModalDisplay(emp);
    };

    // دالة إعادة مزامنة الرصيد بدقة عند الحذف أو التعديل
    function syncEmpBalanceAfterFinanceChangeV85(emp, affectedCategory, deltaAmount, removedLogWasArchived) {
        const logs = Array.isArray(emp.financeLogs) ? emp.financeLogs : [];
        const activeLogs = logs.filter(l => l && !l.archivedInPeriod);

        if (affectedCategory === "deduction") {
            const activeDedLogs = activeLogs.filter(l => isDeductionLogTypeV85(l.type));
            if (!removedLogWasArchived) {
                emp.deductions = roundAmountForEmpV85(emp, (Number(emp.deductions) || 0) + deltaAmount);
            }
            // إذا لم يبقَ أي سلفة أو خصم نشط في السجل، نُصفّر الرصيد قطعياً حتى لا تبقى أي بقايا في المسير!
            if (activeDedLogs.length === 0) {
                emp.deductions = 0;
            } else if (deltaAmount < 0) {
                // عند الحذف أو تقليل المبلغ، نضمن ألا يزيد emp.deductions عن مجموع السلف النشطة المتبقية إذا كانت متطابقة سابقاً
                const sumActiveDed = roundAmountForEmpV85(emp, activeDedLogs.reduce((s, l) => s + (Number(l.amount) || 0), 0));
                if (Math.abs(emp.deductions - sumActiveDed) < 1 || emp.deductions > sumActiveDed) {
                    emp.deductions = sumActiveDed;
                }
            }
        } else {
            const activeBonLogs = activeLogs.filter(l => !isDeductionLogTypeV85(l.type));
            if (!removedLogWasArchived) {
                emp.bonus = roundAmountForEmpV85(emp, (Number(emp.bonus) || 0) + deltaAmount);
            }
            if (activeBonLogs.length === 0) {
                emp.bonus = 0;
            } else if (deltaAmount < 0) {
                const sumActiveBon = roundAmountForEmpV85(emp, activeBonLogs.reduce((s, l) => s + (Number(l.amount) || 0), 0));
                if (Math.abs(emp.bonus - sumActiveBon) < 1 || emp.bonus > sumActiveBon) {
                    emp.bonus = sumActiveBon;
                }
            }
        }
    }

    // استبدال حذف الحركة المالية بنسخة v85 المضمونة 100% (تصفير دقيق + منع عودتها من السحابة + تحديث فوري للمسير)
    window.deleteFinanceLogEntry = async function(empId, idx) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.financeLogs) || !emp.financeLogs[idx]) return;
        const lg = emp.financeLogs[idx];
        const oldAmt = Number(lg.amount) || 0;
        const c = lg.unit || emp.currency || "ل.س قديم";
        if (!confirm(`هل أنت متأكد من حذف (${lg.type}: ${oldAmt.toLocaleString()} ${c}) من سجل (${emp.name})؟`)) return;

        const isDed = isDeductionLogTypeV85(lg.type);
        const wasArchived = Boolean(lg.archivedInPeriod);
        emp.financeLogs.splice(idx, 1);

        syncEmpBalanceAfterFinanceChangeV85(emp, isDed ? "deduction" : "bonus", -oldAmt, wasArchived);

        if (editingFinanceLogIndex === idx) cancelEditFinanceLog();
        else if (editingFinanceLogIndex > idx) editingFinanceLogIndex--;

        window.markEmpFinanceLocalPriorityV85(emp);
        recordDeptHeadAlert(`حذف ${lg.type}: ${oldAmt.toLocaleString()} ${c}`, emp);
        if (typeof recordAuditLog === "function") {
            recordAuditLog("سلف ومالية", `حذف ${lg.type}`, emp.name, emp.id, `المبلغ المحذوف: ${oldAmt.toLocaleString()} ${c} | الرصيد الجديد: ${(isDed ? emp.deductions : emp.bonus).toLocaleString()}`);
        }
        refreshV85FinanceModalDisplay(emp);
        await persistData();
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast(`🗑️ تم حذف (${lg.type}) وتحديث مسير الراتب وحفظه بالسحابة بنجاح`);
    };

    // ترقية حفظ وتعديل الحركة المالية بنسخة v85 (مع وسم الشهر الحالي والحماية السحابية)
    window.saveDeptActiveFinanceEntry = async function() {
        const empId = document.getElementById("daf_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const amount = Number(document.getElementById("daf_amountInput")?.value) || 0;
        const note = (document.getElementById("daf_note")?.value || "").trim();
        if (amount <= 0) { alert(`يرجى إدخال مبلغ (${selectedFinType}) أولاً!`); return; }

        if (!Array.isArray(emp.financeLogs)) emp.financeLogs = [];
        const c = emp.currency || "ل.س قديم";
        const activePeriod = document.getElementById("pay_month")?.value || new Date().toISOString().slice(0, 7);

        if (editingFinanceLogIndex >= 0 && emp.financeLogs[editingFinanceLogIndex]) {
            const oldLg = emp.financeLogs[editingFinanceLogIndex];
            const oldAmt = Number(oldLg.amount) || 0;
            const oldIsDed = isDeductionLogTypeV85(oldLg.type);
            const newIsDed = isDeductionLogTypeV85(selectedFinType);
            const wasArchived = Boolean(oldLg.archivedInPeriod);

            emp.financeLogs[editingFinanceLogIndex] = {
                ...oldLg,
                id: oldLg.id || ("fin_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
                type: selectedFinType,
                amount,
                unit: c,
                note,
                period: oldLg.period || activePeriod,
                archivedInPeriod: undefined,
                time: new Date().toLocaleString("ar-SY") + " (معدّل)"
            };

            if (!wasArchived) {
                if (oldIsDed) emp.deductions = roundAmountForEmpV85(emp, (Number(emp.deductions) || 0) - oldAmt);
                else emp.bonus = roundAmountForEmpV85(emp, (Number(emp.bonus) || 0) - oldAmt);
            }
            if (newIsDed) emp.deductions = roundAmountForEmpV85(emp, (Number(emp.deductions) || 0) + amount);
            else emp.bonus = roundAmountForEmpV85(emp, (Number(emp.bonus) || 0) + amount);

            // ضبط أي فئة أصبحت فارغة بعد تغيير النوع
            syncEmpBalanceAfterFinanceChangeV85(emp, "deduction", 0, true);
            syncEmpBalanceAfterFinanceChangeV85(emp, "bonus", 0, true);

            cancelEditFinanceLog();
            window.markEmpFinanceLocalPriorityV85(emp);
            const summary = `تعديل ${selectedFinType}: ${amount.toLocaleString()} ${c}${note ? ' (' + note + ')' : ''}`;
            recordDeptHeadAlert(summary, emp);
            if (typeof recordAuditLog === "function") {
                recordAuditLog("سلف ومالية", `تعديل ${selectedFinType}`, emp.name, emp.id, summary);
            }
            refreshV85FinanceModalDisplay(emp);
            await persistData();
            if (typeof renderPayrollView === "function") renderPayrollView();
            showToast(`✅ تم تعديل (${summary}) ومزامنته بالسحابة بنجاح`);
            return;
        }

        // إضافة حركة جديدة
        const isDed = isDeductionLogTypeV85(selectedFinType);
        if (isDed) emp.deductions = roundAmountForEmpV85(emp, (Number(emp.deductions) || 0) + amount);
        else emp.bonus = roundAmountForEmpV85(emp, (Number(emp.bonus) || 0) + amount);

        const sign = isDed ? "-" : "+";
        const summary = `${selectedFinType}: ${sign}${amount.toLocaleString()} ${c}${note ? ' (' + note + ')' : ''}`;
        emp.financeLogs.unshift({
            id: "fin_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            time: new Date().toLocaleString("ar-SY"),
            type: selectedFinType,
            amount,
            unit: c,
            note,
            period: activePeriod,
            by: sessionRole === "dept_head" ? `قسم ${sessionDept}` : "HR"
        });

        window.markEmpFinanceLocalPriorityV85(emp);
        document.getElementById("daf_amountInput").value = "";
        document.getElementById("daf_note").value = "";
        recordDeptHeadAlert(summary, emp);
        if (typeof recordAuditLog === "function") {
            recordAuditLog("سلف ومالية", `تسجيل ${selectedFinType}`, emp.name, emp.id, summary);
        }
        refreshV85FinanceModalDisplay(emp);
        await persistData();
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast(`✅ تم حفظ (${summary}) وتحديث مسير الراتب`);
    };

    // زر «🧹 تصفير السلف والخصومات» لإزالة أي رصيد سلفة عالق فوراً
    window.resetEmpAdvancesV85 = async function() {
        const empId = document.getElementById("daf_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const c = emp.currency || "ل.س قديم";
        const p = calculateEmployeePayroll(emp);
        const curDed = Number(emp.deductions) || 0;
        const activeDedLogs = (emp.financeLogs || []).filter(l => l && !l.archivedInPeriod && isDeductionLogTypeV85(l.type));
        const hasLoans = (p.loanInstallment || 0) > 0;

        if (curDed <= 0 && activeDedLogs.length === 0 && !hasLoans) {
            showToast("رصيد السلف والخصومات لهذا الموظف هو 0 بالفعل");
            return;
        }

        const msg = `هل تريد تصفير رصيد السلف والخصومات للموظف (${emp.name}) من (${curDed.toLocaleString()} ${c}) إلى (0) وحذف سلف الشهر الحالي من سجله؟`
            + (hasLoans ? `\n\nملاحظة: يوجد للموظف أيضاً قسط سلفة مقسّطة (${p.loanInstallment.toLocaleString()} ${c}) — سيتم سؤالك عنه بعد التأكيد.` : "");
        if (!confirm(msg)) return;

        emp.deductions = 0;
        if (Array.isArray(emp.financeLogs)) {
            emp.financeLogs = emp.financeLogs.filter(l => !(l && !l.archivedInPeriod && isDeductionLogTypeV85(l.type)));
        }

        if (hasLoans && confirm(`هل تريد أيضاً إلغاء خطط التقسيط النشطة (${p.loanInstallment.toLocaleString()} ${c}/شهر) لهذا الموظف؟`)) {
            emp.loanPlans = [];
        }

        cancelEditFinanceLog();
        window.markEmpFinanceLocalPriorityV85(emp);
        recordDeptHeadAlert(`تصفير رصيد السلف والخصومات (كان ${curDed.toLocaleString()} ${c})`, emp);
        if (typeof recordAuditLog === "function") {
            recordAuditLog("سلف ومالية", "تصفير السلف", emp.name, emp.id, `تم تصفير رصيد السلف من ${curDed.toLocaleString()} ${c} إلى 0`);
        }
        refreshV85FinanceModalDisplay(emp);
        await persistData();
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast(`🧹 تم تصفير سلف (${emp.name}) بنجاح وتحديث جدول المسير`);
    };

    // حماية حذف خطة التقسيط (deleteLoanPlan) بنفس درع الأولوية المحلية
    const _v85OrigDeleteLoan = window.deleteLoanPlan;
    if (typeof _v85OrigDeleteLoan === "function") {
        window.deleteLoanPlan = async function(empId, loanId) {
            const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
            const res = await _v85OrigDeleteLoan.apply(this, arguments);
            if (emp) {
                window.markEmpFinanceLocalPriorityV85(emp);
                await persistData();
                if (typeof renderPayrollView === "function") renderPayrollView();
            }
            return res;
        };
    }

    // ضمان عدم إعادة تصفير خريطة الحماية إلا بعد نجاح الرفع وعدم وجود رفع مُعلّق
    const _v85OrigPush = window.pushToCloud;
    if (typeof _v85OrigPush === "function") {
        window.pushToCloud = async function(silent = true, forceSave = false) {
            const res = await _v85OrigPush.apply(this, arguments);
            if (res && !window._v77QueuedPush) {
                const now = Date.now();
                Object.keys(window._v85ProtectedFinanceEmps || {}).forEach(k => {
                    if (window._v85ProtectedFinanceEmps[k]?.until < now) {
                        delete window._v85ProtectedFinanceEmps[k];
                    }
                });
            }
            return res;
        };
    }


    // ==================== 86. حزمة الترقية الشاملة v86: فرز الهوية واكتمال الملف + قوائم فرز منسدلة فقط + زر تقارير موحّد لكل قسم + دمج الإجازة والتقسيط داخل السلفة + التحليل المالي والإحصائي الاحترافي ====================

    function isStoredImgPresentV86(val) {
        const s = String(val || "").trim();
        return Boolean(s && (s === "__IDB__" || s.startsWith("data:image") || s.startsWith("http://") || s.startsWith("https://") || s.startsWith("uploads/") || s.startsWith("emp-docs/")));
    }

    window.evaluateEmpDocsAndDataV86 = function(emp) {
        if (!emp) {
            return {
                hasIdFront: false, hasIdBack: false, hasCivilReg: false, hasPersonal: false,
                hasIdPhoto: false, hasFullIdCard: false, missingFields: ["بيانات غير متوفرة"],
                missingText: "بيانات غير متوفرة", pct: 0, isCompleteAll: false,
                idLabel: "❌ لا توجد صورة", idBadgeCls: "v86-id-pill-miss"
            };
        }
        const hasIdFront = isStoredImgPresentV86(emp.idFrontImg);
        const hasIdBack = isStoredImgPresentV86(emp.idBackImg);
        const hasCivilReg = isStoredImgPresentV86(emp.civilRegImg);
        const hasPersonal = isStoredImgPresentV86(emp.personalImg);
        const hasIdPhoto = hasIdFront || hasIdBack || hasCivilReg;
        const hasFullIdCard = (hasIdFront && hasIdBack) || hasCivilReg;

        const checks = [
            { ok: Boolean(String(emp.name || "").trim()), label: "الاسم" },
            { ok: Boolean(String(emp.natId || "").trim()), label: "الرقم الوطني" },
            { ok: Boolean(String(emp.phone || "").trim()), label: "الهاتف" },
            { ok: Boolean(String(emp.dob || "").trim()), label: "تاريخ الميلاد" },
            { ok: Boolean(String(emp.hireDate || "").trim()), label: "تاريخ التعيين" },
            { ok: Boolean(String(emp.mainDept || "").trim()), label: "القسم" },
            { ok: (Number(emp.salary) || 0) > 0, label: "الراتب" },
            { ok: hasIdPhoto, label: "صورة الهوية/القيد" }
        ];
        const doneCount = checks.filter(c => c.ok).length;
        const missingFields = checks.filter(c => !c.ok).map(c => c.label);
        if (hasIdFront && !hasIdBack && !hasCivilReg) missingFields.push("قفا الهوية");
        else if (!hasIdFront && hasIdBack && !hasCivilReg) missingFields.push("وجه الهوية");

        const pct = Math.round((doneCount / checks.length) * 100);
        const isCompleteAll = (doneCount === checks.length) && hasFullIdCard;

        let idLabel = "❌ بدون صورة هوية";
        let idBadgeCls = "v86-id-pill-miss";
        if (hasIdFront && hasIdBack) { idLabel = "✅ هوية (وجه + قفا)"; idBadgeCls = "v86-id-pill-ok"; }
        else if (hasCivilReg) { idLabel = "✅ إخراج قيد مصوّر"; idBadgeCls = "v86-id-pill-ok"; }
        else if (hasIdFront) { idLabel = "⚠️ وجه الهوية فقط"; idBadgeCls = "v86-id-pill-warn"; }
        else if (hasIdBack) { idLabel = "⚠️ قفا الهوية فقط"; idBadgeCls = "v86-id-pill-warn"; }

        return {
            hasIdFront, hasIdBack, hasCivilReg, hasPersonal,
            hasIdPhoto, hasFullIdCard, missingFields,
            missingText: missingFields.length ? missingFields.join("، ") : "✅ ملف مكتمل 100%",
            pct, isCompleteAll, idLabel, idBadgeCls
        };
    };

    window.matchesIdAndDataFilterV86 = function(emp, filterVal) {
        if (!filterVal || filterVal === "الكل") return true;
        const ev = window.evaluateEmpDocsAndDataV86(emp);
        if (filterVal === "has_id") return ev.hasIdPhoto;
        if (filterVal === "no_id") return !ev.hasIdPhoto;
        if (filterVal === "complete_all") return ev.isCompleteAll;
        if (filterVal === "incomplete_any") return !ev.isCompleteAll;
        return true;
    };

    function injectIdAndCompletenessFiltersV86() {
        const repGrid = document.querySelector("#view-reports .grid.grid-cols-2.md\\:grid-cols-4");
        if (repGrid && !document.getElementById("rep_idCompFilter")) {
            repGrid.insertAdjacentHTML("beforeend", `
                <div>
                    <label class="font-extrabold block mb-1 text-emerald-700">🪪 الهوية واكتمال البيانات:</label>
                    <select id="rep_idCompFilter" onchange="generateCustomReport()" class="w-full lux-input !py-1.5 font-bold">
                        <option value="الكل">الكل</option>
                        <option value="has_id">✅ لديهم صورة هوية / قيد</option>
                        <option value="no_id">❌ بدون صورة هوية / قيد</option>
                        <option value="complete_all">🌟 هوية + بيانات كاملة 100%</option>
                        <option value="incomplete_any">⚠️ ناقص هوية أو بيانات</option>
                    </select>
                </div>
            `);
        }
        const repSortSel = document.getElementById("rep_sortBy");
        if (repSortSel && !repSortSel.querySelector('option[value="id_photo_first"]')) {
            repSortSel.insertAdjacentHTML("beforeend", `
                <option value="id_photo_first">🪪 أصحاب الهوية المكتملة أولاً</option>
                <option value="no_id_first">🔴 الناقصون (بدون هوية) أولاً</option>
                <option value="completeness_desc">📊 الأعلى اكتمالاً للبيانات %</option>
                <option value="completeness_asc">⚠️ الأقل اكتمالاً للبيانات %</option>
            `);
        }

        const epPunchDiv = document.getElementById("ep_punchSel")?.parentElement;
        if (epPunchDiv && !document.getElementById("ep_idCompFilter")) {
            epPunchDiv.insertAdjacentHTML("afterend", `
                <div>
                    <label class="block font-extrabold mb-1 text-emerald-800">🪪 فلتر الهوية واكتمال البيانات:</label>
                    <select id="ep_idCompFilter" onchange="refreshEconLiveSummaryV79()" class="w-full lux-input font-extrabold">
                        <option value="الكل">📋 الجميع (الكل)</option>
                        <option value="has_id">✅ لديهم صورة هوية / قيد</option>
                        <option value="no_id">❌ بدون صورة هوية / قيد</option>
                        <option value="complete_all">🌟 هوية + بيانات كاملة 100%</option>
                        <option value="incomplete_any">⚠️ ناقص هوية أو بيانات</option>
                    </select>
                </div>
            `);
        }
        const epSortSel = document.getElementById("ep_sortBy");
        if (epSortSel && !epSortSel.querySelector('option[value="id_photo_first"]')) {
            epSortSel.insertAdjacentHTML("beforeend", `
                <option value="id_photo_first">🪪 أصحاب الهوية أولاً</option>
                <option value="no_id_first">🔴 بدون صورة هوية أولاً</option>
                <option value="completeness_desc">📊 الأعلى اكتمالاً للبيانات</option>
                <option value="completeness_asc">⚠️ الأقل اكتمالاً للبيانات</option>
            `);
        }
    }

    const _v86OrigOpenEconModal = window.openEconomicalAttendancePrintModal;
    if (typeof _v86OrigOpenEconModal === "function") {
        window.openEconomicalAttendancePrintModal = function() {
            const r = _v86OrigOpenEconModal.apply(this, arguments);
            injectIdAndCompletenessFiltersV86();
            if (typeof refreshEconLiveSummaryV79 === "function") refreshEconLiveSummaryV79();
            return r;
        };
    }

    const _v86OrigResetRepFilters = window.resetReportFilters;
    window.resetReportFilters = function() {
        const idF = document.getElementById("rep_idCompFilter");
        if (idF) idF.value = "الكل";
        if (typeof _v86OrigResetRepFilters === "function") return _v86OrigResetRepFilters.apply(this, arguments);
    };

    // -------------------- (2) تحويل الفرز بالكامل إلى قوائم منسدلة نظيفة في كل الأقسام --------------------
    window.v86BarQuickFilter = window.v86BarQuickFilter || "الكل";

    window.onBasmaBarQuickFilterV86 = function(val) {
        window.v86BarQuickFilter = val || "الكل";
        if (typeof v78SortBarPunchesOnly !== "undefined") {
            v78SortBarPunchesOnly = (window.v86BarQuickFilter === "has_punches");
        }
        renderAllViews();
    };

    window.setGlobalSortDirectionV86 = function(dirVal) {
        currentSortAsc = (dirVal !== "desc");
        applyGlobalTableSort(currentSortField || "id", false);
    };

    window.resetAllSortBarFiltersV86 = function() {
        window.basmaBarMainDept = "الكل";
        window.basmaBarSubDept = "الكل";
        window.v86BarQuickFilter = "الكل";
        if (typeof v78SortBarPunchesOnly !== "undefined") v78SortBarPunchesOnly = false;
        activeMasterFilter = "الكل";
        renderAllViews();
    };

    const _v86OrigGlobalSort = window.applyGlobalTableSort;
    window.applyGlobalTableSort = function(field, flipDirection = true) {
        if (field === "id_photo" || field === "completeness_v86") {
            if (flipDirection) {
                if (currentSortField === field) currentSortAsc = !currentSortAsc;
                else { currentSortField = field; currentSortAsc = true; }
            } else {
                currentSortField = field;
            }
            const dir = currentSortAsc ? 1 : -1;
            Object.values(appData.companies || {}).forEach(comp => {
                if (!Array.isArray(comp.employees)) return;
                comp.employees.sort((a, b) => {
                    const ea = window.evaluateEmpDocsAndDataV86(a), eb = window.evaluateEmpDocsAndDataV86(b);
                    if (field === "id_photo") {
                        const diff = (eb.hasIdPhoto ? 1 : 0) - (ea.hasIdPhoto ? 1 : 0);
                        if (diff !== 0) return diff * dir;
                        return (eb.pct - ea.pct) * dir;
                    }
                    return (eb.pct - ea.pct) * dir;
                });
            });
            renderAllViews();
            return;
        }
        return _v86OrigGlobalSort.apply(this, arguments);
    };

    buildEnhancedSortBarHTML = function() {
        const deptsObj = curComp()?.departments || {};
        const mainDepts = Object.keys(deptsObj);
        const curMain = window.basmaBarMainDept || "الكل";
        const curSub = window.basmaBarSubDept || "الكل";
        const curQf = window.v86BarQuickFilter || "الكل";

        let subDepts = [];
        if (curMain === "الكل") {
            Object.values(deptsObj).forEach(arr => { if (Array.isArray(arr)) subDepts.push(...arr); });
            subDepts = Array.from(new Set(subDepts));
        } else if (Array.isArray(deptsObj[curMain])) {
            subDepts = deptsObj[curMain];
        }

        const sortItems = [
            { k: "id", lbl: "الرقم الوظيفي (ID)" },
            { k: "name", lbl: "الاسم أبجدياً" },
            { k: "mainDept", lbl: "القسم الرئيسي" },
            { k: "subDept", lbl: "القسم الفرعي" },
            { k: "id_photo", lbl: "🪪 صورة الهوية (موجودة / ناقصة)" },
            { k: "completeness_v86", lbl: "📊 اكتمال البيانات %" },
            { k: "biometric", lbl: "👆 مسجل بالبصمة" },
            { k: "socialSecurity", lbl: "🛡️ مسجل بالتأمينات" },
            { k: "age", lbl: "🎂 العمر" },
            { k: "salary", lbl: "💰 الراتب الأساسي" },
            { k: "hireDate", lbl: "📅 تاريخ التعيين" },
            { k: "status", lbl: "📌 حالة العمل" }
        ];

        const hasAnyFilter = (curMain !== "الكل" || curSub !== "الكل" || curQf !== "الكل");
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));

        return `
            <div class="basma-universal-sort-bar no-print">
                <div class="v86-dropdown-sort-group">
                    <div class="v86-dd-item">
                        <label>🏢 القسم:</label>
                        <select onchange="onBasmaBarMainDeptChange(this.value)">
                            <option value="الكل" ${curMain === 'الكل' ? 'selected' : ''}>كل الأقسام</option>
                            ${mainDepts.map(d => `<option value="${esc(d)}" ${curMain === d ? 'selected' : ''}>${esc(d)}</option>`).join("")}
                        </select>
                    </div>
                    <div class="v86-dd-item">
                        <label>📂 الفرع:</label>
                        <select onchange="onBasmaBarSubDeptChange(this.value)">
                            <option value="الكل" ${curSub === 'الكل' ? 'selected' : ''}>كل الفروع</option>
                            ${subDepts.map(s => `<option value="${esc(s)}" ${curSub === s ? 'selected' : ''}>${esc(s)}</option>`).join("")}
                        </select>
                    </div>
                    <div class="v86-dd-item">
                        <label>🪪 تصفية:</label>
                        <select onchange="onBasmaBarQuickFilterV86(this.value)">
                            <option value="الكل" ${curQf === 'الكل' ? 'selected' : ''}>الجميع (بدون تصفية)</option>
                            <option value="has_id" ${curQf === 'has_id' ? 'selected' : ''}>✅ لديهم صورة هوية</option>
                            <option value="no_id" ${curQf === 'no_id' ? 'selected' : ''}>❌ بدون صورة هوية</option>
                            <option value="complete_all" ${curQf === 'complete_all' ? 'selected' : ''}>🌟 ملف وهوية مكتمل 100%</option>
                            <option value="incomplete_any" ${curQf === 'incomplete_any' ? 'selected' : ''}>⚠️ ملف ناقص هوية أو بيانات</option>
                            <option value="has_punches" ${curQf === 'has_punches' ? 'selected' : ''}>🕒 لديهم بصمات بالحركات</option>
                            <option value="no_punches" ${curQf === 'no_punches' ? 'selected' : ''}>🔴 بدون بصمات بالحركات</option>
                            <option value="insured" ${curQf === 'insured' ? 'selected' : ''}>🛡️ مسجّل بالتأمينات</option>
                            <option value="uninsured" ${curQf === 'uninsured' ? 'selected' : ''}>غير مسجّل بالتأمينات</option>
                        </select>
                    </div>
                    <div class="v86-dd-item">
                        <label>⇅ فرز حسب:</label>
                        <select onchange="applyGlobalTableSort(this.value, false)">
                            ${sortItems.map(it => `<option value="${it.k}" ${currentSortField === it.k ? 'selected' : ''}>${it.lbl}</option>`).join("")}
                        </select>
                    </div>
                    <div class="v86-dd-item">
                        <label>↕️ الترتيب:</label>
                        <select onchange="setGlobalSortDirectionV86(this.value)">
                            <option value="asc" ${currentSortAsc ? 'selected' : ''}>تصاعدي ↑</option>
                            <option value="desc" ${!currentSortAsc ? 'selected' : ''}>تنازلي ↓</option>
                        </select>
                    </div>
                    ${hasAnyFilter ? `<button type="button" onclick="resetAllSortBarFiltersV86()" class="btn-lux btn-crimson-lux !py-1 !px-3 !min-h-[28px] !text-[11px]">✕ إلغاء التصفية</button>` : ''}
                </div>
            </div>
        `;
    };

    function applyQuickFilterToTablesV86() {
        const qf = window.v86BarQuickFilter || "الكل";
        const curYm = document.getElementById("pay_month")?.value || new Date().toISOString().slice(0, 7);
        const empMap = new Map((curComp()?.employees || []).map(e => [String(e.id || "").trim(), e]));

        ["dashboardQuickTable", "masterTableBody", "payrollTableBody"].forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb) return;
            tb.querySelectorAll("tr").forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                if (!idCell) return;
                const emp = empMap.get(idCell.textContent.trim());
                if (!emp) return;

                let hide = false;
                if (qf === "has_id" || qf === "no_id" || qf === "complete_all" || qf === "incomplete_any") {
                    hide = !window.matchesIdAndDataFilterV86(emp, qf);
                } else if (qf === "has_punches") {
                    hide = !(typeof window.getEmpAttendanceSummaryV78 === "function" && window.getEmpAttendanceSummaryV78(emp, curYm).hasPunches);
                } else if (qf === "no_punches") {
                    hide = (typeof window.getEmpAttendanceSummaryV78 === "function" && window.getEmpAttendanceSummaryV78(emp, curYm).hasPunches);
                } else if (qf === "insured") {
                    hide = !emp.socialSecurityRegistered;
                } else if (qf === "uninsured") {
                    hide = Boolean(emp.socialSecurityRegistered);
                }

                if (hide) {
                    tr.style.display = "none";
                    tr.dataset.v86HiddenByQf = "1";
                } else if (tr.dataset.v86HiddenByQf === "1") {
                    tr.style.display = "";
                    delete tr.dataset.v86HiddenByQf;
                }
            });
        });

        const tabsBar = document.getElementById("sheetTabsBar");
        if (tabsBar && sessionRole === "hr") {
            const emps = curComp()?.employees || [];
            const depts = ["الكل", ...Object.keys(curComp()?.departments || {})];
            const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
            tabsBar.innerHTML = `
                <div class="v86-dd-item">
                    <label>🏢 عرض أرشيف القسم:</label>
                    <select id="masterDeptSelectV86" onchange="activeMasterFilter=this.value; renderMasterTable();" class="!h-8">
                        ${depts.map(d => {
                            const cnt = d === "الكل" ? emps.length : emps.filter(e => e.mainDept === d).length;
                            return `<option value="${esc(d)}" ${activeMasterFilter === d ? 'selected' : ''}>${d === 'الكل' ? 'السجل الشامل (كل الأقسام)' : esc(d)} (${cnt})</option>`;
                        }).join("")}
                    </select>
                </div>
            `;
        }
    }

    function cleanOldSortBarPillsV86() {
        document.querySelectorAll(".basma-universal-sort-bar").forEach(bar => {
            bar.querySelectorAll(".basma-dept-filter-inline, .v78-punch-filter-pill, .sort-pills-scroll").forEach(el => el.remove());
            bar.querySelectorAll('button[onclick*="openPunchesSummaryReportQuickV78"]').forEach(el => el.remove());
        });
    }

    // -------------------- (3) زر التقارير الموحّد لكل قسم --------------------
    function ensureGlobalReportsDropdownV86() {
        if (!document.getElementById("v86GlobalReportsDropdown")) {
            document.body.insertAdjacentHTML("beforeend", `<div id="v86GlobalReportsDropdown" class="no-print" onclick="event.stopPropagation()"></div>`);
            document.addEventListener("click", (ev) => {
                if (!ev.target.closest("#v86GlobalReportsDropdown") && !ev.target.closest(".v86-sec-rep-trigger")) {
                    document.getElementById("v86GlobalReportsDropdown")?.classList.remove("open");
                }
            });
            window.addEventListener("scroll", () => {
                const dd = document.getElementById("v86GlobalReportsDropdown");
                if (dd && dd.classList.contains("open")) dd.classList.remove("open");
            }, { capture: true, passive: true });
        }
    }

    const V86_SECTION_REPORT_MENUS = {
        dashboard: {
            title: "📑 تقارير وطباعة لوحة القيادة",
            items: [
                { label: "🪪 تقرير مفصّل (الهوية واكتمال البيانات)", fn: () => { switchTab("reports"); setTimeout(() => { selectReportTemplateV78("custom_builder"); applyColPresetV83("rep", "id_audit", "v83RepColBuilderHost", "generateCustomReport"); }, 120); } },
                { label: "📋 فتح مركز التقارير الشامل", fn: () => switchTab("reports") },
                { label: "🖨️ الطباعة الاقتصادية للحركات والمصفوفة", fn: () => typeof openEconomicalAttendancePrintModal === "function" && openEconomicalAttendancePrintModal() },
                { label: "🕒 تقرير أصحاب البصمات والساعات والسلف", fn: () => typeof openPunchesSummaryReportQuickV78 === "function" && openPunchesSummaryReportQuickV78() },
                { label: "📥 تصدير قاعدة البيانات الكاملة (Excel)", fn: () => typeof exportStyledDatabaseExcel === "function" && exportStyledDatabaseExcel() },
                { label: "📥 تصدير مسير الرواتب المالي (Excel)", fn: () => typeof exportPayrollExcel === "function" && exportPayrollExcel() },
                { label: "💵 حاسبة فئات النقد للرواتب", fn: () => typeof openCashDenominationsModal === "function" && openCashDenominationsModal() }
            ]
        },
        payroll: {
            title: "📑 تقارير وطباعة مسير الرواتب",
            items: [
                { label: "🖨️ طباعة مسير الرواتب الرسمي (A4)", fn: () => window.print() },
                { label: "📥 تصدير مسير الرواتب إلى Excel", fn: () => typeof exportPayrollExcel === "function" && exportPayrollExcel() },
                { label: "🖨️ الطباعة الاقتصادية للحركات والمصفوفة", fn: () => typeof openEconomicalAttendancePrintModal === "function" && openEconomicalAttendancePrintModal() },
                { label: "✍️ طباعة كشف توقيع استلام الرواتب", fn: () => typeof printSalarySigningSheet === "function" ? printSalarySigningSheet() : (document.getElementById("btnSigningSheetPrint")?.click()) },
                { label: "💵 حاسبة فئات النقد للرواتب", fn: () => typeof openCashDenominationsModal === "function" && openCashDenominationsModal() },
                { label: "🕒 تقرير أصحاب البصمات والسلف", fn: () => typeof openPunchesSummaryReportQuickV78 === "function" && openPunchesSummaryReportQuickV78() },
                { label: "📦 أرشيف الأشهر المغلقة السابقة", fn: () => typeof openMonthlyArchivesModal === "function" && openMonthlyArchivesModal() }
            ]
        },
        master: {
            title: "📑 تقارير وطباعة السجل الشامل",
            items: [
                { label: "📥 تصدير Excel الشامل للمنشأة والأقسام", fn: () => typeof exportStyledDatabaseExcel === "function" && exportStyledDatabaseExcel() },
                { label: "🪪 تقرير فحص صور الهويات واكتمال البيانات", fn: () => { switchTab("reports"); setTimeout(() => { selectReportTemplateV78("custom_builder"); applyColPresetV83("rep", "id_audit", "v83RepColBuilderHost", "generateCustomReport"); }, 120); } },
                { label: "🆔 التقرير المختصر (الحالة والأقسام)", fn: () => { switchTab("reports"); setTimeout(() => selectReportTemplateV78("compact_status"), 100); } },
                { label: "🖨️ الطباعة الاقتصادية للحركات والمصفوفة", fn: () => typeof openEconomicalAttendancePrintModal === "function" && openEconomicalAttendancePrintModal() },
                { label: "📋 فتح مركز التقارير الرسمية", fn: () => switchTab("reports") }
            ]
        },
        reports: {
            title: "📑 طباعة وتصدير التقرير الحالي",
            items: [
                { label: "🖨️ طباعة / تصدير PDF احترافي (A4)", fn: () => typeof printOfficialReportV78 === "function" ? printOfficialReportV78() : window.print() },
                { label: "📥 تصدير التقرير الحالي إلى Excel", fn: () => typeof exportOfficialReportExcelV78 === "function" && exportOfficialReportExcelV78() },
                { label: "🖨️ الطباعة الاقتصادية للحركات والمصفوفة", fn: () => typeof openEconomicalAttendancePrintModal === "function" && openEconomicalAttendancePrintModal() },
                { label: "🏢 فرز حسب القسم الرئيسي والفرعي وطباعة", fn: () => typeof sortByDeptMainSubAndPrint === "function" && sortByDeptMainSubAndPrint() }
            ]
        },
        stats: {
            title: "📑 تقارير التحليل المالي والإحصائي",
            items: [
                { label: "🖨️ طباعة تقرير التحليل التنفيذي الشامل (A4)", fn: () => window.printStatsAnalyticsV86() },
                { label: "📥 تصدير التحليل الإحصائي والمالي إلى Excel", fn: () => window.exportStatsAnalyticsExcelV86() },
                { label: "🪪 تقرير الهويات واكتمال الملفات", fn: () => { switchTab("reports"); setTimeout(() => { selectReportTemplateV78("custom_builder"); applyColPresetV83("rep", "id_audit", "v83RepColBuilderHost", "generateCustomReport"); }, 120); } },
                { label: "📋 فتح مركز التقارير الرسمية", fn: () => switchTab("reports") }
            ]
        }
    };

    let v86ActiveRepMenuItems = [];
    window.openSectionReportsMenuV86 = function(sectionKey, btnEl, ev) {
        if (ev) ev.stopPropagation();
        ensureGlobalReportsDropdownV86();
        const dd = document.getElementById("v86GlobalReportsDropdown");
        const cfg = V86_SECTION_REPORT_MENUS[sectionKey];
        if (!dd || !cfg) return;

        if (dd.classList.contains("open") && dd.dataset.secKey === sectionKey) {
            dd.classList.remove("open");
            return;
        }
        v86ActiveRepMenuItems = cfg.items;
        dd.dataset.secKey = sectionKey;
        dd.innerHTML = `
            <div class="v86-rep-dd-title">${cfg.title}</div>
            ${cfg.items.map((it, i) => `<button type="button" onclick="execSectionReportItemV86(${i})" class="v86-rep-dd-item"><span>${it.label}</span><span class="opacity-50 text-[10px]">⬅</span></button>`).join("")}
        `;
        dd.classList.add("open");
        const rect = btnEl.getBoundingClientRect();
        const w = dd.offsetWidth || 265;
        const h = dd.offsetHeight || 220;
        let left = rect.left;
        if (left + w > window.innerWidth - 10) left = window.innerWidth - w - 10;
        if (left < 10) left = 10;
        let top = rect.bottom + 6;
        if (top + h > window.innerHeight - 10) top = Math.max(10, rect.top - h - 6);
        dd.style.left = left + "px";
        dd.style.top = top + "px";
    };

    window.execSectionReportItemV86 = function(idx) {
        document.getElementById("v86GlobalReportsDropdown")?.classList.remove("open");
        const item = v86ActiveRepMenuItems[idx];
        if (item && typeof item.fn === "function") item.fn();
    };

    function unifySectionReportsButtonsV86() {
        if (sessionRole !== "hr") return;
        ensureGlobalReportsDropdownV86();

        const dashAlertBar = document.querySelector("#view-dashboard > .lux-card");
        if (dashAlertBar && !document.getElementById("v86BtnRep_dashboard")) {
            const btnSlot = dashAlertBar.querySelector("button")?.parentElement || dashAlertBar;
            btnSlot.insertAdjacentHTML("beforeend", `<button type="button" id="v86BtnRep_dashboard" onclick="openSectionReportsMenuV86('dashboard', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📑 تقارير لوحة القيادة ▾</span></button>`);
        }
        document.querySelectorAll('#view-dashboard button[onclick*="exportPayrollExcel"], #view-dashboard button[onclick*="openCashDenominationsModal"]').forEach(b => b.classList.add("v86-hidden-scattered-rep"));

        const payTopBar = document.querySelector("#view-payroll > .lux-card .flex.flex-wrap.items-center.gap-2");
        if (payTopBar) {
            const oldWrap = document.getElementById("payrollReportsMenuWrap");
            if (oldWrap) oldWrap.classList.add("v86-hidden-scattered-rep");
            payTopBar.querySelectorAll('button[onclick*="window.print"], button[onclick*="exportPayrollExcel"], #btnEconomicalPrintAtt, #btnSigningSheetPrint, #btnCashDenomCalc, #btnPaySortDeptPrint, #btnViewMonthlyArchives').forEach(b => b.classList.add("v86-hidden-scattered-rep"));
            if (!document.getElementById("v86BtnRep_payroll")) {
                payTopBar.insertAdjacentHTML("beforeend", `<button type="button" id="v86BtnRep_payroll" onclick="openSectionReportsMenuV86('payroll', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📑 تقارير المسير والطباعة ▾</span></button>`);
            }
        }

        const masterRightBox = document.getElementById("masterQuickFilter")?.parentElement;
        if (masterRightBox) {
            masterRightBox.querySelectorAll('button[onclick*="exportStyledDatabaseExcel"]').forEach(b => b.classList.add("v86-hidden-scattered-rep"));
            if (!document.getElementById("v86BtnRep_master")) {
                masterRightBox.insertAdjacentHTML("beforeend", `<button type="button" id="v86BtnRep_master" onclick="openSectionReportsMenuV86('master', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📑 تقارير السجل والطباعة ▾</span></button>`);
            }
        }

        const repBtnBar = document.querySelector('#view-reports button[onclick="generateCustomReport()"]')?.parentElement;
        if (repBtnBar) {
            repBtnBar.querySelectorAll('button[onclick*="printOfficialReportV78"], button[onclick*="exportOfficialReportExcelV78"], #btnRepSortDeptPrint').forEach(b => b.classList.add("v86-hidden-scattered-rep"));
            if (!document.getElementById("v86BtnRep_reports")) {
                repBtnBar.insertAdjacentHTML("beforeend", `<button type="button" id="v86BtnRep_reports" onclick="openSectionReportsMenuV86('reports', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📑 طباعة وتصدير التقرير ▾</span></button>`);
            }
        }
        document.querySelectorAll('#view-reports .v79-pro-opts-bar button[onclick*="openEconomicalAttendancePrintModal"]').forEach(b => b.classList.add("v86-hidden-scattered-rep"));
    }

    // -------------------- (4) مسير الرواتب: دمج الإجازة والتقسيط داخل نافذة السلفة --------------------
    let v86ActiveFinDrawerTab = "finance";

    function ensureUnifiedFinanceDrawerTabsV86() {
        const modal = document.getElementById("deptActiveFinanceModal");
        if (!modal) return;
        const card = modal.querySelector(".lux-card");
        if (!card) return;

        if (!document.getElementById("v86FinDrawerTabsBar")) {
            const empIdHidden = document.getElementById("daf_empId");
            if (empIdHidden) {
                empIdHidden.insertAdjacentHTML("afterend", `
                    <div id="v86FinDrawerTabsBar" class="v86-fin-drawer-tabs">
                        <button type="button" id="v86TabBtn_finance" onclick="switchFinDrawerTabV86('finance')" class="v86-fin-tab-btn is-active">💳 سلفة / خصم</button>
                        <button type="button" id="v86TabBtn_leave" onclick="switchFinDrawerTabV86('leave')" class="v86-fin-tab-btn">🌴 الإجازات (15ي)</button>
                        <button type="button" id="v86TabBtn_loan" onclick="switchFinDrawerTabV86('loan')" class="v86-fin-tab-btn">📅 تقسيط السلف</button>
                    </div>
                    <div id="v86FinTabPane_leave" class="hidden space-y-3 text-xs"></div>
                    <div id="v86FinTabPane_loan" class="hidden space-y-3 text-xs"></div>
                `);
            }
        }
    }

    window.switchFinDrawerTabV86 = function(tabName) {
        ensureUnifiedFinanceDrawerTabsV86();
        v86ActiveFinDrawerTab = tabName || "finance";
        const modal = document.getElementById("deptActiveFinanceModal");
        const card = modal?.querySelector(".lux-card");
        if (!card) return;

        ["finance", "leave", "loan"].forEach(k => {
            document.getElementById("v86TabBtn_" + k)?.classList.toggle("is-active", k === v86ActiveFinDrawerTab);
        });

        const keepAlways = new Set(["daf_empId", "v86FinDrawerTabsBar", "v86FinTabPane_leave", "v86FinTabPane_loan"]);
        Array.from(card.children).forEach((ch, idx) => {
            if (idx === 0) return;
            if (keepAlways.has(ch.id)) return;
            ch.classList.toggle("v86-tab-hidden", v86ActiveFinDrawerTab !== "finance");
        });

        const leavePane = document.getElementById("v86FinTabPane_leave");
        const loanPane = document.getElementById("v86FinTabPane_loan");
        if (leavePane) leavePane.classList.toggle("hidden", v86ActiveFinDrawerTab !== "leave");
        if (loanPane) loanPane.classList.toggle("hidden", v86ActiveFinDrawerTab !== "loan");

        const empId = document.getElementById("daf_empId")?.value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;

        if (v86ActiveFinDrawerTab === "leave") renderEmbeddedLeavePaneV86(emp);
        else if (v86ActiveFinDrawerTab === "loan") renderEmbeddedLoanPaneV86(emp);
        else if (typeof refreshV85FinanceModalDisplay === "function") refreshV85FinanceModalDisplay(emp);
    };

    function renderEmbeddedLeavePaneV86(emp) {
        const host = document.getElementById("v86FinTabPane_leave");
        if (!host || !emp) return;
        const p = calculateEmployeePayroll(emp);
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const logs = Array.isArray(emp.leaveLogs) ? emp.leaveLogs : [];

        host.innerHTML = `
            <div class="grid grid-cols-3 gap-2 text-center p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div><span class="block text-[10.5px] opacity-75 font-bold">المستهلك سنوياً</span><b class="num-mono text-sm font-black text-sky-700">${p.usedLeaveDays} يوم</b></div>
                <div><span class="block text-[10.5px] opacity-75 font-bold">المتبقي المأجور</span><b class="num-mono text-sm font-black text-emerald-700">${p.remainingLeaveDays} يوم</b></div>
                <div><span class="block text-[10.5px] opacity-75 font-bold">الزائد (يُحسم)</span><b class="num-mono text-sm font-black text-rose-600">${p.excessLeaveDays} يوم</b></div>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block font-extrabold mb-1">نمط الإجازة:</label>
                    <select id="v86_lvMode" class="w-full lux-input font-bold">
                        <option value="يومي">📅 يومي (بالأيام)</option>
                        <option value="ساعي">⏱️ ساعي (كل 8 س = يوم)</option>
                    </select>
                </div>
                <div>
                    <label class="block font-extrabold mb-1">المدة (أيام / ساعات):</label>
                    <input type="number" id="v86_lvAmount" step="0.5" min="0.5" placeholder="مثال: 1" class="w-full lux-input num-mono text-center font-black">
                </div>
            </div>
            <div>
                <label class="block font-bold mb-1">📝 سبب الإجازة (اختياري):</label>
                <input type="text" id="v86_lvReason" placeholder="مثال: إجازة مبررة / ظرف عائلي..." class="w-full lux-input">
            </div>
            <div class="flex items-center justify-between gap-2 pt-1">
                <button type="button" onclick="resetEmbeddedLeaveV86('${emp.id}')" class="btn-lux btn-crimson-lux !py-1.5 !px-3 !text-[11px]">🧹 تصفير الإجازات</button>
                <button type="button" onclick="saveEmbeddedLeaveV86('${emp.id}')" class="btn-basma-leave !py-1.5 !px-5">💾 تسجيل الإجازة</button>
            </div>
            <div class="pt-2 border-t space-y-1.5" style="border-color: var(--border-col);">
                <div class="font-black text-purple-700">📋 سجل إجازات الموظف (${logs.length}):</div>
                ${!logs.length
                    ? `<div class="p-3 text-center opacity-70 rounded-lg border" style="background: var(--card-elevated); border-color: var(--border-col);">لا توجد إجازات مسجّلة بعد.</div>`
                    : `<div class="max-h-48 overflow-y-auto space-y-1.5">${logs.map((lg, idx) => `
                        <div class="p-2 rounded-xl border flex items-center justify-between gap-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <div>
                                <div class="font-black text-xs">🌴 ${esc(lg.mode || 'يومي')}: ${esc(lg.amount)} (${esc(lg.equivDays)} يوم)</div>
                                <div class="text-[10px] opacity-75">${esc(lg.reason || '—')} | <span class="num-mono">${esc(lg.time || '')}</span></div>
                            </div>
                            <button type="button" onclick="deleteEmbeddedLeaveLogV86('${emp.id}', ${idx})" class="px-2 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black">🗑️ حذف</button>
                        </div>
                    `).join("")}</div>`
                }
            </div>
        `;
    }

    window.saveEmbeddedLeaveV86 = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const mode = document.getElementById("v86_lvMode")?.value || "يومي";
        const num = Number(document.getElementById("v86_lvAmount")?.value) || 0;
        const reason = (document.getElementById("v86_lvReason")?.value || "").trim() || `إجازة ${mode}`;
        if (num <= 0) { alert("يرجى إدخال مدة الإجازة أولاً!"); return; }
        const equivDays = mode === "ساعي" ? Number((num / 8).toFixed(2)) : num;
        emp.justifiedLeaveDays = Number(((Number(emp.justifiedLeaveDays) || 0) + equivDays).toFixed(2));
        if (!Array.isArray(emp.leaveLogs)) emp.leaveLogs = [];
        emp.leaveLogs.unshift({ time: new Date().toLocaleString("ar-SY"), mode, amount: num, equivDays, reason, by: sessionRole === "dept_head" ? `قسم ${sessionDept}` : "HR" });
        window.markEmpFinanceLocalPriorityV85(emp);
        recordDeptHeadAlert(`إجازة (${mode}): ${num}`, emp);
        await persistData();
        renderEmbeddedLeavePaneV86(emp);
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast(`🌴 تم تسجيل الإجازة للموظف (${emp.name})`);
    };

    window.deleteEmbeddedLeaveLogV86 = async function(empId, idx) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !Array.isArray(emp.leaveLogs) || !emp.leaveLogs[idx]) return;
        if (!confirm("هل تريد حذف سجل الإجازة هذا؟")) return;
        const removed = emp.leaveLogs.splice(idx, 1)[0];
        const eq = Number(removed?.equivDays) || 0;
        emp.justifiedLeaveDays = Math.max(0, Number(((Number(emp.justifiedLeaveDays) || 0) - eq).toFixed(2)));
        if (emp.leaveLogs.length === 0) emp.justifiedLeaveDays = 0;
        window.markEmpFinanceLocalPriorityV85(emp);
        await persistData();
        renderEmbeddedLeavePaneV86(emp);
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast("🗑️ تم حذف الإجازة وتحديث رصيد الموظف");
    };

    window.resetEmbeddedLeaveV86 = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !confirm(`هل تريد تصفير إجازات (${emp.name}) بالكامل؟`)) return;
        emp.justifiedLeaveDays = 0;
        emp.leaveLogs = [];
        window.markEmpFinanceLocalPriorityV85(emp);
        await persistData();
        renderEmbeddedLeavePaneV86(emp);
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast(`🧹 تم تصفير إجازات (${emp.name})`);
    };

    function renderEmbeddedLoanPaneV86(emp) {
        const host = document.getElementById("v86FinTabPane_loan");
        if (!host || !emp) return;
        const info = typeof getEmpActiveLoanSummary === "function" ? getEmpActiveLoanSummary(emp) : { monthlyInstallment: 0, totalRemaining: 0, activeCount: 0 };
        const c = emp.currency || "ل.س قديم";
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const plans = Array.isArray(emp.loanPlans) ? emp.loanPlans : [];

        host.innerHTML = `
            <div class="grid grid-cols-2 gap-2 text-center p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div><span class="block text-[10.5px] opacity-75 font-bold">القسط الشهري الحالي</span><b class="num-mono text-sm font-black text-rose-600">-${info.monthlyInstallment.toLocaleString()} ${esc(c)}</b></div>
                <div><span class="block text-[10.5px] opacity-75 font-bold">إجمالي المتبقي للتقسيط</span><b class="num-mono text-sm font-black text-amber-700">${info.totalRemaining.toLocaleString()} ${esc(c)}</b></div>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block font-extrabold mb-1">إجمالي السلفة الكبيرة:</label>
                    <input type="number" id="v86_lnAmt" min="1" step="1000" placeholder="مثال: 1000000" class="w-full lux-input num-mono text-center font-black">
                </div>
                <div>
                    <label class="block font-extrabold mb-1">عدد أشهر التقسيط:</label>
                    <input type="number" id="v86_lnMonths" min="2" max="36" value="4" class="w-full lux-input num-mono text-center font-black">
                </div>
            </div>
            <div>
                <label class="block font-bold mb-1">📝 ملاحظة خطة التقسيط (اختياري):</label>
                <input type="text" id="v86_lnNote" placeholder="مثال: سلفة سكن / علاج..." class="w-full lux-input">
            </div>
            <div class="flex justify-end">
                <button type="button" onclick="saveEmbeddedLoanPlanV86('${emp.id}')" class="btn-basma-advance !py-1.5 !px-5">💾 اعتماد خطة التقسيط</button>
            </div>
            <div class="pt-2 border-t space-y-1.5" style="border-color: var(--border-col);">
                <div class="font-black text-amber-800">📋 خطط التقسيط الحالية (${plans.length}):</div>
                ${!plans.length
                    ? `<div class="p-3 text-center opacity-70 rounded-lg border" style="background: var(--card-elevated); border-color: var(--border-col);">لا توجد خطط تقسيط نشطة لهذا الموظف.</div>`
                    : `<div class="max-h-48 overflow-y-auto space-y-1.5">${plans.map(ln => `
                        <div class="p-2 rounded-xl border flex items-center justify-between gap-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                            <div>
                                <div class="font-black text-xs">📅 قسط: ${(Number(ln.monthlyInstallment)||0).toLocaleString()} ${esc(c)}/شهر</div>
                                <div class="text-[10px] opacity-75">الأصل: ${(Number(ln.totalAmount)||0).toLocaleString()} | المتبقي: <b>${(Number(ln.remainingAmount)||0).toLocaleString()}</b>${ln.note ? ' | ' + esc(ln.note) : ''}</div>
                            </div>
                            <button type="button" onclick="deleteEmbeddedLoanPlanV86('${emp.id}', '${esc(ln.id)}')" class="px-2 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black">🗑️ حذف</button>
                        </div>
                    `).join("")}</div>`
                }
            </div>
        `;
    }

    window.saveEmbeddedLoanPlanV86 = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const amt = Number(document.getElementById("v86_lnAmt")?.value) || 0;
        const months = Math.max(2, parseInt(document.getElementById("v86_lnMonths")?.value || "4", 10));
        const note = (document.getElementById("v86_lnNote")?.value || "").trim();
        if (amt <= 0) { alert("يرجى إدخال مبلغ السلفة المقسّطة أولاً!"); return; }
        const monthlyInstallment = Math.round(amt / months);
        if (!Array.isArray(emp.loanPlans)) emp.loanPlans = [];
        emp.loanPlans.push({
            id: "ln_" + Date.now(),
            createdAt: new Date().toISOString().slice(0, 10),
            totalAmount: amt,
            remainingAmount: amt,
            months,
            monthlyInstallment,
            note
        });
        window.markEmpFinanceLocalPriorityV85(emp);
        if (typeof recordAuditLog === "function") recordAuditLog("سلف ومالية", "إضافة سلفة مقسّطة", emp.name, emp.id, `المبلغ: ${amt.toLocaleString()} على ${months} أشهر`);
        await persistData();
        renderEmbeddedLoanPaneV86(emp);
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast(`📅 تم اعتماد تقسيط سلفة (${amt.toLocaleString()}) للموظف (${emp.name})`);
    };

    window.deleteEmbeddedLoanPlanV86 = async function(empId, loanId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !confirm("هل تريد حذف خطة التقسيط هذه وإزالة قسطها من المسير؟")) return;
        emp.loanPlans = (emp.loanPlans || []).filter(l => String(l.id) !== String(loanId));
        window.markEmpFinanceLocalPriorityV85(emp);
        await persistData();
        renderEmbeddedLoanPaneV86(emp);
        if (typeof renderPayrollView === "function") renderPayrollView();
        showToast("🗑️ تم حذف خطة التقسيط وتحديث جدول المسير فوراً");
    };

    const _v86OrigOpenFinModal = window.openQuickFinanceModal;
    window.openQuickFinanceModal = function(empId, initialTab = "finance") {
        _v86OrigOpenFinModal(empId);
        ensureUnifiedFinanceDrawerTabsV86();
        window.switchFinDrawerTabV86(initialTab || "finance");
    };

    function upgradePayrollRowFinanceButtonV86() {
        const tb = document.getElementById("payrollTableBody");
        if (!tb) return;
        tb.querySelectorAll('button[onclick*="openQuickFinanceModal"]').forEach(btn => {
            btn.innerHTML = `<span>💰 سلفة / إجازة ▾</span>`;
            btn.title = "إدارة السلف والخصومات والإجازات وتقسيط السلف من نافذة واحدة";
        });
    }

    // -------------------- (5) إعادة بناء صفحة «التحليل الإحصائي والمالي» (#view-stats) بشكل تنفيذي احترافي شامل --------------------
    window.v86StatsFilterDept = window.v86StatsFilterDept || "الكل";

    function computeExecutiveAnalyticsV86() {
        const comp = curComp() || { name: "المنشأة", departments: {}, employees: [] };
        const allEmps = Array.isArray(comp.employees) ? comp.employees : [];
        const fDept = window.v86StatsFilterDept || "الكل";
        const emps = fDept === "الكل" ? allEmps : allEmps.filter(e => e.mainDept === fDept);
        const now = new Date();
        const msDay = 86400000;

        let active = 0, stopped = 0, returned = 0;
        let adults = 0, minors15_17 = 0, under15 = 0, noDob = 0;
        let male = 0, female = 0, married = 0, single = 0;
        let hasIdCnt = 0, completeAllCnt = 0, insuredCnt = 0, bioRegCnt = 0;
        let hired30 = 0, hired90 = 0, left90 = 0;
        let totalTenureMonths = 0, tenureCount = 0;
        const tenureBuckets = { prob: 0, yr1: 0, yr3: 0, plus3: 0 };
        const ageBuckets = { u15: 0, m15_17: 0, a18_25: 0, a26_35: 0, a36_45: 0, a46p: 0, unknown: 0 };

        const finByCurr = {};
        const addFin = (c, field, val) => {
            const cur = (c === "ل.س" || !c) ? "ل.س قديم" : c;
            if (!finByCurr[cur]) finByCurr[cur] = { count: 0, base: 0, ot: 0, bon: 0, ded: 0, net: 0, ss: 0 };
            finByCurr[cur][field] += (Number(val) || 0);
        };

        const deptKeys = Array.from(new Set([...Object.keys(comp.departments || {}), ...emps.map(e => e.mainDept).filter(Boolean)]));
        const deptStats = {};
        deptKeys.forEach(d => {
            deptStats[d] = {
                dept: d, total: 0, active: 0, stopped: 0, returned: 0,
                adults: 0, minors15_17: 0, under15: 0, hasId: 0, complete: 0,
                insured: 0, base: 0, net: 0, ss: 0, adv: 0
            };
        });

        emps.forEach(e => {
            const st = getStatus(e.endDate);
            const isAct = (st === "على رأس عمله");
            const age = calcAge(e.dob);
            const ev = window.evaluateEmpDocsAndDataV86(e);
            const p = calculateEmployeePayroll(e);
            const cur = (e.currency === "ل.س" || !e.currency) ? "ل.س قديم" : e.currency;
            const ssFee = e.socialSecurityRegistered ? (typeof calcEmpSocialSecurityMonthlyV73 === "function" ? calcEmpSocialSecurityMonthlyV73(e) : Math.round((Number(e.salary) || 0) * 0.241)) : 0;

            const dObj = deptStats[e.mainDept] || (deptStats[e.mainDept || "غير مصنف"] = { dept: e.mainDept || "غير مصنف", total: 0, active: 0, stopped: 0, returned: 0, adults: 0, minors15_17: 0, under15: 0, hasId: 0, complete: 0, insured: 0, base: 0, net: 0, ss: 0, adv: 0 });
            dObj.total++;

            if (isAct) { active++; dObj.active++; } else { stopped++; dObj.stopped++; }
            if (String(e.returnDate || "").trim()) { returned++; dObj.returned++; }
            if (ev.hasIdPhoto) { hasIdCnt++; dObj.hasId++; }
            if (ev.isCompleteAll) { completeAllCnt++; dObj.complete++; }
            if (e.socialSecurityRegistered) { insuredCnt++; dObj.insured++; }
            if (e.biometricRegistered !== false) bioRegCnt++;

            if (String(e.gender || "").includes("أنث")) female++; else male++;
            if (String(e.maritalStatus || "").includes("متزوج")) married++; else single++;

            if (age === "" || isNaN(age)) {
                noDob++; ageBuckets.unknown++;
            } else if (age < 15) {
                under15++; ageBuckets.u15++; dObj.under15++;
            } else if (age < 18) {
                minors15_17++; ageBuckets.m15_17++; dObj.minors15_17++;
            } else {
                adults++; dObj.adults++;
                if (age <= 25) ageBuckets.a18_25++;
                else if (age <= 35) ageBuckets.a26_35++;
                else if (age <= 45) ageBuckets.a36_45++;
                else ageBuckets.a46p++;
            }

            if (e.hireDate) {
                const hd = new Date(e.hireDate);
                if (!isNaN(hd)) {
                    const daysSinceHire = (now - hd) / msDay;
                    if (daysSinceHire >= 0 && daysSinceHire <= 30) hired30++;
                    if (daysSinceHire >= 0 && daysSinceHire <= 90) hired90++;
                    const refEnd = (!isAct && e.endDate && !isNaN(new Date(e.endDate))) ? new Date(e.endDate) : now;
                    const months = Math.max(0, (refEnd.getFullYear() - hd.getFullYear()) * 12 + (refEnd.getMonth() - hd.getMonth()));
                    totalTenureMonths += months;
                    tenureCount++;
                    if (isAct) {
                        if (months < 3) tenureBuckets.prob++;
                        else if (months < 12) tenureBuckets.yr1++;
                        else if (months < 36) tenureBuckets.yr3++;
                        else tenureBuckets.plus3++;
                    }
                }
            }
            if (!isAct && e.endDate) {
                const ed = new Date(e.endDate);
                if (!isNaN(ed) && ((now - ed) / msDay) >= 0 && ((now - ed) / msDay) <= 90) left90++;
            }

            if (isAct) {
                addFin(cur, "count", 1);
                addFin(cur, "base", p.base);
                addFin(cur, "ot", p.overtimePay);
                addFin(cur, "bon", p.bonus);
                addFin(cur, "ded", p.manualDed + p.shortageDed);
                addFin(cur, "net", p.netSalary);
                addFin(cur, "ss", ssFee);
                dObj.base += p.base;
                dObj.net += p.netSalary;
                dObj.ss += ssFee;
                dObj.adv += p.manualDed;
            }
        });

        const total = emps.length;
        const retentionPct = total ? Math.round((active / total) * 100) : 0;
        const turnoverPct = total ? Math.round((stopped / total) * 100) : 0;
        const totalMinors = minors15_17 + under15;
        const adultsPct = total ? Math.round((adults / total) * 100) : 0;
        const minorsPct = total ? Math.round((totalMinors / total) * 100) : 0;
        const idReadyPct = total ? Math.round((hasIdCnt / total) * 100) : 0;
        const completePct = total ? Math.round((completeAllCnt / total) * 100) : 0;
        const avgTenureMonths = tenureCount ? Math.round(totalTenureMonths / tenureCount) : 0;
        const deptRows = Object.values(deptStats).filter(d => fDept === "الكل" || d.dept === fDept).sort((a, b) => b.total - a.total);

        return {
            compName: comp.name, fDept, allDepts: Object.keys(comp.departments || {}),
            total, active, stopped, returned, retentionPct, turnoverPct,
            adults, minors15_17, under15, totalMinors, noDob, adultsPct, minorsPct,
            male, female, married, single, hasIdCnt, completeAllCnt, idReadyPct, completePct,
            insuredCnt, bioRegCnt, hired30, hired90, left90, avgTenureMonths,
            tenureBuckets, ageBuckets, finByCurr, deptRows
        };
    }

    window.renderStats = function() {
        const view = document.getElementById("view-stats");
        if (!view || sessionRole !== "hr") return;
        const s = computeExecutiveAnalyticsV86();
        const esc = window.escapeHtmlV75 || (x => String(x ?? ""));
        const pCfg = appData.platformConfig || {};
        const fmtCurrMap = (field) => {
            const parts = Object.entries(s.finByCurr).filter(([, v]) => (v[field] || 0) > 0).map(([c, v]) => `${Math.round(v[field]).toLocaleString()} ${c}`);
            return parts.length ? parts.join(" + ") : "0";
        };
        const avgSalText = (() => {
            const parts = Object.entries(s.finByCurr).filter(([, v]) => v.count > 0).map(([c, v]) => `${Math.round(v.net / v.count).toLocaleString()} ${c}`);
            return parts.length ? parts.join(" | ") : "0";
        })();

        const r = 42, circ = 2 * Math.PI * r;
        const actDash = (s.retentionPct / 100) * circ;
        const stopDash = circ - actDash;

        const ageItems = [
            { lbl: "🚨 تحت 15 سنة (إنذار قانوني)", cnt: s.under15, clr: "#10b981" },
            { lbl: "⚠️ قاصرون (15 – 17 سنة)", cnt: s.minors15_17, clr: "#f59e0b" },
            { lbl: "🧑 بالغون شباب (18 – 25)", cnt: s.ageBuckets.a18_25, clr: "#0284c7" },
            { lbl: "👔 بالغون (26 – 35)", cnt: s.ageBuckets.a26_35, clr: "#2563eb" },
            { lbl: "🏅 خبرة متوسطة (36 – 45)", cnt: s.ageBuckets.a36_45, clr: "#7c3aed" },
            { lbl: "🎖️ خبرة عليا (+46 سنة)", cnt: s.ageBuckets.a46p, clr: "#0f766e" },
            { lbl: "❓ بدون تاريخ ميلاد", cnt: s.ageBuckets.unknown, clr: "#64748b" }
        ];
        const maxAge = Math.max(1, ...ageItems.map(x => x.cnt));

        const tenureItems = [
            { lbl: "فترة التجربة (أقل من 3 أشهر)", cnt: s.tenureBuckets.prob, clr: "#f59e0b" },
            { lbl: "من 3 إلى 12 شهراً", cnt: s.tenureBuckets.yr1, clr: "#0ea5e9" },
            { lbl: "من سنة إلى 3 سنوات", cnt: s.tenureBuckets.yr3, clr: "#2563eb" },
            { lbl: "أكثر من 3 سنوات (كادر أساسي)", cnt: s.tenureBuckets.plus3, clr: "#059669" }
        ];
        const maxTen = Math.max(1, ...tenureItems.map(x => x.cnt));

        const topTurnoverDepts = [...s.deptRows].filter(d => d.total > 0).sort((a, b) => (b.stopped / b.total) - (a.stopped / a.total)).slice(0, 4);

        view.innerHTML = `
            <div id="v86StatsDashboardRoot" class="space-y-4">
                <div class="lux-card p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 class="font-title font-black text-base text-sky-700">📊 مركز التحليل الإحصائي والمالي التنفيذي — ${esc(s.compName)}</h3>
                        <p class="text-xs font-bold opacity-75 mt-0.5">تحليل شامل لدورة الموظفين والاستقرار الوظيفي، الفئات العمرية (البالغون والقاصرون)، اكتمال الوثائق، والكتلة المالية</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2 no-print">
                        <div class="v86-dd-item">
                            <label>🏢 نطاق التحليل:</label>
                            <select onchange="window.v86StatsFilterDept=this.value; renderStats();">
                                <option value="الكل" ${s.fDept === 'الكل' ? 'selected' : ''}>جميع الأقسام (${(curComp().employees||[]).length})</option>
                                ${s.allDepts.map(d => `<option value="${esc(d)}" ${s.fDept === d ? 'selected' : ''}>قسم ${esc(d)}</option>`).join("")}
                            </select>
                        </div>
                        <button type="button" id="v86BtnRep_stats" onclick="openSectionReportsMenuV86('stats', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs">
                            <span>📑 تقارير التحليل ▾</span>
                        </button>
                    </div>
                </div>

                <div class="v86-stats-kpi-grid">
                    <div class="v86-kpi-box" style="--kpi-clr:#0284c7;">
                        <span class="text-[11px] font-bold opacity-75">👥 إجمالي القوى العاملة</span>
                        <b class="text-2xl num-mono font-black text-sky-700">${s.total}</b>
                        <span class="text-[10.5px] font-bold">نشط: <b class="text-emerald-700">${s.active}</b> | متوقف: <b class="text-rose-600">${s.stopped}</b></span>
                    </div>
                    <div class="v86-kpi-box" style="--kpi-clr:#059669;">
                        <span class="text-[11px] font-bold opacity-75">🔄 دورة الموظفين (الاستقرار)</span>
                        <b class="text-2xl num-mono font-black text-emerald-700">${s.retentionPct}%</b>
                        <span class="text-[10.5px] font-bold">معدل الدوران: <b class="text-rose-600">${s.turnoverPct}%</b> | عائدون: <b class="text-sky-700">${s.returned}</b></span>
                    </div>
                    <div class="v86-kpi-box" style="--kpi-clr:#f59e0b;">
                        <span class="text-[11px] font-bold opacity-75">🎂 البالغون مقابل القاصرين</span>
                        <b class="text-xl num-mono font-black text-sky-800">${s.adults} بالغ <span class="text-xs">(${s.adultsPct}%)</span></b>
                        <span class="text-[10.5px] font-bold">قاصرون &lt;18: <b class="text-amber-700">${s.totalMinors} (${s.minorsPct}%)</b> | &lt;15: <b class="text-emerald-700">${s.under15}</b></span>
                    </div>
                    <div class="v86-kpi-box" style="--kpi-clr:#2563eb;">
                        <span class="text-[11px] font-bold opacity-75">💰 صافي الكتلة المالية النشطة</span>
                        <b class="text-sm num-mono font-black text-blue-700 basma-fin-sensitive">${fmtCurrMap("net")}</b>
                        <span class="text-[10.5px] font-bold opacity-80 basma-fin-sensitive">متوسط الراتب: ${avgSalText}</span>
                    </div>
                    <div class="v86-kpi-box" style="--kpi-clr:#7c3aed;">
                        <span class="text-[11px] font-bold opacity-75">🛡️ التأمينات (24.1%) والسلف</span>
                        <b class="text-sm num-mono font-black text-purple-700 basma-fin-sensitive">${fmtCurrMap("ss")}</b>
                        <span class="text-[10.5px] font-bold basma-fin-sensitive">مؤمّنون: <b>${s.insuredCnt}</b> | سلف: <b class="text-rose-600">${fmtCurrMap("ded")}</b></span>
                    </div>
                    <div class="v86-kpi-box" style="--kpi-clr:#0d9488;">
                        <span class="text-[11px] font-bold opacity-75">🪪 جاهزية الهويات والملفات</span>
                        <b class="text-2xl num-mono font-black text-teal-700">${s.idReadyPct}%</b>
                        <span class="text-[10.5px] font-bold">صورة هوية: <b>${s.hasIdCnt}/${s.total}</b> | مكتمل 100%: <b>${s.completeAllCnt}</b></span>
                    </div>
                </div>

                <div class="v86-analytics-2col">
                    <div class="lux-card p-5 space-y-4">
                        <div class="flex items-center justify-between border-b pb-2.5" style="border-color:var(--border-col);">
                            <h4 class="font-title font-black text-sm text-sky-700">🔄 تحليل دورة الموظفين ومعدل الدوران (Turnover)</h4>
                            <span class="v64-pillar-dot ${s.turnoverPct <= 15 ? 'v64-dot-ok' : (s.turnoverPct <= 30 ? 'v64-dot-warn' : 'v64-dot-danger')}">دوران: ${s.turnoverPct}%</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-5">
                            <div class="relative w-28 h-28 shrink-0 mx-auto sm:mx-0">
                                <svg viewBox="0 0 110 110" class="w-full h-full -rotate-90">
                                    <circle cx="55" cy="55" r="${r}" fill="none" stroke="rgba(225,29,72,0.22)" stroke-width="13"/>
                                    <circle cx="55" cy="55" r="${r}" fill="none" stroke="#e11d48" stroke-width="13" stroke-dasharray="${stopDash} ${circ}" stroke-dashoffset="${-actDash}"/>
                                    <circle cx="55" cy="55" r="${r}" fill="none" stroke="#059669" stroke-width="13" stroke-dasharray="${actDash} ${circ}" stroke-linecap="round"/>
                                </svg>
                                <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                                    <b class="num-mono text-base font-black text-emerald-700">${s.retentionPct}%</b>
                                    <span class="text-[9.5px] font-bold opacity-75">استقرار</span>
                                </div>
                            </div>
                            <div class="flex-1 grid grid-cols-2 gap-2 text-xs">
                                <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <span class="block text-[10.5px] opacity-75 font-bold">🟢 على رأس عملهم</span>
                                    <b class="num-mono text-base font-black text-emerald-700">${s.active} موظف</b>
                                </div>
                                <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <span class="block text-[10.5px] opacity-75 font-bold">🔴 متوقفون (تركوا العمل)</span>
                                    <b class="num-mono text-base font-black text-rose-600">${s.stopped} موظف</b>
                                </div>
                                <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <span class="block text-[10.5px] opacity-75 font-bold">🆕 تعيينات آخر 30 / 90 يوم</span>
                                    <b class="num-mono text-sm font-black text-sky-700">${s.hired30} <span class="opacity-60">/</span> ${s.hired90}</b>
                                </div>
                                <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <span class="block text-[10.5px] opacity-75 font-bold">⏳ متوسط مدة الخدمة</span>
                                    <b class="num-mono text-sm font-black text-indigo-700">${Math.floor(s.avgTenureMonths/12)} س و ${s.avgTenureMonths%12} ش</b>
                                </div>
                            </div>
                        </div>
                        <div class="space-y-2 pt-2 border-t" style="border-color:var(--border-col);">
                            <div class="text-xs font-black">📈 توزيع أقدمية الكادر النشط:</div>
                            ${tenureItems.map(it => {
                                const w = Math.round((it.cnt / maxTen) * 100);
                                return `
                                <div class="space-y-0.5 text-[11px]">
                                    <div class="flex justify-between font-bold"><span>${it.lbl}</span><b class="num-mono">${it.cnt} موظف</b></div>
                                    <div class="v86-bar-track"><div class="v86-bar-fill" style="width:${w}%;background:${it.clr};"></div></div>
                                </div>`;
                            }).join("")}
                        </div>
                    </div>

                    <div class="lux-card p-5 space-y-4">
                        <div class="flex items-center justify-between border-b pb-2.5" style="border-color:var(--border-col);">
                            <h4 class="font-title font-black text-sm text-sky-700">🎂 التوزيع العمري (البالغون والقاصرون) والتركيبة الديموغرافية</h4>
                            <span class="v64-pillar-dot ${s.under15 > 0 ? 'v64-dot-danger' : (s.minors15_17 > 0 ? 'v64-dot-warn' : 'v64-dot-ok')}">قاصرون: ${s.totalMinors}</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2 text-center text-xs">
                            <div class="p-2.5 rounded-xl border border-sky-400/50 bg-sky-50/70">
                                <span class="block text-[10.5px] font-bold text-sky-900">👔 بالغون (≥18)</span>
                                <b class="num-mono text-base font-black text-sky-800">${s.adults} (${s.adultsPct}%)</b>
                            </div>
                            <div class="p-2.5 rounded-xl border border-amber-400/60 bg-amber-50/70">
                                <span class="block text-[10.5px] font-bold text-amber-900">⚠️ قاصرون (15-17)</span>
                                <b class="num-mono text-base font-black text-amber-800">${s.minors15_17}</b>
                            </div>
                            <div class="p-2.5 rounded-xl border border-emerald-400/60 bg-emerald-50/70">
                                <span class="block text-[10.5px] font-bold text-emerald-900">🚨 تحت 15 سنة</span>
                                <b class="num-mono text-base font-black text-emerald-800">${s.under15}</b>
                            </div>
                        </div>
                        <div class="space-y-1.5">
                            ${ageItems.map(it => {
                                const w = Math.round((it.cnt / maxAge) * 100);
                                const pct = s.total ? Math.round((it.cnt / s.total) * 100) : 0;
                                return `
                                <div class="space-y-0.5 text-[11px]">
                                    <div class="flex justify-between font-bold"><span>${it.lbl}</span><b class="num-mono">${it.cnt} (${pct}%)</b></div>
                                    <div class="v86-bar-track"><div class="v86-bar-fill" style="width:${w}%;background:${it.clr};"></div></div>
                                </div>`;
                            }).join("")}
                        </div>
                        <div class="grid grid-cols-2 gap-2 pt-2 border-t text-[11.5px] font-bold" style="border-color:var(--border-col);">
                            <div class="p-2 rounded-lg border" style="background:var(--card-elevated);border-color:var(--border-col);">♂️ ذكور: <b class="num-mono">${s.male}</b> | ♀️ إناث: <b class="num-mono">${s.female}</b></div>
                            <div class="p-2 rounded-lg border" style="background:var(--card-elevated);border-color:var(--border-col);">💍 متزوج: <b class="num-mono">${s.married}</b> | عازب: <b class="num-mono">${s.single}</b></div>
                        </div>
                    </div>
                </div>

                <div class="v86-analytics-2col">
                    <div class="lux-card p-5 space-y-3">
                        <h4 class="font-title font-black text-sm text-sky-700 border-b pb-2" style="border-color:var(--border-col);">💵 تفصيل الكتلة المالية الشهرية (للنشطين حسب العملة)</h4>
                        ${!Object.keys(s.finByCurr).length
                            ? `<p class="text-xs opacity-70 py-4 text-center">لا توجد بيانات رواتب نشطة حالياً.</p>`
                            : Object.entries(s.finByCurr).map(([cur, v]) => `
                                <div class="p-3 rounded-xl border space-y-1.5 text-xs basma-fin-sensitive" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div class="flex justify-between items-center font-black">
                                        <span class="text-sky-800">العملة: ${esc(cur)} (${v.count} موظف)</span>
                                        <span class="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white num-mono">الصافي: ${Math.round(v.net).toLocaleString()}</span>
                                    </div>
                                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px] font-bold pt-1">
                                        <div>الأساسي: <b class="num-mono">${Math.round(v.base).toLocaleString()}</b></div>
                                        <div class="text-emerald-700">الإضافي والمكافآت: <b class="num-mono">+${Math.round(v.ot + v.bon).toLocaleString()}</b></div>
                                        <div class="text-rose-600">السلف والحسم: <b class="num-mono">-${Math.round(v.ded).toLocaleString()}</b></div>
                                        <div class="text-indigo-700">التأمينات 24.1%: <b class="num-mono">${Math.round(v.ss).toLocaleString()}</b></div>
                                    </div>
                                </div>
                            `).join("")
                        }
                        <div class="pt-2 border-t text-xs space-y-1.5" style="border-color:var(--border-col);">
                            <div class="font-black text-rose-700">🔥 أعلى الأقسام في معدل دوران العمالة (ترك العمل):</div>
                            <div class="flex flex-wrap gap-1.5">
                                ${topTurnoverDepts.map(d => {
                                    const rate = Math.round((d.stopped / d.total) * 100);
                                    return `<span class="px-2.5 py-1 rounded-full border text-[11px] font-extrabold" style="background:var(--card-elevated);border-color:var(--border-col);">${esc(d.dept)}: <b class="${rate >= 25 ? 'text-rose-600' : 'text-emerald-700'} num-mono">${rate}%</b> (${d.stopped}/${d.total})</span>`;
                                }).join("")}
                            </div>
                        </div>
                    </div>
                    <div id="v86StatsTrendSlot" class="lux-card p-3 flex flex-col justify-center"></div>
                </div>

                <div class="lux-card p-5 space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                        <h4 class="font-title font-black text-sm text-sky-700">🏢 المقارنة التنفيذية الشاملة للأقسام (الاستقرار + الدوران + الأعمار + الهويات + المالية)</h4>
                        <span class="text-[11px] font-bold opacity-75">إعداد: ${esc(pCfg.ownerName || OWNER_NAME)}</span>
                    </div>
                    <div class="v86-stats-table-wrap max-h-[58vh]">
                        <table class="w-full text-xs text-center">
                            <thead>
                                <tr>
                                    <th class="p-2.5">القسم الرئيسي</th>
                                    <th class="p-2.5">الإجمالي</th>
                                    <th class="p-2.5">نشط</th>
                                    <th class="p-2.5">متوقف</th>
                                    <th class="p-2.5">الاستقرار %</th>
                                    <th class="p-2.5">الدوران %</th>
                                    <th class="p-2.5">بالغون ≥18</th>
                                    <th class="p-2.5">قاصرون 15-17</th>
                                    <th class="p-2.5">تحت 15</th>
                                    <th class="p-2.5">صورة هوية %</th>
                                    <th class="p-2.5">ملف مكتمل</th>
                                    <th class="p-2.5">متوسط الراتب</th>
                                    <th class="p-2.5">صافي الرواتب</th>
                                    <th class="p-2.5">التأمينات 24.1%</th>
                                </tr>
                            </thead>
                            <tbody id="statsTableBody">
                                ${s.deptRows.map(d => {
                                    const stab = d.total ? Math.round((d.active / d.total) * 100) : 0;
                                    const turn = d.total ? Math.round((d.stopped / d.total) * 100) : 0;
                                    const idPct = d.total ? Math.round((d.hasId / d.total) * 100) : 0;
                                    const avgS = d.active ? Math.round(d.net / d.active) : 0;
                                    return `
                                        <tr>
                                            <td class="p-2 font-black text-right">${esc(d.dept)}</td>
                                            <td class="p-2 num-mono font-bold">${d.total}</td>
                                            <td class="p-2 num-mono font-bold text-emerald-700">${d.active}</td>
                                            <td class="p-2 num-mono font-bold text-rose-600">${d.stopped}</td>
                                            <td class="p-2 num-mono font-black text-emerald-700">${stab}%</td>
                                            <td class="p-2 num-mono font-black ${turn >= 25 ? 'text-rose-600' : 'text-slate-600'}">${turn}%</td>
                                            <td class="p-2 num-mono font-bold text-sky-700">${d.adults}</td>
                                            <td class="p-2 num-mono font-bold text-amber-700">${d.minors15_17}</td>
                                            <td class="p-2 num-mono font-bold text-emerald-700">${d.under15}</td>
                                            <td class="p-2 num-mono font-bold ${idPct >= 80 ? 'text-emerald-700' : 'text-amber-700'}">${idPct}%</td>
                                            <td class="p-2 num-mono font-bold">${d.complete}/${d.total}</td>
                                            <td class="p-2 num-mono font-bold basma-fin-sensitive">${avgS.toLocaleString()}</td>
                                            <td class="p-2 num-mono font-black text-blue-700 basma-fin-sensitive">${Math.round(d.net).toLocaleString()}</td>
                                            <td class="p-2 num-mono font-bold text-purple-700 basma-fin-sensitive">${Math.round(d.ss).toLocaleString()}</td>
                                        </tr>`;
                                }).join("")}
                            </tbody>
                            <tfoot>
                                <tr style="background:#0f294a;color:#ffffff;font-weight:900;">
                                    <td class="p-2.5 text-right" style="color:#fff !important;">الإجمالي العام (${s.deptRows.length} قسم)</td>
                                    <td class="p-2.5 num-mono" style="color:#fff !important;">${s.total}</td>
                                    <td class="p-2.5 num-mono" style="color:#6ee7b7 !important;">${s.active}</td>
                                    <td class="p-2.5 num-mono" style="color:#fda4af !important;">${s.stopped}</td>
                                    <td class="p-2.5 num-mono" style="color:#6ee7b7 !important;">${s.retentionPct}%</td>
                                    <td class="p-2.5 num-mono" style="color:#fda4af !important;">${s.turnoverPct}%</td>
                                    <td class="p-2.5 num-mono" style="color:#7dd3fc !important;">${s.adults}</td>
                                    <td class="p-2.5 num-mono" style="color:#fde68a !important;">${s.minors15_17}</td>
                                    <td class="p-2.5 num-mono" style="color:#6ee7b7 !important;">${s.under15}</td>
                                    <td class="p-2.5 num-mono" style="color:#7dd3fc !important;">${s.idReadyPct}%</td>
                                    <td class="p-2.5 num-mono" style="color:#fff !important;">${s.completeAllCnt}/${s.total}</td>
                                    <td class="p-2.5 num-mono" style="color:#bae6fd !important;">—</td>
                                    <td class="p-2.5 num-mono" style="color:#fde047 !important;">${fmtCurrMap("net")}</td>
                                    <td class="p-2.5 num-mono" style="color:#ddd6fe !important;">${fmtCurrMap("ss")}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            </div>
        `;

        if (typeof buildPayrollTrendChartHtmlV71 === "function") {
            const slot = document.getElementById("v86StatsTrendSlot");
            if (slot) slot.innerHTML = buildPayrollTrendChartHtmlV71();
        }
    };

    window.printStatsAnalyticsV86 = function() {
        const s = computeExecutiveAnalyticsV86();
        const esc = window.escapeHtmlV75 || (x => String(x ?? ""));
        const pCfg = appData.platformConfig || {};
        const fmtCurrMap = (field) => {
            const parts = Object.entries(s.finByCurr).filter(([, v]) => (v[field] || 0) > 0).map(([c, v]) => `${Math.round(v[field]).toLocaleString()} ${c}`);
            return parts.length ? parts.join(" + ") : "0";
        };
        const bodyHtml = `
            <div class="doc-hdr">
                <div style="flex:1;">
                    <h1>${esc(pCfg.platformName || 'منصة بصمة')} — ${esc(s.compName)}</h1>
                    <div class="sub">التقرير التنفيذي للتحليل الإحصائي والمالي ودورة الموظفين (${new Date().toISOString().slice(0, 10)})</div>
                </div>
                <div class="doc-hdr-dept-hero">
                    <span class="doc-hdr-dept-kicker">نطاق التحليل</span>
                    <span class="doc-hdr-dept-name">${esc(s.fDept === 'الكل' ? 'جميع الأقسام' : s.fDept)}</span>
                </div>
                <div style="flex:1;text-align:left;font-size:9.5px;font-weight:800;">
                    <div>إعداد: ${esc(pCfg.ownerName || OWNER_NAME)} — ${esc(pCfg.ownerPhone || OWNER_PHONE)}</div>
                    <div>إجمالي الكادر: ${s.total} | الاستقرار: ${s.retentionPct}% | الدوران: ${s.turnoverPct}%</div>
                </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px;font-size:10px;text-align:center;">
                <div style="border:1.5px solid #0284c7;border-radius:8px;padding:6px;"><b>القوى العاملة</b><div style="font-size:13px;font-weight:900;">${s.total} (نشط ${s.active} / متوقف ${s.stopped})</div></div>
                <div style="border:1.5px solid #059669;border-radius:8px;padding:6px;"><b>دورة الموظفين</b><div style="font-size:13px;font-weight:900;">استقرار ${s.retentionPct}% | دوران ${s.turnoverPct}%</div></div>
                <div style="border:1.5px solid #d97706;border-radius:8px;padding:6px;"><b>الأعمار</b><div style="font-size:13px;font-weight:900;">بالغون ${s.adults} | قاصرون &lt;18: ${s.totalMinors}</div></div>
                <div style="border:1.5px solid #7c3aed;border-radius:8px;padding:6px;"><b>الوثائق والمالية</b><div style="font-size:12px;font-weight:900;">هويات ${s.idReadyPct}% | صافي: ${fmtCurrMap("net")}</div></div>
            </div>
            <table class="pro-rep">
                <thead>
                    <tr>
                        <th>القسم الرئيسي</th><th>الإجمالي</th><th>نشط</th><th>متوقف</th>
                        <th>الاستقرار %</th><th>الدوران %</th><th>بالغون ≥18</th><th>قاصرون 15-17</th>
                        <th>تحت 15</th><th>صورة هوية %</th><th>ملف مكتمل</th><th>صافي الرواتب</th><th>التأمينات 24.1%</th>
                    </tr>
                </thead>
                <tbody>
                    ${s.deptRows.map(d => `
                        <tr>
                            <td style="text-align:right;font-weight:900;">${esc(d.dept)}</td>
                            <td>${d.total}</td><td style="color:#047857;font-weight:900;">${d.active}</td><td style="color:#be123c;font-weight:900;">${d.stopped}</td>
                            <td>${d.total ? Math.round((d.active/d.total)*100) : 0}%</td>
                            <td>${d.total ? Math.round((d.stopped/d.total)*100) : 0}%</td>
                            <td>${d.adults}</td><td>${d.minors15_17}</td><td>${d.under15}</td>
                            <td>${d.total ? Math.round((d.hasId/d.total)*100) : 0}%</td>
                            <td>${d.complete}/${d.total}</td>
                            <td style="font-weight:900;">${Math.round(d.net).toLocaleString()}</td>
                            <td>${Math.round(d.ss).toLocaleString()}</td>
                        </tr>`).join("")}
                </tbody>
            </table>
        `;
        openCleanPrintDocument(`التحليل_الإحصائي_والمالي_${s.compName.replace(/[\\/:*?"<>|]+/g, "-")}`, "landscape", bodyHtml);
    };

    window.exportStatsAnalyticsExcelV86 = async function() {
        const s = computeExecutiveAnalyticsV86();
        const wb = new ExcelJS.Workbook();
        wb.creator = `${OWNER_NAME} - ${OWNER_ROLE}`;
        const ws = wb.addWorksheet("التحليل_الإحصائي_والمالي", { views: [{ rightToLeft: true, state: "frozen", ySplit: 3 }] });
        ws.columns = [
            { width: 22 }, { width: 11 }, { width: 10 }, { width: 10 },
            { width: 13 }, { width: 12 }, { width: 12 }, { width: 13 },
            { width: 10 }, { width: 13 }, { width: 13 }, { width: 16 }, { width: 16 }
        ];
        const r1 = ws.addRow([`${s.compName} — التحليل الإحصائي والمالي ودورة الموظفين (${new Date().toISOString().slice(0, 10)})`]);
        r1.height = 28; ws.mergeCells("A1:M1");
        r1.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
        r1.getCell(1).font = { name: "Arial", size: 12, bold: true, color: { argb: "FFBAE6FD" } };
        r1.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r2 = ws.addRow([`إجمالي الكادر: ${s.total} | نشط: ${s.active} | متوقف: ${s.stopped} | الاستقرار: ${s.retentionPct}% | الدوران: ${s.turnoverPct}% | بالغون: ${s.adults} | قاصرون: ${s.totalMinors} | هويات: ${s.idReadyPct}%`]);
        r2.height = 22; ws.mergeCells("A2:M2");
        r2.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
        r2.getCell(1).font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
        r2.getCell(1).alignment = { horizontal: "center", vertical: "middle" };

        const r3 = ws.addRow(["القسم الرئيسي", "الإجمالي", "نشط", "متوقف", "الاستقرار %", "الدوران %", "بالغون ≥18", "قاصرون 15-17", "تحت 15", "صورة هوية %", "ملف مكتمل", "صافي الرواتب", "التأمينات 24.1%"]);
        r3.height = 25;
        r3.eachCell(c => {
            c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0284C7" } };
            c.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
            c.alignment = { horizontal: "center", vertical: "middle" };
        });

        s.deptRows.forEach(d => {
            const row = ws.addRow([
                d.dept, d.total, d.active, d.stopped,
                (d.total ? Math.round((d.active/d.total)*100) : 0) + "%",
                (d.total ? Math.round((d.stopped/d.total)*100) : 0) + "%",
                d.adults, d.minors15_17, d.under15,
                (d.total ? Math.round((d.hasId/d.total)*100) : 0) + "%",
                `${d.complete}/${d.total}`,
                Math.round(d.net), Math.round(d.ss)
            ]);
            row.height = 22;
            row.eachCell((c, ci) => {
                c.font = { name: "Arial", size: 10, bold: ci === 1 || ci === 12 };
                c.alignment = { horizontal: ci === 1 ? "right" : "center", vertical: "middle" };
                if (ci === 12 || ci === 13) c.numFmt = "#,##0";
            });
        });

        const buf = await wb.xlsx.writeBuffer();
        triggerBufferDownload(buf, `التحليل_الإحصائي_والمالي_${s.compName.replace(/[\\/:*?"<>|]/g, "-")}.xlsx`);
        showToast("📥 تم تصدير تقرير التحليل الإحصائي والمالي إلى Excel بنجاح");
    };

    // -------------------- (6) دوال مزامنة فلاتر التقرير المفصّل + توجيه التقسيط للدرج الموحّد + ربط الأداء السريع --------------------
    window.syncBuilderIdFilterV86 = function(scope, val, cbName) {
        const selId = scope === "ep" ? "ep_idCompFilter" : "rep_idCompFilter";
        const sel = document.getElementById(selId);
        if (sel) sel.value = val;
        if (cbName && typeof window[cbName] === "function") window[cbName]();
    };

    window.syncBuilderSortV86 = function(scope, val, cbName) {
        const selId = scope === "ep" ? "ep_sortBy" : "rep_sortBy";
        const sel = document.getElementById(selId);
        if (sel) sel.value = val;
        if (cbName && typeof window[cbName] === "function") window[cbName]();
    };

    // توجيه أي ضغط على شارة التقسيط بالمسير مباشرة إلى تبويب «تقسيط السلف» داخل درج السلفة الموحّد
    const _v86OrigLoanModal = window.openLoanInstallmentModal;
    window.openLoanInstallmentModal = function(empId) {
        if (typeof window.openQuickFinanceModal === "function") {
            window.openQuickFinanceModal(empId, "loan");
            return;
        }
        if (typeof _v86OrigLoanModal === "function") return _v86OrigLoanModal.apply(this, arguments);
    };

    // قائمة تقارير موحّدة لقسم «الاستعلام والبطاقة الذكية» (#view-search)
    V86_SECTION_REPORT_MENUS.search = {
        title: "📑 تقارير ووثائق الموظف الحالي",
        items: [
            { label: "🖨️ تصدير الهوية PDF (ملوّن HD)", fn: () => currentSearchedEmpId && typeof exportEmployeeIdToPdf === "function" && exportEmployeeIdToPdf(currentSearchedEmpId, false) },
            { label: "🖨️ تصدير الهوية PDF (أبيض وأسود)", fn: () => currentSearchedEmpId && typeof exportEmployeeIdToPdf === "function" && exportEmployeeIdToPdf(currentSearchedEmpId, true) },
            { label: "📄 بطاقة كشف الراتب (PNG)", fn: () => currentSearchedEmpId && typeof generateLuxuryPayslipCard === "function" && generateLuxuryPayslipCard(currentSearchedEmpId) },
            { label: "📁 توليد إضبارة العمل الرسمية (PDF)", fn: () => currentSearchedEmpId && typeof generateWorkDossierPdf === "function" && generateWorkDossierPdf(currentSearchedEmpId) },
            { label: "🕒 سجل حركات الدوام الشهري", fn: () => currentSearchedEmpId && typeof openEmployeeAttendanceModal === "function" && openEmployeeAttendanceModal(currentSearchedEmpId) }
        ]
    };

    let _v86InFullRender = false;
    function runV86PostRenderPass() {
        cleanOldSortBarPillsV86();
        injectIdAndCompletenessFiltersV86();
        applyQuickFilterToTablesV86();
        unifySectionReportsButtonsV86();
        upgradePayrollRowFinanceButtonV86();
        // زر تقارير موحّد في قسم الاستعلام (#view-search)
        const searchActWrap = document.querySelector('#view-search button[onclick="transferSearchedToEdit()"]')?.parentElement;
        if (searchActWrap && !document.getElementById("v86BtnRep_search")) {
            searchActWrap.insertAdjacentHTML("beforeend", `<button type="button" id="v86BtnRep_search" onclick="openSectionReportsMenuV86('search', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📑 تقارير الموظف ▾</span></button>`);
        }
    }

    const _v86OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        _v86InFullRender = true;
        try {
            const res = _v86OrigRenderAll.apply(this, arguments);
            runV86PostRenderPass();
            return res;
        } finally {
            _v86InFullRender = false;
        }
    };

    const _v86OrigRenderPayroll = window.renderPayrollView;
    window.renderPayrollView = function() {
        const res = _v86OrigRenderPayroll.apply(this, arguments);
        if (!_v86InFullRender) {
            upgradePayrollRowFinanceButtonV86();
            unifySectionReportsButtonsV86();
            applyQuickFilterToTablesV86();
        }
        return res;
    };

    const _v86OrigRenderMaster = window.renderMasterTable;
    window.renderMasterTable = function() {
        const res = _v86OrigRenderMaster.apply(this, arguments);
        if (!_v86InFullRender) {
            cleanOldSortBarPillsV86();
            applyQuickFilterToTablesV86();
            unifySectionReportsButtonsV86();
        }
        return res;
    };

    const _v86OrigGenRepV86 = window.generateCustomReport;
    window.generateCustomReport = function() {
        injectIdAndCompletenessFiltersV86();
        const res = _v86OrigGenRepV86.apply(this, arguments);
        if (!_v86InFullRender) {
            unifySectionReportsButtonsV86();
        }
        return res;
    };

    setTimeout(runV86PostRenderPass, 420);


    // ==================== 87. حزمة الترقية الاستراتيجية v87: وحدة التوظيف (ATS) + بوابة الخدمة الذاتية للموظفين (ESS) + التدريب والتطوير (L&D) + تقييم الأداء والترقيات ====================

    window.v87ActiveTalentTab = window.v87ActiveTalentTab || "ess";
    window.v87AtsStageFilter = window.v87AtsStageFilter || "الكل";
    window.v87AtsJobFilter = window.v87AtsJobFilter || "الكل";
    window.v87EssStatusFilter = window.v87EssStatusFilter || "pending";
    window.v87LndDeptFilter = window.v87LndDeptFilter || "الكل";
    window.v87PerfDeptFilter = window.v87PerfDeptFilter || "الكل";
    window.v87EssLoggedEmpId = null;

    const V87_DEFAULT_COURSES = [
        { id: "crs_food", title: "السلامة الغذائية والنظافة المهنية (HACCP)", category: "إلزامي صحي", targetDept: "المطبخ", validMonths: 12, mandatory: true },
        { id: "crs_osh", title: "الصحة والسلامة المهنية والإطفاء", category: "سلامة مهنية", targetDept: "الكل", validMonths: 12, mandatory: true },
        { id: "crs_firstaid", title: "الإسعافات الأولية والطوارئ", category: "سلامة مهنية", targetDept: "الكل", validMonths: 24, mandatory: false },
        { id: "crs_hosp", title: "مهارات الضيافة وخدمة الزبائن", category: "تطوير مهني", targetDept: "الصالة", validMonths: 18, mandatory: false }
    ];

    function getDefaultEmpEssPinV87(emp) {
        if (!emp) return "1234";
        if (emp.essPin && String(emp.essPin).trim()) return String(emp.essPin).trim();
        const ph = String(emp.phone || "").replace(/\D/g, "");
        if (ph.length >= 4) return ph.slice(-4);
        const nat = String(emp.natId || "").replace(/\D/g, "");
        if (nat.length >= 4) return nat.slice(-4);
        return "1234";
    }

    function ensureV87StrategicData() {
        const comp = curComp();
        if (!comp) return null;
        if (!comp.hrModules || typeof comp.hrModules !== "object") {
            comp.hrModules = { ats: true, ess: true, lnd: true, perf: true };
        }
        if (!Array.isArray(comp.atsJobs)) comp.atsJobs = [];
        if (!Array.isArray(comp.atsApplicants)) comp.atsApplicants = [];
        if (!Array.isArray(comp.essRequests)) comp.essRequests = [];
        if (!Array.isArray(comp.trainingCatalog)) comp.trainingCatalog = JSON.parse(JSON.stringify(V87_DEFAULT_COURSES));
        if (!Array.isArray(comp.trainingRecords)) comp.trainingRecords = [];
        if (!Array.isArray(comp.performanceReviews)) comp.performanceReviews = [];
        (comp.employees || []).forEach(e => {
            if (!e.essPin) e.essPin = getDefaultEmpEssPinV87(e);
            if (!Array.isArray(e.promotionHistory)) e.promotionHistory = [];
            if (!e.careerPath || typeof e.careerPath !== "object") e.careerPath = { targetRole: "", requiredSkills: [] };
        });
        return comp;
    }

    // ---- (أ) حقن تبويب وقسم «المواهب والخدمة الذاتية» الموحّد في الواجهة ----
    function ensureV87TalentShellDOM() {
        const navTabs = document.getElementById("hrNavTabs");
        if (navTabs && !document.getElementById("tab-talent")) {
            const contactTab = document.getElementById("tab-contact-v65");
            const btnHtml = `<button type="button" onclick="switchTab('talent')" id="tab-talent" class="nav-tab">🚀 المواهب والخدمة الذاتية <span id="v87NavPendingBadge" class="hidden px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] num-mono font-black">0</span></button>`;
            if (contactTab) contactTab.insertAdjacentHTML("beforebegin", btnHtml);
            else navTabs.insertAdjacentHTML("beforeend", btnHtml);
        }
        const mainEl = document.querySelector("main");
        if (mainEl && !document.getElementById("view-talent")) {
            mainEl.insertAdjacentHTML("beforeend", `<section id="view-talent" class="hidden space-y-4"></section>`);
        }
    }

    function updateV87PendingBadges() {
        const comp = ensureV87StrategicData();
        if (!comp) return;
        const pendingEss = (comp.essRequests || []).filter(r => r.status === "بانتظار توصية القسم" || r.status === "بانتظار اعتماد HR").length;
        const newApps = (comp.atsApplicants || []).filter(a => a.stage === "جديد").length;
        const totalBadge = pendingEss + newApps;
        const navB = document.getElementById("v87NavPendingBadge");
        if (navB) {
            navB.innerText = totalBadge;
            navB.classList.toggle("hidden", totalBadge <= 0);
        }
    }

    // ---- (ب) حساب الدرجة الموضوعية الآلية للموظف (40 نقطة من بيانات المنصة الفعلية) ----
    function computeObjectivePerfScoreV87(emp) {
        const ym = document.getElementById("pay_month")?.value || new Date().toISOString().slice(0, 7);
        const p = calculateEmployeePayroll(emp);
        let attScore = 20;
        if (p.calcMode === "ساعات") {
            const ratio = Math.min(1.05, (Number(p.workedHours) || 0) / 208);
            attScore = Math.max(0, Math.min(20, Math.round(ratio * 20)));
        } else {
            const ratio = Math.min(1.05, (Number(p.workedUnits) || 0) / 30);
            attScore = Math.max(0, Math.min(20, Math.round(ratio * 20)));
        }
        let discScore = 16;
        const logs = Array.isArray(emp.disciplinaryLogs) ? emp.disciplinaryLogs : [];
        logs.forEach(lg => {
            const t = String(lg.type || "");
            if (t.includes("شكر") || t.includes("مكافأة")) discScore += 2;
            else if (t.includes("إنذار") || t.includes("لفت") || t.includes("مخالفة")) discScore -= 4;
        });
        if (typeof window.getEmpAttendanceSummaryV78 === "function") {
            const att = window.getEmpAttendanceSummaryV78(emp, ym);
            if (att.missingOutDays > 2) discScore -= Math.min(4, att.missingOutDays - 2);
        }
        discScore = Math.max(0, Math.min(20, discScore));
        return { attScore, discScore, totalAuto: attScore + discScore };
    }

    function getProbationDueEmployeesV87(comp) {
        const now = new Date();
        const msDay = 86400000;
        return (comp.employees || []).filter(e => {
            if (getStatus(e.endDate) !== "على رأس عمله" || !e.hireDate) return false;
            const hd = new Date(e.hireDate);
            if (isNaN(hd)) return false;
            const days = Math.floor((now - hd) / msDay);
            if (days < 60 || days > 120) return false;
            const hasProb = (comp.performanceReviews || []).some(r => String(r.empId) === String(e.id) && String(r.cycleType || "").includes("تجربة"));
            return !hasProb;
        });
    }

    function getExpiringTrainingRecordsV87(comp) {
        const now = new Date();
        const in30 = new Date(now.getTime() + 30 * 86400000);
        return (comp.trainingRecords || []).filter(tr => {
            if (!tr.expiryDate) return false;
            const d = new Date(tr.expiryDate);
            return !isNaN(d) && d <= in30;
        });
    }

    // ==================== (ج) الواجهة الرئيسية الموحّدة لقسم «المواهب والخدمة الذاتية» (#view-talent) ====================
    window.setV87TalentSubTab = function(tabKey) {
        window.v87ActiveTalentTab = tabKey || "ess";
        window.renderTalentHubV87();
    };

    window.renderTalentHubV87 = function() {
        ensureV87TalentShellDOM();
        const view = document.getElementById("view-talent");
        if (!view || sessionRole !== "hr") return;
        const comp = ensureV87StrategicData();
        if (!comp) return;
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const mods = comp.hrModules;

        const enabledOrder = ["ess", "perf", "ats", "lnd"].filter(k => mods[k] !== false);
        if (enabledOrder.length && !enabledOrder.includes(window.v87ActiveTalentTab)) {
            window.v87ActiveTalentTab = enabledOrder[0];
        }

        const pendingEss = comp.essRequests.filter(r => r.status === "بانتظار توصية القسم" || r.status === "بانتظار اعتماد HR").length;
        const probDue = getProbationDueEmployeesV87(comp).length;
        const newApps = comp.atsApplicants.filter(a => a.stage === "جديد").length;
        const openJobs = comp.atsJobs.filter(j => j.status === "مفتوح").length;
        const expCerts = getExpiringTrainingRecordsV87(comp).length;

        let paneHtml = "";
        if (!enabledOrder.length) {
            paneHtml = `<div class="lux-card p-8 text-center text-sm font-bold">جميع وحدات المواهب مخفية حالياً. اضغط على «⚙️ باقة الوحدات» لتفعيل الوحدات المطلوبة.</div>`;
        } else if (window.v87ActiveTalentTab === "ess") {
            paneHtml = buildEssAdminPaneHtmlV87(comp, esc);
        } else if (window.v87ActiveTalentTab === "perf") {
            paneHtml = buildPerformancePaneHtmlV87(comp, esc);
        } else if (window.v87ActiveTalentTab === "ats") {
            paneHtml = buildAtsPaneHtmlV87(comp, esc);
        } else if (window.v87ActiveTalentTab === "lnd") {
            paneHtml = buildLndPaneHtmlV87(comp, esc);
        }

        view.innerHTML = `
            <div class="lux-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 class="font-title font-black text-base text-sky-700">🚀 مركز المواهب والخدمة الذاتية الاستراتيجي (HR Pro) — ${esc(comp.name)}</h3>
                    <p class="text-xs font-bold opacity-75 mt-0.5">بوابة الموظفين (ESS) • تقييم الأداء والترقيات • التوظيف وتتبع المتقدمين (ATS) • التدريب والتطوير (L&D)</p>
                </div>
                <div class="flex flex-wrap items-center gap-2 no-print">
                    <button type="button" onclick="openV87ModulesConfigModal()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>⚙️ باقة الوحدات</span></button>
                    <button type="button" id="v86BtnRep_talent" onclick="openSectionReportsMenuV86('talent', this, event)" class="v86-sec-rep-trigger btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📑 تقارير المواهب ▾</span></button>
                </div>
            </div>

            <div class="v87-subtabs-bar no-print">
                ${mods.ess !== false ? `
                <button type="button" onclick="setV87TalentSubTab('ess')" class="v87-subtab-card ${window.v87ActiveTalentTab==='ess'?'is-active':''}">
                    <div>
                        <div class="text-xs font-black">📲 الخدمة الذاتية والطلبات (ESS)</div>
                        <div class="v87-sub-muted text-[10.5px] font-bold opacity-75 mt-0.5">طلبات الإجازات والسلف وبوابة الموظف</div>
                    </div>
                    <span class="v87-badge-cnt ${pendingEss>0?'is-alert':''}">${pendingEss}</span>
                </button>` : ''}

                ${mods.perf !== false ? `
                <button type="button" onclick="setV87TalentSubTab('perf')" class="v87-subtab-card ${window.v87ActiveTalentTab==='perf'?'is-active':''}">
                    <div>
                        <div class="text-xs font-black">📈 تقييم الأداء والترقيات</div>
                        <div class="v87-sub-muted text-[10.5px] font-bold opacity-75 mt-0.5">التثبيت والزيادات والتقييم الموزون (100%)</div>
                    </div>
                    <span class="v87-badge-cnt ${probDue>0?'is-alert':''}">${probDue > 0 ? probDue + ' تجربة' : comp.performanceReviews.length}</span>
                </button>` : ''}

                ${mods.ats !== false ? `
                <button type="button" onclick="setV87TalentSubTab('ats')" class="v87-subtab-card ${window.v87ActiveTalentTab==='ats'?'is-active':''}">
                    <div>
                        <div class="text-xs font-black">🎯 التوظيف والمتقدمون (ATS)</div>
                        <div class="v87-sub-muted text-[10.5px] font-bold opacity-75 mt-0.5">شواغر مفتوحة (${openJobs}) • تحويل فوري لموظف</div>
                    </div>
                    <span class="v87-badge-cnt ${newApps>0?'is-alert':''}">${newApps > 0 ? newApps + ' جديد' : comp.atsApplicants.length}</span>
                </button>` : ''}

                ${mods.lnd !== false ? `
                <button type="button" onclick="setV87TalentSubTab('lnd')" class="v87-subtab-card ${window.v87ActiveTalentTab==='lnd'?'is-active':''}">
                    <div>
                        <div class="text-xs font-black">🎓 التدريب والتطوير (L&D)</div>
                        <div class="v87-sub-muted text-[10.5px] font-bold opacity-75 mt-0.5">الدورات والشهادات ومسار التدرّج المهني</div>
                    </div>
                    <span class="v87-badge-cnt ${expCerts>0?'is-alert':''}">${expCerts > 0 ? expCerts + ' تنبيه' : comp.trainingRecords.length}</span>
                </button>` : ''}
            </div>

            <div id="v87TalentActivePane" class="space-y-4">${paneHtml}</div>
        `;
        updateV87PendingBadges();
    };

    // -------------------- 1) لوحة إدارة بوابة الخدمة الذاتية والطلبات (ESS Admin) --------------------
    function getEssPortalLinkV87() {
        const base = window.location.origin + window.location.pathname;
        const cPfx = BASMA_CLIENT_SLUG ? `c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&` : "";
        return `${base}?${cPfx}comp=${encodeURIComponent(curComp().id)}&ess=1`;
    }

    function buildEssAdminPaneHtmlV87(comp, esc) {
        const reqs = comp.essRequests || [];
        const fSt = window.v87EssStatusFilter || "pending";
        const filtered = reqs.filter(r => {
            if (fSt === "pending") return r.status === "بانتظار توصية القسم" || r.status === "بانتظار اعتماد HR";
            if (fSt === "approved") return r.status === "معتمد";
            if (fSt === "rejected") return r.status === "مرفوض";
            return true;
        });
        const essUrl = getEssPortalLinkV87();
        const statusCls = (st) => {
            if (st === "معتمد") return "v87-st-green";
            if (st === "مرفوض") return "v87-st-red";
            if (st === "بانتظار اعتماد HR") return "v87-st-blue";
            return "v87-st-amber";
        };

        return `
            <div class="lux-card p-4 flex flex-wrap items-center justify-between gap-3 border-r-4 border-r-sky-500">
                <div class="space-y-1">
                    <div class="text-xs font-black text-sky-800">🔗 رابط بوابة الخدمة الذاتية للموظفين (ESS) — دخول بالرقم الوظيفي (ID) + رمز PIN:</div>
                    <div class="text-[11px] font-bold opacity-75">يتيح للموظف من هاتفه مشاهدة كشف راتبه ورصيد إجازاته وتقديم طلب إجازة أو سلفة أو شهادة عمل مباشرة</div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="copyTextV87('${esc(essUrl)}', '✅ تم نسخ رابط بوابة الموظفين (ESS)')" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>📋 نسخ رابط البوابة</span></button>
                    <button type="button" onclick="openV87EssPinsModal()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>🔑 إدارة رموز PIN للموظفين</span></button>
                    <button type="button" onclick="openV87EssLoginModal()" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>👁️ معاينة بوابة الموظف</span></button>
                </div>
            </div>

            <div class="lux-card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h4 class="font-title font-black text-sm text-sky-700">📥 صندوق طلبات الموظفين (سير الموافقات الآلي: الموظف ← رئيس القسم ← HR)</h4>
                    <div class="v86-dd-item">
                        <label>📌 حالة الطلب:</label>
                        <select onchange="window.v87EssStatusFilter=this.value; renderTalentHubV87();">
                            <option value="pending" ${fSt==='pending'?'selected':''}>⏳ الطلبات المعلّقة فقط</option>
                            <option value="الكل" ${fSt==='الكل'?'selected':''}>📋 جميع الطلبات (${reqs.length})</option>
                            <option value="approved" ${fSt==='approved'?'selected':''}>✅ المعتمدة فقط</option>
                            <option value="rejected" ${fSt==='rejected'?'selected':''}>❌ المرفوضة فقط</option>
                        </select>
                    </div>
                </div>
                <div class="v87-sticky-tbl-wrap">
                    <table class="w-full text-xs text-center">
                        <thead>
                            <tr>
                                <th class="p-2.5">التاريخ</th>
                                <th class="p-2.5">ID</th>
                                <th class="p-2.5 text-right">الموظف والقسم</th>
                                <th class="p-2.5">نوع الطلب</th>
                                <th class="p-2.5 text-right">التفاصيل والسبب</th>
                                <th class="p-2.5">توصية القسم</th>
                                <th class="p-2.5">الحالة</th>
                                <th class="p-2.5">قرار الـ HR (ترحيل تلقائي)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${!filtered.length
                                ? `<tr><td colspan="8" class="p-6 font-bold opacity-70">لا توجد طلبات مطابقة للفلتر الحالي.</td></tr>`
                                : filtered.map(r => `
                                    <tr>
                                        <td class="p-2 num-mono text-[11px]">${esc(r.createdAt || '')}</td>
                                        <td class="p-2 num-mono font-black text-rose-600">${esc(r.empId)}</td>
                                        <td class="p-2 text-right font-black">${esc(r.empName)}<div class="text-[10px] font-bold opacity-75">${esc(r.mainDept)} — ${esc(r.subDept || '')}</div></td>
                                        <td class="p-2 font-black">${r.type === 'إجازة' ? '🌴 إجازة' : (r.type === 'سلفة' ? '💳 سلفة' : (r.type === 'تصحيح بصمة' ? '🕒 تصحيح بصمة' : '📄 شهادة / بيان'))}</td>
                                        <td class="p-2 text-right">${esc(r.details || '')}${r.reason ? `<div class="text-[10px] opacity-75">السبب: ${esc(r.reason)}</div>` : ''}</td>
                                        <td class="p-2 text-[11px] font-bold">${esc(r.deptNote || '—')}</td>
                                        <td class="p-2"><span class="v87-stage-pill ${statusCls(r.status)}">${esc(r.status)}</span></td>
                                        <td class="p-2">
                                            ${(r.status !== 'معتمد' && r.status !== 'مرفوض') ? `
                                                <div class="flex items-center justify-center gap-1.5">
                                                    ${r.type === 'تصحيح بصمة' ? `<button type="button" onclick="openEmployeeAttendanceModal('${esc(r.empId)}')" class="btn-lux btn-basma-att !py-1 !px-2.5 !text-[10.5px]">🕒 تعديل البصمة</button>` : ''}<button type="button" onclick="resolveEssRequestHrV87('${esc(r.id)}', true)" class="btn-lux btn-emerald-wa !py-1 !px-2.5 !text-[10.5px]">✅ اعتماد${r.type==='تصحيح بصمة'?'':' وترحيل'}</button>
                                                    <button type="button" onclick="resolveEssRequestHrV87('${esc(r.id)}', false)" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[10.5px]">✕ رفض</button>
                                                </div>`
                                                : `<div class="flex items-center justify-center gap-1.5">
                                                    <span class="text-[10.5px] font-bold opacity-75">${esc(r.hrNote || r.resolvedAt || 'تمت المعالجة')}</span>
                                                    ${r.status === 'معتمد' && r.type.includes('شهادة') ? `<button type="button" onclick="generateLuxuryPayslipCard('${esc(r.empId)}')" class="btn-lux btn-azure-primary !py-0.5 !px-2 !text-[10px]">📄 كشف</button>` : ''}
                                                   </div>`
                                            }
                                        </td>
                                    </tr>
                                `).join("")
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    window.resolveEssRequestHrV87 = async function(reqId, approve) {
        const comp = ensureV87StrategicData();
        const req = (comp.essRequests || []).find(r => String(r.id) === String(reqId));
        if (!req) return;
        const emp = (comp.employees || []).find(e => String(e.id).trim() === String(req.empId).trim());
        const note = prompt(approve ? "ملاحظة اعتماد الـ HR (اختياري):" : "سبب الرفض للموظف:", approve ? "تمت الموافقة والترحيل آلياً" : "");
        if (note === null) return;

        req.status = approve ? "معتمد" : "مرفوض";
        req.hrNote = note.trim() || (approve ? "معتمد" : "مرفوض");
        req.resolvedAt = new Date().toISOString().slice(0, 10);

        if (approve && emp) {
            if (req.type === "إجازة") {
                const mode = req.leaveMode || "يومي";
                const amt = Number(req.leaveAmount) || 1;
                const eq = mode === "ساعي" ? Number((amt / 8).toFixed(2)) : amt;
                emp.justifiedLeaveDays = Number(((Number(emp.justifiedLeaveDays) || 0) + eq).toFixed(2));
                if (!Array.isArray(emp.leaveLogs)) emp.leaveLogs = [];
                emp.leaveLogs.unshift({ time: new Date().toLocaleString("ar-SY"), mode, amount: amt, equivDays: eq, reason: `[طلب ESS] ${req.reason || ''}`, by: "HR (اعتماد ESS)" });
                if (typeof window.markEmpFinanceLocalPriorityV85 === "function") window.markEmpFinanceLocalPriorityV85(emp);
            } else if (req.type === "سلفة") {
                const amt = Number(req.amount) || 0;
                if (amt > 0) {
                    emp.deductions = Number(((Number(emp.deductions) || 0) + amt).toFixed(2));
                    if (!Array.isArray(emp.financeLogs)) emp.financeLogs = [];
                    emp.financeLogs.unshift({ time: new Date().toLocaleString("ar-SY"), type: "سلفة", amount: amt, unit: emp.currency || "ل.س قديم", note: `[طلب ESS] ${req.reason || ''}`, by: "HR (اعتماد ESS)" });
                    if (typeof window.markEmpFinanceLocalPriorityV85 === "function") window.markEmpFinanceLocalPriorityV85(emp);
                }
            }
            if (typeof recordAuditLog === "function") recordAuditLog("الخدمة الذاتية ESS", `اعتماد طلب (${req.type})`, emp.name, emp.id, req.details || "");
        }
        await persistData();
        window.renderTalentHubV87();
        showToast(approve ? `✅ تم اعتماد طلب (${req.type}) للموظف (${req.empName}) وترحيله تلقائياً` : `تم تسجيل رفض الطلب للموظف (${req.empName})`);
    };

    window.openV87EssPinsModal = function() {
        const comp = ensureV87StrategicData();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        document.getElementById("v87EssPinsModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87EssPinsModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-2xl w-full p-5 space-y-3 max-h-[88vh] overflow-y-auto border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2.5 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="font-title font-black text-base text-sky-700">🔑 إدارة رموز الدخول (PIN) لبوابة الموظفين (ESS)</h3>
                            <p class="text-[11px] font-bold opacity-75">يُستخدم الرقم الوظيفي (ID) + رمز PIN لدخول الموظف إلى بوابته الخاصة من هاتفه</p>
                        </div>
                        <button type="button" onclick="document.getElementById('v87EssPinsModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div class="v87-sticky-tbl-wrap max-h-[55vh]">
                        <table class="w-full text-xs text-center">
                            <thead><tr><th class="p-2">ID</th><th class="p-2 text-right">اسم الموظف</th><th class="p-2">القسم</th><th class="p-2">رمز PIN الحالي</th><th class="p-2">واتساب</th></tr></thead>
                            <tbody>
                                ${(comp.employees || []).map(e => {
                                    const pin = getDefaultEmpEssPinV87(e);
                                    const link = getEssPortalLinkV87();
                                    const waNum = formatSyrianWhatsAppNumber(e.phone);
                                    const msg = `مرحباً ${e.name}،\nبيانات دخولك إلى بوابة الموظف (منصة بصمة — ${comp.name}):\n• الرقم الوظيفي (ID): ${e.id}\n• رمز الدخول (PIN): ${pin}\n• رابط البوابة: ${link}`;
                                    return `<tr>
                                        <td class="p-2 num-mono font-black text-rose-600">${esc(e.id)}</td>
                                        <td class="p-2 text-right font-bold">${esc(e.name)}</td>
                                        <td class="p-2">${esc(e.mainDept)}</td>
                                        <td class="p-1.5"><input type="text" data-v87-pin-emp="${esc(e.id)}" value="${esc(pin)}" class="lux-input !h-8 w-24 num-mono text-center font-black"></td>
                                        <td class="p-1.5">${waNum ? `<a href="https://wa.me/${waNum}?text=${encodeURIComponent(msg)}" target="_blank" class="btn-lux btn-emerald-wa !py-0.5 !px-2.5 !text-[10.5px]">📲 إرسال الرمز</a>` : '—'}</td>
                                    </tr>`;
                                }).join("")}
                            </tbody>
                        </table>
                    </div>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="saveV87EssPinsModal()" class="btn-lux btn-azure-primary !px-6">💾 حفظ رموز PIN</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV87EssPinsModal = async function() {
        const comp = ensureV87StrategicData();
        document.querySelectorAll("[data-v87-pin-emp]").forEach(inp => {
            const id = inp.getAttribute("data-v87-pin-emp");
            const val = inp.value.trim();
            const emp = (comp.employees || []).find(e => String(e.id).trim() === String(id).trim());
            if (emp && val) emp.essPin = val;
        });
        document.getElementById("v87EssPinsModal")?.remove();
        await persistData();
        showToast("🔑 تم حفظ رموز الدخول (PIN) لجميع الموظفين بنجاح");
    };

    // -------------------- 2) وحدة تقييم الأداء الدوري والترقيات (Performance & Promotions) --------------------
    function buildPerformancePaneHtmlV87(comp, esc) {
        const probList = getProbationDueEmployeesV87(comp);
        const fDept = window.v87PerfDeptFilter || "الكل";
        const revs = (comp.performanceReviews || []).filter(r => fDept === "الكل" || r.mainDept === fDept);
        const depts = Object.keys(comp.departments || {});
        const scoreCls = (sc) => sc >= 85 ? "v87-st-green" : (sc >= 70 ? "v87-st-blue" : (sc >= 55 ? "v87-st-amber" : "v87-st-red"));

        return `
            ${probList.length ? `
            <div class="lux-card p-3.5 border-r-4 border-r-amber-500 flex flex-wrap items-center justify-between gap-2">
                <div class="text-xs font-black text-amber-800">⏳ موظفون استحقوا تقييم «انتهاء فترة التجربة (90 يوم)» (${probList.length}):</div>
                <div class="flex flex-wrap gap-1.5">
                    ${probList.slice(0, 8).map(e => `<button type="button" onclick="openV87PerfReviewModal('${esc(e.id)}', 'تقييم فترة تجربة (90 يوم)')" class="v83-preset-chip" style="border-color:#d97706;">⭐ تقييم ${esc(e.name)} (#${esc(e.id)})</button>`).join("")}
                </div>
            </div>` : ''}

            <div class="lux-card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h4 class="font-title font-black text-sm text-sky-700">📈 سجل تقييمات الأداء الموزونة (40% آلي من البصمة والانضباط + 60% إشرافي) والترقيات</h4>
                        <p class="text-[11px] font-bold opacity-75">يمكن تنفيذ قرار التقييم مباشرة (زيادة راتب / ترقية مسمى / تثبيت) ليُحدّث ملف الموظف آلياً</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <div class="v86-dd-item">
                            <label>🏢 القسم:</label>
                            <select onchange="window.v87PerfDeptFilter=this.value; renderTalentHubV87();">
                                <option value="الكل">كل الأقسام</option>
                                ${depts.map(d => `<option value="${esc(d)}" ${fDept===d?'selected':''}>${esc(d)}</option>`).join("")}
                            </select>
                        </div>
                        <button type="button" onclick="openV87PerfReviewModal()" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>➕ تقييم أداء جديد</span></button>
                    </div>
                </div>

                <div class="v87-sticky-tbl-wrap">
                    <table class="w-full text-xs text-center">
                        <thead>
                            <tr>
                                <th class="p-2.5">التاريخ / الدورة</th>
                                <th class="p-2.5">ID</th>
                                <th class="p-2.5 text-right">الموظف والقسم</th>
                                <th class="p-2.5">الآلي (40)</th>
                                <th class="p-2.5">الإشرافي (60)</th>
                                <th class="p-2.5">النتيجة / 100</th>
                                <th class="p-2.5">القرار المرتبط</th>
                                <th class="p-2.5">التنفيذ والإجراء</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${!revs.length
                                ? `<tr><td colspan="8" class="p-6 font-bold opacity-70">لا توجد تقييمات دورية مسجّلة بعد. اضغط «➕ تقييم أداء جديد» للبدء.</td></tr>`
                                : revs.map(r => {
                                    const sup = (Number(r.qualityScore)||0)+(Number(r.speedScore)||0)+(Number(r.teamworkScore)||0)+(Number(r.safetyScore)||0);
                                    const decDetail = r.decision === 'زيادة راتب'
                                        ? `زيادة راتب (${r.salaryRaisePct ? r.salaryRaisePct + '%' : Number(r.salaryRaiseAmt||0).toLocaleString()})`
                                        : (r.decision === 'ترقية مسمى وظيفي' ? `ترقية ← ${r.newSubDept || ''}` : r.decision);
                                    return `<tr>
                                        <td class="p-2 text-[11px] font-bold">${esc(r.cycleType)}<div class="num-mono opacity-70">${esc(r.period || r.createdAt)}</div></td>
                                        <td class="p-2 num-mono font-black text-rose-600">${esc(r.empId)}</td>
                                        <td class="p-2 text-right font-black">${esc(r.empName)}<div class="text-[10px] opacity-75">${esc(r.mainDept)} / ${esc(r.subDept || '')}</div></td>
                                        <td class="p-2 num-mono font-bold text-sky-700">${r.autoScore}/40</td>
                                        <td class="p-2 num-mono font-bold text-indigo-700">${sup}/60</td>
                                        <td class="p-2"><span class="v87-score-ring-pill ${scoreCls(r.totalScore)}">${r.totalScore}%</span></td>
                                        <td class="p-2 font-black text-[11.5px]">${esc(decDetail)}</td>
                                        <td class="p-2">
                                            <div class="flex items-center justify-center gap-1.5">
                                                ${!r.applied && (r.decision === 'زيادة راتب' || r.decision === 'ترقية مسمى وظيفي' || r.decision === 'تثبيت بعد التجربة')
                                                    ? `<button type="button" onclick="applyV87PerformanceDecision('${esc(r.id)}')" class="btn-lux btn-emerald-wa !py-1 !px-2.5 !text-[10.5px]">⚡ تنفيذ القرار</button>`
                                                    : `<span class="v87-stage-pill ${r.applied ? 'v87-st-green' : 'v87-st-slate'}">${r.applied ? '✅ مُنفّذ' : 'مسجّل'}</span>`
                                                }
                                                <button type="button" onclick="deleteV87PerfReview('${esc(r.id)}')" class="px-2 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black">🗑️</button>
                                            </div>
                                        </td>
                                    </tr>`;
                                }).join("")
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    window.openV87PerfReviewModal = function(preEmpId = "", preCycle = "تقييم ربع سنوي") {
        const comp = ensureV87StrategicData();
        const activeEmps = (comp.employees || []).filter(e => getStatus(e.endDate) === "على رأس عمله");
        if (!activeEmps.length) { alert("لا يوجد موظفون نشطون لتقييمهم!"); return; }
        const firstId = preEmpId || activeEmps[0].id;
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));

        document.getElementById("v87PerfModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87PerfModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-xl w-full p-5 space-y-3.5 text-xs max-h-[92vh] overflow-y-auto border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2.5 border-b" style="border-color:var(--border-col);">
                        <h3 class="font-title font-black text-base text-sky-700">📈 نموذج تقييم الأداء الموزون المرتبط بالترقيات</h3>
                        <button type="button" onclick="document.getElementById('v87PerfModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div>
                            <label class="block font-extrabold mb-1">الموظف *:</label>
                            <select id="v87_pfEmp" onchange="refreshV87PerfLiveCalc()" class="w-full lux-input font-bold">
                                ${activeEmps.map(e => `<option value="${esc(e.id)}" ${String(e.id)===String(firstId)?'selected':''}>#${esc(e.id)} — ${esc(e.name)} (${esc(e.mainDept)})</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">دورة التقييم:</label>
                            <select id="v87_pfCycle" class="w-full lux-input font-bold">
                                ${["تقييم فترة تجربة (90 يوم)", "تقييم ربع سنوي", "تقييم نصف سنوي", "تقييم سنوي"].map(c => `<option value="${c}" ${c===preCycle?'selected':''}>${c}</option>`).join("")}
                            </select>
                        </div>
                    </div>

                    <div id="v87_pfAutoBox" class="p-3 rounded-xl border border-sky-400/50 bg-sky-50/70 flex flex-wrap items-center justify-between gap-2 font-black"></div>

                    <div class="grid grid-cols-2 gap-2.5">
                        <div><label class="block font-bold mb-1">🎯 جودة العمل (من 15):</label><input type="number" id="v87_pfQ" min="0" max="15" value="13" oninput="refreshV87PerfLiveCalc()" class="w-full lux-input num-mono text-center font-black"></div>
                        <div><label class="block font-bold mb-1">⚡ السرعة والانضباط (من 15):</label><input type="number" id="v87_pfSp" min="0" max="15" value="13" oninput="refreshV87PerfLiveCalc()" class="w-full lux-input num-mono text-center font-black"></div>
                        <div><label class="block font-bold mb-1">🤝 التعاون وروح الفريق (من 15):</label><input type="number" id="v87_pfTm" min="0" max="15" value="13" oninput="refreshV87PerfLiveCalc()" class="w-full lux-input num-mono text-center font-black"></div>
                        <div><label class="block font-bold mb-1">🛡️ السلامة والمظهر (من 15):</label><input type="number" id="v87_pfSf" min="0" max="15" value="14" oninput="refreshV87PerfLiveCalc()" class="w-full lux-input num-mono text-center font-black"></div>
                    </div>

                    <div class="p-3 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex items-center justify-between">
                            <label class="font-black text-sky-800">🏆 القرار الإداري والمالي المرتبط بالنتيجة:</label>
                            <b id="v87_pfTotalBadge" class="v87-score-ring-pill v87-st-green">90%</b>
                        </div>
                        <select id="v87_pfDecision" onchange="toggleV87PerfDecisionInputs()" class="w-full lux-input font-extrabold">
                            <option value="تثبيت بعد التجربة">✅ تثبيت بعد انتهاء فترة التجربة</option>
                            <option value="زيادة راتب">💰 زيادة راتب مستحقة</option>
                            <option value="ترقية مسمى وظيفي">🎖️ ترقية مسمى وظيفي / قسم فرعي</option>
                            <option value="أداء ممتاز بدون تعديل">🌟 أداء ممتاز (توثيق بالملف)</option>
                            <option value="خطة تحسين أداء 30 يوم">⚠️ خطة تحسين أداء لمدة 30 يوماً</option>
                        </select>
                        <div id="v87_pfRaiseWrap" class="hidden grid grid-cols-2 gap-2">
                            <div><label class="block font-bold mb-1">نسبة الزيادة (%):</label><input type="number" id="v87_pfRaisePct" min="0" max="100" step="1" placeholder="مثال: 10" class="w-full lux-input num-mono text-center"></div>
                            <div><label class="block font-bold mb-1">أو مبلغ زيادة ثابت:</label><input type="number" id="v87_pfRaiseAmt" min="0" step="1000" placeholder="مثال: 200000" class="w-full lux-input num-mono text-center"></div>
                        </div>
                        <div id="v87_pfPromoteWrap" class="hidden">
                            <label class="block font-bold mb-1">المسمى الوظيفي / القسم الفرعي الجديد:</label>
                            <input type="text" id="v87_pfNewSub" placeholder="مثال: كابتن صالة / معلم رئيسي..." class="w-full lux-input font-bold">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">📝 توصية وملاحظات التقييم:</label>
                            <input type="text" id="v87_pfNote" placeholder="ملاحظات المقيم..." class="w-full lux-input">
                        </div>
                    </div>

                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="document.getElementById('v87PerfModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveV87PerformanceReview(false)" class="btn-lux btn-cyan-glass">💾 حفظ التقييم فقط</button>
                        <button type="button" onclick="saveV87PerformanceReview(true)" class="btn-lux btn-azure-primary">⚡ حفظ وتنفيذ القرار فوراً</button>
                    </div>
                </div>
            </div>
        `);
        window.refreshV87PerfLiveCalc();
        window.toggleV87PerfDecisionInputs();
    };

    window.toggleV87PerfDecisionInputs = function() {
        const dec = document.getElementById("v87_pfDecision")?.value || "";
        document.getElementById("v87_pfRaiseWrap")?.classList.toggle("hidden", dec !== "زيادة راتب");
        document.getElementById("v87_pfPromoteWrap")?.classList.toggle("hidden", dec !== "ترقية مسمى وظيفي");
    };

    window.refreshV87PerfLiveCalc = function() {
        const comp = ensureV87StrategicData();
        const empId = document.getElementById("v87_pfEmp")?.value;
        const emp = (comp.employees || []).find(e => String(e.id) === String(empId));
        if (!emp) return;
        const auto = computeObjectivePerfScoreV87(emp);
        const q = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfQ")?.value) || 0));
        const sp = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfSp")?.value) || 0));
        const tm = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfTm")?.value) || 0));
        const sf = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfSf")?.value) || 0));
        const tot = Math.min(100, auto.totalAuto + q + sp + tm + sf);

        const autoBox = document.getElementById("v87_pfAutoBox");
        if (autoBox) {
            autoBox.innerHTML = `<span>🤖 الدرجة الآلية (من بيانات البصمة والانضباط): <b>${auto.totalAuto} / 40</b></span><span class="text-[11px] opacity-80">(دوام: ${auto.attScore}/20 | انضباط: ${auto.discScore}/20)</span>`;
        }
        const badge = document.getElementById("v87_pfTotalBadge");
        if (badge) {
            const grade = tot >= 85 ? "ممتاز" : (tot >= 70 ? "جيد جداً" : (tot >= 55 ? "جيد" : "بحاجة لتحسين"));
            badge.innerText = `${tot}% — ${grade}`;
            badge.className = "v87-score-ring-pill " + (tot >= 85 ? "v87-st-green" : (tot >= 70 ? "v87-st-blue" : (tot >= 55 ? "v87-st-amber" : "v87-st-red")));
        }
    };

    window.saveV87PerformanceReview = async function(applyNow = false) {
        const comp = ensureV87StrategicData();
        const empId = document.getElementById("v87_pfEmp")?.value;
        const emp = (comp.employees || []).find(e => String(e.id) === String(empId));
        if (!emp) return;
        const auto = computeObjectivePerfScoreV87(emp);
        const q = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfQ")?.value) || 0));
        const sp = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfSp")?.value) || 0));
        const tm = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfTm")?.value) || 0));
        const sf = Math.min(15, Math.max(0, Number(document.getElementById("v87_pfSf")?.value) || 0));
        const totalScore = Math.min(100, auto.totalAuto + q + sp + tm + sf);
        const decision = document.getElementById("v87_pfDecision")?.value || "أداء ممتاز بدون تعديل";

        const rev = {
            id: "prf_" + Date.now(),
            empId: emp.id,
            empName: emp.name,
            mainDept: emp.mainDept,
            subDept: emp.subDept || "",
            cycleType: document.getElementById("v87_pfCycle")?.value || "تقييم ربع سنوي",
            period: document.getElementById("pay_month")?.value || new Date().toISOString().slice(0, 7),
            autoScore: auto.totalAuto,
            qualityScore: q, speedScore: sp, teamworkScore: tm, safetyScore: sf,
            totalScore,
            decision,
            salaryRaisePct: Number(document.getElementById("v87_pfRaisePct")?.value) || 0,
            salaryRaiseAmt: Number(document.getElementById("v87_pfRaiseAmt")?.value) || 0,
            newSubDept: (document.getElementById("v87_pfNewSub")?.value || "").trim(),
            notes: (document.getElementById("v87_pfNote")?.value || "").trim(),
            applied: false,
            createdAt: new Date().toISOString().slice(0, 10),
            reviewedBy: OWNER_NAME
        };
        comp.performanceReviews.unshift(rev);
        emp.rating = Math.max(1, Math.min(5, Math.round(totalScore / 20)));
        document.getElementById("v87PerfModal")?.remove();
        if (applyNow) {
            await window.applyV87PerformanceDecision(rev.id, true);
        } else {
            await persistData();
            window.renderTalentHubV87();
            showToast(`📈 تم حفظ تقييم الأداء (${totalScore}%) للموظف (${emp.name})`);
        }
    };

    window.applyV87PerformanceDecision = async function(revId, skipConfirm = false) {
        const comp = ensureV87StrategicData();
        const rev = (comp.performanceReviews || []).find(r => String(r.id) === String(revId));
        if (!rev || rev.applied) return;
        const emp = (comp.employees || []).find(e => String(e.id) === String(rev.empId));
        if (!emp) return;
        if (!skipConfirm && !confirm(`هل تريد تنفيذ قرار (${rev.decision}) على ملف الموظف (${emp.name}) الآن؟`)) return;

        if (!Array.isArray(emp.promotionHistory)) emp.promotionHistory = [];
        const today = new Date().toISOString().slice(0, 10);
        if (rev.decision === "زيادة راتب") {
            const oldSal = Number(emp.salary) || 0;
            const addAmt = rev.salaryRaisePct > 0 ? Math.round(oldSal * (rev.salaryRaisePct / 100)) : (Number(rev.salaryRaiseAmt) || 0);
            if (addAmt > 0) {
                emp.salary = oldSal + addAmt;
                emp.promotionHistory.unshift({ date: today, type: "زيادة راتب", fromVal: oldSal.toLocaleString(), toVal: emp.salary.toLocaleString(), score: rev.totalScore, note: rev.notes || rev.cycleType });
            }
        } else if (rev.decision === "ترقية مسمى وظيفي" && rev.newSubDept) {
            const oldSub = emp.subDept || "";
            emp.subDept = rev.newSubDept;
            if (comp.departments?.[emp.mainDept] && !comp.departments[emp.mainDept].includes(rev.newSubDept)) {
                comp.departments[emp.mainDept].push(rev.newSubDept);
            }
            emp.promotionHistory.unshift({ date: today, type: "ترقية مسمى وظيفي", fromVal: oldSub, toVal: rev.newSubDept, score: rev.totalScore, note: rev.notes || rev.cycleType });
        } else {
            emp.promotionHistory.unshift({ date: today, type: rev.decision, fromVal: "فترة التجربة / تقييم", toVal: rev.decision, score: rev.totalScore, note: rev.notes || rev.cycleType });
        }
        rev.applied = true;
        if (typeof recordAuditLog === "function") recordAuditLog("الأداء والترقيات", rev.decision, emp.name, emp.id, `النتيجة: ${rev.totalScore}%`);
        await persistData();
        window.renderTalentHubV87();
        showToast(`⚡ تم تنفيذ قرار (${rev.decision}) وتحديث ملف الموظف (${emp.name}) بنجاح`);
    };

    window.deleteV87PerfReview = async function(revId) {
        const comp = ensureV87StrategicData();
        if (!confirm("هل تريد حذف سجل التقييم هذا؟")) return;
        comp.performanceReviews = (comp.performanceReviews || []).filter(r => String(r.id) !== String(revId));
        await persistData();
        window.renderTalentHubV87();
    };

    // -------------------- 3) وحدة التوظيف وتتبع المتقدمين (ATS v88 المطوّرة) --------------------
    function getPublicApplyLinkV87(jobId = "") {
        const base = window.location.origin + window.location.pathname;
        const cPfx = BASMA_CLIENT_SLUG ? `c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&` : "";
        return `${base}?${cPfx}comp=${encodeURIComponent(curComp().id)}&apply=1${jobId ? '&job=' + encodeURIComponent(jobId) : ''}`;
    }

    function isJobClosedOrExpiredV88(job) {
        if (!job) return true;
        if (job.status !== "مفتوح") return true;
        if (job.deadline && /^\d{4}-\d{2}-\d{2}$/.test(job.deadline)) {
            const _d = new Date();
            const today = `${_d.getFullYear()}-${String(_d.getMonth() + 1).padStart(2, "0")}-${String(_d.getDate()).padStart(2, "0")}`;
            if (today > job.deadline) return true;
        }
        return false;
    }

    function buildAtsPaneHtmlV87(comp, esc) {
        const jobs = comp.atsJobs || [];
        const apps = comp.atsApplicants || [];
        const fStage = window.v87AtsStageFilter || "الكل";
        const fJob = window.v87AtsJobFilter || "الكل";
        const filteredApps = apps.filter(a => {
            if (fStage !== "الكل" && a.stage !== fStage) return false;
            if (fJob !== "الكل" && String(a.jobId || "") !== String(fJob)) return false;
            return true;
        });
        const pubUrl = getPublicApplyLinkV87();
        const openJobsCount = jobs.filter(j => !isJobClosedOrExpiredV88(j)).length;

        return `
            <div class="lux-card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                    <div>
                        <h4 class="font-title font-black text-sm text-sky-700">📢 الشواغر الوظيفية (${openJobsCount} مفتوح / ${jobs.length} إجمالي)</h4>
                        <p class="text-[11px] font-bold opacity-75">لكل شاغر رابط مستقل محصور به وحده مع تفاصيله الكاملة؛ وعند إغلاقه تظهر رسالة لطيفة للزائر بانتهاء التقديم</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="copyTextV87('${esc(pubUrl)}', '✅ تم نسخ رابط بوابة الوظائف العامة')" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>🔗 رابط كل الشواغر</span></button>
                        <button type="button" onclick="openV87PublicApplyScreen('')" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>👁️ معاينة البوابة العامة</span></button>
                        <button type="button" onclick="openV87AddJobModal()" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>➕ إضافة شاغر جديد</span></button>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    ${!jobs.length
                        ? `<div class="md:col-span-3 p-4 text-center opacity-70 font-bold">لا توجد شواغر مضافة بعد. اضغط «➕ إضافة شاغر جديد» لنشر أول شاغر وظيفي.</div>`
                        : jobs.map(j => {
                            const cnt = apps.filter(a => String(a.jobId) === String(j.id)).length;
                            const jLink = getPublicApplyLinkV87(j.id);
                            const closedNow = isJobClosedOrExpiredV88(j);
                            return `<div class="p-3.5 rounded-xl border space-y-2 ${closedNow ? 'opacity-85 border-rose-300' : ''}" style="background:var(--card-elevated);border-color:${closedNow ? 'rgba(225,29,72,0.45)' : 'var(--border-col)'};">
                                <div class="flex items-center justify-between gap-2">
                                    <b class="text-sm font-black text-sky-800">${esc(j.title)}</b>
                                    <span class="v87-stage-pill ${!closedNow ? 'v87-st-green' : 'v87-st-red'}">${!closedNow ? '🟢 مفتوح' : '🔒 مغلق / منتهي'}</span>
                                </div>
                                <div class="text-[11px] font-bold opacity-85">🏢 ${esc(j.mainDept)} — ${esc(j.subDept || 'عام')} | العدد: <b>${j.neededCount || 1}</b> | متقدمون: <b class="text-sky-700">${cnt}</b></div>
                                <div class="text-[11px] font-bold opacity-75">🕒 ${esc(j.shift || 'دوام كامل')}${j.location ? ' | 📍 ' + esc(j.location) : ''}${j.salaryRange ? ' | 💰 ' + esc(j.salaryRange) : ''}</div>
                                ${j.deadline ? `<div class="text-[10.5px] font-bold ${closedNow ? 'text-rose-600' : 'text-amber-700'}">⏳ آخر موعد للتقديم: <span class="num-mono">${esc(j.deadline)}</span></div>` : ''}
                                ${j.description ? `<div class="text-[10.5px] opacity-75 line-clamp-2">📝 ${esc(j.description)}</div>` : ''}
                                <div class="flex flex-wrap items-center gap-1.5 pt-1.5 border-t" style="border-color:var(--border-col);">
                                    <button type="button" onclick="copyTextV87('${esc(jLink)}', '✅ تم نسخ رابط الشاغر المخصّص (${esc(j.title)})')" class="v83-preset-chip" style="border-color:#0284c7;color:#0369a1 !important;">🔗 نسخ رابط الشاغر</button>
                                    <button type="button" onclick="openV87PublicApplyScreen('${esc(j.id)}')" class="v83-preset-chip">👁️ معاينة</button>
                                    <button type="button" onclick="openV87AddJobModal('${esc(j.id)}')" class="v83-preset-chip">✏️ تعديل</button>
                                    <button type="button" onclick="toggleV87JobStatus('${esc(j.id)}')" class="v83-preset-chip">${j.status==='مفتوح'?'🔒 إغلاق':'🔓 إعادة فتح'}</button>
                                    <button type="button" onclick="deleteV87Job('${esc(j.id)}')" class="v83-preset-chip" style="border-color:#e11d48;color:#be123c !important;">🗑️</button>
                                </div>
                            </div>`;
                        }).join("")
                    }
                </div>
            </div>

            <div class="lux-card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h4 class="font-title font-black text-sm text-sky-700">🧑‍💼 قائمة المتقدمين ومسار المقابلات والتوظيف (${filteredApps.length})</h4>
                    <div class="flex flex-wrap items-center gap-2">
                        <div class="v86-dd-item">
                            <label>📋 الشاغر:</label>
                            <select onchange="window.v87AtsJobFilter=this.value; renderTalentHubV87();">
                                <option value="الكل">كل الشواغر</option>
                                ${jobs.map(j => `<option value="${esc(j.id)}" ${String(fJob)===String(j.id)?'selected':''}>${esc(j.title)}</option>`).join("")}
                            </select>
                        </div>
                        <div class="v86-dd-item">
                            <label>🚦 المرحلة:</label>
                            <select onchange="window.v87AtsStageFilter=this.value; renderTalentHubV87();">
                                ${["الكل","جديد","فرز أولي","مقابلة","مقبول","احتياطي","مرفوض"].map(st => `<option value="${st}" ${fStage===st?'selected':''}>${st}</option>`).join("")}
                            </select>
                        </div>
                        <button type="button" onclick="openV87AddApplicantModal()" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs"><span>➕ إضافة متقدم يدوياً</span></button>
                    </div>
                </div>
                <div class="v87-sticky-tbl-wrap">
                    <table class="w-full text-xs text-center">
                        <thead>
                            <tr>
                                <th class="p-2.5">التاريخ</th>
                                <th class="p-2.5 text-right">اسم المتقدم والتواصل</th>
                                <th class="p-2.5">الشاغر والقسم</th>
                                <th class="p-2.5">البيانات الشخصية</th>
                                <th class="p-2.5">المؤهل والخبرة والراتب</th>
                                <th class="p-2.5">المقابلة</th>
                                <th class="p-2.5">المرحلة</th>
                                <th class="p-2.5">الملف والتعيين</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${!filteredApps.length
                                ? `<tr><td colspan="8" class="p-6 font-bold opacity-70">لا يوجد متقدمون في هذه المرحلة حالياً.</td></tr>`
                                : filteredApps.map(a => {
                                    const waNum = formatSyrianWhatsAppNumber(a.phone);
                                    return `<tr>
                                        <td class="p-2 num-mono text-[11px]">${esc(a.appliedAt || '')}</td>
                                        <td class="p-2 text-right font-black">
                                            <div class="flex items-center justify-between gap-1.5">
                                                <span>${esc(a.name)}</span>
                                                ${waNum ? `<a href="https://wa.me/${waNum}" target="_blank" class="wa-inline-btn" title="مراسلة واتساب">💬</a>` : ''}
                                            </div>
                                            <div class="num-mono text-[10.5px] opacity-75">${esc(a.phone || '—')}</div>
                                            ${a.address ? `<div class="text-[10px] opacity-70">📍 ${esc(a.address)}</div>` : ''}
                                        </td>
                                        <td class="p-2 font-bold">${esc(a.jobTitle || 'تقديم عام')}<div class="text-[10px] opacity-75">${esc(a.mainDept || '')} / ${esc(a.subDept || '')}</div></td>
                                        <td class="p-2 text-[11px] font-bold">
                                            ${a.age ? a.age + ' سنة' : '—'}${a.gender ? ' • ' + esc(a.gender) : ''}
                                            <div class="text-[10px] opacity-75">${esc(a.maritalStatus || '—')}${a.availability ? ' | ' + esc(a.availability) : ''}</div>
                                        </td>
                                        <td class="p-2 text-[11px] font-bold">
                                            ${esc(a.education || '—')}${a.expYears ? ' • ' + esc(a.expYears) : ''}
                                            <div class="text-[10px] opacity-75">${a.expectedSalary ? '💰 متوقع: ' + esc(a.expectedSalary) : esc(a.experience || '—')}</div>
                                        </td>
                                        <td class="p-2"><button type="button" onclick="rateV87ApplicantInterview('${esc(a.id)}')" class="v83-preset-chip">⭐ ${a.interviewScore || 0}/10</button></td>
                                        <td class="p-2">
                                            <select onchange="changeV87ApplicantStage('${esc(a.id)}', this.value)" class="lux-input !h-7 !py-0 !px-2 !text-[11px] font-black">
                                                ${["جديد","فرز أولي","مقابلة","مقبول","احتياطي","مرفوض"].map(st => `<option value="${st}" ${a.stage===st?'selected':''}>${st}</option>`).join("")}
                                            </select>
                                        </td>
                                        <td class="p-2">
                                            <div class="flex items-center justify-center gap-1">
                                                <button type="button" onclick="openV88ApplicantDetailsModal('${esc(a.id)}')" class="btn-lux btn-dark-lux !py-1 !px-2 !text-[10.5px]" title="عرض كامل بيانات المتقدم">👁️ ملف</button>
                                                ${a.convertedEmpId
                                                    ? `<span class="v87-stage-pill v87-st-green">✅ #${esc(a.convertedEmpId)}</span>`
                                                    : `<button type="button" onclick="convertV87ApplicantToEmployee('${esc(a.id)}')" class="btn-lux btn-emerald-wa !py-1 !px-2.5 !text-[10.5px]">✨ تعيين</button>`
                                                }
                                                <button type="button" onclick="deleteV87Applicant('${esc(a.id)}')" class="px-2 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black">🗑️</button>
                                            </div>
                                        </td>
                                    </tr>`;
                                }).join("")
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    window.openV87AddJobModal = function(editJobId = "") {
        const comp = ensureV87StrategicData();
        const depts = Object.keys(comp.departments || {});
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const existing = editJobId ? (comp.atsJobs || []).find(j => String(j.id) === String(editJobId)) : null;
        document.getElementById("v87JobModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87JobModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-xl w-full p-5 space-y-3 text-xs max-h-[92vh] overflow-y-auto border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                        <h3 class="font-title font-black text-base text-sky-700">${existing ? '✏️ تعديل تفاصيل الشاغر الوظيفي' : '📢 إضافة ونشر شاغر وظيفي جديد'}</h3>
                        <button type="button" onclick="document.getElementById('v87JobModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <input type="hidden" id="v87_jbEditId" value="${esc(existing?.id || '')}">
                    <div><label class="block font-extrabold mb-1">المسمى الوظيفي المطلوب *:</label><input type="text" id="v87_jbTitle" value="${esc(existing?.title || '')}" placeholder="مثال: كابتن صالة / شيف مشاوي / محاسب..." class="w-full lux-input font-bold"></div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div>
                            <label class="block font-bold mb-1">القسم الرئيسي:</label>
                            <select id="v87_jbMain" class="w-full lux-input font-bold">${depts.map(d => `<option value="${esc(d)}" ${existing?.mainDept===d?'selected':''}>${esc(d)}</option>`).join("")}</select>
                        </div>
                        <div><label class="block font-bold mb-1">القسم الفرعي / الاختصاص:</label><input type="text" id="v87_jbSub" value="${esc(existing?.subDept || '')}" placeholder="مثال: الكابتن / موظفين رئيسيين..." class="w-full lux-input"></div>
                        <div><label class="block font-bold mb-1">📍 مكان العمل / الفرع:</label><input type="text" id="v87_jbLoc" value="${esc(existing?.location || 'حماة — ' + comp.name)}" placeholder="المدينة / العنوان..." class="w-full lux-input"></div>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div><label class="block font-bold mb-1">العدد المطلوب:</label><input type="number" id="v87_jbCnt" min="1" value="${existing?.neededCount || 1}" class="w-full lux-input num-mono text-center"></div>
                        <div><label class="block font-bold mb-1">نظام الوردية:</label><select id="v87_jbShift" class="w-full lux-input">${["دوام كامل","وردية صباحية","وردية مسائية","مناوبات"].map(s=>`<option ${existing?.shift===s?'selected':''}>${s}</option>`).join("")}</select></div>
                        <div><label class="block font-bold mb-1">💰 الراتب المرجعي:</label><input type="text" id="v87_jbSal" value="${esc(existing?.salaryRange || '')}" placeholder="مثال: يحدد بعد المقابلة" class="w-full lux-input text-center"></div>
                        <div><label class="block font-bold mb-1">⏳ آخر موعد للتقديم:</label><input type="date" id="v87_jbDeadline" value="${esc(existing?.deadline || '')}" class="w-full lux-input num-mono"></div>
                    </div>
                    <div><label class="block font-bold mb-1">📝 الوصف الوظيفي والمهام الرئيسية (تظهر للزائر):</label><textarea id="v87_jbDesc" rows="2" placeholder="اشرح طبيعة العمل والمهام اليومية للشاغر..." class="w-full lux-input">${esc(existing?.description || '')}</textarea></div>
                    <div><label class="block font-bold mb-1">✅ الشروط والمؤهلات المطلوبة (تظهر للزائر):</label><textarea id="v87_jbReq" rows="2" placeholder="مثال: خبرة لا تقل عن سنة، التزام بالمواعيد، حسن المظهر..." class="w-full lux-input">${esc(existing?.requirements || '')}</textarea></div>
                    <div><label class="block font-bold mb-1">🎁 المزايا المقدّمة للموظف (تظهر للزائر):</label><input type="text" id="v87_jbBen" value="${esc(existing?.benefits || '')}" placeholder="مثال: راتب مجزي + وجبة طعام + حوافز شهرية + بيئة عمل احترافية" class="w-full lux-input"></div>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="document.getElementById('v87JobModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveV87Job()" class="btn-lux btn-azure-primary !px-6">💾 ${existing ? 'حفظ التعديلات' : 'نشر الشاغر'}</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV87Job = async function() {
        const comp = ensureV87StrategicData();
        const title = (document.getElementById("v87_jbTitle")?.value || "").trim();
        if (!title) { alert("يرجى كتابة اسم الشاغر الوظيفي!"); return; }
        const editId = (document.getElementById("v87_jbEditId")?.value || "").trim();
        const mainDept = document.getElementById("v87_jbMain")?.value || Object.keys(comp.departments || {})[0] || "عام";
        const payload = {
            title,
            mainDept,
            subDept: (document.getElementById("v87_jbSub")?.value || "").trim() || (comp.departments?.[mainDept]?.[0] || "عام"),
            location: (document.getElementById("v87_jbLoc")?.value || "").trim(),
            neededCount: Math.max(1, parseInt(document.getElementById("v87_jbCnt")?.value || "1", 10)),
            shift: document.getElementById("v87_jbShift")?.value || "دوام كامل",
            salaryRange: (document.getElementById("v87_jbSal")?.value || "").trim(),
            deadline: (document.getElementById("v87_jbDeadline")?.value || "").trim(),
            description: (document.getElementById("v87_jbDesc")?.value || "").trim(),
            requirements: (document.getElementById("v87_jbReq")?.value || "").trim(),
            benefits: (document.getElementById("v87_jbBen")?.value || "").trim()
        };
        if (editId) {
            const idx = comp.atsJobs.findIndex(j => String(j.id) === editId);
            if (idx !== -1) comp.atsJobs[idx] = { ...comp.atsJobs[idx], ...payload };
        } else {
            comp.atsJobs.unshift({
                id: "job_" + Date.now(),
                ...payload,
                status: "مفتوح",
                createdAt: new Date().toISOString().slice(0, 10)
            });
        }
        document.getElementById("v87JobModal")?.remove();
        await persistData();
        window.renderTalentHubV87();
        showToast(editId ? `✅ تم تحديث بيانات شاغر (${title})` : `📢 تم نشر شاغر (${title}) بنجاح — يمكنك نسخ رابطه المخصّص الآن`);
    };

    window.toggleV87JobStatus = async function(jobId) {
        const comp = ensureV87StrategicData();
        const j = comp.atsJobs.find(x => String(x.id) === String(jobId));
        if (!j) return;
        j.status = j.status === "مفتوح" ? "مغلق" : "مفتوح";
        await persistData();
        window.renderTalentHubV87();
        showToast(j.status === "مغلق" ? `🔒 تم إغلاق شاغر (${j.title}) — ستظهر رسالة انتهاء التقديم على رابطه فوراً` : `🔓 تم إعادة فتح التقديم على شاغر (${j.title})`);
    };

    window.deleteV87Job = async function(jobId) {
        const comp = ensureV87StrategicData();
        if (!confirm("هل تريد حذف هذا الشاغر؟")) return;
        if (!comp.deletedJobIds || typeof comp.deletedJobIds !== "object") comp.deletedJobIds = {};
        comp.deletedJobIds[String(jobId)] = Date.now();
        comp.atsJobs = comp.atsJobs.filter(x => String(x.id) !== String(jobId));
        await persistData();
        window.renderTalentHubV87();
    };

    window.openV88ApplicantDetailsModal = function(appId) {
        const comp = ensureV87StrategicData();
        const ap = (comp.atsApplicants || []).find(a => String(a.id) === String(appId));
        if (!ap) return;
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const waNum = formatSyrianWhatsAppNumber(ap.phone);
        document.getElementById("v88AppDetailsModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v88AppDetailsModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-2xl w-full p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto border-2 border-sky-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h3 class="font-title font-black text-base text-sky-700">🧑‍💼 بطاقة المتقدم الكاملة — ${esc(ap.name)}</h3>
                            <p class="text-[11px] font-bold opacity-75">الشاغر: <b>${esc(ap.jobTitle || 'تقديم عام')}</b> (${esc(ap.mainDept || '')} — ${esc(ap.subDept || '')}) | تاريخ التقديم: <span class="num-mono">${esc(ap.appliedAt || '—')}</span></p>
                        </div>
                        <button type="button" onclick="document.getElementById('v88AppDetailsModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">📱 الهاتف / واتساب:</span><b class="num-mono text-sm">${esc(ap.phone || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">🎂 العمر / الميلاد:</span><b class="num-mono">${ap.age ? ap.age + ' سنة' : '—'}${ap.dob ? ' (' + esc(ap.dob) + ')' : ''}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">👤 الجنس والحالة:</span><b>${esc(ap.gender || '—')} • ${esc(ap.maritalStatus || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">📍 مكان السكن:</span><b>${esc(ap.address || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">🎓 المؤهل العلمي:</span><b>${esc(ap.education || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">💼 سنوات الخبرة:</span><b>${esc(ap.expYears || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">💰 الراتب المتوقع:</span><b class="num-mono">${esc(ap.expectedSalary || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">⚡ الجاهزية للمباشرة:</span><b>${esc(ap.availability || '—')}</b></div>
                        <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">🕒 الوردية المناسبة:</span><b>${esc(ap.preferredShift || '—')}</b></div>
                    </div>
                    <div class="p-3 rounded-xl border space-y-1.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black text-sky-800">🛠️ الخبرات العملية السابقة والمهارات:</div>
                        <div class="font-bold leading-relaxed">${esc(ap.experience || 'لم تُذكر تفاصيل إضافية')}</div>
                    </div>
                    <div class="p-3 rounded-xl border space-y-1.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black text-sky-800">📝 ملاحظات المتقدم وتقييم المقابلة (⭐ ${ap.interviewScore || 0}/10):</div>
                        <div class="font-bold">${esc(ap.notes || '—')}</div>
                        ${ap.interviewNote ? `<div class="text-sky-700 font-black pt-1">ملاحظة المقابلة: ${esc(ap.interviewNote)}</div>` : ''}
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        ${waNum ? `<a href="https://wa.me/${waNum}" target="_blank" class="btn-lux btn-emerald-wa !py-1.5 !px-4 !text-xs"><span>💬 مراسلة المتقدم واتساب</span></a>` : '<span></span>'}
                        <div class="flex items-center gap-2">
                            <button type="button" onclick="document.getElementById('v88AppDetailsModal').remove(); rateV87ApplicantInterview('${esc(ap.id)}');" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs"><span>⭐ تقييم المقابلة</span></button>
                            ${!ap.convertedEmpId ? `<button type="button" onclick="document.getElementById('v88AppDetailsModal').remove(); convertV87ApplicantToEmployee('${esc(ap.id)}');" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>✨ تعيين كموظف الآن</span></button>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `);
    };

    window.openV87AddApplicantModal = function() {
        const comp = ensureV87StrategicData();
        const jobs = comp.atsJobs || [];
        const depts = Object.keys(comp.departments || {});
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        document.getElementById("v87AppModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87AppModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-xl w-full p-5 space-y-3 text-xs max-h-[92vh] overflow-y-auto border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                        <h3 class="font-title font-black text-base text-sky-700">🧑‍💼 تسجيل متقدم جديد للتوظيف</h3>
                        <button type="button" onclick="document.getElementById('v87AppModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div><label class="block font-extrabold mb-1">الاسم الثلاثي الكامل *:</label><input type="text" id="v87_apName" class="w-full lux-input font-bold"></div>
                        <div><label class="block font-extrabold mb-1">رقم الهاتف (واتساب) *:</label><input type="text" id="v87_apPhone" placeholder="09XXXXXXXX" class="w-full lux-input num-mono text-center"></div>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <div><label class="block font-bold mb-1">العمر:</label><input type="number" id="v87_apAge" min="15" max="75" class="w-full lux-input num-mono text-center"></div>
                        <div><label class="block font-bold mb-1">الجنس:</label><select id="v87_apGender" class="w-full lux-input font-bold"><option value="ذكر">ذكر</option><option value="أنثى">أنثى</option></select></div>
                        <div><label class="block font-bold mb-1">الحالة الاجتماعية:</label><select id="v87_apMarital" class="w-full lux-input font-bold"><option value="عازب">عازب</option><option value="متزوج">متزوج</option></select></div>
                        <div><label class="block font-bold mb-1">المؤهل العلمي:</label><select id="v87_apEdu" class="w-full lux-input font-bold"><option>ثانوي</option><option>إعدادي</option><option>معهد متوسط</option><option>جامعي</option><option>تدريب مهني</option><option>أخرى</option></select></div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div>
                            <label class="block font-bold mb-1">الشاغر الوظيفي:</label>
                            <select id="v87_apJob" class="w-full lux-input font-bold">
                                <option value="">تقديم عام</option>
                                ${jobs.map(j => `<option value="${esc(j.id)}">${esc(j.title)} (${esc(j.mainDept)})</option>`).join("")}
                            </select>
                        </div>
                        <div>
                            <label class="block font-bold mb-1">القسم المرغوب:</label>
                            <select id="v87_apDept" class="w-full lux-input font-bold">${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}</select>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                        <div><label class="block font-bold mb-1">📍 مكان السكن:</label><input type="text" id="v87_apAddr" placeholder="الحي / المنطقة..." class="w-full lux-input"></div>
                        <div><label class="block font-bold mb-1">💼 سنوات الخبرة:</label><select id="v87_apExpY" class="w-full lux-input font-bold"><option>بدون خبرة</option><option>أقل من سنة</option><option>1 - 2 سنة</option><option>3 - 5 سنوات</option><option>أكثر من 5 سنوات</option></select></div>
                        <div><label class="block font-bold mb-1">💰 الراتب المتوقع:</label><input type="text" id="v87_apExpSal" placeholder="مثال: 1500000" class="w-full lux-input num-mono text-center"></div>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div><label class="block font-bold mb-1">⚡ الجاهزية للمباشرة:</label><select id="v87_apAvail" class="w-full lux-input font-bold"><option>فوري</option><option>خلال أسبوع</option><option>خلال أسبوعين</option><option>خلال شهر</option></select></div>
                        <div><label class="block font-bold mb-1">🕒 الوردية المناسبة:</label><select id="v87_apShift" class="w-full lux-input font-bold"><option>مرن / أي وردية</option><option>دوام كامل</option><option>وردية صباحية</option><option>وردية مسائية</option><option>مناوبات</option></select></div>
                    </div>
                    <div><label class="block font-bold mb-1">الخبرات العملية والمهارات:</label><textarea id="v87_apExp" rows="2" placeholder="اذكر الخبرات السابقة والمهارات..." class="w-full lux-input"></textarea></div>
                    <div><label class="block font-bold mb-1">ملاحظات:</label><input type="text" id="v87_apNote" class="w-full lux-input"></div>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="document.getElementById('v87AppModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveV87Applicant()" class="btn-lux btn-azure-primary !px-6">💾 حفظ المتقدم</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV87Applicant = async function() {
        const comp = ensureV87StrategicData();
        const name = (document.getElementById("v87_apName")?.value || "").trim();
        const phone = (document.getElementById("v87_apPhone")?.value || "").trim();
        if (!name) { alert("يرجى إدخال اسم المتقدم!"); return; }
        const jobId = document.getElementById("v87_apJob")?.value || "";
        const job = comp.atsJobs.find(j => String(j.id) === String(jobId));
        const mainDept = job?.mainDept || document.getElementById("v87_apDept")?.value || Object.keys(comp.departments || {})[0] || "عام";
        comp.atsApplicants.unshift({
            id: "app_" + Date.now(),
            jobId: job?.id || "",
            jobTitle: job?.title || "تقديم عام",
            mainDept,
            subDept: job?.subDept || (comp.departments?.[mainDept]?.[0] || "عام"),
            name, phone,
            age: Number(document.getElementById("v87_apAge")?.value) || "",
            gender: document.getElementById("v87_apGender")?.value || "ذكر",
            maritalStatus: document.getElementById("v87_apMarital")?.value || "عازب",
            education: document.getElementById("v87_apEdu")?.value || "",
            address: (document.getElementById("v87_apAddr")?.value || "").trim(),
            expYears: document.getElementById("v87_apExpY")?.value || "",
            expectedSalary: (document.getElementById("v87_apExpSal")?.value || "").trim(),
            availability: document.getElementById("v87_apAvail")?.value || "فوري",
            preferredShift: document.getElementById("v87_apShift")?.value || "مرن",
            experience: (document.getElementById("v87_apExp")?.value || "").trim(),
            notes: (document.getElementById("v87_apNote")?.value || "").trim(),
            stage: "جديد",
            interviewScore: 0,
            interviewNote: "",
            appliedAt: new Date().toISOString().slice(0, 10),
            convertedEmpId: ""
        });
        document.getElementById("v87AppModal")?.remove();
        await persistData();
        window.renderTalentHubV87();
        showToast(`✅ تم تسجيل المتقدم (${name}) في مسار التوظيف`);
    };

    window.changeV87ApplicantStage = async function(appId, newStage) {
        const comp = ensureV87StrategicData();
        const ap = comp.atsApplicants.find(a => String(a.id) === String(appId));
        if (!ap) return;
        ap.stage = newStage;
        await persistData();
        window.renderTalentHubV87();
    };

    window.rateV87ApplicantInterview = async function(appId) {
        const comp = ensureV87StrategicData();
        const ap = comp.atsApplicants.find(a => String(a.id) === String(appId));
        if (!ap) return;
        const sc = prompt(`تقييم مقابلة (${ap.name}) من 0 إلى 10:`, String(ap.interviewScore || 8));
        if (sc === null) return;
        ap.interviewScore = Math.max(0, Math.min(10, Number(sc) || 0));
        const nt = prompt("ملاحظة المقابلة (اختياري):", ap.interviewNote || "");
        if (nt !== null) ap.interviewNote = nt.trim();
        if (ap.stage === "جديد" || ap.stage === "فرز أولي") ap.stage = "مقابلة";
        await persistData();
        window.renderTalentHubV87();
    };

    window.convertV87ApplicantToEmployee = async function(appId) {
        const comp = ensureV87StrategicData();
        const ap = comp.atsApplicants.find(a => String(a.id) === String(appId));
        if (!ap) return;
        if (ap.convertedEmpId) { loadEmployeeToForm(ap.convertedEmpId); return; }
        if (!confirm(`هل تريد تعيين المتقدم (${ap.name}) كموظف رسمي في قسم (${ap.mainDept}) وتوليد رقم ID وملف له الآن؟`)) return;

        const maxId = (comp.employees || []).reduce((mx, e) => { const n = parseInt(e.id, 10); return (!isNaN(n) && n > mx) ? n : mx; }, 1000);
        const newId = String(maxId + 1);
        const job = comp.atsJobs.find(j => String(j.id) === String(ap.jobId));
        const dobEst = ap.dob || (ap.age ? `${new Date().getFullYear() - Number(ap.age)}-01-01` : "");
        const salNum = Number(String(ap.expectedSalary || job?.salaryRange || "0").replace(/[^\d.]/g, "")) || 0;
        const extraInfo = {};
        if (ap.address) extraInfo["العنوان"] = ap.address;
        if (ap.education) extraInfo["المؤهل العلمي"] = ap.education;
        const newEmp = {
            id: newId,
            name: ap.name,
            mainDept: ap.mainDept || Object.keys(comp.departments || {})[0] || "عام",
            subDept: ap.subDept || (comp.departments?.[ap.mainDept]?.[0] || "عام"),
            natId: "",
            dob: dobEst,
            gender: ap.gender || "ذكر",
            maritalStatus: ap.maritalStatus || "عازب",
            phone: ap.phone || "",
            hireDate: new Date().toISOString().slice(0, 10),
            endDate: "",
            shift: job?.shift || (ap.preferredShift && ap.preferredShift !== "مرن / أي وردية" ? ap.preferredShift : "دوام كامل"),
            salary: salNum,
            currency: "ل.س قديم",
            workHours: 208,
            workDays: 30,
            calcMode: "ساعات",
            bonus: 0,
            deductions: 0,
            justifiedLeaveDays: 0,
            biometricRegistered: false,
            essPin: getDefaultEmpEssPinV87({ phone: ap.phone }),
            extraInfo,
            custom: "",
            notes: `تم التعيين من نظام التوظيف ATS (${ap.jobTitle || ''})${ap.expYears ? ' | الخبرة: ' + ap.expYears : ''}${ap.experience ? ' — ' + ap.experience : ''}`.trim()
        };
        comp.employees.push(newEmp);
        ap.stage = "مقبول";
        ap.convertedEmpId = newId;
        if (typeof recordAuditLog === "function") recordAuditLog("التوظيف ATS", "تحويل متقدم إلى موظف", newEmp.name, newEmp.id, newEmp.mainDept);
        await persistData();
        showToast(`🎉 تم تعيين (${newEmp.name}) بنجاح برقم وظيفي (#${newId}) — يمكنك إكمال بطاقته الآن`);
        loadEmployeeToForm(newId);
    };

    window.deleteV87Applicant = async function(appId) {
        const comp = ensureV87StrategicData();
        if (!confirm("هل تريد حذف سجل المتقدم هذا؟")) return;
        comp.atsApplicants = comp.atsApplicants.filter(a => String(a.id) !== String(appId));
        await persistData();
        window.renderTalentHubV87();
    };

    // -------------------- 4) وحدة التدريب والتطوير ومسار التدرّج (L&D) --------------------
    function buildLndPaneHtmlV87(comp, esc) {
        const courses = comp.trainingCatalog || [];
        const recs = comp.trainingRecords || [];
        const expList = getExpiringTrainingRecordsV87(comp);
        const fDept = window.v87LndDeptFilter || "الكل";
        const depts = Object.keys(comp.departments || {});
        const filteredRecs = recs.filter(r => fDept === "الكل" || r.mainDept === fDept);
        const nowStr = new Date().toISOString().slice(0, 10);

        return `
            ${expList.length ? `
            <div class="lux-card p-3.5 border-r-4 border-r-rose-500 flex flex-wrap items-center justify-between gap-2 text-xs">
                <b class="text-rose-700">⚠️ تنبيه صلاحية الشهادات: يوجد (${expList.length}) شهادة تدريبية/صحية منتهية أو تنتهي خلال 30 يوماً!</b>
                <span class="font-bold opacity-80">${expList.slice(0, 4).map(x => `${esc(x.empName)} (${esc(x.courseTitle)}: ${esc(x.expiryDate)})`).join(" • ")}</span>
            </div>` : ''}

            <div class="lux-card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                    <h4 class="font-title font-black text-sm text-sky-700">📚 مصفوفة الدورات الإلزامية والتطويرية (${courses.length})</h4>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" onclick="openV87AddCourseModal()" class="btn-lux btn-dark-lux !py-1.5 !px-3.5 !text-xs"><span>➕ إضافة دورة للكتالوج</span></button>
                        <button type="button" onclick="openV87AssignTrainingModal()" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>🎓 تسجيل إنجاز دورة لموظف</span></button>
                    </div>
                </div>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5 text-xs">
                    ${courses.map(c => {
                        const doneCnt = recs.filter(r => String(r.courseId) === String(c.id) && r.status === "مكتمل").length;
                        return `<div class="p-3 rounded-xl border space-y-1" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <div class="flex items-center justify-between gap-1">
                                <span class="v87-stage-pill ${c.mandatory ? 'v87-st-amber' : 'v87-st-blue'}">${c.mandatory ? 'إلزامي' : 'تطويري'}</span>
                                <span class="text-[10.5px] font-bold opacity-75">صلاحية: ${c.validMonths || 12} ش</span>
                            </div>
                            <div class="font-black text-xs pt-0.5">${esc(c.title)}</div>
                            <div class="text-[10.5px] font-bold opacity-75">القسم المستهدف: ${esc(c.targetDept || 'الكل')} | المجتازون: <b class="text-emerald-700">${doneCnt}</b></div>
                        </div>`;
                    }).join("")}
                </div>
            </div>

            <div class="lux-card p-4 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h4 class="font-title font-black text-sm text-sky-700">🏅 سجل الشهادات التدريبية للموظفين (${filteredRecs.length})</h4>
                    <div class="v86-dd-item">
                        <label>🏢 القسم:</label>
                        <select onchange="window.v87LndDeptFilter=this.value; renderTalentHubV87();">
                            <option value="الكل">كل الأقسام</option>
                            ${depts.map(d => `<option value="${esc(d)}" ${fDept===d?'selected':''}>${esc(d)}</option>`).join("")}
                        </select>
                    </div>
                </div>
                <div class="v87-sticky-tbl-wrap">
                    <table class="w-full text-xs text-center">
                        <thead>
                            <tr>
                                <th class="p-2.5">ID</th>
                                <th class="p-2.5 text-right">الموظف والقسم</th>
                                <th class="p-2.5 text-right">الدورة / الشهادة</th>
                                <th class="p-2.5">تاريخ الإنجاز</th>
                                <th class="p-2.5">انتهاء الصلاحية</th>
                                <th class="p-2.5">الحالة</th>
                                <th class="p-2.5">إجراء</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${!filteredRecs.length
                                ? `<tr><td colspan="7" class="p-6 font-bold opacity-70">لا توجد سجلات تدريب مسجّلة بعد. اضغط «🎓 تسجيل إنجاز دورة لموظف».</td></tr>`
                                : filteredRecs.map(r => {
                                    const isExp = r.expiryDate && r.expiryDate < nowStr;
                                    return `<tr>
                                        <td class="p-2 num-mono font-black text-rose-600">${esc(r.empId)}</td>
                                        <td class="p-2 text-right font-black">${esc(r.empName)}<div class="text-[10px] opacity-75">${esc(r.mainDept)}</div></td>
                                        <td class="p-2 text-right font-bold">${esc(r.courseTitle)}${r.notes ? `<div class="text-[10px] opacity-70">${esc(r.notes)}</div>` : ''}</td>
                                        <td class="p-2 num-mono">${esc(r.completedDate || '—')}</td>
                                        <td class="p-2 num-mono font-bold ${isExp ? 'text-rose-600' : 'text-emerald-700'}">${esc(r.expiryDate || 'دائمة')}</td>
                                        <td class="p-2"><span class="v87-stage-pill ${isExp ? 'v87-st-red' : (r.status==='مكتمل'?'v87-st-green':'v87-st-amber')}">${isExp ? '⚠️ منتهية' : esc(r.status)}</span></td>
                                        <td class="p-2"><button type="button" onclick="deleteV87TrainingRec('${esc(r.id)}')" class="px-2 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black">🗑️</button></td>
                                    </tr>`;
                                }).join("")
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    window.openV87AddCourseModal = function() {
        const comp = ensureV87StrategicData();
        const depts = ["الكل", ...Object.keys(comp.departments || {})];
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        document.getElementById("v87CourseModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87CourseModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-md w-full p-5 space-y-3 text-xs border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                        <h3 class="font-title font-black text-base text-sky-700">📚 إضافة دورة تدريبية للكتالوج</h3>
                        <button type="button" onclick="document.getElementById('v87CourseModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div><label class="block font-extrabold mb-1">اسم الدورة / الشهادة *:</label><input type="text" id="v87_crTitle" placeholder="مثال: دورة إدارة سلامة الغذاء..." class="w-full lux-input font-bold"></div>
                    <div class="grid grid-cols-2 gap-2">
                        <div><label class="block font-bold mb-1">القسم المستهدف:</label><select id="v87_crDept" class="w-full lux-input font-bold">${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}</select></div>
                        <div><label class="block font-bold mb-1">صلاحية الشهادة (أشهر):</label><input type="number" id="v87_crMonths" min="0" value="12" class="w-full lux-input num-mono text-center"></div>
                    </div>
                    <label class="flex items-center gap-2 font-extrabold cursor-pointer"><input type="checkbox" id="v87_crMand" checked class="w-4 h-4 accent-sky-600"> دورة إلزامية للامتثال المهني</label>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="document.getElementById('v87CourseModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveV87Course()" class="btn-lux btn-azure-primary !px-6">💾 حفظ الدورة</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV87Course = async function() {
        const comp = ensureV87StrategicData();
        const title = (document.getElementById("v87_crTitle")?.value || "").trim();
        if (!title) { alert("يرجى إدخال اسم الدورة!"); return; }
        comp.trainingCatalog.push({
            id: "crs_" + Date.now(),
            title,
            category: document.getElementById("v87_crMand")?.checked ? "إلزامي" : "تطوير مهني",
            targetDept: document.getElementById("v87_crDept")?.value || "الكل",
            validMonths: Math.max(0, parseInt(document.getElementById("v87_crMonths")?.value || "12", 10)),
            mandatory: Boolean(document.getElementById("v87_crMand")?.checked)
        });
        document.getElementById("v87CourseModal")?.remove();
        await persistData();
        window.renderTalentHubV87();
        showToast(`📚 تمت إضافة دورة (${title}) بنجاح`);
    };

    window.openV87AssignTrainingModal = function() {
        const comp = ensureV87StrategicData();
        const emps = comp.employees || [];
        const courses = comp.trainingCatalog || [];
        if (!emps.length) { alert("لا يوجد موظفون مسجّلون بعد!"); return; }
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const today = new Date().toISOString().slice(0, 10);
        document.getElementById("v87TrRecModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87TrRecModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-md w-full p-5 space-y-3 text-xs border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                        <h3 class="font-title font-black text-base text-sky-700">🎓 تسجيل دورة / شهادة لموظف</h3>
                        <button type="button" onclick="document.getElementById('v87TrRecModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <div>
                        <label class="block font-extrabold mb-1">الموظف *:</label>
                        <select id="v87_trEmp" class="w-full lux-input font-bold">${emps.map(e => `<option value="${esc(e.id)}">#${esc(e.id)} — ${esc(e.name)} (${esc(e.mainDept)})</option>`).join("")}</select>
                    </div>
                    <div>
                        <label class="block font-extrabold mb-1">الدورة / الشهادة *:</label>
                        <select id="v87_trCourse" class="w-full lux-input font-bold">${courses.map(c => `<option value="${esc(c.id)}">${esc(c.title)} (${c.validMonths||0} ش)</option>`).join("")}</select>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div><label class="block font-bold mb-1">تاريخ الإنجاز:</label><input type="date" id="v87_trDate" value="${today}" class="w-full lux-input num-mono"></div>
                        <div><label class="block font-bold mb-1">الحالة:</label><select id="v87_trStat" class="w-full lux-input font-bold"><option value="مكتمل">✅ مكتمل</option><option value="قيد التدريب">⏳ قيد التدريب</option></select></div>
                    </div>
                    <div><label class="block font-bold mb-1">ملاحظات / جهة التدريب:</label><input type="text" id="v87_trNote" placeholder="اختياري..." class="w-full lux-input"></div>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="document.getElementById('v87TrRecModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveV87TrainingRec()" class="btn-lux btn-azure-primary !px-6">💾 حفظ السجل</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV87TrainingRec = async function() {
        const comp = ensureV87StrategicData();
        const emp = comp.employees.find(e => String(e.id) === String(document.getElementById("v87_trEmp")?.value));
        const crs = comp.trainingCatalog.find(c => String(c.id) === String(document.getElementById("v87_trCourse")?.value));
        if (!emp || !crs) return;
        const doneDate = document.getElementById("v87_trDate")?.value || new Date().toISOString().slice(0, 10);
        let expDate = "";
        if ((Number(crs.validMonths) || 0) > 0) {
            const d = new Date(doneDate);
            if (!isNaN(d)) {
                d.setMonth(d.getMonth() + Number(crs.validMonths));
                expDate = d.toISOString().slice(0, 10);
            }
        }
        comp.trainingRecords.unshift({
            id: "tr_" + Date.now(),
            empId: emp.id,
            empName: emp.name,
            mainDept: emp.mainDept,
            courseId: crs.id,
            courseTitle: crs.title,
            completedDate: doneDate,
            expiryDate: expDate,
            status: document.getElementById("v87_trStat")?.value || "مكتمل",
            notes: (document.getElementById("v87_trNote")?.value || "").trim()
        });
        document.getElementById("v87TrRecModal")?.remove();
        await persistData();
        window.renderTalentHubV87();
        showToast(`🎓 تم تسجيل شهادة (${crs.title}) للموظف (${emp.name})`);
    };

    window.deleteV87TrainingRec = async function(recId) {
        const comp = ensureV87StrategicData();
        if (!confirm("هل تريد حذف سجل التدريب هذا؟")) return;
        comp.trainingRecords = comp.trainingRecords.filter(r => String(r.id) !== String(recId));
        await persistData();
        window.renderTalentHubV87();
    };

    // -------------------- (د) نافذة تفعيل/إخفاء الوحدات حسب باقة المنشأة (SaaS Module Toggles) --------------------
    window.openV87ModulesConfigModal = function() {
        const comp = ensureV87StrategicData();
        const m = comp.hrModules;
        document.getElementById("v87ModsModal")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87ModsModal" class="fixed inset-0 z-[9996] bg-slate-950/75 flex items-center justify-center p-4" onclick="if(event.target===this) this.remove()">
                <div class="lux-card max-w-md w-full p-5 space-y-3 text-xs border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                        <h3 class="font-title font-black text-base text-sky-700">⚙️ تفعيل الوحدات الاستراتيجية لهذه المنشأة</h3>
                        <button type="button" onclick="document.getElementById('v87ModsModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <p class="font-bold opacity-75">تحكّم بالوحدات الظاهرة حسب باقة اشتراك المنشأة (الأساسية / الاحترافية):</p>
                    <label class="flex items-center justify-between p-2.5 rounded-xl border cursor-pointer" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="font-black">📲 بوابة الخدمة الذاتية والطلبات (ESS)</span><input type="checkbox" id="v87_mod_ess" ${m.ess!==false?'checked':''} class="w-4 h-4 accent-sky-600"></label>
                    <label class="flex items-center justify-between p-2.5 rounded-xl border cursor-pointer" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="font-black">📈 تقييم الأداء والترقيات</span><input type="checkbox" id="v87_mod_perf" ${m.perf!==false?'checked':''} class="w-4 h-4 accent-sky-600"></label>
                    <label class="flex items-center justify-between p-2.5 rounded-xl border cursor-pointer" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="font-black">🎯 وحدة التوظيف والمتقدمين (ATS)</span><input type="checkbox" id="v87_mod_ats" ${m.ats!==false?'checked':''} class="w-4 h-4 accent-sky-600"></label>
                    <label class="flex items-center justify-between p-2.5 rounded-xl border cursor-pointer" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="font-black">🎓 التدريب والتطوير (L&D)</span><input type="checkbox" id="v87_mod_lnd" ${m.lnd!==false?'checked':''} class="w-4 h-4 accent-sky-600"></label>
                    <div class="flex justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                        <button type="button" onclick="saveV87ModulesConfig()" class="btn-lux btn-azure-primary !px-6">💾 اعتماد الباقة</button>
                    </div>
                </div>
            </div>
        `);
    };

    window.saveV87ModulesConfig = async function() {
        const comp = ensureV87StrategicData();
        comp.hrModules = {
            ess: Boolean(document.getElementById("v87_mod_ess")?.checked),
            perf: Boolean(document.getElementById("v87_mod_perf")?.checked),
            ats: Boolean(document.getElementById("v87_mod_ats")?.checked),
            lnd: Boolean(document.getElementById("v87_mod_lnd")?.checked)
        };
        document.getElementById("v87ModsModal")?.remove();
        await persistData();
        window.renderTalentHubV87();
        showToast("✅ تم تحديث باقة الوحدات الاستراتيجية للمنشأة");
    };

    // ==================== (هـ) بوابة الخدمة الذاتية الموسّعة للموظفين (ESS Portal v88: ساعات الدوام + تنبيه البصمات الناقصة + مراجعة الإدارة) ====================
    window.v88EssActiveTab = window.v88EssActiveTab || "attendance";
    window.v88EssSelectedMonth = window.v88EssSelectedMonth || "";

    function getEmpEssAttendanceDetailsV88(emp, requestedYm = "") {
        const curYm = document.getElementById("pay_month")?.value || new Date().toISOString().slice(0, 7);
        const archivedMonths = Object.keys(emp?.monthlyAttendance || {}).sort().reverse();
        const allMonths = Array.from(new Set([curYm, ...archivedMonths])).sort().reverse();
        const activeMonth = requestedYm && allMonths.includes(requestedYm)
            ? requestedYm
            : (archivedMonths.includes(curYm) ? curYm : (allMonths[0] || curYm));

        const rec = emp?.monthlyAttendance?.[activeMonth] || { days: {}, totalHours: 0, daysPresent: 0, missingOutDays: 0 };
        const daysObj = (rec && rec.days && typeof rec.days === "object") ? rec.days : {};
        const [yr, mo] = activeMonth.split("-").map(Number);
        const daysCount = (yr && mo) ? new Date(yr, mo, 0).getDate() : 30;
        const wkNames = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

        const dayRows = [];
        const missingDaysList = [];
        let calcTotalHours = 0;
        let daysPresent = 0;

        for (let d = 1; d <= daysCount; d++) {
            const ds = `${yr}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const wd = wkNames[new Date(yr, mo - 1, d).getDay()] || "";
            const dayRec = daysObj[ds];
            if (dayRec) {
                daysPresent++;
                const hrs = Number(dayRec.hours) || 0;
                calcTotalHours += hrs;
                const hasIn = Boolean(dayRec.in && String(dayRec.in).trim() !== "" && dayRec.in !== "—");
                const hasOut = Boolean(dayRec.out && String(dayRec.out).trim() !== "" && dayRec.out !== "—");
                const isMissing = Boolean(dayRec.missingOut || (hasIn && !hasOut) || (!hasIn && hasOut));
                if (isMissing) {
                    const whatMissing = !hasOut ? "انصراف (خروج) ناقص" : "حضور (دخول) ناقص";
                    missingDaysList.push({
                        date: ds,
                        weekday: wd,
                        inTime: dayRec.in || "—",
                        outTime: dayRec.out || "—",
                        whatMissing
                    });
                }
                dayRows.push({
                    date: ds, weekday: wd,
                    inTime: dayRec.in || "—", outTime: dayRec.out || "—",
                    hours: Number(hrs.toFixed(2)),
                    isMissing, isNightShift: Boolean(dayRec.isNightShift), present: true
                });
            }
        }

        const p = calculateEmployeePayroll(emp);
        const totalHours = daysPresent > 0 ? Number(calcTotalHours.toFixed(1)) : (Number(emp.workHours) || Number(rec.totalHours) || 0);
        const standardUnits = p.calcMode === "أيام" ? 30 : 208;
        const effectiveWorked = p.calcMode === "أيام" ? (daysPresent > 0 ? daysPresent : p.workedUnits) : totalHours;
        const diffFromStd = Number((effectiveWorked - standardUnits).toFixed(1));
        const pctStd = Math.min(100, Math.max(0, Math.round((effectiveWorked / standardUnits) * 100)));

        return {
            activeMonth, allMonths, daysPresent, totalHours,
            effectiveWorked, standardUnits, unitLabel: p.unitLabel,
            diffFromStd, pctStd, missingDaysList, dayRows, hasMonthlyRecord: daysPresent > 0
        };
    }

    window.openV87EssLoginModal = function() {
        const comp = ensureV87StrategicData();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        document.getElementById("v87EssPortalScreen")?.remove();
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87EssPortalScreen">
                <div class="max-w-md mx-auto mt-10 lux-card p-6 space-y-4 border-2 border-sky-500 text-right">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color:var(--border-col);">
                        <div class="flex items-center gap-2.5">
                            <span class="basma-oval-emblem sm-emblem">${BASMA_OVAL_FP_SVG}</span>
                            <div>
                                <div class="text-base font-black text-sky-800">👤 بوابة الموظف (الخدمة الذاتية ESS)</div>
                                <div class="text-[11px] font-bold opacity-75">${esc(comp?.name || 'منصة بصمة')}</div>
                            </div>
                        </div>
                        <button type="button" onclick="closeV87EssPortal()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-xs">✕ إغلاق</button>
                    </div>
                    <div class="space-y-3 text-xs">
                        <div>
                            <label class="block font-extrabold mb-1">🔢 الرقم الوظيفي (ID) *:</label>
                            <input type="text" id="v87_essLoginId" placeholder="مثال: 1001" class="w-full lux-input num-mono text-center font-black !h-11" onkeydown="if(event.key==='Enter') attemptV87EssLogin()">
                        </div>
                        <div>
                            <label class="block font-extrabold mb-1">🔑 رمز الدخول الشخصي (PIN) *:</label>
                            <input type="password" id="v87_essLoginPin" placeholder="أدخل رمز PIN..." class="w-full lux-input num-mono text-center font-black !h-11" onkeydown="if(event.key==='Enter') attemptV87EssLogin()">
                            <p class="text-[10.5px] font-bold opacity-70 mt-1">💡 الرمز الافتراضي هو آخر 4 أرقام من هاتفك المسجّل لدى الإدارة (أو 1234).</p>
                        </div>
                        <p id="v87_essLoginErr" class="hidden text-center text-rose-600 font-black">❌ الرقم الوظيفي أو رمز PIN غير صحيح!</p>
                        <button type="button" onclick="attemptV87EssLogin()" class="w-full btn-lux btn-azure-primary !py-3 !text-sm"><span>🔓 دخول إلى بوابتي الوظيفية</span></button>
                    </div>
                </div>
            </div>
        `);
        setTimeout(() => document.getElementById("v87_essLoginId")?.focus(), 60);
    };

    window.attemptV87EssLogin = async function() {
        await pullFromCloud(false);
        const comp = ensureV87StrategicData();
        const id = (document.getElementById("v87_essLoginId")?.value || "").trim();
        const pin = (document.getElementById("v87_essLoginPin")?.value || "").trim();
        const emp = (comp.employees || []).find(e => String(e.id).trim() === id);
        const err = document.getElementById("v87_essLoginErr");
        if (!emp || pin !== getDefaultEmpEssPinV87(emp)) {
            if (err) err.classList.remove("hidden");
            return;
        }
        window.v87EssLoggedEmpId = emp.id;
        window.v88EssActiveTab = "attendance";
        window.v88EssSelectedMonth = "";
        window.renderV87EssPortalBody();
    };

    window.setV88EssTab = function(tabKey) {
        window.v88EssActiveTab = tabKey || "attendance";
        window.renderV87EssPortalBody();
    };

    window.refreshV88EssCloudData = async function() {
        showToast("🔄 جاري تحديث ساعات دوامك وبصماتك من السيرفر...");
        await pullFromCloud(false);
        window.renderV87EssPortalBody();
        showToast("✅ تم تحديث بياناتك بنجاح");
    };

    window.openV88MissingPunchRequest = function(datesText = "") {
        window.v88EssActiveTab = "requests";
        window.renderV87EssPortalBody();
        setTimeout(() => {
            const sel = document.getElementById("v87_essReqType");
            if (sel) {
                sel.value = "تصحيح بصمة";
                window.toggleV87EssReqFields();
            }
            const rsn = document.getElementById("v87_essReqReason");
            if (rsn && datesText) rsn.value = `تصحيح بصمة ناقصة للتاريخ: ${datesText}`;
            document.getElementById("v87_essPunchDate")?.focus();
        }, 40);
    };

    window.renderV87EssPortalBody = function() {
        const comp = ensureV87StrategicData();
        const emp = (comp.employees || []).find(e => String(e.id) === String(window.v87EssLoggedEmpId));
        if (!emp) return;
        const p = calculateEmployeePayroll(emp);
        const cur = emp.currency || "ل.س قديم";
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const att = getEmpEssAttendanceDetailsV88(emp, window.v88EssSelectedMonth);
        window.v88EssSelectedMonth = att.activeMonth;

        const myReqs = (comp.essRequests || []).filter(r => String(r.empId) === String(emp.id));
        const myTr = (comp.trainingRecords || []).filter(r => String(r.empId) === String(emp.id));
        const myRevs = (comp.performanceReviews || []).filter(r => String(r.empId) === String(emp.id));
        const myPromos = Array.isArray(emp.promotionHistory) ? emp.promotionHistory : [];
        const myFinLogs = Array.isArray(emp.financeLogs) ? emp.financeLogs : [];
        const myLeaveLogs = Array.isArray(emp.leaveLogs) ? emp.leaveLogs : [];
        const myDiscLogs = Array.isArray(emp.disciplinaryLogs) ? emp.disciplinaryLogs : [];
        const loanInfo = typeof getEmpActiveLoanSummary === "function" ? getEmpActiveLoanSummary(emp) : { monthlyInstallment: 0, totalRemaining: 0, activeCount: 0 };
        const missingCount = att.missingDaysList.length;
        const missingDatesSummary = att.missingDaysList.map(m => `${m.date} (${m.whatMissing})`).join("، ");

        let tabContentHtml = "";
        if (window.v88EssActiveTab === "attendance") {
            tabContentHtml = `
                <div class="lux-card p-4 space-y-3 text-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                        <div>
                            <h4 class="font-title font-black text-sm text-sky-700">🕒 ملخص ساعات الدوام والبصمات — شهر ${esc(att.activeMonth)}</h4>
                            <p class="text-[11px] font-bold opacity-75">المعيار الشهري: <b class="num-mono">${att.standardUnits} ${att.unitLabel}</b> | الساعات المسجّلة: <b class="num-mono text-sky-700">${att.totalHours} ساعة</b> (${att.daysPresent} يوم حضور)</p>
                        </div>
                        <div class="v86-dd-item">
                            <label>📅 اختر الشهر:</label>
                            <select onchange="window.v88EssSelectedMonth=this.value; renderV87EssPortalBody();">
                                ${att.allMonths.map(m => `<option value="${esc(m)}" ${m===att.activeMonth?'selected':''}>شهر ${esc(m)}</option>`).join("")}
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-center">
                        <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="block text-[10.5px] opacity-75 font-bold">ساعات الدوام الفعلي</span>
                            <b class="num-mono text-lg font-black text-sky-700">${att.totalHours} س</b>
                        </div>
                        <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="block text-[10.5px] opacity-75 font-bold">أيام الحضور المسجّلة</span>
                            <b class="num-mono text-lg font-black text-emerald-700">${att.daysPresent} يوم</b>
                        </div>
                        <div class="p-3 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <span class="block text-[10.5px] opacity-75 font-bold">الفرق عن المعيار (${att.standardUnits})</span>
                            <b class="num-mono text-lg font-black ${att.diffFromStd >= 0 ? 'text-emerald-700' : 'text-rose-600'}">${att.diffFromStd >= 0 ? '+' : ''}${att.diffFromStd} ${att.unitLabel}</b>
                        </div>
                        <div class="p-3 rounded-xl border ${missingCount > 0 ? 'border-rose-400 bg-rose-50/70' : ''}" style="${missingCount > 0 ? '' : 'background:var(--card-elevated);border-color:var(--border-col);'}">
                            <span class="block text-[10.5px] opacity-75 font-bold">البصمات الناقصة</span>
                            <b class="num-mono text-lg font-black ${missingCount > 0 ? 'text-rose-600' : 'text-emerald-700'}">${missingCount}</b>
                        </div>
                    </div>

                    <div class="space-y-1">
                        <div class="flex items-center justify-between text-[11px] font-black">
                            <span>نسبة إنجاز الدوام الشهري (${att.effectiveWorked} / ${att.standardUnits} ${att.unitLabel})</span>
                            <span class="num-mono text-sky-700">${att.pctStd}%</span>
                        </div>
                        <div class="v86-bar-track"><div class="v86-bar-fill" style="width:${att.pctStd}%;background:${att.pctStd>=95?'#10b981':(att.pctStd>=75?'#0284c7':'#f59e0b')};"></div></div>
                    </div>

                    <div class="v87-sticky-tbl-wrap">
                        <table class="w-full text-xs text-center">
                            <thead>
                                <tr>
                                    <th class="p-2">التاريخ</th>
                                    <th class="p-2">اليوم</th>
                                    <th class="p-2">وقت الدخول</th>
                                    <th class="p-2">وقت الانصراف</th>
                                    <th class="p-2">ساعات اليوم</th>
                                    <th class="p-2">حالة البصمة</th>
                                    <th class="p-2">إجراء</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${!att.dayRows.length
                                    ? `<tr><td colspan="7" class="p-6 font-bold opacity-75">لم يتم رفع سجل البصمات اليومية لشهر (${esc(att.activeMonth)}) بعد؛ ساعاتك المسجّلة بالمسير: <b class="num-mono">${p.workedUnits} ${p.unitLabel}</b>.</td></tr>`
                                    : att.dayRows.map(dr => `
                                        <tr class="${dr.isMissing ? 'bg-rose-50/80' : ''}">
                                            <td class="p-2 num-mono font-bold">${esc(dr.date)}</td>
                                            <td class="p-2 font-bold">${esc(dr.weekday)}</td>
                                            <td class="p-2 num-mono font-black ${dr.inTime==='—' ? 'text-rose-600' : 'text-emerald-700'}">${esc(dr.inTime)}</td>
                                            <td class="p-2 num-mono font-black ${dr.outTime==='—' ? 'text-rose-600' : 'text-sky-700'}">${esc(dr.outTime)}</td>
                                            <td class="p-2 num-mono font-black">${dr.hours} س</td>
                                            <td class="p-2">
                                                ${dr.isMissing
                                                    ? `<span class="v87-stage-pill v87-st-red">⚠️ بصمة ناقصة — راجع الإدارة</span>`
                                                    : (dr.isNightShift
                                                        ? `<span class="v87-stage-pill v87-st-purple">🌙 وردية ليلية</span>`
                                                        : `<span class="v87-stage-pill v87-st-green">✅ مكتملة</span>`)
                                                }
                                            </td>
                                            <td class="p-2">
                                                ${dr.isMissing
                                                    ? `<button type="button" onclick="openV88MissingPunchRequest('${esc(dr.date)}')" class="btn-lux btn-basma-advance !py-0.5 !px-2.5 !text-[10.5px]">📩 طلب تصحيح</button>`
                                                    : '—'
                                                }
                                            </td>
                                        </tr>
                                    `).join("")
                                }
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        } else if (window.v88EssActiveTab === "payroll") {
            tabContentHtml = `
                <div class="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                    <div class="md:col-span-6 lux-card p-4 space-y-2.5">
                        <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                            <h4 class="font-title font-black text-sm text-sky-700">💰 تفصيل الراتب الشهري (${esc(att.activeMonth)})</h4>
                            <button type="button" onclick="generateLuxuryPayslipCard('${esc(emp.id)}')" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]"><span>📄 تحميل كشف PNG</span></button>
                        </div>
                        <div class="space-y-2">
                            <div class="flex justify-between p-2 rounded-lg" style="background:var(--card-elevated);"><span>الراتب الأساسي (${p.standardUnits} ${p.unitLabel}):</span><b class="num-mono">${p.base.toLocaleString()} ${esc(cur)}</b></div>
                            <div class="flex justify-between p-2 rounded-lg" style="background:var(--card-elevated);"><span>أجر الـ ${p.unitLabel} العادية | الإضافي (1.5x):</span><b class="num-mono">${p.unitRate.toLocaleString()} | ${p.overtimeRate.toLocaleString()} ${esc(cur)}</b></div>
                            <div class="flex justify-between p-2 rounded-lg" style="background:var(--card-elevated);"><span>الدوام الفعلي المحتسب بالمسير:</span><b class="num-mono text-sky-700">${p.workedUnits} ${p.unitLabel}</b></div>
                            <div class="flex justify-between p-2 rounded-lg bg-emerald-50 text-emerald-900"><span>ساعات الإضافي (+${p.overtimeUnits} ${p.unitLabel}) والمكافآت:</span><b class="num-mono">+${(p.overtimePay + p.bonus).toLocaleString()} ${esc(cur)}</b></div>
                            <div class="flex justify-between p-2 rounded-lg bg-rose-50 text-rose-900"><span>حسم نقص الساعات / الإجازات الزائدة:</span><b class="num-mono">-${p.shortageDed.toLocaleString()} ${esc(cur)}</b></div>
                            <div class="flex justify-between p-2 rounded-lg bg-rose-50 text-rose-900"><span>إجمالي السلف والخصومات وأقساط الشهر:</span><b class="num-mono">-${p.manualDed.toLocaleString()} ${esc(cur)}</b></div>
                            <div class="flex justify-between p-3 rounded-xl bg-sky-900 text-white text-sm font-black"><span>💵 صافي الراتب المستحق:</span><b class="num-mono text-amber-300">${p.netSalary.toLocaleString()} ${esc(cur)}</b></div>
                        </div>
                    </div>

                    <div class="md:col-span-6 lux-card p-4 space-y-2.5">
                        <h4 class="font-title font-black text-sm text-sky-700 pb-2 border-b" style="border-color:var(--border-col);">🧾 سجل السلف والمكافآت والأقساط (${myFinLogs.length})</h4>
                        ${loanInfo.totalRemaining > 0 ? `<div class="p-2.5 rounded-xl bg-amber-50 border border-amber-400 font-black text-amber-900">📅 لديك سلفة مقسّطة نشطة: القسط الشهري <span class="num-mono">${loanInfo.monthlyInstallment.toLocaleString()}</span> | المتبقي الكلي <span class="num-mono">${loanInfo.totalRemaining.toLocaleString()} ${esc(cur)}</span></div>` : ''}
                        ${!myFinLogs.length
                            ? `<div class="p-6 text-center opacity-70 font-bold">لا توجد حركات مالية (سلف أو مكافآت) مسجّلة حالياً.</div>`
                            : `<div class="space-y-1.5 max-h-64 overflow-y-auto">${myFinLogs.slice(0, 20).map(lg => `
                                <div class="p-2.5 rounded-xl border flex items-center justify-between gap-2" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div><b>${esc(lg.type)}</b> ${lg.note ? '— ' + esc(lg.note) : ''}<div class="text-[10px] opacity-70 num-mono">${esc(lg.time || '')}</div></div>
                                    <b class="num-mono ${lg.type==='إضافي'?'text-emerald-700':'text-rose-600'}">${lg.type==='إضافي'?'+':'-'}${Number(lg.amount||0).toLocaleString()} ${esc(lg.unit || cur)}</b>
                                </div>`).join("")}</div>`
                        }
                    </div>
                </div>
            `;
        } else if (window.v88EssActiveTab === "requests") {
            tabContentHtml = `
                <div class="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                    <div class="md:col-span-5 lux-card p-4 space-y-3">
                        <h4 class="font-title font-black text-sm text-sky-700 pb-2 border-b" style="border-color:var(--border-col);">📝 تقديم طلب إلكتروني للإدارة</h4>
                        <div>
                            <label class="block font-extrabold mb-1">نوع الطلب:</label>
                            <select id="v87_essReqType" onchange="toggleV87EssReqFields()" class="w-full lux-input font-extrabold">
                                <option value="إجازة">🌴 طلب إجازة (يومي / ساعي)</option>
                                <option value="سلفة">💳 طلب سلفة مالية</option>
                                <option value="تصحيح بصمة">🕒 طلب تصحيح بصمة ناقصة</option>
                                <option value="شهادة عمل / بيان راتب">📄 طلب شهادة عمل / بيان راتب</option>
                            </select>
                        </div>
                        <div id="v87_essLeaveFields" class="grid grid-cols-2 gap-2">
                            <div><label class="block font-bold mb-1">النمط:</label><select id="v87_essLvMode" class="w-full lux-input font-bold"><option value="يومي">يومي</option><option value="ساعي">ساعي</option></select></div>
                            <div><label class="block font-bold mb-1">المدة:</label><input type="number" id="v87_essLvAmt" step="0.5" min="0.5" value="1" class="w-full lux-input num-mono text-center font-black"></div>
                        </div>
                        <div id="v87_essAdvFields" class="hidden">
                            <label class="block font-bold mb-1">المبلغ المطلوب (${esc(cur)}):</label>
                            <input type="number" id="v87_essAdvAmt" min="1" step="1000" placeholder="أدخل المبلغ..." class="w-full lux-input num-mono text-center font-black">
                        </div>
                        <div id="v87_essPunchFields" class="hidden grid grid-cols-2 gap-2">
                            <div><label class="block font-bold mb-1">تاريخ البصمة الناقصة:</label><input type="date" id="v87_essPunchDate" value="${att.missingDaysList[0]?.date || new Date().toISOString().slice(0,10)}" class="w-full lux-input num-mono"></div>
                            <div><label class="block font-bold mb-1">الوقت الفعلي (دخول/خروج):</label><input type="text" id="v87_essPunchTime" placeholder="مثال: خروج 17:00" class="w-full lux-input text-center font-bold"></div>
                        </div>
                        <div>
                            <label class="block font-bold mb-1">السبب / التوضيح:</label>
                            <input type="text" id="v87_essReqReason" placeholder="اكتب السبب أو التفاصيل..." class="w-full lux-input">
                        </div>
                        <button type="button" onclick="submitV87EssRequest()" class="w-full btn-lux btn-azure-primary !py-2.5"><span>📤 إرسال الطلب للإدارة</span></button>
                    </div>

                    <div class="md:col-span-7 lux-card p-4 space-y-3">
                        <div class="flex items-center justify-between pb-2 border-b" style="border-color:var(--border-col);">
                            <h4 class="font-title font-black text-sm text-sky-700">📋 متابعة طلباتي (${myReqs.length})</h4>
                            <span class="v87-stage-pill v87-st-purple">🌴 المتبقي المأجور: ${p.remainingLeaveDays} / 15 يوم</span>
                        </div>
                        ${!myReqs.length
                            ? `<div class="p-6 text-center opacity-70 font-bold">لم تقدّم أي طلبات بعد.</div>`
                            : `<div class="space-y-2 max-h-72 overflow-y-auto">${myReqs.map(r => `
                                <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    <div>
                                        <div class="font-black">${esc(r.type)} — ${esc(r.details)}</div>
                                        <div class="text-[10.5px] opacity-75">${esc(r.createdAt)} ${r.reason ? ' | ' + esc(r.reason) : ''}</div>
                                        ${r.deptNote ? `<div class="text-[10px] font-bold opacity-80">القسم: ${esc(r.deptNote)}</div>` : ''}
                                        ${r.hrNote ? `<div class="text-[10.5px] font-bold text-sky-700 mt-0.5">رد الإدارة: ${esc(r.hrNote)}</div>` : ''}
                                    </div>
                                    <span class="v87-stage-pill ${r.status==='معتمد'?'v87-st-green':(r.status==='مرفوض'?'v87-st-red':'v87-st-amber')}">${esc(r.status)}</span>
                                </div>`).join("")}</div>`
                        }
                        ${myLeaveLogs.length ? `
                        <div class="pt-2 border-t" style="border-color:var(--border-col);">
                            <div class="font-black text-purple-700 mb-1.5">🌴 سجل إجازاتي المسجّلة (${myLeaveLogs.length}):</div>
                            <div class="space-y-1 max-h-32 overflow-y-auto">${myLeaveLogs.slice(0, 8).map(lv => `<div class="text-[11px] p-1.5 rounded bg-purple-50/60 flex justify-between"><span>${esc(lv.mode)} (${lv.amount}) — ${esc(lv.reason || '')}</span><span class="num-mono opacity-75">${esc(lv.time || '')}</span></div>`).join("")}</div>
                        </div>` : ''}
                    </div>
                </div>
            `;
        } else {
            tabContentHtml = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div class="lux-card p-4 space-y-2.5">
                        <h4 class="font-title font-black text-sm text-sky-700 pb-2 border-b" style="border-color:var(--border-col);">👤 بياناتي الوظيفية والامتثال</h4>
                        <div class="grid grid-cols-2 gap-2">
                            <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">القسم والاختصاص:</span><b>${esc(emp.mainDept)} — ${esc(emp.subDept||'')}</b></div>
                            <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">نظام الدوام والوردية:</span><b>${esc(emp.shift||'دوام كامل')} (${p.calcMode})</b></div>
                            <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">تاريخ التعيين ومدة الخدمة:</span><b class="num-mono">${esc(emp.hireDate||'—')} (${calcService(emp.hireDate, emp.endDate)})</b></div>
                            <div class="p-2.5 rounded-xl border" style="background:var(--card-elevated);border-color:var(--border-col);"><span class="block opacity-70">البصمة والتأمينات:</span><b>${emp.biometricRegistered!==false?'✅ مسجل بصمة':'⚠️ غير مسجل'} | ${emp.socialSecRegistered?'🛡️ مؤمّن':'—'}</b></div>
                        </div>
                        <h5 class="font-black text-sky-800 pt-2">📈 سجل التقييمات والترقيات (${myRevs.length} تقييم | ${myPromos.length} ترقية):</h5>
                        ${!myRevs.length && !myPromos.length ? `<div class="opacity-70 font-bold">لا توجد تقييمات أو ترقيات مسجّلة بعد.</div>` : `
                            <div class="space-y-1.5 max-h-48 overflow-y-auto">
                                ${myRevs.map(r => `<div class="p-2 rounded-lg border flex justify-between" style="background:var(--card-elevated);border-color:var(--border-col);"><span>${esc(r.cycleType)} — <b>${esc(r.decision)}</b></span><b class="num-mono text-sky-700">${r.totalScore}%</b></div>`).join("")}
                                ${myPromos.map(pr => `<div class="p-2 rounded-lg border flex justify-between bg-emerald-50/60"><span>🎖️ ${esc(pr.type)}: ${esc(pr.fromVal)} ← ${esc(pr.toVal)}</span><span class="num-mono">${esc(pr.date)}</span></div>`).join("")}
                            </div>`}
                    </div>

                    <div class="lux-card p-4 space-y-2.5">
                        <h4 class="font-title font-black text-sm text-sky-700 pb-2 border-b" style="border-color:var(--border-col);">🎓 شهاداتي التدريبية وسجل الشكر والانضباط</h4>
                        <div class="font-black text-emerald-700">🏅 الدورات والشهادات (${myTr.length}):</div>
                        ${!myTr.length ? `<div class="opacity-70 font-bold">لا توجد شهادات تدريبية مسجّلة حالياً.</div>` : `
                            <div class="space-y-1.5 max-h-40 overflow-y-auto">${myTr.map(tr => `<div class="p-2 rounded-lg border flex justify-between" style="background:var(--card-elevated);border-color:var(--border-col);"><span>${esc(tr.courseTitle)}</span><span class="num-mono text-[10.5px]">انتهاء: ${esc(tr.expiryDate||'دائمة')}</span></div>`).join("")}</div>`}
                        <div class="font-black text-sky-800 pt-2">📜 كتب الشكر والتنبيهات (${myDiscLogs.length}):</div>
                        ${!myDiscLogs.length ? `<div class="opacity-70 font-bold">سجل انضباطي نظيف — لا توجد ملاحظات.</div>` : `
                            <div class="space-y-1.5 max-h-36 overflow-y-auto">${myDiscLogs.map(dl => `<div class="p-2 rounded-lg border flex justify-between" style="background:var(--card-elevated);border-color:var(--border-col);"><span><b>${esc(dl.type)}</b>: ${esc(dl.reason || '')}</span><span class="num-mono text-[10.5px]">${esc(dl.date || '')}</span></div>`).join("")}</div>`}
                    </div>
                </div>
            `;
        }

        let host = document.getElementById("v87EssPortalScreen");
        if (!host) {
            document.body.insertAdjacentHTML("beforeend", `<div id="v87EssPortalScreen"></div>`);
            host = document.getElementById("v87EssPortalScreen");
        }
        host.innerHTML = `
            <div class="max-w-5xl mx-auto space-y-3.5">
                <div class="v87-ess-hero flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-white/15 border border-amber-300/60">👤 بوابة الخدمة الذاتية للموظف (ESS) — ${esc(comp.name)}</span>
                        <h2 class="font-title text-xl font-black mt-1.5">أهلاً بك، ${esc(emp.name)} (#${esc(emp.id)})</h2>
                        <p class="text-xs opacity-85 mt-0.5">القسم: ${esc(emp.mainDept)} — ${esc(emp.subDept || '')} | التعيين: <span class="num-mono">${esc(emp.hireDate || '—')}</span> | الحالة: ${getStatus(emp.endDate)}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="refreshV88EssCloudData()" class="btn-lux btn-dark-lux !py-1.5 !px-3 !text-xs"><span>🔄 تحديث بياناتي</span></button>
                        <button type="button" onclick="generateLuxuryPayslipCard('${esc(emp.id)}')" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs"><span>📄 كشف راتبي</span></button>
                        <button type="button" onclick="closeV87EssPortal()" class="btn-lux btn-crimson-lux !py-1.5 !px-3.5 !text-xs"><span>خروج ✕</span></button>
                    </div>
                </div>

                ${missingCount > 0 ? `
                <div class="v88-missing-alert-box space-y-2">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="text-sm font-black">⚠️ تنبيه هام: يوجد لديك (${missingCount}) بصمة ناقصة خلال شهر ${esc(att.activeMonth)}!</div>
                        <button type="button" onclick="openV88MissingPunchRequest('${esc(missingDatesSummary)}')" class="btn-lux btn-crimson-lux !py-1 !px-3.5 !text-xs"><span>📩 إرسال طلب تصحيح بصمة للإدارة</span></button>
                    </div>
                    <p class="text-xs font-extrabold leading-relaxed">
                        يرجى مراجعة <b>إدارة الموارد البشرية (HR)</b> بأقرب وقت لتصحيح البصمات الناقصة (دخول بدون خروج أو خروج بدون دخول) تجنّباً لأي نقص في احتساب ساعات دوامك وراتبك الشهري.
                    </p>
                    <div class="flex flex-wrap gap-1.5 pt-1">
                        ${att.missingDaysList.map(m => `<span class="v88-missing-date-chip">📅 ${esc(m.weekday)} ${esc(m.date)} — ${esc(m.whatMissing)} (دخول: ${esc(m.inTime)} | خروج: ${esc(m.outTime)})</span>`).join("")}
                    </div>
                </div>` : (att.hasMonthlyRecord ? `
                <div class="v88-ok-att-box flex flex-wrap items-center justify-between gap-2 text-xs font-black">
                    <span>✅ ممتاز! جميع بصمات الدخول والانصراف المسجّلة لديك خلال شهر (${esc(att.activeMonth)}) مكتملة بدون أي نواقص.</span>
                    <span class="num-mono">إجمالي ساعاتك: ${att.totalHours} ساعة (${att.daysPresent} يوم)</span>
                </div>` : '')}

                <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div class="lux-card p-3 border-r-4 border-r-sky-500">
                        <span class="block opacity-75 font-bold">🕒 ساعات الدوام (${esc(att.activeMonth)})</span>
                        <b class="text-lg num-mono font-black text-sky-700">${att.totalHours} ساعة</b>
                        <span class="block text-[10.5px] opacity-75">المعيار: ${att.standardUnits} ${att.unitLabel} (${att.diffFromStd >= 0 ? '+' : ''}${att.diffFromStd})</span>
                    </div>
                    <div class="lux-card p-3 border-r-4 border-r-emerald-500">
                        <span class="block opacity-75 font-bold">💰 صافي الراتب الحالي</span>
                        <b class="text-lg num-mono font-black text-emerald-700">${p.netSalary.toLocaleString()} ${esc(cur)}</b>
                        <span class="block text-[10.5px] opacity-75">الأساسي: ${p.base.toLocaleString()} ${esc(cur)}</span>
                    </div>
                    <div class="lux-card p-3 border-r-4 border-r-rose-500">
                        <span class="block opacity-75 font-bold">💳 السلف والأقساط</span>
                        <b class="text-lg num-mono font-black text-rose-600">${p.manualDed.toLocaleString()} ${esc(cur)}</b>
                        <span class="block text-[10.5px] opacity-75">أقساط متبقية: ${loanInfo.totalRemaining.toLocaleString()}</span>
                    </div>
                    <div class="lux-card p-3 border-r-4 border-r-purple-500">
                        <span class="block opacity-75 font-bold">🌴 رصيد الإجازات المأجورة</span>
                        <b class="text-lg num-mono font-black text-purple-700">${p.remainingLeaveDays} / 15 يوم</b>
                        <span class="block text-[10.5px] opacity-75">المستهلك هذا العام: ${p.usedLeaveDays} يوم</span>
                    </div>
                </div>

                <div class="v88-ess-tabs-bar">
                    <button type="button" onclick="setV88EssTab('attendance')" class="v88-ess-tab-btn ${window.v88EssActiveTab==='attendance'?'is-active':''}">🕒 الدوام والبصمات ${missingCount>0?`(${missingCount} ⚠️)`:''}</button>
                    <button type="button" onclick="setV88EssTab('payroll')" class="v88-ess-tab-btn ${window.v88EssActiveTab==='payroll'?'is-active':''}">💰 الراتب والمستحقات</button>
                    <button type="button" onclick="setV88EssTab('requests')" class="v88-ess-tab-btn ${window.v88EssActiveTab==='requests'?'is-active':''}">📝 الطلبات والإجازات (${myReqs.length})</button>
                    <button type="button" onclick="setV88EssTab('profile')" class="v88-ess-tab-btn ${window.v88EssActiveTab==='profile'?'is-active':''}">🏅 ملفي والتقييم والتدريب</button>
                </div>

                <div>${tabContentHtml}</div>
            </div>
        `;
    };

    window.toggleV87EssReqFields = function() {
        const t = document.getElementById("v87_essReqType")?.value || "إجازة";
        document.getElementById("v87_essLeaveFields")?.classList.toggle("hidden", t !== "إجازة");
        document.getElementById("v87_essAdvFields")?.classList.toggle("hidden", t !== "سلفة");
        document.getElementById("v87_essPunchFields")?.classList.toggle("hidden", t !== "تصحيح بصمة");
    };

    window.submitV87EssRequest = async function() {
        const comp = ensureV87StrategicData();
        const emp = (comp.employees || []).find(e => String(e.id) === String(window.v87EssLoggedEmpId));
        if (!emp) return;
        const type = document.getElementById("v87_essReqType")?.value || "إجازة";
        const reason = (document.getElementById("v87_essReqReason")?.value || "").trim();
        let details = "", amount = 0, leaveMode = "", leaveAmount = 0;

        if (type === "إجازة") {
            leaveMode = document.getElementById("v87_essLvMode")?.value || "يومي";
            leaveAmount = Number(document.getElementById("v87_essLvAmt")?.value) || 0;
            if (leaveAmount <= 0) { alert("يرجى إدخال مدة الإجازة!"); return; }
            details = `${leaveAmount} ${leaveMode === 'ساعي' ? 'ساعة' : 'يوم'}`;
        } else if (type === "سلفة") {
            amount = Number(document.getElementById("v87_essAdvAmt")?.value) || 0;
            if (amount <= 0) { alert("يرجى إدخال مبلغ السلفة المطلوب!"); return; }
            details = `${amount.toLocaleString()} ${emp.currency || 'ل.س قديم'}`;
        } else if (type === "تصحيح بصمة") {
            const pDate = (document.getElementById("v87_essPunchDate")?.value || "").trim();
            const pTime = (document.getElementById("v87_essPunchTime")?.value || "").trim();
            if (!pDate) { alert("يرجى تحديد تاريخ البصمة الناقصة!"); return; }
            details = `تاريخ ${pDate}${pTime ? ' — ' + pTime : ''}`;
        } else {
            details = "طلب رسمي لشهادة عمل / بيان راتب";
        }

        comp.essRequests.unshift({
            id: "ess_" + Date.now(),
            empId: emp.id,
            empName: emp.name,
            mainDept: emp.mainDept,
            subDept: emp.subDept || "",
            type, details, amount, leaveMode, leaveAmount, reason,
            status: "بانتظار توصية القسم",
            deptNote: "",
            hrNote: "",
            createdAt: new Date().toISOString().slice(0, 10),
            resolvedAt: ""
        });
        await persistData();
        window.renderV87EssPortalBody();
        showToast("📤 تم إرسال طلبك بنجاح إلى رئيس القسم وإدارة الموارد البشرية");
    };

    window.closeV87EssPortal = function() {
        window.v87EssLoggedEmpId = null;
        document.getElementById("v87EssPortalScreen")?.remove();
    };

    // -------------------- (و) صفحة التقديم الخارجية للوظائف (?apply=1&job=...) — محصورة بالشاغر + بطاقة معلومات + إغلاق لطيف --------------------
    window.openV87PublicApplyScreen = function(preJobId = "") {
        const comp = ensureV87StrategicData();
        const allJobs = comp?.atsJobs || [];
        const openJobs = allJobs.filter(j => !isJobClosedOrExpiredV88(j));
        const depts = Object.keys(comp?.departments || {});
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const lockedId = String(preJobId || "").trim();
        const lockedJob = lockedId ? allJobs.find(j => String(j.id) === lockedId) : null;

        document.getElementById("v87PublicApplyScreen")?.remove();

        // الحالة 1: الرابط مخصّص لشاغر محدد والشاغر مغلق أو منتهي أو غير موجود
        if (lockedId && (!lockedJob || isJobClosedOrExpiredV88(lockedJob))) {
            const jobNameTxt = lockedJob ? `«${esc(lockedJob.title)}»` : "هذا الشاغر الوظيفي";
            document.body.insertAdjacentHTML("beforeend", `
                <div id="v87PublicApplyScreen">
                    <div class="max-w-xl mx-auto mt-10 v88-closed-job-card space-y-4">
                        <div class="flex justify-center"><span class="basma-oval-emblem">${BASMA_OVAL_FP_SVG}</span></div>
                        <span class="v87-stage-pill v87-st-amber">💐 شكراً لزيارتك واهتمامك</span>
                        <h2 class="font-title text-xl font-black text-sky-900">انتهى التقديم على شاغر ${jobNameTxt}</h2>
                        <p class="text-sm font-bold leading-relaxed opacity-90">
                            أهلاً بك في <b>${esc(comp?.name || 'منصة بصمة')}</b> 🤍<br>
                            نعتذر منك بلطف، لقد اكتمل استقبال الطلبات وانتهت فترة التقديم على شاغر <b>${jobNameTxt}</b> في الوقت الحالي.
                        </p>
                        <div class="p-4 rounded-2xl border border-sky-200 bg-sky-50/70 text-xs font-extrabold text-sky-950 leading-relaxed">
                            نقدّر وقتك وطموحك وشغفك بالانضمام إلى فريقنا؛ أبوابنا تبقى دائماً مفتوحة للكفاءات المميزة في الفرص القادمة.
                            نتمنى لك كل التوفيق والنجاح والتألّق في مسيرتك المهنية! 🌟
                        </div>
                        ${openJobs.length ? `
                        <div class="pt-3 border-t space-y-2.5 text-right" style="border-color:var(--border-col);">
                            <div class="text-xs font-black text-sky-800 text-center">✨ توجد شواغر أخرى متاحة حالياً قد تناسب مهاراتك:</div>
                            <div class="space-y-2">
                                ${openJobs.map(oj => `
                                    <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                        <div class="text-xs">
                                            <b class="text-sky-800">${esc(oj.title)}</b>
                                            <div class="text-[10.5px] opacity-75">🏢 ${esc(oj.mainDept)} • 🕒 ${esc(oj.shift)}${oj.location ? ' • 📍 ' + esc(oj.location) : ''}</div>
                                        </div>
                                        <button type="button" onclick="openV87PublicApplyScreen('${esc(oj.id)}')" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>التقديم على هذا الشاغر ⬅️</span></button>
                                    </div>
                                `).join("")}
                            </div>
                        </div>` : ''}
                        <div class="pt-2">
                            <button type="button" onclick="document.getElementById('v87PublicApplyScreen').remove()" class="btn-lux btn-dark-lux !py-1.5 !px-5 !text-xs"><span>إغلاق الصفحة</span></button>
                        </div>
                    </div>
                </div>
            `);
            return;
        }

        // الحالة 2: الرابط مخصّص لشاغر مفتوح (محصور بالشاغر فقط مع بطاقة تفاصيله الكاملة) أو رابط عام
        const isLockedOpen = Boolean(lockedJob);
        const jobDetailsCard = isLockedOpen ? `
            <div class="v88-job-hero-card space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="px-3 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/25 border border-emerald-300/70">🟢 شاغر مفتوح للتقديم الآن</span>
                    ${lockedJob.deadline ? `<span class="text-[11px] font-black text-amber-200">⏳ آخر موعد: <span class="num-mono">${esc(lockedJob.deadline)}</span></span>` : ''}
                </div>
                <div>
                    <h2 class="font-title text-xl font-black">${esc(lockedJob.title)}</h2>
                    <p class="text-xs opacity-85 mt-0.5">${esc(comp?.name || 'منصة بصمة')} — قسم ${esc(lockedJob.mainDept)}${lockedJob.subDept ? ' (' + esc(lockedJob.subDept) + ')' : ''}</p>
                </div>
                <div class="v88-job-meta-grid">
                    <div class="v88-job-meta-pill">🏢 القسم: ${esc(lockedJob.mainDept)}</div>
                    <div class="v88-job-meta-pill">🕒 الوردية: ${esc(lockedJob.shift || 'دوام كامل')}</div>
                    <div class="v88-job-meta-pill">👥 العدد المطلوب: ${lockedJob.neededCount || 1}</div>
                    ${lockedJob.location ? `<div class="v88-job-meta-pill">📍 الموقع: ${esc(lockedJob.location)}</div>` : ''}
                    ${lockedJob.salaryRange ? `<div class="v88-job-meta-pill">💰 الراتب: ${esc(lockedJob.salaryRange)}</div>` : ''}
                </div>
                ${lockedJob.description ? `<div class="text-xs bg-white/10 rounded-xl p-2.5 leading-relaxed"><b class="text-amber-200">📝 الوصف والمهام:</b> ${esc(lockedJob.description)}</div>` : ''}
                ${lockedJob.requirements ? `<div class="text-xs bg-white/10 rounded-xl p-2.5 leading-relaxed"><b class="text-sky-200">✅ الشروط والمؤهلات:</b> ${esc(lockedJob.requirements)}</div>` : ''}
                ${lockedJob.benefits ? `<div class="text-xs bg-white/10 rounded-xl p-2.5 leading-relaxed"><b class="text-emerald-200">🎁 المزايا المقدّمة:</b> ${esc(lockedJob.benefits)}</div>` : ''}
            </div>
        ` : '';

        document.body.insertAdjacentHTML("beforeend", `
            <div id="v87PublicApplyScreen">
                <div class="max-w-2xl mx-auto mt-4 lux-card p-5 md:p-6 space-y-4 border-2 border-sky-500 text-right">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color:var(--border-col);">
                        <div class="flex items-center gap-2.5">
                            <span class="basma-oval-emblem sm-emblem">${BASMA_OVAL_FP_SVG}</span>
                            <div>
                                <div class="text-base font-black text-sky-800">${isLockedOpen ? '🎯 طلب توظيف: ' + esc(lockedJob.title) : '🎯 بوابة التوظيف — ' + esc(comp?.name || 'منصة بصمة')}</div>
                                <div class="text-[11px] font-bold opacity-75">أهلاً بك! يرجى تعبئة بياناتك بدقة ليصل طلبك مباشرة إلى إدارة الموارد البشرية</div>
                            </div>
                        </div>
                        <button type="button" onclick="document.getElementById('v87PublicApplyScreen').remove()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-xs">✕ إغلاق</button>
                    </div>

                    ${jobDetailsCard}

                    <div id="v87PubApplyForm" class="space-y-3 text-xs">
                        ${isLockedOpen
                            ? `<input type="hidden" id="v87_pubJob" value="${esc(lockedJob.id)}">`
                            : `<div>
                                <label class="block font-extrabold mb-1">📋 اختر الشاغر المطلوب:</label>
                                <select id="v87_pubJob" class="w-full lux-input font-extrabold">
                                    ${openJobs.length
                                        ? openJobs.map(j => `<option value="${esc(j.id)}">${esc(j.title)} — قسم ${esc(j.mainDept)} (${esc(j.shift)})</option>`).join("")
                                        : `<option value="">تقديم طلب توظيف عام (قائمة الانتظار)</option>`
                                    }
                                </select>
                               </div>
                               ${!openJobs.length ? `<div><label class="block font-bold mb-1">القسم المطلوب:</label><select id="v87_pubDept" class="w-full lux-input font-bold">${depts.map(d => `<option value="${esc(d)}">${esc(d)}</option>`).join("")}</select></div>` : ''}`
                        }

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            <div><label class="block font-extrabold mb-1">👤 الاسم الثلاثي الكامل *:</label><input type="text" id="v87_pubName" placeholder="اكتب اسمك الثلاثي الكامل..." class="w-full lux-input font-bold"></div>
                            <div><label class="block font-extrabold mb-1">📱 رقم الهاتف (واتساب) *:</label><input type="text" id="v87_pubPhone" placeholder="09XXXXXXXX" class="w-full lux-input num-mono text-center font-bold"></div>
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

                        <div><label class="block font-extrabold mb-1">🛠️ الخبرات العملية السابقة والمهارات:</label><textarea id="v87_pubExp" rows="3" placeholder="اذكر أماكن عملك السابقة، مهاراتك، وأي شهادات مهنية أو صحية لديك..." class="w-full lux-input"></textarea></div>
                        <div><label class="block font-bold mb-1">💬 نبذة قصيرة عنك أو ملاحظات إضافية (اختياري):</label><input type="text" id="v87_pubNote" placeholder="أي معلومة إضافية تحب مشاركتها مع الإدارة..." class="w-full lux-input"></div>

                        <button type="button" onclick="submitV87PublicApplication()" class="w-full btn-lux btn-azure-primary !py-3 !text-sm"><span>📤 إرسال طلب التوظيف الآن</span></button>
                    </div>
                </div>
            </div>
        `);
    };

    window.submitV87PublicApplication = async function() {
        const comp = ensureV87StrategicData();
        const name = (document.getElementById("v87_pubName")?.value || "").trim();
        const phone = (document.getElementById("v87_pubPhone")?.value || "").trim();
        const addr = (document.getElementById("v87_pubAddr")?.value || "").trim();
        if (!name || !phone) { alert("يرجى إدخال الاسم الثلاثي الكامل ورقم الهاتف!"); return; }
        const jobId = document.getElementById("v87_pubJob")?.value || "";
        const job = (comp.atsJobs || []).find(j => String(j.id) === String(jobId));
        if (job && isJobClosedOrExpiredV88(job)) {
            window.openV87PublicApplyScreen(job.id);
            return;
        }
        const mainDept = job?.mainDept || document.getElementById("v87_pubDept")?.value || Object.keys(comp.departments || {})[0] || "عام";
        const refCode = "ATS-" + String(Date.now()).slice(-5);

        comp.atsApplicants.unshift({
            id: "app_" + Date.now(),
            jobId: job?.id || "",
            jobTitle: job?.title || "تقديم عام",
            mainDept,
            subDept: job?.subDept || (comp.departments?.[mainDept]?.[0] || "عام"),
            name, phone,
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
            notes: ((document.getElementById("v87_pubNote")?.value || "").trim() ? (document.getElementById("v87_pubNote").value.trim() + " — ") : "") + `تقديم إلكتروني (${refCode})`,
            stage: "جديد",
            interviewScore: 0,
            interviewNote: "",
            appliedAt: new Date().toISOString().slice(0, 10),
            convertedEmpId: ""
        });
        await pushToCloud(true);
        safeSaveAppDataToLocalStorage();
        const box = document.getElementById("v87PubApplyForm");
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        if (box) {
            box.innerHTML = `
                <div class="p-6 text-center space-y-3">
                    <div class="text-5xl">🎉</div>
                    <h4 class="font-title font-black text-lg text-emerald-700">تم استلام طلبك بنجاح!</h4>
                    <p class="font-bold text-sm">شكراً جزيلاً لك <b>${esc(name)}</b> على تقديمك لشاغر <b>${esc(job?.title || 'التوظيف العام')}</b>.</p>
                    <div class="inline-block px-4 py-1.5 rounded-full bg-sky-100 border border-sky-300 text-sky-900 font-black">رقم الطلب المرجعي: <span class="num-mono">${refCode}</span></div>
                    <p class="text-xs opacity-80 leading-relaxed">سيتولى فريق الموارد البشرية في <b>${esc(comp.name)}</b> مراجعة ملفك والتواصل معك عبر هاتفك المسجّل عند التطابق. نتمنى لك كل التوفيق! 💐</p>
                </div>
            `;
        }
    };

    // -------------------- (ز) توصيات رئيس القسم لطلبات موظفي قسمه + زر بوابة الموظف في شاشة الدخول --------------------
    function injectDeptHeadEssRequestsBoxV87() {
        if (sessionRole !== "dept_head" || !sessionDept) return;
        const page = document.getElementById("dhIsolatedListPage");
        if (!page) return;
        const comp = ensureV87StrategicData();
        const deptReqs = (comp.essRequests || []).filter(r => r.mainDept === sessionDept && r.status === "بانتظار توصية القسم");
        let host = document.getElementById("v87DhEssHost");
        if (!deptReqs.length) { host?.remove(); return; }
        if (!host) {
            page.insertAdjacentHTML("afterbegin", `<div id="v87DhEssHost" class="lux-card p-3.5 border-r-4 border-r-sky-500 space-y-2 text-xs"></div>`);
            host = document.getElementById("v87DhEssHost");
        }
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        host.innerHTML = `
            <div class="font-black text-sky-800">📲 طلبات الخدمة الذاتية من موظفي قسمك بانتظار توصيتك (${deptReqs.length}):</div>
            ${deptReqs.map(r => `
                <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2" style="background:var(--card-elevated);border-color:var(--border-col);">
                    <div><b>${esc(r.empName)} (#${esc(r.empId)})</b> — <b>${esc(r.type)}</b> (${esc(r.details)})${r.reason ? ' | ' + esc(r.reason) : ''}</div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="recommendEssRequestDeptV87('${esc(r.id)}', true)" class="btn-lux btn-emerald-wa !py-1 !px-2.5 !text-[10.5px]">👍 توصية بالموافقة</button>
                        <button type="button" onclick="recommendEssRequestDeptV87('${esc(r.id)}', false)" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[10.5px]">👎 عدم موافقة</button>
                    </div>
                </div>
            `).join("")}
        `;
    }

    window.recommendEssRequestDeptV87 = async function(reqId, ok) {
        const comp = ensureV87StrategicData();
        const req = (comp.essRequests || []).find(r => String(r.id) === String(reqId));
        if (!req) return;
        req.deptNote = ok ? `👍 توصية بالموافقة (${sessionDept})` : `👎 توصية بالرفض (${sessionDept})`;
        req.status = "بانتظار اعتماد HR";
        await persistData();
        injectDeptHeadEssRequestsBoxV87();
        showToast("✅ تم رفع توصيتك إلى مدير الموارد البشرية");
    };

    function injectEssButtonInLoginScreenV87() {
        const loginCard = document.querySelector("#loginScreen .basma-split-form-pane");
        if (!loginCard || document.getElementById("v87LoginEssTriggerBtn")) return;
        const roleSwitch = loginCard.querySelector(".basma-role-switch");
        if (roleSwitch) {
            roleSwitch.insertAdjacentHTML("afterend", `
                <div class="mt-2 flex items-center justify-center gap-2">
                    <button type="button" id="v87LoginEssTriggerBtn" onclick="openV87EssLoginModal()" class="w-full py-2 px-3 rounded-full border border-sky-400/70 bg-sky-50 hover:bg-sky-100 text-sky-900 font-black text-xs cursor-pointer">
                        👤 دخول بوابة الموظف (الخدمة الذاتية ESS)
                    </button>
                </div>
            `);
        }
    }

    // -------------------- (ح) تقارير المواهب والخدمة الذاتية الموحّدة (طباعة A4 + تصدير Excel) --------------------
    window.copyTextV87 = function(txt, toastMsg) {
        const cleanTxt = String(txt || "").trim();
        if (!cleanTxt) return;
        const fallbackCopy = () => {
            try {
                const ta = document.createElement("textarea");
                ta.value = cleanTxt;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                const ok = document.execCommand("copy");
                ta.remove();
                if (!ok) prompt("انسخ الرابط:", cleanTxt);
            } catch (e) {
                prompt("انسخ الرابط:", cleanTxt);
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(cleanTxt).catch(fallbackCopy);
        } else {
            fallbackCopy();
        }
        showToast(toastMsg || "✅ تم النسخ");
    };

    window.printTalentReportV87 = function(which) {
        const comp = ensureV87StrategicData();
        const esc = window.escapeHtmlV75 || (s => String(s ?? ""));
        const pCfg = appData.platformConfig || {};
        let title = "", headers = [], rows = [];
        if (which === "ats") {
            title = "تقرير التوظيف والمتقدمين (ATS)";
            headers = ["م", "الاسم", "الهاتف", "الشاغر", "العمر/الجنس", "السكن", "المؤهل", "الخبرة", "الراتب المتوقع", "المقابلة", "المرحلة"];
            rows = (comp.atsApplicants || []).map((a, i) => [i+1, a.name, a.phone, a.jobTitle, `${a.age||"—"} / ${a.gender||"—"}`, a.address || "—", a.education || "—", a.expYears || a.experience || "—", a.expectedSalary || "—", `${a.interviewScore||0}/10`, a.stage]);
        } else if (which === "lnd") {
            title = "تقرير التدريب والشهادات المهنية (L&D)";
            headers = ["م", "ID", "الموظف", "القسم", "الدورة / الشهادة", "الإنجاز", "انتهاء الصلاحية", "الحالة"];
            rows = (comp.trainingRecords || []).map((r, i) => [i+1, r.empId, r.empName, r.mainDept, r.courseTitle, r.completedDate, r.expiryDate || "دائمة", r.status]);
        } else if (which === "perf") {
            title = "تقرير تقييم الأداء والترقيات";
            headers = ["م", "ID", "الموظف", "القسم", "الدورة", "الآلي/40", "النتيجة%", "القرار", "التنفيذ"];
            rows = (comp.performanceReviews || []).map((r, i) => [i+1, r.empId, r.empName, r.mainDept, r.cycleType, r.autoScore, r.totalScore + "%", r.decision, r.applied ? "مُنفّذ" : "قيد المتابعة"]);
        } else {
            title = "تقرير طلبات الخدمة الذاتية للموظفين (ESS)";
            headers = ["م", "التاريخ", "ID", "الموظف", "القسم", "النوع", "التفاصيل", "الحالة"];
            rows = (comp.essRequests || []).map((r, i) => [i+1, r.createdAt, r.empId, r.empName, r.mainDept, r.type, r.details, r.status]);
        }
        const bodyHtml = `
            <div class="doc-hdr">
                <div style="flex:1;"><h1>${esc(pCfg.platformName || 'منصة بصمة')} — ${esc(comp.name)}</h1><div class="sub">${esc(title)} (${new Date().toISOString().slice(0,10)})</div></div>
                <div class="doc-hdr-dept-hero"><span class="doc-hdr-dept-kicker">التقرير</span><span class="doc-hdr-dept-name">${esc(title)}</span></div>
                <div style="flex:1;text-align:left;font-size:9.5px;font-weight:800;"><div>إعداد: ${esc(pCfg.ownerName || OWNER_NAME)}</div><div>عدد السجلات: ${rows.length}</div></div>
            </div>
            <table class="pro-rep">
                <thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
                <tbody>${!rows.length ? `<tr><td colspan="${headers.length}">لا توجد سجلات حالياً.</td></tr>` : rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
            </table>
        `;
        openCleanPrintDocument(`${title.replace(/\s+/g, "_")}`, "landscape", bodyHtml);
    };

    window.exportTalentExcelV87 = async function() {
        const comp = ensureV87StrategicData();
        const wb = new ExcelJS.Workbook();
        wb.creator = `${OWNER_NAME} - ${OWNER_ROLE}`;
        const addTab = (name, hdrs, rows) => {
            const ws = wb.addWorksheet(name, { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
            const r1 = ws.addRow(hdrs);
            r1.height = 24;
            r1.eachCell(c => {
                c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F294A" } };
                c.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
                c.alignment = { horizontal: "center", vertical: "middle" };
            });
            rows.forEach(arr => ws.addRow(arr));
            ws.columns = hdrs.map(() => ({ width: 18 }));
        };
        addTab("طلبات_ESS", ["التاريخ", "ID", "الموظف", "القسم", "النوع", "التفاصيل", "الحالة", "ملاحظة HR"],
            (comp.essRequests || []).map(r => [r.createdAt, r.empId, r.empName, r.mainDept, r.type, r.details, r.status, r.hrNote]));
        addTab("التقييم_والترقيات", ["التاريخ", "ID", "الموظف", "القسم", "الدورة", "الآلي", "النتيجة%", "القرار", "مُنفّذ"],
            (comp.performanceReviews || []).map(r => [r.createdAt, r.empId, r.empName, r.mainDept, r.cycleType, r.autoScore, r.totalScore, r.decision, r.applied ? "نعم" : "لا"]));
        addTab("التوظيف_ATS", ["التاريخ", "الاسم", "الهاتف", "الشاغر", "القسم", "العمر", "الجنس", "الحالة الاجتماعية", "السكن", "المؤهل العلمي", "سنوات الخبرة", "الراتب المتوقع", "الجاهزية", "الخبرات والمهارات", "المقابلة", "المرحلة"],
            (comp.atsApplicants || []).map(a => [a.appliedAt, a.name, a.phone, a.jobTitle, a.mainDept, a.age, a.gender||"", a.maritalStatus||"", a.address||"", a.education||"", a.expYears||"", a.expectedSalary||"", a.availability||"", a.experience||"", a.interviewScore, a.stage]));
        addTab("التدريب_LD", ["ID", "الموظف", "القسم", "الدورة", "الإنجاز", "الانتهاء", "الحالة"],
            (comp.trainingRecords || []).map(r => [r.empId, r.empName, r.mainDept, r.courseTitle, r.completedDate, r.expiryDate || "دائمة", r.status]));
        const buf = await wb.xlsx.writeBuffer();
        triggerBufferDownload(buf, `المواهب_والخدمة_الذاتية_${comp.name.replace(/[\\/:*?"<>|]/g, "-")}.xlsx`);
        showToast("📥 تم تصدير ملف Excel الشامل (ESS + الأداء + ATS + التدريب)");
    };

    V86_SECTION_REPORT_MENUS.talent = {
        title: "📑 تقارير المواهب والخدمة الذاتية",
        items: [
            { label: "🖨️ طباعة تقرير طلبات الموظفين (ESS)", fn: () => window.printTalentReportV87("ess") },
            { label: "🖨️ طباعة تقرير تقييم الأداء والترقيات", fn: () => window.printTalentReportV87("perf") },
            { label: "🖨️ طباعة تقرير التوظيف والمتقدمين (ATS)", fn: () => window.printTalentReportV87("ats") },
            { label: "🖨️ طباعة تقرير التدريب والشهادات (L&D)", fn: () => window.printTalentReportV87("lnd") },
            { label: "📥 تصدير Excel شامل (الـ 4 وحدات)", fn: () => window.exportTalentExcelV87() }
        ]
    };

    // -------------------- (ط) ربط v87 بدورة العرض والتنقل ومعالجة الروابط المباشرة (?ess=1 و ?apply=1) --------------------
    const _v87OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV87TalentShellDOM();
        ensureV87StrategicData();
        const res = _v87OrigRenderAll.apply(this, arguments);
        updateV87PendingBadges();
        injectEssButtonInLoginScreenV87();
        if (sessionRole === "hr") {
            const vTal = document.getElementById("view-talent");
            if (vTal && !vTal.classList.contains("hidden")) window.renderTalentHubV87();
        } else if (sessionRole === "dept_head") {
            injectDeptHeadEssRequestsBoxV87();
        }
        return res;
    };

    const _v87OrigSwitchTab = window.switchTab;
    window.switchTab = function(tabName) {
        ensureV87TalentShellDOM();
        const res = _v87OrigSwitchTab.apply(this, arguments);
        if (tabName === "talent" && sessionRole === "hr") {
            window.renderTalentHubV87();
        }
        return res;
    };

    const _v87OrigUpgradeLogin = window.upgradeLoginScreenV62;
    if (typeof _v87OrigUpgradeLogin === "function") {
        window.upgradeLoginScreenV62 = function() {
            const res = _v87OrigUpgradeLogin.apply(this, arguments);
            injectEssButtonInLoginScreenV87();
            return res;
        };
    }

    setTimeout(async () => {
        ensureV87TalentShellDOM();
        ensureV87StrategicData();
        injectEssButtonInLoginScreenV87();
        updateV87PendingBadges();
        const params = new URLSearchParams(window.location.search);
        const wantEss = params.get("ess") === "1";
        const wantApply = params.get("apply") === "1";
        const reqComp = (params.get("comp") || "").trim();
        const reqJob = (params.get("job") || "").trim();

        if (wantEss || wantApply) {
            // v106: تتم معالجة روابط التوظيف (?apply=1) وبوابة الموظف (?ess=1) عبر المحرك المعزول js/09j-v106
            if (typeof window.bootIsolatedPublicPortalV106 === "function") {
                return;
            }
        }
    }, 350);
