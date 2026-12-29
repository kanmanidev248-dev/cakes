"use client";

import { useEffect, useState } from "react";
import { getJson, postJson } from "../../lib/client";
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

export default function AdminPage() {
  const [state, setState] = useState("loading"); // loading | login | ready
  const [tab, setTab] = useState("dashboard");
  const [ordersSearch, setOrdersSearch] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  // On the admin subdomain (admin.callforcake.com), "View shop" opens the main site
  const [shopUrl, setShopUrl] = useState("/");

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
    check();
  }, []);

  const go = (id) => {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  };
  const openOrders = (search) => {
    setOrdersSearch(search);
    go("orders");
  };
  const authLost = () => setState("login");

  const login = async (e) => {
    e.preventDefault();
    const { ok, data } = await postJson("/api/admin/login", { password });
    if (!ok) return setError(data.error);
    setPassword("");
    check();
  };

  const logout = async () => {
    await postJson("/api/admin/logout");
    setState("login");
  };

  const title = TABS.find(([id]) => id === tab)?.[1] || "Admin";
  const props = { onAuthLost: authLost, openOrders };

  return (
    <section className="admin-section">
      <div className="container">
        <div className="admin-head">
          <div className="admin-brand">
            <img src="/images/logo.png" alt="Call For Cake" className="admin-logo" width="64" height="64" />
            <div>
            <span className="eyebrow">Admin</span>
            <h1 className="section-title" style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.6rem)" }}>
              {state === "ready" ? title : "Admin login"}
            </h1>
            </div>
          </div>
          {state === "ready" && (
            <div className="admin-tools">
              <a href={shopUrl} className="btn btn-soft btn-sm" target="_blank" rel="noopener">View shop ↗</a>
              <button type="button" className="btn btn-soft btn-sm" onClick={logout}>Log out</button>
            </div>
          )}
        </div>

        {state === "loading" && <p className="muted">Loading…</p>}

        {state === "login" && (
          <form className="bento-card checkout-card account-form" style={{ maxWidth: "440px" }} onSubmit={login}>
            <div className="field">
              <label htmlFor="admin-pw">Admin password</label>
              <input id="admin-pw" type="password" className="pm-input" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-berry">Log in</button>
          </form>
        )}

        {state === "ready" && (
          <>
            <nav className="account-nav admin-tabs" aria-label="Admin sections">
              {TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`account-nav-item${tab === id ? " active" : ""}`}
                  aria-current={tab === id ? "page" : undefined}
                  onClick={() => (id === "orders" ? openOrders("") : go(id))}
                >
                  {label}
                </button>
              ))}
            </nav>

            {tab === "dashboard" && <DashboardTab {...props} />}
            {tab === "orders" && <OrdersTab initialSearch={ordersSearch} onAuthLost={authLost} />}
            {tab === "cakes" && <CakesTab onAuthLost={authLost} />}
            {tab === "coupons" && <CouponsTab />}
            {tab === "customers" && <CustomersTab {...props} />}
            {tab === "settings" && <SettingsTab onAuthLost={authLost} />}
          </>
        )}
      </div>
    </section>
  );
}
