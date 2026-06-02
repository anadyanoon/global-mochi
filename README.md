# 🍡 mochi — your creative co-pilot

A cute-but-serious studio for **copywriting, campaign planning, creative ideation, and product strategy**. It feels like a strategist, copywriter, marketer and analyst sitting beside you — one that *amplifies* your creativity instead of replacing it.

mochi is a **zero-build static app**: just HTML, CSS and vanilla JavaScript modules. No bundler, no npm install, no server to deploy. Host the folder anywhere static (GitHub Pages is perfect) and it runs. Install it on your phone and desktop as an app (PWA). Your data and API key live **only in your browser** — there is no mochi backend.

---

## ✨ What it does

| Area | What you get |
|---|---|
| **Write** | High-quality copy for ads, emails, landing pages, social, product pages & headlines. Pick content type, tone(s), length, and how many variations. |
| **Ideate** | Brainstorm angles, hooks, names, narratives, taglines and deliberate "wildcards". Divergent options to react to — never one generic answer. |
| **Campaign** | End-to-end plans: big idea → hooks → which SKUs to hero → channel-by-channel copy → timeline → watch-outs. |
| **Products** | An AI merchandiser that ranks **which products to feature** for a goal (max revenue, move stock, high margin, seasonal, trending…) using your catalog's margin, trend, stock & seasonality. |
| **Insights** | A visual dashboard — revenue, margin, units, rising SKUs, an audience-flow curve, revenue-by-category bars, and an opportunity map — plus an AI analyst that reads the room. |
| **Everywhere** | Every result is **inline-editable**, copyable, savable to your Library, and refinable with one tap ("punchier", "weirder", "more premium"…). Understands typos and messy natural-language briefs. |

Your **brand voice** (name, audience, tone words, style notes, banned words) is injected into every generation, so output sounds like *you*.

---

## 🚀 Quick start (run it locally)

Because it uses JavaScript modules, open it through a tiny local server (not `file://`).

```bash
# from inside the mochi/ folder — pick any one:
python3 -m http.server 8000
# or
npx serve .
```

Then open **http://localhost:8000** and you'll meet mochi.

> First run shows a 2-step setup: connect a brain (your API key) and set your brand voice. You can skip and explore the sample catalog first.

---

## 🌍 Host it free on GitHub Pages

No build step, no deploy pipeline — GitHub serves the files directly.

1. **Create a repo** (e.g. `mochi`) and upload everything in this folder to it (keep the structure: `index.html` at the root, plus the `css/`, `js/` and `assets/` folders).
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Pick branch **`main`** and folder **`/ (root)`**, then **Save**.
5. Wait ~1 minute. Your app is live at:
   ```
   https://<your-username>.github.io/<repo-name>/
   ```

That URL is your website **and** your installable app. Done — no other hosting required.

> **Tip:** if you ever change files, GitHub Pages updates automatically on push. The app is also cached for offline use, so after an update do a hard refresh (or bump `CACHE` in `sw.js`) to force the new version.

---

## 📱 Install it as an app (phone + desktop)

mochi is a PWA, so it installs straight from the browser — no app store.

**iPhone / iPad (Safari):** open your Pages URL → tap **Share** → **Add to Home Screen**.
**Android (Chrome):** open the URL → menu **⋮** → **Install app** / **Add to Home screen**.
**Desktop (Chrome/Edge):** open the URL → click the **install icon** in the address bar (or menu → **Install mochi**).

It launches full-screen with its own icon and works offline (the AI calls still need internet, of course).

---

## 🔑 Connecting a brain (API key)

mochi talks **directly** from your browser to the AI provider using *your* key. Open **Studio** (bottom-right) → **mochi's brain**.

### Option A — Claude (Anthropic) — default
1. Get a key from the **Anthropic Console** (`console.anthropic.com`) → **API Keys**.
2. Provider: **Claude (Anthropic)**. Paste the key.
3. **Model:** a current Claude model name, e.g. `claude-sonnet-4-20250514` (great default) or `claude-opus-4-20250514` for the most capable.
4. **Test connection** → you should see "Connected!".

