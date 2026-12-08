-- =============================================================
-- Migration: Seed 5 New NDA-Safe Portfolio Projects + CV v2 Update
-- Description: Idempotently inserts 5 newly audited flagship projects
--              (1 personal + 4 NDA-safe enterprise case studies) and
--              updates existing "CV Website & Portfolio" row to v2
--              completed status. Preserves all other existing rows.
--              Live public.projects stores technologies, features, and
--              metrics as jsonb.
-- =============================================================

-- 1. Finance App — Couples Financial Planning & Local-First AI Copilot
insert into public.projects (
  title,
  description,
  project_type,
  status,
  technologies,
  features,
  metrics,
  start_date,
  end_date,
  github_url,
  live_url,
  image_url,
  priority,
  is_featured
)
select
  'Finance App — Couples Financial Planning & Local-First AI Copilot',
  'Full-stack personal and couples forward-looking financial planning platform built with React Native (Expo 55), NestJS 11, and Supabase PostgreSQL 17. Uses integer minor-unit accounting (pence) and deterministic backend engines to compute payday-cycle Safe-to-Spend, 24-month cash flow forecasts, debt payoff & 0% balance transfer simulations, local UK bank statement imports, and a multi-tier Local-First AI Financial Copilot with 100% human-in-the-loop draft confirmations.',
  'personal',
  'completed',
  to_jsonb(array[
    'React Native',
    'Expo 55',
    'TypeScript',
    'NestJS 11',
    'Supabase',
    'PostgreSQL 17',
    'Zustand',
    'Pino',
    'Ollama',
    'Gemma 4',
    'LiteRT-LM / AI Edge',
    'Gemini API',
    'OpenAI API',
    'Jest'
  ]::text[]),
  to_jsonb(array[
    'Deterministic integer-pence (minor unit) accounting with strict PostgreSQL RLS and private-scope isolation',
    'Personal vs Household view isolation with Agreed Financial Responsibility vs Reimbursable Split couple ledger and atomic settlements',
    'Payday-cycle Safe-to-Spend v2 engine with UK weekend/bank-holiday adjustment and expandable formula breakdown',
    'Financial Calendar with daily projected running balance, low-buffer warnings, and 1-to-1 planned-event reconciliation',
    'Debt & Credit Management with 0% promotional APR countdowns, loan-completion disposable recovery, and 0% Balance Transfer Simulator',
    'Savings & Emergency Fund resilience tracking (months of coverage) and non-destructive Holiday Temporary Budget Overrides',
    '24-month deterministic Cash Flow Forecast (optimistic / expected / conservative) and 13-type isolated What-If Scenario Simulator',
    'Privacy-first local UK Bank Statement Importer (HSBC, Chase, Revolut CSV/PDF) with duplicate fingerprinting and balance reconciliation',
    '3-tier Local-First AI Copilot (Phone On-Device Gemma 4 E2B/E4B & AICore -> Mac Multi-Host Ollama -> Active Cloud LLMs) with editable Draft Cards, multimodal receipt scanning, biometric sign-in, and BYOK governance'
  ]::text[]),
  '{"architecture":"Expo 55 + NestJS 11","tables":"25+ RLS","forecast_horizon":"24 Months","ai_tiers":"Phone + Mac + Cloud","tests":"127+ Passing"}'::jsonb,
  date '2026-05-31',
  date '2026-12-08',
  'https://github.com/Eduardo-byte/finance-app',
  null,
  null,
  95,
  true
where not exists (
  select 1 from public.projects
  where title = 'Finance App — Couples Financial Planning & Local-First AI Copilot'
);

