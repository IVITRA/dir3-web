import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { LanguageProvider } from "@/components/language-provider";
import { MobileAppNav } from "@/components/mobile-app-nav";
import { getDir, pick } from "@/lib/i18n";
import { getServerLang } from "@/lib/i18n-server";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const ibmPlex = IBM_Plex_Sans_Arabic({
  variable: "--font-ibm-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getServerLang();
  const title = pick(
    lang,
    "Bouclier — Analyser, comprendre, protéger",
    "دِرع — افحص، افهم، احمِ",
  );
  const description = pick(
    lang,
    "Bouclier analyse les liens suspects en direct, explique clairement les indices de risque et vous aide à sécuriser vos comptes.",
    "دِرع تطبيق يفحص الروابط والرسائل، يشرح أسباب الخطر، ويعلّمك كيف تحمي حساباتك.",
  );
  const brandName = pick(lang, "Bouclier", "دِرع");

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${brandName}`,
    },
    description,
    applicationName: "BOUCLIER",
    keywords: [
      "cybersécurité",
      "analyse de lien",
      "anti-phishing",
      "hameçonnage",
      "sécurité en ligne",
      "فحص الروابط",
      "التصيد الاحتيالي",
      "Bouclier",
      "دِرع",
    ],
    authors: [{ name: brandName }],
    creator: brandName,
    openGraph: {
      type: "website",
      locale: pick(lang, "fr_FR", "ar_SA"),
      url: "/",
      siteName: brandName,
      title,
      description,
      images: [
        {
          url: "/icons/icon-512.png",
          width: 512,
          height: 512,
          alt: brandName,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/icons/icon-512.png"],
    },
    icons: {
      icon: [
        { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      shortcut: "/icons/icon-32.png",
      apple: "/icons/apple-touch-icon.png",
    },
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "BOUCLIER",
    },
    formatDetection: {
      telephone: false,
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const lang = await getServerLang();
  const dir = getDir(lang);

  return (
    <html
      lang={lang}
      dir={dir}
      className={`${jakarta.variable} ${ibmPlex.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-ink">
        <LanguageProvider initialLang={lang}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <MobileAppNav />
          <ServiceWorkerRegister />
        </LanguageProvider>
      </body>
    </html>
  );
}
