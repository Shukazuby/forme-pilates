import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FORMÉ Pilates Lagos | Find strength in softness",
  description: "Explore reformer Pilates in Lekki, mat classes and private Pilates sessions at FORMÉ, a boutique Pilates and movement studio in Lagos, Nigeria.",
  openGraph: {
    title: "FORMÉ Pilates Lagos",
    description: "Find strength in softness. Reformer Pilates, mat classes and private sessions in Lekki Phase 1.",
    type: "website",
    locale: "en_NG",
  },
  icons: { icon: "/forme-icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-NG"><body>{children}</body></html>;
}
