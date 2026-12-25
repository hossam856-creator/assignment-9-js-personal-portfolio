// ^ Write your JavaScript code here 
// ok 👍

"use strict";

/* ==========================================================================
   Helpers
   ========================================================================== */
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

// localStorage wrappers (don't crash if storage is blocked)
const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

const rootEl = document.documentElement;
const bodyEl = document.body;

/* ==========================================================================
   1) Active link in the Navbar while scrolling
   ========================================================================== */
const header = $("#header");
const navLinks = $$(".nav-links a[href^='#']");

// every nav link points to a section -> collect those sections
const navSections = navLinks
  .map((link) => ({ link, section: $(link.getAttribute("href")) }))
  .filter((item) => item.section);

function setActiveLink() {
  // a section becomes "current" once its top passes just under the fixed navbar
  const offset = header.offsetHeight + 120;
  const scrollPos = window.scrollY + offset;

  let current = navSections[0];
  for (const item of navSections) {
    if (item.section.offsetTop <= scrollPos) current = item;
  }

  // reached the very bottom of the page -> highlight the last link
  const atBottom =
    window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
  if (atBottom) current = navSections[navSections.length - 1];

  navSections.forEach(({ link }) => {
    const isActive = link === current.link;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

/* ==========================================================================
   2) Dark / Light theme switch
   - dark mode  => add the `dark` class to the <html> tag
   - light mode => remove it
   ========================================================================== */
const themeToggleBtn = $("#theme-toggle-button");

function applyTheme(theme) {
  const isDark = theme === "dark";
  rootEl.classList.toggle("dark", isDark);
  themeToggleBtn.setAttribute("aria-pressed", String(isDark));
}

themeToggleBtn.addEventListener("click", () => {
  const next = rootEl.classList.contains("dark") ? "light" : "dark";
  applyTheme(next);
  storage.set("theme", next);
});

applyTheme(storage.get("theme") || (rootEl.classList.contains("dark") ? "dark" : "light"));

/* ==========================================================================
   3) Portfolio filters (Navs & Tabs without Bootstrap)
   ========================================================================== */
const filterBtns = $$(".portfolio-filter");
const portfolioItems = $$(".portfolio-item");

// classes that differ between the active tab and the inactive ones
const ACTIVE_FILTER_CLASSES = [
  "bg-linear-to-r",
  "from-primary",
  "to-secondary",
  "text-white",
  "hover:shadow-lg",
  "hover:shadow-primary/50",
];
const INACTIVE_FILTER_CLASSES = [
  "bg-white",
  "dark:bg-slate-800",
  "text-slate-600",
  "dark:text-slate-300",
  "hover:bg-slate-100",
  "dark:hover:bg-slate-700",
  "border",
  "border-slate-300",
  "dark:border-slate-700",
];

function setActiveFilter(activeBtn) {
  filterBtns.forEach((btn) => {
    const isActive = btn === activeBtn;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
    btn.classList.remove(...(isActive ? INACTIVE_FILTER_CLASSES : ACTIVE_FILTER_CLASSES));
    btn.classList.add(...(isActive ? ACTIVE_FILTER_CLASSES : INACTIVE_FILTER_CLASSES));
  });
}

function filterPortfolio(category) {
  portfolioItems.forEach((item) => {
    const match = category === "all" || item.dataset.category === category;
    item.classList.toggle("hidden", !match);

    if (match) {
      // small fade-in so the change doesn't feel abrupt
      item.animate(
        [
          { opacity: 0, transform: "scale(0.95)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 350, easing: "ease-out" },
      );
    }
  });
}

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveFilter(btn);
    filterPortfolio(btn.dataset.filter);
  });
});

/* ==========================================================================
   4) Testimonials carousel
   ========================================================================== */
const carousel = $("#testimonials-carousel");
const cards = $$(".testimonial-card", carousel);
const nextBtn = $("#next-testimonial");
const prevBtn = $("#prev-testimonial");
const indicators = $$(".carousel-indicator");

let currentIndex = 0;

// how many cards are visible at once (1 / 2 / 3 depending on screen width)
function getVisibleCount() {
  const viewportWidth = carousel.parentElement.clientWidth;
  return Math.max(1, Math.round(viewportWidth / cards[0].offsetWidth));
}

function getMaxIndex() {
  return Math.max(0, cards.length - getVisibleCount());
}

function updateCarousel() {
  const maxIndex = getMaxIndex();
  currentIndex = Math.min(Math.max(currentIndex, 0), maxIndex);

  // page is RTL, so the cards flow from right to left -> positive translateX
  const direction = document.dir === "rtl" || rootEl.dir === "rtl" ? 1 : -1;
  const cardWidth = cards[0].offsetWidth;
  carousel.style.transform = `translateX(${direction * currentIndex * cardWidth}px)`;

  indicators.forEach((dot, i) => {
    // show only as many dots as there are real "positions"
    dot.classList.toggle("hidden", i > maxIndex);

    // the HTML has only 4 dots; on small screens there can be more positions
    const isActive = i === Math.min(currentIndex, indicators.length - 1);
    dot.setAttribute("aria-selected", String(isActive));
    dot.classList.toggle("bg-accent", isActive);
    dot.classList.toggle("bg-slate-400", !isActive);
    dot.classList.toggle("dark:bg-slate-600", !isActive);
  });
}

function nextSlide() {
  // loop back to the first one after the last one
  currentIndex = currentIndex >= getMaxIndex() ? 0 : currentIndex + 1;
  updateCarousel();
}

function prevSlide() {
  currentIndex = currentIndex <= 0 ? getMaxIndex() : currentIndex - 1;
  updateCarousel();
}

nextBtn.addEventListener("click", nextSlide);
prevBtn.addEventListener("click", prevSlide);

indicators.forEach((dot) => {
  dot.addEventListener("click", () => {
    currentIndex = Number(dot.dataset.index);
    updateCarousel();
  });
});

// recalculate when the screen size changes (cards per view changes)
window.addEventListener("resize", updateCarousel);
updateCarousel();

/* ==========================================================================
   5) Settings sidebar (Customize template): fonts + theme colors
   ========================================================================== */
const settingsToggle = $("#settings-toggle");
const settingsSidebar = $("#settings-sidebar");
const closeSettingsBtn = $("#close-settings");
const resetSettingsBtn = $("#reset-settings");
const fontOptions = $$(".font-option");
const colorsGrid = $("#theme-colors-grid");

const SIDEBAR_WIDTH = "20rem"; // w-80

function openSettings() {
  settingsSidebar.classList.remove("translate-x-full");
  settingsSidebar.setAttribute("aria-hidden", "false");
  settingsToggle.setAttribute("aria-expanded", "true");
  settingsToggle.style.right = SIDEBAR_WIDTH; // keep the gear button next to the sidebar
}

function closeSettings() {
  settingsSidebar.classList.add("translate-x-full");
  settingsSidebar.setAttribute("aria-hidden", "true");
  settingsToggle.setAttribute("aria-expanded", "false");
  settingsToggle.style.right = "0";
}

function isSettingsOpen() {
  return !settingsSidebar.classList.contains("translate-x-full");
}

settingsToggle.addEventListener("click", () => {
  isSettingsOpen() ? closeSettings() : openSettings();
});
closeSettingsBtn.addEventListener("click", closeSettings);

// close with Esc or by clicking outside the sidebar
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isSettingsOpen()) closeSettings();
});
document.addEventListener("click", (e) => {
  if (
    isSettingsOpen() &&
    !settingsSidebar.contains(e.target) &&
    !settingsToggle.contains(e.target)
  ) {
    closeSettings();
  }
});

