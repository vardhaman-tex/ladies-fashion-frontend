import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";

export type EventType =
  | "PAGE_VIEW"
  | "PRODUCT_VIEW"
  | "ADD_TO_CART"
  | "REMOVE_FROM_CART"
  | "CHECKOUT_START"
  | "ORDER_PLACED"
  | "SEARCH"
  | "COUPON_APPLIED";

function getSessionId(): string {
  try {
    const key = "lf_sid";
    let sid = localStorage.getItem(key);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(key, sid);
    }
    return sid;
  } catch {
    return "unknown";
  }
}

/**
 * Records a shopper's event. The shop's own staff are left out: nothing under
 * /admin counts, and neither does anything a signed-in admin does.
 */
export function track(
  eventType: EventType,
  opts: { refId?: string; refSlug?: string } = {}
): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname.startsWith("/admin")) return;
  const sessionId = getSessionId();

  const send = () => {
    if (useAuthStore.getState().user?.roles?.includes("ROLE_ADMIN")) return;
    // Fire-and-forget: errors are silently swallowed so tracking never breaks UX
    api
      .post("/api/v1/analytics/events", {
        sessionId,
        eventType,
        refId: opts.refId ?? null,
        refSlug: opts.refSlug ?? null,
      })
      .catch(() => {});
  };

  // On first load we do not yet know who this is, so hold the event until we do.
  if (!useAuthStore.getState().isLoading) return send();
  const unsubscribe = useAuthStore.subscribe((state) => {
    if (state.isLoading) return;
    unsubscribe();
    send();
  });
}
