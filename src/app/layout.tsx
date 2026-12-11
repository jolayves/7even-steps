import type { Metadata } from "next";
import { Fraunces, Geist, Instrument_Sans } from "next/font/google";
import { BRAND } from "@/lib/brand";
import { AuthFragment } from "@/components/AuthFragment";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], display: "swap", variable: "--font-fraunces", axes: ["SOFT", "WONK", "opsz"] });
const instrumentSans = Instrument_Sans({ subsets: ["latin"], display: "swap", variable: "--font-instrument-sans" });
const geist = Geist({ subsets: ["latin"], display: "swap", variable: "--font-geist" });

const DESCRIPTION =
  "Personal, compliant credit repair led by Toni Bates. Every report reviewed, every inaccuracy disputed, and every result tracked in your own client portal.";

export const metadata: Metadata = {
  metadataBase: new URL("https://7evensteps.vercel.app"),
  title: `${BRAND.name} — ${BRAND.tagline}`,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: "/",
    siteName: BRAND.name,
    title: `${BRAND.name} · ${BRAND.tagline}`,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: `${BRAND.name} · ${BRAND.tagline}`, description: DESCRIPTION },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#2b59c3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${instrumentSans.variable} ${geist.variable}`}>
      <body>
        <AuthFragment />
        {children}
      </body>
    </html>
  );
}
