import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "unsent.",
  description: "a place for things that never left.",
  applicationName: "unsent.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "unsent." },
  manifest: "/manifest.json"
};

export const viewport: Viewport = {
  themeColor: "#d8ff35",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
