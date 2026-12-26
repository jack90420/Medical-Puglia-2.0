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
