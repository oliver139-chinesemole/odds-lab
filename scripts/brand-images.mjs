// Generate the link-preview image and the app icons (original artwork, no casino brands).
//   node scripts/brand-images.mjs   → public/og-image.png, public/icons/*.png
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const out = new URL('../public/', import.meta.url).pathname;
mkdirSync(`${out}icons`, { recursive: true });

const card = (rank, suit, color, rot, x, y) => `
  <div style="position:absolute;left:${x}px;top:${y}px;width:170px;height:238px;border-radius:16px;background:#fff;
    box-shadow:0 18px 40px rgba(0,0,0,.45);transform:rotate(${rot}deg);font-family:Helvetica,Arial,sans-serif;color:${color};">
    <div style="position:absolute;left:16px;top:10px;font-size:44px;font-weight:800;line-height:1">${rank}</div>
    <div style="position:absolute;left:18px;top:58px;font-size:34px;line-height:1">${suit}</div>
    <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px">${suit}</div>
    <div style="position:absolute;right:16px;bottom:10px;font-size:44px;font-weight:800;line-height:1;transform:rotate(180deg)">${rank}</div>
  </div>`;

const og = `<!doctype html><html><body style="margin:0">
<div style="width:1200px;height:630px;position:relative;overflow:hidden;font-family:Helvetica,Arial,sans-serif;
  background:radial-gradient(ellipse at 70% 45%, #1d6b49 0%, #114330 45%, #0c2219 100%);color:#ecf8f0">
  <div style="position:absolute;left:72px;top:72px;display:flex;align-items:center;gap:20px">
    <div style="width:84px;height:84px;border-radius:20px;background:#0c3325;display:flex;align-items:center;justify-content:center;
      font-family:Georgia,serif;font-size:56px;color:#2dd4bf;border:3px solid #2dd4bf">%</div>
    <div style="font-size:64px;font-weight:800;letter-spacing:-1px">Odds Lab</div>
  </div>
  <div style="position:absolute;left:72px;top:210px;width:600px;font-size:54px;font-weight:800;line-height:1.1;letter-spacing:-0.5px">
    Learn the math behind casino games
  </div>
  <div style="position:absolute;left:72px;top:360px;width:560px;font-size:28px;line-height:1.35;color:#cfe6d8">
    Probabilities, expected value and best decisions for blackjack, Hold’em, baccarat, roulette and craps.
  </div>
  <div style="position:absolute;left:72px;bottom:64px;font-size:26px;font-weight:700;color:#2dd4bf">
    Free · Fake chips only · No real money
  </div>
  ${card('A', '♠', '#111827', -14, 700, 150)}
  ${card('K', '♥', '#c81e1e', 0, 820, 120)}
  ${card('7', '♦', '#c81e1e', 14, 940, 150)}
  <div style="position:absolute;right:70px;bottom:62px;font-family:Georgia,serif;font-style:italic;font-size:34px;color:#facc15">
    EV = Σ p·x
  </div>
</div></body></html>`;

const icon = (size, maskable) => `<!doctype html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;
  background:${maskable ? '#114330' : 'transparent'}">
  <div style="width:${maskable ? size : size * 0.92}px;height:${maskable ? size : size * 0.92}px;border-radius:${maskable ? 0 : size * 0.2}px;
    background:radial-gradient(ellipse at 60% 40%, #1d6b49, #0c3325);display:flex;align-items:center;justify-content:center">
    <div style="font-family:Georgia,serif;color:#2dd4bf;font-size:${size * (maskable ? 0.5 : 0.62)}px;line-height:1">%</div>
  </div>
</div></body></html>`;

const browser = await chromium.launch();
const shoot = async (html, w, h, path, transparent = false) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.screenshot({ path, omitBackground: transparent });
  await page.close();
};
await shoot(og, 1200, 630, `${out}og-image.png`);
await shoot(icon(192, false), 192, 192, `${out}icons/icon-192.png`, true);
await shoot(icon(512, false), 512, 512, `${out}icons/icon-512.png`, true);
await shoot(icon(512, true), 512, 512, `${out}icons/icon-maskable-512.png`);
await shoot(icon(180, true), 180, 180, `${out}icons/apple-touch-icon.png`);
await browser.close();
console.log('Wrote public/og-image.png and public/icons/*.png');
