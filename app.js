import {
  BRAND,
  HERO_SLIDES,
  BRANCHES,
  ABOUT_STORY,
  PRODUCTS,
  POLICIES,
  getVariantOptions,
  getVariantPrice,
} from "./data.js";

const FALLBACK_IMG =
  "https://callforcake.com/wp-content/uploads/2024/09/cropped-logo.png";

const ACCORDION_COLLECTIONS = [
  {
    id: "christmas",
    filterKey: "christmas",
    title: "Christmas & New Year",
    stat: "Holiday 2026",
    desc: "Signature Plum Cake and round Tea Cake in 500 gm & 1 kg, with or without icing. Dec 25 in-store pickup only.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/call-for-cake-plum-cake.jpg",
  },
  {
    id: "chocolate",
    filterKey: "chocolate",
    title: "Chocolate Indulgence",
    stat: `${PRODUCTS.filter((p) => p.flavor === "chocolate").length} Cakes`,
    desc: "Silky Creamy Truffle, Crunchy Chocolate, Vancho, Oreo, KitKat & Choco Orange baked fresh daily.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/choco-truffle-1.png",
  },
  {
    id: "fusion",
    filterKey: "fusion",
    title: "Indian Fusion",
    stat: `${PRODUCTS.filter((p) => p.flavor === "fusion").length} Cakes`,
    desc: "Beloved Rasamalai, Rosemilk, Gulkand, Pistah, Rosepetal & Honey Almond crafted for family celebrations.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/rasamalai.png",
  },
  {
    id: "forest",
    filterKey: "forest",
    title: "Forest & Berry",
    stat: `${PRODUCTS.filter((p) => p.flavor === "forest").length} Cakes`,
    desc: "Classic Black Forest, White Forest, Mango, Raspberry, Strawberry & Blueberry White Forest swirls.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/raspberry-wf.png",
  },
  {
    id: "fruit",
    filterKey: "fruit",
    title: "Tropical Fruit",
    stat: `${PRODUCTS.filter((p) => p.flavor === "fruit").length} Cakes`,
    desc: "Light whipped cream cakes with fresh pineapple, mango, litchi, strawberry, blueberry & berry compote.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/marvellous-mango-1.png",
  },
  {
    id: "classic",
    filterKey: "classic",
    title: "Timeless Classics",
    stat: `${PRODUCTS.filter((p) => p.flavor === "classic").length} Cakes`,
    desc: "Butterscotch, Caramel Gateaux, pure eggless Red Velvet, Rainbow & Vanilla Supreme celebration staples.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/redvelvet.png",
  },
];

const FEATURES = [
  {
    num: "01",
    title: "4-Hour Express Delivery",
    desc: "Freshly finished cakes delivered right to your Coimbatore doorstep in 4 hours — same-day orders accepted till 5 PM.",
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  },
  {
    num: "02",
    title: "Egg & Pure Eggless",
    desc: "Every celebration cake offers flexible Egg or Eggless sponge options in 500 gm and 1 kg sizes (Red Velvet is pure eggless).",
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4.4 0 8-3.6 8-8 0-6-8-12-8-12S4 8 4 14c0 4.4 3.6 8 8 8z"/></svg>`,
  },
  {
    num: "03",
    title: "6 Store Locations",
    desc: "Walk in or pick up from Sivananda Colony, GN Mills, Mathampalayam, Ganapathy, Thudiyalur, or Mettupalayam.",
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  },
  {
    num: "04",
    title: "Baked Fresh Since 2012",
    desc: "Over a decade of baking joy across Coimbatore with finest ingredients, heartfelt care, and custom occasion designs.",
    icon: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
  },
];

