"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "../Button";
import { cn } from "@/lib/cn";
import { card, downloadCSV, Err, errText, Field, requestLabel, title, typeLabel, type ContactReq } from "./shared";

export function Requests() {
  const [rows, setRows] = useState<ContactReq[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<ContactReq["status"] | "all">("all");
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await supabase().from("contact_requests").select("*").order("created_at", { ascending: false }).limit(1000);
    setError(errText(error)); setRows((data ?? []) as ContactReq[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const patch = async (id: string, fields: Partial<ContactReq>) => { const { error } = await supabase().from("contact_requests").update(fields).eq("id", id); setError(errText(error)); if (!error) await load(); };
  const del = async (id: string) => { const { error } = await supabase().from("contact_requests").delete().eq("id", id); setError(errText(error)); if (!error) await load(); };
  if (!rows) return <p>Chargement…</p>;
  const n = q.trim().toLowerCase();
  const shown = rows.filter((r) => (status === "all" || r.status === status) && (type === "all" || r.type === type) && (!n || `${r.name} ${r.email} ${r.message}`.toLowerCase().includes(n)));
  return (
    <div><Err msg={error} />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Recherche" className="min-w-[12rem] flex-1"><input className="field normal-case" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></Field>
        <Field label="Statut"><select className="field !w-auto" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="all">Tous</option>{Object.entries(requestLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Type"><select className="field !w-auto" value={type} onChange={(e) => setType(e.target.value)}><option value="all">Tous</option>{Object.entries(typeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Button variant="outline-dark" disabled={shown.length === 0} onClick={() => downloadCSV(`demandes-ekohfit-${new Date().toISOString().slice(0, 10)}.csv`, ["Date", "Type", "Nom", "E-mail", "Téléphone", "Prestation", "Message", "Statut", "Note"], shown.map((r) => [r.created_at.slice(0, 16).replace("T", " "), typeLabel[r.type] ?? r.type, r.name, r.email, r.phone, r.prestation_slug ? title(r.prestation_slug) : "", r.message, requestLabel[r.status], r.admin_note]))}>Exporter en CSV ({shown.length})</Button>
      </div>
      {shown.length === 0 && <p className={card}>Aucune demande.</p>}
      <ul className="grid gap-3">
        {shown.map((r) => (
          <li key={r.id} className={cn(card, r.status === "done" && "opacity-70")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-bold">{r.name} <span className="font-normal text-navy/70">· {typeLabel[r.type] ?? r.type}{r.prestation_slug ? ` · ${title(r.prestation_slug)}` : ""}</span></p>
                <p className="text-xs text-navy/70">{new Date(r.created_at).toLocaleString("fr-FR")}</p></div>
              <Field label="Statut"><select className="field !w-auto" value={r.status} onChange={(e) => void patch(r.id, { status: e.target.value as ContactReq["status"] })}>{Object.entries(requestLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{r.message}</p>
            <p className="mt-2 text-sm"><a className="font-bold underline" href={`mailto:${r.email}?subject=${encodeURIComponent("Votre demande EKOHFIT")}`}>{r.email}</a>{r.phone && <> · <a className="underline" href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a></>}</p>
            <Field label="Note interne" className="mt-3"><textarea className="field normal-case" rows={2} defaultValue={r.admin_note ?? ""} onBlur={(e) => { if (e.target.value !== (r.admin_note ?? "")) void patch(r.id, { admin_note: e.target.value.trim() || null }); }} /></Field>
            <button type="button" className="mt-2 min-h-11 text-sm font-bold text-red-800 underline" onClick={() => { if (window.confirm("Supprimer définitivement cette demande ?")) void del(r.id); }}>Supprimer</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
