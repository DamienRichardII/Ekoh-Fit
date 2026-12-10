/** Vrai quand les variables Supabase sont définies au build (sinon les pages de réservation affichent « indisponible »). */
export const backendEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
