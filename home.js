/* ============================================================================
   views/home.js — landing screen
   ========================================================================== */
import { h, icon, mascot, heroBlobs, toast } from "../ui.js";
import { Store } from "../state.js";
import { hasKey } from "../ai.js";

export function HomeView({ navigate }) {
  const brand = Store.get("brand");
  const page = h("div", { class: "page" });

  /* —— Hero —— */
  const hero = h("div", { class: "hero reveal" }, [
    heroBlobs(),
    h("div", { class: "eyebrow", style: { position: "relative", marginBottom: "10px" }, text: "Your creative co-pilot" }),
    h("h1", { class: "display", style: { fontSize: "clamp(30px,7.5vw,44px)", position: "relative" },
      html: `Discover,<br>Create, <span class="italic-accent">Enjoy</span>.` }),
    h("p", { style: { position: "relative", marginTop: "10px", maxWidth: "30ch", fontWeight: "600" },
      text: "Brief me like a teammate. I’ll draft, brainstorm and pull the data — you stay the creative." }),
  ]);

  /* —— Command bar (natural language → routed intent) —— */
  const input = h("input", {
    type: "text",
    placeholder: "Tell me what you need… e.g. “3 punchy IG captions for the candle”",
    "aria-label": "Ask mochi",
    onkeydown: (e) => { if (e.key === "Enter") go(); },
  });
  const goBtn = h("button", { class: "btn btn--accent", onclick: () => go() }, [icon("send"), "Go"]);
  const command = h("div", { class: "command reveal", style: { marginTop: "18px" } }, [icon("spark", { class: "" }), input, goBtn]);

  function go() {
    const q = input.value.trim();
    if (!q) { input.focus(); return; }
    if (!hasKey()) { toast("Add your API key in Profile → Settings first", "err"); navigate("profile"); return; }
    const dest = routeIntent(q);
    navigate(dest.view, { prefill: q, autorun: dest.autorun });
  }

  /* —— Quick start tiles —— */
  const tiles = [
    { t: "Write copy", d: "Ads, emails, pages, social", ic: "write", tint: "tint-butter", view: "write" },
    { t: "Brainstorm", d: "Angles, hooks, narratives", ic: "bulb", tint: "tint-pink", view: "ideate" },
    { t: "Plan a campaign", d: "End-to-end in minutes", ic: "target", tint: "tint-sky", view: "campaign" },
    { t: "What to feature", d: "Smart SKU picks", ic: "tag", tint: "tint-sage", view: "products" },
  ];
  const tileGrid = h("div", { class: "grid-2 collapse", style: { marginTop: "8px" } },
    tiles.map((x) => h("button", {
      class: `card card--tint ${x.tint} reveal`, style: { textAlign: "left", display: "grid", gap: "10px", cursor: "pointer", border: "none" },
      onclick: () => navigate(x.view),
    }, [
      h("div", { class: "iconbtn", style: { background: "#fff" } }, icon(x.ic)),
      h("div", {}, [
        h("div", { class: "display", style: { fontSize: "18px" }, text: x.t }),
        h("div", { class: "tiny", text: x.d }),
      ]),
    ]))
  );

  /* —— Events-with-friends style "next steps" card (echoes reference) —— */
  const steps = h("div", { class: "card reveal", style: { background: "var(--sage-2)", border: "none" } }, [
    h("div", { class: "between" }, [
      h("h2", { class: "section", text: "Daily warm-up" }),
      mascot("green", "wink", "float"),
    ]),
    h("div", { class: "stack-sm", style: { marginTop: "6px" } }, [
      stepRow("Set your brand voice", "Make every draft sound like you", () => navigate("profile")),
      stepRow("Add a few products", "So recommendations get sharp", () => navigate("products")),
      stepRow("Plan this week’s campaign", "Hooks, copy, SKUs in one go", () => navigate("campaign")),
    ]),
  ]);
  function stepRow(title, sub, onclick) {
    return h("button", { class: "prod", style: { width: "100%", textAlign: "left", cursor: "pointer", gridTemplateColumns: "1fr auto" }, onclick }, [
      h("div", {}, [h("div", { class: "prod__name", text: title }), h("div", { class: "prod__meta", text: sub })]),
      icon("arrow"),
    ]);
  }

  /* —— Recent work —— */
  const lib = Store.get("library");
  const recent = h("div", { class: "stack reveal" }, [
    h("div", { class: "between" }, [
      h("h2", { class: "section", text: "Recent work" }),
      lib.length ? h("button", { class: "btn btn--ghost btn--sm", onclick: () => navigate("library") }, ["See all"]) : null,
    ]),
    lib.length
      ? h("div", { class: "stack-sm" }, lib.slice(0, 3).map((w) => h("div", { class: "prod", style: { gridTemplateColumns: "40px 1fr auto" } }, [
          h("div", { class: "prod__emoji", style: { fontSize: "18px" }, text: kindEmoji(w.kind) }),
          h("div", {}, [h("div", { class: "prod__name", text: w.label }), h("div", { class: "prod__meta", text: new Date(w.at).toLocaleString() })]),
          h("button", { class: "minibtn", onclick: () => navigate("library") }, icon("arrow")),
        ])))
      : h("div", { class: "card card--flat", style: { background: "var(--cream)" } }, [
          h("div", { class: "tiny", text: "Nothing saved yet — your drafts and ideas will collect here." }),
        ]),
  ]);

  page.append(hero, command, h("div", { class: "spacer" }), tileGrid, steps, recent);
  return page;
}

function routeIntent(q) {
  const s = q.toLowerCase();
  const has = (...w) => w.some((x) => s.includes(x));
  if (has("campaign", "launch", "promo", "plan", "calendar", "go to market", "gtm")) return { view: "campaign", autorun: false };
  if (has("idea", "brainstorm", "angle", "hook", "concept", "name", "tagline", "narrative")) return { view: "ideate", autorun: true };
  if (has("which product", "what to feature", "feature", "sku", "bestseller", "recommend product", "what should i sell")) return { view: "products", autorun: true };
  if (has("insight", "data", "trend", "performance", "dashboard", "analytics", "report", "market")) return { view: "insights", autorun: false };
  return { view: "write", autorun: false }; // default: copywriting
}

function kindEmoji(k) { return ({ copy: "✍️", ideas: "💡", campaign: "🎯", product: "🏷️" })[k] || "⭐"; }
