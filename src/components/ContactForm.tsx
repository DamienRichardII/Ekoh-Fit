"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send } from "lucide-react";
import { Button } from "./Button";
import { DemoNotice } from "./DemoNotice";
import { backendEnabled } from "@/lib/config";
import { createContactRequest } from "@/lib/api";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom (2 caractères minimum)."),
  email: z.string().trim().email("Indiquez une adresse e-mail valide."),
  phone: z.string().trim().regex(/^$|^[0-9+()\s.-]{8,20}$/, "Numéro invalide (8 à 20 chiffres)."),
  type: z.enum(["information", "devis", "reservation", "autre"], { message: "Choisissez un type de demande." }),
  message: z.string().trim().min(10, "Votre message doit faire au moins 10 caractères."),
});
type Values = z.infer<typeof schema>;

const types = [
  { v: "information", l: "Demande d’information" },
  { v: "devis", l: "Demande de devis" },
  { v: "reservation", l: "Question sur une réservation" },
  { v: "autre", l: "Autre" },
];

export function ContactForm() {
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prestation, setPrestation] = useState<string | undefined>();
  const { register, handleSubmit, setValue, reset, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { name: "", email: "", phone: "", message: "" },
  });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("type") === "devis") setValue("type", "devis");
    const p = q.get("prestation");
    if (p) setPrestation(p);
    if (p) setValue("message", `Demande de devis pour : ${p.replace(/-/g, " ")}.\n`);
  }, [setValue]);

  if (done) {
    return (
      <div role="status" className="panel-in rounded-card border border-navy/15 bg-white p-6 shadow-soft">
        <h2 className="text-3xl">{backendEnabled ? "Message envoyé" : "Simulation terminée"}</h2>
        <p className="mt-3 text-navy/80">{backendEnabled ? "Merci ! Votre message a bien été transmis. Un e-mail de confirmation vous a été envoyé et nous vous répondons rapidement." : "Aucun message n’a été transmis et aucune donnée n’a été conservée."}</p>
        <Button variant="navy" className="mt-5" onClick={() => { reset(); setDone(false); }}>{backendEnabled ? "Envoyer un autre message" : "Nouvelle simulation"}</Button>
      </div>
    );
  }
  const f = (id: keyof Values) => ({ "aria-invalid": errors[id] ? (true as const) : undefined, "aria-describedby": errors[id] ? `${id}-err` : undefined });
  const E = ({ id }: { id: keyof Values }) => (errors[id] ? <p id={`${id}-err`} role="alert" className="err">{errors[id]?.message}</p> : null);
  return (
    <form onSubmit={handleSubmit(async (v) => {
      if (!backendEnabled) { setDone(true); return; }
      setSending(true); setError(null);
      try {
        const hp = (document.getElementById("website") as HTMLInputElement | null)?.value;
        await createContactRequest({ type: v.type, name: v.name, email: v.email, phone: v.phone, message: v.message, prestation, hp });
        setDone(true);
      } catch (e) { setError(e instanceof Error ? e.message : "Envoi impossible."); }
      finally { setSending(false); }
    })} noValidate className="space-y-5 rounded-card border border-navy/10 bg-white p-5 shadow-soft sm:p-7">
      {!backendEnabled && <DemoNotice>Démonstration : l’envoi est simulé. Aucun message n’est transmis et vos saisies ne sont pas conservées.</DemoNotice>}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label htmlFor="website">Ne pas remplir</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
      <div><label htmlFor="name" className="mb-1.5 block text-sm font-bold">Nom</label><input id="name" autoComplete="name" className="field" {...register("name")} {...f("name")} /><E id="name" /></div>
      <div><label htmlFor="email" className="mb-1.5 block text-sm font-bold">E-mail</label><input id="email" type="email" autoComplete="email" className="field" {...register("email")} {...f("email")} /><E id="email" /></div>
      <div><label htmlFor="phone" className="mb-1.5 block text-sm font-bold">Téléphone <span className="font-normal text-navy/70">(facultatif)</span></label><input id="phone" type="tel" autoComplete="tel" className="field" {...register("phone")} {...f("phone")} /><E id="phone" /></div>
      <div><label htmlFor="type" className="mb-1.5 block text-sm font-bold">Type de demande</label>
        <select id="type" className="field" defaultValue="" {...register("type")} {...f("type")}>
          <option value="" disabled>Choisir…</option>
          {types.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select><E id="type" /></div>
      <div><label htmlFor="message" className="mb-1.5 block text-sm font-bold">Message</label><textarea id="message" rows={5} className="field" {...register("message")} {...f("message")} /><E id="message" /></div>
      {error && <p role="alert" className="err">{error}</p>}
      <Button type="submit" disabled={sending} className="w-full sm:w-auto">{sending ? "Envoi…" : backendEnabled ? "Envoyer" : "Envoyer (démonstration)"} <Send aria-hidden className="h-4 w-4" /></Button>
    </form>
  );
}
