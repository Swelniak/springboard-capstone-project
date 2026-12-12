import { describe, expect, it } from "vitest";
import { getSafeRedirect } from "@/lib/redirects";

describe("getSafeRedirect", () => {
  it("allows paths on this site", () => {
    expect(getSafeRedirect("/games/274755")).toBe("/games/274755");
    expect(getSafeRedirect("/dashboard?status=Playing")).toBe(
      "/dashboard?status=Playing",
    );
  });

  it("falls back to the dashboard when there is no next value", () => {
    expect(getSafeRedirect(null)).toBe("/dashboard");
    expect(getSafeRedirect("")).toBe("/dashboard");
  });

  it.each([
    "https://evil.example.com",
    "//evil.example.com",
    "/\\evil.example.com",
    "javascript:alert(1)",
    "dashboard",
  ])("blocks the unsafe redirect %s", (next) => {
    expect(getSafeRedirect(next)).toBe("/dashboard");
  });
});