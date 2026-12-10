"use client";
import { useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Button } from "../Button";
import { card, Err, Field } from "./shared";

/** Compte administrateur : changer son mot de passe, se déconnecter. */
export function Account({ session }: { session: Session }) {
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(null); setOk(false);
    const form = e.currentTarget; const f = new FormData(form); const p = String(f.get("p1")), p2 = String(f.get("p2"));
    if (p.length < 10) { setError("Le mot de passe doit faire au moins 10 caractères."); return; }
    if (p !== p2) { setError("Les deux mots de passe ne correspondent pas."); return; }
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password: p });
    setBusy(false);
    if (error) setError(error.message); else { setOk(true); form.reset(); }
  };
  return (
    <div className="max-w-md space-y-6">
      <section className={card}><p className="text-sm text-navy/75">Connecté en tant que</p><p className="font-bold">{session.user.email}</p>
        <Button variant="outline-dark" className="mt-3 !px-4 !py-2" onClick={() => void supabase().auth.signOut()}>Se déconnecter</Button></section>
      <form onSubmit={submit} className={`${card} space-y-3`}>
        <h3 className="text-2xl">Changer mon mot de passe</h3>
        <Field label="Nouveau mot de passe"><input name="p1" type="password" required autoComplete="new-password" className="field" /></Field>
        <Field label="Confirmer"><input name="p2" type="password" required autoComplete="new-password" className="field" /></Field>
        <Err msg={error} />
        {ok && <p role="status" className="text-sm font-bold text-gold-dark">Mot de passe modifié.</p>}
        <Button type="submit" variant="navy" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</Button>
      </form>
    </div>
  );
}
