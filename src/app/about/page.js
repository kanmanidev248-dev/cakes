import Link from "next/link";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { ABOUT_STORY, BRAND } from "../../lib/data";

export const metadata = {
  title: "Our Story | Call For Cake Coimbatore Since 2012",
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
          <span className="eyebrow">Welcome to Call For Cake</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Baking Memories <em>Since 2012</em>
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            {BRAND.tagline} — From our very first oven in 2012 to celebrating birthdays, weddings &amp; milestones across Coimbatore.
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2.2rem" }}>
        <div className="container">
          <div className="about-grid">
            {/* Compact 4-Image Editorial Collage (Zero Empty White Space!) */}
            <div className="about-collage-4">
              {COLLAGE_PHOTOS.map((photo, idx) => (
                <figure key={idx} className={`collage-tile tile-${idx + 1}`}>
                  <img src={photo.src} alt={photo.alt} />
                  <figcaption>{photo.label}</figcaption>
                </figure>
              ))}
            </div>

            <div>
              <span className="eyebrow">Our Journey</span>
              <h2 className="section-title">
                Passion, Perseverance &amp; <em>Pure Joy</em>
              </h2>
              <div className="about-copy">
                {ABOUT_STORY.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="about-milestones">
                <span>Est. 2012</span>
                <span>Handcrafted Daily</span>
                <span>Egg &amp; Pure Eggless</span>
                <span>Coimbatore</span>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem", marginTop: "1.6rem" }}>
                <Link href="/cakes" className="btn btn-berry">
                  Explore Cake Gallery →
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
