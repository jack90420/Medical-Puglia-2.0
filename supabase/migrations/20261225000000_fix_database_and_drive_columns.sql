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
