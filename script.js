/**
 * Proto Rent A Car — Main Experience Controller
 * Connects the Sculta/Three.js 3D Studio Stage (`ProtoStudioScene`) with
 * scroll telemetry, paint controls, Türkiye Road Atlas, Fleet filtering,
 * Vehicle Spec Inspection Drawer, and the VIP Concierge Booking Modal.
 */

import { FLEET_VEHICLES, CURATED_ROUTES } from "./js/fleetData.js";
import { addDays, calculateQuote, firstPickupDay, formatDate, rentalDays } from "./js/booking.js";

import { readContent, applyContent, markContent } from "./js/siteContent.js";

const loadingContent = readContent().catch(() => readContent()).catch(() => null);
const currencyFmt = new Intl.NumberFormat("tr-TR");

function formatTL(amount) {
  return `₺${currencyFmt.format(Math.round(amount))}`;
}

// ---------------------------------------------------------------------------
// 1. Instant 3D Showroom Stage, Mini HUD Load Pill, 360° Free Orbit & Scroll
// ---------------------------------------------------------------------------
const studioStage = document.getElementById("studio-stage");
const canvas = document.getElementById("studio-canvas");
const studioHud = document.getElementById("studio-hud");
const hudLoadPill = document.getElementById("hud-load-pill");
const hudLoadText = document.getElementById("hud-load-text");
const progressBar = document.getElementById("scroll-progress-bar");
const orbitToggleBtn = document.getElementById("toggle-orbit-btn");

let isFreeOrbitActive = false;
let orbitEntryScrollY = 0;

function hideHudLoadPill() {
  if (!hudLoadPill || hudLoadPill.hidden) return;
  hudLoadPill.hidden = true;
}

const toolsPanel = studioHud.querySelector(".studio-tools");
const heroFrame = document.getElementById("studio-frame");
const sceneAnchors = ["hero", "safety", "routes", "fleet"].map(id => document.getElementById(id));
let studio;
function staticStage() {
  if (isFreeOrbitActive) setFreeOrbitUI(false);
  studioStage.classList.remove("is-ready");
  toolsPanel.hidden = true;
  hideHudLoadPill();
  studio?.dispose();
  studio = null;
  window.__protoStudio = null;
  const cardBtn = document.getElementById("fleet-studio-btn");
  if (cardBtn) cardBtn.textContent = "Vitrine dön";
}
async function startStudio() {
  try {
    const { ProtoStudioScene } = await import("./js/scene3d.js");
    studio = new ProtoStudioScene({
      canvas,
      onLoadProgress(pct) {
        hudLoadText.textContent = `3D yükleniyor · %${Math.min(99, pct)}`;
      },
      onLoadComplete() {
        studioStage.classList.add("is-ready");
        hideHudLoadPill();
        toolsPanel.hidden = false;
        const card = document.getElementById("fleet-studio-btn");
        if (card) card.textContent = "360° incele";
      },
      onLoadError: staticStage
    });
    canvas.addEventListener("webglcontextlost", staticStage, { once: true });
    studio.setStageVisible(!studioHud.classList.contains("is-docked-hidden"));
    updateScrollState();
    window.__protoStudio = studio;
  } catch {
    staticStage();
  }
}

function setFreeOrbitUI(nextActive) {
  const active = Boolean(nextActive);
  if (active === isFreeOrbitActive || (active && !studio?.isReady)) return;
  isFreeOrbitActive = active;
  orbitEntryScrollY = window.scrollY;

  if (orbitToggleBtn) {
    orbitToggleBtn.setAttribute("aria-pressed", String(active));
    orbitToggleBtn.querySelector("span").textContent = active ? "Kapat" : "360° incele";
    const home = document.querySelector(".studio-window");
    (active ? document.body : home).append(studioHud);
    for (const section of document.querySelectorAll("main, .site-footer, #site-header")) section.inert = active;
    orbitToggleBtn.focus({ preventScroll: true });
  }
  studioStage?.classList.toggle("is-orbit-active", active);
  document.body.classList.toggle("is-orbit-mode", active);
  studio?.setFreeOrbitMode(active);
}

