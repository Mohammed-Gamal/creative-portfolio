/** Drives the interactive bits and reports what actually happened. */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const DIST = resolve(process.cwd(), 'dist');
const PORT = 4322;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.webmanifest': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = join(DIST, p);
  if (!f.startsWith(DIST) || !existsSync(f)) return res.writeHead(404).end('nope');
  res.writeHead(200, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(await readFile(f));
});
await new Promise((r) => server.listen(PORT, r));

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) problems.push(`console: ${m.text()}`); });
await page.route('**/api.github.com/**', (r) => r.abort());
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });

const ok = [];
const bad = [];
const check = (name, pass, extra = '') => (pass ? ok : bad).push(`${name}${extra ? ` — ${extra}` : ''}`);

const term = page.locator('#terminal textarea');
const scrollback = page.locator('#terminal .grid-paper');

async function run(cmd) {
  await term.fill(cmd);
  await term.press('Enter');
  await page.waitForTimeout(260);
  return (await scrollback.innerText()).trim();
}

await page.locator('#terminal').scrollIntoViewIfNeeded();
await page.waitForTimeout(500);
await term.click();

// 1. help
let out = await run('help');
check('help lists commands', out.includes('whoami') && out.includes('neofetch') && /not on this list/.test(out));

// 2. unknown command suggests a near match
out = await run('skils');
check('typo suggestion', /did you mean/.test(out) && /skills/.test(out), out.split('\n').slice(-2).join(' / '));

// 3. history with ArrowUp
await term.press('ArrowUp');
check('ArrowUp recalls last command', (await term.inputValue()) === 'skils', `got "${await term.inputValue()}"`);
await term.fill('');

// 4. Tab completion
await term.fill('neo');
await term.press('Tab');
check('Tab completes', (await term.inputValue()).trim() === 'neofetch', `got "${await term.inputValue()}"`);
await term.fill('');

// 5. clear
await run('clear');
check('clear empties the scrollback', (await scrollback.innerText()).trim().startsWith('~'), '');

// 6. whoami + neofetch render
out = await run('whoami');
check('whoami', out.includes('uid=1002'));
out = await run('neofetch');
check('neofetch', out.includes('caffeine') && /\d+ repos/.test(out));

// 7. navigation side effect
const beforeY = await page.evaluate(() => window.scrollY);
await run('projects');
await page.waitForTimeout(1200);
const afterY = await page.evaluate(() => window.scrollY);
check('projects scrolls the page', Math.abs(afterY - beforeY) > 300, `${beforeY} → ${afterY}`);

// 8. async command streams and can be interrupted
await page.locator('#terminal').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await term.click();
await term.fill('train');
await term.press('Enter');
await page.waitForTimeout(700);
const mid = await scrollback.innerText();
check('train streams epochs', /epoch\s+\d+\/10/.test(mid));
await term.press('Control+c');
await page.waitForTimeout(400);
const afterAbort = (await scrollback.innerText()).includes('^C');
check('ctrl-c interrupts', afterAbort);
await page.waitForTimeout(2600);

// 9. theme command
const themeBefore = await page.evaluate(() => document.documentElement.dataset.theme);
await run('theme light');
check('theme command switches', (await page.evaluate(() => document.documentElement.dataset.theme)) === 'light', `was ${themeBefore}`);
await run('theme dark');

// 10. overlay via backtick + Escape
await page.locator('body').click({ position: { x: 20, y: 400 } });
await page.keyboard.press('`');
await page.waitForTimeout(450);
check('backtick opens the overlay', await page.locator('[role="dialog"]').isVisible());
await page.keyboard.press('Escape');
await page.waitForTimeout(450);
check('escape closes the overlay', (await page.locator('[role="dialog"]').count()) === 0);

// 11. explorer search
await page.locator('#projects').scrollIntoViewIfNeeded();
const search = page.locator('input[type="search"]');
await search.fill('rust');
await page.waitForTimeout(400);
const rows = await page.locator('#projects ul li a[href*="github.com"]').count();
check('repo search filters', rows > 0 && rows < 8, `${rows} results for "rust"`);
await search.fill('');

// 12. konami
await page.locator('body').click({ position: { x: 20, y: 400 } });
for (const k of ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a']) {
  await page.keyboard.press(k);
}
await page.waitForTimeout(400);
check('konami fires', await page.locator('[role="status"]').isVisible());

// 13. keyboard reachability of the nav
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
const focusables = await page.evaluate(
  () => document.querySelectorAll('a[href], button:not([disabled]), input, select, textarea').length
);
check('focusable controls present', focusables > 25, `${focusables} controls`);

// 14. images have alt text, headings are ordered
const imgIssues = await page.evaluate(() =>
  [...document.images].filter((i) => !i.alt && !i.getAttribute('aria-hidden')).map((i) => i.currentSrc)
);
check('all images have alt text', imgIssues.length === 0, imgIssues.join(', '));
const headings = await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName));
check('exactly one h1', headings.filter((h) => h === 'H1').length === 1, headings.filter((h) => h === 'H1').length + ' found');

console.log('\nPASS');
for (const t of ok) console.log('  ✓', t);
if (bad.length) {
  console.log('\nFAIL');
  for (const t of bad) console.log('  ✗', t);
}
if (problems.length) {
  console.log('\nRUNTIME PROBLEMS');
  for (const p of [...new Set(problems)]) console.log('  !', p);
}
await browser.close();
server.close();
process.exit(bad.length ? 1 : 0);
