"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { services } from "@/data/services";
import { Button } from "../Button";
import { card, Err, errText, Field, title } from "./shared";

interface Setting { slug: string; bookable: boolean; slot_minutes: number; capacity: number; payment_url: string | null }

export function Services() {
  const [rows, setRows] = useState<Setting[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    void (async () => {
      const { data, error } = await supabase().from("service_settings").select("*");
      setError(errText(error));
      const map = new Map(((data ?? []) as Setting[]).map((s) => [s.slug, s]));
      setRows(services.map((s) => map.get(s.slug) ?? { slug: s.slug, bookable: true, slot_minutes: 60, capacity: 1, payment_url: null }));
    })();
  }, []);
  if (!rows) return <p>Chargement…</p>;
  const set = (slug: string, f: Partial<Setting>) => setRows((r) => r && r.map((x) => (x.slug === slug ? { ...x, ...f } : x)));
  const save = async (s: Setting) => {
    setSaved(null);
    const url = (s.payment_url ?? "").trim();
    if (url && !/^https:\/\//i.test(url)) { setError("Le lien de paiement doit commencer par https://"); return; }
    const { error } = await supabase().from("service_settings").upsert({ ...s, payment_url: url || null });
    setError(errText(error)); if (!error) setSaved(s.slug);
  };
  return (
    <div>
      <p className="mb-4 text-sm text-navy/80">Collez ici le <strong>lien de paiement Revolut</strong> de chaque prestation. Il est proposé au client après sa réservation. Les tarifs affichés sur le site restent ceux du catalogue.</p>
      <Err msg={error} />
      <ul className="grid gap-3">
        {rows.map((s) => (
          <li key={s.slug} className={card}>
            <p className="font-bold">{title(s.slug)}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_6rem_6rem]">
              <Field label="Lien de paiement Revolut"><input className="field normal-case" type="url" placeholder="https://revolut.me/…" value={s.payment_url ?? ""} onChange={(e) => set(s.slug, { payment_url: e.target.value })} /></Field>
              <Field label="Places"><input className="field" type="number" min={1} max={200} value={s.capacity} onChange={(e) => set(s.slug, { capacity: Number(e.target.value) || 1 })} /></Field>
              <Field label="Durée (min)"><input className="field" type="number" min={15} max={480} step={15} value={s.slot_minutes} onChange={(e) => set(s.slug, { slot_minutes: Number(e.target.value) || 60 })} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-5 w-5 accent-navy" checked={s.bookable} onChange={(e) => set(s.slug, { bookable: e.target.checked })} /> Réservable en ligne</label>
              <Button variant="navy" className="!px-4 !py-2" onClick={() => save(s)}>Enregistrer</Button>
              {saved === s.slug && <span role="status" className="text-sm font-bold text-gold-dark">Enregistré</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

