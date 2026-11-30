const fs = require('fs');
const data = JSON.parse(fs.readFileSync('scratch/live_strapi_homepage_pages.json', 'utf8'));

console.log('Strapi pages count:', data.data?.length);
if (data.data && data.data.length > 0) {
  const page = data.data[0];
  console.log('Page ID:', page.id);
  console.log('Page Title:', page.attributes?.title || page.title);
  console.log('Page Slug:', page.attributes?.slug || page.slug);
  
  const sections = page.attributes?.sections || page.sections || [];
  console.log('Sections count in Strapi:', sections.length);
  sections.forEach((sec, idx) => {
    console.log(`\n--- Section ${idx + 1}: ${sec.__component} (id: ${sec.id}) ---`);
    console.log('Keys:', Object.keys(sec));
    if (sec.__component === 'sections.hero') {
      console.log('layoutVariant:', sec.layoutVariant);
      console.log('title:', sec.title);
      console.log('slides count:', sec.slides?.length);
      console.log('leftCards count:', sec.leftCards?.length);
      console.log('rightCards count:', sec.rightCards?.length);
    } else if (sec.__component === 'sections.category-tiles') {
      console.log('layoutVariant:', sec.layoutVariant);
      console.log('title:', sec.title);
      console.log('tiles/categories count:', (sec.categories || sec.tiles)?.length);
    } else {
      console.log('title:', sec.title);
    }
  });
}
