import type { Metadata, Viewport } from "next";
import { CookieConsent } from "@/components/cookie-consent";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ToastProvider } from "@/components/ui";
import { SITE_HANDLE, SITE_NAME, siteUrl } from "@/lib/site";
import { tools } from "@/lib/tools";
import "./globals.css";

const title = `${SITE_NAME} — Free All-in-One Browser Tools Suite`;
const description = `${tools.length} fast, local-first browser utilities: CSS generators, screenshot beautifier, social mockups, image editors, content helpers, and everyday web tools. No accounts, no uploads.`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: `%s · ${SITE_NAME}`,
  },
  description,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  keywords: [
    "online tools",
    "browser utilities",
    "all in one tools",
    "web design tools",
    "css generator",
    "mesh gradient generator",
    "screenshot beautifier",
    "social mockup generator",
    "image compressor",
    "image resizer",
    "clip path generator",
    "gradient generator",
    "favicon generator",
    "social post generator",
    "placeholder image",
    "lorem ipsum generator",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: SITE_NAME,
    title,
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    creator: `@${SITE_HANDLE}`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
  category: "technology",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0e" },
  ],
};

const themeScript = `(function(){try{var stored=localStorage.getItem("fb-theme");var dark=stored==="dark";document.documentElement.classList.toggle("dark",dark);}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400..700&family=Outfit:wght@500..800&family=Plus+Jakarta+Sans:wght@400..700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-[200] rounded-lg bg-ink px-4 py-2 text-sm font-bold text-bg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <ToastProvider>
          <div className="flex min-h-screen w-full flex-col overflow-x-clip">
            <SiteHeader />
            <div className="min-w-0 w-full flex-1">{children}</div>
            <SiteFooter />
          </div>
          <CookieConsent />
        </ToastProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: SITE_NAME,
                url: siteUrl,
                description,
                inLanguage: "en",
                potentialAction: {
                  "@type": "SearchAction",
                  target: `${siteUrl}/tools?q={search_term_string}`,
                  "query-input": "required name=search_term_string",
                },
              },
              {
                "@context": "https://schema.org",
                "@type": "Organization",
                name: SITE_NAME,
                url: siteUrl,
                logo: `${siteUrl}/icon.svg`,
              },
            ]),
          }}
        />
      </body>
    </html>
  );
}
