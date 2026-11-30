import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Shubham\\.gemini\\antigravity-cli\\brain\\722464e0-0047-4047-bd5c-89fb21ecb624';

function capture(name, width, height) {
  const outPath = path.join(artifactDir, name);
  const userDir = path.join(process.env.TEMP, 'cr_vp_' + name.replace(/[^a-z0-9]/gi, '_'));
  console.log(`Capturing ${name}...`);
  cp.execFileSync(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--user-data-dir=${userDir}`,
    `--window-size=${width},${height}`,
    `--screenshot=${outPath}`,
    'http://localhost:3000/'
  ], { timeout: 30000 });
  if (fs.existsSync(outPath)) {
    console.log(`[SUCCESS] ${name}: ${fs.statSync(outPath).size} bytes`);
  }
}

capture('p04_mobile_fullscreen_hero_390.png', 390, 844);
capture('p04_tablet_fullscreen_hero_768.png', 768, 1024);
capture('p04_desktop_hero_1440.png', 1440, 900);
