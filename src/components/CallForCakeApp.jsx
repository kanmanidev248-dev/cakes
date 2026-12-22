"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BRAND,
  BRANCHES,
  ABOUT_STORY,
  PRODUCTS,
  POLICIES,
  getVariantOptions,
  getVariantPrice,
} from "../lib/data";

const FALLBACK_IMG =
  "https://callforcake.com/wp-content/uploads/2024/09/cropped-logo.png";

const DECK_IDS = ["plum-cake", "creamy-truffle", "rasamalai", "kitkat-cake"];

const FLAVOR_PLATES = [
  {
    id: "festive",
    label: "Holiday",
    title: "Christmas & New Year Bakes",
    desc: "Signature Plum Cake and round Tea Cake in 500 gm & 1 kg, crafted with or without icing. Please note: Dec 25 is in-store pickup only.",
    image:
      "https://callforcake.com/wp-content/uploads/2026/12/call-for-cake-plum-cake.jpg",
    filterKey: "christmas",
  },
  {
    id: "chocolate",
    label: "Chocolate",
    title: "Velvety Chocolate Creations",
    desc: "Rich Creamy Truffle, Crunchy Chocolate, Vancho, Oreo, KitKat & Choco Orange layered with silky ganache.",
    image:
      "https://callforcake.com/wp-content/uploads/2026/12/choco-truffle-1.png",
    filterKey: "chocolate",
  },
  {
    id: "fusion",
    label: "Desi Fusion",
    title: "Coimbatore's Fusion Favorites",
    desc: "Aromatic Rasamalai, Rosemilk, Gulkand, Pistah, Rosepetal & Honey Almond cakes made for family celebrations.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/rasamalai.png",
    filterKey: "fusion",
  },
  {
    id: "forest",
    label: "Forest",
    title: "Black & White Forest Swirls",
    desc: "Whipped cream classics paired with cherry, mango, strawberry, raspberry, pineapple & blueberry curls.",
    image:
      "https://callforcake.com/wp-content/uploads/2026/12/raspberry-wf.png",
    filterKey: "forest",
  },
  {
    id: "fruit",
    label: "Fresh Fruit",
    title: "Light Tropical & Berry Cakes",
    desc: "Airy sponge cakes packed with fresh mango, litchi, pineapple, strawberry, blueberry & watermelon notes.",
    image:
      "https://callforcake.com/wp-content/uploads/2026/12/marvellous-mango-1.png",
    filterKey: "fruit",
  },
  {
    id: "classic",
    label: "Classics",
    title: "Timeless Celebration Staples",
    desc: "Butterscotch, Caramel Gateaux, pure eggless Red Velvet, Rainbow & Vanilla Supreme — loved by every age.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/redvelvet.png",
    filterKey: "classic",
  },
];

const FLIP_FEATURED_IDS = [
  "black-forest",
  "creamy-truffle",
  "rasamalai",
  "mango-white-forest",
];

// Scattered colorful sugar sprinkle beads matching the pinned strawberry glaze image
const SPRINKLES = [
  // [cx, cy, r, fill]
  [28, 12, 4.2, "#d9264b"], [48, 22, 3.2, "#f6c43b"], [72, 10, 3.8, "#e63b8c"], [94, 24, 4.4, "#fff8f5"],
  [118, 14, 3.4, "#3aa9c9"], [144, 26, 4.1, "#d9264b"], [168, 11, 3.2, "#dca03c"], [192, 20, 4.3, "#e63b8c"],
  [215, 34, 3.1, "#fff8f5"], [246, 15, 4.0, "#f6c43b"], [272, 24, 3.5, "#d9264b"], [304, 12, 4.2, "#3aa9c9"],
  [330, 22, 3.0, "#e63b8c"], [356, 14, 3.8, "#fff8f5"], [388, 26, 4.1, "#d9264b"], [424, 12, 3.2, "#dca03c"],
  [456, 22, 4.0, "#e63b8c"], [484, 34, 3.3, "#d9264b"], [514, 14, 4.2, "#3aa9c9"], [542, 25, 3.6, "#f6c43b"],
  [578, 12, 3.1, "#fff8f5"], [612, 22, 4.2, "#d9264b"], [648, 15, 3.5, "#e63b8c"], [680, 28, 3.8, "#dca03c"],
  [712, 12, 4.1, "#3aa9c9"], [742, 22, 3.3, "#fff8f5"], [772, 16, 4.0, "#d9264b"], [806, 26, 3.4, "#f6c43b"],
  [842, 12, 4.2, "#e63b8c"], [878, 22, 3.2, "#fff8f5"], [912, 14, 3.9, "#d9264b"], [944, 24, 3.5, "#3aa9c9"],
  [978, 12, 4.1, "#dca03c"], [1012, 26, 3.2, "#e63b8c"], [1048, 14, 4.0, "#d9264b"], [1082, 22, 3.4, "#f6c43b"],
  [1118, 12, 3.8, "#fff8f5"], [1152, 24, 4.3, "#d9264b"], [1186, 14, 3.3, "#3aa9c9"], [1218, 22, 4.1, "#e63b8c"],
  [1246, 12, 3.4, "#f6c43b"], [1274, 26, 4.2, "#d9264b"], [1302, 15, 3.2, "#fff8f5"], [1334, 24, 4.0, "#e63b8c"],
  [1362, 13, 3.6, "#3aa9c9"], [1388, 22, 4.2, "#dca03c"], [1414, 15, 3.5, "#d9264b"],
  // Extra sprinkle clusters right above drips
  [86, 42, 3.4, "#d9264b"], [112, 48, 2.8, "#fff8f5"], [224, 48, 3.2, "#e63b8c"],
  [412, 46, 3.0, "#d9264b"], [446, 52, 2.8, "#f6c43b"], [628, 42, 3.2, "#d9264b"],
  [794, 40, 2.9, "#e63b8c"], [998, 44, 3.3, "#d9264b"], [1142, 46, 3.1, "#f6c43b"],
  [1264, 48, 3.0, "#3aa9c9"], [1312, 42, 3.2, "#d9264b"], [1368, 40, 2.9, "#fff8f5"],
];

