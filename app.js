/* ============================================================================
   app.js — controller: shell, routing, navigation, onboarding
   ========================================================================== */
import { h, clear, icon, openModal, toast } from "./ui.js";
import { Store } from "./state.js";
import { hasKey } from "./ai.js";

import { HomeView } from "./views/home.js";
import { WriteView } from "./views/write.js";
import { IdeateView } from "./views/ideate.js";
import { CampaignView } from "./views/campaign.js";
import { ProductsView } from "./views/products.js";
import { InsightsView } from "./views/insights.js";
import { LibraryView } from "./views/library.js";
import { ProfileView } from "./views/profile.js";

const ROUTES = {
  home:     { view: HomeView,     title: "Home" },
  write:    { view: WriteView,    title: "Write" },
  ideate:   { view: IdeateView,   title: "Ideate" },
  campaign: { view: CampaignView, title: "Campaign" },
  products: { view: ProductsView, title: "Products" },
  insights: { view: InsightsView, title: "Insights" },
  library:  { view: LibraryView,  title: "Library" },
  profile:  { view: ProfileView,  title: "Studio" },
};

// bottom-bar / rail items (FAB sits in the middle on mobile)
const NAV = [
  { id: "home",     label: "Home",     icon: "home" },
  { id: "ideate",   label: "Ideas",    icon: "bulb" },
  { id: "FAB" },
  { id: "insights", label: "Insights", icon: "chart" },
  { id: "profile",  label: "Studio",   icon: "user" },
];

const app = document.getElementById("app");
let routeParams = {};

