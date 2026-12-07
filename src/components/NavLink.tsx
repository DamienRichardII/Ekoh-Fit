import Link from "next/link";
import type { ReactNode } from "react";

/** Lien interne (next/link) ou externe (nouvel onglet) selon l’adresse. */
export function NavLink({ href, className, children, ...rest }: { href: string; className?: string; children: ReactNode; "aria-current"?: "page" }) {
  if (/^https?:\/\//.test(href)) return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
  return <Link href={href} className={className} {...rest}>{children}</Link>;
}
