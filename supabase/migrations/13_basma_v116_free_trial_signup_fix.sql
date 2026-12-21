-- ============================================================================
-- 13_basma_v116_free_trial_signup_fix.sql
-- منصة بصمة HR (v116.1) — الإصلاح الجذري والنهائي للتسجيل المجاني (10 موظفين • 15 يوماً)
-- + قفل لوحة المالك الشاملة (Owner Command Studio) في ملف واحد شامل وآمن للتشغيل المتكرر
-- ============================================================================
-- لماذا كان يظهر «تعذّر إنشاء الحساب»؟
--   1) حد Supabase المجاني لإرسال إيميلات التأكيد هو (إيميلان فقط في الساعة = 429 Rate Limit)
--   2) أو تعطيل خيار Public Signups / فشل إرسال بريد التأكيد SMTP (500)
--   3) أو بقاء إيميل معلّق من محاولة سابقة غير مفعّلة، أو نقص عمود display_name
-- الحل الجذري في هذا الملف:
--   دالة basma_direct_free_trial_signup تنشئ الحساب مفعّلاً ومؤكّداً فورياً داخل auth.users
--   و auth.identities وتنشئ منشأة التجربة المعزولة (10 موظفين • 15 يوماً) وتربطها بدورها
--   خلال أقل من ثانية واحدة بدون الحاجة لإرسال بريد تأكيد وبدون أي حدود SMTP!
-- ============================================================================
-- طريقة التركيب:
--   1) افتح Supabase -> SQL Editor -> New Query
--   2) الصق كامل هذا الملف واضغط Run
--   3) تأكد من ظهور Success بدون أخطاء
-- ============================================================================

DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
EXCEPTION WHEN OTHERS THEN
    BEGIN
        CREATE EXTENSION IF NOT EXISTS pgcrypto;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
END $$;

-- 1) ضمان وجود الجداول والأعمدة المطلوبة (بدون التأثير على أي بيانات حالية)
CREATE TABLE IF NOT EXISTS public.basma_state (
    id TEXT PRIMARY KEY DEFAULT 'main',
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT
);

CREATE TABLE IF NOT EXISTS public.basma_user_roles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('hr', 'dept_head')),
    state_id TEXT NOT NULL DEFAULT 'main',
    company_id TEXT NULL,
    dept_name TEXT NULL,
    display_name TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.basma_user_roles
    ADD COLUMN IF NOT EXISTS state_id TEXT NOT NULL DEFAULT 'main',
    ADD COLUMN IF NOT EXISTS company_id TEXT NULL,
    ADD COLUMN IF NOT EXISTS dept_name TEXT NULL,
    ADD COLUMN IF NOT EXISTS display_name TEXT NULL;

