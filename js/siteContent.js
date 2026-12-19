import { FLEET_VEHICLES, CURATED_ROUTES } from "./fleetData.js";

export const sections = {
  hero: "Açılış", safety: "Güvence", routes: "Rotalar", fleet: "Araçlar",
  terms: "Koşullar", footer: "İletişim"
};

const standardFleet = structuredClone(FLEET_VEHICLES);
const standardRoutes = structuredClone(CURATED_ROUTES);
const originals = new Map();

export async function readContent() {
  const response = await fetch("/api/content", {cache:"no-store", signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error("Yayınlanan içerik yüklenemedi.");
  return response.json();
}

function bind(key, selector) {
  const nodes = document.querySelectorAll(selector);
  nodes.forEach((node, index) => {
    const id = nodes.length === 1 ? key : key + "." + index;
    node.dataset.edit = id;
    originals.set(id, node.textContent.trim().replace(/\s+/g, " "));
  });
}

export function markContent() {
  const targets = {
    "nav.link": ".primary-nav__link",
    "nav.mobile": ".mobile-nav-drawer__link",
    "nav.delivery": ".concierge-status span",
    "nav.action": "#header-book-btn span",
    "hero.label": ".hero-eyebrow span",
    "hero.title": "h1 span",
    "hero.body": ".lead-copy",
    "hero.fleet": "#hero-explore-fleet-btn span",
    "hero.vip": "#hero-concierge-btn",
    "hero.submit": "#quick-book-submit span",
    "search.field": ".quick-book-field label span",
    "safety.intro": ".stage-card > p:not(.section-meta)",
    "safety.title": ".assurance-list strong",
    "safety.body": ".assurance-list span",
    "routes.intro": ".routes-intro",
    "routes.action": "#book-active-route-btn",
    "routes.vehicle": ".atlas-selector__footer .mono-label",
    "fleet.filter": ".filter-chip",
    "terms.title": ".term-card h3",
    "terms.body": ".term-card p",
    "footer.intro": ".site-footer__brand p",
    "footer.phone": ".footer-phone",
    "footer.mail": ".footer-mono",
    "footer.title": ".site-footer__col h4",
    "footer.link": ".site-footer__col li > a",
    "footer.location": ".site-footer__col li:not(:has(a))",
    "footer.copyright": ".site-footer__attribution > span:first-child",
    "plan.title": "#booking-modal-title",
    "plan.action": "#bm-confirm-submit",
    "plan.label": ".booking-modal__header .mono-label",
    "plan.fields": ".booking-modal__grid label",
    "plan.extra": ".addons-fieldset legend",
    "plan.extraName": ".addon-check strong",
    "plan.hint": ".booking-summary__breakdown small"
  };
  for (const [key, selector] of Object.entries(targets)) bind(key, selector);
  for (const id of ["safety", "routes", "fleet", "terms"]) {
    bind(id + ".heading", "#" + id + " h2");
    bind(id + ".label", "#" + id + " .section-meta");
  }
  for (const id of Object.keys(standardRoutes)) {
    bind("route." + id + ".name", "#route-btn-" + id + " strong");
    bind("route." + id + ".note", "#route-btn-" + id + " small");
  }
  for (const section of Object.keys(sections)) {
    const area = document.createElement("div");
    area.dataset.area = section;
    area.className = "custom-content";
    document.getElementById(section).after(area);
  }
}

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function addBlock(area, block) {
  const card = document.createElement("article");
  card.className = "container custom-block";
  card.dataset.block = block.id;
  if (block.image) {
    const img = document.createElement("img");
    img.src = block.image;
    img.alt = block.title;
    img.loading = "lazy";
    card.append(img);
  }
  if (block.title || block.body) {
    const copy = document.createElement("div");
    if (block.title) copy.append(element("h2", block.title));
    if (block.body) copy.append(element("p", block.body));
    card.append(copy);
  }
  area.append(card);
}

export function applyContent({texts, images, blocks, vehicles}) {
  for (const node of document.querySelectorAll("[data-edit]")) {
    const key = node.dataset.edit;
    if (originals.has(key)) node.textContent = texts[key] ?? originals.get(key);
  }
  const fleet = structuredClone(standardFleet);
  for (const vehicle of vehicles) {
    const i = fleet.findIndex(item => item.id === vehicle.id);
    const entry = {
      ...vehicle, paintPreset: fleet[i]?.paintPreset || "matteBlack",
      categoryLabel: document.getElementById("filter-" + vehicle.category).textContent.trim()
    };
    if (i === -1) fleet.push(entry);
    else fleet[i] = entry;
  }
  FLEET_VEHICLES.splice(0, FLEET_VEHICLES.length, ...fleet);
  for (const [key, route] of Object.entries(CURATED_ROUTES)) {
    for (const field of ["code","distance","story"]) {
      route[field] = texts["route." + key + "." + field] ?? standardRoutes[key][field];
    }
    route.vehicleName = fleet.find(car => car.id === route.vehicleId).name;
    route.image = images["route." + key] || "assets/hero-road.webp";
  }
  for (const area of document.querySelectorAll("[data-area]")) {
    const items = blocks.filter(block => block.section === area.dataset.area);
    area.replaceChildren();
    area.hidden = !items.length;
    items.forEach(block => addBlock(area, block));
  }
}
