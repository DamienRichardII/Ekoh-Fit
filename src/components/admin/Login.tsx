"use client";
import { useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "../Button";

export function Login() {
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

