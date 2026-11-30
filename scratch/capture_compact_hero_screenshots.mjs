import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Shubham\\.gemini\\antigravity-cli\\brain\\722464e0-0047-4047-bd5c-89fb21ecb624';

const viewports = [
  { name: 'p04_compact_hero_desktop_1440.png', width: 1440, height: 900, label: 'Compact Hero Desktop 1440px' },
  { name: 'p04_compact_hero_desktop_1680.png', width: 1680, height: 1050, label: 'Compact Hero Desktop 1680px' },
  { name: 'p04_compact_hero_tablet_1023.png', width: 1023, height: 1024, label: 'Compact Hero Tablet 1023px' },
  { name: 'p04_compact_hero_tablet_768.png', width: 768, height: 1024, label: 'Compact Hero Tablet 768px' },
  { name: 'p04_compact_hero_mobile_390.png', width: 390, height: 844, label: 'Compact Hero Mobile 390px' },
  { name: 'p04_compact_hero_desktop_1440_fullpage.png', width: 1440, height: 3500, label: 'Compact Hero Full Page Desktop' },
];

async function run() {
  // First, verify HTTP response
  const res = await fetch('http://localhost:3000/');
  const html = await res.text();
  console.log('Live HTTP GET / Status:', res.status);
  
  // Verify compact hero classes
  console.log('min-h-[260px]:', html.includes('min-h-[260px]'));
  console.log('rounded-xl:', html.includes('rounded-xl'));
  console.log('min-h-[70px]:', html.includes('min-h-[70px]'));
  console.log('rounded-lg:', html.includes('rounded-lg'));
  console.log('py-2 sm:py-3 lg:py-4:', html.includes('py-2 sm:py-3 lg:py-4'));

  for (const vp of viewports) {
    const outPath = path.join(artifactDir, vp.name);
    console.log(`Capturing ${vp.label} -> ${outPath}`);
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
      const stats = fs.statSync(outPath);
      console.log(`[PASS] ${vp.name} captured (${stats.size} bytes)`);
    } catch (e) {
      console.error(`[ERROR] capturing ${vp.name}:`, e.message);
    }
  }
}

run().catch(console.error);
