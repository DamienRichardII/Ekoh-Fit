"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Tabs } from "./Tabs";
import { Button } from "./Button";
import { cn } from "@/lib/cn";
import { Login } from "./admin/Login";
import { Dashboard } from "./admin/Dashboard";
import { Agenda } from "./admin/Agenda";
import { Bookings } from "./admin/Bookings";
import { Clients } from "./admin/Clients";
import { Requests } from "./admin/Requests";
import { Services } from "./admin/Services";
import { Hours } from "./admin/Hours";
import { Account } from "./admin/Account";
import { card } from "./admin/shared";

/** Espace d’administration : connexion e-mail + mot de passe (Supabase Auth), accès limité aux comptes listés dans `admins`. */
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
  if (isAdmin === null) return <p>Vérification…</p>;
  if (!isAdmin) return <div className={cn(card, "mx-auto max-w-md")}><p className="font-bold">Ce compte n’a pas accès à l’administration.</p><div className="mt-4"><Button variant="outline-dark" className="!px-4 !py-2" onClick={() => void supabase().auth.signOut()}>Se déconnecter</Button></div></div>;
  return (
    <Tabs label="Administration" orientation="vertical" tabs={[
      { id: "dash", label: "Tableau de bord", content: <Dashboard /> },
      { id: "agenda", label: "Agenda", content: <Agenda /> },
      { id: "res", label: "Réservations", content: <Bookings /> },
      { id: "cli", label: "Clients", content: <Clients /> },
      { id: "req", label: "Demandes", content: <Requests /> },
      { id: "svc", label: "Prestations & paiement", content: <Services /> },
      { id: "hrs", label: "Horaires & fermetures", content: <Hours /> },
      { id: "acc", label: "Mon compte", content: <Account session={session} /> },
    ]} />
  );
}
