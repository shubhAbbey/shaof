const fs = require('fs');
const content = fs.readFileSync('scratch/live_global_settings.json', 'utf8').replace(/^\uFEFF/, '');
const data = JSON.parse(content);
console.log('Global settings data:', JSON.stringify(data, null, 2));
