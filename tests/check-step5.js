const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const css  = fs.readFileSync('css/components.css', 'utf8');
const js   = fs.readFileSync('js/main.js', 'utf8');

const checks = [
  ['#custom section exists',      html.includes('id="custom"')],
  ['custom-orders class',         html.includes('class="custom-orders')],
  ['custom form',                 html.includes('id="customOrderForm"')],
  ['WhatsApp btn',                html.includes('id="btnSubmitWhatsApp"')],
  ['Email btn',                   html.includes('id="btnSubmitEmail"')],
  ['success block',               html.includes('id="customSuccess"')],
  ['floating WA element',         html.includes('id="floatingWA"')],
  ['pill-group',                  html.includes('pill-group')],
  ['swatch-group',                html.includes('swatch-group')],
  ['file-picker',                 html.includes('file-picker')],
  ['3-step list',                 html.includes('custom-step')],
  ['07 label',                    html.includes('07')],
  ['WHATSAPP_NUMBER in js',       js.includes('WHATSAPP_NUMBER')],
  ['EMAIL in js',                 js.includes('EMAIL')],
  ['validateForm in js',          js.includes('validateForm')],
  ['buildMessage in js',          js.includes('buildMessage')],
  ['showSuccess in js',           js.includes('showSuccess')],
  ['floating-wa CSS',             css.includes('.floating-wa')],
  ['custom-orders CSS',           css.includes('.custom-orders')],
  ['btn--outline-dark CSS',       css.includes('btn--outline-dark')],
  ['pill-btn CSS',                css.includes('.pill-btn')],
  ['swatch-color CSS',            css.includes('.swatch-color')],
  ['floating label CSS',          css.includes('placeholder-shown')],
  ['fadeIn keyframe',             css.includes('@keyframes fadeIn')],
  ['waPulse keyframe',            css.includes('@keyframes waPulse')],
  ['Custom Orders nav link',      html.includes('href="#custom" class="navbar__link"')],
  ['Mobile menu custom link',     html.includes('Custom Orders')],
];

let pass = 0, fail = 0;
checks.forEach(([name, ok]) => {
  console.log((ok ? '  PASS' : '  FAIL') + '  ' + name);
  if (ok) pass++; else fail++;
});
console.log('\n' + pass + '/' + checks.length + ' checks passed.');
if (fail > 0) process.exit(1);
