import Link from "next/link";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { POLICIES } from "../../lib/data";

export const metadata = {
  title: "Policies – CallForCake",
};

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
          <p className="section-sub" style={{ marginInline: "auto" }}>
            {Object.values(POLICIES).map((p) => p.title).join(" · ")}
          </p>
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
              <h2 style={{ fontSize: "1.75rem", marginBottom: "0.55rem" }}>
                {pol.title}
              </h2>
              {pol.summaryHeading && <h3 className="policy-subhead">{pol.summaryHeading}</h3>}
              <p className="policy-text">{pol.summary}</p>
              {pol.sections?.map((sec) => (
                <section key={sec.heading}>
                  <h3 className="policy-subhead">{sec.heading}</h3>
                  {sec.text.map((t, i) => (
                    <p key={i} className="policy-text">{t}</p>
                  ))}
                </section>
              ))}
              {pol.points && (
                <ul className="policy-list">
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
