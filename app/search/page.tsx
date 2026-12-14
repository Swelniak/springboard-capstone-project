"use client";

import { useEffect, useState } from "react";
import GameCard from "@/components/GameCard";
import type { GameSummary } from "@/lib/rawg";
import styles from "./search.module.css";

type SearchResult = {
  games: GameSummary[];
  hasMore: boolean;
};

async function fetchGames(
  term: string,
  page: number,
  signal?: AbortSignal,
): Promise<SearchResult> {
  const params = new URLSearchParams({ q: term, page: String(page) });
  const response = await fetch(`/api/games/search?${params}`, { signal });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? "search failed");
  }

  return data;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [searchedFor, setSearchedFor] = useState("");
  const [games, setGames] = useState<GameSummary[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const term = query.trim();
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setError("");

      if (!term) {
        setGames([]);
        setSearchedFor("");
        setHasMore(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const data = await fetchGames(term, 1, controller.signal);
        setGames(data.games);
        setHasMore(data.hasMore);
        setPage(1);
        setSearchedFor(term);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  async function handleLoadMore() {
    const nextPage = page + 1;
    setLoading(true);
    setError("");

    try {
      const data = await fetchGames(searchedFor, nextPage);
      setGames((current) => {
        const seen = new Set(current.map((game) => game.rawgId));
        return [
          ...current,
          ...data.games.filter((game) => !seen.has(game.rawgId)),
        ];
      });
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1>Search games</h1>

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by title, like Hades or Stardew Valley"
        aria-label="Search games"
        className={styles.input}
        autoFocus
      />

      {error && <p className={styles.error}>{error}</p>}

      {!loading && !error && searchedFor && games.length === 0 && (
        <p className={styles.message}>
          No games found for &ldquo;
          {searchedFor}&rdquo;.
        </p>
      )}

      <div className={styles.grid}>
        {games.map((game) => (
          <GameCard key={game.rawgId} game={game} />
        ))}
      </div>

      {loading && <p className={styles.message}>Searching...</p>}

      {hasMore && !loading && (
        <button
          type="button"
          onClick={handleLoadMore}
          className={styles.loadMore}
        >
          Load more
        </button>
      )}
    </main>
  );
}
