"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { getService } from "@/data/services";
import { paymentLabel, statusLabel } from "@/lib/api";
import { cn } from "@/lib/cn";

export const card = "rounded-card border border-navy/10 bg-white p-4 shadow-soft";
export const title = (slug: string) => getService(slug)?.title ?? slug;
export const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export type BStatus = keyof typeof statusLabel;
export type PStatus = keyof typeof paymentLabel;
export interface Booking {
  id: string; ref: string; access_token: string; service_slug: string; booking_date: string; slot: string;
  name: string; email: string; phone: string | null; message: string | null;
  status: BStatus; payment_status: PStatus; payment_url: string | null; admin_note: string | null; created_at: string;
}
export interface ContactReq {
  id: string; type: string; name: string; email: string; phone: string | null; prestation_slug: string | null;
  message: string; status: "new" | "in_progress" | "done"; admin_note: string | null; created_at: string;
}
export const requestLabel = { new: "Nouvelle", in_progress: "En cours", done: "Traitée" } as const;
export const typeLabel: Record<string, string> = { information: "Information", devis: "Devis", reservation: "Réservation", autre: "Autre" };

export const errText = (e: { message: string } | null | undefined) => (e ? `Erreur : ${e.message}` : null);
export const hhmm = (s: string) => s.slice(0, 5);

export function Err({ msg }: { msg: string | null }) { return msg ? <p role="alert" className="err mb-3">{msg}</p> : null; }
export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return <label className={cn("flex flex-col gap-1 text-xs font-bold uppercase text-navy/70", className)}>{label}{children}</label>;
}
export function Kpi({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return <div className={card}><p className="text-xs font-semibold uppercase text-navy/70">{label}</p><p className="mt-1 font-display text-4xl font-bold">{value}</p>{hint && <p className="text-xs text-navy/60">{hint}</p>}</div>;
}
export function StatusBadge({ s }: { s: BStatus }) {
  return <span className={cn("inline-block rounded-pill px-2.5 py-1 text-xs font-bold", s === "cancelled" ? "bg-red-100 text-red-900" : s === "confirmed" ? "bg-gold text-navy" : s === "completed" ? "bg-navy text-offwhite" : "bg-navy/10 text-navy")}>{statusLabel[s]}</span>;
}
export function PayBadge({ s }: { s: PStatus }) {
  return <span className={cn("inline-block rounded-pill px-2.5 py-1 text-xs font-bold", s === "paid" ? "bg-gold text-navy" : s === "refunded" ? "bg-navy text-offwhite" : "bg-navy/10 text-navy")}>{paymentLabel[s]}</span>;
}

/** Réservations (jusqu’à 2000 dernières) : un seul chargement partagé par l’onglet. */
export function useBookings() {
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    const { data, error } = await supabase().from("bookings").select("*").order("booking_date", { ascending: false }).order("slot", { ascending: false }).limit(2000);
    setError(errText(error)); setRows((data ?? []) as Booking[]);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { rows, error, setError, reload };
}

export async function patchBooking(id: string, fields: Partial<Booking>) {
  const { error } = await supabase().from("bookings").update(fields).eq("id", id);
  return errText(error);
}

/** Téléchargement d’un CSV (séparateur « ; », BOM UTF-8 : s’ouvre correctement dans Excel). */
export function downloadCSV(name: string, header: string[], lines: (string | number | null | undefined)[][]) {
  const esc = (v: string | number | null | undefined) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s; // neutralise l’injection de formules
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = "﻿" + [header, ...lines].map((l) => l.map(esc).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
