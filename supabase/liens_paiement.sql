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
