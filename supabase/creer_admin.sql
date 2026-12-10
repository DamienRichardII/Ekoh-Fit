-- EKOHFIT — donne l'accès à l'administration au compte de la coach.
-- Le compte doit déjà exister (Authentication → Users). À coller dans SQL Editor → Run.
insert into public.admins (user_id)
select id from auth.users where lower(email) = lower('karichmaekoh@gmail.com')
on conflict do nothing;

select a.user_id, u.email from public.admins a join auth.users u on u.id = a.user_id;  -- doit afficher 1 ligne
