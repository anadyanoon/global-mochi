/* ============================================================================
   views/library.js — saved work
   ========================================================================== */
import { h, icon, toast, openModal, copyText, downloadFile, md, stripMd, mascot } from "../ui.js";
import { Store } from "../state.js";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "copy", label: "Copy" },
  { id: "ideas", label: "Ideas" },
  { id: "campaign", label: "Campaigns" },
  { id: "product", label: "Products" },
];

export function LibraryView({ navigate }) {
  let filter = "all";
  const page = h("div", { class: "page" });
  page.append(
    h("div", { class: "stack-sm" }, [
      h("h1", { class: "page-title", text: "Library" }),
      h("p", { class: "lead", text: "Everything you’ve saved — reopen, tweak, copy or export." }),
    ])
  );

  const filterRow = h("div", { class: "chip-row" });
  FILTERS.forEach((fl) => {
    const chip = h("button", { class: "chip" + (fl.id === filter ? " is-on" : ""), onclick: () => { filter = fl.id; [...filterRow.children].forEach((c) => c.classList.remove("is-on")); chip.classList.add("is-on"); render(); } }, [fl.label]);
    filterRow.append(chip);
  });

  const list = h("div", { class: "stack" });

  function render() {
    list.innerHTML = "";
    const items = Store.get("library").filter((w) => filter === "all" || w.kind === filter);
    if (!items.length) {
      list.append(h("div", { class: "empty" }, [
        mascot("butter", "happy", "float"),
        h("h3", { text: "Nothing here yet" }),
        h("p", { class: "tiny", text: "Save a draft or idea and it’ll appear here." }),
        h("button", { class: "btn btn--accent btn--sm", onclick: () => navigate("write") }, [icon("write"), "Start writing"]),
      ]));
      return;
    }
    items.forEach((w) => {
      const card = h("div", { class: "prod", style: { gridTemplateColumns: "40px 1fr auto", cursor: "pointer" }, onclick: () => view(w) }, [
        h("div", { class: "prod__emoji", style: { fontSize: "18px" }, text: emoji(w.kind) }),
        h("div", {}, [
          h("div", { class: "prod__name", text: w.label }),
          h("div", { class: "prod__meta", text: `${new Date(w.at).toLocaleDateString()} · ${preview(w.text)}` }),
        ]),
        icon("arrow"),
      ]);
      list.append(card);
    });
  }
  Store.subscribe("library", render);
  render();

  function view(w) {
    const bodyText = h("div", { class: "result__body", html: md(w.text) });
    const body = h("div", {}, [
      h("div", { class: "row gap-sm", style: { marginBottom: "12px" } }, [
        h("button", { class: "btn btn--ghost btn--sm", onclick: () => copyText(stripMd(w.text)) }, [icon("copy"), "Copy"]),
        h("button", { class: "btn btn--ghost btn--sm", onclick: () => downloadFile(`${slug(w.label)}.txt`, stripMd(w.text)) }, [icon("download"), "Export"]),
        h("button", { class: "btn btn--ghost btn--sm", style: { color: "var(--coral)", marginLeft: "auto" }, onclick: () => { Store.removeWork(w.id); toast("Deleted"); modal.close(); } }, [icon("trash"), "Delete"]),
      ]),
      bodyText,
    ]);
    const modal = openModal({ title: w.label, body });
  }

  page.append(filterRow, list);
  return page;
}

function emoji(k) { return ({ copy: "✍️", ideas: "💡", campaign: "🎯", product: "🏷️" })[k] || "⭐"; }
function preview(t) { return stripMd(t).replace(/\n/g, " ").slice(0, 60) + "…"; }
function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "mochi"; }
