/**
 * Visual QA harness. Serves dist/ and screenshots it at several widths.
 *
 *   node scripts/shoot.mjs [--mobile] [--light] [--reduced] [--full] [--section=id]
 *
 * Not part of the build — it exists so the layout can be checked without a
 * human having to look at every breakpoint by hand.
 */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const DIST = resolve(process.cwd(), 'dist');
const OUT = resolve(process.cwd(), '.shots');
const PORT = 4321;

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain',
};

const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = join(DIST, p);
  if (!file.startsWith(DIST) || !existsSync(file)) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
});

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const arg = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];

await mkdir(OUT, { recursive: true });
await new Promise((r) => server.listen(PORT, r));

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

const viewports = has('--mobile')
  ? [{ name: 'mobile', width: 390, height: 844 }]
  : [{ name: 'desktop', width: 1440, height: 900 }];

const errors = [];
for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
    reducedMotion: has('--reduced') ? 'reduce' : 'no-preference',
    colorScheme: has('--light') ? 'light' : 'dark',
    hasTouch: vp.name === 'mobile',
    isMobile: vp.name === 'mobile',
  });
  const page = await context.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${vp.name}] ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`[${vp.name}] pageerror: ${e.message}`));

  // Block the live GitHub call so shots are deterministic (the snapshot renders).
  await page.route('**/api.github.com/**', (route) => route.abort());

  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
  if (has('--light')) await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
  await page.waitForTimeout(900);

  const suffix = [vp.name, has('--light') ? 'light' : 'dark', has('--reduced') ? 'reduced' : ''].filter(Boolean).join('-');

  const section = arg('section');
  if (section) {
    await page.evaluate((id) => document.getElementById(id)?.scrollIntoView(), section);
    await page.waitForTimeout(1400);
    await page.screenshot({ path: join(OUT, `${section}-${suffix}.png`) });
    console.log(`→ .shots/${section}-${suffix}.png`);
  } else if (has('--full')) {
    // Walk the page so every reveal has fired before the full-page capture.
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < height; y += vp.height * 0.8) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await page.waitForTimeout(170);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(OUT, `full-${suffix}.png`), fullPage: true });
    console.log(`→ .shots/full-${suffix}.png`);
  } else {
    await page.screenshot({ path: join(OUT, `hero-${suffix}.png`) });
    console.log(`→ .shots/hero-${suffix}.png`);
  }

  await context.close();
}

await browser.close();
server.close();

if (errors.length) {
  console.log('\nCONSOLE ISSUES:');
  for (const e of [...new Set(errors)]) console.log(' ', e);
} else {
  console.log('\nNo console errors or warnings.');
}
