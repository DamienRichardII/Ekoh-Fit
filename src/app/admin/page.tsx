import type { Metadata } from "next";
import { AdminShell } from "@/components/AdminShell";
import { AdminApp } from "@/components/AdminApp";
import { ServiceUnavailable } from "@/components/ServiceUnavailable";
import { backendEnabled } from "@/lib/config";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false, nocache: true } };

export default function Page() {
  return (
    <AdminShell>
      {backendEnabled ? <AdminApp /> : <ServiceUnavailable what="L’administration" />}
    </AdminShell>
  );
}
