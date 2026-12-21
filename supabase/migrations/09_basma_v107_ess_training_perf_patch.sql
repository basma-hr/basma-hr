-- ============================================================================
-- منصة بصمة HR (v107) — تحديث دالة بوابة الموظف (ESS) لإرجاع التدريب وتقييم الأداء
-- نفّذ هذا الملف مرة واحدة في Supabase -> SQL Editor -> Run (آمن لإعادة التشغيل)
-- ============================================================================

-- 3) دالة دخول الموظف لبوابة الخدمة الذاتية (ESS) بالرقم الوظيفي ورمز PIN — عزل تام للموظف نفسه فقط
DROP FUNCTION IF EXISTS public.basma_ess_login_get_profile(TEXT, TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.basma_ess_login_get_profile(
    p_state_id TEXT DEFAULT 'main',
    p_company_id TEXT DEFAULT '',
    p_emp_id TEXT DEFAULT '',
    p_pin TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_eid TEXT := public.basma_norm_id(p_emp_id);
    v_pin TEXT := public.basma_norm_id(p_pin);
    v_data JSONB;
    v_found_cid TEXT := NULL;
    v_comp JSONB;
    v_emp JSONB := NULL;
    v_expected_pin TEXT;
    v_phone_digits TEXT;
    v_att RECORD;
    v_new_fails INT;
    v_my_reqs JSONB := '[]'::jsonb;
    v_my_train JSONB := '[]'::jsonb;
    v_my_revs JSONB := '[]'::jsonb;
    v_safe_emp JSONB;
BEGIN
    IF v_eid = '' OR v_pin = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'يرجى إدخال الرقم الوظيفي ورمز الدخول (PIN)');
    END IF;

    SELECT data INTO v_data
    FROM public.basma_state
    WHERE id = v_sid
    LIMIT 1;

    IF v_data IS NULL OR v_data->'companies' IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'قاعدة البيانات غير متوفرة حالياً');
    END IF;

    IF v_cid <> '' AND (v_data->'companies' ? v_cid) THEN
        v_found_cid := v_cid;
    ELSE
        SELECT key INTO v_found_cid FROM jsonb_object_keys(v_data->'companies') AS key LIMIT 1;
    END IF;

    IF v_found_cid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة');
    END IF;

    -- فحص حماية التخمين العشوائي
    SELECT fail_count, locked_until, last_attempt_at INTO v_att
    FROM public.basma_ess_login_attempts
    WHERE state_id = v_sid AND company_id = v_found_cid AND emp_id = v_eid;

    IF FOUND AND v_att.locked_until IS NOT NULL AND v_att.locked_until > NOW() THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', '🔒 تم إيقاف المحاولات مؤقتاً لمدة 5 دقائق بسبب تكرار رمز PIN الخاطئ');
    END IF;

    v_comp := v_data->'companies'->v_found_cid;

    SELECT e INTO v_emp
    FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS e
    WHERE public.basma_norm_id(e->>'id') = v_eid
    LIMIT 1;

    IF v_emp IS NOT NULL THEN
        v_expected_pin := public.basma_norm_id(v_emp->>'essPin');
        IF v_expected_pin = '' THEN
            v_phone_digits := REGEXP_REPLACE(public.basma_norm_id(v_emp->>'phone'), '[^0-9]', '', 'g');
            IF LENGTH(v_phone_digits) >= 4 THEN
                v_expected_pin := RIGHT(v_phone_digits, 4);
            ELSE
                v_expected_pin := '1234';
            END IF;
        END IF;
    END IF;

    IF v_emp IS NULL OR v_pin <> v_expected_pin THEN
        IF FOUND AND v_att.last_attempt_at > NOW() - INTERVAL '5 minutes' THEN
            v_new_fails := v_att.fail_count + 1;
        ELSE
            v_new_fails := 1;
        END IF;

        INSERT INTO public.basma_ess_login_attempts (state_id, company_id, emp_id, fail_count, locked_until, last_attempt_at)
        VALUES (
            v_sid, v_found_cid, v_eid, v_new_fails,
            CASE WHEN v_new_fails >= 10 THEN NOW() + INTERVAL '5 minutes' ELSE NULL END,
            NOW()
        )
        ON CONFLICT (state_id, company_id, emp_id) DO UPDATE SET
            fail_count = EXCLUDED.fail_count,
            locked_until = EXCLUDED.locked_until,
            last_attempt_at = EXCLUDED.last_attempt_at;

        RETURN jsonb_build_object('ok', FALSE, 'error', '❌ الرقم الوظيفي أو رمز الدخول (PIN) غير صحيح!');
    END IF;

    DELETE FROM public.basma_ess_login_attempts
    WHERE state_id = v_sid AND company_id = v_found_cid AND emp_id = v_eid;

    SELECT COALESCE(jsonb_agg(r ORDER BY ord), '[]'::jsonb)
    INTO v_my_reqs
    FROM jsonb_array_elements(COALESCE(v_comp->'essRequests', '[]'::jsonb)) WITH ORDINALITY AS t(r, ord)
    WHERE public.basma_norm_id(r->>'empId') = v_eid;

    SELECT COALESCE(jsonb_agg(tr ORDER BY ord), '[]'::jsonb)
    INTO v_my_train
    FROM jsonb_array_elements(COALESCE(v_comp->'trainingRecords', '[]'::jsonb)) WITH ORDINALITY AS t(tr, ord)
    WHERE public.basma_norm_id(tr->>'empId') = v_eid;

    SELECT COALESCE(jsonb_agg(rv ORDER BY ord), '[]'::jsonb)
    INTO v_my_revs
    FROM jsonb_array_elements(COALESCE(v_comp->'performanceReviews', '[]'::jsonb)) WITH ORDINALITY AS t(rv, ord)
    WHERE public.basma_norm_id(rv->>'empId') = v_eid;

    -- إرجاع بيانات هذا الموظف فقط (بدون أي موظف آخر)
    v_safe_emp := v_emp - 'idFrontImg' - 'idBackImg' - 'civilRegImg';

    RETURN jsonb_build_object(
        'ok', TRUE,
        'company_id', v_found_cid,
        'company_name', COALESCE(v_comp->>'name', 'منصة بصمة'),
        'employee', v_safe_emp,
        'ess_requests', v_my_reqs,
        'training_records', v_my_train,
        'performance_reviews', v_my_revs
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_ess_login_get_profile(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_ess_login_get_profile(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
