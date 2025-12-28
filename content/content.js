/**
 * Main Content Script for WhatsApp Focus Extension
 * Coordinates all focus features on WhatsApp Web
 */

console.log('🎯 [WhatsApp Focus] Content script loaded!');

class WhatsAppFocus {
  constructor() {
    this.config = null;
    this.initialized = false;
    console.log('🎯 [WhatsApp Focus] Class instantiated');
  }

  /**
   * Initialize the extension
   */
  async init() {
    if (this.initialized) {
      console.log('🎯 [WhatsApp Focus] Already initialized, skipping');
      return;
    }

    console.log('🎯 [WhatsApp Focus] Initializing...');

    try {
      // Initialize storage
      await StorageManager.initialize();
      console.log('🎯 [WhatsApp Focus] Storage initialized');

      // Load configuration
      await this.loadConfig();
      console.log('🎯 [WhatsApp Focus] Config loaded');

      // Initialize contact manager
      await contactManager.init();
      console.log('🎯 [WhatsApp Focus] Contact manager initialized');

      // Apply all features
      await this.applyAll();
      console.log('🎯 [WhatsApp Focus] Features applied');

      // Start DOM observer
      domObserver.start();
      console.log('🎯 [WhatsApp Focus] DOM observer started');

      // Listen for storage changes
      this.setupStorageListener();
      
      // Listen for messages from popup/settings
      this.setupMessageListener();
      console.log('🎯 [WhatsApp Focus] Message listener setup');

      this.initialized = true;
      console.log('✅ [WhatsApp Focus] Initialization complete!');
    } catch (error) {
      console.error('❌ [WhatsApp Focus] Initialization error:', error);
    }
  }

  /**
   * Load configuration from storage
   */
  async loadConfig() {
    this.config = await StorageManager.getAll();
  }

  /**
   * Apply all features
   */
  async applyAll() {
    await this.applyFilters();
    await this.applyStatusHiding();
    await this.applyNotificationControl();
  }

  /**
   * Apply contact filtering (whitelist/blacklist/VIP mode)
   */
  async applyFilters() {
    const { config, contacts } = this.config;

    // Get all chat elements
    const chats = contactManager.getAllChats();
    
    for (const chatElement of chats) {
      const contactInfo = contactManager.extractContactInfo(chatElement);
      if (!contactInfo) continue;

      const { id } = contactInfo;
      let shouldHide = false;

      // VIP Mode: Only show VIP contacts
      if (config.vipMode) {
        const isVIP = contacts.vip.includes(id);
        shouldHide = !isVIP;
      }
      // Focus Mode: Apply whitelist/blacklist
      else if (config.focusMode) {
        const isBlacklisted = contacts.blacklist.includes(id);
        const isWhitelisted = contacts.whitelist.includes(id);

        // If whitelist is used, hide everything except whitelisted
        if (contacts.whitelist.length > 0) {
          shouldHide = !isWhitelisted;
        }
        // Otherwise, just hide blacklisted
        else {
          shouldHide = isBlacklisted;
        }
      }

      // Apply hiding
      if (shouldHide) {
        this.hideChat(chatElement);
      } else {
        this.showChat(chatElement);
      }
    }
  }

  /**
   * Hide a chat element
   */
  hideChat(element) {
    element.style.display = 'none';
    element.setAttribute('data-whatsapp-focus-hidden', 'true');
  }

  /**
   * Show a chat element
   */
  showChat(element) {
    element.style.display = '';
    element.removeAttribute('data-whatsapp-focus-hidden');
  }