function parseHash() {
  const raw = (location.hash || "#home").replace(/^#/, "");
  const [name] = raw.split("?");
  return ROUTES[name] ? name : "home";
}

export function navigate(name, params = {}) {
  routeParams = params;
  if (parseHash() === name) render();        // same route, re-render with params
  else location.hash = name;                 // triggers hashchange → render
}

function render() {
  const name = parseHash();
  const route = ROUTES[name];

  const shell = h("div", { class: "shell" }, [
    buildHeader(name),
    h("main", { class: "content", id: "main" }),
    buildNav(name),
  ]);
  clear(app).append(shell);

  const content = shell.querySelector("#main");
  try {
    const node = route.view({ navigate, params: routeParams });
    content.append(node);
  } catch (err) {
    console.error(err);
    content.append(h("div", { class: "empty" }, [h("h3", { text: "Something glitched" }), h("p", { class: "tiny", text: String(err.message || err) })]));
  }
  routeParams = {};                          // consume one-shot params
  window.scrollTo(0, 0);
}

/* ------------------------------- header --------------------------------- */
function buildHeader(name) {
  const title = ROUTES[name].title;
  const back = name !== "home"
    ? h("button", { class: "iconbtn", "aria-label": "Home", onclick: () => navigate("home") }, icon("back"))
    : null;

  const brand = h("div", { class: "brand" }, [
    h("div", { class: "brand__word", html: `mochi<span class="brand__dot">.</span>` }),
  ]);

  return h("header", { class: "header" }, [
    back || brand,
    h("div", { class: "header__spacer" }),
    name !== "home" ? h("div", { class: "header__sub hide-mobile", text: title }) : null,
    h("button", { class: "iconbtn", "aria-label": "Search", onclick: openCommand }, icon("search")),
    h("button", { class: "iconbtn", "aria-label": "Library", onclick: () => navigate("library") }, icon("bell")),
  ]);
}

/* ------------------------------- nav ------------------------------------ */
function buildNav(active) {
  const nav = h("nav", { class: "nav" });

  // desktop brand on the rail
  nav.append(h("div", { class: "nav__brand" }, [h("div", { class: "brand__word", html: `mochi<span class="brand__dot">.</span>` })]));

  NAV.forEach((item) => {
    if (item.id === "FAB") {
      nav.append(h("button", { class: "nav__fab", "aria-label": "Create", onclick: openCreateMenu }, [icon("plus"), h("span", { class: "fab-label", text: "Create" })]));
      return;
    }
    nav.append(h("button", {
      class: "nav__item" + (active === item.id ? " is-active" : ""),
      onclick: () => navigate(item.id),
      "aria-label": item.label,
    }, [icon(item.icon), h("span", { text: item.label })]));
  });

  return nav;
}

/* --------------------------- create menu (FAB) -------------------------- */
function openCreateMenu() {
  const opts = [
    { t: "Write copy", d: "Ads, emails, social, pages", ic: "write", tint: "var(--butter-2)", go: "write" },
    { t: "Brainstorm", d: "Angles, hooks, names", ic: "bulb", tint: "var(--pink-2)", go: "ideate" },
    { t: "Plan campaign", d: "Concept → copy → SKUs", ic: "target", tint: "var(--sky-2)", go: "campaign" },
    { t: "Pick products", d: "What to feature & why", ic: "tag", tint: "var(--sage-2)", go: "products" },
    { t: "See insights", d: "The numbers, visually", ic: "chart", tint: "var(--grape-2)", go: "insights" },
  ];
  const body = h("div", { class: "stack-sm" }, opts.map((o) =>
    h("button", { class: "prod", style: { width: "100%", textAlign: "left", cursor: "pointer", gridTemplateColumns: "44px 1fr auto" }, onclick: () => { modal.close(); navigate(o.go); } }, [
      h("div", { class: "prod__emoji", style: { background: o.tint } }, icon(o.ic)),
      h("div", {}, [h("div", { class: "prod__name", text: o.t }), h("div", { class: "prod__meta", text: o.d })]),
      icon("arrow"),
    ])
  ));
  const modal = openModal({ title: "What shall we make?", body });
}

/* ------------------------- command palette ------------------------------ */
function openCommand() {
  const input = h("input", { class: "input", placeholder: "Ask mochi anything… e.g. “email for the candle launch”", autofocus: true });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
  const body = h("div", { class: "stack" }, [
    input,
    h("p", { class: "tiny", text: "I’ll take you to the right tool with your brief ready to go." }),
    h("button", { class: "btn btn--accent btn--block", onclick: submit }, [icon("send"), "Go"]),
  ]);
  const modal = openModal({ title: "Quick start", body });
  setTimeout(() => input.focus(), 50);

  function submit() {
    const q = input.value.trim();
    modal.close();
    if (!q) return;
    if (!hasKey()) { toast("Add your API key in Studio first", "err"); navigate("profile"); return; }
    const dest = route(q);
    navigate(dest.view, { prefill: q, autorun: dest.autorun });
  }
  function route(q) {
    const s = q.toLowerCase();
    const has = (...w) => w.some((x) => s.includes(x));
    if (has("campaign", "launch", "promo", "plan", "calendar")) return { view: "campaign", autorun: false };
    if (has("idea", "brainstorm", "angle", "hook", "name", "tagline", "narrative", "concept")) return { view: "ideate", autorun: true };
    if (has("which product", "feature", "sku", "bestseller", "what to sell")) return { view: "products", autorun: true };
    if (has("insight", "data", "trend", "analytics", "report", "dashboard")) return { view: "insights", autorun: false };
    return { view: "write", autorun: false };
  }
}

/* --------------------------- onboarding --------------------------------- */
function maybeOnboard() {
  const s = Store.get("settings");
  if (s.onboarded || hasKey()) return;
  const body = h("div", { class: "stack" }, [
    h("div", { class: "center" }, [
      h("div", { style: { fontSize: "44px", marginBottom: "6px" }, text: "🍡" }),
      h("p", { class: "lead", text: "I’m mochi — your creative co-pilot. I draft, brainstorm and read your data, while you stay the artist." }),
    ]),
    h("div", { class: "card card--tint tint-butter", style: { border: "none" } }, [
      h("div", { style: { fontWeight: 700, marginBottom: "6px" }, text: "Two tiny steps to start:" }),
      h("div", { class: "tiny", html: "1 · Connect a brain (your Anthropic or OpenAI key)<br>2 · Tell me your brand voice" }),
    ]),
    h("button", { class: "btn btn--accent btn--block", onclick: () => { modal.close(); navigate("profile", { focus: "ai" }); } }, [icon("key"), "Connect & set up"]),
    h("button", { class: "btn btn--ghost btn--block", onclick: () => { Store.patch("settings", { onboarded: true }); modal.close(); } }, ["I’ll explore first"]),
  ]);
  const modal = openModal({ title: "Hello~ 👋", body });
}

/* ------------------------------- boot ----------------------------------- */
window.addEventListener("hashchange", render);

function boot() {
  // hide splash
  const bootEl = document.getElementById("boot");
  if (bootEl) { bootEl.classList.add("hide"); setTimeout(() => bootEl.remove(), 450); }
  render();
  setTimeout(maybeOnboard, 600);

  // register service worker for offline/installable PWA
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
