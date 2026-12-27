import type {
  AnalyticsSummary,
  DailyCountRow,
  TopProductRow,
  UserActivityRow,
} from "@/services/analyticsService";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-21" → "21 Dec". Parsed by hand so no timezone can move the day. */
export function shortDay(isoDate: string): string {
  const [, month, day] = isoDate.split("-").map(Number);
  return MONTHS[month - 1] ? `${day} ${MONTHS[month - 1]}` : isoDate;
}

/** A round, even top for the y-axis, so the midpoint tick is a whole number. */
export function axisMax(largest: number): number {
  if (largest <= 2) return 2;
  const unit = 10 ** Math.floor(Math.log10(largest));
  const step = [1, 2, 4, 6, 8, 10].find((s) => s * unit >= largest)!;
  return step * unit;
}

/** Which columns get a date label: evenly spaced and always including the latest. */
export function labelledIndexes(length: number, maxLabels = 4): Set<number> {
  const step = Math.max(1, Math.ceil(length / maxLabels));
  const indexes = new Set<number>();
  for (let i = length - 1; i >= 0; i -= step) indexes.add(i);
  return indexes;
}

/**
 * One CSV field. Text a spreadsheet would read as a formula is prefixed with an
 * apostrophe: names and slugs are typed by people we do not control.
 */
function csvCell(value: string | number | null | undefined): string {
  if (typeof value === "number") return String(value);
  let text = value ?? "";
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function analyticsCsv(
  summary: AnalyticsSummary,
  daily: DailyCountRow[],
  products: TopProductRow[],
  users: UserActivityRow[]
): string {
  const rows: (string | number | null | undefined)[][] = [
    ["=== Summary ==="],
    ["Period (days)", summary.days],
    ["Total Events", summary.totalEvents],
    ["Unique Sessions", summary.uniqueSessions],
    ["Logged-in Users", summary.uniqueUsers],
    ["Sessions With An Order", summary.funnel.ordersPlaced],
    [],
    ["=== Daily Events ==="],
    ["Date", "Events"],
    ...daily.map((d) => [d.date, d.count]),
    [],
    ["=== Top Products ==="],
    ["Name", "Slug", "Views", "Add-to-carts"],
    ...products.map((p) => [p.name, p.slug, p.views, p.addToCarts]),
    [],
    ["=== User Activity ==="],
    ["Email", "First Name", "Last Name", "Events", "Last Seen"],
    ...users.map((u) => [u.email, u.firstName, u.lastName, u.eventCount, u.lastSeen]),
  ];
  // Section headings start with "=" on purpose, so they skip the escaping.
  return rows
    .map((row) =>
      row.length === 1 ? `"${String(row[0]).replace(/=/g, "").trim()}"` : row.map(csvCell).join(",")
    )
    .join("\n");
}
