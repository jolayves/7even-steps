-- 7even Steps Credit Repair · production database
-- Run once in Supabase → SQL Editor → New query → paste → Run.
--
-- Security model: Row Level Security is ON for every table and there are NO public policies,
-- so the browser (anon key) can read or write nothing directly. Every read and write goes
-- through the app's server routes, which check the signed session first and then use the
-- service-role key. Files live in a PRIVATE bucket and are only reachable through short-lived
-- signed links that the server issues (and logs).

create table if not exists public.team_members (
  email       text primary key,
  name        text not null default '',
  role        text not null default 'staff' check (role in ('owner', 'staff')),
  created_at  timestamptz not null default now()
);

create table if not exists public.clients (
  id          text primary key,
  email       text not null,
  data        jsonb not null,
  updated_at  timestamptz not null default now()
);
create index if not exists clients_email_idx on public.clients (lower(email));

-- Everything in the CRM that isn't a client: leads, tasks, automations, mail tracking, etc.
create table if not exists public.workspace (
  id          int primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists public.documents (
  id           uuid primary key default gen_random_uuid(),
  client_id    text not null references public.clients (id) on delete cascade,
  doc_key      text not null,
  file_name    text not null,
  path         text not null unique,
  mime         text not null,
  size         bigint not null,
  uploaded_by  text not null,
  created_at   timestamptz not null default now()
);
create index if not exists documents_client_idx on public.documents (client_id);

create table if not exists public.payments (
  id                 uuid primary key default gen_random_uuid(),
  client_id          text not null references public.clients (id) on delete cascade,
  stripe_invoice_id  text unique,
  amount_cents       int not null,
  period             text not null,
  status             text not null,
  hosted_url         text,
  created_at         timestamptz not null default now(),
  paid_at            timestamptz
);
create index if not exists payments_client_idx on public.payments (client_id);

create table if not exists public.billing_customers (
  client_id           text primary key references public.clients (id) on delete cascade,
  stripe_customer_id  text not null unique,
  autopay             boolean not null default false,
  updated_at          timestamptz not null default now()
);

-- Append-only record of who did what (file views, sign-ins, billing, exports).
create table if not exists public.audit_log (
  id      bigserial primary key,
  at      timestamptz not null default now(),
  actor   text not null,
  action  text not null,
  target  text,
  detail  jsonb not null default '{}'::jsonb,
  ip      text
);
create index if not exists audit_log_at_idx on public.audit_log (at desc);

alter table public.team_members      enable row level security;
alter table public.clients           enable row level security;
alter table public.workspace         enable row level security;
alter table public.documents         enable row level security;
alter table public.payments          enable row level security;
alter table public.billing_customers enable row level security;
alter table public.audit_log         enable row level security;

-- Private, encrypted-at-rest bucket for client ID, proof of address, etc. 10 MB cap, safe types only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('client-docs', 'client-docs', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- The first owner. Change the email if Toni signs in with a different address.
insert into public.team_members (email, name, role)
values ('info@ttlbseven.com', 'Toni Bates', 'owner')
on conflict (email) do nothing;
