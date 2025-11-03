// content.js: Detects PDF URLs in the current page (including iframes)

function findPDFUrls() {
  const pdfUrls = [];
  
  // Check if current page itself is a PDF
  if (document.contentType === 'application/pdf' || 
      window.location.href.toLowerCase().endsWith('.pdf') ||
      document.querySelector('embed[type="application/pdf"]')) {
    pdfUrls.push(window.location.href);
  }
  
  // Check all iframes for PDFs (including those with data URLs or empty src that load dynamically)
  const iframes = document.querySelectorAll('iframe');
  iframes.forEach(iframe => {
    try {
      // Get src and decode HTML entities
      let src = iframe.src || iframe.getAttribute('src');
      if (!src || src === 'about:blank') return;
      
      // Decode HTML entities (e.g., &amp; -> &)
      const textarea = document.createElement('textarea');
      textarea.innerHTML = src;
      src = textarea.value;
      
      // Skip tracking/analytics/syncing iframes
      if (src.includes('demdex') || 
          src.includes('analytics') || 
          src.includes('tracking') ||
          src.includes('syncing') ||
          src.includes('dest5.html') ||
          iframe.style.display === 'none' ||
          iframe.style.width === '0px' ||
          iframe.style.height === '0px' ||
          iframe.width === '0' ||
          iframe.height === '0') {
        return; // Skip this iframe
      }
      
      if (src.toLowerCase().endsWith('.pdf') || 
          src.includes('.pdf?') || 
          src.includes('type=pdf') ||
          src.includes('application/pdf') ||
          src.includes('/pdf/') ||
          src.includes('viewer') ||
          src.includes('stamp') ||        // IEEE specific
          src.includes('getPDF') ||       // IEEE specific
          src.includes('arnumber=') ||    // IEEE specific
          src.includes('iel') ||          // IEEE specific
          src.includes('/document/')      // IEEE/Scholar specific
      ) {
        pdfUrls.push(src);
      }
    } catch (e) {
      // Cross-origin iframe - can't access src
      console.log('Could not access iframe src:', e);
    }
  });
  
  // Check all embeds for PDFs
  const embeds = document.querySelectorAll('embed[type="application/pdf"], embed[src*=".pdf"]');
  embeds.forEach(embed => {
    if (embed.src) {
      pdfUrls.push(embed.src);
    }
  });
  
  // Check all objects for PDFs
  const objects = document.querySelectorAll('object[type="application/pdf"], object[data*=".pdf"]');
  objects.forEach(obj => {
    if (obj.data) {
      pdfUrls.push(obj.data);
    }
  });
  
  // Check for PDF download links (including IEEE-style buttons)
  const links = document.querySelectorAll(`
    a[href$=".pdf"], 
    a[href*=".pdf?"],
    a[href*="/pdf"],
    a[href*="getPDF"],
    a[href*="download"],
    a.pdf-download,
    button[onclick*="pdf"],
    button[onclick*="download"]
  `);
  links.forEach(link => {
    const href = link.href || link.getAttribute('href') || link.getAttribute('onclick');
    if (href && (href.includes('.pdf') || href.includes('getPDF') || href.includes('download'))) {
      // Try to extract URL from onclick if it's a button
      if (href.includes('http')) {
        const urlMatch = href.match(/https?:\/\/[^\s'"]+/);
        if (urlMatch) {
          pdfUrls.push(urlMatch[0]);
        }
      } else if (link.href) {
        pdfUrls.push(link.href);
      }
    }
  });
  
  // IEEE-specific: Check for meta tags or data attributes
  const metaTags = document.querySelectorAll('meta[name*="citation_pdf"], meta[property*="pdf"]');
  metaTags.forEach(meta => {
    const content = meta.getAttribute('content');
    if (content && content.includes('http')) {
      pdfUrls.push(content);
    }
  });
  
  // Check for data attributes that might contain PDF URLs
  const elementsWithData = document.querySelectorAll('[data-pdf-url], [data-pdf], [data-download-url]');
  elementsWithData.forEach(elem => {
    const pdfUrl = elem.getAttribute('data-pdf-url') || 
                   elem.getAttribute('data-pdf') || 
                   elem.getAttribute('data-download-url');
    if (pdfUrl && pdfUrl.includes('http')) {
      pdfUrls.push(pdfUrl);
    }
  });
  
  // Look for PDF viewer URLs in the page's JavaScript or window object
  try {
    // Check if there's a global PDF URL variable (common in scholarly sites)
    if (window.pdfUrl) pdfUrls.push(window.pdfUrl);
    if (window.PDF_URL) pdfUrls.push(window.PDF_URL);
    if (window.documentUrl) pdfUrls.push(window.documentUrl);
  } catch (e) {
    console.log('Could not access window variables:', e);
  }
  
  return [...new Set(pdfUrls)]; // Remove duplicates
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'findPDFs') {
    const pdfUrls = findPDFUrls();
    const title = extractTitle();
    sendResponse({ pdfUrls: pdfUrls, title: title });
  }
  return true; // Keep the message channel open for async response
});

