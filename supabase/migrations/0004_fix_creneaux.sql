-- EKOHFIT — correctif : un créneau « 23:00 » apparaissait (calcul d'heure qui repassait après minuit).
-- À coller dans Supabase → SQL Editor → Run. Sans danger, peut être relancé.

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
