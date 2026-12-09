import { isGameStatus, type GameStatus } from "@/lib/gameStatuses";

export const REVIEW_MAX_LENGTH = 2000;
export const NOTES_MAX_LENGTH = 5000;

export type LibraryUpdate = {
  status?: GameStatus;
  rating?: number | null;
  review?: string;
  notes?: string;
  hoursPlayed?: number;
  isFavorite?: boolean;
};

type ParseResult = { updates: LibraryUpdate } | { error: string };

export function parseLibraryUpdate(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null) {
    return { error: "Request body must be a JSON object" };
  }

  const input = body as Record<string, unknown>;
  const updates: LibraryUpdate = {};

  if ("status" in input) {
    if (!isGameStatus(input.status)) return { error: "Status is not valid" };
    updates.status = input.status;
  }

  if ("rating" in input) {
    const rating = input.rating;
    const isValidRating =
      rating === null ||
      (typeof rating === "number" &&
        rating >= 0.5 &&
        rating <= 5 &&
        Number.isInteger(rating * 2));
    if (!isValidRating) {
      return {
        error: "Rating must be from 0.5 to 5 in half-star steps, or null",
      };
    }
    updates.rating = rating;
  }

  if ("review" in input) {
    if (
      typeof input.review !== "string" ||
      input.review.length > REVIEW_MAX_LENGTH
    ) {
      return {
        error: `Review must be text of ${REVIEW_MAX_LENGTH} characters or fewer`,
      };
    }
    updates.review = input.review;
  }

  if ("notes" in input) {
    if (
      typeof input.notes !== "string" ||
      input.notes.length > NOTES_MAX_LENGTH
    ) {
      return {
        error: `Notes must be text of ${NOTES_MAX_LENGTH} characters or fewer`,
      };
    }
    updates.notes = input.notes;
  }

  if ("hoursPlayed" in input) {
    const hours = input.hoursPlayed;
    if (
      typeof hours !== "number" ||
      !Number.isFinite(hours) ||
      hours < 0 ||
      hours > 100000
    ) {
      return { error: "Hours played must be a number from 0 to 100000" };
    }
    updates.hoursPlayed = hours;
  }

  if ("isFavorite" in input) {
    if (typeof input.isFavorite !== "boolean") {
      return { error: "isFavorite must be true or false" };
    }
    updates.isFavorite = input.isFavorite;
  }

  if (Object.keys(updates).length === 0) {
    return { error: "Nothing to update" };
  }

  return { updates };
}
