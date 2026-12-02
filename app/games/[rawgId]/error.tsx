"use client";

import styles from "./game.module.css";

export default function GameError({ retry }: { error: unknown; retry: () => void })
{
    return (
        <main className={styles.page}>
            <p className={styles.status}>We couldn&apso;t load this game right now.</p>
            <button type="button" onClick={() => retry()} className={styles.retry}>
                Try again
            </button>
        </main>
    );
}