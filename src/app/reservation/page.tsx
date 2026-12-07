import type { Metadata } from "next";
import { SectionHeading } from "@/components/SectionHeading";
import { BookingFlow } from "@/components/BookingFlow";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: backendEnabled ? "Réservation" : "Réservation (démonstration)", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="section-y on-light">
      <div className="container-x">
        <SectionHeading as="h1" eyebrow={backendEnabled ? "Réservation" : "Démonstration"} title="Réserver une séance" className="mx-auto mb-10 max-w-3xl" />
        <BookingFlow />
      </div>
    </section>
  );
}
