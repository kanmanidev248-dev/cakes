import Link from "next/link";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { ABOUT_SIGNOFF, ABOUT_STORY, BRAND } from "../../lib/data";

export const metadata = {
  title: "About Call for Cake | Coimbatore Bakery Since 2012",
};

const COLLAGE_PHOTOS = [
  { src: BRAND.aboutImages[0].url, alt: BRAND.aboutImages[0].alt, label: "Crafted With Love" },
  { src: "/images/cake-gulkand.webp", alt: "Gulkand signature glaze cake", label: "Signature Glaze" },
  { src: "/images/cake-plum-cake.webp", alt: "Festive plum cake", label: "Festive Classics" },
  { src: BRAND.aboutImages[1].url, alt: BRAND.aboutImages[1].alt, label: "Coimbatore Since 2012" },
];

export default function AboutPage() {
  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          <span className="eyebrow">Welcome to Call for Cake!</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Baking Memories <em>Since 2012</em>
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            {BRAND.tagline} — What started as a humble venture in 2012 has blossomed into a beloved cake shop, known for its quality, creativity, and heart.
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2.2rem" }}>
        <div className="container">
          <div className="about-grid">
            {/* Scattered 4-photo collage: white-framed square prints, tilted & overlapping */}
            <div className="about-collage-4">
              {COLLAGE_PHOTOS.map((photo, idx) => (
                <figure key={idx} className={`collage-tile tile-${idx + 1}`} title={photo.label}>
                  <img src={photo.src} alt={photo.alt} />
                </figure>
              ))}
            </div>

            <div>
              <span className="eyebrow">About Us</span>
              <h2 className="section-title">
                Passion, Perseverance &amp; <em>Pure Joy</em>
              </h2>
              <div className="about-copy">
                {ABOUT_STORY.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
                <p className="about-signoff">
                  {ABOUT_SIGNOFF[0]}
                  <br />
                  <strong>{ABOUT_SIGNOFF[1]}</strong>
                </p>
              </div>
              <div className="about-milestones">
                <span>Est. 2012</span>
                <span>Handcrafted Daily</span>
                <span>Egg &amp; Pure Eggless</span>
                <span>Coimbatore</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", marginTop: "1.6rem" }}>
                <Link href="/cakes" className="btn btn-berry">
                  Shop Cakes →
                </Link>
                <Link href="/stores" className="btn btn-soft">
                  Visit Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
