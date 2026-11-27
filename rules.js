/* Gluten rules engine. Pure functions, no DOM. Works in browser (window.GlutenRules) and Node (module.exports). */
(function (root) {
  // level: 'no' = contains gluten, 'check' = depends on source / cross-contact, 'ok' = usually fine but worth knowing
  const TERMS = [
    // --- contains gluten ---
    { t: 'wheat', level: 'no', why: 'Wheat contains gluten.', not: ['buckwheat'] },
    { t: 'wheaten', level: 'no', why: 'Wheaten anything (e.g. wheaten cornflour) is made from wheat.' },
    { t: 'barley', level: 'no', why: 'Barley contains gluten.' },
    { t: 'rye', level: 'no', why: 'Rye contains gluten.' },
    { t: 'oats', level: 'no', why: 'Oats contain avenin; in Australia oats can’t be labelled gluten free and most coeliacs avoid them.' },
    { t: 'oat', level: 'no', why: 'Oats contain avenin; in Australia oats can’t be labelled gluten free and most coeliacs avoid them.' },
    { t: 'oatmeal', level: 'no', why: 'Made from oats.' },
    { t: 'spelt', level: 'no', why: 'Spelt is a type of wheat.' },
    { t: 'triticale', level: 'no', why: 'Wheat × rye hybrid.' },
    { t: 'kamut', level: 'no', why: 'Khorasan wheat.' },
    { t: 'khorasan', level: 'no', why: 'Khorasan wheat.' },
    { t: 'durum', level: 'no', why: 'Durum is wheat.' },
    { t: 'semolina', level: 'no', why: 'Semolina is made from wheat.' },
    { t: 'farro', level: 'no', why: 'Farro is a wheat.' },
    { t: 'emmer', level: 'no', why: 'Emmer is a wheat.' },
    { t: 'einkorn', level: 'no', why: 'Einkorn is a wheat.' },
    { t: 'bulgur', level: 'no', why: 'Cracked wheat.' },
    { t: 'burghul', level: 'no', why: 'Cracked wheat.' },
    { t: 'couscous', level: 'no', why: 'Made from wheat semolina.' },
    { t: 'freekeh', level: 'no', why: 'Young green wheat.' },
    { t: 'seitan', level: 'no', why: 'Pure wheat gluten.' },
    { t: 'gluten', level: 'no', why: 'Gluten is listed as an ingredient or allergen.', not: ['gluten free', 'gluten-free', 'glutenfree', 'no gluten', 'free from gluten'] },
    { t: 'malt', level: 'no', why: 'Malt is usually made from barley.', not: ['maltodextrin', 'maltose', 'maltitol', 'maltol', 'isomalt', 'maltodextrine', 'rice malt'] },
    { t: 'malted', level: 'no', why: 'Malted grain is usually barley.' },
    { t: 'malt extract', level: 'no', why: 'Barley malt extract contains gluten.' },
    { t: 'malt vinegar', level: 'no', why: 'Malt vinegar is made from barley.' },
    { t: "brewer's yeast", level: 'no', why: 'Usually a by-product of beer brewing (barley).' },
    { t: 'brewers yeast', level: 'no', why: 'Usually a by-product of beer brewing (barley).' },
    { t: 'beer', level: 'no', why: 'Most beer is brewed from barley or wheat.' },
    { t: 'breadcrumbs', level: 'no', why: 'Usually wheat bread.' },
    { t: 'panko', level: 'no', why: 'Wheat breadcrumbs.' },
    { t: 'atta', level: 'no', why: 'Atta is wheat flour.' },
    { t: 'maida', level: 'no', why: 'Maida is refined wheat flour.' },
    { t: 'udon', level: 'no', why: 'Wheat noodles.' },
    { t: 'flour', level: 'check', au: true, why: 'Plain “flour” almost always means wheat. Check what it’s made from (rice, corn, tapioca are fine).', not: ['rice flour', 'corn flour', 'cornflour', 'tapioca flour', 'potato flour', 'soy flour', 'chickpea flour', 'besan flour', 'buckwheat flour', 'almond flour', 'coconut flour', 'sorghum flour', 'millet flour', 'maize flour', 'quinoa flour', 'arrowroot flour', 'teff flour', 'lupin flour', 'pea flour'] },
    // --- depends on source / cross contact ---
    { t: 'soy sauce', level: 'check', au: true, why: 'Regular soy sauce is brewed with wheat. Fine only if it says tamari or gluten free.', not: ['gluten free soy sauce', 'tamari'] },
    { t: 'teriyaki', level: 'check', au: true, why: 'Usually made with wheat-based soy sauce.' },
    { t: 'hoisin', level: 'check', au: true, why: 'Often contains wheat.' },
    { t: 'oyster sauce', level: 'check', au: true, why: 'Often thickened with wheat flour.' },
    { t: 'hydrolysed vegetable protein', level: 'check', au: true, why: 'Can be made from wheat, soy or corn. Check the source.' },
    { t: 'hydrolyzed vegetable protein', level: 'check', au: true, why: 'Can be made from wheat, soy or corn. Check the source.' },
    { t: 'hydrolysed plant protein', level: 'check', au: true, why: 'Can be made from wheat. Check the source.' },
    { t: 'vegetable protein', level: 'check', au: true, why: 'Plant protein can come from wheat. Check the source.', quiet: true },
    { t: 'textured vegetable protein', level: 'check', au: true, why: 'Usually soy, sometimes wheat.' },
    { t: 'yeast extract', level: 'check', au: true, why: 'Sometimes made from brewer’s (barley) yeast. Usually fine at the trace level, but strict avoiders check.' },
    { t: 'dextrin', level: 'check', au: true, why: 'Dextrin can be made from wheat starch.', not: ['maltodextrin', 'cyclodextrin', 'maltodextrine'] },
    { t: 'cereal', level: 'check', au: true, why: '“Cereal” could mean wheat, barley or oats.' },
    { t: 'starch', level: 'ok', why: 'Unspecified starch. In Australia a wheat source must be named, so plain starch is normally corn, tapioca or potato.', not: ['corn starch', 'cornstarch', 'maize starch', 'potato starch', 'tapioca starch', 'rice starch', 'pea starch'] },
    { t: 'rice malt', level: 'check', au: true, why: 'Rice malt syrup is usually gluten free, but some brands use barley enzymes.' },
    // --- usually fine, shown for reassurance ---
    { t: 'maltodextrin', level: 'ok', why: 'Highly refined sugar, usually from corn. Gluten free even when made from wheat; Coeliac Australia treats it as safe.' },
    { t: 'dextrose', level: 'ok', why: 'Refined sugar, gluten free even if wheat-derived.' },
    { t: 'glucose syrup', level: 'ok', why: 'Refined, gluten free even if wheat-derived (FSANZ exempts it).' },
    { t: 'caramel colour', level: 'ok', why: 'Gluten free.' },
    { t: 'natural flavours', level: 'ok', why: 'Usually fine. Wheat-based flavours must name wheat in Australia.' },
    { t: 'spices', level: 'ok', why: 'Pure spices are gluten free. Spice blends with fillers must name wheat.' },
  ];

  // "may contain" style statements
  const TRACE_RE = /(may\s+(also\s+)?contain|traces?\s+of|made\s+(on|in)\s+(equipment|a\s+facility|premises)|same\s+(equipment|facility|line))[^.]{0,80}/gi;
  const GF_RE = /gluten[\s-]?free|coeliac\s+australia|crossed\s+grain/i;

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) return 9;
    const m = a.length, n = b.length; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }

  function normalise(text) {
    return (text || '')
      .replace(/-\s*\n\s*/g, '')          // join hyphenated line breaks
      .replace(/[|\n\r\t]+/g, ' ')
      .replace(/[’`]/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Find the ingredients section so serving suggestions ("crunchy baguette") don't trigger.
  const LISTY = /\b(salt|sugar|spices?|flavou?rs?|oils?|starch|water|garlic|onion|herbs?|colou?r|acid|emulsifier|thickener|dextrose|milk|egg|soy|flour|yeast|vinegar)\b|%|\(\d{3}\)/gi;
  // Find the ingredients section so serving suggestions ("crunchy baguette") don't trigger.
  // Several places may say "ingredients" (e.g. "Australian ingredients" logo): pick the one followed by the most list-like text.
  function findIngredients(text) {
    const words = text.split(' ');
    let best = null;
    for (let i = 0; i < words.length; i++) {
      const w = words[i].toLowerCase().replace(/[^a-z]/g, '');
      if (!(w.length >= 8 && (w === 'ingredients' || lev(w, 'ingredients') <= 2))) continue;
      let rest = words.slice(i).join(' ');
      const stop = rest.slice(11).search(/nutrition|nutritional|servings per|store in|manufactured|best before|packed in|per 100|avg\.? ?qty/i);
      if (stop > 0) rest = rest.slice(0, stop + 11);
      const score = (rest.slice(0, 400).match(LISTY) || []).length;
      if (!best || score > best.score) best = { rest, score, before: words.slice(0, i).join(' ') };
    }
    if (!best || best.score < 2) return { section: text, found: false, before: '' };
    const allergen = (text.match(/(contains|allergen[a-z ]*)[:\s][^.]{0,120}/gi) || []).filter(s => !/contains\s+(at least|\d)/i.test(s));
    return { section: best.rest + (allergen.length ? ' ' + allergen.join('. ') : ''), found: true, before: best.before };
  }

  function tokens(s) { return s.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean); }

  // Match the terms against already-normalised text. Used for the ingredients section and for the text outside it.
  function findHits(low, toks, australian) {
    const hits = [];
    const seen = new Set();
    for (const term of TERMS) {
      const tw = term.t.split(' ');
      const tol = term.t.length >= 9 ? 2 : term.t.length >= 6 ? 1 : 0;
      for (let i = 0; i + tw.length <= toks.length; i++) {
        const win = toks.slice(i, i + tw.length).join(' ');
        const d = tol ? lev(win, term.t) : (win === term.t ? 0 : 9);
        if (d > tol) continue;
        // exclusions: any excluded phrase in the surrounding words, or the token itself is an excluded word
        const ctx = toks.slice(Math.max(0, i - 3), i + tw.length + 3).join(' ');
        if ((term.not || []).some(n => ctx.includes(n) || (!n.includes(' ') && lev(toks[i], n) <= 1))) continue;
        // single-word fuzzy hits inside a longer matched word are already covered
        if (seen.has(term.t)) continue;
        seen.add(term.t);
        hits.push({ term: term.t, level: australian && term.au ? 'ok' : term.level, why: australian && term.au ? AU_NOTE : term.why, quiet: term.quiet, seen: win, fuzzy: d > 0 });
      }
    }
    // Second pass for long terms split by OCR line breaks ("Vegeta ble Protein")
    const compact = low.replace(/[^a-z]/g, '');
    for (const term of TERMS) {
      const c = term.t.replace(/[^a-z]/g, '');
      if (seen.has(term.t) || c.length < 9 || term.not) continue;
      if (compact.includes(c)) { seen.add(term.t); hits.push({ term: term.t, level: australian && term.au ? 'ok' : term.level, why: australian && term.au ? AU_NOTE : term.why, quiet: term.quiet, seen: term.t, fuzzy: true }); }
    }
    // If a source is named in brackets after HVP etc, adjust
    for (const h of hits) {
      if (/protein/.test(h.term)) {
        const after = low.slice(low.indexOf(h.seen.split(' ').pop()), low.indexOf(h.seen.split(' ').pop()) + 40);
        if (/\((soy|soya|maize|corn|pea)/.test(after)) { h.level = 'ok'; h.why = 'Source is named and it isn’t wheat.'; }
      }
    }
    return hits;
  }

  const AU_NOTE = 'Australian labels must name wheat, barley, rye, oats or gluten in any ingredient. None is named, so this isn’t a gluten source.';
  function analyse(rawText, opts) {
    const australian = !opts || opts.australian !== false;
    const crossOk = !!(opts && opts.crossContactOk);
    const text = normalise(rawText);
    const { section, found, before } = findIngredients(text);
    // cross-contact statements are reported separately, not as ingredients
    const low = section.replace(TRACE_RE, ' ').toLowerCase();
    const toks = tokens(low);
    const hits = findHits(low, toks, australian);
    // hide the generic "vegetable protein" if the hydrolysed form already matched
    const final = hits.filter(h => !(h.quiet && hits.some(o => o !== h && o.term.endsWith(h.term))))
      .filter(h => !(h.term === 'oat' && hits.some(o => o.term === 'oats' || o.term === 'oatmeal')))
      .filter(h => !(h.term === 'malt' && hits.some(o => /^malt /.test(o.term) || o.term === 'malted')))
      .filter(h => !(h.term === 'starch' && hits.some(o => o.term === 'wheat')))

      .filter(h => !(h.term === 'flour' && hits.some(o => o.term === 'wheat')))
      .filter((h, i, a) => h.why === AU_NOTE || a.findIndex(o => o.why === h.why) === i)
      .filter((h, i, a) => !/^hydroly[sz]ed vegetable protein$/.test(h.term) || a.findIndex(o => /^hydroly[sz]ed vegetable protein$/.test(o.term)) === i);

    // Safety net: the OCR sometimes reads the ingredients before the word "Ingredients" (multi-column labels), so that text is outside the section.
    // A definite gluten grain found there is never reported as "no gluten": it makes the answer at least "Check".
    if (found && before) {
      const bl = before.replace(TRACE_RE, ' ').toLowerCase();
      for (const h of findHits(bl, tokens(bl), australian)) {
        if (h.level !== 'no' || final.some(o => o.term === h.term)) continue;
        final.push({ term: h.term, level: 'check', why: 'Found outside the ingredients list, so it may not be in this product (' + h.why.replace(/\.$/, '') + '). Check the packet.', seen: h.seen, fuzzy: h.fuzzy, outside: true });
      }
    }

    const traces = (text.match(TRACE_RE) || []).filter(s => /wheat|gluten|barley|rye|oat|cereal/i.test(s));
    for (const t of traces) final.push(crossOk
      ? { term: 'may contain', level: 'ok', why: 'Cross-contact warning only (“' + t.trim() + '”). It isn’t an ingredient, and cross-contact is allowed.', seen: t.trim() }
      : { term: 'may contain', level: 'check', why: 'Cross-contact warning: “' + t.trim() + '”. Many coeliacs avoid these.', seen: t.trim() });

    const gfClaim = GF_RE.test(text);
    const order = { no: 0, check: 1, ok: 2 };
    final.sort((a, b) => order[a.level] - order[b.level]);
    let verdict = 'yes';
    if (final.some(h => h.level === 'no')) verdict = 'no';
    else if (final.some(h => h.level === 'check')) verdict = 'check';
    const quality = toks.length < 3 ? 'poor' : found ? 'good' : 'partial';
    if (verdict === 'yes' && quality === 'poor') verdict = 'unknown';
    // Without an "Ingredients" heading, a "no gluten" answer needs a confident read of enough words. Otherwise it is "unclear", never "yes".
    let gated = false;
    if (verdict === 'yes' && !found && opts && typeof opts.readConfidence === 'number') {
      const words = toks.filter(w => w.length >= 3).length;
      if (opts.readConfidence < 60 || words < 8) { verdict = 'unknown'; gated = true; }
    }
    return { verdict, hits: final, gfClaim, ingredientsFound: found, section, quality, gated };
  }

  const api = { analyse, normalise, findIngredients, TERMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GlutenRules = api;
})(this);
