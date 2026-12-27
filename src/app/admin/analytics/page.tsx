"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart2,
  Users,
  MousePointerClick,
  ShoppingCart,
  Package,
  TrendingUp,
  Download,
  Percent,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DailyChart } from "@/components/admin/analytics/DailyChart";
import { analyticsCsv } from "@/lib/analyticsFormat";
import {
  getAnalyticsSummary,
  getDailyBreakdown,
  getTopProducts,
  getTopUsers,
} from "@/services/analyticsService";
import type {
  AnalyticsSummary,
  DailyCountRow,
  TopProductRow,
  UserActivityRow,
} from "@/services/analyticsService";

/* ── helpers ───────────────────────────────────────────────────────────── */

function pct(a: number, b: number): string {
  if (b === 0) return "—";
  return `${Math.round((a / b) * 100)}%`;
}

function fmt(n: number): string {
  return n.toLocaleString("en-IN");
}

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function exportCSV(
  summary: AnalyticsSummary,
  daily: DailyCountRow[],
  products: TopProductRow[],
  users: UserActivityRow[]
) {
  // The byte-order mark makes Excel read non-English names as UTF-8.
  const blob = new Blob(["\uFEFF", analyticsCsv(summary, daily, products, users)], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `analytics-${summary.days}d.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── sub-components ─────────────────────────────────────────────────────── */

const CARD = "rounded-xl border bg-card p-4";

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub: string;
}) {
  return (
    <div className={CARD}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums">{typeof value === "number" ? fmt(value) : value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  children,
  note,
}: {
  icon: React.ElementType;
  children: React.ReactNode;
  note?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="flex items-center gap-1.5 font-heading text-lg font-semibold">
        <Icon className="size-4 text-primary" aria-hidden="true" /> {children}
      </h2>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
      <span className="text-destructive">Could not load this data.</span>
      <Button variant="outline" className="h-11" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function FunnelBar({
  label,
  value,
  max,
  note,
}: {
  label: string;
  value: number;
  max: number;
  note?: string;
}) {
  const width = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">{fmt(value)}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${width}%` }} />
      </div>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

/* ── skeleton ─────────────────────────────────────────────────────────── */

function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn("animate-pulse rounded bg-muted", className)} style={style} />;
}

/* ── main page ───────────────────────────────────────────────────────────── */

