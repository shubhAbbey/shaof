/**
 * Populate real generated fashion images into Strapi Media Library (`files` + `apps/cms/public/uploads`),
 * attach media to all Strapi pages (homepage, sale, summer-campaign-2026, festive-kurtas-edit, about-us),
 * upgrade homepage hero slides/cards & category tiles to real Strapi components,
 * clean legacy EcomFashion text in rich-text CMS pages, and enrich header-nav JSON with real upload URLs.
 */

const fs = require('fs');
const path = require('path');
const pgPath = require.resolve('pg', {
  paths: [path.resolve(__dirname, '../../../node_modules'), path.resolve(__dirname, '../node_modules')],
});
const { Client } = require(pgPath);

const ARTIFACT_DIR = 'C:\\Users\\Shubham\\.gemini\\antigravity-cli\\brain\\722464e0-0047-4047-bd5c-89fb21ecb624';
const UPLOADS_DIR = path.resolve(__dirname, '../public/uploads');

const ASSETS = [
  {
    src: 'hero_festive_elegance_1796455655832.jpg',
    dest: 'hero-festive-elegance.jpg',
    name: 'hero-festive-elegance',
    alt: 'Ateevra Festive Crimson Silk Couture Editorial Banner',
    caption: 'Timeless Elegance, Modern Silhouettes',
  },
  {
    src: 'hero_summer_solstice_1796455657470.jpg',
    dest: 'hero-summer-solstice.jpg',
    name: 'hero-summer-solstice',
    alt: 'Ateevra Summer Solstice Linen & Mulmul Editorial Banner',
    caption: 'Summer Solstice Collection',
  },
  {
    src: 'hero_modern_western_1796455662275.jpg',
    dest: 'hero-modern-western.jpg',
    name: 'hero-modern-western',
    alt: 'Ateevra Contemporary Western & Indo-Western Co-ords Editorial Banner',
    caption: 'Modern Silhouettes & Tailored Co-ords',
  },
  {
    src: 'hero_craft_heritage_1796455658426.jpg',
    dest: 'hero-craft-heritage.jpg',
    name: 'hero-craft-heritage',
    alt: 'Ateevra Artisanal Indian Handloom Silk Weaving Heritage',
    caption: 'Crafted with Passion, Rooted in Indian Heritage',
  },
  {
    src: 'promo_linen_silk_1796455656689.jpg',
    dest: 'promo-linen-silk.jpg',
    name: 'promo-linen-silk',
    alt: 'Ateevra Pure Organic Linen and Mulberry Silk Capsule Textiles',
    caption: 'The Linen & Silk Capsule',
  },
  {
    src: 'cat_kurta_sets_1796455667247.jpg',
    dest: 'cat-kurta-sets.jpg',
    name: 'cat-kurta-sets',
    alt: 'Handblock Ivory & Maroon Cotton Kurta Set',
    caption: 'Kurta Sets Category',
  },
  {
    src: 'banarasi_silk_saree_editorial_1796455758512.jpg',
    dest: 'cat-sarees.jpg',
    name: 'cat-sarees',
    alt: 'Crimson Banarasi Silk Saree with Zari Border',
    caption: 'Sarees Category',
  },
  {
    src: 'fashion_editorial_sage_tunic_1796455756366.jpg',
    dest: 'cat-western-tops.jpg',
    name: 'cat-western-tops',
    alt: 'Sage Pleated Satin Top and Tailored Trousers',
    caption: 'Western Tops Category',
  },
  {
    src: 'cat_dresses_1796455668928.jpg',
    dest: 'cat-dresses.jpg',
    name: 'cat-dresses',
    alt: 'Floral Mulmul Midi Summer Dress',
    caption: 'Dresses Category',
  },
  {
    src: 'indian_menswear_linen_shirt_editorial_1796455758007.jpg',
    dest: 'cat-men-shirts.jpg',
    name: 'cat-men-shirts',
    alt: 'Sand Beige Pure Organic Linen Mens Shirt',
    caption: 'Men Shirts Category',
  },
  {
    src: 'cat_curve_plus_v2_1796455688949.jpg',
    dest: 'cat-curve-plus.jpg',
    name: 'cat-curve-plus',
    alt: 'Emerald Wrap Tunic Curve Plus Editorial',
    caption: 'Curve + Plus Category',
  },
];

