# Is There Gluten? (or can your gluten-free friend eat it?)

A static, serverless web app: photo of an ingredients list → on-device OCR → gluten verdict.
Nothing is uploaded anywhere.

**Live:** https://cindyc-dev.github.io/is-there-gluten/

## How it works (four steps, made for easy reading)

1. **Add a photo**: take one, or choose from photos/files (drag and paste also work on desktop).
2. **Reading**: the whole photo is straightened (auto-deskew) and read, with a live time estimate. The text reader is preloaded in the background.
3. **Mark the ingredients**: every word that was read is outlined on the photo; you drag a box around just the ingredients and everything outside it is ignored. Kip the koala shows how the first time. A "Words crooked or upside down?" section lets you turn or tilt the photo and read again.
4. **Answer**: a stamp (Yes / Check / No / Hmm) with a dancing or sad Kip, an ingredient-by-ingredient list, the OCR confidence, a view of what was read overlaid on the photo, and a text box to fix typos. "Show everything on one page" (under Extra info) switches to a single-page layout.

## Settings (both on by default, remembered per device)

- **Sold in Australia**: Australian labels must name wheat, barley, rye, oats and gluten in every ingredient (FSANZ / PEAL), so source-dependent ingredients with no gluten source named (hydrolysed vegetable protein, soy sauce, yeast extract, plain flour…) count as gluten free.
- **Cross-contact is OK**: "may contain traces of wheat/gluten" statements don't trigger a warning.

## Run locally

    python3 -m http.server 8000
    # open http://localhost:8000

(It must be served over http(s), not opened as file://, because the OCR runs in a Web Worker.)

## Deploy (GitHub Pages / Netlify / Cloudflare Pages)

Push this folder as-is to a repo and turn on Pages. All files are static.
A phone camera upload needs HTTPS, which these hosts give you.

## What's inside

| File | What it is |
|---|---|
| `index.html` | UI, deskew, image preparation, OCR, marking step, optional AI second opinion |
| `rules.js` | Gluten rules engine (pure JS, also runs in Node: `require('./rules.js').analyse(text)`) |
| `tesseract.min.js`, `worker.min.js` | tesseract.js 7.0.0 (Apache-2.0) |
| `core7/*.wasm.js` | tesseract.js-core 7.0.0 WASM builds (relaxed-SIMD, SIMD, plain); the right one is picked at runtime |
| `lang/eng.traineddata.gz` | English LSTM model, `@tesseract.js-data/eng` 4.0.0_best_int (~2.9 MB) |
| `samples/` | The two McCormick test packets |
| `eval/` | Scripts and results of the OCR + rules eval on 90 Open Food Facts labels |

## Rules (`rules.js`)

- finds the "Ingredients" section (fuzzy, and picks the candidate followed by the most list-like text, so the "Australian ingredients" logo doesn't win), stopping at the nutrition panel;
- fuzzy-matches about 60 terms (Levenshtein ≤1–2 depending on length, plus a no-spaces pass for words split across lines);
- exclusions (buckwheat, maltodextrin vs malt, gluten-free, rice flour…);
- "may contain / traces of" statements are pulled out separately as cross-contact warnings;
- levels: `no` (gluten), `check` (depends on source: HVP, soy sauce, yeast extract, unnamed flour…), `ok` (shown for reassurance);
- **safety rules** from the eval: a definite gluten grain found outside the ingredients section makes the answer at least Check; without an "Ingredients" heading, "No gluten" needs a confident read (`readConfidence` ≥ 60 and at least 8 words) or the answer is Unclear.

## Pipeline

1. **Image**: EXIF-rotated, auto-deskewed (ink in small tiles is projected at trial angles; the sharpest angle wins), optional manual turn/tilt, scaled, greyscaled, contrast stretched.
2. **First read**: Tesseract LSTM, page segmentation mode 3, word boxes kept. If few words are read confidently the photo is also tried upside down.
3. **Mark**: words inside your box are kept; the boxed area is read again, enlarged, and used if it didn't lose words.
4. **Rules**, then the verdict, ingredient list and confidence panel.
5. **Optional LLM second opinion**, fully client-side: Chrome's built-in Prompt API (`LanguageModel`, Gemini Nano) or WebLLM 0.2.87 + `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` on WebGPU (~1 GB, cached after first load).

## Eval

See [`eval/README.md`](eval/README.md). On 90 English-language Australian labels (whole photo, no box) the app no longer says "No gluten" for any product whose typed ingredients contain gluten (3 before the fixes). It is English-only, and handheld photos of curved packs are harder than these close-ups.
