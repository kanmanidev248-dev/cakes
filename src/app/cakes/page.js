"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { formatINR, useCart } from "../../components/CartProvider";
import { PRODUCTS, getVariantOptions, getVariantPrice } from "../../lib/data";

const CARD_VIEWS = [
  ["flip", "1", "Flip Cards"],
  ["polaroid", "2", "Polaroid"],
  ["circle", "3", "Cake Plate"],
  ["glass", "4", "Glass"],
  ["ribbon", "5", "Ribbon"],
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

function getCakeBadge(p) {
  if (p.category === "christmas") return "Holiday";
  if (p.variantType === "eggless-only") return "Eggless";
  if (p.isBestSeller) return "Best Seller";
  return "4 Hrs";
}

function CakesCatalogInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "all";
  const initialFlavor = searchParams.get("flavor") || "all";

  const { openCustomize } = useCart();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [activeFlavor, setActiveFlavor] = useState(initialFlavor);
  const [menuView, setMenuView] = useState("flip");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [flippedIds, setFlippedIds] = useState({});

  const filteredProducts = useMemo(() => {
    let list = [...PRODUCTS];
    if (activeTab === "bestsellers") list = list.filter((p) => p.isBestSeller);
    else if (activeTab === "new") list = list.filter((p) => p.isNew);
    else if (activeTab === "christmas") list = list.filter((p) => p.category === "christmas");
    else if (activeTab === "4-hrs") list = list.filter((p) => p.category === "4-hrs");

    if (activeFlavor !== "all") list = list.filter((p) => p.flavor === activeFlavor);

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.flavor.toLowerCase().includes(q)
      );
    }

    if (sortBy === "price-asc") list.sort((a, b) => a.minPrice - b.minPrice);
    else if (sortBy === "price-desc") list.sort((a, b) => b.minPrice - a.minPrice);
    else if (sortBy === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.isBestSeller) - Number(a.isBestSeller));

    return list;
  }, [activeTab, activeFlavor, searchQuery, sortBy]);

  const activeViewMeta = CARD_VIEWS.find(([v]) => v === menuView) || CARD_VIEWS[0];
  const hasFilter = activeTab !== "all" || activeFlavor !== "all" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setActiveTab("all");
    setActiveFlavor("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          <span className="eyebrow">5 Unique Card Designs</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            All <em>Handcrafted</em> Cakes
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            Compare <strong>Flip Cards</strong>, <strong>Polaroid</strong>, <strong>Cake Plate</strong>, <strong>Glass</strong>, and <strong>Ribbon</strong> views below!
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container">
          <div className="menu-toolbar">
            <div className="view-switcher-10" role="group" aria-label="Card designs">
              {CARD_VIEWS.map(([v, num, label]) => (
                <button
                  key={v}
                  type="button"
                  className={`view-btn${menuView === v ? " active" : ""}`}
                  onClick={() => setMenuView(v)}
                >
                  <span className="view-btn-num">{num}</span>
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="toolbar-line">
              <div className="pill-group">
                {[
                  ["all", "All Cakes"],
                  ["bestsellers", "Best Sellers"],
                  ["new", "New Arrivals"],
                  ["christmas", "Christmas"],
                  ["4-hrs", "4 Hrs Delivery"],
                ].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`tab-pill${activeTab === k ? " active" : ""}`}
                    onClick={() => setActiveTab(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="search-sort">
                <div className="search-box">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search cakes..."
                    aria-label="Search cakes"
                  />
                </div>
                <select
                  className="sort-box"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort cakes"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low → High</option>
                  <option value="price-desc">Price: High → Low</option>
                  <option value="name-asc">Name: A → Z</option>
                </select>
              </div>
            </div>

            <div className="toolbar-line">
              <div className="pill-group">
                {[
                  ["all", "All Flavors"],
                  ["chocolate", "Chocolate"],
                  ["forest", "Forest"],
                  ["fusion", "Desi Fusion"],
                  ["fruit", "Fruit"],
                  ["classic", "Classic"],
                  ["festive", "Festive"],
                ].map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    className={`tab-pill${activeFlavor === k ? " active" : ""}`}
                    onClick={() => setActiveFlavor(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="counter-meta">
            <span>
              Showing {filteredProducts.length} of {PRODUCTS.length} cakes · Design #{activeViewMeta[1]}: <strong>{activeViewMeta[2]}</strong>
            </span>
            {hasFilter && (
              <button type="button" onClick={resetFilters} style={{ color: "var(--berry)", fontWeight: 700 }}>
                Reset ×
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3.5rem 1rem", borderRadius: "28px", background: "var(--bg-blush)" }}>
              <h3 style={{ marginBottom: "0.6rem" }}>No cakes matched</h3>
              <button type="button" className="btn btn-berry btn-sm" onClick={resetFilters}>
                Show All Cakes
              </button>
            </div>
          ) : menuView === "flip" ? (
            <div className="flip-grid">
              {filteredProducts.map((p) => (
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
                          <span className="fprice">From {formatINR(p.minPrice)}</span>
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
                        Order Now
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : menuView === "polaroid" ? (
            <div className="polaroid-grid">
              {filteredProducts.map((p) => (
                <article key={p.id} className="polaroid-card" onClick={() => openCustomize(p)}>
                  <div className="polaroid-tape" aria-hidden="true" />
                  <div className="polaroid-media">
                    <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
                  </div>
                  <div className="polaroid-caption">
                    <h3>{p.name}</h3>
                    <strong>{formatINR(p.minPrice)}</strong>
                  </div>
                  <div className="polaroid-sub">
                    {p.variantType === "icing" ? "With / Without Icing" : p.variantType === "eggless-only" ? "Pure Eggless" : "Egg / Eggless · 4 Hrs"}
                  </div>
                </article>
              ))}
            </div>
          ) : menuView === "circle" ? (
            <div className="plate-cards-grid">
              {filteredProducts.map((p) => (
                <article key={p.id} className="cake-pedestal-card" onClick={() => openCustomize(p)}>
                  <div className="pedestal-plate">
                    <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
                  </div>
                  <h3>{p.name}</h3>
                  <p>{p.variantType === "icing" ? "500 gm / 1 kg · Icing choice" : p.variantType === "eggless-only" ? "Pure Eggless" : "Egg & Eggless · 4 Hrs"}</p>
                  <div className="pedestal-price-row">
                    <strong>From {formatINR(p.minPrice)}</strong>
                    <span className="add-chip">Pick +</span>
                  </div>
                </article>
              ))}
            </div>
          ) : menuView === "glass" ? (
            <div className="glass-grid">
              {filteredProducts.map((p) => (
                <article key={p.id} className="glass-poster" onClick={() => openCustomize(p)}>
                  <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
                  <span className="glass-badge-top">{getCakeBadge(p)}</span>
                  <div className="glass-float-panel">
                    <div>
                      <h3>{p.name}</h3>
                      <span>From {formatINR(p.minPrice)}</span>
                    </div>
                    <span className="glass-arrow-btn" aria-hidden="true">↗</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="ribbon-grid">
              {filteredProducts.map((p) => (
                <article key={p.id} className="ribbon-card" onClick={() => openCustomize(p)}>
                  <div className="ribbon-inner">
                    <div className="ribbon-media">
                      <img src={p.image} alt={p.name} loading="lazy" decoding="async" />
                      <span className="corner-price-ribbon">{formatINR(p.minPrice)}</span>
                    </div>
                    <div className="ribbon-body">
                      <h3>{p.name}</h3>
                      <div className="ribbon-opts">
                        <span>500 gm / 1 kg</span>
                        <span>{p.variantType === "icing" ? "Icing Opt." : p.variantType === "eggless-only" ? "Eggless" : "Egg / Eggless"}</span>
                      </div>
                      <span className="ribbon-cta">Taste This →</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default function CakesPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: "4rem 0", textAlign: "center" }}>Loading cakes...</div>}>
      <CakesCatalogInner />
    </Suspense>
  );
}
