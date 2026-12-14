"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  return (
    <header className={styles.navbar}>
      <Link href="/" className={styles.logo}>
        Save File
      </Link>

      <nav className={styles.links}>
        <Link href="/search">Search</Link>
        <Link href="/explore">Explore</Link>
        {loading ? null : user ? (
          <>
            <Link href="/dashboard">My Library</Link>
            <span className={styles.username}>{user.username}</span>
            <button
              type="button"
              onClick={handleLogout}
              className={styles.button}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/login">Log in</Link>
            <Link href="/signup" className={styles.button}>
              Sign up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}