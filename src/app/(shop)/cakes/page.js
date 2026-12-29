"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PinkGlazeDrip from "../../../components/PinkGlazeDrip";
import { formatINR, useCart } from "../../../components/CartProvider";
import { SORT_RANKS, getVariantOptions, getVariantPrice } from "../../../lib/data";
import { useSingleFlip } from "../../../components/useSingleFlip";

// Same sort options as the old shop, in the same order
const SORT_OPTIONS = [
  ["popularity", "Sort by popularity"],
  ["latest", "Sort by latest"],
  ["price-asc", "Sort by price: low to high"],
  ["price-desc", "Sort by price: high to low"],
];
const rankOf = (list) => {
  const m = new Map(list.map((id, i) => [id, i]));
  return (p) => m.get(p.id) ?? list.length;
};
const popularityRank = rankOf(SORT_RANKS.popularity);
const latestRank = rankOf(SORT_RANKS.latest);

// Infinite scroll: cards shown at first, and added each time the end is reached
const PAGE_SIZE = 12;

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

const CATEGORY_OPTIONS = [
  ["all", "All Cakes", () => true],
  ["bestsellers", "Best Selling", (p) => p.isBestSeller],
  ["new", "New Arrivals", (p) => p.isNew],
  // 4th value: shorter name shown in the closed drop-down on phones
  ["christmas", "Christmas & New Year", (p) => p.category === "christmas", "Christmas"],
  ["4-hrs", "4 Hrs Delivery", (p) => p.category === "4-hrs"],
];

const FLAVOUR_OPTIONS = [
  ["all", "All Flavours"],
  ["chocolate", "Chocolate"],
  ["forest", "Forest"],
  ["fusion", "Desi Fusion"],
  ["fruit", "Fruit"],
  ["classic", "Classic"],
  ["festive", "Festive"],
];

