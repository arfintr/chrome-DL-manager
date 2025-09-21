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

function triggerDownload(idx, btn) {
  // Get current tab's URL
  chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
    const tab = tabs[0];
    if (!tab || !tab.url) {
      alert('Could not get current tab URL.');
      return;
    }
    const url = tab.url;
    const folder = btn.folder || '';
    let filename = url.split('/').pop() || 'downloaded_file';
    if (folder) filename = `${folder}/${filename}`;
    chrome.downloads.download({
      url: url,
      filename: filename,
      saveAs: false
    });
  });
}

document.getElementById('settings-link').onclick = (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
};

chrome.storage.sync.get(['buttons'], (data) => {
  renderMenu(data.buttons || DEFAULT_BUTTONS);
});
