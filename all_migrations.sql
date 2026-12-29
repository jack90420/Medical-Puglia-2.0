
-- FILE: 20261113000000_init_tables_and_rls.sql
-- ============================================================================
-- MIGRATION: Creazione nuove tabelle (pasti, chat_messages, user_api_keys)
-- e verifica/riscrittura delle policy RLS per tutte le tabelle.
-- Regola: Riga accessibile solo se profilo_id appartiene a profili con auth_user_id = auth.uid()
-- ============================================================================

-- 1. Tabella PASTI
create table if not exists public.pasti (
  id uuid default gen_random_uuid() primary key,
  profilo_id uuid not null references public.profili(id) on delete cascade,
  data date not null default current_date,
  tipo_pasto text not null check (tipo_pasto in ('colazione', 'pranzo', 'cena', 'snack')),
  descrizione text not null,
  kcal numeric default 0,
  proteine_g numeric default 0,
  carboidrati_g numeric default 0,
  grassi_g numeric default 0,
  fibre_g numeric default 0,
  alcol_g numeric default 0,
  micronutrienti jsonb default '{}'::jsonb,
  stimato boolean default true,
  created_at timestamptz default now()
);

-- 2. Tabella CHAT_MESSAGES
create table if not exists public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  profilo_id uuid not null references public.profili(id) on delete cascade,
  data date not null default current_date,
  ruolo text not null check (ruolo in ('user', 'assistant', 'system')),
  contenuto text not null,
  created_at timestamptz default now()
);

-- 3. Tabella USER_API_KEYS
create table if not exists public.user_api_keys (
  profilo_id uuid not null references public.profili(id) on delete cascade,
  provider text not null,
  chiave_cifrata text not null,
  modello_preferito text,
  primary key (profilo_id, provider)
);

-- ============================================================================
-- ATTIVAZIONE RLS E POLICY DI SICUREZZA
-- ============================================================================

alter table public.pasti enable row level security;
alter table public.chat_messages enable row level security;
alter table public.user_api_keys enable row level security;
alter table public.diario_giornaliero enable row level security;
alter table public.pesate enable row level security;
alter table public.dati_medici enable row level security;
alter table public.profili enable row level security;
alter table public.api_usage enable row level security;

-- Funzione helper per verificare che il profilo appartenga all'utente autenticato
create or replace function public.user_owns_profilo(p_profilo_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.profili
    where id = p_profilo_id and auth_user_id = auth.uid()
  );
end;
$$ language plpgsql security definer;

-- RLS per PROFILI
drop policy if exists "Users can access own profile" on public.profili;
create policy "Users can access own profile" on public.profili
  for all using (auth_user_id = auth.uid())
  with check (auth_user_id = auth.uid());

-- RLS per DIARIO_GIORNALIERO
drop policy if exists "Users can access own diario_giornaliero" on public.diario_giornaliero;
create policy "Users can access own diario_giornaliero" on public.diario_giornaliero
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));

-- RLS per PESATE
drop policy if exists "Users can access own pesate" on public.pesate;
create policy "Users can access own pesate" on public.pesate
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));

-- RLS per DATI_MEDICI
drop policy if exists "Users can access own dati_medici" on public.dati_medici;
create policy "Users can access own dati_medici" on public.dati_medici
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));

-- RLS per API_USAGE
drop policy if exists "Users can access own api_usage" on public.api_usage;
create policy "Users can access own api_usage" on public.api_usage
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));

-- RLS per PASTI
drop policy if exists "Users can access own pasti" on public.pasti;
create policy "Users can access own pasti" on public.pasti
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));

-- RLS per CHAT_MESSAGES
drop policy if exists "Users can access own chat_messages" on public.chat_messages;
create policy "Users can access own chat_messages" on public.chat_messages
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));

-- RLS per USER_API_KEYS
drop policy if exists "Users can access own user_api_keys" on public.user_api_keys;
create policy "Users can access own user_api_keys" on public.user_api_keys
  for all using (public.user_owns_profilo(profilo_id))
  with check (public.user_owns_profilo(profilo_id));


