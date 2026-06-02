/* ============================================================================
   ui.js — shared building blocks (no framework, just small helpers)
   ========================================================================== */

/* ---- h(): hyperscript-style element builder --------------------------- */
export function h(tag, props = {}, children = []) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k === "text") el.textContent = v;
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "dataset") Object.assign(el.dataset, v);
    else if (k in el && k !== "list") { try { el[k] = v; } catch { el.setAttribute(k, v); } }
    else el.setAttribute(k, v);
  }
  const kids = Array.isArray(children) ? children : [children];
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); return node; };

/* ---- icon(): Lucide-style 24px stroke icons --------------------------- */
const ICONS = {
  home:    'M3 10.5 12 3l9 7.5M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5',
  write:   'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
  spark:   'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18',
  layers:  'm12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 18l9 5 9-5',
  chart:   'M3 3v18h18M8 16v-5M13 16V8M18 16v-9',
  box:     'm21 8-9-5-9 5 9 5 9-5ZM3 8v8l9 5 9-5V8M12 13v8',
  user:    'M20 21a8 8 0 1 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  search:  'M21 21l-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z',
  bell:    'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  plus:    'M12 5v14M5 12h14',
  arrow:   'M5 12h14M13 6l6 6-6 6',
  back:    'M19 12H5M11 18l-6-6 6-6',
  copy:    'M9 9h10v10H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  check:   'M20 6 9 17l-5-5',
  refresh: 'M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5',
  save:    'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2ZM7 3v5h8M7 21v-7h10v7',
  trash:   'M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6',
  wand:    'm15 4 1 2 2 1-2 1-1 2-1-2-2-1 2-1ZM4 20l9-9M14 7l3 3',
  close:   'M18 6 6 18M6 6l12 12',
  edit:    'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
  shorten: 'M21 6H3M15 12H3M9 18H3',
  punchy:  'M13 2 3 14h7l-1 8 10-12h-7l1-8Z',
  expand:  'M3 6h18M3 12h18M3 18h18',
  download:'M12 3v12M7 10l5 5 5-5M5 21h14',
  key:     'M15 7a4 4 0 1 1-4 4M11 11 3 19v2h2l1-1h2v-2h2l1.5-1.5',
  send:    'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z',
  star:    'm12 2 3 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.9 21l1.2-6.8-5-4.9 6.9-1L12 2Z',
  target:  'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  calendar:'M8 2v4M16 2v4M3 9h18M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  mail:    'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM3 6l9 7 9-7',
  tag:     'M20.6 13.4 12 22l-9-9V4a1 1 0 0 1 1-1h9l8.6 8.6a1.4 1.4 0 0 1 0 1.8ZM7.5 7.5h.01',
  gift:    'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7S10.5 3 8 3a2 2 0 0 0 0 5M12 7s1.5-4 4-4a2 2 0 0 1 0 5',
  bulb:    'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.3 1 2.5h6c0-1.2.3-1.8 1-2.5A6 6 0 0 0 12 3Z',
  upload:  'M12 15V3M7 8l5-5 5 5M5 21h14',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  settings:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1A1.6 1.6 0 0 0 6.7 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H1a2 2 0 0 1 0-4h.1A1.6 1.6 0 0 0 4.6 6.7a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V1a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H23a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z',
};

