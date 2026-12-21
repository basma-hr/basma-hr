-- ============================================================================
-- منصة بصمة HR (v93) — الخزنة الأمنية الدائمة لكلمات مرور رؤساء الأقسام
-- • خزنة مستقلة محمية بـ RLS (basma_dept_passwords_vault) لا تتأثر بالمزامنة
-- • تحقق صارم من صلاحية المدير (basma_user_roles / authenticated)
-- • حماية ضد التخمين العشوائي (Rate Limit: 10 محاولات خاطئة / 5 دقائق)
-- • تطبيع ذكي لأسماء الأقسام العربية (الهمزات والمسافات) والأرقام العربية/الفارسية
-- • دمج ذكي للتنبيهات (hrAlerts) دون مسح تنبيهات الأقسام الأخرى
-- نفّذ هذا الملف مرة واحدة في Supabase -> SQL Editor -> Run
-- ============================================================================

-- 1) دوال التطبيع الموحدة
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

-- 2) الخزنة المستقلة المحمية بـ RLS (مغلقة بالكامل عن القراءة والكتابة المباشرة)
CREATE TABLE IF NOT EXISTS public.basma_dept_passwords_vault (
    state_id TEXT NOT NULL,
    company_id TEXT NOT NULL,
    dept_key TEXT NOT NULL,
    dept_name TEXT NOT NULL,
    dept_password TEXT NOT NULL,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT,
    PRIMARY KEY (state_id, company_id, dept_key)
);

ALTER TABLE public.basma_dept_passwords_vault ENABLE ROW LEVEL SECURITY;

-- 3) جدول حماية الدخول من التخمين العشوائي (Brute-Force Protection)
CREATE TABLE IF NOT EXISTS public.basma_dept_login_attempts (
    state_id TEXT NOT NULL,
    company_id TEXT NOT NULL,
    dept_key TEXT NOT NULL,
    fail_count INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ NULL,
    last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (state_id, company_id, dept_key)
);

ALTER TABLE public.basma_dept_login_attempts ENABLE ROW LEVEL SECURITY;

