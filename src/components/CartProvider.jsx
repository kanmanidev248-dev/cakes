"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BRAND,
  BRANCHES,
  getVariantOptions,
  getVariantPrice,
} from "../lib/data";

const CartContext = createContext(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

export const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/cakes", label: "Cake Gallery" },
  { href: "/about", label: "Our Story" },
  { href: "/stores", label: "Visit Us" },
  { href: "/policies", label: "Policies" },
];

export default function CartProvider({ children }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const anyOverlay = cartOpen || !!modalProduct || accountOpen;
  useEffect(() => {
    document.body.classList.toggle("modal-open", anyOverlay);
    return () => document.body.classList.remove("modal-open");
  }, [anyOverlay]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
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

  const modalOpts = modalProduct ? getVariantOptions(modalProduct) : null;
  const modalTotal = modalProduct
    ? getVariantPrice(modalProduct, modalWeight, modalSecond) * modalQty
    : 0;

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        openCustomize,
        openCart: () => setCartOpen(true),
        showToast,
      }}
    >
      {/* Top Announcement Bar (Notice Left + Social Media Icons Right) */}
      <div className="top-utility-bar">
        <div className="container top-utility-inner">
          <p className="top-utility-text">
            Welcome to CallforCake. Kindly note, currently we only delivery to Coimbatore location!. Thank you for your love and support.
          </p>
          <div className="top-utility-social">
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
              <div>
                <span className="brand-name">Call For Cake</span>
              </div>
            </Link>

            <nav className="nav-pill-group" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-link${isActive ? " active" : ""}`}
                  >
                    {item.label}
                  </Link>
                );
              })}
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
                className="icon-btn bag-icon-btn"
                onClick={() => setCartOpen(true)}
                aria-label="Open cake bag"
                title="Cake Bag"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span className="bag-count-dot">{cartCount}</span>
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

          <nav
            className={`mobile-drawer${mobileMenuOpen ? " open" : ""}`}
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className="nav-link">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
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
              <div className="footer-social-icons">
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
              <h4>Pages</h4>
              <ul className="footer-links">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="footer-col">
              <h4>Policies</h4>
              <ul className="footer-links">
                <li><Link href="/policies#privacy">Privacy Policy</Link></li>
                <li><Link href="/policies#terms">Terms &amp; Conditions</Link></li>
                <li><Link href="/policies#shipping">Shipping Policy</Link></li>
                <li><Link href="/policies#refund">Refund &amp; Cancellation</Link></li>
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
            Sign in to view past orders, or send an instant cake bag request.
          </p>
          <form
            style={{ display: "grid", gap: "0.8rem" }}
            onSubmit={(e) => {
              e.preventDefault();
              setAccountOpen(false);
              showToast("Use callforcake.com/my-account for live orders.");
            }}
          >
            <input type="email" className="pm-input" placeholder="Email address" required />
            <input type="password" className="pm-input" placeholder="Password" required />
            <button type="submit" className="btn btn-berry" style={{ width: "100%" }}>Continue</button>
          </form>
        </div>
      </div>

      {/* Shared Slide-Over Cart Drawer */}
      <div className={`drawer-backdrop${cartOpen ? " open" : ""}`} onClick={() => setCartOpen(false)} />
      <aside className={`cart-drawer${cartOpen ? " open" : ""}`} aria-label="Cake bag">
        <div className="drawer-head">
          <div>
            <h3 style={{ fontSize: "1.4rem" }}>Your Cake Bag</h3>
            <span style={{ fontSize: "0.76rem", color: "var(--cocoa-muted)" }}>
              Coimbatore delivery &amp; pickup
            </span>
          </div>
          <button type="button" className="modal-close" style={{ position: "static" }} onClick={() => setCartOpen(false)}>×</button>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3.5rem 1rem", color: "var(--cocoa-soft)" }}>
              <h4 style={{ fontSize: "1.35rem", marginBottom: "0.4rem" }}>Your bag is empty</h4>
              <p style={{ fontSize: "0.85rem", marginBottom: "1.2rem" }}>Explore freshly baked cakes in Coimbatore.</p>
              <Link href="/cakes" className="btn btn-berry btn-sm" onClick={() => setCartOpen(false)}>
                Browse All Cakes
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
                        onClick={() =>
                          setCart((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, qty: it.qty + 1 } : it))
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
            <button type="button" className="btn btn-berry" style={{ width: "100%" }} onClick={requestOrder}>
              Request Order via Email
            </button>
          </div>
        )}
      </aside>

      <div className={`toast${toast ? " show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </CartContext.Provider>
  );
}