-- 2. Multi-Tenant Fleet Routing & Maps Microservice (NDA-safe enterprise title)
insert into public.projects (
  title,
  description,
  project_type,
  status,
  technologies,
  features,
  metrics,
  start_date,
  end_date,
  github_url,
  live_url,
  image_url,
  priority,
  is_featured
)
select
  'Multi-Tenant Fleet Routing & Maps Microservice',
  'Centralized, multi-tenant NestJS 11 spatial computing, Vehicle Routing Problem (VRP) optimization, and API cost-tracking microservice serving commercial fleet and logistics backends. Unifies Google Cloud Route Optimization API (optimizeTours), Google Routes API v2 sequential chunking, persistent Supabase geocoding caching, RS256 asymmetric machine-to-machine authentication, and live GBP tiered cost attribution per client tenant.',
  'company',
  'completed',
  to_jsonb(array[
    'NestJS 11',
    'TypeScript',
    'Google Routes API v2',
    'Google Route Optimization API (VRP)',
    'Google Geocoding API',
    'Supabase',
    'PostgreSQL',
    'RS256 RSA JWT',
    'Pino',
    'Swagger/OpenAPI',
    'PapaParse',
    'Jest'
  ]::text[]),
  to_jsonb(array[
    'Enterprise Vehicle Routing Problem (VRP) solver via Google Cloud optimizeTours supporting 100+ stops per vehicle and 1,000+ daily stops with depot, vehicle capacity, and shift constraints',
    'Google Routes API v2 (computeRoutes) sequential multi-chunk waypoint batching (24-stop parallel chunks) with continuous road polyline stitching',
    'Persistent Supabase geocoding cache with concurrency throttling and in-memory fallback to eliminate duplicate Google API charges',
    'Multi-tenant RS256 Asymmetric RSA JWT machine-to-machine guard with dynamic multi-key public key loading',
    'Dynamic GBP tiered volume pricing engine and non-blocking Supabase audit ledger attributing every call to its requesting tenant',
    'Direct JSON and multi-part CSV trade-dataset ingestion endpoints with interactive Swagger/OpenAPI documentation and Pino request tracing'
  ]::text[]),
  '{"daily_capacity":"1,000+ Stops","route_latency":"~300ms","auth":"4096-bit RS256","billing":"Live GBP Ledger","multi_tenant":"Yes"}'::jsonb,
  date '2026-05-12',
  date '2026-11-26',
  null,
  null,
  null,
  92,
  true
where not exists (
  select 1 from public.projects
  where title = 'Multi-Tenant Fleet Routing & Maps Microservice'
);

-- 3. UK Recycling Operations & AI Transport Dispatch Platform (NDA-safe enterprise case study)
insert into public.projects (
  title,
  description,
  project_type,
  status,
  technologies,
  features,
  metrics,
  start_date,
  end_date,
  github_url,
  live_url,
  image_url,
  priority,
  is_featured
)
select
  'UK Recycling Operations & AI Transport Dispatch Platform',
  'Enterprise full-stack waste management, fleet dispatch, and site compliance platform built for a major UK recycling operator serving 20+ Household Recycling Centres and Transfer Stations across multiple UK regions. Combines a React 19 + TypeScript operational command centre, tablet Site Manager Portal, NestJS 11 backend, 4-agent Gemini AI & VRPTW route planner, automated PostgreSQL threshold dispatch triggers, and digital Site Diary & weekly inspection reporting.',
  'company',
  'completed',
  to_jsonb(array[
    'React 19',
    'TypeScript',
    'Vite',
    'Tailwind CSS',
    'shadcn/ui',
    'Leaflet',
    'NestJS 11',
    'Supabase',
    'PostgreSQL',
    'Google Gemini AI',
    'RS256 JWT',
    'ExcelJS',
    'jsPDF',
    'Nodemailer',
    'Pino',
    'Vitest',
    'Jest'
  ]::text[]),
  to_jsonb(array[
    '4-Agent Gemini AI & VRPTW dispatch pipeline (Allocation -> Spatial -> Temporal -> Finalizer) integrated via RS256 with a centralized fleet routing microservice',
    'HGV vehicle-to-container physics enforcement (Hook Loaders, Wagon & Drag two-bin trailers, Bulkers) and legal ADR hazardous-waste driver gating',
    'Disposal facility tipping-hour validation, daily visit caps, and UK BST/GMT timezone-safe nightly job archiving & historical grid snapshots',
    'Tablet-optimized Site Manager Portal triggering automatic PostgreSQL collection jobs when containers cross occupancy thresholds',
    'Multi-region operational job matrices with third-party collection tracking, printable load sheets, and interactive Leaflet site & container mapping',
    'Digital Site Diary, Site Calendar & daily/weekly site inspection forms with 1-click CSV, combined 7-day PDF, and automated email exports',
    'Multi-tenant 9-role RBAC & regional/site data siloing backed by 24 PostgreSQL tables, 31 migrations, and strict Row-Level Security'
  ]::text[]),
  '{"sites":"20+ UK HRCs","architecture":"Multi-Region SaaS","tables":"24 + 31 Migrations","tests":"348+ Automated","roles":"9 RBAC Roles"}'::jsonb,
  date '2026-04-28',
  date '2026-12-08',
  null,
  null,
  null,
  90,
  true
