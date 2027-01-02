-- Vérifie les règles de confidentialité et d'administration. Toute erreur arrête le script.
\set ON_ERROR_STOP on
create schema t; grant usage on schema t to anon, authenticated;
create function t.ok(c boolean, what text) returns void language plpgsql as
  $$ begin if c is not true then raise exception 'ECHEC : %', what; end if; raise notice 'ok  %', what; end $$;
-- Exécute une requête qui doit être refusée, avec le message attendu.
create function t.refused(q text, why text, what text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm like '%' || why || '%' then raise notice 'ok  %', what; return; end if;
    raise exception 'ECHEC : % (erreur inattendue : %)', what, sqlerrm;
  end;
  raise exception 'ECHEC : % (accepté)', what;
end $$;
create function t.n(q text) returns bigint language plpgsql as $$ declare r bigint; begin execute q; get diagnostics r = row_count; return r; end $$;
grant execute on all functions in schema t to anon, authenticated;
\set ana '''a0000000-0000-0000-0000-000000000001'''
\set bob '''b0000000-0000-0000-0000-000000000002'''
\set cle '''c0000000-0000-0000-0000-000000000003'''
\set as_ana 'set request.jwt.claims = ''{"sub":"a0000000-0000-0000-0000-000000000001"}'';'
\set as_bob 'set request.jwt.claims = ''{"sub":"b0000000-0000-0000-0000-000000000002"}'';'

-- Inscription
select t.refused($$insert into auth.users (email, raw_user_meta_data) values ('x@x.fr', '{"name":"X"}')$$, 'invalid_invite_code', 'premier compte sans code refusé');
insert into auth.users (id, email, raw_user_meta_data)
  select :ana, 'ana@x.fr', jsonb_build_object('name', 'Ana', 'invite_code', invite_code) from app_config;
select t.ok((select role from profiles where id = :ana) = 'admin', 'le premier compte est administrateur');
select t.refused($$insert into auth.users (email, raw_user_meta_data) values ('x@x.fr', '{"name":"X"}')$$, 'invalid_invite_code', 'inscription sans code refusée');
insert into auth.users (id, email, raw_user_meta_data)
  select :bob, 'bob@x.fr', jsonb_build_object('name', 'Bob', 'invite_code', lower(invite_code), 'role', 'admin') from app_config;
insert into auth.users (id, email, raw_user_meta_data)
  select :cle, 'cle@x.fr', jsonb_build_object('name', 'Cléo', 'invite_code', invite_code) from app_config;
select t.ok((select role from profiles where id = :bob) = 'member', 'les suivants sont de simples membres');

-- Visiteur non connecté
set role anon;
select t.refused('select * from profiles', 'permission denied', 'visiteur : pas de profils');
select t.refused('select * from app_config', 'permission denied', 'visiteur : pas de code');
select t.refused('select * from admin_list_users()', 'permission denied', 'visiteur : pas d''administration');
select t.ok(not check_invite('FAUX'), 'visiteur : mauvais code détecté');

-- Ana remplit ses données
set role authenticated; :as_ana
insert into measurements (height_cm, weight_kg, birth_year, sex) values (170, 65, 1995, 'f');
insert into goals (title, start_value, current_value, target_value, shared) values ('Public', 0, 1, 10, true), ('Secret', 80, 80, 70, false);
insert into goal_logs (goal_id, day, value) select id, current_date, 1 from goals;
insert into workouts (title, day, done_at) values ('Jambes', current_date, now());
insert into custom_exercises (name, emoji, unit) values ('Tennis', '🎾', 'min');
insert into challenges (title, mode, unit, target, period, starts_on, ends_on) values ('150 pompes', 'total', 'pompes', 150, 'month', current_date, current_date + 20);
insert into challenge_members (challenge_id, status) select id, 'accepted' from challenges;
insert into challenge_entries (challenge_id, amount) select id, 20 from challenges;

-- Bob, simple membre
:as_bob
select t.ok((select count(*) from profiles) = 3, 'membre : voit les profils');
select t.ok((select count(*) from measurements) = 0, 'membre : ne voit pas les mesures des autres');
select t.ok((select string_agg(title, ',') from goals) = 'Public', 'membre : voit seulement les objectifs partagés');
select t.ok((select count(*) from goal_logs) = 0, 'membre : ne voit pas le suivi des objectifs, même partagés');
select t.refused($$insert into goal_logs (goal_id, day, value) select id, current_date - 1, 5 from goals$$, 'row-level security', 'membre : n''ajoute pas de suivi à l''objectif d''un autre');
select t.ok((select count(*) from workouts) = 0, 'membre : ne voit pas les séances des autres');
select t.ok((select count(*) from custom_exercises) = 0, 'membre : ne voit pas les activités personnelles des autres');
select t.ok((select sessions from week_stats() where user_id = :ana) = 1, 'membre : voit le nombre de séances');
select t.ok((select sum(amount) from challenge_entries) = 20, 'membre : voit l''avancement des défis');
select t.refused($$update profiles set role = 'admin'$$, 'permission denied', 'membre : ne peut pas se nommer administrateur');
select t.ok(t.n($$update profiles set name = 'Pirate' where name = 'Ana'$$) = 0, 'membre : ne renomme pas les autres');
select t.ok(t.n($$update goals set current_value = 9$$) = 0, 'membre : ne modifie pas les objectifs des autres');
select t.ok(t.n($$delete from challenges$$) = 0, 'membre : ne supprime pas le défi d''un autre');
select t.refused($$insert into goals (user_id, title, start_value, current_value, target_value) values ('a0000000-0000-0000-0000-000000000001', 'x', 0, 0, 1)$$, 'row-level security', 'membre : n''écrit pas au nom d''un autre');
select t.refused($$insert into challenge_entries (challenge_id, amount) select id, 5 from challenges$$, 'row-level security', 'défi : il faut participer pour ajouter');
insert into challenge_members (challenge_id, status) select id, 'declined' from challenges;
select t.refused($$insert into challenge_entries (challenge_id, amount) select id, 5 from challenges$$, 'row-level security', 'défi ignoré : pas d''ajout');
update challenge_members set status = 'accepted' where user_id = :bob;
insert into challenge_entries (challenge_id, amount) select id, 5 from challenges;
select t.refused($$select admin_reset_password('a0000000-0000-0000-0000-000000000001', 'motdepasse')$$, 'not_admin', 'membre : pas de changement de mot de passe d''autrui');
select t.refused($$select admin_delete_user('a0000000-0000-0000-0000-000000000001')$$, 'not_admin', 'membre : ne supprime personne');
select t.refused($$select * from admin_list_users()$$, 'not_admin', 'membre : ne voit pas les adresses e-mail');
select t.refused($$select admin_update_user('b0000000-0000-0000-0000-000000000002', 'Bob', 'admin', true)$$, 'not_admin', 'membre : pas de promotion par fonction');
select t.refused($$select admin_new_invite_code()$$, 'not_admin', 'membre : ne change pas le code');

-- Défi réservé : Bob ne défie que Cléo
insert into challenges (title, mode, unit, lowest, period, starts_on, ends_on, invited)
  values ('5 km', 'best', 'min', true, 'custom', current_date, current_date + 200, array['c0000000-0000-0000-0000-000000000003'::uuid]);
insert into challenge_members (challenge_id, status) select id, 'accepted' from challenges where title = '5 km';
insert into challenge_entries (challenge_id, amount) select id, 27 from challenges where title = '5 km';
select t.ok(t.n($$update challenges set stake = 'Un café' where title = '5 km'$$) = 1, 'défi : son auteur le modifie');
select t.ok(t.n($$update challenges set stake = 'x' where title = '150 pompes'$$) = 0, 'défi : personne d''autre ne le modifie');
select t.refused($$update challenges set target = 1 where title = '5 km'$$, 'permission denied', 'défi : le but ne change pas en cours de route');
select t.refused($$insert into challenges (title, mode, period, starts_on, ends_on) values ('x', 'total', 'day', current_date, current_date)$$, 'check constraint', 'défi : un but est obligatoire pour un total');
create temp table hidden as select id from challenges where title = '5 km'; grant select on hidden to authenticated;
set request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000003"}';
select t.ok((select count(*) from challenges) = 2, 'défi réservé : la personne choisie le voit');
:as_ana
select t.ok((select count(*) from challenges) = 1 and (select count(*) from challenge_entries) = 2 and (select count(*) from challenge_members where user_id = :bob) = 1, 'défi réservé : invisible pour les autres');
select t.refused($$insert into challenge_members (challenge_id, status) select id, 'accepted' from hidden$$, 'row-level security', 'défi réservé : impossible de s''y inscrire');

-- Ana, administratrice
:as_ana
select t.ok((select count(*) from admin_list_users()) = 3, 'admin : liste les comptes');
reset role; insert into auth.sessions (user_id) values (:bob); set role authenticated;
select admin_reset_password(:bob, 'provisoire1');
reset role;
select t.ok((select encrypted_password = extensions.crypt('provisoire1', encrypted_password) from auth.users where id = :bob), 'admin : mot de passe provisoire');
select t.ok((select count(*) from auth.sessions) = 0, 'admin : appareils déconnectés');
set role authenticated;
select t.refused($$select admin_update_user('a0000000-0000-0000-0000-000000000001', 'Ana', 'member', true)$$, 'last_admin', 'le dernier administrateur reste');
select t.refused($$select delete_my_account()$$, 'last_admin', 'le dernier administrateur ne part pas en laissant le groupe');
select admin_update_user(:bob, 'Bobby', 'member', false);
:as_bob
select t.ok((select count(*) from profiles) = 1, 'suspendu : ne voit que son profil');
select t.ok((select count(*) from goals) = 0 and (select count(*) from app_config) = 0, 'suspendu : plus d''accès');
select t.refused($$insert into goals (title, start_value, current_value, target_value) values ('x', 0, 0, 1)$$, 'row-level security', 'suspendu : n''écrit plus');
:as_ana
select admin_delete_user(:bob);
select t.ok((select count(*) from profiles) = 2, 'admin : supprime un compte');
set request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-000000000003"}';
select delete_my_account();
reset role;
select t.ok((select count(*) from auth.users) = 1, 'chacun peut supprimer son compte');
