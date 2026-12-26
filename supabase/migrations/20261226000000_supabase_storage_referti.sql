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