// Desktop: a box of option buttons. Phones and tablets (920px and below):
// the same options in a drop-down list box, which CSS swaps in.
function ListBox({ id, title, options, value, onChange, countFor }) {
  const current = options.find(([key]) => key === value) || options[0];
  return (
    <div className="list-box">
      <h2 className="list-box-title">
        <label htmlFor={id}>{title}</label>
      </h2>
      <div className="list-box-select-wrap">
        {/* What the visitor sees: the chosen option, free to wrap onto two lines.
            The real <select> lies invisibly on top, so a tap opens the phone's own list. */}
        <span className="list-box-current" aria-hidden="true">
          <span className="list-box-current-label">{current[3] || current[1]}</span>
          <span className="list-box-count">{countFor(current[0])}</span>
        </span>
        <select
          id={id}
          className="list-box-select"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map(([key, label]) => (
            <option key={key} value={key}>
              {label} ({countFor(key)})
            </option>
          ))}
        </select>
      </div>
      <ul className="list-box-items">
        {options.map(([key, label]) => (
          <li key={key}>
            <button
              type="button"
              className={`list-box-item${value === key ? " active" : ""}`}
              aria-pressed={value === key}
              onClick={() => onChange(key)}
            >
              <span>{label}</span>
              <span className="list-box-count">{countFor(key)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CakesCatalogInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "all";
  const initialFlavor = searchParams.get("flavor") || "all";

  // Search text comes from the header search (/cakes?q=...)
  const searchQuery = searchParams.get("q") || "";
  const router = useRouter();

  const { openCustomize, products: PRODUCTS } = useCart();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [activeFlavor, setActiveFlavor] = useState(initialFlavor);
  const [sortBy, setSortBy] = useState("popularity");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const sentinelRef = useRef(null);
  const { isFlipped, toggleFlip } = useSingleFlip();

  // A new header search looks across every cake, not just the current filter
  useEffect(() => {
    if (searchQuery) {
      setActiveTab("all");
      setActiveFlavor("all");
    }
  }, [searchQuery]);

  const filteredProducts = useMemo(() => {
    const inTab = (CATEGORY_OPTIONS.find(([k]) => k === activeTab) || CATEGORY_OPTIONS[0])[2];
    let list = PRODUCTS.filter(inTab);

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

    if (sortBy === "price-asc") list.sort((a, b) => a.minPrice - b.minPrice || popularityRank(a) - popularityRank(b));
    else if (sortBy === "price-desc") list.sort((a, b) => b.minPrice - a.minPrice || popularityRank(a) - popularityRank(b));
    // Cakes added in the admin page come first, newest first
    else if (sortBy === "latest") list.sort((a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || "")) || latestRank(a) - latestRank(b));
    else list.sort((a, b) => popularityRank(a) - popularityRank(b));

    return list;
  }, [activeTab, activeFlavor, searchQuery, sortBy, PRODUCTS]);

  // Start again from the first 12 whenever the filter, search or sort changes
  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [activeTab, activeFlavor, searchQuery, sortBy]);

  const shownProducts = filteredProducts.slice(0, visible);
  const hasMore = visible < filteredProducts.length;

  // Load the next 12 cards shortly before the visitor reaches the end of the list
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible((v) => Math.min(v + PAGE_SIZE, filteredProducts.length));
        }
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, filteredProducts.length, visible]);

  const hasFilter = activeTab !== "all" || activeFlavor !== "all" || searchQuery.trim() !== "";

  const clearSearch = () => router.replace("/cakes", { scroll: false });

  const resetFilters = () => {
    setActiveTab("all");
    setActiveFlavor("all");
    setSortBy("popularity");
    if (searchQuery) clearSearch();
  };

  const categoryCount = (key) => PRODUCTS.filter(CATEGORY_OPTIONS.find(([k]) => k === key)[2]).length;
  const flavourCount = (key) => (key === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.flavor === key).length);

  return (
    <>
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          <span className="eyebrow">Fresh Cake Delivery in Coimbatore</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            Shop <em>Cakes</em>
          </h1>
          <p className="section-sub" style={{ marginInline: "auto" }}>
            Swift and scrumptious cake delivery at your doorstep in 4hrs.
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container">
          <div className="catalog-layout">
            <aside className="catalog-filters" aria-label="Filter cakes">
              <ListBox
                id="filter-category"
                title="Cake Categories"
                options={CATEGORY_OPTIONS}
                value={activeTab}
                onChange={setActiveTab}
                countFor={categoryCount}
              />
              <ListBox
                id="filter-flavour"
                title="Flavours"
                options={FLAVOUR_OPTIONS}
                value={activeFlavor}
                onChange={setActiveFlavor}
                countFor={flavourCount}
              />
            </aside>

            <div className="catalog-main">
          <div className="counter-meta">
            <span aria-live="polite">
              {filteredProducts.length === 0
                ? "No cakes found"
                : `Showing 1–${shownProducts.length} of ${filteredProducts.length} results`}
            </span>
            <div className="counter-actions">
              {hasFilter && (
                <button type="button" className="reset-link" onClick={resetFilters}>
                  Reset ×
                </button>
              )}
              <select
                className="sort-box"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort cakes"
              >
                {SORT_OPTIONS.map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {searchQuery && (
            <div className="search-chip-row">
              <span className="search-chip">
                Search: “{searchQuery}”
                <button type="button" onClick={clearSearch} aria-label="Clear search">×</button>
              </span>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3.5rem 1rem", borderRadius: "28px", background: "var(--bg-blush)" }}>
              <h3 style={{ marginBottom: "0.6rem" }}>No cakes matched</h3>
              <button type="button" className="btn btn-berry btn-sm" onClick={resetFilters}>
                Show All Cakes
              </button>
            </div>
          ) : (
            <div className="flip-grid">
              {shownProducts.map((p) => (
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
                        Select options
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {hasMore && (
            <div ref={sentinelRef} className="load-more-row">
              <button
                type="button"
                className="btn btn-soft btn-sm"
                onClick={() => setVisible((v) => Math.min(v + PAGE_SIZE, filteredProducts.length))}
              >
                Load more cakes
              </button>
            </div>
          )}
            </div>
          </div>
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
