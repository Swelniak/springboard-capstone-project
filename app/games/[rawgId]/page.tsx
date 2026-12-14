import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGameDetails, RawgError } from "@/lib/rawg";
import styles from "./game.module.css";
import SaveGamePanel from "@/components/SaveGamePanel";

async function loadGame(rawgId: string) {
  const id = Number(rawgId);
  if (!Number.isInteger(id) || id < 1) notFound();

  try {
    return await getGameDetails(id);
  } catch (error) {
    if (error instanceof RawgError && error.status === 404) notFound();
    throw error;
  }
}

export default async function GamePage({
  params,
}: PageProps<"/games/[rawgId]">) {
  const { rawgId } = await params;
  const game = await loadGame(rawgId);
  const year = game.released?.slice(0, 4) ?? "TBA";

  return (
    <main className={styles.page}>
      <Link href="/search" className={styles.back}>
        &larr; Back to search
      </Link>

      <section className={styles.hero}>
        <div className={styles.cover}>
          {game.coverUrl ? (
            <Image
              src={game.coverUrl}
              alt={`Cover art for ${game.title}`}
              fill
              priority
              sizes="(max-width: 800px) 100vw, 480px"
              className={styles.image}
            />
          ) : (
            <span className={styles.noCover}>No cover</span>
          )}
        </div>

        <div className={styles.summary}>
          <h1 className={styles.title}>{game.title}</h1>
          <p className={styles.year}>{year}</p>

          <dl className={styles.facts}>
            {game.developers.length > 0 && (
              <>
                <dt>Developer</dt>
                <dd>{game.developers.join(", ")}</dd>
              </>
            )}
            {game.genres.length > 0 && (
              <>
                <dt>Genres</dt>
                <dd>{game.genres.join(", ")}</dd>
              </>
            )}
            {game.platforms.length > 0 && (
              <>
                <dt>Platforms</dt>
                <dd>{game.platforms.join(", ")}</dd>
              </>
            )}
            {game.metacritic !== null && (
              <>
                <dt>Metacritic</dt>
                <dd>{game.metacritic}</dd>
              </>
            )}
            {game.averagePlaytime > 0 && (
              <>
                <dt>Average playtime</dt>
                <dd>{game.averagePlaytime} hours</dd>
              </>
            )}
          </dl>

          <SaveGamePanel rawgId={game.rawgId} />
        </div>
      </section>

      {game.description && (
        <section className={styles.about}>
          <h2>About</h2>
          <p className={styles.description}>{game.description}</p>
        </section>
      )}
    </main>
  );
}
