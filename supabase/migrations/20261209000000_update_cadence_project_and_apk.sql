-- =============================================================
-- Migration: Rename Finance App to Cadence & Attach Android APK Download URL
-- Description: Idempotently updates the personal Finance App portfolio row to
--              its brand name "Cadence — Couples Financial Planning & Local-First AI Copilot"
--              and points live_url at the NestJS streaming APK download endpoint.
-- =============================================================

update public.projects
set
  title = 'Cadence — Couples Financial Planning & Local-First AI Copilot',
  live_url = 'https://ed-cv-project-microservice.onrender.com/api/v1/downloads/cadence.apk',
  updated_at = timezone('utc'::text, now())
where
  title in (
    'Finance App — Couples Financial Planning & Local-First AI Copilot',
    'Cadence — Couples Financial Planning & Local-First AI Copilot'
  )
  or github_url = 'https://github.com/Eduardo-byte/finance-app';
