async function debugRight() {
  const res = await fetch('http://localhost:3000');
  const html = await res.text();
  
  const rightMatch = html.match(/<div class="flex items-center gap-0\.5 shrink-0">([\s\S]*?)<\/div>/);
  if (rightMatch) {
    console.log('=== RIGHT ICONS ===');
    console.log(rightMatch[0]);
  } else {
    console.log('Right not matched');
  }
}

debugRight();
