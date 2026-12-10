// Edge Function « notify » — e-mails transactionnels via Resend.
// Déclenchée par des Database Webhooks (INSERT bookings / UPDATE bookings / INSERT contact_requests).
// Secrets requis : RESEND_API_KEY, NOTIFY_FROM, SITE_URL, WEBHOOK_SECRET.
// Tous les e-mails internes (nouvelle réservation, demande de contact…) vont à l'adresse pro ci-dessous ;
// elle est aussi l'adresse de réponse (reply-to) des e-mails envoyés aux clients.
const PRO_EMAIL = "contact@ekohfit.com";

const TITLES: Record<string, string> = {
  "coaching-fitness": "Coaching fitness",
  "handball-perform": "Handball Perform",
  "cours-collectif": "Séance en groupe",
  handflow: "HandFlow",
  handpower: "HandPower",
  handjoy: "HandJoy",
  harmony: "EKOHFIT Harmony",
  vitality: "EKOHFIT Vitality",
  "ekohfit-up": "EKOHFIT'UP — Découverte",
};

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const env = (k: string) => Deno.env.get(k) ?? "";

let lastSend = 0;
async function send(to: string, subject: string, html: string) {
  if (!to) return;
  // Resend limite le débit : on espace les envois d'un même déclenchement.
  const wait = lastSend + 700 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastSend = Date.now();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env("NOTIFY_FROM") || `EKOHFIT <${PRO_EMAIL}>`, to: [to], reply_to: PRO_EMAIL, subject, html }),
  });
  if (!res.ok) console.error("Resend", res.status, await res.text());
}

const frDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const wrap = (body: string) => `<div style="font-family:Arial,sans-serif;color:#0F1B28;max-width:560px;margin:auto;padding:24px;border-top:6px solid #D7B756">${body}<p style="margin-top:32px;font-size:12px;color:#667">EKOHFIT — Coaching sportif</p></div>`;
const row = (k: string, v: string) => `<tr><td style="padding:4px 12px 4px 0;font-weight:bold">${k}</td><td>${esc(v)}</td></tr>`;

function bookingSummary(b: Record<string, string>) {
  return `<table style="font-size:14px">${row("Référence", b.ref)}${row("Prestation", TITLES[b.service_slug] ?? b.service_slug)}${row("Date", frDate(b.booking_date))}${row("Créneau", String(b.slot).slice(0, 5))}</table>`;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== env("WEBHOOK_SECRET")) return new Response("Forbidden", { status: 403 });
  const { type, table, record: r, old_record: old } = await req.json();
  const site = env("SITE_URL").replace(/\/$/, "");
  const admin = PRO_EMAIL;

  if (table === "bookings" && type === "INSERT") {
    const track = `${site}/confirmation/?ref=${encodeURIComponent(r.ref)}&t=${encodeURIComponent(r.access_token)}`;
    const pay = r.payment_url
      ? `<p><a href="${esc(r.payment_url)}" style="background:#D7B756;color:#0F1B28;padding:12px 20px;text-decoration:none;font-weight:bold;border-radius:8px;display:inline-block">Payer en ligne (Revolut)</a></p><p style="font-size:13px">Indiquez votre référence <strong>${esc(r.ref)}</strong> lors du paiement.</p>`
      : "";
    await send(r.email, `Votre réservation EKOHFIT (${r.ref})`, wrap(`<h2>Merci ${esc(r.name)} !</h2><p>Votre demande de réservation est bien enregistrée.</p>${bookingSummary(r)}${pay}<p><a href="${esc(track)}">Suivre ma réservation</a></p>`));
    await send(admin, `Nouvelle réservation ${r.ref} — ${TITLES[r.service_slug] ?? r.service_slug}`, wrap(`<h2>Nouvelle réservation</h2>${bookingSummary(r)}<table style="font-size:14px">${row("Client", r.name)}${row("E-mail", r.email)}${row("Téléphone", r.phone ?? "—")}${row("Message", r.message ?? "—")}</table><p><a href="${esc(site)}/admin/">Ouvrir l'administration</a></p>`));
  } else if (table === "bookings" && type === "UPDATE") {
    if (r.payment_status === "paid" && old?.payment_status !== "paid") {
      await send(r.email, `Paiement reçu — réservation confirmée (${r.ref})`, wrap(`<h2>Paiement reçu, merci !</h2><p>Votre réservation est confirmée.</p>${bookingSummary(r)}`));
    } else if (r.status === "confirmed" && old?.status !== "confirmed") {
      await send(r.email, `Réservation confirmée (${r.ref})`, wrap(`<h2>Réservation confirmée</h2>${bookingSummary(r)}`));
    } else if (r.status === "cancelled" && old?.status !== "cancelled") {
      await send(r.email, `Réservation annulée (${r.ref})`, wrap(`<h2>Réservation annulée</h2>${bookingSummary(r)}<p>Pour toute question, répondez à cet e-mail ou contactez-nous.</p>`));
      await send(admin, `Annulation ${r.ref}`, wrap(`<h2>Réservation annulée</h2>${bookingSummary(r)}`));
    }
  } else if (table === "contact_requests" && type === "INSERT") {
    await send(admin, `Nouvelle demande (${r.type}) — ${r.name}`, wrap(`<h2>Nouvelle demande</h2><table style="font-size:14px">${row("Type", r.type)}${row("Nom", r.name)}${row("E-mail", r.email)}${row("Téléphone", r.phone ?? "—")}${row("Prestation", r.prestation_slug ?? "—")}</table><p style="white-space:pre-wrap">${esc(r.message)}</p>`));
    await send(r.email, "Nous avons bien reçu votre message", wrap(`<h2>Merci ${esc(r.name)} !</h2><p>Votre message a bien été transmis. Nous vous répondons rapidement.</p>`));
  }
  return new Response("ok");
});
