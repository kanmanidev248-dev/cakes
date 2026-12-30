"use client";

import { useEffect } from "react";

// Shown if a page breaks unexpectedly, instead of a blank screen
export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="section section-white" style={{ minHeight: "70vh", display: "grid", placeItems: "center", textAlign: "center" }}>
      <div className="container" style={{ maxWidth: "560px" }}>
        <span className="eyebrow">Something went wrong</span>
        <h1 className="section-title" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
          Sorry, this page <em>didn&apos;t load</em>
        </h1>
        <p className="section-sub" style={{ marginInline: "auto" }}>
          Please try again. If it keeps happening, call us and we will take your order by phone.
        </p>
        <div style={{ display: "flex", gap: "0.8rem", justifyContent: "center", flexWrap: "wrap", marginTop: "1.2rem" }}>
          <button type="button" className="btn btn-berry" onClick={() => reset()}>Try again</button>
          <a href="/" className="btn btn-soft">Go to the home page</a>
        </div>
      </div>
    </section>
  );
}
