import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_URL } from "@/lib/config";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ThemeProvider } from "@/components/theme-provider";

const bricolage = localFont({
  src: "./fonts/BricolageGrotesqueVariable.woff2",
  display: "swap",
  variable: "--font-display-face",
  weight: "400 800",
});

const ibmPlexSans = localFont({
  src: [
    { path: "./fonts/IBMPlexSans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexSans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexSans-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  variable: "--font-sans-face",
});

const ibmPlexMono = localFont({
  src: [
    { path: "./fonts/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/IBMPlexMono-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/IBMPlexMono-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  display: "swap",
  variable: "--font-mono-face",
});

const description =
  "Private peer-to-peer file sharing directly between browsers. No account. No upload queue. Just send.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL || "http://localhost:3000"),
  title: {
    default: "File Burger — Send Files Directly",
    template: "%s — File Burger",
  },
  description,
  applicationName: "File Burger",
  keywords: [
    "file sharing",
    "peer-to-peer",
    "WebRTC",
    "send files",
    "private file transfer",
  ],
  openGraph: {
    type: "website",
    siteName: "File Burger",
    title: "File Burger — Send Files Directly",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "File Burger — Send Files Directly",
    description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#121311" },
    { media: "(prefers-color-scheme: light)", color: "#f4f5f2" },
  ],
};

/** Applies the stored theme before hydration (no flash). */
const themeScript = `(function(){try{var s=localStorage.getItem('file-burger:theme');var dark=s?s==='dark':(window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)').matches:true);if(dark){document.documentElement.classList.add('dark');}document.documentElement.style.colorScheme=dark?'dark':'light';}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-svh flex-col">
        <ThemeProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-border focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium"
          >
            Skip to content
          </a>
          <SiteHeader />
          <main id="main-content" className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
