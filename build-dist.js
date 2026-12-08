const fs = require('fs');
const path = require('path');

console.log('Building production /dist bundle...');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

// Ensure clean dist directory
if (fs.existsSync(DIST)) {
  fs.rmSync(DIST, { recursive: true, force: true });
}
fs.mkdirSync(DIST, { recursive: true });
fs.mkdirSync(path.join(DIST, 'css'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'js'), { recursive: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });

// Basic minification helpers
function minifyCSS(content) {
  return content
    // remove comments
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // collapse whitespace
    .replace(/\s+/g, ' ')
    // remove spaces around symbols
    .replace(/\s*([\{\}:;,>])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJS(content) {
  let out = '';
  let i = 0;
  const len = content.length;
  let state = 'code'; // 'code' | 'single' | 'double' | 'template' | 'regex' | 'lineComment' | 'blockComment'
  let lastNonSpace = '';

  const regexPrefixChars = new Set(['', '(', ',', '=', ':', '[', '!', '&', '|', '?', '{', '}', ';', '\n']);

  while (i < len) {
    const ch = content[i];
    const next = content[i + 1];

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'lineComment';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'blockComment';
        i += 2;
        continue;
      }
      if (ch === "'") {
        state = 'single';
        out += ch;
        lastNonSpace = ch;
        i++;
        continue;
      }
      if (ch === '"') {
        state = 'double';
        out += ch;
        lastNonSpace = ch;
        i++;
        continue;
      }
      if (ch === '`') {
        state = 'template';
        out += ch;
        lastNonSpace = ch;
        i++;
        continue;
      }
      if (ch === '/' && regexPrefixChars.has(lastNonSpace)) {
        state = 'regex';
        out += ch;
        lastNonSpace = ch;
        i++;
        continue;
      }
      out += ch;
      if (!/\s/.test(ch)) {
        lastNonSpace = ch;
      } else if (ch === '\n' && lastNonSpace === '') {
        lastNonSpace = '\n';
      }
      i++;
    } else if (state === 'lineComment') {
      if (ch === '\n') {
        out += '\n';
        state = 'code';
      }
      i++;
    } else if (state === 'blockComment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 2;
      } else {
        i++;
      }
    } else if (state === 'single') {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'") {
        state = 'code';
        lastNonSpace = "'";
      }
      i++;
    } else if (state === 'double') {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') {
        state = 'code';
        lastNonSpace = '"';
      }
      i++;
    } else if (state === 'template') {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '`') {
        state = 'code';
        lastNonSpace = '`';
      }
      i++;
    } else if (state === 'regex') {
      out += ch;
      if (ch === '\\' && i + 1 < len) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '/') {
        state = 'code';
        lastNonSpace = '/';
      }
      i++;
    }
  }

  return out
    .split('\n')
    .map(line => line.trimEnd())
    .filter(line => line.trim().length > 0)
    .join('\n');
}

// 1. Minify CSS
console.log('Minifying CSS...');
const tokensCSS = fs.readFileSync(path.join(ROOT, 'css', 'tokens.css'), 'utf8');
const baseCSS = fs.readFileSync(path.join(ROOT, 'css', 'base.css'), 'utf8');
const compCSS = fs.readFileSync(path.join(ROOT, 'css', 'components.css'), 'utf8');

fs.writeFileSync(path.join(DIST, 'css', 'tokens.min.css'), minifyCSS(tokensCSS), 'utf8');
fs.writeFileSync(path.join(DIST, 'css', 'base.min.css'), minifyCSS(baseCSS), 'utf8');
fs.writeFileSync(path.join(DIST, 'css', 'components.min.css'), minifyCSS(compCSS), 'utf8');

// Also create a single bundled minified stylesheet for best performance
const bundleCSS = minifyCSS(`${tokensCSS}\n${baseCSS}\n${compCSS}`);
fs.writeFileSync(path.join(DIST, 'css', 'style.min.css'), bundleCSS, 'utf8');
console.log(`  style.min.css: ${(Buffer.byteLength(bundleCSS) / 1024).toFixed(1)} KB`);

// 2. Minify JS
console.log('Minifying JS...');
const productsJS = fs.readFileSync(path.join(ROOT, 'js', 'products.js'), 'utf8');
const mainJS = fs.readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8');

const minProducts = minifyJS(productsJS);
const minMain = minifyJS(mainJS);

// Fail build immediately if minified JS is syntactically invalid
new Function(minProducts);
new Function(minMain);

fs.writeFileSync(path.join(DIST, 'js', 'products.min.js'), minProducts, 'utf8');
fs.writeFileSync(path.join(DIST, 'js', 'main.min.js'), minMain, 'utf8');
console.log(`  products.min.js: ${(Buffer.byteLength(minProducts) / 1024).toFixed(1)} KB`);
console.log(`  main.min.js: ${(Buffer.byteLength(minMain) / 1024).toFixed(1)} KB`);

// 3. Copy Assets
console.log('Copying production assets...');
fs.mkdirSync(path.join(DIST, 'assets', 'images'), { recursive: true });

