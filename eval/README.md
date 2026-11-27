# Eval: does the OCR + rules pipeline give the right answer?

Photos of ingredient lists from [Open Food Facts](https://world.openfoodfacts.org) (data under ODbL, photos under CC BY-SA, so the
photos are not committed) with their volunteer-typed ingredients. The **reference answer** is this app's own `rules.js` run on the typed text,
so any difference comes from reading the photo.

```
python3 fetch_cases.py                       # builds cache/cases.json + cache/images (90 products: 45 with gluten, 45 without)
(cd .. && python3 -m http.server 8765 &)     # serve the app
node run_eval.js                             # every photo through the real UI: whole photo, no box, Sold in Australia on
python3 score.py                             # word recall, confusion table, missed gluten
```

`results.json` has every test case with the app's verdict before and after the safety fixes below.

## Results (90 English-language Australian labels, whole photo, no box)

| | Before fix | After fix |
|---|---|---|
| Gluten products flagged No or Check (of 45) | 36 | 38 |
| **Gluten products wrongly called "No gluten"** | **3** | **0** |
| Gluten products Unclear | 6 | 7 |
| Gluten-free products correctly "No gluten" (of 45) | 41 | 35 |
| Gluten-free products Unclear or Check | 4 | 10 |
| False alarms ("Gluten" on a gluten-free product) | 0 | 0 |

The fixes trade some correct answers for safe ones: six gluten-free products now say Unclear or Check instead of Yes.

## What was fixed

1. **Garbage text could say "No gluten".** Without an "Ingredients" heading, "No gluten" now needs a confident read (60% or better) of at least 8 words, otherwise the answer is Unclear (`readConfidence` option of `analyse`).
2. **Ingredients read before the heading were ignored** (multi-column labels). A definite gluten grain found outside the ingredients section now makes the answer at least Check.
3. **Upside-down photos read as junk.** If the first read has fewer than 6 confidently read words, the photo is turned 180 degrees and read again; the better read is kept, judged by OCR confidence and never by the verdict.
4. **The closer second read could lose words.** It is only used if it finds at least 75% as many words as the first read.

## Not fixed

Labels in other languages are read fine by the OCR but the rules only know English, so they cannot be judged (60 of the first 83 photos tried were not English and are not scored).
These are tidy close-ups; a handheld shot of a curved pack is harder.
