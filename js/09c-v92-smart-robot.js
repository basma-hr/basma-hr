// ==================== حزمة الترقية v92: الروبوت الذكي الشخصي (بصورة المالك) + المساعد الذكي التفاعلي داخل منصة بصمة ====================
(function initBasmaV92SmartRobot() {
    const V92_ROBOT_AVATAR = "data:image/jpeg;base64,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";

    function esc92(s) {
        if (typeof window.escapeHtmlV75 === "function") return window.escapeHtmlV75(s);
        return String(s ?? "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
    }

    function upgradeMascotToPersonalRobotV92() {
        let bot = document.getElementById("basma3dAiMascot");
        if (!bot) {
            document.body.insertAdjacentHTML("beforeend", `<div id="basma3dAiMascot"></div>`);
            bot = document.getElementById("basma3dAiMascot");
        }
        if (!bot || bot.hasAttribute("data-v92-upgraded")) return;
        bot.setAttribute("data-v92-upgraded", "1");
        bot.classList.add("v92-avatar-robot");
        bot.title = "مساعد بصمة الذكي — اضغط للتحدث أو البحث السريع";
        bot.onclick = () => window.toggleV92AiAssistantPanel();
        bot.innerHTML = `
            <div class="ai-mascot-bubble" id="aiMascotBubbleText">أهلاً! أنا مساعد بصمة الذكي 🤖✨</div>
            <div class="ai-bot-body-wrap">
                <div class="v92-robot-ring-pulse"></div>
                <div class="v92-robot-frame">
                    <img src="${V92_ROBOT_AVATAR}" alt="مساعد بصمة الذكي">
                </div>
                <span class="v92-robot-ai-badge">AI</span>
            </div>
            <div class="ai-shadow-floor"></div>
        `;
    }

    function ensureV92AiPanelDOM() {
        if (document.getElementById("v92AiAssistantPanel")) return;
        const pCfg = appData.platformConfig || {};
        document.body.insertAdjacentHTML("beforeend", `
            <div id="v92AiAssistantPanel" class="no-print text-right" dir="rtl">
                <div class="v92-ai-hdr">
                    <div class="flex items-center gap-2.5">
                        <img src="${V92_ROBOT_AVATAR}" class="v92-ai-hdr-avatar" alt="AI">
                        <div>
                            <div class="text-sm font-black">مساعد ${esc92(pCfg.platformName || 'منصة بصمة')} الذكي</div>
                            <div class="text-[10.5px] opacity-85" style="color:#bae6fd;">متصل ببيانات منشأتك لحظياً • اسألني عن أي شيء</div>
                        </div>
                    </div>
                    <button type="button" onclick="toggleV92AiAssistantPanel(false)" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-xs">✕</button>
                </div>

                <div id="v92AiMessages" class="v92-ai-messages">
                    <div class="v92-msg-bot">
                        أهلاً بك أستاذ <b>${esc92(pCfg.ownerName || OWNER_NAME)}</b>! 🤖✨<br>
                        أنا مساعدك الذكي داخل المنصة. اكتب اسم أي موظف أو رقمه، أو اسألني عن <b>الرواتب، النواقص، القاصرين، التأمينات، أو التنبيهات</b> وسأجيبك فوراً.
                    </div>
                </div>

                <div class="v92-ai-chips">
                    <button type="button" onclick="askV92Ai('ملخص اليوم')" class="v92-ai-chip">📊 ملخص اليوم</button>
                    <button type="button" onclick="askV92Ai('الرواتب')" class="v92-ai-chip">💰 الرواتب</button>
                    <button type="button" onclick="askV92Ai('النواقص')" class="v92-ai-chip">🪪 نواقص الملفات</button>
                    <button type="button" onclick="askV92Ai('التنبيهات')" class="v92-ai-chip">🔔 التنبيهات</button>
                    <button type="button" onclick="toggleV92AiAssistantPanel(false); if(typeof openCommandPalette==='function') openCommandPalette();" class="v92-ai-chip">⌘ بحث سريع</button>
                </div>

                <div class="v92-ai-input-bar">
                    <input type="text" id="v92AiInput" placeholder="اكتب سؤالك أو اسم موظف..." class="flex-1 lux-input !h-9 !text-xs"
                        onkeydown="if(event.key==='Enter') sendV92AiFromInput()">
                    <button type="button" onclick="sendV92AiFromInput()" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs"><span>إرسال</span></button>
                </div>
            </div>
        `);
    }

    window.toggleV92AiAssistantPanel = function(forceState = null) {
        if (!isLoggedIn || sessionRole === "dept_head") return;
        ensureV92AiPanelDOM();
        const panel = document.getElementById("v92AiAssistantPanel");
        if (!panel) return;
        const willOpen = forceState === null ? !panel.classList.contains("open") : Boolean(forceState);
        panel.classList.toggle("open", willOpen);
        if (willOpen) {
            if (typeof playCartoonAiSound === "function") playCartoonAiSound();
            setTimeout(() => document.getElementById("v92AiInput")?.focus(), 60);
        }
    };

    window.trigger3dAiMascotAction = function() {
        window.toggleV92AiAssistantPanel();
    };

    function appendV92Msg(htmlContent, isUser = false) {
        const box = document.getElementById("v92AiMessages");
        if (!box) return;
        box.insertAdjacentHTML("beforeend", `<div class="${isUser ? 'v92-msg-user' : 'v92-msg-bot'}">${htmlContent}</div>`);
        box.scrollTop = box.scrollHeight;
    }

    window.sendV92AiFromInput = function() {
        const inp = document.getElementById("v92AiInput");
        const q = (inp?.value || "").trim();
        if (!q) return;
        inp.value = "";
        window.askV92Ai(q);
    };

    window.askV92Ai = function(rawQuery) {
        ensureV92AiPanelDOM();
        const q = String(rawQuery || "").trim();
        if (!q) return;
        appendV92Msg(esc92(q), true);

        const comp = curComp() || { name: "المنشأة", employees: [], hrAlerts: [], departments: {} };
        const emps = comp.employees || [];
        const active = emps.filter(e => getStatus(e.endDate) === "على رأس عمله");
        const stopped = emps.filter(e => getStatus(e.endDate) === "متوقف عن العمل");
        const unread = (comp.hrAlerts || []).filter(a => !a.read);
        const low = q.toLowerCase();

        // 1. ملخص اليوم / إحصائيات عامة
        if (low.includes("ملخص") || low.includes("احصاء") || low.includes("إحصاء") || low.includes("كم عدد") || low.includes("كادر")) {
            const netSum = active.reduce((s, e) => s + (typeof calculateEmployeePayroll === "function" ? calculateEmployeePayroll(e).netSalary : (Number(e.salary) || 0)), 0);
            const minors = active.filter(e => { const a = calcAge(e.dob); return a !== "" && a < 18; }).length;
            appendV92Msg(`
                📊 <b>ملخص منشأة (${esc92(comp.name)}):</b><br>
                • إجمالي الكادر: <b>${emps.length}</b> (نشط: <b class="text-emerald-700">${active.length}</b> | متوقف: <b class="text-rose-600">${stopped.length}</b>)<br>
                • كتلة الرواتب النشطة: <b class="num-mono">${netSum.toLocaleString()} ل.س</b><br>
                • تنبيهات الأقسام الجديدة: <b>${unread.length}</b> | القاصرون: <b>${minors}</b>
            `);
            return;
        }

        // 2. الرواتب
        if (low.includes("راتب") || low.includes("رواتب") || low.includes("سلف")) {
            const netSum = active.reduce((s, e) => s + (typeof calculateEmployeePayroll === "function" ? calculateEmployeePayroll(e).netSalary : (Number(e.salary) || 0)), 0);
            const dedSum = active.reduce((s, e) => s + (Number(e.deductions) || 0), 0);
            appendV92Msg(`
                💰 <b>الملخص المالي السريع:</b><br>
                • صافي الرواتب النشطة (${active.length} موظف): <b class="num-mono">${netSum.toLocaleString()} ل.س</b><br>
                • إجمالي السلف والخصومات الحالية: <b class="num-mono text-rose-600">${dedSum.toLocaleString()} ل.س</b><br>
                <button type="button" onclick="toggleV92AiAssistantPanel(false); switchTab('payroll');" class="mt-2 btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">فتح مسير الرواتب ⬅</button>
            `);
            return;
        }

        // 3. النواقص
        if (low.includes("ناقص") || low.includes("نواقص") || low.includes("وثائق") || low.includes("هوية")) {
            const miss = active.filter(e => !e.natId || !e.phone || !e.dob || (!e.idFrontImg && !e.civilRegImg));
            appendV92Msg(`
                🪪 <b>رادار نواقص الملفات:</b><br>
                يوجد <b>${miss.length}</b> موظف نشط لديه نقص في البيانات أو صورة الهوية.<br>
                ${miss.slice(0, 4).map(e => `• ${esc92(e.name)} (#${esc92(e.id)})`).join("<br>")}
                <div class="mt-2"><button type="button" onclick="toggleV92AiAssistantPanel(false); switchTab('radars');" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">فتح صفحة الرادارات ⬅</button></div>
            `);
            return;
        }

        // 4. التنبيهات
        if (low.includes("تنبيه") || low.includes("رادار") || low.includes("اشعار") || low.includes("إشعار")) {
            appendV92Msg(`
                🔔 لديك <b>${unread.length}</b> تنبيه غير مقروء من رؤساء الأقسام.<br>
                <button type="button" onclick="toggleV92AiAssistantPanel(false); switchTab('radars');" class="mt-2 btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]">عرض الرادارات والتنبيهات ⬅</button>
            `);
            return;
        }

        // 5. التأمينات
        if (low.includes("تأمين") || low.includes("تامين")) {
            const ins = active.filter(e => e.socialSecurityRegistered);
            appendV92Msg(`
                🛡️ المسجّلون بالتأمينات الاجتماعية: <b>${ins.length}</b> من أصل <b>${active.length}</b> موظف نشط.<br>
                <button type="button" onclick="toggleV92AiAssistantPanel(false); switchTab('radars');" class="mt-2 btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">عرض غير المؤمّنين ⬅</button>
            `);
            return;
        }

        // 6. البحث المباشر عن موظف بالاسم أو الرقم
        const matches = emps.filter(e => `${e.id} ${e.name} ${e.phone || ''} ${e.mainDept || ''}`.toLowerCase().includes(low)).slice(0, 4);
        if (matches.length) {
            const htmlList = matches.map(e => {
                const p = typeof calculateEmployeePayroll === "function" ? calculateEmployeePayroll(e) : { netSalary: Number(e.salary) || 0 };
                const safeId = esc92(e.id).replace(/'/g, "\'");
                return `
                    <div class="p-2 rounded-lg border mt-1.5" style="background:var(--card-bg);border-color:var(--border-col);">
                        <div><b>${esc92(e.name)}</b> <span class="num-mono opacity-75">(#${esc92(e.id)})</span></div>
                        <div class="text-[10.5px] opacity-80">${esc92(e.mainDept)} — صافي: <b class="num-mono">${p.netSalary.toLocaleString()}</b></div>
                        <div class="flex flex-wrap gap-1 mt-1.5">
                            <button type="button" onclick="toggleV92AiAssistantPanel(false); loadEmployeeToForm('${safeId}');" class="v92-ai-chip">✏️ ملف</button>
                            <button type="button" onclick="toggleV92AiAssistantPanel(false); openQuickFinanceModal('${safeId}');" class="v92-ai-chip">💰 سلفة</button>
                            <button type="button" onclick="toggleV92AiAssistantPanel(false); openEmployeeAttendanceModal('${safeId}');" class="v92-ai-chip">🕒 حركات</button>
                        </div>
                    </div>
                `;
            }).join("");
            appendV92Msg(`🔎 وجدت <b>${matches.length}</b> نتيجة مطابقة:${htmlList}`);
            return;
        }

        appendV92Msg(`لم أجد موظفاً بهذا الاسم. جرّب كتابة <b>اسم موظف أو رقمه</b>، أو اضغط أحد الأزرار السريعة بالأسفل (ملخص اليوم، الرواتب، النواقص، التنبيهات).`);
    };

    const _v92OrigRenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        const res = _v92OrigRenderAll.apply(this, arguments);
        upgradeMascotToPersonalRobotV92();
        return res;
    };

    setTimeout(upgradeMascotToPersonalRobotV92, 350);
})();
