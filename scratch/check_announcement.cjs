const fs = require('fs');
const html = fs.readFileSync('scratch/live_check.html', 'utf8');

const matches = html.match(/<aside[^>]*aria-label="Announcement"[\s\S]*?<\/aside>/i);
if (matches) {
  console.log('Announcement HTML:', matches[0]);
} else {
  // search for Welcome to ATEEVRA
  const idx = html.indexOf('Welcome to ATEEVRA');
  console.log('Found "Welcome to ATEEVRA" at index:', idx);
  console.log('Surrounding text:', html.slice(Math.max(0, idx - 100), idx + 200));
}
