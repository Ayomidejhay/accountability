import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegistryProvider } from "@/context/RegistryContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RoleAccessPanel } from "@/components/RoleAccessPanel";

export const metadata: Metadata = {
  metadataBase: new URL("https://clearrecord.ng"),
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
  themeColor: "#f6f5f4",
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
      <body className="bg-[#f6f5f4] text-[#111111] antialiased min-h-screen flex flex-col">
        <RegistryProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <RoleAccessPanel />
        </RegistryProvider>
      </body>
    </html>
  );
}