const STEPS = [
  {
    step: "Step 01",
    eyebrow: "Select",
    title: "Pick Your Flavor",
    desc: "Browse 44 signature cakes — from festive Plum Cake and Truffle to Rasamalai and Rosemilk.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/choco-butterscotch.png",
  },
  {
    step: "Step 02",
    eyebrow: "Personalize",
    title: "Choose Weight & Finish",
    desc: "Select 500 gm or 1 kg, Egg or Eggless (or icing finish for holiday cakes), plus a custom cake message.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/caramel-gateaux-.png",
  },
  {
    step: "Step 03",
    eyebrow: "Craft",
    title: "Freshly Baked & Layered",
    desc: "Our kitchen whips fresh sponge, silky cream fillings, and signature toppings right before dispatch.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/call-for-cake-berry-refresh.jpg",
  },
  {
    step: "Step 04",
    eyebrow: "Celebrate",
    title: "4-Hr Doorstep Delivery",
    desc: "Chilled delivery across Coimbatore until midnight (orders placed by 5 PM), or quick branch pickup.",
    image: "https://callforcake.com/wp-content/uploads/2026/12/black-forestt.png",
  },
];

const LOOKBOOK_IDS = [
  "plum-cake",
  "tea-cake",
  "creamy-truffle",
  "kitkat-cake",
  "rasamalai",
  "rosemilk",
  "black-forest",
  "mango-white-forest",
  "raspberry-whiteforest",
  "vancho",
  "red-velvet",
  "gulkand",
];

const state = {
  heroIndex: 0,
  accordionIndex: 0,
  lbFilter: "all",
  lbIndex: 0,
  activeTab: "all",
  activeFlavor: "all",
  searchQuery: "",
  sortBy: "featured",
  showAll: false,
  cart: loadCart(),
  modalProduct: null,
  modalWeight: "500 gm",
  modalSecond: "Egg",
  modalQty: 1,
  modalMessage: "",
};

function loadCart() {
  try {
    const raw = localStorage.getItem("cfc_cart_v1");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem("cfc_cart_v1", JSON.stringify(state.cart));
  } catch {
    // ignore storage errors
  }
}

function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
}

/* ---------- Hero Auto-Rotate + Dots ---------- */
let heroTimer = null;

function setHeroSlide(index) {
  state.heroIndex = index % HERO_SLIDES.length;
  const slide = HERO_SLIDES[state.heroIndex];

  document.querySelectorAll(".hero-slide-img").forEach((img, i) => {
    img.classList.toggle("active", i === state.heroIndex);
  });
  document.querySelectorAll("[data-hero-slide]").forEach((dot, i) => {
    dot.classList.toggle("active", i === state.heroIndex);
  });

  const stageTag = document.getElementById("heroStageTag");
  const stageTitle = document.getElementById("heroStageTitle");
  if (stageTag) stageTag.textContent = slide.eyebrow;
  if (stageTitle) stageTitle.textContent = slide.title;
}

function initHero() {
  document.querySelectorAll("[data-hero-slide]").forEach((dot) => {
    dot.addEventListener("click", () => {
      setHeroSlide(Number(dot.dataset.heroSlide));
      clearInterval(heroTimer);
      heroTimer = setInterval(() => setHeroSlide(state.heroIndex + 1), 6500);
    });
  });
  heroTimer = setInterval(() => setHeroSlide(state.heroIndex + 1), 6500);
}

