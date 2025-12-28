/**
 * Contact Manager for WhatsApp Focus Extension
 * Handles detection and management of WhatsApp contacts and groups
 */

class ContactManager {
  constructor() {
    this.contacts = new Map();
    this.groups = new Map();
    this.initialized = false;
  }

  /**
   * Initialize contact manager
   */
  async init() {
    if (this.initialized) return;
    
    await this.scanContacts();
    this.initialized = true;
  }

  /**
   * Scan WhatsApp Web for contacts and groups
   */
  async scanContacts() {
    console.log('[ContactManager] Starting contact scan...');
    
    // Wait for WhatsApp to load
    await this.waitForWhatsApp();

    // Make sure we're in the main chat list (not in Archived or other views)
    await this.ensureMainView();
    
    // Wait a moment for the view to stabilize
    await new Promise(resolve => setTimeout(resolve, 500));

    // Get all chat elements
    const chatElements = this.getAllChats();
    
    for (const element of chatElements) {
      const contact = this.extractContactInfo(element);
      if (contact) {
        if (contact.isGroup) {
          this.groups.set(contact.id, contact);
        } else {
          this.contacts.set(contact.id, contact);
        }
      }
    }

    const total = this.contacts.size + this.groups.size;
    console.log(`[ContactManager] ✅ Scan complete! Found ${this.contacts.size} contacts and ${this.groups.size} groups (${total} total)`);
  }

  /**
   * Ensure we're in the main chat list view (not in Archived or other views)
   */
  async ensureMainView() {
    console.log('[ContactManager] Ensuring we\'re in main view...');
    
    // Check if we're in archived view by looking for back button
    const backButton = document.querySelector('[aria-label*="Back"]') ||
                      document.querySelector('[aria-label*="Retour"]') ||
                      document.querySelector('header button:first-child');
    
    if (backButton) {
      console.log('[ContactManager] Found back button, clicking to return to main view');
      backButton.click();
      await new Promise(resolve => setTimeout(resolve, 500));
    } else {
      console.log('[ContactManager] Already in main view');
    }
  }

  /**
   * Scan a specific chat list (main or archived)
   */
  async scanChatList(type = 'main') {
    console.log(`[ContactManager] Scanning ${type} chat list...`);
    
    // Get all chat elements
    const chatElements = this.getAllChats();
    
    let newContacts = 0;
    let newGroups = 0;
    
    for (const element of chatElements) {
      const contact = this.extractContactInfo(element);
      if (contact) {
        const isNew = !this.has(contact.id);
        
        if (contact.isGroup) {
          this.groups.set(contact.id, contact);
          if (isNew) newGroups++;
        } else {
          this.contacts.set(contact.id, contact);
          if (isNew) newContacts++;
        }
      }
    }

    console.log(`[ContactManager] ${type}: +${newContacts} contacts, +${newGroups} groups`);
  }

  /**
   * Scan archived conversations
   */
  async scanArchivedChats() {
    console.log('[ContactManager] Opening archived chats...');
    
    try {
      // Find and click the archived button
      const archivedButton = await this.findArchivedButton();
      
      if (!archivedButton) {
        console.log('[ContactManager] ⚠️ Archived button not found, skipping archived chats');
        return;
      }

      // Click to open archived
      archivedButton.click();
      console.log('[ContactManager] Clicked archived button');
      
      // Wait for archived chats to load
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Scan archived chats
      await this.scanChatList('archived');

      // Go back to main chat list
      await this.closeArchivedView();
      
    } catch (error) {
      console.error('[ContactManager] Error scanning archived chats:', error);
      // Try to go back anyway
      await this.closeArchivedView();
    }
  }

