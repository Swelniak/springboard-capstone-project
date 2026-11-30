import Image from "next/image";
import Link from "next/link";
import type { GameSummary } from "@/lib/rawg";
import styles from "./GameCard.module.css";

type GameCardProps = {
  game: GameSummary;
};

export default function GameCard({ game }: GameCardProps) {
  const year = game.released?.slice(0, 4);

  return (
    <Link href={`/games/${game.rawgId}`} className={styles.card}>
      <div className={styles.cover}>
        {game.coverUrl ? (
          <Image
            src={game.coverUrl}
            alt={`Cover art for ${game.title}`}
            fill
            sizes="(max-width: 600px) 50vw, 220px"
            className={styles.image}
          />
        ) : (
          <span className={styles.noCover}>No cover</span>
        )}
      </div>

      <div className={styles.info}>
        <h3 className={styles.title}>{game.title}</h3>
        <p className={styles.meta}>
          {year ?? "TBA"}
          {game.genres.length > 0 && ` . ${game.genres.slice(0, 2).join(", ")}`}
        </p>
      </div>
    </Link>
  );
}
