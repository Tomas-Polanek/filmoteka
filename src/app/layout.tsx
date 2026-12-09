import type { Metadata, Viewport } from "next";
import { LightRaysBackground } from "@/components/LightRaysBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "Filmotéka",
  description: "Tvůj osobní deník filmů a seriálů",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Filmotéka",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs" suppressHydrationWarning>
      <body>
        <LightRaysBackground />
        {children}
      </body>
    </html>
  );
}
