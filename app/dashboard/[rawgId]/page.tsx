import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import EditGameForm from "@/components/EditGameForm";
import { getCurrentUserId } from "@/lib/auth";
import { getSavedGame } from "@/lib/library";
import styles from "./edit.module.css";

export const metadata: Metadata = {
  title: "Edit game | Save File",
};

export default function EditGamePage({
  params,
}: PageProps<"/dashboard/[rawgId]">) {
  return (
    <main className={styles.page}>
      <Link href="/dashboard" className={styles.back}>
        &larr; Back to My Library
      </Link>
      <Suspense fallback={<p className={styles.message}>Loading...</p>}>
        <EditGame params={params} />
      </Suspense>
    </main>
  );
}

async function EditGame({
  params,
}: Pick<PageProps<"/dashboard/[rawgId]">, "params">) {
  const { rawgId } = await params;
  const id = Number(rawgId);
  if (!Number.isInteger(id) || id < 1) notFound();

  const userId = await getCurrentUserId();
  if (!userId) redirect(`/login?next=/dashboard/${id}`);

  const game = await getSavedGame(userId, id);
  if (!game) notFound();

  return (
    <>
      <header className={styles.header}>
        <div className={styles.cover}>
          {game.coverUrl ? (
            <Image
              src={game.coverUrl}
              alt={`Cover art for ${game.title}`}
              fill
              sizes="160px"
              className={styles.image}
            />
          ) : (
            <span className={styles.noCover}>No cover</span>
          )}
        </div>
        <div>
          <h1 className={styles.title}>{game.title}</h1>
          <Link href={`/games/${game.rawgId}`} className={styles.gameLink}>
            View game details
          </Link>
        </div>
      </header>

      <EditGameForm game={game} />
    </>
  );
}