orbitToggleBtn?.addEventListener("click", () => {
  setFreeOrbitUI(!isFreeOrbitActive);
});

function updateScrollState() {
  if (isFreeOrbitActive && Math.abs(window.scrollY - orbitEntryScrollY) > 6) {
    setFreeOrbitUI(false);
  }

  const maxScroll = Math.max(
    document.documentElement.scrollHeight - window.innerHeight,
    1
  );
  const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  if (progressBar) {
    progressBar.style.width = `${(progress * 100).toFixed(2)}%`;
  }
  const stops = [0, 0.34, 0.68, 1];
  const y = Math.max(0, window.scrollY);
  const edges = sceneAnchors.map(el => el.getBoundingClientRect().top + window.scrollY);
  if (window.innerWidth <= 820) {
    const rise = Math.min(y, Math.max(0, edges[1] - y) * 0.75);
    studioStage.style.setProperty("--rise", -rise + "px");
  }
  const index = Math.min(2, Math.max(0, edges.findLastIndex(edge => edge <= y)));
  const ratio = (y - edges[index]) / Math.max(1, edges[index + 1] - edges[index]);
  studio?.setScrollProgress(stops[index] + (stops[index + 1] - stops[index]) * ratio);
}

window.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", updateScrollState, { passive: true });
window.addEventListener("pagehide", event => { if (!event.persisted) studio?.dispose(); });
function measurePoster() {
  const box = heroFrame.getBoundingClientRect();
  const x = box.left + box.width * 0.5;
  const y = box.top + window.scrollY + box.height * 0.5;
  sceneAnchors[0].style.setProperty("--scene-bottom", box.bottom + window.scrollY + "px");
  studioStage.style.setProperty("--cx", x + "px");
  studioStage.style.setProperty("--cy", y + "px");
  studioStage.style.setProperty("--poster", Math.min(box.width * 1.12, box.height * 1.75) + "px");
  studioStage.style.setProperty("--fade-stop", (window.innerHeight - box.bottom - window.scrollY - 28) + "px");
}
new ResizeObserver(measurePoster).observe(heroFrame);
window.addEventListener("resize", measurePoster);
measurePoster();
updateScrollState();

// Active navigation link highlighting & exit Free Orbit on anchor jump
const navLinks = [...document.querySelectorAll(".primary-nav__link")];
navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    if (isFreeOrbitActive) setFreeOrbitUI(false);
  });
});

const trackedSections = ["safety", "routes", "fleet", "terms"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

const navObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const targetHref = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === targetHref);
        });
      }
    }
  },
  { rootMargin: "-35% 0px -45% 0px", threshold: 0.05 }
);
trackedSections.forEach((sec) => navObserver.observe(sec));

// Auto-hide bottom #studio-hud when reading #fleet, #terms, or .site-footer
const hudHideTargets = [
  document.getElementById("fleet"),
  document.getElementById("terms"),
  document.querySelector(".site-footer")
].filter(Boolean);

if (studioHud && hudHideTargets.length > 0) {
  const visibleLowerSections = new Set();
  const hudDockObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleLowerSections.add(entry.target);
        } else {
          visibleLowerSections.delete(entry.target);
        }
      }
      const shouldHideHud = visibleLowerSections.size > 0;
      studioHud.classList.toggle("is-docked-hidden", shouldHideHud);
      studio?.setStageVisible(!shouldHideHud);
      if (shouldHideHud && isFreeOrbitActive) {
        setFreeOrbitUI(false);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.04 }
  );
  hudHideTargets.forEach((el) => hudDockObserver.observe(el));
}

// ---------------------------------------------------------------------------
// 2. Studio HUD Controls (Paint Swatches & Laserlight LED Toggle)
// ---------------------------------------------------------------------------
const swatchButtons = [...document.querySelectorAll(".paint-swatch")];

function activatePaintPreset(presetKey) {
  studio?.setPaintFinish(presetKey);
  swatchButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.paint === presetKey);
    btn.setAttribute("aria-pressed", String(btn.dataset.paint === presetKey));
  });
}

