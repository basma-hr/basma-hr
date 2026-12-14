// ==================== حزمة الترقية v102: التعديل الذري لرقم الموظف (ID) + دمج المكرّرين تلقائياً + المزامنة الفورية (2.5 ثانية) ====================
(function initBasmaV102AtomicIdDedupAndRealtimeSync() {
    try {
        function normDigitsV100(raw) {
            return String(raw ?? "")
                .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
                .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
                .trim();
        }

        function normArTextV102(raw) {
            return String(raw ?? "")
                .replace(/[أإآ]/g, "ا")
                .replace(/ة/g, "ه")
                .replace(/ى/g, "ي")
                .replace(/\s+/g, " ")
                .trim()
                .toLowerCase();
        }

        function isSamePersonV102(empA, empB) {
            if (!empA || !empB) return false;
            const nA = normArTextV102(empA.name);
            const nB = normArTextV102(empB.name);
            if (nA && nB && nA === nB) return true;
            const natA = normDigitsV100(empA.natId);
            const natB = normDigitsV100(empB.natId);
            if (natA.length >= 6 && natB.length >= 6 && natA === natB) return true;
            return false;
        }

        function mergeEmployeeRecordsV102(baseEmp, primaryEmp, formObj, targetId) {
            const merged = { ...(baseEmp || {}), ...(primaryEmp || {}), ...(formObj || {}), id: targetId };
            const mergeArrUnique = (a, b) => {
                const map = new Map();
                [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])].forEach(it => {
                    if (!it) return;
                    const k = it.id || JSON.stringify(it);
                    if (!map.has(k)) map.set(k, it);
                });
                return Array.from(map.values());
            };
            ["leaveLogs", "financeLogs", "loanPlans", "custodyItems", "disciplinaryLogs"].forEach(k => {
                merged[k] = mergeArrUnique(baseEmp?.[k], primaryEmp?.[k]);
                if (Array.isArray(formObj?.[k]) && formObj[k].length) {
                    merged[k] = mergeArrUnique(merged[k], formObj[k]);
                }
            });
            // دمج سجل الحضور الشهري من السجلين
            const mAtt = { ...(baseEmp?.monthlyAttendance || {}), ...(primaryEmp?.monthlyAttendance || {}) };
            if (Object.keys(mAtt).length) merged.monthlyAttendance = mAtt;

            // الحفاظ على الصور والوثائق غير الفارغة
            ["personalImg", "idFrontImg", "idBackImg", "civilRegImg"].forEach(k => {
                const pick = [formObj?.[k], primaryEmp?.[k], baseEmp?.[k]].find(v => typeof v === "string" && v.trim() !== "");
                if (pick) merged[k] = pick;
            });

            // الحفاظ على ساعات/أيام/مبالغ مسير الرواتب الأصلية
            ["calcMode", "workHours", "workDays", "extraOvertime", "absenceUnits", "bonus", "deductions", "payCycle", "essPin", "clearanceData"].forEach(k => {
                if (merged[k] === undefined || merged[k] === null || merged[k] === "") {
                    merged[k] = (primaryEmp?.[k] !== undefined && primaryEmp?.[k] !== "") ? primaryEmp[k] : baseEmp?.[k];
                }
            });
            return merged;
        }

        function safeNextTsV100(emp, extraTs = 0) {
            return Math.max(
                Date.now(),
                (Number(emp?._empUpdatedAt) || 0) + 1000,
                (Number(appData?.updatedAt) || 0) + 250,
                (Number(window._basmaLastServerTs) || 0) + 250,
                (Number(extraTs) || 0) + 1000
            );
        }

        window._basmaV100OrigEmpId = "";
        window._basmaV100OrigCompId = "";
        window._basmaV100DirtyEmps = window._basmaV100DirtyEmps || {};
        window._basmaV101ExplicitDeletes = window._basmaV101ExplicitDeletes || {};
        window._basmaV101ExplicitActiveIds = window._basmaV101ExplicitActiveIds || {};
        window._basmaV101SyncVersionRpcAvailable = true;

        function markEmpDirtyV100(cid, empId) {
            const cleanId = normDigitsV100(empId);
            if (!cid || !cleanId) return;
            const k = cid + "::" + cleanId;
            window._basmaV100DirtyEmps[k] = Date.now();
            window._basmaV101ExplicitActiveIds[k] = Date.now();
            delete window._basmaV101ExplicitDeletes[k];
        }

        function markEmpExplicitDeletedV101(cid, empId, ts) {
            const cleanId = normDigitsV100(empId);
            if (!cid || !cleanId) return;
            const k = cid + "::" + cleanId;
            window._basmaV101ExplicitDeletes[k] = Math.max(Date.now() + 300000, Number(ts) || 0);
            delete window._basmaV100DirtyEmps[k];
            delete window._basmaV101ExplicitActiveIds[k];
        }

        function hasAnyDirtyEmpsV100() {
            return Boolean(
                (window._basmaV100DirtyEmps && Object.keys(window._basmaV100DirtyEmps).length > 0) ||
                (window._basmaV101ExplicitDeletes && Object.keys(window._basmaV101ExplicitDeletes).length > 0)
            );
        }

        function getActiveOrigIdV101() {
            const fIdEl = document.getElementById("f_id");
            const domOrig = normDigitsV100(fIdEl?.dataset?.v101OrigEmpId || "");
            const memOrig = normDigitsV100(window._basmaV100OrigEmpId || "");
            return domOrig || memOrig || "";
        }

        function setActiveOrigIdV101(empId, compId) {
            const clean = normDigitsV100(empId);
            window._basmaV100OrigEmpId = clean;
            window._basmaV100OrigCompId = compId || "";
            const fIdEl = document.getElementById("f_id");
            if (fIdEl) {
                if (clean) {
                    fIdEl.dataset.v101OrigEmpId = clean;
                    fIdEl.dataset.v101OrigCompId = compId || "";
                } else {
                    delete fIdEl.dataset.v101OrigEmpId;
                    delete fIdEl.dataset.v101OrigCompId;
                }
            }
            renderIdRenameHintBannerV101();
        }

        function renderIdRenameHintBannerV101() {
            const fIdEl = document.getElementById("f_id");
            if (!fIdEl || !fIdEl.parentElement) return;
            let hint = document.getElementById("v101IdRenameHint");
            if (!hint) {
                hint = document.createElement("div");
                hint.id = "v101IdRenameHint";
                hint.className = "text-[11px] font-bold mt-1 text-center rounded-lg px-2 py-1 hidden";
                fIdEl.parentElement.appendChild(hint);
            }
            const origId = getActiveOrigIdV101();
            const curId = normDigitsV100(fIdEl.value);
            const origComp = fIdEl.dataset.v101OrigCompId || window._basmaV100OrigCompId || "";
            const curCid = curComp()?.id || "";

            if (!origId || origComp !== curCid) {
                hint.classList.add("hidden");
                return;
            }
            hint.classList.remove("hidden");
            if (curId && curId !== origId) {
                hint.style.background = "rgba(245, 158, 11, 0.16)";
                hint.style.color = "#b45309";
                hint.style.border = "1px solid rgba(245, 158, 11, 0.45)";
                hint.innerText = `🔄 سيتم تغيير الـ ID نهائياً من #${origId} ⬅️ #${curId} ومزامنته فوراً`;
                const badge = document.getElementById("formModeBadge");
                if (badge) badge.innerText = `🔄 تغيير رقم الموظف (ID): من #${origId} ⬅️ إلى #${curId}`;
            } else {
                hint.style.background = "rgba(14, 165, 233, 0.10)";
                hint.style.color = "#0369a1";
                hint.style.border = "1px solid rgba(14, 165, 233, 0.25)";
                hint.innerText = `🔒 الرقم الحالي #${origId} — لتغييره اكتب الرقم الجديد ثم اضغط حفظ التعديلات`;
            }
        }

        // ==================== 1) استدعاء الدالة الذرية basma_rename_employee_id مباشرة على السيرفر ====================
        async function callAtomicServerRenameRpcV101(compId, oldId, newId, updatedEmpObj, mergeSameEmp = false) {
            if (IS_VIP_HR_DEMO || typeof SUPABASE_URL === "undefined") {
                return { ok: false, sqlMissing: false, demo: true };
            }
            try {
                const isDeptPass = Boolean(window._v89DeptSession && sessionRole === "dept_head");
                let headers = { "apikey": SUPABASE_KEY, "Content-Type": "application/json" };
                if (!isDeptPass) {
                    if (typeof ensureValidAuthTokenV75 === "function") {
                        await ensureValidAuthTokenV75();
                    }
                    if (typeof getSupabaseHeaders === "function") {
                        headers = getSupabaseHeaders();
                    }
                }
                const body = {
                    p_state_id: (isDeptPass ? window._v89DeptSession.stateId : null) || SUPABASE_STATE_ID || "main",
                    p_company_id: compId,
                    p_old_id: oldId,
                    p_new_id: newId,
                    p_updated_emp: updatedEmpObj,
                    p_dept_name: isDeptPass ? (window._v89DeptSession.deptName || sessionDept || null) : null,
                    p_dept_password: isDeptPass ? (window._v89DeptSession.password || null) : null,
                    p_merge_same_emp: Boolean(mergeSameEmp)
                };
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_rename_employee_id`, {
                    method: "POST",
                    headers,
                    body: JSON.stringify(body),
                    cache: "no-store"
                });
                if (res.status === 404) {
                    // قد تكون النسخة v101 (7 معاملات) هي المنفّذة في Supabase — نجربها تلقائياً
                    if (!mergeSameEmp) {
                        const body7 = { ...body };
                        delete body7.p_merge_same_emp;
                        const res7 = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_rename_employee_id`, {
                            method: "POST",
                            headers,
                            body: JSON.stringify(body7),
                            cache: "no-store"
                        });
                        if (res7.status === 404) return { ok: false, sqlMissing: true };
                        const j7 = await res7.json().catch(() => null);
                        if (res7.ok && j7 && j7.ok) {
                            return { ok: true, updated_at: Number(j7.updated_at) || Date.now(), employee: j7.employee || updatedEmpObj };
                        }
                        return { ok: false, sqlMissing: false, error: j7?.error || j7?.message || `رمز الخطأ ${res7.status}` };
                    }
                    return { ok: false, sqlMissing: true };
                }
                const json = await res.json().catch(() => null);
                if (res.ok && json && json.ok) {
                    return {
                        ok: true,
                        merged_duplicate: Boolean(json.merged_duplicate),
                        updated_at: Number(json.updated_at) || Date.now(),
                        employee: json.employee || updatedEmpObj
                    };
                }
                return {
                    ok: false,
                    sqlMissing: false,
                    conflict: Boolean(json?.conflict),
                    same_person: Boolean(json?.same_person),
                    conflict_name: json?.conflict_name || "",
                    conflict_dept: json?.conflict_dept || "",
                    error: json?.error || json?.message || `رمز الخطأ ${res.status}`
                };
            } catch (err) {
                return { ok: false, sqlMissing: false, networkError: true, error: "انقطاع مؤقت بالإنترنت" };
            }
        }

        // ==================== 2) تغليف دورة النموذج (فتح للتعديل / تفريغ / قراءة / حفظ) ====================
        const _v100OrigSwitchComp = window.switchCompany;
        if (typeof _v100OrigSwitchComp === "function") {
            window.switchCompany = function() {
                setActiveOrigIdV101("", "");
                return _v100OrigSwitchComp.apply(this, arguments);
            };
        }

        const _v100OrigLoadForm = window.loadEmployeeToForm;
        if (typeof _v100OrigLoadForm === "function") {
            window.loadEmployeeToForm = async function(empId) {
                const cleanId = normDigitsV100(empId);
                const cid = curComp()?.id || "";
                // تثبيت الرقم الأصلي فوراً قبل أي await ثم تأكيده بعد انتهاء التحميل
                setActiveOrigIdV101(cleanId, cid);
                const res = await _v100OrigLoadForm.apply(this, arguments);
                setActiveOrigIdV101(cleanId, cid);
                return res;
            };
        }

        const _v100OrigClearForm = window.clearEmployeeForm;
        if (typeof _v100OrigClearForm === "function") {
            window.clearEmployeeForm = function() {
                setActiveOrigIdV101("", "");
                return _v100OrigClearForm.apply(this, arguments);
            };
        }

        function bindIdRenamePreviewV100() {
            const idInputEl = document.getElementById("f_id");
            if (!idInputEl || idInputEl.dataset.v100Bound) return;
            idInputEl.dataset.v100Bound = "1";
            idInputEl.addEventListener("input", () => renderIdRenameHintBannerV101());
        }
        bindIdRenamePreviewV100();

        const _v100OrigReadForm = window.readFormObject;
        if (typeof _v100OrigReadForm === "function") {
            window.readFormObject = function() {
                const fIdEl = document.getElementById("f_id");
                if (fIdEl && fIdEl.value) {
                    const normalized = normDigitsV100(fIdEl.value);
                    if (fIdEl.value !== normalized) fIdEl.value = normalized;
                }
                const obj = _v100OrigReadForm.apply(this, arguments);
                if (!obj || typeof obj !== "object") return obj;

                const comp = curComp();
                const origId = getActiveOrigIdV101();
                const origComp = fIdEl?.dataset?.v101OrigCompId || window._basmaV100OrigCompId || "";
                const newId = normDigitsV100(obj.id);
                obj.id = newId;

                if (origId && newId && origId !== newId && origComp === (comp?.id || "")) {
                    const origEmp = (comp?.employees || []).find(e => normDigitsV100(e.id) === origId);
                    if (origEmp) {
                        const merged = mergeEmployeeRecordsV102(null, origEmp, obj, newId);
                        merged._empUpdatedAt = safeNextTsV100(origEmp);
                        return merged;
                    }
                } else if (newId) {
                    const curEmp = (comp?.employees || []).find(e => normDigitsV100(e.id) === newId);
                    obj._empUpdatedAt = safeNextTsV100(curEmp);
                }
                return obj;
            };
        }

        function updateCompanyEmpIdRefsV102(comp, origId, newId) {
            ["hrAlerts", "essRequests", "performanceReviews", "trainingRecords", "auditLogs"].forEach(arrKey => {
                if (Array.isArray(comp[arrKey])) {
                    comp[arrKey].forEach(item => {
                        if (item && normDigitsV100(item.empId) === origId) item.empId = newId;
                    });
                }
            });
            if (comp.weeklyRoster && typeof comp.weeklyRoster === "object") {
                Object.values(comp.weeklyRoster).forEach(weekObj => {
                    if (weekObj && typeof weekObj === "object" && weekObj[origId] !== undefined) {
                        weekObj[newId] = weekObj[origId];
                        delete weekObj[origId];
                    }
                });
            }
            // تحديث فلتر البحث بالـ ID في السجل الشامل إن كان مضبوطاً على الرقم القديم
            if (window.masterExactIdQuery && normDigitsV100(window.masterExactIdQuery) === origId) {
                window.masterExactIdQuery = newId;
                const inp = document.getElementById("masterIdOnlySearch");
                if (inp) inp.value = newId;
            }
            if (typeof currentSearchedEmpId !== "undefined" && normDigitsV100(currentSearchedEmpId) === origId) {
                currentSearchedEmpId = newId;
            }
        }

        const _v100OrigSaveNewEmp = window.saveNewEmployee;
        if (typeof _v100OrigSaveNewEmp === "function") {
            window.saveNewEmployee = async function() {
                const comp = curComp();
                const cid = comp?.id || "";
                const emps = comp?.employees || [];
                const fIdEl = document.getElementById("f_id");
                if (fIdEl) fIdEl.value = normDigitsV100(fIdEl.value);

                const origId = getActiveOrigIdV101();
                const origComp = fIdEl?.dataset?.v101OrigCompId || window._basmaV100OrigCompId || "";
                const newId = normDigitsV100(fIdEl?.value);

                // حالة (أ): تغيير رقم ID لموظف قائم بالفعل
                if (origId && newId && origId !== newId && origComp === cid) {
                    const oldIdx = emps.findIndex(e => normDigitsV100(e.id) === origId);
                    if (oldIdx !== -1) {
                        const origEmp = emps[oldIdx];
                        if (sessionRole === "dept_head" && origEmp.mainDept !== sessionDept) {
                            alert("لا يمكنك تعديل موظف خارج قسمك!");
                            return;
                        }

                        const conflictIdx = emps.findIndex((e, i) => i !== oldIdx && normDigitsV100(e.id) === newId);
                        const conflictEmp = conflictIdx !== -1 ? emps[conflictIdx] : null;
                        let allowMergeDuplicate = false;

                        if (conflictEmp) {
                            if (isSamePersonV102(origEmp, conflictEmp)) {
                                const okMerge = confirm(
                                    `⚠️ توجد نسخة مكرّرة سابقة لنفس الموظف (${conflictEmp.name}) بالرقم (#${newId}) إلى جانب السجل القديم (#${origId}).\n\n` +
                                    `هل تريد دمج السجلين تلقائياً وحذف الرقم القديم (#${origId}) وإبقاء سجل واحد نظيف بالرقم (#${newId})؟`
                                );
                                if (!okMerge) return;
                                allowMergeDuplicate = true;
                            } else {
                                alert(
                                    `⛔ رقم الموظف (#${newId}) مستخدم بالفعل لموظف آخر:\n` +
                                    `• الاسم: ${conflictEmp.name}\n` +
                                    `• القسم: ${conflictEmp.mainDept || "غير محدد"}\n\n` +
                                    `يرجى اختيار رقم آخر غير مستخدم.`
                                );
                                return;
                            }
                        }

                        // رفع أي صور جديدة إلى Supabase Storage تحت الرقم الجديد
                        try {
                            if (typeof window.uploadImageToSupabaseStorage === "function" && !IS_VIP_HR_DEMO) {
                                if (typeof tempPersonalData === "string" && tempPersonalData.startsWith("data:image")) {
                                    tempPersonalData = await window.uploadImageToSupabaseStorage(cid, newId, "personal", tempPersonalData);
                                }
                                if (typeof tempIdFrontData === "string" && tempIdFrontData.startsWith("data:image")) {
                                    tempIdFrontData = await window.uploadImageToSupabaseStorage(cid, newId, "front", tempIdFrontData);
                                }
                                if (typeof tempIdBackData === "string" && tempIdBackData.startsWith("data:image")) {
                                    tempIdBackData = await window.uploadImageToSupabaseStorage(cid, newId, "back", tempIdBackData);
                                }
                                if (typeof tempCivilRegData === "string" && tempCivilRegData.startsWith("data:image")) {
                                    tempCivilRegData = await window.uploadImageToSupabaseStorage(cid, newId, "civil", tempCivilRegData);
                                }
                            }
                        } catch (e) {}

                        const rawFormObj = window.readFormObject();
                        if (!rawFormObj.id || !rawFormObj.name || !rawFormObj.mainDept || !rawFormObj.subDept) {
                            alert("يرجى إدخال رقم الموظف والاسم والقسم!");
                            return;
                        }

                        const updatedEmp = conflictEmp
                            ? mergeEmployeeRecordsV102(conflictEmp, origEmp, rawFormObj, newId)
                            : rawFormObj;

                        try {
                            if (typeof getMediaFromDB === "function" && typeof saveMediaToDB === "function") {
                                for (const kind of ["personal", "front", "back", "civil"]) {
                                    const existingNew = await getMediaFromDB(cid, newId, kind);
                                    if (!existingNew) {
                                        const oldMedia = await getMediaFromDB(cid, origId, kind);
                                        if (oldMedia) await saveMediaToDB(cid, newId, kind, oldMedia);
                                    }
                                }
                            }
                        } catch (e) {}

                        showToast(allowMergeDuplicate
                            ? `⏳ جاري دمج السجل المكرّر وتثبيت الرقم (#${newId}) وحذف (#${origId})...`
                            : `⏳ جاري تثبيت رقم الموظف الجديد (#${newId}) ومزامنته سحابياً...`
                        );
                        const renameTs = safeNextTsV100(origEmp, conflictEmp?._empUpdatedAt || 0);
                        updatedEmp.id = newId;
                        updatedEmp._empUpdatedAt = renameTs;

                        let rpcRes = await callAtomicServerRenameRpcV101(cid, origId, newId, updatedEmp, allowMergeDuplicate);

                        // إذا اكتشف السيرفر نسخة مكرّرة لنفس الموظف لم تكن محمّلة محلياً بعد
                        if (!rpcRes.ok && rpcRes.conflict && rpcRes.same_person && !allowMergeDuplicate) {
                            const okSrvMerge = confirm(
                                `⚠️ توجد نسخة مكرّرة على السيرفر لنفس الموظف (${rpcRes.conflict_name}) بالرقم (#${newId}).\n\n` +
                                `هل تريد دمجها تلقائياً وحذف الرقم القديم (#${origId}) وإبقاء سجل واحد فقط بالرقم (#${newId})؟`
                            );
                            if (!okSrvMerge) return;
                            allowMergeDuplicate = true;
                            rpcRes = await callAtomicServerRenameRpcV101(cid, origId, newId, updatedEmp, true);
                        }

                        if (!rpcRes.ok && !rpcRes.sqlMissing && !rpcRes.demo && !rpcRes.networkError) {
                            alert(`⛔ تعذر تغيير رقم الموظف على السيرفر:\n${rpcRes.error || "خطأ غير معروف"}`);
                            return;
                        }

                        const finalTs = rpcRes.ok ? rpcRes.updated_at : renameTs;
                        const finalEmp = rpcRes.ok
                            ? { ...updatedEmp, ...(rpcRes.employee || {}), id: newId, _empUpdatedAt: finalTs }
                            : updatedEmp;

                        if (conflictIdx !== -1) {
                            // تحديث السجل صاحب الرقم الجديد وحذف السجل القديم المكرّر نهائياً
                            emps[conflictIdx] = finalEmp;
                            emps.splice(oldIdx, 1);
                        } else {
                            emps[oldIdx] = finalEmp;
                        }

                        if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
                        comp.deletedEmpIds[origId] = Math.max(Date.now() + 300000, finalTs + 300000);
                        delete comp.deletedEmpIds[newId];
                        if (comp.deletedEmpArchive) {
                            delete comp.deletedEmpArchive[origId];
                            delete comp.deletedEmpArchive[newId];
                        }

                        updateCompanyEmpIdRefsV102(comp, origId, newId);

                        if (typeof recordAuditLog === "function") {
                            recordAuditLog(
                                "بيانات الموظفين",
                                allowMergeDuplicate ? "دمج سجل مكرّر وتوحيد ID" : "تعديل رقم الموظف (ID)",
                                finalEmp.name,
                                newId,
                                `تم تثبيت الرقم (#${newId}) وحذف الرقم القديم (#${origId})`
                            );
                        }
                        if (typeof recordDeptHeadAlert === "function") {
                            recordDeptHeadAlert("تعديل رقم الموظف", finalEmp);
                        }

                        setActiveOrigIdV101("", "");
                        appData.isDefaultSeed = false;

                        if (rpcRes.ok) {
                            window._basmaLastServerTs = finalTs;
                            appData.updatedAt = finalTs;
                            basmaPendingPush = false;
                            delete window._basmaV100DirtyEmps[cid + "::" + origId];
                            delete window._basmaV100DirtyEmps[cid + "::" + newId];
                            delete window._basmaV101ExplicitDeletes[cid + "::" + origId];
                            if (typeof snapshotCurrentEmployeeHashes === "function") snapshotCurrentEmployeeHashes();
                            if (typeof renderAllViews === "function") renderAllViews();
                            if (typeof renderMasterTable === "function") renderMasterTable();
                            try {
                                if (typeof syncChannel !== "undefined" && syncChannel) {
                                    syncChannel.postMessage({ type: "SUPABASE_PUSHED", updatedAt: finalTs });
                                }
                            } catch (e) {}
                            if (typeof setSupabaseBadgeStatus === "function") setSupabaseBadgeStatus(true, "⚡ متزامن لحظياً (v102)");
                            clearEmployeeForm();
                            if (sessionRole === "dept_head" && typeof returnToDhEmployeesList === "function") {
                                returnToDhEmployeesList();
                            }
                            showToast(allowMergeDuplicate
                                ? `✅ تم دمج النسخة المكرّرة وتثبيت الرقم (#${newId}) وحذف (#${origId}) ومزامنته فوراً!`
                                : `✅ تم تغيير رقم الموظف (${finalEmp.name}) من #${origId} إلى #${newId} ومزامنته فوراً مع الأقسام!`
                            );
                            return;
                        }

                        // المسار الاحتياطي (بدون SQL v102 أو عند انقطاع مؤقت)
                        markEmpExplicitDeletedV101(cid, origId, finalTs + 300000);
                        markEmpDirtyV100(cid, newId);
                        const synced = await persistData();
                        if (typeof renderMasterTable === "function") renderMasterTable();
                        clearEmployeeForm();
                        if (sessionRole === "dept_head" && typeof returnToDhEmployeesList === "function") {
                            returnToDhEmployeesList();
                        }
                        showToast(synced
                            ? `✅ تم تثبيت رقم الموظف (${finalEmp.name}) على #${newId} وحذف #${origId} سحابياً`
                            : `⏳ تم تحديث رقم (${finalEmp.name}) إلى #${newId} محلياً وجاري المزامنة تلقائياً...`
                        );
                        return;
                    }
                }

                // حالة (ب): حفظ/تعديل عادي بدون تغيير الـ ID
                if (newId) markEmpDirtyV100(cid, newId);
                const res = await _v100OrigSaveNewEmp.apply(this, arguments);
                setActiveOrigIdV101("", "");
                return res;
            };

            window.updateExistingEmployee = async function() {
                return await window.saveNewEmployee();
            };
        }

        // ==================== 3) أداة كشف وتنظيف السجلات المكرّرة بضغطة زر (داخل السجل الشامل) ====================
        function findDuplicateEmployeeGroupsV102(comp) {
            const emps = comp?.employees || [];
            const byKey = new Map();
            emps.forEach(e => {
                const nameKey = normArTextV102(e?.name);
                if (!nameKey) return;
                if (!byKey.has(nameKey)) byKey.set(nameKey, []);
                byKey.get(nameKey).push(e);
            });
            return Array.from(byKey.values()).filter(grp => grp.length > 1);
        }

        window.openV102DuplicateCleanerModal = function() {
            const comp = curComp();
            const groups = findDuplicateEmployeeGroupsV102(comp);
            document.getElementById("v102DupCleanerModal")?.remove();

            const esc = window.escapeHtmlV75 || (s => String(s ?? "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m])));
            const bodyHtml = !groups.length
                ? `<div class="p-6 text-center font-black text-emerald-700 text-sm">✅ ممتاز! لا توجد أي سجلات مكرّرة بنفس الاسم في هذه المنشأة.</div>`
                : groups.map((grp, gIdx) => `
                    <div class="p-3.5 rounded-xl border space-y-2" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <b class="text-sm text-sky-700">👤 ${esc(grp[0].name)} <span class="text-rose-600 text-xs">(${grp.length} سجلات مكرّرة)</span></b>
                            <span class="text-[11px] font-bold opacity-75">اختر الرقم الصحيح الذي تريد الإبقاء عليه وسيُدمج الآخر فيه تلقائياً:</span>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            ${grp.map(e => {
                                const safeKeep = String(e.id).replace(/'/g, "\\'");
                                return `
                                <button type="button" onclick="mergeDuplicateGroupKeepIdV102(${gIdx}, '${safeKeep}')" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs">
                                    <span>✅ إبقاء الرقم #${esc(e.id)} (${esc(e.mainDept || "")} — ${(Number(e.salary)||0).toLocaleString()})</span>
                                </button>`;
                            }).join("")}
                        </div>
                    </div>
                `).join("");

            document.body.insertAdjacentHTML("beforeend", `
                <div id="v102DupCleanerModal" class="fixed inset-0 z-[110] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm" onclick="if(event.target===this) this.remove()">
                    <div class="lux-card max-w-2xl w-full max-h-[85vh] overflow-y-auto p-5 text-right space-y-4 border-2 border-amber-500">
                        <div class="flex items-center justify-between pb-3 border-b" style="border-color:var(--border-col);">
                            <div>
                                <h3 class="font-title text-base font-black text-amber-700">🧹 فحص ودمج الموظفين المكرّرين (${groups.length})</h3>
                                <p class="text-[11.5px] opacity-80 font-bold">يدمج بيانات الموظف المكرّر في رقم ID واحد نظيف ويحذف الرقم القديم من السحابة ورئيس القسم فوراً</p>
                            </div>
                            <button type="button" onclick="document.getElementById('v102DupCleanerModal')?.remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                        </div>
                        <div class="space-y-3 text-xs">${bodyHtml}</div>
                    </div>
                </div>
            `);
        };

        window.mergeDuplicateGroupKeepIdV102 = async function(groupIdx, keepIdRaw) {
            const comp = curComp();
            const cid = comp?.id || "";
            const groups = findDuplicateEmployeeGroupsV102(comp);
            const grp = groups[groupIdx];
            if (!grp || grp.length < 2) return;

            const keepId = normDigitsV100(keepIdRaw);
            const keepEmp = grp.find(e => normDigitsV100(e.id) === keepId);
            const dropEmps = grp.filter(e => normDigitsV100(e.id) !== keepId);
            if (!keepEmp || !dropEmps.length) return;

            let unified = { ...keepEmp };
            for (const oldEmp of dropEmps) {
                unified = mergeEmployeeRecordsV102(oldEmp, unified, {}, keepId);
            }
            const ts = safeNextTsV100(unified);
            unified.id = keepId;
            unified._empUpdatedAt = ts;

            for (const oldEmp of dropEmps) {
                const oldId = normDigitsV100(oldEmp.id);
                await callAtomicServerRenameRpcV101(cid, oldId, keepId, unified, true);
                const idx = comp.employees.findIndex(e => normDigitsV100(e.id) === oldId);
                if (idx !== -1) comp.employees.splice(idx, 1);
                if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
                comp.deletedEmpIds[oldId] = Math.max(Date.now() + 300000, ts + 300000);
                markEmpExplicitDeletedV101(cid, oldId, ts + 300000);
                updateCompanyEmpIdRefsV102(comp, oldId, keepId);
            }
            const kIdx = comp.employees.findIndex(e => normDigitsV100(e.id) === keepId);
            if (kIdx !== -1) comp.employees[kIdx] = unified;
            delete comp.deletedEmpIds?.[keepId];
            markEmpDirtyV100(cid, keepId);

            await persistData();
            if (typeof renderAllViews === "function") renderAllViews();
            if (typeof renderMasterTable === "function") renderMasterTable();
            showToast(`✅ تم دمج السجل المكرّر للموظف (${unified.name}) وتثبيته على الرقم #${keepId} فقط!`);
            window.openV102DuplicateCleanerModal();
        };

        function injectDuplicateCleanerButtonV102() {
            if (sessionRole !== "hr") return;
            const bar = document.querySelector("#view-master .basma-universal-sort-bar .v86-dropdown-sort-group") || document.getElementById("sheetTabsBar");
            if (!bar) return;
            const cnt = findDuplicateEmployeeGroupsV102(curComp()).length;
            let btn = document.getElementById("v102DupCleanerBtn");
            if (cnt === 0) {
                if (btn) btn.remove();
                return;
            }
            if (!btn) {
                bar.insertAdjacentHTML("beforeend", `
                    <button type="button" id="v102DupCleanerBtn" onclick="openV102DuplicateCleanerModal()" class="btn-lux btn-basma-advance !py-1.5 !px-3.5 !text-xs">
                        <span>🧹 دمج المكرّرين (${cnt})</span>
                    </button>
                `);
            } else {
                btn.innerHTML = `<span>🧹 دمج المكرّرين (${cnt})</span>`;
            }
        }

        const _v102OrigRenderMaster = window.renderMasterTable;
        if (typeof _v102OrigRenderMaster === "function") {
            window.renderMasterTable = function() {
                const res = _v102OrigRenderMaster.apply(this, arguments);
                try { injectDuplicateCleanerButtonV102(); } catch (e) {}
                return res;
            };
        }

        // ==================== 4) تغليف عمليات تعديل الرواتب والعملة والبصمة والعُهد والصور ====================
        function wrapEmpFieldMutatorV100(fnName, extraUploadPhoto = false) {
            const orig = window[fnName];
            if (typeof orig !== "function") return;
            window[fnName] = async function(empId) {
                const comp = curComp();
                const cleanId = normDigitsV100(empId);
                const emp = (comp?.employees || []).find(e => normDigitsV100(e.id) === cleanId);
                const args = Array.from(arguments);
                if (emp) {
                    args[0] = emp.id;
                    emp._empUpdatedAt = safeNextTsV100(emp);
                    markEmpDirtyV100(comp.id, emp.id);
                }
                const res = await orig.apply(this, args);
                if (emp) {
                    if (extraUploadPhoto && typeof window.uploadImageToSupabaseStorage === "function" && !IS_VIP_HR_DEMO) {
                        const kind = args[1];
                        const prop = kind === "personal" ? "personalImg" : (kind === "front" ? "idFrontImg" : (kind === "back" ? "idBackImg" : ""));
                        if (prop && typeof emp[prop] === "string" && emp[prop].startsWith("data:image")) {
                            try {
                                emp[prop] = await window.uploadImageToSupabaseStorage(comp.id, emp.id, kind, emp[prop]);
                                emp._empUpdatedAt = safeNextTsV100(emp);
                                await persistData();
                            } catch (e) {}
                        }
                    } else {
                        emp._empUpdatedAt = safeNextTsV100(emp);
                        markEmpDirtyV100(comp.id, emp.id);
                    }
                }
                return res;
            };
        }

        [
            "updateEmpPayrollField", "updatePayrollBaseSalaryV74", "changeEmpCalcMode",
            "changeEmpPayCycle", "changeEmpCurrency", "toggleEmpBiometricStatus",
            "saveDisciplinaryRecordV71", "deleteDisciplinaryRecordV71", "quickUpdateHealthCardV71",
            "saveCustodyItemV89", "changeCustodyStatusV89", "deleteCustodyItemV89", "stopEmployeeWorkV81"
        ].forEach(fn => wrapEmpFieldMutatorV100(fn, false));
        wrapEmpFieldMutatorV100("rotateSavedEmpPhoto", true);

        // ==================== 5) تحصين حذف الموظف ضد اختلاف ساعة الأجهزة ====================
        const _v100OrigDeleteEmp = window.deleteEmployeeById;
        if (typeof _v100OrigDeleteEmp === "function") {
            window.deleteEmployeeById = async function(empId) {
                const cleanId = normDigitsV100(empId);
                const comp = curComp();
                const target = (comp?.employees || []).find(e => normDigitsV100(e.id) === cleanId);
                const maxPrevTs = safeNextTsV100(target);
                const res = await _v100OrigDeleteEmp.apply(this, arguments);
                const stillThere = (comp?.employees || []).some(e => normDigitsV100(e.id) === cleanId);
                if (target && !stillThere && comp) {
                    if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
                    const delTs = Math.max(Date.now() + 300000, maxPrevTs + 300000);
                    comp.deletedEmpIds[cleanId] = delTs;
                    markEmpExplicitDeletedV101(comp.id, cleanId, delTs);
                }
                return res;
            };
        }

        // ==================== 6) الدمج الذكي المحصّن ====================
        window.stampLocallyChangedEmployees = function() {
            Object.entries(appData.companies || {}).forEach(([cid, comp]) => {
                if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
                (comp.employees || []).forEach(emp => {
                    if (!emp || !emp.id) return;
                    const cleanId = normDigitsV100(emp.id);
                    const key = cid + "::" + cleanId;
                    const curHash = typeof computeSimpleHash === "function" ? computeSimpleHash(emp) : "";
                    const prevHash = window._basmaEmpHashes ? window._basmaEmpHashes[key] : "";
                    if (!prevHash || prevHash !== curHash || window._basmaV100DirtyEmps[key]) {
                        emp._empUpdatedAt = safeNextTsV100(emp);
                        window._basmaV100DirtyEmps[key] = Date.now();
                        window._basmaV101ExplicitActiveIds[key] = Date.now();
                        delete comp.deletedEmpIds[cleanId];
                    } else if (!emp._empUpdatedAt) {
                        emp._empUpdatedAt = Number(appData.updatedAt) || (Date.now() - 1000);
                    }
                });
            });
        };

        window.smartMergeSingleCompany = function(localComp, remoteComp, cid) {
            if (!remoteComp) return localComp;
            if (!localComp) return remoteComp;

            const mergedDeleted = typeof mergeDeletedTombstones === "function"
                ? mergeDeletedTombstones(localComp.deletedEmpIds, remoteComp.deletedEmpIds)
                : { ...(remoteComp.deletedEmpIds || {}), ...(localComp.deletedEmpIds || {}) };

            const localMap = new Map();
            const remoteMap = new Map();
            (localComp.employees || []).forEach(e => { if (e && e.id) localMap.set(normDigitsV100(e.id), e); });
            (remoteComp.employees || []).forEach(e => { if (e && e.id) remoteMap.set(normDigitsV100(e.id), e); });

            const allEmpIds = new Set([...remoteMap.keys(), ...localMap.keys()]);
            const mergedEmployees = [];

            allEmpIds.forEach(empId => {
                const lEmp = localMap.get(empId);
                const rEmp = remoteMap.get(empId);
                const key = cid + "::" + empId;
                const lTs = Number(lEmp?._empUpdatedAt) || 0;
                const rTs = Number(rEmp?._empUpdatedAt) || 0;

                const explicitDelTs = Number(window._basmaV101ExplicitDeletes[key]) || 0;
                if (explicitDelTs > 0 && !lEmp) {
                    mergedDeleted[empId] = Math.max(explicitDelTs, rTs + 300000, Date.now() + 300000);
                    return;
                }

                const changedLocally = Boolean(
                    lEmp && (
                        window._basmaV100DirtyEmps[key] ||
                        window._basmaV101ExplicitActiveIds[key] ||
                        (window._basmaEmpHashes && window._basmaEmpHashes[key] && typeof computeSimpleHash === "function" && computeSimpleHash(lEmp) !== window._basmaEmpHashes[key])
                    )
                );

                if (changedLocally) delete mergedDeleted[empId];

                const delTs = Number(mergedDeleted[empId]) || 0;
                if (delTs > 0 && delTs >= Math.max(lTs, rTs) && !changedLocally) return;

                if (lEmp && !rEmp) {
                    if (changedLocally) lEmp._empUpdatedAt = safeNextTsV100(lEmp, delTs);
                    delete mergedDeleted[empId];
                    mergedEmployees.push(lEmp);
                } else if (!lEmp && rEmp) {
                    mergedEmployees.push(rEmp);
                } else if (lEmp && rEmp) {
                    const protInfo = window._v85ProtectedFinanceEmps && window._v85ProtectedFinanceEmps[key];
                    if (changedLocally || (protInfo && Date.now() <= protInfo.until)) {
                        lEmp._empUpdatedAt = safeNextTsV100(lEmp, rTs);
                        delete mergedDeleted[empId];
                        mergedEmployees.push(lEmp);
                    } else if (lTs > rTs) {
                        mergedEmployees.push(lEmp);
                    } else if (rTs > lTs) {
                        mergedEmployees.push(rEmp);
                    } else {
                        mergedEmployees.push(rEmp);
                    }
                }
            });

            const mergedDepts = { ...(remoteComp.departments || {}), ...(localComp.departments || {}) };
            Object.keys(mergedDepts).forEach(d => {
                const rSubs = Array.isArray(remoteComp.departments?.[d]) ? remoteComp.departments[d] : [];
                const lSubs = Array.isArray(localComp.departments?.[d]) ? localComp.departments[d] : [];
                mergedDepts[d] = Array.from(new Set([...rSubs, ...lSubs]));
            });

            const mergeById = (lArr, rArr, limit) => {
                const map = new Map();
                [...(Array.isArray(rArr) ? rArr : []), ...(Array.isArray(lArr) ? lArr : [])].forEach(it => {
                    if (!it) return;
                    const k = it.id || JSON.stringify(it).slice(0, 120);
                    map.set(k, { ...(map.get(k) || {}), ...it });
                });
                return Array.from(map.values()).slice(0, limit);
            };

            const mergedAlerts = typeof mergeAlertsArrays === "function"
                ? mergeAlertsArrays(localComp.hrAlerts, remoteComp.hrAlerts)
                : (localComp.hrAlerts || remoteComp.hrAlerts || []);

            return {
                ...remoteComp,
                ...localComp,
                departments: mergedDepts,
                deptPasswords: { ...(remoteComp.deptPasswords || {}), ...(localComp.deptPasswords || {}) },
                deptPermissions: { ...(remoteComp.deptPermissions || {}), ...(localComp.deptPermissions || {}) },
                deletedEmpIds: mergedDeleted,
                deletedEmpArchive: { ...(remoteComp.deletedEmpArchive || {}), ...(localComp.deletedEmpArchive || {}) },
                hrAlerts: mergedAlerts,
                deletedJobIds: { ...(remoteComp.deletedJobIds || {}), ...(localComp.deletedJobIds || {}) },
                atsJobs: mergeById(localComp.atsJobs, remoteComp.atsJobs, 200).filter(j => {
                    const delMap = { ...(remoteComp.deletedJobIds || {}), ...(localComp.deletedJobIds || {}) };
                    return !delMap[String(j?.id || "")];
                }),
                atsApplicants: mergeById(localComp.atsApplicants, remoteComp.atsApplicants, 500),
                essRequests: mergeById(localComp.essRequests, remoteComp.essRequests, 200),
                auditLogs: mergeById(localComp.auditLogs, remoteComp.auditLogs, 300),
                performanceReviews: mergeById(localComp.performanceReviews, remoteComp.performanceReviews, 200),
                trainingRecords: mergeById(localComp.trainingRecords, remoteComp.trainingRecords, 200),
                employees: mergedEmployees
            };
        };

        window.smartMergeAllCompanies = function(localCompanies, remoteCompanies) {
            if (!remoteCompanies || typeof remoteCompanies !== "object") return localCompanies;
            if (!localCompanies || typeof localCompanies !== "object") return remoteCompanies;
            const deletedMap = (appData && appData.deletedCompanyIds && typeof appData.deletedCompanyIds === "object")
                ? appData.deletedCompanyIds
                : {};
            const result = {};
            const allCompIds = new Set([...Object.keys(remoteCompanies), ...Object.keys(localCompanies)]);
            allCompIds.forEach(cid => {
                if (deletedMap[cid]) return;
                result[cid] = window.smartMergeSingleCompany(localCompanies[cid], remoteCompanies[cid], cid);
            });
            return result;
        };

        const _v100OrigPush = window.pushToCloud;
        if (typeof _v100OrigPush === "function") {
            window.pushToCloud = async function(silent = true, forceSave = false) {
                const ok = await _v100OrigPush.apply(this, arguments);
                if (ok && !window._v77QueuedPush) {
                    window._basmaV100DirtyEmps = {};
                    window._basmaV101ExplicitDeletes = {};
                    window._basmaV101ExplicitActiveIds = {};
                }
                return ok;
            };
        }

        const _v100OrigPull = window.pullFromCloud;
        if (typeof _v100OrigPull === "function") {
            window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
                if (!forceApply && hasAnyDirtyEmpsV100()) {
                    basmaPendingPush = true;
                }
                return await _v100OrigPull.apply(this, arguments);
            };
        }

        // ==================== 7) محرك المزامنة الفورية (كل 2.5 ثانية) بين المدير ورؤساء الأقسام ====================
        let v101PingInFlight = false;
        async function checkInstantServerVersionV101() {
            if (!isLoggedIn || IS_VIP_HR_DEMO || window.__BASMA_ISOLATED_PUBLIC_PORTAL__ || !navigator.onLine) return;
            if (v101PingInFlight || basmaSbPushing || window._basmaPullInFlight) return;
            if (window._basmaLastScrollTs && (Date.now() - window._basmaLastScrollTs) < 1800) return;

            if (basmaPendingPush) {
                window.pushToCloud(true, false);
                return;
            }
            if (!window._basmaV101SyncVersionRpcAvailable) return;
            if (typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()) return;

            v101PingInFlight = true;
            try {
                const sid = (window._v89DeptSession?.stateId) || (typeof SUPABASE_STATE_ID !== "undefined" ? SUPABASE_STATE_ID : "main");
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_get_sync_version`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({ p_state_id: sid }),
                    cache: "no-store"
                });
                if (res.status === 404) {
                    window._basmaV101SyncVersionRpcAvailable = false;
                    return;
                }
                if (!res.ok) return;
                const j = await res.json().catch(() => null);
                const serverTs = Number(j?.updated_at) || 0;
                const knownTs = Number(window._basmaLastServerTs) || 0;

                if (serverTs > 0 && knownTs > 0 && serverTs !== knownTs) {
                    if (basmaPendingPush || basmaSbPushing || hasAnyDirtyEmpsV100()) return;
                    if (typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()) return;
                    const pulled = await window.pullFromCloud(false, false);
                    if (pulled && typeof showToast === "function") {
                        showToast(sessionRole === "dept_head"
                            ? "⚡ تم تحديث بيانات قسمك لحظياً من الإدارة"
                            : "⚡ تم استلام تحديث لحظي من السحابة"
                        );
                    }
                } else if (serverTs > 0 && knownTs === 0 && window.basmaCloudLoadedOnce) {
                    window._basmaLastServerTs = serverTs;
                }
            } catch (e) {
            } finally {
                v101PingInFlight = false;
            }
        }

        if (window._basmaV101RealtimePollTimer) clearInterval(window._basmaV101RealtimePollTimer);
        window._basmaV101RealtimePollTimer = setInterval(() => {
            if (document.visibilityState === "visible") checkInstantServerVersionV101();
        }, 2500);

        window.addEventListener("focus", () => setTimeout(() => checkInstantServerVersionV101(), 250));

        const _v101OrigReturnDh = window.returnToDhEmployeesList;
        if (typeof _v101OrigReturnDh === "function") {
            window.returnToDhEmployeesList = function() {
                const res = _v101OrigReturnDh.apply(this, arguments);
                setTimeout(() => checkInstantServerVersionV101(), 300);
                return res;
            };
        }

        // ==================== 8) حماية التبويبات المفتوحة وجميع نوافذ التعديل ====================
        if (typeof syncChannel !== "undefined" && syncChannel) {
            syncChannel.onmessage = (ev) => {
                if (ev.data && ev.data.type === "SUPABASE_PUSHED") {
                    if (!isLoggedIn || IS_VIP_HR_DEMO) return;
                    if (basmaPendingPush || basmaSbPushing || hasAnyDirtyEmpsV100()) return;
                    if (typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()) return;
                    if (typeof window.pullFromCloud === "function") {
                        window.pullFromCloud(false, false).then(() => {
                            if (typeof renderAllViews === "function") renderAllViews();
                        }).catch(() => {});
                    }
                }
            };
        }

        const _v100OrigShouldSkipPull = window.shouldSkipAutoCloudPullV81;
        window.shouldSkipAutoCloudPullV81 = function() {
            if (hasAnyDirtyEmpsV100()) return true;
            if (document.getElementById("v102DupCleanerModal")) return true;
            const allEditModals = [
                "v89CustodyDrawer", "v89GlobalCustodyModal",
                "v71DisciplinaryDrawer", "v71ClearanceDrawer", "v71WeeklyRosterModal",
                "deptActiveFinanceModal", "justifiedLeaveModal", "basmaLoanModal",
                "v76FacilityEditorModal", "v76FacilitiesConsoleModal",
                "fieldLabelsModal", "changePasswordModal",
                "v87JobModal", "v87AppModal", "v87CourseModal", "v87PerfModal", "v87TrRecModal", "v87EssPinsModal",
                "zkDirectImportModal", "payrollHoursMapperModal", "smartExcelMapperModal", "closeMonthConfirmModal"
            ];
            for (const id of allEditModals) {
                const el = document.getElementById(id);
                if (el && !el.classList.contains("hidden") && getComputedStyle(el).display !== "none") return true;
            }
            if (typeof _v100OrigShouldSkipPull === "function") {
                return _v100OrigShouldSkipPull.apply(this, arguments);
            }
            return false;
        };
    } catch (err) {
        console.error("[Basma v102 Atomic ID & Dedup warning]", err);
    }
})();
