// Browser smoke test: recorder (REC pressed with a fake recognizer), summary, deck, settings, archive (mocked GitHub).
// Asserts no page errors and no sideways scroll at 360×640 and 640×360.
// Usage: node scripts/smoke.mjs [shotDir]   (needs `npm run build` first)
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const shots = process.argv[2];
const srv = spawn('npx', ['vite', 'preview', '--port', '4318', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch(process.env.CI ? {} : { executablePath: '/opt/pw-browsers/chromium' });
const URL = 'http://localhost:4318/idea-deck/';
const INDEX = [{ folder: '2026-12-01-thirsty-plant', title: 'Thirsty Plant', pitch: 'Snap the soil.', minutes: 12, sentAt: Date.UTC(2026, 11, 1) }];
let fail = 0;
try {
  for (const [w, h] of [[360, 640], [640, 360]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => {
      class FakeRec { start() { setTimeout(() => { this.onspeechstart?.(); this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: 'a plant app that tells me when to water' }], { isFinal: true })] }); }, 150); } stop() {} abort() {} }
      window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec;
      if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('no mic in smoke'));
      localStorage.setItem('idea-deck.settings.v1', JSON.stringify({ state: { table: 'charcoal', haptics: true, ghToken: 'test', claudeKey: '', ideasRepo: 'AMXTH/ideas' }, version: 0 }));
    });
    await ctx.route('https://api.github.com/**', (r) => r.request().url().includes('index.json')
      ? r.fulfill({ json: { content: Buffer.from(JSON.stringify(INDEX)).toString('base64'), sha: 'x' } })
      : r.fulfill({ json: { content: Buffer.from('---\ntitle: "Thirsty Plant"\n---\n\n## Summary\n\nA plant helper.\n').toString('base64') } }));
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const check = async (name) => {
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (shots) await page.screenshot({ path: `${shots}/${w}x${h}-${name}.png` });
      const ok = over <= 0 && errs.length === 0;
      if (!ok) fail++;
      console.log(`${ok ? '✓' : '✗'} ${w}x${h} ${name}${over > 0 ? ` overflow ${over}px` : ''}${errs.length ? ' ' + errs.join(' | ') : ''}`);
      errs.length = 0;
    };
    await page.goto(URL + '#rec'); await page.waitForSelector('.key');
    await page.locator('.key').dispatchEvent('pointerdown'); await page.waitForTimeout(800);
    await check('recording');
    await page.locator('.key').dispatchEvent('pointerdown'); await page.waitForTimeout(300);
    await page.getByRole('switch', { name: 'Show summary' }).click(); await page.waitForTimeout(300);
    await check('summary');
    await page.evaluate(() => { location.hash = '#deck'; }); await page.waitForSelector('.tape');
    await check('deck');
    await page.evaluate(() => { location.hash = '#settings'; }); await page.waitForSelector('.settings');
    await check('settings');
    await page.evaluate(() => { location.hash = '#archive'; }); await page.waitForSelector('.arc-head');
    await page.locator('.arc-head').first().click(); await page.waitForSelector('.arc-body h4');
    await check('archive');
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); }
process.exit(fail ? 1 : 0);
