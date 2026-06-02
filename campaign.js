/* ============================================================================
   views/campaign.js — end-to-end campaign planner
   ========================================================================== */
import { h, icon, toast } from "../ui.js";
import { Store } from "../state.js";
import { hasKey, CO_PILOT_RULES, brandContext } from "../ai.js";
import { resultCard } from "../components.js";

const GOALS = ["Awareness", "Launch", "Sales / promo", "Retention", "Re-engagement", "Seasonal push"];
const CHANNELS = ["Email", "Instagram", "TikTok", "Paid social", "Landing page", "SMS"];
const SEASONS = ["Right now", "Spring", "Summer", "Autumn", "Winter", "Holiday"];

export function CampaignView({ navigate, params = {} }) {
  let goal = "Launch";
  let channels = new Set(["Email", "Instagram"]);
  let season = "Right now";

  const page = h("div", { class: "page" });
  page.append(
    h("div", { class: "stack-sm" }, [
      h("h1", { class: "page-title", html: `Plan a <span class="italic-accent">campaign</span>` }),
      h("p", { class: "lead", text: "From goal to concept to copy to which SKUs to feature — in one pass." }),
    ])
  );

  const goalRow = chipRow(GOALS, [goal], (val) => { goal = val; }, true);
  const chanRow = chipRow(CHANNELS, [...channels], (val) => { channels.has(val) ? channels.delete(val) : channels.add(val); });
  const seasonRow = chipRow(SEASONS, [season], (val) => { season = val; }, true);

  const ctx = h("textarea", {
    class: "textarea", rows: 3,
    placeholder: "Anything I should know? Budget, offer, must-include products, dates, vibe…\ne.g. £ tight, lean into cosy season, hero the candle + throw bundle",
    value: params.prefill || "",
  });

  const includeData = h("div", { class: "toggle is-on", role: "switch", "aria-checked": "true", tabindex: 0 });
  let useCatalog = true;
  const toggleData = () => { useCatalog = !useCatalog; includeData.classList.toggle("is-on", useCatalog); includeData.setAttribute("aria-checked", String(useCatalog)); };
  includeData.addEventListener("click", toggleData);
  includeData.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleData(); } });

  const controls = h("div", { class: "card stack" }, [
    labelled("Goal", goalRow),
    labelled("Channels", chanRow),
    labelled("Timing", seasonRow),
    labelled("Context & constraints", ctx),
    h("div", { class: "between", style: { paddingTop: "4px" } }, [
      h("div", {}, [
        h("div", { style: { fontWeight: 700, fontSize: "13.5px" }, text: "Use my product catalog" }),
        h("div", { class: "tiny", text: `${Store.get("catalog").length} products · powers SKU recommendations` }),
      ]),
      includeData,
    ]),
  ]);

  const genBtn = h("button", { class: "btn btn--ink btn--block", onclick: run }, [icon("target"), "Build the plan"]);
  const results = h("div", { class: "stack", style: { marginTop: "20px" } });

  function run() {
    if (!hasKey()) { toast("Add your API key in Profile → Settings", "err"); navigate("profile"); return; }
    const c = [...channels].join(", ") || "owned channels";
    const extra = ctx.value.trim();

    let catalogBlock = "";
    if (useCatalog) {
      const lines = Store.get("catalog").map((p) =>
        `- ${p.name} (${p.category}) £${p.price}, margin ${p.margin}%, ${p.season}, trend ${p.trend > 0 ? "+" : ""}${p.trend}%, ${p.units} units sold, stock ${p.stock}`
      ).join("\n");
      catalogBlock = `\n\nPRODUCT CATALOG (use this to recommend exactly which SKUs to feature and why — consider margin, trend, seasonality and stock):\n${lines}`;
    }

    const system = `${CO_PILOT_RULES}\n\n${brandContext()}\n\nYou are acting as a senior brand strategist. Be concrete and decisive, but offer choices where it matters. Use clear ## section headings.`;
    const user = [
      `Build a campaign plan.`,
      `GOAL: ${goal}. TIMING: ${season}. CHANNELS: ${c}.`,
      extra ? `EXTRA CONTEXT (typos ok): ${extra}` : "",
      catalogBlock,
      ``,
      `Structure the plan with these sections, using "## " headings:`,
      `## The big idea — 2 concept options (named), each one tight paragraph. Mark your recommended one.`,
      `## Hooks & angles — 4 sharp hooks.`,
      useCatalog ? `## Hero products — pick 2–4 SKUs to feature with a one-line reason each (tie to goal/season/margin/trend).` : `## Hero products — what kinds of products to feature and why.`,
      `## Channel plan — for each channel, the role it plays + one ready-to-use sample piece of copy.`,
      `## 7-step timeline — a simple week-by-week or beat-by-beat rollout.`,
      `## Watch-outs — 2 risks and how to dodge them.`,
      ``,
      `Finish with: "Your move →" and 2 decisions you need from me to go deeper.`,
    ].filter(Boolean).join("\n");

    results.innerHTML = "";
    const { node } = resultCard({
      label: `${goal} campaign · ${season}`, system, user, kind: "campaign",
      meta: { goal, channels: [...channels], season, useCatalog },
      tweaks: [
        { label: "Bolder", icon: "star", instr: "Make the big idea bolder and more distinctive." },
        { label: "Cheaper to run", icon: "check", instr: "Re-cut this for a very lean budget — organic-first, low production." },
        { label: "Just the copy", icon: "write", instr: "Strip to only the ready-to-use copy pieces, by channel." },
        { label: "Tighter timeline", icon: "calendar", instr: "Compress the timeline into a fast 7-day sprint." },
      ],
    });
    results.append(node);
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  page.append(controls, genBtn, results);
  if (params.prefill && params.autorun && hasKey()) setTimeout(run, 100);
  return page;

  // helpers
  function labelled(label, control) { return h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: label }), control]); }
}

function chipRow(items, active, onToggle, single = false) {
  const row = h("div", { class: "chip-row" });
  const set = new Set(active);
  items.forEach((it) => {
    const chip = h("button", { class: "chip" + (set.has(it) ? " is-on" : "") }, [it]);
    chip.addEventListener("click", () => {
      if (single) { [...row.children].forEach((c) => c.classList.remove("is-on")); chip.classList.add("is-on"); }
      else chip.classList.toggle("is-on");
      onToggle(it);
    });
    row.append(chip);
  });
  return row;
}