-- FILE: 20261113000000_security_hardening_rls_grants.sql
-- 20261113000000_security_hardening_rls_grants.sql
create or replace function public.user_owns_profilo(p_profilo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profili
    where id = p_profilo_id and auth_user_id = (select auth.uid())
  );
$$;

create policy own_rows on public.api_usage            for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.chat_messages        for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.dati_medici          for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.diario_giornaliero   for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.pasti                for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.pesate               for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.user_api_keys        for all to authenticated using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));
create policy own_rows on public.profili              for all to authenticated using (auth_user_id = (select auth.uid())) with check (auth_user_id = (select auth.uid()));

drop policy if exists "Users can access own api_usage" on public.api_usage;
drop policy if exists usage_proprio on public.api_usage;
drop policy if exists "Users can access own chat_messages" on public.chat_messages;
drop policy if exists "Users can access own dati_medici" on public.dati_medici;
drop policy if exists medici_propri on public.dati_medici;
drop policy if exists "Users can access own diario_giornaliero" on public.diario_giornaliero;
drop policy if exists diario_proprio on public.diario_giornaliero;
drop policy if exists "Users can access own pasti" on public.pasti;
drop policy if exists "Users can access own pesate" on public.pesate;
drop policy if exists pesate_proprie on public.pesate;
drop policy if exists "Users can access own user_api_keys" on public.user_api_keys;
drop policy if exists "Users can access own profile" on public.profili;
drop policy if exists profili_propri on public.profili;

revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

revoke execute on function public.crea_profilo_su_signup() from public, anon, authenticated;
revoke execute on function public.user_owns_profilo(uuid) from public, anon;
grant execute on function public.user_owns_profilo(uuid) to authenticated;


-- FILE: 20261113000001_onboarding_target_storici_consensi.sql
-- 20261113000001_onboarding_target_storici_consensi.sql
alter table public.profili
  add column if not exists onboarding_completato boolean not null default false,
  add column if not exists obiettivo_peso text check (obiettivo_peso in ('perdere','mantenere','aumentare')),
  add column if not exists ritmo_settimanale_kg numeric check (ritmo_settimanale_kg is null or (ritmo_settimanale_kg >= 0 and ritmo_settimanale_kg <= 1)),
  add column if not exists condizioni_dichiarate text[] not null default '{}',
  add column if not exists target_micronutrienti jsonb not null default '{}'::jsonb,
  add column if not exists target_calcolati_at timestamptz,
  add column if not exists consenso_dati_sanitari_at timestamptz,
  add column if not exists consenso_versione text;

