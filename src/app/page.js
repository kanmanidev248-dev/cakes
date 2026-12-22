"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PinkGlazeDrip from "../components/PinkGlazeDrip";
import { formatINR, useCart } from "../components/CartProvider";
import {
  BRANCHES,
  PRODUCTS,
  getVariantOptions,
  getVariantPrice,
} from "../lib/data";

// 4 clean, logo-board-free cake photos from callforcake.com for the Hero 3D Deck!
const DECK_IDS = ["gulkand", "plum-cake", "berry-berry", "tea-cake"];

const FLAVOR_PLATES = [
  {
    id: "festive",
    label: "Holiday",
    title: "Christmas & New Year Bakes",
    desc: "Signature Plum Cake and round Tea Cake in 500 gm & 1 kg, crafted with or without icing. Dec 25 is in-store pickup only.",
    image: "/images/cake-plum-cake.webp",
    filterKey: "christmas",
  },
  {
    id: "chocolate",
    label: "Chocolate",
    title: "Velvety Chocolate Creations",
    desc: "Rich Creamy Truffle, Crunchy Chocolate, Vancho, Oreo, KitKat & Choco Orange layered with silky ganache.",
    image: "/images/cake-creamy-truffle.webp",
    filterKey: "chocolate",
  },
  {
    id: "fusion",
    label: "Desi Fusion",
    title: "Coimbatore's Fusion Favorites",
    desc: "Aromatic Rasamalai, Rosemilk, Gulkand, Pistah, Rosepetal & Honey Almond cakes made for family celebrations.",
    image: "/images/cake-gulkand.webp",
    filterKey: "fusion",
  },
  {
    id: "forest",
    label: "Forest",
    title: "Black & White Forest Swirls",
    desc: "Whipped cream classics paired with cherry, mango, strawberry, raspberry, pineapple & blueberry curls.",
    image: "/images/cake-berry-berry.webp",
    filterKey: "forest",
  },
  {
    id: "fruit",
    label: "Fresh Fruit",
    title: "Light Tropical & Berry Cakes",
    desc: "Airy sponge cakes packed with fresh mango, litchi, pineapple, strawberry, blueberry & watermelon notes.",
    image: "/images/cake-marvellous-mango.webp",
    filterKey: "fruit",
  },
  {
    id: "classic",
    label: "Classics",
    title: "Timeless Celebration Staples",
    desc: "Butterscotch, Caramel Gateaux, pure eggless Red Velvet, Rainbow & Vanilla Supreme — loved by every age.",
    image: "/images/cake-vanilla-supreme.webp",
    filterKey: "classic",
  },
];

const FLIP_FEATURED_IDS = [
  "plum-cake",
  "berry-berry",
  "gulkand",
  "tea-cake",
];

function getPriceRows(product) {
  const opts = getVariantOptions(product);
  const rows = [];
  opts.weights.forEach((w) => {
    opts.seconds.forEach((s) => {
      rows.push({ label: `${w} · ${s}`, price: getVariantPrice(product, w, s) });
    });
  });
  return rows;
}

