import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { LanguageBoundary } from "@/components/language";
import { StoreBoot } from "@/components/store-boot";
import { UI_PREFS_KEY } from "@/lib/data";
import { LANG_IDS } from "@/lib/i18n";
import "./globals.css";

const body = localFont({
  src: "./fonts/schibsted-grotesk-latin-wght-normal.woff2",
  variable: "--font-body",
  weight: "400 900",
  display: "swap",
});

const display = localFont({
  src: "./fonts/literata-latin-opsz-normal.woff2",
  variable: "--font-display-face",
  weight: "200 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Let Me Finish",
    template: "%s · Let Me Finish",
  },
  description:
    "A patient, private speech companion for children, teenagers and adults who stammer. Practise real conversations with a partner that waits until you have finished.",
  applicationName: "Let Me Finish",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    type: "website",
    siteName: "Let Me Finish",
    title: "Let Me Finish — your voice, your words, your pace",
    description:
      "Practise real conversations with a partner that waits until you say you’ve finished. For children, teenagers and adults, in six languages. Private, and no account needed.",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Let Me Finish", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // The top of every screen is the stage, in both themes.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#004a43" },
    { media: "(prefers-color-scheme: dark)", color: "#003530" },
  ],
};

// Runs before first paint so a saved theme, text size, motion or contrast
// choice never flashes the wrong way on load. The page arrives in English; for
// anyone reading in another language it stays hidden for the moment it takes to
// translate (globals.css lets go after three seconds, whatever happens).
const prePaint = `(function(){try{var e=document.documentElement,p={};try{p=JSON.parse(localStorage.getItem(${JSON.stringify(
  UI_PREFS_KEY,
)})||"{}")||{}}catch(_){}var ids=${JSON.stringify(
  LANG_IDS,
)},l=p.language,n=navigator.languages||[navigator.language||"en"];for(var i=0;i<n.length&&!l;i++){var b=String(n[i]).toLowerCase().split("-")[0];if(ids.indexOf(b)>-1)l=b}if(l&&l!=="en"){e.lang=l;e.setAttribute("data-translating","")}if(p.theme==="light"||p.theme==="dark")e.setAttribute("data-theme",p.theme);if(p.fontScale)e.style.setProperty("--font-scale",String(p.fontScale));if(p.motion==="reduce")e.setAttribute("data-motion","reduce");if(p.contrast==="more")e.setAttribute("data-contrast","more")}catch(_){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prePaint }} />
      </head>
      <body>
        <StoreBoot />
        <LanguageBoundary>{children}</LanguageBoundary>
      </body>
    </html>
  );
}
