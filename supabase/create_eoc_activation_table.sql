-- =============================================================================
-- PDRRMO IDOCS — EMERGENCY OPERATION COMMAND (EOC) ACTIVATION MIGRATION
-- =============================================================================
-- Execute this script in the Supabase SQL Editor to create:
--   1. Table: public.eoc_activations (Live active EOC state & activation history)
--   2. Partial unique index enforcing at most ONE active EOC at any time
--   3. Updated-at trigger (reusing public.handle_updated_at)
--   4. RBAC-enforced RLS helper public.can_manage_eoc_activation() & policies
--   5. Supabase Realtime broadcasting on public.eoc_activations
--   6. RBAC permission backfill ('EOC Management') on public.access_roles
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLE: public.eoc_activations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.eoc_activations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    is_active BOOLEAN NOT NULL DEFAULT true,
    stage TEXT NOT NULL DEFAULT 'active' CHECK (stage IN ('active', 'post_disaster', 'deactivated')),
    disaster_type TEXT NOT NULL,
    details_message TEXT NOT NULL,
    activated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    activated_by_name TEXT NOT NULL,
    activated_date DATE NOT NULL DEFAULT CURRENT_DATE,
    activated_time TEXT NOT NULL,
    activated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ended_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ended_by_name TEXT,
    ended_at TIMESTAMPTZ,
    deactivated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    deactivated_by_name TEXT,
    deactivated_at TIMESTAMPTZ,
    activation_announcement_id UUID REFERENCES public.announcements(id) ON DELETE SET NULL,
    post_disaster_announcement_id UUID REFERENCES public.announcements(id) ON DELETE SET NULL,
    deactivation_announcement_id UUID REFERENCES public.announcements(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce at most ONE active EOC record at any point in time
CREATE UNIQUE INDEX IF NOT EXISTS idx_eoc_activations_single_active
    ON public.eoc_activations (is_active)
    WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_eoc_activations_activated_at
    ON public.eoc_activations (activated_at DESC);
CREATE INDEX IF NOT EXISTS idx_eoc_activations_stage
    ON public.eoc_activations (stage);

DROP TRIGGER IF EXISTS trigger_eoc_activations_updated_at ON public.eoc_activations;
CREATE TRIGGER trigger_eoc_activations_updated_at
    BEFORE UPDATE ON public.eoc_activations
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (RLS) — Settings Full Access Required to Activate/Toggle
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_manage_eoc_activation()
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
              WHERE lower(elem->>'screen') = 'settings'
                AND elem->>'level' = 'Full Access'
            )
          )
    );
$$;

ALTER TABLE public.eoc_activations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read eoc_activations" ON public.eoc_activations;
CREATE POLICY "Allow authenticated read eoc_activations"
    ON public.eoc_activations FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow settings full access manage eoc_activations" ON public.eoc_activations;
CREATE POLICY "Allow settings full access manage eoc_activations"
    ON public.eoc_activations FOR ALL TO authenticated
    USING (public.can_manage_eoc_activation())
    WITH CHECK (public.can_manage_eoc_activation());

-- -----------------------------------------------------------------------------
-- 3. REALTIME BROADCASTING
-- -----------------------------------------------------------------------------
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.eoc_activations;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- -----------------------------------------------------------------------------
-- 4. RBAC SCREEN PERMISSION BACKFILL ('EOC Management') ON public.access_roles
-- -----------------------------------------------------------------------------
UPDATE public.access_roles
SET permissions = permissions || jsonb_build_array(
    jsonb_build_object(
        'screen', 'EOC Management',
        'level', CASE
            WHEN lower(code) = 'admin' OR lower(name) = 'admin' THEN 'Full Access'
            ELSE 'View Only'
        END
    )
)
WHERE jsonb_typeof(permissions) = 'array'
  AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(permissions) AS elem
      WHERE lower(elem->>'screen') = 'eoc management'
  );
