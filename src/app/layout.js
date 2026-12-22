import localFont from "next/font/local";
import CartProvider from "../components/CartProvider";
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
  title: "Call For Cake — Coimbatore's Signature Patisserie | Come, eat your age!",
  description:
    "Order handcrafted cakes online in Coimbatore from Call For Cake. 4-hour express delivery, Egg & Eggless options, Christmas Plum & Tea Cakes, serving 6 branches since 2012.",
  icons: {
    icon: [
      { url: "/images/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/images/favicon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/images/apple-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${playfair.variable} ${inter.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
