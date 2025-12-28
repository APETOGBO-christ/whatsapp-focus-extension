/**
 * Gamification System for WhatsApp Focus Extension
 * Handles points, achievements, levels, and challenges
 */

const ACHIEVEMENTS = {
  FIRST_STEPS: {
    id: 'first_steps',
    name: 'Premiers Pas',
    description: 'Activer le mode focus pour la première fois',
    icon: '🎯',
    points: 10
  },
  FOCUS_MASTER: {
    id: 'focus_master',
    name: 'Maître du Focus',
    description: 'Rester en mode focus pendant 7 jours consécutifs',
    icon: '🏆',
    points: 100
  },
  VIP_GURU: {
    id: 'vip_guru',
    name: 'Gourou VIP',
    description: 'Utiliser le mode VIP pendant 24 heures',
    icon: '💎',
    points: 50
  },
  PRODUCTIVITY_KING: {
    id: 'productivity_king',
    name: 'Roi de la Productivité',
    description: 'Atteindre l\'objectif quotidien 30 fois',
    icon: '👑',
    points: 200
  },
  STREAK_WARRIOR: {
    id: 'streak_warrior',
    name: 'Guerrier des Séries',
    description: 'Maintenir une série de 14 jours',
    icon: '🔥',
    points: 150
  },
  NOTIFICATION_NINJA: {
    id: 'notification_ninja',
    name: 'Ninja des Notifications',
    description: 'Bloquer 1000 conversations',
    icon: '🥷',
    points: 75
  },
  STATUS_SLAYER: {
    id: 'status_slayer',
    name: 'Tueur de Statuts',
    description: 'Masquer les statuts pendant 30 jours cumulés',
    icon: '👁️',
    points: 120
  },
  CENTURION: {
    id: 'centurion',
    name: 'Centurion',
    description: 'Atteindre 100 points',
    icon: '💯',
    points: 0
  },
  LEGEND: {
    id: 'legend',
    name: 'Légende',
    description: 'Atteindre le niveau 10',
    icon: '⭐',
    points: 0
  }
};

class GamificationSystem {
  constructor() {
    this.data = null;
  }

  /**
   * Initialize gamification system
   */
  async init() {
    this.data = await this.loadData();
  }

  /**
   * Load gamification data from storage
   */
  async loadData() {
    return await chrome.storage.local.get(['gamification']).then(result => {
      return result.gamification || {
        points: 0,
        level: 1,
        achievements: [],
        dailyGoal: 30,
        currentStreak: 0,
        lastActiveDate: null
      };
    });
  }

  /**
   * Save gamification data
   */
  async saveData() {
    await chrome.storage.local.set({ gamification: this.data });
  }

  /**
   * Add points
   */
  async addPoints(amount, reason = '') {
    this.data.points += amount;
    
    // Check for level up
    const newLevel = this.calculateLevel(this.data.points);
    if (newLevel > this.data.level) {
      this.data.level = newLevel;
      await this.checkLevelAchievements(newLevel);
    }

    // Check for point-based achievements
    await this.checkPointAchievements();

    await this.saveData();

    console.log(`[Gamification] +${amount} points (${reason}). Total: ${this.data.points}`);

    return {
      points: this.data.points,
      level: this.data.level,
      leveledUp: newLevel > this.data.level
    };
  }

  /**
   * Calculate level based on points
   */
  calculateLevel(points) {
    // Level formula: level = floor(sqrt(points / 10)) + 1
    return Math.floor(Math.sqrt(points / 10)) + 1;
  }

  /**
   * Get points needed for next level
   */
  getPointsForNextLevel(currentLevel) {
    return Math.pow(currentLevel, 2) * 10;
  }

  /**
   * Get progress to next level
   */
  getLevelProgress() {
    const currentLevelPoints = this.getPointsForNextLevel(this.data.level - 1);
    const nextLevelPoints = this.getPointsForNextLevel(this.data.level);
    const progress = this.data.points - currentLevelPoints;
    const total = nextLevelPoints - currentLevelPoints;
    
    return {
      current: progress,
      total: total,
      percentage: Math.min(100, (progress / total) * 100)
    };
  }

