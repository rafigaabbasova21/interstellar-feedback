-- =====================================================================
--  INTERSTELLAR · «Логикалық сызбалар» кері байланыс
--  Supabase → SQL Editor → осы файлды толық қойып, Run басыңыз.
--  Соңғы жолдағы email-ді өз әкімші email-іңізге ауыстырыңыз.
-- =====================================================================

-- 1. Толық жауаптар (тек әкімші оқи алады)
create table if not exists public.feedback (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(trim(name)) between 1 and 120),
  org         smallint not null check (org between 1 and 5),
  methods     smallint not null check (methods between 1 and 5),
  activity    smallint not null check (activity between 1 and 5),
  creativity  smallint not null check (creativity between 1 and 5),
  comment     text check (char_length(comment) <= 2000),
  consent     boolean not null default false
);

-- 2. Жалпы экранға арналған көшірме:
--    бағалар әрқашан, ал аты-жөн мен пікір тек келісім болса ғана.
create table if not exists public.feedback_public (
  id          uuid primary key references public.feedback(id) on delete cascade,
  created_at  timestamptz not null,
  org         smallint not null,
  methods     smallint not null,
  activity    smallint not null,
  creativity  smallint not null,
  name        text,
  comment     text
);

-- 3. Әкімшілер тізімі
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 4. Жаңа жауапты жалпы кестеге көшіру
create or replace function public.copy_to_public()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.feedback_public
    (id, created_at, org, methods, activity, creativity, name, comment)
  values (
    new.id, new.created_at, new.org, new.methods, new.activity, new.creativity,
    case when new.consent then trim(new.name) end,
    case when new.consent then nullif(trim(coalesce(new.comment, '')), '') end
  );
  return new;
end;
$$;

drop trigger if exists feedback_copy_to_public on public.feedback;
create trigger feedback_copy_to_public
  after insert on public.feedback
  for each row execute function public.copy_to_public();

-- 5. Қатынас құқықтары
alter table public.feedback        enable row level security;
alter table public.feedback_public enable row level security;
alter table public.admins          enable row level security;

revoke all on public.feedback, public.feedback_public, public.admins from anon, authenticated;
grant insert          on public.feedback        to anon, authenticated;
grant select, delete  on public.feedback        to authenticated;
grant select          on public.feedback_public to anon, authenticated;

drop policy if exists "anyone can submit"  on public.feedback;
drop policy if exists "admin can read"     on public.feedback;
drop policy if exists "admin can delete"   on public.feedback;
drop policy if exists "public can read"    on public.feedback_public;

create policy "anyone can submit" on public.feedback
  for insert to anon, authenticated with check (true);
create policy "admin can read" on public.feedback
  for select to authenticated using (public.is_admin());
create policy "admin can delete" on public.feedback
  for delete to authenticated using (public.is_admin());
create policy "public can read" on public.feedback_public
  for select to anon, authenticated using (true);

-- 6. Realtime
do $$
begin
  alter publication supabase_realtime add table public.feedback_public;
exception when duplicate_object then null;
end $$;

-- 7. Әкімші email-і (Authentication → Users ішінде құрған пайдаланушы)
insert into public.admins (email) values ('rafiga.firuddinova@icloud.com')
on conflict do nothing;
