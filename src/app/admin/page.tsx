import type { Metadata } from "next";
import { SectionHeading } from "@/components/SectionHeading";
import { AdminApp } from "@/components/AdminApp";
import { ServiceUnavailable } from "@/components/ServiceUnavailable";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false, nocache: true } };

export default function Page() {
  return (
    <section className="section-y on-light"><div className="container-x">
      <SectionHeading as="h1" eyebrow="Espace privé" title="Administration" className="mb-8" />
      {backendEnabled ? <AdminApp /> : <ServiceUnavailable what="L’administration" />}
    </div></section>
  );
}