CREATE TABLE IF NOT EXISTS public.basma_trial_signups (
    id BIGSERIAL PRIMARY KEY,
    state_id TEXT NOT NULL DEFAULT 'main',
    user_id UUID NOT NULL,
    email TEXT NOT NULL,
    company_id TEXT NOT NULL,
    facility_name TEXT NOT NULL,
    sector TEXT DEFAULT 'company',
    owner_name TEXT DEFAULT '',
    owner_phone TEXT DEFAULT '',
    max_employees INT NOT NULL DEFAULT 10,
    trial_days INT NOT NULL DEFAULT 15,
    subscription_end DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.basma_trial_signups ADD COLUMN IF NOT EXISTS state_id TEXT NOT NULL DEFAULT 'main';
CREATE INDEX IF NOT EXISTS idx_basma_trial_signups_email ON public.basma_trial_signups (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_basma_trial_signups_created ON public.basma_trial_signups (created_at DESC);
ALTER TABLE public.basma_trial_signups ENABLE ROW LEVEL SECURITY;

-- 2) دالة التحقق الصارم من المالك الرئيسي (role = 'hr' و company_id فارغ)
CREATE OR REPLACE FUNCTION public.basma_is_platform_owner(
    p_state_id TEXT DEFAULT 'main'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_any_role BOOLEAN := FALSE;
    v_is_owner BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL THEN RETURN FALSE; END IF;
    SELECT EXISTS (SELECT 1 FROM public.basma_user_roles LIMIT 1) INTO v_any_role;
    IF NOT v_any_role THEN RETURN TRUE; END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.basma_user_roles
        WHERE user_id = v_uid
          AND role = 'hr'
          AND (company_id IS NULL OR TRIM(company_id) = '')
          AND (state_id IS NULL OR TRIM(state_id) = '' OR state_id = v_sid)
    ) INTO v_is_owner;

    RETURN COALESCE(v_is_owner, FALSE);
END;
$$;

DROP POLICY IF EXISTS "basma_trial_signups_owner_read" ON public.basma_trial_signups;
CREATE POLICY "basma_trial_signups_owner_read"
ON public.basma_trial_signups
FOR SELECT
TO authenticated
USING (public.basma_is_platform_owner(state_id));

-- 3) دالة التحقق الخادمي من حالة المالك (للزر الحصري في لوحة المالك الشاملة v116)
DROP FUNCTION IF EXISTS public.basma_verify_owner_status(TEXT);
CREATE OR REPLACE FUNCTION public.basma_verify_owner_status(
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_is_owner BOOLEAN := FALSE;
    v_role RECORD;
BEGIN
    IF v_uid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'is_owner', FALSE, 'error', 'UNAUTHORIZED');
    END IF;

    v_is_owner := public.basma_is_platform_owner(v_sid);
    SELECT email, role, company_id, state_id, display_name
    INTO v_role
    FROM public.basma_user_roles
    WHERE user_id = v_uid
    LIMIT 1;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'is_owner', v_is_owner,
        'email', COALESCE(v_role.email, ''),
        'role', COALESCE(v_role.role, ''),
        'company_id', COALESCE(v_role.company_id, ''),
        'display_name', COALESCE(v_role.display_name, '')
    );
END;
$$;

-- 4) قفل تعديل إعدادات الموقع العام (basma_save_promo_config) على المالك الرئيسي فقط
CREATE TABLE IF NOT EXISTS public.basma_promo_config (
    id TEXT PRIMARY KEY DEFAULT 'main',
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT
);
ALTER TABLE public.basma_promo_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "basma_promo_public_read" ON public.basma_promo_config;
CREATE POLICY "basma_promo_public_read" ON public.basma_promo_config FOR SELECT TO anon, authenticated USING (true);

DROP FUNCTION IF EXISTS public.basma_save_promo_config(TEXT, JSONB);
CREATE OR REPLACE FUNCTION public.basma_save_promo_config(
    p_state_id TEXT DEFAULT 'main',
    p_config JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_id TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_now BIGINT := (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
BEGIN
    IF v_uid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'غير مصرح — يرجى تسجيل الدخول بحساب مالك المنصة أولاً');
    END IF;
    IF NOT public.basma_is_platform_owner(v_id) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', '⛔ تعديل الموقع العام محصور بمالك المنصة الرئيسي فقط');
    END IF;

    INSERT INTO public.basma_promo_config (id, config, updated_at)
    VALUES (v_id, COALESCE(p_config, '{}'::jsonb), v_now)
    ON CONFLICT (id)
    DO UPDATE SET config = EXCLUDED.config, updated_at = EXCLUDED.updated_at;

    RETURN jsonb_build_object('ok', TRUE, 'id', v_id, 'updated_at', v_now);
END;
$$;

-- 5) توليد الأقسام الافتراضية حسب القطاع
CREATE OR REPLACE FUNCTION public._basma_trial_departments_for_sector(p_sector TEXT)
RETURNS JSONB
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    v_sec TEXT := LOWER(TRIM(COALESCE(p_sector, 'company')));
BEGIN
    IF v_sec = 'restaurant' THEN
        RETURN jsonb_build_object(
            'المطبخ', jsonb_build_array('شيف رئيسي', 'مساعد مطبخ'),
            'الصالة والضيافة', jsonb_build_array('مشرف صالة', 'نادل / خدمة'),
            'الإدارة والمحاسبة', jsonb_build_array('مدير منشأة', 'محاسب / كاشير')
        );
    ELSIF v_sec = 'factory' THEN
        RETURN jsonb_build_object(
            'الإنتاج والتعبئة', jsonb_build_array('مشرف خط إنتاج', 'عامل إنتاج'),
            'المستودعات والجودة', jsonb_build_array('أمين مستودع', 'مراقب جودة'),
            'الإدارة والمحاسبة', jsonb_build_array('مدير إداري', 'محاسب')
        );
    ELSIF v_sec = 'medical' THEN
        RETURN jsonb_build_object(
            'الاستقبال والسكرتاريا', jsonb_build_array('مسؤول استقبال'),
            'الطاقم الطبي والتمريض', jsonb_build_array('طبيب / مختص', 'ممرض / فني'),
            'الإدارة والمحاسبة', jsonb_build_array('إدارة المركز', 'محاسب')
        );
    ELSIF v_sec = 'retail' THEN
        RETURN jsonb_build_object(
            'المبيعات والكاشير', jsonb_build_array('مسؤول مبيعات', 'كاشير'),
            'المستودعات والتوصيل', jsonb_build_array('أمين مستودع', 'مندوب توصيل'),
            'الإدارة والمحاسبة', jsonb_build_array('إدارة المتجر', 'محاسب')
        );
    ELSE
        RETURN jsonb_build_object(
            'الإدارة العامة', jsonb_build_array('مدير تنفيذي', 'إداري'),
            'الموارد البشرية والمحاسبة', jsonb_build_array('مسؤول موارد بشرية', 'محاسب'),
            'التشغيل والمبيعات', jsonb_build_array('منسّق عمليات', 'مسؤول مبيعات')
        );
    END IF;
