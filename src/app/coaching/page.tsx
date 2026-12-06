import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Target, CalendarDays, TrendingUp, LineChart, User, Users, Activity, Building2 } from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { Reveal } from "@/components/Reveal";
import { FAQ } from "@/components/FAQ";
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
  { Icon: User, t: "Coaching individuel", d: "Un suivi personnalisé, au rythme de la personne, avec une coach dédiée.", pts: ["Coaching fitness : à partir de 40 €, dès 16 ans", "Handball Perform : à partir de 60 €, dès 7 ans", "Séances adaptées aux pathologies et caractéristiques de chacun"], href: "/prestations/#individuel", cta: "Voir le tarif individuel" },
  { Icon: Users, t: "Cours collectifs", d: "Une dynamique de groupe pour progresser ensemble, avec une formule selon le public.", pts: ["Cours collectif : 55 €", "HandFlow (100 % femmes), HandPower (100 % hommes), HandJoy (mixte)", "20 € la séance ou 50 € les 3 séances"], href: "/prestations/#collectif", cta: "Voir les tarifs de groupe" },
  { Icon: Activity, t: "Stages et préparation physique", d: "Séances spécifiques de handball et stages de perfectionnement pendant les vacances.", pts: ["Prochain stage Hand Perf : du 30 janvier au 5 février 2027", "Travail technique, physique et collectif"], href: "/contact/?prestation=handball-perform", cta: "Me renseigner sur le stage" },
  { Icon: Building2, t: "Programmes pour les structures", d: "Des programmes construits avec l’équipe pour les entreprises et les établissements médico-sociaux.", pts: ["EKOHFIT Harmony : entreprises, limité à 20 personnes", "EKOHFIT Vitality : établissements médico-sociaux, limité à 10 personnes", "EKOHFIT UP — Découverte : 300 €"], href: "/prestations/#structures", cta: "Voir les programmes" },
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
          {blocks.map(({ Icon, t, d, pts, href, cta }, i) => (
            <li key={t}><Reveal delay={i * 90} className="flex h-full flex-col rounded-card border border-gold/30 p-6">
              <Icon aria-hidden className="h-8 w-8 text-gold" /><h3 className="mt-4 text-2xl">{t}</h3><p className="mt-2 text-sm text-offwhite/80">{d}</p>
              <ul className="mt-4 space-y-2 text-sm text-offwhite/90">{pts.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{x}</li>)}</ul>
              <Link href={href} className="link-u mt-5 inline-flex min-h-11 items-center gap-2 pt-1 font-bold text-gold">{cta} <ArrowRight aria-hidden className="h-4 w-4" /></Link>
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
