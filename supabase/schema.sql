-- SportPotes : base de données partagée (Supabase, formule gratuite).
-- À coller une seule fois dans Supabase > SQL Editor > Run, sur un projet neuf.
--
-- Règles de confidentialité appliquées ICI, par la base, et pas seulement par l'écran :
--   * poids, taille, sexe, année de naissance, masse grasse : visibles uniquement par leur propriétaire ;
--   * objectifs : visibles par les amis seulement si « partagé » est coché ;
--   * séances, charges soulevées et activités personnelles : privées, les amis ne voient que le nombre de séances faites sur 7 jours ;
--   * défis : visibles par tout le groupe, ou seulement par les personnes choisies ;
--   * body score : visible par les amis seulement si la personne l'a choisi.
-- Chaque compte a besoin du code d'invitation, même le premier, qui devient administrateur.
-- Pour lire le code avant d'avoir un compte : select invite_code from public.app_config;

begin;

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- Tables
create table public.app_config (
  id boolean primary key default true check (id),
  invite_code text not null default upper(encode(extensions.gen_random_bytes(4), 'hex'))
);
insert into public.app_config default values;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  emoji text not null default '💪' check (char_length(emoji) between 1 and 8),
  role text not null default 'member' check (role in ('member', 'admin')),
  active boolean not null default true,
  share_score boolean not null default false,
  body_score int check (body_score between 0 and 100),
  created_at timestamptz not null default now(),
  check (share_score or body_score is null)
);

create table public.measurements (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  height_cm numeric not null check (height_cm between 100 and 250),
  weight_kg numeric not null check (weight_kg between 25 and 350),
  birth_year int not null check (birth_year between 1900 and 2100),
  sex text not null check (sex in ('m', 'f')),
  body_fat numeric check (body_fat between 2 and 70),
  updated_at timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null default 'other' check (kind in ('weight', 'other')),
  title text not null check (char_length(btrim(title)) between 1 and 80),
  unit text not null default '' check (char_length(unit) <= 15),
  start_value numeric not null,
  current_value numeric not null,
  target_value numeric not null,
  deadline date,
  shared boolean not null default true,
  created_at timestamptz not null default now(),
  check (start_value <> target_value)
);
create index on public.goals (user_id);

-- Une valeur par jour et par objectif. Visible de la personne seule, même si l'objectif est partagé.
create table public.goal_logs (
  goal_id uuid not null references public.goals on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  day date not null,
  value numeric not null,
  primary key (goal_id, day)
);
create index on public.goal_logs (user_id);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  day date not null,
  at_time text check (at_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array' and pg_column_size(items) < 20000),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.workouts (user_id, day);

-- Activités ajoutées par la personne (tennis, escalade...). Archivées plutôt que supprimées : l'historique les utilise.
create table public.custom_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  emoji text not null check (char_length(emoji) between 1 and 8),
  unit text not null check (unit in ('reps', 'sec', 'min', 'km')),
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.custom_exercises (user_id);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  creator uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  mode text not null check (mode in ('total', 'most', 'best', 'daily')),
  unit text not null default '' check (char_length(unit) <= 15),
  target numeric check (target > 0),
  lowest boolean not null default false,
  rules text not null default '' check (char_length(rules) <= 300),
  stake text not null default '' check (char_length(stake) <= 100),
  -- Personnes défiées ; null = tout le groupe
  invited uuid[] check (cardinality(invited) between 1 and 200),
  period text not null check (period in ('day', 'week', 'month', 'custom')),
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (target is not null or mode in ('most', 'best')),
  check (ends_on >= starts_on and ends_on - starts_on <= 366)
);

create table public.challenge_members (
  challenge_id uuid not null references public.challenges on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  status text not null check (status in ('accepted', 'declined')),
  primary key (challenge_id, user_id)
);

create table public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  user_id uuid not null default auth.uid(),
  amount numeric not null check (amount > 0 and amount <= 100000),
  created_at timestamptz not null default now(),
  foreign key (challenge_id, user_id) references public.challenge_members on delete cascade
);
create index on public.challenge_entries (challenge_id);

