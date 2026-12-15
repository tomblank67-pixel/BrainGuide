// Erzeugt die PNG-App-Icons aus public/logo.svg (einmalig bzw. nach Logo-Änderung ausführen).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const svg = fs.readFileSync(path.join(__dirname, '../public/logo.svg'), 'utf8');
  const browser = await chromium.launch();
  const targets = [['pwa-192.png', 192, true], ['pwa-512.png', 512, true], ['apple-touch-icon.png', 180, false]];
  for (const [name, size, rounded] of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    // iOS rundet Icons selbst ab und braucht ein randloses Quadrat.
    const s = rounded ? svg : svg.replace(/rx="112"/, 'rx="0"');
    await page.setContent(`<body style="margin:0">${s.replace(/width="512" height="512"/, `width="${size}" height="${size}"`)}</body>`);
    await page.screenshot({ path: path.join(__dirname, '../public', name), omitBackground: true });
    await page.close();
  }
  await browser.close();
})();
