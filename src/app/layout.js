import localFont from "next/font/local";
import CartProvider from "../components/CartProvider";
import { getPublicSite } from "../lib/server/site";
import "./globals.css";

// Fonts are self-hosted (src/fonts, SIL OFL) instead of next/font/google so the
// build never depends on fetching from Google Fonts. Variable files: one file
// per style covers every weight.
const playfair = localFont({
  src: [
    { path: "../fonts/playfair-display-latin-wght-normal.woff2", weight: "400 900", style: "normal" },
    { path: "../fonts/playfair-display-latin-wght-italic.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-playfair",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const inter = localFont({
  src: [
    { path: "../fonts/inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/inter-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--font-inter",
  display: "swap",
  fallback: ["-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

export const metadata = {
  title: "Call For Cake – Best Cake Shop in Coimbatore | Order Online Cakes",
  description:
    "Order freshly baked cakes online from Call for Cake in Coimbatore. Shop birthday, anniversary and celebration cakes for local delivery or pickup.",
  icons: {
    icon: [
      { url: "/images/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/images/favicon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/images/apple-icon.png",
  },
};

export default async function RootLayout({ children }) {
  const site = await getPublicSite();
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body>
        <CartProvider site={site}>{children}</CartProvider>
      </body>
    </html>
  );
}
