import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { adminToken, isAdmin } from "@/lib/admin-auth";

afterEach(() => vi.unstubAllEnvs());

describe("admin session token", () => {
  it("expires a signed session after eight hours", () => {
    vi.stubEnv("ADMIN_PASSWORD", "a-secure-test-password-with-more-than-32-bytes");
    const now = Date.UTC(2026, 0, 1);
    const token = adminToken(now);
    const request = (value: string) => new NextRequest("https://nptelboard.example/admin", { headers: { cookie: `nb_admin=${value}` } });

    expect(isAdmin(request(token), now + 1000)).toBe(true);
    expect(isAdmin(request(token), now + 8 * 60 * 60 * 1000 + 1000)).toBe(false);
    expect(isAdmin(request(`${token}x`), now + 1000)).toBe(false);
  });
});
