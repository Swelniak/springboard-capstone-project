"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { GAME_STATUSES, type GameStatus } from "@/lib/gameStatuses";
import styles from "./SaveGamePanel.module.css";

type SavedGameInfo = {
  status: GameStatus;
};

type SaveGamePanelProps = {
  rawgId: number;
};

export default function SaveGamePanel({ rawgId }: SaveGamePanelProps) {
  const { user, loading } = useAuth();
  const [savedGame, setSavedGame] = useState<SavedGameInfo | null>(null);
  const [checking, setChecking] = useState(true);
  const [status, setStatus] = useState<GameStatus>("Want to Play");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;

    let ignore = false;

    fetch(`/api/library/${rawgId}`)
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((data) => {
        if (!ignore) setSavedGame(data.savedGame);
      })
      .catch(() => {
        if (!ignore) setError("Couldn't check your library");
      })
      .finally(() => {
        if (!ignore) setChecking(false);
      });

    return () => {
      ignore = true;
    };
  }, [user, rawgId]);

  async function handleAdd() {
    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawgId, status }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Couldn't add this game");
        return;
      }

      setSavedGame(data.savedGame);
    } catch {
      setError("Couldn't add this game");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className={styles.panel} />;
  }

  if (!user) {
    return (
      <div className={styles.panel}>
        <Link href={`/login?next=/games/${rawgId}`} className={styles.button}>
          Log in to add this game
        </Link>
      </div>
    );
  }

  if (checking) {
    return <div className={styles.panel}>Checking your library...</div>;
  }

  if (savedGame) {
    return (
      <div className={styles.panel}>
        <p>
          In your library:{" "}
          <span className={styles.status}>{savedGame.status}</span>
        </p>
        <Link href={`/dashboard/${rawgId}`} className={styles.button}>
          Edit
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <label className={styles.label}>
        Status
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value as GameStatus)}
          className={styles.select}
        >
          {GAME_STATUSES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={handleAdd}
        disabled={saving}
        className={styles.button}
      >
        {saving ? "Adding..." : "Add to library"}
      </button>

      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
