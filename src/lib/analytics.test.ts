import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const post = vi.hoisted(() => vi.fn(() => Promise.resolve()));
vi.mock("@/lib/api", () => ({ api: { post }, onSessionExpired: vi.fn() }));
vi.mock("@/services/authService", () => ({ getMe: vi.fn() }));

import { track } from "./analytics";
import { useAuthStore } from "@/stores/authStore";
import type { User } from "@/types/auth";

const visit = (pathname: string) => vi.stubGlobal("window", { location: { pathname } });
const admin = { roles: ["ROLE_ADMIN"] } as unknown as User;

beforeEach(() => {
  post.mockClear();
  visit("/products/suit");
  useAuthStore.setState({ user: null, isLoading: false });
});
afterEach(() => vi.unstubAllGlobals());

describe("track", () => {
  it("records a shopper's event", () => {
    track("PRODUCT_VIEW");
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("ignores admin pages and admin users", () => {
    visit("/admin/analytics");
    track("PAGE_VIEW");
    visit("/products/suit");
    useAuthStore.setState({ user: admin });
    track("PRODUCT_VIEW");
    expect(post).not.toHaveBeenCalled();
  });

  it("waits to learn who is signed in before recording", () => {
    useAuthStore.setState({ isLoading: true });
    track("PAGE_VIEW");
    expect(post).not.toHaveBeenCalled();
    useAuthStore.setState({ isLoading: false });
    useAuthStore.setState({ isLoading: false });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("drops the queued event if the visitor turns out to be an admin", () => {
    useAuthStore.setState({ isLoading: true });
    track("PAGE_VIEW");
    useAuthStore.setState({ user: admin, isLoading: false });
    expect(post).not.toHaveBeenCalled();
  });
});
