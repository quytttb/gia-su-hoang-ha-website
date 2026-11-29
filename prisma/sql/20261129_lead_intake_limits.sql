BEGIN;

ALTER TABLE public.registrations ADD COLUMN IF NOT EXISTS "ipHash" TEXT;
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS "ipHash" TEXT;

CREATE INDEX IF NOT EXISTS "registrations_createdAt_idx" ON public.registrations ("createdAt");
CREATE INDEX IF NOT EXISTS "contacts_createdAt_idx" ON public.contacts ("createdAt");

COMMIT;
