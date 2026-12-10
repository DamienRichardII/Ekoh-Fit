"use client";
import { useEffect, useState } from "react";
import { CalendarX } from "lucide-react";
import { Button } from "./Button";
import { BookingCard } from "./BookingCard";
import { getBooking, type BookingView } from "@/lib/api";

/** Suivi d’une réservation : lien reçu par e-mail (?ref=…&t=…). */
export function ConfirmationView() {
  const [b, setB] = useState<BookingView | null | undefined>(undefined);
  const [token, setToken] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ref = q.get("ref") ?? "", t = q.get("t") ?? "";
    setToken(t);
    if (!ref || !t) { setB(null); return; }
    getBooking(ref, t).then(setB).catch((e: Error) => { setError(e.message); setB(null); });
  }, []);
  if (b === undefined) return <div className="h-64" aria-hidden />;
  if (!b) {
    return (
      <div className="mx-auto max-w-xl rounded-card bg-white p-8 text-center shadow-soft">
        <CalendarX aria-hidden className="mx-auto h-12 w-12 text-navy/60" />
        <h1 className="mt-4 text-4xl">Réservation introuvable</h1>
        <p className="mt-3 text-navy/75">{error ?? "Ce lien est incomplet ou n’est plus valide. Retrouvez votre réservation avec son code et votre e-mail."}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row"><Button href="/mon-compte/">Retrouver ma réservation</Button><Button href="/reservation/" variant="outline-dark">Nouvelle réservation</Button></div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-2 text-4xl sm:text-5xl">{b.status === "cancelled" ? "Réservation annulée" : "Merci, c’est enregistré !"}</h1>
      {b.status !== "cancelled" && <p className="mb-6 text-navy/80">Un e-mail de confirmation vous a été envoyé. Conservez cette page ou votre code de réservation.</p>}
      <BookingCard booking={b} token={token} onChange={setB} />
      <div className="mt-6"><Button href="/" variant="outline-dark">Retour à l’accueil</Button></div>
    </div>
  );
}

