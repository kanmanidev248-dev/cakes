// Data storage for customers, orders, coupons, cakes, settings and photos.
//
// Production: PostgreSQL, from the DATABASE_URL environment variable
// (works with Neon / Vercel Postgres, Supabase or any Postgres server).
// The tables are created automatically the first time they are needed.
//
// Development (no DATABASE_URL): a JSON file in .data/store.json, so the
// shop can be tried locally without a database. It is refused in production
// unless CFC_FILE_STORE=1 is set, because serverless hosts such as Vercel do
// not keep files between requests.

import { promises as fs } from "node:fs";
import path from "node:path";

export class StoreUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = "StoreUnavailableError";
  }
}

const ORDER_NUMBER_OFFSET = 10000; // order #10001, #10002, ...

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cfc_users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  session_version INT NOT NULL DEFAULT 1,
  reset_hash TEXT,
  reset_expires TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cfc_orders (
  id SERIAL PRIMARY KEY,
  order_key TEXT NOT NULL,
  user_id INT REFERENCES cfc_users(id) ON DELETE SET NULL,
  status TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  customer JSONB NOT NULL,
  items JSONB NOT NULL,
  subtotal INT NOT NULL,
  total INT NOT NULL,
  branch TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE cfc_orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE cfc_orders ADD COLUMN IF NOT EXISTS discount INT NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS cfc_orders_user_idx ON cfc_orders (user_id);
CREATE TABLE IF NOT EXISTS cfc_coupons (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  type TEXT NOT NULL,
  amount INT NOT NULL,
  min_spend INT,
  usage_limit INT,
  used_count INT NOT NULL DEFAULT 0,
  expires_on TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS cfc_orders_rzp_idx ON cfc_orders (razorpay_order_id)
  WHERE razorpay_order_id IS NOT NULL;
-- Cakes edited or added in the admin page (the built-in menu is in src/lib/data.js)
CREATE TABLE IF NOT EXISTS cfc_products (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cfc_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cfc_images (
  id SERIAL PRIMARY KEY,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

// Column names allowed in updates (camelCase key -> SQL column)
const USER_COLUMNS = {
  name: "name",
  phone: "phone",
  passwordHash: "password_hash",
  sessionVersion: "session_version",
  resetHash: "reset_hash",
  resetExpires: "reset_expires",
};
const ORDER_COLUMNS = {
  status: "status",
  paymentStatus: "payment_status",
  razorpayOrderId: "razorpay_order_id",
  razorpayPaymentId: "razorpay_payment_id",
};

function usingPostgres() {
  return Boolean(process.env.DATABASE_URL);
}

function assertStoreAvailable() {
  if (usingPostgres()) return;
  if (process.env.NODE_ENV === "production" && process.env.CFC_FILE_STORE !== "1") {
    throw new StoreUnavailableError(
      "Online ordering is not set up yet: the DATABASE_URL environment variable is missing."
    );
  }
}

/* ----------------------------- PostgreSQL ----------------------------- */

let poolPromise = null;

function sslOption() {
  const mode = (process.env.DATABASE_SSL || "").toLowerCase();
  if (mode === "false" || mode === "disable") return false;
  if (mode === "no-verify") return { rejectUnauthorized: false };
  return { rejectUnauthorized: true };
}

async function getPool() {
  if (!poolPromise) {
    poolPromise = (async () => {
      const { Pool } = await import("pg");
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: sslOption(),
        max: 3,
      });
      await pool.query(SCHEMA);
      return pool;
    })().catch((err) => {
      poolPromise = null; // try again on the next request
      throw err;
    });
  }
  return poolPromise;
}

async function q(text, params = []) {
  const pool = await getPool();
  return pool.query(text, params);
}

function userFromRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    phone: r.phone,
    passwordHash: r.password_hash,
    sessionVersion: r.session_version,
    resetHash: r.reset_hash,
    resetExpires: r.reset_expires ? new Date(r.reset_expires).toISOString() : null,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function orderFromRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    number: ORDER_NUMBER_OFFSET + r.id,
    key: r.order_key,
    userId: r.user_id,
    status: r.status,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    razorpayOrderId: r.razorpay_order_id,
    razorpayPaymentId: r.razorpay_payment_id,
    customer: r.customer,
    items: r.items,
    subtotal: r.subtotal,
    couponCode: r.coupon_code,
    discount: r.discount,
    total: r.total,
    branch: r.branch,
    notes: r.notes,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

function couponFromRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    code: r.code,
    type: r.type,
    amount: r.amount,
    minSpend: r.min_spend,
    usageLimit: r.usage_limit,
    usedCount: r.used_count,
    expiresOn: r.expires_on,
    active: r.active,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

function buildSet(patch, columns, startIndex) {
  const sets = [];
  const values = [];
  for (const [k, v] of Object.entries(patch)) {
    const col = columns[k];
    if (!col) throw new Error(`Unknown field: ${k}`);
    values.push(v);
    sets.push(`${col} = $${startIndex + values.length - 1}`);
  }
  return { sets, values };
}

const pg = {
  async findUserByEmail(email) {
    const { rows } = await q("SELECT * FROM cfc_users WHERE email = $1", [email]);
    return userFromRow(rows[0]);
  },
  async findUserById(id) {
    const { rows } = await q("SELECT * FROM cfc_users WHERE id = $1", [id]);
    return userFromRow(rows[0]);
  },
  async createUser({ email, name, phone, passwordHash }) {
    const { rows } = await q(
      "INSERT INTO cfc_users (email, name, phone, password_hash) VALUES ($1, $2, $3, $4) RETURNING *",
      [email, name, phone, passwordHash]
    );
    return userFromRow(rows[0]);
  },
  async updateUser(id, patch) {
    const { sets, values } = buildSet(patch, USER_COLUMNS, 2);
    if (!sets.length) return this.findUserById(id);
    const { rows } = await q(`UPDATE cfc_users SET ${sets.join(", ")} WHERE id = $1 RETURNING *`, [id, ...values]);
    return userFromRow(rows[0]);
  },
  async createOrder(o) {
    const { rows } = await q(
      `INSERT INTO cfc_orders
        (order_key, user_id, status, payment_method, payment_status, customer, items, subtotal, total, branch, notes, coupon_code, discount)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
      [
        o.key,
        o.userId ?? null,
        o.status,
        o.paymentMethod,
        o.paymentStatus,
        JSON.stringify(o.customer),
        JSON.stringify(o.items),
        o.subtotal,
        o.total,
        o.branch ?? null,
        o.notes ?? null,
        o.couponCode ?? null,
        o.discount ?? 0,
      ]
    );
    return orderFromRow(rows[0]);
  },
  async getOrder(id) {
    const { rows } = await q("SELECT * FROM cfc_orders WHERE id = $1", [id]);
    return orderFromRow(rows[0]);
  },
  async findOrderByRazorpayId(razorpayOrderId) {
    const { rows } = await q("SELECT * FROM cfc_orders WHERE razorpay_order_id = $1", [razorpayOrderId]);
    return orderFromRow(rows[0]);
  },
  async updateOrder(id, patch) {
    const { sets, values } = buildSet(patch, ORDER_COLUMNS, 2);
    const { rows } = await q(
      `UPDATE cfc_orders SET ${[...sets, "updated_at = now()"].join(", ")} WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    return orderFromRow(rows[0]);
  },
  // Atomic "only if the payment is still pending" update, so the browser
  // callback and the Razorpay webhook cannot both mark one order paid.
  async markOrderPaid(id, razorpayPaymentId) {
    const { rows } = await q(
      `UPDATE cfc_orders SET status = 'processing', payment_status = 'paid', razorpay_payment_id = $2, updated_at = now()
       WHERE id = $1 AND payment_status <> 'paid' RETURNING *`,
      [id, razorpayPaymentId]
    );
    return orderFromRow(rows[0]); // null when it was already paid
  },
  async listOrdersByUser(userId) {
    const { rows } = await q("SELECT * FROM cfc_orders WHERE user_id = $1 ORDER BY id DESC LIMIT 100", [userId]);
    return rows.map(orderFromRow);
  },
  async listCoupons() {
    const { rows } = await q("SELECT * FROM cfc_coupons ORDER BY id DESC");
    return rows.map(couponFromRow);
  },
  async findCouponByCode(code) {
    const { rows } = await q("SELECT * FROM cfc_coupons WHERE code = $1", [code]);
    return couponFromRow(rows[0]);
  },
  async createCoupon(c) {
    const { rows } = await q(
      `INSERT INTO cfc_coupons (code, type, amount, min_spend, usage_limit, expires_on)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [c.code, c.type, c.amount, c.minSpend ?? null, c.usageLimit ?? null, c.expiresOn ?? null]
    );
    return couponFromRow(rows[0]);
  },
  async setCouponActive(id, active) {
    const { rows } = await q("UPDATE cfc_coupons SET active = $2 WHERE id = $1 RETURNING *", [id, active]);
    return couponFromRow(rows[0]);
  },
  async deleteCoupon(id) {
    await q("DELETE FROM cfc_coupons WHERE id = $1", [id]);
  },
  // Count one use, only while the coupon is active and under its usage
  // limit. Done in one statement so two orders cannot take the last use.
  async claimCoupon(code, { ignoreLimit = false } = {}) {
    const { rows } = await q(
      `UPDATE cfc_coupons SET used_count = used_count + 1
       WHERE code = $1 AND (active OR $2) AND ($2 OR usage_limit IS NULL OR used_count < usage_limit) RETURNING *`,
      [code, ignoreLimit]
    );
    return couponFromRow(rows[0]);
  },
  async releaseCoupon(code) {
    await q("UPDATE cfc_coupons SET used_count = GREATEST(used_count - 1, 0) WHERE code = $1", [code]);
  },
  async listOrders({ limit = 100, status, since } = {}) {
    const { rows } = await q(
      `SELECT * FROM cfc_orders WHERE ($1::text IS NULL OR status = $1) AND ($2::timestamptz IS NULL OR created_at >= $2)
       ORDER BY id DESC LIMIT $3`,
      [status || null, since || null, limit]
    );
    return rows.map(orderFromRow);
  },
  async countOrdersByStatus() {
    const { rows } = await q("SELECT status, count(*)::int AS n FROM cfc_orders GROUP BY status");
    return Object.fromEntries(rows.map((r) => [r.status, r.n]));
  },
  async listUsers() {
    const { rows } = await q("SELECT id, email, name, phone, created_at FROM cfc_users ORDER BY id DESC LIMIT 5000");
    return rows.map((r) => ({ id: r.id, email: r.email, name: r.name, phone: r.phone, createdAt: new Date(r.created_at).toISOString() }));
  },
  // Per customer email: orders placed (not cancelled), money spent on
  // confirmed orders, last order date and the details from the latest order.
  async customerOrderStats() {
    const { rows } = await q(
      `SELECT lower(customer->>'email') AS email,
              count(*) FILTER (WHERE status <> 'cancelled')::int AS orders,
              coalesce(sum(total) FILTER (WHERE status IN ('processing', 'out-for-delivery', 'completed')), 0)::int AS spent,
              max(created_at) AS last_order,
              (array_agg(customer ORDER BY id DESC))[1] AS latest
       FROM cfc_orders GROUP BY 1`
    );
    return rows.map((r) => ({ email: r.email, orders: r.orders, spent: r.spent, lastOrderAt: new Date(r.last_order).toISOString(), latest: r.latest }));
  },
  async listProductRows() {
    const { rows } = await q("SELECT id, data, updated_at FROM cfc_products");
    return rows.map((r) => ({ id: r.id, data: r.data, updatedAt: new Date(r.updated_at).toISOString() }));
  },
  async saveProductRow(id, data) {
    await q(
      `INSERT INTO cfc_products (id, data) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [id, JSON.stringify(data)]
    );
  },
  async deleteProductRow(id) {
    await q("DELETE FROM cfc_products WHERE id = $1", [id]);
  },
  async getSetting(key) {
    const { rows } = await q("SELECT value FROM cfc_settings WHERE key = $1", [key]);
    return rows[0] ? rows[0].value : null;
  },
  async saveSetting(key, value) {
    await q(
      `INSERT INTO cfc_settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [key, JSON.stringify(value)]
    );
  },
  async saveImage({ mime, data }) {
    const { rows } = await q("INSERT INTO cfc_images (mime, data) VALUES ($1, $2) RETURNING id", [mime, data]);
    return rows[0].id;
  },
  async getImage(id) {
    const { rows } = await q("SELECT mime, data FROM cfc_images WHERE id = $1", [id]);
    return rows[0] ? { mime: rows[0].mime, data: rows[0].data } : null;
  },
};

/* ---------------------- JSON file (development) ---------------------- */

const FILE = path.join(process.cwd(), ".data", "store.json");
let fileQueue = Promise.resolve();

async function readFileStore() {
  try {
    const d = JSON.parse(await fs.readFile(FILE, "utf8"));
    d.coupons ||= [];
    d.nextCouponId ||= 1;
    d.products ||= {};
    d.settings ||= {};
    d.images ||= [];
    d.nextImageId ||= 1;
    return d;
  } catch (err) {
    if (err.code === "ENOENT") {
      return { users: [], orders: [], coupons: [], products: {}, settings: {}, images: [], nextUserId: 1, nextOrderId: 1, nextCouponId: 1, nextImageId: 1 };
    }
    throw err;
  }
}

// Every change runs one after another, so two requests cannot overwrite each other.
function withFile(fn) {
  const run = fileQueue.then(async () => {
    const data = await readFileStore();
    const result = await fn(data);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(data, null, 2));
    return result;
  });
  fileQueue = run.catch(() => {});
  return run;
}

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
const withNumber = (o) => (o ? { ...clone(o), number: ORDER_NUMBER_OFFSET + o.id } : null);

const file = {
  async findUserByEmail(email) {
    const d = await readFileStore();
    return clone(d.users.find((u) => u.email === email) || null);
  },
  async findUserById(id) {
    const d = await readFileStore();
    return clone(d.users.find((u) => u.id === id) || null);
  },
  async createUser({ email, name, phone, passwordHash }) {
    return withFile((d) => {
      if (d.users.some((u) => u.email === email)) {
        const err = new Error("duplicate email");
        err.code = "23505";
        throw err;
      }
      const u = {
        id: d.nextUserId++,
        email,
        name,
        phone,
        passwordHash,
        sessionVersion: 1,
        resetHash: null,
        resetExpires: null,
        createdAt: new Date().toISOString(),
      };
      d.users.push(u);
      return clone(u);
    });
  },
  async updateUser(id, patch) {
    return withFile((d) => {
      const u = d.users.find((x) => x.id === id);
      if (!u) return null;
      for (const k of Object.keys(patch)) if (!USER_COLUMNS[k]) throw new Error(`Unknown field: ${k}`);
      Object.assign(u, patch);
      return clone(u);
    });
  },
  async createOrder(o) {
    return withFile((d) => {
      const now = new Date().toISOString();
      const order = {
        id: d.nextOrderId++,
        key: o.key,
        userId: o.userId ?? null,
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        razorpayOrderId: null,
        razorpayPaymentId: null,
        customer: o.customer,
        items: o.items,
        subtotal: o.subtotal,
        couponCode: o.couponCode ?? null,
        discount: o.discount ?? 0,
        total: o.total,
        branch: o.branch ?? null,
        notes: o.notes ?? null,
        createdAt: now,
        updatedAt: now,
      };
      d.orders.push(order);
      return withNumber(order);
    });
  },
  async getOrder(id) {
    const d = await readFileStore();
    return withNumber(d.orders.find((o) => o.id === id));
  },
  async findOrderByRazorpayId(razorpayOrderId) {
    const d = await readFileStore();
    return withNumber(d.orders.find((o) => o.razorpayOrderId === razorpayOrderId));
  },
  async updateOrder(id, patch) {
    return withFile((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (!o) return null;
      for (const k of Object.keys(patch)) if (!ORDER_COLUMNS[k]) throw new Error(`Unknown field: ${k}`);
      Object.assign(o, patch, { updatedAt: new Date().toISOString() });
      return withNumber(o);
    });
  },
  async markOrderPaid(id, razorpayPaymentId) {
    return withFile((d) => {
      const o = d.orders.find((x) => x.id === id);
      if (!o || o.paymentStatus === "paid") return null;
      Object.assign(o, {
        status: "processing",
        paymentStatus: "paid",
        razorpayPaymentId,
        updatedAt: new Date().toISOString(),
      });
      return withNumber(o);
    });
  },
  async listOrdersByUser(userId) {
    const d = await readFileStore();
    return d.orders.filter((o) => o.userId === userId).sort((a, b) => b.id - a.id).slice(0, 100).map(withNumber);
  },
  async listCoupons() {
    const d = await readFileStore();
    return clone([...d.coupons].sort((a, b) => b.id - a.id));
  },
  async findCouponByCode(code) {
    const d = await readFileStore();
    return clone(d.coupons.find((c) => c.code === code) || null);
  },
  async createCoupon(c) {
    return withFile((d) => {
      if (d.coupons.some((x) => x.code === c.code)) {
        const err = new Error("duplicate code");
        err.code = "23505";
        throw err;
      }
      const coupon = {
        id: d.nextCouponId++,
        code: c.code,
        type: c.type,
        amount: c.amount,
        minSpend: c.minSpend ?? null,
        usageLimit: c.usageLimit ?? null,
        usedCount: 0,
        expiresOn: c.expiresOn ?? null,
        active: true,
        createdAt: new Date().toISOString(),
      };
      d.coupons.push(coupon);
      return clone(coupon);
    });
  },
  async setCouponActive(id, active) {
    return withFile((d) => {
      const c = d.coupons.find((x) => x.id === id);
      if (!c) return null;
      c.active = active;
      return clone(c);
    });
  },
  async deleteCoupon(id) {
    return withFile((d) => {
      d.coupons = d.coupons.filter((x) => x.id !== id);
    });
  },
  async claimCoupon(code, { ignoreLimit = false } = {}) {
    return withFile((d) => {
      const c = d.coupons.find((x) => x.code === code);
      if (!c) return null;
      if (!ignoreLimit && (!c.active || (c.usageLimit != null && c.usedCount >= c.usageLimit))) return null;
      c.usedCount += 1;
      return clone(c);
    });
  },
  async releaseCoupon(code) {
    return withFile((d) => {
      const c = d.coupons.find((x) => x.code === code);
      if (c) c.usedCount = Math.max(c.usedCount - 1, 0);
    });
  },
  async countOrdersByStatus() {
    const d = await readFileStore();
    const out = {};
    for (const o of d.orders) out[o.status] = (out[o.status] || 0) + 1;
    return out;
  },
  async listUsers() {
    const d = await readFileStore();
    return d.users
      .map(({ id, email, name, phone, createdAt }) => ({ id, email, name, phone, createdAt }))
      .sort((a, b) => b.id - a.id);
  },
  async customerOrderStats() {
    const d = await readFileStore();
    const byEmail = new Map();
    for (const o of [...d.orders].sort((a, b) => a.id - b.id)) {
      const email = String(o.customer?.email || "").toLowerCase();
      const s = byEmail.get(email) || { email, orders: 0, spent: 0, lastOrderAt: o.createdAt, latest: o.customer };
      if (o.status !== "cancelled") s.orders += 1;
      if (o.status === "processing" || o.status === "out-for-delivery" || o.status === "completed") s.spent += o.total;
      if (o.createdAt > s.lastOrderAt) s.lastOrderAt = o.createdAt;
      s.latest = o.customer;
      byEmail.set(email, s);
    }
    return clone([...byEmail.values()]);
  },
  async listProductRows() {
    const d = await readFileStore();
    return clone(Object.entries(d.products).map(([id, r]) => ({ id, data: r.data, updatedAt: r.updatedAt })));
  },
  async saveProductRow(id, data) {
    return withFile((d) => {
      d.products[id] = { data, updatedAt: new Date().toISOString() };
    });
  },
  async deleteProductRow(id) {
    return withFile((d) => {
      delete d.products[id];
    });
  },
  async getSetting(key) {
    const d = await readFileStore();
    return clone(d.settings[key] ?? null);
  },
  async saveSetting(key, value) {
    return withFile((d) => {
      d.settings[key] = value;
    });
  },
  // Photos are kept as files next to the store in development
  async saveImage({ mime, data }) {
    const dir = path.join(path.dirname(FILE), "images");
    await fs.mkdir(dir, { recursive: true });
    return withFile(async (d) => {
      const id = d.nextImageId++;
      await fs.writeFile(path.join(dir, String(id)), data);
      d.images.push({ id, mime, createdAt: new Date().toISOString() });
      return id;
    });
  },
  async getImage(id) {
    const d = await readFileStore();
    const meta = d.images.find((x) => x.id === id);
    if (!meta) return null;
    try {
      return { mime: meta.mime, data: await fs.readFile(path.join(path.dirname(FILE), "images", String(id))) };
    } catch {
      return null;
    }
  },
  async listOrders({ limit = 100, status, since } = {}) {
    const d = await readFileStore();
    return d.orders
      .filter((o) => (!status || o.status === status) && (!since || o.createdAt >= new Date(since).toISOString()))
      .sort((a, b) => b.id - a.id)
      .slice(0, limit)
      .map(withNumber);
  },
};

/* ------------------------------ export ------------------------------ */

function backend() {
  assertStoreAvailable();
  return usingPostgres() ? pg : file;
}

export const store = {
  findUserByEmail: (...a) => backend().findUserByEmail(...a),
  findUserById: (...a) => backend().findUserById(...a),
  createUser: (...a) => backend().createUser(...a),
  updateUser: (...a) => backend().updateUser(...a),
  createOrder: (...a) => backend().createOrder(...a),
  getOrder: (...a) => backend().getOrder(...a),
  findOrderByRazorpayId: (...a) => backend().findOrderByRazorpayId(...a),
  updateOrder: (...a) => backend().updateOrder(...a),
  markOrderPaid: (...a) => backend().markOrderPaid(...a),
  listOrdersByUser: (...a) => backend().listOrdersByUser(...a),
  listOrders: (...a) => backend().listOrders(...a),
  listCoupons: (...a) => backend().listCoupons(...a),
  findCouponByCode: (...a) => backend().findCouponByCode(...a),
  createCoupon: (...a) => backend().createCoupon(...a),
  setCouponActive: (...a) => backend().setCouponActive(...a),
  deleteCoupon: (...a) => backend().deleteCoupon(...a),
  claimCoupon: (...a) => backend().claimCoupon(...a),
  releaseCoupon: (...a) => backend().releaseCoupon(...a),
  countOrdersByStatus: (...a) => backend().countOrdersByStatus(...a),
  listUsers: (...a) => backend().listUsers(...a),
  customerOrderStats: (...a) => backend().customerOrderStats(...a),
  listProductRows: (...a) => backend().listProductRows(...a),
  saveProductRow: (...a) => backend().saveProductRow(...a),
  deleteProductRow: (...a) => backend().deleteProductRow(...a),
  getSetting: (...a) => backend().getSetting(...a),
  saveSetting: (...a) => backend().saveSetting(...a),
  saveImage: (...a) => backend().saveImage(...a),
  getImage: (...a) => backend().getImage(...a),
};

export function isDuplicateError(err) {
  return err && err.code === "23505";
}
