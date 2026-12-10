"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { addDays, formatShort, startOfDay, toKey } from "@/lib/dates";
import { Button } from "../Button";
import { cn } from "@/lib/cn";
import { BookingDetail } from "./BookingDetail";
import { card, DAYS, Err, hhmm, PayBadge, StatusBadge, title, useBookings } from "./shared";

/** Vue semaine : qui vient quand, jour par jour. */
export function Agenda() {
  const { rows, error, reload } = useBookings();
  const [start, setStart] = useState<Date | null>(null);
  const [closed, setClosed] = useState<Record<string, string | null>>({});
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { const t = startOfDay(); setStart(addDays(t, -((t.getDay() + 6) % 7))); }, []);
  const loadClosures = useCallback(async () => {
    if (!start) return;
    const { data } = await supabase().from("closures").select("*").gte("day", toKey(start)).lte("day", toKey(addDays(start, 6)));
    setClosed(Object.fromEntries(((data ?? []) as { day: string; reason: string | null }[]).map((c) => [c.day, c.reason])));
  }, [start]);
  useEffect(() => { void loadClosures(); }, [loadClosures]);
  if (!rows || !start) return <p>Chargement…</p>;

  const week = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const today = toKey(new Date());
  const selected = rows.find((b) => b.id === sel) ?? null;
  const end = addDays(start, 6);
  return (
    <div>
      <Err msg={error} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl">Semaine du {formatShort(start)} au {formatShort(end)}</h3>
        <div className="flex gap-2">
          <Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setStart(addDays(start, -7))}>← Précédente</Button>
          <Button variant="outline-dark" className="!px-4 !py-2" onClick={() => { const t = startOfDay(); setStart(addDays(t, -((t.getDay() + 6) % 7))); }}>Aujourd’hui</Button>
          <Button variant="outline-dark" className="!px-4 !py-2" onClick={() => setStart(addDays(start, 7))}>Suivante →</Button>
        </div>
      </div>
      <ul className="grid gap-3 xl:grid-cols-2">
        {week.map((d) => {
          const k = toKey(d);
          const items = rows.filter((b) => b.booking_date === k && b.status !== "cancelled").sort((a, b) => a.slot.localeCompare(b.slot));
          return (
            <li key={k} className={cn(card, k === today && "ring-2 ring-gold", k in closed && "bg-navy/5")}>
              <p className="font-bold">{DAYS[d.getDay()]} {formatShort(d)}{k === today && " · aujourd’hui"}{k in closed && <span className="ml-2 rounded-pill bg-navy px-2 py-0.5 text-xs text-offwhite">Fermé{closed[k] ? ` — ${closed[k]}` : ""}</span>}</p>
              {items.length === 0 ? <p className="mt-1 text-sm text-navy/60">Aucune séance.</p> : (
                <ul className="mt-2 divide-y divide-navy/10">
                  {items.map((b) => (
                    <li key={b.id}><button type="button" onClick={() => setSel(b.id)} className="flex w-full flex-wrap items-center justify-between gap-2 py-2 text-left text-sm hover:bg-gold/10">
                      <span><strong>{hhmm(b.slot)}</strong> · {b.name}<br /><span className="text-navy/70">{title(b.service_slug)}</span></span>
                      <span className="flex gap-1.5"><StatusBadge s={b.status} /><PayBadge s={b.payment_status} /></span>
                    </button></li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <BookingDetail booking={selected} onClose={() => setSel(null)} onChanged={() => void reload()} />
    </div>
  );
}