function getJpegDimensions(buf) {
  let offset = 2;
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    const len = buf.readUInt16BE(offset + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      return {
        height: buf.readUInt16BE(offset + 5),
        width: buf.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + len;
  }
  return { width: 1200, height: 800 };
}

function makeDocId() {
  return 'doc_' + Math.random().toString(36).substring(2, 14);
}

async function linkMedia(client, fileId, relatedId, relatedType, field, order = 1) {
  await client.query(
    'DELETE FROM files_related_mph WHERE related_id = $1 AND related_type = $2 AND field = $3',
    [relatedId, relatedType, field]
  );
  await client.query(
    'INSERT INTO files_related_mph (file_id, related_id, related_type, field, "order") VALUES ($1, $2, $3, $4, $5)',
    [fileId, relatedId, relatedType, field, order]
  );
}

async function run() {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const client = new Client({
    host: process.env.DATABASE_HOST || 'localhost',
    port: Number(process.env.DATABASE_PORT || 5432),
    database: process.env.DATABASE_NAME || 'strapi_db',
    user: process.env.DATABASE_USERNAME || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres_secure_password',
  });
  await client.connect();

  const fileIds = {};

  // 1. Copy generated images to apps/cms/public/uploads & register in Strapi files table
  for (const asset of ASSETS) {
    const srcPath = path.join(ARTIFACT_DIR, asset.src);
    const destPath = path.join(UPLOADS_DIR, asset.dest);
    fs.copyFileSync(srcPath, destPath);
    const buf = fs.readFileSync(destPath);
    const dims = getJpegDimensions(buf);
    const sizeKb = (buf.length / 1024).toFixed(2);
    const url = `/uploads/${asset.dest}`;
    const hash = asset.name.replace(/-/g, '_');

    const existing = await client.query('SELECT id FROM files WHERE url = $1 LIMIT 1', [url]);
    if (existing.rows.length > 0) {
      const id = existing.rows[0].id;
      await client.query(
        `UPDATE files
         SET name = $1, alternative_text = $2, caption = $3, width = $4, height = $5,
             hash = $6, ext = '.jpg', mime = 'image/jpeg', size = $7, updated_at = NOW()
         WHERE id = $8`,
        [asset.name, asset.alt, asset.caption, dims.width, dims.height, hash, sizeKb, id]
      );
      fileIds[asset.name] = id;
    } else {
      const ins = await client.query(
        `INSERT INTO files (
          document_id, name, alternative_text, caption, width, height, hash, ext, mime, size, url,
          provider, folder_path, created_at, updated_at, published_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, '.jpg', 'image/jpeg', $8, $9,
          'local', '/', NOW(), NOW(), NOW()
        ) RETURNING id`,
        [makeDocId(), asset.name, asset.alt, asset.caption, dims.width, dims.height, hash, sizeKb, url]
      );
      fileIds[asset.name] = ins.rows[0].id;
    }
  }
  console.log('✓ Registered', Object.keys(fileIds).length, 'media assets in Strapi files table');

  // 2. Attach Hero media + build 3 Hero Slides & 6 Flanking Cards for Homepage heroes (id 10 draft, 11 pub)
  const slideDefs = [
    {
      title: 'Timeless Elegance, Modern Silhouettes',
      subtitle: 'Explore our handcrafted collection of festive Indian wear, everyday westerns, and contemporary fusion styles.',
      badge_text: 'FESTIVE 2026',
      cta_text: 'Shop New Season',
      cta_link: '/category/women',
      text_alignment: 'left',
      file: 'hero-festive-elegance',
    },
    {
      title: 'Summer Solstice: Sun-Drenched Silhouettes',
      subtitle: 'Step into effortless elegance crafted from breathable organic linen and pure mulmul.',
      badge_text: 'SUMMER EDIT',
      cta_text: 'Explore Summer Edit',
      cta_link: '/pages/summer-campaign-2026',
      text_alignment: 'left',
      file: 'hero-summer-solstice',
    },
    {
      title: 'Contemporary Co-ords & Tailoring',
      subtitle: 'Elevated western silhouettes, structured blazers, and versatile wardrobe staples.',
      badge_text: 'NEW ARRIVALS',
      cta_text: 'Shop Western Wear',
      cta_link: '/category/women',
      text_alignment: 'left',
      file: 'hero-modern-western',
    },
  ];

  const leftCardDefs = [
    {
      title: 'Kurta & Kurti Sets',
      subtitle: 'Handblock Cottons',
      cta_link: '/category/women-kurta-sets',
      file: 'cat-kurta-sets',
    },
    {
      title: 'Banarasi Silk Sarees',
      subtitle: 'Heirloom Zari Weaves',
      cta_link: '/category/women-sarees',
      file: 'cat-sarees',
    },
    {
      title: 'Contemporary Tops',
      subtitle: 'Work & Weekend',
      cta_link: '/category/women-tops',
      file: 'cat-western-tops',
    },
  ];

  const rightCardDefs = [
    {
      title: 'Floral Midi Dresses',
      subtitle: 'Breathable Mulmul',
      cta_link: '/category/women-dresses',
      file: 'cat-dresses',
    },
    {
      title: 'Men Pure Linen',
      subtitle: 'Summer Tailored',
      cta_link: '/category/men',
      file: 'cat-men-shirts',
    },
    {
      title: 'Curve + Plus Edit',
      subtitle: 'Size-Inclusive Fits',
      cta_link: '/category/curve-plus',
      file: 'cat-curve-plus',
    },
  ];

  for (const heroId of [10, 11]) {
    await client.query(
      `UPDATE components_sections_heroes
       SET layout_variant = 'three_column', badge_text = 'FESTIVE 2026'
       WHERE id = $1`,
      [heroId]
    );
    await linkMedia(client, fileIds['hero-festive-elegance'], heroId, 'sections.hero', 'media', 1);

    // Clear old slides/cards links for idempotency
    const existingLinks = await client.query(
      'SELECT cmp_id, component_type FROM components_sections_heroes_cmps WHERE entity_id = $1',
      [heroId]
    );
    await client.query('DELETE FROM components_sections_heroes_cmps WHERE entity_id = $1', [heroId]);
    for (const row of existingLinks.rows) {
      await client.query(
        'DELETE FROM files_related_mph WHERE related_id = $1 AND related_type = $2',
        [row.cmp_id, row.component_type]
      );
      if (row.component_type === 'elements.hero-slide') {
        await client.query('DELETE FROM components_elements_hero_slides WHERE id = $1', [row.cmp_id]);
      } else if (row.component_type === 'elements.hero-card') {
        await client.query('DELETE FROM components_elements_hero_cards WHERE id = $1', [row.cmp_id]);
      }
    }

    for (let i = 0; i < slideDefs.length; i++) {
      const s = slideDefs[i];
      const ins = await client.query(
        `INSERT INTO components_elements_hero_slides (title, subtitle, badge_text, cta_text, cta_link, text_alignment)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [s.title, s.subtitle, s.badge_text, s.cta_text, s.cta_link, s.text_alignment]
      );
      const slideId = ins.rows[0].id;
      await client.query(
        `INSERT INTO components_sections_heroes_cmps (entity_id, cmp_id, component_type, field, "order")
         VALUES ($1, $2, 'elements.hero-slide', 'slides', $3)`,
        [heroId, slideId, i + 1]
      );
      await linkMedia(client, fileIds[s.file], slideId, 'elements.hero-slide', 'media', 1);
    }

    for (let i = 0; i < leftCardDefs.length; i++) {
      const cDef = leftCardDefs[i];
      const ins = await client.query(
        `INSERT INTO components_elements_hero_cards (title, subtitle, cta_link)
         VALUES ($1, $2, $3) RETURNING id`,
        [cDef.title, cDef.subtitle, cDef.cta_link]
      );
      const cardId = ins.rows[0].id;
      await client.query(
        `INSERT INTO components_sections_heroes_cmps (entity_id, cmp_id, component_type, field, "order")
         VALUES ($1, $2, 'elements.hero-card', 'leftCards', $3)`,
        [heroId, cardId, i + 1]
      );
      await linkMedia(client, fileIds[cDef.file], cardId, 'elements.hero-card', 'media', 1);
    }

    for (let i = 0; i < rightCardDefs.length; i++) {
      const cDef = rightCardDefs[i];
      const ins = await client.query(
        `INSERT INTO components_elements_hero_cards (title, subtitle, cta_link)
         VALUES ($1, $2, $3) RETURNING id`,
        [cDef.title, cDef.subtitle, cDef.cta_link]
      );
      const cardId = ins.rows[0].id;
      await client.query(
        `INSERT INTO components_sections_heroes_cmps (entity_id, cmp_id, component_type, field, "order")
         VALUES ($1, $2, 'elements.hero-card', 'rightCards', $3)`,
        [heroId, cardId, i + 1]
      );
      await linkMedia(client, fileIds[cDef.file], cardId, 'elements.hero-card', 'media', 1);
    }
  }
  console.log('✓ Populated homepage 3-column Hero slides and flanking cards in Strapi');

  // 3. Set Category Tiles layout to 'circular_rail' and attach images to all 6 items (draft & pub)
  await client.query("UPDATE components_sections_category_tiles SET layout = 'circular_rail' WHERE id IN (6, 7)");
  const catHandleToFile = {
    'women-kurta-sets': 'cat-kurta-sets',
    'women-sarees': 'cat-sarees',
    'women-tops': 'cat-western-tops',
    'women-dresses': 'cat-dresses',
    'men-shirts': 'cat-men-shirts',
    'curve-plus': 'cat-curve-plus',
  };
  const catItems = await client.query('SELECT id, category_handle FROM components_elements_category_items');
  for (const row of catItems.rows) {
    const fileKey = catHandleToFile[row.category_handle];
    if (fileKey && fileIds[fileKey]) {
      await linkMedia(client, fileIds[fileKey], row.id, 'elements.category-item', 'image', 1);
    }
  }
  console.log('✓ Attached images to all Strapi Category Tiles items and set circular_rail');

  // 4. Attach media to remaining CMS pages' Heroes, Banners & Promotional CTAs
  // summer-campaign-2026 hero (12, 13)
  for (const id of [12, 13]) {
    await client.query("UPDATE components_sections_heroes SET badge_text = 'SUMMER 2026' WHERE id = $1", [id]);
    await linkMedia(client, fileIds['hero-summer-solstice'], id, 'sections.hero', 'media', 1);
  }
  // about-us hero (14, 15)
  for (const id of [14, 15]) {
    await client.query("UPDATE components_sections_heroes SET badge_text = 'OUR STORY' WHERE id = $1", [id]);
    await linkMedia(client, fileIds['hero-craft-heritage'], id, 'sections.hero', 'media', 1);
  }
  // sale banner (5, 6) & festive-kurtas-edit banner (7, 8)
  for (const id of [5, 6]) {
    await linkMedia(client, fileIds['hero-modern-western'], id, 'sections.banner', 'media', 1);
  }
  for (const id of [7, 8]) {
    await linkMedia(client, fileIds['hero-festive-elegance'], id, 'sections.banner', 'media', 1);
  }
  // promotional-cta images: homepage (10,11), summer-campaign-2026 (12,13), about-us (14,15)
  for (const id of [10, 11]) {
    await linkMedia(client, fileIds['promo-linen-silk'], id, 'sections.promotional-cta', 'image', 1);
  }
  for (const id of [12, 13]) {
    await linkMedia(client, fileIds['hero-craft-heritage'], id, 'sections.promotional-cta', 'image', 1);
  }
  for (const id of [14, 15]) {
    await linkMedia(client, fileIds['promo-linen-silk'], id, 'sections.promotional-cta', 'image', 1);
  }
  console.log('✓ Attached media across all Strapi pages (homepage, sale, summer-campaign-2026, festive-kurtas-edit, about-us)');

  // 5. Clean remaining EcomFashion references in components_sections_rich_texts
  await client.query(`
    UPDATE components_sections_rich_texts
    SET content = REPLACE(REPLACE(content, 'EcomFashion', 'Ateevra'), 'ecomfashion.com', 'ateevra.in')
    WHERE content LIKE '%EcomFashion%' OR content LIKE '%ecomfashion.com%'
  `);
  console.log('✓ Cleaned rich-text pages branding to Ateevra / ateevra.in');

  // 6. Enrich Strapi `header-nav` items JSON with real uploaded `/uploads/...` images
  const navRows = await client.query("SELECT id, items FROM navigations WHERE handle = 'header-nav'");
  const matchImgForLink = (href = '', label = '', fallback = '/uploads/cat-kurta-sets.jpg') => {
    const s = `${href} ${label}`.toLowerCase();
    if (s.includes('saree')) return '/uploads/cat-sarees.jpg';
    if (s.includes('kurta') || s.includes('anarkali') || s.includes('lehenga') || s.includes('palazzo')) return '/uploads/cat-kurta-sets.jpg';
    if (s.includes('dress') || s.includes('summer') || s.includes('meadow')) return '/uploads/cat-dresses.jpg';
    if (s.includes('top') || s.includes('tunic') || s.includes('co-ord') || s.includes('western') || s.includes('jean') || s.includes('trouser')) return '/uploads/cat-western-tops.jpg';
    if (s.includes('men') || s.includes('linen') || s.includes('shirt') || s.includes('capsule')) return '/uploads/cat-men-shirts.jpg';
    if (s.includes('plus') || s.includes('curve')) return '/uploads/cat-curve-plus.jpg';
    if (s.includes('festive') || s.includes('silk') || s.includes('wedding') || s.includes('party')) return '/uploads/hero-festive-elegance.jpg';
    if (s.includes('sale') || s.includes('clearance')) return '/uploads/hero-modern-western.jpg';
    return fallback;
  };
  const topImgByHandle = {
    women: '/uploads/hero-festive-elegance.jpg',
    men: '/uploads/cat-men-shirts.jpg',
    'curve-plus': '/uploads/cat-curve-plus.jpg',
    kids: '/uploads/hero-summer-solstice.jpg',
    sale: '/uploads/hero-modern-western.jpg',
  };

  for (const nav of navRows.rows) {
    if (!Array.isArray(nav.items)) continue;
    const enriched = nav.items.map((cat) => {
      const catImg = topImgByHandle[cat.handle] || matchImgForLink(cat.href, cat.name);
      return {
        ...cat,
        image: catImg,
        groups: Array.isArray(cat.groups)
          ? cat.groups.map((grp) => ({
              ...grp,
              items: Array.isArray(grp.items)
                ? grp.items.map((it) => ({
                    ...it,
                    image: matchImgForLink(it.href, it.label, catImg),
                  }))
                : [],
            }))
          : [],
        featured: Array.isArray(cat.featured)
          ? cat.featured.map((f) => ({
              ...f,
              image: matchImgForLink(f.href, f.title, catImg),
            }))
          : undefined,
      };
    });
    await client.query('UPDATE navigations SET items = $1, updated_at = NOW() WHERE id = $2', [
      JSON.stringify(enriched),
      nav.id,
    ]);
  }
  console.log('✓ Enriched Strapi header-nav JSON with real uploaded image URLs');

  await client.end();
  console.log('--- ALL STRAPI MEDIA & EDITORIAL CONTENT POPULATED SUCCESSFULLY ---');
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
