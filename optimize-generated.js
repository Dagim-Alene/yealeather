const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const ASSETS_IMG = path.join(ROOT, 'assets', 'images');

if (!fs.existsSync(ASSETS_IMG)) {
  fs.mkdirSync(ASSETS_IMG, { recursive: true });
}

// Function to process a single generated image into responsive WebP & MozJPEG variants
async function processImage(sourceFile, baseName) {
  if (!fs.existsSync(sourceFile)) {
    console.log(`Source file not found: ${sourceFile}`);
    return false;
  }

  const meta = await sharp(sourceFile).metadata();
  console.log(`Processing ${path.basename(sourceFile)} (${meta.width}x${meta.height}, ${meta.format}) -> ${baseName}`);

  const sizes = [
    { suffix: '-600', width: 600 },
    { suffix: '-1200', width: 1200 },
    { suffix: '-1800', width: 1800 }
  ];

  for (const size of sizes) {
    const targetWidth = Math.min(size.width, meta.width || size.width);

    // 1. WebP
    const webpOut = path.join(ASSETS_IMG, `${baseName}${size.suffix}.webp`);
    await sharp(sourceFile)
      .resize({ width: targetWidth, withoutEnlargement: false })
      .webp({ quality: 80, effort: 5 })
      .toFile(webpOut);

    // 2. MozJPEG fallback
    const jpgOut = path.join(ASSETS_IMG, `${baseName}${size.suffix}.jpg`);
    await sharp(sourceFile)
      .resize({ width: targetWidth, withoutEnlargement: false })
      .jpeg({ quality: 80, mozjpeg: true })
      .toFile(jpgOut);

    const webpStat = fs.statSync(webpOut);
    const jpgStat = fs.statSync(jpgOut);
    console.log(`  ${size.suffix}: WebP ${(webpStat.size / 1024).toFixed(1)} KB | JPG ${(jpgStat.size / 1024).toFixed(1)} KB`);
  }

  return true;
}

module.exports = { processImage };

if (require.main === module) {
  console.log('optimize-generated.js utility ready.');
}
