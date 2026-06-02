/* ============================================================================
   views/products.js — catalog + smart SKU recommendations
   ========================================================================== */
import { h, icon, toast, openModal, mascot } from "../ui.js";
import { Store } from "../state.js";
import { hasKey, CO_PILOT_RULES, brandContext } from "../ai.js";
import { resultCard } from "../components.js";

const GOALS = ["Max revenue", "Move stock", "New launch", "High margin", "Seasonal", "Trending"];

export function ProductsView({ navigate, params = {} }) {
  const page = h("div", { class: "page" });
  page.append(
    h("div", { class: "stack-sm" }, [
      h("h1", { class: "page-title", html: `What to <span class="italic-accent">feature</span>` }),
      h("p", { class: "lead", text: "Tell me the goal — I’ll rank which products to put forward, and why." }),
    ])
  );

  /* —— recommendation panel —— */
  let goal = "Max revenue";
  const goalRow = h("div", { class: "chip-row" });
  GOALS.forEach((g) => {
    const chip = h("button", { class: "chip" + (g === goal ? " is-on" : ""), onclick: () => { goal = g; [...goalRow.children].forEach((c) => c.classList.remove("is-on")); chip.classList.add("is-on"); } }, [g]);
    goalRow.append(chip);
  });
  const audience = h("input", { class: "input", placeholder: "Audience / segment (optional) — e.g. gift shoppers, new customers", value: params.prefill && /gift|new|loyal|men|women|gen/i.test(params.prefill) ? params.prefill : "" });

  const recPanel = h("div", { class: "card stack", style: { background: "var(--pink-2)", border: "none" } }, [
    h("div", { class: "between" }, [h("h2", { class: "section", text: "Recommend SKUs" }), mascot("pink", "cool", "float")]),
    h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: "Goal" }), goalRow]),
    audience,
    h("button", { class: "btn btn--ink btn--block", onclick: recommend }, [icon("wand"), "Pick what to feature"]),
  ]);
  const recResult = h("div", { class: "stack", style: { marginTop: "16px" } });

  function recommend() {
    if (!hasKey()) { toast("Add your API key in Profile → Settings", "err"); navigate("profile"); return; }
    const cat = Store.get("catalog");
    if (!cat.length) { toast("Add a few products first", "err"); return; }

    const lines = cat.map((p) => `- ${p.name} | ${p.category} | £${p.price} | margin ${p.margin}% | ${p.season} | trend ${p.trend > 0 ? "+" : ""}${p.trend}% | ${p.units} sold | rating ${p.rating} | stock ${p.stock}`).join("\n");
    const aud = audience.value.trim();

    const system = `${CO_PILOT_RULES}\n\n${brandContext()}\n\nYou are a merchandising + growth analyst. Be decisive and quantitative where you can. Use a ## heading then a clean ranked list.`;
    const user = [
      `From the catalog, recommend which products to FEATURE for this goal: ${goal}.`,
      aud ? `AUDIENCE: ${aud}` : "",
      ``,
      `CATALOG:\n${lines}`,
      ``,
      `Return:`,
      `## Top picks — a ranked list of 3–5 products. For each: the product name in bold, a confidence score /100, and one crisp sentence tying it to the goal (cite the relevant numbers like margin/trend/stock).`,
      `Then "## Bundle idea" — one smart pairing and why it lifts basket size.`,
      `Then "## Skip for now" — 1–2 products to hold back, with the reason.`,
      `Finish with one line: "Want copy for these? →".`,
    ].filter(Boolean).join("\n");

    recResult.innerHTML = "";
    const { node } = resultCard({
      label: `Picks for: ${goal}`, system, user, kind: "product",
      meta: { goal, audience: aud },
      tweaks: [
        { label: "Explain scores", icon: "bulb", instr: "Briefly explain how you scored each pick." },
        { label: "More aggressive", icon: "star", instr: "Be more aggressive — prioritise upside even if riskier." },
        { label: "Safer picks", icon: "check", instr: "Re-rank for the safest, most reliable choices." },
        { label: "Write the copy", icon: "write", instr: "Now write one short headline + line of copy for each top pick." },
      ],
    });
    recResult.append(node);
    recResult.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* —— catalog list (editable) —— */
  const catalogWrap = h("div", { class: "stack" });
  const renderCatalog = () => {
    catalogWrap.innerHTML = "";
    const cat = Store.get("catalog");
    catalogWrap.append(
      h("div", { class: "between" }, [
        h("h2", { class: "section", text: `Your catalog · ${cat.length}` }),
        h("button", { class: "btn btn--ghost btn--sm", onclick: () => editProduct(null) }, [icon("plus"), "Add"]),
      ])
    );
    if (!cat.length) {
      catalogWrap.append(h("div", { class: "empty" }, [mascot("sky", "wow", ""), h("h3", { text: "No products yet" }), h("button", { class: "btn btn--accent btn--sm", onclick: () => editProduct(null) }, ["Add your first"])]));
      return;
    }
    cat.forEach((p) => {
      const row = h("div", { class: "prod", style: { gridTemplateColumns: "44px 1fr auto auto", cursor: "pointer" }, onclick: () => editProduct(p) }, [
        h("div", { class: "prod__emoji", text: p.emoji || "📦" }),
        h("div", {}, [
          h("div", { class: "prod__name", text: p.name }),
          h("div", { class: "prod__meta", text: `${p.category} · £${p.price} · margin ${p.margin}%` }),
        ]),
        h("div", { class: "row gap-sm hide-mobile" }, [
          p.trend >= 30 ? h("span", { class: "badge hot", text: `🔥 +${p.trend}%` }) : null,
          p.stock === "Low" ? h("span", { class: "badge", style: { background: "var(--pink-2)", color: "var(--accent-2)" }, text: "Low stock" }) : null,
        ]),
        icon("arrow"),
      ]);
      catalogWrap.append(row);
    });
  };
  Store.subscribe("catalog", renderCatalog);
  renderCatalog();

  page.append(recPanel, recResult, h("div", { class: "spacer" }), catalogWrap);
  if (params.prefill && params.autorun && hasKey()) setTimeout(recommend, 100);
  return page;
}

