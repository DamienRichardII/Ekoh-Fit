-- EKOHFIT — installation complète de la base Supabase (à lancer UNE SEULE FOIS sur un projet neuf).
-- Contenu : 0001 schéma, 0002 prestations/horaires, 0003 fonctions admin, liens de paiement Revolut.

-- EKOHFIT — schéma Supabase (réservations, demandes de contact, paiement par lien Revolut)
-- À exécuter une seule fois dans Supabase > SQL Editor (ou via `supabase db push`).
-- Principe : les visiteurs n'ont AUCUN accès direct aux tables. Ils passent par des fonctions
-- (RPC) qui valident les données. Seuls les administrateurs (table `admins`) lisent/modifient.

create extension if not exists pgcrypto;

-- ───────────────────────── Types ─────────────────────────
do $$ begin
  create type booking_status as enum ('pending', 'confirmed', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;
do $$ begin
  create type payment_status as enum ('unpaid', 'pending', 'paid', 'refunded');
exception when duplicate_object then null; end $$;
do $$ begin
  create type request_type as enum ('information', 'devis', 'reservation', 'autre');
exception when duplicate_object then null; end $$;
do $$ begin
  create type request_status as enum ('new', 'in_progress', 'done');
exception when duplicate_object then null; end $$;

-- ───────────────────────── Tables ─────────────────────────
-- Administrateurs : un compte Supabase Auth devient admin en étant ajouté ici.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Réglages par prestation (le catalogue et les prix restent dans le code du site).
create table if not exists public.service_settings (
  slug text primary key,
  bookable boolean not null default true,        -- false = devis uniquement
  slot_minutes int not null default 60 check (slot_minutes between 15 and 480),
  capacity int not null default 1 check (capacity between 1 and 200), -- places par créneau
  payment_url text check (payment_url is null or payment_url ~* '^https://'), -- lien de paiement Revolut
  updated_at timestamptz not null default now()
);

-- Horaires d'ouverture hebdomadaires (0 = dimanche … 6 = samedi).
create table if not exists public.availability_rules (
  id bigint generated always as identity primary key,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_minutes int not null default 60 check (slot_minutes between 15 and 480),
  active boolean not null default true,
  check (end_time > start_time)
);

-- Jours fermés (vacances, jours fériés, indisponibilité).
create table if not exists public.closures (
  day date primary key,
  reason text
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,                       -- code lisible, ex. EKO-7K3QXM
  access_token text not null,                     -- secret du lien de suivi (jamais exposé en liste)
  service_slug text not null references public.service_settings (slug),
  booking_date date not null,
  slot time not null,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (phone is null or char_length(phone) <= 30),
  message text check (message is null or char_length(message) <= 1000),
  status booking_status not null default 'pending',
  payment_status payment_status not null default 'unpaid',
  payment_url text,
  admin_note text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists bookings_day_idx on public.bookings (booking_date, slot) where status <> 'cancelled';
create index if not exists bookings_email_idx on public.bookings (lower(email), created_at desc);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  type request_type not null default 'information',
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  phone text check (phone is null or char_length(phone) <= 30),
  prestation_slug text,
  message text not null check (char_length(message) between 10 and 3000),
  status request_status not null default 'new',
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists contact_requests_status_idx on public.contact_requests (status, created_at desc);

-- ───────────────────────── Fonctions utilitaires ─────────────────────────
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger trg_bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();
create trigger trg_service_settings_touch before update on public.service_settings
  for each row execute function public.touch_updated_at();

-- Paiement reçu : horodatage + confirmation automatique de la réservation.
create or replace function public.on_payment_change() returns trigger
language plpgsql as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid' then
    new.paid_at = coalesce(new.paid_at, now());
    if new.status = 'pending' then new.status = 'confirmed'; end if;
  end if;
  return new;
end $$;
create trigger trg_bookings_payment before update on public.bookings
  for each row execute function public.on_payment_change();

-- Code de réservation lisible (sans caractères ambigus 0/O/1/I).
create or replace function public.gen_ref() returns text
language plpgsql as $$
declare alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; r text; i int;
begin
  loop
    r := 'EKO-';
    for i in 1..6 loop r := r || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.bookings where ref = r);
  end loop;
  return r;
end $$;

-- Heure locale du salon.
create or replace function public.paris_now() returns timestamp
language sql stable as $$ select (now() at time zone 'Europe/Paris') $$;

-- Un créneau est pris si : (a) une AUTRE prestation l'occupe (la coach est seule), ou
-- (b) la même prestation a atteint sa capacité.
create or replace function public.slot_is_taken(p_day date, p_slot time, p_service text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.bookings b
    where b.booking_date = p_day and b.slot = p_slot and b.status <> 'cancelled'
      and b.service_slug <> p_service
  ) or (
    select count(*) from public.bookings b
    where b.booking_date = p_day and b.slot = p_slot and b.status <> 'cancelled'
      and b.service_slug = p_service
  ) >= coalesce((select capacity from public.service_settings where slug = p_service), 1);
$$;

-- Le créneau existe-t-il dans les horaires, hors fermeture et dans le futur (≥ 2 h) ?
create or replace function public.slot_is_open(p_day date, p_slot time, p_service text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (
    select 1
    from public.availability_rules r
    join public.service_settings s on s.slug = p_service
    where r.active and r.weekday = extract(dow from p_day)::int
      and p_slot >= r.start_time and (extract(epoch from p_slot) / 60) + s.slot_minutes <= (extract(epoch from r.end_time) / 60)
      and (extract(epoch from (p_slot - r.start_time)) / 60)::int % s.slot_minutes = 0
  )
  and not exists (select 1 from public.closures c where c.day = p_day)
  and (p_day + p_slot) >= public.paris_now() + interval '2 hours'
  and p_day <= (public.paris_now()::date + 120);
$$;

-- ───────────────────────── API publique (RPC) ─────────────────────────
-- Créneaux libres d'une prestation sur une période (max 62 jours).
create or replace function public.get_available_slots(p_service text, p_from date, p_to date)
returns table (day date, slot text)
language plpgsql stable security definer set search_path = public, extensions as $$
declare d date; s record; t time;
begin
  if p_to < p_from or p_to - p_from > 62 then raise exception 'Période invalide' using errcode = '22023'; end if;
  select * into s from public.service_settings where slug = p_service and bookable;
  if not found then return; end if;
  d := p_from;
  while d <= p_to loop
    for t in
      select distinct (r.start_time + make_interval(mins => g * s.slot_minutes))::time
      from public.availability_rules r,
           generate_series(0, 200) g
      where r.active and r.weekday = extract(dow from d)::int
        and (g + 1) * s.slot_minutes <= (extract(epoch from (r.end_time - r.start_time)) / 60)
      order by 1
    loop
      if public.slot_is_open(d, t, p_service) and not public.slot_is_taken(d, t, p_service) then
        day := d; slot := to_char(t, 'HH24:MI'); return next;
      end if;
    end loop;
    d := d + 1;
  end loop;
end $$;

-- Réglages publics des prestations (sans lien de paiement).
create or replace function public.get_service_settings()
returns table (slug text, bookable boolean, capacity int, slot_minutes int, has_payment boolean)
language sql stable security definer set search_path = public, extensions as $$
  select slug, bookable, capacity, slot_minutes, payment_url is not null from public.service_settings order by slug;
$$;

-- Création d'une réservation (anti-doublon par verrou, anti-spam par e-mail, champ piège `p_hp`).
create or replace function public.create_booking(
  p_service text, p_date date, p_slot text, p_name text, p_email text,
  p_phone text default null, p_message text default null, p_hp text default null)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare s public.service_settings; t time; v_ref text; v_tok text; v_id uuid; v_name text; v_email text;
begin
  if coalesce(p_hp, '') <> '' then return json_build_object('ok', true, 'ref', 'EKO-OK'); end if; -- robot : on fait semblant
  v_name := btrim(coalesce(p_name, '')); v_email := lower(btrim(coalesce(p_email, '')));
  if char_length(v_name) < 2 then raise exception 'Indiquez votre nom.' using errcode = '22023'; end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse e-mail invalide.' using errcode = '22023'; end if;
  select * into s from public.service_settings where slug = p_service;
  if not found or not s.bookable then raise exception 'Cette prestation ne se réserve pas en ligne.' using errcode = '22023'; end if;
  begin t := p_slot::time; exception when others then raise exception 'Créneau invalide.' using errcode = '22023'; end;
  if (select count(*) from public.bookings where lower(email) = v_email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes. Réessayez plus tard.' using errcode = '54000';
  end if;
  perform pg_advisory_xact_lock(hashtext(p_date::text || t::text));
  if not public.slot_is_open(p_date, t, p_service) or public.slot_is_taken(p_date, t, p_service) then
    raise exception 'Ce créneau n''est plus disponible.' using errcode = 'P0001';
  end if;
  v_ref := public.gen_ref();
  v_tok := encode(gen_random_bytes(18), 'hex');
  insert into public.bookings (ref, access_token, service_slug, booking_date, slot, name, email, phone, message, payment_url)
  values (v_ref, v_tok, p_service, p_date, t, v_name, v_email, nullif(btrim(p_phone), ''), nullif(btrim(p_message), ''), s.payment_url)
  returning id into v_id;
  return json_build_object('ok', true, 'ref', v_ref, 'token', v_tok, 'payment_url', s.payment_url);
end $$;

create or replace function public._booking_json(b public.bookings) returns json
language sql immutable as $$
  select json_build_object(
    'ref', b.ref, 'service', b.service_slug, 'date', b.booking_date, 'slot', to_char(b.slot, 'HH24:MI'),
    'name', b.name, 'status', b.status, 'payment_status', b.payment_status,
    'payment_url', case when b.payment_status in ('unpaid', 'pending') and b.status <> 'cancelled' then b.payment_url end,
    'can_cancel', (b.status in ('pending', 'confirmed') and (b.booking_date + b.slot) > public.paris_now() + interval '24 hours'),
    'created_at', b.created_at);
$$;

-- Suivi par lien (ref + jeton reçu à la réservation).
create or replace function public.get_booking(p_ref text, p_token text) returns json
language plpgsql stable security definer set search_path = public, extensions as $$
declare b public.bookings;
begin
  select * into b from public.bookings where ref = upper(btrim(p_ref)) and access_token = btrim(p_token);
  if not found then return null; end if;
  return public._booking_json(b);
end $$;

-- Retrouver une réservation avec son code et son e-mail (page « Mon compte », sans compte client).
create or replace function public.lookup_booking(p_ref text, p_email text) returns json
language plpgsql stable security definer set search_path = public, extensions as $$
declare b public.bookings;
begin
  select * into b from public.bookings where ref = upper(btrim(p_ref)) and lower(email) = lower(btrim(p_email));
  if not found then return null; end if;
  return public._booking_json(b);
end $$;

-- Annulation par le client (jusqu'à 24 h avant).
create or replace function public.cancel_booking(p_ref text, p_email text, p_token text default null) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare b public.bookings;
begin
  select * into b from public.bookings
   where ref = upper(btrim(p_ref)) and (lower(email) = lower(btrim(coalesce(p_email, ''))) or access_token = btrim(coalesce(p_token, '')))
   for update;
  if not found then raise exception 'Réservation introuvable.' using errcode = 'P0002'; end if;
  if b.status not in ('pending', 'confirmed') then raise exception 'Cette réservation ne peut plus être annulée.' using errcode = 'P0001'; end if;
  if (b.booking_date + b.slot) <= public.paris_now() + interval '24 hours' then
    raise exception 'Annulation impossible à moins de 24 h : contactez-nous.' using errcode = 'P0001';
  end if;
  update public.bookings set status = 'cancelled' where id = b.id returning * into b;
  return public._booking_json(b);
end $$;

-- Formulaire de contact / devis.
create or replace function public.create_contact_request(
  p_type text, p_name text, p_email text, p_phone text, p_message text,
  p_prestation text default null, p_hp text default null) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if coalesce(p_hp, '') <> '' then return json_build_object('ok', true); end if;
  if (select count(*) from public.contact_requests where lower(email) = v_email and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop de demandes. Réessayez plus tard.' using errcode = '54000';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Indiquez votre nom.' using errcode = '22023'; end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse e-mail invalide.' using errcode = '22023'; end if;
  if char_length(btrim(coalesce(p_message, ''))) < 10 then raise exception 'Votre message doit faire au moins 10 caractères.' using errcode = '22023'; end if;
  insert into public.contact_requests (type, name, email, phone, message, prestation_slug)
  values (coalesce(nullif(p_type, ''), 'information')::request_type, btrim(p_name), v_email, nullif(btrim(p_phone), ''), btrim(p_message), nullif(btrim(p_prestation), ''));
  return json_build_object('ok', true);
end $$;

-- ───────────────────────── Sécurité (RLS) ─────────────────────────
alter table public.admins enable row level security;
alter table public.service_settings enable row level security;
alter table public.availability_rules enable row level security;
alter table public.closures enable row level security;
alter table public.bookings enable row level security;
alter table public.contact_requests enable row level security;

create policy admins_self on public.admins for select using (user_id = auth.uid());

create policy admin_all_service_settings on public.service_settings for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_rules on public.availability_rules for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_closures on public.closures for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_bookings on public.bookings for all using (public.is_admin()) with check (public.is_admin());
create policy admin_all_requests on public.contact_requests for all using (public.is_admin()) with check (public.is_admin());

-- Aucun droit direct pour les visiteurs ; ils n'exécutent que les fonctions publiques.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.service_settings, public.availability_rules, public.closures,
  public.bookings, public.contact_requests to authenticated;
grant usage on all sequences in schema public to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function
  public.get_available_slots(text, date, date), public.get_service_settings(),
  public.create_booking(text, date, text, text, text, text, text, text),
  public.get_booking(text, text), public.lookup_booking(text, text),
  public.cancel_booking(text, text, text),
  public.create_contact_request(text, text, text, text, text, text, text)
  to anon, authenticated;

-- ===== 0002 =====
-- Données de départ. À ajuster dans l'espace admin (horaires, capacités, liens Revolut).

insert into public.service_settings (slug, bookable, slot_minutes, capacity) values
  ('coaching-fitness', true, 60, 1),
  ('handball-perform', true, 60, 1),
  ('cours-collectif',  true, 60, 12),
  ('handflow',         true, 60, 12),
  ('handpower',        true, 60, 12),
  ('handjoy',          true, 60, 12),
  ('harmony',          true, 60, 1),
  ('vitality',         true, 60, 1),
  ('ekohfit-up',       true, 60, 1)
on conflict (slug) do nothing;

-- Horaires provisoires (à confirmer avec la coach) : lundi–samedi 9 h–12 h et 14 h–18 h, dimanche fermé.
insert into public.availability_rules (weekday, start_time, end_time)
select d, s, e from generate_series(1, 6) d,
  (values ('09:00'::time, '12:00'::time), ('14:00'::time, '18:00'::time)) as h(s, e)
where not exists (select 1 from public.availability_rules);

-- ===== 0003 =====
-- EKOHFIT — fonctions réservées à l'administration (créer / déplacer une réservation à la main).
-- À exécuter après 0001 et 0002. Aucune ouverture publique : chaque fonction vérifie is_admin().

-- Réservation saisie par la coach (téléphone, sur place…). Elle peut sortir des horaires d'ouverture,
-- mais jamais doubler un créneau déjà pris.
create or replace function public.admin_create_booking(
  p_service text, p_date date, p_slot text, p_name text, p_email text,
  p_phone text default null, p_message text default null,
  p_status public.booking_status default 'confirmed',
  p_payment public.payment_status default 'unpaid')
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare s public.service_settings; t time; v_ref text; v_tok text; v_email text;
begin
  if not public.is_admin() then raise exception 'Accès refusé.' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Indiquez le nom du client.' using errcode = '22023'; end if;
  v_email := lower(btrim(coalesce(p_email, '')));
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Adresse e-mail invalide.' using errcode = '22023'; end if;
  select * into s from public.service_settings where slug = p_service;
  if not found then raise exception 'Prestation inconnue.' using errcode = '22023'; end if;
  begin t := p_slot::time; exception when others then raise exception 'Créneau invalide.' using errcode = '22023'; end;
  perform pg_advisory_xact_lock(hashtext(p_date::text || t::text));
  if public.slot_is_taken(p_date, t, p_service) then
    raise exception 'Ce créneau est déjà pris.' using errcode = 'P0001';
  end if;
  v_ref := public.gen_ref();
  v_tok := encode(gen_random_bytes(18), 'hex');
  insert into public.bookings (ref, access_token, service_slug, booking_date, slot, name, email, phone, message, status, payment_status, payment_url, paid_at)
  values (v_ref, v_tok, p_service, p_date, t, btrim(p_name), v_email, nullif(btrim(p_phone), ''), nullif(btrim(p_message), ''), p_status, p_payment, s.payment_url, case when p_payment = 'paid' then now() end);
  return json_build_object('ok', true, 'ref', v_ref);
end $$;

-- Déplacer une réservation existante vers un autre créneau (même contrôle anti-doublon).
create or replace function public.admin_move_booking(p_id uuid, p_date date, p_slot text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare b public.bookings; t time;
begin
  if not public.is_admin() then raise exception 'Accès refusé.' using errcode = '42501'; end if;
  select * into b from public.bookings where id = p_id;
  if not found then raise exception 'Réservation introuvable.' using errcode = 'P0002'; end if;
  begin t := p_slot::time; exception when others then raise exception 'Créneau invalide.' using errcode = '22023'; end;
  perform pg_advisory_xact_lock(hashtext(p_date::text || t::text));
  -- On ignore la réservation elle-même dans le test de disponibilité.
  if exists (
    select 1 from public.bookings x
    where x.id <> p_id and x.booking_date = p_date and x.slot = t and x.status <> 'cancelled'
      and (x.service_slug <> b.service_slug
           or (select count(*) from public.bookings y where y.id <> p_id and y.booking_date = p_date and y.slot = t
                 and y.status <> 'cancelled' and y.service_slug = b.service_slug)
              >= coalesce((select capacity from public.service_settings where slug = b.service_slug), 1))
  ) then
    raise exception 'Ce créneau est déjà pris.' using errcode = 'P0001';
  end if;
  update public.bookings set booking_date = p_date, slot = t where id = p_id;
  return json_build_object('ok', true);
end $$;

revoke all on function public.admin_create_booking(text, date, text, text, text, text, text, public.booking_status, public.payment_status) from public, anon;
revoke all on function public.admin_move_booking(uuid, date, text) from public, anon;
grant execute on function public.admin_create_booking(text, date, text, text, text, text, text, public.booking_status, public.payment_status) to authenticated;
grant execute on function public.admin_move_booking(uuid, date, text) to authenticated;

-- ===== Liens de paiement =====
-- EKOHFIT — liens de paiement Revolut par prestation.
-- À coller dans Supabase → SQL Editor → Run (peut être relancé sans risque).
-- Les réservations déjà créées gardent le lien qu'elles avaient à leur création.

update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/12341067-dd60-4d92-8192-276c1e256f2b' where slug = 'cours-collectif';   -- Séance en groupe (55 €)
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/525215c9-c7d1-4a2a-aadc-510c76bcc1aa' where slug = 'handball-perform';  -- Handball Perform
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/1af5d014-5610-42ac-adf3-4483a0ce5d59' where slug = 'coaching-fitness';   -- Coaching fitness
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/c35d8889-4c53-4dfe-b4b1-3efee7c68639' where slug = 'handflow';           -- HandFlow
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/cd7520d8-8285-4946-a9b3-e8494912213a' where slug = 'handpower';          -- HandPower
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/7b5be1b3-d3d4-47cf-8dd3-fa0cdda0f6a4' where slug = 'handjoy';            -- HandJoy
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/3ea8c54f-f1e8-49d4-b0af-b48baef9daed' where slug = 'ekohfit-up';         -- EKOHFIT'UP Découverte (300 €)
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/2e8a5dc6-04d4-4655-9642-5a0d47066784' where slug = 'vitality';            -- EKOHFIT Vitality
update public.service_settings set payment_url = 'https://checkout.revolut.com/pay/fd1e1ed8-0f76-472b-a410-448cbab7ce38' where slug = 'harmony';             -- EKOHFIT Harmony

select slug, payment_url from public.service_settings order by slug;  -- doit afficher 9 lignes, aucune vide
