"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GAME_STATUSES, type GameStatus } from "@/lib/gameStatuses";
import type { LibraryGameDetails } from "@//lib/library";
import { NOTES_MAX_LENGTH, REVIEW_MAX_LENGTH } from "@/lib/libraryUpdates";
import styles from "./EditGameForm.module.css";

const RATING_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

type EditGameFormProps = {
  game: LibraryGameDetails;
};

export default function EditGameForm({ game }: EditGameFormProps) {
  const router = useRouter();

  const [status, setStatus] = useState<GameStatus>(game.status);
  const [rating, setRating] = useState(
    game.rating === null ? "" : String(game.rating),
  );
  const [hoursPlayed, setHoursPlayed] = useState(String(game.hoursPlayed));
  const [isFavorite, setIsFavorite] = useState(game.isFavorite);
  const [review, setReview] = useState(game.review);
  const [notes, setNotes] = useState(game.notes);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/library/${game.rawgId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          rating: rating === "" ? null : Number(rating),
          hoursPlayed: hoursPlayed === "" ? 0 : Number(hoursPlayed),
          isFavorite,
          review,
          notes,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Couldn't save your changes");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Remove ${game.title} from your library?`)) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch(`/api/library/${game.rawgId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Couldn't remove this game");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.row}>
        <label className={styles.label}>
          Status
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as GameStatus)}
            className={styles.input}
          >
            {GAME_STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.label}>
          Rating
          <select
            value={rating}
            onChange={(event) => setRating(event.target.value)}
            className={styles.input}
          >
            <option value="">No rating</option>
            {RATING_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option} ★
              </option>
            ))}
          </select>
        </label>

        <label className={styles.label}>
          Hours played
          <input
            type="number"
            min={0}
            max={100000}
            step={0.5}
            value={hoursPlayed}
            onChange={(event) => setHoursPlayed(event.target.value)}
            className={styles.input}
          />
        </label>
      </div>

      <label className={styles.checkbox}>
        <input
          type="checkbox"
          checked={isFavorite}
          onChange={(event) => setIsFavorite(event.target.checked)}
        />
        Favorite
      </label>

      <label className={styles.label}>
        Review
        <textarea
          value={review}
          onChange={(event) => setReview(event.target.value)}
          maxLength={REVIEW_MAX_LENGTH}
          rows={5}
          placeholder="What did you think?"
          className={styles.input}
        />
        <span className={styles.hint}>
          {review.length}/{REVIEW_MAX_LENGTH}
        </span>
      </label>

      <label className={styles.label}>
        Private notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={NOTES_MAX_LENGTH}
          rows={3}
          placeholder="Where you left off, tips, anything for yourself"
          className={styles.input}
        />
      </label>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <button type="submit" disabled={busy} className={styles.save}>
          {busy ? "Saving..." : "Save changes"}
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className={styles.remove}
        >
          Remove from library
        </button>
      </div>
    </form>
  );
}