swatchButtons.forEach((btn) => {
  btn.setAttribute("aria-pressed", String(btn.classList.contains("is-active")));
  btn.addEventListener("click", () => {
    activatePaintPreset(btn.dataset.paint);
  });
});

const headlightsBtn = document.getElementById("toggle-headlights-btn");
if (headlightsBtn) {
  headlightsBtn.addEventListener("click", () => {
    const nextState = headlightsBtn.getAttribute("aria-pressed") !== "true";
    headlightsBtn.setAttribute("aria-pressed", String(nextState));
    headlightsBtn.title = nextState ? "Farları kapat" : "Farları aç";
    studio?.setHeadlights(nextState);
  });
}

// Mobile navigation
const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const mobileNavDrawer = document.getElementById("mobile-nav-drawer");

function setMobileMenu(open) {
  mobileNavDrawer.hidden = !open;
  mobileMenuBtn.setAttribute("aria-expanded", String(open));
  mobileMenuBtn.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
}

mobileMenuBtn.addEventListener("click", () => setMobileMenu(mobileNavDrawer.hidden));
document.addEventListener("click", (event) => {
  if (!mobileNavDrawer.hidden && !mobileMenuBtn.contains(event.target)) setMobileMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!mobileNavDrawer.hidden && !mobileNavDrawer.contains(event.target) &&
      !mobileMenuBtn.contains(event.target)) setMobileMenu(false);
});
window.addEventListener("resize", () => {
  if (!mobileNavDrawer.hidden && !mobileMenuBtn.getClientRects().length) setMobileMenu(false);
});

// ---------------------------------------------------------------------------
// 3. Calendar fields and accessible selectors
// ---------------------------------------------------------------------------
const quickForm = document.getElementById("quick-book-form");
const qbCategory = document.getElementById("qb-category");
const qbPickupDate = document.getElementById("qb-pickup-date");
const qbReturnDate = document.getElementById("qb-return-date");
const bmPickupDate = document.getElementById("bm-pickup-date");
const bmReturnDate = document.getElementById("bm-return-date");

function syncDates(pickup, dropoff, adjust = false) {
  pickup.min = firstPickupDay();
  pickup.max = "9999-12-30";
  dropoff.max = "9999-12-31";
  const start = pickup.validity.valid && pickup.value ? pickup.value : pickup.min;
  dropoff.min = addDays(start, 1);
  if (adjust && pickup.validity.valid && dropoff.value && dropoff.value < dropoff.min) {
    dropoff.value = dropoff.min;
  }
  return pickup.validity.valid && dropoff.validity.valid
    ? rentalDays(pickup.value, dropoff.value)
    : 0;
}

function resetQuickDates() {
  qbPickupDate.value = firstPickupDay();
  qbReturnDate.value = addDays(qbPickupDate.value, 3);
  syncDates(qbPickupDate, qbReturnDate);
}

resetQuickDates();
qbPickupDate.addEventListener("input", () => syncDates(qbPickupDate, qbReturnDate, true));
bmPickupDate.addEventListener("input", () => syncDates(bmPickupDate, bmReturnDate, true));

function selectTab(buttons, selected) {
  for (const button of buttons) {
    const active = button === selected;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
  }
}

function setupTabs(buttons, panel, onSelect, vertical = false) {
  if (!buttons.length || !panel) return;
  panel.setAttribute("role", "tabpanel");
  if (vertical) buttons[0].parentElement.setAttribute("aria-orientation", "vertical");
  const active = buttons.find((button) => button.classList.contains("is-active")) || buttons[0];
  selectTab(buttons, active);
  panel.setAttribute("aria-labelledby", active.id);

  buttons.forEach((button, index) => {
    button.setAttribute("aria-controls", panel.id);
    button.addEventListener("click", () => {
      selectTab(buttons, button);
      panel.setAttribute("aria-labelledby", button.id);
      onSelect(button);
    });
    button.addEventListener("keydown", (event) => {
      const previous = vertical ? "ArrowUp" : "ArrowLeft";
      const next = vertical ? "ArrowDown" : "ArrowRight";
      let target;
      if (event.key === previous) target = (index + buttons.length - 1) % buttons.length;
      else if (event.key === next) target = (index + 1) % buttons.length;
      else if (event.key === "Home") target = 0;
      else if (event.key === "End") target = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[target].focus();
      buttons[target].click();
    });
  });
}