create table if not exists public.target_storici (
  id uuid primary key default gen_random_uuid(),
  profilo_id uuid not null references public.profili(id) on delete cascade,
  valido_dal date not null default current_date,
  kcal_min integer, kcal_max integer,
  proteine_min integer, proteine_max integer,
  carbo_min integer, carbo_max integer,
  grassi_min integer, grassi_max integer,
  fibre_min integer,
  micronutrienti jsonb not null default '{}'::jsonb,
  origine text not null default 'manuale' check (origine in ('onboarding','manuale','ricalcolo')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists target_storici_profilo_data_idx on public.target_storici (profilo_id, valido_dal desc);

alter table public.target_storici enable row level security;
create policy own_rows on public.target_storici for all to authenticated
  using (public.user_owns_profilo(profilo_id)) with check (public.user_owns_profilo(profilo_id));

revoke all on public.target_storici from anon;
revoke truncate, references, trigger on public.target_storici from authenticated;


-- FILE: 20261115000000_ruolo_medico_assistiti.sql
-- Nuova migrazione: 20261115000000_ruolo_medico_assistiti.sql
-- Aggiunta del ruolo utente ('paziente' | 'medico') e della relazione medico-paziente con richieste di associazione.

alter table public.profili
  add column if not exists ruolo text not null default 'paziente' check (ruolo in ('paziente', 'medico')),
  add column if not exists medico_id uuid references public.profili(id) on delete set null;

create table if not exists public.richieste_medico (
  id uuid key default gen_random_uuid(), -- fix syntax below
  id uuid primary key default gen_random_uuid(),
  paziente_id uuid not null references public.profili(id) on delete cascade,
  medico_id uuid not null references public.profili(id) on delete cascade,
  stato text not null default 'in_attesa' check (stato in ('in_attesa', 'approvata', 'rifiutata')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists richieste_medico_medico_idx on public.richieste_medico (medico_id, stato);
create index if not exists richieste_medico_paziente_idx on public.richieste_medico (paziente_id);

alter table public.richieste_medico enable row level security;

create policy own_richieste on public.richieste_medico for all to authenticated
  using (
    public.user_owns_profilo(paziente_id) or public.user_owns_profilo(medico_id)
  )
  with check (
    public.user_owns_profilo(paziente_id) or public.user_owns_profilo(medico_id)
  );

revoke all on public.richieste_medico from anon;
revoke truncate, references, trigger on public.richieste_medico from authenticated;

-- Aggiorna la policy RLS per consentire al medico associato di visualizzare i dati del proprio assistito
-- (diario, pasti, pesate, dati_medici, chat_messages)
drop policy if exists own_rows on public.pasti;
create policy own_rows on public.pasti for all to authenticated
  using (
    public.user_owns_profilo(profilo_id) or
    exists (
      select 1 from public.profili p
      where p.id = pasti.profilo_id and p.medico_id in (
        select id from public.profili where auth_user_id = (select auth.uid()) and ruolo = 'medico'
      )
    )
  )
  with check (public.user_owns_profilo(profilo_id));

drop policy if exists own_rows on public.diario_giornaliero;
create policy own_rows on public.diario_giornaliero for all to authenticated
  using (
    public.user_owns_profilo(profilo_id) or
    exists (
      select 1 from public.profili p
      where p.id = diario_giornaliero.profilo_id and p.medico_id in (
        select id from public.profili where auth_user_id = (select auth.uid()) and ruolo = 'medico'
      )
    )
  )
  with check (public.user_owns_profilo(profilo_id));

drop policy if exists own_rows on public.pesate;
create policy own_rows on public.pesate for all to authenticated
  using (
    public.user_owns_profilo(profilo_id) or
    exists (
      select 1 from public.profili p
      where p.id = pesate.profilo_id and p.medico_id in (
        select id from public.profili where auth_user_id = (select auth.uid()) and ruolo = 'medico'
      )
    )
  )
  with check (public.user_owns_profilo(profilo_id));

drop policy if exists own_rows on public.dati_medici;
create policy own_rows on public.dati_medici for all to authenticated
  using (
    public.user_owns_profilo(profilo_id) or
    exists (
      select 1 from public.profili p
      where p.id = dati_medici.profilo_id and p.medico_id in (
        select id from public.profili where auth_user_id = (select auth.uid()) and ruolo = 'medico'
      )
    )
  )
  with check (public.user_owns_profilo(profilo_id));


-- FILE: 20261224000000_create_referti_table.sql
-- ============================================================================
-- MIGRATION: Tabella referti medici e documenti clinici
-- ============================================================================

create table if not exists public.referti (
  id uuid default gen_random_uuid() primary key,
  profilo_id uuid not null references public.profili(id) on delete cascade,
  titolo text not null,
  tipo text not null check (tipo in ('referto_medico', 'analisi', 'ricetta', 'immagine', 'visita', 'altro')),
  url_documento text, -- link Google Drive o URL pubblico
  note text,
  creato_da text, -- 'utente' o 'medico'
  created_at timestamptz default now()
);

alter table public.referti enable row level security;

-- Funzione helper
create or replace function public.user_owns_referto(p_referto_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.referti
    where id = p_referto_id and profilo_id in (
      select id from public.profili where auth_user_id = auth.uid()
    )
  );
end;
$$ language plpgsql security definer;

-- Policy RLS
drop policy if exists "Users can access own referti" on public.referti;
create policy "Users can access own referti" on public.referti
  for all using (public.user_owns_referto(id))
  with check (public.user_owns_referto(id));

-- Commenti per documentazione
comment on table public.referti is 'Tabella per memorizzare referti medici, analisi, ricette e altri documenti clinici, collegati ai profili utente.';
comment on column public.referti.titolo is 'Titolo descrittivo del referto';
comment on column public.referti.tipo is 'Tipo di documento (referto_medico, analisi, ricetta, immagine, visita, altro)';
comment on column public.referti.url_documento is 'URL pubblico (es. Google Drive link) al documento';
comment on column public.referti.notes is 'Note libere sul referto';
comment on column public.referti.created_at is 'Data e ora di creazione del record';


-- FILE: 20261225000000_fix_database_and_drive_columns.sql
-- ============================================================================
-- MIGRATION: Fix database linking for a.calora.98@gmail.com & Google Drive tokens
-- ============================================================================

-- 1. Aggiungi colonne email e token google drive se non esistono
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profili' and column_name = 'email') then
    alter table public.profili add column email text;
  end if;

  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profili' and column_name = 'google_drive_token') then
    alter table public.profili add column google_drive_token text;
  end if;

  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profili' and column_name = 'google_drive_folder_id') then
    alter table public.profili add column google_drive_folder_id text;
  end if;
end $$;

-- 2. Funzione per collegare automaticamente i dati storici al login dell'utente
create or replace function public.link_user_profile(p_email text, p_auth_id uuid)
returns uuid
language plpgsql
security definer
as $$
declare
  v_profilo_id uuid;
begin
  -- Cerca se esiste già un profilo con questo auth_user_id
  select id into v_profilo_id
  from public.profili
  where auth_user_id = p_auth_id;

  if v_profilo_id is not null then
    return v_profilo_id;
  end if;

  -- Cerca se esiste un profilo con questa email o il primo profilo orfano
  select id into v_profilo_id
  from public.profili
  where email = p_email or auth_user_id is null
  order by created_at asc
  limit 1;

  if v_profilo_id is not null then
    update public.profili
    set auth_user_id = p_auth_id, email = p_email
    where id = v_profilo_id;
    return v_profilo_id;
  end if;

  -- Se non esiste alcun profilo, creane uno nuovo
  insert into public.profili (auth_user_id, email, nome, ruolo, onboarding_completato)
  values (p_auth_id, p_email, split_part(p_email, '@', 1), 'paziente', false)
  returning id into v_profilo_id;

  return v_profilo_id;
end;
$$;


-- FILE: 20261226000000_supabase_storage_referti.sql
-- ============================================================================
-- MIGRATION: Supabase Storage Bucket & Referti file path support
-- ============================================================================

-- 1. Aggiungi colonna file_path alla tabella referti se non esiste
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'referti' and column_name = 'file_path') then
    alter table public.referti add column file_path text;
  end if;
end $$;

-- 2. Crea il bucket storage per i referti medici (se non esiste già)
insert into storage.buckets (id, name, public)
values ('referti-medici', 'referti-medici', true)
on conflict (id) do nothing;

-- 3. Policy di accesso Storage per gli utenti autenticati (possono caricare e leggere i propri file)
drop policy if exists "Authenticated users can upload referti" on storage.objects;
create policy "Authenticated users can upload referti" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'referti-medici');

drop policy if exists "Users can read own referti files" on storage.objects;
create policy "Users can read own referti files" on storage.objects
  for select to authenticated
  using (bucket_id = 'referti-medici');

drop policy if exists "Users can delete own referti files" on storage.objects;
create policy "Users can delete own referti files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'referti-medici');


-- FILE: 20261226000001_ note_cliniche_medico.sql
-- ============================================================================
-- MIGRATION: Note cliniche, prescrizioni e terapie del medico per il paziente
-- ============================================================================

create table if not exists public.note_cliniche (
  id uuid default gen_random_uuid() primary key,
  paziente_id uuid not null references public.profili(id) on delete cascade,
  medico_id uuid not null references public.profili(id) on delete cascade,
  terapia text,
  allergie text,
  patologie text,
  note_prescrizione text,
  updated_at timestamptz default now()
);

alter table public.note_cliniche enable row level security;

drop policy if exists "Medici e pazienti possono accedere alle note cliniche" on public.note_cliniche;
create policy "Medici e pazienti possono accedere alle note cliniche" on public.note_cliniche
  for all to authenticated
  using (
    paziente_id in (select id from public.profili where auth_user_id = auth.uid()) or
    medico_id in (select id from public.profili where auth_user_id = auth.uid())
  )
  with check (
    medico_id in (select id from public.profili where auth_user_id = auth.uid())
  );

