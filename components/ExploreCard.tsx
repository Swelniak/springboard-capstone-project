import Image from "next/image";
import Link from "next/link";
import styles from "./GameCard.module.css";

type ExploreCardProps = {
  rawgId: number;
  title: string;
  coverUrl: string;
  detail: string;
};

export default function ExploreCard({
  rawgId,
  title,
  coverUrl,
  detail,
}: ExploreCardProps) {
  return (
    <Link href={`/games/${rawgId}`} className={styles.card}>
      <div className={styles.cover}>
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={`Cover art for ${title}`}
            fill
            sizes="(max-width: 600px) 50vw, 220px"
            className={styles.image}
          />
        ) : (
          <span className={styles.noCover}>No cover</span>
        )}
      </div>

      <div className={styles.info}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.meta}>{detail}</p>
      </div>
    </Link>
  );
}