// ---------------------------------------------------------------------------
// 4. Türkiye Road Atlas Interactive Selector
// ---------------------------------------------------------------------------
let activeRouteKey = "alacati";
const routeButtons = [...document.querySelectorAll(".route-option")];
const elRouteCode = document.getElementById("active-route-code");
const elRouteDistance = document.getElementById("active-route-distance");
const elRouteStory = document.getElementById("active-route-story");
const elRouteVehicle = document.getElementById("active-route-vehicle");
const bookActiveRouteBtn = document.getElementById("book-active-route-btn");

function selectRoute(routeKey, repaint = true) {
  const route = CURATED_ROUTES[routeKey];
  if (!route) return;
  activeRouteKey = routeKey;

  if (elRouteCode) elRouteCode.textContent = route.code;
  if (elRouteDistance) elRouteDistance.textContent = route.distance;
  if (elRouteStory) elRouteStory.textContent = route.story;
  if (elRouteVehicle) elRouteVehicle.textContent = route.vehicleName;

  elRouteCode.dataset.edit = "route." + routeKey + ".code";
  elRouteDistance.dataset.edit = "route." + routeKey + ".distance";
  elRouteStory.dataset.edit = "route." + routeKey + ".story";
  const image = document.querySelector(".atlas-visual img");
  image.src = route.image || "assets/hero-road.webp";
  image.alt = route.code;
  image.dataset.image = "route." + routeKey;
  if (repaint) activatePaintPreset(route.paintPreset);
}

const routePanel = document.querySelector(".atlas-visual");
routePanel.id = "route-panel";
routePanel.setAttribute("aria-live", "polite");
setupTabs(routeButtons, routePanel, (button) => selectRoute(button.dataset.route), true);

bookActiveRouteBtn?.addEventListener("click", () => {
  const route = CURATED_ROUTES[activeRouteKey];
  if (!route) return;
  syncDates(qbPickupDate, qbReturnDate);
  const start = qbPickupDate.validity.valid ? qbPickupDate.value : firstPickupDay();
  openBookingModal({
    vehicleId: route.vehicleId,
    pickup: route.pickup,
    dropoff: route.dropoff,
    pickupDate: start,
    returnDate: addDays(start, route.days)
  }, bookActiveRouteBtn);
});

// ---------------------------------------------------------------------------
// 5. Fleet Atelier Rendering, Category Filtering & Spec Inspection Drawer
// ---------------------------------------------------------------------------
let activeSearch = null;
let inspectedVehicle = FLEET_VEHICLES[0];
let lastFocusedElement = null;

const fleetGrid = document.getElementById("fleet-grid");
const filterChips = [...document.querySelectorAll(".filter-chip")];
const searchSummary = document.getElementById("fleet-search-summary");

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function vehicleImage(value) {
  return /^(?:assets\/|\/media\/)[\w-]+\.webp$/i.test(value) ? value : "assets/bmw-m4.webp";
}

function categoryName(vehicle) {
  return vehicle.categoryLabel ||
    filterChips.find((chip) => chip.dataset.filter === vehicle.category)?.textContent.trim() || "";
}

function studioCard() {
  return `
    <article class="glass-card fleet-card fleet-card--studio" data-vehicle-id="bmw-m4-competition">
      <div class="fleet-card__media">
        <img src="assets/bmw-m4.webp" alt="Mat siyah BMW M4 Competition" loading="lazy" decoding="async" />
        <span class="fleet-card__tag">3D Vitrin</span>
      </div>
      <div class="fleet-card__body">
        <div class="fleet-card__head">
          <div>
            <h3>BMW M4 Competition</h3>
            <p>Rengini seçin, her açıdan inceleyin.</p>
          </div>
        </div>
        <div class="fleet-card__actions">
          <button type="button" class="btn btn--volt btn--sm" id="fleet-studio-btn">${studio ? "360° incele" : "Vitrine dön"}</button>
        </div>
      </div>
    </article>
  `;
}

