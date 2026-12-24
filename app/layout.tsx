import type { Metadata } from "next";
import "./globals.css";
import { configStatus } from "@/lib/store";
import { LanguageProvider } from "@/components/LanguageProvider";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { AddisAiLauncher } from "@/components/assistant/addis-ai-launcher";

export const metadata: Metadata = {
  title: "Ethiopian Company Intelligence",
  description:
    "Evidence-first profiles of Ethiopia's traditional companies, built from public sources in English and Amharic.",
};

export const dynamic = "force-dynamic";

const THEME_INIT_SCRIPT = `
try {
  var saved = localStorage.getItem("eci-theme");
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  if (saved === "dark" || (!saved && prefersDark)) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
} catch (_) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const cfg = configStatus();
  const geminiReady = cfg.geminiConfigured;
  const searchReady = cfg.searchProvider !== "tavily-keyless";
  const addisAiConfigured = Boolean(cfg.addisAiConfigured);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Ethiopic:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <LanguageProvider>
          <SiteHeader geminiReady={geminiReady} searchReady={searchReady} />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <AddisAiLauncher configured={addisAiConfigured} />
        </LanguageProvider>
      </body>
    </html>
  );
}