  /**
   * Apply status section hiding
   */
  async applyStatusHiding() {
    const { statusHiding } = this.config;

    // Check if status hiding should be active
    const shouldHide = Scheduler.shouldBeActive(statusHiding);

    console.log('[WhatsApp Focus] Status hiding - shouldHide:', shouldHide, 'config:', statusHiding);

    const statusElements = this.getStatusElements();
    
    console.log('[WhatsApp Focus] Found status elements:', statusElements.length);
    
    for (const element of statusElements) {
      if (shouldHide) {
        element.style.display = 'none';
        element.setAttribute('data-whatsapp-focus-status-hidden', 'true');
        console.log('[WhatsApp Focus] Hidden status element:', element);
      } else {
        element.style.display = '';
        element.removeAttribute('data-whatsapp-focus-status-hidden');
      }
    }
  }

  /**
   * Get status icon/button elements (in the sidebar)
   */
  getStatusElements() {
    const selectors = [
      // Primary selector - exact match for status button
      'button[aria-label="Status"]',
      'button[aria-label="Statut"]',
      
      // With data attribute for more specificity
      'button[data-navbar-item="true"][aria-label="Status"]',
      'button[data-navbar-item="true"][aria-label="Statut"]',
      
      // Status icon inside button
      'button span[data-icon="status-filled-refreshed"]',
      'button span[data-icon*="status"]',
      
      // Fallback patterns
      'button[aria-pressed][aria-label*="Status"]',
      'button[aria-pressed][aria-label*="Statut"]'
    ];

    const elements = [];
    
    for (const selector of selectors) {
      try {
        const found = document.querySelectorAll(selector);
        if (found.length > 0) {
          console.log(`[WhatsApp Focus] Found ${found.length} status element(s) with selector: ${selector}`);
          // If we found the span inside button, get the button parent
          found.forEach(el => {
            if (el.tagName === 'SPAN') {
              const button = el.closest('button');
              if (button && !elements.includes(button)) {
                elements.push(button);
              }
            } else if (!elements.includes(el)) {
              elements.push(el);
            }
          });
        }
      } catch (e) {
        console.warn(`[WhatsApp Focus] Selector failed: ${selector}`, e);
      }
    }

    // If still nothing found, search all buttons for status-related aria-label
    if (elements.length === 0) {
      console.log('[WhatsApp Focus] Using fallback search for status button...');
      const allButtons = document.querySelectorAll('button[aria-label]');
      allButtons.forEach(btn => {
        const label = btn.getAttribute('aria-label') || '';
        if (label.toLowerCase().includes('status') || label.toLowerCase().includes('statut')) {
          console.log('[WhatsApp Focus] Found status button by fallback:', btn);
          elements.push(btn);
        }
      });
    }

    console.log(`[WhatsApp Focus] Total status elements found: ${elements.length}`);
    return elements;
  }

  /**
   * Apply notification control
   */
  async applyNotificationControl() {
    const { notifications } = this.config;

    // Check if notification blocking should be active
    const shouldBlock = !notifications.visual || 
                       (notifications.customSchedule.length > 0 && 
                        !Scheduler.isActiveNow(notifications.customSchedule));

    if (shouldBlock) {
      this.blockNotifications();
    } else {
      this.unblockNotifications();
    }

    // Handle sound notifications separately
    if (!notifications.sound) {
      this.muteNotifications();
    } else {
      this.unmuteNotifications();
    }
  }

  /**
   * Block visual notifications (badges, counters)
   */
  blockNotifications() {
    // Hide notification badges
    const badges = document.querySelectorAll('[data-testid="icon-unread-count"]');
    badges.forEach(badge => {
      badge.style.display = 'none';
      badge.setAttribute('data-whatsapp-focus-blocked', 'true');
    });

    // Add CSS to hide notification indicators
    this.injectCSS('notification-block', `
      [data-icon="unread-count"],
      [data-testid="unread-count"],
      span[data-testid="icon-unread-count"],
      ._3qbML {
        display: none !important;
      }
    `);
  }

  /**
   * Unblock visual notifications
   */
  unblockNotifications() {
    const badges = document.querySelectorAll('[data-whatsapp-focus-blocked]');
    badges.forEach(badge => {
      badge.style.display = '';
      badge.removeAttribute('data-whatsapp-focus-blocked');
    });

    this.removeCSS('notification-block');
  }

