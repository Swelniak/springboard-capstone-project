import { describe, expect, it } from "vitest";
import { GAME_STATUSES, isGameStatus } from "@/lib/gameStatuses";

describe("isGameStatus", () => {
  it("accepts all four statuses", () => {
    for (const status of GAME_STATUSES) {
      expect(isGameStatus(status)).toBe(true);
    }
  });

  it.each(["want to play", "Beaten", "", null, undefined, 1])(
    "rejects %s",
    (value) => {
      expect(isGameStatus(value)).toBe(false);
    },
  );
});