-- 4) دالة التحقق من أن المستخدم الحالي هو مدير HR مصرح له بهذه المنشأة
CREATE OR REPLACE FUNCTION public.basma_is_hr_for_company(
    p_state_id TEXT,
    p_company_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_has_roles_table BOOLEAN := (to_regclass('public.basma_user_roles') IS NOT NULL);
    v_allowed BOOLEAN := FALSE;
    v_any_role BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL THEN
        RETURN FALSE;
    END IF;

    IF NOT v_has_roles_table THEN
        RETURN TRUE;
    END IF;

    -- إذا كان جدول basma_user_roles موجوداً: نتحقق من أن الدور = hr ويغطي هذه المنشأة (أو كل المنشآت)
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.basma_user_roles LIMIT 1)' INTO v_any_role;
    IF NOT v_any_role THEN
        RETURN TRUE;
    END IF;

    EXECUTE '
        SELECT EXISTS (
            SELECT 1
            FROM public.basma_user_roles
            WHERE user_id = $1
              AND role = ''hr''
              AND (state_id IS NULL OR TRIM(state_id) = '''' OR state_id = $2)
              AND (company_id IS NULL OR TRIM(company_id) = '''' OR company_id = $3)
        )
    ' INTO v_allowed USING v_uid, v_sid, v_cid;

    RETURN COALESCE(v_allowed, FALSE);
END;
$$;

-- 5) حفظ كلمات مرور الأقسام مباشرة في الخزنة (للمدير المصرح له فقط)
DROP FUNCTION IF EXISTS public.basma_save_dept_passwords(TEXT, TEXT, JSONB);
CREATE OR REPLACE FUNCTION public.basma_save_dept_passwords(
    p_state_id TEXT,
    p_company_id TEXT,
    p_dept_passwords JSONB,
    p_delete_missing BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_now BIGINT := (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
    v_rec RECORD;
    v_clean_pass TEXT;
    v_norm_key TEXT;
    v_count INT := 0;
    v_keep_keys TEXT[] := ARRAY[]::TEXT[];
    v_data JSONB;
    v_comp JSONB;
    v_merged_map JSONB := '{}'::jsonb;
BEGIN
    IF NOT public.basma_is_hr_for_company(v_sid, v_cid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', '⛔ غير مصرح — حفظ كلمات مرور الأقسام مقتصر على حساب مدير الموارد البشرية فقط');
    END IF;

    IF v_cid = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'معرّف المنشأة غير صالح');
    END IF;

    FOR v_rec IN
        SELECT key AS d_name, value AS d_pass
        FROM jsonb_each_text(COALESCE(p_dept_passwords, '{}'::jsonb))
    LOOP
        v_clean_pass := TRIM(COALESCE(v_rec.d_pass, ''));
        v_norm_key := public.basma_norm_dept(v_rec.d_name);
        IF v_norm_key <> '' AND v_clean_pass <> '' THEN
            INSERT INTO public.basma_dept_passwords_vault (
                state_id, company_id, dept_key, dept_name, dept_password, updated_at
            )
            VALUES (
                v_sid, v_cid, v_norm_key, TRIM(v_rec.d_name), v_clean_pass, v_now
            )
            ON CONFLICT (state_id, company_id, dept_key)
            DO UPDATE SET
                dept_name = EXCLUDED.dept_name,
                dept_password = EXCLUDED.dept_password,
                updated_at = EXCLUDED.updated_at;

            -- تصفير أي قفل محاولات سابق للقسم فور تحديث المدير لكلمة مروره
            DELETE FROM public.basma_dept_login_attempts
            WHERE state_id = v_sid AND company_id = v_cid AND dept_key = v_norm_key;

            v_keep_keys := array_append(v_keep_keys, v_norm_key);
            v_merged_map := v_merged_map || jsonb_build_object(TRIM(v_rec.d_name), v_clean_pass);
            v_count := v_count + 1;
        END IF;
    END LOOP;

    IF p_delete_missing THEN
        DELETE FROM public.basma_dept_passwords_vault
        WHERE state_id = v_sid
          AND company_id = v_cid
          AND NOT (dept_key = ANY(v_keep_keys));
    END IF;

    -- مزامنة احتياطية متسقة داخل basma_state إن وُجدت المنشأة
    SELECT data INTO v_data FROM public.basma_state WHERE id = v_sid LIMIT 1;
    IF v_data IS NOT NULL AND (v_data->'companies' ? v_cid) THEN
        IF p_delete_missing THEN
            v_comp := (v_data->'companies'->v_cid) || jsonb_build_object('deptPasswords', v_merged_map);
        ELSE
            v_comp := (v_data->'companies'->v_cid) || jsonb_build_object(
                'deptPasswords',
                COALESCE(v_data->'companies'->v_cid->'deptPasswords', '{}'::jsonb) || v_merged_map
            );
        END IF;

        UPDATE public.basma_state
        SET data = jsonb_set(v_data, ARRAY['companies', v_cid], v_comp, TRUE),
            updated_at = GREATEST(COALESCE(updated_at, 0), v_now)
        WHERE id = v_sid;
    END IF;

    RETURN jsonb_build_object('ok', TRUE, 'saved_count', v_count, 'updated_at', v_now);
END;
$$;

-- 6) جلب كلمات مرور الأقسام المحفوظة لحساب المدير فقط (مع دمج تلقائي لأي كلمات سابقة)
CREATE OR REPLACE FUNCTION public.basma_get_dept_passwords(
    p_state_id TEXT,
    p_company_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_cid TEXT := TRIM(COALESCE(p_company_id, ''));
    v_vault_map JSONB := '{}'::jsonb;
    v_vault_keys JSONB := '[]'::jsonb;
    v_legacy_map JSONB := '{}'::jsonb;
    v_data JSONB;
BEGIN
    IF NOT public.basma_is_hr_for_company(v_sid, v_cid) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', '⛔ غير مصرح');
    END IF;

    SELECT
        COALESCE(jsonb_object_agg(dept_name, dept_password), '{}'::jsonb),
        COALESCE(jsonb_agg(dept_name), '[]'::jsonb)
    INTO v_vault_map, v_vault_keys
    FROM public.basma_dept_passwords_vault
    WHERE state_id = v_sid AND company_id = v_cid;

    SELECT data INTO v_data FROM public.basma_state WHERE id = v_sid LIMIT 1;
    IF v_data IS NOT NULL AND (v_data->'companies' ? v_cid) THEN
        v_legacy_map := COALESCE(v_data->'companies'->v_cid->'deptPasswords', '{}'::jsonb);
    END IF;

    RETURN jsonb_build_object(
        'ok', TRUE,
        'deptPasswords', v_legacy_map || v_vault_map,
        'vaultKeys', v_vault_keys
    );
END;
$$;

-- 7) دالة دخول وسحب بيانات قسم واحد فقط بكلمة المرور (مع عزل تام وحماية من التخمين)
CREATE OR REPLACE FUNCTION public.basma_dept_login_get_state(
    p_state_id TEXT,
    p_company_id TEXT,
    p_dept_name TEXT,
    p_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_sid TEXT := COALESCE(NULLIF(TRIM(p_state_id), ''), 'main');
    v_row RECORD;
    v_comp JSONB;
    v_comp_id TEXT;
    v_dept_key TEXT;
    v_norm_req TEXT;
    v_norm_key TEXT;
    v_expected TEXT;
    v_att RECORD;
    v_new_fails INT;
    v_filtered_emps JSONB;
    v_clean_comp JSONB;
BEGIN
    SELECT data, updated_at INTO v_row
    FROM public.basma_state
    WHERE id = v_sid
    LIMIT 1;

    IF NOT FOUND OR v_row.data IS NULL OR v_row.data->'companies' IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'لم يتم العثور على قاعدة بيانات المنصة على السيرفر');
    END IF;

    IF p_company_id IS NOT NULL AND v_row.data->'companies' ? p_company_id THEN
        v_comp_id := p_company_id;
    ELSE
        SELECT key INTO v_comp_id FROM jsonb_object_keys(v_row.data->'companies') AS key LIMIT 1;
    END IF;

    v_comp := v_row.data->'companies'->v_comp_id;
    IF v_comp IS NULL THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة');
    END IF;

    v_norm_req := public.basma_norm_dept(p_dept_name);

    -- مطابقة مرنة لاسم القسم (تعالج الهمزات والمسافات تلقائياً)
    SELECT k INTO v_dept_key
    FROM jsonb_object_keys(COALESCE(v_comp->'departments', '{}'::jsonb)) AS k
    WHERE public.basma_norm_dept(k) = v_norm_req
    LIMIT 1;

    IF v_dept_key IS NULL THEN
        v_dept_key := TRIM(COALESCE(p_dept_name, ''));
    END IF;

    v_norm_key := public.basma_norm_dept(v_dept_key);

    -- فحص قفل الحماية من التخمين العشوائي (Rate Limit)
    SELECT fail_count, locked_until, last_attempt_at INTO v_att
    FROM public.basma_dept_login_attempts
    WHERE state_id = v_sid AND company_id = v_comp_id AND dept_key = v_norm_key;

    IF FOUND AND v_att.locked_until IS NOT NULL AND v_att.locked_until > NOW() THEN
        RETURN jsonb_build_object(
            'ok', FALSE,
            'error', '🔒 تم إيقاف المحاولات مؤقتاً لمدة 5 دقائق بسبب تكرار كلمة المرور الخاطئة — تواصل مع المدير أو أعد المحاولة لاحقاً'
        );
    END IF;

    -- البحث أولاً في الخزنة المحمية الدائمة
    SELECT dept_password INTO v_expected
    FROM public.basma_dept_passwords_vault
    WHERE state_id = v_sid
      AND company_id = v_comp_id
      AND dept_key = v_norm_key
    LIMIT 1;

    -- مسار بديل: البحث داخل basma_state بتطبيع الاسم
    IF COALESCE(TRIM(v_expected), '') = '' THEN
        SELECT value INTO v_expected
        FROM jsonb_each_text(COALESCE(v_comp->'deptPasswords', '{}'::jsonb))
        WHERE public.basma_norm_dept(key) = v_norm_key
        LIMIT 1;
    END IF;

    IF COALESCE(TRIM(v_expected), '') = '' THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'لم يقم المدير بتحديد كلمة مرور لهذا القسم بعد — افتح (👥 رؤساء الأقسام) من حساب المدير واضغط حفظ');
    END IF;

    IF public.basma_norm_pass(p_password) <> public.basma_norm_pass(v_expected) THEN
        IF FOUND AND v_att.last_attempt_at > NOW() - INTERVAL '5 minutes' THEN
            v_new_fails := v_att.fail_count + 1;
        ELSE
            v_new_fails := 1;
        END IF;

        INSERT INTO public.basma_dept_login_attempts (state_id, company_id, dept_key, fail_count, locked_until, last_attempt_at)
        VALUES (
            v_sid, v_comp_id, v_norm_key, v_new_fails,
            CASE WHEN v_new_fails >= 10 THEN NOW() + INTERVAL '5 minutes' ELSE NULL END,
            NOW()
        )
        ON CONFLICT (state_id, company_id, dept_key)
        DO UPDATE SET
            fail_count = EXCLUDED.fail_count,
            locked_until = EXCLUDED.locked_until,
            last_attempt_at = EXCLUDED.last_attempt_at;

        RETURN jsonb_build_object('ok', FALSE, 'error', '❌ كلمة مرور القسم غير صحيحة!');
    END IF;

    -- نجاح الدخول: تصفير عدّاد المحاولات الخاطئة
    DELETE FROM public.basma_dept_login_attempts
    WHERE state_id = v_sid AND company_id = v_comp_id AND dept_key = v_norm_key;

    -- إرجاع موظفي هذا القسم فقط (عزل تام عن باقي الأقسام وكلمات السر الأخرى!)
    SELECT COALESCE(jsonb_agg(emp), '[]'::jsonb)
    INTO v_filtered_emps
    FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
    WHERE public.basma_norm_dept(COALESCE(emp->>'mainDept', '')) = v_norm_key;

    v_clean_comp := (v_comp - 'deptPasswords' - 'facilityPass' - 'auditLogs' - 'monthlyArchives')
        || jsonb_build_object('employees', v_filtered_emps);

    RETURN jsonb_build_object(
        'ok', TRUE,
        'dept_name', v_dept_key,
        'updated_at', v_row.updated_at,
        'data', jsonb_build_object(
            'updatedAt', v_row.updated_at,
            'activeCompanyId', v_comp_id,
            'fieldLabels', COALESCE(v_row.data->'fieldLabels', '{}'::jsonb),
            'platformConfig', COALESCE(v_row.data->'platformConfig', '{}'::jsonb),
            'customEmployeeFieldDefs', COALESCE(v_row.data->'customEmployeeFieldDefs', '[]'::jsonb),
            'companies', jsonb_build_object(v_comp_id, v_clean_comp)
        )
    );
