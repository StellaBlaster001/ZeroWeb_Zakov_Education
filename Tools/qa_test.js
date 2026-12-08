// ZERO WEB : ZAKOV - Automated Browser Visual QA Test Script
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const outDir = path.resolve('Tools/qa_out');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

async function runQa() {
  console.log('[QA] Launching headless Edge browser...');
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,720'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  const consoleLogs = [];
  page.on('console', (msg) => consoleLogs.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (err) => consoleLogs.push(`[PAGE ERROR] ${err.message}`));

  console.log('[QA] Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0', timeout: 15000 });

  // 1. Capture Bunker
  console.log('[QA] Capturing Bunker view...');
  await page.screenshot({ path: path.join(outDir, '01_bunker.png') });

  // 2. Click Raid Deploy button
  console.log('[QA] Opening Deploy modal...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find((el) => el.textContent && el.textContent.includes('열차 탑승'));
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: path.join(outDir, '02_deploy_modal.png') });

  // 3. Confirm Deploy into Forest map
  console.log('[QA] Entering Raid...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const b = btns.find((el) => el.textContent && el.textContent.includes('오염 지대 진입'));
    if (b) b.click();
  });
  await new Promise((r) => setTimeout(r, 2500)); // Wait for Three.js scene & textures to render

  // 4. Capture In-Raid 2.5D view
  console.log('[QA] Capturing In-Raid view...');
  await page.screenshot({ path: path.join(outDir, '03_in_raid_idle.png') });

  // 5. Test Aim & Shoot
  console.log('[QA] Testing Mouse move and Click shoot...');
  await page.mouse.move(800, 300);
  await new Promise((r) => setTimeout(r, 400));
  await page.mouse.down({ button: 'right' }); // ADS
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: path.join(outDir, '04_in_raid_ads.png') });

  // Shoot
  await page.keyboard.press('Space');
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: path.join(outDir, '05_in_raid_shoot.png') });

  await browser.close();
  console.log('[QA] Browser closed. Console logs count:', consoleLogs.length);
  fs.writeFileSync(path.join(outDir, 'console.log'), consoleLogs.join('\n'), 'utf8');
}

runQa().catch((err) => {
  console.error('[QA FAILED]', err);
  process.exit(1);
});
