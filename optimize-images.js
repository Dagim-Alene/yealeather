const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SOURCE_DIR = path.join(__dirname, 'source');
const OUT_DIR = path.join(__dirname, 'assets', 'images');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

// Clean mapping names for semantic readability
const PHOTO_MAP = [
  {
    src: 'Gemini_Generated_Image_4if9ap4if9ap4if9.jpg',
    key: 'hero-atelier-bag',
    desc: 'Bespoke luxury leather handbag in executive private atelier'
  },
  {
    src: 'Gemini_Generated_Image_qa40x1qa40x1qa40.jpg',
    key: 'about-sunlit-tote',
    desc: 'Executive navy leather tote on sunlit marble desk'
  },
  {
    src: 'Gemini_Generated_Image_w8u8hfw8u8hfw8u8.jpg',
    key: 'about-lifestyle-hobo',
    desc: 'Two-tone suede and cognac hobo bag in warm morning light'
  },
  {
    src: 'Gemini_Generated_Image_3izyg63izyg63izy.jpg',
    key: 'collection-handbag-bento',
    desc: 'Two-tone navy suede and tan leather hobo handbag'
  },
  {
    src: 'photo_2026-09-17_00-45-23.jpg',
    key: 'collection-mens-briefcase',
    desc: 'Classic espresso pull-up leather double-buckle messenger briefcase'
  },
  {
    src: 'Gemini_Generated_Image_klgvgkklgvgkklgv.jpg',
    key: 'cinematic-duffel-lounge',
    desc: 'Cognac leather weekender duffel in upscale luxury lounge'
  },
  {
    src: 'photo_6_2026-10-01_11-42-47.jpg',
    key: 'custom-order-folio',
    desc: 'Chestnut slim executive laptop folio with front pocket'
  },
  {
    src: 'photo_2_2026-10-01_11-42-47.jpg',
    key: 'product-mens-duffel-honey',
    desc: 'Honey-cognac handcrafted travel duffel in workshop studio'
  },
  {
    src: 'dd.jpg',
    key: 'product-handbag-crossbody-blue',
    desc: 'Navy blue pebbled leather crossbody camera bag'
  },
  {
    src: 'Gemini_Generated_Image_lvrd35lvrd35lvrd.jpg',
    key: 'product-handbag-tote-twotone',
    desc: 'Structured navy and saddle-brown leather shoulder tote'
  },
  {
    src: 'Gemini_Generated_Image_bdk0hhbdk0hhbdk0.jpg',
    key: 'product-custom-hobo-orange',
    desc: 'Bespoke blue suede and burnt-orange pull-up leather bag'
  },
  {
    src: 'Gemini_Generated_Image_s5jax7s5jax7s5ja.jpg',
    key: 'product-handbag-executive-navy',
    desc: 'Executive structured navy leather tote on dark reflective surface'
  }
];

const SIZES = [600, 1200, 1800];

async function processImages() {
  console.log('--- STARTING IMAGE OPTIMIZATION PIPELINE ---');
  const results = [];

  for (const item of PHOTO_MAP) {
    const srcPath = path.join(SOURCE_DIR, item.src);
    if (!fs.existsSync(srcPath)) {
      console.warn('Source file missing:', item.src);
      continue;
    }

    const metadata = await sharp(srcPath).metadata();
    console.log(`Processing: ${item.src} (${metadata.width}x${metadata.height}) -> ${item.key}`);

    for (const width of SIZES) {
      // Don't upscale beyond original width * 1.2
      const targetWidth = Math.min(width, Math.round(metadata.width * 1.15));

      // 1. WebP version
      const webpName = `${item.key}-${width}.webp`;
      const webpPath = path.join(OUT_DIR, webpName);
      await sharp(srcPath)
        .resize(targetWidth, null, { withoutEnlargement: false })
        .webp({ quality: 78, effort: 4 })
        .toFile(webpPath);

      const webpStats = fs.statSync(webpPath);

      // 2. JPG fallback
      const jpgName = `${item.key}-${width}.jpg`;
      const jpgPath = path.join(OUT_DIR, jpgName);
      await sharp(srcPath)
        .resize(targetWidth, null, { withoutEnlargement: false })
        .jpeg({ quality: 80, mozjpeg: true })
        .toFile(jpgPath);

      const jpgStats = fs.statSync(jpgPath);

      results.push({
        name: webpName,
        width: targetWidth,
        format: 'webp',
        sizeKB: (webpStats.size / 1024).toFixed(1)
      });
      results.push({
        name: jpgName,
        width: targetWidth,
        format: 'jpg',
        sizeKB: (jpgStats.size / 1024).toFixed(1)
      });
    }
  }

  // Generate new 1200x630 OG image from the best hero bag photo
  console.log('\nGenerating bespoke 1200x630 og-image.jpg from real photography...');
  const heroSrc = path.join(SOURCE_DIR, 'Gemini_Generated_Image_4if9ap4if9ap4if9.jpg');
  
  // Composite subtle dark espresso overlay and branding SVG
  const overlaySvg = Buffer.from(`
    <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="espressoGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#1E1410" stop-opacity="0.94"/>
          <stop offset="45%" stop-color="#1E1410" stop-opacity="0.80"/>
          <stop offset="85%" stop-color="#1E1410" stop-opacity="0.35"/>
          <stop offset="100%" stop-color="#1E1410" stop-opacity="0.55"/>
        </linearGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#espressoGrad)"/>
      <rect x="36" y="36" width="1128" height="558" fill="none" stroke="#B89B5E" stroke-width="1.5" opacity="0.45"/>
      <text x="80" y="160" font-family="sans-serif" font-size="14" font-weight="500" letter-spacing="4" fill="#B89B5E">ADDIS ABABA, ETHIOPIA &#8226; GENUINE LEATHER ATELIER</text>
      <text x="80" y="270" font-family="serif" font-size="96" font-weight="300" letter-spacing="12" fill="#F6F0E6">YEA</text>
      <text x="80" y="315" font-family="sans-serif" font-size="16" font-weight="500" letter-spacing="5" fill="#B89B5E">LEATHER MANUFACTURING</text>
      <line x1="80" y1="350" x2="220" y2="350" stroke="#B89B5E" stroke-width="2"/>
      <text x="80" y="410" font-family="serif" font-size="34" font-style="italic" font-weight="300" fill="#F6F0E6">Crafting Elegance. Creating Lasting Value.</text>
      <text x="80" y="465" font-family="sans-serif" font-size="16" font-weight="300" fill="rgba(246,240,230,0.85)">Bespoke Handbags &#8226; Men's Bags &#8226; Shoes &#8226; Belts &#8226; Custom Orders</text>
    </svg>
  `);

  const ogPath = path.join(__dirname, 'assets', 'og-image.jpg');
  await sharp(heroSrc)
    .resize(1200, 630, { fit: 'cover', position: 'center' })
    .composite([{ input: overlaySvg, top: 0, left: 0 }])
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile(ogPath);

  const ogStats = fs.statSync(ogPath);
  console.log(`Generated new og-image.jpg: ${(ogStats.size / 1024).toFixed(1)} KB`);

  console.log('\nImage Optimization Complete. Total assets created:', results.length + 1);
}

processImages().catch(console.error);
