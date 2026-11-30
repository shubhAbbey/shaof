import cp from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// We can launch Chrome with --remote-debugging-port to test interactions
console.log('Testing live browser runtime on http://localhost:3000/...');

// Fetch the page with curl / fetch to verify response headers and timing
async function checkNetwork() {
  const t0 = Date.now();
  const res = await fetch('http://localhost:3000/');
  const t1 = Date.now();
  console.log(`[Network] GET / Status: ${res.status} in ${t1 - t0}ms`);
  console.log(`[Network] Content-Type: ${res.headers.get('content-type')}`);
  console.log(`[Network] Cache-Control: ${res.headers.get('cache-control')}`);
}

checkNetwork().catch(console.error);
