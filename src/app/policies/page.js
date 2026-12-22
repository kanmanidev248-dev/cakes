import Link from "next/link";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { BRAND, POLICIES } from "../../lib/data";

export const metadata = {
  title: "Store Policies | Call For Cake Coimbatore",
};

export default function PoliciesPage() {
  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "1rem" }}>
          <span className="eyebrow">Store Information</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Delivery &amp; <em>Policies</em>
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            {BRAND.festiveNotice}
          </p>
        </div>
      </section>

      <section className="section section-white">
        <div className="container" style={{ maxWidth: "880px", display: "grid", gap: "1.6rem" }}>
          {Object.entries(POLICIES).map(([key, pol]) => (
            <article
              key={key}
              id={key}
              className="bento-card"
              style={{ padding: "2rem", cursor: "default" }}
            >
              <h2 style={{ fontSize: "1.75rem", marginBottom: "0.55rem" }}>
                {pol.title}
              </h2>
              <p style={{ color: "var(--cocoa-soft)", marginBottom: "0.4rem" }}>
                {pol.summary}
              </p>
              <ul className="policy-list">
                {pol.points.map((pt, i) => {
                  if (pt.includes("https://")) {
                    const [label, rest] = pt.split("https://");
                    const url = "https://" + rest.trim();
                    return (
                      <li key={i}>
                        {label}
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "var(--berry)", fontWeight: 600 }}
                        >
                          {url}
                        </a>
                      </li>
                    );
                  }
                  return <li key={i}>{pt}</li>;
                })}
              </ul>
            </article>
          ))}

          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <Link href="/cakes" className="btn btn-berry">
              Back to All 44 Cakes →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
