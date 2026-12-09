-- =============================================================
-- Migration: Point Cadence Android APK to Permanent GitHub Releases URL
-- Description: Updates Cadence live_url in public.projects to use GitHub
--              Releases permanent latest download CDN instead of git-tracked
--              public/cadence.apk (exceeds GitHub's 100 MB repo file limit).
-- =============================================================

update public.projects
set
  live_url = 'https://github.com/Eduardo-byte/ed-cv-project-microservice/releases/latest/download/cadence.apk',
  updated_at = timezone('utc'::text, now())
where
  title = 'Cadence — Couples Financial Planning & Local-First AI Copilot'
  or github_url = 'https://github.com/Eduardo-byte/finance-app';
