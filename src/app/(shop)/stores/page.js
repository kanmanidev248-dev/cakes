import Link from "next/link";
import PinkGlazeDrip from "../../../components/PinkGlazeDrip";
import { getSiteData } from "../../../lib/server/site";

export const metadata = {
  title: "Call for Cake Coimbatore | Shop Locations & Contact",
};

// Keep the area and PIN code together ("Sivananda Colony - 641012.") so they
// never split across two lines. A bare trailing PIN joins the part before it.
function splitAddress(address) {
  const parts = address.split(", ");
  let tail = parts.pop();
  if (/^\d{6}\.?$/.test(tail) && parts.length) tail = `${parts.pop()}, ${tail}`;
  return [parts.join(", "), tail];
}

export default async function StoresPage() {
  // Outlets, phone, email and delivery note as set in the admin page
  const { brand: BRAND, branches: BRANCHES, settings } = await getSiteData();
  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          <span className="eyebrow">We are open</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Contact <em>Us</em>
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            {BRANCHES.map((b) => b.name).join(" · ")}
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container">
          {/* Single Clean Order Desk & Delivery Bar */}
          <div className="store-desk-bar">
            <div>
              <span className="eyebrow" style={{ marginBottom: "0.25rem" }}>Shipping Policy</span>
              <h2 style={{ fontSize: "1.45rem" }}>Same Day Delivery</h2>
              <p style={{ fontSize: "0.86rem", color: "var(--cocoa-soft)", marginTop: "0.25rem" }}>
                {settings.deliveryNote}
              </p>
            </div>
            <div className="store-desk-actions">
              <a href={BRAND.phones[0].href} className="btn btn-berry btn-sm" aria-label={`Call ${BRAND.phones[0].display}`}>
                <svg className="desk-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                <span className="desk-label-full">Call {BRAND.phones[0].display}</span>
                <span className="desk-label-short">Call us</span>
              </a>
              <a href={`mailto:${BRAND.email}`} className="btn btn-soft btn-sm" aria-label={`Email ${BRAND.email}`}>
                <svg className="desk-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>
                <span className="desk-label-full">{BRAND.email}</span>
                <span className="desk-label-short">Email us</span>
              </a>
            </div>
          </div>

          {/* Clean 3x2 Store Directory Grid */}
          <div className="stores-simple-grid">
            {BRANCHES.map((b) => (
              <article key={b.id} className="store-simple-card">
                <div className="store-card-top">
                  <span className="store-tag-pill">{b.tag}</span>
                  <span className="store-pin">{b.pincode}</span>
                </div>
                <h3>{b.name}</h3>
                <p className="store-address">
                  {(() => {
                    const [head, tail] = splitAddress(b.address);
                    return (
                      <>
                        {head && `${head}, `}
                        <span className="addr-keep">{tail}</span>
                      </>
                    );
                  })()}
                </p>
                <div className="store-card-foot">
                  <a href={b.tel} className="store-phone-link">{b.phone}</a>
                  {b.mapUrl && (
                    <a
                      href={b.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="store-map-link"
                    >
                      Directions ↗
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div style={{ textAlign: "center", marginTop: "2.4rem" }}>
            <Link href="/cakes" className="btn btn-plum">
              Shop Cakes →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
