import type { Metadata } from "next";
import { ConfirmationView } from "@/components/ConfirmationView";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: backendEnabled ? "Confirmation" : "Confirmation (démonstration)", robots: { index: false, follow: false } };

export default function Page() {
  return <section className="section-y on-light"><div className="container-x"><ConfirmationView /></div></section>;
}
