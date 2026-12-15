-- =============================================================================
-- PDRRMO IDOCS — EOC MANAGEMENT, ICS & RDANA DYNAMIC SCHEMA (NO SEED DATA)
-- =============================================================================
-- Execute this script in the Supabase SQL Editor to create:
--   1. public.eoc_disasters       (EOC Management disaster operations table)
--   2. public.eoc_ics_charts      (Default ICS template + per-disaster ICS JSONB)
--   3. public.eoc_rdana_forms     (21-section RDANA Form 1 & Form 2 per disaster)
--   4. public.eoc_rdana_archives  (One-time immutable RDANA archive lock & snapshot)
--   5. Database immutability trigger blocking edits/deletes after RDANA archive
--   6. RBAC-enforced RLS helper public.can_write_eoc_management() & policies
--   7. Supabase Realtime publication bindings
--
-- NOTE: Strictly DDL only — ZERO INSERT / seed data statements.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLE: public.eoc_disasters
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eoc_disasters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disaster_code TEXT NOT NULL UNIQUE,
    eoc_activation_id UUID REFERENCES public.eoc_activations(id) ON DELETE SET NULL,
    code_name TEXT NOT NULL,
    disaster_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Ongoing'
        CHECK (status IN ('Ongoing', 'Completed')),
    alert_code TEXT NOT NULL DEFAULT 'Code Blue'
        CHECK (alert_code IN ('Code Red', 'Code Blue', 'Code White')),
    activated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    activated_by_name TEXT NOT NULL,
    activated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_eoc_disasters_activation_id
    ON public.eoc_disasters (eoc_activation_id);
CREATE INDEX IF NOT EXISTS idx_eoc_disasters_status
    ON public.eoc_disasters (status);
CREATE INDEX IF NOT EXISTS idx_eoc_disasters_alert_code
    ON public.eoc_disasters (alert_code);
CREATE INDEX IF NOT EXISTS idx_eoc_disasters_activated_at
    ON public.eoc_disasters (activated_at DESC);

DROP TRIGGER IF EXISTS trigger_eoc_disasters_updated_at ON public.eoc_disasters;
CREATE TRIGGER trigger_eoc_disasters_updated_at
    BEFORE UPDATE ON public.eoc_disasters
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 2. TABLE: public.eoc_ics_charts
--    Stores both the global Default ICS Template (is_default_template = true)
--    and per-disaster ICS snapshots (disaster_id IS NOT NULL).
--    Each personnel card in chart_data JSONB includes primaryMobile,
--    secondaryMobile, and email fields.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eoc_ics_charts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disaster_id UUID REFERENCES public.eoc_disasters(id) ON DELETE CASCADE,
    is_default_template BOOLEAN NOT NULL DEFAULT false,
    chart_data JSONB NOT NULL,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_by_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_eoc_ics_charts_scope CHECK (
        (is_default_template = true AND disaster_id IS NULL)
        OR (is_default_template = false AND disaster_id IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_eoc_ics_charts_single_default
    ON public.eoc_ics_charts (is_default_template)
    WHERE is_default_template = true;

CREATE UNIQUE INDEX IF NOT EXISTS idx_eoc_ics_charts_unique_disaster
    ON public.eoc_ics_charts (disaster_id)
    WHERE disaster_id IS NOT NULL;

DROP TRIGGER IF EXISTS trigger_eoc_ics_charts_updated_at ON public.eoc_ics_charts;
CREATE TRIGGER trigger_eoc_ics_charts_updated_at
    BEFORE UPDATE ON public.eoc_ics_charts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 3. TABLE: public.eoc_rdana_forms
--    Stores RDANA Form 1 & Form 2 per disaster with indexed summary columns
--    plus the complete 21-section JSONB payload.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eoc_rdana_forms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disaster_id UUID NOT NULL REFERENCES public.eoc_disasters(id) ON DELETE CASCADE,
    form_number SMALLINT NOT NULL CHECK (form_number IN (1, 2)),
    status TEXT NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'draft')),
    operation_name TEXT NOT NULL,
    disaster_type TEXT NOT NULL,
    region TEXT NOT NULL,
    province TEXT NOT NULL,
    city_municipality TEXT NOT NULL,
    barangay TEXT NOT NULL,
    affected_families INTEGER NOT NULL DEFAULT 0 CHECK (affected_families >= 0),
    affected_persons INTEGER NOT NULL DEFAULT 0 CHECK (affected_persons >= 0),
    total_displaced INTEGER NOT NULL DEFAULT 0 CHECK (total_displaced >= 0),
    total_casualties INTEGER NOT NULL DEFAULT 0 CHECK (total_casualties >= 0),
    submitted_by_name TEXT NOT NULL,
    submitted_by_designation TEXT NOT NULL,
    form_data JSONB NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_eoc_rdana_forms_disaster_form UNIQUE (disaster_id, form_number)
);

CREATE INDEX IF NOT EXISTS idx_eoc_rdana_forms_disaster_id
    ON public.eoc_rdana_forms (disaster_id);
CREATE INDEX IF NOT EXISTS idx_eoc_rdana_forms_updated_at
    ON public.eoc_rdana_forms (updated_at DESC);