/* ---------- CARD 1: Expanding Horizontal Accordion ---------- */
function renderAccordion() {
  const row = document.getElementById("accordionRow");
  row.innerHTML = ACCORDION_COLLECTIONS.map(
    (item, idx) => `
    <div
      class="accordion-card ${idx === state.accordionIndex ? "active" : ""}"
      data-acc-idx="${idx}"
      role="button"
      tabindex="0"
      aria-expanded="${idx === state.accordionIndex}"
    >
      <img src="${item.image}" alt="${esc(item.title)}" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
      <div class="accordion-scrim"></div>
      <div class="acc-vertical-title">${esc(item.title)}</div>
      <div class="acc-content">
        <div class="acc-top">
          <span class="acc-stat-badge">${esc(item.stat)}</span>
          <span class="acc-counter">0${idx + 1} / 0${ACCORDION_COLLECTIONS.length}</span>
        </div>
        <div class="acc-bottom">
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.desc)}</p>
          <button type="button" class="btn btn-white btn-sm" data-acc-jump="${item.filterKey}">View Cakes ↗</button>
        </div>
      </div>
    </div>`
  ).join("");

  row.querySelectorAll(".accordion-card").forEach((card) => {
    const activate = () => {
      const idx = Number(card.dataset.accIdx);
      if (state.accordionIndex === idx) return;
      state.accordionIndex = idx;
      row.querySelectorAll(".accordion-card").forEach((c, i) => {
        const active = i === idx;
        c.classList.toggle("active", active);
        c.setAttribute("aria-expanded", String(active));
      });
    };
    card.addEventListener("mouseenter", activate);
    card.addEventListener("click", (e) => {
      if (e.target.closest("[data-acc-jump]")) return;
      activate();
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  row.querySelectorAll("[data-acc-jump]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const key = btn.dataset.accJump;
      if (key === "christmas") {
        state.activeTab = "christmas";
        state.activeFlavor = "all";
      } else {
        state.activeTab = "all";
        state.activeFlavor = key;
      }
      state.showAll = true;
      syncCatalogUI();
      renderCatalog();
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });
  });
}

/* ---------- CARD 2: Split-Panel Featured Lookbook + Fullscreen Lightbox ---------- */
function getLookbookItems() {
  const pool = LOOKBOOK_IDS.map((id) => PRODUCTS.find((p) => p.id === id)).filter(Boolean);
  if (state.lbFilter === "all") return pool;
  return pool.filter((p) =>
    state.lbFilter === "christmas" ? p.category === "christmas" : p.flavor === state.lbFilter
  );
}

function renderLookbook() {
  const items = getLookbookItems();
  if (state.lbIndex >= items.length) state.lbIndex = 0;
  const active = items[state.lbIndex] || PRODUCTS[0];
  const codeNum = String(state.lbIndex + 1).padStart(2, "0");

  document.getElementById("lookbookCard").innerHTML = `
    <div class="lb-media">
      <span class="lb-code">CAKE #C${codeNum}</span>
      <img src="${active.image}" alt="${esc(active.name)}" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
      <div class="lb-media-bottom">
        <div>
          <div class="lb-media-cat">${esc(active.categoryLabel)}</div>
          <div class="lb-media-title">${esc(active.name)}</div>
        </div>
        <button type="button" class="eye-circle-btn" id="openLightboxBtn" aria-label="View fullscreen">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
      </div>
    </div>

    <div class="lb-info">
      <span class="eyebrow-simple">Featured Creation</span>
      <h3>${esc(active.name)}</h3>
      <p class="lb-desc">${esc(active.description)}</p>

      <div class="lb-meta-grid">
        <div>
          <small>Price Range</small>
          <strong>${formatINR(active.minPrice)} – ${formatINR(active.maxPrice)}</strong>
        </div>
        <div>
          <small>Weights</small>
          <strong>500 gm / 1 kg</strong>
        </div>
        <div>
          <small>Options</small>
          <strong>${active.variantType === "icing" ? "With / Without Icing" : active.variantType === "eggless-only" ? "Pure Eggless" : "Egg / Eggless"}</strong>
        </div>
        <div>
          <small>Delivery</small>
          <strong>${active.category === "christmas" ? "Pickup Dec 25 / Local" : "4 Hrs in Coimbatore"}</strong>
        </div>
      </div>

      <div class="lb-cta-row">
        <button type="button" class="btn btn-crimson btn-sm" data-open-product="${active.id}">Customize &amp; Add ↗</button>
        <button type="button" class="btn btn-outline btn-sm" id="openLightboxTextBtn">Open Lightbox</button>
      </div>

      <div class="lb-thumbs-label">Select Cake (${state.lbIndex + 1} of ${items.length})</div>
      <div class="lb-thumbs">
        ${items
          .map(
            (p, idx) => `
          <button type="button" class="lb-thumb ${idx === state.lbIndex ? "active" : ""}" data-lb-thumb="${idx}" aria-label="${esc(p.name)}">
            <img src="${p.image}" alt="" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
          </button>`
          )
          .join("")}
      </div>
    </div>
  `;

  document.querySelectorAll("[data-lb-thumb]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lbIndex = Number(btn.dataset.lbThumb);
      renderLookbook();
    });
  });

  document.getElementById("openLightboxBtn").addEventListener("click", openLightbox);
  document.getElementById("openLightboxTextBtn").addEventListener("click", openLightbox);
}

