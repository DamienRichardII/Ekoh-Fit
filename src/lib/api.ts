import { supabase } from "./supabase";

export interface BookingView {
  ref: string;
  service: string;
  date: string; // YYYY-MM-DD
  slot: string; // HH:MM
  name: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  payment_status: "unpaid" | "pending" | "paid" | "refunded";
  payment_url: string | null;
  can_cancel: boolean;
  created_at: string;
}
export interface NewBooking { service: string; date: string; slot: string; name: string; email: string; phone?: string; message?: string; hp?: string }
export interface NewRequest { type: string; name: string; email: string; phone?: string; message: string; prestation?: string; hp?: string }
export interface ServiceSetting { slug: string; bookable: boolean; capacity: number; slot_minutes: number; has_payment: boolean }

/** Messages d’erreur lisibles : la base renvoie déjà des messages en français pour les erreurs métier. */
function fail(error: { message: string; code?: string } | null): never {
  const m = error?.message ?? "";
  const known = error?.code === "P0001" || error?.code === "22023" || error?.code === "54000" || error?.code === "P0002";
  throw new Error(known && m ? m : "Une erreur est survenue. Réessayez dans un instant.");
}

export async function getAvailableSlots(service: string, from: string, to: string): Promise<Record<string, string[]>> {
  const { data, error } = await supabase().rpc("get_available_slots", { p_service: service, p_from: from, p_to: to });
  if (error) fail(error);
  const out: Record<string, string[]> = {};
  for (const r of (data ?? []) as { day: string; slot: string }[]) (out[r.day] ??= []).push(r.slot);
  return out;
}

export async function getServiceSettings(): Promise<ServiceSetting[]> {
  const { data, error } = await supabase().rpc("get_service_settings");
  if (error) fail(error);
  return (data ?? []) as ServiceSetting[];
}

export async function createBooking(b: NewBooking): Promise<{ ref: string; token: string; payment_url: string | null }> {
  const { data, error } = await supabase().rpc("create_booking", {
    p_service: b.service, p_date: b.date, p_slot: b.slot, p_name: b.name, p_email: b.email,
    p_phone: b.phone || null, p_message: b.message || null, p_hp: b.hp || null,
  });
  if (error) fail(error);
  return data as { ref: string; token: string; payment_url: string | null };
}

export async function getBooking(ref: string, token: string): Promise<BookingView | null> {
  const { data, error } = await supabase().rpc("get_booking", { p_ref: ref, p_token: token });
  if (error) fail(error);
  return (data as BookingView | null) ?? null;
}

export async function lookupBooking(ref: string, email: string): Promise<BookingView | null> {
  const { data, error } = await supabase().rpc("lookup_booking", { p_ref: ref, p_email: email });
  if (error) fail(error);
  return (data as BookingView | null) ?? null;
}

export async function cancelBooking(ref: string, email: string, token?: string): Promise<BookingView> {
  const { data, error } = await supabase().rpc("cancel_booking", { p_ref: ref, p_email: email, p_token: token ?? null });
  if (error) fail(error);
  return data as BookingView;
}

export async function createContactRequest(r: NewRequest): Promise<void> {
  const { error } = await supabase().rpc("create_contact_request", {
    p_type: r.type, p_name: r.name, p_email: r.email, p_phone: r.phone || null, p_message: r.message,
    p_prestation: r.prestation || null, p_hp: r.hp || null,
  });
  if (error) fail(error);
}

export const statusLabel: Record<BookingView["status"], string> = { pending: "En attente", confirmed: "Confirmée", completed: "Terminée", cancelled: "Annulée" };
export const paymentLabel: Record<BookingView["payment_status"], string> = { unpaid: "À payer", pending: "Paiement en cours", paid: "Payée", refunded: "Remboursée" };
