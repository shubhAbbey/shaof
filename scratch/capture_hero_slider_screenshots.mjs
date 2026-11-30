import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Shubham\\.gemini\\antigravity-cli\\brain\\722464e0-0047-4047-bd5c-89fb21ecb624';
const tempProfileDir = path.join(os.tmpdir(), 'chrome_profile_hero_' + Date.now());

const viewports = [
  { name: 'p04_hero_slider_desktop_1440.png', width: 1440, height: 900, label: 'Hero Slider Desktop 1440px' },
  { name: 'p04_hero_slider_desktop_1680.png', width: 1680, height: 1050, label: 'Hero Slider Desktop 1680px' },
  { name: 'p04_hero_slider_tablet_1023.png', width: 1023, height: 1024, label: 'Hero Slider Tablet 1023px' },
  { name: 'p04_hero_slider_tablet_768.png', width: 768, height: 1024, label: 'Hero Slider Tablet 768px' },
  { name: 'p04_hero_slider_mobile_390.png', width: 390, height: 844, label: 'Hero Slider Mobile 390px' },
  { name: 'p04_hero_slider_desktop_1440_fullpage.png', width: 1440, height: 3500, label: 'Hero Slider Full Page Desktop' },
];

async function run() {
  const res = await fetch('http://localhost:3000/');
  console.log('Live HTTP GET / Status:', res.status);

  for (const vp of viewports) {
    const outPath = path.join(artifactDir, vp.name);
    console.log(`Capturing ${vp.label} -> ${outPath}`);
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--user-data-dir=${tempProfileDir}`,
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
        console.error(`[FAIL] ${vp.name} file was not created`);
      }
    } catch (e) {
      console.error(`[ERROR] capturing ${vp.name}:`, e.message);
    }
  }

  // Cleanup temp dir
  try {
    fs.rmSync(tempProfileDir, { recursive: true, force: true });
  } catch {}
}

run().catch(console.error);
