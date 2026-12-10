"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { getAvailableSlots, paymentLabel, statusLabel } from "@/lib/api";
import { formatLong, fromKey, toKey } from "@/lib/dates";
import { services } from "@/data/services";
import { Button } from "../Button";
import { Modal } from "../Modal";
import { cn } from "@/lib/cn";
import { BookingDetail } from "./BookingDetail";
import { card, downloadCSV, Err, Field, hhmm, Kpi, PayBadge, StatusBadge, title, useBookings, type BStatus, type PStatus } from "./shared";

export function Bookings() {
  const { rows, error, reload } = useBookings();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<BStatus | "all">("all");
  const [pay, setPay] = useState<PStatus | "all">("all");
  const [svc, setSvc] = useState("all");
  const [period, setPeriod] = useState<"upcoming" | "past" | "all">("upcoming");
  const [sel, setSel] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const today = toKey(new Date());
  const shown = useMemo(() => {
    if (!rows) return [];
    const n = q.trim().toLowerCase();
    const out = rows.filter((b) =>
      (status === "all" || b.status === status) && (pay === "all" || b.payment_status === pay) && (svc === "all" || b.service_slug === svc) &&
      (period === "all" || (period === "upcoming" ? b.booking_date >= today : b.booking_date < today)) &&
      (!n || `${b.name} ${b.email} ${b.ref} ${b.phone ?? ""}`.toLowerCase().includes(n)));
    return out.sort((a, b) => period === "past" ? (b.booking_date + b.slot).localeCompare(a.booking_date + a.slot) : (a.booking_date + a.slot).localeCompare(b.booking_date + b.slot));
  }, [rows, q, status, pay, svc, period, today]);
  if (!rows) return <p>Chargement…</p>;
  const selected = rows.find((b) => b.id === sel) ?? null;
  const exportCsv = () => downloadCSV(`reservations-ekohfit-${today}.csv`,
    ["Référence", "Date", "Heure", "Prestation", "Nom", "E-mail", "Téléphone", "Statut", "Paiement", "Message", "Note interne", "Créée le"],
    shown.map((b) => [b.ref, b.booking_date, hhmm(b.slot), title(b.service_slug), b.name, b.email, b.phone, statusLabel[b.status], paymentLabel[b.payment_status], b.message, b.admin_note, b.created_at.slice(0, 16).replace("T", " ")]));

  return (
    <div>
      <Err msg={error} />
      <div className="mb-4 grid grid-cols-3 gap-3">
        <Kpi label="À confirmer" value={rows.filter((b) => b.status === "pending").length} />
        <Kpi label="À venir" value={rows.filter((b) => b.booking_date >= today && b.status !== "cancelled").length} />
        <Kpi label="Non payées" value={rows.filter((b) => b.payment_status === "unpaid" && b.status !== "cancelled").length} />
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Recherche" className="min-w-[12rem] flex-1"><input className="field normal-case" type="search" placeholder="Nom, e-mail, code, téléphone…" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <Field label="Période"><select className="field !w-auto" value={period} onChange={(e) => setPeriod(e.target.value as typeof period)}><option value="upcoming">À venir</option><option value="past">Passées</option><option value="all">Toutes</option></select></Field>
        <Field label="Statut"><select className="field !w-auto" value={status} onChange={(e) => setStatus(e.target.value as BStatus | "all")}><option value="all">Tous</option>{Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Paiement"><select className="field !w-auto" value={pay} onChange={(e) => setPay(e.target.value as PStatus | "all")}><option value="all">Tous</option>{Object.entries(paymentLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Prestation"><select className="field !w-auto" value={svc} onChange={(e) => setSvc(e.target.value)}><option value="all">Toutes</option>{services.filter((s) => !s.quote).map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button variant="navy" onClick={() => setCreating(true)}>+ Nouvelle réservation</Button>
        <Button variant="outline-dark" onClick={exportCsv} disabled={shown.length === 0}>Exporter en CSV ({shown.length})</Button>
      </div>
      {shown.length === 0 && <p className={card}>Aucune réservation.</p>}
      <ul className="grid gap-2">
        {shown.map((b) => (
          <li key={b.id}><button type="button" onClick={() => setSel(b.id)} className={cn(card, "flex w-full flex-wrap items-center justify-between gap-2 text-left hover:border-navy/40", b.status === "cancelled" && "opacity-60")}>
            <span><span className="block font-bold">{formatLong(fromKey(b.booking_date))} · {hhmm(b.slot)}</span><span className="block text-sm">{b.name} — {title(b.service_slug)} <span className="text-navy/60">· {b.ref}</span></span></span>
            <span className="flex gap-1.5"><StatusBadge s={b.status} /><PayBadge s={b.payment_status} /></span>
          </button></li>
        ))}
      </ul>
      <BookingDetail booking={selected} onClose={() => setSel(null)} onChanged={() => void reload()} />
      <CreateModal open={creating} onClose={() => setCreating(false)} onCreated={() => { setCreating(false); void reload(); }} />
    </div>
  );
}

function CreateModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  return <Modal open={open} onClose={onClose} title="Nouvelle réservation">{open && <CreateForm onCreated={onCreated} />}</Modal>;
}

function CreateForm({ onCreated }: { onCreated: () => void }) {
  const bookable = services.filter((s) => !s.quote);
  const [service, setService] = useState(bookable[0].slug);
  const [date, setDate] = useState(toKey(new Date()));
  const [time, setTime] = useState("10:00");
  const [free, setFree] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!date) return;
    let off = false;
    getAvailableSlots(service, date, date).then((r) => { if (!off) setFree(r[date] ?? []); }).catch(() => { if (!off) setFree([]); });
    return () => { off = true; };
  }, [service, date]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setBusy(true); setError(null);
    const { error } = await supabase().rpc("admin_create_booking", {
      p_service: service, p_date: date, p_slot: time, p_name: String(f.get("name")), p_email: String(f.get("email")),
      p_phone: String(f.get("phone") || "") || null, p_message: String(f.get("message") || "") || null,
      p_status: String(f.get("status")), p_payment: String(f.get("payment")),
    });
    setBusy(false);
    if (error) setError(error.message); else onCreated();
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <h2 className="pr-12 text-3xl">Nouvelle réservation</h2>
      <p className="text-sm text-navy/75">Pour un client qui réserve par téléphone ou sur place. Le créneau ne peut pas être déjà pris.</p>
      <Field label="Prestation"><select className="field" value={service} onChange={(e) => setService(e.target.value)}>{bookable.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select></Field>
      <div className="flex flex-wrap gap-3">
        <Field label="Date"><input type="date" required className="field !w-auto" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Heure"><input type="time" required className="field !w-auto" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">{free.length === 0 ? <span className="text-xs">Aucun créneau libre dans les horaires ce jour-là.</span> : free.map((s) => <button key={s} type="button" onClick={() => setTime(s)} className={`min-h-9 rounded-lg border-2 px-3 text-sm font-bold ${time === s ? "border-navy bg-navy text-gold" : "border-navy/20"}`}>{s}</button>)}</div>
      <Field label="Nom du client"><input name="name" required minLength={2} className="field normal-case" /></Field>
      <Field label="E-mail"><input name="email" type="email" required className="field normal-case" /></Field>
      <Field label="Téléphone (facultatif)"><input name="phone" type="tel" className="field normal-case" /></Field>
      <Field label="Message / précisions (facultatif)"><textarea name="message" rows={2} className="field normal-case" /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Statut"><select name="status" className="field" defaultValue="confirmed">{Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Paiement"><select name="payment" className="field" defaultValue="unpaid">{Object.entries(paymentLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
      <Err msg={error} />
      <Button type="submit" disabled={busy}>{busy ? "Création…" : "Créer la réservation"}</Button>
    </form>
  );
}
