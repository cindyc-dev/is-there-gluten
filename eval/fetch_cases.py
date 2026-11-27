#!/usr/bin/env python3
"""Build the eval set from Open Food Facts: English-language Australian products that have an
ingredients photo and typed ingredients. Picks 45 products whose typed text contains gluten (by the app's
own rules) and 45 that do not, and downloads the photos to cache/images (not committed: CC BY-SA).

  python3 fetch_cases.py          # writes cache/cases.json and cache/images/<code>.jpg
"""
import json, os, random, re, subprocess, time, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('EVAL_CACHE', os.path.join(HERE, 'cache'))
UA = 'ocr-eval-script/1.0'
os.makedirs(os.path.join(CACHE, 'images'), exist_ok=True)

def get(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return r.read()
        except Exception:
            time.sleep(12)
    return None

products = {}
for page in range(1, 9):   # the API rate-limits; some pages fail and are skipped
    raw = get('https://world.openfoodfacts.org/api/v2/search?countries_tags=en:australia&page_size=100&page=%d'
              '&fields=code,lang,product_name,allergens_tags,ingredients_text_en,images' % page)
    try:
        for x in json.loads(raw)['products']: products[x['code']] = x
    except Exception:
        print('page', page, 'failed')
    time.sleep(8)

cands = []
for code, x in products.items():
    im = x.get('images', {}).get('ingredients_en'); text = (x.get('ingredients_text_en') or '').strip()
    if x.get('lang') != 'en' or not im or len(text) < 25 or im.get('sizes', {}).get('full', {}).get('w', 0) < 500: continue
    p = code if len(code) <= 8 else re.sub(r'^(...)(...)(...)(.*)$', r'\1/\2/\3/\4', code)
    cands.append(dict(code=code, name=x.get('product_name'), lang='en', allergens=x.get('allergens_tags') or [], truth=text,
                      url='https://images.openfoodfacts.org/images/products/%s/ingredients_en.%s.full.jpg' % (p, im['rev'])))

# reference verdict = the app's rules on the typed text (Sold in Australia on, cross-contact OK)
js = ("const R=require('../rules.js');const c=JSON.parse(require('fs').readFileSync(0,'utf8'));"
      "console.log(JSON.stringify(c.map(t=>R.analyse(t,{australian:true,crossContactOk:true}).verdict)))")
verdicts = json.loads(subprocess.run(['node', '-e', js], input=json.dumps([c['truth'] for c in cands]), capture_output=True, text=True, cwd=HERE).stdout)
for c, v in zip(cands, verdicts): c['cleanVerdict'] = v; c['tagGluten'] = 'en:gluten' in c['allergens']
random.Random(7).shuffle(cands)
pick = [c for c in cands if c['cleanVerdict'] == 'no'][:45] + [c for c in cands if c['cleanVerdict'] == 'check'][:15] + [c for c in cands if c['cleanVerdict'] == 'yes'][:45]
for c in pick:
    f = os.path.join(CACHE, 'images', c['code'] + '.jpg')
    if not os.path.exists(f):
        data = get(c['url']);
        if data: open(f, 'wb').write(data)
        time.sleep(.4)
json.dump(pick, open(os.path.join(CACHE, 'cases.json'), 'w'))
print(len(pick), 'cases')
