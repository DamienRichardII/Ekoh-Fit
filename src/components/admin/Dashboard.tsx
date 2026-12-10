"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { addDays, formatLong, fromKey, toKey } from "@/lib/dates";
import { Button } from "../Button";
import { BookingDetail } from "./BookingDetail";
import { card, Err, hhmm, Kpi, patchBooking, PayBadge, StatusBadge, title, useBookings, type ContactReq } from "./shared";

export function Dashboard() {
  const { rows, error, setError, reload } = useBookings();
  const [newReq, setNewReq] = useState<ContactReq[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    void supabase().from("contact_requests").select("*").eq("status", "new").order("created_at", { ascending: false }).limit(50)
      .then(({ data }) => setNewReq((data ?? []) as ContactReq[]));
  }, []);
  if (!rows) return <p>Chargement…</p>;

  const today = toKey(new Date());
  const live = rows.filter((b) => b.status !== "cancelled");
  const upcoming = live.filter((b) => b.booking_date >= today && b.status !== "completed").sort((a, b) => (a.booking_date + a.slot).localeCompare(b.booking_date + b.slot));
  const pending = rows.filter((b) => b.status === "pending" && b.booking_date >= today).sort((a, b) => (a.booking_date + a.slot).localeCompare(b.booking_date + b.slot));
  const unpaid = live.filter((b) => b.payment_status === "unpaid" || b.payment_status === "pending");
  const week = toKey(addDays(new Date(), 7));
  const todays = upcoming.filter((b) => b.booking_date === today);
  const clients = new Set(rows.map((b) => b.email.toLowerCase())).size;

  // Activité des 14 derniers jours (réservations créées par jour)
  const days = Array.from({ length: 14 }, (_, i) => toKey(addDays(new Date(), i - 13)));
  const counts = days.map((d) => rows.filter((b) => b.created_at.slice(0, 10) === d).length);
  const max = Math.max(1, ...counts);

  const quick = async (id: string, f: Parameters<typeof patchBooking>[1]) => { const e = await patchBooking(id, f); setError(e); if (!e) await reload(); };
  const selected = rows.find((b) => b.id === sel) ?? null;
  const line = (b: (typeof rows)[number]) => `${b.name} — ${title(b.service_slug)}`;

  return (
    <div className="space-y-6">
      <Err msg={error} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Aujourd’hui" value={todays.length} hint="séance(s)" />
        <Kpi label="7 prochains jours" value={upcoming.filter((b) => b.booking_date <= week).length} hint="séance(s)" />
        <Kpi label="À confirmer" value={pending.length} />
        <Kpi label="Paiements en attente" value={unpaid.length} />
        <Kpi label="Nouvelles demandes" value={newReq ? newReq.length : "…"} />
        <Kpi label="Clients" value={clients} hint="adresses distinctes" />
        <Kpi label="Réservations" value={rows.length} hint="au total" />
        <Kpi label="Annulées" value={rows.filter((b) => b.status === "cancelled").length} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className={card} aria-labelledby="d-todo"><h3 id="d-todo" className="mb-3 text-2xl">À traiter</h3>
          {pending.length === 0 && unpaid.length === 0 && (newReq?.length ?? 0) === 0 && <p className="text-sm">Rien en attente. Tout est à jour.</p>}
          <ul className="divide-y divide-navy/10">
            {pending.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <button type="button" className="text-left underline" onClick={() => setSel(b.id)}><strong>{line(b)}</strong><br /><span className="text-navy/70">{formatLong(fromKey(b.booking_date))} · {hhmm(b.slot)}</span></button>
                <Button variant="navy" className="!px-3 !py-1.5 text-sm" onClick={() => void quick(b.id, { status: "confirmed" })}>Confirmer</Button>
              </li>))}
            {unpaid.filter((b) => b.booking_date < today || b.status === "confirmed").slice(0, 8).map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <button type="button" className="text-left underline" onClick={() => setSel(b.id)}><strong>{line(b)}</strong><br /><span className="text-navy/70">À encaisser · {formatLong(fromKey(b.booking_date))}</span></button>
                <Button variant="outline-dark" className="!px-3 !py-1.5 text-sm" onClick={() => void quick(b.id, { payment_status: "paid" })}>Marquer payée</Button>
              </li>))}
            {(newReq ?? []).slice(0, 5).map((r) => <li key={r.id} className="py-3 text-sm"><strong>Demande — {r.name}</strong><br /><span className="text-navy/70">{r.message.slice(0, 90)}{r.message.length > 90 ? "…" : ""}</span></li>)}
          </ul>
        </section>

        <section className={card} aria-labelledby="d-next"><h3 id="d-next" className="mb-3 text-2xl">Prochains rendez-vous</h3>
          {upcoming.length === 0 && <p className="text-sm">Aucun rendez-vous à venir.</p>}
          <ul className="divide-y divide-navy/10">
            {upcoming.slice(0, 8).map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <button type="button" className="text-left underline" onClick={() => setSel(b.id)}><strong>{line(b)}</strong><br /><span className="text-navy/70">{formatLong(fromKey(b.booking_date))} · {hhmm(b.slot)}</span></button>
                <span className="flex gap-1.5"><StatusBadge s={b.status} /><PayBadge s={b.payment_status} /></span>
              </li>))}
          </ul>
        </section>
      </div>

      <section className={card} aria-labelledby="d-act"><h3 id="d-act" className="mb-3 text-2xl">Réservations reçues (14 derniers jours)</h3>
        <div className="flex h-36 items-end gap-1.5" role="img" aria-label={`Réservations reçues par jour : ${counts.join(", ")}`}>
          {counts.map((c, i) => <div key={days[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${days[i]} : ${c}`}><span className="text-[10px] font-bold">{c || ""}</span><div className="w-full rounded-t bg-gold" style={{ height: `${Math.max(c ? 12 : 2, (c / max) * 80)}%` }} /></div>)}
        </div>
      </section>
      <BookingDetail booking={selected} onClose={() => setSel(null)} onChanged={() => void reload()} />
    </div>
  );
}
