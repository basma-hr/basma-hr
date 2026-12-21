-- ============================================================================
-- 01_basma_v75_core_schema_rls_auth.sql
-- منصة بصمة HR — البنية التأسيسية الآمنة لقاعدة البيانات (Tables + RLS + Core RPCs)
-- قابلة للتشغيل الآمن والمتكرر (Idempotent) لتهيئة أي بيئة Supabase جديدة من الصفر
-- ============================================================================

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

CREATE TABLE IF NOT EXISTS public.basma_pending_roles (
    email TEXT PRIMARY KEY,
    role TEXT NOT NULL CHECK (role IN ('hr', 'dept_head')),
    state_id TEXT NOT NULL DEFAULT 'main',
    company_id TEXT NULL,
    dept_name TEXT NULL,
    display_name TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- تفعيل RLS وإغلاق الوصول المباشر تماماً عن anon و authenticated (كافة القراءات والكتابات عبر دوال RPC فقط)
ALTER TABLE public.basma_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.basma_user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.basma_pending_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "basma_state_deny_direct" ON public.basma_state;
CREATE POLICY "basma_state_deny_direct" ON public.basma_state FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "basma_user_roles_deny_direct" ON public.basma_user_roles;
CREATE POLICY "basma_user_roles_deny_direct" ON public.basma_user_roles FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "basma_pending_roles_deny_direct" ON public.basma_pending_roles;
CREATE POLICY "basma_pending_roles_deny_direct" ON public.basma_pending_roles FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);

-- دالة سحب الحالة المعزولة حسب دور المستخدم (Owner يرى الكل، مدير منشأة يرى منشأته فقط، رئيس قسم يرى قسمه فقط)
CREATE OR REPLACE FUNCTION public.basma_get_state(p_state_id TEXT DEFAULT 'main')
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_role RECORD;
    v_row RECORD;
    v_comp JSONB;
    v_filtered_emps JSONB;
    v_out_data JSONB;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '28000';
    END IF;

    SELECT * INTO v_role FROM public.basma_user_roles WHERE user_id = v_uid LIMIT 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'حسابك غير مرتبط بصلاحية وصول لهذه المنصة' USING ERRCODE = '42501';
    END IF;

    SELECT data, updated_at INTO v_row FROM public.basma_state WHERE id = v_sid LIMIT 1;
    IF NOT FOUND OR v_row.data IS NULL THEN
        RETURN jsonb_build_object(
            'empty', TRUE,
            'role', jsonb_build_object(
                'user_id', v_role.user_id, 'email', v_role.email, 'role', v_role.role,
                'state_id', v_role.state_id, 'company_id', v_role.company_id,
                'dept_name', v_role.dept_name, 'display_name', v_role.display_name
            )
        );
    END IF;

    v_out_data := v_row.data - 'adminPass';

    IF v_role.role = 'hr' AND (v_role.company_id IS NULL OR TRIM(v_role.company_id) = '') THEN
        -- مالك المنصة الرئيسي: وصول كامل لكافة المنشآت
        NULL;
    ELSIF v_role.company_id IS NOT NULL AND TRIM(v_role.company_id) <> '' THEN
        v_comp := v_out_data->'companies'->v_role.company_id;
        IF v_comp IS NULL THEN
            RAISE EXCEPTION 'المنشأة المرتبطة بحسابك غير موجودة' USING ERRCODE = '42501';
        END IF;
        IF v_role.role = 'dept_head' AND COALESCE(TRIM(v_role.dept_name), '') <> '' THEN
            SELECT COALESCE(jsonb_agg(e), '[]'::jsonb)
            INTO v_filtered_emps
            FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS e
            WHERE TRIM(COALESCE(e->>'mainDept', '')) = TRIM(v_role.dept_name);
            v_comp := jsonb_set(v_comp, '{employees}', v_filtered_emps, TRUE);
            v_comp := v_comp - 'deptPasswords' - 'facilityPass';
        END IF;
        v_out_data := jsonb_set(v_out_data, '{companies}', jsonb_build_object(v_role.company_id, v_comp), TRUE);
        v_out_data := jsonb_set(v_out_data, '{activeCompanyId}', to_jsonb(v_role.company_id), TRUE);
    END IF;

    RETURN jsonb_build_object(
        'empty', FALSE,
        'data', v_out_data,
        'updated_at', v_row.updated_at,
        'role', jsonb_build_object(
            'user_id', v_role.user_id, 'email', v_role.email, 'role', v_role.role,
            'state_id', v_role.state_id, 'company_id', v_role.company_id,
            'dept_name', v_role.dept_name, 'display_name', v_role.display_name
        )
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_get_state(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_get_state(TEXT) TO authenticated;
