import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import ExploreCard from "@/components/ExploreCard";
import HideReviewButton from "@/components/HideReviewButton";
import { isCurrentUserAdmin } from "@/lib/admin";
import {
  getMostSaved,
  getRecentReviews,
  getTopRated,
  MIN_RATINGS,
} from "@/lib/explore";
import styles from "./explore.module.css";

export const metadata: Metadata = {
  title: "Explore | Save File",
};

export default function ExplorePage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Explore</h1>
      <p className={styles.intro}>
        What everyone on Save File is saving, rating, and reviewing.
      </p>
      <Suspense fallback={<p className={styles.message}>Loading...</p>}>
        <ExploreContent />
      </Suspense>
    </main>
  );
}

async function ExploreContent() {
  // Wait for a real visitor, so these numbers are fresh on every visit
  // instead of being frozen when the site was built.
  await connection();

  const [mostSaved, topRated, reviews, viewerIsAdmin] = await Promise.all([
    getMostSaved(),
    getTopRated(),
    getRecentReviews(),
    isCurrentUserAdmin(),
  ]);

  return (
    <>
      <section className={styles.section} aria-labelledby="most-saved">
        <h2 id="most-saved" className={styles.sectionTitle}>
          Most saved
        </h2>
        {mostSaved.length === 0 ? (
          <p className={styles.message}>
            No games saved yet. <Link href="/search">Find one</Link> to start.
          </p>
        ) : (
          <div className={styles.grid}>
            {mostSaved.map((game) => (
              <ExploreCard
                key={game.rawgId}
                {...game}
                detail={`${game.saves} ${game.saves === 1 ? "player" : "players"}`}
              />
            ))}
          </div>
        )}
      </section>

      <section className={styles.section} aria-labelledby="top-rated">
        <h2 id="top-rated" className={styles.sectionTitle}>
          Top rated
        </h2>
        {topRated.length === 0 ? (
          <p className={styles.message}>
            No game has {MIN_RATINGS} ratings yet.
          </p>
        ) : (
          <div className={styles.grid}>
            {topRated.map((game) => (
              <ExploreCard
                key={game.rawgId}
                {...game}
                detail={`${game.averageRating}★ · ${game.ratings} ratings`}
              />
            ))}
          </div>
        )}
      </section>

      <section className={styles.section} aria-labelledby="recent-reviews">
        <h2 id="recent-reviews" className={styles.sectionTitle}>
          Recent reviews
        </h2>
        {reviews.length === 0 ? (
          <p className={styles.message}>No reviews yet.</p>
        ) : (
          <ul className={styles.reviews}>
            {reviews.map((review) => (
              <li key={review.id} className={styles.review}>
                <p className={styles.reviewMeta}>
                  <Link href={`/games/${review.rawgId}`}>{review.title}</Link>
                  {" · "}
                  {review.username}
                  {review.rating !== null && ` · ${review.rating}★`}
                </p>
                <p className={styles.reviewText}>{review.review}</p>
                {viewerIsAdmin && <HideReviewButton reviewId={review.id} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}