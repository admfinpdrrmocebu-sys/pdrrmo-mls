-- =============================================================================
-- MIGRATION: Add Work Position & Mobile Numbers to public.profiles
-- =============================================================================
-- Safe and idempotent to run in Supabase SQL Editor.
-- Keeps existing public.profiles.position_title intact for Admin-assigned
-- System Role / RBAC matching, while adding editable personnel profile fields:
--   - work_position           (Required in /profile UI)
--   - mobile_number           (Required in /profile UI)
--   - secondary_mobile_number (Optional in /profile UI)
-- =============================================================================

-- 1. Add new columns to public.profiles
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS work_position TEXT,
    ADD COLUMN IF NOT EXISTS mobile_number TEXT,
    ADD COLUMN IF NOT EXISTS secondary_mobile_number TEXT;

-- 2. Add descriptive column comments for clarity in Supabase Table Editor
COMMENT ON COLUMN public.profiles.position_title IS 'Admin-assigned System Role display name used by RBAC';
COMMENT ON COLUMN public.profiles.work_position IS 'Official work/job position of the personnel (Required on Profile)';
COMMENT ON COLUMN public.profiles.mobile_number IS 'Primary contact mobile number (Required on Profile)';
COMMENT ON COLUMN public.profiles.secondary_mobile_number IS 'Secondary/backup contact mobile number (Optional)';

-- 3. Optional partial index on mobile_number for quick lookup/search
CREATE INDEX IF NOT EXISTS idx_profiles_mobile_number
    ON public.profiles (mobile_number)
    WHERE mobile_number IS NOT NULL;

-- 4. Update handle_new_user() trigger so metadata values (if passed on signup) are saved
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    invitation_record RECORD;
BEGIN
    SELECT * INTO invitation_record
    FROM public.invitations
    WHERE email = NEW.email AND status = 'pending'
    LIMIT 1;

    IF FOUND THEN
        INSERT INTO public.profiles (
            id,
            full_name,
            email,
            position_title,
            role,
            default_shift,
            work_position,
            mobile_number,
            secondary_mobile_number,
            is_active
        ) VALUES (
            NEW.id,
            COALESCE(NEW.raw_user_meta_data->>'full_name', 'Monitoring Personnel'),
            NEW.email,
            invitation_record.position_title,
            invitation_record.role,
            invitation_record.default_shift,
            NULLIF(TRIM(NEW.raw_user_meta_data->>'work_position'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'mobile_number'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'secondary_mobile_number'), ''),
            true
        );

        UPDATE public.invitations
        SET status = 'accepted', accepted_at = now()
        WHERE id = invitation_record.id;
    ELSE
        INSERT INTO public.profiles (
            id,
            full_name,
            email,
            position_title,
            role,
            work_position,
            mobile_number,
            secondary_mobile_number,
            is_active
        ) VALUES (
            NEW.id,
            COALESCE(NEW.raw_user_meta_data->>'full_name', 'Monitoring Officer'),
            NEW.email,
            COALESCE(NEW.raw_user_meta_data->>'position', 'Monitoring Officer'),
            'monitoring',
            NULLIF(TRIM(NEW.raw_user_meta_data->>'work_position'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'mobile_number'), ''),
            NULLIF(TRIM(NEW.raw_user_meta_data->>'secondary_mobile_number'), ''),
            true
        );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