END;
$$;

-- 6) الدالة الداخلية لإنشاء منشأة التجربة المجانية (10 موظفين • 15 يوماً) وربطها بالعميل
CREATE OR REPLACE FUNCTION public._basma_provision_trial_company(
    p_uid UUID,
    p_email TEXT,
    p_facility_name TEXT,
    p_owner_name TEXT,
    p_owner_phone TEXT,
    p_sector TEXT DEFAULT 'company',
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
    v_fac TEXT := LEFT(TRIM(COALESCE(p_facility_name, '')), 120);
    v_owner TEXT := LEFT(TRIM(COALESCE(p_owner_name, '')), 100);
    v_phone TEXT := LEFT(TRIM(COALESCE(p_owner_phone, '')), 30);
    v_sector TEXT := COALESCE(NULLIF(LOWER(TRIM(COALESCE(p_sector, ''))), ''), 'company');
    v_existing_comp TEXT := NULL;
    v_is_owner BOOLEAN := FALSE;
    v_recent_count INT := 0;
    v_comp_id TEXT;
    v_today DATE := CURRENT_DATE;
    v_exp_date DATE := CURRENT_DATE + INTERVAL '15 days';
    v_now_ms BIGINT := (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
    v_depts JSONB;
    v_dept_perms JSONB := '{}'::jsonb;
    v_dept_key TEXT;
    v_new_company JSONB;
    v_state_data JSONB;
BEGIN
    IF p_uid IS NULL OR v_email = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'بيانات الحساب غير مكتملة');
    END IF;
    IF LENGTH(v_fac) < 2 THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'يرجى إدخال اسم المنشأة (حرفين على الأقل)');
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.basma_user_roles
        WHERE user_id = p_uid AND role = 'hr' AND (company_id IS NULL OR TRIM(company_id) = '')
    ) INTO v_is_owner;

    IF COALESCE(v_is_owner, FALSE) THEN
        RETURN jsonb_build_object('ok', FALSE, 'code', 'ALREADY_EXISTS', 'error', 'هذا البريد مرتبط بحساب الإدارة الرئيسي بالفعل — استخدم صفحة دخول المشتركين');
    END IF;

    SELECT company_id INTO v_existing_comp
    FROM public.basma_user_roles
    WHERE user_id = p_uid AND TRIM(COALESCE(company_id, '')) <> ''
    LIMIT 1;

    IF v_existing_comp IS NOT NULL THEN
        RETURN jsonb_build_object(
            'ok', TRUE,
            'already_provisioned', TRUE,
            'company_id', v_existing_comp,
            'max_employees', 10,
            'message', 'حسابك مفعّل بالفعل — جاري نقلك إلى لوحة التحكم'
        );
    END IF;

    SELECT COUNT(*) INTO v_recent_count
    FROM public.basma_trial_signups
    WHERE created_at > NOW() - INTERVAL '1 hour';

    IF v_recent_count >= 25 THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'تم الوصول للحد المؤقت للتسجيل التلقائي — يرجى المحاولة بعد قليل أو التواصل عبر واتساب');
    END IF;

    v_comp_id := 'comp_trial_' || SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 12);
    v_depts := public._basma_trial_departments_for_sector(v_sector);

    FOR v_dept_key IN SELECT jsonb_object_keys(v_depts)
    LOOP
        v_dept_perms := v_dept_perms || jsonb_build_object(
            v_dept_key,
            jsonb_build_object(
                'canAdd', TRUE, 'canEdit', TRUE, 'canDelete', FALSE,
                'canAdvance', TRUE, 'canLeave', TRUE, 'canWhatsapp', TRUE, 'canViewSalary', FALSE
            )
        );
    END LOOP;

    v_new_company := jsonb_build_object(
        'id', v_comp_id,
        'name', v_fac,
        'ownerName', v_owner,
        'ownerPhone', v_phone,
        'ownerEmail', v_email,
        'sector', v_sector,
        'planType', 'trial',
        'status', 'active',
        'maxEmployees', 10,
        'subscriptionEnd', to_char(v_exp_date, 'YYYY-MM-DD'),
        'saasNotes', 'تسجيل ذاتي فوري عبر البوابة (10 موظفين • 15 يوماً)',
        'createdAt', to_char(v_today, 'YYYY-MM-DD'),
        'cloudUrl', 'sync.php',
        'autoSync', TRUE,
        'deptPasswords', '{}'::jsonb,
        'deptPermissions', v_dept_perms,
        'hrAlerts', '[]'::jsonb,
        'auditLogs', jsonb_build_array(
            jsonb_build_object(
                'time', to_char(NOW(), 'YYYY-MM-DD HH24:MI'),
                'section', 'التسجيل الفوري',
                'action', 'تفعيل باقة تجريبية مجانية (10 موظفين • 15 يوماً)',
                'target', v_fac,
                'refId', v_comp_id,
                'details', 'تاريخ الانتهاء: ' || to_char(v_exp_date, 'YYYY-MM-DD')
            )
        ),
        'monthlyArchives', '[]'::jsonb,
        'departments', v_depts,
        'employees', '[]'::jsonb
    );

    SELECT data INTO v_state_data
    FROM public.basma_state
    WHERE id = v_sid
    FOR UPDATE;

    IF v_state_data IS NULL THEN
        v_state_data := jsonb_build_object(
            'isDefaultSeed', FALSE,
            'updatedAt', v_now_ms,
            'activeCompanyId', v_comp_id,
            'companies', jsonb_build_object(v_comp_id, v_new_company)
        );
        INSERT INTO public.basma_state (id, data, updated_at)
        VALUES (v_sid, v_state_data, v_now_ms);
    ELSE
        IF v_state_data->'companies' IS NULL OR jsonb_typeof(v_state_data->'companies') <> 'object' THEN
            v_state_data := jsonb_set(v_state_data, '{companies}', '{}'::jsonb, TRUE);
        END IF;
        v_state_data := jsonb_set(v_state_data, ARRAY['companies', v_comp_id], v_new_company, TRUE);
        v_state_data := jsonb_set(v_state_data, '{updatedAt}', to_jsonb(v_now_ms), TRUE);

        UPDATE public.basma_state
        SET data = v_state_data,
            updated_at = v_now_ms
        WHERE id = v_sid;
    END IF;

    INSERT INTO public.basma_user_roles (user_id, email, role, state_id, company_id, display_name)
    VALUES (p_uid, v_email, 'hr', v_sid, v_comp_id, COALESCE(NULLIF(v_owner, ''), v_fac))
    ON CONFLICT (user_id) DO UPDATE SET
        email = EXCLUDED.email,
        role = 'hr',
        state_id = EXCLUDED.state_id,
        company_id = EXCLUDED.company_id,
        display_name = EXCLUDED.display_name;

    INSERT INTO public.basma_trial_signups (
        state_id, user_id, email, company_id, facility_name, sector, owner_name, owner_phone,
        max_employees, trial_days, subscription_end
    )
    VALUES (
        v_sid, p_uid, v_email, v_comp_id, v_fac, v_sector, v_owner, v_phone,
        10, 15, v_exp_date
    );

    RETURN jsonb_build_object(
        'ok', TRUE,
        'company_id', v_comp_id,
        'facility_name', v_fac,
        'plan', 'trial',
        'max_employees', 10,
        'trial_days', 15,
        'subscription_end', to_char(v_exp_date, 'YYYY-MM-DD')
    );
