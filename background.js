'use strict';

// Tab volumes: tabId -> volume (0-1)
const tabVolumes = new Map();
// Tabs that ever played audio (sticky - don't get removed when audio stops)
const everAudibleTabs = new Set();
// Tabs that have media elements (reported by content script)
const tabsWithMedia = new Set();

// Context menu
browser.runtime.onInstalled.addListener(() => {
  browser.contextMenus.create({
    id: 'vm-settings',
    title: 'Volumes Ayarları',
    contexts: ['page', 'browser_action']
  });
});

browser.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId === 'vm-settings') {
    browser.runtime.openOptionsPage();
  }
});

// Default settings
let settings = {
  theme: 'light',
  language: 'tr',
  showBadge: true,
  defaultVolume: 100
};

// Load settings
browser.storage.local.get('settings').then(result => {
  if (result.settings) {
    settings = { ...settings, ...result.settings };
  }
});

// Apply volume to a tab (main frame + all subframes)
async function applyVolume(tabId, volume) {
  tabVolumes.set(tabId, volume);
  
  try {
    await browser.tabs.sendMessage(tabId, { 
      type: 'SET_VOLUME', 
      volume 
    });
  } catch (e) {
    // Content script not ready yet
  }
}

// Message handler
browser.runtime.onMessage.addListener((msg, sender) => {
  const tabId = msg.tabId ?? sender.tab?.id;
  
  switch (msg.type) {
    case 'GET_VOLUME':
      if (tabId !== undefined) {
        const volume = tabVolumes.get(tabId) ?? (settings.defaultVolume / 100);
        return Promise.resolve({ volume });
      }
      return Promise.resolve({ volume: 1 });
      
    case 'SET_VOLUME':
      if (tabId !== undefined) {
        applyVolume(tabId, msg.volume);
      }
      return Promise.resolve({ ok: true });
      
    case 'GET_SETTINGS':
      return Promise.resolve(settings);
      
    case 'UPDATE_SETTINGS':
      settings = { ...settings, ...msg.settings };
      browser.storage.local.set({ settings });
      // Broadcast to all tabs
      browser.tabs.query({}).then(tabs => {
        tabs.forEach(t => {
          browser.tabs.sendMessage(t.id, { 
            type: 'SETTINGS_UPDATED', 
            settings 
          }).catch(() => {});
        });
      });
      return Promise.resolve({ ok: true });
      
    case 'GET_ALL_VOLUMES':
      return Promise.resolve(Object.fromEntries(tabVolumes));
      
    case 'HAS_MEDIA':
      // Content script reports it found media elements
      if (tabId !== undefined) {
        tabsWithMedia.add(tabId);
        if (msg.audible) {
          everAudibleTabs.add(tabId);
        }
      }
      return Promise.resolve({ ok: true });
      
    case 'GET_AUDIBLE_TABS':
      // Return all tab IDs that are audible OR have media OR have set volume
      return Promise.resolve({
        everAudible: [...everAudibleTabs],
        withMedia: [...tabsWithMedia],
        withVolume: [...tabVolumes.keys()]
      });
  }
});

// Clean up on tab close
browser.tabs.onRemoved.addListener(tabId => {
  tabVolumes.delete(tabId);
  everAudibleTabs.delete(tabId);
  tabsWithMedia.delete(tabId);
});

// Track audible state changes
browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.audible === true || tab.audible === true) {
    everAudibleTabs.add(tabId);
  }
});

// Initialize: scan currently audible tabs
browser.tabs.query({}).then(tabs => {
  tabs.forEach(t => {
    if (t.audible) everAudibleTabs.add(t.id);
  });
});

// Re-apply volume when tab updates (page reload, navigation)
browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === 'complete' && tabVolumes.has(tabId)) {
    setTimeout(() => {
      const vol = tabVolumes.get(tabId);
      if (vol !== undefined) {
        browser.tabs.sendMessage(tabId, { 
          type: 'SET_VOLUME', 
          volume: vol 
        }).catch(() => {});
      }
    }, 500);
  }
});
