import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegistryProvider } from "@/context/RegistryContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RegistryToast } from "@/components/RegistryToast";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://accountabilitty.netlify.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "ClearRecord — Nigeria Public Misconduct & Accountability Registry",
  description:
    "Verify individuals, licensed professionals, commercial organizations, and public institutions across Nigeria through citation-backed public records and structured Right of Reply.",
  manifest: "/manifest.json",
  openGraph: {
    siteName: "ClearRecord Nigeria",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF8F3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:ital,wght@0,400;0,500;0,600;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-canvas text-ink antialiased min-h-screen flex flex-col selection:bg-brand-champagne selection:text-ink">
        <RegistryProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <RegistryToast />
        </RegistryProvider>
      </body>
    </html>
  );
}