END;
$$;

-- 7) الدالة الرئيسية الجديدة والمضمونة 100%: basma_direct_free_trial_signup
--    تنشئ المستخدم في auth.users + auth.identities مفعّلاً ومؤكّداً فوراً (بدون أي Email Rate Limit أو SMTP!)
DROP FUNCTION IF EXISTS public.basma_direct_free_trial_signup(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.basma_direct_free_trial_signup(
    p_email TEXT,
    p_password TEXT,
    p_facility_name TEXT,
    p_owner_name TEXT,
    p_owner_phone TEXT,
    p_sector TEXT DEFAULT 'company',
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    v_email TEXT := LOWER(TRIM(COALESCE(p_email, '')));
    v_pass TEXT := COALESCE(p_password, '');
    v_fac TEXT := LEFT(TRIM(COALESCE(p_facility_name, '')), 120);
    v_owner TEXT := LEFT(TRIM(COALESCE(p_owner_name, '')), 100);
    v_phone TEXT := LEFT(TRIM(COALESCE(p_owner_phone, '')), 30);
    v_sector TEXT := COALESCE(NULLIF(LOWER(TRIM(COALESCE(p_sector, ''))), ''), 'company');
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_existing RECORD;
    v_has_role BOOLEAN := FALSE;
    v_uid UUID;
    v_instance_id UUID := '00000000-0000-0000-0000-000000000000'::uuid;
    v_enc_pass TEXT;
    v_meta JSONB;
    v_app_meta JSONB;
    v_id_data JSONB;
    v_recent_count INT := 0;
    v_col_exists BOOLEAN := FALSE;
BEGIN
    -- التحقق من صحة المدخلات
    IF v_email = '' OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'صيغة البريد الإلكتروني غير صحيحة');
    END IF;
    IF LENGTH(v_pass) < 6 THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل');
    END IF;
    IF LENGTH(v_fac) < 2 THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'يرجى إدخال اسم المنشأة بشكل صحيح');
    END IF;

    -- حماية ضد السبام
    SELECT COUNT(*) INTO v_recent_count
    FROM public.basma_trial_signups
    WHERE created_at > NOW() - INTERVAL '1 hour';
    IF v_recent_count >= 25 THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'تم الوصول للحد المؤقت للتسجيل — يرجى المحاولة بعد قليل أو التواصل عبر واتساب 0997811005');
    END IF;

    -- فحص إن كان البريد موجوداً مسبقاً في auth.users
    SELECT id, email_confirmed_at, encrypted_password, created_at
    INTO v_existing
    FROM auth.users
    WHERE LOWER(TRIM(email)) = v_email
    LIMIT 1;

    IF v_existing.id IS NOT NULL THEN
        SELECT EXISTS (SELECT 1 FROM public.basma_user_roles WHERE user_id = v_existing.id) INTO v_has_role;

        IF v_has_role THEN
            RETURN jsonb_build_object(
                'ok', FALSE,
                'code', 'ALREADY_EXISTS',
                'error', 'هذا البريد الإلكتروني مسجّل ومفعّل مسبقاً — يرجى تسجيل الدخول من صفحة دخول المشتركين.'
            );
        END IF;

        -- استعادة حساب معلّق غير مكتمل من محاولة سابقة (إذا تطابقت كلمة المرور أو كان غير مؤكّد خلال 24 ساعة)
        IF (v_existing.encrypted_password IS NOT NULL AND v_existing.encrypted_password = crypt(v_pass, v_existing.encrypted_password))
           OR (v_existing.email_confirmed_at IS NULL AND v_existing.created_at > NOW() - INTERVAL '24 hours') THEN
            v_uid := v_existing.id;
            v_enc_pass := crypt(v_pass, gen_salt('bf', 10));
            UPDATE auth.users
            SET encrypted_password = v_enc_pass,
                email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
                updated_at = NOW()
            WHERE id = v_uid;
        ELSE
            RETURN jsonb_build_object(
                'ok', FALSE,
                'code', 'ALREADY_EXISTS',
                'error', 'هذا البريد الإلكتروني مسجّل مسبقاً — يرجى استخدام بريد آخر أو تسجيل الدخول.'
            );
        END IF;
    ELSE
        -- إنشاء مستخدم جديد مفعّل ومؤكّد فوراً داخل auth.users (بدون انتظار إيميل أو حدود SMTP)
        SELECT COALESCE(instance_id, '00000000-0000-0000-0000-000000000000'::uuid)
        INTO v_instance_id
        FROM auth.users
        WHERE instance_id IS NOT NULL
        LIMIT 1;
        IF v_instance_id IS NULL THEN
            v_instance_id := '00000000-0000-0000-0000-000000000000'::uuid;
        END IF;

        v_uid := gen_random_uuid();
        v_enc_pass := crypt(v_pass, gen_salt('bf', 10));
        v_app_meta := jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'));
        v_meta := jsonb_build_object(
            'sub', v_uid::TEXT,
            'email', v_email,
            'email_verified', TRUE,
            'phone_verified', FALSE,
            'display_name', v_owner,
            'facility_name', v_fac,
            'phone', v_phone
        );

        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at,
            confirmation_token,
            email_change,
            email_change_token_new,
            recovery_token
        )
        VALUES (
            v_instance_id,
            v_uid,
            'authenticated',
            'authenticated',
            v_email,
            v_enc_pass,
            NOW(),
            v_app_meta,
            v_meta,
            NOW(),
            NOW(),
            '',
            '',
            '',
            ''
        );

        -- ضمان عدم وجود NULL في أعمدة التوكن الإضافية بإصدارات GoTrue الحديثة (حتى لا يفشل تسجيل الدخول)
        FOR v_col_exists IN
            SELECT TRUE FROM information_schema.columns
            WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'email_change_token_current'
        LOOP
            EXECUTE 'UPDATE auth.users SET email_change_token_current = COALESCE(email_change_token_current, '''') WHERE id = $1' USING v_uid;
        END LOOP;
        FOR v_col_exists IN
            SELECT TRUE FROM information_schema.columns
            WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'phone_change'
        LOOP
            EXECUTE 'UPDATE auth.users SET phone_change = COALESCE(phone_change, ''''), phone_change_token = COALESCE(phone_change_token, '''') WHERE id = $1' USING v_uid;
        END LOOP;
        FOR v_col_exists IN
            SELECT TRUE FROM information_schema.columns
            WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'reauthentication_token'
        LOOP
            EXECUTE 'UPDATE auth.users SET reauthentication_token = COALESCE(reauthentication_token, '''') WHERE id = $1' USING v_uid;
        END LOOP;
        FOR v_col_exists IN
            SELECT TRUE FROM information_schema.columns
            WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'is_sso_user'
        LOOP
            EXECUTE 'UPDATE auth.users SET is_sso_user = COALESCE(is_sso_user, FALSE) WHERE id = $1' USING v_uid;
        END LOOP;
        FOR v_col_exists IN
            SELECT TRUE FROM information_schema.columns
            WHERE table_schema = 'auth' AND table_name = 'users' AND column_name = 'is_anonymous'
        LOOP
            EXECUTE 'UPDATE auth.users SET is_anonymous = COALESCE(is_anonymous, FALSE) WHERE id = $1' USING v_uid;
        END LOOP;
    END IF;

    -- ضمان وجود سجل الهوية في auth.identities (ضروري لنجاح /auth/v1/token في Supabase GoTrue)
    IF NOT EXISTS (SELECT 1 FROM auth.identities WHERE user_id = v_uid AND provider = 'email') THEN
        v_id_data := jsonb_build_object(
            'sub', v_uid::TEXT,
            'email', v_email,
            'email_verified', TRUE,
            'phone_verified', FALSE
        );
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'auth' AND table_name = 'identities' AND column_name = 'provider_id'
        ) INTO v_col_exists;

        IF v_col_exists THEN
            INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
            VALUES (gen_random_uuid(), v_uid, v_id_data, 'email', v_uid::TEXT, NOW(), NOW(), NOW());
        ELSE
            INSERT INTO auth.identities (id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
            VALUES (v_uid::TEXT, v_uid, v_id_data, 'email', NOW(), NOW(), NOW());
        END IF;
    END IF;

    -- إنشاء منشأة التجربة المجانية (10 موظفين • 15 يوماً) وربط الدور فوراً
    RETURN public._basma_provision_trial_company(
        v_uid, v_email, v_fac, v_owner, v_phone, v_sector, v_sid
    );
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
        'ok', FALSE,
        'error', 'تعذّر إنشاء الحساب على السيرفر: ' || SQLERRM
    );
