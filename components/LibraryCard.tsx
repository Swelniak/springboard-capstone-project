import Image from "next/image";
import Link from "next/link";
import type { LibraryGame } from "@/lib/library";
import styles from "./GameCard.module.css";

type LibraryCardProps = {
  game: LibraryGame;
};

export default function LibraryCard({ game }: LibraryCardProps) {
  return (
    <Link href={`/dashboard/${game.rawgId}`} className={styles.card}>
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
          {game.status}
          {game.rating !== null && ` . ${game.rating}*`}
        </p>
      </div>
    </Link>
  );
}
