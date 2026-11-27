const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'afra-platform.js'), 'utf8');
const slice = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const context = {
  root: {classList: {add(){}}, innerHTML: ''},
  document: {querySelector() { return null; }},
  console, captures: []
};
vm.createContext(context);
vm.runInContext(`
const html=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
` + slice('function foot()', 'function loading()')
   + slice('function linkList(', 'function field(')
   + slice('const TYPES=', 'const EXTRAS=')
   + slice('function cardLanding(', 'async function authPage('), context);
const modules = {
  'about.html': 'about', 'contact.html': 'contact', 'rules.html': 'rules',
  'privacy.html': 'privacy', 'faq.html': 'faq', 'magazine.html': 'magazine',
  'journal-villa.html': 'journal', 'become-host.html': 'become-host',
  'discounts.html': 'discounts', 'referrals.html': 'referrals',
  'categories.html': 'categories', 'cities.html': 'cities', 'regions.html': 'regions'
};
for (const [file, mod] of Object.entries(modules)) {
  const fn = {categories:'categoryPage', cities:'citiesPage', regions:'regionsPage'}[mod];
  vm.runInContext(fn ? fn+'()' : 'marketingPage('+JSON.stringify(mod)+')', context);
  const content = context.root.innerHTML;
  if (!content.includes('<h1>')) throw new Error('Missing prerendered heading: '+file);
  let page = fs.readFileSync(path.join(root,file),'utf8');
  page = page.replace(/<main id="ap-root"[^>]*>[\s\S]*?<\/main>/, function(match) {
    const opening=match.slice(0,match.indexOf('>'));
    return opening.replace(/ class="[^"]*"/,'')+' class="ap-page">'+content+'</main>';
  });
  fs.writeFileSync(path.join(root,file),page);
}
console.log('Prerendered '+Object.keys(modules).length+' public pages from their existing content.');

