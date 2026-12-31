// Small helpers shared by the shop's browser-side pages.

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

// POST JSON to one of the site's API routes. Always resolves to
// { ok, status, data }; data.error holds a message to show the visitor.
export async function postJson(url, body) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Could not reach the server. Please check your connection and try again." } };
  }
}

export async function getJson(url) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Could not reach the server." } };
  }
}

export const ORDER_STATUS_LABELS = {
  "pending-payment": "Pending payment",
  processing: "Being prepared",
  "out-for-delivery": "Out for delivery",
  completed: "Delivered",
  cancelled: "Cancelled",
};

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

// Load Razorpay's checkout script once, when it is first needed
let razorpayScript = null;
export function loadRazorpay() {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve(true);
  if (!razorpayScript) {
    razorpayScript = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => {
        razorpayScript = null;
        resolve(false);
      };
      document.body.appendChild(s);
    });
  }
  return razorpayScript;
}

// After a form is refused: bring the first box with a problem into view and
// put the cursor in it, so a mistake far up a long form is not missed.
export function focusFirstError(form) {
  requestAnimationFrame(() => {
    const box = form?.querySelector(".has-error input:not([type=hidden]):not([type=file]), .has-error textarea, .has-error select");
    if (!box) return;
    box.scrollIntoView({ block: "center", behavior: "smooth" });
    box.focus({ preventScroll: true });
  });
}

// "84 / 300" under a text box, turning red when the text is too long
export function charCount(value, max) {
  const n = String(value || "").trim().length;
  return { text: `${n} / ${max}`, over: n > max };
}
