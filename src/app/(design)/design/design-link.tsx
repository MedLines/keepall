"use client";

import Link from "next/link";
import { useSyncExternalStore, type ComponentProps } from "react";
import { DESIGN_HOST, designPath } from "@/app/design-site";

const subscribeNever = () => () => {};
const readOnDesignHost = () => window.location.hostname === DESIGN_HOST;
const serverOnDesignHost = () => false;

/**
 * Whether the page is served from design.keepall.app. The static HTML is built for /design, so the
 * server and hydration say false and links switch to the root form right after hydration.
 */
export function useOnDesignHost(): boolean {
  return useSyncExternalStore(subscribeNever, readOnDesignHost, serverOnDesignHost);
}

/** A link to a design page by slug ("" is the introduction) that works on both hosts. */
export function DesignLink({ slug, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { slug: string }) {
  const onDesignHost = useOnDesignHost();
  return <Link href={designPath(slug, onDesignHost)} {...props} />;
}
