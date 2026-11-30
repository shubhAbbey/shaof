import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Shubham\\.gemini\\antigravity-cli\\brain\\722464e0-0047-4047-bd5c-89fb21ecb624';

const viewports = [
  { name: 'p04_corrected_live_desktop_1440.png', width: 1440, height: 900, label: 'Desktop 1440px' },
  { name: 'p04_corrected_live_desktop_1680.png', width: 1680, height: 1050, label: 'Desktop 1680px' },
  { name: 'p04_corrected_live_tablet_1023.png', width: 1023, height: 1024, label: 'Tablet 1023px' },
  { name: 'p04_corrected_live_tablet_768.png', width: 768, height: 1024, label: 'Tablet 768px' },
  { name: 'p04_corrected_live_mobile_390.png', width: 390, height: 844, label: 'Mobile 390px' },
  { name: 'p04_corrected_desktop_1440_fullpage.png', width: 1440, height: 4200, label: 'Full Page Desktop 1440px' },
  { name: 'p04_corrected_mobile_390_fullpage.png', width: 390, height: 6000, label: 'Full Page Mobile 390px' },
];

async function capture() {
  for (const vp of viewports) {
    const outPath = path.join(artifactDir, vp.name);
    console.log(`Capturing ${vp.label} (${vp.width}x${vp.height}) -> ${outPath}`);
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--window-size=${vp.width},${vp.height}`,
      `--screenshot=${outPath}`,
      'http://localhost:3000/'
    ];
    
    try {
      cp.execFileSync(chromePath, args, { timeout: 25000 });
      if (fs.existsSync(outPath)) {
        const stats = fs.statSync(outPath);
        console.log(`[PASS] ${vp.name} captured (${stats.size} bytes)`);
      } else {
        console.log(`[FAIL] ${vp.name} not found after command`);
      }
    } catch (e) {
      console.error(`[ERROR] capturing ${vp.name}:`, e.message);
    }
  }
}

capture();
