import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClassName } from "@/components/ui/primitives/button";

type Props = {
  href: string;
  children: ReactNode;
  external?: boolean;
  wide?: boolean;
};

export function ItemDetailLink({ href, children, external = false, wide = false }: Props) {
  const hitAreaClass = `group outline-none ${wide ? "flex w-full" : "inline-flex"}`;
  const face = (
    // eslint-disable-next-line keepall/button-class -- the face is pointer-events-none inside a larger link, so the link (group) carries the secondary hover and focus ring
    <span className={buttonClassName({ className: `pointer-events-none group-hover:bg-bg-raised group-hover:text-text-primary group-focus-visible:outline-1 group-focus-visible:outline-offset-2 group-focus-visible:outline-border-focus ${wide ? "w-full" : "justify-start"}` })}>
      {children}
    </span>
  );

  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={hitAreaClass}>{face}</a>
  ) : (
    <Link href={href} className={hitAreaClass}>{face}</Link>
  );
}
