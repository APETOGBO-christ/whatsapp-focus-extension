/**
 * Password utility for WhatsApp Focus Extension
 * Handles secure password hashing and verification
 */

class PasswordManager {
  /**
   * Hash a password using Web Crypto API
   * @param {string} password - Plain text password
   * @returns {Promise<string>} - Hashed password as hex string
   */
  static async hash(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    
    // Use SHA-256 for hashing
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    
    // Convert to hex string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return hashHex;
  }

  /**
   * Verify a password against a hash
   * @param {string} password - Plain text password to verify
   * @param {string} hash - Stored hash to compare against
   * @returns {Promise<boolean>}
   */
  static async verify(password, hash) {
    const inputHash = await this.hash(password);
    return inputHash === hash;
  }

  /**
   * Set password protection
   * @param {string} password
   * @returns {Promise<void>}
   */
  static async setPassword(password) {
    const hash = await this.hash(password);
    await StorageManager.update('config', {
      passwordProtected: true,
      passwordHash: hash
    });
  }

  /**
   * Remove password protection
   * @returns {Promise<void>}
   */
  static async removePassword() {
    await StorageManager.update('config', {
      passwordProtected: false,
      passwordHash: null
    });
  }

  /**
   * Check if password protection is enabled
   * @returns {Promise<boolean>}
   */
  static async isProtected() {
    const config = await StorageManager.get('config');
    return config.passwordProtected === true;
  }

  /**
   * Verify entered password
   * @param {string} password
   * @returns {Promise<boolean>}
   */
  static async checkPassword(password) {
    const config = await StorageManager.get('config');
    
    if (!config.passwordProtected || !config.passwordHash) {
      return true; // No password set
    }
    
    return await this.verify(password, config.passwordHash);
  }

  /**
   * Create a temporary unlock session
   * @param {number} durationMinutes - How long the unlock lasts
   * @returns {Promise<void>}
   */
  static async createUnlockSession(durationMinutes = 30) {
    const unlockUntil = Date.now() + (durationMinutes * 60 * 1000);
    
    await StorageManager.update('config', {
      unlocked: true,
      unlockUntil: unlockUntil
    });
  }

  /**
   * Check if currently unlocked
   * @returns {Promise<boolean>}
   */
  static async isUnlocked() {
    const config = await StorageManager.get('config');
    
    if (!config.passwordProtected) {
      return true; // No protection
    }
    
    if (config.unlocked && config.unlockUntil) {
      if (Date.now() < config.unlockUntil) {
        return true; // Still within unlock period
      } else {
        // Unlock expired, clear it
        await this.lock();
      }
    }
    
    return false;
  }

  /**
   * Lock the settings immediately
   * @returns {Promise<void>}
   */
  static async lock() {
    await StorageManager.update('config', {
      unlocked: false,
      unlockUntil: null
    });
  }

  /**
   * Get remaining unlock time in minutes
   * @returns {Promise<number>}
   */
  static async getRemainingUnlockTime() {
    const config = await StorageManager.get('config');
    
    if (!config.unlocked || !config.unlockUntil) {
      return 0;
    }
    
    const remaining = config.unlockUntil - Date.now();
    return Math.max(0, Math.floor(remaining / 60000));
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PasswordManager;
}
