-- ============================================================================
-- 11_basma_v111_optimistic_sync_lock.sql
-- منصة بصمة HR (v111) — قفل التزامن الذرّي التفاؤلي (Atomic Optimistic Locking)
-- + عزل الكتابة على مستوى المنشأة (Company-Scoped Atomic Merge) لمنع تعارض الأجهزة
-- ============================================================================
-- التعليمات:
-- 1) افتح Supabase -> SQL Editor -> New Query
-- 2) الصق هذا الملف واضغط Run (آمن تماماً للتشغيل على قاعدة البيانات الحالية)
-- ============================================================================

DROP FUNCTION IF EXISTS public.basma_save_state(TEXT, JSONB, BIGINT);
DROP FUNCTION IF EXISTS public.basma_save_state(TEXT, JSONB, BIGINT, BIGINT);

CREATE OR REPLACE FUNCTION public.basma_save_state(
    p_state_id TEXT,
    p_data JSONB,
    p_updated_at BIGINT,
    p_expected_updated_at BIGINT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_has_roles BOOLEAN := (to_regclass('public.basma_user_roles') IS NOT NULL);
    v_role RECORD;
    v_is_owner BOOLEAN := FALSE;
    v_user_cid TEXT := NULL;
    v_cur_data JSONB;
    v_cur_ts BIGINT := 0;
    v_new_ts BIGINT := GREATEST(COALESCE(p_updated_at, 0), (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT);
    v_clean_in JSONB := COALESCE(p_data, '{}'::jsonb) - 'adminPass';
    v_merged_data JSONB;
    v_target_comp JSONB;
BEGIN
    IF v_uid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'UNAUTHORIZED');
    END IF;

    -- 1) التحقق من صلاحية المستخدم ونطاق منشأته من السيرفر فقط
    IF v_has_roles THEN
        SELECT user_id, role, state_id, company_id, dept_name
        INTO v_role
        FROM public.basma_user_roles
        WHERE user_id = v_uid
        LIMIT 1;

        IF NOT FOUND THEN
            RETURN jsonb_build_object('ok', FALSE, 'error', 'FORBIDDEN_NO_ROLE');
        END IF;

        IF v_role.role <> 'hr' THEN
            RETURN jsonb_build_object('ok', FALSE, 'error', 'FORBIDDEN_ROLE');
        END IF;

        v_is_owner := (v_role.company_id IS NULL OR TRIM(v_role.company_id) = '');
        v_user_cid := NULLIF(TRIM(COALESCE(v_role.company_id, '')), '');
    ELSE
        v_is_owner := TRUE;
    END IF;

    -- 2) قفل الصف ذرّياً (FOR UPDATE) لمنع أي كتابتين متزامنتين من استبدال بعضهما البعض
    SELECT data, updated_at
    INTO v_cur_data, v_cur_ts
    FROM public.basma_state
    WHERE id = v_sid
    FOR UPDATE;

    IF NOT FOUND THEN
        IF NOT v_is_owner THEN
            RETURN jsonb_build_object('ok', FALSE, 'error', 'STATE_NOT_FOUND');
        END IF;
        v_clean_in := jsonb_set(v_clean_in, '{updatedAt}', to_jsonb(v_new_ts), TRUE);
        INSERT INTO public.basma_state (id, data, updated_at)
        VALUES (v_sid, v_clean_in, v_new_ts);
        RETURN jsonb_build_object('ok', TRUE, 'updated_at', v_new_ts);
    END IF;

    -- 3) فحص الإصدار التفاؤلي (Optimistic Locking): إذا سبق جهاز آخر بالكتابة نُعيد conflict: true ليدمج العميل تلقائياً
    IF p_expected_updated_at IS NOT NULL AND p_expected_updated_at > 0 AND v_cur_ts > p_expected_updated_at THEN
        RETURN jsonb_build_object(
            'ok', FALSE,
            'conflict', TRUE,
            'server_updated_at', v_cur_ts,
            'error', 'VERSION_CONFLICT'
        );
    END IF;

    v_new_ts := GREATEST(v_new_ts, COALESCE(v_cur_ts, 0) + 1);

    -- 4) دمج ذرّي معزول:
    --    • صاحب المنشأة الفرعية يحدّث فرع منشأته فقط داخل companies دون المساس بأي منشأة أخرى!
    --    • المالك الرئيسي يحدّث الحالة الكاملة بأمان.
    IF v_is_owner THEN
        v_merged_data := jsonb_set(v_clean_in, '{updatedAt}', to_jsonb(v_new_ts), TRUE);
    ELSE
        v_target_comp := v_clean_in->'companies'->v_user_cid;
        IF v_target_comp IS NULL THEN
            RETURN jsonb_build_object('ok', FALSE, 'error', 'COMPANY_PAYLOAD_MISSING');
        END IF;
        v_merged_data := COALESCE(v_cur_data, '{}'::jsonb) - 'adminPass';
        IF v_merged_data->'companies' IS NULL OR jsonb_typeof(v_merged_data->'companies') <> 'object' THEN
            v_merged_data := jsonb_set(v_merged_data, '{companies}', '{}'::jsonb, TRUE);
        END IF;
        v_merged_data := jsonb_set(v_merged_data, ARRAY['companies', v_user_cid], v_target_comp, TRUE);
        v_merged_data := jsonb_set(v_merged_data, '{updatedAt}', to_jsonb(v_new_ts), TRUE);
    END IF;

    UPDATE public.basma_state
    SET data = v_merged_data,
        updated_at = v_new_ts
    WHERE id = v_sid;

    RETURN jsonb_build_object('ok', TRUE, 'updated_at', v_new_ts);
END;
$$;

REVOKE ALL ON FUNCTION public.basma_save_state(TEXT, JSONB, BIGINT, BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_save_state(TEXT, JSONB, BIGINT, BIGINT) TO authenticated;
