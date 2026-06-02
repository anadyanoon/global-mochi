/* ============================================================================
   views/profile.js — brand voice + AI settings + data
   ========================================================================== */
import { h, icon, toast, mascot, copyText, downloadFile, openModal } from "../ui.js";
import { Store, defaults } from "../state.js";
import { testConnection, explainError, hasKey } from "../ai.js";

const TONE_WORDS = ["warm", "witty", "bold", "premium", "playful", "minimal", "friendly", "confident", "cheeky", "calm", "expert", "hype"];

export function ProfileView({ navigate, params = {} }) {
  const page = h("div", { class: "page" });
  const brand = Store.get("brand");
  const settings = Store.get("settings");

  page.append(
    h("div", { class: "between" }, [
      h("div", { class: "stack-sm" }, [
        h("h1", { class: "page-title", text: "Studio setup" }),
        h("p", { class: "lead", text: "Teach mochi your voice and connect its brain." }),
      ]),
      mascot("sky", "happy", "float"),
    ])
  );

  /* ============ Brand voice ============ */
  const nameIn = inp(brand.name, "Acme Co.");
  const oneLinerIn = inp(brand.oneLiner, "We make…");
  const audienceIn = area(brand.audience, "Who are you talking to?");
  const notesIn = area(brand.notes, "Quirks: sentence length, spelling, do’s & don’ts…");
  const avoidIn = inp(brand.avoidWords, "words to ban, comma separated");

  let tones = new Set(brand.voice || []);
  const toneRow = h("div", { class: "chip-row" });
  TONE_WORDS.forEach((t) => {
    const chip = h("button", { class: "chip" + (tones.has(t) ? " is-on" : ""), onclick: () => { tones.has(t) ? tones.delete(t) : tones.add(t); chip.classList.toggle("is-on"); } }, [t]);
    toneRow.append(chip);
  });

  const brandCard = h("div", { class: "card stack" }, [
    h("div", { class: "between" }, [h("h2", { class: "section", text: "Brand voice" }), h("span", { class: "badge ink", text: "used on every draft" })]),
    f("Brand name", nameIn),
    f("One-liner", oneLinerIn),
    f("Audience", audienceIn),
    f("Tone words", toneRow),
    f("Style notes", notesIn),
    f("Never use", avoidIn),
    h("button", { class: "btn btn--ink btn--block", onclick: saveBrand }, [icon("save"), "Save voice"]),
  ]);

  function saveBrand() {
    Store.patch("brand", {
      name: nameIn.value.trim() || "Your Brand",
      oneLiner: oneLinerIn.value.trim(),
      audience: audienceIn.value.trim(),
      notes: notesIn.value.trim(),
      avoidWords: avoidIn.value.trim(),
      voice: [...tones],
    });
    toast("Voice saved — drafts will sound like you", "ok");
  }

  /* ============ AI connection ============ */
  let provider = settings.provider;

  const providerChips = h("div", { class: "chip-row" }, [
    provChip("anthropic", "Claude (Anthropic)"),
    provChip("openai", "OpenAI-compatible"),
  ]);
  function provChip(id, label) {
    const chip = h("button", { class: "chip" + (provider === id ? " is-on" : ""), onclick: () => { provider = id; [...providerChips.children].forEach((c) => c.classList.toggle("is-on", c.dataset.id === id)); syncProvider(); } }, [label]);
    chip.dataset.id = id;
    return chip;
  }

  const keyIn = h("input", { class: "input", type: "password", value: settings.apiKey, placeholder: "Paste your API key", autocomplete: "off" });
  const showKey = h("button", { class: "btn btn--ghost btn--sm", onclick: () => { keyIn.type = keyIn.type === "password" ? "text" : "password"; } }, ["Show"]);
  const modelIn = h("input", { class: "input", value: settings.model, placeholder: "model name" });
  const baseUrlField = f("API base URL", h("input", { class: "input", value: settings.baseUrl, placeholder: "https://api.openai.com/v1", id: "baseurl" }));
  const baseUrlIn = baseUrlField.querySelector("#baseurl");

  const creativity = h("input", { type: "range", min: 0, max: 1, step: 0.05, value: settings.creativity, class: "range" });
  const creativityLabel = h("span", { class: "tiny", text: creativityText(settings.creativity) });
  creativity.addEventListener("input", () => creativityLabel.textContent = creativityText(creativity.value));

  const testBtn = h("button", { class: "btn btn--ghost flex-1", onclick: doTest }, [icon("spark"), "Test connection"]);
  const saveAiBtn = h("button", { class: "btn btn--accent flex-1", onclick: saveAi }, [icon("save"), "Save"]);

  const modelHint = h("div", { class: "hint", html: modelHintHTML(provider) });

  const aiCard = h("div", { class: "card stack" }, [
    h("div", { class: "between" }, [h("h2", { class: "section", text: "mochi’s brain" }), keyStatus()]),
    h("p", { class: "tiny", style: { marginTop: "-6px" }, text: "Your key is stored only in this browser and sent straight to the provider. There’s no mochi server." }),
    f("Provider", providerChips),
    f("API key", h("div", { class: "row gap-sm" }, [keyIn, showKey])),
    baseUrlField,
    h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: "Model" }), modelIn, modelHint]),
    h("div", { class: "field", style: { marginBottom: 0 } }, [
      h("div", { class: "between" }, [h("label", { text: "Creativity", style: { margin: 0 } }), creativityLabel]),
      creativity,
    ]),
    h("div", { class: "row gap-sm" }, [testBtn, saveAiBtn]),
  ]);

  function syncProvider() {
    baseUrlField.style.display = provider === "openai" ? "block" : "none";
    modelHint.innerHTML = modelHintHTML(provider);
    if (provider === "anthropic" && !modelIn.value.startsWith("claude")) modelIn.value = "claude-sonnet-4-20250514";
    if (provider === "openai" && modelIn.value.startsWith("claude")) modelIn.value = "gpt-4o-mini";
  }
  syncProvider();

  function saveAi() {
    Store.patch("settings", {
      provider,
      apiKey: keyIn.value.trim(),
      model: modelIn.value.trim() || (provider === "anthropic" ? "claude-sonnet-4-20250514" : "gpt-4o-mini"),
      baseUrl: baseUrlIn.value.trim() || "https://api.openai.com/v1",
      creativity: +creativity.value,
      onboarded: true,
    });
    toast("Saved", "ok");
    refreshStatus();
  }

  async function doTest() {
    saveAi();
    testBtn.disabled = true;
    const orig = testBtn.innerHTML; testBtn.textContent = "Testing…";
    try {
      const ok = await testConnection();
      toast(ok ? "Connected! mochi is ready 🎉" : "Got a response — looks connected.", "ok");
    } catch (err) {
      toast(explainError(err), "err");
    } finally {
      testBtn.disabled = false; testBtn.innerHTML = ""; testBtn.append(icon("spark"), document.createTextNode("Test connection"));
    }
  }

  function keyStatus() {
    return h("span", { class: "badge", style: hasKey() ? { background: "#dff5e8", color: "#1f9d57" } : { background: "var(--pink-2)", color: "var(--accent-2)" }, text: hasKey() ? "Connected" : "Not connected" });
  }
  function refreshStatus() {
    const fresh = keyStatus();
    aiCard.querySelector(".badge").replaceWith(fresh);
  }

  /* ============ Data ============ */
  const dataCard = h("div", { class: "card stack" }, [
    h("h2", { class: "section", text: "Your data" }),
    h("p", { class: "tiny", style: { marginTop: "-6px" }, text: "Brand, catalog and library live in this browser. Back them up or move them to another device." }),
    h("div", { class: "grid-2 collapse" }, [
      h("button", { class: "btn btn--ghost", onclick: exportData }, [icon("download"), "Export"]),
      h("button", { class: "btn btn--ghost", onclick: importData }, [icon("upload"), "Import"]),
    ]),
    h("button", { class: "btn btn--ghost btn--block", style: { color: "var(--coral)" }, onclick: resetData }, [icon("trash"), "Reset everything"]),
  ]);

  function exportData() {
    downloadFile(`mochi-backup-${new Date().toISOString().slice(0, 10)}.json`, Store.exportJSON(), "application/json");
    toast("Backup downloaded", "ok");
  }
  function importData() {
    const input = h("input", { type: "file", accept: "application/json", style: { display: "none" } });
    input.addEventListener("change", () => {
      const file = input.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { try { Store.importJSON(reader.result); toast("Imported 🎉", "ok"); setTimeout(() => navigate("profile"), 300); } catch { toast("That file couldn’t be read", "err"); } };
      reader.readAsText(file);
    });
    document.body.append(input); input.click(); input.remove();
  }
  function resetData() {
    const body = h("div", {}, [
      h("p", { style: { marginBottom: "16px" }, text: "This wipes your brand voice, catalog edits, settings and saved library. Can’t be undone." }),
      h("div", { class: "row gap-sm" }, [
        h("button", { class: "btn btn--ghost flex-1", onclick: () => modal.close() }, ["Keep my data"]),
        h("button", { class: "btn flex-1", style: { background: "var(--coral)", color: "#fff" }, onclick: () => { Store.reset(); toast("Reset done"); modal.close(); setTimeout(() => navigate("home"), 300); } }, ["Reset"]),
      ]),
    ]);
    const modal = openModal({ title: "Reset everything?", body });
  }

  page.append(aiCard, brandCard, dataCard, h("div", { class: "center tiny", style: { paddingTop: "10px" }, html: "made with 🤍 · mochi is a static app — your data never leaves your device" }));

  if (params.focus === "ai") setTimeout(() => aiCard.scrollIntoView({ behavior: "smooth" }), 60);
  return page;

  /* helpers */
  function f(label, control) { return h("div", { class: "field", style: { marginBottom: 0 } }, [h("label", { text: label }), control]); }
  function inp(val, ph) { return h("input", { class: "input", value: val || "", placeholder: ph }); }
  function area(val, ph) { return h("textarea", { class: "textarea", rows: 2, value: val || "", placeholder: ph }); }
}

function creativityText(v) {
  v = +v;
  if (v < 0.35) return "Precise & safe";
  if (v < 0.7) return "Balanced";
  if (v < 0.9) return "Creative";
  return "Wild & surprising";
}
function modelHintHTML(provider) {
  return provider === "anthropic"
    ? `Tip: <code>claude-sonnet-4-20250514</code> (great default) or <code>claude-opus-4-20250514</code>. See README for current names.`
    : `Works with OpenAI, OpenRouter, Together, local proxies. e.g. <code>gpt-4o-mini</code>, <code>gpt-4o</code>. Set the matching base URL above.`;
}