END;
$$;

-- 8) دالة حفظ تعديلات رئيس القسم (عزل تام لموظفي القسم + دمج ذكي للتنبيهات دون مسح تنبيهات الآخرين)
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
    v_comp JSONB;
    v_norm_dept TEXT := public.basma_norm_dept(p_dept_name);
    v_expected TEXT;
    v_other_emps JSONB;
    v_dept_emps JSONB;
    v_merged_emps JSONB;
    v_merged_deleted JSONB;
    v_merged_alerts JSONB;
    v_new_comp JSONB;
    v_new_data JSONB;
    v_final_ts BIGINT;
BEGIN
    SELECT data INTO v_data FROM public.basma_state WHERE id = v_sid LIMIT 1;
    IF v_data IS NULL OR NOT (v_data->'companies' ? p_company_id) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'المنشأة غير موجودة');
    END IF;

    v_comp := v_data->'companies'->p_company_id;

    SELECT dept_password INTO v_expected
    FROM public.basma_dept_passwords_vault
    WHERE state_id = v_sid AND company_id = p_company_id AND dept_key = v_norm_dept
    LIMIT 1;

    IF COALESCE(TRIM(v_expected), '') = '' THEN
        SELECT value INTO v_expected
        FROM jsonb_each_text(COALESCE(v_comp->'deptPasswords', '{}'::jsonb))
        WHERE public.basma_norm_dept(key) = v_norm_dept
        LIMIT 1;
    END IF;

    IF COALESCE(TRIM(v_expected), '') = '' OR public.basma_norm_pass(p_password) <> public.basma_norm_pass(v_expected) THEN
        RETURN jsonb_build_object('ok', FALSE, 'error', 'تحقق كلمة المرور غير صالح');
    END IF;

    -- الإبقاء على موظفي الأقسام الأخرى كما هم 100% دون أي تعديل
    SELECT COALESCE(jsonb_agg(emp), '[]'::jsonb)
    INTO v_other_emps
    FROM jsonb_array_elements(COALESCE(v_comp->'employees', '[]'::jsonb)) AS emp
    WHERE public.basma_norm_dept(COALESCE(emp->>'mainDept', '')) <> v_norm_dept;

    -- قبول موظفي هذا القسم فقط من المدخلات
    SELECT COALESCE(jsonb_agg(emp), '[]'::jsonb)
    INTO v_dept_emps
    FROM jsonb_array_elements(COALESCE(p_dept_employees, '[]'::jsonb)) AS emp
    WHERE public.basma_norm_dept(COALESCE(emp->>'mainDept', '')) = v_norm_dept;

    v_merged_emps := v_other_emps || v_dept_emps;
    v_merged_deleted := COALESCE(v_comp->'deletedEmpIds', '{}'::jsonb) || COALESCE(p_deleted_ids, '{}'::jsonb);

    -- دمج ذكي للتنبيهات حسب المعرّف (id) حتى لا يمسح قسم تنبيهات قسم آخر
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
        ) combined
        ORDER BY COALESCE(a->>'id', md5(a::text)), ord_rank
        LIMIT 100
    ) deduped;

    v_final_ts := GREATEST(COALESCE(p_updated_at, 0), (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT);

    v_new_comp := v_comp || jsonb_build_object(
        'employees', v_merged_emps,
        'deletedEmpIds', v_merged_deleted,
        'hrAlerts', v_merged_alerts
    );

    v_new_data := jsonb_set(v_data, ARRAY['companies', p_company_id], v_new_comp, TRUE);
    v_new_data := jsonb_set(v_new_data, ARRAY['updatedAt'], to_jsonb(v_final_ts), TRUE);

    UPDATE public.basma_state
    SET data = v_new_data, updated_at = GREATEST(COALESCE(updated_at, 0), v_final_ts)
    WHERE id = v_sid;

    RETURN jsonb_build_object('ok', TRUE, 'updated_at', v_final_ts);
END;
$$;

-- 9) ضبط الصلاحيات بدقة قصوى (مبدأ أقل صلاحية)
REVOKE ALL ON FUNCTION public.basma_is_hr_for_company(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.basma_save_dept_passwords(TEXT, TEXT, JSONB, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_save_dept_passwords(TEXT, TEXT, JSONB, BOOLEAN) TO authenticated;

REVOKE ALL ON FUNCTION public.basma_get_dept_passwords(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.basma_get_dept_passwords(TEXT, TEXT) TO authenticated;

GRANT EXECUTE ON FUNCTION public.basma_dept_login_get_state(TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.basma_dept_save_state(TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, JSONB, BIGINT) TO anon, authenticated;
