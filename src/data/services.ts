import { photos, type Photo } from "./media";

export type Group = "individuel" | "collectif" | "structures";

export interface Service {
  slug: string;
  title: string;
  short: string;
  description: string;
  group: Group;
  duration: string | null;
  /** Tarif affiché. `null` = sur devis */
  price: string | null;
  priceNote?: string;
  quote: boolean;
  audience: string;
  /** Âge minimum affiché (ex. « Dès 16 ans »), `undefined` = non précisé */
  ageNote?: string;
  /** Mention affichée en pastille sur la carte (ex. « 100 % femmes »). */
  tag?: string;
  /** Jauge de participants (ex. « Limité à 20 personnes »), `undefined` = non précisée */
  capacity?: string;
  steps: string[];
  practical: string[];
  /** true = issu de la grille tarifaire fournie ; false = suggéré par la maquette, à confirmer */
  verified: boolean;
  media: Photo | null;
}

export const groupLabels: Record<Group, string> = {
  individuel: "Coaching individuel",
  collectif: "Coaching collectif",
  structures: "Structures",
};

export const groupLeads: Record<Group, string> = {
  individuel: "Un coaching personnalisé, construit autour de vos objectifs et adapté à votre santé.",
  collectif: "Les formules HandFit et la séance en groupe, pour progresser ensemble.",
  structures: "Des programmes pour les entreprises et les établissements médico-sociaux.",
};


