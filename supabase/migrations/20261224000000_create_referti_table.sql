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
