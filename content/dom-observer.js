/**
 * DOM Observer for WhatsApp Focus Extension
 * Monitors WhatsApp Web DOM changes and reapplies filters
 */

class DOMObserver {
  constructor() {
    this.observer = null;
    this.observing = false;
    this.debounceTimer = null;
  }

  /**
   * Start observing WhatsApp Web DOM
   */
  start() {
    if (this.observing) return;

    // Observe the chat list container
    const targetNode = this.getChatListContainer();
    if (!targetNode) {
      console.warn('[WhatsApp Focus] Chat list container not found, retrying...');
      setTimeout(() => this.start(), 1000);
      return;
    }

    const config = {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    };

    this.observer = new MutationObserver((mutations) => {
      this.handleMutations(mutations);
    });

    this.observer.observe(targetNode, config);
    this.observing = true;

    console.log('[WhatsApp Focus] DOM observer started');
  }

  /**
   * Stop observing
   */
  stop() {
    if (this.observer) {
      this.observer.disconnect();
      this.observing = false;
      console.log('[WhatsApp Focus] DOM observer stopped');
    }
  }

  /**
   * Get the chat list container element
   */
  getChatListContainer() {
    return document.querySelector('[data-testid="chat-list"]') ||
           document.querySelector('#pane-side') ||
           document.querySelector('div[role="application"]');
  }

  /**
   * Handle DOM mutations
   */
  handleMutations(mutations) {
    // Debounce to avoid excessive reapplications
    clearTimeout(this.debounceTimer);
    
    this.debounceTimer = setTimeout(() => {
      const relevantChanges = mutations.some(mutation => {
        // Check if new chats were added
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          return true;
        }
        
        // Check if chat visibility changed
        if (mutation.type === 'attributes' && 
            (mutation.attributeName === 'style' || mutation.attributeName === 'class')) {
          return true;
        }
        
        return false;
      });

      if (relevantChanges) {
        this.onDOMChanged();
      }
    }, 250); // Debounce delay
  }

  /**
   * Called when relevant DOM changes are detected
   */
  async onDOMChanged() {
    // Trigger reapplication of filters
    if (window.whatsappFocus) {
      await window.whatsappFocus.applyFilters();
      await window.whatsappFocus.applyStatusHiding();
      await window.whatsappFocus.applyNotificationControl();
    }
  }

  /**
   * Observe specific element
   */
  observeElement(element, callback) {
    const observer = new MutationObserver(callback);
    observer.observe(element, {
      childList: true,
      subtree: true,
      attributes: true
    });
    return observer;
  }
}

// Create singleton instance
const domObserver = new DOMObserver();