function openLightbox() {
  const items = getLookbookItems();
  const active = items[state.lbIndex];
  if (!active) return;
  document.getElementById("lightboxImg").src = active.image;
  document.getElementById("lightboxImg").alt = active.name;
  document.getElementById("lightboxCounter").textContent = `${state.lbIndex + 1} OF ${items.length}`;
  document.getElementById("lightboxTitle").textContent = active.name;
  document.getElementById("lightboxSub").textContent = `${active.categoryLabel} · ${formatINR(active.minPrice)} – ${formatINR(active.maxPrice)}`;
  document.getElementById("lightboxBackdrop").classList.add("open");
  document.body.classList.add("modal-open");
}

function shiftLightbox(delta) {
  const items = getLookbookItems();
  state.lbIndex = (state.lbIndex + delta + items.length) % items.length;
  renderLookbook();
  openLightbox();
}

function closeLightbox() {
  document.getElementById("lightboxBackdrop").classList.remove("open");
  document.body.classList.remove("modal-open");
}

/* ---------- CARD 3 & 4: Features & Process Steps ---------- */
function renderFeaturesAndSteps() {
  document.getElementById("featuresGrid").innerHTML = FEATURES.map(
    (f) => `
    <article class="feature-card">
      <div class="feature-top">
        <div class="feature-icon-box">${f.icon}</div>
        <span class="feature-num">${f.num}</span>
      </div>
      <h3>${esc(f.title)}</h3>
      <p>${esc(f.desc)}</p>
      <div class="feature-bar-wrap"><div class="feature-bar"></div></div>
    </article>`
  ).join("");

  document.getElementById("stepsGrid").innerHTML = STEPS.map(
    (s) => `
    <article class="step-card">
      <div class="step-media">
        <img src="${s.image}" alt="${esc(s.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
        <span class="step-badge"><i></i>${esc(s.step)}</span>
      </div>
      <div class="step-body">
        <small>${esc(s.eyebrow)}</small>
        <h3>${esc(s.title)}</h3>
        <p>${esc(s.desc)}</p>
        <div class="step-foot">${esc(s.step)} →</div>
      </div>
    </article>`
  ).join("");
}

/* ---------- CARD 5: Tall 4:5 Hover-Reveal 44-Cake Gallery ---------- */
function getFilteredProducts() {
  let list = [...PRODUCTS];
  if (state.activeTab === "bestsellers") list = list.filter((p) => p.isBestSeller);
  else if (state.activeTab === "new") list = list.filter((p) => p.isNew);
  else if (state.activeTab === "christmas") list = list.filter((p) => p.category === "christmas");
  else if (state.activeTab === "4-hrs") list = list.filter((p) => p.category === "4-hrs");

  if (state.activeFlavor !== "all") list = list.filter((p) => p.flavor === state.activeFlavor);

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.flavor.toLowerCase().includes(q)
    );
  }

  if (state.sortBy === "price-asc") list.sort((a, b) => a.minPrice - b.minPrice);
  else if (state.sortBy === "price-desc") list.sort((a, b) => b.minPrice - a.minPrice);
  else if (state.sortBy === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));
  else list.sort((a, b) => Number(b.featured) - Number(a.featured) || Number(b.isBestSeller) - Number(a.isBestSeller));

  return list;
}

