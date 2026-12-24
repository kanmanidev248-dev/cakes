// Data storage for customers and orders.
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
CREATE INDEX IF NOT EXISTS cfc_orders_user_idx ON cfc_orders (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS cfc_orders_rzp_idx ON cfc_orders (razorpay_order_id)
  WHERE razorpay_order_id IS NOT NULL;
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
    total: r.total,
    branch: r.branch,
    notes: r.notes,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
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
        (order_key, user_id, status, payment_method, payment_status, customer, items, subtotal, total, branch, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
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
  async listOrders({ limit = 100, status } = {}) {
    const { rows } = status
      ? await q("SELECT * FROM cfc_orders WHERE status = $1 ORDER BY id DESC LIMIT $2", [status, limit])
      : await q("SELECT * FROM cfc_orders ORDER BY id DESC LIMIT $1", [limit]);
    return rows.map(orderFromRow);
  },
};

/* ---------------------- JSON file (development) ---------------------- */

const FILE = path.join(process.cwd(), ".data", "store.json");
let fileQueue = Promise.resolve();

async function readFileStore() {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return { users: [], orders: [], nextUserId: 1, nextOrderId: 1 };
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
  async listOrders({ limit = 100, status } = {}) {
    const d = await readFileStore();
    return d.orders
      .filter((o) => !status || o.status === status)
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
};

export function isDuplicateError(err) {
  return err && err.code === "23505";
}
