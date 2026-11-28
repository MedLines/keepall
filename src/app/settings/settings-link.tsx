"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "../shell-icons";
import { buttonClassName } from "@/components/ui/button";
import { useSitePath } from "../use-site-path";

/**
 * Full-width link row with a trailing arrow that leads to another settings section or page. A website
 * page ("/help/…") opens in the interface language: /fr/help/… when French is chosen.
 *
 * @import import { SettingsLink } from "@/app/settings/settings-link";
 */
export function SettingsLink({ href, children, primary = false }: {
  href: string;
  children: ReactNode;
  primary?: boolean;
}) {
  const sitePath = useSitePath();
  const className = buttonClassName({ variant: primary ? "primary" : "secondary", size: "lg", className: `justify-between gap-3 py-2 ${primary ? "" : "text-text-primary"}` });
  const content = <><span>{children}</span><ArrowRightIcon className="size-4" /></>;
  return href.startsWith("#")
    ? <a href={href} className={className}>{content}</a>
    : <Link href={sitePath(href)} className={className}>{content}</Link>;
}
