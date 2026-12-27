"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { axisMax, labelledIndexes, shortDay } from "@/lib/analyticsFormat";
import type { DailyCountRow } from "@/services/analyticsService";

const events = (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "event" : "events"}`;

/** Single-series column chart of events per day. */
export function DailyChart({ data }: { data: DailyCountRow[] }) {
  const [active, setActive] = useState<number | null>(null);

  if (!data.some((d) => d.count > 0)) {
    return <p className="text-sm text-muted-foreground">No events in this period.</p>;
  }

  const top = axisMax(Math.max(...data.map((d) => d.count)));
  const labelled = labelledIndexes(data.length);
  const current = active === null ? null : data[active];
  // 0% at the first column and 100% at the last, so the tooltip never leaves the plot.
  const position = data.length > 1 && active !== null ? (active / (data.length - 1)) * 100 : 50;

  return (
    <div>
      <div className="flex gap-2 pt-8">
        <div className="relative h-44 w-8 shrink-0 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">
          {[top, top / 2, 0].map((tick, i) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${i * 50}%` }}>
              {tick.toLocaleString("en-IN")}
            </span>
          ))}
        </div>

        <div className="relative h-44 min-w-0 flex-1" onMouseLeave={() => setActive(null)}>
          {[0, 50, 100].map((at) => (
            <div key={at} className="absolute inset-x-0 border-t" style={{ top: `${at}%` }} />
          ))}

          {current && (
            <div
              role="status"
              className="pointer-events-none absolute -top-8 z-10 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background"
              style={{ left: `${position}%`, transform: `translateX(-${position}%)` }}
            >
              {shortDay(current.date)}: {events(current.count)}
            </div>
          )}

          <div className={cn("absolute inset-0 flex", data.length > 31 ? "gap-px" : "gap-0.5")}>
            {data.map((d, i) => (
              <button
                key={d.date}
                type="button"
                aria-label={`${shortDay(d.date)}: ${events(d.count)}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="flex h-full min-w-0 flex-1 items-end justify-center outline-none focus-visible:bg-muted"
              >
                <span
                  className={cn(
                    "w-full max-w-10 rounded-t transition-colors",
                    active === i ? "bg-primary" : "bg-primary/75"
                  )}
                  style={{ height: `${(d.count / top) * 100}%`, minHeight: d.count > 0 ? 3 : 0 }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="ml-10 flex h-6 text-xs text-muted-foreground" aria-hidden="true">
        {data.map((d, i) => (
          <div key={d.date} className="relative min-w-0 flex-1">
            {labelled.has(i) && (
              <span
                className={cn(
                  "absolute top-1.5 whitespace-nowrap",
                  i === data.length - 1 ? "right-0" : i === 0 ? "left-0" : "left-1/2 -translate-x-1/2"
                )}
              >
                {shortDay(d.date)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