/* —— add / edit product modal —— */
function editProduct(p) {
  const isNew = !p;
  const d = p || { emoji: "📦", name: "", category: "", price: 0, margin: 50, season: "All-year", trend: 0, units: 0, rating: 4.5, stock: "Mid" };
  const f = {};
  const mk = (key, label, type = "text", extra = {}) => {
    const inp = h("input", { class: "input", type, value: d[key], ...extra });
    f[key] = inp;
    return h("div", { class: "field" }, [h("label", { text: label }), inp]);
  };
  const seasonSel = h("select", { class: "select" }, ["All-year", "Spring", "Summer", "Autumn", "Winter", "Holiday"].map((s) => h("option", { value: s, selected: s === d.season, text: s })));
  const stockSel = h("select", { class: "select" }, ["High", "Mid", "Low"].map((s) => h("option", { value: s, selected: s === d.stock, text: s })));
  f.season = seasonSel; f.stock = stockSel;

  const body = h("div", {}, [
    h("div", { class: "grid-2 collapse" }, [mk("emoji", "Emoji"), mk("name", "Name")]),
    mk("category", "Category"),
    h("div", { class: "grid-2 collapse" }, [mk("price", "Price (£)", "number", { min: 0, step: "0.01" }), mk("margin", "Margin (%)", "number", { min: 0, max: 100 })]),
    h("div", { class: "grid-2 collapse" }, [h("div", { class: "field" }, [h("label", { text: "Season" }), seasonSel]), mk("trend", "Trend (%)", "number")]),
    h("div", { class: "grid-2 collapse" }, [mk("units", "Units sold", "number", { min: 0 }), h("div", { class: "field" }, [h("label", { text: "Stock" }), stockSel])]),
    h("div", { class: "row", style: { marginTop: "6px" } }, [
      h("button", { class: "btn btn--ink flex-1", onclick: save }, [icon("save"), isNew ? "Add product" : "Save"]),
      !isNew ? h("button", { class: "btn btn--ghost", onclick: () => { Store.removeProduct(p.id); toast("Removed"); modal.close(); } }, icon("trash")) : null,
    ]),
  ]);
  const modal = openModal({ title: isNew ? "Add product" : "Edit product", body });

  function save() {
    const out = {
      emoji: f.emoji.value || "📦",
      name: f.name.value.trim() || "Untitled",
      category: f.category.value.trim() || "General",
      price: +f.price.value || 0,
      margin: +f.margin.value || 0,
      season: f.season.value,
      trend: +f.trend.value || 0,
      units: +f.units.value || 0,
      rating: d.rating,
      stock: f.stock.value,
    };
    if (isNew) Store.addProduct(out); else Store.updateProduct(p.id, out);
    toast(isNew ? "Added" : "Saved", "ok");
    modal.close();
  }
}