export function icon(name, props = {}) {
  const path = ICONS[name] || ICONS.spark;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", props.weight || "2.1");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  if (props.class) svg.setAttribute("class", props.class);
  for (const d of path.split(" M").map((s, i) => (i ? "M" + s : s))) {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}

/* ---- toasts ----------------------------------------------------------- */
export function toast(message, kind = "") {
  const host = document.getElementById("toasts");
  const ic = kind === "err" ? "close" : kind === "ok" ? "check" : "spark";
  const t = h("div", { class: `toast ${kind}` }, [icon(ic), h("span", { text: message })]);
  host.appendChild(t);
  setTimeout(() => { t.style.transition = "opacity .3s, transform .3s"; t.style.opacity = "0"; t.style.transform = "translateY(8px)"; setTimeout(() => t.remove(), 320); }, 2600);
}

/* ---- modal ------------------------------------------------------------ */
export function openModal({ title, body, onClose }) {
  const root = document.getElementById("modal-root");
  const close = () => { backdrop.style.opacity = "0"; setTimeout(() => { clear(root); onClose && onClose(); }, 200); };
  const closeBtn = h("button", { class: "iconbtn", onclick: close, "aria-label": "Close" }, icon("close"));
  const head = h("div", { class: "between", style: { marginBottom: "14px" } }, [
    h("div", { class: "modal__title", text: title }), closeBtn,
  ]);
  const modal = h("div", { class: "modal" }, [head, body]);
  const backdrop = h("div", { class: "modal-backdrop", onclick: (e) => { if (e.target === backdrop) close(); } }, modal);
  clear(root).appendChild(backdrop);
  return { close };
}

/* ---- clipboard / download -------------------------------------------- */
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied to clipboard", "ok"); }
  catch {
    const ta = h("textarea", { value: text, style: { position: "fixed", opacity: "0" } });
    document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
    toast("Copied", "ok");
  }
}
export function downloadFile(filename, text, type = "text/plain") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---- markdown → HTML (small, safe-ish for our trusted outputs) -------- */
export function md(text) {
  let t = String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // code spans
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  // bold / italic
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  // headings
  t = t.replace(/^###\s?(.+)$/gm, "<h3>$1</h3>");
  t = t.replace(/^##\s?(.+)$/gm, "<h3>$1</h3>");
  // split into blocks, build lists/paragraphs
  const blocks = t.split(/\n{2,}/).map((b) => {
    const lines = b.split("\n");
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      return "<ul>" + lines.map((l) => "<li>" + l.replace(/^\s*[-*•]\s+/, "") + "</li>").join("") + "</ul>";
    }
    if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      return "<ol>" + lines.map((l) => "<li>" + l.replace(/^\s*\d+[.)]\s+/, "") + "</li>").join("") + "</ol>";
    }
    if (/^<h3>/.test(b)) return b;
    return "<p>" + b.replace(/\n/g, "<br>") + "</p>";
  });
  return blocks.join("");
}
export function stripMd(text) {
  return String(text).replace(/[#*`>]/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

/* ---- mascot ----------------------------------------------------------- */
/* Friendly "mochi" blob characters inspired by the moimoi reference.
   variant: 'green'|'pink'|'sky'|'butter'|'coral' ; mood changes the face. */
export function mascot(variant = "pink", mood = "happy", cls = "") {
  const colors = {
    green:  ["#BFD08A", "#9DB85F"],
    pink:   ["#FF8FC8", "#FF5FB0"],
    sky:    ["#A9C9F0", "#7FB0E8"],
    butter: ["#F7D85B", "#F0C835"],
    coral:  ["#FF8F84", "#FF6B5E"],
    grape:  ["#C7B3F0", "#A98FE0"],
  };
  const [c1, c2] = colors[variant] || colors.pink;
  const faces = {
    happy:  '<path d="M40 56c0-7 5-12 11-12s11 5 11 12" stroke="#1B1A17" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="38" cy="44" r="4.4" fill="#1B1A17"/><circle cx="64" cy="44" r="4.4" fill="#1B1A17"/>',
    wink:   '<path d="M40 54c3-4 8-4 11 0" stroke="#1B1A17" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M33 44c3-2 7-2 10 0" stroke="#1B1A17" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="64" cy="44" r="4.4" fill="#1B1A17"/>',
    wow:    '<ellipse cx="51" cy="56" rx="6" ry="8" fill="#1B1A17"/><circle cx="38" cy="44" r="4.8" fill="#1B1A17"/><circle cx="64" cy="44" r="4.8" fill="#1B1A17"/>',
    cool:   '<path d="M40 56c4 3 8 3 12 0" stroke="#1B1A17" stroke-width="4.5" fill="none" stroke-linecap="round"/><rect x="30" y="40" width="16" height="9" rx="4" fill="#1B1A17"/><rect x="55" y="40" width="16" height="9" rx="4" fill="#1B1A17"/>',
  };
  const blob = `46% 54% 58% 42% / 52% 44% 56% 48%`;
  return h("div", { class: `mascot-wrap ${cls}`, html: `
    <svg viewBox="0 0 102 102" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><radialGradient id="g_${variant}" cx="35%" cy="30%" r="75%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity=".55"/>
        <stop offset="45%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
      </radialGradient></defs>
      <g style="transform-origin:center"><path d="M51 6c20 0 39 13 39 39 0 24-17 51-39 51S12 69 12 45 31 6 51 6Z" fill="url(#g_${variant})"/>${faces[mood] || faces.happy}</g>
    </svg>` });
}

/* small inline svg blobs for hero backgrounds */
export function heroBlobs() {
  return h("div", { class: "hero__blobs", html: `
    <svg viewBox="0 0 400 220" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
      <circle cx="330" cy="40" r="70" fill="#ffffff" opacity=".25"/>
      <circle cx="370" cy="180" r="55" fill="#FF8FC8" opacity=".35"/>
      <path d="M20 150 q40 -60 90 -20 t90 10" stroke="#1B1A17" stroke-width="3" fill="none" opacity=".15"/>
    </svg>` });
}

/* loading skeleton block */
export function skeleton(lines = 3) {
  const box = h("div", { class: "shimmer", style: { padding: "16px" } });
  const widths = ["w-80", "", "w-60", "w-40"];
  for (let i = 0; i < lines; i++) box.append(h("div", { class: `skel-line ${widths[i % widths.length]}` }));
  return box;
}

/* a "mochi is thinking" inline indicator */
export function thinking(label = "mochi is thinking") {
  return h("div", { class: "row", style: { gap: "10px", color: "var(--muted)", fontWeight: "600", fontSize: "13.5px" } }, [
    h("span", { class: "typing", html: "<i></i><i></i><i></i>" }),
    h("span", { text: label }),
  ]);
}
