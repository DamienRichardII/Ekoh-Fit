"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Building2 } from "lucide-react";
import { servicesByGroup, groupLabels, groupLeads, type Group } from "@/data/services";
import { ServiceCard } from "./ServiceCard";
import { cn } from "@/lib/cn";

const valid: Group[] = ["individuel", "collectif", "structures"];

export function ServicesFilter() {
  const [group, setGroup] = useState<Group | null>(null);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace("#", "") as Group;
      setGroup(valid.includes(h) ? h : null);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const go = (g: Group | null) => {
    setGroup(g);
    try { window.history.replaceState(null, "", g ? `#${g}` : window.location.pathname); } catch { /* ignoré */ }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!group) {
    return (
      <div>
        <ul className="grid gap-6 md:grid-cols-2">
          <li>
            <button type="button" onClick={() => go("individuel")}
              className="card-lift group flex min-h-[22rem] w-full flex-col items-center justify-between gap-6 rounded-card bg-navy p-8 text-center text-offwhite shadow-soft ring-1 ring-gold/30 sm:min-h-[26rem]">
              <Image src="/logo-ekohfit.png" alt="" width={900} height={854} aria-hidden className="h-auto w-44 sm:w-56" />
              <span>
                <span className="block font-display text-3xl font-bold uppercase text-gold sm:text-4xl">Coaching individuel</span>
                <span className="mt-2 block text-sm text-offwhite/80">Coaching fitness · Handball Perform</span>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-gold">Voir le parcours <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => go("collectif")}
              className="card-lift group flex min-h-[22rem] w-full flex-col items-center justify-between gap-6 rounded-card bg-gold-rich p-8 text-center text-navy shadow-soft sm:min-h-[26rem]">
              <Image src="/logo-navy.png" alt="" width={900} height={854} aria-hidden className="h-auto w-44 sm:w-56" />
              <span>
                <span className="block font-display text-3xl font-bold uppercase sm:text-4xl">Coaching collectif</span>
                <span className="mt-2 block text-sm text-navy/80">Séance en groupe · HandFlow · HandPower · HandJoy</span>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide">Voir le parcours <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </span>
            </button>
          </li>
        </ul>
        <button type="button" onClick={() => go("structures")}
          className="mt-6 flex min-h-14 w-full items-center justify-between gap-4 rounded-card border border-navy/15 bg-white px-6 py-4 text-left font-bold text-navy transition-colors hover:bg-navy/5">
          <span className="flex items-center gap-3"><Building2 aria-hidden className="h-5 w-5 text-gold-dark" />Vous êtes une entreprise ou un établissement ? Voir les programmes pour les structures</span>
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
        </button>
      </div>
    );
  }

  const list = servicesByGroup(group);
  return (
    <div>
      <button type="button" onClick={() => go(null)} className="link-u inline-flex min-h-11 items-center gap-2 font-bold">
        <ArrowLeft aria-hidden className="h-4 w-4" /> Choisir un autre parcours
      </button>
      <h2 className={cn("mt-3 text-4xl sm:text-5xl")}>{group === "structures" ? "Programmes pour les structures" : groupLabels[group]}</h2>
      <p className="mt-3 max-w-2xl text-navy/75">{groupLeads[group]}</p>
      <ul key={group} className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s, i) => (
          <li key={s.slug} className="panel-in" style={{ animationDelay: `${i * 60}ms` }}><ServiceCard service={s} /></li>
        ))}
      </ul>
    </div>
  );
}
