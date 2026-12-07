const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const css  = fs.readFileSync('css/components.css', 'utf8');
const js   = fs.readFileSync('js/main.js', 'utf8');

const checks = [
  // HTML
  ['Contact section #contact',         html.includes('id="contact"')],
  ['Contact section class',            html.includes('contact-section section-luxe')],
  ['08 label',                         html.includes('08')],
  ['contactList element',              html.includes('id="contactList"')],
  ['contactWABtn element',             html.includes('id="contactWABtn"')],
  ['mapCard element',                  html.includes('id="mapCard"')],
  ['Footer element (new)',             html.includes('class="footer" id="footer"')],
  ['Footer wordmark YEA',              html.includes('footer__wordmark-yea')],
  ['Footer main grid',                 html.includes('footer__main')],
  ['Explore nav col',                  html.includes('footer__col-title')],
  ['footerReachUs col',                html.includes('id="footerReachUs"')],
  ['footerSocials col',                html.includes('id="footerSocials"')],
  ['footerSocialList',                 html.includes('id="footerSocialList"')],
  ['data-open-collection links',       html.includes('data-open-collection')],
  ['backToTop btn',                    html.includes('id="backToTop"')],
  ['currentYear span',                 html.includes('id="currentYear"')],
  ['Floating WA updated number',       html.includes('251913967781')],
  ['</main> present',                  html.includes('</main>')],
  // JS / Config
  ['CONTACT object',                   js.includes('const CONTACT = {')],
  ['PHONE_DISPLAY set',                js.includes('PHONE_DISPLAY')],
  ['PHONE_TEL set',                    js.includes('PHONE_TEL')],
  ['MAP_EMBED_URL in config',          js.includes('MAP_EMBED_URL')],
  ['SOCIALS in config',                js.includes('SOCIALS:')],
  ['contactListEl render',             js.includes('contactListEl')],
  ['contactWABtn set',                 js.includes('contactWABtn')],
  ['mapCard render',                   js.includes('mapCard')],
  ['map placeholder',                  js.includes('map-placeholder')],
  ['footerContactList render',         js.includes('footerContactList')],
  ['footerSocials hidden',             js.includes('is-hidden')],
  ['backToTop handler',                js.includes('backToTopBtn')],
  ['footer collection links handler',  js.includes('data-open-collection')],
  ['contact section reveal',           js.includes('contactReveals')],
  ['waUrl helper',                     js.includes('function waUrl')],
  // CSS
  ['.contact-section CSS',             css.includes('.contact-section')],
  ['.contact-row CSS',                 css.includes('.contact-row')],
  ['.map-card CSS',                    css.includes('.map-card')],
  ['.map-placeholder CSS',             css.includes('.map-placeholder')],
  ['.footer__brand-row CSS',           css.includes('.footer__brand-row')],
  ['.footer__wordmark CSS',            css.includes('.footer__wordmark')],
  ['.footer__main CSS',                css.includes('.footer__main')],
  ['.footer__back-top CSS',            css.includes('.footer__back-top')],
  ['.footer__social-link CSS',         css.includes('.footer__social-link')],
  ['.footer__col--social.is-hidden',   css.includes('.footer__col--social.is-hidden')],
];

let pass = 0, fail = 0;
checks.forEach(([name, ok]) => {
  console.log((ok ? '  PASS' : '  FAIL') + '  ' + name);
  if (ok) pass++; else fail++;
});
console.log(`\n${pass}/${checks.length} checks passed.`);
if (fail > 0) process.exit(1);
