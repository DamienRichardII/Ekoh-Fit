"use client";
import { useEffect, useState } from "react";
import { demoAppointments, demoProfile, type DemoAppointment } from "@/data/demo";
import { getService } from "@/data/services";
import { addDays, formatLong, startOfDay } from "@/lib/dates";
import { Tabs } from "./Tabs";
import { Modal } from "./Modal";
import { DemoNotice } from "./DemoNotice";
import { Button } from "./Button";
import { cn } from "@/lib/cn";
import { backendEnabled } from "@/lib/config";
import { lookupBooking, type BookingView } from "@/lib/api";
import { BookingCard } from "./BookingCard";

const badge = (s: string) => cn("inline-block rounded-pill px-2.5 py-1 text-xs font-bold", s === "Confirmé" && "bg-gold text-navy", s === "En attente" && "bg-navy/10 text-navy", s === "Terminé" && "bg-navy text-offwhite", s === "Annulé" && "bg-red-100 text-red-900");

/** Retrouver une réservation avec son code et l’e-mail utilisé (pas de compte à créer). */
function LookupView() {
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

export function AccountView() {
  if (backendEnabled) return <LookupView />;
  return <DemoAccount />;
}

function DemoAccount() {
  const [today, setToday] = useState<Date | null>(null);
  const [sel, setSel] = useState<DemoAppointment | null>(null);
  useEffect(() => { setToday(startOfDay()); }, []);
  if (!today) return <div className="h-64" aria-hidden />;
  const mine = demoAppointments.filter((a) => a.client === "Client démo A");
  const upcoming = demoAppointments.filter((a) => a.dayOffset >= 0 && a.status !== "Annulé").slice(0, 3);
  const history = demoAppointments.filter((a) => a.dayOffset < 0);
  void mine;
  const list = (items: DemoAppointment[], empty: string) => items.length === 0 ? <p className="rounded-card bg-white p-6">{empty}</p> : (
    <ul className="grid gap-3">
      {items.map((a) => (
        <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-navy/10 bg-white p-4 shadow-soft">
          <div><p className="font-bold">{getService(a.service)?.title}</p><p className="text-sm text-navy/75">{formatLong(addDays(today, a.dayOffset))} · {a.time}</p></div>
          <div className="flex items-center gap-3"><span className={badge(a.status)}>{a.status}</span><Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setSel(a)}>Détails</Button></div>
        </li>
      ))}
    </ul>
  );
  return (
    <div>
      <DemoNotice className="mb-6">Espace client de démonstration : aucune connexion réelle, données entièrement fictives.</DemoNotice>
      <Tabs label="Espace client" tabs={[
        { id: "avenir", label: "À venir", content: list(upcoming, "Aucun rendez-vous à venir.") },
        { id: "histo", label: "Historique", content: list(history, "Aucun historique.") },
        { id: "profil", label: "Profil fictif", content: (
          <dl className="divide-y divide-navy/10 rounded-card border border-navy/10 bg-white p-2 text-sm shadow-soft">
            {Object.entries({ Nom: demoProfile.name, "E-mail": demoProfile.email, Téléphone: demoProfile.phone }).map(([k, v]) => <div key={k} className="flex gap-4 p-3"><dt className="w-28 font-bold">{k}</dt><dd>{v}</dd></div>)}
          </dl>) },
      ]} />
      <Modal open={!!sel} onClose={() => setSel(null)} title="Détails de la séance">
        {sel && <div><h2 className="pr-12 text-3xl">Détails de la séance</h2>
          <dl className="mt-4 space-y-2 text-sm"><div><dt className="font-bold">Prestation</dt><dd>{getService(sel.service)?.title}</dd></div><div><dt className="font-bold">Date</dt><dd>{formatLong(addDays(today, sel.dayOffset))} à {sel.time}</dd></div><div><dt className="font-bold">Statut</dt><dd><span className={badge(sel.status)}>{sel.status}</span></dd></div><div><dt className="font-bold">Référence fictive</dt><dd>{sel.id}</dd></div></dl>
          <p className="mt-4 text-xs text-navy/70">Donnée fictive de démonstration.</p></div>}
      </Modal>
    </div>
  );
}
