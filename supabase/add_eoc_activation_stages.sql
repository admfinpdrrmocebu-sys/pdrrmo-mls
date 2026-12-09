-- =============================================================================
-- PDRRMO IDOCS — ADD 3-STAGE LIFECYCLE TO public.eoc_activations
-- =============================================================================
-- Stages:
--   'active'        -> Stage 1: Live EOC Activation (is_active = true, Navbar LIVE)
--   'post_disaster' -> Stage 2: Operation Ended, Post-Disaster/RDANA data open
--                               (is_active = true, Navbar POST)
--   'deactivated'   -> Stage 3: Fully Deactivated / Closed (is_active = false, Navbar hidden)
-- =============================================================================

-- 1. Add stage & Post-Disaster audit columns
ALTER TABLE public.eoc_activations
    ADD COLUMN IF NOT EXISTS stage TEXT NOT NULL DEFAULT 'active',
    ADD COLUMN IF NOT EXISTS ended_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS ended_by_name TEXT,
    ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS post_disaster_announcement_id UUID REFERENCES public.announcements(id) ON DELETE SET NULL;

-- 2. Backfill existing records accurately
UPDATE public.eoc_activations
SET stage = CASE
    WHEN is_active = false THEN 'deactivated'
    ELSE 'active'
END
WHERE stage IS NULL
   OR (is_active = false AND stage <> 'deactivated');

-- 3. Enforce valid stage values via CHECK constraint (idempotent)
DO $$ BEGIN
    ALTER TABLE public.eoc_activations
        ADD CONSTRAINT chk_eoc_activations_stage
        CHECK (stage IN ('active', 'post_disaster', 'deactivated'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 4. Add index on stage for quick filtering
CREATE INDEX IF NOT EXISTS idx_eoc_activations_stage
    ON public.eoc_activations (stage);

COMMENT ON COLUMN public.eoc_activations.stage IS 'EOC lifecycle stage: active | post_disaster | deactivated';
COMMENT ON COLUMN public.eoc_activations.ended_at IS 'Timestamp when acute response ended and entered Post-Disaster / RDANA phase';
