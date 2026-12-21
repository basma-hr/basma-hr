-- ============================================================================
-- 12_basma_v116_owner_studio_lock.sql
-- منصة بصمة HR (v116) — قفل لوحة المالك الشاملة وتعديل الموقع على المالك الرئيسي فقط
-- • يمنع أي عميل أو منشأة فرعية أو تجربة مجانية من تعديل محتوى الموقع (basma_promo_config)
-- • يوفّر دالة basma_verify_owner_status للتحقق الخادمي الصارم من هوية المالك الرئيسي
-- ============================================================================
-- التعليمات:
-- 1) افتح Supabase -> SQL Editor -> New Query
-- 2) الصق هذا الملف واضغط Run
-- ============================================================================

-- 1) ضمان وجود دالة التحقق من المالك الرئيسي (role = 'hr' و company_id فارغ/NULL)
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
    v_has_roles BOOLEAN := (to_regclass('public.basma_user_roles') IS NOT NULL);
    v_any_role BOOLEAN := FALSE;
    v_is_owner BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL THEN RETURN FALSE; END IF;
    IF NOT v_has_roles THEN RETURN TRUE; END IF;

    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.basma_user_roles LIMIT 1)' INTO v_any_role;
    IF NOT v_any_role THEN RETURN TRUE; END IF;

    EXECUTE 'SELECT EXISTS (
        SELECT 1 FROM public.basma_user_roles
        WHERE user_id = $1
          AND role = ''hr''
          AND (company_id IS NULL OR TRIM(company_id) = '''')
          AND (state_id IS NULL OR TRIM(state_id) = '''' OR state_id = $2)
    )'
    INTO v_is_owner
    USING v_uid, v_sid;

    RETURN COALESCE(v_is_owner, FALSE);
END;
$$;

-- 2) دالة فحص صلاحية المالك الخادمية (تستخدمها لوحة المالك الشاملة v116 لإظهار الزر للمالك فقط)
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

    IF to_regclass('public.basma_user_roles') IS NOT NULL THEN
        SELECT email, role, company_id, state_id, display_name
        INTO v_role
        FROM public.basma_user_roles
        WHERE user_id = v_uid
        LIMIT 1;
    END IF;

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

REVOKE ALL ON FUNCTION public.basma_verify_owner_status(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_verify_owner_status(TEXT) TO authenticated;

-- 3) تحصين دالة حفظ إعدادات الموقع (basma_save_promo_config) لتكون محصورة بالمالك الرئيسي فقط!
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
        RETURN jsonb_build_object('ok', FALSE, 'error', '⛔ تعديل الموقع العام محصور بمالك المنصة الرئيسي فقط (Platform Owner)');
    END IF;

    INSERT INTO public.basma_promo_config (id, config, updated_at)
    VALUES (v_id, COALESCE(p_config, '{}'::jsonb), v_now)
    ON CONFLICT (id)
    DO UPDATE SET
        config = EXCLUDED.config,
        updated_at = EXCLUDED.updated_at;

    RETURN jsonb_build_object('ok', TRUE, 'id', v_id, 'updated_at', v_now);
END;
$$;

REVOKE ALL ON FUNCTION public.basma_save_promo_config(TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_save_promo_config(TEXT, JSONB) TO authenticated;

-- ============================================================================
-- ملاحظة تشخيصية مهمة:
-- إذا كان زر إدارة المنشآت أو لوحة المالك مخفياً عند دخولك بحسابك الشخصي،
-- فهذا يعني أن لحسابك في جدول basma_user_roles قيمة في عمود company_id.
-- للتحقق من حسابك وترقيته لمالك رئيسي، شغّل الاستعلام التالي بعد استبدال بريدك:
--   UPDATE public.basma_user_roles
--   SET role = 'hr', company_id = NULL
--   WHERE LOWER(email) = LOWER('ضع_بريد_حسابك_هنا@domain.com');
-- ============================================================================
