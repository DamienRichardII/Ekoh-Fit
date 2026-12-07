"use client";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getService, services } from "@/data/services";
import { formatLong, fromKey, toKey } from "@/lib/dates";
import { paymentLabel, statusLabel } from "@/lib/api";
import { Tabs } from "./Tabs";
import { Button } from "./Button";
import { cn } from "@/lib/cn";

const card = "rounded-card border border-navy/10 bg-white p-4 shadow-soft";
const title = (slug: string) => getService(slug)?.title ?? slug;
const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

type BStatus = keyof typeof statusLabel;
type PStatus = keyof typeof paymentLabel;
interface Booking { id: string; ref: string; service_slug: string; booking_date: string; slot: string; name: string; email: string; phone: string | null; message: string | null; status: BStatus; payment_status: PStatus; payment_url: string | null; admin_note: string | null; created_at: string }
interface Request { id: string; type: string; name: string; email: string; phone: string | null; prestation_slug: string | null; message: string; status: "new" | "in_progress" | "done"; admin_note: string | null; created_at: string }
interface Setting { slug: string; bookable: boolean; slot_minutes: number; capacity: number; payment_url: string | null }
interface Rule { id: number; weekday: number; start_time: string; end_time: string; slot_minutes: number; active: boolean }
interface Closure { day: string; reason: string | null }

const requestLabel = { new: "Nouvelle", in_progress: "En cours", done: "Traitée" } as const;
const errText = (e: { message: string } | null) => (e ? `Erreur : ${e.message}` : null);

function Err({ msg }: { msg: string | null }) { return msg ? <p role="alert" className="err mb-3">{msg}</p> : null; }
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex flex-col gap-1 text-xs font-bold uppercase text-navy/70">{label}{children}</label>;
}

