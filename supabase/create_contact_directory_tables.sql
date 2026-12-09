-- =============================================================================
-- PDRRMO IDOCS — CONTACT DIRECTORY MIGRATION
-- =============================================================================
-- Execute this script in the Supabase SQL Editor to create:
--   1. Table: public.lgu_contacts (DRRM & Provincial LGU Contacts)
--   2. Table: public.affiliated_contacts (Connected Agencies / Companies / Divisions)
--   3. Updated-at triggers (reusing public.handle_updated_at)
--   4. RBAC-enforced RLS helper public.can_write_contact_directory() & policies
--   5. Supabase Realtime broadcasting
--   6. RBAC permission backfill ('Contact Directory') on public.access_roles
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLE: public.lgu_contacts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lgu_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipality_city TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    secondary_contact_number TEXT,
    email TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_by_name TEXT,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_by_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lgu_contacts_municipality
    ON public.lgu_contacts (municipality_city);
CREATE INDEX IF NOT EXISTS idx_lgu_contacts_contact_person
    ON public.lgu_contacts (contact_person);
CREATE INDEX IF NOT EXISTS idx_lgu_contacts_created_at
    ON public.lgu_contacts (created_at DESC);

DROP TRIGGER IF EXISTS trigger_lgu_contacts_updated_at ON public.lgu_contacts;
CREATE TRIGGER trigger_lgu_contacts_updated_at
    BEFORE UPDATE ON public.lgu_contacts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 2. TABLE: public.affiliated_contacts
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.affiliated_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_division TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    secondary_contact_number TEXT,
    email TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_by_name TEXT,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    updated_by_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_affiliated_contacts_company
    ON public.affiliated_contacts (company_division);
CREATE INDEX IF NOT EXISTS idx_affiliated_contacts_contact_person
    ON public.affiliated_contacts (contact_person);
CREATE INDEX IF NOT EXISTS idx_affiliated_contacts_created_at
    ON public.affiliated_contacts (created_at DESC);

DROP TRIGGER IF EXISTS trigger_affiliated_contacts_updated_at ON public.affiliated_contacts;
CREATE TRIGGER trigger_affiliated_contacts_updated_at
    BEFORE UPDATE ON public.affiliated_contacts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) — Full Access RBAC Required for Write/Edit/Delete
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_write_contact_directory()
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
              WHERE lower(elem->>'screen') = 'contact directory'
                AND elem->>'level' = 'Full Access'
            )
          )
    );
$$;

ALTER TABLE public.lgu_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliated_contacts ENABLE ROW LEVEL SECURITY;

-- LGU Contacts policies
DROP POLICY IF EXISTS "Allow authenticated read lgu_contacts" ON public.lgu_contacts;
CREATE POLICY "Allow authenticated read lgu_contacts"
    ON public.lgu_contacts FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow full access manage lgu_contacts" ON public.lgu_contacts;
CREATE POLICY "Allow full access manage lgu_contacts"
    ON public.lgu_contacts FOR ALL TO authenticated
    USING (public.can_write_contact_directory())
    WITH CHECK (public.can_write_contact_directory());

-- Affiliated Contacts policies
DROP POLICY IF EXISTS "Allow authenticated read affiliated_contacts" ON public.affiliated_contacts;
CREATE POLICY "Allow authenticated read affiliated_contacts"
    ON public.affiliated_contacts FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Allow full access manage affiliated_contacts" ON public.affiliated_contacts;
CREATE POLICY "Allow full access manage affiliated_contacts"
    ON public.affiliated_contacts FOR ALL TO authenticated
    USING (public.can_write_contact_directory())
    WITH CHECK (public.can_write_contact_directory());

-- -----------------------------------------------------------------------------
-- 4. REALTIME BROADCASTING
-- -----------------------------------------------------------------------------
DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.lgu_contacts;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.affiliated_contacts;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- -----------------------------------------------------------------------------
-- 5. RBAC SCREEN PERMISSION BACKFILL ON public.access_roles
-- -----------------------------------------------------------------------------
UPDATE public.access_roles
SET permissions = permissions || jsonb_build_array(
    jsonb_build_object(
        'screen', 'Contact Directory',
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
      WHERE lower(elem->>'screen') = 'contact directory'
  );
