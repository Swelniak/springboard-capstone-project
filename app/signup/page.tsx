import type { Metadata } from "next";
import { Suspense } from "react";
import SignupForm from "@/components/SignupForm";
import styles from "@/components/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Create your account | Save File",
};

export default function SignupPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.heading}>Create your account</h1>
      <Suspense>
        <SignupForm />
      </Suspense>
    </main>
  );
}
