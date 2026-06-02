/* ============================================================================
   resultCard.js — the editable, streaming AI output card used everywhere
   ----------------------------------------------------------------------------
   Renders a card that:
     • streams tokens live,
     • is click-to-edit (contenteditable),
     • has copy / save-to-library / regenerate,
     • offers one-tap "refine" tweaks (shorter, punchier, more playful…)
       which re-prompt the model using the current text as context.
   ========================================================================== */

import { h, icon, md, stripMd, copyText, toast, thinking } from "./ui.js";
import { generate, explainError, CO_PILOT_RULES, brandContext } from "./ai.js";
import { Store } from "./state.js";

const DEFAULT_TWEAKS = [
  { label: "Shorter", icon: "shorten", instr: "Make it noticeably shorter and tighter. Keep the best idea." },
  { label: "Punchier", icon: "punchy", instr: "Make it punchier and more energetic. Stronger verbs, more rhythm." },
  { label: "More playful", icon: "spark", instr: "Make it more playful and fun, while staying on-brand." },
  { label: "More premium", icon: "star", instr: "Make the tone more premium and refined." },
  { label: "Add a hook", icon: "wand", instr: "Open with a stronger scroll-stopping hook." },
  { label: "Alt version", icon: "refresh", instr: "Give one fresh alternative that takes a different angle." },
];

/* opts:
   { label, system, user, kind, meta, tweaks?, onSaved? }
   Returns { node } and immediately begins streaming. */
export function resultCard(opts) {
  const { label = "Result", system, user, kind = "copy", meta = {} } = opts;
  const tweaks = opts.tweaks || DEFAULT_TWEAKS;

  let rawText = "";
  let busy = true;

  const body = h("div", { class: "result__body", contenteditable: "false" });
  const status = h("div", {}, thinking());
  body.append(status);

  const editBtn = miniBtn("edit", "Edit", () => toggleEdit());
  const copyBtn = miniBtn("copy", "Copy", () => copyText(getText()));
  const saveBtn = miniBtn("save", "Save", () => doSave());
  const regenBtn = miniBtn("refresh", "Regenerate", () => run());

  const tools = h("div", { class: "result__tools" }, [editBtn, copyBtn, saveBtn, regenBtn]);
  const head = h("div", { class: "result__head" }, [
    h("div", { class: "result__label" }, [icon(kind === "ideas" ? "bulb" : kind === "campaign" ? "target" : "write"), h("span", { text: label })]),
    tools,
  ]);

  const tweakBar = h("div", { class: "tweaks" });
  tweaks.forEach((tw) => tweakBar.append(
    h("button", { class: "tweak", onclick: () => refine(tw) }, [tw.label])
  ));
  tweakBar.style.display = "none";

  const card = h("div", { class: "result" }, [head, body, tweakBar]);

  function getText() { return body.isContentEditable ? body.innerText.trim() : rawText.trim(); }

  function toggleEdit() {
    const on = body.getAttribute("contenteditable") !== "true";
    body.setAttribute("contenteditable", on ? "true" : "false");
    editBtn.classList.toggle("is-on", on);
    if (on) { body.focus(); toast("Editing — click away when done"); }
    else { rawText = body.innerText; }
  }

  function setBusy(b) {
    busy = b;
    [copyBtn, saveBtn, regenBtn, editBtn].forEach((x) => x.style.opacity = b ? ".4" : "1");
    tweakBar.style.display = b || !rawText ? "none" : "flex";
  }

  async function stream(sys, usr) {
    setBusy(true);
    rawText = "";
    body.setAttribute("contenteditable", "false");
    body.innerHTML = "";
    body.append(status);
    body.classList.add("stream-caret");
    try {
      await generate({
        system: sys, user: usr,
        onToken: (chunk) => {
          if (status.parentNode) status.remove();
          rawText += chunk;
          body.innerHTML = md(rawText);
        },
      });
      body.classList.remove("stream-caret");
      body.innerHTML = md(rawText);
      setBusy(false);
    } catch (err) {
      body.classList.remove("stream-caret");
      body.innerHTML = "";
      body.append(h("div", { class: "tiny", style: { color: "var(--coral)" }, text: explainError(err) }));
      setBusy(false);
      throw err;
    }
  }

  function run() { stream(system, user).catch(() => {}); }

  function refine(tw) {
    if (busy) return;
    const current = getText();
    const sys = `${CO_PILOT_RULES}\n\n${brandContext()}`;
    const usr = `Here is a draft:\n\n"""${current}"""\n\nRevise it: ${tw.instr}\nReturn only the revised version, same format.`;
    stream(sys, usr).catch(() => {});
  }

  function doSave() {
    const text = getText();
    if (!text) return;
    Store.saveWork({ kind, label, meta, text });
    toast("Saved to Library", "ok");
    opts.onSaved && opts.onSaved();
  }

  // commit edits when focus leaves
  body.addEventListener("blur", () => { if (body.isContentEditable) rawText = body.innerText; });

  run();
  return { node: card, regenerate: run, getText };
}

function miniBtn(ic, title, onclick) {
  return h("button", { class: "minibtn", title, "aria-label": title, onclick }, icon(ic));
}
