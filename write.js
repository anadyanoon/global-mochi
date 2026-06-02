/* ============================================================================
   views/write.js — the copywriting studio
   ========================================================================== */
import { h, icon, toast } from "../ui.js";
import { Store } from "../state.js";
import { hasKey, CO_PILOT_RULES, brandContext } from "../ai.js";
import { resultCard } from "../components.js";

const TYPES = [
  { id: "ad",      label: "Ad",            ic: "spark",  hint: "Hooky, platform-ready ad copy" },
  { id: "email",   label: "Email",         ic: "mail",   hint: "Subject lines + body" },
  { id: "landing", label: "Landing page",  ic: "layers", hint: "Hero, sections, CTA" },
  { id: "social",  label: "Social",        ic: "spark",  hint: "Captions for IG/TikTok/X" },
  { id: "product", label: "Product page",  ic: "tag",    hint: "Benefit-led PDP copy" },
  { id: "headline",label: "Headlines",     ic: "wand",   hint: "10 sharp options" },
];
const TONES = ["Warm", "Witty", "Bold", "Premium", "Playful", "Minimal", "Hype", "Trustworthy"];
const LENGTHS = ["Tiny", "Short", "Medium", "Long"];

export function WriteView({ navigate, params = {} }) {
  let type = "social";
  let tones = new Set(["Witty"]);
  let length = "Short";
  let count = 3;

  const page = h("div", { class: "page" });
  page.append(header("Write", "Copy that sounds like you — across every surface."));

  /* type chips */
  const typeRow = h("div", { class: "chip-row" });
  TYPES.forEach((t) => {
    const chip = h("button", { class: "chip" + (t.id === type ? " is-on" : ""), onclick: () => { type = t.id; paint(); } }, [icon(t.ic), t.label]);
    chip.dataset.id = t.id;
    typeRow.append(chip);
  });

  const brief = h("textarea", {
    class: "textarea", rows: 3,
    placeholder: "What’s it for? Drop a messy brief, a product, a feeling — typos welcome.\ne.g. autum candle launch, cosy vibes, push the 2-for-1",
    value: params.prefill || "",
  });

  /* tone chips */
  const toneRow = h("div", { class: "chip-row" });
  TONES.forEach((t) => {
    const chip = h("button", { class: "chip" + (tones.has(t) ? " is-on" : ""), onclick: () => { tones.has(t) ? tones.delete(t) : tones.add(t); chip.classList.toggle("is-on"); } }, [t]);
    toneRow.append(chip);
  });

  /* length + count */
  const lenRow = h("div", { class: "chip-row" });
  LENGTHS.forEach((l) => lenRow.append(h("button", { class: "chip" + (l === length ? " is-on" : ""), onclick: (e) => { length = l; [...lenRow.children].forEach((c) => c.classList.remove("is-on")); e.currentTarget.classList.add("is-on"); } }, [l])));

  const countInput = h("input", { type: "range", min: 1, max: 6, value: count, class: "range" });
  const countLabel = h("span", { class: "display", style: { fontSize: "20px", minWidth: "22px", textAlign: "center" }, text: String(count) });
  countInput.addEventListener("input", () => { count = +countInput.value; countLabel.textContent = count; });

  const controls = h("div", { class: "card stack", style: { marginTop: "4px" } }, [
    field("What are we writing?", typeRow),
    field("Your brief", brief),
    field("Tone (pick any)", toneRow),
    field("Length", lenRow),
    h("div", { class: "field" }, [
      h("label", { text: "How many variations?" }),
      h("div", { class: "row" }, [countInput, countLabel]),
    ]),
  ]);

  const genBtn = h("button", { class: "btn btn--ink btn--block", style: { marginTop: "4px" }, onclick: run }, [icon("wand"), "Draft it"]);

  const results = h("div", { class: "stack", style: { marginTop: "20px" } });

  function field(label, control) {
    return h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: label }), control]);
  }

  function paint() {
    [...typeRow.children].forEach((c) => c.classList.toggle("is-on", c.dataset.id === type));
  }

  function run() {
    if (!hasKey()) { toast("Add your API key in Profile → Settings", "err"); navigate("profile"); return; }
    const b = brief.value.trim();
    if (!b) { toast("Give me a brief first 🙂", "err"); brief.focus(); return; }

    const t = TYPES.find((x) => x.id === type);
    const toneStr = [...tones].join(", ") || "on-brand";
    const system = `${CO_PILOT_RULES}\n\n${brandContext()}`;
    const user = [
      `TASK: Write ${type === "headline" ? `${Math.max(count, 8)} headline options` : `${count} distinct ${t.label.toLowerCase()} option${count > 1 ? "s" : ""}`}.`,
      `BRIEF (may contain typos/shorthand — interpret generously): ${b}`,
      `TONE: ${toneStr}. LENGTH: ${length}.`,
      type === "email" ? "For each option include a subject line and a short body." : "",
      type === "landing" ? "Structure each as: Hero headline, subhead, 2–3 benefit bullets, CTA." : "",
      type === "social" ? "Make them scroll-stopping; vary the hook style across options. Suggest a CTA line each." : "",
      `Number each option clearly. After the options, add one short line: "Push it further →" with a single provocative idea I might not have considered.`,
    ].filter(Boolean).join("\n");

    results.innerHTML = "";
    const label = `${count}× ${t.label} · ${toneStr}`;
    const { node } = resultCard({
      label, system, user, kind: "copy",
      meta: { type, tones: [...tones], length, brief: b },
    });
    results.append(node);
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  page.append(controls, genBtn, results);

  // autorun from command bar
  if (params.prefill && params.autorun && hasKey()) setTimeout(run, 100);

  return page;
}

function header(title, sub) {
  return h("div", { class: "stack-sm" }, [
    h("h1", { class: "page-title", text: title }),
    h("p", { class: "lead", text: sub }),
  ]);
}
