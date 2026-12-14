import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import styles from "@/components/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Log in | Save File",
};

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Log in</h1>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
