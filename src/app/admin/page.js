"use client";

import { useEffect, useRef, useState } from "react";
import { getJson, postJson } from "../../lib/client";
import { useLive } from "../../lib/useLive";
import CakesTab from "./_tabs/Cakes";
import CouponsTab from "./_tabs/Coupons";
import CustomersTab from "./_tabs/Customers";
import DashboardTab from "./_tabs/Dashboard";
import OrdersTab from "./_tabs/Orders";
import SettingsTab from "./_tabs/Settings";

const TABS = [
  ["dashboard", "Dashboard"],
  ["orders", "Orders"],
  ["cakes", "Cakes"],
  ["coupons", "Coupons"],
  ["customers", "Customers"],
  ["settings", "Site settings"],
];

// Outline icons for the side menu (24×24, drawn with the text colour)
const ICONS = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  orders: <><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></>,
  cakes: <><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" /><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" /><path d="M2 21h20" /><path d="M7 8v3M12 8v3M17 8v3" /><path d="M7 4h.01M12 4h.01M17 4h.01" /></>,
  coupons: <><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" /><path d="M13 5v2M13 17v2M13 11v2" /></>,
  customers: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
  settings: <><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z" /><circle cx="12" cy="12" r="3" /></>,
  shop: <><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
};
const Icon = ({ name }) => (
  <svg className="admin-nav-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
);

// Below this width the side menu is a drawer that is closed until opened
const NARROW = "(max-width: 920px)";

