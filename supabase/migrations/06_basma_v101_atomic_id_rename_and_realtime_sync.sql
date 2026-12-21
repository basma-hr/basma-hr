-- ============================================================================
-- منصة بصمة HR (v102) — التعديل الذري لرقم الموظف (ID) + دمج المكرّرين + المزامنة الفورية مع رؤساء الأقسام
-- • 1) دالة basma_get_sync_version: فحص لحظي خفيف (2.5 ثانية) للمزامنة الفورية بين المدير ورؤساء الأقسام
-- • 2) دالة basma_rename_employee_id: تغيير رقم ID الموظف ذرياً داخل PostgreSQL مع دعم دمج السجل المكرّر لنفس الموظف (p_merge_same_emp)
-- • 3) ترقية basma_dept_save_state: دمج ذكي على السيرفر يمنع رئيس القسم من مسح تعديلات المدير أو إعادة رقم ID قديم
-- نفّذ هذا الملف مرة واحدة في Supabase -> SQL Editor -> Run
-- ============================================================================

CREATE OR REPLACE FUNCTION public.basma_norm_pass(p_raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT LOWER(TRIM(TRANSLATE(COALESCE(p_raw, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')));
$$;

CREATE OR REPLACE FUNCTION public.basma_norm_dept(p_raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT LOWER(
        REGEXP_REPLACE(
            TRANSLATE(TRIM(COALESCE(p_raw, '')), 'أإآةى', 'اااهي'),
            '\s+', ' ', 'g'
        )
    );
$$;

CREATE OR REPLACE FUNCTION public.basma_norm_id(p_raw TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT TRIM(TRANSLATE(COALESCE(p_raw, ''), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'));
$$;

-- 1) دالة فحص رقم الإصدار اللحظي للمزامنة الفورية
DROP FUNCTION IF EXISTS public.basma_get_sync_version(TEXT);
CREATE OR REPLACE FUNCTION public.basma_get_sync_version(
    p_state_id TEXT DEFAULT 'main'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_ts BIGINT;
BEGIN
    SELECT COALESCE(updated_at, 0) INTO v_ts
    FROM public.basma_state
    WHERE id = v_sid
    LIMIT 1;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'updated_at', COALESCE(v_ts, 0),
        'server_now', (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_get_sync_version(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_get_sync_version(TEXT) TO anon, authenticated;

-- 2) دالة ذرية محمية لتعديل رقم الموظف (ID) + دمج النسخة المكرّرة تلقائياً عند الطلب (v102)
DROP FUNCTION IF EXISTS public.basma_rename_employee_id(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.basma_rename_employee_id(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, BOOLEAN);

CREATE OR REPLACE FUNCTION public.basma_rename_employee_id(
    p_state_id TEXT,
    p_company_id TEXT,
    p_old_id TEXT,
    p_new_id TEXT,
    p_updated_emp JSONB,
    p_dept_name TEXT DEFAULT NULL,
    p_dept_password TEXT DEFAULT NULL,
    p_merge_same_emp BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_old TEXT := public.basma_norm_id(p_old_id);
    v_new TEXT := public.basma_norm_id(p_new_id);
    v_data JSONB;
    v_prev_ts BIGINT := 0;
    v_comp JSONB;
    v_is_hr BOOLEAN := FALSE;
    v_is_dept BOOLEAN := FALSE;
    v_norm_dept TEXT := public.basma_norm_dept(p_dept_name);
    v_expected_pass TEXT;
    v_old_emp JSONB;
    v_conflict_emp JSONB;
    v_conflict_name TEXT;
    v_same_person BOOLEAN := FALSE;
    v_final_ts BIGINT;
    v_merged_emp JSONB;
    v_new_emps JSONB;
    v_new_deleted JSONB;
    v_new_archive JSONB;
    v_new_alerts JSONB;
    v_new_ess JSONB;
    v_new_perf JSONB;
    v_new_train JSONB;
    v_new_roster JSONB;
    v_new_comp JSONB;
    v_new_data JSONB;
BEGIN
    IF v_old = '' OR v_new = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'رقم الموظف القديم أو الجديد فارغ');
    END IF;

    SELECT data, COALESCE(updated_at, 0) INTO v_data, v_prev_ts
    FROM public.basma_state
    WHERE id = v_sid
    FOR UPDATE;

    IF v_data IS NULL OR NOT (v_data->'companies' ? v_cid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة على السيرفر');
    END IF;

    v_comp := v_data->'companies'->v_cid;

    IF auth.uid() IS NOT NULL THEN
        IF to_regprocedure('public.basma_is_hr_for_company(text,text)') IS NOT NULL THEN
            v_is_hr := public.basma_is_hr_for_company(v_sid, v_cid);
        ELSE
            v_is_hr := TRUE;
        END IF;
    END IF;

    IF NOT v_is_hr AND COALESCE(TRIM(p_dept_name), '') <> '' AND COALESCE(TRIM(p_dept_password), '') <> '' THEN
        IF to_regclass('public.basma_dept_passwords_vault') IS NOT NULL THEN
            SELECT dept_password INTO v_expected_pass
            FROM public.basma_dept_passwords_vault
            WHERE state_id = v_sid AND company_id = v_cid AND dept_key = v_norm_dept
            LIMIT 1;
        END IF;

        IF COALESCE(TRIM(v_expected_pass), '') = '' THEN
            SELECT value INTO v_expected_pass
            FROM jsonb_each_text(COALESCE(v_comp->'deptPasswords', '{}'::jsonb))
            WHERE public.basma_norm_dept(key) = v_norm_dept
            LIMIT 1;
        END IF;

        IF COALESCE(TRIM(v_expected_pass), '') <> '' AND public.basma_norm_pass(p_dept_password) = public.basma_norm_pass(v_expected_pass) THEN
            v_is_dept := TRUE;
        END IF;
    END IF;

    IF NOT v_is_hr AND NOT v_is_dept THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'غير مصرح بتعديل رقم الموظف — أعد تسجيل الدخول');
    END IF;

    SELECT emp INTO v_old_emp
    FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
    WHERE public.basma_norm_id(emp->>'id') = v_old
    LIMIT 1;

    IF v_old_emp IS NULL THEN
        -- ربما تم تعديل الرقم مسبقاً إلى v_new بالفعل
        SELECT emp INTO v_conflict_emp
        FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
        WHERE public.basma_norm_id(emp->>'id') = v_new
        LIMIT 1;
        IF v_conflict_emp IS NOT NULL THEN
            v_old_emp := v_conflict_emp;
            v_old := v_new;
        ELSE
            RETURN jsonb_build_object('ok', FALSE, 'error', 'لم يتم العثور على الموظف بالرقم القديم (' || v_old || ')');
        END IF;
    END IF;

    IF v_is_dept AND NOT v_is_hr THEN
        IF public.basma_norm_dept(COALESCE(v_old_emp->>'mainDept', '')) <> v_norm_dept THEN
            RETURN jsonb_build_object('ok', FALSE, 'error', 'لا يمكنك تعديل رقم موظف خارج قسمك');
        END IF;
    END IF;

    -- فحص وجود سجل بالرقم الجديد
    IF v_old <> v_new THEN
        SELECT emp INTO v_conflict_emp
        FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
        WHERE public.basma_norm_id(emp->>'id') = v_new
        LIMIT 1;

        IF v_conflict_emp IS NOT NULL THEN
            v_conflict_name := COALESCE(v_conflict_emp->>'name', v_new);
            v_same_person := (
                public.basma_norm_dept(COALESCE(v_conflict_emp->>'name', '')) = public.basma_norm_dept(COALESCE(v_old_emp->>'name', ''))
                OR (
                    public.basma_norm_id(COALESCE(v_conflict_emp->>'natId', '')) <> ''
                    AND public.basma_norm_id(COALESCE(v_conflict_emp->>'natId', '')) = public.basma_norm_id(COALESCE(v_old_emp->>'natId', ''))
                )
            );
            IF NOT COALESCE(p_merge_same_emp, FALSE) THEN
                RETURN jsonb_build_object(
                    'ok', FALSE,
                    'conflict', TRUE,
                    'same_person', v_same_person,
                    'conflict_name', v_conflict_name,
                    'conflict_dept', COALESCE(v_conflict_emp->>'mainDept', ''),
                    'error', 'رقم الموظف (' || v_new || ') مستخدم بالفعل للموظف (' || v_conflict_name || ')'
                );
            END IF;
        END IF;
    END IF;

    v_final_ts := GREATEST(v_prev_ts + 5, (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT);

    -- دمج الكائن القديم + المكرّر (إن وجد) + التعديلات الجديدة مع تثبيت الـ ID الجديد
    IF v_conflict_emp IS NOT NULL AND v_old <> v_new THEN
        v_merged_emp := (v_conflict_emp || v_old_emp || COALESCE(p_updated_emp, '{}'::jsonb))
            || jsonb_build_object('id', v_new, '_empUpdatedAt', v_final_ts);

        -- حذف النسخة القديمة v_old وتحديث النسخة v_new بالسجل الموحّد
        SELECT COALESCE(
            jsonb_agg(
                CASE
                    WHEN public.basma_norm_id(emp->>'id') = v_new THEN v_merged_emp
                    ELSE emp
                END
                ORDER BY ord
            ),
            '[]'::jsonb
        )
        INTO v_new_emps
        FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) WITH ORDINALITY AS t(emp, ord)
        WHERE public.basma_norm_id(emp->>'id') <> v_old;
    ELSE
        v_merged_emp := (v_old_emp || COALESCE(p_updated_emp, '{}'::jsonb))
            || jsonb_build_object('id', v_new, '_empUpdatedAt', v_final_ts);

        SELECT COALESCE(
            jsonb_agg(
                CASE
                    WHEN public.basma_norm_id(emp->>'id') = v_old THEN v_merged_emp
                    ELSE emp
                END
                ORDER BY ord
            ),
            '[]'::jsonb
        )
        INTO v_new_emps
        FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) WITH ORDINALITY AS t(emp, ord);
    END IF;

    v_new_deleted := (COALESCE(v_comp->'deletedEmpIds', '{}'::jsonb) - v_new);
    IF v_old <> v_new THEN
        v_new_deleted := v_new_deleted || jsonb_build_object(v_old, v_final_ts + 300000);
    END IF;

    v_new_archive := COALESCE(v_comp->'deletedEmpArchive', '{}'::jsonb) - v_old - v_new;

    SELECT COALESCE(jsonb_agg(
        CASE WHEN public.basma_norm_id(x->>'empId') = v_old THEN x || jsonb_build_object('empId', v_new) ELSE x END
        ORDER BY ord
    ), '[]'::jsonb) INTO v_new_alerts
    FROM jsonb_array_elements(COALESCE(v_comp->'hrAlerts', '[]'::jsonb)) WITH ORDINALITY AS t(x, ord);

    SELECT COALESCE(jsonb_agg(
        CASE WHEN public.basma_norm_id(x->>'empId') = v_old THEN x || jsonb_build_object('empId', v_new) ELSE x END
        ORDER BY ord
    ), '[]'::jsonb) INTO v_new_ess
    FROM jsonb_array_elements(COALESCE(v_comp->'essRequests', '[]'::jsonb)) WITH ORDINALITY AS t(x, ord);

    SELECT COALESCE(jsonb_agg(
        CASE WHEN public.basma_norm_id(x->>'empId') = v_old THEN x || jsonb_build_object('empId', v_new) ELSE x END
        ORDER BY ord
    ), '[]'::jsonb) INTO v_new_perf
    FROM jsonb_array_elements(COALESCE(v_comp->'performanceReviews', '[]'::jsonb)) WITH ORDINALITY AS t(x, ord);

    SELECT COALESCE(jsonb_agg(
        CASE WHEN public.basma_norm_id(x->>'empId') = v_old THEN x || jsonb_build_object('empId', v_new) ELSE x END
        ORDER BY ord
    ), '[]'::jsonb) INTO v_new_train
    FROM jsonb_array_elements(COALESCE(v_comp->'trainingRecords', '[]'::jsonb)) WITH ORDINALITY AS t(x, ord);

    v_new_roster := COALESCE(v_comp->'weeklyRoster', '{}'::jsonb);
    IF jsonb_typeof(v_new_roster) = 'object' AND v_old <> v_new THEN
        SELECT COALESCE(jsonb_object_agg(
            wk,
            CASE
                WHEN jsonb_typeof(wv) = 'object' AND (wv ? v_old)
                THEN (wv - v_old) || jsonb_build_object(v_new, wv->v_old)
                ELSE wv
            END
        ), '{}'::jsonb)
        INTO v_new_roster
        FROM jsonb_each(v_new_roster) AS r(wk, wv);
    END IF;

    v_new_comp := v_comp || jsonb_build_object(
        'employees', v_new_emps,
        'deletedEmpIds', v_new_deleted,
        'deletedEmpArchive', v_new_archive,
        'hrAlerts', v_new_alerts,
        'essRequests', v_new_ess,
        'performanceReviews', v_new_perf,
        'trainingRecords', v_new_train,
        'weeklyRoster', v_new_roster
    );

    v_new_data := jsonb_set(v_data, ARRAY['companies', v_cid], v_new_comp, TRUE);
    v_new_data := jsonb_set(v_new_data, ARRAY['updatedAt'], to_jsonb(v_final_ts), TRUE);

    UPDATE public.basma_state
    SET data = v_new_data, updated_at = v_final_ts
    WHERE id = v_sid;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'old_id', v_old,
        'new_id', v_new,
        'merged_duplicate', (v_conflict_emp IS NOT NULL AND v_old <> v_new),
        'updated_at', v_final_ts,
        'employee', v_merged_emp
    );
END;
$$;

REVOKE ALL ON FUNCTION public.basma_rename_employee_id(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_rename_employee_id(TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, TEXT, BOOLEAN) TO anon, authenticated;

-- 3) ترقية basma_dept_save_state: دمج ذكي على السيرفر يمنع رئيس القسم من مسح تعديلات المدير أو إعادة رقم ID قديم
CREATE OR REPLACE FUNCTION public.basma_dept_save_state(
    p_state_id TEXT,
    p_company_id TEXT,
    p_dept_name TEXT,
    p_password TEXT,
    p_dept_employees JSONB,
    p_hr_alerts JSONB,
    p_deleted_ids JSONB,
    p_updated_at BIGINT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_data JSONB;
    v_prev_ts BIGINT := 0;
    v_comp JSONB;
    v_norm_dept TEXT := public.basma_norm_dept(p_dept_name);
    v_expected TEXT;
    v_other_emps JSONB;
    v_merged_dept_emps JSONB;
    v_merged_emps JSONB;
    v_merged_deleted JSONB;
    v_merged_alerts JSONB;
    v_new_comp JSONB;
    v_new_data JSONB;
    v_final_ts BIGINT;
BEGIN
    SELECT data, COALESCE(updated_at, 0) INTO v_data, v_prev_ts
    FROM public.basma_state
    WHERE id = v_sid
    FOR UPDATE;

    IF v_data IS NULL OR NOT (v_data->'companies' ? p_company_id) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة');
    END IF;

    v_comp := v_data->'companies'->p_company_id;

    IF to_regclass('public.basma_dept_passwords_vault') IS NOT NULL THEN
        SELECT dept_password INTO v_expected
        FROM public.basma_dept_passwords_vault
        WHERE state_id = v_sid AND company_id = p_company_id AND dept_key = v_norm_dept
        LIMIT 1;
    END IF;

    IF COALESCE(TRIM(v_expected), '') = '' THEN
        SELECT value INTO v_expected
        FROM jsonb_each_text(COALESCE(v_comp->'deptPasswords', '{}'::jsonb))
        WHERE public.basma_norm_dept(key) = v_norm_dept
        LIMIT 1;
    END IF;

    IF COALESCE(TRIM(v_expected), '') = '' OR public.basma_norm_pass(p_password) <> public.basma_norm_pass(v_expected) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'تحقق كلمة المرور غير صالح');
    END IF;

    SELECT COALESCE(jsonb_object_agg(k, max_ts), '{}'::jsonb)
    INTO v_merged_deleted
    FROM (
        SELECT k, MAX(ts) AS max_ts
        FROM (
            SELECT key AS k, COALESCE(NULLIF(value, '')::BIGINT, 0) AS ts
            FROM jsonb_each_text(COALESCE(v_comp->'deletedEmpIds', '{}'::jsonb))
            UNION ALL
            SELECT key AS k, COALESCE(NULLIF(value, '')::BIGINT, 0) AS ts
            FROM jsonb_each_text(COALESCE(p_deleted_ids, '{}'::jsonb))
        ) all_del
        WHERE k <> ''
        GROUP BY k
    ) dedup_del;

    SELECT COALESCE(jsonb_agg(emp), '[]'::jsonb)
    INTO v_other_emps
    FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
    WHERE public.basma_norm_dept(COALESCE(emp->>'mainDept', '')) <> v_norm_dept;

    WITH srv_dept AS (
        SELECT
            public.basma_norm_id(emp->>'id') AS eid,
            emp,
            COALESCE(NULLIF(emp->>'_empUpdatedAt', '')::BIGINT, 0) AS ts
        FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
        WHERE public.basma_norm_dept(COALESCE(emp->>'mainDept', '')) = v_norm_dept
          AND public.basma_norm_id(emp->>'id') <> ''
    ),
    cli_dept AS (
        SELECT
            public.basma_norm_id(emp->>'id') AS eid,
            emp,
            COALESCE(NULLIF(emp->>'_empUpdatedAt', '')::BIGINT, 0) AS ts
        FROM jsonb_array_elements(COALESCE(p_dept_employees, '[]'::jsonb)) AS emp
        WHERE public.basma_norm_dept(COALESCE(emp->>'mainDept', '')) = v_norm_dept
          AND public.basma_norm_id(emp->>'id') <> ''
    ),
    combined AS (
        SELECT
            COALESCE(c.eid, s.eid) AS eid,
            c.emp AS c_emp, COALESCE(c.ts, 0) AS c_ts,
            s.emp AS s_emp, COALESCE(s.ts, 0) AS s_ts,
            COALESCE(NULLIF(v_merged_deleted->>COALESCE(c.eid, s.eid), '')::BIGINT, 0) AS del_ts
        FROM srv_dept s
        FULL OUTER JOIN cli_dept c ON c.eid = s.eid
    )
    SELECT COALESCE(jsonb_agg(chosen_emp), '[]'::jsonb)
    INTO v_merged_dept_emps
    FROM (
        SELECT
            CASE
                WHEN del_ts > 0 AND del_ts >= GREATEST(c_ts, s_ts) THEN NULL
                WHEN c_emp IS NOT NULL AND s_emp IS NULL THEN c_emp
                WHEN s_emp IS NOT NULL AND c_emp IS NULL THEN s_emp
                WHEN c_ts >= s_ts THEN c_emp
                ELSE s_emp
            END AS chosen_emp
        FROM combined
    ) picked
    WHERE chosen_emp IS NOT NULL;

    SELECT COALESCE(jsonb_object_agg(k, val), '{}'::jsonb)
    INTO v_merged_deleted
    FROM jsonb_each(v_merged_deleted) AS d(k, val)
    WHERE NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements(v_merged_dept_emps) AS ae
        WHERE public.basma_norm_id(ae->>'id') = k
    );

    v_merged_emps := v_other_emps || v_merged_dept_emps;

    SELECT COALESCE(jsonb_agg(a ORDER BY ord_rank), '[]'::jsonb)
    INTO v_merged_alerts
    FROM (
        SELECT DISTINCT ON (COALESCE(a->>'id', md5(a::text)))
            a,
            ord_rank
        FROM (
            SELECT elem AS a, idx AS ord_rank
            FROM jsonb_array_elements(COALESCE(p_hr_alerts, '[]'::jsonb)) WITH ORDINALITY AS t(elem, idx)
            UNION ALL
            SELECT elem AS a, 10000 + idx AS ord_rank
            FROM jsonb_array_elements(COALESCE(v_comp->'hrAlerts', '[]'::jsonb)) WITH ORDINALITY AS t(elem, idx)
        ) combined_alerts
        ORDER BY COALESCE(a->>'id', md5(a::text)), ord_rank
        LIMIT 100
    ) deduped;

    v_final_ts := GREATEST(v_prev_ts + 5, COALESCE(p_updated_at, 0), (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT);

    v_new_comp := v_comp || jsonb_build_object(
        'employees', v_merged_emps,
        'deletedEmpIds', v_merged_deleted,
        'hrAlerts', v_merged_alerts
    );

    v_new_data := jsonb_set(v_data, ARRAY['companies', p_company_id], v_new_comp, TRUE);
    v_new_data := jsonb_set(v_new_data, ARRAY['updatedAt'], to_jsonb(v_final_ts), TRUE);

    UPDATE public.basma_state
    SET data = v_new_data, updated_at = v_final_ts
    WHERE id = v_sid;

    RETURN jsonb_build_object('ok', TRUE, 'updated_at', v_final_ts);
END;
$$;

REVOKE ALL ON FUNCTION public.basma_dept_save_state(TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, JSONB, BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_dept_save_state(TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, JSONB, BIGINT) TO anon, authenticated;
