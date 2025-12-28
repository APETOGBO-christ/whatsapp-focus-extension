/**
 * Statistics Tracker for WhatsApp Focus Extension
 * Tracks usage statistics and time spent on WhatsApp Web
 */

class StatsTracker {
  constructor() {
    this.tracking = false;
    this.sessionStart = null;
    this.stats = null;
  }

  /**
   * Initialize stats tracker
   */
  async init() {
    this.stats = await this.loadStats();
    await this.checkDailyReset();
  }

  /**
   * Load stats from storage
   */
  async loadStats() {
    const result = await chrome.storage.local.get(['stats']);
    return result.stats || {
      totalTimeToday: 0,
      messagesSent: 0,
      messagesReceived: 0,
      conversationsBlocked: 0,
      dailyHistory: {},
      weeklyHistory: {},
      lastResetDate: new Date().toISOString().split('T')[0]
    };
  }

  /**
   * Save stats to storage
   */
  async saveStats() {
    await chrome.storage.local.set({ stats: this.stats });
  }

  /**
   * Check if daily stats should be reset
   */
  async checkDailyReset() {
    const today = new Date().toISOString().split('T')[0];
    
    if (this.stats.lastResetDate !== today) {
      // Save yesterday's data to history
      if (this.stats.lastResetDate && this.stats.totalTimeToday > 0) {
        this.stats.dailyHistory[this.stats.lastResetDate] = {
          time: this.stats.totalTimeToday,
          messagesSent: this.stats.messagesSent,
          messagesReceived: this.stats.messagesReceived,
          conversationsBlocked: this.stats.conversationsBlocked
        };
      }

      // Reset daily stats
      this.stats.totalTimeToday = 0;
      this.stats.messagesSent = 0;
      this.stats.messagesReceived = 0;
      this.stats.conversationsBlocked = 0;
      this.stats.lastResetDate = today;

      await this.saveStats();
      await this.updateWeeklyHistory();
    }
  }

  /**
   * Update weekly history
   */
  async updateWeeklyHistory() {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay()); // Start of week (Sunday)
    const weekKey = weekStart.toISOString().split('T')[0];

    // Calculate weekly totals from daily history
    const weeklyTotal = {
      time: 0,
      messagesSent: 0,
      messagesReceived: 0,
      conversationsBlocked: 0
    };

    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      const dateKey = date.toISOString().split('T')[0];
      
      if (this.stats.dailyHistory[dateKey]) {
        const day = this.stats.dailyHistory[dateKey];
        weeklyTotal.time += day.time || 0;
        weeklyTotal.messagesSent += day.messagesSent || 0;
        weeklyTotal.messagesReceived += day.messagesReceived || 0;
        weeklyTotal.conversationsBlocked += day.conversationsBlocked || 0;
      }
    }

    this.stats.weeklyHistory[weekKey] = weeklyTotal;
    await this.saveStats();
  }

  /**
   * Start tracking session
   */
  startSession() {
    if (!this.tracking) {
      this.sessionStart = Date.now();
      this.tracking = true;
      console.log('[Stats] Session started');
    }
  }

  /**
   * End tracking session
   */
  async endSession() {
    if (this.tracking && this.sessionStart) {
      const duration = Date.now() - this.sessionStart;
      const minutes = Math.floor(duration / 60000);
      
      this.stats.totalTimeToday += minutes;
      await this.saveStats();
      
      this.tracking = false;
      this.sessionStart = null;
      
      console.log(`[Stats] Session ended. Duration: ${minutes} minutes`);
    }
  }

  /**
   * Record a message sent
   */
  async recordMessageSent() {
    this.stats.messagesSent++;
    await this.saveStats();
  }

  /**
   * Record a message received
   */
  async recordMessageReceived() {
    this.stats.messagesReceived++;
    await this.saveStats();
  }

  /**
   * Record a conversation blocked
   */
  async recordConversationBlocked() {
    this.stats.conversationsBlocked++;
    await this.saveStats();
  }

  /**
   * Get today's stats
   */
  getTodayStats() {
    return {
      time: this.stats.totalTimeToday,
      messagesSent: this.stats.messagesSent,
      messagesReceived: this.stats.messagesReceived,
      conversationsBlocked: this.stats.conversationsBlocked
    };
  }

  /**
   * Get historical stats for a date
   */
  getHistoricalStats(date) {
    const dateKey = date.toISOString().split('T')[0];
    return this.stats.dailyHistory[dateKey] || {
      time: 0,
      messagesSent: 0,
      messagesReceived: 0,
      conversationsBlocked: 0
    };
  }

  /**
   * Get last N days of history
   */
  getLastNDays(n) {
    const history = [];
    const today = new Date();

    for (let i = n - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateKey = date.toISOString().split('T')[0];
      
      history.push({
        date: dateKey,
        data: this.stats.dailyHistory[dateKey] || {
          time: 0,
          messagesSent: 0,
          messagesReceived: 0,
          conversationsBlocked: 0
        }
      });
    }

    return history;
  }

  /**
   * Get weekly stats
   */
  getWeeklyStats() {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];

    return this.stats.weeklyHistory[weekKey] || {
      time: 0,
      messagesSent: 0,
      messagesReceived: 0,
      conversationsBlocked: 0
    };
  }

  /**
   * Get all-time totals
   */
  getAllTimeStats() {
    let total = {
      time: 0,
      messagesSent: 0,
      messagesReceived: 0,
      conversationsBlocked: 0
    };

    // Sum all daily history
    for (const dateKey in this.stats.dailyHistory) {
      const day = this.stats.dailyHistory[dateKey];
      total.time += day.time || 0;
      total.messagesSent += day.messagesSent || 0;
      total.messagesReceived += day.messagesReceived || 0;
      total.conversationsBlocked += day.conversationsBlocked || 0;
    }

    // Add today's stats
    total.time += this.stats.totalTimeToday;
    total.messagesSent += this.stats.messagesSent;
    total.messagesReceived += this.stats.messagesReceived;
    total.conversationsBlocked += this.stats.conversationsBlocked;

    return total;
  }

  /**
   * Calculate average daily time
   */
  getAverageDailyTime() {
    const days = Object.keys(this.stats.dailyHistory).length;
    if (days === 0) return 0;

    const totalTime = Object.values(this.stats.dailyHistory)
      .reduce((sum, day) => sum + (day.time || 0), 0);

    return Math.round(totalTime / days);
  }

  /**
   * Get productivity score (0-100)
   * Lower time = higher score
   */
  getProductivityScore(dailyGoal = 30) {
    const timeToday = this.stats.totalTimeToday;
    
    if (timeToday === 0) return 100;
    if (timeToday <= dailyGoal) {
      return 100;
    }
    
    // Decrease score based on how much over the goal
    const overTime = timeToday - dailyGoal;
    const score = Math.max(0, 100 - (overTime * 2));
    
    return Math.round(score);
  }
}

// Available globally for background script
