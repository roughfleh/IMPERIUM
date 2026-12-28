import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { BASE } from "@/game/base";
import "./globals.css";

export const metadata: Metadata = {
  title: "IMPERIUM: пиксельная RPG",
  description: "Ретро-RPG в мрачной научно-фантастической вселенной. Поселение на планете Империум, тактические бои, руины древних и ваша собственная судьба. Играется прямо в браузере.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#07060c" };

/**
 * Шрифты и картинки интерфейса задаются здесь, а не в CSS, чтобы пути
 * оставались верными и под подпапкой GitHub Pages, и в обычной сборке.
 */
const FONTS = `
@font-face { font-family: Unscii16; src: url('${BASE}/fonts/unscii-16.woff2') format('woff2'); font-display: block; }
@font-face { font-family: Unscii8; src: url('${BASE}/fonts/unscii-8.woff2') format('woff2'); font-display: block; }
@font-face { font-family: Tiny5; src: url('${BASE}/fonts/tiny5-cyrillic.woff2') format('woff2'); unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116; }
@font-face { font-family: Tiny5; src: url('${BASE}/fonts/tiny5-latin.woff2') format('woff2'); unicode-range: U+0000-00FF, U+2000-206F, U+2190-2193, U+2212; }
:root { --art-icons: url('${BASE}/art/icons.png'); --art-portraits: url('${BASE}/art/portraits.png'); --art-frame: url('${BASE}/art/frame.png'); }
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <link rel="preload" href={`${BASE}/fonts/unscii-16.woff2`} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={`${BASE}/art/title.png`} as="image" />
        <style dangerouslySetInnerHTML={{ __html: FONTS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
