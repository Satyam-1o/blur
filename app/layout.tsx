import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";

/** Self-hosted Umami — full URL configurable, id is public (not a secret). */
const ANALYTICS_SRC =
  process.env.NEXT_PUBLIC_ANALYTICS_SRC ?? "https://stats.satyyam.me/script.js";
const ANALYTICS_ID =
  process.env.NEXT_PUBLIC_ANALYTICS_ID ?? "27405605-0c3b-4882-96ef-5de62558a66f";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Blur — Name the film through the blur",
  description:
    "A fast movie-poster trivia game. Pick the film from four choices, beat the shrinking clock, and send the challenge to your friends.",
  applicationName: "Blur",
  keywords: ["movie trivia", "film quiz", "movie poster game", "party game"],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
  width: "device-width",
  initialScale: 1,
};

const themeScript = `(function(){try{var t=localStorage.getItem("blur.theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}if(t==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full`}
    >
      <body className="min-h-dvh bg-bg text-fg antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
        {/* Self-hosted Umami: cookieless page views. Tracks History-API
            navigations, so client-side routes count too. */}
        <Script
          src={ANALYTICS_SRC}
          data-website-id={ANALYTICS_ID}
          strategy="afterInteractive"
          defer
        />
      </body>
    </html>
  );
}
