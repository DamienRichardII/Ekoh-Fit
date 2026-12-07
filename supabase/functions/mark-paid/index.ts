// Edge Function « mark-paid » — marque une réservation comme payée.
// Usage : POST { "ref": "EKO-XXXXXX" } avec l'en-tête  Authorization: Bearer <PAYMENT_WEBHOOK_SECRET>.
// Pensée pour être appelée par un automatisme (Make, Zapier, n8n) quand Revolut notifie un paiement,
// ou par un futur webhook Revolut. Passer payment_status à « paid » confirme aussi la réservation (trigger SQL).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("PAYMENT_WEBHOOK_SECRET");
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Forbidden", { status: 403 });
  const { ref } = await req.json().catch(() => ({}));
  if (typeof ref !== "string" || !/^EKO-[A-Z0-9]{6}$/.test(ref)) return new Response("Bad request", { status: 400 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await db.from("bookings").update({ payment_status: "paid" }).eq("ref", ref).neq("status", "cancelled").select("ref,status,payment_status").maybeSingle();
  if (error) return new Response(error.message, { status: 500 });
  if (!data) return new Response("Not found", { status: 404 });
  return Response.json(data);
});
