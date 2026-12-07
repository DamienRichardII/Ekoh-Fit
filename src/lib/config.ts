/** Vrai quand les variables Supabase sont définies au build : le site utilise alors le vrai backend, sinon la démonstration. */
export const backendEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
