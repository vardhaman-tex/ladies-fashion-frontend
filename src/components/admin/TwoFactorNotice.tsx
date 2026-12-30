"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";

import { getTwoFactorEnabled } from "@/services/twoFactorService";

/** Shown on every admin page until two-step sign-in is on. */
export function TwoFactorNotice() {
  const pathname = usePathname();
  const { data: enabled } = useQuery({ queryKey: ["admin", "two-factor"], queryFn: getTwoFactorEnabled });
  if (enabled !== false || pathname === "/admin/security") return null;
  return (
    <div className="m-4 mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
      <ShieldAlert className="size-4 shrink-0 text-destructive" />
      <span>Your admin account is protected by a password only.</span>
      <Link href="/admin/security" className="font-medium text-primary underline underline-offset-2">
        Turn on two-step sign-in
      </Link>
    </div>
  );
}
