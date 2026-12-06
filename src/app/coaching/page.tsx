import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Target, CalendarDays, TrendingUp, LineChart } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { FAQ } from "@/components/FAQ";
import { Media } from "@/components/Media";
import { photos } from "@/data/media";
import { Button } from "@/components/Button";

export const metadata: Metadata = { title: "Coaching", description: "La méthode d’accompagnement EKOHFIT : bilan, objectifs, séances adaptées, progression et suivi." };

const steps = [
  { Icon: ClipboardList, t: "Bilan initial", d: "On fait le point sur votre situation et votre niveau." },
  { Icon: Target, t: "Objectifs", d: "On définit ensemble des objectifs clairs et réalistes." },
  { Icon: CalendarDays, t: "Séances adaptées", d: "Des séances construites autour de vos besoins." },
  { Icon: TrendingUp, t: "Progression", d: "Une montée en charge progressive et maîtrisée." },
  { Icon: LineChart, t: "Suivi", d: "Un point régulier pour mesurer les résultats." },
];
const blocks = [
  { photo: photos.p86, t: "Coaching individuel", href: "/prestations/#individuel", cta: "Voir le tarif individuel" },
  { photo: photos.p83, t: "Séances en groupe", href: "/prestations/#collectif", cta: "Voir les tarifs de groupe" },
  { photo: photos.p85, t: "Stages et préparation physique", href: "/contact/?prestation=handball-perform", cta: "Me renseigner sur le stage" },
  { photo: photos.p84, t: "Programmes pour les structures", href: "/prestations/#structures", cta: "Voir les programmes" },
];

export default function Page() {
  return (
    <>
      <section className="bg-navy text-offwhite section-y">
        <div className="container-x"><SectionHeading as="h1" tone="dark" eyebrow="Méthode" title="Mon approche du coaching" lead="Une démarche simple en cinq étapes, centrée sur vous." /></div>
      </section>
      <section className="section-y on-light"><div className="container-x">
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map(({ Icon, t, d }, i) => (
            <li key={t}><Reveal delay={i * 80} className="card-lift h-full rounded-card border border-navy/10 bg-white p-5 shadow-soft">
              <span className="font-display text-5xl font-bold text-gold-dark" aria-hidden>{i + 1}</span>
              <Icon aria-hidden className="my-3 h-7 w-7" /><h2 className="text-2xl">{t}</h2><p className="mt-2 text-sm text-navy/75">{d}</p>
            </Reveal></li>
          ))}
        </ol>
      </div></section>
      <section className="bg-navy-800 text-offwhite section-y"><div className="container-x">
        <h2 className="mb-8 text-4xl sm:text-5xl">Types d’accompagnement</h2>
        <ul className="grid gap-5 md:grid-cols-2">
          {blocks.map(({ photo, t, href, cta }, i) => (
            <li key={t}><Reveal delay={i * 90} className="h-full">
              <Link href={href} className="zoom-frame group relative isolate flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-card sm:min-h-[26rem]">
                <div aria-hidden className="absolute inset-0 -z-10"><Media src={photo.src} pos={photo.pos} alt="" sizes="(min-width:768px) 45vw, 100vw" className="h-full w-full" /></div>
                <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-navy-900 via-navy-900/50 to-transparent" />
                <div className="p-6 pt-24 sm:p-8">
                  <h3 className="text-3xl text-offwhite sm:text-4xl">{t}</h3>
                  <span className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-pill bg-gold px-5 text-sm font-bold uppercase tracking-wide text-navy transition-colors group-hover:bg-gold-light">{cta} <ArrowRight aria-hidden className="h-4 w-4" /></span>
                </div>
              </Link>
            </Reveal></li>
          ))}
        </ul>
      </div></section>
      <section className="section-y on-light"><div className="container-x max-w-3xl">
        <SectionHeading eyebrow="FAQ" title="Questions fréquentes" className="mb-8" />
        <FAQ />
        <div className="mt-10 flex flex-col gap-3 sm:flex-row"><Button href="/reservation/">Réserver une séance</Button><Button href="/prestations/" variant="outline-dark">Voir les prestations</Button></div>
      </div></section>
    </>
  );
}
