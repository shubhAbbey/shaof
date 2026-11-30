const fs = require('fs');
const html = fs.readFileSync('scratch/live_check.html', 'utf8');

console.log('--- LIVE RUNTIME CHECK ---');
console.log('hero-three-column-section:', html.includes('data-testid="hero-three-column-section"'));
console.log('hero-single-banner-section:', html.includes('data-testid="hero-single-banner-section"'));
console.log('hero-left-stack:', html.includes('data-testid="hero-left-stack"'));
console.log('hero-card-left-0:', html.includes('data-testid="hero-card-left-0"'));
console.log('hero-card-right-0:', html.includes('data-testid="hero-card-right-0"'));
console.log('announcement neutral text:', html.includes('Welcome to ATEEVRA — Made For Your Vibe'));
console.log('unapproved 999 claim:', html.includes('orders above ₹999'));
console.log('circular category avatars:', html.includes('rounded-full border-2 border-brand-100'));
console.log('category snap scroll:', html.includes('overflow-x-auto no-scrollbar snap-x'));
