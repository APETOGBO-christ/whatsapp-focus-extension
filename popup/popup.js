/**
 * Popup Script for WhatsApp Focus Extension
 * Handles popup UI interactions and state updates
 */

// UI Elements
const focusModeToggle = document.getElementById('focusModeToggle');
const vipModeToggle = document.getElementById('vipModeToggle');
const statusHidingToggle = document.getElementById('statusHidingToggle');
const notificationsToggle = document.getElementById('notificationsToggle');
const settingsBtn = document.getElementById('settingsBtn');
const refreshBtn = document.getElementById('refreshBtn');
const loadingOverlay = document.getElementById('loadingOverlay');

// Stats elements
const timeToday = document.getElementById('timeToday');
const currentStreak = document.getElementById('currentStreak');
const totalPoints = document.getElementById('totalPoints');
const levelBadge = document.getElementById('levelText');
const levelPercentage = document.getElementById('levelPercentage');
const levelProgressBar = document.getElementById('levelProgressBar');

/**
 * Initialize popup
 */
async function init() {
  showLoading(true);
  
  try {
    // Load current configuration
    await loadConfig();
    
    // Load stats
    await loadStats();
    
    // Setup event listeners
    setupEventListeners();
    
  } catch (error) {
    console.error('[Popup] Error initializing:', error);
  } finally {
    showLoading(false);
  }
}

/**
 * Load configuration from storage
 */
async function loadConfig() {
  const data = await chrome.storage.local.get(['config', 'notifications', 'statusHiding']);
  
  console.log('[Popup] Loaded config:', data);
  
  // Update toggles with proper defaults
  focusModeToggle.checked = data.config?.focusMode || false;
  vipModeToggle.checked = data.config?.vipMode || false;
  notificationsToggle.checked = data.notifications?.visual !== false; // default true
  statusHidingToggle.checked = data.statusHiding?.enabled || false;
  
  console.log('[Popup] Toggles set:', {
    focus: focusModeToggle.checked,
    vip: vipModeToggle.checked,
    notifications: notificationsToggle.checked,
    statusHiding: statusHidingToggle.checked
  });
}

/**
 * Load statistics
 */
async function loadStats() {
  // Get stats from background
  const statsResponse = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
  const gamResponse = await chrome.runtime.sendMessage({ type: 'GET_GAMIFICATION' });
  
  if (statsResponse.stats) {
    const { today, productivityScore } = statsResponse.stats;
    
    // Update time display
    timeToday.textContent = formatTime(today.time);
  }
  
  if (gamResponse.stats) {
    const { level, levelProgress, streak, points } = gamResponse.stats;
    
    // Update gamification displays
    currentStreak.textContent = streak;
    totalPoints.textContent = points;
    levelBadge.textContent = `Niveau ${level}`;
    
    // Update progress bar
    if (levelProgress) {
      levelPercentage.textContent = `${Math.round(levelProgress.percentage)}%`;
      levelProgressBar.style.width = `${levelProgress.percentage}%`;
    }
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Focus mode toggle
  focusModeToggle.addEventListener('change', async (e) => {
    await updateConfig('config', { focusMode: e.target.checked });
    await notifyContentScript();
  });
  
  // VIP mode toggle
  vipModeToggle.addEventListener('change', async (e) => {
    const enabled = e.target.checked;
    await updateConfig('config', { vipMode: enabled });
    
    // Notify background for tracking
    await chrome.runtime.sendMessage({
      type: enabled ? 'VIP_MODE_ENABLED' : 'VIP_MODE_DISABLED'
    });
    
    await notifyContentScript();
  });
  
  // Status hiding toggle
  statusHidingToggle.addEventListener('change', async (e) => {
    await updateConfig('statusHiding', { enabled: e.target.checked });
    
    if (e.target.checked) {
      await chrome.runtime.sendMessage({ type: 'STATUS_HIDDEN' });
    }
    
    await notifyContentScript();
  });
  
  // Notifications toggle
  notificationsToggle.addEventListener('change', async (e) => {
    await updateConfig('notifications', { visual: e.target.checked });
    await notifyContentScript();
  });
  
  // Settings button
  settingsBtn.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
  
  // Refresh button
  refreshBtn.addEventListener('click', async () => {
    showLoading(true);
    await loadConfig();
    await loadStats();
    await notifyContentScript();
    showLoading(false);
  });
}

/**
 * Update configuration in storage
 */
async function updateConfig(key, updates) {
  // Get current data
  const result = await chrome.storage.local.get([key]);
  const current = result[key] || {};
  
  // Merge updates
  const updated = { ...current, ...updates };
  
  console.log(`[Popup] Updating ${key}:`, updated);
  
  // Save to storage
  await chrome.storage.local.set({ [key]: updated });
  
  // Verify save
  const verification = await chrome.storage.local.get([key]);
  console.log(`[Popup] Verified ${key}:`, verification[key]);
}

/**
 * Notify content script to reapply filters
 */
async function notifyContentScript() {
  // Find WhatsApp Web tab
  const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
  
  for (const tab of tabs) {
    try {
      await chrome.tabs.sendMessage(tab.id, {
        type: 'APPLY_FILTERS'
      });
    } catch (error) {
      console.log('[Popup] Could not notify tab:', error);
    }
  }
}

/**
 * Format time in minutes to readable string
 */
function formatTime(minutes) {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (mins === 0) {
    return `${hours}h`;
  }
  
  return `${hours}h ${mins}min`;
}

/**
 * Show/hide loading overlay
 */
function showLoading(show) {
  if (show) {
    loadingOverlay.classList.add('active');
  } else {
    loadingOverlay.classList.remove('active');
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);