function renderCatalog() {
  const grid = document.getElementById("cakeGalleryGrid");
  const filtered = getFilteredProducts();
  const limit = 12;
  const visible = state.showAll ? filtered : filtered.slice(0, limit);

  document.getElementById("resultsCount").textContent = `Showing ${visible.length} of ${filtered.length} cakes`;
  const hasFilter = state.activeTab !== "all" || state.activeFlavor !== "all" || state.searchQuery.trim() !== "";
  document.getElementById("resetFiltersBtn").style.display = hasFilter ? "inline-block" : "none";

  const moreWrap = document.getElementById("catalogMoreWrap");
  const showMoreBtn = document.getElementById("showMoreBtn");
  if (filtered.length > limit) {
    moreWrap.style.display = "block";
    showMoreBtn.textContent = state.showAll ? "Show Fewer Cakes" : `Show All ${filtered.length} Cakes`;
  } else {
    moreWrap.style.display = "none";
  }

  if (!filtered.length) {
    grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 3.5rem 1.5rem; border: 1px dashed var(--border-index); background: #fff;">
      <h3 style="font-size: 1.5rem; margin-bottom: 0.6rem;">No cakes matched your filter</h3>
      <button type="button" class="btn btn-crimson btn-sm" id="emptyReset">Show All 44 Cakes</button>
    </div>`;
    document.getElementById("emptyReset").addEventListener("click", resetFilters);
    return;
  }

  grid.innerHTML = visible
    .map(
      (p) => `
      <article class="cake-card" data-open-product="${p.id}">
        <img src="${p.image}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
        <div class="cake-scrim">
          <div class="cake-top-row">
            <span class="cake-tag ${p.category === "christmas" ? "festive" : ""}">
              ${p.category === "christmas" ? "Holiday Special" : p.variantType === "eggless-only" ? "Pure Eggless" : p.isBestSeller ? "Best Seller" : "4 Hrs Delivery"}
            </span>
            <span class="cake-arrow-circle" aria-hidden="true">↗</span>
          </div>
          <div class="cake-bottom">
            <div class="cake-cat-label">${esc(p.categoryLabel)}</div>
            <div class="cake-title-row">
              <h3>${esc(p.name)}</h3>
              <span class="cake-price">From ${formatINR(p.minPrice)}</span>
            </div>
            <p class="cake-hover-desc">${esc(p.description)}</p>
          </div>
        </div>
      </article>`
    )
    .join("");
}

function syncCatalogUI() {
  document.querySelectorAll("#categoryTabs [data-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === state.activeTab);
  });
  document.querySelectorAll("#flavorPills [data-flavor]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.flavor === state.activeFlavor);
  });
  document.getElementById("catalogSearch").value = state.searchQuery;
  document.getElementById("sortSelect").value = state.sortBy;
}

function resetFilters() {
  state.activeTab = "all";
  state.activeFlavor = "all";
  state.searchQuery = "";
  state.sortBy = "featured";
  syncCatalogUI();
  renderCatalog();
}

/* ---------- About, Branches & Footer Ticker ---------- */
function renderAboutAndBranches() {
  document.getElementById("aboutStory").innerHTML = ABOUT_STORY.map((p) => `<p>${esc(p)}</p>`).join("");

  document.getElementById("branchesGrid").innerHTML = BRANCHES.map(
    (b, idx) => `
    <article class="branch-card">
      <div class="branch-top">
        <span class="branch-num">0${idx + 1} · ${esc(b.tag)}</span>
        <span class="branch-pin">${esc(b.pincode)}</span>
      </div>
      <h3>${esc(b.name)}</h3>
      <p>${esc(b.address)}</p>
      <div class="branch-actions">
        <a href="${b.tel}">${esc(b.phone)}</a>
        <a href="${b.mapUrl}" target="_blank" rel="noopener noreferrer">Maps ↗</a>
      </div>
    </article>`
  ).join("");

  document.getElementById("footerBranches").innerHTML = BRANCHES.map(
    (b) => `<li><a href="${b.mapUrl}" target="_blank" rel="noopener noreferrer">${esc(b.name)} ↗</a></li>`
  ).join("");

  const select = document.getElementById("fulfillmentBranch");
  select.innerHTML = BRANCHES.map(
    (b) => `<option value="${b.name}">${esc(b.name)} (${esc(b.phone)})</option>`
  ).join("");

  const tickerText = [
    "CALL FOR CAKE",
    "EST. 2012",
    "6 COIMBATORE BRANCHES",
    "44+ SIGNATURE CAKES",
    "4-HR EXPRESS DELIVERY",
    "EGG & EGGLESS OPTIONS",
  ];
  const repeated = [...tickerText, ...tickerText, ...tickerText];
  document.getElementById("footerTicker").innerHTML = repeated
    .map((t) => `<span><i class="ticker-dot"></i>${t}</span>`)
    .join("");
}

/* ---------- Product Customize Modal ---------- */
function openProductModal(id) {
  const p = PRODUCTS.find((item) => item.id === id);
  if (!p) return;
  const opts = getVariantOptions(p);
  state.modalProduct = p;
  state.modalWeight = opts.weights[0];
  state.modalSecond = opts.seconds[0];
  state.modalQty = 1;
  state.modalMessage = "";
  renderProductModal();
  document.getElementById("productModalBackdrop").classList.add("open");
  document.body.classList.add("modal-open");
}

function renderProductModal() {
  const p = state.modalProduct;
  if (!p) return;
  const opts = getVariantOptions(p);
  const price = getVariantPrice(p, state.modalWeight, state.modalSecond);
  const total = price * state.modalQty;

  document.getElementById("productModalContent").innerHTML = `
    <div class="pm-media">
      <img src="${p.image}" alt="${esc(p.name)}" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
    </div>
    <div class="pm-content">
      <div>
        <span class="eyebrow-simple" style="margin-bottom: 0.3rem;">${esc(p.categoryLabel)}</span>
        <h3 class="pm-title" id="pmTitle">${esc(p.name)}</h3>
      </div>
      <div class="pm-price">${formatINR(total)}</div>
      <p class="pm-desc">${esc(p.description)}</p>
      <div class="option-group">
        <label>Weight</label>
        <div class="option-pills">
          ${opts.weights.map((w) => `<button type="button" class="opt-pill ${state.modalWeight === w ? "active" : ""}" data-weight="${w}">${w}</button>`).join("")}
        </div>
      </div>
      <div class="option-group">
        <label>${esc(opts.secondLabel)}</label>
        <div class="option-pills">
          ${opts.seconds.map((s) => `<button type="button" class="opt-pill ${state.modalSecond === s ? "active" : ""}" data-second="${esc(s)}">${esc(s)}</button>`).join("")}
        </div>
      </div>
      <div class="option-group">
        <label for="cakeMsg">Message on Cake (Optional)</label>
        <input id="cakeMsg" class="pm-input" maxlength="40" placeholder="e.g., Happy Birthday!" value="${esc(state.modalMessage)}" />
      </div>
      ${p.category === "christmas" ? `<div style="font-size: 0.78rem; padding: 0.65rem 0.85rem; background: var(--gold-soft); color: #5b3e10; border-left: 2px solid var(--gold);">Christmas Day (25 Dec 2026): In-store pickup only. No delivery on that date.</div>` : ""}
      <div class="pm-actions">
        <div class="qty-stepper">
          <button type="button" id="qtyMinus">−</button>
          <span>${state.modalQty}</span>
          <button type="button" id="qtyPlus">+</button>
        </div>
        <button type="button" class="btn btn-crimson" id="addToBagBtn" style="flex: 1;">Add to Bag · ${formatINR(total)}</button>
      </div>
    </div>
  `;

  document.querySelectorAll("[data-weight]").forEach((b) =>
    b.addEventListener("click", () => { state.modalWeight = b.dataset.weight; renderProductModal(); })
  );
  document.querySelectorAll("[data-second]").forEach((b) =>
    b.addEventListener("click", () => { state.modalSecond = b.dataset.second; renderProductModal(); })
  );
  document.getElementById("cakeMsg").addEventListener("input", (e) => { state.modalMessage = e.target.value; });
  document.getElementById("qtyMinus").addEventListener("click", () => { if (state.modalQty > 1) { state.modalQty -= 1; renderProductModal(); } });
  document.getElementById("qtyPlus").addEventListener("click", () => { state.modalQty += 1; renderProductModal(); });
  document.getElementById("addToBagBtn").addEventListener("click", () => {
    addToCart(p, state.modalWeight, state.modalSecond, state.modalQty, state.modalMessage.trim());
    closeModals();
    openCart();
  });
}

/* ---------- Cart Drawer ---------- */
function addToCart(product, weight, second, qty, message) {
  const key = `${product.id}|${weight}|${second}|${message}`;
  const price = getVariantPrice(product, weight, second);
  const existing = state.cart.find((i) => i.key === key);
  if (existing) existing.qty += qty;
  else state.cart.push({ key, id: product.id, name: product.name, image: product.image, weight, second, price, qty, message });
  saveCart();
  renderCart();
  showToast(`Added ${product.name} (${weight})`);
}

function renderCart() {
  const count = state.cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
  document.getElementById("bagCount").textContent = String(count);
  document.getElementById("cartSubtotal").textContent = formatINR(subtotal);

  const body = document.getElementById("cartItems");
  const foot = document.getElementById("cartFooter");

  if (!state.cart.length) {
    foot.style.display = "none";
    body.innerHTML = `<div style="text-align: center; padding: 3.5rem 1rem; color: var(--ink-muted);">
      <h4 style="font-size: 1.45rem; color: var(--ink); margin-bottom: 0.45rem;">Your bag is empty</h4>
      <p style="font-size: 0.85rem; margin-bottom: 1.25rem;">Explore 44 freshly baked cakes delivered in Coimbatore.</p>
      <button type="button" class="btn btn-crimson btn-sm" id="bagBrowse">Browse Cakes</button>
    </div>`;
    document.getElementById("bagBrowse").addEventListener("click", () => {
      closeCart();
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });
    return;
  }

  foot.style.display = "flex";
  body.innerHTML = state.cart
    .map(
      (i, idx) => `
      <div class="cart-item">
        <img src="${i.image}" alt="${esc(i.name)}" referrerpolicy="no-referrer" onerror="this.src='${FALLBACK_IMG}'" />
        <div class="cart-item-info">
          <h4>${esc(i.name)}</h4>
          <div class="cart-item-meta">${esc(i.weight)} · ${esc(i.second)}</div>
          ${i.message ? `<div class="cart-item-note">“${esc(i.message)}”</div>` : ""}
          <div class="cart-item-bottom">
            <div class="mini-qty">
              <button type="button" data-dec="${idx}">−</button>
              <span>${i.qty}</span>
              <button type="button" data-inc="${idx}">+</button>
            </div>
            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <strong>${formatINR(i.price * i.qty)}</strong>
              <button type="button" class="remove-btn" data-rm="${idx}">Remove</button>
            </div>
          </div>
        </div>
      </div>`
    )
    .join("");

  body.querySelectorAll("[data-dec]").forEach((b) => b.addEventListener("click", () => {
    const idx = Number(b.dataset.dec);
    if (state.cart[idx].qty > 1) state.cart[idx].qty -= 1;
    else state.cart.splice(idx, 1);
    saveCart(); renderCart();
  }));
  body.querySelectorAll("[data-inc]").forEach((b) => b.addEventListener("click", () => {
    state.cart[Number(b.dataset.inc)].qty += 1;
    saveCart(); renderCart();
  }));
  body.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => {
    state.cart.splice(Number(b.dataset.rm), 1);
    saveCart(); renderCart();
  }));
}

function openCart() {
  document.getElementById("drawerBackdrop").classList.add("open");
  document.getElementById("cartDrawer").classList.add("open");
  document.body.classList.add("modal-open");
}

function closeCart() {
  document.getElementById("drawerBackdrop").classList.remove("open");
  document.getElementById("cartDrawer").classList.remove("open");
  document.body.classList.remove("modal-open");
}

function closeModals() {
  document.querySelectorAll(".backdrop").forEach((b) => b.classList.remove("open"));
  document.body.classList.remove("modal-open");
}

function openPolicy(key) {
  const pol = POLICIES[key];
  if (!pol) return;
  document.getElementById("policyModalContent").innerHTML = `
    <span class="eyebrow-simple">Store Policy</span>
    <h3 id="policyTitle" style="font-size: 1.95rem; margin-bottom: 0.6rem;">${esc(pol.title)}</h3>
    <p style="font-size: 0.9rem; color: var(--ink-muted);">${esc(pol.summary)}</p>
    <ul class="policy-list">
      ${pol.points.map((pt) => {
        if (pt.includes("https://")) {
          const [label, rest] = pt.split("https://");
          const url = "https://" + rest.trim();
          return `<li>${esc(label)}<a href="${url}" target="_blank" rel="noopener noreferrer" style="color: var(--crimson); text-decoration: underline;">${esc(url)}</a></li>`;
        }
        return `<li>${esc(pt)}</li>`;
      }).join("")}
    </ul>`;
  document.getElementById("policyModalBackdrop").classList.add("open");
  document.body.classList.add("modal-open");
}

/* ---------- Event Wiring ---------- */
function bindEvents() {
  document.addEventListener("click", (e) => {
    const p = e.target.closest("[data-open-product]");
    if (p) { openProductModal(p.dataset.openProduct); return; }
    const pol = e.target.closest("[data-policy]");
    if (pol) openPolicy(pol.dataset.policy);
  });

  document.querySelectorAll("#lbFilters [data-lb-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.lbFilter = btn.dataset.lbFilter;
      state.lbIndex = 0;
      document.querySelectorAll("#lbFilters [data-lb-filter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderLookbook();
    });
  });

  document.querySelectorAll("#categoryTabs [data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => { state.activeTab = btn.dataset.tab; syncCatalogUI(); renderCatalog(); });
  });
  document.querySelectorAll("#flavorPills [data-flavor]").forEach((btn) => {
    btn.addEventListener("click", () => { state.activeFlavor = btn.dataset.flavor; syncCatalogUI(); renderCatalog(); });
  });

  document.getElementById("catalogSearch").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    state.showAll = true;
    renderCatalog();
  });
  document.getElementById("sortSelect").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderCatalog();
  });
  document.getElementById("resetFiltersBtn").addEventListener("click", resetFilters);
  document.getElementById("showMoreBtn").addEventListener("click", () => {
    state.showAll = !state.showAll;
    renderCatalog();
  });

  document.getElementById("openAccountBtn").addEventListener("click", () => {
    document.getElementById("accountModalBackdrop").classList.add("open");
    document.body.classList.add("modal-open");
  });
  document.getElementById("openCartBtn").addEventListener("click", openCart);
  document.getElementById("closeCartBtn").addEventListener("click", closeCart);
  document.getElementById("drawerBackdrop").addEventListener("click", closeCart);
  ["closeProductModal", "closePolicyModal", "closeAccountModal"].forEach((id) =>
    document.getElementById(id).addEventListener("click", closeModals)
  );
  document.querySelectorAll(".backdrop").forEach((bd) =>
    bd.addEventListener("click", (e) => { if (e.target === bd) closeModals(); })
  );

  // Lightbox controls
  document.getElementById("closeLightbox").addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev").addEventListener("click", () => shiftLightbox(-1));
  document.getElementById("lightboxNext").addEventListener("click", () => shiftLightbox(1));

  document.addEventListener("keydown", (e) => {
    const lbOpen = document.getElementById("lightboxBackdrop").classList.contains("open");
    if (e.key === "Escape") { closeModals(); closeCart(); closeLightbox(); }
    if (lbOpen && e.key === "ArrowLeft") shiftLightbox(-1);
    if (lbOpen && e.key === "ArrowRight") shiftLightbox(1);
  });

  // Mobile drawer
  const toggle = document.getElementById("mobileToggle");
  const drawer = document.getElementById("mobileDrawer");
  toggle.addEventListener("click", () => {
    const open = drawer.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  drawer.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => { drawer.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); })
  );

  document.getElementById("accountForm").addEventListener("submit", (e) => {
    e.preventDefault();
    closeModals();
    showToast("Use callforcake.com/my-account for live orders.");
  });

  document.getElementById("placeOrderBtn").addEventListener("click", () => {
    if (!state.cart.length) return;
    const branch = document.getElementById("fulfillmentBranch").value;
    const subtotal = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const lines = state.cart.map(
      (i) => `- ${i.name} (${i.weight}, ${i.second}) x${i.qty} = ₹${i.price * i.qty}${i.message ? ` [Message: ${i.message}]` : ""}`
    );
    window.location.href = `mailto:${BRAND.email}?subject=${encodeURIComponent(`Cake Order Request - ${branch}`)}&body=${encodeURIComponent(`Hello Call For Cake,\n\nI would like to order:\n${lines.join("\n")}\n\nBranch: ${branch}\nEstimated Subtotal: ₹${subtotal}\n\nAddress & Phone:\n`)}`;
    showToast("Opening email draft to orders@callforcake.com");
  });

  // Sticky header scroll elevation
  const header = document.getElementById("siteHeader");
  window.addEventListener("scroll", () => header.classList.toggle("scrolled", window.scrollY > 36), { passive: true });

  // Reveal animations
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
    }),
    { threshold: 0.1 }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
}

function init() {
  initHero();
  renderAccordion();
  renderLookbook();
  renderFeaturesAndSteps();
  renderCatalog();
  renderAboutAndBranches();
  renderCart();
  bindEvents();
}

init();
