// popup.js: Handles popup menu rendering and download actions
const DEFAULT_BUTTONS = [
  { name: "Download 1", folder: "", icon: "🔽" },
  { name: "Download 2", folder: "", icon: "🔽" },
  { name: "Download 3", folder: "", icon: "🔽" }
];

function renderMenu(buttons) {
  const menu = document.getElementById('menu');
  menu.innerHTML = '';
  buttons.forEach((btn, idx) => {
    const button = document.createElement('button');
    button.className = 'download-btn';
    // Use emoji for icon
    const icon = btn.icon || '🔽';
    button.innerHTML = `<span style="font-size:1.3em;">${icon}</span> ${btn.name}`;
    button.onclick = () => triggerDownload(idx, btn);
    menu.appendChild(button);
  });
}

async function triggerDownload(idx, btn) {
  try {
    // Get current tab
    const tabs = await chrome.tabs.query({active: true, currentWindow: true});
    const tab = tabs[0];
    if (!tab || !tab.id) {
      alert('Could not get current tab.');
      return;
    }
    
    // Try to find PDFs in the page using content script
    let pdfUrls = [];
    let pageTitle = null;
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'findPDFs' });
      pdfUrls = response.pdfUrls || [];
      pageTitle = response.title || null;
      console.log('PDFs found:', pdfUrls);
      console.log('Page title:', pageTitle);
    } catch (e) {
      console.log('Content script not available, using tab URL:', e);
      // Try injecting content script if it's not loaded
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        // Try again after injection
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'findPDFs' });
        pdfUrls = response.pdfUrls || [];
        pageTitle = response.title || null;
        console.log('PDFs found after injection:', pdfUrls);
        console.log('Page title:', pageTitle);
      } catch (injectError) {
        console.log('Could not inject content script:', injectError);
      }
    }
    
    // Determine which URL to download
    let downloadUrl = tab.url;
    
    if (pdfUrls.length > 0) {
      // If we found PDFs in iframes or embeds, use the first one
      downloadUrl = pdfUrls[0];
      
      // If multiple PDFs found, let user choose
      if (pdfUrls.length > 1) {
        const urlList = pdfUrls.map((url, i) => {
          const shortUrl = url.length > 80 ? url.substring(0, 77) + '...' : url;
          return `${i + 1}. ${shortUrl}`;
        }).join('\n');
        const choice = prompt(`Multiple PDFs found. Enter number (1-${pdfUrls.length}):\n\n${urlList}`, '1');
        if (choice) {
          const index = parseInt(choice) - 1;
          if (index >= 0 && index < pdfUrls.length) {
            downloadUrl = pdfUrls[index];
          }
        } else {
          return; // User cancelled
        }
      }
    } else {
      // No PDFs found by content script
      const message = `No PDFs detected on this page.\n\nPage URL: ${tab.url}\n\nTry:\n1. Opening the PDF in a new tab first\n2. Using the site's download button\n3. Or click OK to try downloading the current page URL`;
      if (!confirm(message)) {
        return;
      }
    }
    
    // Extract filename from URL or use page title
    const folder = btn.folder || '';
    let filename;
    
    if (pageTitle) {
      // Use the extracted page title as filename
      filename = pageTitle;
    } else {
      // Try to extract title from IEEE arnumber if available
      const arnumberMatch = downloadUrl.match(/arnumber=(\d+)/);
      if (arnumberMatch) {
        console.log('Found arnumber:', arnumberMatch[1]);
        try {
          const titleResponse = await chrome.runtime.sendMessage({
            action: 'fetchIEEETitle',
            arnumber: arnumberMatch[1]
          });
          
          if (titleResponse && titleResponse.success && titleResponse.title) {
            console.log('Fetched title from IEEE:', titleResponse.title);
            pageTitle = titleResponse.title.trim().replace(/[<>:"/\\|?*]/g, '').replace(/\s+/g, '_');
            filename = pageTitle;
          }
        } catch (e) {
          console.log('Could not fetch IEEE title:', e);
        }
      }
      
      if (!filename) {
        // Fall back to extracting from URL
        const urlObj = new URL(downloadUrl);
        let urlFilename = urlObj.pathname.split('/').pop() || 'downloaded_file';
        
        // Clean filename (remove query parameters if they got in)
        urlFilename = urlFilename.split('?')[0];
        
        // If we got a generic filename like getPDF.jsp, ask user for custom name
        if (urlFilename === 'getPDF.jsp' || urlFilename === 'stamp.jsp' || urlFilename.length < 5) {
          const customName = prompt('No title detected. Enter a filename for the PDF:', 'paper');
          if (customName && customName.trim()) {
            filename = customName.trim();
          } else if (customName === null) {
            return; // User cancelled
          } else {
            filename = 'downloaded_paper';
          }
        } else {
          filename = urlFilename;
        }
      }
    }
    
    // Ensure .pdf extension
    if (!filename.toLowerCase().endsWith('.pdf')) {
      filename += '.pdf';
    }
    
    // Add folder path if specified
    if (folder) {
      filename = `${folder}/${filename}`;
    }
    
    // Initiate download via background script
    chrome.runtime.sendMessage({
      action: 'download',
      url: downloadUrl,
      filename: filename
    }, (response) => {
      if (response && !response.success) {
        alert(`Download failed: ${response.error}`);
      }
    });
    
  } catch (error) {
    console.error('Download error:', error);
    alert(`Error: ${error.message}`);
  }
}

document.getElementById('settings-link').onclick = (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
};

chrome.storage.sync.get(['buttons'], (data) => {
  renderMenu(data.buttons || DEFAULT_BUTTONS);
});
