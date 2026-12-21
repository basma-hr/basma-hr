-- ============================================================================
-- منصة بصمة HR (v99) — نظام إدارة محتوى الواجهة التسويقية (promo.html CMS)
-- • يحذف أي نسخة قديمة من الدالة لتفادي خطأ تعارض اسم المعامل 42P13
-- • جدول basma_promo_config بقراءة عامة للزوار (anon) وكتابة محصورة بمدير HR فقط
-- نفّذ هذا الملف مرة واحدة في Supabase -> SQL Editor -> Run
-- ============================================================================

DROP FUNCTION IF EXISTS public.basma_save_promo_config(TEXT, JSONB);

CREATE TABLE IF NOT EXISTS public.basma_promo_config (
    id TEXT PRIMARY KEY DEFAULT 'main',
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT
);

ALTER TABLE public.basma_promo_config
    ADD COLUMN IF NOT EXISTS config JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;

DO $$
DECLARE
    v_type TEXT;
BEGIN
    SELECT data_type INTO v_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'basma_promo_config'
      AND column_name = 'updated_at';

    IF v_type IN ('timestamp with time zone', 'timestamp without time zone') THEN
        ALTER TABLE public.basma_promo_config ALTER COLUMN updated_at DROP DEFAULT;
        ALTER TABLE public.basma_promo_config
            ALTER COLUMN updated_at TYPE BIGINT
            USING (EXTRACT(EPOCH FROM COALESCE(updated_at, NOW())) * 1000)::BIGINT;
        ALTER TABLE public.basma_promo_config
            ALTER COLUMN updated_at SET DEFAULT (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
    END IF;
END $$;

ALTER TABLE public.basma_promo_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "basma_promo_public_read" ON public.basma_promo_config;
CREATE POLICY "basma_promo_public_read"
ON public.basma_promo_config
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "basma_promo_block_direct_write" ON public.basma_promo_config;
CREATE POLICY "basma_promo_block_direct_write"
ON public.basma_promo_config
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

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
    v_has_roles BOOLEAN := (to_regclass('public.basma_user_roles') IS NOT NULL);
    v_any_role BOOLEAN := FALSE;
    v_is_hr BOOLEAN := FALSE;
BEGIN
    IF v_uid IS NULL THEN
        RETURN jsonb_build_object('ok', false, 'error', 'غير مصرح — يرجى تسجيل الدخول بحساب المدير أولاً');
    END IF;

    IF v_has_roles THEN
        EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.basma_user_roles LIMIT 1)' INTO v_any_role;
        IF v_any_role THEN
            EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.basma_user_roles WHERE user_id = $1 AND role = ''hr'')'
            INTO v_is_hr
            USING v_uid;
            IF NOT v_is_hr THEN
                RETURN jsonb_build_object('ok', false, 'error', 'صلاحية تعديل واجهة Promo محصورة بمدير الموارد البشرية (HR)');
            END IF;
        END IF;
    END IF;

    INSERT INTO public.basma_promo_config (id, config, updated_at)
    VALUES (v_id, COALESCE(p_config, '{}'::jsonb), v_now)
    ON CONFLICT (id)
    DO UPDATE SET
        config = EXCLUDED.config,
        updated_at = EXCLUDED.updated_at;

    RETURN jsonb_build_object('ok', true, 'id', v_id, 'updated_at', v_now);
END;
$$;

REVOKE ALL ON FUNCTION public.basma_save_promo_config(TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.basma_save_promo_config(TEXT, JSONB) TO authenticated;
