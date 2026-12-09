// ==================== حزمة الترقية v100: الدرع الشامل للتعديل، تغيير رقم الموظف (ID)، والمزامنة الذكية المؤمّنة مع Supabase ====================
(function initBasmaV100EditAndSyncShield() {
    try {
        function normDigitsV100(raw) {
            return String(raw ?? "")
                .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
                .replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
                .trim();
        }

        function safeNextTsV100(emp, extraTs = 0) {
            return Math.max(
                Date.now(),
                (Number(emp?._empUpdatedAt) || 0) + 1000,
                (Number(appData?.updatedAt) || 0) + 250,
                (Number(extraTs) || 0) + 1000
            );
        }

        window._basmaV100OrigEmpId = "";
        window._basmaV100OrigCompId = "";
        window._basmaV100DirtyEmps = window._basmaV100DirtyEmps || {};

        function markEmpDirtyV100(cid, empId) {
            const cleanId = normDigitsV100(empId);
            if (!cid || !cleanId) return;
            window._basmaV100DirtyEmps[cid + "::" + cleanId] = Date.now();
        }

        function hasAnyDirtyEmpsV100() {
            return Boolean(window._basmaV100DirtyEmps && Object.keys(window._basmaV100DirtyEmps).length > 0);
        }

        // ==================== 1) إصلاح جذري لتعديل رقم الموظف (ID) مع حفظ كامل سجلاته وصوره ومزامنة Supabase ====================
        const _v100OrigSwitchComp = window.switchCompany;
        if (typeof _v100OrigSwitchComp === "function") {
            window.switchCompany = function() {
                window._basmaV100OrigEmpId = "";
                window._basmaV100OrigCompId = "";
                return _v100OrigSwitchComp.apply(this, arguments);
            };
        }

        const _v100OrigLoadForm = window.loadEmployeeToForm;
        if (typeof _v100OrigLoadForm === "function") {
            window.loadEmployeeToForm = async function(empId) {
                const cleanId = normDigitsV100(empId);
                window._basmaV100OrigEmpId = cleanId;
                window._basmaV100OrigCompId = curComp()?.id || "";
                return await _v100OrigLoadForm.apply(this, arguments);
            };
        }

        const _v100OrigClearForm = window.clearEmployeeForm;
        if (typeof _v100OrigClearForm === "function") {
            window.clearEmployeeForm = function() {
                window._basmaV100OrigEmpId = "";
                window._basmaV100OrigCompId = "";
                return _v100OrigClearForm.apply(this, arguments);
            };
        }

        // عرض تنبيه واضح في شارة النموذج عند تغيير رقم الموظف (ID) أثناء التعديل
        function bindIdRenamePreviewV100() {
            const idInputEl = document.getElementById("f_id");
            if (!idInputEl || idInputEl.dataset.v100Bound) return;
            idInputEl.dataset.v100Bound = "1";
            idInputEl.addEventListener("input", () => {
                const origId = normDigitsV100(window._basmaV100OrigEmpId);
                const curId = normDigitsV100(idInputEl.value);
                const badge = document.getElementById("formModeBadge");
                if (badge && origId && curId && origId !== curId && window._basmaV100OrigCompId === (curComp()?.id || "")) {
                    badge.innerText = `🔄 تغيير رقم الموظف (ID): من #${origId} ⬅️ إلى #${curId}`;
                }
            });
        }
        bindIdRenamePreviewV100();

        // الحفاظ على كامل السجلات التاريخية (رواتب/حضور/عُهد/إنذارات/مخالصة/تأمينات) عند تغيير ID في readFormObject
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
                const origId = normDigitsV100(window._basmaV100OrigEmpId);
                const newId = normDigitsV100(obj.id);
                obj.id = newId;

                if (origId && newId && origId !== newId && window._basmaV100OrigCompId === (comp?.id || "")) {
                    const origEmp = (comp?.employees || []).find(e => normDigitsV100(e.id) === origId);
                    if (origEmp) {
                        const merged = { ...origEmp, ...obj, id: newId };
                        const preserveIfEmpty = [
                            "leaveLogs", "financeLogs", "loanPlans", "custodyItems",
                            "disciplinaryLogs", "clearanceData", "monthlyAttendance",
                            "_manualHoursOverrideMonth", "essPin", "payCycle"
                        ];
                        preserveIfEmpty.forEach(k => {
                            if (origEmp[k] !== undefined) {
                                const ov = obj[k];
                                const isEmptyArr = Array.isArray(ov) && ov.length === 0 && Array.isArray(origEmp[k]) && origEmp[k].length > 0;
                                const isEmptyObj = ov && typeof ov === "object" && !Array.isArray(ov) && Object.keys(ov).length === 0 && Object.keys(origEmp[k] || {}).length > 0;
                                if (ov === undefined || ov === null || ov === "" || isEmptyArr || isEmptyObj) {
                                    merged[k] = origEmp[k];
                                }
                            }
                        });
                        ["calcMode", "workHours", "workDays", "extraOvertime", "absenceUnits", "bonus", "deductions"].forEach(k => {
                            if (origEmp[k] !== undefined) merged[k] = origEmp[k];
                        });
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

        const _v100OrigSaveNewEmp = window.saveNewEmployee;
        if (typeof _v100OrigSaveNewEmp === "function") {
            window.saveNewEmployee = async function() {
                const comp = curComp();
                const cid = comp?.id || "";
                const emps = comp?.employees || [];
                const fIdEl = document.getElementById("f_id");
                if (fIdEl) fIdEl.value = normDigitsV100(fIdEl.value);

                const origId = normDigitsV100(window._basmaV100OrigEmpId);
                const newId = normDigitsV100(fIdEl?.value);

                // حالة (أ): تغيير رقم ID لموظف قائم بالفعل
                if (origId && newId && origId !== newId && window._basmaV100OrigCompId === cid) {
                    const oldIdx = emps.findIndex(e => normDigitsV100(e.id) === origId);
                    if (oldIdx !== -1) {
                        const origEmp = emps[oldIdx];
                        if (sessionRole === "dept_head" && origEmp.mainDept !== sessionDept) {
                            alert("لا يمكنك تعديل موظف خارج قسمك!");
                            return;
                        }
                        const conflict = emps.find((e, i) => i !== oldIdx && normDigitsV100(e.id) === newId);
                        if (conflict) {
                            alert(`⛔ رقم الموظف (${newId}) مستخدم بالفعل للموظف (${conflict.name}). يرجى اختيار رقم آخر.`);
                            return;
                        }

                        // رفع الصور الجديدة (إن وُجدت) إلى Supabase Storage تحت الرقم الجديد قبل الحفظ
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

                        const updatedEmp = window.readFormObject();
                        if (!updatedEmp.id || !updatedEmp.name || !updatedEmp.mainDept || !updatedEmp.subDept) {
                            alert("يرجى إدخال رقم الموظف والاسم والقسم!");
                            return;
                        }

                        // نسخ الصور المخزّنة في IndexedDB من الرقم القديم إلى الرقم الجديد إن لم تُرفع صور جديدة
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

                        const renameTs = safeNextTsV100(origEmp);
                        updatedEmp.id = newId;
                        updatedEmp._empUpdatedAt = renameTs;
                        emps[oldIdx] = updatedEmp;

                        // تسجيل الرقم القديم كمحذوف بطابع زمني أعلى من أي ساعة جهاز لمنع عودته في الدمج السحابي
                        if (!comp.deletedEmpIds || typeof comp.deletedEmpIds !== "object") comp.deletedEmpIds = {};
                        comp.deletedEmpIds[origId] = Math.max(Date.now() + 15000, renameTs + 15000);
                        delete comp.deletedEmpIds[newId];
                        if (comp.deletedEmpArchive && comp.deletedEmpArchive[origId]) {
                            delete comp.deletedEmpArchive[origId];
                        }

                        // تحديث مراجع الـ ID القديم في كافة السجلات المرتبطة داخل المنشأة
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

                        markEmpDirtyV100(cid, newId);
                        if (typeof recordAuditLog === "function") {
                            recordAuditLog("بيانات الموظفين", "تعديل رقم الموظف (ID)", updatedEmp.name, newId, `تم تغيير الرقم من (${origId}) إلى (${newId})`);
                        }
                        if (typeof recordDeptHeadAlert === "function") {
                            recordDeptHeadAlert("تعديل رقم الموظف", updatedEmp);
                        }

                        window._basmaV100OrigEmpId = "";
                        window._basmaV100OrigCompId = "";
                        appData.isDefaultSeed = false;

                        const synced = await persistData();
                        clearEmployeeForm();
                        if (sessionRole === "dept_head" && typeof returnToDhEmployeesList === "function") {
                            returnToDhEmployeesList();
                        }
                        showToast(synced === false
                            ? `⏳ تم تغيير رقم (${updatedEmp.name}) من #${origId} إلى #${newId} محلياً وجاري المزامنة...`
                            : `✅ تم تغيير رقم الموظف (${updatedEmp.name}) من #${origId} إلى #${newId} وحفظه سحابياً`
                        );
                        return;
                    }
                }

                // حالة (ب): حفظ/تعديل عادي بدون تغيير الـ ID
                if (newId) markEmpDirtyV100(cid, newId);
                const res = await _v100OrigSaveNewEmp.apply(this, arguments);
                window._basmaV100OrigEmpId = "";
                window._basmaV100OrigCompId = "";
                return res;
            };

            window.updateExistingEmployee = async function() {
                return await window.saveNewEmployee();
            };
        }

        // ==================== 2) تغليف كل عمليات تعديل الرواتب، العملة، البصمة، وتدوير الصور بختم وقت وحماية مزامنة ====================
        function wrapEmpFieldMutatorV100(fnName, extraUploadPhoto = false) {
            const orig = window[fnName];
            if (typeof orig !== "function") return;
            window[fnName] = async function(empId) {
                const comp = curComp();
                const cleanId = normDigitsV100(empId);
                const emp = (comp?.employees || []).find(e => normDigitsV100(e.id) === cleanId);
                const args = Array.from(arguments);
                if (emp) {
                    args[0] = emp.id; // تمرير emp.id الدقيق لتجنب فشل مقارنة ===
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

        wrapEmpFieldMutatorV100("updateEmpPayrollField");
        wrapEmpFieldMutatorV100("updatePayrollBaseSalaryV74");
        wrapEmpFieldMutatorV100("changeEmpCalcMode");
        wrapEmpFieldMutatorV100("changeEmpPayCycle");
        wrapEmpFieldMutatorV100("changeEmpCurrency");
        wrapEmpFieldMutatorV100("toggleEmpBiometricStatus");
        wrapEmpFieldMutatorV100("saveDisciplinaryRecordV71");
        wrapEmpFieldMutatorV100("deleteDisciplinaryRecordV71");
        wrapEmpFieldMutatorV100("quickUpdateHealthCardV71");
        wrapEmpFieldMutatorV100("saveCustodyItemV89");
        wrapEmpFieldMutatorV100("changeCustodyStatusV89");
        wrapEmpFieldMutatorV100("deleteCustodyItemV89");
        wrapEmpFieldMutatorV100("stopEmployeeWorkV81");
        wrapEmpFieldMutatorV100("rotateSavedEmpPhoto", true);

        // ==================== 3) تحصين حذف الموظف ضد اختلاف ساعة الأجهزة ====================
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
                    comp.deletedEmpIds[cleanId] = Math.max(Number(comp.deletedEmpIds[cleanId]) || 0, maxPrevTs + 15000);
                    delete window._basmaV100DirtyEmps[comp.id + "::" + cleanId];
                }
                return res;
            };
        }

        // ==================== 4) إصلاح الدمج الذكي (Smart Merge) ضد اختلاف ساعات الأجهزة + دمج الطلبات والتدقيق ====================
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
                        if (comp.deletedEmpIds[cleanId]) {
                            delete comp.deletedEmpIds[cleanId];
                        }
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
                const delTs = Number(mergedDeleted[empId]) || 0;
                const lTs = Number(lEmp?._empUpdatedAt) || 0;
                const rTs = Number(rEmp?._empUpdatedAt) || 0;
                const key = cid + "::" + empId;

                const changedLocally = Boolean(
                    lEmp && (
                        window._basmaV100DirtyEmps[key] ||
                        (window._basmaEmpHashes && window._basmaEmpHashes[key] && typeof computeSimpleHash === "function" && computeSimpleHash(lEmp) !== window._basmaEmpHashes[key])
                    )
                );

                // إذا حُذف الموظف بتاريخ أحدث ولم يُعد إضافته محلياً الآن، لا يُعاد
                if (delTs > 0 && delTs >= Math.max(lTs, rTs) && !changedLocally) {
                    return;
                }

                if (lEmp && !rEmp) {
                    mergedEmployees.push(lEmp);
                } else if (!lEmp && rEmp) {
                    mergedEmployees.push(rEmp);
                } else if (lEmp && rEmp) {
                    const protInfo = window._v85ProtectedFinanceEmps && window._v85ProtectedFinanceEmps[key];
                    if (changedLocally || (protInfo && Date.now() <= protInfo.until)) {
                        // التعديل المحلي يفوز دائماً ويأخذ طابعاً زمنياً أعلى من السيرفر لتجاوز أي فرق ساعة بين الأجهزة
                        lEmp._empUpdatedAt = safeNextTsV100(lEmp, rTs);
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

            // دمج الأقسام والصلاحيات وكلمات السر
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
                essRequests: mergeById(localComp.essRequests, remoteComp.essRequests, 200),
                auditLogs: mergeById(localComp.auditLogs, remoteComp.auditLogs, 300),
                performanceReviews: mergeById(localComp.performanceReviews, remoteComp.performanceReviews, 200),
                trainingRecords: mergeById(localComp.trainingRecords, remoteComp.trainingRecords, 200),
                employees: mergedEmployees
            };
        };

        // تغليف smartMergeAllCompanies صراحة لضمان استدعاء نسختنا المطوّرة من smartMergeSingleCompany دائماً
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

        // تنظيف علامات التعديل المحلي فقط بعد نجاح الرفع السحابي فعلياً
        const _v100OrigPush = window.pushToCloud;
        if (typeof _v100OrigPush === "function") {
            window.pushToCloud = async function(silent = true, forceSave = false) {
                const ok = await _v100OrigPush.apply(this, arguments);
                if (ok && !window._v77QueuedPush) {
                    window._basmaV100DirtyEmps = {};
                }
                return ok;
            };
        }

        // حماية pullFromCloud حتى لا تمسح تعديلات محلية معلّقة (dirty)
        const _v100OrigPull = window.pullFromCloud;
        if (typeof _v100OrigPull === "function") {
            window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
                if (!forceApply && hasAnyDirtyEmpsV100()) {
                    basmaPendingPush = true;
                }
                return await _v100OrigPull.apply(this, arguments);
            };
        }

        // ==================== 5) حماية إشارة المزامنة بين التبويبات المفتوحة حتى لا تمسح التعديلات الجارية ====================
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

        // ==================== 6) حماية جميع نوافذ وأدراج التعديل من السحب الخلفي التلقائي ====================
        const _v100OrigShouldSkipPull = window.shouldSkipAutoCloudPullV81;
        window.shouldSkipAutoCloudPullV81 = function() {
            if (hasAnyDirtyEmpsV100()) return true;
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
                if (el && !el.classList.contains("hidden") && getComputedStyle(el).display !== "none") {
                    return true;
                }
            }
            if (typeof _v100OrigShouldSkipPull === "function") {
                return _v100OrigShouldSkipPull.apply(this, arguments);
            }
            return false;
        };
    } catch (err) {
        console.error("[Basma v100 Edit & Sync Shield warning]", err);
    }
})();
