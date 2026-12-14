-- Jalankan di Supabase SQL Editor setelah schema.sql.
-- Kunjungan dihitung per pemuatan halaman, bukan jumlah orang unik.
-- Tidak menyimpan IP, nama, email, atau identitas perangkat.
create table if not exists public.app_visit_daily (
  visit_date date primary key,
  visits bigint not null default 0 check (visits >= 0)
);
alter table public.app_visit_daily enable row level security;
revoke all on public.app_visit_daily from anon, authenticated;

create or replace function public.record_app_visit()
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.app_visit_daily (visit_date, visits)
  values ((now() at time zone 'Asia/Makassar')::date, 1)
  on conflict (visit_date) do update
    set visits = public.app_visit_daily.visits + 1;
$$;
revoke all on function public.record_app_visit() from public;
grant execute on function public.record_app_visit() to anon, authenticated;

-- Pemeriksaan mingguan mencatat keberadaan data utama dan jumlah kunjungan.
-- Ini bukan backup dan tidak menjamin proyek Free terhindar dari pause.
create table if not exists public.weekly_data_checks (
  checked_at timestamptz primary key default now(),
  main_data_exists boolean not null,
  visits_last_7_days bigint not null
);
alter table public.weekly_data_checks enable row level security;
revoke all on public.weekly_data_checks from anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'ppgpi-weekly-data-check',
  '0 0 * * 1', -- Senin 08.00 WITA (UTC+8)
  $job$
    insert into public.weekly_data_checks (main_data_exists, visits_last_7_days)
    select exists(select 1 from public.app_state where id = 'main'),
           coalesce((select sum(visits) from public.app_visit_daily
             where visit_date >= (now() at time zone 'Asia/Makassar')::date - 6), 0);
  $job$
);

-- Lihat hasil dari SQL Editor:
-- select * from public.app_visit_daily order by visit_date desc;
-- select sum(visits) as total_kunjungan from public.app_visit_daily;
-- select * from public.weekly_data_checks order by checked_at desc;
-- select * from cron.job_run_details where jobid =
--   (select jobid from cron.job where jobname = 'ppgpi-weekly-data-check')
--   order by start_time desc limit 10;
