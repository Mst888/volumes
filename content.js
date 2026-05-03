'use strict';

(function() {
  if (window.__volumeMasterLoaded) return;
  window.__volumeMasterLoaded = true;

  let currentVolume = 1.0;
  let showBadge = true;
  let badgeEl = null;
  let badgeTimeout = null;
  const trackedMedia = new WeakSet();

  // ===== Volume application =====
  function applyToElement(media) {
    try {
      // Set volume directly
      if (media.volume !== currentVolume) {
        media.volume = currentVolume;
      }
      // Also handle muted state for 0 volume
      if (currentVolume === 0 && !media.muted) {
        // don't force muted - let volume=0 do the job
      }
      
      // Track this element to re-apply on volumechange
      if (!trackedMedia.has(media)) {
        trackedMedia.add(media);
        media.addEventListener('volumechange', () => {
          if (Math.abs(media.volume - currentVolume) > 0.001) {
            media.volume = currentVolume;
          }
        });
      }
    } catch (e) {}
  }

  // Recursively scan for media in document and shadow roots
  function scanAndApply(root) {
    try {
      if (!root) return;
      
      // Direct media elements
      if (root.querySelectorAll) {
        const medias = root.querySelectorAll('video, audio');
        medias.forEach(applyToElement);
      }
      
      // Walk for shadow roots
      if (root.querySelectorAll) {
        const all = root.querySelectorAll('*');
        all.forEach(el => {
          if (el.shadowRoot) {
            scanAndApply(el.shadowRoot);
          }
        });
      }
    } catch (e) {}
  }

  let lastReportedMedia = false;
  function reportMedia(audible) {
    if (lastReportedMedia && !audible) return;
    lastReportedMedia = true;
    browser.runtime.sendMessage({ 
      type: 'HAS_MEDIA', 
      audible: !!audible 
    }).catch(() => {});
  }

  function applyAll() {
    scanAndApply(document);
    
    // Check if any media exists and report
    try {
      const medias = document.querySelectorAll('video, audio');
      if (medias.length > 0) {
        let isPlaying = false;
        medias.forEach(m => {
          if (!m.paused && m.currentTime > 0 && m.volume > 0) {
            isPlaying = true;
          }
        });
        reportMedia(isPlaying);
      }
    } catch (e) {}
    
    // Try iframes (same-origin only)
    try {
      const iframes = document.querySelectorAll('iframe');
      iframes.forEach(iframe => {
        try {
          if (iframe.contentDocument) {
            scanAndApply(iframe.contentDocument);
          }
        } catch (e) {}
      });
    } catch (e) {}
  }

  function setVolume(vol) {
    currentVolume = Math.max(0, Math.min(1, vol));
    applyAll();
    if (showBadge) {
      showVolumeBadge();
    }
  }

  // ===== Hook into media element creation =====
  // Override createElement to catch dynamically created media
  try {
    const origCreateElement = Document.prototype.createElement;
    Document.prototype.createElement = function(tagName, ...args) {
      const el = origCreateElement.call(this, tagName, ...args);
      if (tagName && (tagName.toLowerCase() === 'video' || tagName.toLowerCase() === 'audio')) {
        setTimeout(() => applyToElement(el), 0);
      }
      return el;
    };
  } catch (e) {}

  // Listen to all media events
  ['play', 'playing', 'loadedmetadata', 'loadeddata', 'canplay', 'durationchange'].forEach(evt => {
    document.addEventListener(evt, (e) => {
      if (e.target && (e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO')) {
        applyToElement(e.target);
      }
    }, true);
  });

  // Volumechange listener at document level (capture)
  document.addEventListener('volumechange', (e) => {
    if (e.target && (e.target.tagName === 'VIDEO' || e.target.tagName === 'AUDIO')) {
      if (Math.abs(e.target.volume - currentVolume) > 0.001) {
        e.target.volume = currentVolume;
      }
    }
  }, true);

  // ===== MutationObserver =====
  function startObserver() {
    if (!document.body) return;
    
    const observer = new MutationObserver(mutations => {
      let needsApply = false;
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.tagName === 'VIDEO' || node.tagName === 'AUDIO') {
            applyToElement(node);
            needsApply = true;
          } else if (node.querySelector) {
            const found = node.querySelector('video, audio');
            if (found) needsApply = true;
          }
        }
      }
      if (needsApply) applyAll();
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ===== Badge UI =====
  function createBadge() {
    if (badgeEl || !document.body) return;
    
    badgeEl = document.createElement('div');
    badgeEl.id = 'vm-badge-' + Math.random().toString(36).slice(2);
    badgeEl.style.cssText = `
      position: fixed !important;
      bottom: 20px !important;
      right: 20px !important;
      background: rgba(20, 20, 20, 0.92) !important;
      color: white !important;
      padding: 10px 14px !important;
      border-radius: 8px !important;
      font-family: -apple-system, 'Segoe UI', Arial, sans-serif !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      z-index: 2147483647 !important;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4) !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      cursor: pointer !important;
      user-select: none !important;
      transition: opacity 0.3s !important;
      pointer-events: auto !important;
    `;
    
    document.documentElement.appendChild(badgeEl);
    
    badgeEl.addEventListener('click', () => {
      const newVol = currentVolume === 0 ? 1 : 0;
      setVolume(newVol);
      browser.runtime.sendMessage({ type: 'SET_VOLUME', volume: newVol }).catch(() => {});
    });
  }

  function showVolumeBadge() {
    if (!showBadge) return;
    if (!badgeEl) createBadge();
    if (!badgeEl) return;
    
    const pct = Math.round(currentVolume * 100);
    const icon = pct === 0 ? '🔇' : pct < 30 ? '🔈' : pct < 70 ? '🔉' : '🔊';
    badgeEl.textContent = '';
    const iconSpan = document.createElement('span');
    iconSpan.textContent = icon;
    const pctSpan = document.createElement('span');
    pctSpan.textContent = pct + '%';
    badgeEl.appendChild(iconSpan);
    badgeEl.appendChild(pctSpan);
    badgeEl.style.opacity = '1';
    badgeEl.style.display = 'flex';
    
    clearTimeout(badgeTimeout);
    badgeTimeout = setTimeout(() => {
      if (badgeEl) badgeEl.style.opacity = '0';
    }, 2500);
  }

  // ===== Message handler =====
  browser.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'SET_VOLUME') {
      setVolume(msg.volume);
      return Promise.resolve({ ok: true });
    }
    if (msg.type === 'GET_CURRENT_VOLUME') {
      return Promise.resolve({ volume: currentVolume });
    }
    if (msg.type === 'SETTINGS_UPDATED') {
      showBadge = msg.settings.showBadge !== false;
      if (!showBadge && badgeEl) {
        badgeEl.style.display = 'none';
      }
      return Promise.resolve({ ok: true });
    }
  });

  // ===== Initialize =====
  async function init() {
    try {
      const s = await browser.runtime.sendMessage({ type: 'GET_SETTINGS' });
      if (s) {
        showBadge = s.showBadge !== false;
      }
      
      const r = await browser.runtime.sendMessage({ type: 'GET_VOLUME' });
      if (r && r.volume !== undefined) {
        currentVolume = r.volume;
      }
    } catch (e) {}
    
    applyAll();
    
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        startObserver();
        applyAll();
      }, { once: true });
    } else {
      startObserver();
      applyAll();
    }
  }

  init();

  // Aggressive re-apply: every 500ms for first 10s, then every 2s
  let aggressiveCount = 0;
  const aggressiveInterval = setInterval(() => {
    applyAll();
    aggressiveCount++;
    if (aggressiveCount > 20) {
      clearInterval(aggressiveInterval);
      // Slower interval after initial period
      setInterval(applyAll, 2000);
    }
  }, 500);
})();
