"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { formatINR, useCart } from "../../components/CartProvider";
import { useSingleFlip } from "../../components/useSingleFlip";
import { getVariantOptions, getVariantPrice } from "../../lib/data";

// Hero deck: the live site's Christmas & New Year cakes first, then two 4 Hrs Delivery cakes
const DECK_IDS = ["plum-cake", "tea-cake", "gulkand", "berry-berry"];

// Plate titles use plain category names; the summary line under each is built
// from the product data (count + lowest price), so it always matches the menu.
const FLAVOR_PLATES = [
  {
    id: "festive",
    label: "Christmas",
    title: "Christmas & New Year Cakes",
    desc: "Order Plum Cake and Tea Cake in Coimbatore, with or without icing.",
    cta: "Shop Christmas & New Year cakes",
    image: "/images/cake-plum-cake.webp",
    filterKey: "christmas",
  },
  { id: "chocolate", label: "Chocolate", title: "Chocolate Cakes", image: "/images/cake-creamy-truffle.webp", filterKey: "chocolate" },
  { id: "fusion", label: "Desi Fusion", title: "Desi Fusion Cakes", image: "/images/cake-gulkand.webp", filterKey: "fusion" },
  { id: "forest", label: "Forest", title: "Black & White Forest Cakes", image: "/images/cake-berry-berry.webp", filterKey: "forest" },
  { id: "fruit", label: "Fruit", title: "Fruit Cakes", image: "/images/cake-marvellous-mango.webp", filterKey: "fruit" },
  { id: "classic", label: "Classic", title: "Classic Cakes", image: "/images/cake-vanilla-supreme.webp", filterKey: "classic" },
];

function plateSummary(plate, PRODUCTS) {
  if (plate.desc) return plate.desc;
  const list = PRODUCTS.filter((p) => p.flavor === plate.filterKey);
  const from = Math.min(...list.map((p) => p.minPrice));
  return `${list.length} cakes in our 4 Hrs Delivery range, from ${formatINR(from)}. Available in 500 gm and 1 kg, Egg or Eggless.`;
}

// First four cakes from the live site's "Best Selling" tab
const FLIP_FEATURED_IDS = ["creamy-truffle", "crunchy-chocolate", "butterscotch", "black-forest"];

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
  const { openCustomize, showToast, products: PRODUCTS, branches: BRANCHES } = useCart();
  const [deckIndex, setDeckIndex] = useState(0);
  const [activePlateId, setActivePlateId] = useState("festive");
  const { isFlipped, toggleFlip } = useSingleFlip();

  const deckProducts = useMemo(
    () => DECK_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean),
    [PRODUCTS]
  );

  // Cycle through the deck (fewer cards if a deck cake is hidden in the admin page)
  const deckCount = deckProducts.length;
  useEffect(() => {
    if (deckCount < 2) return;
    const timer = setInterval(() => {
      setDeckIndex((i) => (i + 1) % deckCount);
    }, 5200);
    return () => clearInterval(timer);
  }, [deckCount]);

  const flipFeatured = useMemo(
    () => FLIP_FEATURED_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean),
    [PRODUCTS]
  );

  const activePlate =
    FLAVOR_PLATES.find((pl) => pl.id === activePlateId) || FLAVOR_PLATES[0];

  const plateCakes = useMemo(() => {
    if (activePlate.filterKey === "christmas") {
      return PRODUCTS.filter((p) => p.category === "christmas");
    }
    return PRODUCTS.filter((p) => p.flavor === activePlate.filterKey).slice(0, 5);
  }, [activePlate, PRODUCTS]);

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
                  <span>Christmas &amp; New Year Specials</span>
                </div>

                <h1 className="hero-title">
                  Make Your Festive Season <em>Sweet!</em>
                </h1>

                <p className="hero-sub">
                  Order Plum Cake and Tea Cake in Coimbatore, with or without icing.
                </p>

                <div className="hero-actions">
                  <Link href="/cakes?tab=christmas" className="btn btn-berry">
                    Shop Christmas &amp; New Year cakes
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
                    <span>Delivery</span>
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
                          {p.category === "christmas" ? "Christmas & New Year" : "4 Hrs Delivery"}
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
                            {pos === 0 ? "Select options →" : "Tap to bring forward"}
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
            <span className="eyebrow">4 Hrs Delivery</span>
            <h2 className="section-title">
              Fresh Cake Delivery in <em>Coimbatore</em>
            </h2>
            <p className="section-sub">
              Swift and scrumptious cake delivery at your doorstep in 4hrs.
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
                {plateSummary(activePlate, PRODUCTS)}
              </p>

              <div className="fs-pills">
                {plateCakes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="fs-mini-cake"
                    onClick={() => openCustomize(c)}
                  >
                    <span className="fs-mini-name">{c.name}</span>
                    <span className="fs-mini-price">{formatINR(c.minPrice)}</span>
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
                  {activePlate.cta || `Shop ${activePlate.label} Cakes`} →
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
            <span className="eyebrow">Best Selling</span>
            <h2 className="section-title">
              Delicious Cakes for <em>Every Celebration!</em>
            </h2>
            <p className="section-sub">
              Whether it’s a birthday, anniversary, or just because, our handcrafted cakes are made to delight. Explore our wide range of flavors and custom designs!
            </p>
          </div>

          <div className="flip-grid">
            {flipFeatured.map((p) => (
              <div
                key={p.id}
                data-flip-id={p.id}
                className={`flip-card${isFlipped(p.id) ? " flipped" : ""}`}
                onClick={() => toggleFlip(p.id)}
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
                      Select options
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center", marginTop: "2.4rem" }}>
            <Link href="/cakes" className="btn btn-plum">
              Shop Cakes →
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
              <h3 style={{ fontSize: "1.55rem", marginBottom: "0.5rem" }}>About Us</h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                Our journey began in 2012, with nothing more than a passion for baking and a dream to share our creations with the world.
              </p>
              <span style={{ color: "var(--berry)", fontWeight: 700, fontSize: "0.86rem" }}>Read About Us →</span>
            </Link>

            <Link href="/stores" className="bento-card" style={{ padding: "1.8rem" }}>
              <span className="eyebrow">We are open</span>
              <h3 style={{ fontSize: "1.55rem", marginBottom: "0.5rem" }}>Contact Us</h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                {BRANCHES.map((b) => b.name).join(", ")}.
              </p>
              <span style={{ color: "var(--berry)", fontWeight: 700, fontSize: "0.86rem" }}>Contact Us →</span>
            </Link>

            <Link href="/policies" className="bento-card" style={{ padding: "1.8rem" }}>
              <span className="eyebrow">Inform Links</span>
              <h3 style={{ fontSize: "1.55rem", marginBottom: "0.5rem" }}>Policies</h3>
              <p style={{ color: "var(--cocoa-soft)", fontSize: "0.9rem", marginBottom: "1rem" }}>
                Privacy Policy, Terms &amp; Conditions, Shipping Policy and Refund &amp; Cancellation Policy.
              </p>
              <span style={{ color: "var(--berry)", fontWeight: 700, fontSize: "0.86rem" }}>Read Policies →</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
