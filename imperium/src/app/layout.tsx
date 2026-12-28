import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "IMPERIUM: пиксельная RPG",
  description: "Ретро-RPG в мрачной научно-фантастической вселенной. Поселение на планете Империум, тактические бои, руины древних и ваша собственная судьба. Играется прямо в браузере.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#07060c" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="preload" href="/fonts/unscii-16.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/art/title.png" as="image" />
      </head>
      <body>{children}</body>
    </html>
  );
}
