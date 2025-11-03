// background.js: Service worker for handling download requests

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'download') {
    const { url, filename } = request;
    
    chrome.downloads.download({
      url: url,
      filename: filename,
      saveAs: false
    }, (downloadId) => {
      if (chrome.runtime.lastError) {
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ success: true, downloadId: downloadId });
      }
    });
    
    return true; // Keep the message channel open for async response
  }
  
  if (request.action === 'fetchIEEETitle') {
    const { arnumber } = request;
    
    // Try to fetch the IEEE document page to get the title
    const ieeeUrl = `https://ieeexplore.ieee.org/document/${arnumber}`;
    
    fetch(ieeeUrl)
      .then(response => response.text())
      .then(html => {
        // Parse HTML to find title
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        // Try multiple selectors
        const metaTitle = doc.querySelector('meta[name="citation_title"]');
        if (metaTitle && metaTitle.content) {
          sendResponse({ success: true, title: metaTitle.content });
          return;
        }
        
        const h1Title = doc.querySelector('.document-title, h1');
        if (h1Title && h1Title.textContent) {
          sendResponse({ success: true, title: h1Title.textContent.trim() });
          return;
        }
        
        sendResponse({ success: false, error: 'Title not found in IEEE page' });
      })
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    
    return true; // Keep the message channel open for async response
  }
});

