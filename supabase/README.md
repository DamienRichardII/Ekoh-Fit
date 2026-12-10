# Backend Supabase — EKOHFIT

Ce dossier contient tout le backend : base de données sécurisée, réservations, demandes de contact,
paiement par lien Revolut et e-mails. Tant que les variables `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` ne sont pas renseignées,
les pages de réservation, de suivi et d’administration affichent « indisponible ».

## Ce que fait le backend

| Besoin du site | Comment |
|---|---|
| Réserver une séance | Créneaux calculés depuis les horaires, fermetures et réservations existantes. Pas de double réservation (verrou en base). La coach étant seule, un créneau pris par une prestation est bloqué pour les autres ; les séances de groupe ont un nombre de places. |
| Payer | Lien de paiement Revolut **par prestation**, proposé après la réservation (page de confirmation + e-mail). La réservation passe à « confirmée » dès que le paiement est marqué « payé ». |
| Suivre / annuler | Lien reçu par e-mail (code + jeton secret) ou page « Mon compte » (code + e-mail). Annulation possible jusqu'à 24 h avant. Aucun compte client à créer. |
| Contact / devis | Formulaire enregistré en base + e-mails (à la coach et au client). |
| Administration | `/admin/` : connexion e-mail + mot de passe, réservations, demandes, liens de paiement, places, horaires, jours fermés. |
| Sécurité | Les visiteurs n'ont **aucun accès direct** aux tables (RLS). Ils n'appellent que des fonctions qui valident tout (nom, e-mail, créneau, anti-spam, champ piège). Seuls les comptes listés dans `admins` voient les données. |

## Mise en route (≈ 20 minutes)

1. **Créer le projet** sur https://supabase.com (région : Europe, ex. Paris/Frankfurt).
2. **Créer la base** : *SQL Editor* → coller le contenu de `migrations/0001_schema.sql`, *Run*, puis `migrations/0002_seed.sql`, *Run*, puis `migrations/0003_admin.sql`, *Run* (création et déplacement de réservations par l’admin).
3. **Créer le compte admin** : *Authentication → Users → Add user* (e-mail + mot de passe, cocher « Auto confirm »). Puis, dans le SQL Editor :
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'EMAIL_DE_LA_COACH';
   ```
4. **Désactiver les inscriptions publiques** : *Authentication → Providers → Email → désactiver « Allow new users to sign up »* (seul le compte admin existe).
5. **Brancher le site** : *Project Settings → API* → copier **Project URL** et **anon public key**, puis dans Vercel
   (*Settings → Environment Variables*) ajouter `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`, et redéployer.
   En local : copier `.env.example` en `.env.local`.
6. **URL du site** : *Authentication → URL Configuration* → *Site URL* = l'adresse du site en production.
7. **Régler dans `/admin/`** : horaires (provisoires : lun–sam 9 h–12 h / 14 h–18 h), places par séance, durée, et **lien Revolut de chaque prestation**.

### Liens de paiement Revolut
Dans Revolut (Business : *Payer/Recevoir → Liens de paiement* ; ou lien Revolut.me), créez **un lien par prestation** avec le bon montant,
puis collez-le dans `/admin/` → *Prestations & paiement*. Le client le voit après sa réservation et dans l'e-mail.
Un lien fixe ne transmet pas la référence : le paiement se rapproche par montant, nom et date. Quand le paiement est reçu,
la coach passe la réservation en **« Payée »** dans `/admin/` (la réservation devient « Confirmée » et le client reçoit un e-mail).
Pour automatiser plus tard (Make, Zapier, n8n, webhook Revolut), la fonction `mark-paid` marque une réservation payée via un appel sécurisé.

### E-mails (Resend) — facultatif mais recommandé
1. Créer un compte https://resend.com, vérifier le domaine d'envoi, créer une clé API.
2. Installer la CLI Supabase puis, depuis ce dossier :
   ```bash
   supabase login
   supabase link --project-ref VOTRE_REF
   supabase secrets set RESEND_API_KEY=... NOTIFY_FROM="EKOHFIT <contact@votre-domaine.fr>" ADMIN_EMAIL=coach@exemple.fr \
     SITE_URL=https://votre-site.fr WEBHOOK_SECRET=$(openssl rand -hex 24) PAYMENT_WEBHOOK_SECRET=$(openssl rand -hex 24)
   supabase functions deploy notify --no-verify-jwt
   supabase functions deploy mark-paid --no-verify-jwt
   ```
3. *Database → Webhooks* : créer 3 webhooks vers `https://VOTRE_REF.supabase.co/functions/v1/notify`
   avec l'en-tête HTTP `x-webhook-secret: <WEBHOOK_SECRET>` :
   - table `bookings`, événement **Insert** ;
   - table `bookings`, événement **Update** ;
   - table `contact_requests`, événement **Insert**.

   Sans e-mails, tout fonctionne quand même : la coach voit les réservations et demandes dans `/admin/`.

### Appel `mark-paid` (automatisation)
```
POST https://VOTRE_REF.supabase.co/functions/v1/mark-paid
Authorization: Bearer <PAYMENT_WEBHOOK_SECRET>
Content-Type: application/json

{ "ref": "EKO-ABC123" }
```

## Fichiers
- `migrations/0001_schema.sql` — tables, règles de sécurité (RLS), fonctions publiques.
- `migrations/0002_seed.sql` — prestations, horaires provisoires.
- `migrations/0003_admin.sql` — fonctions réservées à l’admin (réservation manuelle, déplacement).
- `functions/notify` — e-mails (Resend). `functions/mark-paid` — marquer « payé » par API.
- `tests/smoke.sql` — test de fumée à lancer sur une base **de test** (jamais en production).

## Points à valider avec la coach
Horaires d'ouverture, durée et places de chaque séance, délai d'annulation (24 h), lien Revolut et montant de chaque prestation
(les tarifs « à partir de » doivent correspondre au lien), adresse e-mail de notification, mentions légales / RGPD (données : nom, e-mail, téléphone, message).