/* ---------- Fonts ---------- */
const FONT_CLASSES = ["font-alexandria", "font-tajawal", "font-cairo"];
const DEFAULT_FONT = "tajawal";

function applyFont(font) {
  bodyEl.classList.remove(...FONT_CLASSES);
  bodyEl.classList.add(`font-${font}`);

  fontOptions.forEach((btn) => {
    const isActive = btn.dataset.font === font;
    btn.classList.toggle("active", isActive); // shows the check icon (group-[.active])
    btn.classList.toggle("border-primary", isActive);
    btn.setAttribute("aria-checked", String(isActive));
  });
}

fontOptions.forEach((btn) => {
  btn.addEventListener("click", () => {
    applyFont(btn.dataset.font);
    storage.set("font", btn.dataset.font);
  });
});

/* ---------- Theme colors ---------- */
const DEFAULT_COLORS = {
  name: "Indigo",
  primary: "#6366f1",
  secondary: "#8b5cf6",
  accent: "#a855f7",
};

const THEME_COLORS = [
  DEFAULT_COLORS,
  { name: "Blue", primary: "#3b82f6", secondary: "#06b6d4", accent: "#0ea5e9" },
  { name: "Emerald", primary: "#10b981", secondary: "#14b8a6", accent: "#22c55e" },
  { name: "Rose", primary: "#f43f5e", secondary: "#ec4899", accent: "#fb7185" },
  { name: "Orange", primary: "#f97316", secondary: "#f59e0b", accent: "#ef4444" },
  { name: "Purple", primary: "#9333ea", secondary: "#c026d3", accent: "#d946ef" },
  { name: "Teal", primary: "#0d9488", secondary: "#0891b2", accent: "#2dd4bf" },
  { name: "Amber", primary: "#d97706", secondary: "#ea580c", accent: "#facc15" },
];

