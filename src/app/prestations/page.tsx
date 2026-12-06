import type { Metadata } from "next";
import { SectionHeading } from "@/components/SectionHeading";
import { ServicesFilter } from "@/components/ServicesFilter";

export const metadata: Metadata = { title: "Prestations", description: "Prestations EKOHFIT : tarif individuel, tarifs de groupe et programmes pour les structures (entreprises, établissements médico-sociaux)." };

export default function Page() {
  return (
    <section className="section-y on-light">
      <div className="container-x">
        <SectionHeading as="h1" eyebrow="Catalogue" title="Nos prestations" lead="Tarif individuel, tarifs de groupe et programmes pour les structures." />
        <div className="mt-10"><ServicesFilter /></div>
      </div>
    </section>
  );
}
