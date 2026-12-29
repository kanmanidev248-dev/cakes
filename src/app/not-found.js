import Link from "next/link";
import CartProvider from "../components/CartProvider";
import { getPublicSite } from "../lib/server/site";

export const metadata = { title: "Page not found – Call For Cake" };

// Unknown addresses keep the shop's navbar and footer
export default async function NotFound() {
  const site = await getPublicSite();
  return (
    <CartProvider site={site}>
      <section className="section section-white" style={{ minHeight: "50vh", textAlign: "center" }}>
        <div className="container" style={{ maxWidth: "560px" }}>
          <span className="eyebrow">Page not found</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
            Oops, no <em>cake</em> here
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            The page you were looking for doesn&apos;t exist or has moved.
          </p>
          <Link href="/cakes" className="btn btn-berry" style={{ marginTop: "1.2rem" }}>Shop Cakes →</Link>
        </div>
      </section>
    </CartProvider>
  );
}
