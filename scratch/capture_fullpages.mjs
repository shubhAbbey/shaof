import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Shubham\\.gemini\\antigravity-cli\\brain\\722464e0-0047-4047-bd5c-89fb21ecb624';

const fullPages = [
  { name: 'p04_live_desktop_1440_fullpage.png', width: 1440, height: 4200, label: 'Full Page Desktop 1440px' },
  { name: 'p04_live_mobile_390_fullpage.png', width: 390, height: 6000, label: 'Full Page Mobile 390px' },
];

for (const fp of fullPages) {
  const outPath = path.join(artifactDir, fp.name);
  console.log(`Capturing ${fp.label} -> ${outPath}`);
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=${fp.width},${fp.height}`,
    `--screenshot=${outPath}`,
    'http://localhost:3000/'
  ];
  try {
    cp.execFileSync(chromePath, args, { timeout: 25000 });
    const stats = fs.statSync(outPath);
    console.log(`[PASS] ${fp.name} captured (${stats.size} bytes)`);
  } catch (e) {
    console.error(`[ERROR] capturing ${fp.name}:`, e.message);
  }
}
