"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { formatLong, fromKey } from "@/lib/dates";
import { Button } from "../Button";
import { cn } from "@/lib/cn";
import { card, DAYS, Err, errText, Field } from "./shared";

interface Rule { id: number; weekday: number; start_time: string; end_time: string; slot_minutes: number; active: boolean }
interface Closure { day: string; reason: string | null }

export function Hours() {
  const [rules, setRules] = useState<Rule[] | null>(null);
  const [closures, setClosures] = useState<Closure[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const [r, c] = await Promise.all([
      supabase().from("availability_rules").select("*").order("weekday").order("start_time"),
      supabase().from("closures").select("*").order("day"),
    ]);
    setError(errText(r.error ?? c.error)); setRules((r.data ?? []) as Rule[]); setClosures((c.data ?? []) as Closure[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await p; setError(errText(error)); if (!error) await load(); };
  const addRule = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    void run(supabase().from("availability_rules").insert({ weekday: Number(f.get("weekday")), start_time: String(f.get("start")), end_time: String(f.get("end")) }));
  };
  const addClosure = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    void run(supabase().from("closures").upsert({ day: String(f.get("day")), reason: String(f.get("reason") || "") || null }));
  };
  if (!rules) return <p>Chargement…</p>;
  return (
    <div className="space-y-8"><Err msg={error} />
      <section aria-labelledby="h-rules"><h3 id="h-rules" className="mb-3 text-2xl">Horaires hebdomadaires</h3>
        <ul className="grid gap-2">
          {rules.map((r) => (
            <li key={r.id} className={cn(card, "flex flex-wrap items-center justify-between gap-3 !py-3", !r.active && "opacity-60")}>
              <span className="font-bold">{DAYS[r.weekday]} · {r.start_time.slice(0, 5)} – {r.end_time.slice(0, 5)}</span>
              <span className="flex items-center gap-3">
                <label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-5 w-5 accent-navy" checked={r.active} onChange={(e) => run(supabase().from("availability_rules").update({ active: e.target.checked }).eq("id", r.id))} /> Actif</label>
                <button type="button" className="min-h-11 text-sm font-bold underline" onClick={() => run(supabase().from("availability_rules").delete().eq("id", r.id))}>Supprimer</button>
              </span>
            </li>
          ))}
        </ul>
        <form onSubmit={addRule} className={cn(card, "mt-3 flex flex-wrap items-end gap-3")}>
          <Field label="Jour"><select name="weekday" className="field !w-auto" defaultValue="1">{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>
          <Field label="De"><input name="start" type="time" required defaultValue="09:00" className="field !w-auto" /></Field>
          <Field label="À"><input name="end" type="time" required defaultValue="12:00" className="field !w-auto" /></Field>
          <Button type="submit" variant="navy">Ajouter une plage</Button>
        </form>
      </section>
      <section aria-labelledby="h-clos"><h3 id="h-clos" className="mb-3 text-2xl">Jours fermés</h3>
        <ul className="grid gap-2">
          {closures.length === 0 && <li className={card}>Aucun jour fermé.</li>}
          {closures.map((c) => (
            <li key={c.day} className={cn(card, "flex flex-wrap items-center justify-between gap-3 !py-3")}>
              <span className="font-bold">{formatLong(fromKey(c.day))}{c.reason ? ` — ${c.reason}` : ""}</span>
              <button type="button" className="min-h-11 text-sm font-bold underline" onClick={() => run(supabase().from("closures").delete().eq("day", c.day))}>Supprimer</button>
            </li>
          ))}
        </ul>
        <form onSubmit={addClosure} className={cn(card, "mt-3 flex flex-wrap items-end gap-3")}>
          <Field label="Date"><input name="day" type="date" required className="field !w-auto" /></Field>
          <Field label="Motif (facultatif)"><input name="reason" className="field normal-case" maxLength={80} /></Field>
          <Button type="submit" variant="navy">Fermer ce jour</Button>
        </form>
      </section>
    </div>
  );
}

