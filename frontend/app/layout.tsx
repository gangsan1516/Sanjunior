import type { Metadata } from "next";
import { Geist, Noto_Serif_KR, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import "../index.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const notoSerif = Noto_Serif_KR({ weight: ["600"], preload: false, variable: "--font-noto-serif-kr" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["600"], variable: "--font-playfair-display" });

export const metadata: Metadata = {
  title: "sanjunior",
  icons: { icon: "/logo/favicon.ico" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${geist.variable} ${notoSerif.variable} ${playfair.variable}`}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
