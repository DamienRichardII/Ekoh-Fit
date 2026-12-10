"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getAvailableSlots, paymentLabel, statusLabel } from "@/lib/api";
import { formatLong, fromKey } from "@/lib/dates";
import { Modal } from "../Modal";
import { Button } from "../Button";
import { Err, Field, errText, hhmm, patchBooking, title, type Booking, type BStatus, type PStatus } from "./shared";

/** Fiche d’une réservation : statut, paiement, note, déplacement, liens, suppression. */
export function BookingDetail({ booking, onClose, onChanged }: { booking: Booking | null; onClose: () => void; onChanged: () => void }) {
  return (
    <Modal open={!!booking} onClose={onClose} title="Réservation">
      {booking && <Inner key={booking.id} b={booking} onClose={onClose} onChanged={onChanged} />}
    </Modal>
  );
}

function Inner({ b, onClose, onChanged }: { b: Booking; onClose: () => void; onChanged: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState(b.admin_note ?? "");
  const [moving, setMoving] = useState(false);
  const [date, setDate] = useState(b.booking_date);
  const [time, setTime] = useState(hhmm(b.slot));
  const [free, setFree] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!moving || !date) return;
    let off = false;
    getAvailableSlots(b.service_slug, date, date).then((r) => { if (!off) setFree(r[date] ?? []); }).catch(() => { if (!off) setFree([]); });
    return () => { off = true; };
  }, [moving, date, b.service_slug]);

  const patch = async (f: Partial<Booking>, ok?: string) => {
    setMsg(null); const e = await patchBooking(b.id, f); setError(e);
    if (!e) { setMsg(ok ?? "Enregistré"); onChanged(); }
  };
  const move = async () => {
    setMsg(null);
    const { error } = await supabase().rpc("admin_move_booking", { p_id: b.id, p_date: date, p_slot: time });
    setError(error ? error.message : null);
    if (!error) { setMsg("Réservation déplacée"); setMoving(false); onChanged(); }
  };
  const remove = async () => {
    const { error } = await supabase().from("bookings").delete().eq("id", b.id);
    setError(errText(error)); if (!error) { onChanged(); onClose(); }
  };
  const copy = async (text: string, ok: string) => {
    try { await navigator.clipboard.writeText(text); setMsg(ok); } catch { setError("Copie impossible : sélectionnez le texte manuellement."); }
  };
  const track = `${window.location.origin}/confirmation/?ref=${encodeURIComponent(b.ref)}&t=${encodeURIComponent(b.access_token)}`;
  const mail = `mailto:${b.email}?subject=${encodeURIComponent(`Votre réservation EKOHFIT ${b.ref}`)}&body=${encodeURIComponent(`Bonjour ${b.name},\n\nConcernant votre séance « ${title(b.service_slug)} » du ${formatLong(fromKey(b.booking_date))} à ${hhmm(b.slot)} :\n\n`)}`;

  return (
    <div>
      <h2 className="pr-12 text-3xl">{title(b.service_slug)}</h2>
      <p className="mt-1 text-sm text-navy/70">{b.ref} · créée le {new Date(b.created_at).toLocaleString("fr-FR")}</p>
      <p className="mt-3 font-bold">{formatLong(fromKey(b.booking_date))} · {hhmm(b.slot)}</p>
      <p className="mt-2 text-sm"><strong>{b.name}</strong><br /><a className="underline" href={mail}>{b.email}</a>{b.phone && <> · <a className="underline" href={`tel:${b.phone.replace(/\s/g, "")}`}>{b.phone}</a></>}</p>
      {b.message && <p className="mt-2 rounded-lg bg-white p-3 text-sm">« {b.message} »</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Statut"><select className="field" value={b.status} onChange={(e) => void patch({ status: e.target.value as BStatus })}>{Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Paiement"><select className="field" value={b.payment_status} onChange={(e) => void patch({ payment_status: e.target.value as PStatus })}>{Object.entries(paymentLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
      <Field label="Note interne" className="mt-3"><textarea className="field normal-case" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="mt-2"><Button variant="navy" className="!px-4 !py-2" disabled={note === (b.admin_note ?? "")} onClick={() => void patch({ admin_note: note.trim() || null })}>Enregistrer la note</Button></div>

      {moving ? (
        <div className="mt-5 rounded-lg border border-navy/15 bg-white p-3">
          <p className="mb-2 text-sm font-bold">Déplacer la séance</p>
          <div className="flex flex-wrap items-end gap-3">
            <Field label="Date"><input type="date" className="field !w-auto" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Heure"><input type="time" className="field !w-auto" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          </div>
          <p className="mt-2 text-xs text-navy/70">Créneaux libres ce jour-là :</p>
          <div className="mt-1 flex flex-wrap gap-2">{free.length === 0 ? <span className="text-xs">aucun dans les horaires (vous pouvez tout de même saisir une heure)</span> : free.map((s) => <button key={s} type="button" onClick={() => setTime(s)} className={`min-h-9 rounded-lg border-2 px-3 text-sm font-bold ${time === s ? "border-navy bg-navy text-gold" : "border-navy/20"}`}>{s}</button>)}</div>
          <div className="mt-3 flex gap-3"><Button variant="navy" className="!px-4 !py-2" onClick={move}>Confirmer le déplacement</Button><Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setMoving(false)}>Annuler</Button></div>
        </div>
      ) : <div className="mt-4"><Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setMoving(true)}>Déplacer / changer l’horaire</Button></div>}

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <a className="inline-flex min-h-11 items-center rounded-lg bg-white px-3 font-bold underline" href={mail}>Écrire au client</a>
        <button type="button" className="min-h-11 rounded-lg bg-white px-3 font-bold underline" onClick={() => void copy(track, "Lien de suivi copié")}>Copier le lien de suivi</button>
        {b.payment_url && <button type="button" className="min-h-11 rounded-lg bg-white px-3 font-bold underline" onClick={() => void copy(b.payment_url!, "Lien de paiement copié")}>Copier le lien de paiement</button>}
      </div>

      <Err msg={error} />
      {msg && <p role="status" className="mt-3 text-sm font-bold text-gold-dark">{msg}</p>}

      <div className="mt-5 border-t border-navy/10 pt-4">
        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-3"><p className="text-sm font-bold">Supprimer définitivement cette réservation ? Action irréversible.</p>
            <Button variant="navy" className="!px-4 !py-2" onClick={remove}>Oui, supprimer</Button><Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setConfirmDelete(false)}>Non</Button></div>
        ) : <button type="button" className="min-h-11 text-sm font-bold text-red-800 underline" onClick={() => setConfirmDelete(true)}>Supprimer définitivement</button>}
      </div>
    </div>
  );
}
