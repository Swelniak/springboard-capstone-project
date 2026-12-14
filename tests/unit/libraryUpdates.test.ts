import { describe, expect, it } from "vitest";
import { parseLibraryUpdate } from "@/lib/libraryUpdates";

describe("parseLibraryUpdate", () => {
  it("accepts a vaild update with every field", () => {
    const result = parseLibraryUpdate({
      status: "Completed",
      rating: 4.5,
      review: "Great game",
      notes: "Beat it on hard",
      hoursPlayed: 32,
      isFavorite: true,
    });

    expect(result).toEqual({
      updates: {
        status: "Completed",
        rating: 4.5,
        review: "Great game",
        notes: "Beat it on hard",
        hoursPlayed: 32,
        isFavorite: true,
      },
    });
  });

  it("accepts a single field", () => {
    expect(parseLibraryUpdate({ rating: 3 })).toEqual({
      updates: { rating: 3 },
    });
  });

  it("allows null to clear a rating", () => {
    expect(parseLibraryUpdate({ rating: null })).toEqual({
      updates: { rating: null },
    });
  });

  it.each([0, 0.25, 4.3, 5.5, "4", Number.NaN])(
    "rejects the rating %s",
    (rating) => {
      expect(parseLibraryUpdate({ rating })).toHaveProperty("error");
    },
  );

  it("rejects a status that isnt one of the four", () => {
    expect(parseLibraryUpdate({ status: "Beaten" })).toEqual({
      error: "Status is not valid",
    });
  });

  it("rejects a review over 2000 characters", () => {
    expect(parseLibraryUpdate({ review: "a".repeat(2001) })).toHaveProperty(
      "error",
    );
  });
  it.each([-1, Number.POSITIVE_INFINITY, "10"])(
    "rejects hoursPlayed of %s",
    (hoursPlayed) => {
      expect(parseLibraryUpdate({ hoursPlayed })).toHaveProperty("error");
    },
  );

  it("rejects isFavorite that isn't a boolean", () => {
    expect(parseLibraryUpdate({ isFavorite: "yes" })).toHaveProperty("error");
  });

  it("ignores fields that can't be changed, like user and title", () => {
    expect(
      parseLibraryUpdate({ user: "someone-else", title: "Hacked", rating: 2 }),
    ).toEqual({
      updates: { rating: 2 },
    });
  });

  it("rejects a body with nothing to update", () => {
    expect(parseLibraryUpdate({})).toEqual({ error: "Nothing to update" });
    expect(parseLibraryUpdate({ title: "Hacked" })).toEqual({
      error: "Nothing to update",
    });
  });

  it.each([null, "text", 42])(
    "rejects a body that isn't an object: %s",
    (body) => {
      expect(parseLibraryUpdate(body)).toHaveProperty("error");
    },
  );
});