import type { Metadata } from "next";
import { ConfirmationView } from "@/components/ConfirmationView";
import { ServiceUnavailable } from "@/components/ServiceUnavailable";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: "Confirmation", robots: { index: false, follow: false } };

export default function Page() {
  return <section className="section-y on-light"><div className="container-x">{backendEnabled ? <ConfirmationView /> : <ServiceUnavailable what="Le suivi de réservation" />}</div></section>;
}
