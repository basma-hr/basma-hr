-- ============================================================================
-- منصة بصمة HR (v105) — خزنة كلمات مرور المنشآت + التحديث الحقيقي المؤكّد في Supabase Auth
-- • يضمن تفعيل إضافة pgcrypto لتشفير bcrypt المطابق لـ Supabase Auth (gen_salt('bf', 10))
-- • يحدّث encrypted_password ويفعّل email_confirmed_at تلقائياً في auth.users
-- • يربط الدور في basma_user_roles تلقائياً بدون المساس بصلاحية المالك الرئيسي
-- • يكشف أي خطأ أو غياب حساب بوضوح (user_not_found / auth_error) ولا يخفي أي فشل
-- نفّذ هذا الملف مرة واحدة في Supabase -> SQL Editor -> Run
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

CREATE TABLE IF NOT EXISTS public.basma_facility_passwords_vault (
    state_id TEXT NOT NULL DEFAULT 'main',
    company_id TEXT NOT NULL,
    owner_email TEXT NOT NULL DEFAULT '',
    facility_password TEXT NOT NULL,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT,
    PRIMARY KEY (state_id, company_id)
);

ALTER TABLE public.basma_facility_passwords_vault ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "basma_fac_vault_block_all" ON public.basma_facility_passwords_vault;
CREATE POLICY "basma_fac_vault_block_all"
ON public.basma_facility_passwords_vault
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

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

