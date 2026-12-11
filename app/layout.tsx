import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Inter, Playfair_Display, Noto_Serif_SC, Noto_Sans_SC } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

/** 手账手写字体：Aa 漫语手写体 */
const handwriting = localFont({
  src: "./fonts/AaManYuShouXieTi3.ttf",
  variable: "--font-hand",
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const notoSerifSC = Noto_Serif_SC({
  variable: "--font-noto-serif-sc",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

const notoSansSC = Noto_Sans_SC({
  variable: "--font-noto-sans-sc",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "书影志 · BookFilm Journal — 书影音海报与阅读手账",
  description:
    "记录读过的书、看过的电影与听过的音乐：月度杂志海报、单本作品海报、可翻页的数字阅读手账，全部本地保存。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      className={`${inter.variable} ${playfair.variable} ${notoSerifSC.variable} ${notoSansSC.variable} ${handwriting.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
