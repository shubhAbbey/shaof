const fs = require('fs');
const html = fs.readFileSync('scratch/live_check.html', 'utf8');
const matches = [...html.matchAll(/(.{0,60}orders above ₹999.{0,60})/g)];
matches.forEach((m, i) => console.log(`Match ${i+1}: ${m[1]}`));

const headerAnnouncement = html.match(/role="region"[\s\S]*?<\/aside>/i) || html.match(/announcement[\s\S]*?<\/div>/i);
if (headerAnnouncement) console.log('Header snippet:', headerAnnouncement[0].slice(0, 300));