/** Source : grille tarifaire EKOHFIT, mise à jour de décembre 2026 (échanges avec la coach). */
export const services: Service[] = [
  /* ───────── Individuel ───────── */
  {
    slug: "coaching-fitness",
    title: "Coaching fitness",
    short: "Un coaching fitness personnalisé, adapté à vos objectifs et à votre condition physique.",
    description:
      "Un accompagnement individuel construit autour de vos objectifs. Chaque séance est adaptée à vos caractéristiques et à vos éventuelles pathologies.",
    group: "individuel",
    duration: null,
    price: "À partir de 40 €",
    ageNote: "Dès 16 ans",
    quote: false,
    audience: "Toute personne à partir de 16 ans.",
    steps: [
      "Bilan offert + 1 séance offerte",
      "Parcours de 3 séances individuelles minimum",
      "1 analyse vidéo",
      "Ateliers de réseautage, dont un en mode hybride",
    ],
    practical: ["Tarif « à partir de » : le montant final dépend de votre programme", "Durée d'une séance : à confirmer"],
    verified: true,
    media: photos.p15,
  },
  {
    slug: "handball-perform",
    title: "Handball Perform",
    short: "Séances spécifiques de handball et stages de perfectionnement, dès 7 ans.",
    description:
      "Des séances spécifiques de handball et des stages de perfectionnement, pour progresser sur le plan technique et physique.",
    group: "individuel",
    duration: null,
    price: "À partir de 60 €",
    ageNote: "Dès 7 ans",
    quote: false,
    audience: "Joueuses et joueurs à partir de 7 ans.",
    steps: ["Échange sur vos objectifs", "Séances spécifiques de handball", "Stages de perfectionnement"],
    practical: ["Prochain stage : du samedi 30 janvier au vendredi 5 février 2027", "Tarif « à partir de » : le montant final dépend de la prestation"],
    verified: true,
    media: photos.p71,
  },

  /* ───────── Collectif ───────── */
  {
    slug: "cours-collectif",
    title: "Séance en groupe",
    short: "Une séance en groupe, animée par la coach.",
    description:
      "Une séance en groupe animée par la coach, avec des exercices adaptés à chaque participant.",
    group: "collectif",
    duration: null,
    price: "55 €",
    quote: false,
    audience: "Tout public.",
    steps: ["Séance en groupe animée par la coach", "Exercices adaptés à chaque participant"],
    practical: ["Durée, horaires et lieux : à confirmer"],
    verified: true,
    media: photos.p43,
  },
  {
    slug: "handflow",
    tag: "100 % femmes",
    title: "HandFlow",
    short: "Séance HandFit 100 % femmes : 20 € la séance ou 50 € les 3 séances.",
    description:
      "Une séance de HandFit réservée aux femmes.",
    group: "collectif",
    duration: null,
    price: "20 € la séance",
    priceNote: "ou 50 € les 3 séances",
    quote: false,
    audience: "Séance 100 % femmes.",
    steps: ["Séance HandFit 100 % femmes", "Même tarif que HandPower et HandJoy"],
    practical: ["Durée, horaires et lieux : à confirmer"],
    verified: true,
    media: photos.p37,
  },
  {
    slug: "handpower",
    tag: "100 % hommes",
    title: "HandPower",
    short: "Séance HandFit 100 % hommes : 20 € la séance ou 50 € les 3 séances.",
    description:
      "Une séance de HandFit réservée aux hommes.",
    group: "collectif",
    duration: null,
    price: "20 € la séance",
    priceNote: "ou 50 € les 3 séances",
    quote: false,
    audience: "Séance 100 % hommes.",
    steps: ["Séance HandFit 100 % hommes", "Même tarif que HandFlow et HandJoy"],
    practical: ["Durée, horaires et lieux : à confirmer"],
    verified: true,
    media: photos.p16,
  },
  {
    slug: "handjoy",
    tag: "Mixte",
    title: "HandJoy",
    short: "Séance HandFit 100 % mixte : 20 € la séance ou 50 € les 3 séances.",
    description:
      "Une séance de HandFit mixte, ouverte à toutes et à tous.",
    group: "collectif",
    duration: null,
    price: "20 € la séance",
    priceNote: "ou 50 € les 3 séances",
    quote: false,
    audience: "Séance 100 % mixte.",
    steps: ["Séance HandFit 100 % mixte", "Même tarif que HandFlow et HandPower"],
    practical: ["Durée, horaires et lieux : à confirmer"],
    verified: true,
    media: photos.p75,
  },

  /* ───────── Structures ───────── */
  {
    slug: "harmony",
    title: "EKOHFIT Harmony",
    short: "Un accompagnement sur 8 mois pour les entreprises : 7 séances + 1 offerte.",
    description:
      "Un parcours suivi sur 8 mois pour installer de nouvelles habitudes et progresser durablement. Pensé pour les entreprises : synergie, cohésion d'équipe et bien-être au travail.",
    group: "structures",
    duration: "8 mois",
    price: "À partir de 3 990 €",
    quote: false,
    audience: "Entreprises : cohésion d'équipe, synergie et bien-être au travail.",
    capacity: "Limité à 20 personnes",
    steps: ["Accompagnement sur 8 mois", "7 séances + 1 séance offerte (8 au total)", "1 atelier de réseautage"],
    practical: ["Tarif « à partir de » : le devis varie selon le nombre de participants"],
    verified: true,
    media: photos.p38,
  },
  {
    slug: "vitality",
    title: "EKOHFIT Vitality",
    short: "Un accompagnement sur 10 mois pour les structures médico-sociales, avec carnet de suivi.",
    description:
      "Le parcours le plus complet : 10 mois d'accompagnement, un carnet de suivi et des ateliers de réseautage. Pensé pour les structures médico-sociales : EHPAD, maisons de retraite, hôpitaux et maisons de santé.",
    group: "structures",
    duration: "10 mois",
    price: "À partir de 4 990 €",
    quote: false,
    audience: "Structures médico-sociales : EHPAD, maisons de retraite, hôpitaux, maisons de santé.",
    capacity: "Limité à 10 personnes",
    steps: [
      "Accompagnement sur 10 mois",
      "1 carnet de suivi et d'accompagnement",
      "9 séances + 1 séance offerte (10 au total)",
      "2 ateliers de réseautage, dont un en mode hybride",
    ],
    practical: ["Tarif « à partir de » : le devis varie selon le nombre de participants"],
    verified: true,
    media: photos.p47,
  },
  {
    slug: "ekohfit-up",
    title: "EKOHFIT'UP — Découverte",
    short: "Une séance découverte et la présentation du HandFit et de ses bienfaits.",
    description:
      "Une première séance pour découvrir l'univers EKOHFIT : vous testez le HandFit et comprenez ses bienfaits avant de vous engager. Convient aussi aux animations sportives, programmes vacances jeunesse et interventions scolaires.",
    group: "structures",
    duration: null,
    price: "300 €",
    quote: false,
    audience: "Structures qui souhaitent découvrir le HandFit.",
    capacity: "À partir de 5 personnes",
    steps: ["1 séance découverte", "Présentation du HandFit et de ses bienfaits"],
    practical: ["Durée et lieu : à confirmer avec la coach", "Le devis varie selon le nombre de participants"],
    verified: true,
    media: photos.p22,
  },
];

export const getService = (slug: string) => services.find((s) => s.slug === slug);
export const servicesByGroup = (g: Group) => services.filter((s) => s.group === g);
