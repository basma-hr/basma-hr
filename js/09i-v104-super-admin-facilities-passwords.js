// ==================== حزمة الترقية v104: مركز الإدارة والتحكم الخارق (8 تبويبات شاملة + خزنة كلمات مرور المنشآت + هيدر منسّق) ====================
(function initBasmaV104SuperAdminCenter() {
    try {
        window._v104FacVaultMap = window._v104FacVaultMap || {};
        window._v104FacVaultSqlMissing = false;
        let v104CurrentTab = "facilities";

        function esc104(s) {
            if (typeof window.escapeHtmlV75 === "function") return window.escapeHtmlV75(s);
            return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
        }

        function isOwnerV104() {
            if (typeof window.isPlatformOwnerV76 === "function") return window.isPlatformOwnerV76();
            return sessionRole === "hr" && (typeof isMasterOwnerSession === "undefined" || isMasterOwnerSession);
        }

        // ==================== 1) خزنة كلمات مرور المنشآت (Supabase RLS Vault + Auth Update) ====================
        window.fetchFacilityPasswordsFromVaultV104 = async function() {
            if (IS_VIP_HR_DEMO || !isOwnerV104() || typeof SUPABASE_URL === "undefined") {
                return { ok: false, sqlMissing: false };
            }
            try {
                if (typeof ensureValidAuthTokenV75 === "function") {
                    const authed = await ensureValidAuthTokenV75();
                    if (!authed) return { ok: false, sqlMissing: false };
                }
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_get_facility_passwords`, {
                    method: "POST",
                    headers: typeof getSupabaseHeaders === "function" ? getSupabaseHeaders() : { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({ p_state_id: (typeof SUPABASE_STATE_ID !== "undefined" ? SUPABASE_STATE_ID : "main") }),
                    cache: "no-store"
                });
                if (res.status === 404) {
                    window._v104FacVaultSqlMissing = true;
                    return { ok: false, sqlMissing: true };
                }
                if (!res.ok) return { ok: false, sqlMissing: false };
                const j = await res.json().catch(() => null);
                if (j && j.ok && j.passwords && typeof j.passwords === "object") {
                    window._v104FacVaultSqlMissing = false;
                    window._v104FacVaultMap = j.passwords;
                    Object.entries(j.passwords).forEach(([cid, rec]) => {
                        if (appData.companies?.[cid] && rec?.password) {
                            appData.companies[cid].facilityPass = rec.password;
                        }
                    });
                    return { ok: true, sqlMissing: false };
                }
            } catch (e) {}
            return { ok: false, sqlMissing: false };
        };

        window.verifyFacilityLoginSilentV105 = async function(email, password) {
            const cleanEmail = String(email || "").trim().toLowerCase();
            const cleanPass = String(password || "").trim();
            if (!cleanEmail || !cleanPass || typeof SUPABASE_URL === "undefined") {
                return { ok: false, error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" };
            }
            try {
                const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({ email: cleanEmail, password: cleanPass })
                });
                const j = await res.json().catch(() => ({}));
                if (res.ok && j.access_token) {
                    return { ok: true };
                }
                return { ok: false, error: j.error_description || j.msg || j.message || `HTTP ${res.status}` };
            } catch (e) {
                return { ok: false, error: "تعذر الاتصال بسيرفر المصادقة" };
            }
        };

        window.sendFacilityPasswordResetEmailV105 = async function(compId) {
            const emailInp = document.getElementById("v104_fac_email_" + compId);
            const email = (emailInp?.value || appData.companies?.[compId]?.ownerEmail || "").trim().toLowerCase();
            if (!email) { alert("⚠️ يرجى كتابة البريد الإلكتروني لصاحب المنشأة أولاً!"); return; }
            try {
                const res = await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({ email })
                });
                if (res.ok) {
                    showToast(`📧 تم إرسال رابط تعيين كلمة المرور إلى (${email}) بنجاح`);
                } else {
                    const j = await res.json().catch(() => ({}));
                    alert(`⚠️ تعذر إرسال رابط التعيين: ${j.msg || j.error_description || res.status}`);
                }
            } catch (e) {
                alert("⚠️ تعذر الاتصال بسيرفر البريد في Supabase");
            }
        };

        window.testFacilityLoginFromAdminV105 = async function(compId) {
            const emailInp = document.getElementById("v104_fac_email_" + compId);
            const passInp = document.getElementById("v104_fac_pass_" + compId);
            const email = (emailInp?.value || appData.companies?.[compId]?.ownerEmail || "").trim().toLowerCase();
            const pass = (passInp?.value || "").trim();
            if (!email || !pass) {
                alert("⚠️ يرجى التأكد من وجود البريد الإلكتروني وكلمة المرور أولاً.");
                return;
            }
            showToast("🧪 جاري اختبار الدخول الفعلي على سيرفر Supabase Auth...");
            const check = await window.verifyFacilityLoginSilentV105(email, pass);
            if (check.ok) {
                alert(`✅ اختبار الدخول نجح 100%!

📧 البريد: ${email}
🔑 كلمة المرور: ${pass}

المنشأة تفتح مباشرة بهذه البيانات الآن.`);
            } else {
                alert(`❌ فشل الدخول بهذه البيانات حالياً!

📧 البريد: ${email}
السبب من Supabase Auth: ${check.error}

💡 اضغط «💾 حفظ وتحديث» بعد تنفيذ ملف 07 SQL المحدّث في Supabase، وتأكد أن كلمة المرور 6 خانات على الأقل.`);
            }
        };

        window.saveFacilityPasswordToVaultV104 = async function(compId, ownerEmail, rawPass, updateAuth = true) {
            const cleanPass = String(rawPass || "").trim();
            const cleanEmail = String(ownerEmail || appData.companies?.[compId]?.ownerEmail || "").trim().toLowerCase();
            if (!compId || !cleanPass) return { ok: false, note: "يرجى إدخال كلمة المرور أولاً" };
            if (cleanPass.length < 6) {
                return { ok: false, note: "كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل (متطلب Supabase Auth)" };
            }
            if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
                return { ok: false, note: "يجب إدخال بريد إلكتروني صحيح لصاحب المنشأة أولاً" };
            }

            if (appData.companies?.[compId]) {
                appData.companies[compId].facilityPass = cleanPass;
                appData.companies[compId].ownerEmail = cleanEmail;
            }
            window._v104FacVaultMap[compId] = { email: cleanEmail, password: cleanPass, updated_at: Date.now() };

            if (IS_VIP_HR_DEMO || typeof SUPABASE_URL === "undefined") {
                return { ok: true, authUpdated: true, loginVerified: true, note: "تم الحفظ في وضع التجربة" };
            }

            const sid = (typeof SUPABASE_STATE_ID !== "undefined" ? SUPABASE_STATE_ID : "main");

            async function invokeVaultRpc() {
                if (typeof ensureValidAuthTokenV75 === "function") await ensureValidAuthTokenV75();
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_save_facility_password`, {
                    method: "POST",
                    headers: typeof getSupabaseHeaders === "function" ? getSupabaseHeaders() : { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                    body: JSON.stringify({
                        p_state_id: sid,
                        p_company_id: compId,
                        p_owner_email: cleanEmail,
                        p_password: cleanPass,
                        p_update_auth: Boolean(updateAuth)
                    }),
                    cache: "no-store"
                });
                if (res.status === 404) return { sqlMissing: true };
                const j = await res.json().catch(() => null);
                return { ok: res.ok && Boolean(j?.ok), status: res.status, json: j };
            }

            try {
                // 1) إذا كان البريد هو نفس حساب المالك المسجّل حالياً، نحدّثه رسمياً عبر Supabase Auth API أيضاً
                const curLoggedEmail = String(typeof basmaAuthSessionV75 !== "undefined" ? (basmaAuthSessionV75?.user?.email || "") : "").trim().toLowerCase();
                let selfApiUpdated = false;
                if (curLoggedEmail && curLoggedEmail === cleanEmail && basmaAuthSessionV75?.access_token) {
                    try {
                        const selfRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
                            method: "PUT",
                            headers: {
                                "apikey": SUPABASE_KEY,
                                "Authorization": "Bearer " + basmaAuthSessionV75.access_token,
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({ password: cleanPass })
                        });
                        if (selfRes.ok) selfApiUpdated = true;
                    } catch (e) {}
                }

                // 2) استدعاء دالة الخزنة والتحديث المباشر في auth.users
                let r = await invokeVaultRpc();
                if (r.sqlMissing) {
                    window._v104FacVaultSqlMissing = true;
                    return { ok: false, sqlMissing: true, note: "يرجى تنفيذ ملف 07_basma_v104_facility_passwords_vault_rpc.sql في Supabase أولاً" };
                }
                if (!r.ok) {
                    return { ok: false, note: r.json?.error || r.json?.message || `تعذر الحفظ (${r.status})` };
                }

                window._v104FacVaultSqlMissing = false;
                let j = r.json || {};

                // 3) إذا لم يكن الحساب مسجّلاً في auth.users بعد -> ننشئه تلقائياً عبر signup ثم نفعّله ونربطه بالدور فوراً
                if (j.user_not_found && updateAuth) {
                    try {
                        await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
                            method: "POST",
                            headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
                            body: JSON.stringify({
                                email: cleanEmail,
                                password: cleanPass,
                                data: { display_name: appData.companies?.[compId]?.ownerName || appData.companies?.[compId]?.name || cleanEmail }
                            })
                        });
                        // إعادة الاستدعاء لتأكيد email_confirmed_at وربط basma_user_roles
                        const r2 = await invokeVaultRpc();
                        if (r2.ok && r2.json) j = r2.json;
                    } catch (e) {}
                }

                // 4) اختبار دخول صامت ومباشر على Supabase Auth للتأكد 100% أن كلمة المرور الجديدة تفتح فعلياً!
                const verify = await window.verifyFacilityLoginSilentV105(cleanEmail, cleanPass);
                if (verify.ok) {
                    window._v104FacVaultMap[compId] = { email: cleanEmail, password: cleanPass, updated_at: Date.now(), auth_exists: true, email_confirmed: true };
                    return {
                        ok: true,
                        authUpdated: true,
                        loginVerified: true,
                        note: "تم تحديث كلمة المرور وتأكيد الدخول بها فعلياً 100%!"
                    };
                }

                return {
                    ok: true,
                    authUpdated: Boolean(j.auth_updated || selfApiUpdated),
                    loginVerified: false,
                    authError: j.auth_error || verify.error || "",
                    userNotFound: Boolean(j.user_not_found),
                    note: j.auth_error
                        ? `حُفظت بالخزنة لكن تعذر تحديث Auth (${j.auth_error})`
                        : `حُفظت بالخزنة لكن اختبار الدخول أعاد: ${verify.error}`
                };
            } catch (e) {
                return { ok: false, note: "انقطاع اتصال مؤقت بسيرفر Supabase" };
            }
        };

        // جلب كلمات مرور المنشآت تلقائياً عند فتح مركز إدارة المنشآت أيضاً
        const _v104OrigOpenFacConsole = window.openBasmaFacilitiesConsoleV76;
        if (typeof _v104OrigOpenFacConsole === "function") {
            window.openBasmaFacilitiesConsoleV76 = async function() {
                await window.fetchFacilityPasswordsFromVaultV104();
                return await _v104OrigOpenFacConsole.apply(this, arguments);
            };
        }

        // ==================== 2) إعادة بناء الهيدر العلوي وشريط التبويبات الـ 8 للوحة الإدارة ====================
        function upgradeAdminHeaderAndTabsV104() {
            const modal = document.getElementById("v90AdminControlModal");
            if (!modal) return;
            const comp = curComp();
            const compsCnt = Object.keys(appData.companies || {}).length;
            const empsCnt = (comp?.employees || []).length;
            const ownerFlag = isOwnerV104();

            const hdr = modal.querySelector(".v90-admin-hdr");
            if (hdr) {
                hdr.innerHTML = `
                    <div class="v104-admin-hdr-brand">
                        <div class="v104-admin-hdr-emblem" aria-hidden="true">🛠️</div>
                        <div class="v104-admin-hdr-meta">
                            <div class="v104-admin-hdr-title-row">
                                <h3 class="v104-admin-hdr-title">مركز الإدارة والتحكم الشامل — ${esc104(appData.platformConfig?.platformName || "منصة بصمة HR")}</h3>
                                <span class="v104-admin-hdr-pill gold">🏢 ${esc104(comp?.name || "")}</span>
                                <span class="v104-admin-hdr-pill">👥 ${empsCnt} موظف • ${compsCnt} منشأة</span>
                            </div>
                            <p class="v104-admin-hdr-sub">تحكّم كامل بالمنشآت وكلمات المرور، رؤساء الأقسام والصلاحيات، الوحدات، الرواتب، الهوية والخطوط، الأمان، السحابة، وواجهة Promo من شاشة واحدة.</p>
                        </div>
                    </div>
                    <div class="v104-admin-hdr-actions">
                        <button type="button" onclick="pullFromCloud(true)" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>🔄 مزامنة</span></button>
                        <button type="button" onclick="closeV90AdminControlCenter()" class="btn-lux btn-crimson-lux !py-1.5 !px-4 !text-xs"><span>✕ إغلاق</span></button>
                    </div>
                `;
            }

            const tabsBar = modal.querySelector(".v90-admin-tabs");
            if (tabsBar) {
                const tabs = [];
                if (ownerFlag) {
                    const trialCountBadge = Object.values(appData.companies || {}).filter(c => c.planType === "trial" || String(c.id || "").startsWith("comp_trial_")).length;
                    tabs.push({ k: "facilities", lbl: "🏢 المنشآت وكلمات المرور" });
                    tabs.push({ k: "trial_signups", lbl: `🎁 المسجّلون بالتجربة (${trialCountBadge})` });
                }
                tabs.push(
                    { k: "dept_heads", lbl: "👥 الأقسام والصلاحيات" },
                    { k: "structure", lbl: "🏛️ الهيكل والوحدات والعقود" },
                    { k: "payroll_ops", lbl: "💰 الرواتب والعملات والحضور" },
                    { k: "branding", lbl: "🎨 الهوية والخطوط والمظهر" },
                    { k: "security", lbl: "🔐 الأمان وحسابات السيرفر" },
                    { k: "data", lbl: "☁️ السحابة والنسخ والبيانات" }
                );
                if (ownerFlag && !IS_VIP_HR_DEMO) {
                    tabs.push({ k: "promo_cms", lbl: "🌐 واجهة Promo" });
                }
                tabsBar.innerHTML = tabs.map(t => `
                    <button type="button" data-v90-atab="${t.k}" onclick="setV90AdminTab('${t.k}')" class="v90-admin-tab-btn ${v104CurrentTab === t.k ? "is-active" : ""}">${t.lbl}</button>
                `).join("");
            }
        }

        // ==================== 3) دوال الحفظ والتنفيذ للتبويبات الـ 8 ====================
        window.toggleV104PassVisibility = function(inputId, btnEl) {
            const inp = document.getElementById(inputId);
            if (!inp) return;
            const show = inp.type === "password";
            inp.type = show ? "text" : "password";
            if (btnEl) btnEl.textContent = show ? "🙈" : "👁️";
        };

        window.saveSingleFacilityPassFromAdminV104 = async function(compId) {
            const c = appData.companies?.[compId];
            if (!c) return;
            const emailInp = document.getElementById("v104_fac_email_" + compId);
            const passInp = document.getElementById("v104_fac_pass_" + compId);
            const newEmail = (emailInp?.value || c.ownerEmail || "").trim().toLowerCase();
            const newPass = (passInp?.value || "").trim();

            if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
                alert("⚠️ يرجى كتابة البريد الإلكتروني الصحيح لصاحب المنشأة أولاً (الدخول في المنصة يتم بالبريد الإلكتروني + كلمة المرور).");
                emailInp?.focus();
                return;
            }
            if (!newPass || newPass.length < 6) {
                alert("⚠️ يجب أن تكون كلمة المرور 6 أحرف أو أرقام على الأقل لكي يقبلها نظام الدخول (Supabase Auth)!");
                passInp?.focus();
                return;
            }

            c.ownerEmail = newEmail;
            c.facilityPass = newPass;

            showToast("⏳ جاري تحديث كلمة المرور في Supabase Auth واختبار الدخول تلقائياً...");
            const vRes = await window.saveFacilityPasswordToVaultV104(compId, newEmail, newPass, true);
            await persistData();

            if (vRes.sqlMissing) {
                alert("⚠️ يرجى تنفيذ ملف (07_basma_v104_facility_passwords_vault_rpc.sql) المحدّث في Supabase -> SQL Editor -> Run ثم الضغط على حفظ وتحديث مجدداً.");
            } else if (vRes.ok && vRes.loginVerified) {
                showToast(`✅ تم تحديث كلمة مرور (${c.name}) وتأكيد الدخول بها بنجاح 100%!`);
            } else if (vRes.ok && !vRes.loginVerified) {
                alert(
                    `⚠️ تم حفظ كلمة المرور في الخزنة، ولكن اختبار الدخول الفعلي على Supabase Auth لم ينجح بعد!\n\n` +
                    `📧 البريد: ${newEmail}\n` +
                    `السبب: ${vRes.authError || vRes.note}\n\n` +
                    `💡 الحل الفوري:\n` +
                    `1) تأكد من تشغيل ملف (07_basma_v104_facility_passwords_vault_rpc.sql) المحدّث (نسخة v105) في Supabase SQL Editor.\n` +
                    `2) أو اضغط زر «📧 رابط تعيين» بجانب المنشأة لإرسال رابط تعيين فوري إلى البريد.`
                );
            } else {
                alert(`⚠️ ${vRes.note || "تعذر تحديث كلمة المرور"}`);
            }
            renderSuperAdminTabBodyV104();
        };

        window.copyFacilityCredsV104 = function(compId) {
            const c = appData.companies?.[compId];
            if (!c) return;
            const pass = window._v104FacVaultMap?.[compId]?.password || c.facilityPass || "(غير محددة)";
            const baseUrl = window.location.origin + window.location.pathname;
            const txt = `بيانات الدخول — منصة بصمة HR\n🏢 المنشأة: ${c.name}\n📧 البريد الإلكتروني: ${c.ownerEmail || "—"}\n🔑 كلمة المرور: ${pass}\n🌐 الرابط: ${baseUrl}`;
            if (navigator.clipboard) {
                navigator.clipboard.writeText(txt).then(() => showToast("📋 تم نسخ بيانات دخول المنشأة مع كلمة المرور")).catch(() => prompt("انسخ بيانات الدخول:", txt));
            } else {
                prompt("انسخ بيانات الدخول:", txt);
            }
        };

        window.quickExtendFacilityV104 = async function(compId, days) {
            const c = appData.companies?.[compId];
            if (!c) return;
            if (days === 0) {
                c.subscriptionEnd = "";
            } else {
                const base = (c.subscriptionEnd && /^\d{4}-\d{2}-\d{2}$/.test(c.subscriptionEnd) && new Date(c.subscriptionEnd) > new Date())
                    ? new Date(c.subscriptionEnd + "T00:00:00")
                    : new Date();
                base.setDate(base.getDate() + Number(days));
                c.subscriptionEnd = getBasmaLocalDateIso(base);
            }
            c.status = "active";
            await persistData();
            showToast(`📅 تم تحديث اشتراك (${c.name}) بنجاح`);
            renderSuperAdminTabBodyV104();
        };

        window.saveV104DeptHeadsAndPerms = async function() {
            const comp = curComp();
            if (!comp) return;
            if (!comp.deptPermissions) comp.deptPermissions = {};
            document.querySelectorAll("[data-v104-perm-dept]").forEach(chk => {
                const d = chk.getAttribute("data-v104-perm-dept");
                const k = chk.getAttribute("data-v104-perm-key");
                if (!comp.deptPermissions[d]) comp.deptPermissions[d] = { ...defaultDeptPerms };
                comp.deptPermissions[d][k] = Boolean(chk.checked);
            });
            if (typeof window.saveV90AdminDeptPasswords === "function") {
                await window.saveV90AdminDeptPasswords();
            } else {
                await persistData();
                showToast("✅ تم حفظ كلمات مرور وصلاحيات رؤساء الأقسام");
            }
            renderSuperAdminTabBodyV104();
        };

        window.saveV104ModulesAndContract = async function() {
            const comp = curComp();
            if (!comp) return;
            if (!comp.hrModules) comp.hrModules = { ats: true, ess: true, lnd: true, perf: true };
            ["ats", "ess", "lnd", "perf"].forEach(k => {
                const el = document.getElementById("v104_mod_" + k);
                if (el) comp.hrModules[k] = Boolean(el.checked);
            });
            const attMode = document.getElementById("v104_attMode")?.value;
            if (attMode) comp.attendanceMode = attMode;

            comp.contractFirstParty = {
                companyTitle: (document.getElementById("v104_fp_title")?.value || "").trim() || comp.name,
                representative: (document.getElementById("v104_fp_rep")?.value || "").trim(),
                commercialReg: (document.getElementById("v104_fp_reg")?.value || "").trim(),
                address: (document.getElementById("v104_fp_addr")?.value || "").trim(),
                phone: (document.getElementById("v104_fp_phone")?.value || "").trim()
            };
            await persistData();
            if (typeof syncFacilityQrVisibilityBodyClassV77 === "function") syncFacilityQrVisibilityBodyClassV77();
            showToast("✅ تم حفظ إعدادات الوحدات وبيانات الطرف الأول للعقود");
            renderSuperAdminTabBodyV104();
        };

        window.saveV104FullBranding = async function() {
            if (!appData.platformConfig) appData.platformConfig = {};
            const pCfg = appData.platformConfig;
            pCfg.platformName = (document.getElementById("v104_br_plat")?.value || "").trim() || "منصة بصمة";
            pCfg.platformSub = (document.getElementById("v104_br_sub")?.value || "").trim() || "المنظومة الذكية لإدارة الموارد البشرية والرواتب";
            pCfg.ownerName = (document.getElementById("v104_br_owner")?.value || "").trim() || OWNER_NAME;
            pCfg.ownerRole = (document.getElementById("v104_br_role")?.value || "").trim() || OWNER_ROLE;
            pCfg.ownerPhone = (document.getElementById("v104_br_phone")?.value || "").trim() || OWNER_PHONE;
            const fontVal = document.getElementById("v104_br_font")?.value;
            if (fontVal) {
                pCfg.fontFamily = fontVal;
                document.documentElement.style.setProperty("--basma-font", fontVal);
            }
            pCfg.soundEnabled = Boolean(document.getElementById("v104_br_sound")?.checked);
            pCfg.hideCompanySwitcherForSubUsers = Boolean(document.getElementById("v104_br_hideSw")?.checked);

            await persistData();
            upgradeAdminHeaderAndTabsV104();
            showToast("✅ تم حفظ وتطبيق الهوية البصرية والخطوط والإعدادات بنجاح");
        };


        // ==================== (1.B) تبويب إحصائيات المسجّلين بالتجربة المجانية (v109) ====================
        window._v109TrialSignupsCache = [];
        window._v109TrialSqlMissing = false;
        window._v109TrialSearchQ = "";
        window._v109TrialStatusFilter = "all";

        const V109_SECTOR_LABELS = {
            company: "🏢 شركة / مكتب",
            restaurant: "🍽️ مطعم / ضيافة",
            factory: "🏭 معمل / مصنع",
            medical: "🏥 عيادة / مركز طبي",
            retail: "🛍️ متجر / مستودع"
        };

        function calcTrialDaysLeftV109(dateStr) {
            const s = String(dateStr || "").trim();
            if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const end = new Date(s + "T00:00:00");
            return Math.round((end.getTime() - today.getTime()) / 86400000);
        }

        window.fetchTrialSignupsFromServerV109 = async function() {
            if (IS_VIP_HR_DEMO || !isOwnerV104() || typeof SUPABASE_URL === "undefined") {
                return { ok: false, sqlMissing: false, items: [] };
            }
            try {
                if (typeof ensureValidAuthTokenV75 === "function") {
                    await ensureValidAuthTokenV75();
                }
                const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/basma_list_trial_signups`, {
                    method: "POST",
                    headers: getSupabaseHeaders(),
                    body: JSON.stringify({ p_state_id: SUPABASE_STATE_ID || "main" })
                });
                if (res.status === 404) {
                    window._v109TrialSqlMissing = true;
                    return { ok: false, sqlMissing: true, items: [] };
                }
                if (res.ok) {
                    const json = await res.json().catch(() => ({}));
                    if (json && json.ok) {
                        window._v109TrialSqlMissing = false;
                        window._v109TrialSignupsCache = Array.isArray(json.items) ? json.items : [];
                        return { ok: true, sqlMissing: false, items: window._v109TrialSignupsCache };
                    }
                }
            } catch (e) {}
            return { ok: false, sqlMissing: false, items: window._v109TrialSignupsCache };
        };

        function buildMergedTrialRowsV109() {
            const companies = appData.companies || {};
            const map = new Map();

            (window._v109TrialSignupsCache || []).forEach(r => {
                const cid = String(r.company_id || "").trim();
                if (!cid) return;
                const liveComp = companies[cid] || null;
                map.set(cid, {
                    companyId: cid,
                    facilityName: liveComp?.name || r.facility_name || "منشأة تجريبية",
                    ownerName: liveComp?.ownerName || r.owner_name || "",
                    ownerEmail: liveComp?.ownerEmail || r.email || "",
                    ownerPhone: liveComp?.ownerPhone || r.owner_phone || "",
                    sector: liveComp?.sector || r.sector || "company",
                    createdAt: liveComp?.createdAt || (r.created_at ? String(r.created_at).slice(0, 10) : ""),
                    subscriptionEnd: liveComp?.subscriptionEnd || r.subscription_end || "",
                    maxEmployees: liveComp ? Number(liveComp.maxEmployees || 0) : Number(r.max_employees || 10),
                    empCount: liveComp ? (liveComp.employees || []).length : 0,
                    planType: liveComp ? (liveComp.planType || "trial") : "deleted",
                    status: liveComp ? (liveComp.status || "active") : "deleted",
                    existsLive: Boolean(liveComp),
                    source: "self_signup"
                });
            });

            Object.values(companies).forEach(c => {
                const cid = String(c.id || "");
                if (!map.has(cid) && (c.planType === "trial" || cid.startsWith("comp_trial_"))) {
                    map.set(cid, {
                        companyId: cid,
                        facilityName: c.name || "منشأة تجريبية",
                        ownerName: c.ownerName || "",
                        ownerEmail: c.ownerEmail || "",
                        ownerPhone: c.ownerPhone || "",
                        sector: c.sector || "company",
                        createdAt: c.createdAt || "",
                        subscriptionEnd: c.subscriptionEnd || "",
                        maxEmployees: Number(c.maxEmployees || 10),
                        empCount: (c.employees || []).length,
                        planType: c.planType || "trial",
                        status: c.status || "active",
                        existsLive: true,
                        source: cid.startsWith("comp_trial_") ? "self_signup" : "manual_trial"
                    });
                }
            });

            const rows = Array.from(map.values()).map(item => {
                const daysLeft = calcTrialDaysLeftV109(item.subscriptionEnd);
                let stateKey = "active";
                if (!item.existsLive) stateKey = "deleted";
                else if (item.planType !== "trial") stateKey = "converted";
                else if (item.status === "suspended") stateKey = "suspended";
                else if (daysLeft !== null && daysLeft < 0) stateKey = "expired";
                else if (daysLeft !== null && daysLeft <= 3) stateKey = "expiring_soon";
                return { ...item, daysLeft, stateKey };
            });

            rows.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
            return rows;
        }

        window.openQuickUpgradeTrialModalV109 = function(compId) {
            const c = appData.companies?.[compId];
            if (!c) { alert("⚠️ هذه المنشأة غير موجودة حالياً."); return; }
            document.getElementById("v109QuickUpgradeModal")?.remove();
            const safeCid = String(compId).replace(/'/g, "\\'");
            document.body.insertAdjacentHTML("beforeend", `
                <div id="v109QuickUpgradeModal" class="fixed inset-0 z-[99999] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm" onclick="if(event.target===this) this.remove()">
                    <div class="lux-card max-w-lg w-full p-5 text-right space-y-4 border-2 border-amber-400">
                        <div class="flex items-center justify-between pb-3 border-b" style="border-color:var(--border-col);">
                            <div>
                                <h3 class="font-title text-base font-black text-sky-700">⚡ ترقية فورية لمنشأة تجريبية</h3>
                                <p class="text-[11px] font-bold opacity-75">المنشأة: <b>${esc104(c.name)}</b> (${esc104(c.ownerEmail || "—")})</p>
                            </div>
                            <button type="button" onclick="document.getElementById('v109QuickUpgradeModal')?.remove()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div>
                                <label class="block font-black mb-1">💎 الباقة المدفوعة الجديدة:</label>
                                <select id="v109_upg_plan" onchange="const m={starter:25,pro:100,vip:0}; const el=document.getElementById('v109_upg_max'); if(el && m[this.value]!==undefined) el.value=m[this.value];" class="w-full lux-input font-bold">
                                    <option value="starter">الباقة الأساسية (حتى 25 موظفاً)</option>
                                    <option value="pro" selected>الباقة الاحترافية ⭐ (حتى 100 موظف)</option>
                                    <option value="vip">باقة المؤسسات VIP (غير محدود)</option>
                                </select>
                            </div>
                            <div>
                                <label class="block font-black mb-1">👥 الحد الأقصى للموظفين (0 = مفتوح):</label>
                                <input type="number" id="v109_upg_max" value="100" min="0" class="w-full lux-input num-mono text-center font-bold">
                            </div>
                            <div class="sm:col-span-2">
                                <label class="block font-black mb-1">📅 مدة الاشتراك المضافة من اليوم:</label>
                                <select id="v109_upg_days" class="w-full lux-input font-bold">
                                    <option value="30">شهر واحد (30 يوماً)</option>
                                    <option value="90">3 أشهر (90 يوماً)</option>
                                    <option value="180">6 أشهر (180 يوماً)</option>
                                    <option value="365" selected>سنة كاملة (365 يوماً)</option>
                                    <option value="0">اشتراك مفتوح بدون تاريخ انتهاء</option>
                                </select>
                            </div>
                        </div>

                        <div class="p-3 rounded-xl border bg-emerald-500/10 border-emerald-400/40 text-[11.5px] font-bold">
                            ✅ سيتم تفعيل الباقة المدفوعة فوراً وحفظها على السيرفر مع الإبقاء على جميع موظفي وبيانات المنشأة الحالية.
                        </div>

                        <div class="flex flex-wrap items-center justify-end gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                            <button type="button" onclick="document.getElementById('v109QuickUpgradeModal')?.remove()" class="btn-lux btn-dark-lux !py-1.5 !px-4"><span>إلغاء</span></button>
                            <button type="button" onclick="executeQuickUpgradeTrialV109('${safeCid}')" class="btn-lux btn-emerald-wa !py-1.5 !px-5"><span>⚡ اعتماد الترقية الآن</span></button>
                        </div>
                    </div>
                </div>
            `);
        };

        window.executeQuickUpgradeTrialV109 = async function(compId) {
            const c = appData.companies?.[compId];
            if (!c) return;
            const planType = document.getElementById("v109_upg_plan")?.value || "pro";
            const maxEmployees = Math.max(0, parseInt(document.getElementById("v109_upg_max")?.value || "0", 10) || 0);
            const days = parseInt(document.getElementById("v109_upg_days")?.value || "365", 10) || 0;

            c.planType = planType;
            c.maxEmployees = maxEmployees;
            c.status = "active";
            if (days > 0) {
                const d = new Date();
                d.setDate(d.getDate() + days);
                c.subscriptionEnd = typeof getBasmaLocalDateIso === "function" ? getBasmaLocalDateIso(d) : d.toISOString().slice(0, 10);
            } else {
                c.subscriptionEnd = "";
            }
            c.saasNotes = `تمت الترقية من التجربة المجانية إلى (${planType}) بتاريخ ${typeof getBasmaLocalDateIso === "function" ? getBasmaLocalDateIso() : ""}`;

            if (typeof recordAuditLog === "function") {
                recordAuditLog("إدارة المنشآت", "ترقية منشأة من التجربة المجانية", c.name, compId, `الباقة: ${planType} | حد الموظفين: ${maxEmployees || "مفتوح"} | الانتهاء: ${c.subscriptionEnd || "مفتوح"}`);
            }

            document.getElementById("v109QuickUpgradeModal")?.remove();
            await persistData();
            window.setV90AdminTab("trial_signups");
            showToast(`⚡✅ تمت ترقية منشأة (${c.name}) إلى الباقة المدفوعة وحفظها على السيرفر بنجاح!`);
        };

        window.sendTrialFollowupWhatsAppV109 = function(compId) {
            const rows = buildMergedTrialRowsV109();
            const r = rows.find(x => x.companyId === compId);
            if (!r) return;
            let statusLine = "";
            if (r.stateKey === "expired") {
                statusLine = `لاحظنا انتهاء الفترة التجريبية المجانية لمنشأتكم بتاريخ (${r.subscriptionEnd})، وجميع بياناتكم محفوظة بأمان تام. يسعدنا تفعيل الباقة المناسبة لكم فور رغبتكم.`;
            } else if (r.stateKey === "expiring_soon") {
                statusLine = `نذكّركم بلطف أن الفترة التجريبية لمنشأتكم يتبقّى لها (${r.daysLeft}) أيام فقط (تنتهي في ${r.subscriptionEnd}).`;
            } else if (r.stateKey === "converted") {
                statusLine = `نشكركم على ثقتكم بترقية اشتراك منشأتكم في منصة بصمة HR، ويسعدنا دائماً دعم فريقكم.`;
            } else {
                statusLine = `نتمنى أن تكون تجربتكم المجانية (10 موظفين • 15 يوماً) مفيدة وسلسة، وهل تحتاجون أي مساعدة في إضافة الموظفين أو ربط جهاز البصمة ZKTeco؟`;
            }
            const msg = `السلام عليكم ${r.ownerName || "أستاذنا الكريم"}،\nمعكم علاء الدين العبود من *منصة بصمة HR*.\n\nبخصوص حساب منشأة *${r.facilityName}*:\n${statusLine}\n\nلأي استفسار أو ترقية فورية نحن بخدمتكم دائماً.\nbasma-hr.com | support@basma-hr.com`;
            const ph = typeof formatSyrianWhatsAppNumber === "function" ? formatSyrianWhatsAppNumber(r.ownerPhone || "") : String(r.ownerPhone || "").replace(/[^\d]/g, "");
            if (ph) {
                window.open(`https://wa.me/${ph}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
            } else {
                if (navigator.clipboard) navigator.clipboard.writeText(msg).catch(() => {});
                showToast("📋 تم نسخ رسالة المتابعة (لا يوجد رقم هاتف مسجّل للمنشأة)");
            }
        };

        window.exportTrialSignupsCsvV109 = function() {
            const rows = buildMergedTrialRowsV109();
            if (!rows.length) { showToast("لا توجد بيانات لتصديرها حالياً"); return; }
            const headers = ["المنشأة", "القطاع", "اسم المدير", "البريد الإلكتروني", "الهاتف", "تاريخ التسجيل", "انتهاء التجربة", "الموظفون", "الحالة", "الباقة"];
            const escCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
            const lines = [headers.map(escCsv).join(",")];
            rows.forEach(r => {
                lines.push([
                    r.facilityName, V109_SECTOR_LABELS[r.sector] || r.sector, r.ownerName, r.ownerEmail, r.ownerPhone,
                    r.createdAt, r.subscriptionEnd, `${r.empCount}/${r.maxEmployees || "مفتوح"}`, r.stateKey, r.planType
                ].map(escCsv).join(","));
            });
            const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `Basma_HR_Trial_Signups_${typeof getBasmaLocalDateIso === "function" ? getBasmaLocalDateIso() : "export"}.csv`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1500);
            showToast("📥 تم تصدير جدول المسجّلين بالتجربة المجانية (CSV)");
        };


        // ==================== 4) رسم محتوى كل تبويب ====================
        function renderSuperAdminTabBodyV104() {
            const body = document.getElementById("v90AdminBody");
            if (!body) return;
            const comp = curComp();
            const pCfg = appData.platformConfig || {};
            const baseUrl = window.location.origin + window.location.pathname;
            const cPrefix = (typeof BASMA_CLIENT_SLUG !== "undefined" && BASMA_CLIENT_SLUG) ? `c=${encodeURIComponent(BASMA_CLIENT_SLUG)}&` : "";

            // --- (1) تبويب المنشآت وكلمات المرور ---
            if (v104CurrentTab === "facilities") {
                if (!isOwnerV104()) {
                    v104CurrentTab = "dept_heads";
                } else {
                    const comps = Object.values(appData.companies || {});
                    const sqlBanner = window._v104FacVaultSqlMissing
                        ? `<div class="p-3 rounded-xl border border-amber-400 bg-amber-500/15 font-bold text-amber-900">⚠️ لتفعيل الحفظ السحابي لكلمات مرور المنشآت وتحديث حسابات <b>Supabase Auth</b> مباشرة، نفّذ ملف <b>07_basma_v104_facility_passwords_vault_rpc.sql</b> مرة واحدة في Supabase SQL Editor.</div>`
                        : `<div class="p-3 rounded-xl border border-emerald-400/50 bg-emerald-500/10 font-bold">🔐 <b>خزنة كلمات مرور المنشآت (RLS):</b> أظهر أو عدّل كلمة مرور أي منشأة واضغط <b>«💾 حفظ وتحديث»</b> لتُحفظ بالخزنة وتُحدّث مباشرة في حساب الدخول.</div>`;

                    body.innerHTML = `
                        ${sqlBanner}
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="font-black text-sm">🏢 جميع المنشآت المسجّلة (${comps.length})</div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeV90AdminControlCenter(); openFacilityEditorModalV76(null);" class="btn-lux btn-azure-primary !py-1.5 !px-4 !text-xs"><span>🏢 + إنشاء منشأة جديدة</span></button>
                                <button type="button" onclick="setV90AdminTab('trial_signups')" class="btn-lux btn-basma-advance !py-1.5 !px-4 !text-xs"><span>🎁 إحصائيات التجربة المجانية</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); openBasmaFacilitiesConsoleV76();" class="btn-lux btn-ocean-royal !py-1.5 !px-4 !text-xs"><span>📊 مركز SaaS الكامل</span></button>
                            </div>
                        </div>

                        <div class="space-y-3">
                            ${comps.map(c => {
                                const isCur = c.id === appData.activeCompanyId;
                                const isSusp = c.status === "suspended";
                                const empCnt = (c.employees || []).length;
                                const maxEmps = Number(c.maxEmployees || 0);
                                const savedPass = window._v104FacVaultMap?.[c.id]?.password || c.facilityPass || "";
                                const inVault = Boolean(window._v104FacVaultMap?.[c.id]?.password);
                                const safeCid = String(c.id).replace(/'/g, "\\'");
                                return `
                                <div class="p-4 rounded-xl border-2 space-y-3" style="background:var(--card-elevated);border-color:${isCur ? "#fbbf24" : "var(--border-col)"};">
                                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                                        <div class="flex flex-wrap items-center gap-2">
                                            <b class="text-sm font-black text-sky-700">${esc104(c.name)}</b>
                                            ${isCur ? `<span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 text-[10.5px] font-black">★ النشطة حالياً</span>` : ""}
                                            <span class="px-2 py-0.5 rounded-full ${isSusp ? "bg-rose-500/15 text-rose-700" : "bg-emerald-500/15 text-emerald-700"} text-[10.5px] font-black">${isSusp ? "🔴 موقوفة" : "🟢 مفعّلة"}</span>
                                            <span class="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-700 text-[10.5px] font-black num-mono">👥 ${empCnt}${maxEmps > 0 ? " / " + maxEmps : " (مفتوح)"}</span>
                                            <span class="px-2 py-0.5 rounded-full ${inVault ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-800"} text-[10px] font-black">${inVault ? (window._v104FacVaultMap?.[c.id]?.auth_exists === false ? "⚠️ محفوظة بالخزنة (اضغط حفظ لتفعيل Auth)" : "🔐 محفوظة ومفعّلة بالخزنة") : "⏳ غير محفوظة بالخزنة"}</span>
                                        </div>
                                        <div class="text-[11px] font-bold opacity-80">📅 الانتهاء: <b class="num-mono">${esc104(c.subscriptionEnd || "♾️ مفتوح")}</b></div>
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                                        <div class="md:col-span-5">
                                            <label class="block font-bold mb-1 text-[11px]">📧 البريد الإلكتروني للدخول (صاحب المنشأة):</label>
                                            <input type="email" id="v104_fac_email_${esc104(c.id)}" value="${esc104(c.ownerEmail || "")}" placeholder="owner@company.com" dir="ltr" class="w-full lux-input !h-9 num-mono font-bold">
                                        </div>
                                        <div class="md:col-span-5">
                                            <label class="block font-bold mb-1 text-[11px]">🔑 كلمة مرور المنشأة (إظهار / تعديل / توليد):</label>
                                            <div class="v104-pass-wrap w-full">
                                                <input type="password" id="v104_fac_pass_${esc104(c.id)}" value="${esc104(savedPass)}" placeholder="أدخل كلمة المرور الجديدة..." dir="ltr" class="flex-1 num-mono" style="min-width:0;">
                                                <button type="button" onclick="toggleV104PassVisibility('v104_fac_pass_${safeCid}', this)" class="v104-eye-btn" title="إظهار / إخفاء كلمة المرور">👁️</button>
                                                <button type="button" onclick="const i=document.getElementById('v104_fac_pass_${safeCid}'); if(i){ i.value='Bs'+Math.floor(100000+Math.random()*900000)+'!'; i.type='text'; }" class="v104-eye-btn" title="توليد كلمة مرور قوية">🎲</button>
                                            </div>
                                        </div>
                                        <div class="md:col-span-2">
                                            <button type="button" onclick="saveSingleFacilityPassFromAdminV104('${safeCid}')" class="w-full btn-lux btn-azure-primary !py-2 !px-3 !text-xs"><span>💾 حفظ وتحديث</span></button>
                                        </div>
                                    </div>

                                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                                        <div class="flex flex-wrap items-center gap-1.5">
                                            <button type="button" onclick="switchCompany('${safeCid}'); setV90AdminTab('facilities'); showToast('🏢 تم التبديل إلى: ${esc104(c.name)}');" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>📂 فتح</span></button>
                                            <button type="button" onclick="testFacilityLoginFromAdminV105('${safeCid}')" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]" title="اختبار البريد وكلمة المرور مباشرة ضد Supabase Auth"><span>🧪 اختبار الدخول</span></button>
                                            <button type="button" onclick="copyFacilityCredsV104('${safeCid}')" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]"><span>📋 نسخ الدخول</span></button>
                                            <button type="button" onclick="sendFacilityWelcomeWhatsAppV76('${safeCid}')" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]"><span>💬 واتساب</span></button>
                                            <button type="button" onclick="sendFacilityPasswordResetEmailV105('${safeCid}')" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]" title="إرسال رابط تعيين كلمة المرور لبريد صاحب المنشأة"><span>📧 رابط تعيين</span></button>
                                            <button type="button" onclick="closeV90AdminControlCenter(); openFacilityEditorModalV76('${safeCid}');" class="btn-lux btn-ocean-royal !py-1 !px-3 !text-[11px]"><span>✏️ تعديل كامل</span></button>
                                            <button type="button" onclick="quickExtendFacilityV104('${safeCid}', 30)" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[10.5px]"><span>+30ي</span></button>
                                            <button type="button" onclick="quickExtendFacilityV104('${safeCid}', 365)" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[10.5px]"><span>+سنة</span></button>
                                        </div>
                                        <div class="flex flex-wrap items-center gap-1.5">
                                            <button type="button" onclick="toggleFacilityStatusV76('${safeCid}').then(()=>setV90AdminTab('facilities'))" class="btn-lux ${isSusp ? "btn-emerald-wa" : "btn-basma-advance"} !py-1 !px-3 !text-[11px]"><span>${isSusp ? "▶️ تفعيل" : "⏸️ تعليق"}</span></button>
                                            ${comps.length > 1 ? `<button type="button" onclick="closeV90AdminControlCenter(); deleteCompanyEntityV76('${safeCid}');" class="btn-lux btn-crimson-lux !py-1 !px-3 !text-[11px]"><span>🗑️ حذف</span></button>` : ""}
                                        </div>
                                    </div>
                                </div>`;
                            }).join("")}
                        </div>
                    `;
                    return;
                }
            }

            // --- (1.B) تبويب إحصائيات المسجّلين الجدد بالتجربة المجانية (10 موظفين • 15 يوماً) ---
            if (v104CurrentTab === "trial_signups") {
                if (!isOwnerV104()) {
                    v104CurrentTab = "dept_heads";
                } else {
                    const allRows = buildMergedTrialRowsV109();
                    const totalCnt = allRows.length;
                    const activeCnt = allRows.filter(r => r.stateKey === "active" || r.stateKey === "expiring_soon").length;
                    const soonCnt = allRows.filter(r => r.stateKey === "expiring_soon").length;
                    const expiredCnt = allRows.filter(r => r.stateKey === "expired" || r.stateKey === "suspended").length;
                    const convertedCnt = allRows.filter(r => r.stateKey === "converted").length;
                    const convRate = totalCnt > 0 ? Math.round((convertedCnt / totalCnt) * 100) : 0;

                    const q = String(window._v109TrialSearchQ || "").trim().toLowerCase();
                    const stf = window._v109TrialStatusFilter || "all";
                    const filtered = allRows.filter(r => {
                        if (stf !== "all") {
                            if (stf === "active" && !(r.stateKey === "active" || r.stateKey === "expiring_soon")) return false;
                            else if (stf !== "active" && r.stateKey !== stf) return false;
                        }
                        if (q) {
                            const blob = `${r.facilityName} ${r.ownerName} ${r.ownerEmail} ${r.ownerPhone} ${r.sector} ${r.companyId}`.toLowerCase();
                            if (!blob.includes(q)) return false;
                        }
                        return true;
                    });

                    const sqlNotice = window._v109TrialSqlMissing
                        ? `<div class="p-3 rounded-xl border border-amber-400 bg-amber-500/15 font-bold text-amber-900">⚠️ لعرض سجل السيرفر الكامل (<code>basma_trial_signups</code>) وتفعيل التسجيل الفوري من البوابة، نفّذ ملف <b>10_basma_v109_free_trial_signup_rpc.sql</b> في Supabase SQL Editor. (تُعرض حالياً المنشآت التجريبية من القاعدة المحلية).</div>`
                        : `<div class="p-3 rounded-xl border border-emerald-400/50 bg-emerald-500/10 font-bold">🎁 <b>لوحة متابعة المسجّلين بالتجربة المجانية (10 موظفين • 15 يوماً):</b> راقب كل تسجيل فوري جديد، نسبة التحويل للاشتراك المدفوع، وتابع العملاء أو رقّ باقتهم بضغطة زر.</div>`;

                    body.innerHTML = `
                        ${sqlNotice}

                        <div class="grid grid-cols-2 md:grid-cols-5 gap-2.5">
                            <div class="v90-kpi-pill !p-3" style="--kpi-accent:#0284c7;">
                                <div><span class="text-[10.5px] font-bold opacity-75 block">إجمالي المسجّلين</span><b class="text-xl num-mono font-black text-sky-700">${totalCnt}</b></div>
                                <span class="text-xl">🎁</span>
                            </div>
                            <div class="v90-kpi-pill !p-3" style="--kpi-accent:#10b981;">
                                <div><span class="text-[10.5px] font-bold opacity-75 block">تجارب نشطة</span><b class="text-xl num-mono font-black text-emerald-700">${activeCnt}</b></div>
                                <span class="text-xl">🟢</span>
                            </div>
                            <div class="v90-kpi-pill !p-3" style="--kpi-accent:#f59e0b;">
                                <div><span class="text-[10.5px] font-bold opacity-75 block">تنتهي خلال 3 أيام</span><b class="text-xl num-mono font-black text-amber-700">${soonCnt}</b></div>
                                <span class="text-xl">⏳</span>
                            </div>
                            <div class="v90-kpi-pill !p-3" style="--kpi-accent:#e11d48;">
                                <div><span class="text-[10.5px] font-bold opacity-75 block">منتهية / موقوفة</span><b class="text-xl num-mono font-black text-rose-600">${expiredCnt}</b></div>
                                <span class="text-xl">🔴</span>
                            </div>
                            <div class="v90-kpi-pill !p-3" style="--kpi-accent:#6366f1;">
                                <div><span class="text-[10.5px] font-bold opacity-75 block">تحويل لمدفوع (${convRate}%)</span><b class="text-xl num-mono font-black text-indigo-700">${convertedCnt}</b></div>
                                <span class="text-xl">⚡</span>
                            </div>
                        </div>

                        <div class="flex flex-wrap items-center gap-2">
                            <input type="text" id="v109TrialSearchInput" value="${esc104(window._v109TrialSearchQ || "")}" oninput="window._v109TrialSearchQ=this.value; setV90AdminTab('trial_signups');" placeholder="🔎 ابحث باسم المنشأة، المدير، البريد، أو رقم الواتساب..." class="flex-1 min-w-[210px] lux-input !h-9">
                            <select onchange="window._v109TrialStatusFilter=this.value; setV90AdminTab('trial_signups');" class="lux-input !h-9 font-bold">
                                <option value="all" ${stf === "all" ? "selected" : ""}>كل الحالات (${totalCnt})</option>
                                <option value="active" ${stf === "active" ? "selected" : ""}>🟢 النشطة (${activeCnt})</option>
                                <option value="expiring_soon" ${stf === "expiring_soon" ? "selected" : ""}>⏳ تنتهي قريباً (${soonCnt})</option>
                                <option value="expired" ${stf === "expired" ? "selected" : ""}>⌛ منتهية (${expiredCnt})</option>
                                <option value="converted" ${stf === "converted" ? "selected" : ""}>⚡ تمت ترقيتها (${convertedCnt})</option>
                            </select>
                            <button type="button" onclick="fetchTrialSignupsFromServerV109().then(()=>setV90AdminTab('trial_signups'))" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5 !text-xs"><span>🔄 تحديث</span></button>
                            <button type="button" onclick="exportTrialSignupsCsvV109()" class="btn-lux btn-ocean-royal !py-1.5 !px-3.5 !text-xs"><span>📥 تصدير CSV</span></button>
                        </div>

                        <div class="space-y-3">
                            ${!filtered.length ? `
                                <div class="p-8 rounded-xl border text-center font-bold opacity-75" style="background:var(--card-elevated);border-color:var(--border-col);">
                                    لا توجد تسجيلات تجريبية مطابقة حالياً — بمجرد تسجيل أي زائر من تبويب «🎁 التسجيل المجاني» في الصفحة الرئيسية سيظهر هنا تلقائياً.
                                </div>
                            ` : filtered.map(r => {
                                const safeCid = String(r.companyId).replace(/'/g, "\\'");
                                const pct = r.maxEmployees > 0 ? Math.min(100, Math.round((r.empCount / r.maxEmployees) * 100)) : 0;
                                const stateBadge =
                                    r.stateKey === "converted" ? `<span class="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 text-[10.5px] font-black">⚡ تمت الترقية (${esc104(r.planType)})</span>` :
                                    r.stateKey === "expiring_soon" ? `<span class="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-800 text-[10.5px] font-black">⏳ ينتهي خلال ${r.daysLeft} يوم</span>` :
                                    r.stateKey === "expired" ? `<span class="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 text-[10.5px] font-black">⌛ انتهت التجربة</span>` :
                                    r.stateKey === "suspended" ? `<span class="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-700 text-[10.5px] font-black">🔴 موقوفة</span>` :
                                    r.stateKey === "deleted" ? `<span class="px-2.5 py-0.5 rounded-full bg-slate-500/15 text-slate-600 text-[10.5px] font-black">🗑️ محذوفة من المنشآت</span>` :
                                    `<span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10.5px] font-black">🟢 نشطة (${r.daysLeft !== null ? "متبقي " + r.daysLeft + " يوم" : "مفتوحة"})</span>`;
                                const borderHighlight = r.stateKey === "expiring_soon" ? "#fbbf24" : (r.stateKey === "expired" ? "#f43f5e" : (r.stateKey === "converted" ? "#6366f1" : "var(--border-col)"));
                                return `
                                <div class="p-4 rounded-xl border-2 space-y-2.5" style="background:var(--card-elevated);border-color:${borderHighlight};">
                                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color:var(--border-col);">
                                        <div class="flex flex-wrap items-center gap-2">
                                            <b class="text-sm font-black text-sky-700">${esc104(r.facilityName)}</b>
                                            <span class="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-800 text-[10.5px] font-extrabold">${esc104(V109_SECTOR_LABELS[r.sector] || r.sector)}</span>
                                            ${stateBadge}
                                        </div>
                                        <div class="text-[11px] font-bold opacity-80">
                                            📅 التسجيل: <b class="num-mono">${esc104(r.createdAt || "—")}</b>
                                            <span class="mx-1 opacity-40">•</span>
                                            الانتهاء: <b class="num-mono">${esc104(r.subscriptionEnd || "مفتوح")}</b>
                                        </div>
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center text-[11.5px]">
                                        <div class="md:col-span-4 font-bold">👤 المدير: <b>${esc104(r.ownerName || "—")}</b></div>
                                        <div class="md:col-span-4 font-bold">📧 البريد: <span class="num-mono" dir="ltr">${esc104(r.ownerEmail || "—")}</span></div>
                                        <div class="md:col-span-4 font-bold">📱 الهاتف: <span class="num-mono" dir="ltr">${esc104(r.ownerPhone || "—")}</span></div>
                                    </div>

                                    ${r.existsLive ? `
                                    <div class="flex flex-wrap items-center gap-3 text-[11px]">
                                        <span class="font-extrabold">👥 استخدام الحد: <b class="num-mono text-sky-700">${r.empCount} / ${r.maxEmployees > 0 ? r.maxEmployees : "مفتوح"}</b></span>
                                        <div class="flex-1 min-w-[140px] h-2 rounded-full overflow-hidden" style="background:rgba(148,163,184,0.22);">
                                            <div style="width:${r.maxEmployees > 0 ? pct : 18}%;height:100%;background:${pct >= 90 ? "#e11d48" : (pct >= 70 ? "#f59e0b" : "linear-gradient(90deg,#0284c7,#10b981)")};"></div>
                                        </div>
                                    </div>

                                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                                        <div class="flex flex-wrap items-center gap-1.5">
                                            <button type="button" onclick="openQuickUpgradeTrialModalV109('${safeCid}')" class="btn-lux btn-basma-advance !py-1 !px-3.5 !text-[11px]"><span>⚡ ترقية لباقة مدفوعة</span></button>
                                            <button type="button" onclick="quickExtendFacilityV104('${safeCid}', 15).then(()=>setV90AdminTab('trial_signups'))" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>➕ تمديد +15 يوم</span></button>
                                            <button type="button" onclick="sendTrialFollowupWhatsAppV109('${safeCid}')" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]"><span>💬 متابعة واتساب</span></button>
                                            <button type="button" onclick="switchCompany('${safeCid}'); closeV90AdminControlCenter(); showToast('🏢 تم فتح منشأة: ${esc104(r.facilityName)}');" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]"><span>📂 دخول للمنشأة</span></button>
                                        </div>
                                        <div class="flex flex-wrap items-center gap-1.5">
                                            <button type="button" onclick="toggleFacilityStatusV76('${safeCid}').then(()=>setV90AdminTab('trial_signups'))" class="btn-lux ${r.status === "suspended" ? "btn-emerald-wa" : "btn-dark-lux"} !py-1 !px-3 !text-[11px]"><span>${r.status === "suspended" ? "▶️ تفعيل" : "⏸️ تعليق"}</span></button>
                                        </div>
                                    </div>` : ""}
                                </div>`;
                            }).join("")}
                        </div>
                    `;
                    const srch = document.getElementById("v109TrialSearchInput");
                    if (srch && window._v109TrialSearchQ) {
                        srch.focus();
                        srch.setSelectionRange(srch.value.length, srch.value.length);
                    }
                    return;
                }
            }

            // --- (2) تبويب رؤساء الأقسام وكلمات المرور والصلاحيات الـ 7 ---
            if (v104CurrentTab === "dept_heads") {
                const depts = Object.keys(comp?.departments || {});
                const permDefs = [
                    { k: "addEmp", lbl: "➕ إضافة موظف" },
                    { k: "editEmp", lbl: "✏️ تعديل بيانات" },
                    { k: "finance", lbl: "💰 سلف وخصم" },
                    { k: "leaves", lbl: "🌴 إجازات" },
                    { k: "whatsapp", lbl: "💬 واتساب" },
                    { k: "viewSalary", lbl: "👁️ رؤية الراتب" },
                    { k: "deleteEmp", lbl: "🗑️ حذف موظف" }
                ];
                body.innerHTML = `
                    <div class="p-3 rounded-xl border bg-sky-500/10 border-sky-400/40 font-bold">
                        🔒 أظهر أو عدّل كلمة مرور وصلاحيات أي قسم ثم اضغط <b>«💾 حفظ ومزامنة كلمات المرور والصلاحيات»</b> للحفظ الفوري في الخزنة السحابية.
                    </div>
                    <div class="space-y-3">
                        ${depts.map((dept, idx) => {
                            const pass = comp.deptPasswords?.[dept] || "";
                            const perms = comp.deptPermissions?.[dept] || (typeof defaultDeptPerms !== "undefined" ? defaultDeptPerms : {});
                            const normD = String(dept || "").trim().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").toLowerCase();
                            const isVaultSaved = Boolean(window._v93VaultSyncedDepts?.[comp.id]?.has(normD));
                            const syncPill = isVaultSaved
                                ? `<span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 text-[10px] font-black">🔐 محفوظة بالخزنة</span>`
                                : `<span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-black">⏳ اضغط حفظ لتفعيلها</span>`;
                            const shareLink = `${baseUrl}?${cPrefix}comp=${encodeURIComponent(comp.id)}&dept=${encodeURIComponent(dept)}`;
                            const safeJs = dept.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                            return `
                            <div class="p-3.5 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="flex items-center gap-2"><b class="text-sm font-black text-sky-700">قسم: ${esc104(dept)}</b>${syncPill}</div>
                                    <div class="flex flex-wrap items-center gap-2">
                                        <span class="font-bold">كلمة المرور:</span>
                                        <div class="v104-pass-wrap">
                                            <input type="password" id="v90_apass_${idx}" data-v90-dept-pass="${esc104(dept)}" value="${esc104(pass)}" dir="ltr" class="w-32 num-mono text-center">
                                            <button type="button" onclick="toggleV104PassVisibility('v90_apass_${idx}', this)" class="v104-eye-btn" title="إظهار / إخفاء">👁️</button>
                                            <button type="button" onclick="const i=document.getElementById('v90_apass_${idx}'); if(i){ i.value='d'+Math.floor(100000+Math.random()*900000); i.type='text'; }" class="v104-eye-btn" title="توليد كلمة مرور">🎲</button>
                                        </div>
                                    </div>
                                </div>
                                <div class="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5 pt-2 border-t" style="border-color:var(--border-col);">
                                    ${permDefs.map(pd => `
                                        <label class="flex items-center gap-1.5 p-1.5 rounded-lg border cursor-pointer font-bold text-[11px] ${pd.k === "deleteEmp" ? "text-rose-600" : ""}" style="background:var(--card-bg);border-color:var(--border-col);">
                                            <input type="checkbox" data-v104-perm-dept="${esc104(dept)}" data-v104-perm-key="${pd.k}" ${perms[pd.k] ? "checked" : ""}>
                                            <span>${pd.lbl}</span>
                                        </label>
                                    `).join("")}
                                </div>
                                <div class="flex flex-wrap items-center gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                                    <input type="text" readonly value="${esc104(shareLink)}" class="flex-1 lux-input !h-8 num-mono text-[11px]" dir="ltr">
                                    <button type="button" onclick="copyDeptLink('${shareLink.replace(/'/g, "\\'")}')" class="btn-lux btn-cyan-glass !py-1 !px-3 !text-[11px]"><span>📋 نسخ الرابط</span></button>
                                    <button type="button" onclick="shareDeptLinkWhatsAppV89('${safeJs}','${shareLink.replace(/'/g, "\\'")}',${idx})" class="btn-lux btn-emerald-wa !py-1 !px-3 !text-[11px]"><span>💬 واتساب</span></button>
                                </div>
                            </div>`;
                        }).join("")}
                    </div>
                    <div class="flex justify-end pt-2">
                        <button type="button" onclick="saveV104DeptHeadsAndPerms()" class="btn-lux btn-azure-primary !py-2.5 !px-6"><span>💾 حفظ ومزامنة كلمات المرور والصلاحيات</span></button>
                    </div>
                `;
                return;
            }

            // --- (3) تبويب الهيكل الوظيفي والوحدات والعقود ---
            if (v104CurrentTab === "structure") {
                const depts = Object.keys(comp?.departments || {});
                const mods = comp?.hrModules || { ats: true, ess: true, lnd: true, perf: true };
                const attMode = typeof getFacilityAttendanceModeV77 === "function" ? getFacilityAttendanceModeV77(comp) : (comp?.attendanceMode || "both");
                const fp = comp?.contractFirstParty || (typeof getDefaultFirstPartyV72 === "function" ? getDefaultFirstPartyV72() : {});
                body.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">➕ إضافة قسم رئيسي أو فرعي جديد</h4>
                            <div><label class="block font-bold mb-1">القسم الرئيسي:</label><input type="text" id="v90_st_main" list="existingDeptsList" placeholder="مثال: المطبخ / الصالة / الإدارة" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">القسم الفرعي:</label><input type="text" id="v90_st_sub" placeholder="مثال: مشرف وردية" class="w-full lux-input"></div>
                            <button type="button" onclick="addDeptFromV90Admin()" class="w-full btn-lux btn-azure-primary !py-2"><span>✅ إضافة القسم وحفظه</span></button>
                        </div>

                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">🧩 وحدات المنظومة ونظام الحضور</h4>
                            <div class="grid grid-cols-2 gap-2">
                                <label class="p-2 rounded-lg border flex items-center gap-2 font-bold cursor-pointer" style="background:var(--card-bg);border-color:var(--border-col);"><input type="checkbox" id="v104_mod_ess" ${mods.ess !== false ? "checked" : ""}><span>📲 بوابة الموظف ESS</span></label>
                                <label class="p-2 rounded-lg border flex items-center gap-2 font-bold cursor-pointer" style="background:var(--card-bg);border-color:var(--border-col);"><input type="checkbox" id="v104_mod_perf" ${mods.perf !== false ? "checked" : ""}><span>📈 تقييم الأداء</span></label>
                                <label class="p-2 rounded-lg border flex items-center gap-2 font-bold cursor-pointer" style="background:var(--card-bg);border-color:var(--border-col);"><input type="checkbox" id="v104_mod_ats" ${mods.ats !== false ? "checked" : ""}><span>🎯 التوظيف ATS</span></label>
                                <label class="p-2 rounded-lg border flex items-center gap-2 font-bold cursor-pointer" style="background:var(--card-bg);border-color:var(--border-col);"><input type="checkbox" id="v104_mod_lnd" ${mods.lnd !== false ? "checked" : ""}><span>🎓 التدريب L&amp;D</span></label>
                            </div>
                            <div>
                                <label class="block font-bold mb-1">⏱️ وضع تسجيل الحضور والبصمة للمنشأة:</label>
                                <select id="v104_attMode" class="w-full lux-input font-bold">
                                    <option value="both" ${attMode === "both" ? "selected" : ""}>🔄 مزدوج (جهاز ZKTeco + بطاقات QR)</option>
                                    <option value="zk" ${attMode === "zk" ? "selected" : ""}>🖥️ جهاز بصمة ZKTeco فقط</option>
                                    <option value="qr" ${attMode === "qr" ? "selected" : ""}>📷 بطاقات وماسح دوام QR فقط</option>
                                </select>
                            </div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeV90AdminControlCenter(); openFieldLabelsModal();" class="btn-lux btn-dark-lux !py-1.5 !px-3 !text-xs"><span>✏️ تخصيص مسميات الحقول</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openV87EssPinsModal==='function') openV87EssPinsModal();" class="btn-lux btn-cyan-glass !py-1.5 !px-3 !text-xs"><span>🔢 رموز PIN للموظفين</span></button>
                            </div>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">📜 بيانات الطرف الأول في العقود والإضبارة القانونية (${esc104(comp.name)})</h4>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            <div><label class="block font-bold mb-1">الاسم القانوني للمنشأة:</label><input type="text" id="v104_fp_title" value="${esc104(fp.companyTitle || comp.name || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">اسم الممثل / صاحب العمل:</label><input type="text" id="v104_fp_rep" value="${esc104(fp.representative || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">السجل التجاري / الترخيص:</label><input type="text" id="v104_fp_reg" value="${esc104(fp.commercialReg || "")}" class="w-full lux-input"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">العنوان الرسمي:</label><input type="text" id="v104_fp_addr" value="${esc104(fp.address || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">هاتف المنشأة بالعقد:</label><input type="text" id="v104_fp_phone" value="${esc104(fp.phone || "")}" dir="ltr" class="w-full lux-input num-mono"></div>
                        </div>
                        <div class="flex justify-end">
                            <button type="button" onclick="saveV104ModulesAndContract()" class="btn-lux btn-azure-primary !py-2 !px-6"><span>💾 حفظ الوحدات وبيانات العقود</span></button>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm">📋 الأقسام الحالية في (${esc104(comp.name)}) (${depts.length}):</h4>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            ${depts.map(d => {
                                const subs = comp.departments[d] || [];
                                const cnt = (comp.employees || []).filter(e => e.mainDept === d).length;
                                const safeJs = d.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
                                return `
                                <div class="p-3 rounded-xl border flex items-center justify-between gap-2" style="background:var(--card-bg);border-color:var(--border-col);">
                                    <div>
                                        <b class="text-sm">${esc104(d)}</b> <span class="num-mono opacity-70">(${cnt} موظف)</span>
                                        <div class="text-[10.5px] opacity-75 mt-0.5">${subs.map(esc104).join(" • ")}</div>
                                    </div>
                                    ${cnt === 0 ? `<button type="button" onclick="deleteEmptyDeptV90('${safeJs}')" class="btn-lux btn-crimson-lux !py-1 !px-2.5 !text-[11px]"><span>حذف</span></button>` : ""}
                                </div>`;
                            }).join("")}
                        </div>
                    </div>
                `;
                return;
            }

            // --- (4) تبويب الرواتب والعملات والحضور ---
            if (v104CurrentTab === "payroll_ops") {
                body.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">💱 تحويل العملة الجماعي لمسير الرواتب</h4>
                            <p class="font-bold opacity-80">تحويل جميع الرواتب والسُلف والمكافآت في منشأة (${esc104(comp.name)}) بين الليرة القديمة والجديدة (حذف/إضافة صفرين) تلقائياً:</p>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="if(typeof convertAllPayrollSypCurrency==='function') convertAllPayrollSypCurrency('ل.س جديد')" class="btn-lux btn-azure-primary"><span>💱 تحويل الكل إلى ل.س جديد</span></button>
                                <button type="button" onclick="if(typeof convertAllPayrollSypCurrency==='function') convertAllPayrollSypCurrency('ل.س قديم')" class="btn-lux btn-ocean-royal"><span>💱 تحويل الكل إلى ل.س قديم</span></button>
                            </div>
                        </div>

                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-amber-700">💰 إدارة دورة الرواتب الشهرية والأرشيف</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="resetAllPayrollHoursTo208()" class="btn-lux btn-dark-lux"><span>⏱️ ضبط 208 ساعات للجميع</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openCloseMonthModal==='function') openCloseMonthModal();" class="btn-lux btn-basma-advance"><span>🔒 إغلاق وأرشفة الشهر</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openMonthlyArchivesModal==='function') openMonthlyArchivesModal();" class="btn-lux btn-cyan-glass"><span>🗄️ أرشيف الأشهر السابقة</span></button>
                            </div>
                        </div>

                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-emerald-700">📷 الحضور والبصمة (ZKTeco &amp; QR) والورديات</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openQrAttendanceScannerV77==='function') openQrAttendanceScannerV77();" class="btn-lux btn-emerald-wa"><span>📷 فتح ماسح دوام QR</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof printAllFacilityQrCardsA4V77==='function') printAllFacilityQrCardsA4V77();" class="btn-lux btn-azure-primary"><span>🪪 طباعة بطاقات QR للجميع</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openWeeklyRosterModalV71==='function') openWeeklyRosterModalV71();" class="btn-lux btn-ocean-royal"><span>📅 جدول الورديات الأسبوعي</span></button>
                            </div>
                        </div>

                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">🔗 روابط الخدمة الذاتية والتوظيف للمنشأة</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="if(typeof getEssPortalLinkV87==='function'){ const u=getEssPortalLinkV87(); navigator.clipboard?.writeText(u); showToast('📋 تم نسخ رابط بوابة الموظف ESS'); }" class="btn-lux btn-cyan-glass"><span>📲 نسخ رابط بوابة الموظفين (ESS)</span></button>
                                <button type="button" onclick="if(typeof getPublicApplyLinkV87==='function'){ const u=getPublicApplyLinkV87(); navigator.clipboard?.writeText(u); showToast('📋 تم نسخ رابط التقديم للوظائف'); }" class="btn-lux btn-dark-lux"><span>🎯 نسخ رابط التوظيف العام (ATS)</span></button>
                            </div>
                        </div>
                    </div>
                `;
                return;
            }

            // --- (5) تبويب الهوية والخطوط والمظهر ورابط VIP Demo ---
            if (v104CurrentTab === "branding") {
                const curTheme = document.documentElement.getAttribute("data-theme") || "mist-sky";
                const curFont = pCfg.fontFamily || "'Tajawal', 'Almarai', sans-serif";
                const demoLink = `${baseUrl}?demo=vip`;
                const fonts = [
                    { v: "'Tajawal', 'Almarai', sans-serif", l: "1. خط تجوال (Tajawal — ناعم وعصري)" },
                    { v: "'Cairo', 'Tajawal', sans-serif", l: "2. خط كايرو (Cairo — فخم وهندسي)" },
                    { v: "'Almarai', 'Tajawal', sans-serif", l: "3. خط المراعي (Almarai — رسمي واضح)" },
                    { v: "'IBM Plex Sans Arabic', sans-serif", l: "4. خط IBM Plex العربي (مؤسساتي عالمي)" },
                    { v: "'Readex Pro', 'Tajawal', sans-serif", l: "5. خط ريدكس برو (Readex Pro)" },
                    { v: "'Alexandria', 'Tajawal', sans-serif", l: "6. خط الإسكندرية (Alexandria)" },
                    { v: "'Noto Kufi Arabic', sans-serif", l: "7. خط نوتو كوفي (Noto Kufi)" },
                    { v: "'Changa', 'Tajawal', sans-serif", l: "8. خط تشانغا (Changa)" },
                    { v: "'El Messiri', 'Tajawal', sans-serif", l: "9. خط المسيري (El Messiri)" },
                    { v: "'Amiri', serif", l: "10. خط أميري (Amiri — رسمي فاخر)" },
                    { v: "'Rubik', 'Tajawal', sans-serif", l: "11. خط روبيك (Rubik)" },
                    { v: "'Vazirmatn', 'Tajawal', sans-serif", l: "12. خط وزيرمتن (Vazirmatn)" }
                ];
                body.innerHTML = `
                    <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <h4 class="font-black text-sm text-sky-700">🎨 هوية المنصة والبيانات الرسمية</h4>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div><label class="block font-bold mb-1">اسم المنصة:</label><input type="text" id="v104_br_plat" value="${esc104(pCfg.platformName || "منصة بصمة")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">اسم المالك / المدير:</label><input type="text" id="v104_br_owner" value="${esc104(pCfg.ownerName || OWNER_NAME)}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">رقم الهاتف الرسمي:</label><input type="text" id="v104_br_phone" value="${esc104(pCfg.ownerPhone || OWNER_PHONE)}" dir="ltr" class="w-full lux-input num-mono"></div>
                            <div class="md:col-span-2"><label class="block font-bold mb-1">الوصف الفرعي للمنصة:</label><input type="text" id="v104_br_sub" value="${esc104(pCfg.platformSub || "")}" class="w-full lux-input"></div>
                            <div><label class="block font-bold mb-1">المسمى الوظيفي للمالك:</label><input type="text" id="v104_br_role" value="${esc104(pCfg.ownerRole || OWNER_ROLE)}" class="w-full lux-input"></div>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                            <button type="button" onclick="changeTheme('mist-sky'); setV90AdminTab('branding');" class="v104-theme-card ${curTheme === "mist-sky" ? "is-selected" : ""}">
                                <div class="font-black text-xs">☁️ الأزرق السماوي الضبابي</div>
                                <div class="text-[11px] opacity-75">نهاري مريح للعين (الافتراضي)</div>
                            </button>
                            <button type="button" onclick="changeTheme('midnight-azure'); setV90AdminTab('branding');" class="v104-theme-card ${curTheme === "midnight-azure" ? "is-selected" : ""}">
                                <div class="font-black text-xs">🌊 أزرق منتصف الليل</div>
                                <div class="text-[11px] opacity-75">ليلي فاخر بوهج سماوي</div>
                            </button>
                            <button type="button" onclick="changeTheme('deep-sapphire'); setV90AdminTab('branding');" class="v104-theme-card ${curTheme === "deep-sapphire" ? "is-selected" : ""}">
                                <div class="font-black text-xs">💎 الأزرق الياقوتي الملكي</div>
                                <div class="text-[11px] opacity-75">داكن عميق للعمل المسائي</div>
                            </button>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            <div>
                                <label class="block font-bold mb-1">✒️ الخط الرسمي للمنصة والأقسام (12 خطاً):</label>
                                <select id="v104_br_font" onchange="document.documentElement.style.setProperty('--basma-font', this.value)" class="w-full lux-input font-bold">
                                    ${fonts.map(f => `<option value="${esc104(f.v)}" ${curFont === f.v ? "selected" : ""}>${f.l}</option>`).join("")}
                                </select>
                            </div>
                            <div class="flex flex-wrap items-end gap-3">
                                <label class="inline-flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" id="v104_br_sound" ${pCfg.soundEnabled !== false ? "checked" : ""}><span>🔊 تفعيل أصوات التنبيه</span></label>
                                <label class="inline-flex items-center gap-2 font-bold cursor-pointer"><input type="checkbox" id="v104_br_hideSw" ${pCfg.hideCompanySwitcherForSubUsers !== false ? "checked" : ""}><span>🔒 عزل قائمة المنشآت عن العملاء</span></label>
                            </div>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color:var(--border-col);">
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="document.body.classList.toggle('basma-privacy-blur'); showToast('👁️ تم تبديل وضع إخفاء الأرقام والرواتب')" class="btn-lux btn-dark-lux !py-1.5 !px-3.5"><span>👁️ إخفاء/إظهار الرواتب</span></button>
                                <button type="button" onclick="if(typeof setBasmaMobileViewModeV97==='function') setBasmaMobileViewModeV97(document.body.classList.contains('v97-mobile-table')?'cards':'table')" class="btn-lux btn-cyan-glass !py-1.5 !px-3.5"><span>📱 تبديل عرض الجوال (بطاقات/جدول)</span></button>
                            </div>
                            <button type="button" onclick="saveV104FullBranding()" class="btn-lux btn-azure-primary !py-2 !px-6"><span>💾 حفظ واعتماد الهوية</span></button>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border-2 border-amber-400/70 space-y-2" style="background:var(--card-elevated);">
                        <div class="font-black text-sm text-amber-700">🌟 رابط النسخة التجريبية الحية للعملاء (VIP Demo)</div>
                        <div class="flex flex-wrap items-center gap-2">
                            <input type="text" id="mc_vipDemoLinkInput" readonly value="${esc104(demoLink)}" dir="ltr" class="flex-1 lux-input !h-9 num-mono font-bold">
                            <button type="button" onclick="if(typeof copyVipDemoLinkV61==='function') copyVipDemoLinkV61()" class="btn-lux btn-azure-primary !py-1.5 !px-3.5"><span>📋 نسخ الرابط</span></button>
                            <button type="button" onclick="if(typeof shareVipDemoWhatsAppV61==='function') shareVipDemoWhatsAppV61()" class="btn-lux btn-emerald-wa !py-1.5 !px-3.5"><span>💬 مشاركة واتساب</span></button>
                        </div>
                    </div>
                `;
                return;
            }

            // --- (6) تبويب الأمان وحسابات Supabase Auth ---
            if (v104CurrentTab === "security") {
                const idleVal = typeof getIdleLockMinutesV75 === "function" ? getIdleLockMinutesV75() : 15;
                const comps = Object.values(appData.companies || {});
                body.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-emerald-700">🔐 أمان حسابك وقفل الخمول</h4>
                            <div class="flex flex-wrap items-center gap-3">
                                <label class="inline-flex items-center gap-2 font-bold">
                                    <span>⏱️ قفل تلقائي عند الخمول:</span>
                                    <select onchange="if(typeof setIdleLockMinutesV75==='function') setIdleLockMinutesV75(this.value)" class="lux-input !h-8 !px-2 font-bold">
                                        <option value="5" ${idleVal === 5 ? "selected" : ""}>5 دقائق</option>
                                        <option value="15" ${idleVal === 15 ? "selected" : ""}>15 دقيقة</option>
                                        <option value="30" ${idleVal === 30 ? "selected" : ""}>30 دقيقة</option>
                                        <option value="60" ${idleVal === 60 ? "selected" : ""}>60 دقيقة</option>
                                        <option value="0" ${idleVal === 0 ? "selected" : ""}>معطّل</option>
                                    </select>
                                </label>
                            </div>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="closeV90AdminControlCenter(); openChangePasswordModal();" class="btn-lux btn-azure-primary"><span>🔑 تغيير كلمة مرور حسابي</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openAuditTrailModal==='function') openAuditTrailModal();" class="btn-lux btn-dark-lux"><span>📜 سجل التدقيق والعمليات</span></button>
                            </div>
                        </div>

                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">➕ ربط حساب بريد إلكتروني جديد بصلاحية على السيرفر</h4>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input type="email" id="v75_u_email" placeholder="البريد الإلكتروني..." dir="ltr" class="lux-input !h-9 num-mono">
                                <input type="text" id="v75_u_name" placeholder="الاسم الظاهر (اختياري)" class="lux-input !h-9">
                                <select id="v75_u_role" onchange="const d=document.getElementById('v75_u_dept'); if(d) d.disabled=(this.value!=='dept_head');" class="lux-input !h-9 font-bold">
                                    <option value="hr">🛡️ مدير HR (منشأة أو مالك)</option>
                                    <option value="dept_head">👥 رئيس قسم</option>
                                </select>
                                <select id="v75_u_comp" onchange="if(typeof refreshV75RoleDeptPicker==='function') refreshV75RoleDeptPicker()" class="lux-input !h-9 font-bold">
                                    <option value="">كل المنشآت (مالك)</option>
                                    ${comps.map(c => `<option value="${esc104(c.id)}">${esc104(c.name)}</option>`).join("")}
                                </select>
                                <select id="v75_u_dept" disabled class="sm:col-span-2 lux-input !h-9 font-bold"><option value="">— القسم (لحساب رئيس القسم فقط) —</option></select>
                            </div>
                            <div class="flex justify-end">
                                <button type="button" onclick="if(typeof assignServerUserRoleV75==='function') assignServerUserRoleV75()" class="btn-lux btn-emerald-wa !py-1.5 !px-5"><span>✅ اعتماد وربط الحساب</span></button>
                            </div>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-2.5" style="background:var(--card-elevated);border-color:var(--border-col);">
                        <div class="flex items-center justify-between">
                            <h4 class="font-black text-sm text-sky-700">🛡️ حسابات Supabase Auth المرتبطة حالياً على السيرفر</h4>
                            <button type="button" onclick="if(typeof loadServerUsersPanelV75==='function') loadServerUsersPanelV75()" class="btn-lux btn-dark-lux !py-1 !px-3 !text-[11px]"><span>🔄 تحديث القائمة</span></button>
                        </div>
                        <div id="v75ServerUsersList" class="space-y-1.5">جاري جلب الحسابات...</div>
                    </div>
                `;
                setTimeout(() => { if (typeof window.loadServerUsersPanelV75 === "function") window.loadServerUsersPanelV75(); }, 40);
                return;
            }

            // --- (7) تبويب السحابة والنسخ والبيانات ---
            if (v104CurrentTab === "data") {
                body.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">☁️ المزامنة السحابية ونسخ Supabase</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="pullFromCloud(true)" class="btn-lux btn-azure-primary"><span>🔄 سحب أحدث البيانات</span></button>
                                <button type="button" onclick="pushToCloud(false, true)" class="btn-lux btn-ocean-royal"><span>☁️ رفع وحفظ فوري</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openV95SyncCenterModal==='function') openV95SyncCenterModal();" class="btn-lux btn-cyan-glass"><span>🛡️ مركز حالة المزامنة</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openSupabaseBackupsModal==='function') openSupabaseBackupsModal();" class="btn-lux btn-dark-lux"><span>🕰️ نسخ Supabase الاحتياطية</span></button>
                                <button type="button" onclick="if(typeof saveSupabaseBackupSnapshot==='function') saveSupabaseBackupSnapshot(true)" class="btn-lux btn-emerald-wa"><span>💾 حفظ لقطة سحابية الآن</span></button>
                            </div>
                        </div>

                        <div class="p-4 rounded-xl border space-y-3" style="background:var(--card-elevated);border-color:var(--border-col);">
                            <h4 class="font-black text-sm text-sky-700">📦 النسخ الاحتياطي الملفّي (JSON / Excel) والتنظيف</h4>
                            <div class="flex flex-wrap gap-2">
                                <button type="button" onclick="if(typeof downloadInstantJsonBackupV95==='function') downloadInstantJsonBackupV95(); else if(typeof exportFullBasmaBackup==='function') exportFullBasmaBackup();" class="btn-lux btn-ocean-royal"><span>💾 تحميل نسخة JSON</span></button>
                                <label class="btn-lux btn-dark-lux cursor-pointer"><span>📂 استعادة نسخة JSON</span><input type="file" accept=".json,application/json" class="hidden" onchange="if(typeof restoreFromJsonBackupFileV95==='function') restoreFromJsonBackupFileV95(event)"></label>
                                <button type="button" onclick="exportStyledDatabaseExcel()" class="btn-lux btn-emerald-wa"><span>📊 تصدير Excel كامل</span></button>
                                <button type="button" onclick="closeV90AdminControlCenter(); if(typeof openV102DuplicateCleanerModal==='function') openV102DuplicateCleanerModal();" class="btn-lux btn-basma-advance"><span>🧹 فحص ودمج المكرّرين</span></button>
                            </div>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-3 border-rose-400/50 bg-rose-500/5">
                        <h4 class="font-black text-sm text-rose-700">⚠️ منطقة الإجراءات الحساسة</h4>
                        <p class="opacity-80 font-bold">تصفير سجلات الموظفين للمنشأة الحالية فقط (يتطلب كلمة مرور حسابك وتأكيد مزدوج):</p>
                        <button type="button" onclick="closeV90AdminControlCenter(); openFactoryResetModal();" class="btn-lux btn-crimson-lux"><span>⚠️ تصفير المنشأة الحالية</span></button>
                    </div>
                `;
                return;
            }
        }

        // ==================== 5) تغليف openV90AdminControlCenter و setV90AdminTab بسلاسة مع الحفاظ على promo_cms ====================
        const _v104OrigOpenAdmin = window.openV90AdminControlCenter;
        const _v104OrigSetTab = window.setV90AdminTab;

        if (typeof _v104OrigOpenAdmin === "function") {
            window.openV90AdminControlCenter = function(tabKey) {
                if (sessionRole === "dept_head") return;
                const defaultTab = isOwnerV104() ? "facilities" : "dept_heads";
                v104CurrentTab = tabKey || defaultTab;
                const res = _v104OrigOpenAdmin.call(this, v104CurrentTab);
                upgradeAdminHeaderAndTabsV104();
                window.setV90AdminTab(v104CurrentTab);
                return res;
            };
            window.openV90AdminControlPanel = window.openV90AdminControlCenter;
            window.openBasmaMasterControl = function() {
                window.openV90AdminControlCenter(isOwnerV104() ? "facilities" : "dept_heads");
            };
        }

        if (typeof _v104OrigSetTab === "function") {
            window.setV90AdminTab = function(tabKey) {
                v104CurrentTab = tabKey || (isOwnerV104() ? "facilities" : "dept_heads");
                upgradeAdminHeaderAndTabsV104();
                document.querySelectorAll("[data-v90-atab]").forEach(b => {
                    b.classList.toggle("is-active", b.getAttribute("data-v90-atab") === v104CurrentTab);
                });

                if (v104CurrentTab === "promo_cms") {
                    return _v104OrigSetTab.call(this, "promo_cms");
                }

                renderSuperAdminTabBodyV104();

                if (v104CurrentTab === "facilities" && isOwnerV104()) {
                    window.fetchFacilityPasswordsFromVaultV104().then(r => {
                        if (r.ok && v104CurrentTab === "facilities" && document.getElementById("v90AdminControlModal")?.classList.contains("open")) {
                            renderSuperAdminTabBodyV104();
                        }
                    });
                } else if (v104CurrentTab === "trial_signups" && isOwnerV104()) {
                    window.fetchTrialSignupsFromServerV109().then(() => {
                        if (v104CurrentTab === "trial_signups" && document.getElementById("v90AdminControlModal")?.classList.contains("open")) {
                            renderSuperAdminTabBodyV104();
                        }
                    });
                } else if (v104CurrentTab === "dept_heads" && typeof window.fetchDeptPasswordsFromVaultV93 === "function") {
                    const comp = curComp();
                    window.fetchDeptPasswordsFromVaultV93(comp).then(r => {
                        if (r.ok && v104CurrentTab === "dept_heads" && document.getElementById("v90AdminControlModal")?.classList.contains("open")) {
                            renderSuperAdminTabBodyV104();
                        }
                    });
                }
            };
        }

        // سحب أولي صامت لخزنة كلمات مرور المنشآت للمالك بعد تسجيل الدخول
        setTimeout(() => {
            if (isLoggedIn && isOwnerV104()) {
                window.fetchFacilityPasswordsFromVaultV104();
                window.fetchTrialSignupsFromServerV109();
            }
        }, 1200);
    } catch (err) {
        console.error("[Basma v104 Super Admin Center warning]", err);
    }
})();
