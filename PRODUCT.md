# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary (confirmed):** the owner — a creator running local Anima/ComfyUI on a Windows laptop (RTX 3060 Laptop 6 GB VRAM, Ryzen 7 5800H, 16 GB RAM) who uses 鹿Lu as a daily image-generation workbench inside DeepSeek Harness.
- **Secondary (confirmed):** friends and open-source users who install the plugin from GitHub and should be able to start working on first open without reading a manual.
- Both audiences matter equally: the owner's high-frequency flow must stay fast, and a newcomer must immediately understand where to begin.

## Product Purpose
鹿Lu is a DeepSeek Harness sidebar plugin that turns a local ComfyUI (Anima) install into a focused creative workbench: choose character / style / accelerator LoRAs, compose prompts with a 208-tag bilingual library, generate in one click, edit an image with one sentence, manage history, and continue from a phone on the same LAN.

Success means: repeated image generation is fast and pleasant for the owner, a first-time user understands the first action in seconds, and the interface never gets in the way of looking at images.

## Positioning
Not a cloud generator and not a generic ComfyUI node frontend. It lives inside DeepSeek Harness, uses the currently selected DSH model to optimize prompts before submission, manages local LoRA slots and Chinese-first tag discovery, and offers two-character RS regional sampling so a character LoRA only affects the girl's region. Everything stays on the local machine except the DSH model request the user has configured.

## Operating Context
- Windows 10/11 desktop; DeepSeek Harness desktop app with 鹿Lu as a left-sidebar panel.
- Local ComfyUI at 127.0.0.1:8188 with Anima base model, Qwen text encoder, Qwen image VAE, Turbo / style / character LoRAs.
- Phone on the same Wi‑Fi opens the mobile web page (default port 8787, token-protected, LAN HTTP).
- Recurring rituals: drafting a scene by tapping tags and typing a request, generating a batch, scanning history thumbnails, dragging a history image into the edit card, tweaking edit strength, downloading or deleting results.
- Generation is slow enough (seconds to tens of seconds) that the interface is watched during work; images are the main content.

## Capabilities and Constraints
- **LoRA slots:** character / style / accelerator, each with weight slider; selection and weight persist to `lora_active.json`. LoRA library scans `loraDir`, supports search, category filters, covers, delete.
- **Tags:** 208 bilingual tags in groups; click adds its prompt words, clicking an already-active tag removes only what it added.
- **Generate:** one click sends the current request + selected LoRAs to ComfyUI; the prompt is always optimized first by the active DSH model (failure/empty result never submits). ComfyUI auto-starts when needed. Downloaded PNGs are stripped of prompt metadata.
- **Regional mode:** when the request has `1girl + 1boy` and a character LoRA is selected, generation uses RS MultiCharacter Sampler with the character LoRA on the girl region only, style/accelerator global; 768×1024, 10 steps Turbo, progressive start 0.7, `normal` LoRA mode. Toggle “双人分区” in the generate card; automatically falls back to the classic global workflow when RS nodes are missing or the scene doesn't qualify. Edit never applies the character LoRA.
- **Edit:** one-sentence edit (Anima img2img) with optional automatic local mask; source from history drag, generated result, upload, or phone photo; strength slider.
- **History:** thumbnail grid, large viewer, single save, drag-select multi, batch ZIP download, permanent delete (record + copy + original), drag a history thumbnail straight onto the edit card.
- **Mobile web companion:** select LoRA / weight, tags, generate, edit, history; token required; no delete-LoRA or folder-opening endpoints.
- **Stack:** single-file React (`createElement`) client in `client.js` injected as a DSH client module; Node backend `index.js` + `lib/*.js`; all CSS lives in a template literal in `client.js`; no bundler; tests via `node --test`.
- **Constraints:** Windows-first; ComfyUI is required for actual generation; public repo must never contain model files, images, tokens, personal paths or runtime data; all user data stays local; mobile is cleartext LAN only; 6 GB VRAM means no heavy always-on animation.
- **Open/undecided:** non-Turbo regional path is unit-tested but not run on real hardware; no other blocking product decisions.

## Brand Commitments
- Name **鹿Lu**; Chinese-first interface and copy.
- **Day/Night dual themes** with a visible toggle and remembered selection must remain.
- Public repository stays portable and privacy-safe (no models, images, tokens or personal paths).
- Existing functionality is preserved through the redesign; the user did not ask to remove features.
- **Standing visual preference (chosen on the direction decision page, 2026-12-29):** the user deliberately chose the category standard — a clean, direct, conventional tool interface. Execute that canon at full commitment: light neutral surfaces, one clear accent, standard controls, no themed costumes, no irony, no smuggled quirks, no decorative gold/gradient/glass/glow.
- **Quality-bar assumption (user skipped the benchmark question, so this is inferred, not confirmed):** sit alongside Linear, Raycast and Vercel Dashboard for finish and restraint: precise spacing and type hierarchy, calm colour used only for meaning, crisp states.

## Evidence on Hand
- Working source at this project root: `client.js`, `index.js`, `lib/*.js`, `test/*.test.mjs`.
- Existing UI captures on this machine: `E:\dsh\ark\LoraPicker_data\ui_day_preview.png`, `ui_night_preview.png`, `ui_day_cards_preview.png`, `ui_premium_preview.png`.
- Real generated samples exist locally in ComfyUI output/history but are not shipped in the repo.
- No testimonials, benchmarks, pricing or commercial claims exist; do not invent any.

## Product Principles
1. **The image is the hero.** Chrome and controls recede; results, history and the next action dominate.
2. **One obvious next action.** Opening the panel should make the first step clear in seconds for a newcomer, while keeping the owner's repeated flow one click away.
3. **Local and private by default.** Files, weights, history and tokens never leave the machine.
4. **Forgiving power.** Advanced behaviour (prompt optimization, regional sampling, auto masks, auto-start) happens automatically with visible, reversible controls.
5. **Calm craft over decoration.** Hierarchy, spacing, type and colour carry the quality; no effect exists just to look fancy.

## Accessibility & Inclusion
- Keyboard-operable controls with visible focus states; respect `prefers-reduced-motion`; responsive layouts for the desktop panel and the mobile web page.
- Target WCAG AA text contrast in both themes; touch targets on mobile comfortable for thumbs; primary copy in Simplified Chinese with English locale strings kept for the existing i18n structure.
