/**
 * Scheduler utility for WhatsApp Focus Extension
 * Handles time-based scheduling for features like status hiding and notification control
 */

class Scheduler {
  /**
   * Check if current time falls within any of the scheduled periods
   * @param {Array} schedule - Array of schedule objects with start, end, and optional days
   * @returns {boolean}
   */
  static isActiveNow(schedule) {
    if (!schedule || schedule.length === 0) return false;

    const now = new Date();
    const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const currentTime = this.getTimeInMinutes(now);

    return schedule.some(period => {
      // Check if today is included (if days are specified)
      if (period.days && period.days.length > 0) {
        if (!period.days.includes(currentDay)) {
          return false;
        }
      }

      // Parse start and end times
      const startMinutes = this.parseTime(period.start);
      const endMinutes = this.parseTime(period.end);

      // Check if current time is within the period
      return currentTime >= startMinutes && currentTime <= endMinutes;
    });
  }

  /**
   * Parse time string (HH:MM) into minutes since midnight
   * @param {string} timeStr - Time in format "HH:MM"
   * @returns {number}
   */
  static parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Get current time in minutes since midnight
   * @param {Date} date - Date object
   * @returns {number}
   */
  static getTimeInMinutes(date) {
    return date.getHours() * 60 + date.getMinutes();
  }

  /**
   * Format minutes since midnight to HH:MM string
   * @param {number} minutes
   * @returns {string}
   */
  static formatTime(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  /**
   * Get day name from day number
   * @param {number} dayNum - 0-6 (Sunday-Saturday)
   * @returns {string}
   */
  static getDayName(dayNum) {
    const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    return days[dayNum];
  }

  /**
   * Check if a duration-based restriction is active
   * @param {number} durationMinutes - Duration in minutes
   * @param {Date} startTime - When the restriction started
   * @returns {boolean}
   */
  static isDurationActive(durationMinutes, startTime) {
    if (!durationMinutes || !startTime) return false;

    const now = new Date();
    const elapsed = (now - new Date(startTime)) / 60000; // Convert to minutes
    
    return elapsed < durationMinutes;
  }

  /**
   * Get remaining time for a duration-based restriction
   * @param {number} durationMinutes
   * @param {Date} startTime
   * @returns {number} - Remaining minutes
   */
  static getRemainingTime(durationMinutes, startTime) {
    const now = new Date();
    const elapsed = (now - new Date(startTime)) / 60000;
    const remaining = durationMinutes - elapsed;
    
    return Math.max(0, remaining);
  }

  /**
   * Format duration in human-readable format
   * @param {number} minutes
   * @returns {string}
   */
  static formatDuration(minutes) {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    
    if (mins === 0) {
      return `${hours}h`;
    }
    
    return `${hours}h ${mins}min`;
  }

  /**
   * Check if feature should be enabled based on schedule and duration
   * @param {Object} config - Configuration object with schedule and duration
   * @returns {boolean}
   */
  static shouldBeActive(config) {
    if (!config.enabled) return false;

    // Check schedule-based activation
    if (config.schedule && config.schedule.length > 0) {
      return this.isActiveNow(config.schedule);
    }

    // Check duration-based activation
    if (config.duration && config.startTime) {
      return this.isDurationActive(config.duration, config.startTime);
    }

    // If enabled but no schedule/duration, always active
    return true;
  }

  /**
   * Get next activation time from schedule
   * @param {Array} schedule
   * @returns {Date|null}
   */
  static getNextActivation(schedule) {
    if (!schedule || schedule.length === 0) return null;

    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = this.getTimeInMinutes(now);

    // Check today's schedule first
    const todaySchedules = schedule.filter(s => 
      !s.days || s.days.length === 0 || s.days.includes(currentDay)
    );

    for (const period of todaySchedules) {
      const startMinutes = this.parseTime(period.start);
      if (startMinutes > currentTime) {
        const next = new Date(now);
        next.setHours(Math.floor(startMinutes / 60));
        next.setMinutes(startMinutes % 60);
        next.setSeconds(0);
        return next;
      }
    }

    // If no activation today, find next day with schedule
    for (let i = 1; i <= 7; i++) {
      const nextDay = (currentDay + i) % 7;
      const nextDaySchedules = schedule.filter(s => 
        !s.days || s.days.length === 0 || s.days.includes(nextDay)
      );

      if (nextDaySchedules.length > 0) {
        const period = nextDaySchedules[0];
        const startMinutes = this.parseTime(period.start);
        const next = new Date(now);
        next.setDate(next.getDate() + i);
        next.setHours(Math.floor(startMinutes / 60));
        next.setMinutes(startMinutes % 60);
        next.setSeconds(0);
        return next;
      }
    }

    return null;
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Scheduler;
}