where not exists (
  select 1 from public.projects
  where title = 'UK Recycling Operations & AI Transport Dispatch Platform'
);

-- 4. Voice AI Legal Intake & CRM Platform (UK Law Firm) (NDA-safe enterprise case study)
insert into public.projects (
  title,
  description,
  project_type,
  status,
  technologies,
  features,
  metrics,
  start_date,
  end_date,
  github_url,
  live_url,
  image_url,
  priority,
  is_featured
)
select
  'Voice AI Legal Intake & CRM Platform (UK Law Firm)',
  'Production AI legal intake, real-time bidirectional Voice AI consultation, and CRM admin platform engineered for a UK SRA-regulated commercial law firm. Built with React 19, TypeScript, Tailwind CSS 4, NestJS 11, native WebSockets, Google Gemini Live API, and Supabase — featuring 16kHz/24kHz PCM audio streaming, automated WAV call recording, side-by-side multilingual transcript translation, prompt-injection guardrails, exact-second voice usage metering, and Microsoft Dynamics 365 CRM readiness.',
  'company',
  'completed',
  to_jsonb(array[
    'React 19',
    'TypeScript',
    'Vite',
    'Tailwind CSS 4',
    'shadcn/ui',
    'NestJS 11',
    'WebSockets (ws)',
    'Google Gemini Live API',
    'Web Audio API (PCM/WAV)',
    'Supabase',
    'PostgreSQL',
    'Nodemailer',
    'Pino',
    'Vitest',
    'Jest'
  ]::text[]),
  to_jsonb(array[
    'Real-time bidirectional Voice AI legal intake assistant streaming 16kHz/24kHz PCM audio over native NestJS WsAdapter with mobile Screen Wake Lock resilience',
    'Automated server-side PCM-to-WAV call recording uploaded to Supabase Storage with structured Gemini LLM case metadata extraction (practice area, urgency, summary, callback slot)',
    'Side-by-side multilingual transcript translation in conversation audit logs with automated historical backfill tooling',
    'Input/output prompt-injection & brand-compliance guardrails (leet-speak normalization and base64 obfuscation scanning)',
    'Exact-second voice call metering (bytes / 48000) persisted to an immutable billing ledger preserving usage audits even after hard lead deletion',
    'Customizable Lead Form Collector with automated instant Nodemailer lead & consultation-summary email alerts and Microsoft Dynamics 365 CRM / Copilot compatibility',
    'Admin CRM Suite with server-side pagination, bulk purge, Knowledge Base management, Playground Voice/Text testing, Quick-Fix training loop, and SRA Transparency + Cyber Essentials Plus compliance'
  ]::text[]),
  '{"audio_pipeline":"16/24kHz PCM -> WAV","metering":"Exact-Second Ledger","compliance":"SRA + Cyber Essentials+","translation":"Multilingual","crm":"Dynamics 365 Ready"}'::jsonb,
  date '2026-08-10',
  date '2026-11-03',
  null,
  null,
  null,
  88,
  true
where not exists (
  select 1 from public.projects
  where title = 'Voice AI Legal Intake & CRM Platform (UK Law Firm)'
);

