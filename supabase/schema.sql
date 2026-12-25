-- ============================================================
-- Database PPGPI Imanuel Danaweria - skema Supabase
-- Cara pakai: Supabase Dashboard -> SQL Editor -> New query
--             -> tempel seluruh isi file ini -> Run.
-- Aman dijalankan berulang kali (idempotent).
-- ============================================================

-- Akun login dibuat melalui Supabase Dashboard > Authentication > Users.
-- Beri akses editor secara manual melalui SQL Editor, contoh:
-- insert into public.editor_accounts (user_id)
-- select id from auth.users where email = 'pengelola@example.com'
-- on conflict (user_id) do nothing;
-- Cabut akses: delete from public.editor_accounts where user_id =
--   (select id from auth.users where email = 'pengelola@example.com');
create table if not exists public.editor_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.editor_accounts enable row level security;
revoke all on public.editor_accounts from anon, authenticated;
grant select on public.editor_accounts to authenticated;
drop policy if exists "editor_read_own" on public.editor_accounts;
create policy "editor_read_own" on public.editor_accounts for select to authenticated
  using (user_id = auth.uid());

-- ------------------------------------------------------------
-- 1. Tabel penyimpanan data aplikasi
--    Seluruh data (anggota, struktur, BKU, dokumentasi, logo)
--    disimpan sebagai satu dokumen JSON di baris id = 'main'.
-- ------------------------------------------------------------
create table if not exists public.app_state (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

drop policy if exists "app_state_select" on public.app_state;
create policy "app_state_select"
  on public.app_state for select
  to anon, authenticated
  using (true);

drop policy if exists "app_state_insert" on public.app_state;
create policy "app_state_insert"
  on public.app_state for insert
  to authenticated
  with check (exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

drop policy if exists "app_state_update" on public.app_state;
create policy "app_state_update"
  on public.app_state for update
  to authenticated
  using (exists (select 1 from public.editor_accounts where user_id = (select auth.uid())))
  with check (exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

drop policy if exists "app_state_delete" on public.app_state;
create policy "app_state_delete"
  on public.app_state for delete
  to authenticated
  using (exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

-- ------------------------------------------------------------
-- 2. Bucket Storage untuk foto dokumentasi + logo
--    Bucket dibuat publik agar <img src> bisa langsung memakai
--    URL gambar. Maksimal 8 MB per file, hanya gambar.
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'foto',
  'foto',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "foto_read" on storage.objects;
create policy "foto_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'foto');

drop policy if exists "foto_insert" on storage.objects;
create policy "foto_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'foto' and exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

drop policy if exists "foto_update" on storage.objects;
create policy "foto_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'foto' and exists (select 1 from public.editor_accounts where user_id = (select auth.uid())))
  with check (bucket_id = 'foto' and exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

drop policy if exists "foto_delete" on storage.objects;
create policy "foto_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'foto' and exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

-- ------------------------------------------------------------
-- 3. Riwayat perubahan data
--    Setiap simpanan editor dicatat (waktu, akun, ringkasan, salinan data).
--    Hanya editor yang dapat membaca dan menambah riwayat.
-- ------------------------------------------------------------
create table if not exists public.app_history (
  id               bigserial primary key,
  changed_at       timestamptz not null default now(),
  changed_by       uuid references auth.users(id) on delete set null,
  changed_by_email text not null default '',
  summary          text not null default '',
  data             jsonb
);
alter table public.app_history enable row level security;
revoke all on public.app_history from anon, authenticated;
grant select, insert on public.app_history to authenticated;
grant usage, select on sequence public.app_history_id_seq to authenticated;

drop policy if exists "history_read_editor" on public.app_history;
create policy "history_read_editor" on public.app_history for select to authenticated
  using (exists (select 1 from public.editor_accounts where user_id = (select auth.uid())));

drop policy if exists "history_insert_editor" on public.app_history;
create policy "history_insert_editor" on public.app_history for insert to authenticated
  with check (
    changed_by = (select auth.uid())
    and exists (select 1 from public.editor_accounts where user_id = (select auth.uid()))
  );

-- ------------------------------------------------------------
-- 4. Realtime: perubahan app_state langsung terkirim ke browser
--    yang sedang terbuka (tanpa muat ulang halaman).
-- ------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_state'
  ) then
    alter publication supabase_realtime add table public.app_state;
  end if;
end $$;

-- ------------------------------------------------------------
-- 5. Cek hasil
-- ------------------------------------------------------------
select 'app_state' as objek, count(*) as baris from public.app_state
union all
select 'app_history', count(*) from public.app_history
union all
select 'bucket foto', count(*) from storage.buckets where id = 'foto';
