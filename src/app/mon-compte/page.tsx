import type { Metadata } from "next";
import { SectionHeading } from "@/components/SectionHeading";
import { AccountView } from "@/components/AccountView";
import { ServiceUnavailable } from "@/components/ServiceUnavailable";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: "Retrouver ma réservation", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="section-y on-light"><div className="container-x">
      <SectionHeading as="h1" eyebrow="Espace client" title="Retrouver ma réservation" className="mb-8" />
      {backendEnabled ? <AccountView /> : <ServiceUnavailable what="Le suivi de réservation" />}
    </div></section>
  );
}
