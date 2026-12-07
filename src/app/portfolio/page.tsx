"use client";
import { useEffect } from "react";
import { portfolioUrl } from "@/data/site";

/** Ancienne page portfolio : redirige vers le portfolio Canva. */
export default function Page() {
  useEffect(() => { window.location.replace(portfolioUrl); }, []);
  return (
    <section className="section-y on-light">
      <div className="container-x">
        <p>Redirection vers le portfolio… <a href={portfolioUrl} className="link-u font-bold">Cliquez ici si rien ne se passe</a>.</p>
      </div>
    </section>
  );
}