create table public.cheers (
  from_user uuid not null default auth.uid() references public.profiles on delete cascade,
  to_user uuid not null references public.profiles on delete cascade,
  day date not null default current_date,
  primary key (from_user, to_user, day),
  check (from_user <> to_user)
);

-- ------------------------------------------------- Fonctions de contrôle
create function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and active)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and active and role = 'admin')
$$;

-- Un défi adressé à quelques personnes n'est visible que d'elles et de son auteur.
create function public.can_see_challenge(challenge uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active() and exists (
    select 1 from public.challenges c
    where c.id = challenge and (c.creator = (select auth.uid()) or c.invited is null or (select auth.uid()) = any (c.invited))
  )
$$;

-- Création du profil à l'inscription. Le tout premier compte devient administrateur.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  is_first boolean;
begin
  perform pg_advisory_xact_lock(727201);
  is_first := not exists (select 1 from public.profiles);
  if not exists (
    select 1 from public.app_config
    where invite_code = upper(btrim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')))
  ) then
    raise exception 'invalid_invite_code';
  end if;
  insert into public.profiles (id, name, role)
  values (
    new.id,
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), 'Membre'), 30),
    case when is_first then 'admin' else 'member' end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Permet à l'écran d'inscription d'afficher un message clair (le contrôle réel est dans le trigger).
create function public.check_invite(code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.app_config where invite_code = upper(btrim(code)))
$$;

-- Nombre de séances faites sur 7 jours, sans révéler leur contenu.
create function public.week_stats() returns table (user_id uuid, sessions int)
language sql stable security definer set search_path = '' as $$
  select w.user_id, count(*)::int from public.workouts w
  where public.is_active() and w.done_at > now() - interval '7 days' and w.done_at <= now()
  group by w.user_id
$$;

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(727201);
  if public.is_admin() and (select count(*) from public.profiles where role = 'admin' and active) = 1
     and (select count(*) from public.profiles) > 1 then
    raise exception 'last_admin';
  end if;
  delete from auth.users where id = (select auth.uid());
end $$;

-- ------------------------------------------------------- Administration
create function public.admin_list_users()
returns table (id uuid, email text, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return query select u.id, u.email::text, u.last_sign_in_at from auth.users u join public.profiles p on p.id = u.id;
end $$;

create function public.admin_update_user(target uuid, new_name text, new_role text, new_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  perform pg_advisory_xact_lock(727201);
  update public.profiles set name = btrim(new_name), role = new_role, active = new_active where id = target;
  if not exists (select 1 from public.profiles where role = 'admin' and active) then
    raise exception 'last_admin';
  end if;
end $$;

-- Donne un mot de passe provisoire et déconnecte les appareils de la personne.
create function public.admin_reset_password(target uuid, new_password text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if char_length(new_password) < 8 or octet_length(new_password) > 72 then raise exception 'weak_password'; end if;
  update auth.users
     set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf', 10)), updated_at = now()
   where id = target;
  delete from auth.sessions where user_id = target;
end $$;

create function public.admin_delete_user(target uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if target = (select auth.uid()) then raise exception 'use_delete_my_account'; end if;
  delete from auth.users where id = target;
end $$;

create function public.admin_new_invite_code() returns text
language plpgsql security definer set search_path = '' as $$
declare code text;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.app_config set invite_code = upper(encode(extensions.gen_random_bytes(4), 'hex')) where id
  returning invite_code into code;
  return code;
end $$;

-- ------------------------------------------------------ Qui peut voir quoi
alter table public.app_config enable row level security;
alter table public.profiles enable row level security;
alter table public.measurements enable row level security;
alter table public.goals enable row level security;
alter table public.goal_logs enable row level security;
alter table public.workouts enable row level security;
alter table public.custom_exercises enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_members enable row level security;
alter table public.challenge_entries enable row level security;
alter table public.cheers enable row level security;

create policy "membres lisent le code" on public.app_config for select to authenticated
  using ((select public.is_active()));

create policy "membres se voient" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_active()));
create policy "chacun modifie son profil" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_active())) with check (id = (select auth.uid()));