  /**
   * Mute notification sounds
   */
  muteNotifications() {
    // Override notification sound by muting audio
    this.injectCSS('notification-mute', `
      audio {
        volume: 0 !important;
        muted: true !important;
      }
    `);
  }

  /**
   * Unmute notification sounds
   */
  unmuteNotifications() {
    this.removeCSS('notification-mute');
  }

  /**
   * Inject custom CSS
   */
  injectCSS(id, css) {
    const styleId = `whatsapp-focus-${id}`;
    
    // Remove existing style if present
    const existing = document.getElementById(styleId);
    if (existing) {
      existing.remove();
    }

    // Create new style element
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = css;
    document.head.appendChild(style);
  }

  /**
   * Remove injected CSS
   */
  removeCSS(id) {
    const styleId = `whatsapp-focus-${id}`;
    const existing = document.getElementById(styleId);
    if (existing) {
      existing.remove();
    }
  }

  /**
   * Setup storage change listener
   */
  setupStorageListener() {
    chrome.storage.onChanged.addListener(async (changes, namespace) => {
      if (namespace === 'local') {
        // Reload config and reapply
        await this.loadConfig();
        await this.applyAll();
      }
    });
  }

  /**
   * Setup message listener for popup/settings communication
   */
  setupMessageListener() {
    console.log('🎯 [WhatsApp Focus] Setting up message listener...');
    
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('📨 [WhatsApp Focus] Received message:', message.type);
      
      // Handle the message asynchronously
      (async () => {
        try {
          const result = await this.handleMessage(message);
          console.log('✅ [WhatsApp Focus] Sending response:', result);
          sendResponse(result);
        } catch (error) {
          console.error('❌ [WhatsApp Focus] Error handling message:', error);
          sendResponse({ error: error.message });
        }
      })();
      
      // Return true to indicate async response
      return true;
    });
    
    console.log('✅ [WhatsApp Focus] Message listener ready!');
  }

  /**
   * Handle messages from popup/settings
   */
  async handleMessage(message) {
    console.log('🔧 [WhatsApp Focus] Processing message:', message.type);
    
    switch (message.type) {
      case 'GET_CONTACTS':
        const contacts = contactManager.getAll();
        console.log(`📋 [WhatsApp Focus] Returning ${contacts.length} contacts`);
        return { contacts };

      case 'REFRESH_CONTACTS':
        console.log('🔄 [WhatsApp Focus] Refreshing contacts...');
        await contactManager.refresh();
        await contactManager.saveToStorage();
        const refreshedContacts = contactManager.getAll();
        console.log(`✅ [WhatsApp Focus] Refreshed ${refreshedContacts.length} contacts`);
        return { success: true, count: refreshedContacts.length };

      case 'APPLY_FILTERS':
        console.log('🎨 [WhatsApp Focus] Applying filters...');
        await this.loadConfig();
        await this.applyAll();
        return { success: true };

      case 'GET_STATUS':
        return { config: this.config, initialized: this.initialized };

      default:
        console.warn('⚠️ [WhatsApp Focus] Unknown message type:', message.type);
        return { error: 'Unknown message type' };
    }
  }

}

// Initialize extension when DOM is ready
console.log('🎯 [WhatsApp Focus] Script executing...');

async function initExtension() {
  console.log('🎯 [WhatsApp Focus] initExtension called');
  
  // Create global instance
  window.whatsappFocus = new WhatsAppFocus();
  console.log('🎯 [WhatsApp Focus] Global instance created');
  
  // Wait a moment for WhatsApp to start loading
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Initialize
  await window.whatsappFocus.init();
}

// Start initialization based on document state
if (document.readyState === 'loading') {
  console.log('🎯 [WhatsApp Focus] Waiting for DOMContentLoaded...');
  document.addEventListener('DOMContentLoaded', initExtension);
} else {
  console.log('🎯 [WhatsApp Focus] DOM already loaded, initializing now');
  initExtension();
}