  /**
   * Find the archived button
   */
  async findArchivedButton() {
    const selectors = [
      // Primary selector - exact match from WhatsApp Web
      'button[aria-label="Archived "]',
      'button[aria-label="Archived"]',
      'button[aria-label*="Archivé"]',
      
      // By data-tab attribute (Archived is usually tab 4)
      'button[data-tab="4"]',
      
      // By icon
      'button span[data-icon="archive-refreshed"]',
      'button span[data-icon*="archive"]',
      
      // Generic patterns
      'button[aria-label*="Archive"]'
    ];

    for (const selector of selectors) {
      try {
        // For icon selectors, get the button parent
        if (selector.includes('span[data-icon')) {
          const icon = document.querySelector(selector);
          if (icon) {
            const button = icon.closest('button');
            if (button) {
              console.log(`[ContactManager] Found archived button with: ${selector}`);
              return button;
            }
          }
        } else {
          const button = document.querySelector(selector);
          if (button) {
            console.log(`[ContactManager] Found archived button with: ${selector}`);
            return button;
          }
        }
      } catch (e) {
        // Selector might not be supported
      }
    }

    // Fallback: search buttons with "Archived" text in nested divs
    const allButtons = document.querySelectorAll('button[type="button"]');
    for (const btn of allButtons) {
      const ariaLabel = (btn.getAttribute('aria-label') || '').toLowerCase();
      const textContent = btn.textContent.toLowerCase();
      
      if (ariaLabel.includes('archiv') || textContent.includes('archived')) {
        console.log('[ContactManager] Found archived button by fallback search');
        return btn;
      }
    }

    console.warn('[ContactManager] Could not find archived button');
    return null;
  }
  /**
   * Close archived view and return to main chat list
   */
  async closeArchivedView() {
    console.log('[ContactManager] Closing archived view...');
    
    // Look for back button
    const backSelectors = [
      '[aria-label*="Back"]',
      '[aria-label*="Retour"]',
      'button[data-icon="back"]',
      'span[data-icon="back"]',
      'header button:first-child'
    ];

    for (const selector of backSelectors) {
      try {
        const backButton = document.querySelector(selector);
        if (backButton) {
          // Click parent button if we found a span
          const clickTarget = backButton.tagName === 'SPAN' ? backButton.closest('button') : backButton;
          if (clickTarget) {
            clickTarget.click();
            console.log('[ContactManager] Clicked back button');
            await new Promise(resolve => setTimeout(resolve, 500));
            return;
          }
        }
      } catch (e) {
        // Continue to next selector
      }
    }

    console.log('[ContactManager] Could not find back button');
  }

  /**
   * Check if contact exists
   */
  has(contactId) {
    return this.contacts.has(contactId) || this.groups.has(contactId);
  }