const DAY_OPTIONS = [7, 14, 30, 90] as const;
type DayOption = (typeof DAY_OPTIONS)[number];

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<DayOption>(30);

  const summaryQuery = useQuery<AnalyticsSummary>({
    queryKey: ["admin", "analytics", "summary", days],
    queryFn: () => getAnalyticsSummary(days),
  });
  const dailyQuery = useQuery<DailyCountRow[]>({
    queryKey: ["admin", "analytics", "daily", days],
    queryFn: () => getDailyBreakdown(days),
  });
  const productsQuery = useQuery<TopProductRow[]>({
    queryKey: ["admin", "analytics", "top-products", days],
    queryFn: () => getTopProducts(days, 10),
  });
  const usersQuery = useQuery<UserActivityRow[]>({
    queryKey: ["admin", "analytics", "users", days],
    queryFn: () => getTopUsers(days, 20),
  });

  const summary = summaryQuery.data;
  const daily = dailyQuery.data ?? [];
  const topProducts = productsQuery.data ?? [];
  const topUsers = usersQuery.data ?? [];

  const funnel = summary?.funnel;
  const funnelMax = funnel
    ? Math.max(funnel.productViews, funnel.addToCarts, funnel.checkoutStarts, funnel.ordersPlaced)
    : 0;

  const conversionRate = summary && summary.uniqueSessions > 0
    ? `${((summary.funnel.ordersPlaced / summary.uniqueSessions) * 100).toFixed(1)}%`
    : "—";
  const abandonment = funnel && funnel.addToCarts > 0 && funnel.abandonedCarts !== undefined
    ? `${((funnel.abandonedCarts / funnel.addToCarts) * 100).toFixed(1)}%`
    : "—";
  const abandonmentNote = funnel?.addToCarts === 0
    ? "No carts yet"
    : "of carts ended without an order";
  const eventsPerSession = summary && summary.uniqueSessions > 0
    ? (summary.totalEvents / summary.uniqueSessions).toFixed(1)
    : "0";

  const canExport = summary && daily.length > 0;

  return (
    <div className="space-y-6 p-4 md:p-6">

      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Analytics</h1>
          <p className="text-sm text-muted-foreground">What shoppers did on the store</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Date range" className="flex gap-1 rounded-lg border bg-card p-1 text-sm">
            {DAY_OPTIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={cn(
                  "min-h-11 min-w-11 rounded-md px-3 font-medium",
                  days === d
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {d}d
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            className="h-[3.25rem]"
            disabled={!canExport}
            onClick={() => canExport && exportCSV(summary, daily, topProducts, topUsers)}
          >
            <Download className="size-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* headline numbers */}
      {summaryQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <StatCard icon={Users} label="Visitor sessions" value={summary.uniqueSessions} sub="one per browser" />
          <StatCard
            icon={MousePointerClick}
            label="Events"
            value={summary.totalEvents}
            sub={`${eventsPerSession} per session`}
          />
          <StatCard icon={BarChart2} label="Logged-in users" value={summary.uniqueUsers} sub="signed in during the period" />
          <StatCard
            icon={ShoppingCart}
            label="Sessions with an order"
            value={summary.funnel.ordersPlaced}
            sub="counted from the checkout page"
          />
          <StatCard icon={Percent} label="Conversion rate" value={conversionRate} sub="of sessions placed an order" />
          <StatCard icon={ShoppingCart} label="Cart abandonment" value={abandonment} sub={abandonmentNote} />
        </div>
      ) : (
        <div className={CARD}><LoadError onRetry={() => summaryQuery.refetch()} /></div>
      )}

      {/* daily events chart */}
      <div className={CARD}>
        <SectionTitle icon={BarChart2}>Daily events</SectionTitle>
        {dailyQuery.isLoading ? (
          <Skeleton className="h-52" />
        ) : dailyQuery.isError ? (
          <LoadError onRetry={() => dailyQuery.refetch()} />
        ) : (
          <DailyChart key={days} data={daily} />
        )}
      </div>

      {/* funnel + top products */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className={CARD}>
          <SectionTitle icon={TrendingUp} note="Sessions that reached each step">Purchase funnel</SectionTitle>
          {summaryQuery.isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-8" />)}
            </div>
          ) : !funnel ? (
            <LoadError onRetry={() => summaryQuery.refetch()} />
          ) : (
            <div className="space-y-3">
              <FunnelBar label="Viewed a product" value={funnel.productViews} max={funnelMax} />
              <FunnelBar
                label="Added to cart"
                value={funnel.addToCarts}
                max={funnelMax}
                note={`${pct(funnel.addToCarts, funnel.productViews)} of those who viewed`}
              />
              <FunnelBar
                label="Started checkout"
                value={funnel.checkoutStarts}
                max={funnelMax}
                note={`${pct(funnel.checkoutStarts, funnel.addToCarts)} of those who added`}
              />
              <FunnelBar
                label="Placed an order"
                value={funnel.ordersPlaced}
                max={funnelMax}
                note={`${pct(funnel.ordersPlaced, funnel.checkoutStarts)} of those who started checkout`}
              />
            </div>
          )}
        </div>

        <div className={CARD}>
          <SectionTitle icon={Package}>Top products</SectionTitle>
          {productsQuery.isLoading ? (
            <div className="space-y-2">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : productsQuery.isError ? (
            <LoadError onRetry={() => productsQuery.refetch()} />
          ) : topProducts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No product views yet.</p>
          ) : (
            <div className="divide-y text-sm">
              <div className="grid grid-cols-[1fr_3rem_3rem] gap-2 pb-1.5 text-xs font-medium text-muted-foreground">
                <span>Product</span>
                <span className="text-right">Views</span>
                <span className="text-right">Carts</span>
              </div>
              {topProducts.map((p) => (
                <div key={p.slug} className="grid grid-cols-[1fr_3rem_3rem] items-center gap-2">
                  <Link
                    href={`/products/${p.slug}`}
                    target="_blank"
                    className="flex min-h-11 min-w-0 items-center font-medium text-primary hover:underline"
                  >
                    <span className="truncate">{p.name || p.slug}</span>
                  </Link>
                  <span className="text-right tabular-nums">{fmt(p.views)}</span>
                  <span className="text-right tabular-nums text-muted-foreground">{fmt(p.addToCarts)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* user activity */}
      <div className={CARD}>
        <SectionTitle icon={Clock} note="Logged-in users only">User activity</SectionTitle>
        {usersQuery.isLoading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10" />)}
          </div>
        ) : usersQuery.isError ? (
          <LoadError onRetry={() => usersQuery.refetch()} />
        ) : topUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No logged-in user activity in this period.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-sm">
              <thead>
                <tr className="border-b text-left text-xs font-medium text-muted-foreground">
                  <th className="pb-2 pr-4 font-medium">Email</th>
                  <th className="pb-2 pr-4 font-medium">Name</th>
                  <th className="pb-2 pr-4 text-right font-medium">Events</th>
                  <th className="pb-2 font-medium">Last seen</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {topUsers.map((u) => (
                  <tr key={u.userId} className="group">
                    <td className="py-2 pr-4 font-medium">{u.email}</td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {u.firstName} {u.lastName}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">{fmt(u.eventCount)}</td>
                    <td className="py-2 text-xs text-muted-foreground">{fmtDate(u.lastSeen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
