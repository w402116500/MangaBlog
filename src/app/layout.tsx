import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/components/providers"
import { Toaster } from "@/components/ui/sonner"

export const metadata: Metadata = {
  title: "MangaBlog",
  description: "A simple manga reading blog",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className="antialiased"
      >
        <Providers>
          {children}
          <Toaster />
        </Providers>
        <Script 
          defer 
          src="http://154.64.235.214:3050/random-string.js" 
          data-website-id="f728228f-be09-4cac-9a7b-6bc86552f177" 
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
