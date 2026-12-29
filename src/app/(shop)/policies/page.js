import Link from "next/link";
import PinkGlazeDrip from "../../../components/PinkGlazeDrip";
import { POLICIES } from "../../../lib/data";

export const metadata = {
  title: "Policies – CallForCake",
};

// Break a long policy paragraph into one point per sentence.
// A sentence ends at . ! or ? followed by a space and a capital letter, digit,
// opening quote/bracket, or "callforcake" (the site name is written lower-case).
function toPoints(text) {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9“"‘(]|callforcake)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function Points({ items }) {
  return (
    <ul className="policy-points">
      {items.flatMap(toPoints).map((pt, i) => (
        <li key={i}>{pt}</li>
      ))}
    </ul>
  );
}

export default function PoliciesPage() {
  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "1rem" }}>
          <span className="eyebrow">Inform Links</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Our <em>Policies</em>
          </h1>
          <nav className="policy-jump" aria-label="Policies on this page">
            {Object.entries(POLICIES).map(([key, p]) => (
              <a key={key} href={`#${key}`}>
                {p.title}
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section className="section section-white">
        <div className="container" style={{ maxWidth: "880px", display: "grid", gap: "1.6rem" }}>
          {Object.entries(POLICIES).map(([key, pol]) => (
            <article
              key={key}
              id={key}
              className="bento-card policy-card"
            >
              <h2 className="policy-title">{pol.title}</h2>
              {pol.summaryHeading && <h3 className="policy-subhead">{pol.summaryHeading}</h3>}
              <Points items={[pol.summary]} />
              {pol.sections?.map((sec) => (
                <section key={sec.heading}>
                  <h3 className="policy-subhead">{sec.heading}</h3>
                  <Points items={sec.text} />
                </section>
              ))}
              {pol.points && (
                <ul className="policy-points">
                  {pol.points.map((pt, i) =>
                    typeof pt === "string" ? (
                      <li key={i}>{pt}</li>
                    ) : (
                      <li key={i}>
                        {pt.text}
                        <ul className="policy-sublist">
                          {pt.sub.map((s) => (
                            <li key={s}>{s}</li>
                          ))}
                        </ul>
                      </li>
                    )
                  )}
                </ul>
              )}
            </article>
          ))}

          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <Link href="/cakes" className="btn btn-berry">
              Shop Cakes →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
