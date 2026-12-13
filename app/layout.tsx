import type { Metadata } from "next";
import { VT323 } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";

// A pixel font made to look like old terminal screens.
const crtFont = VT323({
  weight: "400",
  variable: "--font-crt",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Save File",
  description:
    "Track the games you play, rate them, and see what to play next.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={crtFont.variable}>
      <body>
        <AuthProvider>
          <Navbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
