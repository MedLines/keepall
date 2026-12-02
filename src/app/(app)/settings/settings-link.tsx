"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@/components/ui/primitives/icons";
import { buttonClassName } from "@/components/ui/primitives/button";
import { useSitePath } from "../../use-site-path";

/**
 * Full-width link row with a trailing arrow that leads to another settings section or page. A website
 * page ("/help/…") opens in the interface language: /fr/help/… when French is chosen.
 *
 * @import import { SettingsLink } from "@/app/(app)/settings/settings-link";
 */
export function SettingsLink({ href, children, primary = false, prefetch }: {
  href: string;
  children: ReactNode;
  primary?: boolean;
  /** false for a heavy page (/licenses) that should load only when opened. */
  prefetch?: false;
}) {
  const sitePath = useSitePath();
  const className = buttonClassName({ variant: primary ? "primary" : "secondary", size: "lg", className: "justify-between" });
  const content = <><span>{children}</span><ArrowRightIcon /></>;
  return href.startsWith("#")
    ? <a href={href} className={className}>{content}</a>
    : <Link href={sitePath(href)} prefetch={prefetch} className={className}>{content}</Link>;
}
