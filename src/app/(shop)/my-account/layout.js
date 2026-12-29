import PinkGlazeDrip from "../../../components/PinkGlazeDrip";

export const metadata = {
  title: "My account – CallForCake",
  robots: { index: false, follow: false },
};

export default function MyAccountLayout({ children }) {
  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          <span className="eyebrow">Member access</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            My <em>Account</em>
          </h1>
        </div>
      </section>
      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container">{children}</div>
      </section>
    </>
  );
}
