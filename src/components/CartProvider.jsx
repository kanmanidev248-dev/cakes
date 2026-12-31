"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getVariantOptions, getVariantPrice } from "../lib/data";
import { formatINR, getJson } from "../lib/client";
import { useLive } from "../lib/useLive";
import { useTypedEntry } from "../lib/useTypedEntry";
import PasswordInput from "./PasswordInput";

const CartContext = createContext(null);

// The most of one cake per order line; the checkout refuses more (orders.js MAX_QTY)
const MAX_QTY = 20;
const QTY_LIMIT_MSG = `You can order up to ${MAX_QTY} of one cake online. For more, please call us.`;
const safeQty = (q) => Math.min(MAX_QTY, Math.max(1, Math.floor(Number(q)) || 1));

// Cart lines priced from the current menu; cakes or options that no longer
// exist are dropped, so the cart always shows what will be charged.
function priceLines(lines, products) {
  return (Array.isArray(lines) ? lines : []).flatMap((line) => {
    const product = products.find((p) => p.id === line?.id);
    if (!product) return [];
    const opts = getVariantOptions(product);
    if (!opts.weights.includes(line.weight) || !opts.seconds.includes(line.second)) return [];
    return [{ ...line, qty: safeQty(line.qty), name: product.name, image: product.image, price: getVariantPrice(product, line.weight, line.second) }];
  });
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

// Shop pages import formatINR from here; it lives in lib/client.js so the
// admin page can use it without loading the shop's header and cart.
export { formatINR };

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/cakes", label: "Shop Cakes", icon: "cake" },
  { href: "/about", label: "About Us", icon: "info" },
  { href: "/stores", label: "Contact Us", icon: "pin" },
  { href: "/policies", label: "Policies", icon: "doc" },
];

// Small line icons for the tab bar (24x24 grid, stroke = currentColor)
const TAB_ICON_PATHS = {
  home: ["M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"],
  cake: [
    "M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8",
    "M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1",
    "M2 21h20",
    "M7 8v3",
    "M12 8v3",
    "M17 8v3",
    "M7 4h.01",
    "M12 4h.01",
    "M17 4h.01",
  ],
  info: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 16v-4", "M12 8h.01"],
  pin: ["M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z", "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  doc: [
    "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",
    "M14 2v4a2 2 0 0 0 2 2h4",
    "M16 13H8",
    "M16 17H8",
    "M10 9H8",
  ],
};