-- 5. Commercial Waste Fleet Optimization & B2B Prospect Radar (NDA-safe enterprise case study)
insert into public.projects (
  title,
  description,
  project_type,
  status,
  technologies,
  features,
  metrics,
  start_date,
  end_date,
  github_url,
  live_url,
  image_url,
  priority,
  is_featured
)
select
  'Commercial Waste Fleet Optimization & B2B Prospect Radar',
  'Full-stack commercial waste operations, Google Maps route optimization, and B2B Prospect Radar platform engineered for a large UK commercial waste operator managing 5,000+ customer sites, 30+ active trade rounds, and a 50+ HGV fleet across multiple regional hubs. Built with React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Google Maps JS API, NestJS 11, and Supabase — featuring sub-20ms CRM webhook ingestion, multi-depot route solving, unassigned-job clustering, and route-corridor lead discovery.',
  'company',
  'completed',
  to_jsonb(array[
    'React 19',
    'TypeScript',
    'Vite',
    'Tailwind CSS 4',
    'shadcn/ui',
    'Google Maps JS API',
    'TanStack Table',
    'NestJS 11',
    'Supabase',
    'PostgreSQL',
    'RS256 JWT',
    'Pino',
    'Vitest',
    'Jest'
  ]::text[]),
  to_jsonb(array[
    'High-throughput CRM Webhook ingestion (HTTP 202 in <20ms) normalizing daily commercial job batches across 5,000+ customer sites and 30+ active trade rounds',
    '1-click multi-stop Google Routes API v2 route optimization via RS256-authenticated calls to a centralized routing microservice with HGV/Eco profiles and toll/ferry avoidance',
    'Dynamic multi-depot resolution across 5 regional UK hubs with interactive Google Map polylines, numbered SVG pins, and printable driver run sheets',
    'Unassigned job clustering, pin stacking, urgent infill dispatch, and reversible undo workflows',
    'Commercial Prospects Radar discovering nearby B2B leads along active collection corridors with Day/Round filtering, permanent ignore exclusion, and lead pipeline tracking',
    'Full Customer Sites, Bins & Containers (1100L Eurobins, 660L, FEL, prepaid sacks), Fleet (50+ HGV trucks & regional depots), Webhooks, and Site Manager operations modules'
  ]::text[]),
  '{"customer_sites":"5,000+","active_rounds":"30+ Rounds","fleet":"50+ HGV Trucks","webhook_latency":"< 20ms (202)","regions":"5 UK Hubs"}'::jsonb,
  date '2026-08-19',
  date '2026-11-02',
  null,
  null,
  null,
  86,
  true
where not exists (
  select 1 from public.projects
  where title = 'Commercial Waste Fleet Optimization & B2B Prospect Radar'
);

-- 6. Update existing "CV Website & Portfolio" entry to v2 (completed)
update public.projects
set
  description = 'Full-stack personal CV, portfolio showcase, and admin management platform rebuilt on React 19, TypeScript, Tailwind CSS 4, Obsidian Studio shadcn/ui, NestJS 11, and Supabase PostgreSQL. Features dynamic jsPDF CV generation, live filtered project showcase with API telemetry, rate-limited Nodemailer contact flow, Pino structured HTTP request/response tracing with secret redaction, Supabase Auth + RBAC admin dashboard with full Projects CRUD, and 128+ automated Jest & Vitest tests.',
  status = 'completed',
  technologies = to_jsonb(array[
    'React 19',
    'TypeScript',
    'Vite',
    'Tailwind CSS 4',
    'shadcn/ui',
    'NestJS 11',
    'Supabase',
    'PostgreSQL 17',
    'Pino',
    'Nodemailer',
    'jsPDF',
    'Vitest',
    'Jest'
  ]::text[]),
  features = to_jsonb(array[
    'Obsidian Studio dark UI/UX across public CV showcase, live Projects catalog, split-screen Auth flows, and Admin Command Center',
    'Live NestJS 11 microservice with vertical domain slices, strict DTO validation, Helmet security headers, and rate-limited contact form',
    'Hardened PostgreSQL Row-Level Security (RLS), non-recursive is_admin() policy helper, GIN tech-stack indexing, and kernel URL scheme checks',
    'High-fidelity Pino structured logger and HTTP request/response lifecycle tracer with automatic header & payload secret redaction',
    'Protected Admin Projects Manager (/dashboard/projects) with native modal CRUD, one-click featured toggles, and live stats overview',
    'Client-side jsPDF CV generator plus automated Jest (unit & e2e) and Vitest + React Testing Library test suites'
  ]::text[]),
  metrics = '{"architecture":"React 19 + NestJS 11","database":"Supabase RLS","tests":"128+ Passing","security":"JWKS + RBAC + CSP"}'::jsonb,
  end_date = date '2026-12-08',
  github_url = 'https://github.com/Eduardo-byte/ed_cv_project',
  live_url = 'https://ed-cv-project.onrender.com',
  priority = 84,
  is_featured = true
where id = '610671d3-4da2-41a9-96bd-93ca1007a200'::uuid;
