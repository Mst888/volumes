'use strict';

const i18n = {
  tr: {
    title: 'Volumes',
    audibleTitle: 'Ses Çalan Sekmeler',
    noAudible: 'Ses çalan sekme yok',
    settings: 'Ayarlar'
  },
  en: {
    title: 'Volumes',
    audibleTitle: 'Audible Tabs',
    noAudible: 'No audible tabs',
    settings: 'Settings'
  }
};

let lang = 'tr';
let currentTab = null;
let theme = 'light';

const t = (k) => i18n[lang]?.[k] || i18n.tr[k];

async function loadSettings() {
  try {
    const s = await browser.runtime.sendMessage({ type: 'GET_SETTINGS' });
    if (s) {
      lang = s.language || 'tr';
      theme = s.theme || 'light';
      if (theme === 'system') {
        theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.body.classList.toggle('dark', theme === 'dark');
    }
  } catch (e) {}
  
  document.getElementById('titleText').textContent = t('title');
  document.getElementById('audibleTitle').textContent = t('audibleTitle');
  document.getElementById('settingsBtn').title = t('settings');
}

async function loadCurrentTab() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  
  currentTab = tab;
  const info = document.getElementById('currentTabInfo');
  let host = '';
  try {
    host = new URL(tab.url).hostname;
  } catch (e) {
    host = tab.url || '';
  }
  info.textContent = host || tab.title || '-';
  info.title = tab.title || '';
  
  // Get current volume
  try {
    const r = await browser.runtime.sendMessage({ type: 'GET_VOLUME', tabId: tab.id });
    const vol = r?.volume ?? 1;
    const slider = document.getElementById('mainSlider');
    const pct = document.getElementById('mainPct');
    slider.value = Math.round(vol * 100);
    pct.textContent = `${Math.round(vol * 100)}%`;
    pct.classList.toggle('muted', vol === 0);
  } catch (e) {}
}

// Track tabs being interacted with - don't refresh their values
const interactingTabs = new Set();

function createTabRow(tab, vol, index) {
  const pct = Math.round(vol * 100);
  let host = '';
  try { host = new URL(tab.url).hostname; } catch(e) { host = tab.title || ''; }
  
  // Favicon - use tab.favIconUrl if available, else fallback to first letter
  let faviconHtml;
  if (tab.favIconUrl && !tab.favIconUrl.startsWith('chrome://') && !tab.favIconUrl.startsWith('about:')) {
    faviconHtml = `<img class="tab-favicon" src="${escapeHtml(tab.favIconUrl)}" onerror="this.outerHTML='<span class=\\'tab-favicon-fallback\\'>${escapeHtml((host[0] || '?').toUpperCase())}</span>'">`;
  } else {
    faviconHtml = `<span class="tab-favicon-fallback">${escapeHtml((host[0] || '?').toUpperCase())}</span>`;
  }
  
  const row = document.createElement('div');
  row.className = 'tab-row';
  row.dataset.tabId = tab.id;

  // Tab number
  const numSpan = document.createElement('span');
  numSpan.className = 'tab-num';
  numSpan.textContent = index;
  row.appendChild(numSpan);

  // Favicon
  const faviconContainer = document.createElement('span');
  faviconContainer.innerHTML = faviconHtml;  // faviconHtml contains safe, controlled HTML
  row.appendChild(faviconContainer.firstChild);

  // Tab name
  const nameSpan = document.createElement('span');
  nameSpan.className = 'tab-name';
  nameSpan.title = tab.title || '';
  nameSpan.textContent = host || tab.title || '';
  row.appendChild(nameSpan);

  // Slider
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.value = pct;
  slider.dataset.tabId = tab.id;
  row.appendChild(slider);

  // Percent
  const pctSpan = document.createElement('span');
  pctSpan.className = 'pct' + (vol === 0 ? ' muted' : '');
  pctSpan.textContent = pct + '%';
  row.appendChild(pctSpan);
  
  // Click on name/favicon to switch to that tab
  row.querySelector('.tab-name').addEventListener('click', () => {
    browser.tabs.update(tab.id, { active: true });
  });
  row.querySelector('.tab-name').style.cursor = 'pointer';

  // Track interaction start
  slider.addEventListener('mousedown', () => interactingTabs.add(tab.id));
  slider.addEventListener('touchstart', () => interactingTabs.add(tab.id));
  slider.addEventListener('mouseup', () => {
    setTimeout(() => interactingTabs.delete(tab.id), 500);
  });
  slider.addEventListener('touchend', () => {
    setTimeout(() => interactingTabs.delete(tab.id), 500);
  });

  // Volume change - on input (live)
  slider.addEventListener('input', async (e) => {
    const v = parseInt(e.target.value) / 100;
    pctSpan.textContent = `${e.target.value}%`;
    pctSpan.classList.toggle('muted', v === 0);
    interactingTabs.add(tab.id);
    
    try {
      await browser.runtime.sendMessage({ 
        type: 'SET_VOLUME', 
        tabId: tab.id, 
        volume: v 
      });
    } catch (err) {
      console.error('Failed to set volume:', err);
    }
  });
  
  return row;
}

