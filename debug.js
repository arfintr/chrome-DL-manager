// debug.js: Paste this into the browser console on IEEE pages to debug PDF detection

console.log('=== PDF Detection Debug ===');

// Check iframes
console.log('\n--- Iframes ---');
const iframes = document.querySelectorAll('iframe');
console.log(`Found ${iframes.length} iframes:`);
iframes.forEach((iframe, i) => {
  console.log(`  ${i + 1}. src:`, iframe.src);
  console.log(`     width: ${iframe.width}, height: ${iframe.height}`);
});

// Check embeds
console.log('\n--- Embeds ---');
const embeds = document.querySelectorAll('embed');
console.log(`Found ${embeds.length} embeds:`);
embeds.forEach((embed, i) => {
  console.log(`  ${i + 1}. src:`, embed.src);
  console.log(`     type:`, embed.type);
});

// Check objects
console.log('\n--- Objects ---');
const objects = document.querySelectorAll('object');
console.log(`Found ${objects.length} objects:`);
objects.forEach((obj, i) => {
  console.log(`  ${i + 1}. data:`, obj.data);
  console.log(`     type:`, obj.type);
});

// Check PDF links
console.log('\n--- PDF Links ---');
const pdfLinks = document.querySelectorAll('a[href*=".pdf"], a[href*="download"], a[href*="getPDF"]');
console.log(`Found ${pdfLinks.length} PDF-related links:`);
pdfLinks.forEach((link, i) => {
  console.log(`  ${i + 1}. href:`, link.href);
  console.log(`     text:`, link.textContent.trim().substring(0, 50));
});

// Check meta tags
console.log('\n--- Meta Tags ---');
const metaTags = document.querySelectorAll('meta[name*="citation"], meta[property*="pdf"]');
console.log(`Found ${metaTags.length} relevant meta tags:`);
metaTags.forEach((meta, i) => {
  console.log(`  ${i + 1}. name/property:`, meta.name || meta.property);
  console.log(`     content:`, meta.content);
});

// Check data attributes
console.log('\n--- Data Attributes ---');
const dataElems = document.querySelectorAll('[data-pdf-url], [data-pdf], [data-download-url], [data-url]');
console.log(`Found ${dataElems.length} elements with data attributes:`);
dataElems.forEach((elem, i) => {
  console.log(`  ${i + 1}. Element:`, elem.tagName);
  const attrs = ['data-pdf-url', 'data-pdf', 'data-download-url', 'data-url'];
  attrs.forEach(attr => {
    const val = elem.getAttribute(attr);
    if (val) console.log(`     ${attr}:`, val);
  });
});

// Check window variables
console.log('\n--- Window Variables ---');
const vars = ['pdfUrl', 'PDF_URL', 'documentUrl', 'document_url', 'xplGlobal'];
vars.forEach(v => {
  if (window[v]) {
    console.log(`  window.${v}:`, window[v]);
  }
});

// Check page URL
console.log('\n--- Page Info ---');
console.log('Current URL:', window.location.href);
console.log('Content Type:', document.contentType);

console.log('\n=== End Debug ===');