> Model names change over time. If a model errors with "not found", check Anthropic's docs for the current identifier and paste it in — the field is fully editable.

### Option B — OpenAI-compatible (OpenAI, OpenRouter, Together, local proxies…)
1. Provider: **OpenAI-compatible**.
2. Paste your key, set the **API base URL** (e.g. `https://api.openai.com/v1`, or your provider's), and a **Model** (e.g. `gpt-4o-mini`, `gpt-4o`, or any model your endpoint serves).
3. **Test connection**.

**Creativity slider** maps to the model's temperature — from "Precise & safe" to "Wild & surprising".

### A note on the key & CORS
- The key is stored in your browser's `localStorage` and sent only to the provider you chose. There is **no mochi server** that could see it.
- Anthropic's API is called with the `anthropic-dangerous-direct-browser-access` header so it works from the browser. This is appropriate for a personal/lean-team tool where each user brings their own key. If you'd rather not expose keys in-browser at all (e.g. a shared deployment), put a thin proxy in front and point the **OpenAI-compatible base URL** at it.

---

## 🎨 Make it yours (customize & edit)

Everything is plain files with heavy comments — edit freely.

- **Colors, fonts, shapes, shadows, motion:** all live as CSS variables at the top of `css/styles.css` (the `:root` block). Change the palette or radii and the whole app re-themes.
- **Fonts:** swap the Google Fonts `<link>` in `index.html` and the `--font-display` / `--font-body` variables.
- **Seed data:** the sample brand voice and product catalog are in `js/state.js` (the `defaults` object). Replace them with your real catalog, or just add/edit products in-app on the **Products** screen.
- **AI behaviour & prompts:** the shared "co-pilot rules" and brand-context builder are in `js/ai.js`. Each tool's prompt lives in its view file (`js/views/*.js`) — tweak the instructions, sections, or refine-buttons to taste.
- **Add a screen:** create `js/views/yourview.js` exporting a function that returns a DOM node, then register it in the `ROUTES` map in `js/app.js` (and add a nav entry if you want it in the bar).

### Your data is portable
**Studio → Your data** lets you **Export** a JSON backup (brand + catalog + library + settings) and **Import** it on another device or browser. **Reset** wipes everything back to defaults.

---

## 🗂️ Project structure

```
mochi/
├── index.html              # app shell: fonts, PWA meta, entry script
├── manifest.webmanifest    # PWA manifest (installable app)
├── sw.js                   # service worker (offline app-shell cache)
├── css/
│   └── styles.css          # the entire design system (edit :root to re-theme)
├── js/
│   ├── app.js              # controller: routing, nav, FAB, onboarding
│   ├── state.js            # localStorage store + seed data + export/import
│   ├── ai.js               # streaming AI client (Anthropic / OpenAI-compatible)
│   ├── ui.js               # DOM helpers, icons, toasts, modals, mascot, markdown
│   ├── components.js       # the editable, streaming result card
│   └── views/
│       ├── home.js         # hero + natural-language command bar + quick start
│       ├── write.js        # copywriting studio
│       ├── ideate.js       # brainstorming
│       ├── campaign.js     # end-to-end campaign planner
│       ├── products.js     # catalog (editable) + SKU recommender
│       ├── insights.js     # visual dashboard + AI analyst
│       ├── library.js      # saved work
│       └── profile.js      # brand voice + AI settings + data
└── assets/
    ├── icon-192.png, icon-512.png, icon-maskable.png, favicon.png
```

---

## ❓ Troubleshooting

- **Blank page / "module" errors:** you opened `index.html` via `file://`. Use a local server (see Quick start) or host on Pages.
- **"That API key was rejected" (401):** re-check the key and that the right provider is selected.
- **"Model not found" (404):** the model name is wrong or unavailable on your plan — paste a current one.
- **"Network/CORS issue":** check your connection; for OpenAI-compatible endpoints make sure the base URL is correct and allows browser requests (or front it with a proxy).
- **Updated files but seeing the old app:** hard-refresh, or bump the `CACHE` version string in `sw.js`.

---

Made to be opened every day. mochi keeps you in the driver's seat — it just makes the drive a lot more fun. 🤍