export default function HomePage() {
  const { openCustomize, showToast } = useCart();
  const [deckIndex, setDeckIndex] = useState(0);
  const [activePlateId, setActivePlateId] = useState("festive");
  const [flippedIds, setFlippedIds] = useState({});

  useEffect(() => {
    const timer = setInterval(() => {
      setDeckIndex((i) => (i + 1) % DECK_IDS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  const deckProducts = useMemo(
    () => DECK_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean),
    []
  );

  const flipFeatured = useMemo(
    () => FLIP_FEATURED_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean),
    []
  );

  const activePlate =
    FLAVOR_PLATES.find((pl) => pl.id === activePlateId) || FLAVOR_PLATES[0];

  const plateCakes = useMemo(() => {
    if (activePlate.filterKey === "christmas") {
      return PRODUCTS.filter((p) => p.category === "christmas");
    }
    return PRODUCTS.filter((p) => p.flavor === activePlate.filterKey).slice(0, 5);
  }, [activePlate]);

  const surpriseCake = () => {
    const pick = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    openCustomize(pick);
    showToast(`Surprise pick: ${pick.name}!`);
  };

  return (
    <>
      {/* Strawberry-Pink Frosting Sprinkle Hero + Original 3D Fanned Cake Deck */}
      <section className="hero">
        <PinkGlazeDrip />

        <div className="hero-body">
          <div className="container">
            <div className="hero-grid">
              <div>
                <div className="hero-badge">
                  <span className="sprinkle-dot" />
                  <span>Freshly Glazed · Coimbatore 4-Hr Delivery</span>
                </div>

                <h1 className="hero-title">
                  Celebrate Every <em>Sweet</em> Moment.
                </h1>

                <p className="hero-sub">
                  Handcrafted cakes baked fresh since 2012 — flip, browse, and pick from chocolate truffle, holiday plum cake, Rasamalai, and white forest swirls across Coimbatore.
                </p>

                <div className="hero-actions">
                  <Link href="/cakes" className="btn btn-berry">
                    Explore All Cakes
                  </Link>
                  <button type="button" className="btn btn-soft" onClick={surpriseCake}>
                    Surprise Me ✨
                  </button>
                </div>

                <div className="hero-highlights">
                  <div>
                    <strong>2012</strong>
                    <span>Baking Since</span>
                  </div>
                  <div>
                    <strong>4 Hrs</strong>
                    <span>Express Delivery</span>
                  </div>
                  <div>
                    <strong>6</strong>
                    <span>Coimbatore Stores</span>
                  </div>
                </div>
              </div>

              {/* 3D Fanned Interactive Cake Card Deck (Clean Logo-Free Cake Photos!) */}
              <div className="deck-stage">
                <div className="cake-deck">
                  {deckProducts.map((p, idx) => {
                    const pos = (idx - deckIndex + deckProducts.length) % deckProducts.length;
                    return (
                      <article
                        key={p.id}
                        className={`deck-card pos-${pos}`}
                        onClick={() => {
                          if (pos === 0) openCustomize(p);
                          else setDeckIndex(idx);
                        }}
                      >
                        <img src={p.image} alt={p.name} decoding="async" fetchPriority={pos === 0 ? "high" : "low"} />
                        <span className="deck-top-tag">
                          {p.category === "christmas" ? "Holiday Special" : "4 Hrs Delivery"}
                        </span>
                        <div className="deck-card-info">
                          <div className="deck-card-head">
                            <h3>{p.name}</h3>
                            <span className="deck-price">From {formatINR(p.minPrice)}</span>
                          </div>
                          <div className="deck-card-meta">
                            {p.variantType === "icing"
                              ? "500 gm / 1 kg · With or without icing"
                              : "500 gm / 1 kg · Egg & Eggless"}
                          </div>
                          <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "var(--berry)" }}>
                            {pos === 0 ? "Tap to customize & order →" : "Tap to bring forward"}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="deck-controls">
                  <button
                    type="button"
                    className="deck-btn"
                    onClick={() => setDeckIndex((i) => (i - 1 + deckProducts.length) % deckProducts.length)}
                    aria-label="Previous cake card"
                  >
                    ‹
                  </button>
                  <span className="deck-indicator">
                    {deckIndex + 1} / {deckProducts.length}
                  </span>
                  <button
                    type="button"
                    className="deck-btn"
                    onClick={() => setDeckIndex((i) => (i + 1) % deckProducts.length)}
                    aria-label="Next cake card"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cake-Plate Flavor Selector -> Navigates to /cakes?flavor=... */}
      <section className="section section-white">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Pick A Flavor World</span>
            <h2 className="section-title">
              Spin Through Our <em>Signature Plates</em>
            </h2>
            <p className="section-sub">
              Tap any round cake plate below to preview flavors and navigate straight to the full filtered menu page.
            </p>
          </div>

          <div className="plate-selector">
            {FLAVOR_PLATES.map((pl) => (
              <button
                key={pl.id}
                type="button"
                className={`plate-btn${activePlateId === pl.id ? " active" : ""}`}
                onClick={() => setActivePlateId(pl.id)}
              >
                <div className="plate-ring">
                  <img src={pl.image} alt={pl.label} loading="lazy" decoding="async" />
                </div>
                <span>{pl.label}</span>
              </button>
            ))}
          </div>

          <div className="flavor-stage-card">
            <div className="fs-media">
              <img src={activePlate.image} alt={activePlate.title} loading="lazy" decoding="async" />
            </div>
            <div className="fs-body">
              <span className="eyebrow" style={{ marginBottom: 0 }}>
                {activePlate.label} Collection
              </span>
              <h3 style={{ fontSize: "clamp(1.7rem, 3vw, 2.4rem)" }}>
                {activePlate.title}
              </h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.95rem" }}>
                {activePlate.desc}
              </p>

              <div className="fs-pills">
                {plateCakes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="fs-mini-cake"
                    onClick={() => openCustomize(c)}
                  >
                    {c.name} · {formatINR(c.minPrice)}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: "0.5rem" }}>
                <Link
                  href={
                    activePlate.filterKey === "christmas"
                      ? "/cakes?tab=christmas"
                      : `/cakes?flavor=${activePlate.filterKey}`
                  }
                  className="btn btn-berry btn-sm"
                >
                  Open {activePlate.label} Page →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3D Flip Tasting Cards */}
      <section className="section section-blush">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Interactive Flip Cards</span>
            <h2 className="section-title">
              Flip To See <em>Every Price &amp; Option</em>
            </h2>
            <p className="section-sub">
              Hover or tap any bestseller card to flip it in 3D and inspect full 500 gm / 1 kg pricing instantly.
            </p>
          </div>

          <div className="flip-grid">
            {flipFeatured.map((p) => (
              <div
                key={p.id}
                className={`flip-card${flippedIds[p.id] ? " flipped" : ""}`}
                onClick={() => setFlippedIds((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
              >
                <div className="flip-inner">
                  <div className="flip-face flip-front">
                    <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
                    <div className="flip-front-overlay">
                      <span className="flip-hint-pill">Flip ↻</span>
                      <div>
                        <h3>{p.name}</h3>
                        <span className="fprice">
                          {formatINR(p.minPrice)} – {formatINR(p.maxPrice)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flip-face flip-back">
                    <h3>{p.name}</h3>
                    <p>{p.description}</p>
                    <div className="price-matrix">
                      {getPriceRows(p).map((row) => (
                        <div key={row.label} className="pm-row">
                          <span>{row.label}</span>
                          <strong>{formatINR(row.price)}</strong>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn btn-berry btn-sm"
                      style={{ marginTop: "auto", width: "100%" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        openCustomize(p);
                      }}
                    >
                      Customize &amp; Order
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center", marginTop: "2.4rem" }}>
            <Link href="/cakes" className="btn btn-plum">
              Browse All Cakes →
            </Link>
          </div>
        </div>
      </section>

      {/* Multi-Page Navigation Teaser Cards */}
      <section className="section section-white">
        <div className="container">
          <div className="teaser-grid">
            <Link href="/about" className="bento-card" style={{ padding: "1.8rem" }}>
              <span className="eyebrow">Since 2012</span>
              <h3 style={{ fontSize: "1.55rem", marginBottom: "0.5rem" }}>Our Bakery Story</h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                From a humble home passion in 2012 to 6 beloved cake shops across Coimbatore.
              </p>
              <span style={{ color: "var(--berry)", fontWeight: 700, fontSize: "0.86rem" }}>Read About Us →</span>
            </Link>

            <Link href="/stores" className="bento-card" style={{ padding: "1.8rem" }}>
              <span className="eyebrow">{BRANCHES.length} Locations</span>
              <h3 style={{ fontSize: "1.55rem", marginBottom: "0.5rem" }}>Find Nearest Store</h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                Sivananda Colony, GN Mills, Mathampalayam, Ganapathy, Thudiyalur &amp; Mettupalayam.
              </p>
              <span style={{ color: "var(--berry)", fontWeight: 700, fontSize: "0.86rem" }}>View All 6 Stores →</span>
            </Link>

            <Link href="/policies" className="bento-card" style={{ padding: "1.8rem" }}>
              <span className="eyebrow">Good To Know</span>
              <h3 style={{ fontSize: "1.55rem", marginBottom: "0.5rem" }}>Delivery &amp; Policies</h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                4-hour delivery windows, Dec 25 in-store pickup notice, cancellation &amp; refund rules.
              </p>
              <span style={{ color: "var(--berry)", fontWeight: 700, fontSize: "0.86rem" }}>Read Policies →</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
