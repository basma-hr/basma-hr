import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();

function readText(rel) {
    return fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
}

function loadCoreHelpersSandbox() {
    const core = readText("js/01-core-base.js");

    const fnPatterns = [
        /window\.escHtml\s*=\s*function[\s\S]*?^\};/m,
        /window\.escAttrJs\s*=\s*function[\s\S]*?^\};/m,
        /function calculateEmployeePayroll\([\s\S]*?\n        \}/,
        /function calcAge\([\s\S]*?\n        \}/,
        /function getStatus\([\s\S]*?\}/,
        /function getRowColorClass\([\s\S]*?\n        \}/
    ];

    const sandbox = {
        window: {},
        STANDARD_MONTHLY_HOURS: 208,
        Date,
        Math,
        Number,
        String,
        Array,
        Object,
        JSON,
        isNaN
    };
    vm.createContext(sandbox);

    for (const pat of fnPatterns) {
        const m = core.match(pat);
        assert.ok(m, `Expected helper matching ${pat} in js/01-core-base.js`);
        vm.runInContext(m[0], sandbox);
    }

    return sandbox;
}

test("1. JavaScript syntax passes node --check across all js/*.js bundles and sw.js", () => {
    const jsDir = path.join(ROOT, "js");
    const files = fs.readdirSync(jsDir).filter(f => f.endsWith(".js")).map(f => path.join("js", f));
    files.push("sw.js");
    for (const rel of files) {
        execFileSync(process.execPath, ["--check", path.join(ROOT, rel)], { stdio: "pipe" });
    }
    assert.ok(files.length >= 20, `Expected at least 20 JS files, found ${files.length}`);
});

test("2. Inline <script> blocks in index.html, app.html, demo.html, promo.html parse cleanly", () => {
    const htmlFiles = ["index.html", "services.html", "pricing.html", "register.html", "login.html", "app.html", "demo.html", "promo.html"];
    for (const rel of htmlFiles) {
        const html = readText(rel);
        const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
        scripts.forEach((m, idx) => {
            const code = m[1].trim();
            if (!code) return;
            assert.doesNotThrow(
                () => new vm.Script(code, { filename: `${rel}#script-${idx + 1}` }),
                `Syntax error in inline script #${idx + 1} of ${rel}`
            );
        });
    }
});

test("3. Stored XSS regression: escHtml & escAttrJs neutralize script/HTML payloads", () => {
    const sb = loadCoreHelpersSandbox();
    const escHtml = sb.window.escHtml;
    const escAttrJs = sb.window.escAttrJs;

    const xssName = `<img src=x onerror="alert('xss')"><script>evil()</script>`;
    const escaped = escHtml(xssName);
    assert.ok(!escaped.includes("<script>"), "Must escape <script>");
    assert.ok(!escaped.includes("<img"), "Must escape <img");
    assert.equal(escaped, "&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&lt;script&gt;evil()&lt;/script&gt;");

    const attrPayload = `101'); alert("xss");//`;
    const escapedAttr = escAttrJs(attrPayload);
    assert.ok(!escapedAttr.includes("' )"), "Must escape single quotes");
    assert.ok(escapedAttr.includes("\\'"), "Single quote must be backslash-escaped");
    assert.ok(!escapedAttr.includes('"'), "Double quote must be HTML-entity encoded");
});

test("4. Payroll 208-hour engine: standard, 1.5x overtime, shortage, bonus & deductions", () => {
    const sb = loadCoreHelpersSandbox();
    const calc = sb.calculateEmployeePayroll;

    const std = calc({ salary: 2080000, workHours: 208, bonus: 0, deductions: 0 });
    assert.equal(std.hourlyRate, 10000);
    assert.equal(std.overtimeHours, 0);
    assert.equal(std.shortageHours, 0);
    assert.equal(std.netSalary, 2080000);

    const ot = calc({ salary: 2080000, workHours: 224, bonus: 100000, deductions: 40000 });
    assert.equal(ot.overtimeHours, 16);
    assert.equal(ot.overtimePay, 240000);
    assert.equal(ot.netSalary, 2080000 + 240000 + 100000 - 40000);

    const sh = calc({ salary: 2080000, workHours: 188, bonus: 0, deductions: 0 });
    assert.equal(sh.shortageHours, 20);
    assert.equal(sh.shortageDed, 200000);
    assert.equal(sh.netSalary, 1880000);

    const floor = calc({ salary: 100000, workHours: 100, bonus: 0, deductions: 500000 });
    assert.equal(floor.netSalary, 0);
});

