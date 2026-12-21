// ==================== 06. مولّد الإضبارة الانتقائي v72، التأمينات الاجتماعية 24.1%، والتحصين الأمني Supabase Auth + RLS v75 ====================
// ==================== 72. حزمة الترقية v72: مولّد الإضبارة الذكي الانتقائي + تعديل بيانات الطرف الأول + الاستقالة + براءة الذمة + شهادة الخبرة ====================

    function getDefaultFirstPartyV72() {
        const comp = curComp() || {};
        const cleanCompName = String(comp.name || "المنشأة").split("(")[0].trim();

        const baseDef = {
            name: String(comp.ownerName || "").trim(),
            facility: cleanCompName,
            facilityAddress: "",
            repName: "",
            repGeneralNo: "",
            repSpecialNo: "",
            repRegNo: "",
            nationality: "عربي سوري",
            idRegistry: "",
            khana: "",
            idIssueDate: "",
            natId: "",
            birthPlace: "",
            dob: "",
            address: ""
        };

        const saved = comp.contractFirstParty || {};
        return { ...baseDef, ...saved };
    }

    function ensureDossierPreviewModalV72() {
        // استبدال النافذة القديمة بالكامل بالنسخة المطورة v72
        const old = document.getElementById("basmaDossierPreviewModal");
        if (old && !old.hasAttribute("data-v72")) old.remove();
        if (document.getElementById("basmaDossierPreviewModal")) return;

        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaDossierPreviewModal" data-v72="1" class="fixed inset-0 bg-slate-950/80 hidden items-center justify-center p-3 backdrop-blur-sm" onclick="if(event.target===this) closeDossierPreviewModal()">
                <div class="lux-card max-w-4xl w-full p-5 text-right space-y-4 max-h-[94vh] overflow-y-auto border-2 border-teal-500">
                    <!-- الترويسة -->
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="font-title text-base font-black">📁 مولّد إضبارة العمل والوثائق الرسمية (PDF)</h3>
                            <p class="text-xs font-bold opacity-75 mt-0.5">حدّد المستندات التي تريد توليدها، راجع بيانات الموظف والطرف الأول، ثم اضغط توليد</p>
                        </div>
                        <button type="button" onclick="closeDossierPreviewModal()" class="btn-lux btn-dark-lux !py-1 !px-3">✕ إغلاق</button>
                    </div>

                    <!-- 1. اختيار المستندات المطلوب توليدها -->
                    <div class="p-3.5 rounded-2xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <span class="text-xs font-black">📌 1. اختر المستندات المطلوب تضمينها في ملف الـ PDF:</span>
                            <div class="flex flex-wrap items-center gap-1.5">
                                <button type="button" onclick="applyDossierPresetV72('all')" class="v72-preset-btn">✅ الكل</button>
                                <button type="button" onclick="applyDossierPresetV72('basic')" class="v72-preset-btn">📁 الأساسية</button>
                                <button type="button" onclick="applyDossierPresetV72('contract')" class="v72-preset-btn">📜 العقد فقط</button>
                                <button type="button" onclick="applyDossierPresetV72('id')" class="v72-preset-btn">🪪 الهوية فقط</button>
                                <button type="button" onclick="applyDossierPresetV72('offboard')" class="v72-preset-btn">🚪 حزمة نهاية الخدمة</button>
                            </div>
                        </div>

                        <div class="v72-doc-grid">
                            <label class="v72-doc-card is-checked">
                                <input type="checkbox" id="dp_inc_cover" checked onchange="syncDossierDocCardsV72()">
                                <span>📘 غلاف وفهرس الإضبارة</span>
                            </label>
                            <label class="v72-doc-card is-checked">
                                <input type="checkbox" id="dp_inc_contract" checked onchange="syncDossierDocCardsV72()">
                                <span>📜 عقد العمل الفردي</span>
                            </label>
                            <label class="v72-doc-card is-checked">
                                <input type="checkbox" id="dp_inc_idCard" checked onchange="syncDossierDocCardsV72()">
                                <span>🪪 صورة الهوية <small id="dp_hint_idCard" class="opacity-70"></small></span>
                            </label>
                            <label class="v72-doc-card">
                                <input type="checkbox" id="dp_inc_civilReg" onchange="syncDossierDocCardsV72()">
                                <span>📄 إخراج القيد <small id="dp_hint_civilReg" class="opacity-70"></small></span>
                            </label>
                            <label class="v72-doc-card is-checked">
                                <input type="checkbox" id="dp_inc_resignation" checked onchange="syncDossierDocCardsV72()">
                                <span>📝 نموذج استقالة جاهز</span>
                            </label>
                            <label class="v72-doc-card is-checked">
                                <input type="checkbox" id="dp_inc_clearance" checked onchange="syncDossierDocCardsV72()">
                                <span>📑 ورقة براءة ذمة ومخالصة</span>
                            </label>
                            <label class="v72-doc-card is-checked">
                                <input type="checkbox" id="dp_inc_experience" checked onchange="syncDossierDocCardsV72()">
                                <span>🏅 شهادة خبرة باسم المنشأة</span>
                            </label>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-bold opacity-85">
                            <span id="dp_selectedSummaryCount">المستندات المحددة: 6 مستندات</span>
                            <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
                                <input type="checkbox" id="dp_idColorMode" class="w-3.5 h-3.5 accent-sky-600">
                                <span>طباعة صورة الهوية بالألوان (اتركه فارغاً للأبيض والأسود الاقتصادي)</span>
                            </label>
                        </div>
                    </div>

                    <!-- 2. قسم تعديل بيانات الطرف الأول بالعقد (قابل للفتح والطي مع الحفظ الدائم للمنشأة) -->
                    <div class="v72-fp-panel space-y-2.5 text-xs">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <span class="font-black text-amber-800">🏢 2. بيانات الطرف الأول في العقد والوثائق:</span>
                                <span id="dp_fpSummaryPill" class="mr-1.5 px-2.5 py-0.5 rounded-full bg-white/80 border border-amber-400/60 text-slate-900 font-extrabold text-[11px]"></span>
                            </div>
                            <button type="button" id="dp_toggleFpBtn" onclick="toggleFirstPartyEditorV72()" class="btn-lux btn-basma-advance !py-1 !px-3.5 !text-[11px]">
                                <span>✏️ تعديل بيانات الطرف الأول</span>
                            </button>
                        </div>

                        <div id="dp_fpFieldsWrap" class="hidden pt-2.5 mt-2 border-t space-y-3" style="border-color:rgba(217,119,6,0.3);">
                            <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                                <div>
                                    <label class="block font-extrabold mb-1">اسم الطرف الأول (صاحب العمل) *:</label>
                                    <input type="text" id="fp_name" oninput="refreshFpSummaryPillV72()" class="w-full lux-input font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">اسم المنشأة *:</label>
                                    <input type="text" id="fp_facility" oninput="refreshFpSummaryPillV72()" class="w-full lux-input font-bold">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">عنوان المنشأة:</label>
                                    <input type="text" id="fp_facilityAddress" class="w-full lux-input">
                                </div>

                                <div>
                                    <label class="block font-extrabold mb-1">الجنسية:</label>
                                    <input type="text" id="fp_nationality" class="w-full lux-input text-center">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">أمين السجل المدني في:</label>
                                    <input type="text" id="fp_idRegistry" class="w-full lux-input text-center">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">الخانة (خــــ):</label>
                                    <input type="text" id="fp_khana" class="w-full lux-input text-center">
                                </div>

                                <div>
                                    <label class="block font-extrabold mb-1">تاريخ منح هوية الطرف الأول:</label>
                                    <input type="text" id="fp_idIssueDate" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">الرقم الوطني للطرف الأول:</label>
                                    <input type="text" id="fp_natId" class="w-full lux-input num-mono text-center">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">مكان الولادة:</label>
                                    <input type="text" id="fp_birthPlace" class="w-full lux-input text-center">
                                </div>

                                <div>
                                    <label class="block font-extrabold mb-1">تاريخ ولادة الطرف الأول:</label>
                                    <input type="text" id="fp_dob" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">عنوانه في معرض تنفيذ العقد:</label>
                                    <input type="text" id="fp_address" class="w-full lux-input">
                                </div>
                                <div>
                                    <label class="block font-extrabold mb-1">يمثله السيد/ة (الوكيل - اختياري):</label>
                                    <input type="text" id="fp_repName" placeholder="اتركه فارغاً للتنقيط..." class="w-full lux-input">
                                </div>
                            </div>

                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <label class="inline-flex items-center gap-2 font-extrabold cursor-pointer select-none">
                                    <input type="checkbox" id="fp_saveAsCompanyDefault" checked class="w-4 h-4 accent-amber-600">
                                    <span>💾 حفظ بيانات الطرف الأول كافتراضي لهذه المنشأة (تُطبّق تلقائياً على جميع العقود القادمة)</span>
                                </label>
                                <button type="button" onclick="saveFirstPartyOnlyV72()" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>💾 حفظ الطرف الأول الآن</span></button>
                            </div>
                        </div>
                    </div>

                    <!-- 3. بيانات الطرف الثاني (العامل) والعقد -->
                    <div class="space-y-2.5 text-xs">
                        <div class="font-black text-sky-700">👤 3. بيانات الطرف الثاني (العامل) والعقد:</div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <div>
                                <label class="block font-extrabold mb-1">اسم العامل الكامل *:</label>
                                <input type="text" id="dp_name" class="w-full lux-input font-bold">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">اسم الأم (والدته/):</label>
                                <input type="text" id="dp_motherName" placeholder="مثال: عائشة" class="w-full lux-input">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">الرقم الوطني:</label>
                                <input type="text" id="dp_natId" class="w-full lux-input num-mono text-center">
                            </div>

                            <div>
                                <label class="block font-extrabold mb-1">مكان الولادة:</label>
                                <input type="text" id="dp_birthPlace" placeholder="حماة" class="w-full lux-input text-center">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">تاريخ الولادة:</label>
                                <input type="text" id="dp_dob" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">الصادرة عن أمين السجل المدني في:</label>
                                <input type="text" id="dp_idRegistry" placeholder="حماة" class="w-full lux-input text-center font-bold">
                            </div>

                            <div>
                                <label class="block font-extrabold mb-1">الخانة (خــــــــ):</label>
                                <input type="text" id="dp_khana" placeholder="مثال: الحاضر 12" class="w-full lux-input text-center font-bold">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">تاريخ منح الهوية:</label>
                                <input type="text" id="dp_idIssueDate" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">عنوانه في معرض تنفيذ هذا العقد:</label>
                                <input type="text" id="dp_address" placeholder="حماة – ..." class="w-full lux-input">
                            </div>

                            <div>
                                <label class="block font-extrabold mb-1">المهنة (في مقدمة العقد والخبرة):</label>
                                <input type="text" id="dp_job" placeholder="مثال: طباخ / كاشير" class="w-full lux-input">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">أو بعمل عامل (القسم):</label>
                                <input type="text" id="dp_workType" placeholder="مثال: مطبخ / صالة" class="w-full lux-input">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">الأجر الشهري بالعقد (ل.س):</label>
                                <input type="text" id="dp_salary" placeholder="مثال: 1400000" class="w-full lux-input num-mono text-center font-bold">
                            </div>

                            <div>
                                <label class="block font-extrabold mb-1">تاريخ بداية العقد / المباشرة:</label>
                                <input type="text" id="dp_startDate" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">تاريخ نهاية العقد (مادة 2):</label>
                                <input type="text" id="dp_endDate" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">تاريخ تحرير العقد:</label>
                                <input type="text" id="dp_signDate" placeholder="YYYY-MM-DD" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                            </div>
                        </div>
                    </div>

                    <!-- 4. بيانات إضافية اختيارية للاستقالة وبراءة الذمة وشهادة الخبرة -->
                    <div id="dp_extraDocsFieldsWrap" class="p-3.5 rounded-2xl border space-y-2.5 text-xs" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="font-black text-purple-700">🚪 4. تفاصيل أوراق الاستقالة وبراءة الذمة وشهادة الخبرة (اختياري — يُترك منقطاً للتعبئة اليدوية إن كان فارغاً):</div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <div>
                                <label class="block font-extrabold mb-1">تاريخ الاستقالة / آخر يوم عمل:</label>
                                <input type="text" id="dp_resignDate" placeholder="فارغ = فراغ منقّط للتوقيع" onblur="smartFormatDateInput(this)" class="w-full lux-input num-mono text-center">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">سبب الاستقالة (بنموذج الاستقالة):</label>
                                <input type="text" id="dp_resignReason" value="ظروف وأسباب شخصية خاصة" class="w-full lux-input">
                            </div>
                            <div>
                                <label class="block font-extrabold mb-1">مبلغ المخالصة (في براءة الذمة - ل.س):</label>
                                <input type="text" id="dp_clearanceAmount" placeholder="فارغ = فراغ منقّط للمبلغ" class="w-full lux-input num-mono text-center">
                            </div>
                        </div>
                    </div>

                    <!-- أزرار الاعتماد والتوليد -->
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <label class="inline-flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none">
                            <input type="checkbox" id="dp_saveToProfile" checked class="w-4 h-4 accent-teal-600">
                            <span>حفظ تعديلات بيانات العامل في بطاقته على Supabase</span>
                        </label>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="closeDossierPreviewModal()" class="btn-lux btn-dark-lux">إلغاء</button>
                            <button type="button" onclick="confirmAndGenerateDossierPdf()" class="btn-lux btn-basma-dossier !px-6 !py-2.5">
                                <span id="dp_generateBtnLabel">📄 اعتماد وتوليد المستندات المحددة (PDF)</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    window.toggleFirstPartyEditorV72 = function() {
        const panel = document.getElementById("dp_fpFieldsWrap");
        const btn = document.getElementById("dp_toggleFpBtn");
        if (!panel) return;
        const willShow = panel.classList.contains("hidden");
        panel.classList.toggle("hidden", !willShow);
        if (btn) btn.innerHTML = willShow ? `<span>▲ إخفاء حقول الطرف الأول</span>` : `<span>✏️ تعديل بيانات الطرف الأول</span>`;
    };

    window.refreshFpSummaryPillV72 = function() {
        const pill = document.getElementById("dp_fpSummaryPill");
        if (!pill) return;
        const n = document.getElementById("fp_name")?.value.trim() || "غير محدد";
        const f = document.getElementById("fp_facility")?.value.trim() || "المنشأة";
        pill.innerText = `${n} — منشأة ${f}`;
    };

    function readFirstPartyFromModalV72() {
        const g = (id) => (document.getElementById(id)?.value || "").trim();
        return {
            name: g("fp_name"),
            facility: g("fp_facility"),
            facilityAddress: g("fp_facilityAddress"),
            repName: g("fp_repName"),
            nationality: g("fp_nationality") || "عربي سوري",
            idRegistry: g("fp_idRegistry"),
            khana: g("fp_khana"),
            idIssueDate: g("fp_idIssueDate"),
            natId: g("fp_natId"),
            birthPlace: g("fp_birthPlace"),
            dob: g("fp_dob"),
            address: g("fp_address") || g("fp_facilityAddress")
        };
    }

    window.saveFirstPartyOnlyV72 = async function() {
        const fp = readFirstPartyFromModalV72();
        curComp().contractFirstParty = fp;
        refreshFpSummaryPillV72();
        if (typeof recordAuditLog === "function") {
            recordAuditLog("إعدادات العقود", "تحديث بيانات الطرف الأول", fp.name || "الطرف الأول", curComp().id, `المنشأة: ${fp.facility}`);
        }
        await persistData();
        showToast("✅ تم حفظ بيانات الطرف الأول للمنشأة على السحابة بنجاح");
    };

    window.syncDossierDocCardsV72 = function() {
        const ids = ["cover", "contract", "idCard", "civilReg", "resignation", "clearance", "experience"];
        let cnt = 0;
        ids.forEach(k => {
            const cb = document.getElementById("dp_inc_" + k);
            if (!cb) return;
            cb.closest(".v72-doc-card")?.classList.toggle("is-checked", cb.checked);
            if (cb.checked) cnt++;
        });
        const sumEl = document.getElementById("dp_selectedSummaryCount");
        if (sumEl) sumEl.innerText = cnt === 0 ? "⚠️ لم يتم تحديد أي مستند!" : `المستندات المحددة للتوليد: ${cnt} ${cnt === 1 ? 'مستند' : 'مستندات'}`;
        const btnLbl = document.getElementById("dp_generateBtnLabel");
        if (btnLbl) btnLbl.innerText = cnt > 0 ? `📄 توليد (${cnt}) ${cnt === 1 ? 'مستند' : 'مستندات'} بصيغة PDF` : "📄 اختر مستنداً واحداً على الأقل";

        const needExtra = Boolean(
            document.getElementById("dp_inc_resignation")?.checked ||
            document.getElementById("dp_inc_clearance")?.checked ||
            document.getElementById("dp_inc_experience")?.checked
        );
        const extraWrap = document.getElementById("dp_extraDocsFieldsWrap");
        if (extraWrap) extraWrap.style.display = needExtra ? "block" : "none";
    };

    window.applyDossierPresetV72 = function(preset) {
        const hasCivil = Boolean(window._basmaPendingDossierEmp?.civilRegImg);
        const map = {
            all:      { cover: true,  contract: true,  idCard: true,  civilReg: hasCivil, resignation: true,  clearance: true,  experience: true },
            basic:    { cover: true,  contract: true,  idCard: true,  civilReg: hasCivil, resignation: false, clearance: false, experience: false },
            contract: { cover: false, contract: true,  idCard: false, civilReg: false,    resignation: false, clearance: false, experience: false },
            id:       { cover: false, contract: false, idCard: true,  civilReg: false,    resignation: false, clearance: false, experience: false },
            offboard: { cover: false, contract: false, idCard: false, civilReg: false,    resignation: true,  clearance: true,  experience: true }
        };
        const cfg = map[preset] || map.all;
        Object.entries(cfg).forEach(([k, v]) => {
            const cb = document.getElementById("dp_inc_" + k);
            if (cb) cb.checked = Boolean(v);
        });
        syncDossierDocCardsV72();
    };

    window.openDossierPreviewModal = function(empData) {
        ensureDossierPreviewModalV72();
        window._basmaPendingDossierEmp = empData;

        const todayStr = getBasmaLocalDateIso();
        const startStr = empData.hireDate || todayStr;
        const sp = parseDatePartsDMY(startStr);
        const endStr = sp ? `${sp.y + 1}-${String(sp.m).padStart(2, "0")}-${String(sp.d).padStart(2, "0")}` : "";

        const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ""; };
        setV("dp_name", empData.name || "");
        setV("dp_motherName", empData.motherName || "");
        setV("dp_natId", empData.natId || "");
        setV("dp_birthPlace", empData.birthPlace || "حماة");
        setV("dp_idRegistry", empData.idRegistry || empData.birthPlace || "حماة");
        setV("dp_dob", empData.dob || "");
        setV("dp_khana", empData.khana || "");
        setV("dp_idIssueDate", empData.idIssueDate || "");
        setV("dp_address", empData.address || "");
        setV("dp_job", empData.subDept || "");
        setV("dp_workType", empData.mainDept || "");
        setV("dp_salary", (Number(empData.salary) || 0) > 0 ? String(empData.salary) : "");
        setV("dp_startDate", startStr);
        setV("dp_endDate", endStr);
        setV("dp_signDate", startStr);

        // تعبئة حقول الاستقالة وبراءة الذمة
        setV("dp_resignDate", empData.endDate || "");
        setV("dp_resignReason", empData.clearanceRecord?.notes || "ظروف وأسباب شخصية خاصة");
        setV("dp_clearanceAmount", empData.clearanceRecord?.netSettlement ? String(empData.clearanceRecord.netSettlement) : "");

        // تعبئة حقول الطرف الأول المحفوظة للمنشأة
        const fp = getDefaultFirstPartyV72();
        setV("fp_name", fp.name);
        setV("fp_facility", fp.facility);
        setV("fp_facilityAddress", fp.facilityAddress);
        setV("fp_repName", fp.repName);
        setV("fp_nationality", fp.nationality);
        setV("fp_idRegistry", fp.idRegistry);
        setV("fp_khana", fp.khana);
        setV("fp_idIssueDate", fp.idIssueDate);
        setV("fp_natId", fp.natId);
        setV("fp_birthPlace", fp.birthPlace);
        setV("fp_dob", fp.dob);
        setV("fp_address", fp.address);
        refreshFpSummaryPillV72();

        // إظهار حالة توفر صورة الهوية وإخراج القيد
        const hasId = Boolean(empData.idFrontImg || empData.idBackImg);
        const hasCivil = Boolean(empData.civilRegImg);
        const idHint = document.getElementById("dp_hint_idCard");
        const civHint = document.getElementById("dp_hint_civilReg");
        if (idHint) idHint.innerText = hasId ? "(مرفقة ✓)" : "(إطار فارغ)";
        if (civHint) civHint.innerText = hasCivil ? "(مرفق ✓)" : "(غير مرفق)";

        applyDossierPresetV72("all");
        const m = document.getElementById("basmaDossierPreviewModal");
        m.classList.remove("hidden");
        m.classList.add("flex");
    };

    // ---- الصفحة 1 المحدّثة: غلاف الإضبارة ببيانات الطرف الأول القابلة للتعديل وفهرس حي ----
    function buildDossierCoverHtmlV72(emp, fp, opts, personalDataUrl, hasIdDoc, hasCivilDoc) {
        const compName = fp.facility || (curComp()?.name || "المنشأة").split("(")[0].trim();
        const facAddr = fp.facilityAddress || "حماة";
        const ownerDisplay = fp.name ? `السيد/ة ${fp.name} — منشأة ${compName}` : `إدارة منشأة ${compName}`;
        const todayStr = getBasmaLocalDateIso();
        const ageVal = calcAge(emp.dob);
        const jobTitle = emp.contractJob ? `${emp.contractWorkType || emp.mainDept || ''} — ${emp.contractJob}` : (emp.subDept ? `${emp.mainDept || ''} — ${emp.subDept}` : (emp.mainDept || '—'));
        const hasAnyId = hasIdDoc || hasCivilDoc;

        const indexRows = [
            { title: "عقد العمل الفردي وفق قانون العمل رقم (17) لعام 2010", ok: opts.contract },
            { title: "صورة البطاقة الشخصية (الوجهين) أو إخراج قيد مدني", ok: (opts.idCard && hasAnyId) || (opts.civilReg && hasCivilDoc) },
            { title: "الصورة الشخصية للموظف", ok: Boolean(personalDataUrl) },
            { title: "نموذج طلب الاستقالة من العمل", ok: opts.resignation },
            { title: "وثيقة براءة الذمة والمخالصة النهائية", ok: opts.clearance },
            { title: "شهادة الخبرة والعمل المعتمدة باسم المنشأة", ok: opts.experience },
            { title: "الشهادة الصحية / خلاصة السجل العدلي / التأمينات الاجتماعية", ok: false, blank: true }
        ];

        return `
            <div dir="rtl" style="width:794px;height:1123px;padding:36px 42px;background:#ffffff;color:#0f172a;font-family:Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;border:2px solid #1e3a5f;letter-spacing:0;">
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px double #1e3a5f;padding-bottom:12px;">
                        <div style="text-align:right;line-height:1.65;">
                            <div style="font-size:14.5px;font-weight:700;color:#1e3a5f;">الجمهورية العربية السورية</div>
                            <div style="font-size:20px;font-weight:700;color:#0f172a;margin-top:2px;">منشأة ${escDossierHtml(compName)}</div>
                            <div style="font-size:12.5px;font-weight:700;color:#334155;">إدارة الموارد البشرية وشؤون العاملين — ${escDossierHtml(facAddr)}</div>
                        </div>
                        <div style="text-align:left;font-size:12px;font-weight:700;border:1.5px solid #1e3a5f;border-radius:8px;padding:8px 14px;background:#f8fafc;line-height:1.75;">
                            <div>رقم الإضبارة: <span style="font-size:14px;">#${escDossierHtml(emp.id || '—')}</span></div>
                            <div>تاريخ التنظيم: <span>${todayStr}</span></div>
                        </div>
                    </div>

                    <div style="margin:22px 0 20px;display:flex;align-items:center;justify-content:space-between;gap:18px;">
                        <div style="flex:1;text-align:center;border:3px solid #1e3a5f;border-radius:12px;padding:18px 16px;background:#f8fafc;">
                            <div style="font-size:30px;font-weight:700;color:#0f172a;line-height:1.35;">إضبارة عمل موظف</div>
                            <div style="font-size:13.5px;font-weight:700;color:#334155;margin-top:5px;">ملف شخصي ووظيفي معتمد وفق أحكام قانون العمل رقم (17) لعام 2010</div>
                        </div>
                        <div id="dossierPersonalSlot" style="width:116px;height:138px;border:2px solid #1e3a5f;border-radius:8px;background:#ffffff;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">
                            ${personalDataUrl ? '' : `<span style="font-size:11.5px;font-weight:700;color:#64748b;text-align:center;padding:8px;">صورة شخصية<br>(4×4)</span>`}
                        </div>
                    </div>

                    <div style="font-size:14.5px;font-weight:700;color:#1e3a5f;margin-bottom:7px;border-right:4px solid #1e3a5f;padding-right:10px;">
                        أولاً: البيانات الشخصية والوظيفية لصاحب الإضبارة
                    </div>
                    <table style="width:100%;border-collapse:collapse;border:2px solid #1e3a5f;font-size:13px;color:#0f172a;">
                        <tr>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:24%;">الاسم الكامل للعامل:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;font-size:14.5px;width:36%;">${escDossierHtml(emp.name || '—')}</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:18%;">اسم الأم:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;width:22%;">${escDossierHtml(emp.motherName || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">الرقم الوطني:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;font-size:13.5px;">${escDossierHtml(emp.natId || '—')}</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">الخانة (خ):</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.khana || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">مكان وتاريخ الولادة:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.birthPlace || 'حماة')} ${emp.dob ? '— ' + escDossierHtml(emp.dob) : ''} ${ageVal !== '' ? '(' + ageVal + ' سنة)' : ''}</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">الجنس / الحالة:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.gender || 'ذكر')} — ${escDossierHtml(emp.maritalStatus || 'عازب')}</td>
                        </tr>
                        <tr>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">القسم والعمل المكلف به:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(jobTitle)}</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">تاريخ المباشرة:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.contractStartDate || emp.hireDate || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">العنوان السكني:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.address || '—')}</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">رقم الهاتف:</td>
                            <td style="padding:9px 11px;border:1px solid #64748b;font-weight:700;" dir="ltr">${escDossierHtml(emp.phone || '—')}</td>
                        </tr>
                    </table>

                    <div style="font-size:14.5px;font-weight:700;color:#1e3a5f;margin:22px 0 7px;border-right:4px solid #1e3a5f;padding-right:10px;">
                        ثانياً: فهرس ومحتويات إضبارة العمل
                    </div>
                    <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:13px;color:#0f172a;">
                        <tr style="background:#1e3a5f;color:#ffffff;">
                            <th style="padding:8px;border:1px solid #1e3a5f;width:10%;text-align:center;">م</th>
                            <th style="padding:8px 12px;border:1px solid #1e3a5f;text-align:right;">الوثيقة / المستند</th>
                            <th style="padding:8px;border:1px solid #1e3a5f;width:22%;text-align:center;">حالة التوفر</th>
                        </tr>
                        ${indexRows.map((r, i) => `
                            <tr style="${i % 2 === 1 ? 'background:#f8fafc;' : ''}">
                                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;">${i + 1}</td>
                                <td style="padding:8px 12px;border:1px solid #94a3b8;font-weight:700;">${r.title}</td>
                                <td style="padding:8px;border:1px solid #94a3b8;text-align:center;font-weight:700;color:${r.ok ? '#047857' : '#64748b'};">${r.ok ? '☑ مرفق' : (r.blank ? '☐ .................' : '☐ غير مرفق')}</td>
                            </tr>
                        `).join("")}
                    </table>
                </div>

                <div style="border-top:2px solid #1e3a5f;padding-top:14px;display:flex;justify-content:space-between;align-items:flex-end;font-size:13px;font-weight:700;">
                    <div style="text-align:center;width:44%;">
                        <div>تنظيم وتدقيق</div>
                        <div style="margin-top:5px;">إدارة الموارد البشرية</div>
                        <div style="margin-top:24px;color:#64748b;">........................................</div>
                    </div>
                    <div style="text-align:center;width:48%;">
                        <div>اعتماد صاحب المنشأة</div>
                        <div style="margin-top:5px;">${escDossierHtml(ownerDisplay)}</div>
                        <div style="margin-top:24px;color:#64748b;">........................................</div>
                    </div>
                </div>
            </div>
        `;
    }

    // ---- الصفحة 2 المحدّثة: عقد العمل الفردي المطابق للوورد ببيانات الطرف الأول الديناميكية ----
    function buildExactWordContractHtmlV72(emp, fp) {
        // بيانات الطرف الأول الديناميكية القابلة للتعديل
        const fpNameTxt = fp.name ? escDossierHtml(fp.name) : "..................................";
        const fpFacTxt = fp.facility ? escDossierHtml(fp.facility) : "........................";
        const fpFacAddrTxt = fp.facilityAddress ? toArabicDigits(escDossierHtml(fp.facilityAddress)) : "....................................";
        const fpRepTxt = fp.repName ? escDossierHtml(fp.repName) : "..........................................";
        const fpNatTxt = escDossierHtml(fp.nationality || "عربي سوري");
        const fpRegTxt = fp.idRegistry ? escDossierHtml(fp.idRegistry) : "............";
        const fpKhanaTxt = fp.khana ? toArabicDigits(escDossierHtml(fp.khana)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const fpIssParts = parseDatePartsDMY(fp.idIssueDate);
        const fpIssFmt = fpIssParts
            ? `&nbsp;${toArabicDigits(fpIssParts.d)}&nbsp;&nbsp;/&nbsp;${toArabicDigits(fpIssParts.m)}&nbsp;/&nbsp;&nbsp;${toArabicDigits(fpIssParts.y)}`
            : `&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`;
        const fpNatIdTxt = fp.natId ? toArabicDigits(escDossierHtml(fp.natId)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const fpBpTxt = fp.birthPlace ? escDossierHtml(fp.birthPlace) : "........";
        const fpDobParts = parseDatePartsDMY(fp.dob);
        const fpDobFmt = fpDobParts ? toArabicDigits(`${fpDobParts.d}/${fpDobParts.m}/${fpDobParts.y}`) : "   /   /      ";
        const fpAddrTxt = fp.address ? toArabicDigits(escDossierHtml(fp.address)) : fpFacAddrTxt;

        // بيانات الطرف الثاني (العامل)
        const nameTxt = escDossierHtml(emp.name || "..................................");
        const motherTxt = emp.motherName ? escDossierHtml(emp.motherName) : "....................";
        const birthPlaceTxt = escDossierHtml(emp.birthPlace || "حماة");
        const idRegistryTxt = escDossierHtml(emp.idRegistry || emp.birthPlace || "حماة");
        const dobParts = parseDatePartsDMY(emp.dob);
        const dobFmt = dobParts ? toArabicDigits(`${dobParts.d}/${dobParts.m}/${dobParts.y}`) : "   /   /      ";
        const khanaTxt = emp.khana ? toArabicDigits(escDossierHtml(emp.khana)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";

        const issueParts = parseDatePartsDMY(emp.idIssueDate);
        const issueFmt = issueParts
            ? `&nbsp;&nbsp;${toArabicDigits(issueParts.d)}&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${toArabicDigits(issueParts.m)}&nbsp;/&nbsp;&nbsp;${toArabicDigits(issueParts.y)}`
            : `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;`;

        const natIdTxt = emp.natId ? toArabicDigits(escDossierHtml(emp.natId)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
        const addrTxt = emp.address ? toArabicDigits(escDossierHtml(emp.address)) : "حماة – ........................................";
        const jobTxt = emp.contractJob ? toArabicDigits(escDossierHtml(emp.contractJob)) : (emp.subDept ? toArabicDigits(escDossierHtml(emp.subDept)) : "....................................");
        const deptWorkTxt = emp.contractWorkType ? toArabicDigits(escDossierHtml(emp.contractWorkType)) : (emp.mainDept ? toArabicDigits(escDossierHtml(emp.mainDept)) : "....................................");

        const startParts = parseDatePartsDMY(emp.contractStartDate || emp.hireDate) || parseDatePartsDMY(getBasmaLocalDateIso());
        const endParts = parseDatePartsDMY(emp.contractEndDate) || { d: startParts.d, m: startParts.m, y: startParts.y + 1 };
        const signParts = parseDatePartsDMY(emp.contractSignDate) || startParts;

        const sDAr = toArabicDigits(startParts.d), sMAr = toArabicDigits(startParts.m), sYAr = toArabicDigits(startParts.y);
        const eDAr = toArabicDigits(endParts.d), eMAr = toArabicDigits(endParts.m), eYAr = toArabicDigits(endParts.y);
        const gDAr = toArabicDigits(signParts.d), gMAr = toArabicDigits(signParts.m), gYAr = toArabicDigits(signParts.y);

        const salRaw = emp.contractSalary !== undefined && emp.contractSalary !== "" ? emp.contractSalary : ((Number(emp.salary) || 0) > 0 ? String(emp.salary) : "");
        const salTxt = salRaw ? toArabicDigits(escDossierHtml(salRaw)) : "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";

        const pParty = "margin:0 0 1.6px 0;font-size:12.66px;line-height:1.18;font-weight:700;text-align:right;font-family:Arial,sans-serif !important;letter-spacing:0 !important;";
        const pArt = "margin:0 0 1.4px 0;font-size:11.33px;line-height:1.18;font-weight:700;text-align:right;font-family:Arial,sans-serif !important;letter-spacing:0 !important;";

        return `
            <div dir="rtl" class="dossier-exact-contract" style="width:794px;height:1123px;padding:36px 43px 32px 43px;background:#ffffff;color:#000000;font-family:Arial,sans-serif !important;font-weight:700;box-sizing:border-box;letter-spacing:0 !important;">
                <div style="text-align:center;font-size:15.33px;font-weight:700;line-height:1.15;margin:0 0 1px 0;">عقد عمل فردي</div>
                <div style="text-align:center;font-size:14px;font-weight:700;line-height:1.15;margin:0 0 6px 0;">وفق أحكام قانون العمل رقم (١٧) لعام - ٢٠١٠ -</div>

                <p style="${pParty}"><span style="text-decoration:underline;">الطرف الأول :</span> السيد/ة .${fpNameTxt} &nbsp;&nbsp;&nbsp;&nbsp; صاحب منشأة &nbsp;${fpFacTxt}</p>
                <p style="${pParty}">عنوان المنشأة : .${fpFacAddrTxt}</p>
                <p style="${pParty}">يمثله السيد/ة ${fpRepTxt} بموجب سند التوكيل الخاص رقم عام /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ خاص /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ سجل /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/</p>
                <p style="${pParty}">جنسيته ${fpNatTxt} يحمل البطاقة الشخصية الصادرة عن أمين السجل المدني في &nbsp;${fpRegTxt} خــــ &nbsp;&nbsp;${fpKhanaTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; تاريخ المنح ${fpIssFmt}</p>
                <p style="${pParty}">الرقم الوطني /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${fpNatIdTxt}&nbsp;&nbsp;&nbsp;&nbsp;/ مكان وتاريخ الولادة : ${fpBpTxt} /${fpDobFmt}</p>
                <p style="${pParty}">أو يحمل جواز السفر رقم /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ صادر عن ..................................... بتاريخ &nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</p>
                <p style="${pParty}margin-bottom:5.5px;">عنوانه في معرض تنفيذ هذا العقد : ${fpAddrTxt}</p>

                <p style="${pParty}"><span style="text-decoration:underline;">الطرف الثاني :</span> السيد/ة .${nameTxt} &nbsp; والدته/ .${motherTxt} مكان وتاريخ الولادة ${birthPlaceTxt} ${dobFmt}</p>
                <p style="${pParty}">جنسيته عربي سوري يحمل البطاقة الشخصية الصادرة عن أمين السجل المدني في ${idRegistryTxt} &nbsp;خــــــــ &nbsp;${khanaTxt}&nbsp;&nbsp;&nbsp;&nbsp; تاريخ المنح ${issueFmt}</p>
                <p style="${pParty}">الرقم الوطني /&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;${natIdTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ أو يحمل جواز السفر الصادر عن/ .............................. / برقم &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; وتاريخ &nbsp;&nbsp;/&nbsp;&nbsp;/ ٢٠٠</p>
                <p style="${pParty}margin-bottom:4.5px;">عنوانه في معرض تنفيذ هذا العقد : ${addrTxt}</p>

                <p style="${pParty}margin-bottom:1.5px;"><span style="text-decoration:underline;">مقدمة العقد :</span></p>
                <p style="${pArt}">لما كان الطرف الأول بصفته المبينة آنفاً ، يرغب بالتعاقد مع الطرف الثاني للعمل في المنشأة المذكورة بمهنة ${jobTxt} أو بعمل عامل ${deptWorkTxt} وكان الطرف الثاني يرغب بذلك وقد اطلع على أنظمة العمل النافذة لديها وقبل الالتزام بها ( مع مراعاة أحكام المادة ( ٤ / ب ) من قانون العمل ) .</p>
                <p style="${pArt}margin-bottom:2.5px;">فإن الطرفين قد اتفقا على ما يلي :</p>

                <p style="${pArt}">مادة ١ - تعتبر مقدمة هذا العقد جزءاً لا يتجزأ منه .</p>
                <p style="${pArt}">مادة ٢ - تبدأ مدة العقد بتاريخ &nbsp;&nbsp;&nbsp;&nbsp;${sDAr}&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${sMAr}&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${sYAr}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; وتنتهي بتاريخ &nbsp;&nbsp;&nbsp;${eDAr}&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;${eMAr}&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;${eYAr}<br>(أما إذا كان العقد بقصد إنجاز عمل معين ، فإن العقد ينتهي بإنجاز العمل المذكور ) .</p>
                <p style="${pArt}">مادة ٣ - تعتبر الأشهر الثلاثة الأولى من عمل الطرف الثاني مدة اختبار لا يجوز تكرارها أو زيادتها ولكل من الطرفين إنهاء العقد خلال هذه المدة دون إخطار مسبق أو التزام بتعويض ، ولا يترتب على الطرف الأول أي مسؤولية في حال إنهاء العقد خلال المدة المذكورة .</p>
                <p style="${pArt}">مادة ٤ - <span style="text-decoration:underline;">أ-</span> اتفق الطرفان على تحديد الأجر الشهري للطرف الثاني بمبلغ قدره /&nbsp;&nbsp;&nbsp;${salTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ ليرة سورية يؤدى إليه مكان عمله خلال ساعات الدوام الرسمي في موعد لا يتجاوز اليوم السادس من الشهر التالي . يجب أن لا يقل الأجر المتفق عليه عن الحد الأدنى للأجور ( الحد الأدنى لأجر المهنة – الحد الأدنى العام للأجور ) .</p>
                <p style="${pArt}"><span style="text-decoration:underline;">ب-</span> اتفق الطرفان على منح الطرف الثاني – إضافة للأجر الشهري – المزايا النقدية أو العينية التالية : ........................................................................</p>
                <p style="${pArt}"><span style="text-decoration:underline;">ج-</span> اتفق الطرفان على منح الطرف الثاني ترفيعة دورية كل سنتين بنسبة ٩% . أما إذا كان صاحب العمل يستخدم أكثر من خمسة عشر عاملاً فيجب ذكر الترفيعة الدورية في النظام الداخلي للمنشأة ( لا تدخل المزايا بنوعيها في مفهوم الأجر ) .</p>
                <p style="${pArt}">مادة ٥ - <span style="text-decoration:underline;">أ-</span> اتفق الطرفان على تحديد ساعات التشغيل الفعلي للطرف الثاني بـ ( ٨ ) ساعات يومياً ، لا تدخل فيها الفترات المخصصة للطعام والراحة . ( يجب ألا تتجاوز ساعات التشغيل الفعلي المتفق عليها / ٤٨ / ساعة أسبوعياً ، كما يجب على الطرف الأول تنظيم ساعات العمل وفترات الراحة على نحو يحقق عدم وجود العامل في مكان العمل أكثر من عشر ساعات في اليوم الواحد ) . <span style="text-decoration:underline;">ب-</span> يجوز زيادة ساعات العمل اليومي إلى تسع ساعات وفق أحكام المادة / ١٠٧ / من قانون العمل .</p>
                <p style="${pArt}">مادة ٦ - مع مراعاة أحكام المادة / ٥٢ / من قانون العمل يجوز / لا يجوز للطرف الأول نقل عمل الطرف الثاني من مكان العمل المتفق عليه إلى مكان آخر يعود للطرف الأول .</p>
                <p style="${pArt}">مادة ٧ - <span style="text-decoration:underline;">أ-</span> يجوز للطرف الأول في العقود المحددة المدة أن ينهي هذا العقد في أي وقت خلال مدة سريانه شريطة أن يدفع للطرف الثاني أجوره عن المدة المتبقية من العقد .</p>
                <p style="${pArt}"><span style="text-decoration:underline;">ب-</span> يجوز للطرف الثاني في العقد المحدد المدة أن ينهي هذا العقد في أي وقت شريطة إخطار الطرف الأول – خطياً – بذلك قبل شهرين من الموعد الذي حدده للانتهاء تحت طائلة دفع تعويض إلى الطرف الأول يعادل بدل أجر الطرف الثاني عن مدة الإخطار أو الجزء الباقي منها .</p>
                <p style="${pArt}">مادة ٨ - يحق للطرف الأول إنهاء عقد العمل سواء أكان محدد المدة أو غير محدد المدة أو لإنجاز عمل معين دون إخطار أو مكافأة أو تعويض في حال ثبوت ارتكاب الطرف الثاني مخالفة من المخالفات المحددة في المادة / ٦٤ / من قانون العمل .</p>
                <p style="${pArt}">مادة ٩ - يجوز للطرف الثاني ترك العمل قبل نهاية العقد وبدون إخطار صاحب العمل في الحالات المحددة في المادة / ٦٦ / من قانون العمل ، وله أن يرفع ضد الطرف الأول دعوى تسريح غير مبرر أمام القضاء ، ويقع عليه عبء إثبات وقوع الحالة التي يستند إليها .</p>
                <p style="${pArt}">مادة ١٠ - لا يجوز للطرف الأول أن يسرح الطرف الثاني لأي من الأسباب المحددة في المادة / ٦٧ / من قانون العمل ، تحت طائلة اعتبار التسريح غير مبرر .</p>
                <p style="${pArt}">مادة ١١ - يسأل الطرف الثاني تأديبياً في حال مخالفته واجباته بموجب قانون العمل أو عقد العمل أو النظام الداخلي للعمل ، وذلك وفق لائحة الجزاءات وأحكام الفصل الرابع من الباب السادس من قانون العمل .</p>
                <p style="${pArt}">مادة ١٢ - <span style="text-decoration:underline;">أ-</span> يستحق الطرف الثاني يوم راحة أسبوعية مأجورة مدتها / ٢٤ / ساعة متواصلة بعد ستة أيام عمل متواصلة . <span style="text-decoration:underline;">ب-</span> إذا دعت الحاجة الطرف الأول إلى تشغيل الطرف الثاني في يوم الراحة الأسبوعية يستحق الطرف الثاني – إضافة لأجره اليومي – مثل الأجر ويوم راحة بديل خلال الأسبوع التالي .</p>
                <p style="${pArt}">مادة ١٣ - <span style="text-decoration:underline;">أ-</span> يستحق الطرف الثاني الإجازات التالية ، وفق أحكام قانون العمل الناظمة لاستحقاقها : الإجازة السنوية ، إجازة الأعياد والمناسبات الرسمية ، الإجازة المرضية ، الإجازة الدراسية والدورات التدريبية والإجازة بلا أجر ، إجازات الحج والزواج والوفاة . <span style="text-decoration:underline;">ب-</span> إذا اقتضت ظروف العمل تشغيل الطرف الثاني في أيام إجازة الأعياد أو المناسبات الرسمية ، يستحق الطرف الثاني – إضافة لأجره اليومي – مثلي الأجر .</p>
                <p style="${pArt}">مادة ١٤ - محكمة البداية المدنية في مركز المحافظة التي تقع فيها المنشأة ، هي المختصة في تسوية النزاعات التي تنشأ بين طرفي هذا العقد حول تطبيق شروطه أو تطبيق أحكام قانون العمل .</p>
                <p style="${pArt}">مادة ١٥ - يجب أن يتضمن العقد حقوق وواجبات الطرفين ، ويرجع في شأن ما تضمنه ، وفيما لم يرد عليه نص فيه ، إلى أحكام قانون العمل رقم (١٧) لعام ٢٠١٠ التي تعتبر دنيا لحقوق العمال المشمولين بأحكامه فلا يجوز التنازل عنها .</p>
                <p style="${pArt}">مادة ١٦ - نظم هذا العقد على ثلاث نسخ ، نسخة لكل من الطرفين ، ويلتزم الطرف الأول إيداع النسخة الثالثة لدى مديرية التأمينات الاجتماعية في المحافظة التي تقع فيها المنشأة خلال ثلاثة أشهر من تاريخ تحرير العقد ( على صاحب العمل تنظيم نسخة عن عقد العمل باللغة الأجنبية في حال كان العامل المتعاقد غير عربي ) .</p>

                <p style="${pParty}margin-top:4px;margin-bottom:8px;">حرر في &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;/ ١٤ هـ &nbsp; و &nbsp;&nbsp;&nbsp;${gDAr}&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;${gMAr}&nbsp;&nbsp;&nbsp;/ ${gYAr} م .</p>

                <div style="display:flex;justify-content:space-between;align-items:flex-start;width:100%;margin-top:4px;padding:0;">
                    <div style="width:50%;text-align:right;font-size:12.66px;font-weight:700;text-decoration:underline;line-height:1.2;">الطرف الثاني</div>
                    <div style="width:50%;text-align:right;font-size:12.66px;font-weight:700;text-decoration:underline;line-height:1.2;">الطرف الأول</div>
                </div>
            </div>
        `;
    }

    // ---- نموذج الاستقالة الجاهز ببيانات الموظف (A4 Portrait) ----
    function buildDossierResignationHtmlV72(emp, fp) {
        const compName = fp.facility || (curComp()?.name || "المنشأة").split("(")[0].trim();
        const facAddr = fp.facilityAddress || "حماة";
        const fpName = fp.name ? `السيد/ة ${escDossierHtml(fp.name)} المحترم/ة` : "السيد مدير المنشأة المحترم";
        const jobFull = emp.contractJob ? `${emp.contractWorkType || emp.mainDept || ''} — ${emp.contractJob}` : (emp.subDept ? `${emp.mainDept || ''} — ${emp.subDept}` : (emp.mainDept || '—'));
        const resDateTxt = emp.resignDate ? escDossierHtml(emp.resignDate) : "........ / ........ / 202....";
        const reasonTxt = emp.resignReason ? escDossierHtml(emp.resignReason) : "ظروف وأسباب شخصية خاصة";

        return `
            <div dir="rtl" style="width:794px;height:1123px;padding:42px 48px;background:#ffffff;color:#0f172a;font-family:Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;border:2px solid #1e3a5f;letter-spacing:0;">
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px double #1e3a5f;padding-bottom:12px;">
                        <div style="line-height:1.7;">
                            <div style="font-size:14px;font-weight:700;color:#1e3a5f;">الجمهورية العربية السورية</div>
                            <div style="font-size:19px;font-weight:700;color:#0f172a;">منشأة ${escDossierHtml(compName)}</div>
                            <div style="font-size:12.5px;font-weight:700;color:#475569;">إدارة الموارد البشرية — ${escDossierHtml(facAddr)}</div>
                        </div>
                        <div style="text-align:left;font-size:12px;font-weight:700;border:1.5px solid #1e3a5f;border-radius:8px;padding:8px 14px;background:#f8fafc;line-height:1.8;">
                            <div>الرقم الوظيفي: #${escDossierHtml(emp.id || '—')}</div>
                            <div>التاريخ: ${resDateTxt}</div>
                        </div>
                    </div>

                    <div style="text-align:center;margin:28px 0 24px;">
                        <div style="display:inline-block;padding:10px 42px;border:2.5px solid #1e3a5f;border-radius:10px;background:#f8fafc;font-size:23px;font-weight:700;color:#0f172a;">طلب استقالة من العمل</div>
                        <div style="font-size:12.5px;font-weight:700;color:#475569;margin-top:6px;">نموذج رسمي يُحفظ في إضبارة العامل وفق أحكام قانون العمل رقم (17) لعام 2010</div>
                    </div>

                    <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:13.5px;margin-bottom:26px;">
                        <tr>
                            <td style="padding:9px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:23%;">اسم العامل الكامل:</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;font-weight:700;font-size:15px;width:35%;">${escDossierHtml(emp.name || '—')}</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:19%;">الرقم الوطني:</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;font-weight:700;width:23%;">${escDossierHtml(emp.natId || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:9px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">اسم الأم / التولّد:</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.motherName || '—')} — ${escDossierHtml(emp.birthPlace || 'حماة')} ${escDossierHtml(emp.dob || '')}</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">تاريخ المباشرة:</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.contractStartDate || emp.hireDate || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:9px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">القسم والعمل:</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(jobFull)}</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">رقم الهاتف:</td>
                            <td style="padding:9px 12px;border:1px solid #64748b;font-weight:700;" dir="ltr">${escDossierHtml(emp.phone || '—')}</td>
                        </tr>
                    </table>

                    <div style="font-size:15.5px;line-height:2.15;color:#0f172a;text-align:justify;padding:8px 6px;">
                        <div style="font-weight:700;margin-bottom:12px;">إلى ${fpName} — صاحب/مدير منشأة ${escDossierHtml(compName)}</div>
                        <div style="font-weight:700;margin-bottom:14px;">تحية طيبة وبعد،،،</div>
                        <p style="margin:0 0 14px 0;font-weight:400;">
                            أتقدّم إليكم أنا الموقّع أدناه <b>(${escDossierHtml(emp.name || '................................')})</b> بطلب استقالتي الطوعية وبكامل إرادتي الحرة من العمل لديكم في منشأة <b>${escDossierHtml(compName)}</b> بصفة <b>(${escDossierHtml(jobFull)})</b>، وذلك اعتباراً من تاريخ <b>${resDateTxt}</b>، ويعود سبب الاستقالة إلى: <b>${reasonTxt}</b>.
                        </p>
                        <p style="margin:0 0 14px 0;font-weight:400;">
                            أرجو منكم التكرم بالموافقة على طلب استقالتي وتوجيه المعنيين بإتمام إجراءات تسليم العُهد وتصفية مستحقاتي المالية وفق الأصول القانونية النافذة، مع خالص شكري وتقديري لإدارة المنشأة وجميع الزملاء على حسن التعاون والتعامل طيلة فترة عملي لديكم.
                        </p>
                        <div style="font-weight:700;text-align:center;margin-top:16px;">وتفضلوا بقبول فائق الاحترام والتقدير،،،</div>
                    </div>
                </div>

                <div style="space-y:16px;">
                    <div style="display:flex;justify-content:space-between;gap:24px;border-top:2px solid #1e3a5f;padding-top:18px;margin-bottom:22px;font-size:13.5px;font-weight:700;">
                        <div style="width:48%;border:1.5px solid #94a3b8;border-radius:10px;padding:14px;line-height:2;">
                            <div style="color:#1e3a5f;border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin-bottom:6px;">بيانات وتوقيع مقدّم الاستقالة (العامل)</div>
                            <div>الاسم الكامل: ${escDossierHtml(emp.name || '.........................')}</div>
                            <div>التوقيع والبصمة: ....................................</div>
                            <div>تاريخ التقديم: ${resDateTxt}</div>
                        </div>
                        <div style="width:48%;border:1.5px solid #94a3b8;border-radius:10px;padding:14px;line-height:2;background:#f8fafc;">
                            <div style="color:#1e3a5f;border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin-bottom:6px;">قرار وموافقة إدارة المنشأة</div>
                            <div>☐ موافق على الاستقالة &nbsp;&nbsp;&nbsp; ☐ غير موافق</div>
                            <div>تاريخ سريان الانفكاك: ........ / ........ / 202....</div>
                            <div>توقيع وختم صاحب المنشأة: ...........................</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // ---- ورقة براءة الذمة والمخالصة النهائية داخل الإضبارة (A4 Portrait) ----
    function buildDossierClearanceHtmlV72(emp, fp) {
        const compName = fp.facility || (curComp()?.name || "المنشأة").split("(")[0].trim();
        const facAddr = fp.facilityAddress || "حماة";
        const fpName = fp.name || `صاحب منشأة ${compName}`;
        const jobFull = emp.contractJob ? `${emp.contractWorkType || emp.mainDept || ''} — ${emp.contractJob}` : (emp.subDept ? `${emp.mainDept || ''} — ${emp.subDept}` : (emp.mainDept || '—'));
        const endDateTxt = emp.resignDate ? escDossierHtml(emp.resignDate) : "........ / ........ / 202....";
        const srvTxt = emp.resignDate ? calcService(emp.contractStartDate || emp.hireDate, emp.resignDate) : "....................................";
        const amtNum = Number(String(emp.clearanceAmount || "").replace(/,/g, ""));
        const amtTxt = (!isNaN(amtNum) && amtNum > 0) ? `${amtNum.toLocaleString()} ليرة سورية` : "...................................... ليرة سورية";

        const deptsCheck = [
            { dept: "القسم الإداري / رئيس القسم المباشر", item: "تسليم المهام والعمل الموكل إليه دون أي تقصير" },
            { dept: "المستودع واللباس الرسمي", item: "تسليم لباس العمل الرسمي والمفاتيح والأدوات المستلمة" },
            { dept: "المحاسبة والصندوق والسلف", item: "تسوية كافة السلف النقدية والذمم المالية بالكامل" },
            { dept: "إدارة الموارد البشرية (HR)", item: "إلغاء تعريف البصمة وتسوية رصيد الإجازات والوثائق" },
            { dept: "السلامة المهنية والبطاقة الصحية", item: "تسليم البطاقة الصحية / بطاقة العمل الرقمية" }
        ];

        return `
            <div dir="rtl" style="width:794px;height:1123px;padding:38px 44px;background:#ffffff;color:#0f172a;font-family:Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;border:2px solid #1e3a5f;letter-spacing:0;">
                <div>
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px double #1e3a5f;padding-bottom:11px;">
                        <div style="line-height:1.65;">
                            <div style="font-size:14px;font-weight:700;color:#1e3a5f;">الجمهورية العربية السورية</div>
                            <div style="font-size:19px;font-weight:700;color:#0f172a;">منشأة ${escDossierHtml(compName)}</div>
                            <div style="font-size:12px;font-weight:700;color:#475569;">إدارة الموارد البشرية والمحاسبة — ${escDossierHtml(facAddr)}</div>
                        </div>
                        <div style="text-align:left;font-size:12px;font-weight:700;border:1.5px solid #1e3a5f;border-radius:8px;padding:7px 14px;background:#f8fafc;line-height:1.75;">
                            <div>الرقم الوظيفي: #${escDossierHtml(emp.id || '—')}</div>
                            <div>التاريخ: ${endDateTxt}</div>
                        </div>
                    </div>

                    <div style="text-align:center;margin:18px 0 18px;">
                        <div style="display:inline-block;padding:8px 34px;border:2.5px solid #1e3a5f;border-radius:10px;background:#f8fafc;font-size:21px;font-weight:700;color:#0f172a;">وثيقة براءة ذمة ومخالصة نهائية</div>
                    </div>

                    <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:13px;margin-bottom:18px;">
                        <tr>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:22%;">اسم العامل الكامل:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;font-size:14px;width:34%;">${escDossierHtml(emp.name || '—')}</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:20%;">الرقم الوطني:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;width:24%;">${escDossierHtml(emp.natId || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">القسم والعمل:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(jobFull)}</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">تاريخ المباشرة:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(emp.contractStartDate || emp.hireDate || '—')}</td>
                        </tr>
                        <tr>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">تاريخ انتهاء العمل:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;">${endDateTxt}</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">مدة الخدمة:</td>
                            <td style="padding:8px 11px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(srvTxt)}</td>
                        </tr>
                    </table>

                    <div style="font-size:14px;font-weight:700;color:#1e3a5f;margin-bottom:7px;border-right:4px solid #1e3a5f;padding-right:10px;">
                        أولاً: بيان تسليم العُهد وبراءة الذمة من الأقسام المعنية
                    </div>
                    <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:12.5px;margin-bottom:20px;">
                        <tr style="background:#1e3a5f;color:#ffffff;">
                            <th style="padding:8px;border:1px solid #1e3a5f;width:27%;text-align:right;">الجهة / القسم</th>
                            <th style="padding:8px;border:1px solid #1e3a5f;width:39%;text-align:right;">البيان المطلوب تسليمه</th>
                            <th style="padding:8px;border:1px solid #1e3a5f;width:16%;text-align:center;">الحالة</th>
                            <th style="padding:8px;border:1px solid #1e3a5f;width:18%;text-align:center;">التوقيع</th>
                        </tr>
                        ${deptsCheck.map((row, idx) => `
                            <tr style="${idx % 2 === 1 ? 'background:#f8fafc;' : ''}">
                                <td style="padding:9px 10px;border:1px solid #94a3b8;font-weight:700;">${row.dept}</td>
                                <td style="padding:9px 10px;border:1px solid #94a3b8;">${row.item}</td>
                                <td style="padding:9px 6px;border:1px solid #94a3b8;text-align:center;font-weight:700;">☐ بريء الذمة</td>
                                <td style="padding:9px 6px;border:1px solid #94a3b8;text-align:center;color:#64748b;">.................</td>
                            </tr>
                        `).join("")}
                    </table>

                    <div style="font-size:14px;font-weight:700;color:#1e3a5f;margin-bottom:7px;border-right:4px solid #1e3a5f;padding-right:10px;">
                        ثانياً: إقرار المخالصة المالية وإبراء الذمة النهائي
                    </div>
                    <div style="border:1.5px solid #1e3a5f;border-radius:10px;padding:15px 18px;background:#f8fafc;font-size:13.5px;line-height:2;text-align:justify;">
                        أقرّ أنا الموقّع أدناه <b>(${escDossierHtml(emp.name || '................................')})</b> الحامل للبطاقة الشخصية ذات الرقم الوطني <b>(${escDossierHtml(emp.natId || '......................')})</b> بأنني قد استلمت كامل حقوقي ومستحقاتي المالية والعمالية المترتبة لي عن كامل فترة عملي لدى <b>منشأة ${escDossierHtml(compName)}</b> لصاحبها السيد/ة <b>(${escDossierHtml(fpName)})</b>، بما في ذلك الأجور الشهرية والساعات الإضافية وبدل الإجازات والتعويضات، بمبلغ صافٍ قدره <b>(${amtTxt})</b>، وبموجب هذا الإقرار أُبرئ ذمة المنشأة وصاحب العمل إبراءً شاملاً وعاماً ونهائياً لا رجعة فيه من أي حق أو مطالبة مالية أو عمالية حالية أو مستقبلية وفق أحكام قانون العمل رقم (17) لعام 2010.
                    </div>
                </div>

                <div style="border-top:2px solid #1e3a5f;padding-top:16px;display:flex;justify-content:space-between;text-align:center;font-size:13px;font-weight:700;">
                    <div style="width:32%;">
                        <div>المقرّ بما فيه (توقيع وبصمة العامل)</div>
                        <div style="margin-top:6px;">${escDossierHtml(emp.name || '')}</div>
                        <div style="margin-top:34px;color:#64748b;">..................................</div>
                    </div>
                    <div style="width:32%;">
                        <div>مدير الموارد البشرية (HR)</div>
                        <div style="margin-top:6px;">التدقيق والمطابقة</div>
                        <div style="margin-top:34px;color:#64748b;">..................................</div>
                    </div>
                    <div style="width:32%;">
                        <div>اعتماد صاحب المنشأة</div>
                        <div style="margin-top:6px;">${escDossierHtml(fpName)}</div>
                        <div style="margin-top:34px;color:#64748b;">..................................</div>
                    </div>
                </div>
            </div>
        `;
    }

    // ---- ورقة شهادة الخبرة الرسمية باسم المنشأة (A4 Portrait) ----
    function buildDossierExperienceHtmlV72(emp, fp) {
        const compName = fp.facility || (curComp()?.name || "المنشأة").split("(")[0].trim();
        const facAddr = fp.facilityAddress || "حماة";
        const fpName = fp.name || `مدير منشأة ${compName}`;
        const todayStr = getBasmaLocalDateIso();
        const startTxt = escDossierHtml(emp.contractStartDate || emp.hireDate || "........ / ........ / 202....");
        const endTxt = emp.resignDate ? `وحتى تاريخ ${escDossierHtml(emp.resignDate)}` : "ولا يزال على رأس عمله لدينا حتى تاريخه";
        const jobFull = emp.contractJob ? `${emp.contractJob} (${emp.contractWorkType || emp.mainDept || ''})` : (emp.subDept ? `${emp.subDept} (${emp.mainDept || ''})` : (emp.mainDept || '—'));
        const isFemale = String(emp.gender || "").includes("أنثى");
        const refNo = `EXP-${todayStr.replace(/-/g, '')}-${emp.id || '00'}`;

        return `
            <div dir="rtl" style="width:794px;height:1123px;padding:30px;background:#ffffff;color:#0f172a;font-family:Arial,sans-serif;box-sizing:border-box;letter-spacing:0;">
                <div style="width:100%;height:100%;border:4px double #1e3a5f;border-radius:12px;padding:34px 40px;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;position:relative;">
                    <div>
                        <!-- الترويسة -->
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #b45309;padding-bottom:14px;">
                            <div style="line-height:1.7;">
                                <div style="font-size:14.5px;font-weight:700;color:#1e3a5f;">الجمهورية العربية السورية</div>
                                <div style="font-size:22px;font-weight:700;color:#0f172a;">منشأة ${escDossierHtml(compName)}</div>
                                <div style="font-size:12.5px;font-weight:700;color:#475569;">${escDossierHtml(facAddr)}</div>
                            </div>
                            <div style="text-align:left;font-size:12px;font-weight:700;line-height:1.85;border:1.5px solid #cbd5e1;border-radius:8px;padding:8px 14px;background:#f8fafc;">
                                <div>الرقم المرجعي: ${escDossierHtml(refNo)}</div>
                                <div>تاريخ الإصدار: ${todayStr}</div>
                            </div>
                        </div>

                        <!-- العنوان الرسمي -->
                        <div style="text-align:center;margin:38px 0 32px;">
                            <div style="font-size:32px;font-weight:700;color:#1e3a5f;line-height:1.3;">شـهـادة خـبـرة وعـمـل</div>
                            <div style="font-size:13px;font-weight:700;color:#b45309;margin-top:6px;">EXPERIENCE &amp; SERVICE CERTIFICATE</div>
                            <div style="width:220px;height:3px;background:#1e3a5f;margin:12px auto 0;border-radius:99px;"></div>
                        </div>

                        <!-- جدول تعريفي موجز -->
                        <table style="width:100%;border-collapse:collapse;border:1.5px solid #1e3a5f;font-size:13.5px;margin-bottom:30px;">
                            <tr>
                                <td style="padding:10px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:24%;">الاسم الكامل:</td>
                                <td style="padding:10px 12px;border:1px solid #64748b;font-weight:700;font-size:15px;width:36%;">${escDossierHtml(emp.name || '—')}</td>
                                <td style="padding:10px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;width:18%;">الرقم الوطني:</td>
                                <td style="padding:10px 12px;border:1px solid #64748b;font-weight:700;width:22%;">${escDossierHtml(emp.natId || '—')}</td>
                            </tr>
                            <tr>
                                <td style="padding:10px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">المسمى الوظيفي / القسم:</td>
                                <td style="padding:10px 12px;border:1px solid #64748b;font-weight:700;">${escDossierHtml(jobFull)}</td>
                                <td style="padding:10px 12px;border:1px solid #64748b;background:#f1f5f9;font-weight:700;">تاريخ التعيين:</td>
                                <td style="padding:10px 12px;border:1px solid #64748b;font-weight:700;">${startTxt}</td>
                            </tr>
                        </table>

                        <!-- نص الشهادة الرسمي -->
                        <div style="font-size:16px;line-height:2.25;color:#0f172a;text-align:justify;padding:4px 8px;">
                            <div style="text-align:center;font-size:17px;font-weight:700;color:#1e3a5f;margin-bottom:18px;">إلى من يهمّه الأمر</div>
                            <p style="margin:0 0 18px 0;">
                                تشهد إدارة <b>منشأة ${escDossierHtml(compName)}</b> الكائنة في (${escDossierHtml(facAddr)}) بأن ${isFemale ? 'السيدة / الآنسة' : 'السيد'}:
                                <b>${escDossierHtml(emp.name || '................................')}</b>،
                                ${isFemale ? 'والدتها' : 'والدته'}: <b>${escDossierHtml(emp.motherName || '................')}</b>،
                                تولّد: <b>${escDossierHtml(emp.birthPlace || 'حماة')} ${emp.dob ? '(' + escDossierHtml(emp.dob) + ')' : ''}</b>،
                                ${isFemale ? 'الحاملة' : 'الحامل'} للبطاقة الشخصية ذات الرقم الوطني: <b>${escDossierHtml(emp.natId || '....................')}</b>،
                                قد ${isFemale ? 'عملت' : 'عمل'} لدينا بصفة <b>(${escDossierHtml(jobFull)})</b> وذلك اعتباراً من تاريخ <b>${startTxt}</b> ${endTxt}.
                            </p>
                            <p style="margin:0 0 18px 0;">
                                وقد ${isFemale ? 'كانت' : 'كان'} خلال فترة ${isFemale ? 'عملها' : 'عمله'} معنا مثالاً للأمانة والانضباط وحسن السيرة والسلوك والإتقان في أداء كافة المهام الموكلة ${isFemale ? 'إليها' : 'إليه'} بروح مهنية عالية.
                            </p>
                            <p style="margin:0;">
                                وقد أُعطيت ${isFemale ? 'لها' : 'له'} هذه الشهادة بناءً على ${isFemale ? 'طلبها' : 'طلبه'} لتقديمها إلى الجهات المعنية دون أدنى مسؤولية مالية أو قانونية على المنشأة، متمنين ${isFemale ? 'لها' : 'له'} دوام التوفيق والنجاح في مسيرته${isFemale ? 'ا' : ''} المهنية.
                            </p>
                        </div>
                    </div>

                    <!-- التواقيع والختم -->
                    <div style="border-top:2px solid #b45309;padding-top:22px;display:flex;justify-content:space-between;align-items:flex-end;text-align:center;font-size:14px;font-weight:700;">
                        <div style="width:42%;">
                            <div style="color:#1e3a5f;">إدارة الموارد البشرية (HR)</div>
                            <div style="margin-top:8px;font-size:13px;color:#475569;">${escDossierHtml((appData.platformConfig?.ownerName) || OWNER_NAME)}</div>
                            <div style="margin-top:34px;color:#64748b;">........................................</div>
                        </div>
                        <div style="width:46%;">
                            <div style="color:#1e3a5f;">صاحب / مدير منشأة ${escDossierHtml(compName)}</div>
                            <div style="margin-top:8px;font-size:14px;color:#0f172a;">${escDossierHtml(fpName)}</div>
                            <div style="margin-top:34px;color:#64748b;">الختم والتوقيع الرسمي</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // ---- دالة توليد ملف PDF الانتقائية حسب المستندات المحددة فقط ----
    async function generateWorkDossierPdfFromObjV72(empData, fp, opts) {
        if (!window.jspdf || !window.jspdf.jsPDF) {
            alert("⚠️ تعذر تحميل مكتبة توليد PDF، تأكد من الاتصال بالإنترنت!");
            return;
        }

        const anySelected = Object.values(opts).some(Boolean);
        if (!anySelected) {
            alert("⚠️ يرجى تحديد مستند واحد على الأقل للتوليد!");
            return;
        }

        showToast(`📁 جاري توليد المستندات المحددة للموظف (${empData.name || 'الموظف'}) بصيغة PDF...`);

        let stage = document.getElementById("basmaDossierRenderStage");
        if (!stage) {
            stage = document.createElement("div");
            stage.id = "basmaDossierRenderStage";
            stage.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;height:1123px;background:#ffffff;color:#000000;z-index:-1;";
            document.body.appendChild(stage);
        }

        try {
            const realEmp = empData.id
                ? (curComp().employees || []).find(e => String(e.id).trim() === String(empData.id).trim())
                : null;

            const needPersonal = opts.cover;
            const needIdImgs = opts.idCard || opts.cover;
            const needCivilImg = opts.civilReg || opts.cover;

            let rawPersonal = needPersonal ? (empData.personalImg || (realEmp ? await resolveEmpMedia(realEmp, "personal") : "")) : "";
            let rawFront = needIdImgs ? (empData.idFrontImg || (realEmp ? await resolveEmpMedia(realEmp, "front") : "")) : "";
            let rawBack = needIdImgs ? (empData.idBackImg || (realEmp ? await resolveEmpMedia(realEmp, "back") : "")) : "";
            let rawCivil = "";
            if (needCivilImg) {
                rawCivil = empData.civilRegImg || "";
                if (!rawCivil && realEmp) {
                    const idbC = await getMediaFromDB(curComp().id, realEmp.id, "civil");
                    rawCivil = (realEmp.civilRegImg && (realEmp.civilRegImg.startsWith("http") || realEmp.civilRegImg.startsWith("data:image")))
                        ? realEmp.civilRegImg
                        : (idbC || realEmp.civilRegImg || "");
                }
            }

            const personalSafe = needPersonal ? await fetchImageAsSafeDataUrl(rawPersonal) : "";
            const frontSafe = needIdImgs ? await fetchImageAsSafeDataUrl(rawFront) : "";
            const backSafe = needIdImgs ? await fetchImageAsSafeDataUrl(rawBack) : "";
            const civilSafe = needCivilImg ? await fetchImageAsSafeDataUrl(rawCivil) : "";

            const hasIdDoc = Boolean(frontSafe || backSafe);
            const hasCivilDoc = Boolean(civilSafe);

            const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
            let pagesAdded = 0;

            const nextPage = () => {
                if (pagesAdded > 0) pdf.addPage();
                pagesAdded++;
            };

            // 1. غلاف الإضبارة
            if (opts.cover) {
                nextPage();
                stage.innerHTML = buildDossierCoverHtmlV72(empData, fp, opts, personalSafe, hasIdDoc, hasCivilDoc);
                const coverStageRect = stage.getBoundingClientRect();
                const personalSlotEl = document.getElementById("dossierPersonalSlot");
                const personalSlotRect = personalSlotEl ? personalSlotEl.getBoundingClientRect() : null;
                const c1 = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(c1.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297, undefined, "FAST");

                if (personalSafe && personalSafe.startsWith("data:image") && personalSlotRect) {
                    try {
                        const imP = await loadImgAsync(personalSafe);
                        const pxToMmX = 210 / 794, pxToMmY = 297 / 1123;
                        const boxX = (personalSlotRect.left - coverStageRect.left) * pxToMmX + 1;
                        const boxY = (personalSlotRect.top - coverStageRect.top) * pxToMmY + 1;
                        const boxW = personalSlotRect.width * pxToMmX - 2;
                        const boxH = personalSlotRect.height * pxToMmY - 2;
                        const ratio = Math.min(boxW / imP.width, boxH / imP.height);
                        const drawW = imP.width * ratio, drawH = imP.height * ratio;
                        pdf.addImage(personalSafe, "JPEG", boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH, undefined, "FAST");
                    } catch (pErr) {}
                }
            }

            // 2. عقد العمل الفردي ببيانات الطرف الأول المحدّثة
            if (opts.contract) {
                nextPage();
                stage.innerHTML = buildExactWordContractHtmlV72(empData, fp);
                const c2 = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(c2.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            // 3. صورة البطاقة الشخصية (وجه + قفا HD)
            if (opts.idCard) {
                nextPage();
                const compTitleBak = curComp().name;
                // نستخدم اسم المنشأة من الطرف الأول في صفحة الهوية
                stage.innerHTML = buildDossierIdPageHtml(empData, Boolean(frontSafe), Boolean(backSafe))
                    .replace(`منشأة ${escDossierHtml(compTitleBak.split("(")[0].trim())}`, `منشأة ${escDossierHtml(fp.facility || compTitleBak.split("(")[0].trim())}`);
                const stageRect = stage.getBoundingClientRect();
                const frontRect = document.getElementById("dossierFrontSlot").getBoundingClientRect();
                const backRect = document.getElementById("dossierBackSlot").getBoundingClientRect();
                const pxToMmX = 210 / 794, pxToMmY = 297 / 1123;

                const c3 = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(c3.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297, undefined, "FAST");

                const useBw = !opts.idColorMode;
                async function drawHdInSlotV72(imgSrc, slotRect) {
                    if (!imgSrc || !imgSrc.startsWith("data:image")) return;
                    try {
                        const proc = await smartCropAndOrientIDCard(imgSrc, { autoCrop: true, forceLandscape: true, blackAndWhite: useBw });
                        const im = await loadImgAsync(proc);
                        const boxX = (slotRect.left - stageRect.left) * pxToMmX + 2;
                        const boxY = (slotRect.top - stageRect.top) * pxToMmY + 2;
                        const boxW = slotRect.width * pxToMmX - 4;
                        const boxH = slotRect.height * pxToMmY - 4;
                        const ratio = Math.min(boxW / im.width, boxH / im.height);
                        const drawW = im.width * ratio, drawH = im.height * ratio;
                        pdf.addImage(proc, "JPEG", boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH, undefined, "FAST");
                    } catch (imgErr) {}
                }
                await drawHdInSlotV72(frontSafe, frontRect);
                await drawHdInSlotV72(backSafe, backRect);
            }

            // 4. إخراج القيد المدني (إن تم تحديده وكان مرفقاً)
            if (opts.civilReg && hasCivilDoc && civilSafe.startsWith("data:image")) {
                try {
                    nextPage();
                    const procCivil = await smartCropAndOrientIDCard(civilSafe, { autoCrop: true, forceLandscape: false, blackAndWhite: false });
                    const imC = await loadImgAsync(procCivil);
                    const maxW = 190, maxH = 277;
                    const ratio = Math.min(maxW / imC.width, maxH / imC.height);
                    const wMm = imC.width * ratio, hMm = imC.height * ratio;
                    pdf.addImage(procCivil, "JPEG", (210 - wMm) / 2, (297 - hMm) / 2, wMm, hMm, undefined, "FAST");
                } catch (civErr) {}
            }

            // 5. نموذج الاستقالة الجاهز ببيانات الموظف
            if (opts.resignation) {
                nextPage();
                stage.innerHTML = buildDossierResignationHtmlV72(empData, fp);
                const cRes = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cRes.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            // 6. ورقة براءة الذمة والمخالصة النهائية
            if (opts.clearance) {
                nextPage();
                stage.innerHTML = buildDossierClearanceHtmlV72(empData, fp);
                const cCl = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cCl.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            // 7. شهادة الخبرة الرسمية باسم المنشأة
            if (opts.experience) {
                nextPage();
                stage.innerHTML = buildDossierExperienceHtmlV72(empData, fp);
                const cExp = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
                pdf.addImage(cExp.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297, undefined, "FAST");
            }

            if (pagesAdded === 0) {
                alert("⚠️ لم تتوفر صفحات صالحة للتوليد (تأكد من وجود صورة إخراج القيد إذا كان هو الخيار الوحيد المحدد).");
                return;
            }

            // تسمية ذكية لملف الـ PDF حسب المستندات المختارة
            const safeName = String(empData.name || "موظف").trim().replace(/[\\/:*?"<>|\s]+/g, "_");
            let filePrefix = "اضبارة_عمل";
            if (pagesAdded === 1) {
                if (opts.contract) filePrefix = "عقد_عمل";
                else if (opts.idCard) filePrefix = "صورة_هوية";
                else if (opts.resignation) filePrefix = "نموذج_استقالة";
                else if (opts.clearance) filePrefix = "براءة_ذمة";
                else if (opts.experience) filePrefix = "شهادة_خبرة";
                else if (opts.cover) filePrefix = "غلاف_اضبارة";
                else if (opts.civilReg) filePrefix = "اخراج_قيد";
            }
            const fileName = `${filePrefix}_${safeName}.pdf`;
            pdf.save(fileName);
            showToast(`✅ تم توليد (${fileName}) بنجاح (${pagesAdded} ${pagesAdded === 1 ? 'صفحة' : 'صفحات'})`);
        } catch (err) {
            console.error("Dossier v72 PDF error:", err);
            alert("حدث خطأ أثناء توليد ملف PDF: " + (err?.message || err));
        }
    }

    // استبدال confirmAndGenerateDossierPdf ليدعم الاختيار الانتقائي + الطرف الأول + المستندات الجديدة
    window.confirmAndGenerateDossierPdf = async function() {
        const base = window._basmaPendingDossierEmp || {};
        const opts = {
            cover: Boolean(document.getElementById("dp_inc_cover")?.checked),
            contract: Boolean(document.getElementById("dp_inc_contract")?.checked),
            idCard: Boolean(document.getElementById("dp_inc_idCard")?.checked),
            civilReg: Boolean(document.getElementById("dp_inc_civilReg")?.checked),
            resignation: Boolean(document.getElementById("dp_inc_resignation")?.checked),
            clearance: Boolean(document.getElementById("dp_inc_clearance")?.checked),
            experience: Boolean(document.getElementById("dp_inc_experience")?.checked),
            idColorMode: Boolean(document.getElementById("dp_idColorMode")?.checked)
        };

        if (!opts.cover && !opts.contract && !opts.idCard && !opts.civilReg && !opts.resignation && !opts.clearance && !opts.experience) {
            alert("⚠️ يرجى تحديد مستند واحد على الأقل لتوليده!");
            return;
        }

        const fp = readFirstPartyFromModalV72();
        const edited = {
            ...base,
            name: document.getElementById("dp_name")?.value.trim() || base.name || "",
            motherName: document.getElementById("dp_motherName")?.value.trim() || "",
            natId: document.getElementById("dp_natId")?.value.trim() || "",
            birthPlace: document.getElementById("dp_birthPlace")?.value.trim() || "حماة",
            idRegistry: document.getElementById("dp_idRegistry")?.value.trim() || "",
            dob: document.getElementById("dp_dob")?.value.trim() || "",
            khana: document.getElementById("dp_khana")?.value.trim() || "",
            idIssueDate: document.getElementById("dp_idIssueDate")?.value.trim() || "",
            address: document.getElementById("dp_address")?.value.trim() || "",
            contractJob: document.getElementById("dp_job")?.value.trim() || "",
            contractWorkType: document.getElementById("dp_workType")?.value.trim() || "",
            contractSalary: document.getElementById("dp_salary")?.value.trim() || "",
            contractStartDate: document.getElementById("dp_startDate")?.value.trim() || "",
            contractEndDate: document.getElementById("dp_endDate")?.value.trim() || "",
            contractSignDate: document.getElementById("dp_signDate")?.value.trim() || "",
            resignDate: document.getElementById("dp_resignDate")?.value.trim() || "",
            resignReason: document.getElementById("dp_resignReason")?.value.trim() || "",
            clearanceAmount: document.getElementById("dp_clearanceAmount")?.value.trim() || ""
        };

        if (!edited.name) {
            alert("⚠️ يرجى كتابة اسم العامل الكامل!");
            return;
        }

        let needPersist = false;
        if (document.getElementById("fp_saveAsCompanyDefault")?.checked) {
            curComp().contractFirstParty = fp;
            needPersist = true;
        }

        if (document.getElementById("dp_saveToProfile")?.checked && edited.id) {
            const realEmp = (curComp().employees || []).find(e => String(e.id).trim() === String(edited.id).trim());
            if (realEmp) {
                realEmp.name = edited.name;
                realEmp.motherName = edited.motherName;
                realEmp.natId = edited.natId;
                realEmp.birthPlace = edited.birthPlace;
                realEmp.idRegistry = edited.idRegistry;
                realEmp.dob = edited.dob;
                realEmp.khana = edited.khana;
                realEmp.idIssueDate = edited.idIssueDate;
                realEmp.address = edited.address;
                if (edited.contractStartDate) realEmp.hireDate = edited.contractStartDate;
                const numSal = Number(String(edited.contractSalary).replace(/,/g, ""));
                if (!isNaN(numSal) && numSal > 0) realEmp.salary = numSal;
                realEmp._empUpdatedAt = Date.now();
                needPersist = true;
            }
        }
        if (needPersist) await persistData();

        closeDossierPreviewModal();
        await generateWorkDossierPdfFromObjV72(edited, fp, opts);
    };


    // ==================== 73. حزمة الترقية v73: حذف منشأة من الإعدادات + التأمينات الاجتماعية (24.1%) + الفرز والتصفية + مربع المستحقات الشهرية ====================
    const SOCIAL_SECURITY_RATE_V73 = 0.241; // 24.1% من الراتب شهرياً (للعرض والمتابعة)
    window.basmaBarSocialSecFilter = "الكل"; // "الكل" | "insured" | "uninsured"

    function ensureV73SocialSecuritySchema() {
        Object.values(appData.companies || {}).forEach(comp => {
            (comp.employees || []).forEach(emp => {
                if (emp.socialSecurityRegistered === undefined) emp.socialSecurityRegistered = false;
                if (emp.socialSecurityNumber === undefined) emp.socialSecurityNumber = "";
            });
        });
    }
    ensureV73SocialSecuritySchema();

    function getEmpCurrencyLabelV73(emp) {
        const c = String(emp?.currency || "ل.س").trim();
        return c || "ل.س";
    }

    window.calcEmpSocialSecurityMonthlyV73 = function(emp) {
        if (!emp || !emp.socialSecurityRegistered) return 0;
        const base = Number(emp.salary) || 0;
        return Math.round(base * SOCIAL_SECURITY_RATE_V73);
    };

    window.computeSocialSecuritySummaryV73 = function(sourceList = null) {
        ensureV73SocialSecuritySchema();
        const allEmps = Array.isArray(sourceList) ? sourceList : (curComp()?.employees || []);
        const activeEmps = Array.isArray(sourceList)
            ? allEmps
            : allEmps.filter(e => getStatus(e.endDate) === "على رأس عمله");

        const insuredEmps = activeEmps.filter(e => Boolean(e.socialSecurityRegistered));
        const byCurrPayable = {};
        const byCurrBase = {};
        let totalPayableFlat = 0;
        let totalBaseFlat = 0;

        insuredEmps.forEach(e => {
            const cur = getEmpCurrencyLabelV73(e);
            const base = Number(e.salary) || 0;
            const fee = Math.round(base * SOCIAL_SECURITY_RATE_V73);
            byCurrPayable[cur] = (byCurrPayable[cur] || 0) + fee;
            byCurrBase[cur] = (byCurrBase[cur] || 0) + base;
            totalPayableFlat += fee;
            totalBaseFlat += base;
        });

        const fmtCurrencyMap = (mapObj) => {
            const entries = Object.entries(mapObj).filter(([, v]) => v > 0);
            if (!entries.length) return "0 ل.س";
            return entries.map(([c, v]) => `${Math.round(v).toLocaleString()} ${c}`).join("  +  ");
        };

        return {
            activeCount: activeEmps.length,
            insuredCount: insuredEmps.length,
            uninsuredCount: Math.max(0, activeEmps.length - insuredEmps.length),
            totalPayableFlat,
            totalBaseFlat,
            payableFormatted: fmtCurrencyMap(byCurrPayable),
            baseFormatted: fmtCurrencyMap(byCurrBase),
            insuredEmps
        };
    };

    // ==================== (1) خيار حذف منشأة داخل الإعدادات (لوحة التحكم المركزية) ====================
    window.deleteCompanyEntityV73 = async function(compId) {
        const compIds = Object.keys(appData.companies || {});
        if (compIds.length <= 1) {
            alert("⛔ لا يمكن حذف المنشأة الوحيدة الموجودة في المنظومة!\nيرجى إنشاء منشأة أخرى أولاً قبل حذف هذه المنشأة.");
            return;
        }
        const target = appData.companies[compId];
        if (!target) return;

        const empCnt = (target.employees || []).length;
        const ok1 = confirm(`⚠️ تحذير: حذف منشأة نهائياً!\n\nهل أنت متأكد من حذف منشأة:\n«${target.name}»\nوالتي تحتوي على (${empCnt}) موظف وكافة سجلاتها وأقسامها؟`);
        if (!ok1) return;

        const entered = prompt(`🔐 لتأكيد حذف منشأة «${target.name}» نهائياً، أدخل كلمة مرور المدير الرئيسية:`);
        if (entered === null) return;
        const okDeleteAuth = (typeof window.verifyCurrentAuthPasswordV75 === "function") ? await window.verifyCurrentAuthPasswordV75(entered) : false;
        if (!okDeleteAuth) {
            alert("❌ كلمة المرور غير صحيحة! تم إلغاء حذف المنشأة.");
            return;
        }

        const deletedName = target.name;
        delete appData.companies[compId];

        if (appData.activeCompanyId === compId) {
            const remainingIds = Object.keys(appData.companies);
            appData.activeCompanyId = remainingIds[0];
            activeMasterFilter = "الكل";
            currentSearchedEmpId = (curComp()?.employees || [])[0]?.id || null;
            if (typeof clearEmployeeForm === "function") clearEmployeeForm();
        }

        if (typeof recordAuditLog === "function") {
            recordAuditLog("إدارة المنشآت", "حذف منشأة نهائياً", deletedName, compId, `كان بها (${empCnt}) موظف`);
        }

        await persistData();
        if (typeof window.openBasmaMasterControl === "function") window.openBasmaMasterControl(true);
        showToast(`🗑️ تم حذف منشأة (${deletedName}) ومزامنة المنظومة بنجاح`);
    };

    const _v73OrigOpenMasterControl = window.openBasmaMasterControl;
    if (typeof _v73OrigOpenMasterControl === "function") {
        window.openBasmaMasterControl = function() {
            const res = _v73OrigOpenMasterControl.apply(this, arguments);
            const facList = document.getElementById("mc_facilitiesList");
            if (facList) {
                const totalComps = Object.keys(appData.companies || {}).length;
                facList.querySelectorAll("[data-mc-comp-name]").forEach(inp => {
                    const cId = inp.getAttribute("data-mc-comp-name");
                    const card = inp.closest(".p-3.rounded-xl");
                    if (!card || card.querySelector(".v73-del-comp-btn")) return;
                    const btnsWrap = card.querySelector(".flex.items-center.gap-1\\.5");
                    if (btnsWrap) {
                        const disabledAttr = totalComps <= 1 ? 'disabled style="opacity:0.45;cursor:not-allowed;" title="لا يمكن حذف المنشأة الوحيدة"' : 'title="حذف هذه المنشأة نهائياً"';
                        btnsWrap.insertAdjacentHTML("beforeend", `
                            <button type="button" ${disabledAttr} onclick="deleteCompanyEntityV73('${cId}')" class="v73-del-comp-btn btn-lux btn-crimson-lux !py-1 !px-3">
                                <span>🗑️ حذف المنشأة</span>
                            </button>
                        `);
                    }
                });
            }
            return res;
        };
    }

    // ==================== (2) حقول التأمينات الاجتماعية (مربع التحديد + الرقم التأميني + عرض 24.1%) في استمارة الموظف ====================
    window.updateFormSocialSecurityPreviewV73 = function() {
        const chk = document.getElementById("f_socialSecurityRegistered");
        const detailsWrap = document.getElementById("v73_ssDetailsWrap");
        const dispInp = document.getElementById("f_socialSecurityMonthlyDisplay");
        const isOn = Boolean(chk?.checked);
        if (detailsWrap) detailsWrap.classList.toggle("hidden", !isOn);
        if (dispInp) {
            const sal = Number(document.getElementById("f_salary")?.value) || 0;
            const cur = document.getElementById("f_currency")?.value || "ل.س";
            const fee = Math.round(sal * SOCIAL_SECURITY_RATE_V73);
            dispInp.value = isOn
                ? `${fee.toLocaleString()} ${cur} / شهرياً (24.1% — للعرض فقط)`
                : "غير مسجّل في التأمينات";
        }
    };

    window.onFormSocialSecurityToggleV73 = function() {
        updateFormSocialSecurityPreviewV73();
        if (document.getElementById("f_socialSecurityRegistered")?.checked) {
            // v81: عدم تحريك التحديد تلقائياً
        }
    };

    function injectSocialSecurityInFormV73() {
        const extraWrap = document.getElementById("basmaPersonalExtraFieldsWrap");
        if (!extraWrap || document.getElementById("v73SocialSecurityFormCard")) return;

        const bioCheckbox = document.getElementById("f_biometricRegistered");
        const bioContainer = bioCheckbox ? bioCheckbox.closest(".flex.flex-wrap") : null;
        const ssCardHtml = `
            <div id="v73SocialSecurityFormCard" class="v73-ss-form-box space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <label class="flex items-center gap-3 cursor-pointer select-none">
                        <input type="checkbox" id="f_socialSecurityRegistered" onchange="onFormSocialSecurityToggleV73()" class="w-5 h-5 accent-sky-600 rounded cursor-pointer">
                        <div>
                            <span class="block text-xs md:text-sm font-black">🛡️ الموظف مسجّل في التأمينات الاجتماعية</span>
                            <span class="block text-[11px] font-bold opacity-75">فعّل الخيار لإدخال الرقم التأميني وحساب اشتراك المنشأة الشهري (24.1% للعرض فقط)</span>
                        </div>
                    </label>
                    <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-sky-500/15 text-sky-700 border border-sky-400/40">نسبة الاشتراك: 24.1%</span>
                </div>

                <div id="v73_ssDetailsWrap" class="hidden grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t" style="border-color: var(--border-col);">
                    <div class="md:col-span-5">
                        <div class="field-label"><span>🔢 الرقم التأميني للموظف:</span></div>
                        <input type="text" id="f_socialSecurityNumber" placeholder="أدخل الرقم التأميني..." class="w-full lux-input num-mono text-center font-bold">
                    </div>
                    <div class="md:col-span-7">
                        <div class="field-label"><span>📊 حصة التأمينات الشهرية (24.1% من الراتب — للعرض فقط):</span></div>
                        <input type="text" id="f_socialSecurityMonthlyDisplay" readonly value="0 ل.س / شهرياً" class="w-full lux-input num-mono text-center v73-ss-display-readonly basma-fin-sensitive">
                    </div>
                </div>
            </div>
        `;

        if (bioContainer) bioContainer.insertAdjacentHTML("afterend", ssCardHtml);
        else extraWrap.insertAdjacentHTML("beforeend", ssCardHtml);

        // ربط التحديث المباشر عند تغيير الراتب أو العملة في الاستمارة
        const salInp = document.getElementById("f_salary");
        const curSel = document.getElementById("f_currency");
        if (salInp && !salInp.hasAttribute("data-v73-ss-bound")) {
            salInp.setAttribute("data-v73-ss-bound", "1");
            salInp.addEventListener("input", () => updateFormSocialSecurityPreviewV73());
        }
        if (curSel && !curSel.hasAttribute("data-v73-ss-bound")) {
            curSel.setAttribute("data-v73-ss-bound", "1");
            curSel.addEventListener("change", () => updateFormSocialSecurityPreviewV73());
        }
        updateFormSocialSecurityPreviewV73();
    }

    const _v73OrigReadForm = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v73OrigReadForm.apply(this, arguments);
        const chk = document.getElementById("f_socialSecurityRegistered");
        const numInp = document.getElementById("f_socialSecurityNumber");
        if (chk) {
            obj.socialSecurityRegistered = Boolean(chk.checked);
            obj.socialSecurityNumber = chk.checked ? String(numInp?.value || "").trim() : "";
        }
        return obj;
    };

    const _v73OrigLoadForm = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        const res = await _v73OrigLoadForm.apply(this, arguments);
        injectSocialSecurityInFormV73();
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        const chk = document.getElementById("f_socialSecurityRegistered");
        const numInp = document.getElementById("f_socialSecurityNumber");
        if (chk) chk.checked = Boolean(emp?.socialSecurityRegistered);
        if (numInp) numInp.value = emp?.socialSecurityNumber || "";
        updateFormSocialSecurityPreviewV73();
        return res;
    };

    const _v73OrigClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        const res = _v73OrigClearForm.apply(this, arguments);
        const chk = document.getElementById("f_socialSecurityRegistered");
        const numInp = document.getElementById("f_socialSecurityNumber");
        if (chk) chk.checked = false;
        if (numInp) numInp.value = "";
        updateFormSocialSecurityPreviewV73();
        return res;
    };

    // ==================== (3) التبديل المباشر والرقم التأميني وعرض 24.1% في الجداول ومسير الرواتب والبطاقة 360° ====================
    window.toggleEmpSocialSecurityV73 = async function(empId, isChecked) {
        ensureV73SocialSecuritySchema();
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        emp.socialSecurityRegistered = Boolean(isChecked);
        if (isChecked && !emp.socialSecurityNumber) {
            const ssNum = prompt(`🛡️ أدخل الرقم التأميني للموظف (${emp.name}) (يمكنك تركه فارغاً وإدخاله لاحقاً):`, "");
            if (ssNum !== null) emp.socialSecurityNumber = ssNum.trim();
        }
        emp._empUpdatedAt = Date.now();
        if (typeof recordAuditLog === "function") {
            const fee = calcEmpSocialSecurityMonthlyV73(emp);
            recordAuditLog(
                "التأمينات الاجتماعية",
                isChecked ? "تفعيل التأمينات الاجتماعية" : "إلغاء تسجيل التأمينات",
                emp.name,
                emp.id,
                isChecked ? `الرقم التأميني: ${emp.socialSecurityNumber || 'غير محدد'} | اشتراك شهري (24.1%): ${fee.toLocaleString()} ${getEmpCurrencyLabelV73(emp)}` : "تم إلغاء التسجيل"
            );
        }
        await persistData();
        showToast(isChecked ? `🛡️ تم تسجيل (${emp.name}) في التأمينات الاجتماعية (24.1%)` : `تم إلغاء تسجيل (${emp.name}) من التأمينات`);
    };

    window.editEmpSocialSecurityNumberV73 = async function(empId) {
        ensureV73SocialSecuritySchema();
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const nextNum = prompt(`🔢 أدخل الرقم التأميني للموظف (${emp.name}):`, emp.socialSecurityNumber || "");
        if (nextNum === null) return;
        emp.socialSecurityNumber = nextNum.trim();
        if (emp.socialSecurityNumber) emp.socialSecurityRegistered = true;
        emp._empUpdatedAt = Date.now();
        await persistData();
        showToast(`✅ تم تحديث الرقم التأميني للموظف (${emp.name})`);
    };

    const _v73OrigBuildBioHTML = window.buildBiometricCheckboxHTML;
    window.buildBiometricCheckboxHTML = function(emp) {
        const baseHtml = _v73OrigBuildBioHTML.apply(this, arguments);
        const isIns = Boolean(emp?.socialSecurityRegistered);
        const ssNum = String(emp?.socialSecurityNumber || "").trim();
        const fee = calcEmpSocialSecurityMonthlyV73(emp);
        const cur = getEmpCurrencyLabelV73(emp);

        const ssRow = `
            <div class="v74-ss-inline-row no-print">
                <label class="ss-check-label ${isIns ? 'ss-yes' : 'ss-no'}" title="حالة التسجيل في التأمينات الاجتماعية">
                    <input type="checkbox" class="ss-check-input" ${isIns ? 'checked' : ''} onchange="toggleEmpSocialSecurityV73('${emp.id}', this.checked)">
                    <span>${isIns ? '🛡️ مسجّل بالتأمينات' : '🛡️ غير مؤمّن'}</span>
                </label>
                ${isIns ? `
                    <button type="button" onclick="editEmpSocialSecurityNumberV73('${escAttrJs(emp.id)}')" class="ss-num-pill num-mono" title="اضغط لتعديل الرقم التأميني">
                        <span>${ssNum ? 'رقم: ' + ssNum : '+ رقم تأميني'}</span>
                    </button>
                    <span class="ss-fee-chip num-mono basma-fin-sensitive" title="للعرض فقط: ما ندفعه شهرياً للتأمينات (24.1% من الراتب الأساسي)">
                        24.1%: ${fee.toLocaleString()} ${cur}/شهر
                    </span>
                ` : ''}
            </div>
        `;
        return `<div class="v74-bio-stack">${baseHtml}${ssRow}</div>`;
    };

    // ==================== (4) إضافة «مسجّل بالتأمينات» في الفرز والتصفية (الشريط العام + مسير الرواتب + التقارير) ====================
    buildEnhancedSortBarHTML = function() {
        const items = [
            { k: "id", lbl: "🔢 الرقم (ID)" },
            { k: "mainDept", lbl: "🏢 القسم الرئيسي" },
            { k: "subDept", lbl: "📂 القسم الفرعي" },
            { k: "name", lbl: "🔤 الاسم" },
            { k: "biometric", lbl: "👆 مسجل بالبصمة" },
            { k: "socialSecurity", lbl: "🛡️ مسجل بالتأمينات" },
            { k: "age", lbl: "🎂 العمر" },
            { k: "salary", lbl: "💰 الراتب" },
            { k: "hireDate", lbl: "📅 التعيين" },
            { k: "completeness", lbl: "📊 اكتمال البيانات" },
            { k: "status", lbl: "📌 الحالة" }
        ];
        return `
            <div class="basma-universal-sort-bar no-print">
                <div class="flex items-center gap-2">
                    <span class="font-black text-xs">⇅ فرز حسب:</span>
                    <select onchange="applyGlobalTableSort(this.value, false)" class="lux-input !h-7 !py-0.5 !px-2 !text-xs font-extrabold">
                        ${items.map(it => `<option value="${it.k}" ${currentSortField === it.k ? 'selected' : ''}>${it.lbl}</option>`).join("")}
                    </select>
                    <button type="button" onclick="applyGlobalTableSort('${currentSortField}', true)" class="sort-pill-btn active-sort !py-1 !px-2.5">${currentSortAsc ? 'تصاعدي ↑' : 'تنازلي ↓'}</button>
                </div>
                <div class="sort-pills-scroll flex flex-wrap items-center gap-1.5">
                    ${items.map(b => `<button type="button" onclick="applyGlobalTableSort('${b.k}', true)" class="sort-pill-btn ${currentSortField === b.k ? 'active-sort' : ''}">${b.lbl} ${currentSortField === b.k ? (currentSortAsc ? '↑' : '↓') : ''}</button>`).join("")}
                </div>
            </div>
        `;
    };

    const _v73OrigGlobalSort = window.applyGlobalTableSort;
    window.applyGlobalTableSort = function(field, flipDirection = true) {
        if (field === "socialSecurity") {
            if (flipDirection) {
                if (currentSortField === field) currentSortAsc = !currentSortAsc;
                else { currentSortField = field; currentSortAsc = true; }
            }
            const dir = currentSortAsc ? 1 : -1;
            Object.values(appData.companies || {}).forEach(comp => {
                if (!Array.isArray(comp.employees)) return;
                comp.employees.sort((a, b) => {
                    const diff = ((b.socialSecurityRegistered ? 1 : 0) - (a.socialSecurityRegistered ? 1 : 0)) * dir;
                    if (diff !== 0) return diff;
                    return ((parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
                });
            });
            renderAllViews();
            return;
        }
        return _v73OrigGlobalSort.apply(this, arguments);
    };

    window.onBasmaBarSocialSecChange = function(val) {
        window.basmaBarSocialSecFilter = val || "الكل";
        injectDeptFilterControlsInSortBarsV56();
        applyDeptSubDeptFilterToAdminTablesV56();
    };

    window.jumpToInsuredEmployeesV73 = function() {
        window.basmaBarSocialSecFilter = "insured";
        window.basmaBarMainDept = "الكل";
        window.basmaBarSubDept = "الكل";
        if (typeof activeMasterFilter !== "undefined") activeMasterFilter = "الكل";
        switchTab("master");
        injectDeptFilterControlsInSortBarsV56();
        applyDeptSubDeptFilterToAdminTablesV56();
        showToast("🛡️ تم عرض الموظفين المسجّلين بالتأمينات الاجتماعية");
    };

    const _v73OrigResetBarFilters = window.resetBasmaBarDeptFilters;
    window.resetBasmaBarDeptFilters = function() {
        window.basmaBarSocialSecFilter = "الكل";
        return _v73OrigResetBarFilters.apply(this, arguments);
    };

    // تحديث شريط التصفية الفورية لإضافة قائمة «🛡️ التأمينات»
    const _v73OrigInjectDeptFilter = injectDeptFilterControlsInSortBarsV56;
    injectDeptFilterControlsInSortBarsV56 = function() {
        _v73OrigInjectDeptFilter.apply(this, arguments);
        if (sessionRole !== "hr") return;
        const curSS = window.basmaBarSocialSecFilter || "الكل";
        document.querySelectorAll(".basma-dept-filter-inline").forEach(wrap => {
            if (wrap.querySelector(".v73-ss-filter-sel")) {
                wrap.querySelector(".v73-ss-filter-sel").value = curSS;
                return;
            }
            const selHtml = `
                <select onchange="onBasmaBarSocialSecChange(this.value)" class="v73-ss-filter-sel lux-input !h-7 !py-0.5 !px-2 !text-xs font-extrabold" title="تصفية حسب التسجيل في التأمينات الاجتماعية">
                    <option value="الكل" ${curSS === 'الكل' ? 'selected' : ''}>🛡️ التأمينات: الكل</option>
                    <option value="insured" ${curSS === 'insured' ? 'selected' : ''}>✅ مسجّل بالتأمينات</option>
                    <option value="uninsured" ${curSS === 'uninsured' ? 'selected' : ''}>❌ غير مسجّل بالتأمينات</option>
                </select>
            `;
            const resetBtn = wrap.querySelector('button[onclick*="resetBasmaBarDeptFilters"]');
            if (resetBtn) resetBtn.insertAdjacentHTML("beforebegin", selHtml);
            else {
                wrap.insertAdjacentHTML("beforeend", selHtml);
                if (curSS !== "الكل") {
                    wrap.insertAdjacentHTML("beforeend", `<button type="button" onclick="resetBasmaBarDeptFilters()" class="sort-pill-btn !py-0.5 !px-2 !text-[10.5px]" style="background:#e11d48;color:#fff !important;border-color:#be123c;" title="إلغاء التصفية">✕ الكل</button>`);
                }
            }
        });
    };

    const _v73OrigApplyTableFilter = applyDeptSubDeptFilterToAdminTablesV56;
    applyDeptSubDeptFilterToAdminTablesV56 = function() {
        _v73OrigApplyTableFilter.apply(this, arguments);
        if (sessionRole !== "hr") return;
        const ssFilter = window.basmaBarSocialSecFilter || "الكل";
        if (ssFilter === "الكل") return;

        ["dashboardQuickTable", "masterTableBody"].forEach(tbodyId => {
            const tbody = document.getElementById(tbodyId);
            if (!tbody) return;
            let visibleIdx = 0;
            Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
                if (tr.style.display === "none") return;
                const idCell = tr.querySelector("td:nth-child(2)");
                if (!idCell) return;
                const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === idCell.textContent.trim());
                if (!emp) return;
                const isIns = Boolean(emp.socialSecurityRegistered);
                const pass = (ssFilter === "insured" && isIns) || (ssFilter === "uninsured" && !isIns);
                if (!pass) {
                    tr.style.display = "none";
                } else {
                    visibleIdx++;
                    const seqCell = tr.querySelector("td:nth-child(1)");
                    if (seqCell) seqCell.textContent = String(visibleIdx);
                }
            });
        });
    };

    // إضافة فلتر التأمينات في مسير الرواتب + عرض شارة 24.1% ومربع المجموع الشهري في مسير الرواتب
    function ensurePayrollSocialSecurityFilterV73() {
        const payStatusSel = document.getElementById("pay_statusFilter");
        if (!payStatusSel || document.getElementById("pay_ssFilter")) return;
        const colWrap = payStatusSel.closest("div");
        if (colWrap) {
            colWrap.insertAdjacentHTML("afterend", `
                <div>
                    <label class="font-semibold block mb-1">🛡️ التأمينات الاجتماعية:</label>
                    <select id="pay_ssFilter" onchange="renderPayrollView()" class="w-full lux-input !py-1.5">
                        <option value="الكل">الكل</option>
                        <option value="insured">✅ مسجّل بالتأمينات فقط</option>
                        <option value="uninsured">❌ غير مسجّل بالتأمينات</option>
                    </select>
                </div>
            `);
        }
    }

    const _v73OrigGetFilteredPayEmps = window.getFilteredPayrollEmployees;
    window.getFilteredPayrollEmployees = function() {
        const list = _v73OrigGetFilteredPayEmps.apply(this, arguments);
        const ssF = document.getElementById("pay_ssFilter")?.value || "الكل";
        if (ssF === "insured") return list.filter(e => Boolean(e.socialSecurityRegistered));
        if (ssF === "uninsured") return list.filter(e => !e.socialSecurityRegistered);
        return list;
    };

    const _v73OrigRenderPayroll = window.renderPayrollView;
    window.renderPayrollView = function() {
        ensurePayrollSocialSecurityFilterV73();
        const res = _v73OrigRenderPayroll.apply(this, arguments);

        // 1. إضافة شارة العرض (24.1%) بجانب اسم كل موظف مسجّل بالتأمينات في جدول مسير الرواتب (للعرض فقط)
        const tbody = document.getElementById("payrollTableBody");
        if (tbody) {
            Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const nameCell = tr.querySelector("td:nth-child(3)");
                if (!idCell || !nameCell || nameCell.querySelector(".v73-pay-ss-tag")) return;
                const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === idCell.textContent.trim());
                if (emp && emp.socialSecurityRegistered) {
                    const fee = calcEmpSocialSecurityMonthlyV73(emp);
                    const cur = getEmpCurrencyLabelV73(emp);
                    const ssNumTxt = emp.socialSecurityNumber ? ` | رقم: ${emp.socialSecurityNumber}` : "";
                    nameCell.insertAdjacentHTML("beforeend", `
                        <div class="v73-pay-ss-tag mt-1 text-[10px] font-extrabold text-sky-900 bg-sky-50 border border-sky-300 rounded px-1.5 py-0.5 inline-block basma-fin-sensitive" title="حقل للعرض فقط — لا يُحسم من صافي الراتب">
                            🛡️ تأمينات (24.1%): <b>${fee.toLocaleString()} ${cur}</b>${ssNumTxt}
                        </div>
                    `);
                }
            });
        }

        // 2. مربع عرض إجمالي مستحقات التأمينات الشهرية داخل مسير الرواتب (بناءً على القائمة المعروضة)
        const paper = document.getElementById("payrollPaper");
        const kpiGrid = document.getElementById("pay_kpiNet")?.closest(".grid");
        if (paper && kpiGrid) {
            const shownEmps = window.getFilteredPayrollEmployees();
            const sumSS = computeSocialSecuritySummaryV73(shownEmps);
            let box = document.getElementById("v73PayrollSocialSecBox");
            const boxHtml = `
                <div id="v73PayrollSocialSecBox" class="p-3 rounded-xl border-2 border-sky-400 bg-sky-50/90 text-slate-950 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div class="flex items-center gap-2.5">
                        <span class="px-2.5 py-1 rounded-lg bg-sky-700 text-white font-black text-[11px]">🛡️ التأمينات الاجتماعية (24.1%)</span>
                        <span class="font-bold">للعرض والمتابعة الشهرية — لا تُقتطع من صافي الرواتب أعلاه</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-4">
                        <span>المسجّلون بالمسير: <b class="num-mono font-black text-sky-900">${sumSS.insuredCount}</b> / <span class="num-mono">${sumSS.activeCount}</span></span>
                        <span>الرواتب الخاضعة: <b class="num-mono font-black text-slate-800 basma-fin-sensitive">${sumSS.baseFormatted}</b></span>
                        <span class="px-3 py-1 rounded-lg bg-emerald-100 border border-emerald-400 font-black text-emerald-950">
                            المطلوب دفعه للتأمينات شهرياً: <b class="num-mono text-sm basma-fin-sensitive">${sumSS.payableFormatted}</b>
                        </span>
                    </div>
                </div>
            `;
            if (box) box.outerHTML = boxHtml;
            else kpiGrid.insertAdjacentHTML("afterend", boxHtml);
        }
        return res;
    };

    // إضافة فلتر التأمينات في التقارير الرسمية
    function ensureReportSocialSecurityFilterV73() {
        const repStat = document.getElementById("rep_status");
        if (!repStat || document.getElementById("rep_ssFilter")) return;
        const wrap = repStat.closest("div");
        if (wrap) {
            wrap.insertAdjacentHTML("afterend", `
                <div>
                    <label class="font-semibold block mb-1">🛡️ التأمينات:</label>
                    <select id="rep_ssFilter" onchange="generateCustomReport()" class="w-full lux-input !py-1.5">
                        <option value="الكل">الكل</option>
                        <option value="insured">مسجّل بالتأمينات</option>
                        <option value="uninsured">غير مسجّل</option>
                    </select>
                </div>
            `);
        }
    }

    const _v73OrigResetRep = window.resetReportFilters;
    if (typeof _v73OrigResetRep === "function") {
        window.resetReportFilters = function() {
            const ssSel = document.getElementById("rep_ssFilter");
            if (ssSel) ssSel.value = "الكل";
            return _v73OrigResetRep.apply(this, arguments);
        };
    }

    const _v73OrigGenReport = window.generateCustomReport;
    if (typeof _v73OrigGenReport === "function") {
        window.generateCustomReport = function() {
            ensureReportSocialSecurityFilterV73();
            const res = _v73OrigGenReport.apply(this, arguments);
            const ssF = document.getElementById("rep_ssFilter")?.value || "الكل";
            if (ssF === "الكل") return res;

            const filtered = (currentFilteredReportList || []).filter(e =>
                ssF === "insured" ? Boolean(e.socialSecurityRegistered) : !e.socialSecurityRegistered
            );
            currentFilteredReportList = filtered;

            let actCnt = 0, inactCnt = 0, u15 = 0, u18 = 0, payroll = 0;
            filtered.forEach(e => {
                const st = getStatus(e.endDate), age = calcAge(e.dob);
                if (st === "على رأس عمله") actCnt++; else inactCnt++;
                if (age !== "" && age < 15) u15++; else if (age !== "" && age >= 15 && age < 18) u18++;
                payroll += Number(e.salary) || 0;
            });
            const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.innerText = v; };
            setTxt("rep_count", filtered.length);
            setTxt("rep_activeCount", actCnt);
            setTxt("rep_inactiveCount", inactCnt);
            setTxt("rep_u18", u18);
            setTxt("rep_u15", u15);
            setTxt("rep_payroll", payroll.toLocaleString() + " ل.س");
            setTxt("rep_footerTotalSal", payroll.toLocaleString());

            const titleEl = document.getElementById("reportDynamicTitle");
            if (titleEl && !titleEl.innerText.includes("التأمينات")) {
                titleEl.innerText += ssF === "insured" ? " — المسجّلون بالتأمينات الاجتماعية" : " — غير المسجّلين بالتأمينات الاجتماعية";
            }

            const tbody = document.getElementById("reportTableBody");
            if (tbody) {
                tbody.innerHTML = filtered.map((e, idx) => {
                    const age = calcAge(e.dob), st = getStatus(e.endDate);
                    const ssNote = e.socialSecurityRegistered
                        ? ` <span style="font-size:10px;color:#0369a1;">[تأمينات${e.socialSecurityNumber ? ': ' + e.socialSecurityNumber : ''} | 24.1%: ${calcEmpSocialSecurityMonthlyV73(e).toLocaleString()}]</span>`
                        : "";
                    return `<tr class="${getRowColorClass(age, st)} border-b border-slate-400"><td class="p-2 border border-slate-400 num-mono font-bold">${idx + 1}</td><td class="p-2 border border-slate-400 num-mono font-extrabold">${e.id}</td><td class="p-2 border border-slate-400 text-right font-bold">${e.name}${ssNote}</td><td class="p-2 border border-slate-400 font-semibold">${e.mainDept}</td><td class="p-2 border border-slate-400">${e.subDept}</td><td class="p-2 border border-slate-400 num-mono">${e.natId || "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.phone || "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.dob || "—"}</td><td class="p-2 border border-slate-400 num-mono font-bold">${age !== "" ? age + " سنة" : "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.hireDate || "—"}</td><td class="p-2 border border-slate-400 num-mono">${e.endDate || "—"}</td><td class="p-2 border border-slate-400 font-bold">${st}</td><td class="p-2 border border-slate-400">${e.shift}</td><td class="p-2 border border-slate-400 num-mono font-extrabold">${(Number(e.salary)||0).toLocaleString()}</td><td class="p-2 border border-slate-400 font-bold">${e.custom || "—"}</td></tr>`;
                }).join("");
            }
            return res;
        };
    }

    // ==================== (5) مربع العرض البارز لمستحقات التأمينات الاجتماعية الشهرية (24.1%) في لوحة القيادة ====================
    function renderSocialSecuritySummaryBannerV73() {
        if (sessionRole !== "hr") return;
        const pulseBar = document.getElementById("basmaExecPulseBar");
        if (!pulseBar) return;

        const ss = computeSocialSecuritySummaryV73();
        const pctInsured = ss.activeCount > 0 ? Math.round((ss.insuredCount / ss.activeCount) * 100) : 0;

        const bannerHtml = `
            <div id="v73DashSocialSecBanner" class="v73-ss-summary-banner no-print">
                <div class="flex items-center gap-3.5 min-w-0">
                    <span class="v64-pulse-icon" style="background:linear-gradient(135deg,#0ea5e9,#0284c7);color:#ffffff !important;border-color:#7dd3fc;">🛡️</span>
                    <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="text-xs md:text-sm font-black">مستحقات التأمينات الاجتماعية الشهرية (24.1%)</span>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-sky-500/15 text-sky-700 border border-sky-400/40">للعرض والمتابعة الشهرية</span>
                        </div>
                        <div class="text-[11.5px] font-bold opacity-80 mt-0.5 flex flex-wrap items-center gap-3">
                            <span>المسجّلون بالتأمينات: <b class="num-mono text-sky-700">${ss.insuredCount}</b> من أصل <b class="num-mono">${ss.activeCount}</b> نشط (${pctInsured}%)</span>
                            <span>•</span>
                            <span>إجمالي الرواتب المؤمّن عليها: <b class="num-mono basma-fin-sensitive">${ss.baseFormatted}</b></span>
                        </div>
                    </div>
                </div>

                <div class="flex flex-wrap items-center gap-3">
                    <div class="text-left px-4 py-1.5 rounded-xl border" style="background:var(--input-bg);border-color:rgba(16,185,129,0.45);">
                        <span class="block text-[10px] font-bold opacity-75">المبلغ الواجب دفعه للتأمينات شهرياً:</span>
                        <b class="text-lg md:text-xl num-mono font-black text-emerald-600 basma-fin-sensitive">${ss.payableFormatted}</b>
                    </div>
                    <button type="button" onclick="jumpToInsuredEmployeesV73()" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs">
                        <span>📋 عرض المسجّلين (${ss.insuredCount})</span>
                    </button>
                </div>
            </div>
        `;

        const existing = document.getElementById("v73DashSocialSecBanner");
        if (existing) existing.outerHTML = bannerHtml;
        else pulseBar.insertAdjacentHTML("beforeend", bannerHtml);
    }

    // ==================== (6) عرض التأمينات (الرقم التأميني + 24.1%) داخل الملف البصري 360° ====================
    const _v73OrigSmartSearch = window.runSmartSearch;
    window.runSmartSearch = function() {
        const res = _v73OrigSmartSearch.apply(this, arguments);
        if (!currentSearchedEmpId) return res;
        const emp = (curComp()?.employees || []).find(e => String(e.id) === String(currentSearchedEmpId));
        if (!emp) return res;

        const strip = document.getElementById("v71P360QuickStrip");
        if (strip && !document.getElementById("v73P360SocialSecBar")) {
            const isIns = Boolean(emp.socialSecurityRegistered);
            const fee = calcEmpSocialSecurityMonthlyV73(emp);
            const cur = getEmpCurrencyLabelV73(emp);
            strip.insertAdjacentHTML("afterend", `
                <div id="v73P360SocialSecBar" class="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border text-xs no-print" style="background:var(--card-elevated);border-color:${isIns ? 'rgba(2,132,199,0.45)' : 'var(--border-col)'};">
                    <div class="flex flex-wrap items-center gap-3">
                        <label class="inline-flex items-center gap-2 cursor-pointer font-black">
                            <input type="checkbox" ${isIns ? 'checked' : ''} onchange="toggleEmpSocialSecurityV73('${emp.id}', this.checked)" class="w-4 h-4 accent-sky-600">
                            <span>🛡️ التأمينات الاجتماعية: ${isIns ? 'مسجّل' : 'غير مسجّل'}</span>
                        </label>
                        ${isIns ? `
                            <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 font-black num-mono">الرقم التأميني: ${emp.socialSecurityNumber || 'غير مدخل'}</span>
                            <span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 font-black num-mono basma-fin-sensitive">اشتراك المنشأة الشهري (24.1% للعرض): ${fee.toLocaleString()} ${cur}</span>
                        ` : ''}
                    </div>
                    ${isIns ? `<button type="button" onclick="editEmpSocialSecurityNumberV73('${escAttrJs(emp.id)}')" class="btn-lux btn-dark-lux !py-0.5 !px-3 !text-[11px]"><span>✏️ تعديل الرقم التأميني</span></button>` : ''}
                </div>
            `);
        }
        return res;
    };

    // تحديث غلاف الإضبارة ليعكس حالة التأمينات الاجتماعية والرقم التأميني تلقائياً
    const _v73OrigBuildCover = buildDossierCoverHtmlV72;
    buildDossierCoverHtmlV72 = function(emp, fp, opts, personalDataUrl, hasIdDoc, hasCivilDoc) {
        let out = _v73OrigBuildCover.apply(this, arguments);
        if (emp && emp.socialSecurityRegistered) {
            const ssTxt = emp.socialSecurityNumber ? `☑ مسجّل (رقم: ${escDossierHtml(emp.socialSecurityNumber)})` : "☑ مسجّل";
            out = out.replace("☐ .................", ssTxt);
        }
        return out;
    };

    // ربط كافة دوال الترقية v73 بدورة العرض الشاملة
    const _v73OrigRenderHub = renderExecutivePillarHubV64;
    renderExecutivePillarHubV64 = function() {
        _v73OrigRenderHub.apply(this, arguments);
        renderSocialSecuritySummaryBannerV73();
    };

    const _v73OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureV73SocialSecuritySchema();
        const res = _v73OrigRenderAll.apply(this, arguments);
        injectSocialSecurityInFormV73();
        ensurePayrollSocialSecurityFilterV73();
        ensureReportSocialSecurityFilterV73();
        renderSocialSecuritySummaryBannerV73();
        return res;
    };

    setTimeout(() => {
        ensureV73SocialSecuritySchema();
        injectSocialSecurityInFormV73();
        ensurePayrollSocialSecurityFilterV73();
        ensureReportSocialSecurityFilterV73();
        if (isLoggedIn && sessionRole === "hr") {
            renderSocialSecuritySummaryBannerV73();
            injectDeptFilterControlsInSortBarsV56();
        }
    }, 160);


    // ==================== 74. حزمة الترقية v74: تنظيف عمود القسم الرئيسي من أي شارة تأمين + تعديل الراتب الأساسي بمسير الرواتب ====================
    window.updatePayrollBaseSalaryV74 = async function(empId, rawVal) {
        const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const oldVal = Number(emp.salary) || 0;
        const parsed = Number(String(rawVal || "").replace(/,/g, "").trim());
        const nextVal = (!isNaN(parsed) && parsed >= 0) ? parsed : oldVal;
        if (nextVal === oldVal) return;

        emp.salary = nextVal;
        emp._empUpdatedAt = Date.now();
        if (typeof recordAuditLog === "function") {
            const cur = getEmpCurrencyLabelV73(emp);
            recordAuditLog(
                "رواتب وساعات",
                "تعديل الراتب الأساسي من المسير",
                emp.name,
                emp.id,
                `من (${oldVal.toLocaleString()} ${cur}) إلى (${nextVal.toLocaleString()} ${cur})`
            );
        }
        await persistData();
        showToast(`💰 تم تحديث الراتب الأساسي للموظف (${emp.name}) إلى ${nextVal.toLocaleString()} ${getEmpCurrencyLabelV73(emp)}`);
    };

    function sanitizeDeptAndNameColumnsV74() {
        if (sessionRole !== "hr") return;
        ["dashboardQuickTable", "masterTableBody", "payrollTableBody"].forEach(tbId => {
            const tb = document.getElementById(tbId);
            if (!tb) return;
            tb.querySelectorAll("tr").forEach(tr => {
                // 1. إزالة أي عنصر تأمينات من عمود القسم الرئيسي (العمود الرابع) نهائياً
                const deptCell = tr.querySelector("td:nth-child(4)");
                if (deptCell) {
                    deptCell.querySelectorAll(".ss-check-label, .ss-num-pill, .ss-fee-chip, .v74-ss-inline-row, .v73-pay-ss-tag, .basma-bio-badges-holder").forEach(el => el.remove());
                }

                // 2. في جدولي السجل الشامل ولوحة القيادة: منع أي تكرار لشارات البصمة والتأمينات داخل عمود الاسم
                if (tbId === "dashboardQuickTable" || tbId === "masterTableBody") {
                    const nameCell = tr.querySelector("td:nth-child(3)");
                    if (nameCell) {
                        const holders = Array.from(nameCell.querySelectorAll(".basma-bio-badges-holder"));
                        if (holders.length > 1) {
                            holders.slice(0, -1).forEach(h => h.remove());
                        }
                        // إزالة أي شارة يتيمة خارج الحاوية
                        Array.from(nameCell.children).forEach(ch => {
                            if (ch.matches(".ss-check-label, .v74-ss-inline-row") || (ch.classList.contains("mt-1") && !ch.classList.contains("basma-bio-badges-holder") && ch.querySelector(".ss-check-label, .fp-check-label"))) {
                                ch.remove();
                            }
                        });
                    }
                }
            });
        });
    }

    function ensurePayrollBaseSalaryInputsV74() {
        const tbody = document.getElementById("payrollTableBody");
        if (!tbody) return;
        tbody.querySelectorAll("tr").forEach(tr => {
            const idCell = tr.querySelector("td:nth-child(2)");
            const salCell = tr.querySelector("td:nth-child(7)");
            if (!idCell || !salCell || salCell.querySelector(".v74-base-sal-input")) return;
            const empId = idCell.textContent.trim();
            const emp = (curComp()?.employees || []).find(e => String(e.id).trim() === empId);
            if (!emp) return;
            const p = calculateEmployeePayroll(emp);
            const cur = p.currency || getEmpCurrencyLabelV73(emp);
            salCell.classList.add("basma-fin-sensitive");
            salCell.innerHTML = `
                <div class="inline-flex items-center justify-center gap-1">
                    <input type="number" step="any" min="0" value="${p.base}"
                        onchange="updatePayrollBaseSalaryV74('${emp.id}', this.value)"
                        onkeydown="if(event.key==='Enter'){ this.blur(); }"
                        class="pay-live-input print-input-val v74-base-sal-input num-mono text-center"
                        title="عدّل الراتب الأساسي مباشرة ثم اضغط Enter">
                    <span class="text-[10px] font-extrabold opacity-75">${cur}</span>
                </div>
            `;
        });
    }

    const _v74OrigRenderPayroll = window.renderPayrollView;
    if (typeof _v74OrigRenderPayroll === "function") {
        window.renderPayrollView = function() {
            const res = _v74OrigRenderPayroll.apply(this, arguments);
            ensurePayrollBaseSalaryInputsV74();
            sanitizeDeptAndNameColumnsV74();
            return res;
        };
    }

    const _v74OrigRenderAll = window.renderAllViews;
    if (typeof _v74OrigRenderAll === "function") {
        window.renderAllViews = function() {
            const res = _v74OrigRenderAll.apply(this, arguments);
            ensurePayrollBaseSalaryInputsV74();
            sanitizeDeptAndNameColumnsV74();
            return res;
        };
    }

    // أيضًا بعد injectBiometricBadgesImmediatelyV56
    const _v74OrigInjectBio = injectBiometricBadgesImmediatelyV56;
    injectBiometricBadgesImmediatelyV56 = function() {
        const res = _v74OrigInjectBio.apply(this, arguments);
        sanitizeDeptAndNameColumnsV74();
        return res;
    };

    setTimeout(() => {
        if (isLoggedIn && sessionRole === "hr") {
            ensurePayrollBaseSalaryInputsV74();
            sanitizeDeptAndNameColumnsV74();
        }
    }, 180);


    // ==================== 75. حزمة التحصين الأمني المؤسسي v75 (Supabase Auth + Server RLS/RPC + Private Storage Signed URLs + XSS + قفل الخمول) ====================

    const V75_SESSION_KEY = "basma_sb_auth_session_v75";
    const V75_LAST_EMAIL_KEY = "basma_last_email_v75";
    const V75_IDLE_MINS_KEY = "basma_idle_lock_mins_v75";

    let basmaAuthSessionV75 = null;     // { access_token, refresh_token, expires_at, user }
    let basmaServerRoleV75 = null;      // { user_id, email, role, state_id, company_id, dept_name, display_name }
    let basmaServerRpcActiveV75 = false;
    const basmaSignedUrlCacheV75 = new Map(); // path -> { url, expTs }

    // 1. تنظيف فوري لأي كلمة مرور قديمة محفوظة بنص صريح في localStorage
    (function purgeLegacyPlaintextPasswordsV75() {
        try {
            const oldRem = localStorage.getItem("basma_remember_login_v62");
            if (oldRem) localStorage.removeItem("basma_remember_login_v62");
            localStorage.removeItem(BASMA_STORAGE_KEY);
        } catch (e) {}
    })();

    // ==================== (1) تعقيم المدخلات ضد هجمات حقن الأكواد (XSS Sanitization) ====================
    window.escapeHtmlV75 = function(val) {
        return String(val ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    };

    window.sanitizeUserTextV75 = function(val) {
        if (typeof val !== "string") return val;
        return val
            .replace(/<\s*\/?\s*(script|iframe|object|embed|style|link|meta|svg|form)[^>]*>/gi, "")
            .replace(/on[a-z]+\s*=\s*["']?[^"'>\s]+["']?/gi, "")
            .replace(/javascript\s*:/gi, "")
            .trim();
    };

    function sanitizeObjectStringsV75(obj) {
        if (!obj || typeof obj !== "object") return obj;
        const skipKeys = new Set(["personalImg", "idFrontImg", "idBackImg", "civilRegImg"]);
        Object.keys(obj).forEach(k => {
            if (skipKeys.has(k)) return;
            if (typeof obj[k] === "string") obj[k] = window.sanitizeUserTextV75(obj[k]);
        });
        return obj;
    }

    const _v75OrigReadForm = window.readFormObject;
    window.readFormObject = function() {
        const obj = _v75OrigReadForm.apply(this, arguments);
        return sanitizeObjectStringsV75(obj);
    };

    // ==================== (2) إدارة جلسة Supabase Auth الحقيقية (JWT + Auto Refresh) ====================
    function saveAuthSessionV75(sessionObj, rememberMe = true) {
        basmaAuthSessionV75 = sessionObj || null;
        try {
            localStorage.removeItem(V75_SESSION_KEY);
            sessionStorage.removeItem(V75_SESSION_KEY);
            if (sessionObj && sessionObj.access_token) {
                const payload = JSON.stringify({
                    access_token: sessionObj.access_token,
                    refresh_token: sessionObj.refresh_token || "",
                    expires_at: sessionObj.expires_at || (Math.floor(Date.now() / 1000) + 3500),
                    user: sessionObj.user ? { id: sessionObj.user.id, email: sessionObj.user.email } : null,
                    remember: Boolean(rememberMe)
                });
                if (rememberMe) localStorage.setItem(V75_SESSION_KEY, payload);
                else sessionStorage.setItem(V75_SESSION_KEY, payload);
                if (sessionObj.user?.email) {
                    localStorage.setItem(V75_LAST_EMAIL_KEY, sessionObj.user.email);
                }
            }
        } catch (e) {}
    }

    function loadStoredAuthSessionV75() {
        try {
            const raw = sessionStorage.getItem(V75_SESSION_KEY) || localStorage.getItem(V75_SESSION_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.access_token) return parsed;
        } catch (e) {}
        return null;
    }

    async function refreshAuthSessionV75() {
        const sess = basmaAuthSessionV75 || loadStoredAuthSessionV75();
        if (!sess || !sess.refresh_token) return false;
        try {
            const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
                method: "POST",
                headers: {
                    "apikey": SUPABASE_KEY,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ refresh_token: sess.refresh_token })
            });
            if (!res.ok) return false;
            const json = await res.json();
            if (!json || !json.access_token) return false;
            saveAuthSessionV75({
                access_token: json.access_token,
                refresh_token: json.refresh_token || sess.refresh_token,
                expires_at: json.expires_at || (Math.floor(Date.now() / 1000) + (Number(json.expires_in) || 3600)),
                user: json.user || sess.user
            }, Boolean(sess.remember));
            return true;
        } catch (e) {
            return false;
        }
    }

    async function ensureValidAuthTokenV75() {
        if (IS_VIP_HR_DEMO) return true;
        if (!basmaAuthSessionV75 || !basmaAuthSessionV75.access_token) return false;
        const nowSec = Math.floor(Date.now() / 1000);
        const expSec = Number(basmaAuthSessionV75.expires_at) || 0;
        if (expSec > 0 && (expSec - nowSec) < 180) {
            const ok = await refreshAuthSessionV75();
            if (!ok) return false;
        }
        return Boolean(basmaAuthSessionV75?.access_token);
    }

    window.verifyCurrentAuthPasswordV75 = async function(rawPass) {
        if (IS_VIP_HR_DEMO) return true;
        const email = basmaAuthSessionV75?.user?.email;
        if (!email || !rawPass) return false;
        try {
            const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                method: "POST",
                headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                body: JSON.stringify({ email, password: String(rawPass) })
            });
            return res.ok;
        } catch (e) {
            return false;
        }
    };

    window.signInWithSupabaseAuthV75 = async function(email, password, rememberMe = true) {
        const cleanEmail = String(email || "").trim().toLowerCase();
        const cleanPass = String(password || "");
        if (!cleanEmail || !cleanPass) {
            return { ok: false, error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" };
        }
        try {
            const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                method: "POST",
                headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                body: JSON.stringify({ email: cleanEmail, password: cleanPass })
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json.access_token) {
                const rawErr = String(json.error_description || json.msg || json.message || "").toLowerCase();
                if (rawErr.includes("invalid login")) return { ok: false, error: "❌ البريد الإلكتروني أو كلمة المرور غير صحيحة!" };
                if (rawErr.includes("email not confirmed")) return { ok: false, error: "⚠️ الحساب غير مفعّل بعد — فعّل خيار Auto Confirm من لوحة Supabase." };
                return { ok: false, error: `❌ تعذر تسجيل الدخول (${json.error_description || json.msg || res.status})` };
            }

            saveAuthSessionV75({
                access_token: json.access_token,
                refresh_token: json.refresh_token || "",
                expires_at: json.expires_at || (Math.floor(Date.now() / 1000) + (Number(json.expires_in) || 3600)),
                user: json.user || { email: cleanEmail }
            }, rememberMe);
            return { ok: true, session: basmaAuthSessionV75 };
        } catch (e) {
            return { ok: false, error: "⚠️ تعذر الاتصال بسيرفر المصادقة Supabase — تحقق من الإنترنت." };
        }
    };

    // ==================== (3) ترقية ترويسات Supabase وتجريد كلمات المرور النصية من JSON ====================
    getSupabaseHeaders = function(extra = {}) {
        const h = {
            "apikey": SUPABASE_KEY,
            "Content-Type": "application/json",
            ...extra
        };
        if (basmaAuthSessionV75?.access_token) {
            h["Authorization"] = "Bearer " + basmaAuthSessionV75.access_token;
        }
        return h;
    };

    const _v75OrigBuildPayload = buildBasmaStatePayload;
    buildBasmaStatePayload = function() {
        const p = _v75OrigBuildPayload.apply(this, arguments);
        // لا نرفع أي كلمات سر نصية لقاعدة البيانات بعد اليوم!
        delete p.adminPass;
        const cleanComps = {};
        Object.entries(p.companies || {}).forEach(([cid, c]) => {
            const copy = { ...c };
            // v89: الإبقاء على deptPasswords لروابط رؤساء الأقسام بكلمة مرور يحددها المدير فقط
            delete copy.facilityPass;
            cleanComps[cid] = copy;
        });
        p.companies = cleanComps;
        return p;
    };

    function applyServerRoleContextV75(roleRow) {
        if (!roleRow || typeof roleRow !== "object") return;
        basmaServerRoleV75 = roleRow;
        if (roleRow.role === "dept_head") {
            sessionRole = "dept_head";
            sessionDept = roleRow.dept_name || sessionDept;
            if (roleRow.company_id && appData.companies?.[roleRow.company_id]) {
                appData.activeCompanyId = roleRow.company_id;
            }
            isMasterOwnerSession = false;
            dhActiveSubView = "list";
        } else {
            sessionRole = "hr";
            sessionDept = null;
            if (roleRow.company_id && String(roleRow.company_id).trim() !== "") {
                if (appData.companies?.[roleRow.company_id]) {
                    appData.activeCompanyId = roleRow.company_id;
                }
                isMasterOwnerSession = false;
                document.body.classList.add("basma-isolated-facility");
            } else {
                isMasterOwnerSession = true;
                document.body.classList.remove("basma-isolated-facility");
            }
        }
    }

    // ==================== (4) سحب وحفظ البيانات عبر الدوال المعزولة بالسيرفر (RPC + RLS) ====================
    if (!IS_VIP_HR_DEMO) {
        window.pullFromCloud = async function(showFeedback = false, forceApply = false) {
            if (!forceApply && !showFeedback && (document.getElementById("zkImportPreviewModal") || (typeof window.shouldSkipAutoCloudPullV81 === "function" && window.shouldSkipAutoCloudPullV81()))) return false;
            if ((basmaSbPushing || window._basmaPullInFlight) && !forceApply) return false;

            // ممنوع تماماً جلب أي بيانات قبل المصادقة الحقيقية مع Supabase Auth!
            const hasAuth = await ensureValidAuthTokenV75();
            if (!hasAuth) return false;

            window._basmaPullInFlight = true;
            try {
                // المحاولة الأولى: الدالة المحمية بالسيرفر basma_get_state (عزل كامل حسب الدور والمنشأة والقسم)
                const rpcRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_get_state`, {
                    method: "POST",
                    headers: getSupabaseHeaders(),
                    body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID }),
                    cache: "no-store"
                });

                if (rpcRes.ok) {
                    basmaServerRpcActiveV75 = true;
                    const payload = await rpcRes.json();
                    if (payload?.role) applyServerRoleContextV75(payload.role);

                    if (payload?.empty) {
                        window.basmaCloudLoadedOnce = true;
                        setSupabaseBadgeStatus(true, "🔐 سحابة مؤمّنة (RLS)");
                        return true;
                    }

                    const remote = payload?.data;
                    const remoteTs = Number(payload?.updated_at || remote?.updatedAt) || 0;
                    if (remote && remote.companies) {
                        const prevUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                        if (forceApply || !window.basmaCloudLoadedOnce || (remoteTs && remoteTs !== (Number(window._basmaLastServerTs) || 0)) || remoteTs > (Number(appData.updatedAt) || 0)) {
                            // حماية v93: إذا كانت هناك تعديلات محلية معلّقة لم تُرفع بعد، ندمجها ذكياً ولا نمسحها أبداً!
                            if (basmaPendingPush && window.basmaCloudLoadedOnce && !forceApply && typeof smartMergeAllCompanies === "function") {
                                appData.companies = smartMergeAllCompanies(appData.companies, remote.companies);
                                if (typeof window.scheduleBasmaAutoRetryV93 === "function") window.scheduleBasmaAutoRetryV93(true);
                            } else {
                                appData.companies = remote.companies;
                            }
                            if (remote.theme) appData.theme = remote.theme;
                            if (remote.fieldLabels) appData.fieldLabels = remote.fieldLabels;
                            if (remote.platformConfig) appData.platformConfig = remote.platformConfig;
                            if (remote.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = remote.customEmployeeFieldDefs;
                            if (basmaServerRoleV75?.company_id && appData.companies[basmaServerRoleV75.company_id]) {
                                appData.activeCompanyId = basmaServerRoleV75.company_id;
                            } else if (remote.activeCompanyId && appData.companies[remote.activeCompanyId]) {
                                appData.activeCompanyId = remote.activeCompanyId;
                            } else if (!appData.companies[appData.activeCompanyId]) {
                                appData.activeCompanyId = Object.keys(appData.companies)[0] || appData.activeCompanyId;
                            }
                            if (payload?.role) applyServerRoleContextV75(payload.role);
                            if (remoteTs) window._basmaLastServerTs = remoteTs;
                            appData.updatedAt = remoteTs || Date.now();
                            appData.isDefaultSeed = false;
                            ensureDataIntegrity();
                            window.basmaCloudLoadedOnce = true;
                            if (typeof snapshotCurrentEmployeeHashes === "function") snapshotCurrentEmployeeHashes();

                            const newUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                            if (isLoggedIn) {
                                const activeEl = document.activeElement;
                                const isTyping = activeEl && (activeEl.classList.contains("pay-live-input") || activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA");
                                if (!isTyping || showFeedback || forceApply) renderAllViews();
                                if (sessionRole === "hr" && newUnread > prevUnread) {
                                    playAlertAlarmSound();
                                    const latest = curComp().hrAlerts[0];
                                    if (latest) showToast(`🔔 تنبيه جديد: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                                }
                            }
                        }
                        setSupabaseBadgeStatus(true, "🔐 Supabase مؤمّن (RLS)");
                        if (showFeedback) showToast("🔐 تمت المزامنة المشفّرة مع Supabase بنجاح");
                        return true;
                    }
                } else if (rpcRes.status === 401 || rpcRes.status === 403) {
                    const errJson = await rpcRes.json().catch(() => ({}));
                    const errMsg = errJson.message || "حسابك غير مرتبط بصلاحية وصول لهذه المنصة";
                    if (showFeedback) showToast("⛔ " + errMsg);
                    return { unauthorized: true, message: errMsg };
                } else if (rpcRes.status === 404) {
                    // المستخدم لم يُشغّل سكربت basma_security_setup_v75.sql بعد — تنبيه واضح + مسار مؤقت للمصادق
                    basmaServerRpcActiveV75 = false;
                    const fbRes = await fetch(`${SUPABASE_URL}/rest/v1/basma_state?id=eq.${encodeURIComponent(SUPABASE_STATE_ID)}&select=data,updated_at`, {
                        method: "GET",
                        headers: getSupabaseHeaders(),
                        cache: "no-store"
                    });
                    if (fbRes.ok) {
                        const rows = await fbRes.json();
                        if (Array.isArray(rows) && rows[0]?.data?.companies) {
                            const remote = rows[0].data;
                            appData.companies = remote.companies;
                            if (remote.fieldLabels) appData.fieldLabels = remote.fieldLabels;
                            if (remote.platformConfig) appData.platformConfig = remote.platformConfig;
                            if (remote.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = remote.customEmployeeFieldDefs;
                            appData.updatedAt = Number(rows[0].updated_at || remote.updatedAt) || Date.now();
                            appData.isDefaultSeed = false;
                            ensureDataIntegrity();
                            window.basmaCloudLoadedOnce = true;
                            if (isLoggedIn) renderAllViews();
                            setSupabaseBadgeStatus(false, "⚠️ يرجى تشغيل سكربت SQL الأمني");
                            return true;
                        }
                    }
                }
                return false;
            } catch (e) {
                setSupabaseBadgeStatus(false, "⚠️ انقطاع اتصال Supabase");
                return false;
            } finally {
                window._basmaPullInFlight = false;
            }
        };

        window.pushToCloud = async function(silent = true, forceSave = false) {
            if (!isLoggedIn && !forceSave) return false;
            if (appData.isDefaultSeed && !forceSave) return false;
            const hasAuth = await ensureValidAuthTokenV75();
            if (!hasAuth) return false;
            if (basmaSbPushing) {
                window._v77QueuedPush = true;
                return false;
            }

            basmaSbPushing = true;
            try {
                if (typeof stampLocallyChangedEmployees === "function") stampLocallyChangedEmployees();

                // دمج ذكي قبل الحفظ لمنع تعارض التعديلات المتزامنة
                if (!window._basmaBypassSmartMerge && basmaServerRpcActiveV75) {
                    try {
                        const preRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_get_state`, {
                            method: "POST",
                            headers: getSupabaseHeaders(),
                            body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID }),
                            cache: "no-store"
                        });
                        if (preRes.ok) {
                            const preJson = await preRes.json();
                            if (preJson?.data?.companies && typeof smartMergeAllCompanies === "function") {
                                appData.companies = smartMergeAllCompanies(appData.companies, preJson.data.companies);
                                ensureDataIntegrity();
                            }
                            if (preJson?.updated_at) {
                                window._basmaLastServerTs = Math.max(Number(window._basmaLastServerTs) || 0, Number(preJson.updated_at) || 0);
                            }
                        }
                    } catch (e) {}
                }

                const payload = buildBasmaStatePayload();
                const nowTs = Date.now();
                payload.updatedAt = nowTs;
                appData.updatedAt = nowTs;
                appData.isDefaultSeed = false;

                let res;
                let saveJsonV101 = null;
                if (basmaServerRpcActiveV75) {
                    // v111: قفل تفاؤلي على الإصدار (Optimistic Locking) لمنع الكتابة فوق تعديل متزامن من جهاز آخر
                    const expectedTs = Number(window._basmaLastServerTs) || null;
                    const rpcBody = {
                        p_state_id: SUPABASE_STATE_ID,
                        p_data: payload,
                        p_updated_at: nowTs,
                        p_expected_updated_at: expectedTs
                    };
                    res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_state`, {
                        method: "POST",
                        headers: getSupabaseHeaders(),
                        body: JSON.stringify(rpcBody)
                    });
                    // توافق خلفي: إذا كانت قاعدة البيانات لم تُحدّث بعد لـ SQL v111 (3 معاملات فقط)
                    if (res.status === 404) {
                        res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_state`, {
                            method: "POST",
                            headers: getSupabaseHeaders(),
                            body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID, p_data: payload, p_updated_at: nowTs })
                        });
                    }
                    try { saveJsonV101 = await res.clone().json(); } catch (e) {}

                    // في حال تعارض كتابة متزامن (conflict: true): نسحب أحدث نسخة، ندمج ذكياً، ونعيد المحاولة مرة ذرياً!
                    if (saveJsonV101 && saveJsonV101.conflict === true && !window._v111ConflictRetryInProgress) {
                        window._v111ConflictRetryInProgress = true;
                        try {
                            const cPull = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_get_state`, {
                                method: "POST",
                                headers: getSupabaseHeaders(),
                                body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID }),
                                cache: "no-store"
                            });
                            if (cPull.ok) {
                                const cJson = await cPull.json();
                                if (cJson?.data?.companies && typeof smartMergeAllCompanies === "function") {
                                    appData.companies = smartMergeAllCompanies(appData.companies, cJson.data.companies);
                                    ensureDataIntegrity();
                                }
                                const srvTs = Number(cJson?.updated_at || saveJsonV101.server_updated_at) || 0;
                                if (srvTs) window._basmaLastServerTs = srvTs;
                                const retryPayload = buildBasmaStatePayload();
                                const retryTs = Math.max(Date.now(), srvTs + 10);
                                retryPayload.updatedAt = retryTs;
                                appData.updatedAt = retryTs;
                                res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_state`, {
                                    method: "POST",
                                    headers: getSupabaseHeaders(),
                                    body: JSON.stringify({
                                        p_state_id: SUPABASE_STATE_ID,
                                        p_data: retryPayload,
                                        p_updated_at: retryTs,
                                        p_expected_updated_at: srvTs || null
                                    })
                                });
                                saveJsonV101 = null;
                                try { saveJsonV101 = await res.clone().json(); } catch (e) {}
                            }
                        } finally {
                            window._v111ConflictRetryInProgress = false;
                        }
                    }
                } else {
                    res = await fetch(`${SUPABASE_URL}/rest/v1/basma_state`, {
                        method: "POST",
                        headers: getSupabaseHeaders({ "Prefer": "resolution=merge-duplicates,return=minimal" }),
                        body: JSON.stringify({ id: SUPABASE_STATE_ID, data: payload, updated_at: nowTs })
                    });
                    try { saveJsonV101 = await res.clone().json(); } catch (e) {}
                }

                if (!res.ok || (saveJsonV101 && saveJsonV101.ok === false)) {
                    basmaPendingPush = true;
                    const errCode = saveJsonV101?.error || res.status;
                    setSupabaseBadgeStatus(false, "⚠️ تعذر الحفظ (" + errCode + ") — إعادة تلقائية...");
                    if (!silent) showToast("⚠️ تعذر الحفظ في Supabase (" + errCode + ") — ستتم إعادة المحاولة تلقائياً");
                    if (typeof window.scheduleBasmaAutoRetryV93 === "function") window.scheduleBasmaAutoRetryV93();
                    return false;
                }
                const confirmedServerTs = Number(saveJsonV101?.updated_at) || nowTs;
                window._basmaLastServerTs = confirmedServerTs;
                appData.updatedAt = confirmedServerTs;

                if (!window._v77QueuedPush) {
                    basmaPendingPush = false;
                    if (typeof window.clearBasmaAutoRetryV93 === "function") window.clearBasmaAutoRetryV93();
                    if (typeof window.clearPendingDraftFromIdbV111 === "function") window.clearPendingDraftFromIdbV111();
                    if (typeof window.hidePendingSyncBannerV111 === "function") window.hidePendingSyncBannerV111();
                }
                window.basmaCloudLoadedOnce = true;
                if (typeof snapshotCurrentEmployeeHashes === "function") snapshotCurrentEmployeeHashes();
                try {
                    if (typeof syncChannel !== "undefined" && syncChannel) {
                        syncChannel.postMessage({ type: "SUPABASE_PUSHED", updatedAt: nowTs });
                    }
                } catch (e) {}
                setSupabaseBadgeStatus(true, basmaServerRpcActiveV75 ? "🔐 Supabase مؤمّن (RLS)" : "☁️ Supabase متصل");
                if (isMasterOwnerSession && sessionRole === "hr" && Date.now() - basmaLastAutoBackupTs > 15 * 60 * 1000) {
                    window.saveSupabaseBackupSnapshot(false);
                }
                if (!silent) showToast("🔐 تم الحفظ والمزامنة المؤمّنة في Supabase بنجاح");
                return true;
            } catch (e) {
                basmaPendingPush = true;
                setSupabaseBadgeStatus(false, "⏳ بانتظار عودة الاتصال للحفظ...");
                if (!silent) showToast("⚠️ انقطاع مؤقت — سيتم الحفظ تلقائياً فور عودة الاتصال");
                if (typeof window.scheduleBasmaAutoRetryV93 === "function") window.scheduleBasmaAutoRetryV93();
                return false;
            } finally {
                basmaSbPushing = false;
                if (window._v77QueuedPush) {
                    window._v77QueuedPush = false;
                    setTimeout(() => window.pushToCloud(true, false), 180);
                }
            }
        };
    }

    // ==================== (5) إقفال صور الهويات والوثائق (Private Storage + Signed URLs + Batch Signing) ====================
    window.extractEmpDocsPathV75 = function(rawSrc) {
        if (!rawSrc || typeof rawSrc !== "string") return null;
        const s = rawSrc.trim();
        if (s.startsWith("sb-private://emp-docs/")) {
            return decodeURIComponent(s.slice("sb-private://emp-docs/".length).split("?")[0]);
        }
        const pubMarker = `/storage/v1/object/public/${SUPABASE_STORAGE_BUCKET}/`;
        const idxPub = s.indexOf(pubMarker);
        if (idxPub !== -1) {
            return decodeURIComponent(s.slice(idxPub + pubMarker.length).split("?")[0]);
        }
        const authMarker = `/storage/v1/object/authenticated/${SUPABASE_STORAGE_BUCKET}/`;
        const idxAuth = s.indexOf(authMarker);
        if (idxAuth !== -1) {
            return decodeURIComponent(s.slice(idxAuth + authMarker.length).split("?")[0]);
        }
        const signMarker = `/storage/v1/object/sign/${SUPABASE_STORAGE_BUCKET}/`;
        const idxSign = s.indexOf(signMarker);
        if (idxSign !== -1) {
            return decodeURIComponent(s.slice(idxSign + signMarker.length).split("?")[0]);
        }
        return null;
    };

    window.getSignedEmpDocUrlV75 = async function(rawSrc) {
        if (!rawSrc || typeof rawSrc !== "string") return "";
        if (rawSrc.startsWith("data:image")) return rawSrc;
        const objPath = window.extractEmpDocsPathV75(rawSrc);
        if (!objPath) return rawSrc;

        const cached = basmaSignedUrlCacheV75.get(objPath);
        if (cached && cached.expTs > Date.now() + 60000) return cached.url;

        const hasAuth = await ensureValidAuthTokenV75();
        if (!hasAuth) return "";
        try {
            const encodedPath = objPath.split("/").map(encodeURIComponent).join("/");
            const res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${SUPABASE_STORAGE_BUCKET}/${encodedPath}`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({ expiresIn: 3600 })
            });
            if (!res.ok) return rawSrc.startsWith("http") ? rawSrc : "";
            const json = await res.json();
            const signedRel = json.signedURL || json.signedUrl || "";
            if (!signedRel) return "";
            const fullUrl = signedRel.startsWith("http")
                ? signedRel
                : `${SUPABASE_URL}/storage/v1${signedRel.startsWith("/") ? "" : "/"}${signedRel}`;
            basmaSignedUrlCacheV75.set(objPath, { url: fullUrl, expTs: Date.now() + 50 * 60 * 1000 });
            return fullUrl;
        } catch (e) {
            return "";
        }
    };

    async function batchSignEmpDocPathsV75(paths) {
        const unique = Array.from(new Set(paths.filter(Boolean)));
        const needSign = unique.filter(p => {
            const c = basmaSignedUrlCacheV75.get(p);
            return !(c && c.expTs > Date.now() + 60000);
        });
        if (!needSign.length) return;
        const hasAuth = await ensureValidAuthTokenV75();
        if (!hasAuth) return;
        try {
            const res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${SUPABASE_STORAGE_BUCKET}`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({ expiresIn: 3600, paths: needSign })
            });
            if (!res.ok) return;
            const arr = await res.json();
            if (Array.isArray(arr)) {
                arr.forEach(item => {
                    const p = item.path;
                    const rel = item.signedURL || item.signedUrl || "";
                    if (p && rel) {
                        const fullUrl = rel.startsWith("http")
                            ? rel
                            : `${SUPABASE_URL}/storage/v1${rel.startsWith("/") ? "" : "/"}${rel}`;
                        basmaSignedUrlCacheV75.set(p, { url: fullUrl, expTs: Date.now() + 50 * 60 * 1000 });
                    }
                });
            }
        } catch (e) {}
    }

    async function hydratePrivateImagesInDOMV75() {
        if (IS_VIP_HR_DEMO || !basmaAuthSessionV75?.access_token) return;
        const imgs = Array.from(document.querySelectorAll("img[data-sb-private-src]"));
        if (!imgs.length) return;
        const paths = imgs.map(im => window.extractEmpDocsPathV75(im.getAttribute("data-sb-private-src"))).filter(Boolean);
        if (paths.length) await batchSignEmpDocPathsV75(paths);
        imgs.forEach(im => {
            const p = window.extractEmpDocsPathV75(im.getAttribute("data-sb-private-src"));
            const cached = p ? basmaSignedUrlCacheV75.get(p) : null;
            if (cached?.url) {
                im.src = cached.url;
                im.removeAttribute("data-sb-private-src");
            }
        });
    }

    // ترقية دالة رفع الصور لتحفظ بـ Private Bucket مع Authorization Bearer JWT
    if (!IS_VIP_HR_DEMO) {
        window.uploadImageToSupabaseStorage = async function(compId, empId, type, dataUrl) {
            if (!dataUrl || typeof dataUrl !== "string") return "";
            if (!dataUrl.startsWith("data:image")) return dataUrl;
            const hasAuth = await ensureValidAuthTokenV75();
            if (!hasAuth) return dataUrl;
            try {
                const info = dataUrlToBlobInfo(dataUrl);
                if (!info) return dataUrl;

                const safeSlug = sanitizeStorageSegment(SUPABASE_STATE_ID);
                const safeComp = sanitizeStorageSegment(compId || curComp()?.id || "default_facility");
                const safeEmp = sanitizeStorageSegment(empId || "emp");
                const safeType = sanitizeStorageSegment(type || "img");
                const objectPath = `${safeSlug}/${safeComp}/${safeEmp}/${safeType}.${info.ext}`;

                const headers = getSupabaseHeaders({
                    "Content-Type": info.mime,
                    "x-upsert": "true"
                });

                const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_STORAGE_BUCKET}/${objectPath}`, {
                    method: "POST",
                    headers,
                    body: info.blob
                });

                if (res.ok) {
                    basmaSignedUrlCacheV75.delete(objectPath);
                    return `sb-private://emp-docs/${objectPath}?v=${Date.now()}`;
                }
                return dataUrl;
            } catch (e) {
                return dataUrl;
            }
        };
    }

    // ترقية resolveEmpMedia و fetchImageAsSafeDataUrl و compressImageToJpegBase64V59 لدعم الروابط الخاصة الموقّعة
    const _v75OrigResolveEmpMedia = resolveEmpMedia;
    resolveEmpMedia = async function(emp, type) {
        const prop = type === "personal" ? "personalImg" : (type === "front" ? "idFrontImg" : "idBackImg");
        const val = emp?.[prop] || "";
        if (val && window.extractEmpDocsPathV75(val)) {
            const signed = await window.getSignedEmpDocUrlV75(val);
            if (signed) return signed;
        }
        return await _v75OrigResolveEmpMedia(emp, type);
    };

    const _v75OrigFetchSafeImg = fetchImageAsSafeDataUrl;
    fetchImageAsSafeDataUrl = async function(src) {
        if (src && window.extractEmpDocsPathV75(src)) {
            const signed = await window.getSignedEmpDocUrlV75(src);
            if (signed) return await _v75OrigFetchSafeImg(signed);
        }
        return await _v75OrigFetchSafeImg(src);
    };

    const _v75OrigCompressExcelImg = compressImageToJpegBase64V59;
    compressImageToJpegBase64V59 = async function(src, maxW, maxH, quality) {
        if (src && window.extractEmpDocsPathV75(src)) {
            const signed = await window.getSignedEmpDocUrlV75(src);
            if (signed) return await _v75OrigCompressExcelImg(signed, maxW, maxH, quality);
        }
        return await _v75OrigCompressExcelImg(src, maxW, maxH, quality);
    };

    // ترقية صورة الأفاتار المصغّرة في الجداول لدعم Private Storage عبر Batch Signing
    const _v75OrigBuildBio = window.buildBiometricCheckboxHTML;
    window.buildBiometricCheckboxHTML = function(emp) {
        let out = _v75OrigBuildBio.apply(this, arguments);
        const pVal = emp?.personalImg || "";
        const objPath = window.extractEmpDocsPathV75(pVal);
        if (objPath) {
            const cached = basmaSignedUrlCacheV75.get(objPath);
            if (pVal.startsWith("sb-private://")) {
                const avatarHtml = cached?.url
                    ? `<img src="${cached.url}" class="emp-avatar-mini" title="الصورة الشخصية">`
                    : `<img data-sb-private-src="${pVal}" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" class="emp-avatar-mini" title="الصورة الشخصية">`;
                out = out.replace('<div class="inline-flex flex-wrap items-center gap-1.5 no-print">', `<div class="inline-flex flex-wrap items-center gap-1.5 no-print">${avatarHtml}`);
            } else if (cached?.url) {
                out = out.replace(`src="${pVal}"`, `src="${cached.url}"`);
            } else {
                out = out.replace(`src="${pVal}"`, `data-sb-private-src="${pVal}" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"`);
            }
        }
        return out;
    };

    // ==================== (6) ترقية شاشة الدخول إلى مصادقة Supabase Auth الحقيقية (Email + Password) ====================
    const _v75OrigUpgradeLogin = upgradeLoginScreenV62;
    upgradeLoginScreenV62 = function() {
        if (IS_VIP_HR_DEMO) return;
        if (document.body.classList.contains("basma-clean-entry-mode")) {
            // إضافة حقل البريد الإلكتروني أيضاً لوضع الإدخال السريع النظيف
            const passInp = document.getElementById("loginPass");
            if (passInp && !document.getElementById("v75LoginEmail")) {
                const lastEmail = localStorage.getItem(V75_LAST_EMAIL_KEY) || "";
                passInp.parentElement.insertAdjacentHTML("beforebegin", `
                    <div class="text-right mb-3">
                        <label class="block text-xs font-extrabold mb-1">📧 البريد الإلكتروني للحساب:</label>
                        <input type="email" id="v75LoginEmail" value="${window.escapeHtmlV75(lastEmail)}" placeholder="name@example.com" dir="ltr" class="w-full lux-input num-mono text-center font-bold">
                    </div>
                `);
            }
            return;
        }

        const loginCard = document.querySelector("#loginScreen > .lux-card");
        if (!loginCard) return;
        if (document.getElementById("basmaSplitLoginV75")) return;

        const pCfg = appData.platformConfig || {};
        const lastEmail = (() => { try { return localStorage.getItem(V75_LAST_EMAIL_KEY) || ""; } catch (e) { return ""; } })();
        const waSupport = `https://wa.me/963997811005?text=${encodeURIComponent("مرحباً أستاذ علاء الدين، أحتاج مساعدة في الدخول إلى منصة بصمة HR.")}`;

        loginCard.classList.add("basma-split-login-card");
        loginCard.innerHTML = `
            <div id="basmaStableLoginBuilt">
                <span id="basmaCleanDeptLoginReady" class="hidden"></span>
                <div id="basmaSplitLoginV75" class="basma-split-grid" dir="rtl">
                    <div class="basma-split-form-pane text-right">
                        <div class="space-y-4">
                            <div class="flex items-center justify-between gap-2 pb-3 border-b" style="border-color: rgba(2,132,199,0.2);">
                                <div>
                                    <div class="text-[11.5px] font-extrabold text-sky-700">${getSmartArabicGreetingV62()}</div>
                                    <h1 id="v62_loginPlatformName" class="text-2xl font-black basma-gold-title mt-0.5">${pCfg.platformName || "منصة بصمة"}</h1>
                                    <div class="text-xs font-bold text-slate-600 mt-0.5">بوابة الدخول الآمنة (الإدارة ورؤساء الأقسام)</div>
                                </div>
                                <div class="basma-oval-emblem sm-emblem md:hidden">${BASMA_OVAL_FP_SVG}</div>
                            </div>

                            <div class="p-2.5 rounded-xl border bg-emerald-50/80 border-emerald-300 flex items-center justify-between gap-2 text-[11px] font-extrabold text-emerald-900">
                                <span>🛡️ مصادقة سيرفر مشفّرة (Supabase Auth + RLS)</span>
                                <span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px]">v75 آمن</span>
                            </div>

                            <div class="space-y-1.5">
                                <label class="block text-xs font-extrabold text-slate-700">📧 البريد الإلكتروني للحساب:</label>
                                <input type="email" id="v75LoginEmail" value="${window.escapeHtmlV75(lastEmail)}"
                                    placeholder="name@example.com" autocomplete="username" dir="ltr"
                                    class="w-full lux-input !h-11 num-mono font-bold text-center text-sm"
                                    onkeydown="if(event.key==='Enter') document.getElementById('loginPass')?.focus()">
                            </div>

                            <div class="space-y-1.5">
                                <label id="loginPassLabel" class="block text-xs font-extrabold text-slate-700">🔒 كلمة المرور السرية:</label>
                                <div class="relative">
                                    <input type="password" id="loginPass"
                                        placeholder="أدخل كلمة المرور..." autocomplete="current-password"
                                        class="w-full lux-input !h-11 !pl-11 num-mono font-black text-center text-base tracking-widest"
                                        onkeydown="if(event.key==='Enter') handleV75LoginClick()">
                                    <button type="button" id="v62ToggleEye" onclick="toggleV62PassVisibility()" class="basma-pass-eye-btn" title="إظهار / إخفاء كلمة المرور">👁️</button>
                                </div>
                                <p id="loginError" class="text-rose-600 text-xs font-extrabold mt-1 hidden text-center"></p>
                            </div>

                            <div class="flex items-center justify-between gap-2 text-xs">
                                <label class="inline-flex items-center gap-2 cursor-pointer select-none font-bold text-slate-700">
                                    <input type="checkbox" id="v75RememberChk" checked class="w-4 h-4 accent-sky-600 rounded">
                                    <span>إبقاء الجلسة مفعّلة (بدون حفظ كلمة المرور)</span>
                                </label>
                                <span class="text-[10.5px] font-extrabold text-sky-700">تحديد الصلاحية تلقائي من السيرفر</span>
                            </div>

                            <button type="button" id="v75SubmitLoginBtn" onclick="handleV75LoginClick()" class="w-full py-3.5 btn-lux btn-azure-primary text-sm font-black">
                                <span id="v75LoginBtnText">🔐 تسجيل الدخول الآمن إلى المنظومة</span>
                            </button>
                        </div>

                        <div class="basma-login-footer-bar">
                            <span class="inline-flex items-center gap-1.5 text-emerald-700">
                                <span class="basma-live-dot"></span>
                                <span>اتصال مشفّر + صور محمية</span>
                            </span>
                            <div class="flex items-center gap-2">
                                <button type="button" onclick="installPWAApp()" class="text-sky-700 hover:underline font-extrabold bg-transparent border-0 cursor-pointer text-[11px]">📲 تثبيت التطبيق</button>
                                <span class="opacity-40">|</span>
                                <button type="button" onclick="openBasmaContactAboutModal()" class="text-amber-700 hover:underline font-extrabold bg-transparent border-0 cursor-pointer text-[11px]">👤 عن المطور واتصل بنا</button>
                                <span class="opacity-40">|</span>
                                <a href="${waSupport}" target="_blank" rel="noopener noreferrer" class="text-emerald-700 hover:underline font-extrabold text-[11px] no-underline">💬 الدعم الفني</a>
                            </div>
                        </div>
                    </div>

                    <div class="basma-split-showcase-pane text-right">
                        <div class="flex items-center justify-between gap-2">
                            <span class="px-3 py-1 rounded-full text-[10.5px] font-black" style="background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.55);color:#fde68a;">BASMA ERP • SECURE CLOUD</span>
                            <span id="v62_loginOwnerPhone" class="text-[11px] font-bold num-mono opacity-85" dir="ltr">${pCfg.ownerPhone || OWNER_PHONE}</span>
                        </div>

                        <div class="my-auto py-4 space-y-4">
                            <div class="flex items-center gap-3.5">
                                <div class="basma-oval-emblem" style="width:52px;height:68px;">${BASMA_OVAL_FP_SVG}</div>
                                <div>
                                    <div class="text-xl font-black" style="color:#ffffff;">حماية مؤسسية متكاملة</div>
                                    <div class="text-xs font-bold mt-0.5" style="color:#bae6fd;">عزل بيانات حقيقي على مستوى السيرفر وتخزين مشفّر للوثائق</div>
                                </div>
                            </div>

                            <div class="space-y-2.5">
                                <div class="basma-showcase-feat">
                                    <span class="basma-showcase-icon">🔐</span>
                                    <div>
                                        <div class="text-xs font-black" style="color:#ffffff;">مصادقة سيرفر حقيقية (Supabase Auth)</div>
                                        <div class="text-[11px] opacity-85">لا تُرسل أي بيانات موظفين أو رواتب إلى المتصفح قبل التحقق الفعلي من الحساب.</div>
                                    </div>
                                </div>
                                <div class="basma-showcase-feat">
                                    <span class="basma-showcase-icon">🛡️</span>
                                    <div>
                                        <div class="text-xs font-black" style="color:#ffffff;">عزل تام للمنشآت والأقسام (Row Level Security)</div>
                                        <div class="text-[11px] opacity-85">كل رئيس قسم وكل منشأة لا يستلم من السيرفر إلا بياناته المصرح بها فقط.</div>
                                    </div>
                                </div>
                                <div class="basma-showcase-feat">
                                    <span class="basma-showcase-icon">🪪</span>
                                    <div>
                                        <div class="text-xs font-black" style="color:#ffffff;">صور الهويات محمية بروابط موقّعة مؤقتة</div>
                                        <div class="text-[11px] opacity-85">مجلد التخزين مغلق تماماً عن العموم وتُفتح الوثائق للمصرح لهم فقط.</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="pt-3 border-t flex items-center justify-between text-[11px]" style="border-color:rgba(125,211,252,0.2);">
                            <span style="color:#bae6fd;">إدارة وملكية: <b id="v62_loginOwnerName" style="color:#fde68a;">${pCfg.ownerName || OWNER_NAME}</b></span>
                            <span style="color:#6ee7b7;">Zero-Trust HR Security 🛡️</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    };

    window.handleV75LoginClick = async function() {
        const emailInp = document.getElementById("v75LoginEmail");
        const passInp = document.getElementById("loginPass");
        const errEl = document.getElementById("loginError");
        const btn = document.getElementById("v75SubmitLoginBtn");
        const txt = document.getElementById("v75LoginBtnText");
        const remChk = document.getElementById("v75RememberChk");

        const email = (emailInp?.value || "").trim();
        const pass = passInp?.value || "";
        const remember = remChk ? remChk.checked : true;

        if (!email || !pass) {
            if (errEl) { errEl.innerText = "⚠️ يرجى إدخال البريد الإلكتروني وكلمة المرور!"; errEl.classList.remove("hidden"); }
            return;
        }

        if (errEl) errEl.classList.add("hidden");
        if (btn) btn.disabled = true;
        if (txt) txt.innerText = "⏳ جاري التحقق من الحساب وجلب البيانات المؤمّنة...";

        try {
            const authRes = await window.signInWithSupabaseAuthV75(email, pass, remember);
            if (!authRes.ok) {
                if (errEl) { errEl.innerText = authRes.error; errEl.classList.remove("hidden"); }
                if (passInp) { passInp.value = ""; passInp.focus(); }
                return;
            }

            const pullRes = await window.pullFromCloud(false, true);
            if (pullRes && pullRes.unauthorized) {
                saveAuthSessionV75(null);
                if (errEl) { errEl.innerText = "⛔ " + pullRes.message; errEl.classList.remove("hidden"); }
                return;
            }

            const roleLabel = basmaServerRoleV75?.role === "dept_head"
                ? `مرحباً بك، رئيس قسم (${basmaServerRoleV75.dept_name || sessionDept})`
                : `🔐 أهلاً بك، ${basmaServerRoleV75?.display_name || OWNER_NAME} (دخول مؤمّن)`;

            if (typeof completeUnifiedLogin === "function") {
                completeUnifiedLogin(roleLabel);
            } else {
                isLoggedIn = true;
                document.getElementById("loginScreen")?.classList.add("hidden");
                renderAllViews();
                switchTab(sessionRole === "dept_head" ? "form" : "dashboard");
                showToast(roleLabel);
            }
            resetIdleTimerV75();
            hydratePrivateImagesInDOMV75();
        } finally {
            if (btn) btn.disabled = false;
            if (txt) txt.innerText = "🔐 تسجيل الدخول الآمن إلى المنظومة";
        }
    };

    window.attemptLogin = window.handleV75LoginClick;
    window.handleV62LoginClick = window.handleV75LoginClick;

    // ==================== (7) تسجيل الخروج الآمن ومسح الذاكرة + قفل الخمول التلقائي ====================
    window.lockSystem = async function(reasonMsg = "") {
        const token = basmaAuthSessionV75?.access_token;
        isLoggedIn = false;
        basmaServerRoleV75 = null;
        basmaSignedUrlCacheV75.clear();
        saveAuthSessionV75(null);

        // إبطال الجلسة على سيرفر Supabase
        if (token && !IS_VIP_HR_DEMO) {
            fetch(`${SUPABASE_URL}/auth/v1/logout`, {
                method: "POST",
                headers: { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + token }
            }).catch(() => {});
        }

        // تفريغ بيانات الموظفين وكلمات مرور الأقسام من ذاكرة المتصفح فوراً بعد القفل
        Object.values(appData.companies || {}).forEach(c => {
            c.employees = [];
            c.hrAlerts = [];
            c.auditLogs = [];
            c.monthlyArchives = [];
            c.deptPasswords = {};
        });
        basmaPendingPush = false;
        if (typeof window.clearBasmaAutoRetryV93 === "function") window.clearBasmaAutoRetryV93();
        try {
            Object.keys(localStorage).forEach(k => {
                if (k.startsWith("basma_v90_dept_pass_cache_")) localStorage.removeItem(k);
            });
        } catch (e) {}
        window.basmaCloudLoadedOnce = false;

        const ls = document.getElementById("loginScreen");
        if (ls) ls.classList.remove("hidden");
        const pInp = document.getElementById("loginPass");
        if (pInp) { pInp.value = ""; pInp.focus(); }
        if (reasonMsg) showToast(reasonMsg);
    };

    let idleLockTimerV75 = null;
    let idleWarnTimerV75 = null;

    function getIdleLockMinutesV75() {
        try {
            const v = localStorage.getItem(V75_IDLE_MINS_KEY);
            if (v !== null) return Math.max(0, parseInt(v, 10) || 0);
        } catch (e) {}
        return 15; // افتراضياً: قفل تلقائي بعد 15 دقيقة خمول
    }

    window.setIdleLockMinutesV75 = function(mins) {
        const m = Math.max(0, parseInt(mins, 10) || 0);
        try { localStorage.setItem(V75_IDLE_MINS_KEY, String(m)); } catch (e) {}
        resetIdleTimerV75();
        showToast(m > 0 ? `⏱️ تم ضبط قفل الخمول التلقائي على (${m}) دقيقة` : "⏱️ تم إيقاف قفل الخمول التلقائي");
    };

    function resetIdleTimerV75() {
        clearTimeout(idleLockTimerV75);
        clearTimeout(idleWarnTimerV75);
        if (IS_VIP_HR_DEMO || !isLoggedIn) return;
        const mins = getIdleLockMinutesV75();
        if (mins <= 0) return;
        const ms = mins * 60 * 1000;
        if (ms > 35000) {
            idleWarnTimerV75 = setTimeout(() => {
                if (isLoggedIn) showToast("⏳ تنبيه أمني: سيتم قفل المنصة تلقائياً خلال 30 ثانية بسبب الخمول");
            }, ms - 30000);
        }
        idleLockTimerV75 = setTimeout(() => {
            if (isLoggedIn) window.lockSystem("🔒 تم قفل المنصة تلقائياً لحماية البيانات بعد فترة خمول");
        }, ms);
    }

    let _v104LastIdleReset = 0;
    ["mousemove", "keydown", "click", "touchstart"].forEach(ev => {
        window.addEventListener(ev, () => {
            if (!isLoggedIn) return;
            const now = Date.now();
            if (now - _v104LastIdleReset < 3000) return;
            _v104LastIdleReset = now;
            resetIdleTimerV75();
        }, { passive: true });
    });

    // ==================== (8) ربط تغيير كلمة المرور، التصفير، وحذف المنشأة بكلمة مرور Supabase Auth الحقيقية ====================
    window.saveNewPassword = async function() {
        const oldP = document.getElementById("cp_oldPass")?.value || "";
        const newP = document.getElementById("cp_newPass")?.value || "";
        const confP = document.getElementById("cp_confPass")?.value || "";
        const msg = document.getElementById("cp_msg");
        if (msg) msg.classList.remove("hidden");

        if (!oldP || !newP) {
            if (msg) { msg.innerText = "⚠️ يرجى تعبئة كلمة المرور الحالية والجديدة."; msg.className = "text-xs font-bold text-amber-600 text-center"; }
            return;
        }
        if (newP.length < 8) {
            if (msg) { msg.innerText = "⚠️ يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل."; msg.className = "text-xs font-bold text-amber-600 text-center"; }
            return;
        }
        if (newP !== confP) {
            if (msg) { msg.innerText = "❌ كلمة المرور الجديدة وتأكيدها غير متطابقتين!"; msg.className = "text-xs font-bold text-rose-600 text-center"; }
            return;
        }

        if (msg) { msg.innerText = "⏳ جاري التحقق وتحديث كلمة المرور على السيرفر..."; msg.className = "text-xs font-bold text-sky-600 text-center"; }
        const validOld = await window.verifyCurrentAuthPasswordV75(oldP);
        if (!validOld) {
            if (msg) { msg.innerText = "❌ كلمة المرور الحالية غير صحيحة!"; msg.className = "text-xs font-bold text-rose-600 text-center"; }
            return;
        }

        const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
            method: "PUT",
            headers: getSupabaseHeaders(),
            body: JSON.stringify({ password: newP })
        });
        if (!res.ok) {
            const errJ = await res.json().catch(() => ({}));
            if (msg) { msg.innerText = "❌ تعذر تحديث كلمة المرور: " + (errJ.msg || errJ.message || res.status); msg.className = "text-xs font-bold text-rose-600 text-center"; }
            return;
        }
        if (typeof recordAuditLog === "function") {
            recordAuditLog("الأمان والصلاحيات", "تغيير كلمة مرور حساب Supabase Auth", basmaAuthSessionV75?.user?.email || OWNER_NAME, "AUTH", "تم التحديث بنجاح");
        }
        closeChangePasswordModal();
        showToast("🔐 تم تحديث كلمة مرور حسابك على سيرفر Supabase بنجاح!");
    };

    window.executeFactoryReset = async function() {
        if (sessionRole === "dept_head" || urlLockedDept) return;
        const enteredPass = document.getElementById("resetPassInput")?.value || "";
        const okPass = await window.verifyCurrentAuthPasswordV75(enteredPass);
        if (!okPass) {
            document.getElementById("resetErrorMsg")?.classList.remove("hidden");
            return;
        }
        const compName = curComp()?.name || "المنشأة الحالية";
        const empCnt = (curComp()?.employees || []).length;
        if (!confirm(`⚠️ تأكيد نهائي قبل التصفير!\n\nهل أنت متأكد من حذف (${empCnt}) موظف من منشأة (${compName})؟`)) return;
        curComp().employees = [];
        closeFactoryResetModal();
        clearEmployeeForm();
        await persistData();
        showToast("تم تصفير ومزامنة سجلات المنشأة الحالية");
    };

    window.deleteCompanyEntityV73 = async function(compId) {
        const compIds = Object.keys(appData.companies || {});
        if (compIds.length <= 1) { alert("⛔ لا يمكن حذف المنشأة الوحيدة المتبقية!"); return; }
        const target = appData.companies[compId];
        if (!target) return;
        const empCnt = (target.employees || []).length;
        if (!confirm(`⚠️ حذف منشأة نهائياً!\n\nهل أنت متأكد من حذف منشأة «${target.name}» (${empCnt} موظف)؟`)) return;

        const entered = prompt(`🔐 لتأكيد حذف منشأة «${target.name}» نهائياً، أدخل كلمة مرور حسابك (Supabase Auth):`);
        if (entered === null) return;
        const okPass = await window.verifyCurrentAuthPasswordV75(entered);
        if (!okPass) { alert("❌ كلمة المرور غير صحيحة! تم إلغاء الحذف."); return; }

        const deletedName = target.name;
        delete appData.companies[compId];
        if (appData.activeCompanyId === compId) {
            appData.activeCompanyId = Object.keys(appData.companies)[0];
            activeMasterFilter = "الكل";
            currentSearchedEmpId = (curComp()?.employees || [])[0]?.id || null;
            if (typeof clearEmployeeForm === "function") clearEmployeeForm();
        }
        if (typeof recordAuditLog === "function") {
            recordAuditLog("إدارة المنشآت", "حذف منشأة نهائياً", deletedName, compId, `كان بها (${empCnt}) موظف`);
        }
        await persistData();
        if (typeof window.openBasmaMasterControl === "function") window.openBasmaMasterControl(true);
        showToast(`🗑️ تم حذف منشأة (${deletedName}) بنجاح`);
    };

    // ==================== (9) مركز الأمان وإدارة حسابات الدخول (Supabase Auth + basma_user_roles) داخل الإعدادات ====================
    window.loadServerUsersPanelV75 = async function() {
        const host = document.getElementById("v75ServerUsersList");
        if (!host) return;
        if (!basmaServerRpcActiveV75) {
            host.innerHTML = `<div class="p-3 rounded-xl bg-amber-500/15 border border-amber-500 text-xs font-bold">⚠️ لتفعيل إدارة الحسابات والعزل بالسيرفر، شغّل ملف <code>basma_security_setup_v75.sql</code> مرة واحدة في Supabase SQL Editor.</div>`;
            return;
        }
        host.innerHTML = `<div class="text-xs opacity-70 py-2">جاري جلب الحسابات المرتبطة من السيرفر...</div>`;
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_list_users`, {
                method: "POST",
                headers: getSupabaseHeaders(),
                body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID })
            });
            if (!res.ok) {
                host.innerHTML = `<div class="text-xs text-rose-600 font-bold">هذه القائمة متاحة لحساب المدير المالك فقط.</div>`;
                return;
            }
            const users = await res.json();
            if (!Array.isArray(users) || !users.length) {
                host.innerHTML = `<div class="text-xs opacity-70">لا توجد حسابات مرتبطة بعد.</div>`;
                return;
            }
            host.innerHTML = users.map(u => {
                const isSelf = u.user_id === basmaAuthSessionV75?.user?.id;
                const compName = u.company_id ? (appData.companies?.[u.company_id]?.name || u.company_id) : "كل المنشآت (مالك)";
                const roleBadge = u.role === "hr"
                    ? `<span class="v75-role-chip v75-role-hr">🛡️ مدير HR</span>`
                    : `<span class="v75-role-chip v75-role-dh">👥 رئيس قسم: ${window.escapeHtmlV75(u.dept_name || '')}</span>`;
                return `
                    <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--card-bg);border-color:var(--border-col);">
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <b class="num-mono" dir="ltr">${window.escapeHtmlV75(u.email)}</b>
                                ${roleBadge}
                                ${isSelf ? `<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 text-[10px] font-black">حسابك الحالي</span>` : ''}
                            </div>
                            <div class="text-[11px] opacity-75 mt-0.5">${window.escapeHtmlV75(u.display_name || '')} • النطاق: <b>${window.escapeHtmlV75(compName)}</b></div>
                        </div>
                        ${!isSelf ? `<button type="button" onclick="revokeServerUserRoleV75('${escAttrJs(u.user_id)}', '${window.escapeHtmlV75(u.email)}')" class="btn-lux btn-crimson-lux !py-0.5 !px-3 !text-[10.5px]"><span>سحب الصلاحية</span></button>` : ''}
                    </div>
                `;
            }).join("");
        } catch (e) {
            host.innerHTML = `<div class="text-xs text-rose-600 font-bold">تعذر جلب قائمة الحسابات.</div>`;
        }
    };

    window.assignServerUserRoleV75 = async function() {
        const email = (document.getElementById("v75_u_email")?.value || "").trim().toLowerCase();
        const role = document.getElementById("v75_u_role")?.value || "dept_head";
        const compId = document.getElementById("v75_u_comp")?.value || "";
        const deptName = document.getElementById("v75_u_dept")?.value || "";
        const dispName = (document.getElementById("v75_u_name")?.value || "").trim();

        if (!email) { alert("⚠️ يرجى كتابة البريد الإلكتروني للحساب أولاً!"); return; }
        if (role === "dept_head" && (!compId || !deptName)) {
            alert("⚠️ لحساب رئيس القسم يجب اختيار المنشأة والقسم!");
            return;
        }

        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_assign_user_role`, {
            method: "POST",
            headers: getSupabaseHeaders(),
            body: JSON.stringify({
                p_email: email,
                p_role: role,
                p_state_id: SUPABASE_STATE_ID,
                p_company_id: compId || null,
                p_dept_name: role === "dept_head" ? deptName : null,
                p_display_name: dispName || null
            })
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            alert("❌ " + (json.message || "تعذر ربط الحساب — تأكد من إنشائه أولاً في Supabase Authentication -> Users"));
            return;
        }
        document.getElementById("v75_u_email").value = "";
        document.getElementById("v75_u_name").value = "";
        showToast(`✅ تم ربط الحساب (${email}) بالصلاحية بنجاح`);
        window.loadServerUsersPanelV75();
    };

    window.revokeServerUserRoleV75 = async function(uid, email) {
        if (!confirm(`هل تريد سحب صلاحية الدخول للحساب (${email}) فوراً؟`)) return;
        const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_revoke_user_role`, {
            method: "POST",
            headers: getSupabaseHeaders(),
            body: JSON.stringify({ p_user_id: uid, p_state_id: SUPABASE_STATE_ID })
        });
        if (res.ok) {
            showToast(`🗑️ تم سحب صلاحية الحساب (${email})`);
            window.loadServerUsersPanelV75();
        }
    };

    window.refreshV75RoleDeptPicker = function() {
        const compId = document.getElementById("v75_u_comp")?.value || "";
        const deptSel = document.getElementById("v75_u_dept");
        if (!deptSel) return;
        const depts = compId && appData.companies?.[compId] ? Object.keys(appData.companies[compId].departments || {}) : [];
        deptSel.innerHTML = `<option value="">— اختر القسم —</option>` + depts.map(d => `<option value="${d}">${d}</option>`).join("");
    };

    const _v75OrigOpenMasterControl = window.openBasmaMasterControl;
    if (typeof _v75OrigOpenMasterControl === "function") {
        window.openBasmaMasterControl = function() {
            // بما أن الدخول مؤمّن بـ Supabase Auth، نفتح الإعدادات مباشرة للمدير بدون مطالبة بكلمة سر 2026 القديمة
            isMasterOwnerSession = (sessionRole === "hr" && (!basmaServerRoleV75 || !basmaServerRoleV75.company_id));
            const res = _v75OrigOpenMasterControl.call(this, true);
            const modal = document.getElementById("basmaMasterControlModal");
            if (modal && !document.getElementById("v75SecurityControlCard")) {
                const card = modal.querySelector(".lux-card");
                const hdr = card?.querySelector(".border-b");
                const idleVal = getIdleLockMinutesV75();
                const comps = Object.values(appData.companies || {});
                const curEmail = basmaAuthSessionV75?.user?.email || "—";

                const secHtml = `
                    <div id="v75SecurityControlCard" class="v75-sec-card space-y-3 text-xs">
                        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:rgba(16,185,129,0.35);">
                            <div>
                                <h4 class="text-sm font-black text-emerald-800">🛡️ مركز الأمان وحسابات الدخول (Supabase Auth + RLS + Private Storage)</h4>
                                <p class="text-[11px] font-bold opacity-80">الحساب الحالي: <b class="num-mono" dir="ltr">${window.escapeHtmlV75(curEmail)}</b> • حالة العزل بالسيرفر: <b>${basmaServerRpcActiveV75 ? '✅ مفعّل بالكامل' : '⚠️ بانتظار تشغيل SQL'}</b></p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <label class="inline-flex items-center gap-1.5 font-extrabold">
                                    <span>⏱️ قفل الخمول:</span>
                                    <select onchange="setIdleLockMinutesV75(this.value)" class="lux-input !h-8 !py-0.5 !px-2 !text-xs">
                                        <option value="5" ${idleVal === 5 ? 'selected' : ''}>5 دقائق</option>
                                        <option value="15" ${idleVal === 15 ? 'selected' : ''}>15 دقيقة</option>
                                        <option value="30" ${idleVal === 30 ? 'selected' : ''}>30 دقيقة</option>
                                        <option value="60" ${idleVal === 60 ? 'selected' : ''}>60 دقيقة</option>
                                        <option value="0" ${idleVal === 0 ? 'selected' : ''}>معطّل</option>
                                    </select>
                                </label>
                                <button type="button" onclick="closeBasmaMasterControl(); openChangePasswordModal();" class="btn-lux btn-azure-primary !py-1 !px-3.5 !text-[11px]"><span>🔑 تغيير كلمة مرور حسابي</span></button>
                            </div>
                        </div>

                        <div class="p-3 rounded-xl border space-y-2.5" style="background:var(--card-bg);border-color:var(--border-col);">
                            <div class="font-black text-sky-700">➕ ربط حساب مستخدم جديد بدور وصلاحية (أنشئ الحساب أولاً في Supabase -> Authentication -> Users)</div>
                            <div class="grid grid-cols-1 md:grid-cols-12 gap-2">
                                <input type="email" id="v75_u_email" placeholder="البريد الإلكتروني (مثال: hr@company.com)" dir="ltr" class="md:col-span-4 lux-input !h-9 num-mono text-xs">
                                <input type="text" id="v75_u_name" placeholder="الاسم الظاهر (اختياري)" class="md:col-span-2 lux-input !h-9 text-xs">
                                <select id="v75_u_role" onchange="document.getElementById('v75_u_dept').disabled=(this.value!=='dept_head')" class="md:col-span-2 lux-input !h-9 text-xs font-bold">
                                    <option value="dept_head">👥 رئيس قسم</option>
                                    <option value="hr">🛡️ مدير HR</option>
                                </select>
                                <select id="v75_u_comp" onchange="refreshV75RoleDeptPicker()" class="md:col-span-2 lux-input !h-9 text-xs font-bold">
                                    <option value="">كل المنشآت (للمالك)</option>
                                    ${comps.map(c => `<option value="${c.id}">${window.escapeHtmlV75(c.name)}</option>`).join("")}
                                </select>
                                <select id="v75_u_dept" class="md:col-span-2 lux-input !h-9 text-xs font-bold">
                                    <option value="">— اختر القسم —</option>
                                </select>
                            </div>
                            <div class="flex justify-end">
                                <button type="button" onclick="assignServerUserRoleV75()" class="btn-lux btn-emerald-wa !py-1.5 !px-4 !text-xs"><span>✅ اعتماد وربط الحساب بالسيرفر</span></button>
                            </div>
                        </div>

                        <div class="space-y-2">
                            <div class="font-black">📋 الحسابات المصرح لها بالدخول حالياً:</div>
                            <div id="v75ServerUsersList" class="space-y-1.5"></div>
                        </div>
                    </div>
                `;
                if (hdr) hdr.insertAdjacentHTML("afterend", secHtml);
                else if (card) card.insertAdjacentHTML("afterbegin", secHtml);

                // إخفاء حقل كلمة مرور المالك النصية القديمة من الإعدادات حتى لا يظن المستخدم أنها فعالة
                const oldPassInput = document.getElementById("mc_adminPass");
                if (oldPassInput) {
                    const box = oldPassInput.closest("div");
                    if (box) box.style.display = "none";
                }
                window.loadServerUsersPanelV75();
            }
            return res;
        };
    }

    // ربط تهيئة الصور المحمية (Private Storage) وشارة الأمان في الهيدر مع كل تحديث للواجهة
    const _v75OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v75OrigRenderAll.apply(this, arguments);
        if (isLoggedIn && !IS_VIP_HR_DEMO) {
            setTimeout(() => hydratePrivateImagesInDOMV75(), 60);
        }
        return res;
    };

    // ==================== (10) استعادة الجلسة التلقائية عند فتح الصفحة (بدون أي سحب قبل المصادقة) ====================
    (async function bootSupabaseAuthV75() {
        if (IS_VIP_HR_DEMO) return;
        const _bootParamsV106 = new URLSearchParams(window.location.search);
        if (_bootParamsV106.get("dept") || _bootParamsV106.get("apply") === "1" || _bootParamsV106.get("ess") === "1") {
            // v106: عزل تام لروابط الأقسام والتوظيف وبوابة الموظف عن جلسة مدير الـ HR
            return;
        }
        const stored = loadStoredAuthSessionV75();
        if (!stored || !stored.access_token) {
            upgradeLoginScreenV62();
            return;
        }
        basmaAuthSessionV75 = stored;
        const valid = await ensureValidAuthTokenV75();
        if (!valid) {
            saveAuthSessionV75(null);
            upgradeLoginScreenV62();
            return;
        }
        const pullRes = await window.pullFromCloud(false, true);
        if (pullRes === true) {
            const roleLabel = basmaServerRoleV75?.role === "dept_head"
                ? `مرحباً بعودتك، رئيس قسم (${basmaServerRoleV75.dept_name || sessionDept})`
                : `🔐 تم استعادة جلستك المؤمّنة (${basmaAuthSessionV75?.user?.email || OWNER_NAME})`;
            if (typeof completeUnifiedLogin === "function") completeUnifiedLogin(roleLabel);
            resetIdleTimerV75();
            hydratePrivateImagesInDOMV75();
        } else {
            saveAuthSessionV75(null);
            upgradeLoginScreenV62();
        }
    })();