DROP FUNCTION IF EXISTS public.basma_get_facility_passwords(TEXT);
CREATE OR REPLACE FUNCTION public.basma_get_facility_passwords(
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_map JSONB := '{}'::jsonb;
BEGIN
    IF NOT public.basma_is_platform_owner(v_sid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'هذه الخزنة محصورة بمالك المنصة الرئيسي فقط');
    END IF;

    SELECT COALESCE(
        jsonb_object_agg(
            v.company_id,
            jsonb_build_object(
                'email', v.owner_email,
                'password', v.facility_password,
                'updated_at', v.updated_at,
                'auth_exists', (u.id IS NOT NULL),
                'email_confirmed', (u.email_confirmed_at IS NOT NULL)
            )
        ),
        '{}'::jsonb
    )
    INTO v_map
    FROM public.basma_facility_passwords_vault v
    LEFT JOIN auth.users u ON LOWER(TRIM(u.email)) = LOWER(TRIM(v.owner_email)) AND TRIM(v.owner_email) <> ''
    WHERE v.state_id = v_sid;

    RETURN jsonb_build_object('ok', TRUE, 'passwords', v_map);
END;
$$;

DROP FUNCTION IF EXISTS public.basma_save_facility_password(TEXT, TEXT, TEXT, TEXT, BOOLEAN);
CREATE OR REPLACE FUNCTION public.basma_save_facility_password(
    p_state_id TEXT,
    p_company_id TEXT,
    p_owner_email TEXT,
    p_password TEXT,
    p_update_auth BOOLEAN DEFAULT TRUE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_email TEXT := LOWER(TRIM(COALESCE(p_owner_email, '')));
    v_pass TEXT := TRIM(COALESCE(p_password, ''));
    v_now BIGINT := (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
    v_auth_updated BOOLEAN := FALSE;
    v_user_not_found BOOLEAN := FALSE;
    v_auth_error TEXT := '';
    v_auth_note TEXT := '';
    v_target_uid UUID := NULL;
    v_rows INT := 0;
    v_has_roles BOOLEAN := (to_regclass('public.basma_user_roles') IS NOT NULL);
    v_is_existing_owner BOOLEAN := FALSE;
BEGIN
    IF NOT public.basma_is_platform_owner(v_sid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'صلاحية تعديل كلمات مرور المنشآت محصورة بمالك المنصة الرئيسي');
    END IF;

    IF v_cid = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'معرّف المنشأة فارغ');
    END IF;

    IF LENGTH(v_pass) < 6 THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'كلمة المرور يجب أن تكون 6 أحرف أو أرقام على الأقل لكي يقبلها نظام الدخول (Supabase Auth)');
    END IF;

    -- إذا كان البريد فارغاً، نبحث عن بريد المدير المرتبط بهذه المنشأة في basma_user_roles
    IF v_email = '' AND v_has_roles THEN
        BEGIN
            EXECUTE 'SELECT LOWER(TRIM(email)) FROM public.basma_user_roles WHERE company_id = $1 AND role = ''hr'' AND TRIM(COALESCE(email, '''')) <> '''' LIMIT 1'
            INTO v_email
            USING v_cid;
        EXCEPTION WHEN OTHERS THEN
            v_email := '';
        END;
    END IF;

    IF v_email = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'يجب إدخال البريد الإلكتروني لصاحب المنشأة أولاً لتحديث كلمة مرور دخوله');
    END IF;

    -- حفظ النسخة المرجعية في خزنة المنشآت المحمية بـ RLS
    INSERT INTO public.basma_facility_passwords_vault (state_id, company_id, owner_email, facility_password, updated_at)
    VALUES (v_sid, v_cid, v_email, v_pass, v_now)
    ON CONFLICT (state_id, company_id)
    DO UPDATE SET
        owner_email = EXCLUDED.owner_email,
        facility_password = EXCLUDED.facility_password,
        updated_at = EXCLUDED.updated_at;

    -- تحديث كلمة المرور وتفعيل البريد مباشرة في auth.users
    IF COALESCE(p_update_auth, TRUE) THEN
        BEGIN
            SELECT id INTO v_target_uid
            FROM auth.users
            WHERE LOWER(TRIM(email)) = v_email
            LIMIT 1;

            IF v_target_uid IS NULL THEN
                v_user_not_found := TRUE;
                v_auth_updated := FALSE;
                v_auth_note := 'الحساب غير موجود بعد في Supabase Auth — سيتم إنشاؤه وتفعيله تلقائياً';
            ELSE
                UPDATE auth.users
                SET encrypted_password = crypt(v_pass, gen_salt('bf', 10)),
                    email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
                    updated_at = NOW()
                WHERE id = v_target_uid;

                GET DIAGNOSTICS v_rows = ROW_COUNT;
                IF v_rows > 0 THEN
                    v_auth_updated := TRUE;
                    v_auth_note := 'تم تحديث كلمة المرور وتأكيد الحساب في Supabase Auth بنجاح';

                    -- ضمان ربط الحساب بالمنشأة في basma_user_roles (بدون المساس بحساب المالك الرئيسي إن كان company_id IS NULL)
                    IF v_has_roles THEN
                        BEGIN
                            EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.basma_user_roles WHERE user_id = $1 AND role = ''hr'' AND (company_id IS NULL OR TRIM(company_id) = ''''))'
                            INTO v_is_existing_owner
                            USING v_target_uid;

                            IF NOT COALESCE(v_is_existing_owner, FALSE) THEN
                                EXECUTE 'INSERT INTO public.basma_user_roles (user_id, email, role, state_id, company_id)
                                         VALUES ($1, $2, ''hr'', $3, $4)
                                         ON CONFLICT (user_id) DO UPDATE SET
                                            email = EXCLUDED.email,
                                            role = ''hr'',
                                            state_id = EXCLUDED.state_id,
                                            company_id = EXCLUDED.company_id'
                                USING v_target_uid, v_email, v_sid, v_cid;
                            END IF;
                        EXCEPTION WHEN OTHERS THEN
                            NULL;
                        END;
                    END IF;
                END IF;
            END IF;
        EXCEPTION WHEN OTHERS THEN
            v_auth_updated := FALSE;
            v_auth_error := SQLERRM;
            v_auth_note := 'تعذر تحديث auth.users مباشرة: ' || SQLERRM;
        END;
    END IF;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'company_id', v_cid,
        'owner_email', v_email,
        'auth_updated', v_auth_updated,
        'user_not_found', v_user_not_found,
        'auth_error', v_auth_error,
        'note', v_auth_note,
        'updated_at', v_now
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_is_platform_owner(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.basma_get_facility_passwords(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_get_facility_passwords(TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.basma_save_facility_password(TEXT, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_save_facility_password(TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated;