  /**
   * Wait for WhatsApp to fully load
   */
  waitForWhatsApp() {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        // Check if the main chat pane is loaded
        const pane = document.querySelector('[data-testid="chat-list"]') || 
                     document.querySelector('#pane-side');
        
        if (pane) {
          clearInterval(checkInterval);
          setTimeout(resolve, 1000); // Wait a bit more for chats to load
        }
      }, 500);
    });
  }

  /**
   * Get all chat elements from the sidebar
   */
  getAllChats() {
    // Multiple selectors to handle different WhatsApp Web versions
    const selectors = [
      // Modern WhatsApp Web selectors
      'div[role="listitem"]',
      'div[data-testid="cell-frame-container"]',
      '[data-testid="chat"]',
      // Older selectors as fallback
      '._2nY6U',
      'div.x10l6tqk.xh8yej3.x1g42fcv', // Common chat item classes
      // Very generic fallback
      'div[aria-label][tabindex]'
    ];

    let chats = [];
    
    for (const selector of selectors) {
      try {
        const found = Array.from(document.querySelectorAll(selector));
        if (found.length > 0) {
          console.log(`[ContactManager] Found ${found.length} chats with selector: ${selector}`);
          chats = found;
          break; // Use the first selector that works
        }
      } catch (e) {
        console.warn(`[ContactManager] Selector failed: ${selector}`, e);
      }
    }

    // Additional filtering: only keep elements that look like chat items
    if (chats.length > 0) {
      chats = chats.filter(chat => {
        // Must have some minimum height (chat items are usually 72px+)
        const height = chat.offsetHeight;
        return height > 50;
      });
    }

    console.log(`[ContactManager] Total valid chats found: ${chats.length}`);
    return chats;
  }

  /**
   * Extract contact/group information from chat element
   */
  extractContactInfo(element) {
    try {
      // Try multiple selectors for contact name
      const nameSelectors = [
        'span[dir="auto"][title]',
        'span[title]:not([data-icon])',
        '[data-testid="conversation-info-header"]',
        '._21S-L',
        'span.ggj6brxn' // Common class for names
      ];

      let nameElement = null;
      let name = null;

      for (const selector of nameSelectors) {
        nameElement = element.querySelector(selector);
        if (nameElement) {
          name = nameElement.getAttribute('title') || nameElement.textContent.trim();
          if (name && name.length > 0) {
            break;
          }
        }
      }

      if (!name) {
        return null;
      }

      // Check if it's a group (has group icon or specific attributes)
      const isGroup = this.isGroupChat(element);

      // Generate a unique ID based on the name and type
      const id = this.generateContactId(name, isGroup);

      return {
        id,
        name,
        isGroup,
        element,
        lastSeen: Date.now()
      };
    } catch (error) {
      console.error('[ContactManager] Error extracting contact:', error);
      return null;
    }
  }

  /**
   * Check if a chat element is a group
   */
  isGroupChat(element) {
    // Look for group indicator icon
    const groupIcon = element.querySelector('[data-testid="default-group"]') ||
                     element.querySelector('[data-icon="default-group"]');
    
    return !!groupIcon;
  }

  /**
   * Generate a unique contact ID
   * In production, this should use WhatsApp's actual contact ID
   */
  generateContactId(name, isGroup) {
    const prefix = isGroup ? 'group_' : 'contact_';
    const sanitized = name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    return `${prefix}${sanitized}`;
  }

  /**
   * Get chat element by contact ID
   */
  getChatElement(contactId) {
    const contact = this.contacts.get(contactId) || this.groups.get(contactId);
    return contact ? contact.element : null;
  }

  /**
   * Get all contacts as array
   */
  getAllContacts() {
    return Array.from(this.contacts.values());
  }

  /**
   * Get all groups as array
   */
  getAllGroups() {
    return Array.from(this.groups.values());
  }

  /**
   * Get combined list of contacts and groups
   */
  getAll() {
    return [...this.getAllContacts(), ...this.getAllGroups()];
  }

  /**
   * Search contacts by name
   */
  search(query) {
    const lowerQuery = query.toLowerCase();
    return this.getAll().filter(contact => 
      contact.name.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get contact by ID
   */
  get(contactId) {
    return this.contacts.get(contactId) || this.groups.get(contactId);
  }

  /**
   * Refresh contact list
   */
  async refresh() {
    this.contacts.clear();
    this.groups.clear();
    await this.scanContacts();
  }

  /**
   * Export contacts to storage
   */
  async saveToStorage() {
    const allContacts = {};
    
    for (const [id, contact] of this.contacts) {
      allContacts[id] = contact.name;
    }
    
    for (const [id, group] of this.groups) {
      allContacts[id] = group.name;
    }

    await StorageManager.update('contacts', { all: allContacts });
  }

  /**
   * Get contacts by category (whitelist, blacklist, vip)
   */
  async getByCategory(category) {
    const list = await StorageManager.getContactList(category);
    return list.map(id => this.get(id)).filter(Boolean);
  }

  /**
   * Add contact to category
   */
  async addToCategory(contactId, category) {
    const contact = this.get(contactId);
    if (contact) {
      await StorageManager.addContact(category, contactId, contact.name);
    }
  }

  /**
   * Remove contact from category
   */
  async removeFromCategory(contactId, category) {
    await StorageManager.removeContact(category, contactId);
  }

  /**
   * Check if contact is in category
   */
  async isInCategory(contactId, category) {
    return await StorageManager.isContactInList(category, contactId);
  }
}

// Create singleton instance
const contactManager = new ContactManager();