  /**
   * Unlock achievement
   */
  async unlockAchievement(achievementId) {
    // Check if already unlocked
    if (this.data.achievements.includes(achievementId)) {
      return false;
    }

    const achievement = Object.values(ACHIEVEMENTS).find(a => a.id === achievementId);
    if (!achievement) {
      return false;
    }

    // Add achievement
    this.data.achievements.push(achievementId);

    // Add points if applicable
    if (achievement.points > 0) {
      await this.addPoints(achievement.points, `Achievement: ${achievement.name}`);
    }

    await this.saveData();

    // Show notification
    await this.showAchievementNotification(achievement);

    console.log(`[Gamification] Achievement unlocked: ${achievement.name}`);

    return true;
  }

  /**
   * Check for point-based achievements
   */
  async checkPointAchievements() {
    if (this.data.points >= 100 && !this.data.achievements.includes('centurion')) {
      await this.unlockAchievement('centurion');
    }
  }

  /**
   * Check for level-based achievements
   */
  async checkLevelAchievements(level) {
    if (level >= 10 && !this.data.achievements.includes('legend')) {
      await this.unlockAchievement('legend');
    }
  }

  /**
   * Update daily streak
   */
  async updateStreak() {
    const today = new Date().toISOString().split('T')[0];
    const lastDate = this.data.lastActiveDate;

    if (lastDate === today) {
      // Already updated today
      return;
    }

    if (lastDate) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastDate === yesterdayStr) {
        // Continue streak
        this.data.currentStreak++;
      } else {
        // Streak broken
        this.data.currentStreak = 1;
      }
    } else {
      // First day
      this.data.currentStreak = 1;
    }

    this.data.lastActiveDate = today;

    // Check streak achievements
    if (this.data.currentStreak >= 7 && !this.data.achievements.includes('focus_master')) {
      await this.unlockAchievement('focus_master');
    }

    if (this.data.currentStreak >= 14 && !this.data.achievements.includes('streak_warrior')) {
      await this.unlockAchievement('streak_warrior');
    }

    await this.saveData();
  }

  /**
   * Check daily goal completion
   */
  async checkDailyGoal(timeSpent) {
    // Award points if spent less than daily goal
    if (timeSpent <= this.data.dailyGoal) {
      await this.addPoints(10, 'Daily goal achieved');
      
      // Track goal completions for achievement
      const goalCompletions = (await this.getGoalCompletions()) + 1;
      await chrome.storage.local.set({ goalCompletions });

      if (goalCompletions >= 30) {
        await this.unlockAchievement('productivity_king');
      }
    }
  }

  /**
   * Get goal completions count
   */
  async getGoalCompletions() {
    const result = await chrome.storage.local.get(['goalCompletions']);
    return result.goalCompletions || 0;
  }

  /**
   * Show achievement notification
   */
  async showAchievementNotification(achievement) {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'assets/icons/icon-128.png',
      title: `🎉 Achievement Unlocked!`,
      message: `${achievement.icon} ${achievement.name}\n${achievement.description}`,
      priority: 2
    });
  }

  /**
   * Get all achievements with unlock status
   */
  getAllAchievements() {
    return Object.values(ACHIEVEMENTS).map(achievement => ({
      ...achievement,
      unlocked: this.data.achievements.includes(achievement.id)
    }));
  }

  /**
   * Get statistics
   */
  getStats() {
    return {
      points: this.data.points,
      level: this.data.level,
      levelProgress: this.getLevelProgress(),
      streak: this.data.currentStreak,
      achievementsUnlocked: this.data.achievements.length,
      totalAchievements: Object.keys(ACHIEVEMENTS).length
    };
  }
}

// Available globally for background script
