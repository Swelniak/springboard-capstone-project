"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "@/app/explore/explore.module.css";

export default function HideReviewButton({ reviewId }: { reviewId: string }) {
  const router = useRouter();
  const [hiding, setHiding] = useState(false);
  const [error, setError] = useState("");

  async function handleHide() {
    if (!window.confirm("Hide this review from Explore?")) return;

    setHiding(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hidden: true }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setError(data?.error ?? "Couldn't hide this review.");
        return;
      }

      router.refresh();
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setHiding(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleHide}
        disabled={hiding}
        className={styles.hideButton}
      >
        {hiding ? "Hiding..." : "Hide review"}
      </button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </>
  );
}