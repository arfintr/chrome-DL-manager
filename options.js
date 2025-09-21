// options.js: Handles settings page logic
const DEFAULT_BUTTONS = [
  { name: "Download 1", folder: "", icon: "🔽" },
  { name: "Download 2", folder: "", icon: "🔽" },
  { name: "Download 3", folder: "", icon: "🔽" }
];

function saveButtons(buttons) {
  chrome.storage.sync.set({ buttons });
}

function renderButtons(buttons) {
  const list = document.getElementById('buttons-list');
  list.innerHTML = '';
  buttons.forEach((btn, idx) => {
    const div = document.createElement('div');
    div.className = 'button-config';
    div.innerHTML = `
      <label>Name: <input type="text" value="${btn.name}" data-idx="${idx}" data-field="name"></label>
      <label>Folder: <input type="text" value="${btn.folder}" data-idx="${idx}" data-field="folder" placeholder="Default: Downloads"></label>
      <label>Icon (emoji): <input type="text" value="${btn.icon || ''}" data-idx="${idx}" data-field="icon" maxlength="2" placeholder="🔽"></label>
      <button data-idx="${idx}" class="remove-btn">Remove</button>
    `;
    list.appendChild(div);
  });
  // Add listeners
  list.querySelectorAll('input[type="text"]').forEach(input => {
    input.onchange = (e) => {
      const idx = +e.target.dataset.idx;
      const field = e.target.dataset.field;
      // Only allow emoji for icon field
      if (field === 'icon') {
        // Optionally, validate emoji here
        buttons[idx][field] = e.target.value;
      } else {
        buttons[idx][field] = e.target.value;
      }
      saveButtons(buttons);
    };
  });
  list.querySelectorAll('.remove-btn').forEach(btn => {
    btn.onclick = (e) => {
      const idx = +e.target.dataset.idx;
      buttons.splice(idx, 1);
      saveButtons(buttons);
      renderButtons(buttons);
    };
  });
}

document.getElementById('add-button').onclick = () => {
  chrome.storage.sync.get(['buttons'], (data) => {
    const buttons = data.buttons || DEFAULT_BUTTONS.slice();
  buttons.push({ name: `Download ${buttons.length+1}`, folder: "", icon: "🔽" });
    saveButtons(buttons);
    renderButtons(buttons);
  });
};

chrome.storage.sync.get(['buttons'], (data) => {
  renderButtons(data.buttons || DEFAULT_BUTTONS.slice());
});
