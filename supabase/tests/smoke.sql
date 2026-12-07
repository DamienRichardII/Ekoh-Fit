-- Test de fumée (à lancer sur une base de test, pas en production).
\set ON_ERROR_STOP off
set role anon;
\echo '--- 1. anon ne lit aucune table (attendu : permission denied)'
select count(*) from public.bookings;
\echo '--- 2. créneaux libres lundi prochain'
select count(*) as nb_creneaux, min(day) as premier_jour, min(slot) from public.get_available_slots('coaching-fitness', current_date, current_date + 14);
\echo '--- 3. réservation valide'
create temp table t as select public.create_booking('coaching-fitness',
  (select min(day) from public.get_available_slots('coaching-fitness', current_date + 3, current_date + 20)),
  '10:00', 'Test Client', 'Test@Exemple.fr', '0600000000', 'Bonjour', '')::json as r;
grant all on t to public;
select r->>'ref' as ref, length(r->>'token') as token_len from t;
\echo '--- 4. même créneau pour une AUTRE prestation : refusé'
select public.create_booking('handball-perform', (select min(day) from public.get_available_slots('coaching-fitness', current_date + 3, current_date + 20)), '10:00', 'Autre', 'autre@exemple.fr');
\echo '--- 5. suivi avec bon / mauvais jeton'
select public.get_booking(r->>'ref', r->>'token') is not null as ok_token, public.get_booking(r->>'ref', 'faux') is null as ko_token from t;
select public.lookup_booking(r->>'ref', 'test@exemple.fr') is not null as ok_email, public.lookup_booking(r->>'ref', 'x@y.fr') is null as ko_email from t;
\echo '--- 6. validations'
select public.create_booking('coaching-fitness', current_date + 5, '10:00', 'A', 'x');
select public.create_booking('coaching-fitness', current_date - 1, '10:00', 'Nom Ok', 'ok@exemple.fr');
select public.create_booking('coaching-fitness', current_date + 7, '03:00', 'Nom Ok', 'ok@exemple.fr');
select public.create_booking('coaching-fitness', current_date + 7, '10:00', 'Robot', 'robot@exemple.fr', null, null, 'spam') as honeypot;
\echo '--- 7. contact'
select public.create_contact_request('devis', 'Nom Ok', 'ok@exemple.fr', null, 'Message suffisamment long', 'harmony', '');
select public.create_contact_request('devis', 'Nom Ok', 'ok@exemple.fr', null, 'court', null, '');
\echo '--- 8. annulation'
select (public.cancel_booking(r->>'ref', 'test@exemple.fr'))->>'status' as status from t;
select count(*) as redevenu_libre from public.get_available_slots('handball-perform', (select min(day) from public.get_available_slots('coaching-fitness', current_date + 3, current_date + 20)), (select min(day) from public.get_available_slots('coaching-fitness', current_date + 3, current_date + 20))) where slot = '10:00';
\echo '--- 9. anon ne peut pas modifier'
update public.bookings set payment_status = 'paid';
reset role;
\echo '--- 10. admin : paiement => confirmation auto'
insert into auth.users (id) values ('11111111-1111-1111-1111-111111111111');
insert into public.admins values ('11111111-1111-1111-1111-111111111111');
set role authenticated; select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
insert into public.bookings (ref, access_token, service_slug, booking_date, slot, name, email) values ('EKO-TEST01', 'tok', 'handflow', current_date + 10, '09:00', 'Cli', 'c@exemple.fr');
update public.bookings set payment_status = 'paid' where ref = 'EKO-TEST01';
select status, payment_status, paid_at is not null as horodate from public.bookings where ref = 'EKO-TEST01';
select count(*) as vu_par_admin from public.bookings;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select count(*) as vu_par_non_admin from public.bookings;
