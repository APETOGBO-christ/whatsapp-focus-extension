/**
 * Storage utility for WhatsApp Focus Extension
 * Provides simplified API for chrome.storage operations
 */

const DEFAULT_CONFIG = {
  config: {
    focusMode: false,
    vipMode: false,
    passwordProtected: false,
    passwordHash: null,
    firstRun: true
  },
  contacts: {
    whitelist: [],
    blacklist: [],
    vip: [],
    all: {} // Map of contact IDs to names
  },
  notifications: {
    visual: true,
    sound: true,
    customSchedule: []
  },
  statusHiding: {
    enabled: false,
    schedule: [],
    duration: null
  },
  gamification: {
    points: 0,
    level: 1,
    achievements: [],
    dailyGoal: 30, // minutes max per day
    currentStreak: 0,
    lastActiveDate: null
  },
  stats: {
    totalTimeToday: 0,
    messagesSent: 0,
    messagesReceived: 0,
    conversationsBlocked: 0,
    dailyHistory: {},
    weeklyHistory: {},
    lastResetDate: new Date().toISOString().split('T')[0]
  }
};

class StorageManager {
  /**
   * Get all stored data
   */
  static async getAll() {
    return new Promise((resolve) => {
      chrome.storage.local.get(null, (data) => {
        // Merge with defaults for any missing keys
        const merged = this.mergeWithDefaults(data);
        resolve(merged);
      });
    });
  }

  /**
   * Get specific key from storage
   */
  static async get(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (data) => {
        resolve(data[key] || DEFAULT_CONFIG[key]);
      });
    });
  }

  /**
   * Set data in storage
   */
  static async set(key, value) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, () => {
        resolve();
      });
    });
  }

  /**
   * Update specific fields within a key
   */
  static async update(key, updates) {
    const current = await this.get(key);
    const updated = { ...current, ...updates };
    await this.set(key, updated);
    return updated;
  }

  /**
   * Clear all storage
   */
  static async clear() {
    return new Promise((resolve) => {
      chrome.storage.local.clear(() => {
        resolve();
      });
    });
  }

  /**
   * Initialize storage with defaults if empty
   */
  static async initialize() {
    const data = await this.getAll();
    
    // Only initialize if completely empty OR if firstRun is true
    const isEmpty = Object.keys(data).length === 0;
    
    if (isEmpty) {
      console.log('[Storage] Initializing with defaults');
      await chrome.storage.local.set(DEFAULT_CONFIG);
    } else {
      // Initialize missing keys only
      for (const key in DEFAULT_CONFIG) {
        if (!data[key]) {
          console.log(`[Storage] Initializing missing key: ${key}`);
          await chrome.storage.local.set({ [key]: DEFAULT_CONFIG[key] });
        }
      }
      
      // Mark as not first run
      if (data.config?.firstRun) {
        await this.update('config', { firstRun: false });
      }
    }
  }

  /**
   * Merge current data with defaults
   */
  static mergeWithDefaults(data) {
    const merged = { ...DEFAULT_CONFIG };
    
    for (const key in data) {
      if (typeof data[key] === 'object' && !Array.isArray(data[key])) {
        merged[key] = { ...DEFAULT_CONFIG[key], ...data[key] };
      } else {
        merged[key] = data[key];
      }
    }
    
    return merged;
  }

  /**
   * Add contact to a list (whitelist, blacklist, or vip)
   */
  static async addContact(listType, contactId, contactName = '') {
    const contacts = await this.get('contacts');
    
    if (!contacts[listType].includes(contactId)) {
      contacts[listType].push(contactId);
      contacts.all[contactId] = contactName;
      await this.set('contacts', contacts);
    }
  }

  /**
   * Remove contact from a list
   */
  static async removeContact(listType, contactId) {
    const contacts = await this.get('contacts');
    
    contacts[listType] = contacts[listType].filter(id => id !== contactId);
    await this.set('contacts', contacts);
  }

  /**
   * Check if contact is in a specific list
   */
  static async isContactInList(listType, contactId) {
    const contacts = await this.get('contacts');
    return contacts[listType].includes(contactId);
  }

  /**
   * Get all contacts from a specific list
   */
  static async getContactList(listType) {
    const contacts = await this.get('contacts');
    return contacts[listType] || [];
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StorageManager;
}