function extractTitle() {
  // Try multiple methods to extract the document title
  
  console.log('=== Extracting Title ===');
  console.log('Current URL:', window.location.href);
  console.log('Is top frame:', window === window.top);
  
  // 1. Google Scholar overlay title (HIGHEST PRIORITY)
  const gsrTitle = document.querySelector('.gsr-tb-title, div.gsr-tb-title');
  console.log('gsr-tb-title element:', gsrTitle);
  console.log('gsr-tb-title text:', gsrTitle?.textContent);
  if (gsrTitle && gsrTitle.textContent && gsrTitle.textContent.trim().length > 5) {
    return cleanFilename(gsrTitle.textContent);
  }
  
  // Also check if GSR overlay exists anywhere in the document
  const allDivs = document.querySelectorAll('div[class*="gsr"]');
  console.log('Found divs with gsr class:', allDivs.length);
  allDivs.forEach(div => {
    console.log('GSR div class:', div.className, 'text:', div.textContent?.substring(0, 100));
  });
  
  // Special case: If we're on IEEE stamp.jsp page, try to extract from arnumber
  if (window.location.href.includes('stamp.jsp') || window.location.href.includes('stampPDF')) {
    console.log('Detected IEEE stamp page, attempting to find title...');
    
    // Check if there's a title in the page content
    const pdfTitle = document.querySelector('.pdf-title, .document-title, #title');
    if (pdfTitle && pdfTitle.textContent && pdfTitle.textContent.trim()) {
      console.log('Found title in PDF page:', pdfTitle.textContent);
      return cleanFilename(pdfTitle.textContent);
    }
    
    // Try to get title from parent window if opened in popup
    try {
      if (window.opener && window.opener.document) {
        const parentTitle = window.opener.document.querySelector('.gsr-tb-title, meta[name="citation_title"]');
        if (parentTitle) {
          const title = parentTitle.content || parentTitle.textContent;
          if (title && title.trim()) {
            console.log('Found title in opener window:', title);
            return cleanFilename(title);
          }
        }
      }
    } catch (e) {
      console.log('Cannot access opener window:', e);
    }
  }
  
  // 2. Check citation_title meta tag (most reliable for academic papers)
  let metaTitle = document.querySelector('meta[name="citation_title"]');
  console.log('citation_title meta:', metaTitle?.content);
  if (metaTitle && metaTitle.content && metaTitle.content.trim()) {
    return cleanFilename(metaTitle.content);
  }
  
  // 3. Check DC.Title meta tag
  metaTitle = document.querySelector('meta[name="DC.Title"]');
  console.log('DC.Title meta:', metaTitle?.content);
  if (metaTitle && metaTitle.content && metaTitle.content.trim()) {
    return cleanFilename(metaTitle.content);
  }
  
  // 4. Check og:title meta tag
  metaTitle = document.querySelector('meta[property="og:title"]');
  console.log('og:title meta:', metaTitle?.content);
  if (metaTitle && metaTitle.content && metaTitle.content.trim()) {
    return cleanFilename(metaTitle.content);
  }
  
  // 5. IEEE specific: Look for document title in the page
  const ieeeTitle = document.querySelector('.document-title, h1.article-title, .article-title, .article-fld-title h1');
  console.log('IEEE title element:', ieeeTitle?.textContent);
  if (ieeeTitle && ieeeTitle.textContent && ieeeTitle.textContent.trim()) {
    return cleanFilename(ieeeTitle.textContent);
  }
  
  // 6. Check for any h1 that looks like a title
  const h1 = document.querySelector('h1');
  console.log('h1 element:', h1?.textContent);
  if (h1 && h1.textContent && h1.textContent.trim().length > 10 && h1.textContent.trim().length < 200) {
    return cleanFilename(h1.textContent);
  }
  
  // 7. Fall back to page title (clean it up)
  console.log('Page title:', document.title);
  if (document.title && document.title !== 'IEEE Xplore') {
    const cleaned = document.title
      .replace(/IEEE Xplore Full-Text PDF:/i, '')
      .replace(/\|.*/, '')  // Remove everything after |
      .replace(/-.*/,'')    // Remove everything after -
      .trim();
    
    if (cleaned.length > 5) {
      return cleanFilename(cleaned);
    }
  }
  
  console.log('=== No Title Found ===');
  return null; // No title found
}

function cleanFilename(title) {
  if (!title) return null;
  
  // Remove or replace invalid filename characters
  let cleaned = title
    .trim()
    .replace(/[<>:"/\\|?*]/g, '') // Remove invalid chars
    .replace(/\s+/g, '_')          // Replace spaces with underscores
    .replace(/_{2,}/g, '_')        // Remove multiple underscores
    .replace(/^_+|_+$/g, '')       // Remove leading/trailing underscores
    .substring(0, 150);            // Limit length
  
  return cleaned || null;
}