test("5. Status & minor age classification (under 15, 15-17, adult, inactive)", () => {
    const sb = loadCoreHelpersSandbox();
    assert.equal(sb.getStatus(""), "على رأس عمله");
    assert.equal(sb.getStatus("2026-10-01"), "متوقف عن العمل");
    assert.equal(sb.getRowColorClass(14, "على رأس عمله"), "row-under15");
    assert.equal(sb.getRowColorClass(16, "على رأس عمله"), "row-under18");
    assert.equal(sb.getRowColorClass(30, "متوقف عن العمل"), "row-inactive");
});

test("6. PWA offline completeness & manifest validity", () => {
    const manifest = JSON.parse(readText("manifest.json"));
    assert.equal(manifest.start_url, "./app.html");
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);

    const appHtml = readText("app.html");
    const swJs = readText("sw.js");
    const referenced = [
        ...appHtml.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)
    ].map(m => m[1]);

    assert.ok(referenced.length >= 25, "Expected CSS and JS bundles in app.html");
    for (const asset of referenced) {
        const cleanFile = asset.split("?")[0];
        assert.ok(fs.existsSync(path.join(ROOT, cleanFile)), `Missing asset on disk: ${cleanFile}`);
        assert.ok(swJs.includes(`./${asset}`), `sw.js CORE_SHELL_ASSETS missing precache entry: ./${asset}`);
    }
});

test("7. Zero-leak security audit across all deployed web assets", () => {
    const banned = [
        "service_role", "sb_secret", "orontes", "أورانتس", "اورانتس",
        "عزام", "طربين", "05010057011", "07220015406",
        "kitchen2026", "hall2026", "bar2026", "shisha2026", "admin2026", "ops2026",
        'adminPass: "2026"', '|| "2026"', '"dept2026"'
    ];

    const filesToScan = [
        "index.html", "services.html", "pricing.html", "register.html", "login.html", "app.html", "demo.html", "promo.html", "offline.html", "manifest.json", "sw.js",
        ...fs.readdirSync(path.join(ROOT, "js")).filter(f => f.endsWith(".js")).map(f => path.join("js", f)),
        ...fs.readdirSync(path.join(ROOT, "css")).filter(f => f.endsWith(".css")).map(f => path.join("css", f))
    ];

    for (const rel of filesToScan) {
        const full = path.join(ROOT, rel);
        if (!fs.existsSync(full)) continue;
        const txt = fs.readFileSync(full, "utf8").toLowerCase();
        for (const tok of banned) {
            assert.ok(!txt.includes(tok.toLowerCase()), `Forbidden token "${tok}" found in ${rel}`);
        }
    }
});

test("8. Versioned SQL migrations & deployment README exist", () => {
    const migDir = path.join(ROOT, "supabase", "migrations");
    assert.ok(fs.existsSync(migDir), "supabase/migrations directory must exist");
    const sqlFiles = fs.readdirSync(migDir).filter(f => f.endsWith(".sql"));
    assert.ok(sqlFiles.length >= 9, `Expected >= 9 SQL migrations, found ${sqlFiles.length}`);
    assert.ok(sqlFiles.some(f => f.includes("optimistic_sync_lock")), "Missing v111 optimistic sync lock migration");
    assert.ok(sqlFiles.some(f => f.includes("free_trial_signup")), "Missing v109 free trial signup migration");
    assert.ok(fs.existsSync(path.join(ROOT, "README.md")), "README.md must exist at repository root");
});