END;
$$;

-- 8) إبقاء الدوال السابقة متوافقة ومحدّثة
CREATE OR REPLACE FUNCTION public.basma_register_free_trial(
    p_facility_name TEXT,
    p_owner_name TEXT,
    p_owner_phone TEXT,
    p_sector TEXT DEFAULT 'company',
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT := '';
BEGIN
    IF v_uid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'يرجى إتمام إنشاء الحساب أولاً');
    END IF;
    SELECT LOWER(TRIM(email)) INTO v_email FROM auth.users WHERE id = v_uid LIMIT 1;
    RETURN public._basma_provision_trial_company(v_uid, v_email, p_facility_name, p_owner_name, p_owner_phone, p_sector, p_state_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.basma_activate_unconfirmed_trial_signup(
    p_email TEXT,
    p_password TEXT,
    p_facility_name TEXT,
    p_owner_name TEXT,
    p_owner_phone TEXT,
    p_sector TEXT DEFAULT 'company',
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
BEGIN
    RETURN public.basma_direct_free_trial_signup(
        p_email, p_password, p_facility_name, p_owner_name, p_owner_phone, p_sector, p_state_id
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.basma_list_trial_signups(
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_items JSONB := '[]'::jsonb;
BEGIN
    IF NOT public.basma_is_platform_owner(v_sid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'هذه القائمة محصورة بمالك المنصة الرئيسي فقط');
    END IF;

    SELECT COALESCE(jsonb_agg(row_obj ORDER BY created_at DESC), '[]'::jsonb)
    INTO v_items
    FROM (
        SELECT
            created_at,
            jsonb_build_object(
                'id', id, 'user_id', user_id, 'email', email, 'company_id', company_id,
                'facility_name', facility_name, 'sector', COALESCE(sector, 'company'),
                'owner_name', COALESCE(owner_name, ''), 'owner_phone', COALESCE(owner_phone, ''),
                'max_employees', max_employees, 'trial_days', trial_days,
                'subscription_end', to_char(subscription_end, 'YYYY-MM-DD'),
                'created_at', to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
            ) AS row_obj
        FROM public.basma_trial_signups
        WHERE state_id = v_sid OR state_id IS NULL OR TRIM(state_id) = ''
        ORDER BY created_at DESC
        LIMIT 300
    ) sub;

    RETURN jsonb_build_object('ok', TRUE, 'items', v_items);
END;
$$;

-- 9) Trigger حماية حدود الباقة التجريبية (10 موظفين • 15 يوماً) من أي تلاعب
CREATE OR REPLACE FUNCTION public.basma_enforce_trial_limits_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_user_cid TEXT := NULL;
    v_is_owner BOOLEAN := FALSE;
    v_old_comp JSONB;
    v_new_comp JSONB;
    v_max_emps INT := 0;
    v_emp_count INT := 0;
    v_sub_end TEXT := '';
    v_status TEXT := 'active';
BEGIN
    IF v_uid IS NULL THEN RETURN NEW; END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.basma_user_roles
        WHERE user_id = v_uid AND role = 'hr' AND (company_id IS NULL OR TRIM(company_id) = '')
    ) INTO v_is_owner;
    IF COALESCE(v_is_owner, FALSE) THEN RETURN NEW; END IF;

    SELECT company_id INTO v_user_cid
    FROM public.basma_user_roles
    WHERE user_id = v_uid AND TRIM(COALESCE(company_id, '')) <> ''
    LIMIT 1;
    IF v_user_cid IS NULL THEN RETURN NEW; END IF;

    v_old_comp := OLD.data->'companies'->v_user_cid;
    v_new_comp := NEW.data->'companies'->v_user_cid;
    IF v_old_comp IS NULL OR v_new_comp IS NULL THEN RETURN NEW; END IF;

    IF v_old_comp ? 'planType' THEN v_new_comp := jsonb_set(v_new_comp, '{planType}', v_old_comp->'planType', TRUE); END IF;
    IF v_old_comp ? 'maxEmployees' THEN v_new_comp := jsonb_set(v_new_comp, '{maxEmployees}', v_old_comp->'maxEmployees', TRUE); END IF;
    IF v_old_comp ? 'subscriptionEnd' THEN v_new_comp := jsonb_set(v_new_comp, '{subscriptionEnd}', v_old_comp->'subscriptionEnd', TRUE); END IF;
    IF v_old_comp ? 'status' THEN v_new_comp := jsonb_set(v_new_comp, '{status}', v_old_comp->'status', TRUE); END IF;
    NEW.data := jsonb_set(NEW.data, ARRAY['companies', v_user_cid], v_new_comp, TRUE);

    v_status := LOWER(TRIM(COALESCE(v_old_comp->>'status', 'active')));
    IF v_status = 'suspended' THEN
        RAISE EXCEPTION 'حساب هذه المنشأة موقوف مؤقتاً — يرجى التواصل مع إدارة منصة بصمة HR (0997811005)';
    END IF;

    v_sub_end := TRIM(COALESCE(v_old_comp->>'subscriptionEnd', ''));
    IF v_sub_end ~ '^\d{4}-\d{2}-\d{2}$' AND (v_sub_end::DATE < CURRENT_DATE) THEN
        RAISE EXCEPTION 'انتهت مدة الباقة التجريبية/الاشتراك بتاريخ (%) — يرجى الترقية عبر واتساب 0997811005', v_sub_end;
    END IF;

    v_max_emps := COALESCE(NULLIF(v_old_comp->>'maxEmployees', '')::INT, 0);
    IF v_max_emps > 0 AND jsonb_typeof(v_new_comp->'employees') = 'array' THEN
        v_emp_count := jsonb_array_length(v_new_comp->'employees');
        IF v_emp_count > v_max_emps THEN
            RAISE EXCEPTION 'تجاوزت الحد الأقصى المسموح به في باقتك (% موظف) — يرجى الترقية لباقة أعلى', v_max_emps;
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_basma_enforce_trial_limits ON public.basma_state;
CREATE TRIGGER trg_basma_enforce_trial_limits
BEFORE UPDATE ON public.basma_state
FOR EACH ROW
EXECUTE FUNCTION public.basma_enforce_trial_limits_trigger();

-- 10) الصلاحيات النهائية الدقيقة (Least Privilege)
REVOKE ALL ON FUNCTION public.basma_is_platform_owner(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._basma_provision_trial_company(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.basma_verify_owner_status(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_verify_owner_status(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.basma_save_promo_config(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_save_promo_config(TEXT, JSONB) TO authenticated;

REVOKE ALL ON FUNCTION public.basma_direct_free_trial_signup(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_direct_free_trial_signup(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.basma_register_free_trial(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_register_free_trial(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.basma_activate_unconfirmed_trial_signup(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_activate_unconfirmed_trial_signup(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.basma_list_trial_signups(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_list_trial_signups(TEXT) TO authenticated;
