/* ============================================================================
   state.js — tiny reactive store backed by localStorage
   ----------------------------------------------------------------------------
   Everything the app remembers lives here: your brand voice, product catalog,
   saved work ("library"), and AI settings. Nothing leaves your browser.
   EDIT ME: change the seed catalog / brand defaults below to match your business.
   ========================================================================== */

const KEY = "mochi.v1";

const defaults = {
  // —— Your brand voice. The AI uses this on every generation so copy sounds
  //    like YOU, not generic AI. Fully editable in Settings.
  brand: {
    name: "Your Brand",
    oneLiner: "We make everyday things people love.",
    audience: "Busy, design-minded shoppers aged 25–40.",
    voice: ["warm", "witty", "confident"],     // tone words
    avoidWords: "synergy, unlock, game-changer, revolutionary, leverage",
    notes: "Short sentences. A wink of humour. Never pushy. UK spelling.",
  },

  settings: {
    provider: "anthropic",                      // "anthropic" | "openai"
    apiKey: "",                                 // YOUR key, stored locally only
    model: "claude-sonnet-4-20250514",          // editable — see README for current names
    baseUrl: "https://api.openai.com/v1",       // used only for the openai-compatible provider
    creativity: 0.8,                            // 0–1 → temperature
    onboarded: false,
  },

  // —— Sample catalog so the app is fully explorable before you add real data.
  catalog: [
    { id: "p1", emoji: "🧴", name: "Glow Serum",        category: "Skincare",  price: 38, margin: 72, season: "All-year", trend: 18,  units: 1240, rating: 4.8, stock: "High" },
    { id: "p2", emoji: "🕯️", name: "Calm Candle",       category: "Home",      price: 24, margin: 64, season: "Autumn",   trend: 41,  units: 880,  rating: 4.7, stock: "Low"  },
    { id: "p3", emoji: "👟", name: "Cloud Runners",     category: "Footwear",  price: 95, margin: 48, season: "Spring",   trend: 9,   units: 540,  rating: 4.6, stock: "Mid"  },
    { id: "p4", emoji: "🧦", name: "Cosy Socks 3-Pack", category: "Apparel",   price: 16, margin: 70, season: "Winter",   trend: 55,  units: 2100, rating: 4.9, stock: "High" },
    { id: "p5", emoji: "☕", name: "Morning Blend",      category: "Grocery",   price: 14, margin: 58, season: "All-year", trend: 6,   units: 3300, rating: 4.5, stock: "High" },
    { id: "p6", emoji: "🎒", name: "City Daypack",       category: "Bags",      price: 78, margin: 52, season: "All-year", trend: 23,  units: 410,  rating: 4.7, stock: "Mid"  },
    { id: "p7", emoji: "🧊", name: "Chill Bottle",       category: "Home",      price: 29, margin: 67, season: "Summer",   trend: 38,  units: 1500, rating: 4.6, stock: "High" },
    { id: "p8", emoji: "🌿", name: "Sleep Tincture",     category: "Wellness",  price: 32, margin: 75, season: "All-year", trend: 47,  units: 690,  rating: 4.8, stock: "Mid"  },
    { id: "p9", emoji: "🧶", name: "Chunky Throw",       category: "Home",      price: 64, margin: 60, season: "Winter",   trend: 33,  units: 320,  rating: 4.9, stock: "Low"  },
    { id: "p10",emoji: "💄", name: "Tinted Balm",        category: "Beauty",    price: 19, margin: 78, season: "All-year", trend: 27,  units: 1850, rating: 4.7, stock: "High" },
  ],

  library: [],   // saved generations
};

let state = load();
const subs = new Map();   // key -> Set<cb>

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(defaults);
    const parsed = JSON.parse(raw);
    // shallow-merge so new default fields appear after an update
    return {
      brand: { ...defaults.brand, ...(parsed.brand || {}) },
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      catalog: parsed.catalog || structuredClone(defaults.catalog),
      library: parsed.library || [],
    };
  } catch {
    return structuredClone(defaults);
  }
}

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { console.warn("Could not save state", e); }
}

function emit(key) {
  (subs.get(key) || []).forEach((cb) => cb(state[key]));
  (subs.get("*") || []).forEach((cb) => cb(state));
}

export const Store = {
  get: (key) => state[key],
  all: () => state,

  set(key, value) { state[key] = value; persist(); emit(key); },

  // merge a patch into an object slice (brand / settings)
  patch(key, partial) { state[key] = { ...state[key], ...partial }; persist(); emit(key); },

  subscribe(key, cb) {
    if (!subs.has(key)) subs.set(key, new Set());
    subs.get(key).add(cb);
    return () => subs.get(key).delete(cb);
  },

  // —— catalog helpers ——
  addProduct(p) { state.catalog = [{ id: "p" + Date.now(), ...p }, ...state.catalog]; persist(); emit("catalog"); },
  updateProduct(id, patch) { state.catalog = state.catalog.map((p) => (p.id === id ? { ...p, ...patch } : p)); persist(); emit("catalog"); },
  removeProduct(id) { state.catalog = state.catalog.filter((p) => p.id !== id); persist(); emit("catalog"); },

  // —— library helpers ——
  saveWork(item) {
    const rec = { id: "w" + Date.now(), at: Date.now(), ...item };
    state.library = [rec, ...state.library].slice(0, 200);
    persist(); emit("library");
    return rec;
  },
  removeWork(id) { state.library = state.library.filter((w) => w.id !== id); persist(); emit("library"); },

  // —— data portability ——
  exportJSON() { return JSON.stringify(state, null, 2); },
  importJSON(str) {
    const data = JSON.parse(str);
    state = {
      brand: { ...defaults.brand, ...(data.brand || {}) },
      settings: { ...defaults.settings, ...(data.settings || {}) },
      catalog: data.catalog || state.catalog,
      library: data.library || state.library,
    };
    persist(); emit("*"); emit("brand"); emit("settings"); emit("catalog"); emit("library");
  },
  reset() { state = structuredClone(defaults); persist(); emit("*"); },
};

export { defaults };
