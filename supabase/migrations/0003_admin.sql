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
