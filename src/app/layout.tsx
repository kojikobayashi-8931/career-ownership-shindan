import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import { currentEdition } from "@/data";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-sans-jp",
  display: "swap",
  preload: false,
});

// 干支の印（午・未）専用。使う文字の分だけが読み込まれる
const notoSerifJp = Noto_Serif_JP({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-noto-serif-jp",
  display: "swap",
  preload: false,
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: currentEdition.title,
    template: `%s｜${currentEdition.shortTitle}`,
  },
  description: currentEdition.description,
  applicationName: currentEdition.shortTitle,
  keywords: ["法改正", "人事", "採用", "労務", "理解度テスト", "2026年", "2027年", "人的資本開示", "育成就労", "社会保険適用拡大"],
  alternates: { canonical: "/" },
  // NODIA の他サービスと同じく、コーポレートサイトのファビコンを使う
  icons: { icon: "https://nodia.co.jp/assets/favicon.ico" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    url: "/",
    siteName: currentEdition.shortTitle,
    title: currentEdition.title,
    description: currentEdition.description,
  },
  twitter: {
    card: "summary_large_image",
    title: currentEdition.title,
    description: currentEdition.description,
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2C3E50",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${notoSansJp.variable} ${notoSerifJp.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-navy focus:px-3 focus:py-2 focus:text-white"
        >
          本文へスキップ
        </a>
        {children}
      </body>
    </html>
  );
}