function renderFleet(filter = "all") {
  if (!fleetGrid) return;

  const list =
    filter === "all"
      ? FLEET_VEHICLES
      : FLEET_VEHICLES.filter((v) => v.category === filter);

  fleetGrid.innerHTML = list
    .map((vehicle) => {
      const id = escapeHtml(vehicle.id);
      const name = escapeHtml(vehicle.name);
      const total = activeSearch
        ? `<span class="fleet-card__total">${escapeHtml(activeSearch.days)} gün · ${escapeHtml(formatTL(vehicle.dailyRate * activeSearch.days))}</span>`
        : "";
      const pillsHtml = vehicle.pills
        .map((pill) => `<span class="fleet-spec-pill">${escapeHtml(pill)}</span>`)
        .join("");

      return `
        <article class="glass-card fleet-card" data-vehicle-id="${id}">
          <div class="fleet-card__media">
            <img src="${escapeHtml(vehicleImage(vehicle.image))}" alt="${name}" loading="lazy" decoding="async" />
            <span class="fleet-card__tag">${escapeHtml(categoryName(vehicle))}</span>
            ${vehicle.routeTag ? `<span class="fleet-card__route">${escapeHtml(vehicle.routeTag)}</span>` : ""}
          </div>
          <div class="fleet-card__body">
            <div class="fleet-card__head">
              <div>
                <h3>${name}</h3>
                <p>${escapeHtml(vehicle.subtitle)}</p>
              </div>
              <div class="fleet-card__price">
                <strong>${escapeHtml(formatTL(vehicle.dailyRate))}</strong>
                <small>/ gün</small>
              </div>
            </div>
            ${total}
            ${pillsHtml ? `<div class="fleet-card__specs">${pillsHtml}</div>` : ""}
            <div class="fleet-card__actions">
              <button
                type="button"
                class="btn btn--glass btn--sm js-inspect-btn"
                id="inspect-${id}"
                aria-label="Teknik detay, ${name}"
                aria-haspopup="dialog"
                data-vehicle-id="${id}"
              >
                Teknik Detay
              </button>
              <button
                type="button"
                class="btn btn--volt btn--sm js-book-vehicle-btn"
                id="book-${id}"
                aria-label="Planla, ${name}"
                aria-haspopup="dialog"
                data-vehicle-id="${id}"
              >
                Planla
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  if (list.length === 0) {
    fleetGrid.textContent = "Bu sınıfta henüz araç yok. Diğer sınıflara göz atın.";
  }
  if (!activeSearch && filter === "all") fleetGrid.insertAdjacentHTML("beforeend", studioCard());
}

setupTabs(filterChips, fleetGrid, (chip) => {
  qbCategory.value = chip.dataset.filter;
  renderFleet(chip.dataset.filter);
});

fleetGrid?.addEventListener("click", (event) => {
  if (event.target.closest("#fleet-studio-btn")) {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (studioStage?.classList.contains("is-ready")) {
      setFreeOrbitUI(true);
      orbitToggleBtn?.focus({ preventScroll: true });
    } else {
      document.getElementById("brand-home-link")?.focus({ preventScroll: true });
    }
    return;
  }
  const inspectBtn = event.target.closest(".js-inspect-btn");
  if (inspectBtn) {
    openSpecDrawer(inspectBtn.dataset.vehicleId, inspectBtn);
    return;
  }
  const bookBtn = event.target.closest(".js-book-vehicle-btn");
  if (bookBtn) {
    openBookingModal({ vehicleId: bookBtn.dataset.vehicleId }, bookBtn);
  }
});

// Spec Inspection Drawer Logic
const specDrawer = document.getElementById("spec-drawer");
const specBackdrop = document.getElementById("spec-drawer-backdrop");
const closeSpecBtn = document.getElementById("close-spec-drawer-btn");
const specSync3dBtn = document.getElementById("spec-sync-3d-btn");
const specBookNowBtn = document.getElementById("spec-book-now-btn");

function openSpecDrawer(vehicleId, triggerEl = null) {
  const vehicle = FLEET_VEHICLES.find((v) => v.id === vehicleId) || FLEET_VEHICLES[0];
  inspectedVehicle = vehicle;
  lastFocusedElement = triggerEl || document.activeElement;

  document.getElementById("spec-drawer-category").textContent = categoryName(vehicle);
  document.getElementById("spec-drawer-title").textContent = vehicle.name;
  const img = document.getElementById("spec-drawer-image");
  img.src = vehicleImage(vehicle.image);
  img.alt = vehicle.name;
  document.getElementById("spec-drawer-rate").textContent = `${formatTL(vehicle.dailyRate)} / gün`;
  document.getElementById("spec-drawer-summary").textContent = vehicle.summary;

  const metrics = document.getElementById("spec-drawer-metrics");
  metrics.hidden = !vehicle.metrics.length;
  metrics.replaceChildren(...vehicle.metrics.map((metric) => {
    const item = document.createElement("div");
    item.className = "telemetry-item";
    const label = document.createElement("span");
    label.textContent = metric.label;
    const value = document.createElement("strong");
    value.textContent = metric.value;
    item.append(label, value);
    return item;
  }));
  const features = document.getElementById("spec-drawer-features");
  features.parentElement.hidden = !vehicle.features.length;
  features.replaceChildren(...vehicle.features.map((feature) => {
    const item = document.createElement("li");
    item.textContent = feature;
    return item;
  }));

  activatePaintPreset(vehicle.paintPreset);

  specBackdrop.hidden = false;
  specDrawer.hidden = false;
  specDrawer.querySelector(".side-drawer__body").scrollTop = 0;
  setDialogOpen(true);
  closeSpecBtn?.focus();
}

function closeSpecDrawer() {
  if (!specDrawer || specDrawer.hidden) return;
  specDrawer.hidden = true;
  specBackdrop.hidden = true;
  setDialogOpen(false);
  lastFocusedElement?.focus({ preventScroll: true });
}

closeSpecBtn?.addEventListener("click", closeSpecDrawer);
specBackdrop?.addEventListener("click", closeSpecDrawer);

specSync3dBtn?.addEventListener("click", () => {
  activatePaintPreset(inspectedVehicle.paintPreset);
  closeSpecDrawer();
  window.scrollTo({ top: 0 });
  document.getElementById("brand-home-link")?.focus({ preventScroll: true });
});

specBookNowBtn?.addEventListener("click", () => {
  closeSpecDrawer();
  openBookingModal({ vehicleId: inspectedVehicle.id }, lastFocusedElement);
});

// ---------------------------------------------------------------------------
// 6. Interactive VIP Concierge Booking Modal & Live Rate Calculator
// ---------------------------------------------------------------------------
const bookingModal = document.getElementById("booking-modal");
const bookingBackdrop = document.getElementById("booking-modal-backdrop");
const closeBookingBtn = document.getElementById("close-booking-modal-btn");
const bookingForm = document.getElementById("booking-modal-form");
const bookingConfirmation = document.getElementById("booking-confirmation");
const bmVehicleSelect = document.getElementById("bm-vehicle");
const bmPickupSelect = document.getElementById("bm-pickup");
const bmDropoffSelect = document.getElementById("bm-dropoff");
const addonKasko = document.getElementById("addon-kasko");
const addonDriver = document.getElementById("addon-driver");
const bmDurationLabel = document.getElementById("bm-duration-label");
const bmTotalPrice = document.getElementById("bm-total-price");

function populateVehicleOptions() {
  bmVehicleSelect.replaceChildren(...FLEET_VEHICLES.map(
    (v) => new Option(`${v.name} — ${formatTL(v.dailyRate)}/gün`, v.id)
  ));
}

const flightCode = document.getElementById("bm-flight");
const summaryText = document.getElementById("confirm-details");
const summaryHeading = document.getElementById("confirm-heading");
const backgroundElements = document.querySelectorAll(
  "#site-header, #studio-stage, #studio-hud, main, .site-footer"
);

function setDialogOpen(open) {
  if (open) setMobileMenu(false);
  document.body.classList.toggle("is-modal-open", open);
  backgroundElements.forEach((element) => { element.inert = open; });
}

function recalculateBookingQuote() {
  const days = syncDates(bmPickupDate, bmReturnDate);
  const vehicle = FLEET_VEHICLES.find((item) => item.id === bmVehicleSelect.value);
  if (!days || !vehicle) {
    bmDurationLabel.textContent = "Geçerli bir araç ve tarih aralığı seçin.";
    bmTotalPrice.textContent = "—";
    return null;
  }
  const extras = [addonKasko, addonDriver]
    .filter((input) => input.checked)
    .map((input) => ({
      label: input.closest("label").querySelector("strong").textContent.trim(),
      rate: Number(input.value)
    }));
  const quote = calculateQuote(vehicle, days, extras);
  bmDurationLabel.textContent = `${days} gün × ${formatTL(vehicle.dailyRate)}` +
    (extras.length ? ` + ${formatTL(quote.total - quote.base)} ek hizmet` : "");
  bmTotalPrice.textContent = formatTL(quote.total);
  return { vehicle, days, ...quote };
}

bookingForm.addEventListener("input", recalculateBookingQuote);

function quickSelection() {
  return {
    pickup: document.getElementById("qb-pickup").value,
    dropoff: document.getElementById("qb-dropoff").value,
    pickupDate: qbPickupDate.value,
    returnDate: qbReturnDate.value
  };
}

function openBookingModal(prefill = {}, triggerEl = null) {
  lastFocusedElement = triggerEl || document.activeElement;
  const selection = { ...(activeSearch || quickSelection()), ...prefill };
  const chosen = FLEET_VEHICLES.find((vehicle) => vehicle.id === selection.vehicleId) ||
    FLEET_VEHICLES.find((vehicle) => vehicle.category === qbCategory.value) ||
    FLEET_VEHICLES[0];

  bookingForm.reset();
  bookingForm.hidden = false;
  bookingConfirmation.hidden = true;
  bmVehicleSelect.value = chosen.id;
  bmPickupSelect.value = selection.pickup;
  bmDropoffSelect.value = selection.dropoff;
  bmPickupDate.value = selection.pickupDate;
  bmReturnDate.value = selection.returnDate;
  activatePaintPreset(chosen.paintPreset);
  recalculateBookingQuote();

  bookingBackdrop.hidden = false;
  bookingModal.hidden = false;
  bookingModal.scrollTop = 0;
  setDialogOpen(true);
  closeBookingBtn.focus({ preventScroll: true });
}

function closeBookingModal() {
  if (bookingModal.hidden) return;
  bookingModal.hidden = true;
  bookingBackdrop.hidden = true;
  bookingForm.reset();
  summaryText.textContent = "";
  setDialogOpen(false);
  lastFocusedElement?.focus({ preventScroll: true });
}

closeBookingBtn.addEventListener("click", closeBookingModal);
bookingBackdrop.addEventListener("click", closeBookingModal);
document.getElementById("confirm-done-btn").addEventListener("click", closeBookingModal);

document.getElementById("header-book-btn")?.addEventListener("click", (event) => {
  openBookingModal(quickSelection(), event.currentTarget);
});

document.getElementById("hero-concierge-btn")?.addEventListener("click", (event) => {
  openBookingModal(quickSelection(), event.currentTarget);
  flightCode?.focus();
});

function updateSearchSummary() {
  searchSummary.hidden = !activeSearch;
  searchSummary.replaceChildren();
  if (!activeSearch) return;
  const { pickup, dropoff, pickupDate, returnDate, days } = activeSearch;
  const text = document.createElement("span");
  text.textContent = `${pickup} → ${dropoff} · ${formatDate(pickupDate)} – ${formatDate(returnDate)} · ${days} gün`;
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "fleet-reset";
  reset.textContent = "Aramayı sıfırla";
  reset.addEventListener("click", () => {
    activeSearch = null;
    quickForm.reset();
    resetQuickDates();
    updateSearchSummary();
    const all = document.getElementById("filter-all");
    all.click();
    all.focus({ preventScroll: true });
  });
  searchSummary.append(text, reset);
}

quickForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const days = syncDates(qbPickupDate, qbReturnDate);
  if (!quickForm.reportValidity() || !days) return;
  activeSearch = { ...quickSelection(), days };
  updateSearchSummary();
  const chip = filterChips.find((button) => button.dataset.filter === qbCategory.value);
  chip.click();
  chip.focus({ preventScroll: true });
  document.getElementById("fleet").scrollIntoView({ block: "start" });
});

// The plan stays in this tab. No request is sent to a reservation service.
bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const quote = recalculateBookingQuote();
  if (!bookingForm.reportValidity() || !quote) return;
  const { vehicle, days, base, extras, total } = quote;
  const flight = flightCode?.value.trim().toUpperCase();
  summaryText.textContent = [
    vehicle.name,
    `Alış · ${formatDate(bmPickupDate.value)} · ${bmPickupSelect.value}`,
    `İade · ${formatDate(bmReturnDate.value)} · ${bmDropoffSelect.value}`,
    ...(flight ? [`Uçuş · ${flight}`] : []),
    "",
    `${days} gün × ${formatTL(vehicle.dailyRate)} = ${formatTL(base)}`,
    ...extras.map((item) => `${item.label} · ${formatTL(item.subtotal)}`),
    `Tahmini toplam · ${formatTL(total)}`
  ].join("\n");

  bookingForm.hidden = true;
  bookingConfirmation.hidden = false;
  bookingModal.scrollTop = 0;
  summaryHeading.tabIndex = -1;
  summaryHeading.focus({ preventScroll: true });
});

document.getElementById("confirm-edit-btn").addEventListener("click", () => {
  bookingConfirmation.hidden = true;
  bookingForm.hidden = false;
  bookingModal.scrollTop = 0;
  bmVehicleSelect.focus({ preventScroll: true });
});

document.getElementById("confirm-download-btn").addEventListener("click", () => {
  const plan = [
    "Proto Rent A Car · Kiralama özeti",
    "Bu plan taslaktır. Rezervasyon yapılmadı.",
    "",
    summaryText.textContent
  ].join("\n");
  const blob = new Blob(["\uFEFF", plan], { type: "text/plain;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `proto-kiralama-${bmPickupDate.value}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

window.addEventListener("keydown", (event) => {
  if (event.defaultPrevented) return;
  const dialog = !bookingModal.hidden ? bookingModal : !specDrawer.hidden ? specDrawer : null;
  if (event.key === "Tab" && dialog) {
    const controls = [...dialog.querySelectorAll("button:enabled, input:enabled, select:enabled, a[href]")]
      .filter((element) => element.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  if (event.key !== "Escape") return;
  if (dialog === bookingModal) closeBookingModal();
  else if (dialog === specDrawer) closeSpecDrawer();
  else if (!mobileNavDrawer.hidden) {
    setMobileMenu(false);
    mobileMenuBtn.focus();
  } else if (isFreeOrbitActive) setFreeOrbitUI(false);
});

// The preview runs the public view, including its actual prices and route data.
markContent();
function displayContent(content) {
  if (content) applyContent(content);
  const previous = bmVehicleSelect.value;
  populateVehicleOptions();
  if (FLEET_VEHICLES.some(vehicle => vehicle.id === previous)) bmVehicleSelect.value = previous;
  selectRoute(activeRouteKey, false);
  renderFleet(document.querySelector(".filter-chip.is-active")?.dataset.filter);
  if (!bookingModal.hidden) recalculateBookingQuote();
  updateScrollState();
}
const publishedContent = await loadingContent;
displayContent(publishedContent);
if (!publishedContent) {
  const warning = document.createElement("div");
  warning.className = "content-warning";
  warning.setAttribute("role", "alert");
  warning.textContent = "Güncel araç ve fiyat bilgilerine ulaşılamadı. ";
  const retry = document.createElement("button");
  retry.textContent = "Yeniden dene";
  retry.onclick = () => location.reload();
  warning.append(retry);
  document.body.append(warning);
}
startStudio();
if (window.parent !== window && new URLSearchParams(location.search).has("editor")) {
  window.protoPreview = {displayContent};
  window.dispatchEvent(new Event("proto-ready"));
}
