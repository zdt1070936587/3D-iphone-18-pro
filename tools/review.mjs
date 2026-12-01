#!/usr/bin/env node
// Review loop for the iPhone page: loads the built page in headless Chromium, freezes it at each state through
// window.LIVE.freeze(), screenshots every one and tiles them into a contact sheet.
//   node tools/review.mjs teardown-out/dist/iphone-18-pro.html
import fs from 'node:fs';
import {createRequire} from 'node:module';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const SKILL = process.env.TEARDOWN_SKILL || path.join(os.homedir(), '.codebuddy', 'skills', 'teardown');
const {chromium} = createRequire(path.join(SKILL, 'package.json'))('playwright');

const html = path.resolve(process.argv[2] || 'teardown-out/dist/iphone-18-pro.html');
const out = path.resolve(process.argv[3] || 'teardown-out/review');
fs.mkdirSync(out, {recursive: true});

// [name, state] — every step, every view, every display toggle, the iris at both ends
const STATES = [
  ['00-hero-assembled', {s: 0, view: 'hero', labels: 1}],
  ['01-hero-display', {s: 0.2, view: 'hero', labels: 1}],
  ['02-hero-battery', {s: 0.4, view: 'hero', labels: 1}],
  ['03-hero-board', {s: 0.58, view: 'hero', labels: 1}],
  ['04-hero-full', {s: 1, view: 'hero', labels: 1}],
  ['05-front-full', {s: 1, view: 'front', labels: 0}],
  ['06-back-assembled', {s: 0, view: 'back', labels: 1}],
  ['07-side-full', {s: 1, view: 'side', labels: 1}],
  ['08-plan-70', {s: 0.7, view: 'plan', labels: 1}],
  ['09-camera-open', {s: 0.72, view: 'camera', labels: 1, ap: 0}],
  ['10-camera-f4', {s: 0.72, view: 'camera', labels: 1, ap: 3}],
  ['11-xray-board', {s: 0.5, view: 'hero', labels: 1, xray: 1}],
  ['12-no-labels', {s: 0.3, view: 'hero', labels: 0}],
];

const browser = await chromium.launch({args: ['--use-angle=d3d11', '--force_high_performance_gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--enable-webgl', '--hide-scrollbars']});
const page = await browser.newPage({viewport: {width: 1600, height: 900}, deviceScaleFactor: 1});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200));
});
await page.goto(pathToFileURL(html).href, {waitUntil: 'load'});
try {
  await page.waitForFunction(() => window.LIVE && window.LIVE.frameNo > 3, null, {timeout: 60000});
} catch (e) {
  const hasLive = await page.evaluate(() => ({live: !!window.LIVE, frames: window.LIVE ? window.LIVE.frameNo : -1}));
  console.log(JSON.stringify({failed: String(e.message).split('\n')[0], hasLive, errors}, null, 1));
  await browser.close();
  process.exit(1);
}
const files = [];
let i = 0;
for (const [name, state] of STATES) {
  await page.evaluate((st) => window.LIVE.freeze(st), state);
  const f0 = await page.evaluate(() => window.LIVE.frameNo);
  await page.waitForFunction((n) => window.LIVE.frameNo > n + 14, f0, {timeout: 30000});
  const file = path.join(out, `r${String(i).padStart(2, '0')}-${name}.png`);
  await page.screenshot({path: file});
  files.push(file);
  i++;
}
const info = await page.evaluate(() => ({tier: window.LIVE.tier, frames: window.LIVE.frameNo}));
console.log(JSON.stringify({page: info, errors}, null, 1));
await browser.close();
fs.writeFileSync(path.join(out, 'files.txt'), files.map((f) => f.replaceAll('\\', '/')).join('\n'));
console.log(files.map((f) => path.basename(f)).join('\n'));
