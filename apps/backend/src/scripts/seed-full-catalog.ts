import { MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, Modules, ProductStatus } from '@medusajs/framework/utils';
import { createProductsWorkflow, createStockLocationsWorkflow } from '@medusajs/medusa/core-flows';
import { MARKETPLACE_MODULE } from '../modules/marketplace';
import linkVariantInventory from './link-variant-inventory';

const CATEGORY_DEFINITIONS = [
  // Top-level
  { name: 'Women', handle: 'women' },
  { name: 'Men', handle: 'men' },
  { name: 'Curve + Plus', handle: 'curve-plus' },
  { name: 'Kids', handle: 'kids' },
  { name: 'Home & Living', handle: 'home-living' },
  { name: 'Beauty', handle: 'beauty' },
  // Women subcategories
  { name: 'Kurta & Kurti Sets', handle: 'women-kurta-sets' },
  { name: 'Sarees & Blouses', handle: 'women-sarees' },
  { name: 'Lehenga Cholis', handle: 'women-lehengas' },
  { name: 'Anarkali Suits', handle: 'women-anarkali' },
  { name: 'Ethnic Dresses', handle: 'women-ethnic-dresses' },
  { name: 'Dupattas & Shawls', handle: 'women-dupattas' },
  { name: 'Dresses & Jumpsuits', handle: 'women-dresses' },
  { name: 'Tops & Tees', handle: 'women-tops' },
  { name: 'Shirts & Blouses', handle: 'women-shirts' },
  { name: 'Jeans & Jeggings', handle: 'women-jeans' },
  { name: 'Trousers & Pants', handle: 'women-trousers' },
  { name: 'Skirts & Shorts', handle: 'women-skirts' },
  { name: 'Wedding Guest Styles', handle: 'women-wedding' },
  { name: 'Party Wear Dresses', handle: 'women-party-wear' },
  { name: 'Embroidered Gowns', handle: 'women-gowns' },
  { name: 'Indo-Western Fusion', handle: 'women-indo-western' },
  { name: 'Silk Collection', handle: 'women-silk' },
  { name: 'Heels & Wedges', handle: 'women-heels' },
  { name: 'Juttis & Mojaris', handle: 'women-juttis' },
  { name: 'Handbags & Clutches', handle: 'women-handbags' },
  { name: 'Fashion Jewellery', handle: 'women-jewellery' },
  { name: 'Belts & Scarves', handle: 'women-accessories' },
  // Men subcategories
  { name: 'Casual Shirts', handle: 'men-casual-shirts' },
  { name: 'Men Shirts', handle: 'men-shirts' },
  { name: 'Formal Shirts', handle: 'men-formal-shirts' },
  { name: 'Oversized T-Shirts', handle: 'men-oversized-tshirts' },
  { name: 'Polo T-Shirts', handle: 'men-polo-tshirts' },
  { name: 'Jackets & Blazers', handle: 'men-jackets' },
  { name: 'Jeans & Denim', handle: 'men-jeans' },
  { name: 'Chinos & Trousers', handle: 'men-chinos' },
  { name: 'Cargo Pants', handle: 'men-cargos' },
  { name: 'Joggers & Trackpants', handle: 'men-joggers' },
  { name: 'Shorts', handle: 'men-shorts' },
  { name: 'Kurta Pyjama Sets', handle: 'men-kurtas' },
  { name: 'Nehru & Modi Jackets', handle: 'men-nehru-jackets' },
  { name: 'Sherwanis', handle: 'men-sherwanis' },
  { name: 'Dhoti Pants & Kurtas', handle: 'men-dhoti-sets' },
  { name: 'Sneakers & Casual Shoes', handle: 'men-sneakers' },
  { name: 'Formal Loafers', handle: 'men-loafers' },
  { name: 'Kolhapuris & Sandals', handle: 'men-sandals' },
  { name: 'Leather Wallets & Belts', handle: 'men-wallets' },
  { name: 'Sunglasses & Watches', handle: 'men-watches' },
  // Curve + Plus subcategories
  { name: 'Plus Size Kurtis (XL - 6XL)', handle: 'plus-kurtis' },
  { name: 'A-Line Tunics', handle: 'plus-tunics' },
  { name: 'Flowy Blouses', handle: 'plus-blouses' },
  { name: 'Maxi Tops', handle: 'plus-maxi-tops' },
  { name: 'Wrap & Tiered Dresses', handle: 'plus-wrap-dresses' },
  { name: 'Party Dresses', handle: 'plus-party-dresses' },
  { name: 'Anarkalis & Gowns', handle: 'plus-anarkalis' },
  { name: 'Comfort Stretch Jeans', handle: 'plus-jeans' },
  { name: 'Palazzo Pants', handle: 'plus-palazzos' },
  { name: 'Cotton Culottes', handle: 'plus-culottes' },
  // Kids subcategories
  { name: 'Boys T-Shirts & Polos', handle: 'kids-boys-tshirts' },
  { name: 'Boys Shirts & Denim', handle: 'kids-boys-shirts' },
  { name: 'Boys Kurta Pyjamas', handle: 'kids-boys-kurtas' },
  { name: 'Boys Shorts & Joggers', handle: 'kids-boys-shorts' },
  { name: 'Girls Frocks & Dresses', handle: 'kids-girls-dresses' },
  { name: 'Girls Lehenga Cholis', handle: 'kids-girls-lehengas' },
  { name: 'Girls Tops & Skirts', handle: 'kids-girls-tops' },
  { name: 'Girls Leggings & Pants', handle: 'kids-girls-pants' },
  { name: 'Infants Rompers & Onesies', handle: 'kids-infants-rompers' },
  { name: 'Baby Co-ord Sets', handle: 'kids-infants-sets' },
  { name: 'First Festive Sets', handle: 'kids-infants-festive' },
  // Home & Living subcategories
  { name: 'Bedsheets & Pillow Covers', handle: 'home-bedsheets' },
  { name: 'Duvet Covers & Quilts', handle: 'home-quilts' },
  { name: 'Cushion Covers', handle: 'home-cushions' },
  { name: 'Blackout Curtains', handle: 'home-curtains' },
  { name: 'Floor Rugs & Mats', handle: 'home-rugs' },
  { name: 'Table Runners', handle: 'home-runners' },
  { name: 'Scented Candles', handle: 'home-candles' },
  { name: 'Brass & Ceramic Planters', handle: 'home-planters' },
  { name: 'Wall Art & Frames', handle: 'home-wall-art' },
  // Beauty subcategories
  { name: 'Lipsticks & Liquid Lip', handle: 'beauty-lips' },
  { name: 'Kajal, Eyeliner & Mascara', handle: 'beauty-eyes' },
  { name: 'Foundations & Compact', handle: 'beauty-face' },
  { name: 'Ayurvedic Serums', handle: 'beauty-serums' },
  { name: 'Sunscreen & Moisturizers', handle: 'beauty-skincare' },
  { name: 'Herbal Hair Oils & Shampoos', handle: 'beauty-hair' },
];