function applyColor(color) {
  rootEl.style.setProperty("--color-primary", color.primary);
  rootEl.style.setProperty("--color-secondary", color.secondary);
  rootEl.style.setProperty("--color-accent", color.accent);

  $$(".color-option", colorsGrid).forEach((btn) => {
    const isActive = btn.dataset.color === color.name;
    btn.setAttribute("aria-checked", String(isActive));
    btn.style.outline = isActive ? `2px solid ${color.primary}` : "2px solid transparent";
  });
}

function renderColorOptions() {
  colorsGrid.setAttribute("role", "radiogroup");

  THEME_COLORS.forEach((color) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-option transition-all duration-300 hover:scale-110";
    btn.dataset.color = color.name;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", "false");
    btn.setAttribute("aria-label", `لون ${color.name}`);
    btn.title = color.name;
    btn.style.cssText = `
      height: 3rem;
      border-radius: 0.75rem;
      outline: 2px solid transparent;
      outline-offset: 2px;
      background: linear-gradient(135deg, ${color.primary}, ${color.secondary});
    `;

    btn.addEventListener("click", () => {
      applyColor(color);
      storage.set("color", color.name);
    });

    colorsGrid.appendChild(btn);
  });
}

renderColorOptions();

/* ---------- Restore saved settings / reset ---------- */
const savedFont = storage.get("font");
const savedColor = THEME_COLORS.find((c) => c.name === storage.get("color"));

applyFont(savedFont || DEFAULT_FONT);
applyColor(savedColor || DEFAULT_COLORS);

resetSettingsBtn.addEventListener("click", () => {
  ["font", "color", "theme"].forEach((key) => storage.remove(key));
  applyFont(DEFAULT_FONT);
  applyColor(DEFAULT_COLORS);
  applyTheme("dark"); // the website's default theme
});

/* ==========================================================================
   6) Scroll to top button
   ========================================================================== */
const scrollTopBtn = $("#scroll-to-top");

function toggleScrollTopBtn() {
  const show = window.scrollY > 400;
  scrollTopBtn.classList.toggle("opacity-0", !show);
  scrollTopBtn.classList.toggle("invisible", !show);
  scrollTopBtn.classList.toggle("opacity-100", show);
}

scrollTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

/* ==========================================================================
   Scroll listener (one listener for everything that depends on scrolling)
   ========================================================================== */
let ticking = false;
window.addEventListener(
  "scroll",
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      setActiveLink();
      toggleScrollTopBtn();
      ticking = false;
    });
  },
  { passive: true },
);

setActiveLink();
toggleScrollTopBtn();