create policy "mesures privees" on public.measurements for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()))
  with check (user_id = (select auth.uid()) and (select public.is_active()));

create policy "objectifs lisibles" on public.goals for select to authenticated
  using ((select public.is_active()) and (user_id = (select auth.uid()) or shared));
create policy "objectifs ajout" on public.goals for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_active()));
create policy "objectifs modif" on public.goals for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active())) with check (user_id = (select auth.uid()));
create policy "objectifs suppr" on public.goals for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()));

create policy "suivi prive" on public.goal_logs for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()))
  with check (
    user_id = (select auth.uid()) and (select public.is_active())
    and exists (select 1 from public.goals g where g.id = goal_logs.goal_id and g.user_id = (select auth.uid()))
  );

create policy "seances privees" on public.workouts for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()))
  with check (user_id = (select auth.uid()) and (select public.is_active()));

create policy "activites privees" on public.custom_exercises for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()))
  with check (user_id = (select auth.uid()) and (select public.is_active()));

create policy "defis lisibles" on public.challenges for select to authenticated
  using ((select public.is_active()) and (creator = (select auth.uid()) or invited is null or (select auth.uid()) = any (invited)));
create policy "defis modif" on public.challenges for update to authenticated
  using (creator = (select auth.uid()) and (select public.is_active())) with check (creator = (select auth.uid()));
create policy "defis ajout" on public.challenges for insert to authenticated
  with check (creator = (select auth.uid()) and (select public.is_active()));
create policy "defis suppr" on public.challenges for delete to authenticated
  using ((creator = (select auth.uid()) and (select public.is_active())) or (select public.is_admin()));

create policy "participants lisibles" on public.challenge_members for select to authenticated
  using (public.can_see_challenge(challenge_id));
create policy "participer" on public.challenge_members for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_see_challenge(challenge_id));
create policy "changer d'avis" on public.challenge_members for update to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active())) with check (user_id = (select auth.uid()));

create policy "avancement lisible" on public.challenge_entries for select to authenticated
  using (public.can_see_challenge(challenge_id));
-- Une journée de marge de chaque côté pour les fuseaux horaires.
create policy "ajouter son avancement" on public.challenge_entries for insert to authenticated
  with check (
    user_id = (select auth.uid()) and (select public.is_active())
    and exists (select 1 from public.challenge_members m
                where m.challenge_id = challenge_entries.challenge_id and m.user_id = (select auth.uid()) and m.status = 'accepted')
    and exists (select 1 from public.challenges c
                where c.id = challenge_entries.challenge_id and current_date between c.starts_on - 1 and c.ends_on + 1)
  );
create policy "annuler son avancement" on public.challenge_entries for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.is_active()));

create policy "encouragements lisibles" on public.cheers for select to authenticated
  using ((select public.is_active()));
create policy "encourager" on public.cheers for insert to authenticated
  with check (from_user = (select auth.uid()) and (select public.is_active()));

-- ------------------------------------------------------------------ Droits
revoke all on all tables in schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.app_config, public.profiles to authenticated;
grant update (name, emoji, share_score, body_score) on public.profiles to authenticated;
grant select, insert, update, delete on public.measurements, public.goals, public.goal_logs, public.workouts, public.custom_exercises to authenticated;
grant select, insert, delete on public.challenges, public.challenge_entries to authenticated;
grant update (title, rules, stake, ends_on, invited) on public.challenges to authenticated;
grant select, insert, update on public.challenge_members to authenticated;
grant select, insert on public.cheers to authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.check_invite(text) to anon, authenticated;
grant execute on function
  public.is_active(), public.is_admin(), public.can_see_challenge(uuid), public.week_stats(), public.delete_my_account(),
  public.admin_list_users(), public.admin_update_user(uuid, text, text, boolean),
  public.admin_reset_password(uuid, text), public.admin_delete_user(uuid), public.admin_new_invite_code()
  to authenticated;

commit;