const COLLECTION_DEFINITIONS = [
  { title: 'Summer Meadow Collection', handle: 'summer-meadow' },
  { title: 'Festive Glam Edit', handle: 'festive-glam' },
  { title: 'Curated Festive Edit', handle: 'festive-edit' },
  { title: 'The Linen & Silk Capsule', handle: 'capsule' },
  { title: 'Top Steals in Ethnic Wear', handle: 'sale-ethnic' },
  { title: 'All Body Confident Fits', handle: 'curve-curated' },
  { title: 'Linen & Breathable Cottons', handle: 'men-linen' },
];

interface SeedProductSpec {
  title: string;
  handle: string;
  subtitle: string;
  description: string;
  thumbnail: string;
  collectionHandle: string;
  categoryHandles: string[];
  brand: string;
  price: number;
  originalPrice: number;
  isHot?: boolean;
  isNew?: boolean;
  options: { title: string; values: string[] }[];
  variants: {
    title: string;
    sku: string;
    options: Record<string, string>;
    price: number;
  }[];
}

const CATALOG_SPECS: SeedProductSpec[] = [
  // ================= WOMEN ETHNIC =================
  {
    title: 'Zari Border Banarasi Art Silk Saree',
    handle: 'banarasi-art-silk-saree',
    subtitle: 'Authentic Banarasi weave with gold zari pallu',
    description: 'Exquisite Banarasi art silk saree with traditional motifs, zari border, and unstitched blouse piece.',
    thumbnail: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-glam',
    categoryHandles: ['women', 'women-sarees', 'women-silk', 'women-wedding'],
    brand: 'Virasat Heritage',
    price: 2199,
    originalPrice: 3499,
    isHot: true,
    options: [
      { title: 'Color', values: ['Royal Magenta', 'Emerald Green'] },
      { title: 'Size', values: ['Free Size'] },
    ],
    variants: [
      { title: 'Royal Magenta / Free Size', sku: 'ATEV-BAN-MAG-FS', options: { Color: 'Royal Magenta', Size: 'Free Size' }, price: 2199 },
      { title: 'Emerald Green / Free Size', sku: 'ATEV-BAN-GRN-FS', options: { Color: 'Emerald Green', Size: 'Free Size' }, price: 2199 },
    ],
  },
  {
    title: 'Kanjivaram Woven Zari Pure Silk Saree',
    handle: 'kanjivaram-woven-zari-silk-saree',
    subtitle: 'Heirloom bridal silk saree with contrast temple border',
    description: 'Handcrafted by master weavers with gold zari pallu and rich silk luster for weddings and festivities.',
    thumbnail: 'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-edit',
    categoryHandles: ['women', 'women-sarees', 'women-silk', 'women-wedding'],
    brand: 'Virasat Heritage',
    price: 4299,
    originalPrice: 6499,
    isHot: true,
    options: [
      { title: 'Color', values: ['Crimson Red', 'Peacock Blue'] },
      { title: 'Size', values: ['Free Size'] },
    ],
    variants: [
      { title: 'Crimson Red / Free Size', sku: 'ATEV-KAN-RED-FS', options: { Color: 'Crimson Red', Size: 'Free Size' }, price: 4299 },
      { title: 'Peacock Blue / Free Size', sku: 'ATEV-KAN-BLU-FS', options: { Color: 'Peacock Blue', Size: 'Free Size' }, price: 4299 },
    ],
  },
  {
    title: 'Flared Handblock Cotton Kurti & Palazzo Set',
    handle: 'flared-handblock-cotton-kurti-palazzo',
    subtitle: 'Pure cambric cotton 2-piece set with gota patti',
    description: 'Breathable 100% cotton flared kurti paired with matching palazzo pants in Rajasthani block print.',
    thumbnail: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'sale-ethnic',
    categoryHandles: ['women', 'women-kurta-sets', 'women-ethnic-dresses'],
    brand: 'Gulmohar Jaipur',
    price: 1699,
    originalPrice: 2599,
    isHot: true,
    options: [
      { title: 'Color', values: ['Crimson Rose', 'Indigo Blue'] },
      { title: 'Size', values: ['S', 'M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Crimson Rose / S', sku: 'ATEV-KUR-ROS-S', options: { Color: 'Crimson Rose', Size: 'S' }, price: 1699 },
      { title: 'Crimson Rose / M', sku: 'ATEV-KUR-ROS-M', options: { Color: 'Crimson Rose', Size: 'M' }, price: 1699 },
      { title: 'Indigo Blue / L', sku: 'ATEV-KUR-IND-L', options: { Color: 'Indigo Blue', Size: 'L' }, price: 1699 },
    ],
  },
  {
    title: 'Handloom Chanderi Silk Anarkali & Dupatta Set',
    handle: 'handloom-chanderi-silk-anarkali-suit',
    subtitle: '3-piece festive suit with organza dupatta',
    description: 'Regal Chanderi silk anarkali with delicate zari embroidery, churidar, and sheer embroidered dupatta.',
    thumbnail: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-edit',
    categoryHandles: ['women', 'women-kurta-sets', 'women-anarkali', 'women-dupattas'],
    brand: 'Kora Weaves',
    price: 3499,
    originalPrice: 5499,
    isHot: true,
    options: [
      { title: 'Color', values: ['Ivory Gold', 'Wine Burgundy'] },
      { title: 'Size', values: ['S', 'M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Ivory Gold / M', sku: 'ATEV-ANA-IVR-M', options: { Color: 'Ivory Gold', Size: 'M' }, price: 3499 },
      { title: 'Wine Burgundy / L', sku: 'ATEV-ANA-WNE-L', options: { Color: 'Wine Burgundy', Size: 'L' }, price: 3499 },
    ],
  },
  {
    title: 'Mirrorwork Georgette Festive Lehenga Choli',
    handle: 'mirrorwork-georgette-festive-lehenga',
    subtitle: 'Flared festive lehenga set with embroidered dupatta',
    description: 'Hand-embellished mirrorwork georgette lehenga paired with stitched blouse and scalloped net dupatta.',
    thumbnail: 'https://images.unsplash.com/photo-1610030469668-9359f4258416?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-glam',
    categoryHandles: ['women', 'women-lehengas', 'women-wedding', 'women-dupattas'],
    brand: 'Virasat Heritage',
    price: 4999,
    originalPrice: 7499,
    isNew: true,
    options: [
      { title: 'Color', values: ['Blush Pink', 'Rani Maroon'] },
      { title: 'Size', values: ['S', 'M', 'L'] },
    ],
    variants: [
      { title: 'Blush Pink / S', sku: 'ATEV-LEH-PNK-S', options: { Color: 'Blush Pink', Size: 'S' }, price: 4999 },
      { title: 'Rani Maroon / M', sku: 'ATEV-LEH-MRN-M', options: { Color: 'Rani Maroon', Size: 'M' }, price: 4999 },
    ],
  },
  {
    title: 'Chikankari Embroidered Indo-Western Tunic Dress',
    handle: 'chikankari-indo-western-tunic-dress',
    subtitle: 'Hand-embroidered Lucknowi fusion midi dress',
    description: 'Airy mulmul ethnic dress with pearl-button placket and layered hem.',
    thumbnail: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['women', 'women-ethnic-dresses', 'women-indo-western', 'women-anarkali'],
    brand: 'Gulmohar Jaipur',
    price: 1899,
    originalPrice: 2899,
    isNew: true,
    options: [
      { title: 'Color', values: ['Powder Blue', 'Mint Ivory'] },
      { title: 'Size', values: ['S', 'M', 'L'] },
    ],
    variants: [
      { title: 'Powder Blue / S', sku: 'ATEV-IND-BLU-S', options: { Color: 'Powder Blue', Size: 'S' }, price: 1899 },
      { title: 'Mint Ivory / M', sku: 'ATEV-IND-MNT-M', options: { Color: 'Mint Ivory', Size: 'M' }, price: 1899 },
    ],
  },

  // ================= WOMEN WESTERN & PARTY =================
  {
    title: 'Tiered Mulmul Floral Summer Midi Dress',
    handle: 'tiered-mulmul-floral-summer-midi-dress',
    subtitle: 'Breezy multi-tiered silhouette with puff sleeves',
    description: 'Soft mulmul midi dress featuring botanical prints and adjustable waist tie.',
    thumbnail: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['women', 'women-dresses', 'women-party-wear'],
    brand: 'Meadow Studio',
    price: 1599,
    originalPrice: 2399,
    isNew: true,
    options: [
      { title: 'Color', values: ['Rose Meadow', 'Sunlit Ivory'] },
      { title: 'Size', values: ['XS', 'S', 'M', 'L'] },
    ],
    variants: [
      { title: 'Rose Meadow / S', sku: 'ATEV-DRS-ROS-S', options: { Color: 'Rose Meadow', Size: 'S' }, price: 1599 },
      { title: 'Rose Meadow / M', sku: 'ATEV-DRS-ROS-M', options: { Color: 'Rose Meadow', Size: 'M' }, price: 1599 },
      { title: 'Sunlit Ivory / L', sku: 'ATEV-DRS-IVR-L', options: { Color: 'Sunlit Ivory', Size: 'L' }, price: 1599 },
    ],
  },
  {
    title: 'Pleated Georgette Evening Maxi Gown',
    handle: 'pleated-georgette-evening-gown',
    subtitle: 'Flowing micro-pleated cocktail gown with belt',
    description: 'Fluid floor-length cocktail gown with pleated drape for receptions and evening parties.',
    thumbnail: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-glam',
    categoryHandles: ['women', 'women-dresses', 'women-gowns', 'women-party-wear'],
    brand: 'Urban Drape',
    price: 2799,
    originalPrice: 4199,
    isHot: true,
    options: [
      { title: 'Color', values: ['Midnight Black', 'Burgundy Wine'] },
      { title: 'Size', values: ['S', 'M', 'L'] },
    ],
    variants: [
      { title: 'Midnight Black / S', sku: 'ATEV-GWN-BLK-S', options: { Color: 'Midnight Black', Size: 'S' }, price: 2799 },
      { title: 'Burgundy Wine / M', sku: 'ATEV-GWN-WNE-M', options: { Color: 'Burgundy Wine', Size: 'M' }, price: 2799 },
    ],
  },
  {
    title: 'Satin Poplin Puff-Sleeve Blouse & Top',
    handle: 'satin-poplin-puff-sleeve-top',
    subtitle: 'Day-to-dinner crisp tailored blouse',
    description: 'Breathable cotton-satin structured blouse styled for both office wear and evening outings.',
    thumbnail: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['women', 'women-tops', 'women-shirts'],
    brand: 'Urban Drape',
    price: 999,
    originalPrice: 1499,
    isNew: true,
    options: [
      { title: 'Color', values: ['Pearl White', 'Sage Olive'] },
      { title: 'Size', values: ['XS', 'S', 'M', 'L'] },
    ],
    variants: [
      { title: 'Pearl White / S', sku: 'ATEV-TOP-WHT-S', options: { Color: 'Pearl White', Size: 'S' }, price: 999 },
      { title: 'Sage Olive / M', sku: 'ATEV-TOP-OLV-M', options: { Color: 'Sage Olive', Size: 'M' }, price: 999 },
    ],
  },
  {
    title: 'High-Rise Wide-Leg Denim Jeans & Trousers',
    handle: 'high-rise-wide-leg-denim-jeans',
    subtitle: 'Soft stretch vintage wash wide-leg silhouette',
    description: 'All-day comfortable high-waist denim engineered with sculpted pocket detailing.',
    thumbnail: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['women', 'women-jeans', 'women-trousers', 'women-skirts'],
    brand: 'Ateevra Basics',
    price: 1499,
    originalPrice: 2299,
    options: [
      { title: 'Color', values: ['Classic Indigo', 'Ecru Cream'] },
      { title: 'Size', values: ['28', '30', '32', '34'] },
    ],
    variants: [
      { title: 'Classic Indigo / 28', sku: 'ATEV-WJN-IND-28', options: { Color: 'Classic Indigo', Size: '28' }, price: 1499 },
      { title: 'Classic Indigo / 30', sku: 'ATEV-WJN-IND-30', options: { Color: 'Classic Indigo', Size: '30' }, price: 1499 },
      { title: 'Ecru Cream / 32', sku: 'ATEV-WJN-ECR-32', options: { Color: 'Ecru Cream', Size: '32' }, price: 1499 },
    ],
  },

  // ================= WOMEN FOOTWEAR & ACCESSORIES =================
  {
    title: 'Zardozi Embroidered Bridal Juttis & Block Heels',
    handle: 'zardozi-embroidered-juttis-heels',
    subtitle: 'Cushioned memory-foam handcrafted festive footwear',
    description: 'Artisanal dabka & pearl embroidered juttis built with padded leather lining for effortless comfort.',
    thumbnail: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-glam',
    categoryHandles: ['women', 'women-heels', 'women-juttis'],
    brand: 'Kora Weaves',
    price: 1399,
    originalPrice: 2199,
    isHot: true,
    options: [
      { title: 'Color', values: ['Champagne Gold', 'Maroon Velvet'] },
      { title: 'Size', values: ['UK 4', 'UK 5', 'UK 6', 'UK 7'] },
    ],
    variants: [
      { title: 'Champagne Gold / UK 5', sku: 'ATEV-JUT-GLD-5', options: { Color: 'Champagne Gold', Size: 'UK 5' }, price: 1399 },
      { title: 'Maroon Velvet / UK 6', sku: 'ATEV-JUT-MRN-6', options: { Color: 'Maroon Velvet', Size: 'UK 6' }, price: 1399 },
    ],
  },
  {
    title: 'Potli Embroidered Clutch & Kundan Jewellery Combo',
    handle: 'potli-embroidered-clutch-jewellery-set',
    subtitle: 'Handcrafted silk potli handbag with matching jhumkas',
    description: 'Curated festive handbag and Kundan jewellery accent box with silk tassel drawstring.',
    thumbnail: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-edit',
    categoryHandles: ['women', 'women-handbags', 'women-jewellery', 'women-accessories'],
    brand: 'Virasat Heritage',
    price: 1299,
    originalPrice: 1999,
    options: [
      { title: 'Color', values: ['Antique Gold', 'Ruby Rose'] },
      { title: 'Size', values: ['Free Size'] },
    ],
    variants: [
      { title: 'Antique Gold / Free Size', sku: 'ATEV-ACC-GLD-FS', options: { Color: 'Antique Gold', Size: 'Free Size' }, price: 1299 },
      { title: 'Ruby Rose / Free Size', sku: 'ATEV-ACC-ROS-FS', options: { Color: 'Ruby Rose', Size: 'Free Size' }, price: 1299 },
    ],
  },

  // ================= MEN TOPWEAR & BOTTOMWEAR =================
  {
    title: 'Slim Fit Pure Linen Casual & Formal Shirt',
    handle: 'slim-fit-pure-linen-casual-shirt',
    subtitle: '100% French flax linen tailored shirt',
    description: 'Organic flax linen button-down shirt featuring cutaway collar and mother-of-pearl buttons.',
    thumbnail: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'men-linen',
    categoryHandles: ['men', 'men-casual-shirts', 'men-shirts', 'men-formal-shirts'],
    brand: 'Loom & Thread',
    price: 1399,
    originalPrice: 1999,
    isNew: true,
    options: [
      { title: 'Color', values: ['Sage Green', 'Pure White'] },
      { title: 'Size', values: ['M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Sage Green / M', sku: 'ATEV-MSH-SAGE-M', options: { Color: 'Sage Green', Size: 'M' }, price: 1399 },
      { title: 'Sage Green / L', sku: 'ATEV-MSH-SAGE-L', options: { Color: 'Sage Green', Size: 'L' }, price: 1399 },
      { title: 'Pure White / M', sku: 'ATEV-MSH-WHT-M', options: { Color: 'Pure White', Size: 'M' }, price: 1399 },
    ],
  },
  {
    title: 'Classic Oxford Mandarin Cotton Shirt',
    handle: 'classic-oxford-cotton-mandarin-shirt',
    subtitle: 'Breathable Oxford weave casual & workwear shirt',
    description: 'Tailored cotton Oxford shirt with roll-up sleeve tabs and versatile minimalist styling.',
    thumbnail: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['men', 'men-casual-shirts', 'men-shirts', 'men-formal-shirts'],
    brand: 'Loom & Thread',
    price: 1199,
    originalPrice: 1799,
    options: [
      { title: 'Color', values: ['Navy Blue', 'Sky Blue'] },
      { title: 'Size', values: ['M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Navy Blue / M', sku: 'ATEV-OXF-NVY-M', options: { Color: 'Navy Blue', Size: 'M' }, price: 1199 },
      { title: 'Sky Blue / L', sku: 'ATEV-OXF-SKY-L', options: { Color: 'Sky Blue', Size: 'L' }, price: 1199 },
    ],
  },
  {
    title: 'Heavyweight Combed Cotton Oversized & Polo Tee',
    handle: 'heavyweight-cotton-oversized-polo-tee',
    subtitle: '240 GSM ultra-soft breathable cotton knitwear',
    description: 'Relaxed drop-shoulder tee paired with fine pique knit finishes for daily comfort.',
    thumbnail: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'men-linen',
    categoryHandles: ['men', 'men-oversized-tshirts', 'men-polo-tshirts'],
    brand: 'Ateevra Basics',
    price: 799,
    originalPrice: 1299,
    isHot: true,
    options: [
      { title: 'Color', values: ['Jet Black', 'Charcoal Grey'] },
      { title: 'Size', values: ['S', 'M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Jet Black / M', sku: 'ATEV-MTEE-BLK-M', options: { Color: 'Jet Black', Size: 'M' }, price: 799 },
      { title: 'Charcoal Grey / L', sku: 'ATEV-MTEE-GRY-L', options: { Color: 'Charcoal Grey', Size: 'L' }, price: 799 },
    ],
  },
  {
    title: 'Tailored Linen-Blend Bomber Jacket & Blazer',
    handle: 'tailored-linen-blend-jacket-blazer',
    subtitle: 'Structured lightweight layer for smart casuals',
    description: 'Fine woven jacket crafted for effortless layering over shirts and tees.',
    thumbnail: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['men', 'men-jackets'],
    brand: 'Urban Drape',
    price: 2499,
    originalPrice: 3699,
    options: [
      { title: 'Color', values: ['Sandstone', 'Espresso Brown'] },
      { title: 'Size', values: ['M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Sandstone / M', sku: 'ATEV-MJKT-SND-M', options: { Color: 'Sandstone', Size: 'M' }, price: 2499 },
      { title: 'Espresso Brown / L', sku: 'ATEV-MJKT-BRN-L', options: { Color: 'Espresso Brown', Size: 'L' }, price: 2499 },
    ],
  },
  {
    title: 'Stretch Tapered Indigo Denim & Chino Trousers',
    handle: 'stretch-tapered-indigo-denim-chinos',
    subtitle: 'Flex-weave everyday denim & twill bottoms',
    description: 'Breathable stretch denim and chino trousers with reinforced stitching and tapered fit.',
    thumbnail: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['men', 'men-jeans', 'men-chinos'],
    brand: 'Ateevra Basics',
    price: 1599,
    originalPrice: 2399,
    options: [
      { title: 'Color', values: ['Raw Indigo', 'Khaki Olive'] },
      { title: 'Size', values: ['30', '32', '34', '36'] },
    ],
    variants: [
      { title: 'Raw Indigo / 32', sku: 'ATEV-MJN-IND-32', options: { Color: 'Raw Indigo', Size: '32' }, price: 1599 },
      { title: 'Khaki Olive / 34', sku: 'ATEV-MJN-OLV-34', options: { Color: 'Khaki Olive', Size: '34' }, price: 1599 },
    ],
  },
  {
    title: 'Utility Ripstop Cargo Pants, Joggers & Shorts',
    handle: 'utility-ripstop-cargo-joggers-shorts',
    subtitle: 'Multi-pocket relaxed utility cargo & lounge bottoms',
    description: 'Functional cotton twill cargo joggers built for travel, weekend lounging, and street styling.',
    thumbnail: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['men', 'men-cargos', 'men-joggers', 'men-shorts'],
    brand: 'Loom & Thread',
    price: 1299,
    originalPrice: 1999,
    isHot: true,
    options: [
      { title: 'Color', values: ['Army Olive', 'Slate Black'] },
      { title: 'Size', values: ['M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Army Olive / M', sku: 'ATEV-MCG-OLV-M', options: { Color: 'Army Olive', Size: 'M' }, price: 1299 },
      { title: 'Slate Black / L', sku: 'ATEV-MCG-BLK-L', options: { Color: 'Slate Black', Size: 'L' }, price: 1299 },
    ],
  },

  // ================= MEN ETHNIC & FOOTWEAR/ACC =================
  {
    title: 'Silk-Blend Jacquard Kurta Pyjama & Nehru Jacket Set',
    handle: 'silk-jacquard-kurta-nehru-jacket-set',
    subtitle: 'Festive 3-piece ethnic ensemble with antique buttons',
    description: 'Crafted from rich blended silk kurta paired with tailored Nehru jacket and dhoti/pyjama bottoms.',
    thumbnail: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-edit',
    categoryHandles: ['men', 'men-kurtas', 'men-nehru-jackets', 'men-sherwanis', 'men-dhoti-sets'],
    brand: 'Virasat Heritage',
    price: 3299,
    originalPrice: 4999,
    isHot: true,
    options: [
      { title: 'Color', values: ['Royal Maroon', 'Ivory Beige'] },
      { title: 'Size', values: ['M', 'L', 'XL'] },
    ],
    variants: [
      { title: 'Royal Maroon / M', sku: 'ATEV-MKRT-MRN-M', options: { Color: 'Royal Maroon', Size: 'M' }, price: 3299 },
      { title: 'Ivory Beige / L', sku: 'ATEV-MKRT-BEI-L', options: { Color: 'Ivory Beige', Size: 'L' }, price: 3299 },
    ],
  },
  {
    title: 'Handcrafted Leather Loafers, Sneakers & Kolhapuri Sandals',
    handle: 'leather-loafers-sneakers-kolhapuri',
    subtitle: 'All-terrain cushioned formal & festive footwear',
    description: 'Full-grain leather casual sneakers and hand-stitched Kolhapuri sandals with padded insoles.',
    thumbnail: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['men', 'men-sneakers', 'men-loafers', 'men-sandals'],
    brand: 'Urban Drape',
    price: 1999,
    originalPrice: 2999,
    options: [
      { title: 'Color', values: ['Tan Cognac', 'Classic White'] },
      { title: 'Size', values: ['UK 8', 'UK 9', 'UK 10'] },
    ],
    variants: [
      { title: 'Tan Cognac / UK 8', sku: 'ATEV-MSHO-TAN-8', options: { Color: 'Tan Cognac', Size: 'UK 8' }, price: 1999 },
      { title: 'Classic White / UK 9', sku: 'ATEV-MSHO-WHT-9', options: { Color: 'Classic White', Size: 'UK 9' }, price: 1999 },
    ],
  },
  {
    title: 'Heritage Chronograph Watch & Leather Wallet Gift Box',
    handle: 'heritage-chronograph-watch-wallet-set',
    subtitle: 'Stainless steel minimalist watch with RFID leather wallet',
    description: 'Precision quartz timepiece paired with hand-burnished genuine leather bi-fold wallet and belt.',
    thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['men', 'men-wallets', 'men-watches'],
    brand: 'Urban Drape',
    price: 2299,
    originalPrice: 3499,
    options: [
      { title: 'Color', values: ['Midnight Gold', 'Espresso Tan'] },
      { title: 'Size', values: ['One Size'] },
    ],
    variants: [
      { title: 'Midnight Gold / One Size', sku: 'ATEV-MWAT-GLD-OS', options: { Color: 'Midnight Gold', Size: 'One Size' }, price: 2299 },
      { title: 'Espresso Tan / One Size', sku: 'ATEV-MWAT-TAN-OS', options: { Color: 'Espresso Tan', Size: 'One Size' }, price: 2299 },
    ],
  },

  // ================= CURVE + PLUS =================
  {
    title: 'Curve Plus Wrap Style Maxi & Party Dress',
    handle: 'curve-plus-wrap-style-maxi-dress',
    subtitle: 'Flattering stretch jersey wrap dress (XL - 6XL)',
    description: 'Specifically tailored for inclusive sizing with comfortable waist drape and breathable jersey knit.',
    thumbnail: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'curve-curated',
    categoryHandles: ['curve-plus', 'plus-wrap-dresses', 'plus-party-dresses', 'women-dresses'],
    brand: 'Meadow Studio',
    price: 1899,
    originalPrice: 2799,
    isNew: true,
    options: [
      { title: 'Color', values: ['Berry Wine', 'Emerald'] },
      { title: 'Size', values: ['1X', '2X', '3X'] },
    ],
    variants: [
      { title: 'Berry Wine / 1X', sku: 'ATEV-PLS-WRP-1X', options: { Color: 'Berry Wine', Size: '1X' }, price: 1899 },
      { title: 'Emerald / 2X', sku: 'ATEV-PLS-WRP-2X', options: { Color: 'Emerald', Size: '2X' }, price: 1899 },
    ],
  },
  {
    title: 'Curve Plus A-Line Embroidered Kurti, Tunic & Palazzo',
    handle: 'curve-plus-a-line-embroidered-kurti',
    subtitle: 'Relaxed fit kurti & flowy tunic paired with palazzo',
    description: 'Breathable rayon kurti & tunic silhouette crafted with mirror embroidery and wide-leg palazzos.',
    thumbnail: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'curve-curated',
    categoryHandles: ['curve-plus', 'plus-kurtis', 'plus-tunics', 'plus-blouses', 'plus-maxi-tops', 'plus-anarkalis'],
    brand: 'Gulmohar Jaipur',
    price: 1599,
    originalPrice: 2499,
    isHot: true,
    options: [
      { title: 'Color', values: ['Royal Blue', 'Rust Terracotta'] },
      { title: 'Size', values: ['1X', '2X', '3X', '4X'] },
    ],
    variants: [
      { title: 'Royal Blue / 1X', sku: 'ATEV-PLS-KRT-1X', options: { Color: 'Royal Blue', Size: '1X' }, price: 1599 },
      { title: 'Rust Terracotta / 2X', sku: 'ATEV-PLS-KRT-2X', options: { Color: 'Rust Terracotta', Size: '2X' }, price: 1599 },
    ],
  },
  {
    title: 'Curve Plus Comfort Stretch Jeans & Cotton Culottes',
    handle: 'curve-plus-comfort-stretch-jeans-culottes',
    subtitle: 'High-waist contoured waistband palazzo & denim set',
    description: '4-way stretch high-rise denim and airy cotton culottes engineered for unrestricted comfort.',
    thumbnail: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'curve-curated',
    categoryHandles: ['curve-plus', 'plus-jeans', 'plus-palazzos', 'plus-culottes'],
    brand: 'Ateevra Basics',
    price: 1399,
    originalPrice: 2099,
    options: [
      { title: 'Color', values: ['Dark Indigo', 'Warm Beige'] },
      { title: 'Size', values: ['1X', '2X', '3X'] },
    ],
    variants: [
      { title: 'Dark Indigo / 1X', sku: 'ATEV-PLS-BTM-1X', options: { Color: 'Dark Indigo', Size: '1X' }, price: 1399 },
      { title: 'Warm Beige / 2X', sku: 'ATEV-PLS-BTM-2X', options: { Color: 'Warm Beige', Size: '2X' }, price: 1399 },
    ],
  },

  // ================= KIDS =================
  {
    title: 'Boys Cotton Graphic Tee, Shirt & Kurta Set',
    handle: 'kids-boys-cotton-tee-kurta-set',
    subtitle: 'Soft organic cotton casual & festive wear (2-14 Yrs)',
    description: 'Gentle pre-washed cotton tops, shirts, shorts, and festive kurta pyjamas crafted for active kids.',
    thumbnail: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['kids', 'kids-boys-tshirts', 'kids-boys-shirts', 'kids-boys-kurtas', 'kids-boys-shorts'],
    brand: 'Noor Kids',
    price: 899,
    originalPrice: 1399,
    isHot: true,
    options: [
      { title: 'Color', values: ['Sky Stripes', 'Festive Saffron'] },
      { title: 'Size', values: ['4-5Y', '6-7Y', '8-9Y'] },
    ],
    variants: [
      { title: 'Sky Stripes / 4-5Y', sku: 'ATEV-KID-BOY-4Y', options: { Color: 'Sky Stripes', Size: '4-5Y' }, price: 899 },
      { title: 'Festive Saffron / 6-7Y', sku: 'ATEV-KID-BOY-6Y', options: { Color: 'Festive Saffron', Size: '6-7Y' }, price: 899 },
    ],
  },
  {
    title: 'Girls Floral Frock, Lehenga Choli & Co-ord Set',
    handle: 'kids-girls-floral-frock-lehenga-set',
    subtitle: 'Breathable cotton lining party & festive dresses (2-14 Yrs)',
    description: 'Whimsical floral frocks and lightweight festive lehenga sets with soft pure cotton inner lining.',
    thumbnail: 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-edit',
    categoryHandles: ['kids', 'kids-girls-dresses', 'kids-girls-lehengas', 'kids-girls-tops', 'kids-girls-pants'],
    brand: 'Noor Kids',
    price: 1299,
    originalPrice: 1999,
    isNew: true,
    options: [
      { title: 'Color', values: ['Peach Blossom', 'Rani Pink'] },
      { title: 'Size', values: ['3-4Y', '5-6Y', '7-8Y'] },
    ],
    variants: [
      { title: 'Peach Blossom / 3-4Y', sku: 'ATEV-KID-GRL-3Y', options: { Color: 'Peach Blossom', Size: '3-4Y' }, price: 1299 },
      { title: 'Rani Pink / 5-6Y', sku: 'ATEV-KID-GRL-5Y', options: { Color: 'Rani Pink', Size: '5-6Y' }, price: 1299 },
    ],
  },
  {
    title: 'Infant Organic Muslin Romper & First Festive Set',
    handle: 'infant-organic-muslin-romper-festive',
    subtitle: 'GOTS-certified ultra-soft babywear (0-24 Months)',
    description: 'Hypoallergenic organic muslin onesies, co-ord sets, and baby festive outfits with snap buttons.',
    thumbnail: 'https://images.unsplash.com/photo-1522771930-78848d9293e8?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['kids', 'kids-infants-rompers', 'kids-infants-sets', 'kids-infants-festive'],
    brand: 'Noor Kids',
    price: 749,
    originalPrice: 1199,
    options: [
      { title: 'Color', values: ['Buttercream', 'Mint Cloud'] },
      { title: 'Size', values: ['6-12M', '12-18M'] },
    ],
    variants: [
      { title: 'Buttercream / 6-12M', sku: 'ATEV-INF-BTR-6M', options: { Color: 'Buttercream', Size: '6-12M' }, price: 749 },
      { title: 'Mint Cloud / 12-18M', sku: 'ATEV-INF-MNT-12M', options: { Color: 'Mint Cloud', Size: '12-18M' }, price: 749 },
    ],
  },

  // ================= HOME & LIVING =================
  {
    title: '300TC Percale Cotton Bedsheet, Quilt & Cushion Set',
    handle: 'percale-cotton-bedsheet-quilt-cushion-set',
    subtitle: 'Handblock Jaipur bedding with matching cushion covers',
    description: 'Breathable 300 thread count pure cotton king bedsheet, dohars, and tufted cushion covers.',
    thumbnail: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['home-living', 'home-bedsheets', 'home-quilts', 'home-cushions'],
    brand: 'Aangan Home',
    price: 1799,
    originalPrice: 2799,
    isHot: true,
    options: [
      { title: 'Color', values: ['Indigo Lotus', 'Terracotta Sun'] },
      { title: 'Size', values: ['Queen', 'King'] },
    ],
    variants: [
      { title: 'Indigo Lotus / Queen', sku: 'ATEV-HOM-BED-Q', options: { Color: 'Indigo Lotus', Size: 'Queen' }, price: 1799 },
      { title: 'Terracotta Sun / King', sku: 'ATEV-HOM-BED-K', options: { Color: 'Terracotta Sun', Size: 'King' }, price: 1799 },
    ],
  },
  {
    title: 'Handwoven Cotton Curtain, Dhurrie Rug & Table Runner',
    handle: 'handwoven-curtain-dhurrie-rug-runner',
    subtitle: 'Artisanal loom textiles for living and dining spaces',
    description: 'Heavy woven blackout curtain panels, flatweave cotton floor rugs, and tasseled table runners.',
    thumbnail: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'capsule',
    categoryHandles: ['home-living', 'home-curtains', 'home-rugs', 'home-runners'],
    brand: 'Aangan Home',
    price: 1499,
    originalPrice: 2299,
    options: [
      { title: 'Color', values: ['Natural Ivory', 'Sage Jute'] },
      { title: 'Size', values: ['7 ft', '9 ft'] },
    ],
    variants: [
      { title: 'Natural Ivory / 7 ft', sku: 'ATEV-HOM-RUG-7', options: { Color: 'Natural Ivory', Size: '7 ft' }, price: 1499 },
      { title: 'Sage Jute / 9 ft', sku: 'ATEV-HOM-RUG-9', options: { Color: 'Sage Jute', Size: '9 ft' }, price: 1499 },
    ],
  },
  {
    title: 'Soy Sandalwood Candle, Ceramic Planter & Wall Decor',
    handle: 'soy-candle-ceramic-planter-wall-art',
    subtitle: 'Hand-poured botanical candle with artisanal brass planter',
    description: 'Warm sandalwood & rose soy wax jar candle paired with handcrafted ceramic planter accents.',
    thumbnail: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-edit',
    categoryHandles: ['home-living', 'home-candles', 'home-planters', 'home-wall-art'],
    brand: 'Aangan Home',
    price: 949,
    originalPrice: 1499,
    isNew: true,
    options: [
      { title: 'Color', values: ['Amber Glass', 'Matte Ivory'] },
      { title: 'Size', values: ['Standard'] },
    ],
    variants: [
      { title: 'Amber Glass / Standard', sku: 'ATEV-HOM-CND-AMB', options: { Color: 'Amber Glass', Size: 'Standard' }, price: 949 },
      { title: 'Matte Ivory / Standard', sku: 'ATEV-HOM-CND-IVR', options: { Color: 'Matte Ivory', Size: 'Standard' }, price: 949 },
    ],
  },

  // ================= BEAUTY =================
  {
    title: 'Velvet Matte Lipstick, Kajal & Compact Trio',
    handle: 'velvet-matte-lipstick-kajal-compact-trio',
    subtitle: '12-hour transferproof botanical pigment collection',
    description: 'Enriched with shea butter & vitamin E: richly pigmented matte lipsticks, smudge-proof kajal, and Silk compact.',
    thumbnail: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'festive-glam',
    categoryHandles: ['beauty', 'beauty-lips', 'beauty-eyes', 'beauty-face'],
    brand: 'Veda Botanics',
    price: 899,
    originalPrice: 1399,
    isHot: true,
    options: [
      { title: 'Color', values: ['Burgundy Berry', 'Nude Rose'] },
      { title: 'Size', values: ['Full Kit'] },
    ],
    variants: [
      { title: 'Burgundy Berry / Full Kit', sku: 'ATEV-BTY-LIP-BRG', options: { Color: 'Burgundy Berry', Size: 'Full Kit' }, price: 899 },
      { title: 'Nude Rose / Full Kit', sku: 'ATEV-BTY-LIP-NDE', options: { Color: 'Nude Rose', Size: 'Full Kit' }, price: 899 },
    ],
  },
  {
    title: 'Kumkumadi Saffron Radiance Serum, Moisturizer & Hair Oil',
    handle: 'kumkumadi-saffron-serum-skincare-hair-oil',
    subtitle: 'Ayurvedic cold-pressed skincare & bhringraj hair elixir',
    description: 'Authentic Kashmiri saffron facial serum, SPF barrier moisturizer, and herbal bhringraj hair oil.',
    thumbnail: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    collectionHandle: 'summer-meadow',
    categoryHandles: ['beauty', 'beauty-serums', 'beauty-skincare', 'beauty-hair'],
    brand: 'Veda Botanics',
    price: 1099,
    originalPrice: 1699,
    isNew: true,
    options: [
      { title: 'Color', values: ['Saffron Glow', 'Pure Rosewater'] },
      { title: 'Size', values: ['50 ml', '100 ml'] },
    ],
    variants: [
      { title: 'Saffron Glow / 50 ml', sku: 'ATEV-BTY-SRM-50', options: { Color: 'Saffron Glow', Size: '50 ml' }, price: 1099 },
      { title: 'Pure Rosewater / 100 ml', sku: 'ATEV-BTY-SRM-100', options: { Color: 'Pure Rosewater', Size: '100 ml' }, price: 1099 },
    ],
  },
];

export default async function seedFullCatalog({ container }: { container: MedusaContainer }) {
  console.log('=== SEEDING COMPREHENSIVE ATEEVRA CATALOG (CATEGORIES, SUBCATEGORIES, COLLECTIONS, BRANDS) ===');

  const productModule = container.resolve(Modules.PRODUCT);
  const salesChannelModule = container.resolve(Modules.SALES_CHANNEL);
  const stockLocationModule = container.resolve(Modules.STOCK_LOCATION);
  const marketplaceModule: any = container.resolve(MARKETPLACE_MODULE);
  const query: any = container.resolve(ContainerRegistrationKeys.QUERY);
  const remoteLink: any = container.resolve(ContainerRegistrationKeys.LINK) || container.resolve('remoteLink');

  // 0. Ensure Stock Location exists
  const [stockLocations] = await stockLocationModule.listAndCountStockLocations({});
  if (!stockLocations || stockLocations.length === 0) {
    console.log('No stock location found. Creating Delhi Central Warehouse...');
    await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: 'Delhi Central Warehouse',
            address: {
              address_1: 'Connaught Place',
              city: 'New Delhi',
              province: 'Delhi',
              postal_code: '110001',
              country_code: 'in',
            },
          },
        ],
      },
    });
  }

  // 1. Resolve Default Sales Channel
  const [salesChannels] = await salesChannelModule.listAndCountSalesChannels();
  const defaultSalesChannel = salesChannels[0];
  if (!defaultSalesChannel) {
    throw new Error('No default sales channel found in Medusa!');
  }
  console.log(`Using Sales Channel: ${defaultSalesChannel.name} (${defaultSalesChannel.id})`);

  // 2. Resolve Active Merchant for M2-10 Catalog Isolation
  let activeMerchant: any = null;
  const merchants = await marketplaceModule.listMerchants({ status: 'active' });
  if (Array.isArray(merchants) && merchants.length > 0) {
    activeMerchant = merchants[0];
  } else {
    const allMerchants = await marketplaceModule.listMerchants({});
    activeMerchant = allMerchants[0];
  }
  if (!activeMerchant) {
    throw new Error('No merchant found in marketplace module! Please seed/create an active merchant first.');
  }
  console.log(`Linking products to Active Merchant: ${activeMerchant.name} (${activeMerchant.id})`);

  // 3. Ensure all Categories & Subcategories exist (query via query.graph for reliable complete list)
  const { data: existingCategories } = await query.graph({
    entity: 'product_category',
    fields: ['id', 'handle', 'name'],
  });
  const catMap = new Map<string, string>(
    (existingCategories || []).map((c: any) => [c.handle, c.id])
  );

  for (const catDef of CATEGORY_DEFINITIONS) {
    if (catMap.has(catDef.handle)) continue;
    try {
      const created = await productModule.createProductCategories([
        {
          name: catDef.name,
          handle: catDef.handle,
          is_active: true,
        },
      ]);
      for (const c of created) {
        catMap.set(c.handle, c.id);
      }
    } catch (err: any) {
      // Fallback: look up if already exists
      const [found] = await productModule.listProductCategories({ handle: catDef.handle });
      if (found) catMap.set(found.handle, found.id);
    }
  }
  console.log(`Total Medusa categories ready: ${catMap.size}`);

  // 4. Ensure all Collections exist
  const { data: existingCollections } = await query.graph({
    entity: 'product_collection',
    fields: ['id', 'handle', 'title'],
  });
  const colMap = new Map<string, string>(
    (existingCollections || []).map((c: any) => [c.handle, c.id])
  );

  for (const colDef of COLLECTION_DEFINITIONS) {
    if (colMap.has(colDef.handle)) continue;
    try {
      const created = await productModule.createProductCollections([colDef]);
      for (const c of created) {
        colMap.set(c.handle, c.id);
      }
    } catch {
      const [found] = await productModule.listProductCollections({ handle: colDef.handle });
      if (found) colMap.set(found.handle, found.id);
    }
  }
  console.log(`Total Medusa collections ready: ${colMap.size}`);

  // 5. Create Missing Products & Ensure Existing Spec Products Have Full Subcategory Mappings
  const { data: existingProducts } = await query.graph({
    entity: 'product',
    fields: ['id', 'handle', 'categories.id'],
  });
  const existingByHandle = new Map<string, any>(
    (existingProducts || []).map((p: any) => [p.handle, p])
  );

  // Backfill missing category assignments on pre-existing products from CATALOG_SPECS
  for (const spec of CATALOG_SPECS) {
    const existingProd = existingByHandle.get(spec.handle);
    if (!existingProd) continue;
    const currentCatIds = new Set<string>(
      (existingProd.categories || []).map((c: any) => c.id).filter(Boolean)
    );
    const desiredCatIds = spec.categoryHandles
      .map((h) => catMap.get(h))
      .filter(Boolean) as string[];
    const missingForProd = desiredCatIds.filter((id) => !currentCatIds.has(id));
    if (missingForProd.length > 0) {
      const mergedIds = Array.from(new Set([...currentCatIds, ...desiredCatIds]));
      await productModule.updateProducts(existingProd.id, {
        category_ids: mergedIds,
      });
      console.log(`Updated category links for existing product "${spec.handle}" (+${missingForProd.length} categories).`);
    }
  }

  const missingSpecs = CATALOG_SPECS.filter((spec) => !existingByHandle.has(spec.handle));
  console.log(`Found ${missingSpecs.length} new products to create (skipping ${CATALOG_SPECS.length - missingSpecs.length} existing)...`);

  if (missingSpecs.length > 0) {
    const productsInput = missingSpecs.map((spec) => ({
      title: spec.title,
      handle: spec.handle,
      subtitle: spec.subtitle,
      description: spec.description,
      thumbnail: spec.thumbnail,
      images: [{ url: spec.thumbnail }],
      collection_id: colMap.get(spec.collectionHandle),
      category_ids: spec.categoryHandles.map((h) => catMap.get(h)).filter(Boolean) as string[],
      sales_channels: [{ id: defaultSalesChannel.id }],
      status: ProductStatus.PUBLISHED,
      options: spec.options,
      variants: spec.variants.map((v) => ({
        title: v.title,
        sku: v.sku,
        options: v.options,
        prices: [{ amount: v.price, currency_code: 'inr' }],
      })),
      metadata: {
        brand: spec.brand,
        original_price: spec.originalPrice,
        is_hot: Boolean(spec.isHot),
        is_new: Boolean(spec.isNew),
        merchant_id: activeMerchant.id,
        merchant_status: activeMerchant.status,
      },
    }));

    const { result: created } = await createProductsWorkflow(container).run({
      input: { products: productsInput },
    });
    console.log(`Created ${created.length} products via workflow.`);
  }

  // 6. Link all catalog products without a merchant to Active Merchant (satisfies M2-10 store/products guard)
  const { data: graphedProducts } = await query.graph({
    entity: 'product',
    fields: ['id', 'handle', 'merchant.id'],
  });
  let linkedMerchants = 0;
  for (const prod of graphedProducts || []) {
    if (prod.merchant?.id) continue;
    try {
      await remoteLink.create([
        {
          [MARKETPLACE_MODULE]: { merchant_id: activeMerchant.id },
          [Modules.PRODUCT]: { product_id: prod.id },
        },
      ]);
      linkedMerchants++;
    } catch (err: any) {
      console.warn(`Note linking merchant for ${prod.handle}:`, err?.message || err);
    }
  }
  console.log(`Linked ${linkedMerchants} products to active merchant ${activeMerchant.id}.`);

  // 7. Link all product variants to Inventory Items & Stock Location
  await linkVariantInventory({ container });

  console.log('=== FULL CATALOG SEEDING COMPLETE ===');
}
