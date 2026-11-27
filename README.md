# Is There Gluten? (or can your gluten-free friend eat it?)

A static, serverless web app: photo of an ingredients list → on-device OCR → gluten verdict.
Nothing is uploaded anywhere.

**Live:** https://cindyc-dev.github.io/is-there-gluten/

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
| `index.html` | UI, image crop + preprocessing, OCR, optional AI second opinion |
| `rules.js` | Gluten rules engine (pure JS, also runs in Node: `require('./rules.js').analyse(text)`) |
| `tesseract.min.js`, `worker.min.js` | tesseract.js 7.0.0 (Apache-2.0) |
| `core7/*.wasm.js` | tesseract.js-core 7.0.0 WASM builds (relaxed-SIMD, SIMD, plain); the right one is picked at runtime |
| `lang/eng.traineddata.gz` | English LSTM model, `@tesseract.js-data/eng` 4.0.0_best_int (~2.9 MB) |
| `samples/` | The two McCormick test packets |

## Pipeline

1. **Image**: EXIF-rotated, optional drag-to-crop, upscaled to ~2000 px wide, greyscaled, contrast stretched (1st–99th percentile).
2. **OCR**: Tesseract LSTM, page segmentation mode 3 (auto). Mode 3 beat 6 and 11 on the test photos.
3. **Rules** (`rules.js`):
   - finds the "Ingredients" section (fuzzy, and picks the candidate followed by the most list-like text,
     so the "Australian ingredients" logo doesn't win), stopping at the nutrition panel;
   - fuzzy-matches about 60 terms (Levenshtein ≤1–2 depending on length, plus a no-spaces pass for words split across lines);
   - exclusions (buckwheat, maltodextrin vs malt, gluten-free, rice flour…);
   - "may contain / traces of" statements are pulled out separately as cross-contact warnings;
   - levels: `no` (gluten), `check` (depends on source: HVP, soy sauce, yeast extract, unnamed flour…), `ok` (shown for reassurance).
4. **Optional LLM second opinion**, both fully client-side:
   - Chrome's built-in Prompt API (`LanguageModel`, Gemini Nano) with a JSON-schema `responseConstraint`.
   - WebLLM 0.2.87 + `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` on WebGPU (~1 GB, cached after first load).
   The LLM fixes OCR typos and returns JSON; "Re-check using AI's cleaned list" feeds that back through the rules.

## Test results on the sample photos (whole photo, no crop)

- Caribbean Jerk → **Yes**. Maltodextrin (read as "altodextrin"), natural flavours and spices shown as OK.
- Vietnamese Style → **Yes** with "Sold in Australia" ticked (hydrolysed vegetable protein has no wheat named). Unticked → **Check**.
