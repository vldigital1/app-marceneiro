import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter, Zilla_Slab } from "next/font/google";
import { Guard } from "@/components/Guard";
import { Providers } from "@/components/Providers";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BottomNav } from "@/components/BottomNav";
import { site } from "@/lib/site";
import { LANDING } from "@/lib/loja";
import { URL_BASE } from "@/lib/seo";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const zilla = Zilla_Slab({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-zilla", display: "swap" });
const cond = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-barlow", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(URL_BASE),
  // "./" = o próprio endereço da página, sem os filtros (?q=...)
  alternates: { canonical: "./" },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  title: { default: `${site.name} — ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { type: "website", locale: "pt_BR", siteName: site.name, images: [{ url: "/og.png", width: 1200, height: 630, alt: site.name }] },
  twitter: { card: "summary_large_image" },
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/manifest.webmanifest`,
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icone-192.png`, apple: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icone-192.png` },
  appleWebApp: { capable: true, title: site.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#1a120c", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${zilla.variable} ${cond.variable}`}>
      <body className={LANDING ? "min-h-dvh" : "flex min-h-dvh flex-col pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-0"}>
        <Guard>
          <Providers>
            {LANDING ? (
              // site principal: só a página de apresentação do app
              children
            ) : (
              <>
                <SiteHeader />
                <main className="flex-1">{children}</main>
                <SiteFooter />
                <BottomNav />
              </>
            )}
          </Providers>
        </Guard>
      </body>
    </html>
  );
}
