"use client";
import { useEffect, useState } from "react";
import { servicesByGroup, groupLabels, groupLeads, type Group } from "@/data/services";
import { ServiceCard } from "./ServiceCard";
import { cn } from "@/lib/cn";

const order: Group[] = ["individuel", "collectif", "structures"];

export function ServicesFilter() {
  const [group, setGroup] = useState<Group>("individuel");

  useEffect(() => {
    const h = window.location.hash.replace("#", "") as Group;
    if (order.includes(h)) setGroup(h);
  }, []);

  const choose = (g: Group) => {
    setGroup(g);
    try { window.history.replaceState(null, "", `#${g}`); } catch { /* ignoré */ }
  };
  const list = servicesByGroup(group);

  return (
    <div>
      <div role="group" aria-label="Type de prestation" className="flex flex-wrap gap-2">
        {order.map((g) => (
          <button key={g} type="button" aria-pressed={group === g} onClick={() => choose(g)}
            className={cn("min-h-12 rounded-pill px-6 text-sm font-bold uppercase tracking-wide transition-colors duration-300",
              group === g ? "bg-navy text-gold" : "bg-white text-navy ring-1 ring-navy/15 hover:bg-navy/10")}>
            {groupLabels[g]}
          </button>
        ))}
      </div>
      <p className="mt-4 max-w-2xl text-navy/75" role="status" aria-live="polite">{groupLeads[group]}</p>
      <ul key={group} className="mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s, i) => (
          <li key={s.slug} className="panel-in" style={{ animationDelay: `${i * 60}ms` }}><ServiceCard service={s} /></li>
        ))}
      </ul>
    </div>
  );
}
