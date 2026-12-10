-- EKOHFIT — envoi des e-mails : déclencheurs base de données → fonction « notify ».
-- Remplace les 3 « Database Webhooks » du tableau de bord par un seul collage.
--
-- AVANT DE LANCER : remplace  CHOISIS_UN_SECRET_LONG  (ligne ci-dessous) par ton secret
-- (30 caractères ou plus, lettres/chiffres). Le MÊME secret doit être dans les secrets de la
-- fonction « notify » sous le nom WEBHOOK_SECRET.
-- Peut être relancé sans risque.

create extension if not exists pg_net;

create or replace function public._notify_secret() returns text
language sql immutable as $$ select 'CHOISIS_UN_SECRET_LONG'::text $$;
revoke all on function public._notify_secret() from public, anon, authenticated;

create or replace function public.trg_notify() returns trigger
language plpgsql security definer set search_path = public, extensions, net as $$
declare payload jsonb;
begin
  payload := jsonb_build_object('type', TG_OP, 'table', TG_TABLE_NAME, 'record', to_jsonb(NEW),
                                'old_record', case when TG_OP = 'UPDATE' then to_jsonb(OLD) end);
  begin  -- un souci d'e-mail ne doit jamais bloquer une réservation
    perform net.http_post(
      url := 'https://xtfqqnnyswviteanlnhg.supabase.co/functions/v1/notify',
      body := payload,
      headers := jsonb_build_object('Content-Type', 'application/json',
                                    'Authorization', 'Bearer sb_publishable_YAaYpSyfKDs0m1-cT3j_gQ_kUWgMxoK',  -- clé publique du site (laisse la fonction joignable même avec « Verify JWT »)
                                    'x-webhook-secret', public._notify_secret()),
      timeout_milliseconds := 5000);
  exception when others then
    raise warning 'notify: %', sqlerrm;
  end;
  return NEW;
end $$;
revoke all on function public.trg_notify() from public, anon, authenticated;

drop trigger if exists notify_booking_insert on public.bookings;
create trigger notify_booking_insert after insert on public.bookings for each row execute function public.trg_notify();
drop trigger if exists notify_booking_update on public.bookings;
create trigger notify_booking_update after update on public.bookings for each row execute function public.trg_notify();
drop trigger if exists notify_contact_insert on public.contact_requests;
create trigger notify_contact_insert after insert on public.contact_requests for each row execute function public.trg_notify();
