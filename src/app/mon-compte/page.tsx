import type { Metadata } from "next";
import { SectionHeading } from "@/components/SectionHeading";
import { AccountView } from "@/components/AccountView";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: backendEnabled ? "Mon compte" : "Espace client (démonstration)", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <section className="section-y on-light"><div className="container-x">
      <SectionHeading as="h1" eyebrow={backendEnabled ? "Espace client" : "Démonstration"} title={backendEnabled ? "Retrouver ma réservation" : "Mon compte"} className="mb-8" />
      <AccountView />
    </div></section>
  );
}
