// Runs every photo through the real app in headless Chromium: whole photo, no box, default settings.
//   node run_eval.js [baseUrl]      needs: the app served at baseUrl (python3 -m http.server 8765 in the repo root) and Playwright
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const CACHE = process.env.EVAL_CACHE || path.join(__dirname, 'cache'), BASE = process.argv[2] || 'http://localhost:8765/';
const cases = JSON.parse(fs.readFileSync(path.join(CACHE, 'cases.json'))), W = 3;
(async () => {
  const b = await chromium.launch(), out = fs.createWriteStream(path.join(CACHE, 'results.jsonl'));
  const lane = async k => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' })).newPage();
    await p.goto(BASE); await p.evaluate(() => { localStorage.setItem('gf-demo', '1'); localStorage.setItem('gf-au', '1'); localStorage.setItem('gf-cc', '1'); });
    await p.reload(); await p.waitForTimeout(1500);
    for (let i = k; i < cases.length; i += W) {
      const x = cases[i], t0 = Date.now(), rec = { code: x.code };
      try {
        await p.setInputFiles('#fileLib', path.join(CACHE, 'images', x.code + '.jpg'));
        await p.waitForFunction(() => document.getElementById('stepTxt').textContent.includes('Mark'), null, { timeout: 150000 });
        await p.click('#wholeBtn'); await p.click('#markNext');
        await p.waitForFunction(() => document.getElementById('stepTxt').textContent.includes('Answer'), null, { timeout: 150000 });
        rec.ocr = await p.inputValue('#txt'); rec.verdictClass = await p.evaluate(() => document.getElementById('verdict').className);
        rec.conf = (await p.innerText('#conf')).split('\n')[0]; rec.sec = Math.round((Date.now() - t0) / 100) / 10;
        await p.click('#again');
      } catch (e) { rec.error = String(e).slice(0, 120); await p.reload(); await p.waitForTimeout(1500); }
      out.write(JSON.stringify(rec) + '\n');
    }
  };
  await Promise.all([...Array(W).keys()].map(lane)); out.end(); await b.close(); console.log('done');
})();
