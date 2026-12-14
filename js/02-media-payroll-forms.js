// ==================== 02. IndexedDB، معالجة صور الهوية HD، السلف، الإجازات، بوابة القسم، واستيراد إكسل ====================
const ANNUAL_PAID_LEAVE_DAYS = 15;
    const HOURS_PER_LEAVE_DAY = 8;

    const defaultDeptPerms = {
        addEmp: true, editEmp: true, finance: true, leaves: true, whatsapp: true, deleteEmp: false, viewSalary: true
    };

    // ==================== 1. قاعدة بيانات IndexedDB عالية الدقة (Full HD) للصور ====================
    const IDB_NAME = "BasmaHR_HDMedia_DB";
    const IDB_STORE = "emp_media";

    function openMediaDB() {
        return new Promise((resolve) => {
            if (!window.indexedDB) return resolve(null);
            const req = indexedDB.open(IDB_NAME, 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE, { keyPath: "key" });
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
        });
    }

    async function saveMediaToDB(compId, empId, type, dataUrl) {
        const db = await openMediaDB();
        if (!db) return;
        return new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, "readwrite");
            tx.objectStore(IDB_STORE).put({ key: `${compId}_${empId}_${type}`, dataUrl: dataUrl || "" });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
        });
    }

    async function getMediaFromDB(compId, empId, type) {
        const db = await openMediaDB();
        if (!db) return "";
        return new Promise((resolve) => {
            const tx = db.transaction(IDB_STORE, "readonly");
            const req = tx.objectStore(IDB_STORE).get(`${compId}_${empId}_${type}`);
            req.onsuccess = () => resolve(req.result ? req.result.dataUrl : "");
            req.onerror = () => resolve("");
        });
    }

    // ==================== 2. محرك معالجة صور الهوية الاحترافي (دقة عالية HD + قص تلقائي + تعديل الاتجاه + تدوير يدوي) ====================
    function loadImgAsync(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    }

    // حفظ الصورة بدقة عالية جداً (1600px للهوية بجودة 0.92، و 700px للصورة الشخصية)
    async function readHighResImageFile(file, isIdCard = true) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (ev) => {
                try {
                    const img = await loadImgAsync(ev.target.result);
                    const maxDim = isIdCard ? 1600 : 720;
                    let w = img.width, h = img.height;
                    if (Math.max(w, h) > maxDim) {
                        const scale = maxDim / Math.max(w, h);
                        w = Math.round(w * scale);
                        h = Math.round(h * scale);
                    }
                    const canvas = document.createElement("canvas");
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext("2d");
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = "high";
                    ctx.fillStyle = "#ffffff";
                    ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL("image/jpeg", isIdCard ? 0.92 : 0.88));
                } catch (e) { reject(e); }
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    // تدوير صورة 90 درجة مع الحفاظ على الدقة الكاملة
    async function rotateImage90(srcDataUrl) {
        if (!srcDataUrl) return "";
        const img = await loadImgAsync(srcDataUrl);
        const canvas = document.createElement("canvas");
        canvas.width = img.height;
        canvas.height = img.width;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        return canvas.toDataURL("image/jpeg", 0.94);
    }

    // قص تلقائي ذكي للزوائد + تعديل الاتجاه أفقياً (Landscape) + تحسين وضوح الألوان (أو أبيض وأسود اختياري)
    async function smartCropAndOrientIDCard(srcDataUrl, { autoCrop = true, forceLandscape = true, blackAndWhite = false } = {}) {
        if (!srcDataUrl) return "";
        try {
            const img = await loadImgAsync(srcDataUrl);
            const w = img.width, h = img.height;

            const workCanvas = document.createElement("canvas");
            workCanvas.width = w;
            workCanvas.height = h;
            const wCtx = workCanvas.getContext("2d", { willReadFrequently: true });
            wCtx.imageSmoothingEnabled = true;
            wCtx.imageSmoothingQuality = "high";
            wCtx.fillStyle = "#ffffff";
            wCtx.fillRect(0, 0, w, h);
            wCtx.drawImage(img, 0, 0);

            let cropX = 0, cropY = 0, cropW = w, cropH = h;

            if (autoCrop && w > 120 && h > 120) {
                // مسح مصغّر سريع لاكتشاف حدود البطاقة بدقة بدون التأثر بالنقاط العشوائية
                const scanScale = Math.min(1, 420 / Math.max(w, h));
                const sw = Math.max(40, Math.round(w * scanScale));
                const sh = Math.max(40, Math.round(h * scanScale));
                const sCanvas = document.createElement("canvas");
                sCanvas.width = sw;
                sCanvas.height = sh;
                const sCtx = sCanvas.getContext("2d", { willReadFrequently: true });
                sCtx.drawImage(workCanvas, 0, 0, sw, sh);
                const data = sCtx.getImageData(0, 0, sw, sh).data;

                const getPx = (x, y) => {
                    const idx = (y * sw + x) * 4;
                    return [data[idx], data[idx + 1], data[idx + 2]];
                };

                // أخذ عينات من الزوايا والحواف لتحديد لون الخلفية
                const samples = [
                    getPx(2, 2), getPx(sw - 3, 2), getPx(2, sh - 3), getPx(sw - 3, sh - 3),
                    getPx(Math.floor(sw / 2), 2), getPx(Math.floor(sw / 2), sh - 3),
                    getPx(2, Math.floor(sh / 2)), getPx(sw - 3, Math.floor(sh / 2))
                ];
                let bgR = 0, bgG = 0, bgB = 0;
                samples.forEach(s => { bgR += s[0]; bgG += s[1]; bgB += s[2]; });
                bgR /= samples.length; bgG /= samples.length; bgB /= samples.length;

                // التأكد أن الخلفية متجانسة نسبياً حول الحواف قبل القص
                let borderVariance = 0;
                samples.forEach(s => {
                    borderVariance += Math.abs(s[0] - bgR) + Math.abs(s[1] - bgG) + Math.abs(s[2] - bgB);
                });
                borderVariance /= samples.length;

                if (borderVariance < 110) {
                    const threshold = Math.max(48, Math.min(90, borderVariance * 1.4 + 45));
                    const rowCounts = new Uint16Array(sh);
                    const colCounts = new Uint16Array(sw);

                    for (let y = 0; y < sh; y++) {
                        for (let x = 0; x < sw; x++) {
                            const [r, g, b] = getPx(x, y);
                            if (Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB) > threshold) {
                                rowCounts[y]++;
                                colCounts[x]++;
                            }
                        }
                    }

                    // الصف/العمود يُعتبر جزءاً من الهوية إذا احتوى على 8% على الأقل من النقاط المختلفة عن الخلفية
                    const minRowPx = Math.max(6, Math.floor(sw * 0.08));
                    const minColPx = Math.max(6, Math.floor(sh * 0.08));

                    let top = 0, bottom = sh - 1, left = 0, right = sw - 1;
                    while (top < sh && rowCounts[top] < minRowPx) top++;
                    while (bottom > top && rowCounts[bottom] < minRowPx) bottom--;
                    while (left < sw && colCounts[left] < minColPx) left++;
                    while (right > left && colCounts[right] < minColPx) right--;

                    const detectedW = (right - left) / scanScale;
                    const detectedH = (bottom - top) / scanScale;

                    // اعتماد القص فقط إذا كان يمثل بطاقة منطقية (بين 28% و 97% من الأبعاد)
                    if (detectedW > w * 0.28 && detectedH > h * 0.28 && (detectedW < w * 0.97 || detectedH < h * 0.97)) {
                        const padX = Math.round(detectedW * 0.012);
                        const padY = Math.round(detectedH * 0.012);
                        cropX = Math.max(0, Math.round(left / scanScale) - padX);
                        cropY = Math.max(0, Math.round(top / scanScale) - padY);
                        cropW = Math.min(w - cropX, Math.round(detectedW) + padX * 2);
                        cropH = Math.min(h - cropY, Math.round(detectedH) + padY * 2);
                    }
                }
            }

            // تعديل الاتجاه تلقائياً: إذا كانت الهوية مصوّرة عمودياً (الارتفاع أكبر من العرض)، ندورها 90° لتصبح أفقية احترافية
            const needRotate = forceLandscape && (cropH > cropW * 1.08);
            const finalW = needRotate ? cropH : cropW;
            const finalH = needRotate ? cropW : cropH;

            const outCanvas = document.createElement("canvas");
            outCanvas.width = finalW;
            outCanvas.height = finalH;
            const oCtx = outCanvas.getContext("2d", { willReadFrequently: true });
            oCtx.imageSmoothingEnabled = true;
            oCtx.imageSmoothingQuality = "high";
            oCtx.fillStyle = "#ffffff";
            oCtx.fillRect(0, 0, finalW, finalH);

            if (needRotate) {
                oCtx.save();
                oCtx.translate(finalW / 2, finalH / 2);
                oCtx.rotate(-Math.PI / 2);
                oCtx.drawImage(workCanvas, cropX, cropY, cropW, cropH, -cropW / 2, -cropH / 2, cropW, cropH);
                oCtx.restore();
            } else {
                oCtx.drawImage(workCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            }

            // تحسين الوضوح (ملوّن عالي الدقة افتراضياً، أو أبيض وأسود عند الطلب)
            const imgData = oCtx.getImageData(0, 0, finalW, finalH);
            const d = imgData.data;
            if (blackAndWhite) {
                for (let i = 0; i < d.length; i += 4) {
                    let g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                    g = Math.max(0, Math.min(255, (g - 128) * 1.24 + 132));
                    d[i] = d[i + 1] = d[i + 2] = g;
                }
            } else {
                // تعزيز خفيف جداً للوضوح والألوان الطبيعية لتبدو كمسح ضوئي احترافي
                const contrast = 1.07;
                const bright = 4;
                for (let i = 0; i < d.length; i += 4) {
                    d[i] = Math.max(0, Math.min(255, (d[i] - 128) * contrast + 128 + bright));
                    d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - 128) * contrast + 128 + bright));
                    d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - 128) * contrast + 128 + bright));
                }
            }
            oCtx.putImageData(imgData, 0, 0);
            return outCanvas.toDataURL("image/jpeg", 0.94);
        } catch (err) {
            return srcDataUrl;
        }
    }

    // ==================== 3. سلامة البيانات والتهيئة الشاملة ====================
    function ensureDataIntegrity() {
        if (!appData.platformConfig) {
            appData.platformConfig = {
                platformName: "منصة بصمة",
                platformSub: "المنظومة الذكية لإدارة الموارد البشرية والرواتب",
                ownerName: "علاء الدين العبود",
                ownerRole: "مدير الموارد البشرية (HR) — مالك المنصة",
                ownerPhone: "0997811005",
                fontFamily: "'Tajawal', 'Almarai', sans-serif",
                soundEnabled: true,
                hideCompanySwitcherForSubUsers: true
            };
        }
        if (!Array.isArray(appData.customEmployeeFieldDefs)) appData.customEmployeeFieldDefs = [];
        if (!appData.updatedAt) appData.updatedAt = 0;
        if (!["mist-sky", "midnight-azure"].includes(appData.theme)) appData.theme = "mist-sky";

        Object.values(appData.companies || {}).forEach(comp => {
            if (!comp.loginUser) comp.loginUser = comp.name.split("(")[0].trim();
            if (!comp.facilityPass) comp.facilityPass = appData.adminPass || "2026";
            if (!comp.deptPermissions) comp.deptPermissions = {};
            if (!comp.deptPasswords) comp.deptPasswords = {};
            Object.keys(comp.departments || {}).forEach((d, idx) => {
                if (!comp.deptPermissions[d]) comp.deptPermissions[d] = { ...defaultDeptPerms };
                if (!comp.deptPasswords[d]) comp.deptPasswords[d] = `dept${idx + 1}2026`;
            });
            (comp.employees || []).forEach(emp => {
                if (!emp.gender) emp.gender = "ذكر";
                if (!emp.maritalStatus) emp.maritalStatus = "عازب";
                if (!emp.calcMode) emp.calcMode = "ساعات";
                if (emp.workHours === undefined) emp.workHours = 208;
                if (emp.workDays === undefined) emp.workDays = 30;
                if (emp.extraOvertime === undefined) emp.extraOvertime = 0;
                if (emp.absenceUnits === undefined) emp.absenceUnits = 0;
                if (emp.bonus === undefined) emp.bonus = 0;
                if (emp.deductions === undefined) emp.deductions = 0;
                if (emp.justifiedLeaveDays === undefined) emp.justifiedLeaveDays = 0;
                if (emp.biometricRegistered === undefined) emp.biometricRegistered = true;
                if (emp.personalImg === undefined) emp.personalImg = "";
                if (emp.idFrontImg === undefined) emp.idFrontImg = "";
                if (emp.idBackImg === undefined) emp.idBackImg = "";
                if (!Array.isArray(emp.leaveLogs)) emp.leaveLogs = [];
                if (!Array.isArray(emp.financeLogs)) emp.financeLogs = [];
                if (!emp.extraInfo || typeof emp.extraInfo !== "object") emp.extraInfo = {};
            });
        });
    }
    ensureDataIntegrity();

    // ==================== 3.B محرك الصوت التفاعلي (موسيقى الترحيب + نقرات الأزرار + وميض اللمس) ====================
    let basmaAudioCtx = null;
    let hasPlayedStartupWelcome = false;
    function getBasmaAudioCtx() {
        if (!basmaAudioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) basmaAudioCtx = new AC();
        }
        if (basmaAudioCtx && basmaAudioCtx.state === "suspended") {
            basmaAudioCtx.resume().catch(() => {});
        }
        return basmaAudioCtx;
    }

    window.playBasmaWelcomeMusic = function(force = false) {
        if (!force && appData.platformConfig?.soundEnabled === false) return;
        try {
            const ctx = getBasmaAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            // خلفية هارمونية ناعمة
            [261.63, 329.63, 392.00, 523.25].forEach(f => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "sine";
                osc.frequency.setValueAtTime(f, now);
                g.gain.setValueAtTime(0.001, now);
                g.gain.linearRampToValueAtTime(0.035, now + 0.3);
                g.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(now); osc.stop(now + 2.3);
            });
            // نغمات ترحيبية متصاعدة
            const notes = [
                { freq: 523.25, t: 0.05, d: 0.45 },
                { freq: 659.25, t: 0.20, d: 0.45 },
                { freq: 783.99, t: 0.35, d: 0.55 },
                { freq: 1046.50, t: 0.52, d: 1.05 },
                { freq: 1318.51, t: 0.72, d: 1.15 }
            ];
            notes.forEach(n => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = "triangle";
                osc.frequency.setValueAtTime(n.freq, now + n.t);
                g.gain.setValueAtTime(0.001, now + n.t);
                g.gain.linearRampToValueAtTime(0.09, now + n.t + 0.03);
                g.gain.exponentialRampToValueAtTime(0.0008, now + n.t + n.d);
                osc.connect(g); g.connect(ctx.destination);
                osc.start(now + n.t); osc.stop(now + n.t + n.d + 0.05);
            });
        } catch (e) {}
    };

    window.playBasmaClickSound = function() {
        if (appData.platformConfig?.soundEnabled === false) return;
        try {
            const ctx = getBasmaAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.exponentialRampToValueAtTime(1320, now + 0.05);
            g.gain.setValueAtTime(0.09, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now); osc.stop(now + 0.065);
        } catch (e) {}
    };

    let lastHoverTime = 0;
    window.playBasmaHoverSound = function() {
        if (appData.platformConfig?.soundEnabled === false) return;
        const nowMs = Date.now();
        if (nowMs - lastHoverTime < 85) return;
        lastHoverTime = nowMs;
        try {
            const ctx = getBasmaAudioCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(1480, now);
            osc.frequency.exponentialRampToValueAtTime(1860, now + 0.022);
            g.gain.setValueAtTime(0.018, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
            osc.connect(g); g.connect(ctx.destination);
            osc.start(now); osc.stop(now + 0.03);
        } catch (e) {}
    };

    window.toggleBasmaSound = function() {
        appData.platformConfig.soundEnabled = !(appData.platformConfig.soundEnabled !== false);
        safeSaveAppDataToLocalStorage();
        const btn = document.getElementById("btnBasmaSoundToggle");
        if (btn) btn.innerHTML = appData.platformConfig.soundEnabled ? `<span>🔊 الصوت: مفعل</span>` : `<span>🔇 الصوت: مكتوم</span>`;
        if (appData.platformConfig.soundEnabled) playBasmaWelcomeMusic(true);
    };

    document.addEventListener("click", (e) => {
        if (!hasPlayedStartupWelcome && !isLoggedIn) {
            hasPlayedStartupWelcome = true;
            playBasmaWelcomeMusic();
        }
        if (e.target.closest("button, a, .nav-tab, .sort-pill-btn, .date-chip, select, .lux-card-hover")) {
            playBasmaClickSound();
        }
    }, true);

    let lastHoveredEl = null;
    document.addEventListener("mouseover", (e) => {
        const el = e.target.closest("button, .nav-tab, .sort-pill-btn, .btn-basma-wa-inline");
        if (el && el !== lastHoveredEl) {
            lastHoveredEl = el;
            playBasmaHoverSound();
        }
    }, true);

    // موجة التفاعل الضوئية عند الضغط على أي زر
    document.addEventListener("pointerdown", (e) => {
        const btn = e.target.closest("button, .btn-lux, .nav-tab, .btn-basma-advance, .btn-basma-leave, .btn-basma-holo-card, .btn-basma-wa-inline, .sort-pill-btn");
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const ripple = document.createElement("span");
        ripple.className = "basma-click-ripple";
        ripple.style.left = `${e.clientX - rect.left}px`;
        ripple.style.top = `${e.clientY - rect.top}px`;
        if (getComputedStyle(btn).position === "static") btn.style.position = "relative";
        btn.style.overflow = "hidden";
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 580);
    });

    let isMasterOwnerSession = false;
    let dhActiveSubView = "list";
    let lastUserKeystrokeTime = 0;
    let selectedFinType = "سلفة";
    let selectedLeaveMode = "يومي";
    let currentSortField = "id";
    let currentSortAsc = true;
    let tempPersonalData = "";
    let tempIdFrontData = "";
    let tempIdBackData = "";

    document.addEventListener("keydown", () => { lastUserKeystrokeTime = Date.now(); }, { passive: true });

    const BASMA_OVAL_FP_SVG = `
    <svg viewBox="0 0 56 72" class="w-10 h-13" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="ovalFpSilverGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#fbbf24"/>
                <stop offset="50%" stop-color="#ffffff"/>
                <stop offset="100%" stop-color="#38bdf8"/>
            </linearGradient>
        </defs>
        <path class="oval-fp-base" d="M10 34 C10 17, 46 17, 46 34 C46 47, 42 57, 36 64"/>
        <path class="oval-fp-base" d="M14 54 C11.5 48, 10 41, 10 34"/>
        <path class="oval-fp-base" d="M15 35 C15 22, 41 22, 41 35 C41 46, 37.5 55, 31 63"/>
        <path class="oval-fp-base" d="M19 59 C16 52, 15 44, 15 35"/>
        <path class="oval-fp-base" d="M20 36 C20 27, 36 27, 36 36 C36 45, 33 53, 26 61"/>
        <path class="oval-fp-base" d="M25 37 C25 32, 31 32, 31 37 C31 44, 29 50, 24 56"/>
        <path class="oval-fp-base" d="M28 36 V49"/>
        <path class="oval-fp-glow" d="M10 34 C10 17, 46 17, 46 34 C46 47, 42 57, 36 64"/>
        <path class="oval-fp-glow d1" d="M15 35 C15 22, 41 22, 41 35 C41 46, 37.5 55, 31 63"/>
        <path class="oval-fp-glow d2" d="M20 36 C20 27, 36 27, 36 36 C36 45, 33 53, 26 61"/>
        <path class="oval-fp-glow d3" d="M25 37 C25 32, 31 32, 31 37 C31 44, 29 50, 24 56"/>
    </svg>`;

    function injectBackgroundWatermark() {
        if (!document.getElementById("basmaBgWatermark")) {
            const wm = document.createElement("div");
            wm.id = "basmaBgWatermark";
            wm.innerHTML = BASMA_OVAL_FP_SVG;
            document.body.prepend(wm);
        }
    }

    // ==================== 4. الحفظ الآمن والمزامنة الفورية ====================
    function safeSaveAppDataToLocalStorage() {
        try {
            /* cloud-only: no localStorage */
        } catch (quotaErr) {
            // إذا امتلأ localStorage بسبب كثرة صور الهويات، نحفظ الصور في IndexedDB ونحفظ نسخة خفيفة في localStorage
            const lightCopy = JSON.parse(JSON.stringify(appData));
            Object.values(lightCopy.companies || {}).forEach(c => {
                (c.employees || []).forEach(e => {
                    if (e.idFrontImg && e.idFrontImg.length > 2000) e.idFrontImg = "__IDB__";
                    if (e.idBackImg && e.idBackImg.length > 2000) e.idBackImg = "__IDB__";
                    if (e.personalImg && e.personalImg.length > 2000) e.personalImg = "__IDB__";
                });
            });
            try { localStorage.setItem(BASMA_STORAGE_KEY, JSON.stringify(lightCopy)); } catch (e) {}
        }
    }

    const syncChannel = ("BroadcastChannel" in window) ? new BroadcastChannel("basma_hr_live_sync") : null;
    if (syncChannel) {
        syncChannel.onmessage = (ev) => {
            if (ev.data && ev.data.type === "SYNC_UPDATE") reloadFromLocalStorageIfNewer(true);
        };
    }
    window.addEventListener("storage", (e) => {
        if (e.key === BASMA_STORAGE_KEY) reloadFromLocalStorageIfNewer(true);
    });

    function reloadFromLocalStorageIfNewer(checkAlerts = false) {
        try {
            const raw = localStorage.getItem(BASMA_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.companies) return;
            const prevUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
            appData = parsed;
            ensureDataIntegrity();
            if (isLoggedIn) {
                const newUnread = (curComp()?.hrAlerts || []).filter(a => !a.read).length;
                if (checkAlerts && sessionRole === "hr" && newUnread > prevUnread) {
                    playAlertAlarmSound();
                    const latest = curComp().hrAlerts[0];
                    if (latest) showToast(`🔔 تنبيه فوري: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                }
                if (Date.now() - lastUserKeystrokeTime > 2500) renderAllViews();
                else renderAlertsUI();
            }
        } catch (err) {}
    }

    window.persistData = async function() {
        appData.updatedAt = Date.now();
        safeSaveAppDataToLocalStorage();
        if (syncChannel) syncChannel.postMessage({ type: "SYNC_UPDATE", updatedAt: appData.updatedAt });
        renderAllViews();
        const activeHandle = excelHandles[appData.activeCompanyId];
        if (activeHandle) syncStyledWorkbookToHandle(activeHandle).catch(() => {});
        await pushToCloud(true);
    };

    window.pushToCloud = async function(silent = true) {
        const url = getActiveCloudEndpoint();
        if (!url || curComp().autoSync === false) return;
        try {
            const isAppsScript = url.includes("script.google.com");
            await fetch(url, {
                method: "POST",
                mode: isAppsScript ? "no-cors" : "cors",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    updatedAt: Number(appData.updatedAt) || 0,
            isDefaultSeed: Boolean(appData.isDefaultSeed),
                    theme: appData.theme,
                    adminPass: appData.adminPass,
                    fieldLabels: appData.fieldLabels,
                    platformConfig: appData.platformConfig,
                    customEmployeeFieldDefs: appData.customEmployeeFieldDefs,
                    companies: appData.companies,
                    companyId: curComp().id,
                    employees: curComp().employees,
                    hrAlerts: curComp().hrAlerts || [],
                    deptPasswords: curComp().deptPasswords || {},
                    deptPermissions: curComp().deptPermissions || {}
                })
            });
            if (!silent) showToast("☁️ تمت مزامنة البيانات بنجاح");
        } catch (err) {
            if (!silent) showToast("💾 تم الحفظ محلياً");
        }
    };

    window.pullFromCloud = async function(showFeedback = false) {
        reloadFromLocalStorageIfNewer(true);
        const url = getActiveCloudEndpoint();
        if (!url) return;
        try {
            const sep = url.includes("?") ? "&" : "?";
            const res = await fetch(`${url}${sep}t=${Date.now()}`, { method: "GET", cache: "no-store" });
            if (!res.ok) return;
            const json = await res.json();
            if (!json || json.empty) { await pushToCloud(true); return; }
            if (json.companies) {
                const remoteTime = Number(json.updatedAt) || 0;
                const localTime = Number(appData.updatedAt) || 0;
                if (remoteTime >= localTime || showFeedback) {
                    const prevUnread = (curComp().hrAlerts || []).filter(a => !a.read).length;
                    appData.companies = json.companies;
                    if (json.theme) appData.theme = json.theme;
                    if (json.adminPass) appData.adminPass = json.adminPass;
                    if (json.fieldLabels) appData.fieldLabels = json.fieldLabels;
                    if (json.platformConfig) appData.platformConfig = json.platformConfig;
                    if (json.customEmployeeFieldDefs) appData.customEmployeeFieldDefs = json.customEmployeeFieldDefs;
                    appData.updatedAt = remoteTime || Date.now();
                    ensureDataIntegrity();
                    safeSaveAppDataToLocalStorage();
                    const newUnread = (curComp().hrAlerts || []).filter(a => !a.read).length;
                    if (isLoggedIn) {
                        if (Date.now() - lastUserKeystrokeTime > 2500 || showFeedback) renderAllViews();
                        if (sessionRole === "hr" && newUnread > prevUnread) {
                            playAlertAlarmSound();
                            const latest = curComp().hrAlerts[0];
                            if (latest) showToast(`🔔 تنبيه جديد: قسم (${latest.dept}) — (${latest.action}) للموظف (${latest.empName})`);
                        }
                    }
                }
                if (showFeedback) showToast("☁️ تمت المزامنة الفورية بنجاح");
            }
        } catch (err) {
            if (showFeedback) showToast("💾 تمت المزامنة عبر التخزين المحلي");
        }
    };

    // ==================== 5. قفل تصفير المنشأة عن الأقسام وإصلاح إغلاق التنبيهات ====================
    const origOpenReset = window.openFactoryResetModal;
    window.openFactoryResetModal = function() {
        if (sessionRole === "dept_head" || urlLockedDept) {
            alert("⛔ غير مسموح لرؤساء الأقسام بتصفير بيانات المنشأة!");
            return;
        }
        if (origOpenReset) origOpenReset();
    };
    const origExecReset = window.executeFactoryReset;
    window.executeFactoryReset = async function() {
        if (sessionRole === "dept_head" || urlLockedDept) return;
        if (origExecReset) await origExecReset();
    };
    window.closeAlertsModal = function() {
        const modal = document.getElementById("alertsModal");
        if (modal) { modal.classList.add("hidden"); modal.classList.remove("flex"); }
        (curComp().hrAlerts || []).forEach(a => a.read = true);
        renderAlertsUI();
        persistData().catch(() => {});
    };

    // ==================== 6. محرك الرواتب المزدوج (208 ساعة / 30 يوم) + إجازات مبررة 15 يوماً ====================
    window.calculateEmployeePayroll = function(emp) {
        const base = Number(emp.salary) || 0;
        const calcMode = emp.calcMode === "أيام" ? "أيام" : "ساعات";
        const standardUnits = calcMode === "أيام" ? 30 : 208;
        const unitLabel = calcMode === "أيام" ? "يوم" : "ساعة";
        const unitRate = base / standardUnits;
        const overtimeRate = unitRate * 1.5;
        const dailySalaryRate = base / 30;

        const workedUnits = calcMode === "أيام"
            ? (emp.workDays !== undefined && emp.workDays !== "" ? Number(emp.workDays) : 30)
            : (emp.workHours !== undefined && emp.workHours !== "" ? Number(emp.workHours) : 208);

        const bonus = Number(emp.bonus) || 0;
        const manualDed = Number(emp.deductions) || 0;

        const usedLeaveDays = Number(emp.justifiedLeaveDays) || 0;
        const remainingLeaveDays = Math.max(0, Number((ANNUAL_PAID_LEAVE_DAYS - usedLeaveDays).toFixed(2)));
        const excessLeaveDays = Math.max(0, Number((usedLeaveDays - ANNUAL_PAID_LEAVE_DAYS).toFixed(2)));
        const excessLeaveDed = Math.round(excessLeaveDays * dailySalaryRate);

        let overtimeUnits = 0, overtimePay = 0, shortageUnits = 0, shortageDed = 0;
        if (workedUnits > standardUnits) {
            overtimeUnits = Number((workedUnits - standardUnits).toFixed(2));
            overtimePay = Math.round(overtimeUnits * overtimeRate);
        } else if (workedUnits < standardUnits) {
            shortageUnits = Number((standardUnits - workedUnits).toFixed(2));
            shortageDed = Math.round(shortageUnits * unitRate);
        }

        const totalShortageAndLeaveDed = shortageDed + excessLeaveDed;
        const netSalary = Math.max(0, Math.round(base + overtimePay - totalShortageAndLeaveDed + bonus - manualDed));

        return {
            calcMode, unitLabel, standardUnits, base,
            unitRate: Math.round(unitRate), hourlyRate: Math.round(unitRate), overtimeRate: Math.round(overtimeRate),
            workedUnits, workedHours: workedUnits, overtimeUnits, overtimeHours: overtimeUnits, overtimePay,
            shortageUnits, shortageHours: shortageUnits, shortageDed: totalShortageAndLeaveDed,
            usedLeaveDays, remainingLeaveDays, excessLeaveDays, excessLeaveDed,
            bonus, manualDed, netSalary
        };
    };

    window.changeEmpCalcMode = async function(empId, newMode) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        emp.calcMode = newMode;
        if (newMode === "أيام" && !emp.workDays) emp.workDays = 30;
        if (newMode === "ساعات" && !emp.workHours) emp.workHours = 208;
        await persistData();
        showToast(`⚖️ تم تحويل راتب (${emp.name}) إلى نظام (${newMode})`);
    };

    // ==================== 7. نافذة السلف / الإضافي / الخصم بالمبلغ ====================
    function ensureFinanceModal() {
        if (document.getElementById("deptActiveFinanceModal")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <div id="deptActiveFinanceModal" class="fixed inset-0 z-[100] bg-slate-900/65 hidden items-center justify-center p-4">
                <div class="lux-card max-w-md w-full space-y-4 text-right p-6 border-2 border-sky-500">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">💰 تسجيل حركة مالية للموظف</h3>
                            <p id="daf_empName" class="text-xs font-bold mt-0.5"></p>
                        </div>
                        <button type="button" onclick="closeDeptActiveFinanceModal()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <input type="hidden" id="daf_empId">
                    <div class="grid grid-cols-2 gap-2 text-center text-xs p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div><span class="block text-[11px] font-bold">إجمالي السلف والخصم</span><b id="daf_curDed" class="num-mono font-black text-sm">0 ل.س</b></div>
                        <div><span class="block text-[11px] font-bold">إجمالي الإضافي والمكافآت</span><b id="daf_curBon" class="num-mono font-black text-sm">0 ل.س</b></div>
                    </div>
                    <div class="space-y-1.5 text-xs">
                        <label class="block font-extrabold">1. اختر نوع العملية *:</label>
                        <div class="basma-choice-grid">
                            <button type="button" id="btnChoiceAdvance" onclick="selectFinOperationType('سلفة')" class="basma-choice-btn active-advance">💳 سلفة</button>
                            <button type="button" id="btnChoiceOvertime" onclick="selectFinOperationType('إضافي')" class="basma-choice-btn">➕ إضافي</button>
                            <button type="button" id="btnChoiceDeduct" onclick="selectFinOperationType('خصم')" class="basma-choice-btn">➖ خصم</button>
                        </div>
                    </div>
                    <div class="space-y-3 text-xs">
                        <div>
                            <label id="daf_amountLabel" class="block font-extrabold mb-1">2. أدخل قيمة المبلغ (ل.س) *:</label>
                            <input type="number" id="daf_amountInput" step="1000" min="0" placeholder="اكتب المبلغ بالليرة السورية..."
                                class="w-full lux-input num-mono text-center !text-base font-black !h-11"
                                onkeydown="if(event.key==='Enter') saveDeptActiveFinanceEntry()">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">📝 ملاحظة أو سبب العملية (اختياري):</label>
                            <input type="text" id="daf_note" placeholder="مثال: سلفة نقدية / بدل عمل إضافي..." class="w-full lux-input"
                                onkeydown="if(event.key==='Enter') saveDeptActiveFinanceEntry()">
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="closeDeptActiveFinanceModal()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="saveDeptActiveFinanceEntry()" class="btn-lux btn-azure-primary !px-6">💾 حفظ المبلغ</button>
                    </div>
                </div>
            </div>
        `);
    }

    window.selectFinOperationType = function(type) {
        selectedFinType = type;
        document.getElementById("btnChoiceAdvance").className = "basma-choice-btn" + (type === "سلفة" ? " active-advance" : "");
        document.getElementById("btnChoiceOvertime").className = "basma-choice-btn" + (type === "إضافي" ? " active-overtime" : "");
        document.getElementById("btnChoiceDeduct").className = "basma-choice-btn" + (type === "خصم" ? " active-deduct" : "");
        const lbl = document.getElementById("daf_amountLabel");
        if (lbl) {
            if (type === "سلفة") lbl.innerText = "2. أدخل مبلغ السلفة (ل.س) — يُحسم من الراتب *:";
            else if (type === "إضافي") lbl.innerText = "2. أدخل مبلغ الإضافي (ل.س) — يُضاف للراتب *:";
            else lbl.innerText = "2. أدخل مبلغ الخصم (ل.س) — يُحسم من الراتب *:";
        }
        document.getElementById("daf_amountInput")?.focus();
    };

    window.openQuickFinanceModal = function(empId) {
        ensureFinanceModal();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) { alert("لا يمكنك تعديل موظف خارج قسمك!"); return; }
        const p = calculateEmployeePayroll(emp);
        document.getElementById("daf_empId").value = emp.id;
        document.getElementById("daf_empName").innerText = `${emp.name} (#${emp.id}) — قسم ${emp.mainDept}`;
        document.getElementById("daf_curDed").innerText = (Number(emp.deductions) || 0).toLocaleString() + " ل.س";
        document.getElementById("daf_curBon").innerText = ((Number(emp.bonus) || 0) + (p.overtimePay || 0)).toLocaleString() + " ل.س";
        document.getElementById("daf_amountInput").value = "";
        document.getElementById("daf_note").value = "";
        selectFinOperationType("سلفة");
        const modal = document.getElementById("deptActiveFinanceModal");
        modal.classList.remove("hidden"); modal.classList.add("flex");
    };

    window.closeDeptActiveFinanceModal = function() {
        const m = document.getElementById("deptActiveFinanceModal");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    };

    window.saveDeptActiveFinanceEntry = async function() {
        const empId = document.getElementById("daf_empId").value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const amount = Number(document.getElementById("daf_amountInput").value) || 0;
        const note = document.getElementById("daf_note").value.trim();
        if (amount <= 0) { alert(`يرجى إدخال مبلغ (${selectedFinType}) أولاً!`); return; }

        if (selectedFinType === "سلفة" || selectedFinType === "خصم") emp.deductions = (Number(emp.deductions) || 0) + amount;
        else emp.bonus = (Number(emp.bonus) || 0) + amount;

        const sign = selectedFinType === "إضافي" ? "+" : "-";
        const summary = `${selectedFinType}: ${sign}${amount.toLocaleString()} ل.س${note ? ' (' + note + ')' : ''}`;
        if (!Array.isArray(emp.financeLogs)) emp.financeLogs = [];
        emp.financeLogs.unshift({ time: new Date().toLocaleString("ar-SY"), type: selectedFinType, amount, unit: "ل.س", note, by: sessionRole === "dept_head" ? `قسم ${sessionDept}` : "HR" });

        closeDeptActiveFinanceModal();
        recordDeptHeadAlert(summary, emp);
        await persistData();
        showToast(`✅ تم تسجيل (${summary}) للموظف (${emp.name})`);
    };

    // ==================== 8. نافذة الإجازات (يومي / ساعي — 15 يوم سنوياً) ====================
    function ensureLeaveModal() {
        if (document.getElementById("justifiedLeaveModal")) return;
        document.body.insertAdjacentHTML("beforeend", `
            <div id="justifiedLeaveModal" class="fixed inset-0 z-[100] bg-slate-900/65 hidden items-center justify-center p-4">
                <div class="lux-card max-w-md w-full space-y-4 text-right p-6 border-2 border-purple-500">
                    <div class="flex items-center justify-between pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">🌴 تسجيل إجازة للموظف (يومي / ساعي)</h3>
                            <p id="jl_empTitle" class="text-xs font-bold mt-0.5"></p>
                        </div>
                        <button type="button" onclick="closeJustifiedLeaveModal()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                    </div>
                    <input type="hidden" id="jl_empId">
                    <div class="grid grid-cols-3 gap-2 text-center text-xs p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div><span class="block text-[11px] font-bold">المستهلك سنوياً</span><b id="jl_usedBadge" class="num-mono text-sm font-black">0 يوم</b></div>
                        <div><span class="block text-[11px] font-bold">المتبقي المأجور</span><b id="jl_remBadge" class="num-mono text-sm font-black">15 يوم</b></div>
                        <div><span class="block text-[11px] font-bold">الزائد (يُحسم)</span><b id="jl_excessBadge" class="num-mono text-sm font-black">0 يوم</b></div>
                    </div>
                    <div class="space-y-1.5 text-xs">
                        <label class="block font-extrabold">1. اختر نوع الإجازة *:</label>
                        <div class="basma-choice-grid-2">
                            <button type="button" id="btnLeaveDaily" onclick="selectLeaveModeType('يومي')" class="basma-choice-btn active-leave">📅 إجازة يومية</button>
                            <button type="button" id="btnLeaveHourly" onclick="selectLeaveModeType('ساعي')" class="basma-choice-btn">⏱️ إجازة ساعية</button>
                        </div>
                    </div>
                    <div class="space-y-3 text-xs">
                        <div>
                            <label id="jl_numberLabel" class="block font-extrabold mb-1">2. أدخل الرقم (عدد الأيام) *:</label>
                            <input type="number" id="jl_amount" step="0.5" min="0.5" placeholder="أدخل الرقم..."
                                class="w-full lux-input num-mono text-center !text-base font-black !h-11"
                                onkeydown="if(event.key==='Enter') saveJustifiedLeaveEntry()">
                        </div>
                        <div>
                            <label class="block font-bold mb-1">📝 سبب الإجازة (اختياري):</label>
                            <input type="text" id="jl_reason" placeholder="مثال: إجازة مبررة..." class="w-full lux-input"
                                onkeydown="if(event.key==='Enter') saveJustifiedLeaveEntry()">
                        </div>
                    </div>
                    <div class="flex items-center justify-between pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="resetEmpJustifiedLeaves()" class="btn-lux btn-crimson-lux !text-[11px]">تصفير الإجازات</button>
                        <div class="flex gap-2">
                            <button type="button" onclick="closeJustifiedLeaveModal()" class="btn-lux btn-dark-lux">إلغاء</button>
                            <button type="button" onclick="saveJustifiedLeaveEntry()" class="btn-basma-leave !px-6">💾 حفظ الإجازة</button>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    window.selectLeaveModeType = function(mode) {
        selectedLeaveMode = mode;
        document.getElementById("btnLeaveDaily").className = "basma-choice-btn" + (mode === "يومي" ? " active-leave" : "");
        document.getElementById("btnLeaveHourly").className = "basma-choice-btn" + (mode === "ساعي" ? " active-leave" : "");
        const lbl = document.getElementById("jl_numberLabel");
        if (lbl) lbl.innerText = mode === "يومي" ? "2. أدخل عدد أيام الإجازة (من أصل 15 يوم) *:" : "2. أدخل عدد ساعات الإجازة (كل 8 ساعات = يوم) *:";
        document.getElementById("jl_amount")?.focus();
    };

    window.openJustifiedLeaveModal = function(empId) {
        ensureLeaveModal();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        if (sessionRole === "dept_head" && emp.mainDept !== sessionDept) { alert("لا يمكنك منح إجازة لموظف خارج قسمك!"); return; }
        const p = calculateEmployeePayroll(emp);
        document.getElementById("jl_empId").value = emp.id;
        document.getElementById("jl_empTitle").innerText = `${emp.name} (#${emp.id}) — قسم ${emp.mainDept}`;
        document.getElementById("jl_usedBadge").innerText = `${p.usedLeaveDays} يوم (${Math.round(p.usedLeaveDays * 8)} س)`;
        document.getElementById("jl_remBadge").innerText = `${p.remainingLeaveDays} يوم (${Math.round(p.remainingLeaveDays * 8)} س)`;
        document.getElementById("jl_excessBadge").innerText = p.excessLeaveDays > 0 ? `${p.excessLeaveDays} يوم (-${p.excessLeaveDed.toLocaleString()})` : `0 يوم`;
        document.getElementById("jl_amount").value = "";
        document.getElementById("jl_reason").value = "";
        selectLeaveModeType("يومي");
        const modal = document.getElementById("justifiedLeaveModal");
        modal.classList.remove("hidden"); modal.classList.add("flex");
    };

    window.closeJustifiedLeaveModal = function() {
        const m = document.getElementById("justifiedLeaveModal");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    };

    window.saveJustifiedLeaveEntry = async function() {
        const empId = document.getElementById("jl_empId").value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const num = Number(document.getElementById("jl_amount").value) || 0;
        const reason = document.getElementById("jl_reason").value.trim() || `إجازة ${selectedLeaveMode}`;
        if (num <= 0) { alert("يرجى إدخال الرقم (مدة الإجازة) أولاً!"); return; }

        const isHourly = (selectedLeaveMode === "ساعي");
        const equivDays = isHourly ? Number((num / HOURS_PER_LEAVE_DAY).toFixed(2)) : num;
        emp.justifiedLeaveDays = Number(((Number(emp.justifiedLeaveDays) || 0) + equivDays).toFixed(2));

        const pAfter = calculateEmployeePayroll(emp);
        const unitLabel = isHourly ? `${num} ساعة` : `${num} يوم`;
        const statusText = pAfter.excessLeaveDays > 0 ? `تجاوز 15 يوم (حسم ${pAfter.excessLeaveDed.toLocaleString()} ل.س)` : `مأجورة (متبقي ${pAfter.remainingLeaveDays} يوم)`;
        if (!Array.isArray(emp.leaveLogs)) emp.leaveLogs = [];
        emp.leaveLogs.unshift({ time: new Date().toLocaleString("ar-SY"), mode: selectedLeaveMode, amount: num, equivDays, reason, by: sessionRole === "dept_head" ? `قسم ${sessionDept}` : "HR" });

        closeJustifiedLeaveModal();
        recordDeptHeadAlert(`إجازة (${selectedLeaveMode}): ${unitLabel} — ${statusText}`, emp);
        await persistData();
        showToast(`🌴 تم تسجيل إجازة (${unitLabel}) للموظف (${emp.name})`);
    };

    window.resetEmpJustifiedLeaves = async function() {
        const empId = document.getElementById("jl_empId").value;
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp || !confirm(`هل تريد تصفير إجازات (${emp.name})؟`)) return;
        emp.justifiedLeaveDays = 0; emp.leaveLogs = [];
        closeJustifiedLeaveModal();
        await persistData();
        showToast(`تم تصفير إجازات الموظف (${emp.name})`);
    };

    // ==================== 9. استمارة الموظف (الجنس + الحالة + الإجازات + الحقول المخصصة + البصمة + الصور الثلاث HD + التدوير + PDF) ====================
    function injectExtendedFormFields() {
        const dobInput = document.getElementById("f_dob");
        if (!dobInput || document.getElementById("basmaPersonalExtraFieldsWrap")) return;
        const firstCardGrid = dobInput.closest(".grid");
        if (!firstCardGrid) return;

        firstCardGrid.insertAdjacentHTML("beforeend", `
            <div id="basmaPersonalExtraFieldsWrap" class="md:col-span-12 space-y-3 pt-3 mt-1 border-t" style="border-color: var(--border-col);">
                <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div class="md:col-span-3">
                        <div class="field-label"><span><span class="kbd-badge">ج</span> <span>الجنس</span></span></div>
                        <select id="f_gender" class="w-full lux-input text-center font-bold"><option value="ذكر">ذكر</option><option value="أنثى">أنثى</option></select>
                    </div>
                    <div class="md:col-span-3">
                        <div class="field-label"><span><span class="kbd-badge">ح</span> <span>الحالة الاجتماعية</span></span></div>
                        <select id="f_maritalStatus" class="w-full lux-input text-center font-bold"><option value="عازب">عازب / عزباء</option><option value="متزوج">متزوج / متزوجة</option></select>
                    </div>
                    <div class="md:col-span-3">
                        <div class="field-label"><span>🌴 الإجازات المبررة (من 15 يوم)</span></div>
                        <input type="number" step="0.5" min="0" id="f_justifiedLeaveDays" placeholder="0" class="w-full lux-input num-mono text-center font-bold">
                    </div>
                    <div class="md:col-span-3 flex flex-col justify-end">
                        <div class="field-label"><span>معلومات إضافية:</span></div>
                        <button type="button" onclick="promptAddCustomEmployeeField()" class="w-full btn-basma-advance !h-[37px]"><span>➕ إضافة معلومة جديدة</span></button>
                    </div>
                </div>
                <div id="dynamicCustomEmpFieldsGrid" class="grid grid-cols-1 md:grid-cols-3 gap-3 empty:hidden"></div>

                <!-- قسم جهاز البصمة + تصدير الهوية PDF عالي الدقة -->
                <div class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                    <label class="flex items-center gap-3 cursor-pointer select-none">
                        <input type="checkbox" id="f_biometricRegistered" checked class="w-5 h-5 accent-emerald-600 rounded cursor-pointer">
                        <div>
                            <span class="block text-xs md:text-sm font-black">👆 الموظف مسجل على جهاز البصمة</span>
                            <span class="block text-[11px] font-bold opacity-75">حدد المربع إذا تم تعريف بصمة الموظف على الجهاز</span>
                        </div>
                    </label>
                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="exportCurrentFormEmpIdToPdf(false)" class="btn-lux btn-azure-primary !py-2 !px-4">
                            <span>🖨️ تصدير الهوية PDF (ملوّن HD مقاس A4)</span>
                        </button>
                        <button type="button" onclick="exportCurrentFormEmpIdToPdf(true)" class="btn-lux btn-dark-lux !py-2 !px-3">
                            <span>🖨️ PDF أبيض وأسود</span>
                        </button>
                    </div>
                </div>

                <!-- شبكة رفع الصور الثلاث مع أزرار القص التلقائي وتدوير الاتجاه -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    <div class="id-upload-zone" onclick="document.getElementById('inp_personalFile').click()">
                        <input type="file" id="inp_personalFile" accept="image/*" class="hidden" onchange="handleEmpMediaUpload(event, 'personal')">
                        <div class="flex items-center justify-between gap-1 text-xs font-extrabold">
                            <span>👤 الصورة الشخصية</span>
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="openBasmaLiveCam(event, 'personal')" class="blc-open-trigger px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10.5px] font-black shadow">📸 كاميرا</button>
                                <span class="px-2 py-0.5 rounded bg-sky-500/20 text-[10.5px]">📁 رفع</span>
                            </div>
                        </div>
                        <img id="prev_personalImg" src="" alt="" class="id-thumb-preview hidden">
                        <p id="hint_personalImg" class="text-[11px] font-bold opacity-70 my-auto py-4">اضغط لرفع الصورة الشخصية للموظف</p>
                        <div id="ctrl_personalImg" class="hidden flex items-center justify-center gap-2 mt-1.5" onclick="event.stopPropagation()">
                            <button type="button" onclick="rotateFormMediaSide('personal')" class="px-2 py-0.5 rounded bg-sky-100 border border-sky-400 text-[10.5px] font-extrabold text-sky-900">🔄 تدوير</button>
                            <button type="button" onclick="clearEmpMediaSide('personal')" class="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-[10.5px] font-extrabold text-rose-800">حذف ✕</button>
                        </div>
                    </div>

                    <div class="id-upload-zone" onclick="document.getElementById('inp_idFrontFile').click()">
                        <input type="file" id="inp_idFrontFile" accept="image/*" class="hidden" onchange="handleEmpMediaUpload(event, 'front')">
                        <div class="flex items-center justify-between gap-1 text-xs font-extrabold">
                            <span>🪪 الهوية — الوجه الأول</span>
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="openBasmaLiveCam(event, 'front')" class="blc-open-trigger px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10.5px] font-black shadow">📸 كاميرا</button>
                                <span class="px-2 py-0.5 rounded bg-sky-500/20 text-[10.5px]">📁 رفع</span>
                            </div>
                        </div>
                        <img id="prev_idFrontImg" src="" alt="" class="id-thumb-preview hidden">
                        <p id="hint_idFrontImg" class="text-[11px] font-bold opacity-70 my-auto py-4">اضغط لرفع الوجه الأول (يُقص ويُعدّل اتجاهه تلقائياً)</p>
                        <div id="ctrl_idFrontImg" class="hidden flex items-center justify-center gap-2 mt-1.5" onclick="event.stopPropagation()">
                            <button type="button" onclick="rotateFormMediaSide('front')" class="px-2 py-0.5 rounded bg-sky-100 border border-sky-400 text-[10.5px] font-extrabold text-sky-900">🔄 تدوير 90°</button>
                            <button type="button" onclick="clearEmpMediaSide('front')" class="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-[10.5px] font-extrabold text-rose-800">حذف ✕</button>
                        </div>
                    </div>

                    <div class="id-upload-zone" onclick="document.getElementById('inp_idBackFile').click()">
                        <input type="file" id="inp_idBackFile" accept="image/*" class="hidden" onchange="handleEmpMediaUpload(event, 'back')">
                        <div class="flex items-center justify-between gap-1 text-xs font-extrabold">
                            <span>🪪 الهوية — الوجه الثاني (القفا)</span>
                            <div class="flex items-center gap-1">
                                <button type="button" onclick="openBasmaLiveCam(event, 'back')" class="blc-open-trigger px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10.5px] font-black shadow">📸 كاميرا</button>
                                <span class="px-2 py-0.5 rounded bg-sky-500/20 text-[10.5px]">📁 رفع</span>
                            </div>
                        </div>
                        <img id="prev_idBackImg" src="" alt="" class="id-thumb-preview hidden">
                        <p id="hint_idBackImg" class="text-[11px] font-bold opacity-70 my-auto py-4">اضغط لرفع قفا الهوية (يُقص ويُعدّل اتجاهه تلقائياً)</p>
                        <div id="ctrl_idBackImg" class="hidden flex items-center justify-center gap-2 mt-1.5" onclick="event.stopPropagation()">
                            <button type="button" onclick="rotateFormMediaSide('back')" class="px-2 py-0.5 rounded bg-sky-100 border border-sky-400 text-[10.5px] font-extrabold text-sky-900">🔄 تدوير 90°</button>
                            <button type="button" onclick="clearEmpMediaSide('back')" class="px-2 py-0.5 rounded bg-rose-100 border border-rose-300 text-[10.5px] font-extrabold text-rose-800">حذف ✕</button>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    function updateMediaPreviewUI(type, dataUrl) {
        const map = {
            personal: { img: "prev_personalImg", hint: "hint_personalImg", ctrl: "ctrl_personalImg", inp: "inp_personalFile" },
            front: { img: "prev_idFrontImg", hint: "hint_idFrontImg", ctrl: "ctrl_idFrontImg", inp: "inp_idFrontFile" },
            back: { img: "prev_idBackImg", hint: "hint_idBackImg", ctrl: "ctrl_idBackImg", inp: "inp_idBackFile" }
        }[type];
        if (!map) return;
        const imgEl = document.getElementById(map.img);
        const hintEl = document.getElementById(map.hint);
        const ctrlEl = document.getElementById(map.ctrl);
        if (dataUrl && (dataUrl.startsWith("data:image") || dataUrl.startsWith("http://") || dataUrl.startsWith("https://") || dataUrl.startsWith("uploads/"))) {
            if (imgEl) { imgEl.src = dataUrl; imgEl.classList.remove("hidden"); }
            if (hintEl) hintEl.classList.add("hidden");
            if (ctrlEl) ctrlEl.classList.remove("hidden");
        } else {
            if (imgEl) { imgEl.src = ""; imgEl.classList.add("hidden"); }
            if (hintEl) hintEl.classList.remove("hidden");
            if (ctrlEl) ctrlEl.classList.add("hidden");
            const inpEl = document.getElementById(map.inp);
            if (inpEl) inpEl.value = "";
        }
    }

    window.handleEmpMediaUpload = async function(ev, type) {
        const file = ev.target.files?.[0];
        if (!file) return;
        try {
            showToast("✂️ جاري رفع الدقة وقص الزوائد وتعديل الاتجاه تلقائياً...");
            const isId = (type === "front" || type === "back");
            let hdUrl = await readHighResImageFile(file, isId);
            if (isId) {
                // قص الزوائد وتعديل الاتجاه للأفقي مع الحفاظ على الدقة والألوان الممتازة
                hdUrl = await smartCropAndOrientIDCard(hdUrl, { autoCrop: true, forceLandscape: true, blackAndWhite: false });
            }
            if (type === "personal") tempPersonalData = hdUrl;
            else if (type === "front") tempIdFrontData = hdUrl;
            else if (type === "back") tempIdBackData = hdUrl;
            updateMediaPreviewUI(type, hdUrl);
            showToast("✅ تم قص وتجهيز الصورة بدقة عالية HD (يمكنك تدويرها أو حفظ الموظف)");
        } catch (err) {
            alert("تعذر قراءة ملف الصورة!");
        }
    };

    window.rotateFormMediaSide = async function(type) {
        if (type === "personal" && tempPersonalData) {
            tempPersonalData = await rotateImage90(tempPersonalData);
            updateMediaPreviewUI("personal", tempPersonalData);
        } else if (type === "front" && tempIdFrontData) {
            tempIdFrontData = await rotateImage90(tempIdFrontData);
            updateMediaPreviewUI("front", tempIdFrontData);
        } else if (type === "back" && tempIdBackData) {
            tempIdBackData = await rotateImage90(tempIdBackData);
            updateMediaPreviewUI("back", tempIdBackData);
        }
        showToast("🔄 تم تدوير الصورة 90° بنجاح");
    };

    window.clearEmpMediaSide = function(type) {
        if (type === "personal") tempPersonalData = "";
        else if (type === "front") tempIdFrontData = "";
        else if (type === "back") tempIdBackData = "";
        updateMediaPreviewUI(type, "");
    };

    window.promptAddCustomEmployeeField = function() {
        const fieldTitle = prompt("✍️ اكتب اسم المعلومة الجديدة (مثال: العنوان، عدد الأولاد، الشهادة العلمية):");
        if (!fieldTitle || !fieldTitle.trim()) return;
        const cleanTitle = fieldTitle.trim();
        if (!appData.customEmployeeFieldDefs.includes(cleanTitle)) {
            appData.customEmployeeFieldDefs.push(cleanTitle);
            safeSaveAppDataToLocalStorage();
        }
        renderDynamicCustomEmpFieldsInForm();
        showToast(`✅ تمت إضافة خانة (${cleanTitle})`);
    };

    window.removeCustomEmployeeFieldDef = function(fieldTitle) {
        if (!confirm(`هل تريد حذف خانة (${fieldTitle})؟`)) return;
        appData.customEmployeeFieldDefs = appData.customEmployeeFieldDefs.filter(t => t !== fieldTitle);
        safeSaveAppDataToLocalStorage();
        renderDynamicCustomEmpFieldsInForm();
    };

    window.renderDynamicCustomEmpFieldsInForm = function(empObj = null) {
        const container = document.getElementById("dynamicCustomEmpFieldsGrid");
        if (!container) return;
        const currentEmpId = document.getElementById("f_id")?.value.trim();
        const emp = empObj || curComp().employees.find(e => String(e.id).trim() === String(currentEmpId));
        const empExtra = (emp && emp.extraInfo) ? emp.extraInfo : {};
        const allFieldNames = Array.from(new Set([...(appData.customEmployeeFieldDefs || []), ...Object.keys(empExtra)]));
        if (!allFieldNames.length) { container.innerHTML = ""; return; }
        container.innerHTML = allFieldNames.map(fName => `
            <div class="p-2.5 rounded-xl border" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div class="flex items-center justify-between mb-1">
                    <span class="text-xs font-extrabold">${fName}:</span>
                    <button type="button" onclick="removeCustomEmployeeFieldDef('${fName.replace(/'/g, "\\'")}')" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-600">✕</button>
                </div>
                <input type="text" data-custom-emp-field="${fName}" value="${empExtra[fName] || ''}" placeholder="أدخل ${fName}..." class="w-full lux-input !h-8 !text-xs">
            </div>
        `).join("");
    };

    async function resolveEmpMedia(emp, type) {
        const idbVal = await getMediaFromDB(curComp().id, emp.id, type);
        if (idbVal && idbVal.startsWith("data:image")) return idbVal;
        const prop = type === "personal" ? "personalImg" : (type === "front" ? "idFrontImg" : "idBackImg");
        if (emp[prop] && emp[prop].startsWith("data:image")) return emp[prop];
        return "";
    }

    window.loadEmployeeToForm = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) { showToast("⚠️ لم يتم العثور على الموظف!"); return; }

        if (sessionRole === "dept_head") {
            if (emp.mainDept !== sessionDept) { alert("غير مسموح لك بتعديل موظفين خارج قسمك!"); return; }
            const perms = curComp().deptPermissions?.[sessionDept] || defaultDeptPerms;
            if (!perms.editEmp) { alert("صلاحية التعديل غير مفعلة لهذا القسم!"); return; }
            dhActiveSubView = "detail";
            document.getElementById("dhIsolatedListPage")?.classList.add("hidden");
            document.getElementById("view-form")?.classList.remove("hidden");
            const backBar = document.getElementById("dhBackToListBar");
            if (backBar) {
                backBar.classList.remove("hidden");
                document.getElementById("dhStandaloneEmpHeader").innerText = `تعديل بيانات الموظف: ${emp.name} (#${emp.id})`;
            }
        } else {
            ["dashboard", "form", "payroll", "search", "reports", "master", "stats", "talent"].forEach(t => {
                document.getElementById("view-" + t)?.classList.toggle("hidden", t !== "form");
                document.getElementById("tab-" + t)?.classList.toggle("active", t === "form");
            });
        }

        injectExtendedFormFields();
        refreshDepartmentDropdowns();

        const fMain = document.getElementById("f_mainDept");
        const fSub = document.getElementById("f_subDept");
        if (fMain) {
            if (!Array.from(fMain.options).some(o => o.value === emp.mainDept)) fMain.insertAdjacentHTML("beforeend", `<option value="${emp.mainDept}">${emp.mainDept}</option>`);
            fMain.value = emp.mainDept;
        }
        populateSubDeptDropdown("f_mainDept", "f_subDept", false);
        if (fSub) {
            if (emp.subDept && !Array.from(fSub.options).some(o => o.value === emp.subDept)) fSub.insertAdjacentHTML("beforeend", `<option value="${emp.subDept}">${emp.subDept}</option>`);
            fSub.value = emp.subDept || "";
        }

        const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = (v !== undefined && v !== null) ? v : ""; };
        setV("f_id", emp.id); setV("f_name", emp.name); setV("f_natId", emp.natId || "");
        setV("f_phone", emp.phone || ""); setV("f_dob", emp.dob || ""); setV("f_quickAge", calcAge(emp.dob) || "");
        setV("f_shift", emp.shift || "دوام كامل"); setV("f_hireDate", emp.hireDate || ""); setV("f_endDate", emp.endDate || "");
        setV("f_salary", emp.salary || 0); setV("f_custom", emp.custom || ""); setV("f_notes", emp.notes || "");
        setV("f_gender", emp.gender || "ذكر"); setV("f_maritalStatus", emp.maritalStatus || "عازب");
        setV("f_justifiedLeaveDays", emp.justifiedLeaveDays || 0);

        const bioChk = document.getElementById("f_biometricRegistered");
        if (bioChk) bioChk.checked = (emp.biometricRegistered !== false);

        tempPersonalData = await resolveEmpMedia(emp, "personal");
        tempIdFrontData = await resolveEmpMedia(emp, "front");
        tempIdBackData = await resolveEmpMedia(emp, "back");
        updateMediaPreviewUI("personal", tempPersonalData);
        updateMediaPreviewUI("front", tempIdFrontData);
        updateMediaPreviewUI("back", tempIdBackData);

        renderDynamicCustomEmpFieldsInForm(emp);
        const badge = document.getElementById("formModeBadge");
        if (badge) badge.innerText = `وضع تعديل الموظف: ${emp.name} (#${emp.id})`;
        updateLiveFormPreview();
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    window.readFormObject = function() {
        smartFormatDateInput(document.getElementById("f_dob"));
        smartFormatDateInput(document.getElementById("f_hireDate"));
        smartFormatDateInput(document.getElementById("f_endDate"));
        const forcedDept = (sessionRole === "dept_head" && sessionDept) ? sessionDept : document.getElementById("f_mainDept").value.trim();
        const empId = document.getElementById("f_id").value.trim();
        const existingEmp = curComp().employees.find(e => String(e.id).trim() === String(empId));

        const extra = {};
        document.querySelectorAll("[data-custom-emp-field]").forEach(inp => {
            const k = inp.getAttribute("data-custom-emp-field");
            const v = inp.value.trim();
            if (k && v) extra[k] = v;
        });

        let salaryVal = Number(document.getElementById("f_salary")?.value) || 0;
        /* salary editable & saved cleanly in departments too */

        const leaveVal = document.getElementById("f_justifiedLeaveDays")?.value;
        const justifiedLeaveDays = (leaveVal !== undefined && leaveVal !== "") ? Number(leaveVal) : (existingEmp?.justifiedLeaveDays || 0);

        if (empId) {
            saveMediaToDB(curComp().id, empId, "personal", tempPersonalData);
            saveMediaToDB(curComp().id, empId, "front", tempIdFrontData);
            saveMediaToDB(curComp().id, empId, "back", tempIdBackData);
        }

        return {
            ...(existingEmp || {}),
            id: empId,
            name: document.getElementById("f_name").value.trim(),
            mainDept: forcedDept,
            subDept: document.getElementById("f_subDept").value.trim(),
            natId: document.getElementById("f_natId").value.trim(),
            dob: document.getElementById("f_dob").value.trim(),
            phone: document.getElementById("f_phone").value.trim(),
            shift: document.getElementById("f_shift").value,
            hireDate: document.getElementById("f_hireDate").value.trim(),
            endDate: document.getElementById("f_endDate").value.trim(),
            salary: salaryVal,
            gender: document.getElementById("f_gender")?.value || "ذكر",
            maritalStatus: document.getElementById("f_maritalStatus")?.value || "عازب",
            justifiedLeaveDays,
            leaveLogs: existingEmp?.leaveLogs || [],
            calcMode: existingEmp?.calcMode || "ساعات",
            workHours: existingEmp?.workHours ?? 208,
            workDays: existingEmp?.workDays ?? 30,
            extraOvertime: existingEmp?.extraOvertime || 0,
            absenceUnits: existingEmp?.absenceUnits || 0,
            bonus: existingEmp?.bonus || 0,
            deductions: existingEmp?.deductions || 0,
            financeLogs: existingEmp?.financeLogs || [],
            biometricRegistered: document.getElementById("f_biometricRegistered")?.checked ?? true,
            personalImg: tempPersonalData || "",
            idFrontImg: tempIdFrontData || "",
            idBackImg: tempIdBackData || "",
            extraInfo: extra,
            custom: document.getElementById("f_custom").value.trim(),
            notes: document.getElementById("f_notes").value.trim()
        };
    };

    window.clearEmployeeForm = function() {
        ["f_id", "f_name", "f_natId", "f_dob", "f_quickAge", "f_phone", "f_hireDate", "f_endDate", "f_salary", "f_custom", "f_notes", "f_justifiedLeaveDays"].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = "";
        });
        if (document.getElementById("f_gender")) document.getElementById("f_gender").value = "ذكر";
        if (document.getElementById("f_maritalStatus")) document.getElementById("f_maritalStatus").value = "عازب";
        if (document.getElementById("f_biometricRegistered")) document.getElementById("f_biometricRegistered").checked = true;
        clearEmpMediaSide("personal"); clearEmpMediaSide("front"); clearEmpMediaSide("back");
        renderDynamicCustomEmpFieldsInForm({ extraInfo: {} });
        document.getElementById("formModeBadge").innerText = "وضع إضافة موظف جديد";
        refreshDepartmentDropdowns();
        updateLiveFormPreview();
    };

    window.saveNewEmployee = async function() {
        const emp = readFormObject();
        const emps = curComp().employees;
        if (!emp.id || !emp.name || !emp.mainDept || !emp.subDept) { alert("يرجى إدخال رقم الموظف والاسم والقسم!"); return; }
        const idx = emps.findIndex(e => String(e.id).trim() === String(emp.id).trim());
        if (idx !== -1) {
            if (sessionRole === "dept_head" && emps[idx].mainDept !== sessionDept) { alert("لا يمكنك تعديل موظف خارج قسمك!"); return; }
            emps[idx] = emp;
            recordDeptHeadAlert("تعديل بيانات", emp);
        } else {
            emps.push(emp);
            recordDeptHeadAlert("إضافة موظف جديد", emp);
        }
        await persistData();
        clearEmployeeForm();
        if (sessionRole === "dept_head") returnToDhEmployeesList();
        showToast(`✅ تم حفظ بيانات الموظف (${emp.name}) بنجاح`);
    };

    window.updateExistingEmployee = async function() { await saveNewEmployee(); };

    // ==================== 10. محرك تصدير الهوية الاحترافي PDF مقاس A4 (دقة 300DPI ملوّن HD أو أبيض وأسود) ====================
    window.exportCurrentFormEmpIdToPdf = async function(blackAndWhite = false) {
        if (!tempIdFrontData && !tempIdBackData) {
            alert("⚠️ يرجى رفع صورة وجه الهوية أو القفا أولاً!");
            return;
        }
        await generateProfessionalA4IdPDF({
            id: document.getElementById("f_id")?.value.trim() || "—",
            name: document.getElementById("f_name")?.value.trim() || "موظف",
            mainDept: document.getElementById("f_mainDept")?.value || "",
            subDept: document.getElementById("f_subDept")?.value || "",
            hireDate: document.getElementById("f_hireDate")?.value || "—",
            natId: document.getElementById("f_natId")?.value || "—",
            personalImg: tempPersonalData,
            idFrontImg: tempIdFrontData,
            idBackImg: tempIdBackData
        }, blackAndWhite);
    };

    window.exportEmployeeIdToPdf = async function(empId, blackAndWhite = false) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const personal = await resolveEmpMedia(emp, "personal");
        const front = await resolveEmpMedia(emp, "front");
        const back = await resolveEmpMedia(emp, "back");
        if (!front && !back) { alert(`⚠️ لم يتم رفع صورة الهوية للموظف (${emp.name}) بعد!`); return; }
        await generateProfessionalA4IdPDF({ ...emp, personalImg: personal, idFrontImg: front, idBackImg: back }, blackAndWhite);
    };

    // توافق مع أي استدعاء قديم
    window.exportEmployeeIdToBwA4Pdf = (empId) => exportEmployeeIdToPdf(empId, false);

    async function generateProfessionalA4IdPDF(empData, blackAndWhite = false) {
        showToast(blackAndWhite ? "🖨️ جاري تجهيز PDF الهوية (أبيض وأسود مقاس A4)..." : "🖨️ جاري تجهيز PDF الهوية (ملوّن فائق الدقة HD مقاس A4)...");

        // معالجة الصور بالقص التلقائي وتعديل الاتجاه للأفقي مع أعلى دقة
        const procFront = empData.idFrontImg
            ? await smartCropAndOrientIDCard(empData.idFrontImg, { autoCrop: true, forceLandscape: true, blackAndWhite })
            : "";
        const procBack = empData.idBackImg
            ? await smartCropAndOrientIDCard(empData.idBackImg, { autoCrop: true, forceLandscape: true, blackAndWhite })
            : "";
        const procPersonal = empData.personalImg
            ? await smartCropAndOrientIDCard(empData.personalImg, { autoCrop: false, forceLandscape: false, blackAndWhite })
            : "";

        // بناء قالب الصفحة العربية (A4: 794x1123 px -> 210x297 mm) مع ترك إطاري الهوية فارغين لوضع صور HD الأصلية فوقهما مباشرة في jsPDF!
        let stage = document.getElementById("a4HdIdPdfStage");
        if (!stage) {
            stage = document.createElement("div");
            stage.id = "a4HdIdPdfStage";
            stage.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;height:1123px;background:#ffffff;color:#0f172a;z-index:-1;";
            document.body.appendChild(stage);
        }

        const pCfg = appData.platformConfig || {};
        const issueDate = getBasmaLocalDateIso();
        const accent = blackAndWhite ? "#000000" : "#0369a1";
        const headerBg = blackAndWhite ? "#f8fafc" : "#f0f9ff";

        stage.innerHTML = `
            <div dir="rtl" style="width:794px;height:1123px;padding:34px 42px;background:#ffffff;color:#0f172a;font-family:'Tajawal','Almarai',sans-serif;display:flex;flex-direction:column;justify-content:space-between;border:1px solid #cbd5e1;">
                <!-- الترويسة -->
                <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid ${accent};padding-bottom:12px;">
                    <div>
                        <div style="font-size:22px;font-weight:900;color:#090d16;">${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}</div>
                        <div style="font-size:13.5px;font-weight:800;color:${accent};margin-top:2px;">صورة مصدّقة عن الهوية الشخصية والبيانات الوظيفية</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:12px;">
                        ${procPersonal ? `<div style="width:68px;height:68px;border:2px solid ${accent};border-radius:8px;overflow:hidden;"><img src="${procPersonal}" style="width:100%;height:100%;object-fit:cover;"></div>` : ''}
                        <div style="text-align:left;font-size:12px;font-weight:800;background:${headerBg};border:1.5px solid ${accent};padding:6px 12px;border-radius:8px;">
                            <div>الرقم الوظيفي: #${empData.id}</div>
                            <div style="margin-top:2px;">التاريخ: ${issueDate}</div>
                        </div>
                    </div>
                </div>

                <!-- إطار الوجه الأول -->
                <div style="text-align:center;">
                    <div style="font-size:13.5px;font-weight:900;margin-bottom:6px;text-align:right;border-right:4px solid ${accent};padding-right:8px;">
                        أولاً: الوجه الأول (الأمامي) للهوية الشخصية
                    </div>
                    <div id="pdfFrontBoxSlot" style="width:540px;height:330px;margin:0 auto;border:2px solid ${accent};border-radius:12px;background:#ffffff;display:flex;align-items:center;justify-content:center;">
                        ${!procFront ? '<span style="font-size:13px;font-weight:800;color:#64748b;">(لم تُرفق صورة الوجه الأول)</span>' : ''}
                    </div>
                </div>

                <!-- إطار الوجه الثاني (القفا) -->
                <div style="text-align:center;">
                    <div style="font-size:13.5px;font-weight:900;margin-bottom:6px;text-align:right;border-right:4px solid ${accent};padding-right:8px;">
                        ثانياً: الوجه الثاني (القفا) للهوية الشخصية
                    </div>
                    <div id="pdfBackBoxSlot" style="width:540px;height:330px;margin:0 auto;border:2px solid ${accent};border-radius:12px;background:#ffffff;display:flex;align-items:center;justify-content:center;">
                        ${!procBack ? '<span style="font-size:13px;font-weight:800;color:#64748b;">(لم تُرفق صورة القفا)</span>' : ''}
                    </div>
                </div>

                <!-- جدول بيانات الموظف -->
                <div>
                    <table style="width:100%;border-collapse:collapse;border:2px solid ${accent};font-size:14.5px;color:#090d16;">
                        <tr>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};width:22%;">اسم الموظف الكامل:</td>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;font-size:16px;width:38%;">${empData.name}</td>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};width:18%;">الرقم الوطني:</td>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;font-family:monospace;width:22%;">${empData.natId || '—'}</td>
                        </tr>
                        <tr>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};">القسم والاختصاص:</td>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;">${empData.mainDept} — ${empData.subDept || ''}</td>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};">تاريخ التعيين:</td>
                            <td style="padding:10px 12px;border:1.5px solid ${accent};font-weight:900;font-family:monospace;">${empData.hireDate || '—'}</td>
                        </tr>
                    </table>
                </div>

                <!-- التذييل -->
                <div style="display:flex;align-items:center;justify-content:space-between;border-top:2px solid ${accent};padding-top:10px;font-size:12px;font-weight:800;">
                    <div>إعداد واعتماد: ${pCfg.ownerName || 'علاء الدين العبود'} — ${pCfg.ownerRole || 'مدير الموارد البشرية (HR)'} (${pCfg.ownerPhone || '0997811005'})</div>
                    <div style="display:flex;align-items:center;gap:8px;"><span>الختم الرسمي:</span><div style="width:136px;height:50px;display:inline-block;">${RED_OFFICIAL_HR_STAMP_HTML.replace("basma-red-official-stamp", "")}</div></div>
                </div>
            </div>
        `;

        try {
            // قياس إحداثيات إطاري الهوية بدقة لتحويلها لمليمترات A4 وإسقاط الصور الأصلية فائقة الدقة مباشرة داخل jsPDF!
            const stageRect = stage.getBoundingClientRect();
            const frontRect = document.getElementById("pdfFrontBoxSlot").getBoundingClientRect();
            const backRect = document.getElementById("pdfBackBoxSlot").getBoundingClientRect();

            const pxToMmX = 210 / 794;
            const pxToMmY = 297 / 1123;

            const bgCanvas = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
            const bgImg = bgCanvas.toDataURL("image/jpeg", 0.94);

            if (window.jspdf && window.jspdf.jsPDF) {
                const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
                pdf.addImage(bgImg, "JPEG", 0, 0, 210, 297);

                // دالة رسم الصورة بدقتها الأصلية الكاملة (HD) مع الحفاظ التام على نسبة الأبعاد وتوسيطها داخل الإطار
                async function drawCenteredHdImg(dataUrl, slotRect) {
                    if (!dataUrl) return;
                    const im = await loadImgAsync(dataUrl);
                    const boxX = (slotRect.left - stageRect.left) * pxToMmX + 2;
                    const boxY = (slotRect.top - stageRect.top) * pxToMmY + 2;
                    const boxW = slotRect.width * pxToMmX - 4;
                    const boxH = slotRect.height * pxToMmY - 4;

                    const ratio = Math.min(boxW / im.width, boxH / im.height);
                    const drawW = im.width * ratio;
                    const drawH = im.height * ratio;
                    const drawX = boxX + (boxW - drawW) / 2;
                    const drawY = boxY + (boxH - drawH) / 2;
                    pdf.addImage(dataUrl, "JPEG", drawX, drawY, drawW, drawH, undefined, "FAST");
                }

                await drawCenteredHdImg(procFront, frontRect);
                await drawCenteredHdImg(procBack, backRect);

                const suffix = blackAndWhite ? "أبيض_وأسود" : "ملوّن_HD";
                pdf.save(`هوية_${empData.name.replace(/\s+/g, "_")}_${suffix}_A4.pdf`);
                showToast(`✅ تم تصدير ملف PDF الهوية (${suffix}) بدقة عالية للموظف (${empData.name})`);
            } else {
                alert("تعذر تحميل مكتبة PDF، تأكد من الاتصال بالإنترنت!");
            }
        } catch (err) {
            console.error(err);
            alert("حدث خطأ أثناء توليد ملف PDF!");
        }
    }

    // ==================== 11. نافذة استعراض الصور الثلاث + تدوير + تصدير PDF ملوّن أو أبيض وأسود ====================
    window.openEmployeeIdCardViewer = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;

        const personal = await resolveEmpMedia(emp, "personal");
        const front = await resolveEmpMedia(emp, "front");
        const back = await resolveEmpMedia(emp, "back");

        let modal = document.getElementById("basmaIdCardViewerModal");
        if (!modal) {
            document.body.insertAdjacentHTML("beforeend", `
                <div id="basmaIdCardViewerModal" class="fixed inset-0 z-[115] bg-slate-950/80 hidden items-center justify-center p-4">
                    <div class="lux-card max-w-4xl w-full p-5 text-right space-y-4 border-2 border-sky-500 max-h-[92vh] overflow-y-auto">
                        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                            <div>
                                <h3 class="text-base font-black">🪪 أرشيف الهوية الشخصية والصورة (دقة عالية HD)</h3>
                                <p id="idv_empSub" class="text-xs font-bold mt-0.5"></p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <button type="button" id="btnModalExportIdColorPdf" class="btn-lux btn-azure-primary"><span>🖨️ PDF ملوّن (HD A4)</span></button>
                                <button type="button" id="btnModalExportIdBwPdf" class="btn-lux btn-dark-lux"><span>🖨️ PDF أبيض وأسود</span></button>
                                <button type="button" onclick="closeIdCardViewerModal()" class="btn-lux btn-crimson-lux !py-1 !px-3"><span>إغلاق ✕</span></button>
                            </div>
                        </div>
                        <div id="idv_imagesContainer" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
                    </div>
                </div>
            `);
            modal = document.getElementById("basmaIdCardViewerModal");
        }

        document.getElementById("idv_empSub").innerText = `${emp.name} (#${emp.id}) — القسم: ${emp.mainDept} (${emp.subDept}) — التعيين: ${emp.hireDate || '—'}`;
        document.getElementById("btnModalExportIdColorPdf").onclick = () => exportEmployeeIdToPdf(emp.id, false);
        document.getElementById("btnModalExportIdBwPdf").onclick = () => exportEmployeeIdToPdf(emp.id, true);

        document.getElementById("idv_imagesContainer").innerHTML = `
            <div class="p-3 rounded-xl border text-center space-y-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div class="font-extrabold text-xs">👤 الصورة الشخصية</div>
                ${personal ? `<img src="${personal}" class="w-full h-52 object-contain rounded-lg bg-white border p-1">
                    <div class="flex justify-center gap-1.5">
                        <button type="button" onclick="rotateSavedEmpPhoto('${escAttrJs(emp.id)}','personal')" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]">🔄 تدوير</button>
                        <a href="${personal}" download="صورة_شخصية_${emp.name}.jpg" class="btn-lux btn-azure-primary !py-1 !px-2.5 !text-[11px]">📥 تحميل</a>
                    </div>` : `<div class="h-44 flex items-center justify-center text-xs font-bold opacity-60">لا توجد صورة شخصية</div>`}
            </div>
            <div class="p-3 rounded-xl border text-center space-y-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div class="font-extrabold text-xs">🪪 الوجه الأول للهوية</div>
                ${front ? `<img src="${front}" class="w-full h-52 object-contain rounded-lg bg-white border p-1">
                    <div class="flex justify-center gap-1.5">
                        <button type="button" onclick="rotateSavedEmpPhoto('${escAttrJs(emp.id)}','front')" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]">🔄 تدوير 90°</button>
                        <a href="${front}" download="هوية_وجه_${emp.name}.jpg" class="btn-lux btn-azure-primary !py-1 !px-2.5 !text-[11px]">📥 تحميل</a>
                    </div>` : `<div class="h-44 flex items-center justify-center text-xs font-bold opacity-60">لا توجد صورة وجه</div>`}
            </div>
            <div class="p-3 rounded-xl border text-center space-y-2" style="background: var(--card-elevated); border-color: var(--border-col);">
                <div class="font-extrabold text-xs">🪪 قفا الهوية الشخصية</div>
                ${back ? `<img src="${back}" class="w-full h-52 object-contain rounded-lg bg-white border p-1">
                    <div class="flex justify-center gap-1.5">
                        <button type="button" onclick="rotateSavedEmpPhoto('${escAttrJs(emp.id)}','back')" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]">🔄 تدوير 90°</button>
                        <a href="${back}" download="هوية_قفا_${emp.name}.jpg" class="btn-lux btn-azure-primary !py-1 !px-2.5 !text-[11px]">📥 تحميل</a>
                    </div>` : `<div class="h-44 flex items-center justify-center text-xs font-bold opacity-60">لا توجد صورة قفا</div>`}
            </div>
        `;
        modal.classList.remove("hidden"); modal.classList.add("flex");
    };

    window.rotateSavedEmpPhoto = async function(empId, type) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const cur = await resolveEmpMedia(emp, type);
        if (!cur) return;
        const rotated = await rotateImage90(cur);
        if (type === "personal") emp.personalImg = rotated;
        else if (type === "front") emp.idFrontImg = rotated;
        else if (type === "back") emp.idBackImg = rotated;
        await saveMediaToDB(curComp().id, emp.id, type, rotated);
        await persistData();
        openEmployeeIdCardViewer(emp.id);
        showToast("🔄 تم تدوير الصورة وحفظها بنجاح");
    };

    window.closeIdCardViewerModal = function() {
        const m = document.getElementById("basmaIdCardViewerModal");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    };

    window.toggleEmpBiometricStatus = async function(empId, checked) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        emp.biometricRegistered = Boolean(checked);
        await persistData();
        showToast(emp.biometricRegistered ? `👆 تم تأكيد بصمة (${emp.name})` : `⚠️ تم إلغاء شارة البصمة للموظف (${emp.name})`);
    };

    window.buildBiometricCheckboxHTML = function(emp) {
        const isReg = emp.biometricRegistered !== false;
        const hasId = Boolean((emp.idFrontImg && emp.idFrontImg !== "") || (emp.idBackImg && emp.idBackImg !== ""));
        const hasIdOrCivil = Boolean(hasId || (emp.civilRegImg && emp.civilRegImg !== ""));
        const hasAvatar = Boolean(emp.personalImg && (emp.personalImg.startsWith("data:image") || emp.personalImg.startsWith("http://") || emp.personalImg.startsWith("https://") || emp.personalImg.startsWith("uploads/")));
        return `
            <div class="inline-flex flex-wrap items-center gap-1.5 no-print">
                ${hasAvatar ? `<img src="${emp.personalImg}" class="emp-avatar-mini" title="الصورة الشخصية">` : ''}
                <label class="fp-check-label ${isReg ? 'fp-yes' : 'fp-no'}" title="حالة التسجيل على جهاز البصمة">
                    <input type="checkbox" class="fp-check-input" ${isReg ? 'checked' : ''} onchange="toggleEmpBiometricStatus('${emp.id}', this.checked)">
                    <span>${isReg ? '👆 مسجل بالبصمة' : 'غير مسجل'}</span>
                </label>
                <button type="button" onclick="openEmployeeIdCardViewer('${escAttrJs(emp.id)}')" class="px-2 py-0.5 rounded text-[10.5px] font-extrabold border ${hasIdOrCivil ? 'bg-sky-500/20 border-sky-500' : 'bg-rose-600 text-white border-rose-700'}" ${hasIdOrCivil ? '' : 'style="background:#e11d48;color:#ffffff;border-color:#be123c;"'}>🪪 الهوية</button>
                ${hasId ? `<button type="button" onclick="exportEmployeeIdToPdf('${escAttrJs(emp.id)}', false)" class="px-2 py-0.5 rounded text-[10.5px] font-extrabold btn-pdf-id-unified">🖨️ PDF</button>` : ''}
            </div>
        `;
    };

    // ==================== 12. بطاقة كشف الراتب المصورة (تمت استعادتها بالكامل) ====================
    window.generateLuxuryPayslipCard = async function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const p = calculateEmployeePayroll(emp);
        const period = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const pCfg = appData.platformConfig;

        if (!document.getElementById("payslipHiddenStage")) {
            document.body.insertAdjacentHTML("beforeend", `<div id="payslipHiddenStage"><div id="payslipRenderBox" dir="rtl" style="width:580px;"></div></div>`);
        }
        if (!document.getElementById("payslipPreviewModal")) {
            document.body.insertAdjacentHTML("beforeend", `
                <div id="payslipPreviewModal" class="fixed inset-0 z-[110] bg-slate-950/80 hidden items-center justify-center p-4">
                    <div class="lux-card max-w-lg w-full p-5 text-center space-y-4 max-h-[92vh] overflow-y-auto border-2 border-sky-500">
                        <div class="flex items-center justify-between pb-2.5 border-b" style="border-color: var(--border-col);">
                            <h3 class="text-sm font-black">📄 بطاقة كشف الراتب الرسمية</h3>
                            <button type="button" onclick="closePayslipPreviewModal()" class="btn-lux btn-dark-lux !py-1 !px-3">✕</button>
                        </div>
                        <div id="payslipPreviewImageHolder" class="flex justify-center rounded-xl overflow-hidden border border-sky-300 bg-sky-50 p-2"></div>
                        <div class="flex flex-wrap justify-center gap-2">
                            <button type="button" id="btnShareSlipWA" class="btn-lux btn-emerald-wa !py-2 !px-5">💬 تواصل واتساب مع الموظف</button>
                            <button type="button" id="btnDownloadSlipPNG" class="btn-lux btn-azure-primary !py-2 !px-5">📥 تنزيل الصورة (PNG)</button>
                        </div>
                    </div>
                </div>
            `);
        }

        const stage = document.getElementById("payslipRenderBox");
        stage.innerHTML = `
            <div style="background:linear-gradient(160deg,#e0f2fe 0%,#ffffff 50%,#f0f9ff 100%);padding:24px;color:#090d16;font-family:'Tajawal','Almarai',sans-serif;border-radius:16px;border:2px solid #0284c7;">
                <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;margin-bottom:14px;border-bottom:2px solid #0284c7;">
                    <div>
                        <div style="font-size:20px;font-weight:900;">${pCfg.platformName} — ${curComp().name}</div>
                        <div style="font-size:12px;font-weight:700;color:#0369a1;">بيان استحقاق راتب شهري معتمد (${period})</div>
                    </div>
                    <div style="text-align:left;font-size:11.5px;font-weight:800;background:#fff;padding:6px 12px;border-radius:8px;border:1px solid #0284c7;">
                        <div>الرقم: <span style="color:#dc2626;font-size:16px;font-weight:900;">#${emp.id}</span></div>
                        <div>${getBasmaLocalDateIso()}</div>
                    </div>
                </div>
                <div style="background:#fff;border:1px solid #7dd3fc;border-radius:12px;padding:12px;margin-bottom:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;">
                    <div><b>الموظف:</b> <span style="color:#15803d;font-size:16px;font-weight:900;">${emp.name}</span></div>
                    <div><b>القسم:</b> ${emp.mainDept} — ${emp.subDept}</div>
                    <div><b>النظام:</b> ${p.calcMode === 'أيام' ? '30 يوماً' : '208 ساعات'}</div>
                    <div><b>الإجازات السنوية:</b> ${p.usedLeaveDays} / 15 يوم</div>
                </div>
                <div style="background:#fff;border:1px solid #7dd3fc;border-radius:12px;padding:12px;font-size:13px;">
                    <div style="display:flex;justify-content:space-between;padding:6px 4px;border-bottom:1px solid #e2e8f0;"><span>الراتب الأساسي:</span><b>${p.base.toLocaleString()} ل.س</b></div>
                    <div style="display:flex;justify-content:space-between;padding:6px 4px;border-bottom:1px solid #e2e8f0;"><span>الدوام الفعلي (${p.workedUnits} ${p.unitLabel}):</span><b>${p.unitRate.toLocaleString()} ل.س/${p.unitLabel}</b></div>
                    <div style="display:flex;justify-content:space-between;padding:6px 4px;border-bottom:1px solid #e2e8f0;color:#065f46;"><span>الإضافي والمكافآت:</span><b>+${(p.overtimePay + p.bonus).toLocaleString()} ل.س</b></div>
                    <div style="display:flex;justify-content:space-between;padding:6px 4px;color:#9f1239;"><span>السلف والخصومات وحسم الغياب/الإجازات:</span><b>-${(p.manualDed + p.shortageDed).toLocaleString()} ل.س</b></div>
                </div>
                <div style="margin-top:14px;padding:14px 18px;border-radius:12px;background:#bae6fd;border:2px solid #0284c7;display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:15px;font-weight:900;">💰 صافي الراتب المستحق:</span>
                    <b style="font-size:21px;font-weight:900;">${p.netSalary.toLocaleString()} ل.س</b>
                </div>
                <div style="margin-top:10px;font-size:11px;font-weight:700;display:flex;justify-content:space-between;">
                    <span>اعتماد: ${pCfg.ownerName} (${pCfg.ownerRole})</span>
                    <span dir="ltr">${pCfg.ownerPhone}</span>
                </div>
            </div>
        `;

        const canvas = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
        const dataUrl = canvas.toDataURL("image/png");
        document.getElementById("payslipPreviewImageHolder").innerHTML = `<img src="${dataUrl}" class="max-w-full h-auto rounded-lg">`;
        const modal = document.getElementById("payslipPreviewModal");
        modal.classList.remove("hidden"); modal.classList.add("flex");

        document.getElementById("btnDownloadSlipPNG").onclick = () => {
            const a = document.createElement("a");
            a.href = dataUrl; a.download = `كشف_راتب_${emp.name}_${period}.png`; a.click();
        };
        document.getElementById("btnShareSlipWA").onclick = () => {
            const cleanNum = formatSyrianWhatsAppNumber(emp.phone);
            if (!cleanNum) { alert("لا يوجد رقم هاتف مسجل للموظف!"); return; }
            window.open(`https://wa.me/${cleanNum}`, "_blank", "noopener,noreferrer");
        };
    };

    window.closePayslipPreviewModal = function() {
        const m = document.getElementById("payslipPreviewModal");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    };

    // ==================== 13. بوابة رئيس القسم المنظمة والسهلة ====================
    function setupSimpleDeptHeadPage() {
        const formSection = document.getElementById("view-form");
        if (!formSection) return;
        if (!document.getElementById("dhIsolatedListPage")) {
            formSection.insertAdjacentHTML("beforebegin", `
                <section id="dhIsolatedListPage" class="hidden max-w-5xl mx-auto space-y-3">
                    <div class="lux-card p-4 flex flex-wrap items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <span class="basma-oval-emblem sm-emblem">${BASMA_OVAL_FP_SVG}</span>
                            <div>
                                <h3 class="text-base md:text-lg font-black">قسم: <span id="dhPortalTitleDept"></span></h3>
                                <p class="text-xs font-bold">إدارة موظفي القسم (تعديل البيانات، السلف والإضافي والخصم، الإجازات 15 يوم، صور الهوية، وواتساب)</p>
                            </div>
                        </div>
                        <button type="button" id="btnDhAddNewEmp" onclick="openDhEmployeeStandalonePage(null)" class="btn-lux btn-azure-primary"><span>➕ إضافة موظف جديد</span></button>
                    </div>
                    <div class="lux-card p-4 space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <input type="text" id="dhQuickSearchInput" oninput="renderDhEmployeesNamesList()" placeholder="🔍 ابحث باسم الموظف أو رقمه..." class="flex-1 lux-input">
                            <span class="px-3 py-1.5 rounded-lg border text-xs font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);">عدد الموظفين: <b id="dhPortalEmpCount" class="num-mono">0</b></span>
                        </div>
                        <div id="dhEmployeesClickableList" class="space-y-2.5"></div>
                    </div>
                </section>
            `);
        }
        const mainFormCol = formSection.querySelector(".lg\\:col-span-8");
        if (mainFormCol && !document.getElementById("dhBackToListBar")) {
            mainFormCol.insertAdjacentHTML("afterbegin", `
                <div id="dhBackToListBar" class="hidden lux-card p-3.5 flex flex-wrap items-center justify-between gap-2 border-2 border-sky-500">
                    <div class="flex items-center gap-2.5">
                        <button type="button" onclick="returnToDhEmployeesList()" class="btn-lux btn-azure-primary"><span>⬅️ رجوع لقائمة القسم</span></button>
                        <span id="dhStandaloneEmpHeader" class="text-sm font-black">بيانات الموظف</span>
                    </div>
                    <div id="dhStandaloneQuickActions" class="flex flex-wrap items-center gap-1.5"></div>
                </div>
            `);
        }
    }

    window.renderDhEmployeesNamesList = function() {
        if (sessionRole !== "dept_head" || !sessionDept) return;
        const perms = curComp().deptPermissions?.[sessionDept] || defaultDeptPerms;
        document.getElementById("dhPortalTitleDept").innerText = sessionDept;
        document.getElementById("btnDhAddNewEmp")?.classList.toggle("hidden", !perms.addEmp);

        const q = (document.getElementById("dhQuickSearchInput")?.value || "").trim().toLowerCase();
        const filtered = (curComp().employees || []).filter(e => e.mainDept === sessionDept && (!q || `${e.id} ${e.name} ${e.subDept} ${e.phone || ""}`.toLowerCase().includes(q)));
        document.getElementById("dhPortalEmpCount").innerText = filtered.length;

        const listBox = document.getElementById("dhEmployeesClickableList");
        if (!listBox) return;
        if (!filtered.length) { listBox.innerHTML = `<div class="p-6 text-center text-sm font-bold opacity-70">لا يوجد موظفون في قسم (${sessionDept}).</div>`; return; }

        listBox.innerHTML = filtered.map(e => {
            const st = getStatus(e.endDate);
            const p = calculateEmployeePayroll(e);
            const isStopped = st === "متوقف عن العمل";
            return `
                <div class="dept-emp-row ${isStopped ? 'is-stopped' : ''}">
                    <div class="flex items-center gap-3 min-w-[220px]">
                        <span class="px-2.5 py-1 rounded-lg border num-mono text-xs font-black" style="background: var(--card-elevated); border-color: var(--border-col);">#${e.id}</span>
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <span onclick="openDhEmployeeStandalonePage('${escAttrJs(e.id)}')" class="text-sm md:text-base font-black cursor-pointer hover:underline">${e.name}</span>
                                <span class="text-[11px] px-2 py-0.5 rounded border font-bold" style="background: var(--card-elevated); border-color: var(--border-col);">${e.subDept}</span>
                                <span class="text-[11px] px-2 py-0.5 rounded border font-bold">🌴 إجازات: ${p.usedLeaveDays}/15 يوم</span>
                            </div>
                            <div class="text-[11.5px] font-bold mt-0.5 opacity-85">
                                <span>الحالة: ${st}</span> |
                                <span>سلف/خصم: <b class="num-mono">${p.manualDed.toLocaleString()} ل.س</b></span> |
                                <span>إضافي/مكافآت: <b class="num-mono">+${(p.overtimePay + p.bonus).toLocaleString()} ل.س</b></span>
                            </div>
                            <div class="mt-1.5">${buildBiometricCheckboxHTML(e)}</div>
                        </div>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                        ${perms.editEmp ? `<button type="button" onclick="openDhEmployeeStandalonePage('${escAttrJs(e.id)}')" class="btn-lux btn-azure-primary"><span>✏️ تعديل</span></button>` : ''}
                        ${perms.finance ? `<button type="button" onclick="openQuickFinanceModal('${escAttrJs(e.id)}')" class="btn-basma-advance"><span>💰 سلفة / خصم</span></button>` : ''}
                        ${perms.leaves ? `<button type="button" onclick="openJustifiedLeaveModal('${escAttrJs(e.id)}')" class="btn-basma-leave"><span>🌴 إجازة</span></button>` : ''}
                        ${perms.whatsapp ? buildWhatsAppBadgeHTML(e) : ''}
                        ${perms.deleteEmp ? `<button type="button" onclick="deleteEmployeeById('${escAttrJs(e.id)}')" class="btn-lux btn-crimson-lux"><span>🗑️ حذف</span></button>` : ''}
                    </div>
                </div>
            `;
        }).join("");
    };

    window.openDhEmployeeStandalonePage = function(empId = null) {
        if (sessionRole !== "dept_head") return;
        const perms = curComp().deptPermissions?.[sessionDept] || defaultDeptPerms;
        if (empId && !perms.editEmp) { alert("صلاحية التعديل غير مفعلة لهذا القسم!"); return; }
        if (!empId && !perms.addEmp) { alert("صلاحية إضافة موظف غير مفعلة لهذا القسم!"); return; }
        dhActiveSubView = "detail";
        document.getElementById("dhIsolatedListPage")?.classList.add("hidden");
        const formSection = document.getElementById("view-form");
        formSection?.classList.remove("hidden");
        document.getElementById("dhBackToListBar")?.classList.remove("hidden");
        document.getElementById("deptHeadRosterCard")?.classList.add("hidden");
        formSection?.querySelector(".lg\\:col-span-4")?.classList.add("hidden");
        const mainCol = document.getElementById("dhBackToListBar")?.parentElement;
        if (mainCol) mainCol.className = "lg:col-span-12 max-w-4xl mx-auto space-y-4 w-full";
        document.getElementById("f_salary")?.parentElement?.classList.remove("hidden");

        if (empId) {
            loadEmployeeToForm(empId);
            const emp = curComp().employees.find(e => String(e.id).trim() === String(empId).trim());
            if (emp) {
                document.getElementById("dhStandaloneQuickActions").innerHTML = `
                    ${perms.finance ? `<button type="button" onclick="openQuickFinanceModal('${escAttrJs(emp.id)}')" class="btn-basma-advance"><span>💰 سلفة / خصم</span></button>` : ''}
                    ${perms.leaves ? `<button type="button" onclick="openJustifiedLeaveModal('${escAttrJs(emp.id)}')" class="btn-basma-leave"><span>🌴 إجازة</span></button>` : ''}
                    ${perms.whatsapp ? buildWhatsAppBadgeHTML(emp) : ''}
                `;
            }
        } else {
            injectExtendedFormFields();
            if (typeof enhanceFormWithDocTypeAndCivilReg === "function") enhanceFormWithDocTypeAndCivilReg();
            clearEmployeeForm();
            generateNextEmpId();
            try { injectLiveCamTriggersIntoUploadZones(); } catch (e) {}
            document.getElementById("dhStandaloneEmpHeader").innerText = `إضافة موظف جديد إلى قسم (${sessionDept})`;
            document.getElementById("dhStandaloneQuickActions").innerHTML = "";
        }
    };

    window.returnToDhEmployeesList = function() {
        if (sessionRole !== "dept_head") return;
        dhActiveSubView = "list";
        document.getElementById("view-form")?.classList.add("hidden");
        document.getElementById("dhIsolatedListPage")?.classList.remove("hidden");
        renderDhEmployeesNamesList();
    };

    // ==================== 14. نظام الفرز الشامل الموحد ====================
    window.applyGlobalTableSort = function(field, flipDirection = true) {
        if (flipDirection) {
            if (currentSortField === field) currentSortAsc = !currentSortAsc;
            else { currentSortField = field; currentSortAsc = true; }
        }
        const dir = currentSortAsc ? 1 : -1;
        Object.values(appData.companies || {}).forEach(comp => {
            if (!Array.isArray(comp.employees)) return;
            comp.employees.sort((a, b) => {
                if (field === "id") return ((parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0)) * dir;
                if (field === "name") return String(a.name || "").localeCompare(String(b.name || ""), "ar") * dir;
                if (field === "mainDept") {
                    const c = String(a.mainDept || "").localeCompare(String(b.mainDept || ""), "ar");
                    return c !== 0 ? c * dir : String(a.subDept || "").localeCompare(String(b.subDept || ""), "ar") * dir;
                }
                if (field === "subDept") return String(a.subDept || "").localeCompare(String(b.subDept || ""), "ar") * dir;
                if (field === "biometric") return ((b.biometricRegistered !== false ? 1 : 0) - (a.biometricRegistered !== false ? 1 : 0)) * dir;
                if (field === "age") return ((Number(calcAge(a.dob)) || 0) - (Number(calcAge(b.dob)) || 0)) * dir;
                if (field === "salary") return ((Number(a.salary) || 0) - (Number(b.salary) || 0)) * dir;
                if (field === "hireDate") return String(a.hireDate || "").localeCompare(String(b.hireDate || "")) * dir;
                if (field === "completeness") {
                    const scoreOf = (e) => {
                        let s = 0;
                        if (String(e.name || "").trim()) s++;
                        if (String(e.natId || "").trim()) s++;
                        if (String(e.phone || "").trim()) s++;
                        if (String(e.dob || "").trim()) s++;
                        if (String(e.hireDate || "").trim()) s++;
                        if ((e.idFrontImg && e.idFrontImg !== "") || (e.idBackImg && e.idBackImg !== "") || (e.civilRegImg && e.civilRegImg !== "")) s++;
                        return s;
                    };
                    const diff = scoreOf(a) - scoreOf(b);
                    return diff !== 0 ? diff * dir : ((parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
                }
                if (field === "status") return String(getStatus(a.endDate)).localeCompare(String(getStatus(b.endDate)), "ar") * dir;
                return 0;
            });
        });
        renderAllViews();
    };
    window.triggerTableSort = (k) => applyGlobalTableSort(k, true);

    function buildEnhancedSortBarHTML() {
        const items = [
            { k: "id", lbl: "🔢 الرقم (ID)" },
            { k: "mainDept", lbl: "🏢 القسم الرئيسي" },
            { k: "subDept", lbl: "📂 القسم الفرعي" },
            { k: "name", lbl: "🔤 الاسم" },
            { k: "biometric", lbl: "👆 مسجل بالبصمة" },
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
    }

    function refreshAllSortBarsAndBadges() {
        const targets = [
            document.getElementById("dashboardQuickTable")?.closest(".overflow-x-auto"),
            document.getElementById("masterTableBody")?.closest(".lux-card"),
            document.getElementById("payrollTableBody")?.closest(".overflow-x-auto"),
            document.getElementById("reportTableBody")?.closest(".overflow-x-auto"),
            document.getElementById("dhEmployeesClickableList")
        ];
        targets.forEach(box => {
            if (!box || !box.parentElement) return;
            const existingBars = Array.from(box.parentElement.querySelectorAll(":scope > .basma-universal-sort-bar"));
            if (existingBars.length > 0) {
                existingBars[0].outerHTML = buildEnhancedSortBarHTML();
                existingBars.slice(1).forEach(dup => dup.remove());
            } else {
                box.insertAdjacentHTML("beforebegin", buildEnhancedSortBarHTML());
            }
        });

        ["dashboardQuickTable", "masterTableBody"].forEach(tbodyId => {
            const tbody = document.getElementById(tbodyId);
            if (!tbody) return;
            Array.from(tbody.querySelectorAll("tr")).forEach(tr => {
                const idCell = tr.querySelector("td:nth-child(2)");
                const nameCell = tr.querySelector("td:nth-child(3)");
                if (!idCell || !nameCell) return;
                nameCell.querySelectorAll(".basma-bio-badges-holder, .v74-ss-inline-row, .ss-check-label").forEach(el => {
                    const holder = el.closest(".basma-bio-badges-holder") || el.closest(".mt-1") || el;
                    if (holder && holder !== nameCell) holder.remove();
                });
                const oldBadge = nameCell.querySelector(".fp-check-label")?.parentElement;
                if (oldBadge && oldBadge !== nameCell) {
                    const outer = oldBadge.closest(".mt-1") || oldBadge;
                    if (outer !== nameCell) outer.remove();
                }
                const emp = (curComp().employees || []).find(e => String(e.id).trim() === idCell.textContent.trim());
                if (emp) nameCell.insertAdjacentHTML("beforeend", `<div class="mt-1 basma-bio-badges-holder">${window.buildBiometricCheckboxHTML(emp)}</div>`);
            });
        });
    }

    // ==================== 15. جدول الرواتب الموحد ====================
    window.renderPayrollView = function() {
        ensureDataIntegrity();
        const depts = Object.keys(curComp().departments);
        const deptSel = document.getElementById("pay_deptFilter");
        if (deptSel) {
            const curVal = deptSel.value || "الكل";
            deptSel.innerHTML = `<option value="الكل">كل الأقسام</option>` + depts.map(d => `<option value="${d}">${d}</option>`).join("");
            if (depts.includes(curVal) || curVal === "الكل") deptSel.value = curVal;
        }
        const subDeptSel = document.getElementById("pay_subDeptFilter");
        if (subDeptSel) {
            const curSubVal = subDeptSel.value || "الكل";
            populateSubDeptDropdown("pay_deptFilter", "pay_subDeptFilter", true);
            if (Array.from(subDeptSel.options).some(o => o.value === curSubVal)) subDeptSel.value = curSubVal;
        }
        document.getElementById("pay_orgHeader").innerText = curComp().name;
        document.getElementById("pay_periodLabel").innerText = document.getElementById("pay_month")?.value || "2026-11";
        document.getElementById("pay_issueDate").innerText = getBasmaLocalDateIso();

        const headRow = document.querySelector("#payrollPaper thead tr");
        if (headRow) {
            headRow.innerHTML = `
                <th class="p-2 border">م</th>
                <th class="p-2 border" onclick="triggerTableSort('id')">ID ⇅</th>
                <th class="p-2 border text-right" onclick="triggerTableSort('name')">الاسم ⇅</th>
                <th class="p-2 border" onclick="triggerTableSort('mainDept')">القسم ⇅</th>
                <th class="p-2 border">النظام</th>
                <th class="p-2 border" onclick="triggerTableSort('salary')">الراتب الأساسي ⇅</th>
                <th class="p-2 border">الدوام الفعلي</th>
                <th class="p-2 border">الإضافي (×1.5)</th>
                <th class="p-2 border">🌴 إجازات مبررة<br><span class="text-[9.5px]">(15 يوم سنوياً)</span></th>
                <th class="p-2 border">حسم الغياب<br><span class="text-[9.5px]">وتجاوز الإجازة</span></th>
                <th class="p-2 border">المكافآت</th>
                <th class="p-2 border">السلف والخصم</th>
                <th class="p-2 border">صافي الراتب</th>
                <th class="p-2 border no-print">إجراءات سريعة</th>
            `;
        }

        const list = getFilteredPayrollEmployees();
        let sumBase = 0, sumOtPay = 0, sumShortDed = 0, sumBonus = 0, sumManualDed = 0, sumNet = 0;

        document.getElementById("payrollTableBody").innerHTML = list.map((e, idx) => {
            const p = calculateEmployeePayroll(e);
            const age = calcAge(e.dob), st = getStatus(e.endDate);
            const workField = p.calcMode === "أيام" ? "workDays" : "workHours";
            sumBase += p.base; sumOtPay += p.overtimePay; sumShortDed += p.shortageDed;
            sumBonus += p.bonus; sumManualDed += p.manualDed; sumNet += p.netSalary;
            return `
            <tr class="${getRowColorClass(age, st)}">
                <td class="p-1.5 border num-mono">${idx + 1}</td>
                <td class="p-1.5 border num-mono font-extrabold">${e.id}</td>
                <td class="p-1.5 border text-right font-extrabold">${e.name}</td>
                <td class="p-1.5 border font-bold">${e.mainDept}</td>
                <td class="p-1.5 border">
                    <select onchange="changeEmpCalcMode('${e.id}', this.value)" class="pay-live-input text-[11px]">
                        <option value="ساعات" ${p.calcMode === 'ساعات' ? 'selected' : ''}>208 س</option>
                        <option value="أيام" ${p.calcMode === 'أيام' ? 'selected' : ''}>30 يوم</option>
                    </select>
                </td>
                <td class="p-1.5 border num-mono font-bold">${p.base.toLocaleString()}</td>
                <td class="p-1.5 border">
                    <input type="number" step="0.5" min="0" value="${p.workedUnits}" onchange="updateEmpPayrollField('${e.id}', '${workField}', this.value)" class="pay-live-input w-16 num-mono">
                    <span class="text-[10px]">${p.unitLabel}</span>
                </td>
                <td class="p-1.5 border num-mono font-bold">+${p.overtimePay.toLocaleString()}<span class="block text-[9.5px]">(${p.overtimeUnits} ${p.unitLabel})</span></td>
                <td class="p-1.5 border num-mono">
                    <span class="font-extrabold">${p.usedLeaveDays} / 15 يوم</span>
                    ${p.excessLeaveDays > 0 ? `<span class="block text-[10px] text-rose-600 font-black">زائد: ${p.excessLeaveDays}ي (-${p.excessLeaveDed.toLocaleString()})</span>` : `<span class="block text-[9.5px] text-emerald-700">مأجورة</span>`}
                </td>
                <td class="p-1.5 border num-mono font-bold">-${p.shortageDed.toLocaleString()}</td>
                <td class="p-1.5 border num-mono font-bold">+${p.bonus.toLocaleString()}</td>
                <td class="p-1.5 border num-mono font-bold">-${p.manualDed.toLocaleString()}</td>
                <td class="p-1.5 border num-mono font-black text-sm" style="background: rgba(251, 191, 36, 0.25);">${p.netSalary.toLocaleString()}</td>
                <td class="p-1.5 border no-print">
                    <div class="inline-flex items-center justify-center gap-1 flex-nowrap">
                        <button onclick="openQuickFinanceModal('${escAttrJs(e.id)}')" class="btn-basma-advance"><span>💰 سلفة</span></button>
                        <button onclick="openJustifiedLeaveModal('${escAttrJs(e.id)}')" class="btn-basma-leave"><span>🌴 إجازة</span></button>
                        ${buildWhatsAppBadgeHTML(e)}
                        <button onclick="sharePayrollReportToWhatsApp('${escAttrJs(e.id)}')" class="btn-basma-holo-card" title="فتح محادثة الموظف مع تقرير الراتب جاهز للإرسال"><span>📲 مشاركة التقرير</span></button>
                    </div>
                </td>
            </tr>`;
        }).join("");

        document.getElementById("pay_kpiCount").innerText = list.length;
        document.getElementById("pay_kpiBase").innerText = sumBase.toLocaleString() + " ل.س";
        document.getElementById("pay_kpiOvertime").innerText = "+" + (sumOtPay + sumBonus).toLocaleString() + " ل.س";
        document.getElementById("pay_kpiDeduct").innerText = "-" + (sumShortDed + sumManualDed).toLocaleString() + " ل.س";
        document.getElementById("pay_kpiNet").innerText = sumNet.toLocaleString() + " ل.س";

        const footRow = document.querySelector("#payrollPaper tfoot tr");
        if (footRow) {
            footRow.innerHTML = `
                <td colspan="5" class="p-2 border text-left font-black">المجموع الكلي لمسير الرواتب:</td>
                <td class="p-2 border num-mono font-black">${sumBase.toLocaleString()}</td>
                <td class="p-2 border">—</td>
                <td class="p-2 border num-mono font-black">+${sumOtPay.toLocaleString()}</td>
                <td class="p-2 border">—</td>
                <td class="p-2 border num-mono font-black">-${sumShortDed.toLocaleString()}</td>
                <td class="p-2 border num-mono font-black">+${sumBonus.toLocaleString()}</td>
                <td class="p-2 border num-mono font-black">-${sumManualDed.toLocaleString()}</td>
                <td class="p-2 border num-mono font-black text-sm">${sumNet.toLocaleString()}</td>
                <td class="p-2 border no-print">ل.س</td>
            `;
        }
    };

    // ==================== 16. تسجيل الدخول الموحد (الموقع + المنشآت + الأقسام بكلمة المرور فقط) ====================
    window.attemptLogin = async function() {
        const userInp = (document.getElementById("loginFacilityUser")?.value || "").trim();
        const passInp = (document.getElementById("loginPass")?.value || "").trim();
        const errEl = document.getElementById("loginError");
        if (!passInp) return;

        await pullFromCloud(false);

        const norm = (str) => String(str || "").trim().toLowerCase().replace(/\s+/g, " ");
        const uNorm = norm(userInp);
        const pCfg = appData.platformConfig;

        let matchedCompany = null;
        if (uNorm) {
            matchedCompany = Object.values(appData.companies).find(c =>
                norm(c.name) === uNorm || norm(c.loginUser) === uNorm || norm(c.id) === uNorm || norm(c.name).includes(uNorm)
            );
        }

        const isOwnerAlias = !uNorm || ["بصمة", "منصة بصمة", "basma", "admin", norm(pCfg.ownerName), "علاء الدين العبود", "علاء"].includes(uNorm);

        // 1. دخول عبر رابط قسم مخصص (?dept=...)
        if (urlLockedDept) {
            const targetComp = matchedCompany || curComp();
            const expectedPass = String(targetComp.deptPasswords?.[urlLockedDept] || "dept2026").trim();
            if (passInp === expectedPass || passInp === String(appData.adminPass).trim()) {
                appData.activeCompanyId = targetComp.id;
                sessionRole = "dept_head";
                sessionDept = urlLockedDept;
                dhActiveSubView = "list";
                isMasterOwnerSession = false;
                completeUnifiedLogin(`مرحباً بك، رئيس قسم (${sessionDept})`);
                return;
            }
        }

        // 2. دخول رئيس قسم عبر كتابة كلمة السر فقط بدون اسم منشأة
        if (!uNorm && passInp !== String(appData.adminPass).trim()) {
            for (const comp of Object.values(appData.companies)) {
                const foundDept = Object.keys(comp.departments || {}).find(d => String(comp.deptPasswords?.[d] || "").trim() === passInp);
                if (foundDept) {
                    appData.activeCompanyId = comp.id;
                    sessionRole = "dept_head";
                    sessionDept = foundDept;
                    dhActiveSubView = "list";
                    isMasterOwnerSession = false;
                    completeUnifiedLogin(`مرحباً بك، رئيس قسم (${foundDept}) — ${comp.name}`);
                    return;
                }
            }
        }

        // 3. دخول منشأة محددة
        if (matchedCompany) {
            const matchedDept = Object.keys(matchedCompany.departments || {}).find(d => String(matchedCompany.deptPasswords?.[d] || "").trim() === passInp);
            if (matchedDept) {
                appData.activeCompanyId = matchedCompany.id;
                sessionRole = "dept_head";
                sessionDept = matchedDept;
                dhActiveSubView = "list";
                isMasterOwnerSession = false;
                completeUnifiedLogin(`مرحباً بك، رئيس قسم (${matchedDept}) — ${matchedCompany.name}`);
                return;
            }
            if (passInp === String(appData.adminPass).trim() || passInp === String(matchedCompany.facilityPass || appData.adminPass).trim()) {
                appData.activeCompanyId = matchedCompany.id;
                sessionRole = "hr";
                sessionDept = null;
                isMasterOwnerSession = (passInp === String(appData.adminPass).trim());
                completeUnifiedLogin(`تم الدخول إلى (${matchedCompany.name}) — ${pCfg.platformName}`);
                return;
            }
        }

        // 4. دخول مالك المنصة
        if (isOwnerAlias && passInp === String(appData.adminPass).trim()) {
            sessionRole = "hr";
            sessionDept = null;
            isMasterOwnerSession = true;
            completeUnifiedLogin(`أهلاً بك أستاذ ${pCfg.ownerName} في ${pCfg.platformName}`);
            return;
        }

        if (errEl) errEl.classList.remove("hidden");
        document.getElementById("loginPass").value = "";
        document.getElementById("loginPass").focus();
    };

    function completeUnifiedLogin(msg) {
        isLoggedIn = true;
        safeSaveAppDataToLocalStorage();
        document.getElementById("loginScreen").classList.add("hidden");
        document.getElementById("loginPass").value = "";
        document.getElementById("loginError")?.classList.add("hidden");
        playBasmaWelcomeMusic();
        renderAllViews();
        if (sessionRole === "dept_head") returnToDhEmployeesList();
        else switchTab("dashboard");
        showToast(msg);
    }

    // ==================== 17. بناء شاشة الدخول والهيدر ولوحة تحكم المالك (مع زر توليد كود جديد للأقسام) ====================
    window.changeTheme = function(themeName) {
        document.documentElement.setAttribute("data-theme", themeName);
        appData.theme = themeName;
        const sel = document.getElementById("themeSelector");
        if (sel) sel.value = themeName;
        persistData();
        showToast(themeName === "midnight-azure" ? "🌙 تم تفعيل الثيم الليلي ومزامنته مع كافة الأقسام" : "☀️ تم تفعيل الثيم النهاري ومزامنته مع كافة الأقسام");
    };

    function buildLoginAndHeaderOnce() {
        const pCfg = appData.platformConfig;
        document.title = `${pCfg.platformName} — ${pCfg.ownerName}`;

        const themeSel = document.getElementById("themeSelector");
        if (themeSel && !themeSel.hasAttribute("data-basma-themes")) {
            themeSel.setAttribute("data-basma-themes", "1");
            themeSel.innerHTML = `
                <option value="mist-sky">☀️ الثيم النهاري (سماوي بلوري وخط أسود)</option>
                <option value="midnight-azure">🌙 الثيم الليلي (كحلي ملكي وخط أبيض)</option>
            `;
            themeSel.value = appData.theme;
            document.documentElement.setAttribute("data-theme", appData.theme);
        }

        const loginCard = document.querySelector("#loginScreen > .lux-card");
        if (loginCard && !document.getElementById("basmaStableLoginBuilt")) {
            const params = new URLSearchParams(window.location.search);
            const compParam = params.get("comp") || params.get("facility");
            const deptParam = params.get("dept");
            let prefilledFacility = "";
            let isLockedFacility = false;
            if (compParam && appData.companies[compParam]) {
                appData.activeCompanyId = compParam;
                prefilledFacility = appData.companies[compParam].loginUser || appData.companies[compParam].name;
                isLockedFacility = true;
            }
            const hideUserBoxForDeptHead = Boolean(deptParam);

            loginCard.innerHTML = `
                <div id="basmaStableLoginBuilt" class="text-right space-y-5">
                    <div class="flex items-center justify-between pb-4 border-b" style="border-color: var(--border-col);">
                        <div class="flex items-center gap-3.5">
                            <div class="basma-oval-emblem" style="width:50px;height:66px;">${BASMA_OVAL_FP_SVG}</div>
                            <div>
                                <div class="flex items-center gap-2">
                                    <h1 class="text-2xl md:text-3xl basma-gold-title" id="ui_loginPlatformName">${pCfg.platformName}</h1>
                                    <span class="px-2.5 py-0.5 rounded-lg text-[11px] font-black border" style="background: var(--card-elevated); border-color: var(--border-col);">BASMA ERP</span>
                                </div>
                                <p class="text-xs font-bold mt-1" id="ui_loginPlatformSub">${pCfg.platformSub}</p>
                            </div>
                        </div>
                    </div>

                    <div class="p-3.5 rounded-xl border flex items-center justify-between text-xs" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div>
                            <span class="block text-[11px] font-bold">إدارة وملكية المنصة:</span>
                            <b class="text-base owner-shimmer-name block mt-0.5" id="ui_loginOwnerName">${pCfg.ownerName}</b>
                            <span class="text-[11px] font-bold block" id="ui_loginOwnerRole">${pCfg.ownerRole}</span>
                        </div>
                        <span class="px-3 py-1.5 rounded-lg num-mono text-sm owner-shimmer-phone border" style="background: var(--input-bg); border-color: var(--border-col);" dir="ltr" id="ui_loginOwnerPhone">${pCfg.ownerPhone}</span>
                    </div>

                    ${deptParam ? `<div class="p-3 rounded-xl bg-sky-500/15 border border-sky-400 text-xs text-center font-black">🔒 بوابة الدخول المباشر لرئيس قسم: (${deptParam}) — أدخل كلمة المرور فقط</div>` : ''}

                    <div class="space-y-3.5">
                        <div id="loginFacilityUserWrap" class="${hideUserBoxForDeptHead ? 'hidden' : ''}">
                            <label class="block text-xs font-extrabold mb-1.5">🏢 اسم المنشأة (أو اتركه فارغاً إذا كنت رئيس قسم):</label>
                            <input type="text" id="loginFacilityUser" value="${prefilledFacility}" ${isLockedFacility ? 'readonly' : ''}
                                placeholder="اكتب اسم المنشأة أو اتركه فارغاً..." autocomplete="off"
                                class="w-full lux-input font-bold text-right"
                                onkeydown="if(event.key==='Enter') document.getElementById('loginPass').focus()">
                        </div>
                        <div>
                            <label id="loginPassLabel" class="block text-xs font-extrabold mb-1.5">${deptParam ? '🔑 كلمة مرور رئيس قسم (' + deptParam + '):' : '🔑 كلمة المرور المعتمدة:'}</label>
                            <input type="password" id="loginPass" placeholder="أدخل كلمة المرور هنا..." autocomplete="off"
                                class="w-full lux-input num-mono font-black text-center text-lg tracking-widest"
                                onkeydown="if(event.key==='Enter') attemptLogin()">
                        </div>
                        <p id="loginError" class="text-xs font-extrabold hidden text-center bg-rose-500/20 py-2 rounded-lg border border-rose-500">
                            ⚠️ كلمة المرور غير صحيحة! يرجى المحاولة مرة أخرى.
                        </p>
                    </div>

                    <div class="space-y-2 pt-1">
                        <button type="button" onclick="attemptLogin()" class="w-full py-3 btn-lux btn-azure-primary text-sm justify-center"><span>تسجيل الدخول</span></button>
                        ${!deptParam ? `
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" onclick="promptMasterControlFromLogin()" class="py-2 btn-basma-advance justify-center !text-xs"><span>⚙️ لوحة تحكم المالك</span></button>
                            <button type="button" onclick="installPWAApp()" class="py-2 btn-lux btn-dark-lux justify-center !text-xs"><span>📲 تثبيت التطبيق</span></button>
                        </div>` : ''}
                    </div>
                </div>
            `;
        }

        const headerFirstDiv = document.querySelector("header > div:first-child");
        if (headerFirstDiv && !document.getElementById("basmaHeaderBrandBuilt")) {
            headerFirstDiv.className = "flex items-center gap-3.5";
            headerFirstDiv.innerHTML = `
                <div id="basmaHeaderBrandBuilt" class="basma-oval-emblem">${BASMA_OVAL_FP_SVG}</div>
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <span id="ui_headerPlatformTitle" class="text-xl md:text-2xl basma-gold-title">${pCfg.platformName}</span>
                        <span class="px-2.5 py-0.5 rounded-lg border text-xs font-extrabold" style="background: var(--card-elevated); border-color: var(--border-col);"><span id="ui_headerOwnerName" class="owner-shimmer-name">${pCfg.ownerName}</span></span>
                        <span id="headerRoleBadge" class="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold border" style="background: var(--card-elevated); border-color: var(--border-col);">${pCfg.ownerRole}</span>
                        <span class="px-2.5 py-0.5 rounded-lg border" style="background: var(--input-bg); border-color: var(--border-col);" dir="ltr"><span id="ui_headerOwnerPhone" class="num-mono text-[12px] owner-shimmer-phone">${pCfg.ownerPhone}</span></span>
                    </div>
                    <div class="flex items-center gap-2 mt-1">
                        <span class="w-2 h-2 rounded-full bg-sky-500"></span>
                        <h2 id="headerCompanyTitle" class="font-extrabold text-xs md:text-sm">${curComp().name}</h2>
                    </div>
                </div>
            `;
        }

        const hrControls = document.getElementById("hrHeaderControls");
        if (hrControls && !document.getElementById("btnBasmaMasterSettings")) {
            hrControls.insertAdjacentHTML("afterbegin", `
                <button id="btnBasmaMasterSettings" onclick="openBasmaMasterControl()" class="btn-basma-advance"><span>⚙️ إعدادات وصلاحيات بصمة</span></button>
                <button id="btnBasmaSoundToggle" onclick="toggleBasmaSound()" class="btn-lux btn-dark-lux" title="تشغيل أو كتم أصوات الترحيب والنقر"><span>${pCfg.soundEnabled !== false ? '🔊 الصوت: مفعل' : '🔇 الصوت: مكتوم'}</span></button>
            `);
        }

        // ضمان إظهار زر (+ منشأة جديدة) للمدير العام دائماً
        const compSel = document.getElementById("companySelector");
        if (compSel && compSel.parentElement) {
            const box = compSel.parentElement;
            box.id = "companySwitcherBox";
            const addBtn = box.querySelector("button[onclick*='openNewCompanyModal']");
            if (addBtn) addBtn.innerHTML = `<span>🏢 + منشأة جديدة</span>`;
        }
    }

    window.promptMasterControlFromLogin = function() {
        const pass = prompt("🔒 أدخل كلمة المرور الخاصة بمالك المنصة (علاء الدين العبود):");
        if (pass === null) return;
        if (pass.trim() !== String(appData.adminPass).trim()) { alert("❌ كلمة المرور غير صحيحة!"); return; }
        isMasterOwnerSession = true;
        openBasmaMasterControl(true);
    };

    window.generateNewDeptCode = function(deptName) {
        const randCode = String(Math.floor(100000 + Math.random() * 900000));
        const inp = document.querySelector(`[data-mc-dept-pass="${deptName}"]`);
        if (inp) {
            inp.value = randCode;
            inp.focus();
            inp.select();
        }
        showToast(`🔑 تم توليد كود جديد لقسم (${deptName}): ${randCode} — اضغط حفظ لاعتماده`);
    };

    window.openBasmaMasterControl = function(skipPrompt = false) {
        if (!skipPrompt && !isMasterOwnerSession) {
            const pass = prompt("🔒 هذه اللوحة خاصة بمالك المنصة. أدخل كلمة المرور الرئيسية:");
            if (pass === null) return;
            if (pass.trim() !== String(appData.adminPass).trim()) { alert("❌ كلمة المرور غير صحيحة!"); return; }
            isMasterOwnerSession = true;
        }
        ensureDataIntegrity();

        const oldModal = document.getElementById("basmaMasterControlModal");
        if (oldModal) oldModal.remove();

        document.body.insertAdjacentHTML("beforeend", `
            <div id="basmaMasterControlModal" class="fixed inset-0 z-[105] bg-slate-950/75 flex items-center justify-center p-4">
                <div class="lux-card max-w-5xl w-full p-6 text-right max-h-[92vh] overflow-y-auto space-y-5 border-2 border-sky-500">
                    <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style="border-color: var(--border-col);">
                        <div class="flex items-center gap-3.5">
                            <div class="basma-oval-emblem">${BASMA_OVAL_FP_SVG}</div>
                            <div>
                                <h3 class="text-lg font-black basma-gold-title">⚙️ لوحة التحكم المركزية وصلاحيات الأقسام — منصة بصمة</h3>
                                <p class="text-xs font-bold">إدارة المنشآت، توليد كلمات سر الأقسام، الصلاحيات، والنسخ الاحتياطي</p>
                            </div>
                        </div>
                        <button type="button" onclick="closeBasmaMasterControl()" class="btn-lux btn-dark-lux"><span>إغلاق ✕</span></button>
                    </div>

                    <div class="p-4 rounded-xl border-2 border-amber-400 space-y-2.5" style="background: linear-gradient(135deg, rgba(254, 243, 199, 0.35) 0%, var(--card-elevated) 100%);">
                        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2" style="border-color: var(--border-col);">
                            <h4 class="text-sm font-black text-amber-800">🌟 رابط المعاينة الخصوصي للتقييم والإعلان (VIP Demo)</h4>
                            <span class="px-2.5 py-0.5 rounded-full text-[10.5px] font-black bg-emerald-500/20 text-emerald-800 border border-emerald-500/40">دخول مباشر بدون كلمة سر ومعزول 100% عن بياناتك</span>
                        </div>
                        <p class="text-xs font-bold opacity-85">شارك هذا الرابط مع أي مدير موارد بشرية أو عميل محتمل ليجرب كافة ميزات المنصة ببيانات نموذجية آمنة:</p>
                        <div class="flex flex-wrap items-center gap-2">
                            <input type="text" id="mc_vipDemoLinkInput" readonly value="${window.location.origin + window.location.pathname}?demo=vip" class="flex-1 min-w-[220px] lux-input num-mono text-left text-xs font-bold" dir="ltr">
                            <button type="button" onclick="copyVipDemoLinkV61()" class="btn-lux btn-azure-primary !py-1.5 !px-3.5"><span>📋 نسخ الرابط</span></button>
                            <button type="button" onclick="shareVipDemoWhatsAppV61()" class="btn-lux btn-emerald-wa !py-1.5 !px-3.5"><span>💬 إرسال واتساب</span></button>
                            <a href="${window.location.origin + window.location.pathname}?demo=vip" target="_blank" rel="noopener noreferrer" class="btn-lux btn-dark-lux !py-1.5 !px-3.5"><span>👁️ معاينة</span></a>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-3" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <h4 class="text-sm font-black border-b pb-2" style="border-color: var(--border-col);">1. صلاحيات وكلمات سر رؤساء الأقسام (${curComp().name})</h4>
                        <div id="mc_deptPermissionsGrid" class="space-y-2.5 text-xs"></div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-3" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2" style="border-color: var(--border-col);">
                            <h4 class="text-sm font-black">2. إدارة المنشآت والروابط المستقلة</h4>
                            <button type="button" onclick="openNewCompanyModal(); closeBasmaMasterControl();" class="btn-basma-advance"><span>🏢 + إنشاء منشأة جديدة</span></button>
                        </div>
                        <div id="mc_facilitiesList" class="space-y-3 text-xs"></div>
                    </div>

                    <div class="p-4 rounded-xl border space-y-3" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <h4 class="text-sm font-black border-b pb-2" style="border-color: var(--border-col);">3. هوية المنصة، الخطوط الاحترافية (12 خطاً)، وكلمة المرور الرئيسية</h4>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                            <div><label class="block font-extrabold mb-1">اسم المنصة:</label><input type="text" id="mc_platformName" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-extrabold mb-1">اسم المالك:</label><input type="text" id="mc_ownerName" class="w-full lux-input font-bold"></div>
                            <div><label class="block font-extrabold mb-1">رقم الهاتف:</label><input type="text" id="mc_ownerPhone" class="w-full lux-input num-mono text-center font-bold" dir="ltr"></div>
                            <div><label class="block font-extrabold mb-1">🔑 كلمة مرور المالك:</label><input type="text" id="mc_adminPass" class="w-full lux-input num-mono text-center font-bold"></div>
                            <div class="md:col-span-2">
                                <label class="block font-extrabold mb-1">✒️ الخط الرسمي للمنصة والأقسام (12 خطاً احترافياً):</label>
                                <select id="mc_fontFamily" onchange="document.documentElement.style.setProperty('--basma-font', this.value)" class="w-full lux-input font-bold">
                                    <option value="'Tajawal', 'Almarai', sans-serif">1. خط تجوال (Tajawal — ناعم وعصري)</option>
                                    <option value="'Cairo', 'Tajawal', sans-serif">2. خط كايرو (Cairo — فخم وهندسي)</option>
                                    <option value="'Almarai', 'Tajawal', sans-serif">3. خط المراعي (Almarai — رسمي واضح)</option>
                                    <option value="'IBM Plex Sans Arabic', sans-serif">4. خط IBM Plex العربي (مؤسساتي عالمي)</option>
                                    <option value="'Readex Pro', 'Tajawal', sans-serif">5. خط ريدكس برو (Readex Pro — مستقبلي)</option>
                                    <option value="'Alexandria', 'Tajawal', sans-serif">6. خط الإسكندرية (Alexandria — انسيابي راقٍ)</option>
                                    <option value="'Noto Kufi Arabic', sans-serif">7. خط نوتو كوفي (Noto Kufi — رسمي إداري)</option>
                                    <option value="'Changa', 'Tajawal', sans-serif">8. خط تشانغا (Changa — عريض وجريء)</option>
                                    <option value="'El Messiri', 'Tajawal', sans-serif">9. خط المسيري (El Messiri — كلاسيكي فني)</option>
                                    <option value="'Amiri', serif">10. خط أميري (Amiri — تراثي رسمي فاخر)</option>
                                    <option value="'Rubik', 'Tajawal', sans-serif">11. خط روبيك (Rubik — حديث ومتناسق)</option>
                                    <option value="'Vazirmatn', 'Tajawal', sans-serif">12. خط وزيرمتن (Vazirmatn — تقني فائق الوضوح)</option>
                                </select>
                            </div>
                            <div class="md:col-span-2 flex items-end">
                                <div class="w-full p-2 rounded-lg border text-center text-xs font-bold" style="background: var(--card-bg); border-color: var(--border-col);">
                                    معاينة الخط المباشرة: منصة بصمة — علاء الدين العبود (0997811005)
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div><h4 class="text-sm font-black">4. النسخ الاحتياطي الشامل</h4><p class="font-bold">حفظ أو استعادة كامل قاعدة بيانات منصة بصمة</p></div>
                        <div class="flex flex-wrap gap-2">
                            <button type="button" onclick="exportFullBasmaBackup()" class="btn-lux btn-ocean-royal"><span>📥 تحميل نسخة احتياطية (JSON)</span></button>
                            <label class="btn-lux btn-dark-lux cursor-pointer"><span>📂 استعادة نسخة</span><input type="file" accept=".json" class="hidden" onchange="importFullBasmaBackup(event)"></label>
                        </div>
                    </div>

                    <div class="flex justify-end gap-2.5 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="closeBasmaMasterControl()" class="btn-lux btn-dark-lux"><span>إلغاء</span></button>
                        <button type="button" onclick="saveBasmaMasterControl()" class="btn-lux btn-azure-primary !px-7"><span>💾 حفظ واعتماد الإعدادات</span></button>
                    </div>
                </div>
            </div>
        `);

        const pCfg = appData.platformConfig;
        document.getElementById("mc_platformName").value = pCfg.platformName || "منصة بصمة";
        document.getElementById("mc_ownerName").value = pCfg.ownerName || "علاء الدين العبود";
        document.getElementById("mc_ownerPhone").value = pCfg.ownerPhone || "0997811005";
        document.getElementById("mc_adminPass").value = appData.adminPass || "2026";
        const fSel = document.getElementById("mc_fontFamily");
        if (fSel) fSel.value = pCfg.fontFamily || "'Tajawal', 'Almarai', sans-serif";

        const baseUrl = window.location.origin + window.location.pathname;
        document.getElementById("mc_deptPermissionsGrid").innerHTML = Object.keys(curComp().departments || {}).map(dept => {
            const p = curComp().deptPermissions[dept] || { ...defaultDeptPerms };
            const pass = curComp().deptPasswords[dept] || "dept2026";
            const deptLink = (typeof window.buildBasmaPortalUrlV106 === "function")
                ? window.buildBasmaPortalUrlV106("dept", { compId: curComp().id, deptName: dept })
                : `${baseUrl}?${BASMA_CLIENT_SLUG ? "c=" + encodeURIComponent(BASMA_CLIENT_SLUG) + "&" : ""}comp=${encodeURIComponent(curComp().id)}&dept=${encodeURIComponent(dept)}`;
            return `
                <div class="p-3 rounded-xl border space-y-2" style="background: var(--card-bg); border-color: var(--border-col);">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--border-col);">
                        <div class="flex items-center gap-2">
                            <b class="text-sm font-black">قسم: ${dept}</b>
                            <button type="button" onclick="copyDeptLink('${deptLink.replace(/'/g, "\\'")}')" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]"><span>📋 نسخ رابط القسم</span></button>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5">
                            <span class="font-bold">كلمة السر:</span>
                            <input type="text" data-mc-dept-pass="${dept}" value="${pass}" class="lux-input !h-7 !w-32 num-mono text-center">
                            <button type="button" onclick="generateNewDeptCode('${dept.replace(/'/g, "\\'")}')" class="btn-basma-advance !py-1 !px-2.5 !text-[11px]"><span>🔑 توليد كود جديد</span></button>
                        </div>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-7 gap-2 pt-1">
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="addEmp" ${p.addEmp ? 'checked' : ''} class="w-4 h-4 accent-sky-600"><span>➕ إضافة</span></label>
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="editEmp" ${p.editEmp ? 'checked' : ''} class="w-4 h-4 accent-sky-600"><span>✏️ تعديل</span></label>
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="finance" ${p.finance ? 'checked' : ''} class="w-4 h-4 accent-sky-600"><span>💰 سلفة/خصم</span></label>
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="leaves" ${p.leaves ? 'checked' : ''} class="w-4 h-4 accent-sky-600"><span>🌴 إجازة</span></label>
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="whatsapp" ${p.whatsapp ? 'checked' : ''} class="w-4 h-4 accent-sky-600"><span>💬 واتساب</span></label>
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="viewSalary" ${p.viewSalary ? 'checked' : ''} class="w-4 h-4 accent-sky-600"><span>👁️ الراتب</span></label>
                        <label class="flex items-center gap-1.5 cursor-pointer font-bold text-rose-600"><input type="checkbox" data-perm-dept="${dept}" data-perm-key="deleteEmp" ${p.deleteEmp ? 'checked' : ''} class="w-4 h-4 accent-rose-600"><span>🗑️ حذف</span></label>
                    </div>
                </div>
            `;
        }).join("");

        document.getElementById("mc_facilitiesList").innerHTML = Object.values(appData.companies).map(c => {
            const facLink = (typeof window.buildBasmaPortalUrlV106 === "function")
                ? window.buildBasmaPortalUrlV106("facility", { compId: c.id })
                : `${baseUrl}?${BASMA_CLIENT_SLUG ? "c=" + encodeURIComponent(BASMA_CLIENT_SLUG) + "&" : ""}comp=${encodeURIComponent(c.id)}`;
            return `
                <div class="p-3 rounded-xl border space-y-2" style="background: var(--card-bg); border-color: var(--border-col);">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        <div><label class="block font-extrabold mb-1">اسم المنشأة:</label><input type="text" data-mc-comp-name="${c.id}" value="${c.name}" class="w-full lux-input font-bold"></div>
                        <div><label class="block font-extrabold mb-1">اسم المستخدم:</label><input type="text" data-mc-comp-user="${c.id}" value="${c.loginUser || c.name}" class="w-full lux-input font-bold"></div>
                        <div><label class="block font-extrabold mb-1">كلمة مرور المنشأة:</label><input type="text" data-mc-comp-pass="${c.id}" value="${c.facilityPass || appData.adminPass}" class="w-full lux-input num-mono text-center font-bold"></div>
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--border-col);">
                        <input type="text" readonly value="${facLink}" class="flex-1 lux-input !h-7 !text-[11px] num-mono" dir="ltr">
                        <div class="flex items-center gap-1.5">
                            <button type="button" onclick="copyDeptLink('${facLink.replace(/'/g, "\\'")}')" class="btn-basma-advance !py-1 !px-3"><span>📋 نسخ الرابط</span></button>
                            <button type="button" onclick="switchCompany('${escAttrJs(c.id)}'); closeBasmaMasterControl();" class="btn-lux btn-azure-primary !py-1 !px-3"><span>فتح المنشأة</span></button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    };

    window.closeBasmaMasterControl = function() {
        document.getElementById("basmaMasterControlModal")?.remove();
    };

    window.saveBasmaMasterControl = async function() {
        const pCfg = appData.platformConfig;
        pCfg.platformName = document.getElementById("mc_platformName").value.trim() || "منصة بصمة";
        pCfg.ownerName = document.getElementById("mc_ownerName").value.trim() || "علاء الدين العبود";
        pCfg.ownerPhone = document.getElementById("mc_ownerPhone").value.trim() || "0997811005";
        const newFont = document.getElementById("mc_fontFamily")?.value;
        if (newFont) {
            pCfg.fontFamily = newFont;
            document.documentElement.style.setProperty("--basma-font", newFont);
        }
        const newPass = document.getElementById("mc_adminPass").value.trim();
        if (newPass) appData.adminPass = newPass;

        document.querySelectorAll("[data-mc-dept-pass]").forEach(inp => {
            const d = inp.getAttribute("data-mc-dept-pass");
            if (d && inp.value.trim()) curComp().deptPasswords[d] = inp.value.trim();
        });
        document.querySelectorAll("[data-perm-dept]").forEach(chk => {
            const d = chk.getAttribute("data-perm-dept"), k = chk.getAttribute("data-perm-key");
            if (!curComp().deptPermissions[d]) curComp().deptPermissions[d] = { ...defaultDeptPerms };
            curComp().deptPermissions[d][k] = chk.checked;
        });
        document.querySelectorAll("[data-mc-comp-name]").forEach(inp => {
            const cid = inp.getAttribute("data-mc-comp-name");
            if (appData.companies[cid] && inp.value.trim()) appData.companies[cid].name = inp.value.trim();
        });
        document.querySelectorAll("[data-mc-comp-user]").forEach(inp => {
            const cid = inp.getAttribute("data-mc-comp-user");
            if (appData.companies[cid] && inp.value.trim()) appData.companies[cid].loginUser = inp.value.trim();
        });
        document.querySelectorAll("[data-mc-comp-pass]").forEach(inp => {
            const cid = inp.getAttribute("data-mc-comp-pass");
            if (appData.companies[cid] && inp.value.trim()) appData.companies[cid].facilityPass = inp.value.trim();
        });

        if (document.getElementById("ui_headerPlatformTitle")) document.getElementById("ui_headerPlatformTitle").innerText = pCfg.platformName;
        if (document.getElementById("ui_headerOwnerName")) document.getElementById("ui_headerOwnerName").innerText = pCfg.ownerName;
        if (document.getElementById("ui_headerOwnerPhone")) document.getElementById("ui_headerOwnerPhone").innerText = pCfg.ownerPhone;

        closeBasmaMasterControl();
        await persistData();
        showToast("✅ تم حفظ الإعدادات وكلمات السر والصلاحيات بنجاح");
    };

    window.exportFullBasmaBackup = function() {
        const blob = new Blob([JSON.stringify(appData, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `نسخة_احتياطية_منصة_بصمة_${getBasmaLocalDateIso()}.json`;
        a.click(); URL.revokeObjectURL(url);
        showToast("📥 تم تحميل النسخة الاحتياطية الكاملة");
    };

    window.importFullBasmaBackup = function(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const parsed = JSON.parse(e.target.result);
                if (parsed && parsed.companies) {
                    appData = parsed; ensureDataIntegrity();
                    safeSaveAppDataToLocalStorage();
                    closeBasmaMasterControl();
                    renderAllViews();
                    showToast("✅ تمت استعادة النسخة الاحتياطية بنجاح");
                }
            } catch (err) { alert("❌ ملف النسخة الاحتياطية غير صالح!"); }
        };
        reader.readAsText(file);
    };

    // ==================== 18. شريط الحقوق الرسمي ودورة العرض الموحدة ====================
    function injectBasmaFooterCopyrights() {
        if (document.getElementById("basmaOfficialFooter")) return;
        const pCfg = appData.platformConfig || {};
        document.body.insertAdjacentHTML("beforeend", `
            <footer id="basmaOfficialFooter" class="no-print">
                <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <span class="basma-gold-title text-sm">${pCfg.platformName || 'منصة بصمة'}</span>
                        <span>— جميع الحقوق محفوظة © ${new Date().getFullYear()}</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <span>تصميم وإدارة وملكية: <b class="owner-shimmer-name">${pCfg.ownerName || 'علاء الدين العبود'}</b> (${pCfg.ownerRole || 'مدير الموارد البشرية HR'})</span>
                        <span>| هاتف: <b class="num-mono owner-shimmer-phone" dir="ltr">${pCfg.ownerPhone || '0997811005'}</b></span>
                        <span class="hidden sm:inline">|</span>
                        <span class="inline-flex flex-wrap items-center gap-1.5 num-mono text-[11px]" dir="ltr">
                            <a href="mailto:info@basma-hr.com" class="hover:underline text-sky-300 no-underline">info@basma-hr.com</a>
                            <span>•</span>
                            <a href="mailto:support@basma-hr.com" class="hover:underline text-emerald-300 no-underline">support@basma-hr.com</a>
                            <span>•</span>
                            <a href="mailto:alaa@basma-hr.com" class="hover:underline text-amber-300 no-underline">alaa@basma-hr.com</a>
                        </span>
                    </div>
                </div>
            </footer>
        `);
    }

    window.applyRolePermissionsToUI = function() {
        setupSimpleDeptHeadPage();
        const isDeptHead = (sessionRole === "dept_head" && sessionDept);
        const pCfg = appData.platformConfig;
        const roleBadge = document.getElementById("headerRoleBadge");
        if (roleBadge) roleBadge.innerText = isDeptHead ? `رئيس قسم (${sessionDept})` : pCfg.ownerRole;

        ["hrHeaderControls", "hrExcelControls", "hrNavTabs", "btnResetFactoryNav", "btnEditLabelsForm", "hrSidebarShortcuts", "deptAddBoxCard", "btnBasmaMasterSettings"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.toggle("hidden", isDeptHead);
        });
        document.getElementById("deptHeadNavInfo")?.classList.toggle("hidden", !isDeptHead);

        const listPage = document.getElementById("dhIsolatedListPage");
        const formSection = document.getElementById("view-form");
        const backBar = document.getElementById("dhBackToListBar");
        const sideCol = formSection?.querySelector(".lg\\:col-span-4");
        const mainCol = document.getElementById("dhBackToListBar")?.parentElement;

        if (isDeptHead) {
            document.getElementById("activeDeptHeadName").innerText = sessionDept;
            ["dashboard", "payroll", "search", "reports", "master", "stats", "talent"].forEach(t => document.getElementById("view-" + t)?.classList.add("hidden"));
            document.getElementById("deptHeadRosterCard")?.classList.add("hidden");
            if (dhActiveSubView === "list") {
                formSection?.classList.add("hidden");
                listPage?.classList.remove("hidden");
                renderDhEmployeesNamesList();
            } else {
                listPage?.classList.add("hidden");
                formSection?.classList.remove("hidden");
                backBar?.classList.remove("hidden");
            }
        } else {
            listPage?.classList.add("hidden");
            backBar?.classList.add("hidden");
            sideCol?.classList.remove("hidden");
            if (mainCol) mainCol.className = "lg:col-span-8 space-y-4";
            document.getElementById("f_salary")?.parentElement?.classList.remove("hidden");
            const compBox = document.getElementById("companySwitcherBox");
            if (compBox) { compBox.classList.remove("hidden"); compBox.style.display = "inline-flex"; }
        }
    };

    window.renderAllViews = function() {
        ensureDataIntegrity();
        buildLoginAndHeaderOnce();
        injectBackgroundWatermark();
        injectExtendedFormFields();
        injectBasmaFooterCopyrights();

        if (appData.theme) {
            document.documentElement.setAttribute("data-theme", appData.theme);
            const tSel = document.getElementById("themeSelector");
            if (tSel) tSel.value = appData.theme;
        }
        if (appData.platformConfig && appData.platformConfig.fontFamily) {
            document.documentElement.style.setProperty("--basma-font", appData.platformConfig.fontFamily);
        }
        document.getElementById("loginScreen")?.classList.toggle("hidden", Boolean(isLoggedIn));

        applyRolePermissionsToUI();
        applyFieldLabelsToUI();
        renderCompanySelector();
        refreshDepartmentDropdowns();
        updateLiveFormPreview();
        renderAlertsUI();

        if (sessionRole === "hr") {
            renderDashboard();
            renderPayrollView();
            renderMasterTable();
            generateCustomReport();
            renderStats();
            renderQuickEmployeeChips();
            runSmartSearch();
        } else {
            renderDhEmployeesNamesList();
        }
        refreshAllSortBarsAndBadges();
    };


    // ==================== 19. حزمة الترقية v3: استيراد إكسل ذكي بتحديد الأعمدة + إخراج القيد A4 + PDF مباشر للرواتب ====================

    // 19.1 ضمان حقل إخراج القيد في بيانات الموظفين
    let tempCivilRegData = "";
    function ensureCivilRegSchema() {
        Object.values(appData.companies || {}).forEach(c => {
            (c.employees || []).forEach(e => {
                if (e.civilRegImg === undefined) e.civilRegImg = "";
                if (!e.docTypePref) e.docTypePref = "id";
            });
        });
    }
    ensureCivilRegSchema();

    // 19.2 حقن القائمة المنسدلة (هوية شخصية / إخراج قيد) ومربع رفع إخراج القيد داخل استمارة الموظف
    function enhanceFormWithDocTypeAndCivilReg() {
        const bioSec = document.getElementById("basmaPersonalExtraFieldsWrap");
        if (!bioSec || document.getElementById("docTypeSelectorBar")) return;

        const uploadGrid = bioSec.querySelector(".grid.grid-cols-1.md\\:grid-cols-3.gap-3\\.5");
        if (!uploadGrid) return;

        uploadGrid.insertAdjacentHTML("beforebegin", `
            <div id="docTypeSelectorBar" class="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border" style="background: var(--card-bg); border-color: var(--border-col);">
                <div class="flex flex-wrap items-center gap-2.5 text-xs">
                    <span class="font-black">📁 اختر نوع الوثيقة المراد رفعها:</span>
                    <select id="f_docTypeSelector" onchange="toggleFormDocUploadZones(this.value)" class="lux-input !h-8 !py-0.5 font-extrabold">
                        <option value="id">🪪 الهوية الشخصية (وجه + قفا)</option>
                        <option value="civil">📜 إخراج قيد (فردي / عائلي)</option>
                        <option value="both">📂 عرض الكل (هوية + إخراج قيد)</option>
                    </select>
                </div>
                <div id="civilPdfExportBtns" class="hidden flex flex-wrap items-center gap-2">
                    <button type="button" onclick="exportCurrentFormCivilRegToPdf(false)" class="btn-lux btn-azure-primary !py-1.5 !px-3.5 !text-xs">
                        <span>🖨️ تصدير إخراج القيد PDF (ملوّن A4)</span>
                    </button>
                    <button type="button" onclick="exportCurrentFormCivilRegToPdf(true)" class="btn-lux btn-dark-lux !py-1.5 !px-3 !text-xs">
                        <span>🖨️ PDF أبيض وأسود</span>
                    </button>
                </div>
            </div>
        `);

        // إضافة بطاقة رفع إخراج القيد بجانب البطاقات الموجودة
        uploadGrid.insertAdjacentHTML("beforeend", `
            <div id="zone_civilRegCard" class="id-upload-zone hidden md:col-span-2" onclick="document.getElementById('inp_civilRegFile').click()">
                <input type="file" id="inp_civilRegFile" accept="image/*" class="hidden" onchange="handleCivilRegUpload(event)">
                <div class="flex items-center justify-between gap-1 text-xs font-extrabold">
                    <span>📜 صورة إخراج القيد (فردي / عائلي)</span>
                    <div class="flex items-center gap-1">
                        <button type="button" onclick="openBasmaLiveCam(event, 'civil')" class="blc-open-trigger px-2.5 py-0.5 rounded-full bg-amber-500 text-white text-[10.5px] font-black shadow">📸 كاميرا</button>
                        <span class="px-2 py-0.5 rounded bg-sky-500/20 text-[10.5px]">📁 رفع</span>
                    </div>
                </div>
                <img id="prev_civilRegImg" src="" alt="" class="id-thumb-preview hidden" style="height:145px;">
                <p id="hint_civilRegImg" class="text-[11px] font-bold opacity-70 my-auto py-5">اضغط لرفع أو تصوير إخراج القيد (يُقص ويُجهّز لورقة A4 كاملة مع البيانات بالأسفل)</p>
                <div id="ctrl_civilRegImg" class="hidden flex items-center justify-center gap-2 mt-1.5" onclick="event.stopPropagation()">
                    <button type="button" onclick="rotateFormCivilReg()" class="px-2.5 py-0.5 rounded bg-sky-100 border border-sky-400 text-[10.5px] font-extrabold text-sky-900">🔄 تدوير 90°</button>
                    <button type="button" onclick="clearFormCivilReg()" class="px-2.5 py-0.5 rounded bg-rose-100 border border-rose-300 text-[10.5px] font-extrabold text-rose-800">حذف ✕</button>
                </div>
            </div>
        `);

        // إعطاء معرّفات لبطاقتي الهوية للتحكم بإظهارهما وإخفائهما
        const cards = uploadGrid.querySelectorAll(":scope > .id-upload-zone");
        if (cards[1]) cards[1].id = "zone_idFrontCard";
        if (cards[2]) cards[2].id = "zone_idBackCard";
    }

    window.toggleFormDocUploadZones = function(mode) {
        const fCard = document.getElementById("zone_idFrontCard");
        const bCard = document.getElementById("zone_idBackCard");
        const cCard = document.getElementById("zone_civilRegCard");
        const cBtns = document.getElementById("civilPdfExportBtns");

        if (mode === "id") {
            fCard?.classList.remove("hidden");
            bCard?.classList.remove("hidden");
            cCard?.classList.add("hidden");
            cBtns?.classList.add("hidden");
        } else if (mode === "civil") {
            fCard?.classList.add("hidden");
            bCard?.classList.add("hidden");
            cCard?.classList.remove("hidden");
            cBtns?.classList.remove("hidden");
        } else {
            fCard?.classList.remove("hidden");
            bCard?.classList.remove("hidden");
            cCard?.classList.remove("hidden");
            cBtns?.classList.remove("hidden");
        }
    };

    function updateCivilRegPreviewUI(dataUrl) {
        const img = document.getElementById("prev_civilRegImg");
        const hint = document.getElementById("hint_civilRegImg");
        const ctrl = document.getElementById("ctrl_civilRegImg");
        if (dataUrl && (dataUrl.startsWith("data:image") || dataUrl.startsWith("http://") || dataUrl.startsWith("https://") || dataUrl.startsWith("uploads/"))) {
            if (img) { img.src = dataUrl; img.classList.remove("hidden"); }
            if (hint) hint.classList.add("hidden");
            if (ctrl) ctrl.classList.remove("hidden");
        } else {
            if (img) { img.src = ""; img.classList.add("hidden"); }
            if (hint) hint.classList.remove("hidden");
            if (ctrl) ctrl.classList.add("hidden");
            const inp = document.getElementById("inp_civilRegFile");
            if (inp) inp.value = "";
        }
    }

    window.handleCivilRegUpload = async function(ev) {
        const file = ev.target.files?.[0];
        if (!file) return;
        try {
            showToast("✂️ جاري معالجة صورة إخراج القيد بدقة عالية HD...");
            let hdUrl = await readHighResImageFile(file, true);
            hdUrl = await smartCropAndOrientIDCard(hdUrl, { autoCrop: true, forceLandscape: false, blackAndWhite: false });
            tempCivilRegData = hdUrl;
            updateCivilRegPreviewUI(hdUrl);
            showToast("✅ تم إرفاق صورة إخراج القيد بدقة HD (اضغط حفظ لاعتمادها)");
        } catch (err) {
            alert("تعذر قراءة ملف الصورة!");
        }
    };

    window.rotateFormCivilReg = async function() {
        if (!tempCivilRegData) return;
        tempCivilRegData = await rotateImage90(tempCivilRegData);
        updateCivilRegPreviewUI(tempCivilRegData);
        showToast("🔄 تم تدوير صورة إخراج القيد 90°");
    };

    window.clearFormCivilReg = function() {
        tempCivilRegData = "";
        updateCivilRegPreviewUI("");
    };

    // ربط إخراج القيد بحفظ وتحميل وتفريغ استمارة الموظف
    const v2ReadFormObj = window.readFormObject;
    window.readFormObject = function() {
        const obj = v2ReadFormObj();
        obj.civilRegImg = tempCivilRegData || "";
        obj.docTypePref = document.getElementById("f_docTypeSelector")?.value || "id";
        if (obj.id) {
            saveMediaToDB(curComp().id, obj.id, "civil", obj.civilRegImg);
        }
        return obj;
    };

    const v2LoadEmpForm = window.loadEmployeeToForm;
    window.loadEmployeeToForm = async function(empId) {
        await v2LoadEmpForm(empId);
        enhanceFormWithDocTypeAndCivilReg();
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const idbCivil = await getMediaFromDB(curComp().id, emp.id, "civil");
        tempCivilRegData = (emp.civilRegImg && (emp.civilRegImg.startsWith("http://") || emp.civilRegImg.startsWith("https://") || emp.civilRegImg.startsWith("uploads/"))) ? emp.civilRegImg : ((idbCivil && idbCivil.startsWith("data:image")) ? idbCivil : ((emp.civilRegImg && emp.civilRegImg.startsWith("data:image")) ? emp.civilRegImg : ""));
        updateCivilRegPreviewUI(tempCivilRegData);

        const sel = document.getElementById("f_docTypeSelector");
        const mode = emp.docTypePref || (tempCivilRegData && !tempIdFrontData ? "civil" : "id");
        if (sel) { sel.value = mode; toggleFormDocUploadZones(mode); }
    };

    const v2ClearForm = window.clearEmployeeForm;
    window.clearEmployeeForm = function() {
        v2ClearForm();
        clearFormCivilReg();
        const sel = document.getElementById("f_docTypeSelector");
        if (sel) { sel.value = "id"; toggleFormDocUploadZones("id"); }
    };

    // 19.3 توليد ملف PDF لإخراج القيد على قد صفحة A4 كاملة مع جدول البيانات الوظيفية بالأسفل
    window.exportCurrentFormCivilRegToPdf = async function(blackAndWhite = false) {
        if (!tempCivilRegData) {
            alert("⚠️ يرجى رفع صورة إخراج القيد أولاً!");
            return;
        }
        await generateFullA4CivilRegPDF({
            id: document.getElementById("f_id")?.value.trim() || "—",
            name: document.getElementById("f_name")?.value.trim() || "موظف",
            mainDept: document.getElementById("f_mainDept")?.value || "",
            subDept: document.getElementById("f_subDept")?.value || "",
            hireDate: document.getElementById("f_hireDate")?.value || "—",
            natId: document.getElementById("f_natId")?.value || "—",
            civilRegImg: tempCivilRegData
        }, blackAndWhite);
    };

    window.exportEmployeeCivilRegToPdf = async function(empId, blackAndWhite = false) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const idbCivil = await getMediaFromDB(curComp().id, emp.id, "civil");
        const civilImg = (emp.civilRegImg && (emp.civilRegImg.startsWith("http://") || emp.civilRegImg.startsWith("https://") || emp.civilRegImg.startsWith("uploads/"))) ? emp.civilRegImg : ((idbCivil && idbCivil.startsWith("data:image")) ? idbCivil : ((emp.civilRegImg && emp.civilRegImg.startsWith("data:image")) ? emp.civilRegImg : ""));
        if (!civilImg) { alert(`⚠️ لم يتم رفع صورة إخراج القيد للموظف (${emp.name}) بعد!`); return; }
        await generateFullA4CivilRegPDF({ ...emp, civilRegImg: civilImg }, blackAndWhite);
    };

    async function generateFullA4CivilRegPDF(empData, blackAndWhite = false) {
        showToast("🖨️ جاري تجهيز إخراج القيد بملف PDF مقاس A4 كامل...");
        const procCivil = await smartCropAndOrientIDCard(empData.civilRegImg, { autoCrop: true, forceLandscape: false, blackAndWhite });

        let stage = document.getElementById("a4CivilRegPdfStage");
        if (!stage) {
            stage = document.createElement("div");
            stage.id = "a4CivilRegPdfStage";
            stage.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;height:1123px;background:#ffffff;color:#0f172a;z-index:-1;";
            document.body.appendChild(stage);
        }

        const pCfg = appData.platformConfig || {};
        const issueDate = getBasmaLocalDateIso();
        const accent = blackAndWhite ? "#000000" : "#0369a1";
        const headerBg = blackAndWhite ? "#f8fafc" : "#f0f9ff";

        stage.innerHTML = `
            <div dir="rtl" style="width:794px;height:1123px;padding:24px 32px;background:#ffffff;color:#0f172a;font-family:'Tajawal','Almarai',sans-serif;display:flex;flex-direction:column;justify-content:space-between;border:1px solid #cbd5e1;">
                <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2.5px solid ${accent};padding-bottom:8px;">
                    <div>
                        <div style="font-size:19px;font-weight:900;color:#090d16;">${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}</div>
                        <div style="font-size:12.5px;font-weight:800;color:${accent};">وثيقة إخراج القيد المعتمدة للموظف</div>
                    </div>
                    <div style="text-align:left;font-size:11.5px;font-weight:800;background:${headerBg};border:1.5px solid ${accent};padding:4px 10px;border-radius:7px;">
                        <div>الرقم الوظيفي: #${empData.id} | التاريخ: ${issueDate}</div>
                    </div>
                </div>

                <!-- مساحة صورة إخراج القيد الكاملة (تملأ معظم صفحة A4) -->
                <div id="pdfCivilBoxSlot" style="width:728px;height:845px;margin:8px auto;border:2px solid ${accent};border-radius:10px;background:#ffffff;display:flex;align-items:center;justify-content:center;"></div>

                <!-- جدول البيانات الوظيفية في أسفل الصفحة مثل الهوية -->
                <div>
                    <table style="width:100%;border-collapse:collapse;border:2px solid ${accent};font-size:13.5px;color:#090d16;">
                        <tr>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};width:20%;">اسم الموظف:</td>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;font-size:15px;width:40%;">${empData.name}</td>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};width:18%;">الرقم الوطني:</td>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;font-family:monospace;width:22%;">${empData.natId || '—'}</td>
                        </tr>
                        <tr>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};">القسم والاختصاص:</td>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;">${empData.mainDept} — ${empData.subDept || ''}</td>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;background:${headerBg};">تاريخ التعيين:</td>
                            <td style="padding:7px 10px;border:1.5px solid ${accent};font-weight:900;font-family:monospace;">${empData.hireDate || '—'}</td>
                        </tr>
                    </table>
                    <div style="display:flex;justify-content:space-between;padding-top:6px;font-size:11px;font-weight:800;">
                        <span>اعتماد: ${pCfg.ownerName || 'علاء الدين العبود'} — ${pCfg.ownerRole || 'مدير الموارد البشرية (HR)'} (${pCfg.ownerPhone || '0997811005'})</span>
                        <span>توقيع الموظف / الختم: ..........................</span>
                    </div>
                </div>
            </div>
        `;

        try {
            const stageRect = stage.getBoundingClientRect();
            const slotRect = document.getElementById("pdfCivilBoxSlot").getBoundingClientRect();
            const pxToMmX = 210 / 794, pxToMmY = 297 / 1123;

            const bgCanvas = await html2canvas(stage, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
            const bgImg = bgCanvas.toDataURL("image/jpeg", 0.94);

            if (window.jspdf && window.jspdf.jsPDF) {
                const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
                pdf.addImage(bgImg, "JPEG", 0, 0, 210, 297);

                const im = await loadImgAsync(procCivil);
                const boxX = (slotRect.left - stageRect.left) * pxToMmX + 2;
                const boxY = (slotRect.top - stageRect.top) * pxToMmY + 2;
                const boxW = slotRect.width * pxToMmX - 4;
                const boxH = slotRect.height * pxToMmY - 4;
                const ratio = Math.min(boxW / im.width, boxH / im.height);
                const drawW = im.width * ratio, drawH = im.height * ratio;
                pdf.addImage(procCivil, "JPEG", boxX + (boxW - drawW) / 2, boxY + (boxH - drawH) / 2, drawW, drawH, undefined, "FAST");

                const suffix = blackAndWhite ? "أبيض_وأسود" : "ملوّن_HD";
                pdf.save(`اخراج_قيد_${empData.name.replace(/\s+/g, "_")}_${suffix}_A4.pdf`);
                showToast(`✅ تم تصدير إخراج القيد PDF (مقاس A4) للموظف (${empData.name})`);
            }
        } catch (err) {
            alert("حدث خطأ أثناء توليد PDF إخراج القيد!");
        }
    }

    // تحديث نافذة أرشيف الوثائق لعرض إخراج القيد وزر تصديره أيضاً
    const v2OpenIdViewer = window.openEmployeeIdCardViewer;
    window.openEmployeeIdCardViewer = async function(empId) {
        await v2OpenIdViewer(empId);
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const idbCivil = await getMediaFromDB(curComp().id, emp.id, "civil");
        const civil = (emp.civilRegImg && (emp.civilRegImg.startsWith("http://") || emp.civilRegImg.startsWith("https://") || emp.civilRegImg.startsWith("uploads/"))) ? emp.civilRegImg : ((idbCivil && idbCivil.startsWith("data:image")) ? idbCivil : ((emp.civilRegImg && emp.civilRegImg.startsWith("data:image")) ? emp.civilRegImg : ""));
        const box = document.getElementById("idv_imagesContainer");
        if (box) {
            box.insertAdjacentHTML("beforeend", `
                <div class="p-3 rounded-xl border text-center space-y-2 md:col-span-3" style="background: var(--card-elevated); border-color: var(--border-col);">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b" style="border-color: var(--border-col);">
                        <span class="font-extrabold text-xs">📜 صورة إخراج القيد (فردي / عائلي)</span>
                        ${civil ? `<div class="flex gap-1.5">
                            <button type="button" onclick="exportEmployeeCivilRegToPdf('${escAttrJs(emp.id)}', false)" class="btn-lux btn-azure-primary !py-1 !px-3 !text-[11px]">🖨️ تصدير إخراج القيد PDF (A4)</button>
                            <button type="button" onclick="exportEmployeeCivilRegToPdf('${escAttrJs(emp.id)}', true)" class="btn-lux btn-dark-lux !py-1 !px-2.5 !text-[11px]">🖨️ أبيض وأسود</button>
                        </div>` : ''}
                    </div>
                    ${civil ? `<img src="${civil}" class="w-full max-h-72 object-contain rounded-lg bg-white border p-1">` : `<div class="py-6 text-xs font-bold opacity-60">لم يتم رفع صورة إخراج القيد لهذا الموظف</div>`}
                </div>
            `);
        }
    };

    // 19.4 محرك استيراد ملف الإكسل الذكي بتحديد الأعمدة (Smart Excel Column Mapper)
    let pendingExcelRows = [];
    let pendingExcelHeaders = [];

    window.importFromExcel = function(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
                const sheetName = wb.SheetNames.includes("السجل_الشامل") ? "السجل_الشامل" : wb.SheetNames[0];
                const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: "" });
                if (!rows || rows.length < 2) {
                    alert("⚠️ ملف الإكسل فارغ أو لا يحتوي على بيانات كافية!");
                    return;
                }

                // اكتشاف صف العناوين تلقائياً (أول صف يحتوي على 3 خلايا غير فارغة على الأقل)
                let hdrIdx = 0;
                for (let i = 0; i < Math.min(10, rows.length); i++) {
                    const nonEmpty = rows[i].filter(c => String(c).trim() !== "").length;
                    const joined = rows[i].join(" ");
                    if (joined.includes("الاسم") || joined.includes("ID") || joined.includes("الهاتف") || nonEmpty >= 4) {
                        hdrIdx = i;
                        break;
                    }
                }

                pendingExcelHeaders = rows[hdrIdx].map((h, idx) => String(h || "").trim() || `عمود ${idx + 1}`);
                pendingExcelRows = rows.slice(hdrIdx + 1).filter(r => r.some(c => String(c).trim() !== ""));
                openSmartExcelMapperModal(file.name);
            } catch (err) {
                alert("❌ تعذر قراءة ملف الإكسل!");
            }
            event.target.value = "";
        };
        reader.readAsArrayBuffer(file);
    };

    function openSmartExcelMapperModal(fileName) {
        document.getElementById("smartExcelMapperModal")?.remove();

        const targetFields = [
            { key: "id", label: "رقم الموظف (ID)", hints: ["id", "رقم الموظف", "الرقم الوظيفي", "كود"] },
            { key: "name", label: "الاسم الكامل *", hints: ["الاسم", "اسم الموظف", "name", "الموظف"] },
            { key: "mainDept", label: "القسم الرئيسي", hints: ["القسم الرئيسي", "القسم", "الإدارة", "dept"] },
            { key: "subDept", label: "القسم الفرعي", hints: ["القسم الفرعي", "الاختصاص", "المسمى", "الوظيفة", "sub"] },
            { key: "natId", label: "الرقم الوطني", hints: ["الوطني", "الهوية", "nat"] },
            { key: "phone", label: "رقم الهاتف", hints: ["الهاتف", "الجوال", "الموبايل", "phone", "رقم"] },
            { key: "dob", label: "تاريخ الميلاد", hints: ["الميلاد", "التولد", "dob"] },
            { key: "hireDate", label: "تاريخ التعيين", hints: ["التعيين", "المباشرة", "hire"] },
            { key: "endDate", label: "تاريخ الانتهاء", hints: ["الانتهاء", "التوقف", "الاستقالة", "end"] },
            { key: "salary", label: "الراتب الأساسي", hints: ["الراتب", "الأجر", "salary"] },
            { key: "shift", label: "نظام الوردية", hints: ["الوردية", "الدوام", "shift"] },
            { key: "gender", label: "الجنس", hints: ["الجنس", "النوع", "gender"] },
            { key: "maritalStatus", label: "الحالة الاجتماعية", hints: ["الحالة الاجتماعية", "اجتماعية", "متزوج"] },
            { key: "custom", label: "زمرة الدم", hints: ["الدم", "زمرة"] },
            { key: "notes", label: "ملاحظات", hints: ["ملاحظات", "notes"] }
        ];

        const autoMatchCol = (hints) => {
            for (let i = 0; i < pendingExcelHeaders.length; i++) {
                const hLow = pendingExcelHeaders[i].toLowerCase();
                if (hints.some(ht => hLow.includes(ht.toLowerCase()))) return i;
            }
            return -1;
        };

        const colOptionsHTML = (selectedIdx) => {
            let opts = `<option value="-1" ${selectedIdx === -1 ? 'selected' : ''}>— تجاهل هذا الحقل (لا تستورده) —</option>`;
            pendingExcelHeaders.forEach((h, idx) => {
                const sample = pendingExcelRows[0]?.[idx] !== undefined ? String(pendingExcelRows[0][idx]).slice(0, 22) : "";
                opts += `<option value="${idx}" ${selectedIdx === idx ? 'selected' : ''}>عمود (${idx + 1}): ${h} ${sample ? ' [مثال: ' + sample + ']' : ''}</option>`;
            });
            return opts;
        };

        document.body.insertAdjacentHTML("beforeend", `
            <div id="smartExcelMapperModal" class="fixed inset-0 z-[120] bg-slate-950/80 flex items-center justify-center p-4">
                <div class="lux-card max-w-4xl w-full p-6 text-right max-h-[92vh] overflow-y-auto space-y-4 border-2 border-sky-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">📂 استيراد ذكي من Excel — حدد الأعمدة المطلوبة فقط</h3>
                            <p class="text-xs font-bold mt-0.5">الملف: <b>${fileName}</b> | عدد الصفوف المكتشفة: <b class="num-mono">${pendingExcelRows.length}</b> صف</p>
                        </div>
                        <button type="button" onclick="document.getElementById('smartExcelMapperModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>

                    <div class="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <span class="font-extrabold">طريقة الاستيراد:</span>
                        <div class="flex flex-wrap gap-4 font-bold">
                            <label class="flex items-center gap-1.5 cursor-pointer"><input type="radio" name="excelImpMode" value="append" checked class="accent-sky-600"><span>➕ إضافة / تحديث فوق الموظفين الحاليين</span></label>
                            <label class="flex items-center gap-1.5 cursor-pointer text-rose-600"><input type="radio" name="excelImpMode" value="replace" class="accent-rose-600"><span>🔄 استبدال كامل القائمة الحالية</span></label>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        ${targetFields.map(f => {
                            const matched = autoMatchCol(f.hints);
                            return `
                                <div class="p-2.5 rounded-xl border" style="background: var(--card-bg); border-color: var(--border-col);">
                                    <label class="block font-extrabold mb-1">${f.label}:</label>
                                    <select data-excel-map="${f.key}" class="w-full lux-input !h-8 !text-xs font-bold">
                                        ${colOptionsHTML(matched)}
                                    </select>
                                </div>
                            `;
                        }).join("")}
                    </div>

                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="document.getElementById('smartExcelMapperModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="executeSmartMappedExcelImport()" class="btn-lux btn-azure-primary !px-6">✅ تنفيذ الاستيراد للأعمدة المحددة</button>
                    </div>
                </div>
            </div>
        `);
    }

    window.executeSmartMappedExcelImport = async function() {
        const mapping = {};
        document.querySelectorAll("[data-excel-map]").forEach(sel => {
            mapping[sel.getAttribute("data-excel-map")] = parseInt(sel.value, 10);
        });
        if (mapping.name === -1) {
            alert("⚠️ يرجى تحديد عمود (الاسم الكامل) على الأقل لإتمام الاستيراد!");
            return;
        }

        const mode = document.querySelector('input[name="excelImpMode"]:checked')?.value || "append";
        const defaultMainDept = Object.keys(curComp().departments)[0] || "الإدارة العامة";
        const getCell = (row, key) => {
            const idx = mapping[key];
            return (idx !== undefined && idx >= 0 && row[idx] !== undefined) ? String(row[idx]).trim() : "";
        };

        const imported = [];
        let autoIdStart = curComp().employees.reduce((m, e) => Math.max(m, parseInt(e.id, 10) || 1000), 1000);

        pendingExcelRows.forEach(row => {
            const nameVal = getCell(row, "name");
            if (!nameVal || nameVal.includes("الإجمالي") || nameVal.includes("المجموع")) return;
            const mDept = getCell(row, "mainDept") || defaultMainDept;
            const sDept = getCell(row, "subDept") || (curComp().departments[mDept]?.[0] || `عام - ${mDept}`);

            if (!curComp().departments[mDept]) {
                curComp().departments[mDept] = [sDept];
                curComp().deptPasswords[mDept] = "dept2026";
                curComp().deptPermissions[mDept] = { ...defaultDeptPerms };
            } else if (!curComp().departments[mDept].includes(sDept)) {
                curComp().departments[mDept].push(sDept);
            }

            const rawId = getCell(row, "id");
            const empId = rawId || String(++autoIdStart);
            const rawSal = getCell(row, "salary").replace(/[^\d.]/g, "");

            imported.push({
                id: empId,
                name: nameVal,
                mainDept: mDept,
                subDept: sDept,
                natId: getCell(row, "natId"),
                phone: getCell(row, "phone"),
                dob: getCell(row, "dob").slice(0, 10),
                hireDate: getCell(row, "hireDate").slice(0, 10),
                endDate: getCell(row, "endDate").slice(0, 10),
                salary: Number(rawSal) || 0,
                shift: getCell(row, "shift") || "دوام كامل",
                gender: getCell(row, "gender") || "ذكر",
                maritalStatus: getCell(row, "maritalStatus") || "عازب",
                custom: getCell(row, "custom"),
                notes: getCell(row, "notes"),
                calcMode: "ساعات", workHours: 208, workDays: 30, bonus: 0, deductions: 0,
                justifiedLeaveDays: 0, biometricRegistered: true, extraInfo: {}
            });
        });

        if (imported.length === 0) {
            alert("⚠️ لم يتم العثور على صفوف صالحة للاستيراد!");
            return;
        }

        if (mode === "replace") {
            curComp().employees = imported;
        } else {
            imported.forEach(newEmp => {
                const idx = curComp().employees.findIndex(e => String(e.id).trim() === String(newEmp.id).trim());
                if (idx !== -1) curComp().employees[idx] = { ...curComp().employees[idx], ...newEmp };
                else curComp().employees.push(newEmp);
            });
        }

        document.getElementById("smartExcelMapperModal")?.remove();
        await persistData();
        showToast(`✅ تم استيراد (${imported.length}) موظف بالأعمدة المحددة بنجاح`);
    };

    // 19.5 زر تصدير مسير الرواتب مباشرة إلى ملف PDF أفقي (A4 Landscape) مضمون الظهور لعمود صافي الراتب
    window.exportPayrollDirectA4Pdf = async function() {
        const paper = document.getElementById("payrollPaper");
        if (!paper) return;
        showToast("📄 جاري توليد ملف PDF أفقي لمسير الرواتب (شامل عمود صافي الراتب)...");
        const noPrintEls = paper.querySelectorAll(".no-print");
        noPrintEls.forEach(el => el.style.display = "none");
        try {
            const canvas = await html2canvas(paper, { backgroundColor: "#ffffff", scale: 2, useCORS: true, windowWidth: 1450 });
            const imgData = canvas.toDataURL("image/jpeg", 0.94);
            if (window.jspdf && window.jspdf.jsPDF) {
                const pdf = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
                const pdfW = 287, pdfH = 200;
                const ratio = Math.min(pdfW / canvas.width, pdfH / canvas.height);
                const w = canvas.width * ratio, h = canvas.height * ratio;
                pdf.addImage(imgData, "JPEG", (297 - w) / 2, 5, w, h);
                const period = document.getElementById("pay_month")?.value || "2026-11";
                pdf.save(`مسير_رواتب_${curComp().name.replace(/[\\/:*?"<>|]/g, "_")}_${period}.pdf`);
                showToast("✅ تم تحميل ملف PDF مسير الرواتب بالكامل (مع صافي الراتب)");
            }
        } catch (e) {
            window.print();
        } finally {
            noPrintEls.forEach(el => el.style.display = "");
        }
    };

    function injectPayrollDirectPdfButton() {
        const printBtn = document.querySelector('#view-payroll button[onclick="window.print()"]');
        if (printBtn && !document.getElementById("btnPayrollDirectPdf")) {
            printBtn.insertAdjacentHTML("afterend", `
                <button type="button" id="btnPayrollDirectPdf" onclick="exportPayrollDirectA4Pdf()" class="btn-lux btn-azure-primary !py-1.5 !px-4">
                    <span>📄 تحميل PDF الرواتب (A4 مضمون)</span>
                </button>
            `);
        }
    }

    // ربط الإضافات بدورة العرض
    const v2RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        ensureCivilRegSchema();
        v2RenderAll();
        enhanceFormWithDocTypeAndCivilReg();
        injectPayrollDirectPdfButton();
    };
    enhanceFormWithDocTypeAndCivilReg();
    injectPayrollDirectPdfButton();


    // ==================== 20. حزمة الترقية v4: ثبات الفرز + استيراد ساعات الرواتب بمطابقة ID + مشاركة تقرير الراتب + إزالة التصفير بالأقسام ====================

    // 20.1 استعادة حالة الفرز المحفوظة وتطبيقها تلقائياً قبل كل عرض حتى لا تعود للوضع الافتراضي بعد المزامنة
    try {
        const savedSortF = sessionStorage.getItem("basma_sort_field");
        const savedSortA = sessionStorage.getItem("basma_sort_asc");
        if (savedSortF) currentSortField = savedSortF;
        if (savedSortA !== null) currentSortAsc = (savedSortA === "true");
    } catch (e) {}

    function sortAllCompaniesInPlace(field, asc) {
        const dir = asc ? 1 : -1;
        Object.values(appData.companies || {}).forEach(comp => {
            if (!Array.isArray(comp.employees)) return;
            comp.employees.sort((a, b) => {
                if (field === "id") return ((parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0)) * dir;
                if (field === "name") return String(a.name || "").localeCompare(String(b.name || ""), "ar") * dir;
                if (field === "mainDept") {
                    const c = String(a.mainDept || "").localeCompare(String(b.mainDept || ""), "ar");
                    return c !== 0 ? c * dir : String(a.subDept || "").localeCompare(String(b.subDept || ""), "ar") * dir;
                }
                if (field === "subDept") return String(a.subDept || "").localeCompare(String(b.subDept || ""), "ar") * dir;
                if (field === "biometric") {
                    const bA = a.biometricRegistered !== false ? 1 : 0;
                    const bB = b.biometricRegistered !== false ? 1 : 0;
                    if (bB !== bA) return (bB - bA) * dir;
                    return ((parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
                }
                if (field === "age") return ((Number(calcAge(a.dob)) || 0) - (Number(calcAge(b.dob)) || 0)) * dir;
                if (field === "salary") return ((Number(a.salary) || 0) - (Number(b.salary) || 0)) * dir;
                if (field === "hireDate") return String(a.hireDate || "").localeCompare(String(b.hireDate || "")) * dir;
                if (field === "completeness") {
                    const scoreOf = (e) => {
                        let s = 0;
                        if (String(e.name || "").trim()) s++;
                        if (String(e.natId || "").trim()) s++;
                        if (String(e.phone || "").trim()) s++;
                        if (String(e.dob || "").trim()) s++;
                        if (String(e.hireDate || "").trim()) s++;
                        if ((e.idFrontImg && e.idFrontImg !== "") || (e.idBackImg && e.idBackImg !== "") || (e.civilRegImg && e.civilRegImg !== "")) s++;
                        return s;
                    };
                    const diff = scoreOf(a) - scoreOf(b);
                    return diff !== 0 ? diff * dir : ((parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
                }
                if (field === "status") return String(getStatus(a.endDate)).localeCompare(String(getStatus(b.endDate)), "ar") * dir;
                return 0;
            });
        });
    }

    window.applyGlobalTableSort = function(field, flipDirection = true) {
        if (flipDirection) {
            if (currentSortField === field) currentSortAsc = !currentSortAsc;
            else { currentSortField = field; currentSortAsc = true; }
        } else {
            currentSortField = field;
        }
        try {
            sessionStorage.setItem("basma_sort_field", currentSortField);
            sessionStorage.setItem("basma_sort_asc", String(currentSortAsc));
        } catch (e) {}
        sortAllCompaniesInPlace(currentSortField, currentSortAsc);
        renderAllViews();
    };

    // 20.2 مشاركة تقرير الراتب مباشرة إلى محادثة الموظف على واتساب (جاهز على الإرسال فوراً)
    window.sharePayrollReportToWhatsApp = function(empId) {
        const emp = (curComp().employees || []).find(e => String(e.id).trim() === String(empId).trim());
        if (!emp) return;
        const cleanNum = formatSyrianWhatsAppNumber(emp.phone);
        if (!cleanNum) {
            alert(`⚠️ الموظف (${emp.name}) لا يملك رقم هاتف مسجل! يرجى إضافة رقم هاتفه أولاً.`);
            return;
        }
        const p = calculateEmployeePayroll(emp);
        const period = document.getElementById("pay_month")?.value || getBasmaLocalMonthIso();
        const pCfg = appData.platformConfig || {};

        const reportMsg =
            `📋 *${pCfg.platformName || 'منصة بصمة'} — ${curComp().name}*\n` +
            `*تقرير كشف الراتب الشهري (${period})*\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `👤 *الموظف:* ${emp.name} (ID: #${emp.id})\n` +
            `🏢 *القسم:* ${emp.mainDept} — ${emp.subDept}\n` +
            `⚖️ *نظام الاحتساب:* ${p.calcMode === 'أيام' ? 'أيام (30 يوماً)' : 'ساعات (208 ساعات)'}\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `• الراتب الأساسي: *${p.base.toLocaleString()} ل.س*\n` +
            `• الدوام الفعلي المنجز: *${p.workedUnits} ${p.unitLabel}*\n` +
            `• العمل الإضافي (+${p.overtimeUnits} ${p.unitLabel} ×1.5): *+${p.overtimePay.toLocaleString()} ل.س*\n` +
            `• الإجازات المبررة السنوية: *${p.usedLeaveDays} / 15 يوم*${p.excessLeaveDays > 0 ? ` (تجاوز: -${p.excessLeaveDed.toLocaleString()} ل.س)` : ' (مأجورة)'}\n` +
            `• المكافآت المعتمدة: *+${p.bonus.toLocaleString()} ل.س*\n` +
            `• حسم نقص الدوام/الإجازات: *-${p.shortageDed.toLocaleString()} ل.س*\n` +
            `• السلف والخصومات: *-${p.manualDed.toLocaleString()} ل.س*\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `💰 *صافي الراتب المستحق: ${p.netSalary.toLocaleString()} ل.س*\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `اعتماد: *${pCfg.ownerName || 'علاء الدين العبود'}* — ${pCfg.ownerRole || 'مدير الموارد البشرية (HR)'}\n` +
            `هاتف: ${pCfg.ownerPhone || '0997811005'}`;

        window.open(`https://wa.me/${cleanNum}?text=${encodeURIComponent(reportMsg)}`, "_blank", "noopener,noreferrer");
        showToast(`📲 تم فتح محادثة (${emp.name}) مع تقرير الراتب جاهزاً للإرسال`);
    };

    // 20.3 محرك استيراد ساعات الدوام من Excel في مسير الرواتب بمطابقة رقم ID الموظف مع اختيار الأعمدة
    let payrollExcelWorkbook = null;
    let payrollExcelHeaders = [];
    let payrollExcelRows = [];

    function injectPayrollImportHoursButton() {
        const exportBtn = document.querySelector('#view-payroll button[onclick="exportPayrollExcel()"]');
        if (exportBtn && !document.getElementById("btnImportPayrollHours")) {
            exportBtn.insertAdjacentHTML("beforebegin", `
                <label id="btnImportPayrollHours" class="btn-lux btn-basma-advance !py-1.5 !px-4 cursor-pointer" title="استيراد ساعات الدوام من ملف Excel بمطابقة رقم ID الموظف">
                    <span>📥 استيراد الساعات من Excel (بمطابقة ID)</span>
                    <input type="file" id="importPayrollHoursInput" accept=".xlsx,.xls,.csv" class="hidden" onchange="handlePayrollHoursExcelFile(event)">
                </label>
            `);
        }
    }

    function parsePayrollSheetData(sheetName) {
        const rows = XLSX.utils.sheet_to_json(payrollExcelWorkbook.Sheets[sheetName], { header: 1, defval: "" });
        if (!rows || rows.length < 2) {
            payrollExcelHeaders = [];
            payrollExcelRows = [];
            return;
        }
        let hdrIdx = 0;
        for (let i = 0; i < Math.min(12, rows.length); i++) {
            const joined = rows[i].join(" ").toLowerCase();
            const nonEmpty = rows[i].filter(c => String(c).trim() !== "").length;
            if (joined.includes("id") || joined.includes("رقم") || joined.includes("ساعات") || joined.includes("hours") || joined.includes("الاسم") || nonEmpty >= 3) {
                hdrIdx = i;
                break;
            }
        }
        payrollExcelHeaders = rows[hdrIdx].map((h, idx) => String(h || "").trim() || `عمود ${idx + 1}`);
        payrollExcelRows = rows.slice(hdrIdx + 1).filter(r => r.some(c => String(c).trim() !== ""));
    }

    window.handlePayrollHoursExcelFile = function(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                payrollExcelWorkbook = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
                const firstSheet = payrollExcelWorkbook.SheetNames[0];
                parsePayrollSheetData(firstSheet);
                if (!payrollExcelRows.length) {
                    alert("⚠️ ملف الإكسل فارغ أو لا يحتوي على صفوف بيانات!");
                    return;
                }
                openPayrollHoursMapperModal(file.name, firstSheet);
            } catch (err) {
                alert("❌ تعذر قراءة ملف الإكسل!");
            }
            event.target.value = "";
        };
        reader.readAsArrayBuffer(file);
    };

    function openPayrollHoursMapperModal(fileName, activeSheet) {
        document.getElementById("payrollHoursMapperModal")?.remove();

        const autoMatch = (hints) => {
            for (let i = 0; i < payrollExcelHeaders.length; i++) {
                const h = payrollExcelHeaders[i].toLowerCase();
                if (hints.some(k => h.includes(k))) return i;
            }
            return -1;
        };

        const idGuess = autoMatch(["id", "رقم الموظف", "الرقم الوظيفي", "كود", "ac-no", "no", "الرقم"]);
        const hrsGuess = autoMatch(["ساعات", "ساعة", "الدوام", "الفعلي", "hours", "work", "total", "أيام", "المجموع"]);
        const bonGuess = autoMatch(["مكافآت", "مكافأة", "حوافز", "bonus"]);
        const dedGuess = autoMatch(["سلف", "سلفة", "خصم", "حسم", "deduct", "advance"]);

        const buildColOpts = (selIdx, allowIgnore = false) => {
            let htmlOpts = allowIgnore
                ? `<option value="-1" ${selIdx === -1 ? 'selected' : ''}>— تجاهل (لا تستورده) —</option>`
                : `<option value="-1" ${selIdx === -1 ? 'selected' : ''}>— اختر العمود المطلوب —</option>`;
            payrollExcelHeaders.forEach((h, idx) => {
                const sample = payrollExcelRows[0]?.[idx] !== undefined ? String(payrollExcelRows[0][idx]).slice(0, 20) : "";
                htmlOpts += `<option value="${idx}" ${selIdx === idx ? 'selected' : ''}>عمود (${idx + 1}): ${h}${sample ? ' [مثال: ' + sample + ']' : ''}</option>`;
            });
            return htmlOpts;
        };

        const sheetOpts = payrollExcelWorkbook.SheetNames.map(sn => `<option value="${sn}" ${sn === activeSheet ? 'selected' : ''}>${sn}</option>`).join("");

        document.body.insertAdjacentHTML("beforeend", `
            <div id="payrollHoursMapperModal" class="fixed inset-0 z-[125] bg-slate-950/80 flex items-center justify-center p-4">
                <div class="lux-card max-w-3xl w-full p-6 text-right max-h-[92vh] overflow-y-auto space-y-4 border-2 border-sky-500">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style="border-color: var(--border-col);">
                        <div>
                            <h3 class="text-base font-black">📥 استيراد ساعات الدوام لمسير الرواتب (بمطابقة ID الموظف)</h3>
                            <p class="text-xs font-bold mt-0.5">الملف: <b>${fileName}</b> | الصفوف المكتشفة: <b class="num-mono">${payrollExcelRows.length}</b></p>
                        </div>
                        <button type="button" onclick="document.getElementById('payrollHoursMapperModal').remove()" class="btn-lux btn-dark-lux !py-1 !px-3">إغلاق ✕</button>
                    </div>

                    ${payrollExcelWorkbook.SheetNames.length > 1 ? `
                    <div class="text-xs">
                        <label class="block font-extrabold mb-1">📑 اختر ورقة العمل (Sheet) من ملف الإكسل:</label>
                        <select id="phm_sheetSel" onchange="switchPayrollMapperSheet('${fileName.replace(/'/g, "\\'")}', this.value)" class="w-full lux-input font-bold">${sheetOpts}</select>
                    </div>` : ''}

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div class="p-3 rounded-xl border border-sky-400" style="background: var(--card-elevated);">
                            <label class="block font-black mb-1">1. عمود رقم الموظف (ID) للمطابقة *:</label>
                            <select id="phm_colId" onchange="refreshPayrollImportPreview()" class="w-full lux-input font-bold">${buildColOpts(idGuess, false)}</select>
                        </div>
                        <div class="p-3 rounded-xl border border-emerald-500" style="background: var(--card-elevated);">
                            <label class="block font-black mb-1">2. عمود عدد الساعات (أو الأيام) المطلوب استيراده *:</label>
                            <select id="phm_colHours" onchange="refreshPayrollImportPreview()" class="w-full lux-input font-bold">${buildColOpts(hrsGuess, false)}</select>
                        </div>
                        <div class="p-3 rounded-xl border" style="background: var(--card-bg); border-color: var(--border-col);">
                            <label class="block font-extrabold mb-1">3. عمود المكافآت (اختياري):</label>
                            <select id="phm_colBonus" onchange="refreshPayrollImportPreview()" class="w-full lux-input font-bold">${buildColOpts(bonGuess, true)}</select>
                        </div>
                        <div class="p-3 rounded-xl border" style="background: var(--card-bg); border-color: var(--border-col);">
                            <label class="block font-extrabold mb-1">4. عمود السلف / الخصومات (اختياري):</label>
                            <select id="phm_colDed" onchange="refreshPayrollImportPreview()" class="w-full lux-input font-bold">${buildColOpts(dedGuess, true)}</select>
                        </div>
                    </div>

                    <!-- معاينة فورية للمطابقة قبل الاعتماد -->
                    <div class="p-3 rounded-xl border space-y-2 text-xs" style="background: var(--card-elevated); border-color: var(--border-col);">
                        <div class="flex items-center justify-between">
                            <span class="font-black">👁️ معاينة فورية لمطابقة أرقام الـ ID مع موظفي المنشأة:</span>
                            <span id="phm_matchSummary" class="font-extrabold px-2.5 py-0.5 rounded bg-sky-500/20"></span>
                        </div>
                        <div id="phm_previewRows" class="max-h-40 overflow-y-auto space-y-1"></div>
                    </div>

                    <div class="flex justify-end gap-2 pt-3 border-t" style="border-color: var(--border-col);">
                        <button type="button" onclick="document.getElementById('payrollHoursMapperModal').remove()" class="btn-lux btn-dark-lux">إلغاء</button>
                        <button type="button" onclick="executePayrollHoursMatchedImport()" class="btn-lux btn-azure-primary !px-6">✅ اعتماد واستيراد الساعات للمطابقين</button>
                    </div>
                </div>
            </div>
        `);

        refreshPayrollImportPreview();
    }

    window.switchPayrollMapperSheet = function(fileName, sheetName) {
        parsePayrollSheetData(sheetName);
        openPayrollHoursMapperModal(fileName, sheetName);
    };

    function findEmployeeByFlexibleId(rawId) {
        const clean = String(rawId || "").trim();
        if (!clean) return null;
        const emps = curComp().employees || [];
        let found = emps.find(e => String(e.id).trim() === clean);
        if (!found && /^\d+$/.test(clean)) {
            const numVal = parseInt(clean, 10);
            found = emps.find(e => /^\d+$/.test(String(e.id).trim()) && parseInt(e.id, 10) === numVal);
        }
        return found || null;
    }

    function parseSmartHoursValue(rawVal) {
        if (rawVal === undefined || rawVal === null || rawVal === "") return NaN;
        const str = String(rawVal).trim();
        // دعم صيغة الساعات مثل "210:30" (تحويل الدقائق لكسور عشرية)
        if (/^\d+:\d{1,2}(:\d{1,2})?$/.test(str)) {
            const parts = str.split(":").map(Number);
            return Number((parts[0] + (parts[1] || 0) / 60).toFixed(2));
        }
        const cleaned = str.replace(/,/g, "").replace(/[^\d.-]/g, "");
        return cleaned === "" ? NaN : Number(cleaned);
    }

    window.refreshPayrollImportPreview = function() {
        const colId = parseInt(document.getElementById("phm_colId")?.value ?? "-1", 10);
        const colHrs = parseInt(document.getElementById("phm_colHours")?.value ?? "-1", 10);
        const box = document.getElementById("phm_previewRows");
        const sumEl = document.getElementById("phm_matchSummary");
        if (!box || !sumEl) return;

        if (colId < 0 || colHrs < 0) {
            sumEl.innerText = "اختر عمود ID وعمود الساعات للمعاينة";
            box.innerHTML = `<div class="opacity-70 text-center py-2">يرجى تحديد عمود رقم الموظف (ID) وعمود الساعات أولاً.</div>`;
            return;
        }

        let matchedCount = 0;
        let previewHTML = [];
        payrollExcelRows.forEach(r => {
            const rawId = r[colId];
            const hrs = parseSmartHoursValue(r[colHrs]);
            const emp = findEmployeeByFlexibleId(rawId);
            if (emp && !isNaN(hrs)) {
                matchedCount++;
                if (previewHTML.length < 8) {
                    previewHTML.push(`<div class="flex items-center justify-between px-2.5 py-1 rounded border bg-white/70" style="border-color: var(--border-col);"><span>✅ <b>ID #${emp.id}</b> — ${emp.name}</span><b class="num-mono text-emerald-700">${hrs} ${emp.calcMode === 'أيام' ? 'يوم' : 'ساعة'}</b></div>`);
                }
            }
        });

        sumEl.innerText = `مطابق: ${matchedCount} موظف من أصل ${payrollExcelRows.length} صف`;
        box.innerHTML = previewHTML.length
            ? previewHTML.join("")
            : `<div class="text-rose-600 font-bold text-center py-2">⚠️ لم يتم العثور على أرقام ID مطابقة في العمود المحدد! تأكد من اختيار العمود الصحيح.</div>`;
    };

    window.executePayrollHoursMatchedImport = async function() {
        const colId = parseInt(document.getElementById("phm_colId")?.value ?? "-1", 10);
        const colHrs = parseInt(document.getElementById("phm_colHours")?.value ?? "-1", 10);
        const colBon = parseInt(document.getElementById("phm_colBonus")?.value ?? "-1", 10);
        const colDed = parseInt(document.getElementById("phm_colDed")?.value ?? "-1", 10);

        if (colId < 0 || colHrs < 0) {
            alert("⚠️ يرجى تحديد عمود رقم الموظف (ID) وعمود الساعات أولاً!");
            return;
        }

        let updatedCount = 0;
        let unmatchedIds = [];

        payrollExcelRows.forEach(r => {
            const rawId = String(r[colId] ?? "").trim();
            if (!rawId) return;
            const emp = findEmployeeByFlexibleId(rawId);
            if (!emp) {
                unmatchedIds.push(rawId);
                return;
            }
            const hrs = parseSmartHoursValue(r[colHrs]);
            if (!isNaN(hrs) && hrs >= 0) {
                if (emp.calcMode === "أيام") emp.workDays = hrs;
                else emp.workHours = hrs;
                updatedCount++;
            }
            if (colBon >= 0) {
                const bVal = parseSmartHoursValue(r[colBon]);
                if (!isNaN(bVal) && bVal >= 0) emp.bonus = bVal;
            }
            if (colDed >= 0) {
                const dVal = parseSmartHoursValue(r[colDed]);
                if (!isNaN(dVal) && dVal >= 0) emp.deductions = dVal;
            }
        });

        document.getElementById("payrollHoursMapperModal")?.remove();
        if (updatedCount > 0) {
            await persistData();
            showToast(`✅ تمت مطابقة واستيراد الساعات لـ (${updatedCount}) موظف بنجاح!`);
        } else {
            alert("⚠️ لم يتم تحديث أي موظف! تأكد من تطابق أرقام الـ ID في ملف الإكسل مع أرقام الموظفين في المنصة.");
        }
    };

    // 20.4 الإضافات البصرية الاحترافية (شريط التقدم العلوي + زر العودة للأعلى)
    function injectScrollProgressAndTopBtn() {
        if (!document.getElementById("basmaScrollProgress")) {
            document.body.insertAdjacentHTML("afterbegin", `<div id="basmaScrollProgress" class="no-print"></div>`);
        }
        if (!document.getElementById("basmaBackToTop")) {
            document.body.insertAdjacentHTML("beforeend", `<button type="button" id="basmaBackToTop" class="no-print" title="العودة إلى الأعلى" onclick="window.scrollTo({top:0,behavior:'smooth'})">↑</button>`);
        }
        if (!window._basmaScrollBound) {
            window._basmaScrollBound = true;
            let _scrollRafV104 = 0;
            window.addEventListener("scroll", () => {
                window._basmaLastScrollTs = Date.now();
                if (_scrollRafV104) return;
                _scrollRafV104 = requestAnimationFrame(() => {
                    _scrollRafV104 = 0;
                    const y = window.scrollY || window.pageYOffset || 0;
                    const topBtn = document.getElementById("basmaBackToTop");
                    if (topBtn) topBtn.classList.toggle("show", y > 260);
                    if (window.innerWidth > 860) {
                        const docH = document.documentElement.scrollHeight - window.innerHeight;
                        const pct = docH > 0 ? Math.min(100, (y / docH) * 100) : 0;
                        const bar = document.getElementById("basmaScrollProgress");
                        if (bar) bar.style.width = pct + "%";
                    }
                });
            }, { passive: true });
        }
    }

    // 20.5 ربط قفل التصفير في الأقسام + تطبيق الفرز الدائم في كل دورة عرض
    const v3ApplyRolePerms = window.applyRolePermissionsToUI;
    window.applyRolePermissionsToUI = function() {
        v3ApplyRolePerms();
        const isDept = Boolean((sessionRole === "dept_head" && sessionDept) || urlLockedDept);
        document.body.classList.toggle("is-dept-head-mode", isDept);
        const resetBtn = document.getElementById("btnResetFactoryNav");
        if (resetBtn) {
            resetBtn.style.display = isDept ? "none" : "";
            if (isDept) resetBtn.classList.add("hidden");
        }
    };

    const v3RenderAll = window.renderAllViews;
    window.renderAllViews = function() {
        // تطبيق الفرز المحفوظ تلقائياً قبل أي رسم حتى يبقى ثابتاً بعد المزامنة
        sortAllCompaniesInPlace(currentSortField, currentSortAsc);
        v3RenderAll();
        injectPayrollImportHoursButton();
        injectScrollProgressAndTopBtn();
    };

    injectPayrollImportHoursButton();
    injectScrollProgressAndTopBtn();
    sortAllCompaniesInPlace(currentSortField, currentSortAsc);
