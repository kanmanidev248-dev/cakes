import Link from "next/link";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { BRAND, BRANCHES } from "../../lib/data";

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

export default function StoresPage() {
  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          <span className="eyebrow">We Are Open</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Visit Us in <em>Coimbatore</em>
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            {BRAND.festiveNotice}
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container">
          {/* Single Clean Order Desk & Delivery Bar */}
          <div className="store-desk-bar">
            <div>
              <span className="eyebrow" style={{ marginBottom: "0.25rem" }}>Order Desk &amp; Hours</span>
              <h2 style={{ fontSize: "1.45rem" }}>Same-Day Delivery Until Midnight</h2>
              <p style={{ fontSize: "0.86rem", color: "var(--cocoa-soft)", marginTop: "0.25rem" }}>
                Order till 5:00 PM for delivery until 12:00 AM · Standard courier 9:00 AM – 6:00 PM
              </p>
            </div>
            <div className="store-desk-actions">
              <a href={BRAND.phones[0].href} className="btn btn-berry btn-sm">
                Call {BRAND.phones[0].display}
              </a>
              <a href={`mailto:${BRAND.email}`} className="btn btn-soft btn-sm">
                {BRAND.email}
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
                  <a
                    href={b.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="store-map-link"
                  >
                    Directions ↗
                  </a>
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
