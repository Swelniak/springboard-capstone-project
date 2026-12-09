import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LibraryCard from "@/components/LibraryCard";
import { getCurrentUserId } from "@/lib/auth";
import { GAME_STATUSES, isGameStatus } from "@/lib/gameStatuses";
import { getLibrary } from "@/lib/library";
import styles from "./dashboard.module.css";

export const metadata: Metadata = {
  title: "My Library | Save File",
};

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>My Library</h1>
      <Suspense
        fallback={<p className={styles.message}>Loading your library...</p>}
      >
        <Library searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Library({
  searchParams,
}: Pick<PageProps<"/dashboard">, "searchParams">) {
  const { status } = await searchParams;
  const activeStatus = isGameStatus(status) ? status : null;

  const userId = await getCurrentUserId();
  if (!userId) redirect("/login?next=/dashboard");

  const games = await getLibrary(userId, activeStatus);

  return (
    <>
      <nav className={styles.tabs} aria-label="Filter by status">
        <Link
          href="/dashboard"
          aria-current={activeStatus === null ? "page" : undefined}
          className={styles.tab}
        >
          All
        </Link>
        {GAME_STATUSES.map((option) => (
          <Link
            key={option}
            href={`/dashboard?status=${encodeURIComponent(option)}`}
            aria-current={activeStatus === option ? "page" : undefined}
            className={styles.tab}
          >
            {option}
          </Link>
        ))}
      </nav>

      {games.length === 0 ? (
        <p className={styles.message}>
          {activeStatus ? (
            `No games marked "${activeStatus}" yet`
          ) : (
            <>
              Your library is empty.{" "}
              <Link href="/search">Search for a game</Link> to add it.
            </>
          )}
        </p>
      ) : (
        <div className={styles.grid}>
          {games.map((game) => (
            <LibraryCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </>
  );
}
