/* ============================================================================
   views/ideate.js — brainstorming / creative ideation
   ========================================================================== */
import { h, icon, toast } from "../ui.js";
import { hasKey, CO_PILOT_RULES, brandContext } from "../ai.js";
import { resultCard } from "../components.js";

const MODES = [
  { id: "angles",    label: "Angles",     ic: "target", prompt: "distinct strategic ANGLES (the core idea / point of view) for the brief. For each: a 3–6 word name, one sentence on the insight behind it, and why it could work." },
  { id: "hooks",     label: "Hooks",      ic: "wand",   prompt: "scroll-stopping HOOKS / opening lines. Vary the device (question, bold claim, pattern interrupt, story, stat, contrarian). Keep each under 15 words." },
  { id: "names",     label: "Names",      ic: "tag",    prompt: "memorable NAMES (for a product, campaign or collection). Mix styles: playful, premium, descriptive, coined. Add a one-line rationale each." },
  { id: "narrative", label: "Narratives", ic: "bulb",   prompt: "campaign NARRATIVES / story worlds. For each: a title, the emotional throughline, and how it could play across channels." },
  { id: "taglines",  label: "Taglines",   ic: "spark",  prompt: "short TAGLINES. Range from safe to surprising. No clichés." },
  { id: "wildcard",  label: "Wildcards",  ic: "star",   prompt: "deliberately UNEXPECTED ideas that push outside the obvious — provocations to react to, not safe bets. Flag each with why it’s risky and what’s exciting about it." },
];

export function IdeateView({ navigate, params = {} }) {
  let mode = "angles";
  let count = 5;

  const page = h("div", { class: "page" });
  page.append(
    h("div", { class: "stack-sm" }, [
      h("h1", { class: "page-title", html: `Brainstorm <span class="italic-accent">together</span>` }),
      h("p", { class: "lead", text: "Divergent ideas to react to — not a finished answer. You pick what flies." }),
    ])
  );

  const modeRow = h("div", { class: "chip-row" });
  MODES.forEach((m) => {
    const chip = h("button", { class: "chip" + (m.id === mode ? " is-on" : ""), onclick: () => { mode = m.id; [...modeRow.children].forEach((c) => c.classList.toggle("is-on", c.dataset.id === m.id)); } }, [icon(m.ic), m.label]);
    chip.dataset.id = m.id;
    modeRow.append(chip);
  });

  const topic = h("textarea", {
    class: "textarea", rows: 3,
    placeholder: "What are we cracking? A product, a moment, a problem…\ne.g. get gen-z excited about a boring reusable bottle",
    value: params.prefill || "",
  });

  const countInput = h("input", { type: "range", min: 3, max: 10, value: count, class: "range" });
  const countLabel = h("span", { class: "display", style: { fontSize: "20px", minWidth: "22px", textAlign: "center" }, text: String(count) });
  countInput.addEventListener("input", () => { count = +countInput.value; countLabel.textContent = count; });

  const controls = h("div", { class: "card stack" }, [
    h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: "Mode" }), modeRow]),
    h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: "The challenge" }), topic]),
    h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: "How many ideas?" }), h("div", { class: "row" }, [countInput, countLabel])]),
  ]);

  const genBtn = h("button", { class: "btn btn--accent btn--block", onclick: run }, [icon("spark"), "Spark ideas"]);
  const results = h("div", { class: "stack", style: { marginTop: "20px" } });

  function run() {
    if (!hasKey()) { toast("Add your API key in Profile → Settings", "err"); navigate("profile"); return; }
    const t = topic.value.trim();
    if (!t) { toast("What should we brainstorm? 💭", "err"); topic.focus(); return; }
    const m = MODES.find((x) => x.id === mode);

    const system = `${CO_PILOT_RULES}\n\n${brandContext()}\n\nYou are in BRAINSTORM mode. Prize originality and range over polish. It is good to be a little weird.`;
    const user = [
      `Generate ${count} ${m.prompt}`,
      `CHALLENGE (interpret loosely, fix typos): ${t}`,
      `Number them. Keep each tight and skimmable.`,
      `End with: "Want me to build any of these out?" and name the 2 you'd personally chase, with a one-line reason.`,
    ].join("\n");

    results.innerHTML = "";
    const { node } = resultCard({
      label: `${count} ${m.label.toLowerCase()}`, system, user, kind: "ideas",
      meta: { mode, topic: t },
      tweaks: [
        { label: "Weirder", icon: "star", instr: "Push these much further / weirder. Less safe." },
        { label: "More on-brand", icon: "check", instr: "Pull these back to be more clearly on-brand and feasible." },
        { label: "Combine 2", icon: "wand", instr: "Pick the two strongest and merge them into one bigger idea." },
        { label: "+5 more", icon: "plus", instr: "Add 5 more fresh ideas that don't repeat the above." },
      ],
    });
    results.append(node);
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  page.append(controls, genBtn, results);
  if (params.prefill && params.autorun && hasKey()) setTimeout(run, 100);
  return page;
}