function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function handleImgError(e) {
  e.currentTarget.onerror = null;
  e.currentTarget.src = FALLBACK_IMG;
}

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

export default function CallForCakeApp() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [deckIndex, setDeckIndex] = useState(0);
  const [activePlateId, setActivePlateId] = useState("festive");
  const [flippedIds, setFlippedIds] = useState({});

  const [activeTab, setActiveTab] = useState("all");
  const [activeFlavor, setActiveFlavor] = useState("all");
  const [menuView, setMenuView] = useState("bento"); // "bento" | "rail" | "flip"
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [showAll, setShowAll] = useState(false);
  const railRef = useRef(null);

  const [activeBranchId, setActiveBranchId] = useState(BRANCHES[0].id);

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [fulfillmentBranch, setFulfillmentBranch] = useState(BRANCHES[0].name);

  const [modalProduct, setModalProduct] = useState(null);
  const [modalWeight, setModalWeight] = useState("500 gm");
  const [modalSecond, setModalSecond] = useState("Egg");
  const [modalQty, setModalQty] = useState(1);
  const [modalMessage, setModalMessage] = useState("");

  const [activePolicyKey, setActivePolicyKey] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cfc_cart_v1");
      if (saved) setCart(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("cfc_cart_v1", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setDeckIndex((i) => (i + 1) % DECK_IDS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  const anyOverlay = cartOpen || !!modalProduct || !!activePolicyKey || accountOpen;
  useEffect(() => {
    document.body.classList.toggle("modal-open", anyOverlay);
    return () => document.body.classList.remove("modal-open");
  }, [anyOverlay]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setModalProduct(null);
        setActivePolicyKey(null);
        setAccountOpen(false);
        setCartOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? "" : curr)), 2600);
  };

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
    return PRODUCTS.filter((p) => p.flavor === activePlate.filterKey).slice(0, 6);
  }, [activePlate]);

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

  const visibleProducts =
    menuView === "rail" || showAll ? filteredProducts : filteredProducts.slice(0, 12);

  const hasFilter = activeTab !== "all" || activeFlavor !== "all" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setActiveTab("all");
    setActiveFlavor("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  const openCustomize = (product) => {
    const opts = getVariantOptions(product);
    setModalProduct(product);
    setModalWeight(opts.weights[0]);
    setModalSecond(opts.seconds[0]);
    setModalQty(1);
    setModalMessage("");
  };

  const surpriseCake = () => {
    const pick = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    openCustomize(pick);
    showToast(`Surprise pick: ${pick.name}!`);
  };

  const toggleFlip = (id) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const addToCart = () => {
    if (!modalProduct) return;
    const price = getVariantPrice(modalProduct, modalWeight, modalSecond);
    const message = modalMessage.trim();
    const key = `${modalProduct.id}|${modalWeight}|${modalSecond}|${message}`;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + modalQty } : i));
      }
      return [
        ...prev,
        {
          key,
          id: modalProduct.id,
          name: modalProduct.name,
          image: modalProduct.image,
          weight: modalWeight,
          second: modalSecond,
          price,
          qty: modalQty,
          message,
        },
      ];
    });

    showToast(`Added ${modalProduct.name} (${modalWeight})`);
    setModalProduct(null);
    setCartOpen(true);
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const requestOrder = () => {
    if (!cart.length) return;
    const lines = cart.map(
      (i) =>
        `- ${i.name} (${i.weight}, ${i.second}) x${i.qty} = ₹${i.price * i.qty}${
          i.message ? ` [Message: ${i.message}]` : ""
        }`
    );
    const subject = encodeURIComponent(`Cake Order Request - ${fulfillmentBranch}`);
    const body = encodeURIComponent(
      `Hello Call For Cake,\n\nI would like to order:\n${lines.join("\n")}\n\nBranch: ${fulfillmentBranch}\nEstimated Subtotal: ₹${cartSubtotal}\n\nAddress & Phone:\n`
    );
    window.location.href = `mailto:${BRAND.email}?subject=${subject}&body=${body}`;
    showToast("Opening email draft to orders@callforcake.com");
  };

  const activeBranch =
    BRANCHES.find((b) => b.id === activeBranchId) || BRANCHES[0];
  const modalOpts = modalProduct ? getVariantOptions(modalProduct) : null;
  const modalTotal = modalProduct
    ? getVariantPrice(modalProduct, modalWeight, modalSecond) * modalQty
    : 0;
  const activePolicy = activePolicyKey ? POLICIES[activePolicyKey] : null;

  return (
    <>
      {/* Strawberry-Pink Frosting Navbar */}
      <header className={`site-header${scrolled ? " scrolled" : ""}`} id="siteHeader">
        <div className="container">
          <div className="nav-shell">
            <a href="#home" className="brand-link" aria-label="Call For Cake Home">
              <div className="brand-logo-wrap">
                <img
                  src={BRAND.logoHeader}
                  alt="Call For Cake Logo"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <span className="brand-name">Call For Cake</span>
                <span className="brand-sub">{BRAND.tagline}</span>
              </div>
            </a>

            <nav className="nav-pill-group" aria-label="Primary navigation">
              <a href="#flavors" className="nav-link active">Flavors</a>
              <a href="#tasting" className="nav-link">Flip Cards</a>
              <a href="#menu" className="nav-link">All 44 Cakes</a>
              <a href="#story" className="nav-link">Story</a>
              <a href="#stores" className="nav-link">6 Stores</a>
            </nav>

            <div className="nav-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setAccountOpen(true)}
                aria-label="My Account"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>
              <button
                type="button"
                className="bag-pill"
                onClick={() => setCartOpen(true)}
                aria-label="Open cake bag"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span className="bag-label">Bag</span>
                <span className="bag-count">{cartCount}</span>
              </button>
              <button
                type="button"
                className="icon-btn mobile-toggle"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle menu"
                aria-expanded={mobileMenuOpen}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              </button>
            </div>
          </div>

          <nav className={`mobile-drawer${mobileMenuOpen ? " open" : ""}`} aria-label="Mobile navigation">
            <a href="#flavors" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Flavor Wheel</a>
            <a href="#tasting" className="nav-link" onClick={() => setMobileMenuOpen(false)}>3D Flip Cards</a>
            <a href="#menu" className="nav-link" onClick={() => setMobileMenuOpen(false)}>All 44 Cakes</a>
            <a href="#story" className="nav-link" onClick={() => setMobileMenuOpen(false)}>Our Story (2012)</a>
            <a href="#stores" className="nav-link" onClick={() => setMobileMenuOpen(false)}>6 Coimbatore Stores</a>
          </nav>
        </div>
      </header>

      <main>
        {/* HERO: Exact Pinned Strawberry-Pink Frosting Drip + Colorful Sprinkles + Original 3D Card Deck */}
        <section className="hero" id="home">
          <div className="pink-drip-wrap" aria-hidden="true">
            <svg
              className="pink-drip-svg"
              viewBox="0 0 1440 250"
              preserveAspectRatio="xMidYMin slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="pinkGlaze" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f9b9cc" />
                  <stop offset="35%" stopColor="#fbc7d6" />
                  <stop offset="78%" stopColor="#f3a1b9" />
                  <stop offset="100%" stopColor="#e882a2" />
                </linearGradient>
                <linearGradient id="pinkGloss" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="60%" stopColor="#fff3f7" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="pearlShine" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft glossy strawberry-pink frosting waves & playful drips */}
              <path
                fill="url(#pinkGlaze)"
                d="M0,0 L1440,0 L1440,56
                   C1414,58 1404,96 1402,138
                   C1400,158 1378,162 1374,140
                   C1369,108 1364,66 1344,58
                   C1322,49 1304,64 1296,86
                   C1286,112 1285,176 1282,202
                   C1278,224 1252,226 1248,200
                   C1243,166 1244,98 1226,74
                   C1208,52 1184,58 1170,76
                   C1158,92 1154,116 1152,130
                   C1149,148 1126,150 1122,130
                   C1118,108 1110,74 1086,62
                   C1056,46 1030,58 1018,84
                   C1008,106 1004,158 998,176
                   C992,196 966,196 962,174
                   C956,144 958,88 942,66
                   C922,38 866,46 822,60
                   C784,72 770,98 764,126
                   C758,150 732,150 726,124
                   C720,98 712,68 684,56
                   C648,40 606,52 586,70
                   C568,86 558,108 544,122
                   C526,140 500,136 496,114
                   C492,90 486,68 468,60
                   C446,50 434,76 430,118
                   C426,162 422,196 416,208
                   C410,224 384,224 380,204
                   C374,174 378,106 364,76
                   C350,48 318,46 298,64
                   C282,78 276,104 272,126
                   C268,144 242,144 238,122
                   C234,98 228,64 202,52
                   C168,36 132,48 118,74
                   C104,98 102,148 96,172
                   C90,192 64,192 60,170
                   C54,142 56,82 40,62
                   C26,44 10,48 0,56 Z"
              />

              {/* Glossy white cream highlights on each drip */}
              <path d="M74,78 C72,114 72,144 75,164" fill="none" stroke="url(#pinkGloss)" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="76" cy="171" rx="3.5" ry="5" fill="#fff" opacity="0.8" />

              <path d="M250,76 C249,96 249,112 252,124" fill="none" stroke="url(#pinkGloss)" strokeWidth="4" strokeLinecap="round" />
              <path d="M394,88 C394,132 394,176 398,198" fill="none" stroke="url(#pinkGloss)" strokeWidth="5.4" strokeLinecap="round" />
              <ellipse cx="399" cy="205" rx="3.6" ry="5.5" fill="#fff" opacity="0.85" />

              <path d="M510,74 C510,92 512,106 516,114" fill="none" stroke="url(#pinkGloss)" strokeWidth="4" strokeLinecap="round" />
              <path d="M740,76 C738,98 738,116 741,128" fill="none" stroke="url(#pinkGloss)" strokeWidth="4.2" strokeLinecap="round" />
              <path d="M976,78 C974,116 974,150 978,168" fill="none" stroke="url(#pinkGloss)" strokeWidth="5" strokeLinecap="round" />
              <ellipse cx="979" cy="175" rx="3.4" ry="5" fill="#fff" opacity="0.82" />

              <path d="M1134,82 C1134,102 1134,118 1137,128" fill="none" stroke="url(#pinkGloss)" strokeWidth="3.8" strokeLinecap="round" />
              <path d="M1260,88 C1260,132 1260,174 1264,196" fill="none" stroke="url(#pinkGloss)" strokeWidth="5.4" strokeLinecap="round" />
              <ellipse cx="1265" cy="203" rx="3.6" ry="5.5" fill="#fff" opacity="0.85" />

              <path d="M1384,78 C1384,102 1384,124 1387,138" fill="none" stroke="url(#pinkGloss)" strokeWidth="4" strokeLinecap="round" />

              {/* Colorful glossy sugar sprinkle beads (exact match to pinned image!) */}
              {SPRINKLES.map(([cx, cy, r, fill], idx) => (
                <g key={idx}>
                  <circle cx={cx} cy={cy + 1.2} r={r} fill="rgba(160, 48, 84, 0.22)" />
                  <circle cx={cx} cy={cy} r={r} fill={fill} />
                  <circle cx={cx - r * 0.28} cy={cy - r * 0.28} r={r * 0.55} fill="url(#pearlShine)" />
                </g>
              ))}
            </svg>
          </div>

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
                    44 handcrafted cakes baked fresh since 2012 — flip, browse, and pick from signature chocolate truffle, holiday plum cake, Rasamalai, and white forest swirls across 6 Coimbatore stores.
                  </p>

                  <div className="hero-actions">
                    <a href="#menu" className="btn btn-berry">
                      Explore 44 Cakes
                    </a>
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
                      <strong>44+</strong>
                      <span>Cake Flavors</span>
                    </div>
                    <div>
                      <strong>6</strong>
                      <span>Coimbatore Stores</span>
                    </div>
                  </div>
                </div>

                {/* ORIGINAL INTERACTION 1: Fanned 3D Interactive Cake Card Deck */}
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
                          <img
                            src={p.image}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            onError={handleImgError}
                          />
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
                      onClick={() =>
                        setDeckIndex((i) => (i - 1 + deckProducts.length) % deckProducts.length)
                      }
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

        {/* ORIGINAL INTERACTION 2: Cake-Plate Flavor Selector + Live Panoramic Card */}
        <section className="section section-white" id="flavors">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Pick A Flavor World</span>
              <h2 className="section-title">
                Spin Through Our <em>Signature Plates</em>
              </h2>
              <p className="section-sub">
                Tap any round cake plate below to preview its story and jump straight into that flavor collection.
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
                    <img
                      src={pl.image}
                      alt={pl.label}
                      referrerPolicy="no-referrer"
                      onError={handleImgError}
                    />
                  </div>
                  <span>{pl.label}</span>
                </button>
              ))}
            </div>

            <div className="flavor-stage-card">
              <div className="fs-media">
                <img
                  src={activePlate.image}
                  alt={activePlate.title}
                  referrerPolicy="no-referrer"
                  onError={handleImgError}
                />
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
                  <button
                    type="button"
                    className="btn btn-berry btn-sm"
                    onClick={() => {
                      if (activePlate.filterKey === "christmas") {
                        setActiveTab("christmas");
                        setActiveFlavor("all");
                      } else {
                        setActiveTab("all");
                        setActiveFlavor(activePlate.filterKey);
                      }
                      setShowAll(true);
                      document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    See All {activePlate.label} Cakes →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ORIGINAL INTERACTION 3: 3D Flip Tasting Cards (Full Price Matrix on Back!) */}
        <section className="section section-blush" id="tasting">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Interactive Flip Cards</span>
              <h2 className="section-title">
                Flip To See <em>Every Price &amp; Option</em>
              </h2>
              <p className="section-sub">
                Hover or tap any bestseller card to flip it in 3D and inspect full 500 gm / 1 kg &amp; Egg / Eggless pricing instantly.
              </p>
            </div>

            <div className="flip-grid">
              {flipFeatured.map((p) => (
                <div
                  key={p.id}
                  className={`flip-card${flippedIds[p.id] ? " flipped" : ""}`}
                  onClick={() => toggleFlip(p.id)}
                >
                  <div className="flip-inner">
                    <div className="flip-face flip-front">
                      <img
                        src={p.image}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        onError={handleImgError}
                      />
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
          </div>
        </section>

        {/* ORIGINAL INTERACTION 4: Multi-View 44-Cake Counter (Bento / Rail / Flip) */}
        <section className="section section-white" id="menu">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">Fresh Cake Counter</span>
              <h2 className="section-title">
                All <em>44 Cakes</em> — View Your Way
              </h2>
              <p className="section-sub">
                Switch between <strong>Bento</strong>, horizontal <strong>Rail</strong>, or 3D <strong>Flip</strong> view right below to browse the entire menu.
              </p>
            </div>

            <div className="menu-toolbar">
              <div className="toolbar-line">
                <div className="pill-group">
                  {[
                    ["all", "All (44)"],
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

                <div className="view-switcher" role="group" aria-label="Card view mode">
                  {[
                    ["bento", "Bento"],
                    ["rail", "Rail"],
                    ["flip", "Flip Cards"],
                  ].map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      className={`view-btn${menuView === v ? " active" : ""}`}
                      onClick={() => setMenuView(v)}
                    >
                      {label}
                    </button>
                  ))}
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

                <div className="search-sort">
                  <div className="search-box">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAll(true);
                      }}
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
            </div>

            <div className="counter-meta">
              <span>
                Showing {visibleProducts.length} of {filteredProducts.length} cakes
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                {menuView === "rail" && (
                  <div className="rail-nav">
                    <button
                      type="button"
                      className="deck-btn"
                      onClick={() => railRef.current?.scrollBy({ left: -600, behavior: "smooth" })}
                      aria-label="Scroll left"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      className="deck-btn"
                      onClick={() => railRef.current?.scrollBy({ left: 600, behavior: "smooth" })}
                      aria-label="Scroll right"
                    >
                      ›
                    </button>
                  </div>
                )}
                {hasFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    style={{ color: "var(--berry)", fontWeight: 700 }}
                  >
                    Reset ×
                  </button>
                )}
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div style={{ textAlign: "center", padding: "3.5rem 1rem", borderRadius: "28px", background: "var(--bg-blush)" }}>
                <h3 style={{ marginBottom: "0.6rem" }}>No cakes matched</h3>
                <button type="button" className="btn btn-berry btn-sm" onClick={resetFilters}>
                  Show All 44 Cakes
                </button>
              </div>
            ) : menuView === "flip" ? (
              <div className="flip-grid">
                {visibleProducts.map((p) => (
                  <div
                    key={p.id}
                    className={`flip-card${flippedIds[p.id] ? " flipped" : ""}`}
                    onClick={() => toggleFlip(p.id)}
                  >
                    <div className="flip-inner">
                      <div className="flip-face flip-front">
                        <img src={p.image} alt={p.name} loading="lazy" referrerPolicy="no-referrer" onError={handleImgError} />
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
            ) : (
              <div
                ref={railRef}
                className={menuView === "rail" ? "cakes-rail" : "cakes-bento"}
              >
                {visibleProducts.map((p, idx) => {
                  const isWide = menuView === "bento" && (idx === 0 || idx === 5);
                  return (
                    <article
                      key={p.id}
                      className={`bento-card${isWide ? " wide" : ""}`}
                      onClick={() => openCustomize(p)}
                    >
                      <div className="bento-media">
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={handleImgError}
                        />
                        <span className="bento-tag">
                          {p.category === "christmas"
                            ? "Holiday"
                            : p.variantType === "eggless-only"
                            ? "Eggless"
                            : p.isBestSeller
                            ? "Best Seller"
                            : "4 Hrs"}
                        </span>
                      </div>
                      <div className="bento-body">
                        <h3>{p.name}</h3>
                        <p>{p.description}</p>
                        <div className="bento-foot">
                          <strong>From {formatINR(p.minPrice)}</strong>
                          <span className="add-chip">Select +</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {menuView !== "rail" && filteredProducts.length > 12 && (
              <div style={{ textAlign: "center", marginTop: "2.4rem" }}>
                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => setShowAll((v) => !v)}
                >
                  {showAll ? "Show Fewer Cakes" : `Show All ${filteredProducts.length} Cakes`}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Story Section */}
        <section className="section section-blush" id="story">
          <div className="container">
            <div className="about-grid">
              <div className="about-photos">
                <div className="ap-card ap-main">
                  <img
                    src={BRAND.aboutImages[0].url}
                    alt={BRAND.aboutImages[0].alt}
                    referrerPolicy="no-referrer"
                    onError={handleImgError}
                  />
                </div>
                <div className="ap-card ap-sub">
                  <img
                    src={BRAND.aboutImages[1].url}
                    alt={BRAND.aboutImages[1].alt}
                    referrerPolicy="no-referrer"
                    onError={handleImgError}
                  />
                </div>
                <div className="ap-badge">
                  <small>Since</small>
                  <strong>2012</strong>
                  <small>CBE</small>
                </div>
              </div>

              <div>
                <span className="eyebrow">Our Story</span>
                <h2 className="section-title">
                  From Passion to <em>Coimbatore’s</em> Favorite Bakery
                </h2>
                <div className="about-copy">
                  {ABOUT_STORY.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive 6-Branch Pill Finder */}
        <section className="section section-white" id="stores">
          <div className="container">
            <div className="section-head">
              <span className="eyebrow">We Are Open</span>
              <h2 className="section-title">
                Visit Any of Our <em>6 Stores</em>
              </h2>
              <p className="section-sub">{BRAND.festiveNotice}</p>
            </div>

            <div className="branch-pills">
              {BRANCHES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`branch-pill${activeBranchId === b.id ? " active" : ""}`}
                  onClick={() => setActiveBranchId(b.id)}
                >
                  {b.name}
                </button>
              ))}
            </div>

            <div className="branch-showcase-card">
              <div>
                <span className="eyebrow" style={{ marginBottom: "0.4rem" }}>
                  {activeBranch.tag} · {activeBranch.pincode}
                </span>
                <h3 style={{ fontSize: "clamp(1.8rem, 3vw, 2.4rem)" }}>
                  {activeBranch.name}
                </h3>
                <p style={{ marginTop: "0.65rem", color: "var(--cocoa-soft)" }}>
                  {activeBranch.address}
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginTop: "1.4rem" }}>
                  <a
                    href={activeBranch.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-berry btn-sm"
                  >
                    Open Google Maps ↗
                  </a>
                  <a href={activeBranch.tel} className="btn btn-soft btn-sm">
                    Call {activeBranch.phone}
                  </a>
                </div>
              </div>

              <div className="bs-side">
                <div>
                  <small style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--cocoa-muted)", fontWeight: 700 }}>
                    Same-Day Delivery
                  </small>
                  <div style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                    Order till 5:00 PM · Delivered till 12:00 AM
                  </div>
                </div>
                <div>
                  <small style={{ fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--cocoa-muted)", fontWeight: 700 }}>
                    Standard Courier
                  </small>
                  <div style={{ fontSize: "0.86rem", fontWeight: 600 }}>
                    9:00 AM – 6:00 PM (No Sundays / Holidays)
                  </div>
                </div>
                <div>
                  <small style={{ display: "block", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--cocoa-muted)", fontWeight: 700 }}>
                    Order Desk
                  </small>
                  <a href={BRAND.phones[0].href} style={{ display: "block", fontSize: "0.9rem", fontWeight: 700, color: "var(--berry)", marginTop: "0.15rem" }}>
                    {BRAND.phones[0].display}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Berry-Plum Footer */}
      <footer className="site-footer" id="contact">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">
                <div className="footer-logo-wrap">
                  <img
                    src={BRAND.logoFooter}
                    alt="Call For Cake Footer Logo"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div>
                  <div style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", fontWeight: 600 }}>
                    Call For Cake
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#ffc2d4" }}>
                    {BRAND.tagline}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: "0.86rem", color: "rgba(255,245,248,0.74)", display: "grid", gap: "0.35rem" }}>
                <a href={`mailto:${BRAND.email}`}>E-mail: {BRAND.email}</a>
                <a href={BRAND.phones[0].href}>Phone: {BRAND.phones[0].display}</a>
                <a href={BRAND.phones[1].href}>Phone: {BRAND.phones[1].display}</a>
              </div>
            </div>

            <div className="footer-col">
              <h4>We Are Open</h4>
              <ul className="footer-links">
                {BRANCHES.map((b) => (
                  <li key={b.id}>
                    <a href={b.mapUrl} target="_blank" rel="noopener noreferrer">
                      {b.name} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Quick Links</h4>
              <ul className="footer-links">
                <li><a href="#home">Home</a></li>
                <li><a href="#flavors">Flavor Plates</a></li>
                <li><a href="#tasting">Flip Cards</a></li>
                <li><a href="#menu">Shop Cakes</a></li>
                <li><a href="#story">About Us</a></li>
                <li><a href="#stores">Contact Us</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <h4>Policies &amp; Social</h4>
              <ul className="footer-links">
                <li><button type="button" onClick={() => setActivePolicyKey("privacy")}>Privacy Policy</button></li>
                <li><button type="button" onClick={() => setActivePolicyKey("terms")}>Terms &amp; Conditions</button></li>
                <li><button type="button" onClick={() => setActivePolicyKey("shipping")}>Shipping Policy</button></li>
                <li><button type="button" onClick={() => setActivePolicyKey("refund")}>Refund &amp; Cancellation</button></li>
                <li style={{ marginTop: "0.4rem" }}><a href={BRAND.social[1].url} target="_blank" rel="noopener noreferrer">Instagram ↗</a></li>
                <li><a href={BRAND.social[0].url} target="_blank" rel="noopener noreferrer">Facebook ↗</a></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>All right reserved by Call For Cake</span>
            <span>{BRAND.governingAddress}</span>
          </div>
        </div>
      </footer>

      {/* Product Customize Modal */}
      <div
        className={`backdrop${modalProduct ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => { if (e.target === e.currentTarget) setModalProduct(null); }}
      >
        {modalProduct && modalOpts && (
          <div className="modal-card">
            <button type="button" className="modal-close" onClick={() => setModalProduct(null)}>×</button>
            <div className="product-modal-grid">
              <div className="pm-media">
                <img src={modalProduct.image} alt={modalProduct.name} referrerPolicy="no-referrer" onError={handleImgError} />
              </div>
              <div className="pm-content">
                <div>
                  <span className="eyebrow" style={{ marginBottom: "0.3rem" }}>{modalProduct.categoryLabel}</span>
                  <h3 style={{ fontSize: "1.95rem" }}>{modalProduct.name}</h3>
                </div>
                <div className="pm-price">{formatINR(modalTotal)}</div>
                <p style={{ fontSize: "0.88rem", color: "var(--cocoa-soft)" }}>{modalProduct.description}</p>
                <div className="option-group">
                  <label>Weight</label>
                  <div className="option-pills">
                    {modalOpts.weights.map((w) => (
                      <button key={w} type="button" className={`opt-pill${modalWeight === w ? " active" : ""}`} onClick={() => setModalWeight(w)}>{w}</button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <label>{modalOpts.secondLabel}</label>
                  <div className="option-pills">
                    {modalOpts.seconds.map((s) => (
                      <button key={s} type="button" className={`opt-pill${modalSecond === s ? " active" : ""}`} onClick={() => setModalSecond(s)}>{s}</button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <label htmlFor="cakeMsg">Message on Cake (Optional)</label>
                  <input id="cakeMsg" className="pm-input" maxLength={40} placeholder="e.g., Happy Birthday!" value={modalMessage} onChange={(e) => setModalMessage(e.target.value)} />
                </div>
                {modalProduct.category === "christmas" && (
                  <div style={{ fontSize: "0.78rem", padding: "0.6rem 0.85rem", borderRadius: "12px", background: "#fff1f5", color: "var(--berry)" }}>
                    Christmas Day (25 Dec 2026): In-store pickup only. No delivery on that date.
                  </div>
                )}
                <div className="pm-actions">
                  <div className="qty-stepper">
                    <button type="button" onClick={() => setModalQty((q) => Math.max(1, q - 1))}>−</button>
                    <span>{modalQty}</span>
                    <button type="button" onClick={() => setModalQty((q) => q + 1)}>+</button>
                  </div>
                  <button type="button" className="btn btn-berry" style={{ flex: 1 }} onClick={addToCart}>
                    Add to Bag · {formatINR(modalTotal)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Policy Modal */}
      <div
        className={`backdrop${activePolicy ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => { if (e.target === e.currentTarget) setActivePolicyKey(null); }}
      >
        {activePolicy && (
          <div className="modal-card narrow">
            <button type="button" className="modal-close" onClick={() => setActivePolicyKey(null)}>×</button>
            <span className="eyebrow">Store Policy</span>
            <h3 style={{ fontSize: "1.9rem", marginBottom: "0.55rem" }}>{activePolicy.title}</h3>
            <p style={{ fontSize: "0.9rem", color: "var(--cocoa-soft)" }}>{activePolicy.summary}</p>
            <ul className="policy-list">
              {activePolicy.points.map((pt, i) => {
                if (pt.includes("https://")) {
                  const [label, rest] = pt.split("https://");
                  const url = "https://" + rest.trim();
                  return (
                    <li key={i}>
                      {label}
                      <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--berry)", fontWeight: 600 }}>
                        {url}
                      </a>
                    </li>
                  );
                }
                return <li key={i}>{pt}</li>;
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Account Modal */}
      <div
        className={`backdrop${accountOpen ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => { if (e.target === e.currentTarget) setAccountOpen(false); }}
      >
        <div className="modal-card narrow">
          <button type="button" className="modal-close" onClick={() => setAccountOpen(false)}>×</button>
          <span className="eyebrow">Member Access</span>
          <h3 style={{ fontSize: "1.9rem", marginBottom: "0.45rem" }}>Call For Cake Account</h3>
          <p style={{ fontSize: "0.88rem", color: "var(--cocoa-soft)", marginBottom: "1.2rem" }}>
            Sign in to view orders, or send an instant cake bag request.
          </p>
          <form style={{ display: "grid", gap: "0.8rem" }} onSubmit={(e) => { e.preventDefault(); setAccountOpen(false); showToast("Use callforcake.com/my-account for live orders."); }}>
            <input type="email" className="pm-input" placeholder="Email address" required />
            <input type="password" className="pm-input" placeholder="Password" required />
            <button type="submit" className="btn btn-berry" style={{ width: "100%" }}>Continue</button>
          </form>
        </div>
      </div>

      {/* Slide-Over Cart Drawer */}
      <div className={`drawer-backdrop${cartOpen ? " open" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`cart-drawer${cartOpen ? " open" : ""}`} aria-label="Cake bag">
        <div className="drawer-head">
          <div>
            <h3 style={{ fontSize: "1.4rem" }}>Your Cake Bag</h3>
            <span style={{ fontSize: "0.76rem", color: "var(--cocoa-muted)" }}>Coimbatore delivery &amp; pickup</span>
          </div>
          <button type="button" className="modal-close" style={{ position: "static" }} onClick={() => setCartOpen(false)}>×</button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--cocoa-soft)" }}>
              <h4 style={{ fontSize: "1.35rem", marginBottom: "0.4rem" }}>Your bag is empty</h4>
              <p style={{ fontSize: "0.85rem", marginBottom: "1.2rem" }}>Explore 44 cakes baked fresh in Coimbatore.</p>
              <button type="button" className="btn btn-berry btn-sm" onClick={() => { setCartOpen(false); document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" }); }}>Browse Cakes</button>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={item.key} className="cart-item">
                <img src={item.image} alt={item.name} referrerPolicy="no-referrer" onError={handleImgError} />
                <div>
                  <h4 style={{ fontSize: "1.02rem" }}>{item.name}</h4>
                  <div className="cart-item-meta">{item.weight} · {item.second}</div>
                  {item.message && <div className="cart-item-note">“{item.message}”</div>}
                  <div className="cart-item-bottom">
                    <div className="mini-qty">
                      <button type="button" onClick={() => setCart((prev) => prev.map((it, i) => i === idx ? { ...it, qty: it.qty - 1 } : it).filter((it) => it.qty > 0))}>−</button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => setCart((prev) => prev.map((it, i) => i === idx ? { ...it, qty: it.qty + 1 } : it))}>+</button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                      <strong>{formatINR(item.price * item.qty)}</strong>
                      <button type="button" className="remove-btn" onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}>Remove</button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer-foot">
            <div>
              <label htmlFor="fulfillmentBranch" style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--cocoa-muted)", marginBottom: "0.3rem" }}>Preferred Branch</label>
              <select id="fulfillmentBranch" className="pm-input" value={fulfillmentBranch} onChange={(e) => setFulfillmentBranch(e.target.value)}>
                {BRANCHES.map((b) => <option key={b.id} value={b.name}>{b.name} ({b.phone})</option>)}
              </select>
            </div>
            <div className="subtotal-row">
              <span>Estimated Subtotal</span>
              <strong>{formatINR(cartSubtotal)}</strong>
            </div>
            <button type="button" className="btn btn-berry" style={{ width: "100%" }} onClick={requestOrder}>Request Order via Email</button>
          </div>
        )}
      </aside>

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">{toast}</div>
    </>
  );
}
