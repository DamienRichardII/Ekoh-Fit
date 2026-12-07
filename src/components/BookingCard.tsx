"use client";
import { useState } from "react";
import { CheckCircle2, CreditCard, XCircle } from "lucide-react";
import { getService } from "@/data/services";
import { formatLong, fromKey } from "@/lib/dates";
import { cancelBooking, paymentLabel, statusLabel, type BookingView } from "@/lib/api";
import { Button } from "./Button";
import { cn } from "@/lib/cn";

/** Détail d’une réservation (page de confirmation et « Mon compte ») : paiement Revolut et annulation. */
export function BookingCard({ booking, email, token, onChange }: { booking: BookingView; email?: string; token?: string; onChange: (b: BookingView) => void }) {
  const b = booking;
  const svc = getService(b.service);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const cancel = async () => {
    setBusy(true); setError(null);
    try { onChange(await cancelBooking(b.ref, email ?? "", token)); setConfirmCancel(false); }
    catch (e) { setError(e instanceof Error ? e.message : "Annulation impossible."); }
    finally { setBusy(false); }
  };
  const badge = (cls: string) => cn("inline-block rounded-pill px-2.5 py-1 text-xs font-bold", cls);
  return (
    <div className="rounded-card bg-white p-6 shadow-soft sm:p-8">
      <p className="flex items-center gap-2 font-display text-lg font-bold uppercase tracking-wide text-gold-dark">
        {b.status === "cancelled" ? <XCircle aria-hidden className="h-5 w-5" /> : <CheckCircle2 aria-hidden className="h-5 w-5" />} Référence {b.ref}
      </p>
      <h2 className="mt-2 text-3xl sm:text-4xl">{svc?.title ?? b.service}</h2>
      <dl className="mt-5 divide-y divide-navy/10 text-sm">
        {[["Date", formatLong(fromKey(b.date))], ["Créneau", b.slot], ["Tarif", `${svc?.price ?? "Sur devis"}${svc?.priceNote ? ` (${svc.priceNote})` : ""}`], ["Nom", b.name]].map(([k, v]) => (
          <div key={k} className="flex gap-4 py-3"><dt className="w-24 shrink-0 font-bold">{k}</dt><dd>{v}</dd></div>
        ))}
        <div className="flex flex-wrap items-center gap-2 py-3"><dt className="w-24 shrink-0 font-bold">Statut</dt>
          <dd className="flex flex-wrap gap-2">
            <span className={badge(b.status === "cancelled" ? "bg-red-100 text-red-900" : b.status === "confirmed" || b.status === "completed" ? "bg-gold text-navy" : "bg-navy/10 text-navy")}>{statusLabel[b.status]}</span>
            <span className={badge(b.payment_status === "paid" ? "bg-gold text-navy" : "bg-navy/10 text-navy")}>{paymentLabel[b.payment_status]}</span>
          </dd></div>
      </dl>

      {b.payment_url && (
        <div className="mt-6 rounded-lg bg-navy p-5 text-offwhite">
          <p className="flex items-center gap-2 font-bold"><CreditCard aria-hidden className="h-5 w-5 text-gold" /> Régler ma séance</p>
          <p className="mt-1 text-sm text-offwhite/85">Paiement sécurisé via Revolut (nouvel onglet). Indiquez la référence <strong>{b.ref}</strong> si le paiement le permet : votre réservation est confirmée dès réception.</p>
          <Button href={b.payment_url} className="mt-4">Payer en ligne</Button>
        </div>
      )}
      {!b.payment_url && b.payment_status === "unpaid" && b.status !== "cancelled" && (
        <p className="mt-6 rounded-lg bg-gold/25 p-4 text-sm font-medium">Le règlement se fait directement avec la coach. Nous vous contactons pour confirmer votre créneau.</p>
      )}
      {b.payment_status === "paid" && b.status !== "cancelled" && <p role="status" className="mt-6 rounded-lg bg-gold/25 p-4 text-sm font-semibold">Paiement reçu, merci ! Votre réservation est confirmée.</p>}

      {error && <p role="alert" className="err mt-4">{error}</p>}
      {b.can_cancel && (
        <div className="mt-6 border-t border-navy/10 pt-5">
          {!confirmCancel ? (
            <button type="button" onClick={() => setConfirmCancel(true)} className="min-h-11 text-sm font-bold underline">Annuler ma réservation</button>
          ) : (
            <div role="alertdialog" aria-label="Confirmer l’annulation" className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold">Confirmer l’annulation ?</p>
              <Button variant="navy" disabled={busy} onClick={cancel}>{busy ? "Annulation…" : "Oui, annuler"}</Button>
              <Button variant="outline-dark" onClick={() => setConfirmCancel(false)}>Non, garder</Button>
            </div>
          )}
          <p className="mt-2 text-xs text-navy/70">Annulation possible jusqu’à 24 h avant la séance.</p>
        </div>
      )}
      {!b.can_cancel && b.status !== "cancelled" && b.status !== "completed" && <p className="mt-6 text-xs text-navy/70">À moins de 24 h de la séance, contactez-nous pour toute modification.</p>}
    </div>
  );
}