/* ───────── Réservations ───────── */
function Bookings() {
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [filter, setFilter] = useState<BStatus | "all">("all");
  const [upcoming, setUpcoming] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase().from("bookings").select("*").order("booking_date", { ascending: false }).order("slot", { ascending: false }).limit(500);
    setError(errText(error)); setRows((data ?? []) as Booking[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const patch = async (id: string, fields: Partial<Booking>) => {
    const { error } = await supabase().from("bookings").update(fields).eq("id", id);
    setError(errText(error));
    if (!error) await load();
  };
  if (!rows) return <p>Chargement…</p>;
  const today = toKey(new Date());
  const shown = rows.filter((b) => (filter === "all" || b.status === filter) && (!upcoming || b.booking_date >= today)).sort((a, b) => upcoming ? (a.booking_date + a.slot).localeCompare(b.booking_date + b.slot) : 0);
  const kpi = [["À confirmer", rows.filter((b) => b.status === "pending").length], ["À venir", rows.filter((b) => b.booking_date >= today && b.status !== "cancelled").length], ["Non payées", rows.filter((b) => b.payment_status === "unpaid" && b.status !== "cancelled").length]];
  return (
    <div>
      <Err msg={error} />
      <div className="mb-4 grid grid-cols-3 gap-3">{kpi.map(([k, v]) => <div key={k} className={card}><p className="text-xs font-semibold uppercase text-navy/70">{k}</p><p className="font-display text-4xl font-bold">{v}</p></div>)}</div>
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <Field label="Statut"><select className="field !w-auto" value={filter} onChange={(e) => setFilter(e.target.value as BStatus | "all")}><option value="all">Tous</option>{Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <label className="flex min-h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-5 w-5 accent-navy" checked={upcoming} onChange={(e) => setUpcoming(e.target.checked)} /> À venir uniquement</label>
      </div>
      {shown.length === 0 && <p className={card}>Aucune réservation.</p>}
      <ul className="grid gap-3">
        {shown.map((b) => (
          <li key={b.id} className={cn(card, b.status === "cancelled" && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-bold">{title(b.service_slug)} <span className="font-normal text-navy/70">· {b.ref}</span></p>
                <p className="text-sm">{formatLong(fromKey(b.booking_date))} · {b.slot.slice(0, 5)}</p></div>
              <div className="flex flex-wrap gap-3">
                <Field label="Statut"><select className="field !w-auto" value={b.status} onChange={(e) => patch(b.id, { status: e.target.value as BStatus })}>{Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Field label="Paiement"><select className="field !w-auto" value={b.payment_status} onChange={(e) => patch(b.id, { payment_status: e.target.value as PStatus })}>{Object.entries(paymentLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              </div>
            </div>
            <p className="mt-2 text-sm"><strong>{b.name}</strong> · <a className="underline" href={`mailto:${b.email}`}>{b.email}</a>{b.phone && <> · <a className="underline" href={`tel:${b.phone.replace(/\s/g, "")}`}>{b.phone}</a></>}</p>
            {b.message && <p className="mt-1 text-sm text-navy/80">« {b.message} »</p>}
            <label className="mt-3 block text-xs font-bold uppercase text-navy/70">Note interne
              <textarea className="field mt-1 normal-case" rows={2} defaultValue={b.admin_note ?? ""} onBlur={(e) => { if (e.target.value !== (b.admin_note ?? "")) void patch(b.id, { admin_note: e.target.value || null }); }} /></label>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────── Demandes de contact ───────── */
function Requests() {
  const [rows, setRows] = useState<Request[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data, error } = await supabase().from("contact_requests").select("*").order("created_at", { ascending: false }).limit(300);
    setError(errText(error)); setRows((data ?? []) as Request[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const patch = async (id: string, fields: Partial<Request>) => { const { error } = await supabase().from("contact_requests").update(fields).eq("id", id); setError(errText(error)); if (!error) await load(); };
  if (!rows) return <p>Chargement…</p>;
  return (
    <div><Err msg={error} />
      {rows.length === 0 && <p className={card}>Aucune demande.</p>}
      <ul className="grid gap-3">
        {rows.map((r) => (
          <li key={r.id} className={cn(card, r.status === "done" && "opacity-60")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-bold">{r.name} <span className="font-normal text-navy/70">· {r.type}{r.prestation_slug ? ` · ${title(r.prestation_slug)}` : ""}</span></p>
                <p className="text-xs text-navy/70">{new Date(r.created_at).toLocaleString("fr-FR")}</p></div>
              <Field label="Statut"><select className="field !w-auto" value={r.status} onChange={(e) => patch(r.id, { status: e.target.value as Request["status"] })}>{Object.entries(requestLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{r.message}</p>
            <p className="mt-2 text-sm"><a className="underline" href={`mailto:${r.email}?subject=Votre demande EKOHFIT`}>{r.email}</a>{r.phone && <> · <a className="underline" href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a></>}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────── Prestations & liens de paiement ───────── */
function Services() {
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

/* ───────── Horaires & fermetures ───────── */
function Hours() {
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

/* ───────── Connexion ───────── */
function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) setError("Identifiants incorrects.");
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-card border border-navy/10 bg-white p-6 shadow-soft">
      <h2 className="text-3xl">Connexion</h2>
      <div><label htmlFor="a-email" className="mb-1.5 block text-sm font-bold">E-mail</label><input id="a-email" type="email" required autoComplete="username" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div><label htmlFor="a-pass" className="mb-1.5 block text-sm font-bold">Mot de passe</label><input id="a-pass" type="password" required autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      {error && <p role="alert" className="err">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</Button>
    </form>
  );
}

export function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  useEffect(() => {
    const sb = supabase();
    void sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    void supabase().from("admins").select("user_id").eq("user_id", session.user.id).maybeSingle().then(({ data }) => setIsAdmin(Boolean(data)));
  }, [session]);

  if (session === undefined) return <div className="h-64" aria-hidden />;
  if (!session) return <Login />;
  const logout = <Button variant="outline-dark" className="!px-4 !py-2" onClick={() => void supabase().auth.signOut()}>Se déconnecter</Button>;
  if (isAdmin === null) return <p>Vérification…</p>;
  if (!isAdmin) return <div className={cn(card, "mx-auto max-w-md")}><p className="font-bold">Ce compte n’a pas accès à l’administration.</p><div className="mt-4">{logout}</div></div>;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-navy/75">Connecté : {session.user.email}</p>{logout}</div>
      <Tabs label="Administration" orientation="vertical" tabs={[
        { id: "res", label: "Réservations", content: <Bookings /> },
        { id: "req", label: "Demandes", content: <Requests /> },
        { id: "svc", label: "Prestations & paiement", content: <Services /> },
        { id: "hrs", label: "Horaires & fermetures", content: <Hours /> },
      ]} />
    </div>
  );
}
