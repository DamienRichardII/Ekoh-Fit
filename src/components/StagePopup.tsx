"use client";
import { useEffect, useState } from "react";
import { CalendarDays, ArrowRight } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

const END = new Date("2027-02-06T00:00:00");
const KEY = "ekohfit-stage-popup";

/** Pop-up d’information sur le stage Handball Perform (une fois par session, masqué après le 5 février 2027). */
export function StagePopup() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (new Date() >= END) return;
    try { if (sessionStorage.getItem(KEY)) return; } catch { /* ignoré */ }
    const t = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(t);
  }, []);
  const close = () => {
    setOpen(false);
    try { sessionStorage.setItem(KEY, "1"); } catch { /* ignoré */ }
  };
  return (
    <Modal open={open} onClose={close} title="Stage Handball Perform">
      <p className="text-xs font-bold uppercase tracking-widest text-gold-dark">Stage · Places limitées</p>
      <h2 className="mt-1 pr-10 text-3xl sm:text-4xl">Stage Hand Perf : 7 jours pour passer un cap</h2>
      <p className="mt-4 flex items-center gap-2 text-lg font-semibold">
        <CalendarDays aria-hidden className="h-5 w-5 shrink-0 text-gold-dark" />
        Du samedi 30 janvier au vendredi 5 février 2027
      </p>
      <p className="mt-3 text-navy/80">Une semaine intense de handball avec la coach EKOHFIT : on travaille ta technique, on développe ton physique et on repart avec un vrai cap de progression.</p>
      <ul className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
        {["Dès 7 ans", "Technique & physique", "Encadrement par la coach EKOHFIT"].map((t) => <li key={t} className="rounded-pill bg-gold/20 px-3 py-1.5 text-navy">{t}</li>)}
      </ul>
      <p className="mt-4 text-sm font-semibold text-navy">Ne tarde pas : les places partent vite. Contacte-nous pour réserver la tienne.</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button href="/contact/?prestation=handball-perform" onClick={close}>Je réserve ma place <ArrowRight aria-hidden className="h-4 w-4" /></Button>
        <button type="button" onClick={close} className="min-h-12 rounded-pill px-6 text-sm font-bold text-navy ring-1 ring-navy/20 hover:bg-navy/10">Plus tard</button>
      </div>
    </Modal>
  );
}