function TabIcon({ name }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TAB_ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

// site: the live cakes and settings (built-in ones plus admin changes),
// loaded on the server by the root layout.
export default function CartProvider({ children, site: siteFromServer }) {
  // Live updates: newer cakes and settings loaded while the page is open
  // replace the ones the page was drawn with (see the check further down)
  const [liveSite, setLiveSite] = useState(null);
  const site = liveSite || siteFromServer;
  const { products: PRODUCTS, brand: BRAND, branches: BRANCHES } = site;
  const ANNOUNCEMENT = BRAND.announcement;
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [fulfillmentBranch, setFulfillmentBranch] = useState(BRANCHES[0].name);

  const [modalProduct, setModalProduct] = useState(null);
  const [modalWeight, setModalWeight] = useState("500 gm");
  const [modalSecond, setModalSecond] = useState("Egg");
  const [modalQty, setModalQty] = useState(1);
  const [modalMessage, setModalMessage] = useState("");

  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState("");

  // Signed-in customer (null when logged out); cartReady once the saved cart is loaded
  const [user, setUser] = useState(null);
  const [cartReady, setCartReady] = useState(false);
  const [login, setLogin] = useState({ email: "", password: "", remember: true });
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const loginEntry = useTypedEntry(); // the login pop-up starts empty

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("cfc_cart_v1") || "[]");
      setCart(priceLines(saved, PRODUCTS));
    } catch {
      // ignore
    }
    setCartReady(true);
  }, []);

  const refreshUser = async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setUser(data.user || null);
      return data.user || null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    setUser(null);
    showToast("You have been logged out.");
    router.push("/");
  };

  const submitLogin = async (e) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(login),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Could not log in.");
        return;
      }
      setUser(data.user);
      setLogin({ email: "", password: "", remember: true });
      setAccountOpen(false);
      showToast(`Welcome back, ${data.user.name || data.user.email}!`);
    } catch {
      setLoginError("Could not reach the server. Please try again.");
    } finally {
      setLoginBusy(false);
    }
  };

  // Live updates: every 30 seconds (and on coming back to the tab) ask whether
  // the cakes or settings changed in the admin page; if so, load the new ones
  // and show them at once. The cart, open pop-ups and typed text are kept.
  useLive(async () => {
    const { ok, data } = await getJson("/api/site-version");
    if (!ok || !data.version || data.version === site.version) return;
    const fresh = await getJson("/api/site");
    if (fresh.ok && fresh.data.products) setLiveSite(fresh.data);
  }, 30000);

  // When the menu changes while someone is shopping, re-price their cart and
  // tell them, so the total they see is always what they will pay.
  const shownProducts = useRef(PRODUCTS);
  useEffect(() => {
    if (shownProducts.current === PRODUCTS) return;
    shownProducts.current = PRODUCTS;
    if (!cartReady) return;
    setCart((prev) => {
      const fresh = priceLines(prev, PRODUCTS);
      const key = (list) => JSON.stringify(list.map((l) => [l.key, l.price, l.name]));
      if (key(fresh) !== key(prev)) {
        setTimeout(() =>
          showToast(fresh.length < prev.length ? "A cake in your cart is no longer available, so it was removed." : "Prices in your cart were updated.")
        );
      }
      return fresh;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [PRODUCTS, cartReady]);

  // An outlet removed in the admin page: choose the first one instead
  useEffect(() => {
    if (!BRANCHES.some((b) => b.name === fulfillmentBranch)) setFulfillmentBranch(BRANCHES[0].name);
  }, [BRANCHES, fulfillmentBranch]);

  // Save the cart, but only after the saved one has been read back in;
  // otherwise the empty starting cart would overwrite it on page load.
  useEffect(() => {
    if (!cartReady) return;
    try {
      localStorage.setItem("cfc_cart_v1", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, cartReady]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While a pop-up or the cart is open, hold the page behind it still, so a
  // swipe on a phone scrolls the pop-up and not the page underneath.
  const overlayOpen = Boolean(modalProduct) || accountOpen || cartOpen;
  useEffect(() => {
    document.documentElement.classList.toggle("scroll-locked", overlayOpen);
    return () => document.documentElement.classList.remove("scroll-locked");
  }, [overlayOpen]);

  useEffect(() => {
    setSearchOpen(false);
  }, [pathname]);

  // Search panel: focus the field on open, close on a click outside it
  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
    const onDown = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [searchOpen]);

  const searchResults = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return [];
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.flavor.toLowerCase().includes(q)
    );
  }, [searchText, PRODUCTS]);

  const submitSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    setSearchOpen(false);
    router.push(`/cakes?q=${encodeURIComponent(q)}`);
  };

  const anyOverlay = cartOpen || !!modalProduct || accountOpen;
  useEffect(() => {
    document.body.classList.toggle("modal-open", anyOverlay);
    return () => document.body.classList.remove("modal-open");
  }, [anyOverlay]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setModalProduct(null);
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

  const openCustomize = (product) => {
    const opts = getVariantOptions(product);
    setModalProduct(product);
    setModalWeight(opts.weights[0]);
    setModalSecond(opts.seconds[0]);
    setModalQty(1);
    setModalMessage("");
  };

  const addToCart = () => {
    if (!modalProduct) return;
    const price = getVariantPrice(modalProduct, modalWeight, modalSecond);
    const message = modalMessage.trim();
    const key = `${modalProduct.id}|${modalWeight}|${modalSecond}|${message}`;
    const already = cart.find((i) => i.key === key);
    const capped = already && already.qty + modalQty > MAX_QTY;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX_QTY, i.qty + modalQty) } : i));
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

    showToast(capped ? QTY_LIMIT_MSG : `Added ${modalProduct.name} (${modalWeight})`);
    setModalProduct(null);
    setCartOpen(true);
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const modalOpts = modalProduct ? getVariantOptions(modalProduct) : null;
  const modalTotal = modalProduct
    ? getVariantPrice(modalProduct, modalWeight, modalSecond) * modalQty
    : 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        cartSubtotal,
        cartReady,
        clearCart: () => setCart([]),
        fulfillmentBranch,
        setFulfillmentBranch,
        openCustomize,
        openCart: () => setCartOpen(true),
        openLogin: () => setAccountOpen(true),
        showToast,
        user,
        setUser,
        refreshUser,
        logout,
        products: PRODUCTS,
        brand: BRAND,
        branches: BRANCHES,
        deliveryNote: site.deliveryNote,
      }}
    >
      {/* Top Announcement Bar (Notice Left + Social Media Icons Right) */}
      <div className="top-utility-bar">
        <div className="container top-utility-inner">
          <div className="top-marquee" role="marquee" aria-label={ANNOUNCEMENT}>
            <div className="top-marquee-track">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="top-utility-text" aria-hidden={i > 0 ? "true" : undefined}>
                  {ANNOUNCEMENT}
                </span>
              ))}
            </div>
          </div>
          <div className="top-utility-social">
            {BRAND.social[1].url && (
            <a
              href={BRAND.social[1].url}
              target="_blank"
              rel="noopener noreferrer"
              className="top-social-icon"
              aria-label="Call For Cake Instagram"
              title="Instagram"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            )}
            {BRAND.social[0].url && (
            <a
              href={BRAND.social[0].url}
              target="_blank"
              rel="noopener noreferrer"
              className="top-social-icon"
              aria-label="Call For Cake Facebook"
              title="Facebook"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
              </svg>
            </a>
            )}
          </div>
        </div>
      </div>

      {/* Shared Strawberry-Pink Glaze Top Navbar */}
      <header className={`site-header${scrolled ? " scrolled" : ""}`} id="siteHeader">
        <div className="container">
          <div className="nav-shell">
            <Link href="/" className="brand-link" aria-label="Call For Cake Home">
              <div className="brand-logo-wrap">
                <img src={BRAND.logoHeader} alt="Call For Cake Logo" />
              </div>
            </Link>

            {/* Desktop menu (hidden at 920px and below, where the tab bar takes over) */}
            <nav className="nav-pill-group" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-link${isActive ? " active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="nav-actions">
              <button
                type="button"
                className={`icon-btn${searchOpen ? " is-on" : ""}`}
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search cakes"
                aria-expanded={searchOpen}
                aria-controls="siteSearch"
                title="Search"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => (user ? router.push("/my-account") : setAccountOpen(true))}
                aria-label={user ? "My account" : "Log in"}
                title={user ? `My account (${user.name || user.email})` : "Log in"}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>
              <button
                type="button"
                className="icon-btn bag-icon-btn"
                onClick={() => setCartOpen(true)}
                aria-label="Open cart"
                title="Cart"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span className="bag-count-dot">{cartCount}</span>
              </button>
            </div>
          </div>

          {/* Mobile tab bar: fixed to the bottom of the screen at 920px and below */}
          <nav className="nav-tabs" aria-label="Main">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-tab${isActive ? " active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <TabIcon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Search panel, opened from the search icon */}
        {searchOpen && (
          <div className="search-panel" id="siteSearch" ref={searchRef}>
            <div className="container">
              <form className="search-panel-box" role="search" onSubmit={submitSearch}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search cakes..."
                  aria-label="Search cakes"
                  enterKeyHint="search"
                />
                <button type="submit" className="btn btn-berry btn-sm">Search</button>
              </form>
              {searchText.trim() && (
                <div className="search-results">
                  {searchResults.length === 0 ? (
                    <p className="search-empty">No cakes matched “{searchText.trim()}”.</p>
                  ) : (
                    <>
                      <ul>
                        {searchResults.slice(0, 6).map((p) => (
                          <li key={p.id}>
                            <button
                              type="button"
                              className="search-hit"
                              onClick={() => {
                                setSearchOpen(false);
                                openCustomize(p);
                              }}
                            >
                              <img src={p.image} alt="" loading="lazy" decoding="async" />
                              <span className="search-hit-name">{p.name}</span>
                              <span className="search-hit-price">From {formatINR(p.minPrice)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                      <button type="button" className="search-all" onClick={submitSearch}>
                        See all {searchResults.length} result{searchResults.length === 1 ? "" : "s"} →
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main>{children}</main>

      {/* Shared Berry-Plum Footer */}
      <footer className="site-footer" id="contact">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand">
                <div className="footer-logo-wrap">
                  <img src={BRAND.logoFooter} alt="Call For Cake Footer Logo" loading="lazy" decoding="async" />
                </div>
                <p className="footer-tagline">
                  Come, <strong>eat your age!</strong>
                </p>
              </div>
              <div className="footer-contact">
                <a href={`mailto:${BRAND.email}`}>E-mail: {BRAND.email}</a>
                {BRAND.phones.map((ph) => (
                  <a key={ph.href} href={ph.href}>Phone: {ph.display}</a>
                ))}
              </div>
              <div className="footer-social-icons">
                {BRAND.social[1].url && (
                <a
                  href={BRAND.social[1].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon"
                  aria-label="Call For Cake Instagram"
                  title="Instagram"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
                )}
                {BRAND.social[0].url && (
                <a
                  href={BRAND.social[0].url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-icon"
                  aria-label="Call For Cake Facebook"
                  title="Facebook"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
                  </svg>
                </a>
                )}
              </div>
            </div>

            <div className="footer-col">
              <h4>We are open</h4>
              <ul className="footer-links">
                {BRANCHES.map((b) => (
                  <li key={b.id}>
                    {b.mapUrl ? (
                      <a href={b.mapUrl} target="_blank" rel="noopener noreferrer">
                        {b.name} ↗
                      </a>
                    ) : (
                      <span>{b.name}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Quick Links</h4>
              <ul className="footer-links">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Inform Links</h4>
              <ul className="footer-links">
                <li><Link href="/policies#privacy">Privacy Policy</Link></li>
                <li><Link href="/policies#terms">Terms &amp; Conditions</Link></li>
                <li><Link href="/policies#shipping">Shipping Policy</Link></li>
                <li><Link href="/policies#refund">Refund &amp; Cancellation Policy</Link></li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>All right reserved by Call For Cake</span>
            <span>{BRAND.governingAddress}</span>
          </div>
        </div>
      </footer>

      {/* Shared Product Customize Modal */}
      <div
        className={`backdrop${modalProduct ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) setModalProduct(null);
        }}
      >
        {modalProduct && modalOpts && (
          <div className="modal-card">
            <button type="button" className="modal-close" onClick={() => setModalProduct(null)}>×</button>
            <div className="product-modal-grid">
              <div className="pm-media">
                <img src={modalProduct.image} alt={modalProduct.name} />
              </div>
              <div className="pm-content">
                <div>
                  <span className="eyebrow" style={{ marginBottom: "0.3rem" }}>
                    {modalProduct.categoryLabel}
                  </span>
                  <h3 style={{ fontSize: "1.95rem" }}>{modalProduct.name}</h3>
                </div>
                <div className="pm-price">{formatINR(modalTotal)}</div>
                <p style={{ fontSize: "0.88rem", color: "var(--cocoa-soft)" }}>
                  {modalProduct.description}
                </p>
                <div className="option-group">
                  <label>Weight</label>
                  <div className="option-pills">
                    {modalOpts.weights.map((w) => (
                      <button
                        key={w}
                        type="button"
                        className={`opt-pill${modalWeight === w ? " active" : ""}`}
                        onClick={() => setModalWeight(w)}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <label>{modalOpts.secondLabel}</label>
                  <div className="option-pills">
                    {modalOpts.seconds.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`opt-pill${modalSecond === s ? " active" : ""}`}
                        onClick={() => setModalSecond(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <label htmlFor="cakeMsg">Message on Cake (Optional)</label>
                  <input
                    id="cakeMsg"
                    className="pm-input"
                    maxLength={40}
                    placeholder="e.g., Happy Birthday!"
                    value={modalMessage}
                    onChange={(e) => setModalMessage(e.target.value)}
                  />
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
                    <button
                      type="button"
                      disabled={modalQty >= MAX_QTY}
                      title={modalQty >= MAX_QTY ? QTY_LIMIT_MSG : undefined}
                      onClick={() => setModalQty((q) => Math.min(MAX_QTY, q + 1))}
                    >
                      +
                    </button>
                  </div>
                  <button type="button" className="btn btn-berry" style={{ flex: 1 }} onClick={addToCart}>
                    Add to cart · {formatINR(modalTotal)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Shared Account Modal */}
      <div
        className={`backdrop${accountOpen ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) setAccountOpen(false);
        }}
      >
        <div className="modal-card narrow">
          <button type="button" className="modal-close" onClick={() => setAccountOpen(false)}>×</button>
          <span className="eyebrow">Member Access</span>
          <h3 style={{ fontSize: "1.9rem", marginBottom: "0.45rem" }}>Call For Cake Account</h3>
          <p style={{ fontSize: "0.88rem", color: "var(--cocoa-soft)", marginBottom: "1.2rem" }}>
            Log in to view your orders and check out faster.
          </p>
          <form style={{ display: "grid", gap: "0.8rem" }} onSubmit={submitLogin} {...loginEntry.form}>
            <input
              type="email"
              className="pm-input"
              placeholder="Email address"
              autoComplete="username"
              aria-label="Email address"
              readOnly={loginEntry.locked}
              required
              value={login.email}
              onChange={(e) => setLogin((l) => ({ ...l, email: e.target.value }))}
            />
            <PasswordInput
              placeholder="Password"
              autoComplete="current-password"
              aria-label="Password"
              readOnly={loginEntry.locked}
              required
              value={login.password}
              onChange={(e) => setLogin((l) => ({ ...l, password: e.target.value }))}
            />
            <label className="check-row">
              <input
                type="checkbox"
                checked={login.remember}
                onChange={(e) => setLogin((l) => ({ ...l, remember: e.target.checked }))}
              />
              Remember me
            </label>
            {loginError && <p className="form-error" role="alert">{loginError}</p>}
            <button type="submit" className="btn btn-berry" style={{ width: "100%" }} disabled={loginBusy}>
              {loginBusy ? "Logging in…" : "Log in"}
            </button>
          </form>
          <div className="account-links">
            <Link href="/my-account/lost-password" onClick={() => setAccountOpen(false)}>Lost your password?</Link>
            <Link href="/my-account?register=1" onClick={() => setAccountOpen(false)}>Create an account</Link>
          </div>
        </div>
      </div>

      {/* Shared Slide-Over Cart Drawer */}
      <div className={`drawer-backdrop${cartOpen ? " open" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`cart-drawer${cartOpen ? " open" : ""}`} aria-label="Cart">
        <div className="drawer-head">
          <div>
            <h3 style={{ fontSize: "1.4rem" }}>Your Cart</h3>
            <span style={{ fontSize: "0.76rem", color: "var(--cocoa-muted)" }}>
              Coimbatore delivery &amp; pickup
            </span>
          </div>
          <button type="button" className="modal-close" style={{ position: "static" }} aria-label="Close cart" onClick={() => setCartOpen(false)}>×</button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--cocoa-soft)" }}>
              <h4 style={{ fontSize: "1.35rem", marginBottom: "0.4rem" }}>No products in the cart.</h4>
              <p style={{ fontSize: "0.85rem", marginBottom: "1.2rem" }}>Explore freshly baked cakes in Coimbatore.</p>
              <Link href="/cakes" className="btn btn-berry btn-sm" onClick={() => setCartOpen(false)}>
                Shop Cakes
              </Link>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={item.key} className="cart-item">
                <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                <div>
                  <h4 style={{ fontSize: "1.02rem" }}>{item.name}</h4>
                  <div className="cart-item-meta">
                    {item.weight} · {item.second}
                  </div>
                  {item.message && <div className="cart-item-note">“{item.message}”</div>}
                  <div className="cart-item-bottom">
                    <div className="mini-qty">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, qty: it.qty - 1 } : it)).filter((it) => it.qty > 0)
                          )
                        }
                      >
                        −
                      </button>
                      <span>{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={item.qty >= MAX_QTY}
                        title={item.qty >= MAX_QTY ? QTY_LIMIT_MSG : undefined}
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, qty: Math.min(MAX_QTY, it.qty + 1) } : it))
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                      <strong>{formatINR(item.price * item.qty)}</strong>
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        Remove
                      </button>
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
              <label
                htmlFor="fulfillmentBranch"
                style={{
                  display: "block",
                  fontSize: "0.7rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "var(--cocoa-muted)",
                  marginBottom: "0.3rem",
                }}
              >
                Preferred Branch
              </label>
              <select
                id="fulfillmentBranch"
                className="pm-input"
                value={fulfillmentBranch}
                onChange={(e) => setFulfillmentBranch(e.target.value)}
              >
                {BRANCHES.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name} ({b.phone})
                  </option>
                ))}
              </select>
            </div>
            <div className="subtotal-row">
              <span>Estimated Subtotal</span>
              <strong>{formatINR(cartSubtotal)}</strong>
            </div>
            <Link href="/checkout" className="btn btn-berry" style={{ width: "100%" }} onClick={() => setCartOpen(false)}>
              Proceed to checkout
            </Link>
          </div>
        )}
      </aside>

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </CartContext.Provider>
  );
}
