import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import SmoothScrollProvider from "./components/SmoothScrollProvider";
import { Analytics } from "@vercel/analytics/next";
import TravelpayoutsDrive from "./components/TravelpayoutsDrive";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Editorial serif for the home hero (headline, stats, window caption). */
const sourceSerif = Source_Serif_4({
  variable: "--font-serif-display",
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  axes: ["opsz"],
});

/** Browser and status-bar colour on phones: the hero's pale sky. */
export const viewport: Viewport = {
  themeColor: "#EEF2F4",
};

export const metadata: Metadata = {
  title: "Rhinotrek — Explore Northeast India",
  appleWebApp: { capable: true, title: "Rhinotrek", statusBarStyle: "default" },
  description: "Discover how to explore Northeast India — by air, rail and road. Reality-checked trip planning across the eight Northeast states, with RHYE, your travel companion.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${sourceSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
        <Analytics />
        <TravelpayoutsDrive />
      </body>
    </html>
  );
}
