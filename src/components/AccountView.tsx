"use client";
import { useState } from "react";
import { Button } from "./Button";
import { lookupBooking, type BookingView } from "@/lib/api";
import { BookingCard } from "./BookingCard";

/** Retrouver une réservation avec son code et l’e-mail utilisé (pas de compte à créer). */
export function AccountView() {
  const [ref, setRef] = useState("");
  const [email, setEmail] = useState("");
  const [b, setB] = useState<BookingView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null); setB(null);
    try {
      const r = await lookupBooking(ref.trim(), email.trim());
      if (!r) setError("Aucune réservation ne correspond à ce code et à cet e-mail.");
      setB(r);
    } catch (err) { setError(err instanceof Error ? err.message : "Recherche impossible."); }
    finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-xl">
      <p className="mb-6 text-navy/80">Pas besoin de compte : saisissez le code reçu par e-mail (ex. EKO-ABC123) et l’adresse utilisée pour réserver.</p>
      <form onSubmit={submit} className="space-y-4 rounded-card border border-navy/10 bg-white p-5 shadow-soft sm:p-7">
        <div><label htmlFor="l-ref" className="mb-1.5 block text-sm font-bold">Code de réservation</label><input id="l-ref" required className="field uppercase" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="EKO-XXXXXX" autoComplete="off" /></div>
        <div><label htmlFor="l-email" className="mb-1.5 block text-sm font-bold">E-mail</label><input id="l-email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        {error && <p role="alert" className="err">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Recherche…" : "Retrouver ma réservation"}</Button>
      </form>
      {b && <div className="mt-6"><BookingCard booking={b} email={email.trim()} onChange={setB} /></div>}
    </div>
  );
}

