-- ============================================================================
-- منصة بصمة HR (v106) — الدوال المعزولة للروابط العامة (التوظيف ATS + بوابة الموظف ESS)
-- • 1) basma_public_get_jobs: جلب بيانات الشاغر/الشواغر المفتوحة فقط للزوار (بدون كشف أي موظف أو راتب أو كلمة مرور)
-- • 2) basma_public_submit_application: استقبال وحفظ طلب التوظيف مباشرة في Supabase مع قفل ذري وتنبيه فوري للإدارة
-- • 3) basma_ess_login_get_profile: دخول الموظف بالرقم الوظيفي (ID) ورمز PIN (عزل تام لبيانات الموظف نفسه فقط + حماية تخمين)
-- • 4) basma_ess_submit_request: إرسال طلبات الموظف (إجازة / سلفة / تصحيح بصمة / شهادة) وتنبيه القسم والإدارة فوراً
-- نفّذ هذا الملف مرة واحدة في Supabase -> SQL Editor -> Run
-- ============================================================================

-- 0) التأكد من وجود دالة تطبيع الأرقام العربية/الفارسية
CREATE OR REPLACE FUNCTION public.basma_norm_id(p_raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT TRIM(TRANSLATE(COALESCE(p_raw, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'));
$$;

-- جدول حماية دخول بوابة الموظف (ESS) من التخمين العشوائي
CREATE TABLE IF NOT EXISTS public.basma_ess_login_attempts (
    state_id TEXT NOT NULL,
    company_id TEXT NOT NULL,
    emp_id TEXT NOT NULL,
    fail_count INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ NULL,
    last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (state_id, company_id, emp_id)
);

ALTER TABLE public.basma_ess_login_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "basma_ess_attempts_block_all" ON public.basma_ess_login_attempts;
CREATE POLICY "basma_ess_attempts_block_all"
ON public.basma_ess_login_attempts
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

-- 1) دالة جلب الشاغر الوظيفي أو قائمة الشواغر المفتوحة للزوار (عزل تام عن بيانات المنشأة والموظفين)
DROP FUNCTION IF EXISTS public.basma_public_get_jobs(TEXT, TEXT, TEXT);
CREATE OR REPLACE FUNCTION public.basma_public_get_jobs(
    p_state_id TEXT DEFAULT 'main',
    p_company_id TEXT DEFAULT '',
    p_job_id TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_jid TEXT := TRIM(COALESCE(p_job_id, ''));
    v_data JSONB;
    v_comp JSONB;
    v_found_cid TEXT := NULL;
    v_job JSONB := NULL;
    v_open_jobs JSONB := '[]'::jsonb;
    v_depts JSONB := '[]'::jsonb;
    v_today TEXT := TO_CHAR(NOW() AT TIME ZONE 'Asia/Damascus', 'YYYY-MM-DD');
BEGIN
    SELECT data INTO v_data
    FROM public.basma_state
    WHERE id = v_sid
    LIMIT 1;

    IF v_data IS NULL OR v_data->'companies' IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'لم يتم العثور على بيانات المنشأة');
    END IF;

    -- تحديد المنشأة بدقة: إما بالمعرّف المرسل، أو بالبحث عن المنشأة المالكة للشاغر إذا كان المعرّف ناقصاً
    IF v_cid <> '' AND (v_data->'companies' ? v_cid) THEN
        v_found_cid := v_cid;
    ELSIF v_jid <> '' THEN
        SELECT k INTO v_found_cid
        FROM jsonb_each(v_data->'companies') AS c(k, val)
        WHERE EXISTS (
            SELECT 1
            FROM jsonb_array_elements(COALESCE(val->'atsJobs', '[]'::jsonb)) AS jb
            WHERE TRIM(COALESCE(jb->>'id', '')) = v_jid
        )
        LIMIT 1;
    END IF;

    IF v_found_cid IS NULL THEN
        SELECT key INTO v_found_cid
        FROM jsonb_object_keys(v_data->'companies') AS key
        LIMIT 1;
    END IF;

    IF v_found_cid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة');
    END IF;

    v_comp := v_data->'companies'->v_found_cid;

    -- جلب الشاغر المطلوب إن وُجد معرّف شاغر
    IF v_jid <> '' THEN
        SELECT jb INTO v_job
        FROM jsonb_array_elements(COALESCE(v_comp->'atsJobs', '[]'::jsonb)) AS jb
        WHERE TRIM(COALESCE(jb->>'id', '')) = v_jid
        LIMIT 1;
    END IF;

    -- جلب الشواغر المفتوحة فقط وغير منتهية التاريخ لهذه المنشأة حصراً
    SELECT COALESCE(jsonb_agg(jb ORDER BY ord), '[]'::jsonb)
    INTO v_open_jobs
    FROM jsonb_array_elements(COALESCE(v_comp->'atsJobs', '[]'::jsonb)) WITH ORDINALITY AS t(jb, ord)
    WHERE COALESCE(jb->>'status', '') = 'مفتوح'
      AND (
          COALESCE(TRIM(jb->>'deadline'), '') = ''
          OR TRIM(jb->>'deadline') !~ '^\d{4}-\d{2}-\d{2}$'
          OR TRIM(jb->>'deadline') >= v_today
      );

    SELECT COALESCE(jsonb_agg(k), '[]'::jsonb)
    INTO v_depts
    FROM jsonb_object_keys(COALESCE(v_comp->'departments', '{}'::jsonb)) AS k;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'company_id', v_found_cid,
        'company_name', COALESCE(v_comp->>'name', 'منصة بصمة'),
        'platform_name', COALESCE(v_data->'platformConfig'->>'platformName', 'منصة بصمة'),
        'departments', v_depts,
        'job', v_job,
        'open_jobs', v_open_jobs,
        'today', v_today
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_public_get_jobs(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_public_get_jobs(TEXT, TEXT, TEXT) TO anon, authenticated;

-- 2) دالة استقبال وحفظ طلب التوظيف العام ذرياً مع تنبيه فوري لإدارة الموارد البشرية
DROP FUNCTION IF EXISTS public.basma_public_submit_application(TEXT, TEXT, TEXT, JSONB);
CREATE OR REPLACE FUNCTION public.basma_public_submit_application(
    p_state_id TEXT DEFAULT 'main',
    p_company_id TEXT DEFAULT '',
    p_job_id TEXT DEFAULT '',
    p_applicant JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_jid TEXT := TRIM(COALESCE(p_job_id, ''));
    v_data JSONB;
    v_prev_ts BIGINT := 0;
    v_found_cid TEXT := NULL;
    v_comp JSONB;
    v_job JSONB := NULL;
    v_today TEXT := TO_CHAR(NOW() AT TIME ZONE 'Asia/Damascus', 'YYYY-MM-DD');
    v_name TEXT := LEFT(TRIM(COALESCE(p_applicant->>'name', '')), 120);
    v_phone TEXT := LEFT(TRIM(COALESCE(p_applicant->>'phone', '')), 40);
    v_ref TEXT;
    v_final_ts BIGINT;
    v_app_id TEXT;
    v_main_dept TEXT;
    v_sub_dept TEXT;
    v_job_title TEXT;
    v_new_app JSONB;
    v_new_alert JSONB;
    v_new_apps JSONB;
    v_new_alerts JSONB;
    v_new_comp JSONB;
    v_new_data JSONB;
BEGIN
    IF v_name = '' OR v_phone = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'يرجى إدخال الاسم الثلاثي الكامل ورقم الهاتف');
    END IF;

    SELECT data, COALESCE(updated_at, 0) INTO v_data, v_prev_ts
    FROM public.basma_state
    WHERE id = v_sid
    FOR UPDATE;

    IF v_data IS NULL OR v_data->'companies' IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير متوفرة حالياً');
    END IF;

    IF v_cid <> '' AND (v_data->'companies' ? v_cid) THEN
        v_found_cid := v_cid;
    ELSIF v_jid <> '' THEN
        SELECT k INTO v_found_cid
        FROM jsonb_each(v_data->'companies') AS c(k, val)
        WHERE EXISTS (
            SELECT 1
            FROM jsonb_array_elements(COALESCE(val->'atsJobs', '[]'::jsonb)) AS jb
            WHERE TRIM(COALESCE(jb->>'id', '')) = v_jid
        )
        LIMIT 1;
    END IF;

    IF v_found_cid IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'لم يتم العثور على المنشأة المطلوبة');
    END IF;

    v_comp := v_data->'companies'->v_found_cid;

    IF v_jid <> '' THEN
        SELECT jb INTO v_job
        FROM jsonb_array_elements(COALESCE(v_comp->'atsJobs', '[]'::jsonb)) AS jb
        WHERE TRIM(COALESCE(jb->>'id', '')) = v_jid
        LIMIT 1;

        IF v_job IS NULL
           OR COALESCE(v_job->>'status', '') <> 'مفتوح'
           OR (
               COALESCE(TRIM(v_job->>'deadline'), '') ~ '^\d{4}-\d{2}-\d{2}$'
               AND TRIM(v_job->>'deadline') < v_today
           ) THEN
            RETURN jsonb_build_object('ok', FALSE, 'closed', TRUE, 'error', 'انتهى التقديم على هذا الشاغر الوظيفي');
        END IF;
    END IF;

    v_final_ts := GREATEST(v_prev_ts + 5, (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT);
    v_ref := 'ATS-' || RIGHT(v_final_ts::TEXT, 5);
    v_app_id := 'app_' || v_final_ts::TEXT;
    v_job_title := COALESCE(NULLIF(TRIM(v_job->>'title'), ''), 'تقديم عام');
    v_main_dept := COALESCE(NULLIF(TRIM(v_job->>'mainDept'), ''), NULLIF(TRIM(p_applicant->>'mainDept'), ''), 'عام');
    v_sub_dept := COALESCE(NULLIF(TRIM(v_job->>'subDept'), ''), 'عام');

    v_new_app := jsonb_build_object(
        'id', v_app_id,
        'jobId', COALESCE(v_job->>'id', ''),
        'jobTitle', v_job_title,
        'mainDept', v_main_dept,
        'subDept', v_sub_dept,
        'name', v_name,
        'phone', v_phone,
        'age', COALESCE(p_applicant->'age', to_jsonb(''::TEXT)),
        'gender', LEFT(COALESCE(p_applicant->>'gender', 'ذكر'), 20),
        'maritalStatus', LEFT(COALESCE(p_applicant->>'maritalStatus', 'عازب'), 30),
        'education', LEFT(COALESCE(p_applicant->>'education', ''), 60),
        'address', LEFT(COALESCE(p_applicant->>'address', ''), 160),
        'expYears', LEFT(COALESCE(p_applicant->>'expYears', ''), 40),
        'expectedSalary', LEFT(COALESCE(p_applicant->>'expectedSalary', ''), 40),
        'availability', LEFT(COALESCE(p_applicant->>'availability', 'فوري'), 40),
        'preferredShift', LEFT(COALESCE(p_applicant->>'preferredShift', 'مرن / أي وردية'), 40),
        'experience', LEFT(COALESCE(p_applicant->>'experience', ''), 1000),
        'notes', TRIM(COALESCE(p_applicant->>'notes', '') || CASE WHEN COALESCE(TRIM(p_applicant->>'notes'), '') <> '' THEN ' — ' ELSE '' END || 'تقديم إلكتروني (' || v_ref || ')'),
        'stage', 'جديد',
        'interviewScore', 0,
        'interviewNote', '',
        'appliedAt', v_today,
        'convertedEmpId', ''
    );

    v_new_alert := jsonb_build_object(
        'id', 'al_ats_' || v_final_ts::TEXT,
        'time', TO_CHAR(NOW() AT TIME ZONE 'Asia/Damascus', 'YYYY-MM-DD HH24:MI'),
        'dept', v_main_dept,
        'empId', v_ref,
        'empName', v_name,
        'action', '🎯 طلب توظيف جديد (' || v_job_title || ')',
        'read', FALSE
    );

    v_new_apps := jsonb_build_array(v_new_app) || COALESCE(v_comp->'atsApplicants', '[]'::jsonb);
    v_new_alerts := (
        SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
        FROM (
            SELECT elem
            FROM jsonb_array_elements(jsonb_build_array(v_new_alert) || COALESCE(v_comp->'hrAlerts', '[]'::jsonb)) WITH ORDINALITY AS t(elem, idx)
            ORDER BY idx
            LIMIT 100
        ) sub
    );

    v_new_comp := v_comp || jsonb_build_object(
        'atsApplicants', v_new_apps,
        'hrAlerts', v_new_alerts
    );

    v_new_data := jsonb_set(v_data, ARRAY['companies', v_found_cid], v_new_comp, TRUE);
    v_new_data := jsonb_set(v_new_data, ARRAY['updatedAt'], to_jsonb(v_final_ts), TRUE);

    UPDATE public.basma_state
    SET data = v_new_data, updated_at = v_final_ts
    WHERE id = v_sid;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'ref_code', v_ref,
        'company_name', COALESCE(v_comp->>'name', 'منصة بصمة'),
        'job_title', v_job_title,
        'updated_at', v_final_ts
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_public_submit_application(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_public_submit_application(TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;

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

-- 4) دالة إرسال طلب موظف جديد عبر بوابة ESS مع تحقق PIN وحفظ ذري وتنبيه فوري
DROP FUNCTION IF EXISTS public.basma_ess_submit_request(TEXT, TEXT, TEXT, TEXT, JSONB);
CREATE OR REPLACE FUNCTION public.basma_ess_submit_request(
    p_state_id TEXT DEFAULT 'main',
    p_company_id TEXT DEFAULT '',
    p_emp_id TEXT DEFAULT '',
    p_pin TEXT DEFAULT '',
    p_request JSONB DEFAULT '{}'::jsonb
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
    v_prev_ts BIGINT := 0;
    v_comp JSONB;
    v_emp JSONB := NULL;
    v_expected_pin TEXT;
    v_phone_digits TEXT;
    v_final_ts BIGINT;
    v_today TEXT := TO_CHAR(NOW() AT TIME ZONE 'Asia/Damascus', 'YYYY-MM-DD');
    v_req_type TEXT := LEFT(TRIM(COALESCE(p_request->>'type', 'إجازة')), 40);
    v_new_req JSONB;
    v_new_alert JSONB;
    v_new_reqs JSONB;
    v_new_alerts JSONB;
    v_new_comp JSONB;
    v_new_data JSONB;
BEGIN
    SELECT data, COALESCE(updated_at, 0) INTO v_data, v_prev_ts
    FROM public.basma_state
    WHERE id = v_sid
    FOR UPDATE;

    IF v_data IS NULL OR NOT (v_data->'companies' ? v_cid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة');
    END IF;

    v_comp := v_data->'companies'->v_cid;

    SELECT e INTO v_emp
    FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS e
    WHERE public.basma_norm_id(e->>'id') = v_eid
    LIMIT 1;

    IF v_emp IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'الموظف غير موجود');
    END IF;

    v_expected_pin := public.basma_norm_id(v_emp->>'essPin');
    IF v_expected_pin = '' THEN
        v_phone_digits := REGEXP_REPLACE(public.basma_norm_id(v_emp->>'phone'), '[^0-9]', '', 'g');
        IF LENGTH(v_phone_digits) >= 4 THEN v_expected_pin := RIGHT(v_phone_digits, 4);
        ELSE v_expected_pin := '1234'; END IF;
    END IF;

    IF v_pin <> v_expected_pin THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'تحقق رمز الدخول (PIN) غير صالح');
    END IF;

    v_final_ts := GREATEST(v_prev_ts + 5, (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT);

    v_new_req := jsonb_build_object(
        'id', 'ess_' || v_final_ts::TEXT,
        'empId', COALESCE(v_emp->>'id', v_eid),
        'empName', COALESCE(v_emp->>'name', ''),
        'mainDept', COALESCE(v_emp->>'mainDept', ''),
        'subDept', COALESCE(v_emp->>'subDept', ''),
        'type', v_req_type,
        'details', LEFT(COALESCE(p_request->>'details', ''), 200),
        'amount', COALESCE(p_request->'amount', to_jsonb(0)),
        'leaveMode', LEFT(COALESCE(p_request->>'leaveMode', ''), 20),
        'leaveAmount', COALESCE(p_request->'leaveAmount', to_jsonb(0)),
        'reason', LEFT(COALESCE(p_request->>'reason', ''), 400),
        'status', 'بانتظار توصية القسم',
        'deptNote', '',
        'hrNote', '',
        'createdAt', v_today,
        'resolvedAt', ''
    );

    v_new_alert := jsonb_build_object(
        'id', 'al_ess_' || v_final_ts::TEXT,
        'time', TO_CHAR(NOW() AT TIME ZONE 'Asia/Damascus', 'YYYY-MM-DD HH24:MI'),
        'dept', COALESCE(v_emp->>'mainDept', ''),
        'empId', COALESCE(v_emp->>'id', v_eid),
        'empName', COALESCE(v_emp->>'name', ''),
        'action', '📲 طلب موظف جديد (' || v_req_type || ')',
        'read', FALSE
    );

    v_new_reqs := jsonb_build_array(v_new_req) || COALESCE(v_comp->'essRequests', '[]'::jsonb);
    v_new_alerts := (
        SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
        FROM (
            SELECT elem
            FROM jsonb_array_elements(jsonb_build_array(v_new_alert) || COALESCE(v_comp->'hrAlerts', '[]'::jsonb)) WITH ORDINALITY AS t(elem, idx)
            ORDER BY idx
            LIMIT 100
        ) sub
    );

    v_new_comp := v_comp || jsonb_build_object(
        'essRequests', v_new_reqs,
        'hrAlerts', v_new_alerts
    );

    v_new_data := jsonb_set(v_data, ARRAY['companies', v_cid], v_new_comp, TRUE);
    v_new_data := jsonb_set(v_new_data, ARRAY['updatedAt'], to_jsonb(v_final_ts), TRUE);

    UPDATE public.basma_state
    SET data = v_new_data, updated_at = v_final_ts
    WHERE id = v_sid;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'request', v_new_req,
        'updated_at', v_final_ts
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_ess_submit_request(TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_ess_submit_request(TEXT, TEXT, TEXT, TEXT, JSONB) TO anon, authenticated;
