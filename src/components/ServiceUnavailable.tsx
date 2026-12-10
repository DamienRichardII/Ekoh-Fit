import Link from "next/link";

/** Affiché uniquement si le service de réservation n’est pas configuré au déploiement. */
export function ServiceUnavailable({ what = "Ce service" }: { what?: string }) {
  return (
    <div role="status" className="mx-auto max-w-xl rounded-card border border-navy/10 bg-white p-8 text-center shadow-soft">
      <h2 className="text-3xl">{what} est momentanément indisponible</h2>
      <p className="mt-3 text-navy/75">Merci de réessayer dans quelques instants, ou de nous écrire via le formulaire de contact.</p>
      <Link href="/contact/" className="link-u mt-5 inline-block font-bold">Nous contacter</Link>
    </div>
  );
}
