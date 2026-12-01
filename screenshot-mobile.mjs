// Usage : node screenshot-mobile.mjs <url> [label] [sélecteur CSS]
// Capture mobile 390px (pleine page) → "./temporary screenshots/screenshot-N-mobile[-label].png"
import puppeteer from 'puppeteer';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'temporary screenshots');
const [url = 'http://localhost:3000', label, selector] = process.argv.slice(2);

if (url.startsWith('file:')) { console.error('Utiliser http://localhost, pas file://'); process.exit(1); }

await mkdir(OUT, { recursive: true });
const nums = (await readdir(OUT))
  .map((f) => /^screenshot-(\d+)/.exec(f)?.[1]).filter(Boolean).map(Number);
const n = (nums.length ? Math.max(...nums) : 0) + 1;
const file = path.join(OUT, `screenshot-${n}-mobile${label ? `-${label}` : ''}.png`);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 600));
  // Signale un éventuel débordement horizontal
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 0) console.warn(`Débordement horizontal : ${overflow}px`);
  if (selector) {
    const el = await page.$(selector);
    if (!el) throw new Error(`Sélecteur introuvable : ${selector}`);
    await el.scrollIntoView();
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: file });
  } else {
    await page.screenshot({ path: file, fullPage: true });
  }
  console.log(file);
} finally {
  await browser.close();
}