export default function AdminPage() {
  const [state, setState] = useState("loading"); // loading | login | ready
  const [tab, setTab] = useState("dashboard");
  const [ordersSearch, setOrdersSearch] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // On the admin subdomain (admin.callforcake.com), "View shop" opens the main site
  const [shopUrl, setShopUrl] = useState("/");
  // Side menu: on a computer it is shown unless hidden (remembered); on a
  // phone it slides in over the page when opened
  const [navHidden, setNavHidden] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const menuBtn = useRef(null);
  const sideRef = useRef(null);

  const check = async () => {
    const { ok, status, data } = await getJson("/api/admin/settings");
    if (ok) {
      setState("ready");
      setError("");
    } else {
      setState("login");
      if (status !== 401) setError(data.error || "");
    }
  };

  useEffect(() => {
    const fromUrl = window.location.hash.slice(1);
    if (TABS.some(([id]) => id === fromUrl)) setTab(fromUrl);
    const { protocol, host } = window.location;
    if (host.startsWith("admin.")) setShopUrl(`${protocol}//${host.slice(6)}/`);
    try { setNavHidden(localStorage.getItem("cfc_admin_nav") === "hidden"); } catch {}
    const mq = window.matchMedia(NARROW);
    const onChange = () => { setNarrow(mq.matches); setDrawerOpen(false); };
    setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    check();
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Phone drawer: Escape closes it, and focus moves into it while it is open
  useEffect(() => {
    if (!drawerOpen) return;
    sideRef.current?.querySelector(".admin-nav-item")?.focus();
    const onKey = (e) => { if (e.key === "Escape") closeDrawer(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const menuOpen = narrow ? drawerOpen : !navHidden;
  const toggleMenu = () => {
    if (narrow) return setDrawerOpen((o) => !o);
    setNavHidden((h) => {
      try { localStorage.setItem("cfc_admin_nav", h ? "shown" : "hidden"); } catch {}
      return !h;
    });
  };
  function closeDrawer() {
    setDrawerOpen(false);
    menuBtn.current?.focus();
  }

  const go = (id) => {
    setTab(id);
    setDrawerOpen(false);
    window.history.replaceState(null, "", `#${id}`);
    window.scrollTo(0, 0);
  };
  const openOrders = (search) => {
    setOrdersSearch(search);
    go("orders");
  };
  const authLost = () => setState("login");

  const login = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/admin/login", { username, password });
    setBusy(false);
    if (!ok) return setError(data.error || "Could not log in. Please try again.");
    setPassword("");
    setShowPw(false);
    check();
  };
  // Warn when Caps Lock is on while typing the password
  const watchCaps = (e) => setCapsOn(Boolean(e.getModifierState?.("CapsLock")));

  const logout = async () => {
    await postJson("/api/admin/logout");
    setError("");
    setState("login");
  };

  // The number beside "Orders": orders to prepare, wherever you are in the admin
  const [toPrepare, setToPrepare] = useState(0);
  const pulse = async () => {
    const { ok, status, data } = await getJson("/api/admin/pulse");
    if (status === 401) return authLost();
    if (ok) setToPrepare(data.byStatus?.processing || 0);
  };
  useEffect(() => {
    if (state === "ready") pulse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, tab]);
  useLive(pulse, 20000, state === "ready");

  const title = TABS.find(([id]) => id === tab)?.[1] || "Admin";
  const props = { onAuthLost: authLost, openOrders };

  if (state !== "ready") {
    return (
      <section className="admin-login">
        <div className="admin-login-card">
          <div className="admin-login-head">
            <img src="/images/logo.png" alt="Call For Cake" className="admin-login-logo" width="88" height="88" />
            <span className="eyebrow">Admin</span>
            <h1 className="section-title admin-title">Log in</h1>
            <p className="muted">Sign in to manage orders, cakes and the shop.</p>
          </div>

          {state === "loading" && <p className="muted admin-login-loading">Loading…</p>}

          {state === "login" && (
            <form className="admin-login-form" onSubmit={login}>
              <div className="field">
                <label htmlFor="admin-user">Username</label>
                <input
                  id="admin-user"
                  className="pm-input"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="admin-pw">Password</label>
                <div className="pw-wrap">
                  <input
                    id="admin-pw"
                    type={showPw ? "text" : "password"}
                    className="pm-input"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={watchCaps}
                    onKeyUp={watchCaps}
                    onBlur={() => setCapsOn(false)}
                    aria-describedby={capsOn ? "admin-caps" : undefined}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    aria-pressed={showPw}
                    title={showPw ? "Hide password" : "Show password"}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      {showPw ? (
                        <><path d="M10.7 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-2.2 3.3" /><path d="M6.6 6.6A13 13 0 0 0 2 12c1 2.5 5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /><path d="m2 2 20 20" /></>
                      ) : (
                        <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>
                      )}
                    </svg>
                  </button>
                </div>
                {capsOn && <p id="admin-caps" className="caps-note">Caps Lock is on</p>}
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="btn btn-berry admin-login-btn" disabled={busy}>
                {busy ? "Logging in…" : "Log in"}
              </button>
            </form>
          )}
        </div>
        <a href={shopUrl} className="admin-login-back">← Back to shop</a>
      </section>
    );
  }

  return (
    <div className={`admin-app${navHidden ? " nav-hidden" : ""}${drawerOpen ? " drawer-open" : ""}`}>
      <aside id="admin-sidebar" className="admin-sidebar" ref={sideRef} aria-label="Admin menu">
        <div className="admin-side-brand">
          <img src="/images/logo.png" alt="Call For Cake" width="52" height="52" />
          <span className="eyebrow">Admin</span>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`admin-nav-item${tab === id ? " active" : ""}`}
              aria-current={tab === id ? "page" : undefined}
              onClick={() => (id === "orders" ? openOrders("") : go(id))}
            >
              <Icon name={id} />
              <span>{label}</span>
              {id === "orders" && toPrepare > 0 && (
                <span className="admin-nav-count" aria-label={`${toPrepare} to prepare`}>{toPrepare}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="admin-side-foot">
          <a href={shopUrl} className="admin-nav-item" target="_blank" rel="noopener">
            <Icon name="shop" />
            <span>View shop</span>
          </a>
          <button type="button" className="admin-nav-item" onClick={logout}>
            <Icon name="logout" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      <div className="admin-backdrop" onClick={closeDrawer} aria-hidden="true" />

      <section className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            ref={menuBtn}
            className="admin-menu-btn"
            aria-controls="admin-sidebar"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Hide menu" : "Show menu"}
            title={menuOpen ? "Hide menu" : "Show menu"}
            onClick={toggleMenu}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen && !narrow
                ? <><rect x="3" y="3" width="18" height="18" rx="2.5" /><path d="M9 3v18" /><path d="m16 15-3-3 3-3" /></>
                : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
          <div className="admin-topbar-title">
            <span className="eyebrow">Admin</span>
            <h1 className="section-title admin-title">{title}</h1>
          </div>
        </header>

        <div className="admin-content">
          {tab === "dashboard" && <DashboardTab {...props} />}
          {tab === "orders" && <OrdersTab initialSearch={ordersSearch} onAuthLost={authLost} />}
          {tab === "cakes" && <CakesTab onAuthLost={authLost} />}
          {tab === "coupons" && <CouponsTab onAuthLost={authLost} />}
          {tab === "customers" && <CustomersTab {...props} />}
          {tab === "settings" && <SettingsTab onAuthLost={authLost} />}
        </div>
      </section>
    </div>
  );
}
