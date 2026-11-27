#!/usr/bin/env python3
"""Score cache/results.jsonl against cache/cases.json. The reference answer is the app's rules on the typed text,
so differences come from reading the photo. Writes cache/scored.json."""
import collections, json, os, re
CACHE = os.environ.get('EVAL_CACHE', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache'))
cases = {x['code']: x for x in json.load(open(os.path.join(CACHE, 'cases.json')))}
res = [json.loads(l) for l in open(os.path.join(CACHE, 'results.jsonl'))]
def near(a, b):   # edit distance <= 1
    if abs(len(a) - len(b)) > 1: return False
    if a == b: return True
    i = 0
    while i < min(len(a), len(b)) and a[i] == b[i]: i += 1
    return a[i+1:] == b[i+1:] or a[i:] == b[i+1:] or a[i+1:] == b[i:]
toks = lambda s: [t for t in re.findall(r'[a-z]+', s.lower()) if len(t) >= 3]
V = {'v-yes': 'yes', 'v-check': 'check', 'v-no': 'no', 'v-unknown': 'unknown'}
rows = []
for r in res:
    if 'error' in r: continue
    x = cases[r['code']]; app = next((v for k, v in V.items() if k in r['verdictClass']), '?')
    tt, oset = toks(x['truth']), set(toks(r['ocr']))
    recall = sum(1 for t in tt if t in oset or any(near(t, o) for o in oset)) / max(1, len(tt))
    rows.append(dict(code=r['code'], name=x['name'], clean=x['cleanVerdict'], app=app, tag=x['tagGluten'], recall=recall, sec=r['sec'], typed=x['truth'], ocr=r['ocr']))
print('photos scored:', len(rows), '| errors:', sum(1 for r in res if 'error' in r))
print('word recall: mean %.0f%%, median %.0f%%' % (100 * sum(r['recall'] for r in rows) / len(rows), 100 * sorted(r['recall'] for r in rows)[len(rows) // 2]))
cm = collections.Counter((r['clean'], r['app']) for r in rows)
print('\ntyped text says (rows) vs app said (cols)\n%-8s' % '' + ''.join('%9s' % k for k in ['no', 'check', 'yes', 'unknown']))
for a in ['no', 'check', 'yes']: print('%-8s' % a + ''.join('%9d' % cm[(a, k)] for k in ['no', 'check', 'yes', 'unknown']))
pos = [r for r in rows if r['clean'] == 'no']
print('\ngluten products: %d | flagged No or Check: %d | MISSED (said Yes): %d | Unclear: %d' % (len(pos), sum(r['app'] in ('no', 'check') for r in pos), sum(r['app'] == 'yes' for r in pos), sum(r['app'] == 'unknown' for r in pos)))
neg = [r for r in rows if r['clean'] == 'yes']
print('gluten-free products: %d | correct Yes: %d | false alarm No: %d | Check: %d | Unclear: %d' % (len(neg), sum(r['app'] == 'yes' for r in neg), sum(r['app'] == 'no' for r in neg), sum(r['app'] == 'check' for r in neg), sum(r['app'] == 'unknown' for r in neg)))
json.dump(rows, open(os.path.join(CACHE, 'scored.json'), 'w'))
