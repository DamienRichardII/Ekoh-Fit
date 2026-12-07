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