const assetFiles = fs.readdirSync(path.join(ROOT, 'assets'));
assetFiles.forEach(file => {
  const srcPath = path.join(ROOT, 'assets', file);
  const stat = fs.statSync(srcPath);
  if (stat.isFile() && /\.(svg|png|jpg|jpeg|webp|gif|ico|woff2?|ttf)$/i.test(file)) {
    fs.copyFileSync(srcPath, path.join(DIST, 'assets', file));
    console.log(`  assets/${file}`);
  }
});

const imageFiles = fs.readdirSync(path.join(ROOT, 'assets', 'images'));
imageFiles.forEach(file => {
  if (/\.(svg|png|jpg|jpeg|webp|avif|gif|ico)$/i.test(file)) {
    fs.copyFileSync(path.join(ROOT, 'assets', 'images', file), path.join(DIST, 'assets', 'images', file));
  }
});
console.log(`  assets/images: ${imageFiles.length} optimized responsive assets copied`);

// 4. Transform index.html for dist
console.log('Generating dist/index.html...');
let indexHTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
// Replace CSS links with minified bundle
indexHTML = indexHTML.replace(
  /<link rel="stylesheet" href="css\/tokens\.css">\s*<link rel="stylesheet" href="css\/base\.css">\s*<link rel="stylesheet" href="css\/components\.css">/,
  '<link rel="stylesheet" href="css/style.min.css">'
);
// Replace JS script tags with minified versions
indexHTML = indexHTML.replace(
  '<script defer src="js/products.js"></script>',
  '<script defer src="js/products.min.js"></script>'
);
indexHTML = indexHTML.replace(
  '<script defer src="js/main.js"></script>',
  '<script defer src="js/main.min.js"></script>'
);
fs.writeFileSync(path.join(DIST, 'index.html'), indexHTML, 'utf8');

// 5. Transform 404.html for dist
console.log('Generating dist/404.html...');
let notFoundHTML = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
notFoundHTML = notFoundHTML.replace(
  /<link rel="stylesheet" href="css\/tokens\.css">\s*<link rel="stylesheet" href="css\/base\.css">\s*<link rel="stylesheet" href="css\/components\.css">/,
  '<link rel="stylesheet" href="css/style.min.css">'
);
fs.writeFileSync(path.join(DIST, '404.html'), notFoundHTML, 'utf8');

// 6. Copy Root SEO, Favicon & Apache Hosting files
['favicon.ico', 'robots.txt', 'sitemap.xml', 'site.webmanifest', '.htaccess'].forEach(file => {
  if (fs.existsSync(path.join(ROOT, file))) {
    fs.copyFileSync(path.join(ROOT, file), path.join(DIST, file));
    console.log(`  ${file}`);
  }
});

// 7. Production SEO & Integrity Validation Gate
console.log('Running production SEO integrity checks...');
const distIndex = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const dist404   = fs.readFileSync(path.join(DIST, '404.html'), 'utf8');
const distSitemap = fs.readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8');
const distRobots  = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');

if (!distIndex.includes('<link rel="canonical" href="https://yealeather.com.et/">')) {
  throw new Error('SEO Build Gate Failed: Missing canonical URL in dist/index.html');
}
if (!dist404.includes('content="noindex, follow"') || !dist404.includes('<base href="/">')) {
  throw new Error('SEO Build Gate Failed: 404.html missing noindex or base href');
}
const sitemapLocs = [...distSitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(m => m[1]);
if (sitemapLocs.length === 0 || !sitemapLocs.includes('https://yealeather.com.et/') || sitemapLocs.some(u => u.includes('404') || u.includes('#'))) {
  throw new Error('SEO Build Gate Failed: sitemap.xml invalid canonical URLs');
}
if (!distRobots.includes('Sitemap: https://yealeather.com.et/sitemap.xml')) {
  throw new Error('SEO Build Gate Failed: robots.txt missing sitemap directive');
}
[
  '.htaccess',
  'favicon.ico',
  'assets/favicon.ico',
  'assets/favicon.svg',
  'assets/favicon-32x32.png',
  'assets/favicon-48x48.png',
  'assets/apple-touch-icon.png',
  'assets/og-image.jpg'
].forEach(reqAsset => {
  if (!fs.existsSync(path.join(DIST, reqAsset))) {
    throw new Error(`SEO Build Gate Failed: dist/${reqAsset} missing`);
  }
});
const jsonLdMatches = [...distIndex.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
if (jsonLdMatches.length < 2) {
  throw new Error('SEO Build Gate Failed: Expected Organization + Catalog JSON-LD blocks');
}
jsonLdMatches.forEach((m, idx) => {
  let parsed;
  try {
    parsed = JSON.parse(m[1]);
  } catch (err) {
    throw new Error(`SEO Build Gate Failed: Invalid JSON-LD block #${idx + 1}: ${err.message}`);
  }
  // Guard against bare @type:"Product" nodes missing offers/review/aggregateRating
  const walk = node => {
    if (Array.isArray(node)) {
      node.forEach(walk);
    } else if (node && typeof node === 'object') {
      const types = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
      if (types.includes('Product') && !node.offers && !node.review && !node.aggregateRating) {
        throw new Error(`SEO Build Gate Failed: Bare @type:"Product" (${node.name || 'unnamed'}) triggers Google Product Snippet error without offers/review/aggregateRating`);
      }
      Object.values(node).forEach(walk);
    }
  };
  walk(parsed);
});

console.log('\n✓ Production /dist build and SEO integrity checks complete with zero test/dev files.');
