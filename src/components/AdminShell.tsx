"use client";
import { useEffect, useState, type ReactNode } from "react";
import { SectionHeading } from "./SectionHeading";
import { cn } from "@/lib/cn";

const KEY = "ekohfit-admin-theme";

/** Enveloppe de l’espace privé : thème clair / nuit (choix mémorisé, sinon réglage du système). */
export function AdminShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "dark" || saved === "light") { setDark(saved === "dark"); return; }
    } catch { /* stockage indisponible */ }
    setDark(window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem(KEY, next ? "dark" : "light"); } catch { /* ignore */ }
  };
  return (
    <section className={cn("section-y", dark ? "admin-dark" : "on-light")}>
      <div className="container-x">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading as="h1" eyebrow="Espace privé" title="Administration" />
          <button type="button" onClick={toggle} aria-pressed={dark}
            className="admin-toggle inline-flex min-h-11 items-center gap-2 rounded-pill border-2 border-navy px-4 text-sm font-bold uppercase tracking-wide text-navy transition-colors duration-300 hover:bg-navy hover:text-offwhite">
            <span aria-hidden>{dark ? "☀" : "☾"}</span>{dark ? "Mode jour" : "Mode nuit"}
          </button>
        </div>
        {children}
      </div>
    </section>
  );
}
