const fs = require('fs');
const crypto = require('crypto');

const files = [
  'apps/storefront/public/images/ateevra-logo.png',
  'apps/storefront/public/images/ateevra-logo-white.png',
  'apps/storefront/public/images/ateevra-a-mark.png',
  'apps/storefront/public/images/ateevra-a-mark-white.png',
  'apps/storefront/public/images/ateevra-logo-cropped.png',
  'apps/storefront/src/components/ui/ateevra-loader.tsx'
];

files.forEach(f => {
  const buf = fs.readFileSync(f);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  console.log(`${f}: ${hash}`);
});
