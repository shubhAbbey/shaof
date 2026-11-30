async function inspectCarouselDOM() {
  const res = await fetch('http://localhost:3000');
  const html = await res.text();
  
  const carouselMatch = html.match(/<div[^>]*data-testid="hero-carousel"[^>]*>([\s\S]*?)<\/div>\s*<\/main>/);
  if (carouselMatch) {
    console.log('=== CAROUSEL RENDERED ATTRIBUTES & CONTROLS ===');
    const openTag = carouselMatch[0].match(/<div[^>]*data-testid="hero-carousel"[^>]*>/)[0];
    console.log('Carousel Open Tag:', openTag);
    
    const slideGroup = carouselMatch[0].match(/<div[^>]*aria-roledescription="slide"[^>]*>/)?.[0];
    console.log('Slide Group Tag:', slideGroup);

    const toolbar = carouselMatch[0].match(/<div[^>]*role="toolbar"[^>]*>([\s\S]*?)<\/div>/)?.[0];
    console.log('Toolbar:', toolbar);
  } else {
    console.log('Carousel not found in HTML');
  }
}

inspectCarouselDOM();
