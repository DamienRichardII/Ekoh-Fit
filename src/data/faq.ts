import { backendEnabled } from "@/lib/config";

export const faq = [
  { q: "Comment se déroule la première séance ?", a: "Elle commence par un échange sur vos objectifs et votre niveau, puis la séance est adaptée à votre situation. Le détail exact est à confirmer avec la coach." },
  { q: "Faut-il être sportif pour commencer ?", a: "Non. Les séances sont adaptées à chaque niveau, de la découverte à la pratique régulière." },
  { q: "Les tarifs affichés sont-ils définitifs ?", a: "Les tarifs viennent de la grille tarifaire EKOHFIT. Les montants « à partir de » sont à confirmer avec la coach avant tout engagement." },
  { q: "La réservation en ligne est-elle active ?", a: backendEnabled
    ? "Oui : choisissez une prestation et un créneau, puis réglez en ligne via un lien de paiement sécurisé Revolut. Vous recevez une confirmation par e-mail et pouvez retrouver ou annuler votre réservation (jusqu’à 24 h avant)."
    : "Pas encore : le parcours de réservation de ce site est une démonstration. Utilisez le formulaire de contact pour être recontacté lorsque les coordonnées seront publiées." },
  { q: "Intervenez-vous dans les écoles et structures ?", a: "Oui : écoles, clubs, entreprises, collectivités, associations et structures médico-sociales. Chaque intervention est adaptée et donne lieu à un devis personnalisé." },
];
