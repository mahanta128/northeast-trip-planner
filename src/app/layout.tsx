import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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

export const metadata: Metadata = {
  title: "Rhinotrek — Explore Northeast India",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
        <Analytics />
        <TravelpayoutsDrive />
      </body>
    </html>
  );
}
