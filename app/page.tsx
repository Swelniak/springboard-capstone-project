import Link from "next/link";
import styles from "./page.module.css";

const FEATURES = [
  {
    title: "Find any game",
    text: "Search more than 500,000 games from the RAWG database, with covers, genres, platforms, and descriptions.",
  },
  {
    title: "Track your backlog",
    text: "Sort games into Want to play, Playing, Completed, and Dropped, then filter your library in one click.",
  },
  {
    title: "Rate and review",
    text: "Give half-star ratings, write reviews, log your hours, and mark your favorites.",
  },
  {
    title: "Keep private notes",
    text: "Remember where you left off, tips for a tough boss, or anything else that's just for you.",
  },
];

export default function HomePage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <h1 className={styles.title}>Every game you play, saved.</h1>
        <p className={styles.tagline}>
          Save File is your gaming diary. Keep track of what you&apos;re
          playing, what you&apos;ve finished, and what&apos;s next.
        </p>
        <div className={styles.actions}>
          <Link href="/signup" className={styles.primary}>
            Get started
          </Link>
          <Link href="/search" className={styles.secondary}>
            Search games
          </Link>
        </div>
      </section>

      <section aria-labelledby="features-heading">
        <h2 id="features-heading" className={styles.sectionTitle}>
          What you can do
        </h2>
        <ul className={styles.features}>
          {FEATURES.map((feature) => (
            <li key={feature.title} className={styles.feature}>
              <h3 className={styles.featureTitle}>{feature.title}</h3>
              <p className={styles.featureText}>{feature.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}