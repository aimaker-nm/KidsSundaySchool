import type { Metadata } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";

// Brand type pair (design/brand-kit.md): Fredoka for display, Nunito for body/UI.
const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-nunito",
  display: "swap",
});

const SITE_DESCRIPTION =
  "Ready-to-teach Sunday school lessons, printable workbooks and videos for four age groups (0–19). Teach, Engage, Equip, Impact.";

export const metadata: Metadata = {
  metadataBase: new URL("https://thegrowingdisciples.com"),
  title: "The Growing Disciples",
  description: SITE_DESCRIPTION,
  applicationName: "The Growing Disciples",
  openGraph: {
    type: "website",
    siteName: "The Growing Disciples",
    title: "The Growing Disciples",
    description: SITE_DESCRIPTION,
    images: [{ url: "/brand/png/logo-lockup-1200.png", alt: "The Growing Disciples" }],
  },
  twitter: {
    card: "summary",
    title: "The Growing Disciples",
    description: SITE_DESCRIPTION,
  },
  icons: {
    icon: [{ url: "/brand/favicon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/brand/png/app-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="bg-ld-bg text-ld-text font-sans">{children}</body>
    </html>
  );
}