async function loadAudibleTabs() {
  const [audibleTabs, allWindowTabs, audibleData] = await Promise.all([
    browser.tabs.query({ currentWindow: true, audible: true }),
    browser.tabs.query({ currentWindow: true }),
    browser.runtime.sendMessage({ type: 'GET_AUDIBLE_TABS' }).catch(() => ({}))
  ]);
  
  const list = document.getElementById('audibleList');
  
  // Build a set of tab IDs to show
  const tabIdsToShow = new Set();
  audibleTabs.forEach(t => tabIdsToShow.add(t.id));
  (audibleData?.everAudible || []).forEach(id => tabIdsToShow.add(id));
  (audibleData?.withMedia || []).forEach(id => tabIdsToShow.add(id));
  (audibleData?.withVolume || []).forEach(id => tabIdsToShow.add(id));
  
  const others = allWindowTabs.filter(t => 
    tabIdsToShow.has(t.id) && t.id !== currentTab?.id
  );
  
  // Empty state
  if (others.length === 0) {
    const emptyDiv = document.createElement('div');
    emptyDiv.className = 'empty';
    emptyDiv.textContent = t('noAudible');
    list.appendChild(emptyDiv);
    return;
  }
  
  // Remove empty state if exists
  const emptyEl = list.querySelector('.empty');
  if (emptyEl) emptyEl.remove();
  
  // Track which tab IDs should remain
  const targetIds = new Set(others.map(t => t.id));
  
  // Remove rows that are no longer needed
  list.querySelectorAll('.tab-row').forEach(row => {
    const id = parseInt(row.dataset.tabId);
    if (!targetIds.has(id)) {
      row.remove();
    }
  });
  
  // Add or update rows
  let index = 1;
  for (const tab of others) {
    const r = await browser.runtime.sendMessage({ type: 'GET_VOLUME', tabId: tab.id }).catch(() => null);
    const vol = r?.volume ?? 1;
    
    const existing = list.querySelector(`.tab-row[data-tab-id="${tab.id}"]`);
    
    if (existing) {
      // Update number
      const numEl = existing.querySelector('.tab-num');
      if (numEl) numEl.textContent = index;
      
      // Update existing row only if user not interacting
      if (!interactingTabs.has(tab.id)) {
        const slider = existing.querySelector('input[type=range]');
        const pctEl = existing.querySelector('.pct');
        const newPct = Math.round(vol * 100);
        if (parseInt(slider.value) !== newPct) {
          slider.value = newPct;
          pctEl.textContent = `${newPct}%`;
          pctEl.classList.toggle('muted', vol === 0);
        }
      }
    } else {
      // Add new row
      list.appendChild(createTabRow(tab, vol, index));
    }
    index++;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadCurrentTab();
  await loadAudibleTabs();
  
  // Main slider
  const mainSlider = document.getElementById('mainSlider');
  const mainPct = document.getElementById('mainPct');
  
  mainSlider.addEventListener('input', async (e) => {
    const v = parseInt(e.target.value) / 100;
    mainPct.textContent = `${e.target.value}%`;
    mainPct.classList.toggle('muted', v === 0);
    if (currentTab) {
      await browser.runtime.sendMessage({ 
        type: 'SET_VOLUME', 
        tabId: currentTab.id, 
        volume: v 
      });
    }
  });
  
  // Presets
  document.querySelectorAll('.preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.v;
      mainSlider.value = v;
      mainSlider.dispatchEvent(new Event('input'));
    });
  });
  
  // Settings panel toggle
  const settingsPanel = document.getElementById('settingsPanel');
  document.getElementById('settingsBtn').addEventListener('click', () => {
    settingsPanel.classList.toggle('open');
  });

  // Open full settings (about:addons)
  document.getElementById('openFullSettings').addEventListener('click', () => {
    browser.runtime.openOptionsPage();
  });

  // Load and bind settings to inline panel
  async function setupInlineSettings() {
    const s = await browser.runtime.sendMessage({ type: 'GET_SETTINGS' }) || {};
    document.getElementById('setTheme').value = s.theme || 'light';
    document.getElementById('setLang').value = s.language || 'tr';
    document.getElementById('setBadge').checked = s.showBadge !== false;
    document.getElementById('setDefVol').value = s.defaultVolume ?? 100;
  }

  async function saveInlineSetting(key, value) {
    const current = await browser.runtime.sendMessage({ type: 'GET_SETTINGS' }) || {};
    const updated = { ...current, [key]: value };
    await browser.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings: updated });
    
    // Apply theme immediately
    if (key === 'theme') {
      let applyTheme = value;
      if (value === 'system') {
        applyTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      document.body.classList.toggle('dark', applyTheme === 'dark');
    }
    if (key === 'language') {
      lang = value;
      document.getElementById('audibleTitle').textContent = t('audibleTitle');
    }
  }

  document.getElementById('setTheme').addEventListener('change', (e) => 
    saveInlineSetting('theme', e.target.value));
  document.getElementById('setLang').addEventListener('change', (e) => 
    saveInlineSetting('language', e.target.value));
  document.getElementById('setBadge').addEventListener('change', (e) => 
    saveInlineSetting('showBadge', e.target.checked));
  document.getElementById('setDefVol').addEventListener('change', (e) => 
    saveInlineSetting('defaultVolume', parseInt(e.target.value)));

  await setupInlineSettings();
  
  // Refresh audible every 2s
  setInterval(loadAudibleTabs, 2000);
});
