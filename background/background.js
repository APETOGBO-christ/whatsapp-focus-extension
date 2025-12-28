/**
 * Background Service Worker for WhatsApp Focus Extension
 * Manages global state, statistics, and gamification
 */

// Import scripts (service worker way)
self.importScripts('gamification.js', 'stats-tracker.js');

// Global instances
let gamification;
let statsTracker;
let activeTabId = null;

/**
 * Initialize background service
 */
async function init() {
  console.log('[Background] Initializing...');

  // Initialize subsystems
  gamification = new GamificationSystem();
  await gamification.init();

  statsTracker = new StatsTracker();
  await statsTracker.init();

  // Set up alarms for periodic tasks
  setupAlarms();

  console.log('[Background] Initialized successfully');
}

/**
 * Setup alarms for periodic tasks
 */
function setupAlarms() {
  // Daily reset alarm
  chrome.alarms.create('daily-reset', {
    when: getNextMidnight(),
    periodInMinutes: 1440 // 24 hours
  });

  // Stats update alarm (every 5 minutes)
  chrome.alarms.create('stats-update', {
    periodInMinutes: 5
  });

  // Streak check alarm (every hour)
  chrome.alarms.create('streak-check', {
    periodInMinutes: 60
  });
}

/**
 * Get timestamp for next midnight
 */
function getNextMidnight() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow.getTime();
}

/**
 * Handle alarm events
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log(`[Background] Alarm triggered: ${alarm.name}`);

  switch (alarm.name) {
    case 'daily-reset':
      await statsTracker.checkDailyReset();
      await checkDailyGoal();
      break;

    case 'stats-update':
      await statsTracker.saveStats();
      break;

    case 'streak-check':
      await gamification.updateStreak();
      break;
  }
});

/**
 * Check if daily goal was achieved
 */
async function checkDailyGoal() {
  const stats = statsTracker.getTodayStats();
  const gamData = await gamification.loadData();
  
  await gamification.checkDailyGoal(stats.time);
}

/**
 * Track when user opens WhatsApp Web
 */
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await chrome.tabs.get(activeInfo.tabId);
  
  if (tab.url && tab.url.includes('web.whatsapp.com')) {
    activeTabId = activeInfo.tabId;
    statsTracker.startSession();
    
    // Update streak
    await gamification.updateStreak();
    
    // Check for first-time activation achievement
    const config = await chrome.storage.local.get(['config']);
    if (config.config?.focusMode) {
      await gamification.unlockAchievement('first_steps');
    }
  } else if (activeTabId === activeInfo.tabId) {
    // User left WhatsApp Web
    await statsTracker.endSession();
    activeTabId = null;
  }
});

/**
 * Track when user closes WhatsApp Web tab
 */
chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId === activeTabId) {
    await statsTracker.endSession();
    activeTabId = null;
  }
});

/**
 * Handle messages from content scripts and popup
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender, sendResponse);
  return true; // Keep channel open for async response
});

/**
 * Handle different message types
 */
async function handleMessage(message, sender, sendResponse) {
  try {
    switch (message.type) {
      case 'GET_STATS':
        const stats = {
          today: statsTracker.getTodayStats(),
          lastWeek: statsTracker.getLastNDays(7),
          weekly: statsTracker.getWeeklyStats(),
          allTime: statsTracker.getAllTimeStats(),
          averageDaily: statsTracker.getAverageDailyTime(),
          productivityScore: statsTracker.getProductivityScore(
            (await gamification.loadData()).dailyGoal
          )
        };
        sendResponse({ stats });
        break;

      case 'GET_GAMIFICATION':
        const gamStats = gamification.getStats();
        const achievements = gamification.getAllAchievements();
        sendResponse({ 
          stats: gamStats,
          achievements: achievements
        });
        break;

      case 'MESSAGE_SENT':
        await statsTracker.recordMessageSent();
        await gamification.addPoints(1, 'Message envoyé');
        sendResponse({ success: true });
        break;

      case 'CONVERSATION_BLOCKED':
        await statsTracker.recordConversationBlocked();
        await gamification.addPoints(2, 'Conversation bloquée');
        
        // Check for notification ninja achievement
        const totalBlocked = (await statsTracker.loadStats()).conversationsBlocked;
        if (totalBlocked >= 1000) {
          await gamification.unlockAchievement('notification_ninja');
        }
        
        sendResponse({ success: true });
        break;

      case 'VIP_MODE_ENABLED':
        // Track VIP mode usage
        const vipStart = Date.now();
        await chrome.storage.local.set({ vipModeStartTime: vipStart });
        sendResponse({ success: true });
        break;

      case 'VIP_MODE_DISABLED':
        // Check VIP mode duration
        const vipData = await chrome.storage.local.get(['vipModeStartTime']);
        if (vipData.vipModeStartTime) {
          const duration = Date.now() - vipData.vipModeStartTime;
          const hours = duration / (1000 * 60 * 60);
          
          if (hours >= 24) {
            await gamification.unlockAchievement('vip_guru');
          }
          
          await chrome.storage.local.remove('vipModeStartTime');
        }
        sendResponse({ success: true });
        break;

      case 'STATUS_HIDDEN':
        // Track cumulative status hiding days
        const hiddenDays = await chrome.storage.local.get(['statusHiddenDays']);
        const currentDays = (hiddenDays.statusHiddenDays || 0) + 1;
        await chrome.storage.local.set({ statusHiddenDays: currentDays });
        
        if (currentDays >= 30) {
          await gamification.unlockAchievement('status_slayer');
        }
        sendResponse({ success: true });
        break;

      case 'SET_DAILY_GOAL':
        await chrome.storage.local.set({
          gamification: {
            ...await gamification.loadData(),
            dailyGoal: message.goal
          }
        });
        sendResponse({ success: true });
        break;

      default:
        sendResponse({ error: 'Unknown message type' });
    }
  } catch (error) {
    console.error('[Background] Error handling message:', error);
    sendResponse({ error: error.message });
  }
}

/**
 * Handle extension installation/update
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('[Background] Extension installed');
    
    // Initialize storage
    await chrome.storage.local.set({
      config: {
        focusMode: false,
        vipMode: false,
        passwordProtected: false,
        passwordHash: null,
        firstRun: true
      }
    });

    // Open welcome page
    chrome.tabs.create({
      url: 'settings/settings.html?welcome=true'
    });
  } else if (details.reason === 'update') {
    console.log('[Background] Extension updated');
  }
});

// Initialize on startup
init();