DROP TRIGGER IF EXISTS trigger_eoc_rdana_forms_updated_at ON public.eoc_rdana_forms;
CREATE TRIGGER trigger_eoc_rdana_forms_updated_at
    BEFORE UPDATE ON public.eoc_rdana_forms
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 4. TABLE: public.eoc_rdana_archives
--    One-time immutable archive record per disaster (UNIQUE disaster_id).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eoc_rdana_archives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    disaster_id UUID NOT NULL UNIQUE REFERENCES public.eoc_disasters(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    storage_path TEXT,
    file_url TEXT,
    file_size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (file_size_bytes >= 0),
    forms_included SMALLINT[] NOT NULL DEFAULT '{}',
    snapshot_data JSONB NOT NULL,
    archived_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    archived_by_name TEXT NOT NULL,
    archived_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_eoc_rdana_archives_archived_at
    ON public.eoc_rdana_archives (archived_at DESC);

-- -----------------------------------------------------------------------------
-- 5. IMMUTABILITY GUARD TRIGGER — Prevent Editing/Deleting Archived RDANA Forms
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_archived_rdana_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    target_disaster_id UUID;
BEGIN
    target_disaster_id := COALESCE(NEW.disaster_id, OLD.disaster_id);

    -- Allow cascading child-row cleanup when the parent disaster itself is being deleted.
    IF TG_OP = 'DELETE' AND NOT EXISTS (
        SELECT 1
        FROM public.eoc_disasters d
        WHERE d.id = target_disaster_id
    ) THEN
        RETURN OLD;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.eoc_rdana_archives a
        WHERE a.disaster_id = target_disaster_id
    ) THEN
        RAISE EXCEPTION 'RDANA forms for disaster % are archived and permanently locked.', target_disaster_id
            USING ERRCODE = 'check_violation';
    END IF;

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_prevent_archived_rdana_mutation ON public.eoc_rdana_forms;
CREATE TRIGGER trigger_prevent_archived_rdana_mutation
    BEFORE INSERT OR UPDATE OR DELETE ON public.eoc_rdana_forms
    FOR EACH ROW EXECUTE FUNCTION public.prevent_archived_rdana_mutation();

-- -----------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) — Full Access RBAC on 'EOC Management'
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_write_eoc_management()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles p
        LEFT JOIN public.access_roles ar
          ON lower(ar.code) = lower(p.role::text)
          OR lower(ar.name) = lower(COALESCE(p.position_title, ''))
        WHERE p.id = auth.uid()
          AND (
            p.role = 'admin'::public.user_role_type
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(COALESCE(ar.permissions, '[]'::jsonb)) elem
              WHERE lower(elem->>'screen') = 'eoc management'
                AND elem->>'level' = 'Full Access'
            )
          )
    );
$$;

-- eoc_disasters RLS
ALTER TABLE public.eoc_disasters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read eoc_disasters" ON public.eoc_disasters;
CREATE POLICY "Allow authenticated read eoc_disasters"
    ON public.eoc_disasters FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow EOC full access manage eoc_disasters" ON public.eoc_disasters;
CREATE POLICY "Allow EOC full access manage eoc_disasters"
    ON public.eoc_disasters FOR ALL TO authenticated
    USING (public.can_write_eoc_management())
    WITH CHECK (public.can_write_eoc_management());

-- eoc_ics_charts RLS
ALTER TABLE public.eoc_ics_charts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read eoc_ics_charts" ON public.eoc_ics_charts;
CREATE POLICY "Allow authenticated read eoc_ics_charts"
    ON public.eoc_ics_charts FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow EOC full access manage eoc_ics_charts" ON public.eoc_ics_charts;
CREATE POLICY "Allow EOC full access manage eoc_ics_charts"
    ON public.eoc_ics_charts FOR ALL TO authenticated
    USING (public.can_write_eoc_management())
    WITH CHECK (public.can_write_eoc_management());

-- eoc_rdana_forms RLS
ALTER TABLE public.eoc_rdana_forms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read eoc_rdana_forms" ON public.eoc_rdana_forms;
CREATE POLICY "Allow authenticated read eoc_rdana_forms"
    ON public.eoc_rdana_forms FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow EOC full access manage eoc_rdana_forms" ON public.eoc_rdana_forms;
CREATE POLICY "Allow EOC full access manage eoc_rdana_forms"
    ON public.eoc_rdana_forms FOR ALL TO authenticated
    USING (public.can_write_eoc_management())
    WITH CHECK (public.can_write_eoc_management());

-- eoc_rdana_archives RLS (SELECT + INSERT only; UPDATE/DELETE disallowed for immutability)
ALTER TABLE public.eoc_rdana_archives ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read eoc_rdana_archives" ON public.eoc_rdana_archives;
CREATE POLICY "Allow authenticated read eoc_rdana_archives"
    ON public.eoc_rdana_archives FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow EOC full access insert eoc_rdana_archives" ON public.eoc_rdana_archives;
CREATE POLICY "Allow EOC full access insert eoc_rdana_archives"
    ON public.eoc_rdana_archives FOR INSERT TO authenticated
    WITH CHECK (public.can_write_eoc_management());

-- -----------------------------------------------------------------------------
-- 7. REALTIME BROADCASTING
-- -----------------------------------------------------------------------------
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.eoc_disasters;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.eoc_ics_charts;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.eoc_rdana_forms;
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.eoc_rdana_archives;
EXCEPTION WHEN duplicate_object THEN null;
END $$;
