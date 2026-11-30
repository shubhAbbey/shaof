const fs = require('fs');
const html = fs.readFileSync('scratch/live_localhost_3000.html', 'utf8');

// Look for headings
const h1s = html.match(/<h1[^>]*>[\s\S]*?<\/h1>/gi) || [];
console.log('H1 tags:', h1s);

const h2s = html.match(/<h2[^>]*>[\s\S]*?<\/h2>/gi) || [];
console.log('H2 tags:', h2s.slice(0, 10));

// Check for sections
const sections = html.match(/<section[^>]*>/gi) || [];
console.log('Sections count:', sections.length);
console.log('Section tags:', sections);

// Look for main content
const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
if (mainMatch) {
  console.log('Main length:', mainMatch[1].length);
  // first 1000 chars of main
  console.log('Main snippet (first 1000 chars):\n', mainMatch[1].slice(0, 1000));
} else {
  console.log('No <main> tag found!');
}

// Check title
const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
console.log('Title:', titleMatch ? titleMatch[1] : 'No title');
