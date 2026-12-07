const { processImage } = require('./optimize-generated');
const path = require('path');

const BRAIN_DIR = "C:\\Users\\dagim\\.gemini\\antigravity\\brain\\9ad92e05-09b5-4d30-9cf5-3aafc32e4161";

const items = [
  {
    file: path.join(BRAIN_DIR, 'shoes_bento_loafer_1794841180590.jpg'),
    baseName: 'collection-shoes-bento'
  },
  {
    file: path.join(BRAIN_DIR, 'belts_bento_collection_1794841243472.jpg'),
    baseName: 'collection-belts-bento'
  },
  {
    file: path.join(BRAIN_DIR, 'shoes_oxford_patina_1794841205492.jpg'),
    baseName: 'product-shoes-oxford'
  },
  {
    file: path.join(BRAIN_DIR, 'shoes_chelsea_boot_1794841222335.jpg'),
    baseName: 'product-shoes-chelsea'
  },
  {
    file: path.join(BRAIN_DIR, 'craft_01_design_1794841167295.jpg'),
    baseName: 'craft-01-design'
  },
  {
    file: path.join(BRAIN_DIR, 'craft_02_selection_1794841190733.jpg'),
    baseName: 'craft-02-selection'
  }
];

async function main() {
  console.log('Optimizing newly generated authentic photographs...');
  for (const item of items) {
    await processImage(item.file, item.baseName);
  }
  console.log('\n✓ All 6 new photography items successfully processed into responsive WebP & MozJPEG variants!');
}

main().catch(console.error);
