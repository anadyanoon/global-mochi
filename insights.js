/* ============================================================================
   views/insights.js — visual business context + AI analyst
   ----------------------------------------------------------------------------
   Charts are hand-built SVG (no libraries) so it stays zero-dependency and
   loads instantly from GitHub Pages. Data is derived from your catalog.
   ========================================================================== */
import { h, icon, toast, mascot } from "../ui.js";
import { Store } from "../state.js";
import { hasKey, CO_PILOT_RULES, brandContext } from "../ai.js";
import { resultCard } from "../components.js";

export function InsightsView({ navigate }) {
  const cat = Store.get("catalog");
  const page = h("div", { class: "page" });
  page.append(
    h("div", { class: "stack-sm" }, [
      h("h1", { class: "page-title", html: `Business at a <span class="italic-accent">glance</span>` }),
      h("p", { class: "lead", text: "The numbers behind the ideas — simple, visual, decision-ready." }),
    ])
  );

  /* —— derived metrics —— */
  const revenue = cat.reduce((s, p) => s + p.price * p.units, 0);
  const avgMargin = cat.length ? Math.round(cat.reduce((s, p) => s + p.margin, 0) / cat.length) : 0;
  const units = cat.reduce((s, p) => s + p.units, 0);
  const rising = cat.filter((p) => p.trend >= 25).length;

  const kpis = h("div", { class: "grid-2 collapse reveal" }, [
    kpi("Est. revenue", `£${fmt(revenue)}`, "+12%", "up", "tint-butter"),
    kpi("Avg margin", `${avgMargin}%`, "+3pt", "up", "tint-sage"),
    kpi("Units sold", fmt(units), "+8%", "up", "tint-sky"),
    kpi("Rising SKUs", String(rising), `${rising} hot`, "up", "tint-pink"),
  ]);

  /* —— Audience-flow style curve (echoes the reference screen) —— */
  const flowCard = h("div", { class: "card reveal" }, [
    h("div", { class: "between" }, [
      h("h2", { class: "section", text: "Audience flow" }),
      h("span", { class: "badge", text: "by hour" }),
    ]),
    h("p", { class: "tiny", style: { marginTop: "-2px" }, text: "When your audience is most active — best windows to post & send." }),
    flowChart(),
  ]);

  /* —— Revenue by category bars —— */
  const byCat = aggregateBy(cat, "category", (p) => p.price * p.units);
  const catCard = h("div", { class: "card reveal" }, [
    h("h2", { class: "section", text: "Revenue by category" }),
    barChart(byCat),
  ]);

  /* —— Margin vs trend scatter (opportunity map) —— */
  const scatterCard = h("div", { class: "card reveal" }, [
    h("div", { class: "between" }, [h("h2", { class: "section", text: "Opportunity map" }), mascot("grape", "cool", "")]),
    h("p", { class: "tiny", style: { marginTop: "-2px" }, text: "Top-right = high margin & rising. Great to feature." }),
    scatterChart(cat),
  ]);

  /* —— AI analyst —— */
  const analystBtn = h("button", { class: "btn btn--ink btn--block", onclick: analyse }, [icon("bulb"), "Read the room — get insights"]);
  const analystOut = h("div", { class: "stack", style: { marginTop: "16px" } });

  function analyse() {
    if (!hasKey()) { toast("Add your API key in Profile → Settings", "err"); navigate("profile"); return; }
    const lines = cat.map((p) => `- ${p.name} (${p.category}) £${p.price}, margin ${p.margin}%, ${p.season}, trend ${p.trend > 0 ? "+" : ""}${p.trend}%, ${p.units} units, stock ${p.stock}`).join("\n");
    const system = `${CO_PILOT_RULES}\n\n${brandContext()}\n\nYou are a pragmatic business analyst for a small team. Plain language, no jargon. Use ## headings.`;
    const user = [
      `Here is the current product data (est. revenue £${fmt(revenue)}, avg margin ${avgMargin}%, ${fmt(units)} units):`,
      lines,
      ``,
      `Give me:`,
      `## What's working — 2–3 clear wins.`,
      `## Watch this — 2 risks or soft spots (e.g. low stock on rising items, thin margin).`,
      `## Opportunities — 3 concrete moves (which products to push, bundle ideas, a market/seasonal angle).`,
      `## Growth bet — one bigger idea for global or new-segment growth.`,
      `Keep it short and skimmable. End with: "Want a campaign around any of these? →".`,
    ].join("\n");

    analystOut.innerHTML = "";
    const { node } = resultCard({
      label: "mochi’s read", system, user, kind: "ideas",
      meta: { kind: "insights" },
      tweaks: [
        { label: "More numbers", icon: "chart", instr: "Be more quantitative — reference specific figures." },
        { label: "One thing only", icon: "target", instr: "If I could do ONE thing this week, what is it? Just that." },
        { label: "Global angle", icon: "spark", instr: "Focus on international / new-market growth opportunities." },
      ],
    });
    analystOut.append(node);
    analystOut.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  page.append(kpis, flowCard, catCard, scatterCard, h("div", { class: "spacer" }), analystBtn, analystOut);
  return page;
}

/* ----------------------------- chart builders --------------------------- */

function kpi(label, value, delta, dir, tint) {
  return h("div", { class: `tile ${tint}`, style: { border: "none" } }, [
    h("div", { class: "tile__l", text: label }),
    h("div", { class: "tile__k", text: value }),
    h("div", { class: `delta ${dir}`, text: delta }),
  ]);
}

/* Smooth audience-flow curve with a highlighted peak window. */
function flowChart() {
  const W = 320, H = 150, pad = 8;
  const pts = [22, 30, 26, 40, 55, 73, 68, 50, 62, 78, 60, 38]; // hourly %
  const max = 100;
  const step = (W - pad * 2) / (pts.length - 1);
  const xy = pts.map((v, i) => [pad + i * step, H - pad - (v / max) * (H - pad * 2)]);
  const path = smoothPath(xy);
  const peakI = pts.indexOf(Math.max(...pts));
  const [px, py] = xy[peakI];

  const labels = ["6a", "8a", "10a", "12p", "2p", "4p", "6p", "8p", "10p", "12a"];
  const wrap = h("div", { class: "chart-wrap", style: { marginTop: "10px" } });
  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H + 24}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="flowfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent)" stop-opacity=".22"/>
          <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect x="${px - step * 0.6}" y="${pad}" width="${step * 1.2}" height="${H - pad * 2}" fill="var(--pink-2)" rx="8"/>
      <path d="${path} L ${xy[xy.length - 1][0]} ${H - pad} L ${xy[0][0]} ${H - pad} Z" fill="url(#flowfill)"/>
      <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>
      ${xy.map(([x, y], i) => i === peakI ? `<circle cx="${x}" cy="${y}" r="6" fill="var(--ink)"/><circle cx="${x}" cy="${y}" r="11" fill="none" stroke="var(--ink)" stroke-width="1.5" opacity=".25"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="var(--accent)" stroke-width="2"/>`).join("")}
      <text x="${px}" y="${py - 16}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="15" fill="var(--ink)">${pts[peakI]}%</text>
      ${[0, 2, 4, 6, 8, 10].map((i) => `<text x="${pad + i * step}" y="${H + 14}" text-anchor="middle" font-size="9" fill="var(--muted)" font-family="Hanken Grotesk">${labels[i / 2]}</text>`).join("")}
    </svg>`;
  return wrap;
}

function barChart(data) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const tints = ["var(--butter)", "var(--pink)", "var(--sky)", "var(--sage)", "var(--grape)", "var(--peach)", "var(--coral)"];
  const wrap = h("div", { class: "stack-sm", style: { marginTop: "12px" } });
  data.sort((a, b) => b.value - a.value).slice(0, 6).forEach((d, i) => {
    const pct = Math.round((d.value / max) * 100);
    wrap.append(h("div", {}, [
      h("div", { class: "between", style: { marginBottom: "4px" } }, [
        h("span", { style: { fontWeight: 600, fontSize: "13px" }, text: d.key }),
        h("span", { class: "tiny", text: `£${fmt(d.value)}` }),
      ]),
      h("div", { style: { height: "14px", background: "var(--line)", borderRadius: "99px", overflow: "hidden" } }, [
        h("i", { style: { display: "block", height: "100%", width: pct + "%", background: tints[i % tints.length], borderRadius: "99px", transition: "width .6s var(--spring)" } }),
      ]),
    ]));
  });
  return wrap;
}

function scatterChart(cat) {
  const W = 320, H = 200, pad = 28;
  const wrap = h("div", { class: "chart-wrap", style: { marginTop: "10px" } });
  const x = (trend) => pad + ((trend + 10) / 75) * (W - pad * 2);  // trend -10..65
  const y = (margin) => H - pad - (margin / 100) * (H - pad * 2);   // margin 0..100
  const dots = cat.map((p) => {
    const cx = Math.max(pad, Math.min(W - pad, x(p.trend)));
    const cy = Math.max(pad, Math.min(H - pad, y(p.margin)));
    const hot = p.trend >= 30 && p.margin >= 60;
    return `<g><circle cx="${cx}" cy="${cy}" r="${hot ? 9 : 6}" fill="${hot ? "var(--accent)" : "var(--sky)"}" opacity="${hot ? 1 : .85}"/><text x="${cx}" y="${cy - 11}" text-anchor="middle" font-size="8.5" fill="var(--ink-soft)" font-family="Hanken Grotesk">${p.emoji}</text></g>`;
  }).join("");
  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H + 6}" xmlns="http://www.w3.org/2000/svg">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="var(--line)" stroke-width="1.5"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${H - pad}" stroke="var(--line)" stroke-width="1.5"/>
      <line x1="${(W) / 2}" y1="${pad}" x2="${W / 2}" y2="${H - pad}" stroke="var(--line)" stroke-dasharray="3 4"/>
      <line x1="${pad}" y1="${(H - pad + pad) / 2}" x2="${W - pad}" y2="${(H - pad + pad) / 2}" stroke="var(--line)" stroke-dasharray="3 4"/>
      ${dots}
      <text x="${W - pad}" y="${H - pad + 16}" text-anchor="end" font-size="9" fill="var(--muted)" font-family="Hanken Grotesk">trend →</text>
      <text x="${pad - 6}" y="${pad + 2}" text-anchor="end" font-size="9" fill="var(--muted)" font-family="Hanken Grotesk" transform="rotate(-90 ${pad - 6} ${pad + 2})">margin →</text>
    </svg>`;
  return wrap;
}

/* ----------------------------- helpers ---------------------------------- */
function aggregateBy(arr, key, valFn) {
  const m = new Map();
  arr.forEach((x) => m.set(x[key], (m.get(x[key]) || 0) + valFn(x)));
  return [...m.entries()].map(([k, v]) => ({ key: k, value: v }));
}
function smoothPath(pts) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}
function fmt(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "k";
  return String(Math.round(n));
}
