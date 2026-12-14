import styles from "./game.module.css"

export default function Loading() {
    return (
        <main className={styles.page}>
            <p className={styles.status}>Loading game...</p>
        </main>
    );
}