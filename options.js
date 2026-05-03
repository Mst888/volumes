'use strict';

const translations = {
  tr: {
    title: 'Volumes',
    subtitle: 'Ayarlar',
    appearance: 'Görünüm',
    behavior: 'Davranış',
    theme: 'Tema',
    themeDesc: 'Renk şemasını seçin',
    lang: 'Dil',
    langDesc: 'Arayüz dili',
    badge: 'Sayfada ses rozeti göster',
    badgeDesc: 'Ses değişince sağ altta bildirim',
    defaultVol: 'Varsayılan ses seviyesi',
    defaultVolDesc: 'Yeni sekmeler için başlangıç değeri',
    save: 'Kaydet',
    reset: 'Sıfırla',
    saved: 'Kaydedildi',
    light: 'Açık',
    dark: 'Koyu',
    system: 'Sistem'
  },
  en: {
    title: 'Volumes',
    subtitle: 'Settings',
    appearance: 'Appearance',
    behavior: 'Behavior',
    theme: 'Theme',
    themeDesc: 'Choose color scheme',
    lang: 'Language',
    langDesc: 'Interface language',
    badge: 'Show volume badge on page',
    badgeDesc: 'Notification on bottom-right when volume changes',
    defaultVol: 'Default volume level',
    defaultVolDesc: 'Initial value for new tabs',
    save: 'Save',
    reset: 'Reset',
    saved: 'Saved',
    light: 'Light',
    dark: 'Dark',
    system: 'System'
  }
};

const defaults = {
  theme: 'light',
  language: 'tr',
  showBadge: true,
  defaultVolume: 100
};

let settings = { ...defaults };

function applyUITranslations() {
  const t = translations[settings.language] || translations.tr;
  document.getElementById('title').textContent = t.title;
  document.getElementById('subtitle').textContent = t.subtitle;
  document.getElementById('appearanceTitle').textContent = t.appearance;
  document.getElementById('behaviorTitle').textContent = t.behavior;
  document.getElementById('themeLabel').textContent = t.theme;
  document.getElementById('themeDesc').textContent = t.themeDesc;
  document.getElementById('langLabel').textContent = t.lang;
  document.getElementById('langDesc').textContent = t.langDesc;
  document.getElementById('badgeLabel').textContent = t.badge;
  document.getElementById('badgeDesc').textContent = t.badgeDesc;
  document.getElementById('defaultVolLabel').textContent = t.defaultVol;
  document.getElementById('defaultVolDesc').textContent = t.defaultVolDesc;
  document.getElementById('saveBtn').textContent = t.save;
  document.getElementById('resetBtn').textContent = t.reset;
  document.getElementById('status').textContent = t.saved;
  document.title = `${t.title} - ${t.subtitle}`;
  
  // Theme option labels
  const themeSelect = document.getElementById('theme');
  themeSelect.options[0].text = t.light;
  themeSelect.options[1].text = t.dark;
  themeSelect.options[2].text = t.system;
}

function applyTheme() {
  let theme = settings.theme;
  if (theme === 'system') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.body.classList.toggle('dark', theme === 'dark');
}

function updateUI() {
  document.getElementById('theme').value = settings.theme;
  document.getElementById('language').value = settings.language;
  document.getElementById('showBadge').checked = settings.showBadge;
  document.getElementById('defaultVolume').value = settings.defaultVolume;
  applyUITranslations();
  applyTheme();
}

async function loadSettings() {
  try {
    const result = await browser.storage.local.get('settings');
    if (result.settings) {
      settings = { ...defaults, ...result.settings };
    }
  } catch (e) {}
  updateUI();
}

async function saveSettings() {
  settings = {
    theme: document.getElementById('theme').value,
    language: document.getElementById('language').value,
    showBadge: document.getElementById('showBadge').checked,
    defaultVolume: parseInt(document.getElementById('defaultVolume').value)
  };
  
  await browser.storage.local.set({ settings });
  await browser.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings }).catch(() => {});
  
  const status = document.getElementById('status');
  status.classList.add('show');
  setTimeout(() => status.classList.remove('show'), 1500);
  
  applyUITranslations();
  applyTheme();
}

async function resetSettings() {
  settings = { ...defaults };
  await browser.storage.local.set({ settings });
  await browser.runtime.sendMessage({ type: 'UPDATE_SETTINGS', settings }).catch(() => {});
  updateUI();
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  
  document.getElementById('saveBtn').addEventListener('click', saveSettings);
  document.getElementById('resetBtn').addEventListener('click', resetSettings);
  
  // Live preview on change
  document.getElementById('theme').addEventListener('change', (e) => {
    settings.theme = e.target.value;
    applyTheme();
  });
  
  document.getElementById('language').addEventListener('change', (e) => {
    settings.language = e.target.value;
    applyUITranslations();
  });
});
