import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// We can run a small script in Chrome or inspect page HTML
async function findOverflow() {
  const res = await fetch('http://localhost:3000');
  const html = await res.text();
  
  // Look for fixed pixel widths like w-[...] or min-w-[...]
  const fixedWidths = html.match(/(?:min-w|max-w|w)-\[[^\]]+\]/g) || [];
  console.log('Fixed widths in HTML:', [...new Set(fixedWidths)]);
  
  // Check if any element has min-w greater than 390
  const largeMinW = html.match(/min-w-\[\d+px\]/g) || [];
  console.log('largeMinW:', largeMinW);
}

findOverflow();
