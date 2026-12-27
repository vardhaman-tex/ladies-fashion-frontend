"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";

/**
 * Records one PAGE_VIEW per route, so "sessions" counts people who only browse.
 * The path is deliberately not sent: some routes carry private tokens.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    track("PAGE_VIEW");
  }, [pathname]);
  return null;
}
