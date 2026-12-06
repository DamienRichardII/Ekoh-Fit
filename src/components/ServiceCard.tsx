import Link from "next/link";
import { Clock, Users, UserRound, ArrowRight } from "lucide-react";
import type { Service } from "@/data/services";
import { Media } from "./Media";
import { Button } from "./Button";

export function ServiceCard({ service }: { service: Service }) {
  const s = service;
  const infos = [
    s.ageNote && { Icon: UserRound, t: s.ageNote },
    s.capacity && { Icon: Users, t: s.capacity },
    s.duration && { Icon: Clock, t: s.duration },
  ].filter(Boolean) as { Icon: typeof Clock; t: string }[];
  return (
    <article className="card-lift zoom-frame group relative isolate flex min-h-[26rem] h-full flex-col justify-end overflow-hidden rounded-card bg-navy text-offwhite shadow-soft">
      <div aria-hidden className="absolute inset-0 -z-10"><Media src={s.media?.src ?? null} pos={s.media?.pos} alt="" sizes="(min-width:1280px) 33vw, (min-width:640px) 50vw, 100vw" className="h-full w-full" /></div>
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-900 via-navy-900/70 to-transparent" />
      <div className="flex flex-col gap-3 p-5 pt-32">
        {s.tag && <p className="w-fit rounded-pill bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wide text-navy">{s.tag}</p>}
        <h3 className="text-3xl leading-tight">
          <Link href={`/prestations/${s.slug}/`} className="link-u">{s.title}</Link>
        </h3>
        {infos.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-offwhite/90">
            {infos.map(({ Icon, t }) => <li key={t} className="flex items-center gap-1.5"><Icon aria-hidden className="h-3.5 w-3.5 text-gold" />{t}</li>)}
          </ul>
        )}
        <div>
          <p className="text-xl font-extrabold leading-tight text-gold">{s.price ?? "Sur devis"}</p>
          {s.priceNote && <p className="text-xs text-offwhite/85">{s.priceNote}</p>}
        </div>
        <Button href={s.quote ? `/contact/?type=devis&prestation=${s.slug}` : `/reservation/?prestation=${s.slug}`} className="w-full">
          {s.quote ? "Demander un devis" : "Réserver"} <ArrowRight aria-hidden className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}
