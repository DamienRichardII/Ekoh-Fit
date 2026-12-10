"use client";
import { useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatLong, fromKey } from "@/lib/dates";
import { Button } from "../Button";
import { cn } from "@/lib/cn";
import { BookingDetail } from "./BookingDetail";
import { card, downloadCSV, Err, errText, Field, hhmm, StatusBadge, title, useBookings, type Booking } from "./shared";

interface Client { email: string; name: string; phone: string | null; list: Booking[] }

/** Fichier clients : regroupé par adresse e-mail à partir des réservations (aucun compte client n’existe). */
export function Clients() {
  const { rows, error, setError, reload } = useBookings();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [confirmErase, setConfirmErase] = useState<string | null>(null);

  const clients = useMemo<Client[]>(() => {
    const map = new Map<string, Client>();
    for (const b of rows ?? []) { // rows est trié du plus récent au plus ancien
      const k = b.email.toLowerCase();
      const c = map.get(k) ?? { email: k, name: b.name, phone: b.phone, list: [] };
      c.list.push(b); c.phone ??= b.phone; map.set(k, c);
    }
    return [...map.values()].sort((a, b) => (b.list[0].booking_date).localeCompare(a.list[0].booking_date));
  }, [rows]);
  if (!rows) return <p>Chargement…</p>;
  const n = q.trim().toLowerCase();
  const shown = clients.filter((c) => !n || `${c.name} ${c.email} ${c.phone ?? ""}`.toLowerCase().includes(n));
  const selected = rows.find((b) => b.id === sel) ?? null;

  const erase = async (email: string) => {
    const a = await supabase().from("bookings").delete().eq("email", email);
    const b = await supabase().from("contact_requests").delete().eq("email", email);
    const e = errText(a.error ?? b.error); setError(e);
    if (!e) { setConfirmErase(null); setOpen(null); await reload(); }
  };
  const exportCsv = () => downloadCSV(`clients-ekohfit-${new Date().toISOString().slice(0, 10)}.csv`,
    ["Nom", "E-mail", "Téléphone", "Réservations", "Dernière séance"],
    shown.map((c) => [c.name, c.email, c.phone, c.list.filter((b) => b.status !== "cancelled").length, c.list[0].booking_date]));

  return (
    <div>
      <Err msg={error} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Recherche" className="min-w-[12rem] flex-1"><input className="field normal-case" type="search" placeholder="Nom, e-mail, téléphone…" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <Button variant="outline-dark" onClick={exportCsv} disabled={shown.length === 0}>Exporter en CSV ({shown.length})</Button>
      </div>
      {shown.length === 0 && <p className={card}>Aucun client.</p>}
      <ul className="grid gap-2">
        {shown.map((c) => {
          const done = c.list.filter((b) => b.status !== "cancelled").length;
          return (
            <li key={c.email} className={card}>
              <button type="button" aria-expanded={open === c.email} onClick={() => setOpen(open === c.email ? null : c.email)} className="flex w-full flex-wrap items-center justify-between gap-2 text-left">
                <span><span className="block font-bold">{c.name}</span><span className="block text-sm text-navy/70">{c.email}{c.phone ? ` · ${c.phone}` : ""}</span></span>
                <span className="text-sm font-bold">{done} séance{done > 1 ? "s" : ""} · dernière : {fromKey(c.list[0].booking_date).toLocaleDateString("fr-FR")}</span>
              </button>
              {open === c.email && (
                <div className="mt-3 border-t border-navy/10 pt-3">
                  <p className="mb-2 flex flex-wrap gap-3 text-sm"><a className="font-bold underline" href={`mailto:${c.email}`}>Écrire</a>{c.phone && <a className="font-bold underline" href={`tel:${c.phone.replace(/\s/g, "")}`}>Appeler</a>}</p>
                  <ul className="divide-y divide-navy/10">
                    {c.list.map((b) => <li key={b.id}><button type="button" onClick={() => setSel(b.id)} className={cn("flex w-full flex-wrap items-center justify-between gap-2 py-2 text-left text-sm hover:bg-gold/10", b.status === "cancelled" && "opacity-60")}><span>{formatLong(fromKey(b.booking_date))} · {hhmm(b.slot)} — {title(b.service_slug)}</span><StatusBadge s={b.status} /></button></li>)}
                  </ul>
                  <div className="mt-3">
                    {confirmErase === c.email ? (
                      <div className="flex flex-wrap items-center gap-3"><p className="text-sm font-bold">Effacer définitivement toutes les données de ce client (réservations et messages) ?</p>
                        <Button variant="navy" className="!px-4 !py-2" onClick={() => void erase(c.email)}>Oui, effacer</Button><Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setConfirmErase(null)}>Non</Button></div>
                    ) : <button type="button" className="min-h-11 text-sm font-bold text-red-800 underline" onClick={() => setConfirmErase(c.email)}>Effacer les données de ce client (RGPD)</button>}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <BookingDetail booking={selected} onClose={() => setSel(null)} onChanged={() => void reload()} />
    </div>
  );
}
