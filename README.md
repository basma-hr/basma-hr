# منصة بصمة HR (`basma-hr.com`) — الإصدار v112 Crystal Multi-Page Portal + Production Hardened

منظومة سحابية وسطح مكتب متكاملة لإدارة الموارد البشرية، البصمة (`ZKTeco LAN` و`QR`)، مسيّر الرواتب (`208` ساعة + إضافي `×1.5`)، الإضبارة القانونية والعُهد (`A4`)، وبوابات رؤساء الأقسام والخدمة الذاتية (`ESS`) والتوظيف (`ATS`).

---

## 1. هيكل ملفات المشروع

| الملف / المجلد | الوظيفة |
| :--- | :--- |
| `index.html` | واجهة الاستقبال الكريستالية الهادئة (بخط تجوال) مع البصمة المتحركة وبوابات الانتقال السريع + الموجّه الذكي للروابط القديمة. |
| `services.html` | صفحة الخدمات والوحدات الست + مركز تحميل برنامج Windows (.exe) وتطبيق الأندرويد (.apk) + العرض المرئي. |
| `pricing.html` | صفحة الأسعار والباقات (المجانية + 3 باقات مدفوعة + كوبونات + جدول مقارنة). |
| `register.html` | صفحة التسجيل المجاني الفوري (10 موظفين لمدة 15 يوماً). |
| `login.html` | صفحة دخول المشتركين للحسابات الفعّالة (توجّه مباشرة إلى `app.html`). |
| `app.html` | المنصة التشغيلية الكاملة المحمية بـ `Supabase Auth + RLS + RPC`. |
| `demo.html` | نسخة معاينة تجريبية معزولة 100% بصفر صلاحيات وبجدار ناري شبكي (`Zero-Privilege Sandbox`). |
| `promo.html` | تحويل تلقائي إلى الصفحة الرئيسية `/` للحفاظ على الروابط المنشورة سابقاً. |
| `sw.js` & `manifest.json` | محرك تطبيق الويب التقدمي (PWA) مع تخزين مسبق كامل لجميع ملفات HTML وCSS وJS والأيقونات. |
| `supabase/migrations/` | كافة ترحيلات قاعدة البيانات وسياسات الأمان RLS ودوال RPC مرتّبة من `01` إلى `11`. |
| `tests/basma.test.mjs` | اختبارات آلية (صياغة JS، منع ثغرات XSS، محرك الرواتب 208س، اكتمال كاش PWA، وفحص خلوّ الكود من التسريبات). |
| `.github/workflows/ci.yml` | فحص تلقائي عبر GitHub Actions عند كل Push أو Pull Request. |

---

## 2. إعداد قاعدة البيانات (Supabase Migrations)

نفّذ ملفات الـ SQL داخل **`Supabase -> SQL Editor -> New Query`** بالترتيب التالي:

1. `supabase/migrations/01_basma_v75_core_schema_rls_auth.sql` — الجداول الأساسية + RLS + `basma_get_state` (للمشاريع الجديدة؛ آمن للتركيب المتكرر).
2. `supabase/migrations/02_basma_v93_dept_password_vault_rpc.sql` — خزنة كلمات مرور رؤساء الأقسام مع حماية Rate Limit.
3. `supabase/migrations/05_basma_v98_promo_cms_public.sql` — جدول ودوال إدارة واجهة الاستقبال (`Promo CMS`).
4. `supabase/migrations/06_basma_v101_atomic_id_rename_and_realtime_sync.sql` — المزامنة الفورية وتعديل ID الموظف ذرّياً.
5. `supabase/migrations/07_basma_v104_facility_passwords_vault_rpc.sql` — خزنة كلمات مرور المنشآت للمالك الرئيسي.
6. `supabase/migrations/08_basma_v106_public_links_isolated_rpcs.sql` — بوابات التوظيف (`ATS`) والخدمة الذاتية (`ESS`) المعزولة.
7. `supabase/migrations/09_basma_v107_ess_training_perf_patch.sql` — تحديثات الأداء والتدريب لبوابة الموظف.
8. `supabase/migrations/10_basma_v109_free_trial_signup_rpc.sql` — التسجيل الفوري للباقة المجانية (10 موظفين • 15 يوماً) + إحصائيات المالك + Trigger حماية الحدود.
9. `supabase/migrations/11_basma_v111_optimistic_sync_lock.sql` — **قفل التزامن الذرّي التفاؤلي (`Optimistic Locking`) وعزل الكتابة لكل منشأة** لمنع تعارض التعديلات المتزامنة.

> **تأكيد التخزين الخاص (Storage):** تأكد في لوحة Supabase أن حاوية `emp-docs` مضبوطة على **Private** (وليس Public) حتى تُعرض صور الهويات والوثائق بروابط موقّعة مؤقتة بعد المصادقة فقط.

---

## 3. النشر على GitHub Pages

1. ارفع كامل محتويات المشروع إلى فرع `main` في المستودع المرتبط بـ `basma-hr.com`.
2. سيعمل فحص **GitHub Actions CI** تلقائياً للتحقق من سلامة الصياغة والاختبارات الأمنية.
3. لتشغيل الاختبارات محلياً على جهازك (يتطلب Node.js 18+ فقط بدون أي مكتبات خارجية):
   ```bash
   node --test tests/basma.test.mjs
   ```

---

## 4. التواصل والدعم

* الموقع الرسمي: `https://basma-hr.com`
* البريد الرسمي: `info@basma-hr.com` | الدعم الفني: `support@basma-hr.com` | الإدارة: `alaa@basma-hr.com`
* واتساب: `0997811005`
