/**
 * Settings Page Script for WhatsApp Focus Extension
 */

let currentSection = 'dashboard';
let config = {};
let statsData = {};
let gamificationData = {};
let contactsData = [];
let currentTab = 'all';
let currentContactTab = 'all';
let timeChart = null;

/**
 * Initialize settings page
 */
async function init() {
  console.log('[Settings] Initializing...');
  
  // Check password protection
  const isProtected = await PasswordManager.isProtected();
  const isUnlocked = await PasswordManager.isUnlocked();
  
  if (isProtected && !isUnlocked) {
    showPasswordLock();
    return;
  }
  
  // Load all data
  await loadAllData();
  
  // Setup navigation
  setupNavigation();
  
  // Setup event listeners
  setupEventListeners();
  
  // Setup storage change listener for real-time sync
  setupStorageListener();
  
  // Render initial section
  renderSection('dashboard');
  
  console.log('[Settings] Initialized successfully');
}

/**
 * Setup storage change listener to sync UI with popup changes
 */
function setupStorageListener() {
  console.log('[Settings] Setting up storage listener for sync...');
  
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace !== 'local') return;
    
    console.log('[Settings] Storage changed:', Object.keys(changes));
    
    // Reload and update UI when storage changes
    (async () => {
      // Update config section toggles
      if (changes.config) {
        const config = changes.config.newValue;
        const vipToggle = document.getElementById('vipModeEnabled');
        if (vipToggle && config.vipMode !== undefined) {
          vipToggle.checked = config.vipMode;
          console.log('[Settings] Synced VIP mode:', config.vipMode);
        }
      }
      
      // Update notifications section
      if (changes.notifications) {
        const notifications = changes.notifications.newValue;
        const visualToggle = document.getElementById('visualNotifications');
        const soundToggle = document.getElementById('soundNotifications');
        
        if (visualToggle && notifications.visual !== undefined) {
          visualToggle.checked = notifications.visual;
          console.log('[Settings] Synced visual notifications:', notifications.visual);
        }
        
        if (soundToggle && notifications.sound !== undefined) {
          soundToggle.checked = notifications.sound;
          console.log('[Settings] Synced sound notifications:', notifications.sound);
        }
      }
      
      // Update status hiding section
      if (changes.statusHiding) {
        const statusHiding = changes.statusHiding.newValue;
        const statusToggle = document.getElementById('statusHidingEnabled');
        
        if (statusToggle && statusHiding.enabled !== undefined) {
          statusToggle.checked = statusHiding.enabled;
          console.log('[Settings] Synced status hiding:', statusHiding.enabled);
        }
      }
      
      // Update gamification display
      if (changes.gamification) {
        if (currentSection === 'gamification') {
          renderGamification();
        }
      }
      
      // Update dashboard if visible
      if (changes.stats && currentSection === 'dashboard') {
        renderDashboard();
      }
    })();
  });
}

/**
 * Show password lock screen
 */
function showPasswordLock() {
  document.getElementById('passwordLock').style.display = 'flex';
  
  document.getElementById('unlockForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('unlockPassword').value;
    
    const valid = await PasswordManager.checkPassword(password);
    if (valid) {
      await PasswordManager.createUnlockSession(30); // 30 minutes
      document.getElementById('passwordLock').style.display = 'none';
      await init();
    } else {
      document.getElementById('unlockError').textContent = 'Mot de passe incorrect';
    }
  });
}

/**
 * Load all data from storage and background
 */
async function loadAllData() {
  // Load config
  config = await StorageManager.getAll();
  
  // Load stats
  const statsResponse = await chrome.runtime.sendMessage({ type: 'GET_STATS' });
  if (statsResponse.stats) {
    statsData = statsResponse.stats;
  }
  
  // Load gamification
  const gamResponse = await chrome.runtime.sendMessage({ type: 'GET_GAMIFICATION' });
  if (gamResponse.stats && gamResponse.achievements) {
    gamificationData = {
      stats: gamResponse.stats,
      achievements: gamResponse.achievements
    };
  }
  
  // Load contacts
  await loadContacts();
}

/**
 * Load contacts from content script
 */
async function loadContacts() {
  const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
  
  if (tabs.length > 0) {
    try {
      const response = await chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_CONTACTS' });
      if (response && response.contacts) {
        contactsData = response.contacts;
        console.log(`[Settings] Loaded ${contactsData.length} contacts`);
      }
    } catch (error) {
      console.log('[Settings] WhatsApp Web not accessible:', error.message);
      contactsData = []; // Reset to empty array
    }
  } else {
    console.log('[Settings] WhatsApp Web is not open');
    contactsData = [];
  }
}

/**
 * Setup navigation
 */
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  
  navItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      
      const section = this.getAttribute('data-section');
      console.log('[Settings] Navigating to section:', section);
      
      // Update active state
      navItems.forEach(nav => nav.classList.remove('active'));
      this.classList.add('active');
      
      // Render section
      renderSection(section);
    });
  });
}

/**
 * Render specific section
 */
async function renderSection(section) {
  console.log('[Settings] Rendering section:', section);
  currentSection = section;
  
  // Hide all sections
  const sections = document.querySelectorAll('.content-section');
  console.log('[Settings] Found sections:', sections.length);
  sections.forEach(sec => {
    sec.classList.remove('active');
    sec.style.display = 'none';
  });
  
  // Show current section
  const targetSection = document.getElementById(section);
  if (targetSection) {
    targetSection.classList.add('active');
    targetSection.style.display = 'block';
    console.log('[Settings] Showing section:', section);
  } else {
    console.error('[Settings] Section not found:', section);
  }
  
  // Render section content
  switch (section) {
    case 'dashboard':
      renderDashboard();
      break;
    case 'contacts':
      renderContacts();
      break;
    case 'vip':
      renderVIP();
      break;
    case 'notifications':
      renderNotifications();
      break;
    case 'status':
      renderStatusSection();
      break;
    case 'gamification':
      renderGamification();
      break;
    case 'security':
      renderSecurity();
      break;
  }
}

/**
 * Render Dashboard section
 */
function renderDashboard() {
  if (!statsData || !gamificationData) return;
  
  // Update stats
  document.getElementById('dashTimeToday').textContent = formatTime(statsData.today?.time || 0);
  document.getElementById('dashProductivityScore').textContent = statsData.productivityScore || 100;
  document.getElementById('dashProductivityBar').style.width = `${statsData.productivityScore || 100}%`;
  document.getElementById('dashStreak').textContent = `${gamificationData.stats?.streak || 0} jours`;
  document.getElementById('dashPoints').textContent = gamificationData.stats?.points || 0;
  document.getElementById('dashLevel').textContent = `Niveau ${gamificationData.stats?.level || 1}`;
  document.getElementById('blockedCount').textContent = statsData.today?.conversationsBlocked || 0;
  
  // Render time chart
  if (statsData.lastWeek && typeof Chart !== 'undefined') {
    renderTimeChart(statsData.lastWeek);
  }
}

/**
 * Render time chart
 */
function renderTimeChart(weekData) {
  const ctx = document.getElementById('timeChart');
  if (!ctx) return;
  
  // Destroy existing chart
  if (window.timeChartInstance) {
    window.timeChartInstance.destroy();
  }
  
  const labels = weekData.map(d => {
    const date = new Date(d.date);
    return date.toLocaleDateString('fr-FR', { weekday: 'short' });
  });
  
  const data = weekData.map(d => d.data.time || 0);
  
  window.timeChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Minutes',
        data: data,
        borderColor: 'hsl(140, 65%, 45%)',
        backgroundColor: 'hsla(140, 65%, 45%, 0.1)',
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            color: 'hsl(220, 15%, 25%)'
          },
          ticks: {
            color: 'hsl(0, 0%, 70%)'
          }
        },
        x: {
          grid: {
            color: 'hsl(220, 15%, 25%)'
          },
          ticks: {
            color: 'hsl(0, 0%, 70%)'
          }
        }
      }
    }
  });
}

/**
 * Render Contacts section
 */
function renderContacts() {
  const contactList = document.getElementById('contactList');
  contactList.innerHTML = '';
  
  // Filter contacts based on current tab
  let filteredContacts = contactsData;
  
  if (currentContactTab === 'whitelist') {
    filteredContacts = contactsData.filter(c => config.contacts.whitelist.includes(c.id));
  } else if (currentContactTab === 'blacklist') {
    filteredContacts = contactsData.filter(c => config.contacts.blacklist.includes(c.id));
  }
  
  // Render contacts
  filteredContacts.forEach(contact => {
    const item = createContactItem(contact);
    contactList.appendChild(item);
  });
  
  if (filteredContacts.length === 0) {
    contactList.innerHTML = '<p class="text-center text-secondary">Aucun contact trouvé</p>';
  }
}

/**
 * Create contact item HTML
 */
function createContactItem(contact) {
  const div = document.createElement('div');
  div.className = 'contact-item';
  
  const isWhitelisted = config.contacts.whitelist.includes(contact.id);
  const isBlacklisted = config.contacts.blacklist.includes(contact.id);
  const isVIP = config.contacts.vip.includes(contact.id);
  
  div.innerHTML = `
    <div class="contact-info">
      <div class="contact-avatar">${contact.isGroup ? '👥' : '👤'}</div>
      <div>
        <div class="contact-name">${contact.name}</div>
        <div class="contact-type">${contact.isGroup ? 'Groupe' : 'Contact'}</div>
      </div>
    </div>
    <div class="contact-actions">
      <button class="icon-btn ${isWhitelisted ? 'active' : ''}" title="Whitelist" data-action="whitelist">✅</button>
      <button class="icon-btn ${isBlacklisted ? 'active' : ''}" title="Blacklist" data-action="blacklist">❌</button>
      <button class="icon-btn ${isVIP ? 'active' : ''}" title="VIP" data-action="vip">💎</button>
    </div>
  `;
  
  // Add event listeners
  div.querySelectorAll('.icon-btn').forEach(btn => {
    btn.addEventListener('click', () => handleContactAction(contact.id, btn.getAttribute('data-action')));
  });
  
  return div;
}

/**
 * Handle contact action (add/remove from lists)
 */
async function handleContactAction(contactId, action) {
  const listTypes = ['whitelist', 'blacklist', 'vip'];
  const currentLists = listTypes.filter(type => config.contacts[type].includes(contactId));
  
  if (currentLists.includes(action)) {
    // Remove from list
    config.contacts[action] = config.contacts[action].filter(id => id !== contactId);
  } else {
    // Add to list
    if (!config.contacts[action].includes(contactId)) {
      config.contacts[action].push(contactId);
    }
  }
  
  // Save and refresh
  await StorageManager.set('contacts', config.contacts);
  renderContacts();
}

/**
 * Render VIP section
 */
function renderVIP() {
  // Update toggle
  document.getElementById('vipModeEnabled').checked = config.config.vipMode;
  
  // Render VIP list
  const vipList = document.getElementById('vipList');
  vipList.innerHTML = '';
  
  const vipContacts = contactsData.filter(c => config.contacts.vip.includes(c.id));
  
  vipContacts.forEach(contact => {
    const card = document.createElement('div');
    card.className = 'vip-card';
    card.innerHTML = `
      <button class="remove-btn" data-id="${contact.id}">×</button>
      <div style="font-size: 32px; margin-bottom: 8px;">${contact.isGroup ? '👥' : '💎'}</div>
      <div style="font-weight: 600;">${contact.name}</div>
    `;
    
    card.querySelector('.remove-btn').addEventListener('click', async () => {
      config.contacts.vip = config.contacts.vip.filter(id => id !== contact.id);
      await StorageManager.set('contacts', config.contacts);
      renderVIP();
    });
    
    vipList.appendChild(card);
  });
  
  if (vipContacts.length === 0) {
    vipList.innerHTML = '<p class="text-center text-secondary">Aucun contact VIP. Ajoutez des contacts depuis la section Contacts.</p>';
  }
}

/**
 * Render Notifications section
 */
function renderNotifications() {
  document.getElementById('visualNotifications').checked = config.notifications.visual;
  document.getElementById('soundNotifications').checked = config.notifications.sound;
  
  renderSchedules('notification', config.notifications.customSchedule);
}

/**
 * Render Status section
 */
function renderStatusSection() {
  document.getElementById('statusHidingEnabled').checked = config.statusHiding.enabled;
  document.getElementById('statusDuration').value = config.statusHiding.duration || '';
  
  renderSchedules('status', config.statusHiding.schedule);
}

/**
 * Render schedules (generic for both notifications and status)
 */
function renderSchedules(type, schedules) {
  const containerId = type === 'notification' ? 'notificationSchedules' : 'statusSchedules';
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  
  schedules.forEach((schedule, index) => {
    const item = createScheduleItem(schedule, index, type);
    container.appendChild(item);
  });
}

/**
 * Create schedule item HTML
 */
function createScheduleItem(schedule, index, type) {
  const div = document.createElement('div');
  div.className = 'schedule-item';
  
  const days = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  const daysHTML = days.map((day, i) => {
    const active = schedule.days && schedule.days.includes(i) ? 'active' : '';
    return `<button class="day-btn ${active}" data-day="${i}">${day}</button>`;
  }).join('');
  
  div.innerHTML = `
    <input type="time" value="${schedule.start}" data-field="start">
    <span>à</span>
    <input type="time" value="${schedule.end}" data-field="end">
    <div class="schedule-days">${daysHTML}</div>
    <button class="icon-btn" data-action="delete">🗑️</button>
  `;
  
  // Handle time changes
  div.querySelectorAll('input[type="time"]').forEach(input => {
    input.addEventListener('change', async () => {
      schedule[input.getAttribute('data-field')] = input.value;
      await saveSchedule(type);
    });
  });
  
  // Handle day toggles
  div.querySelectorAll('.day-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const day = parseInt(btn.getAttribute('data-day'));
      if (!schedule.days) schedule.days = [];
      
      if (schedule.days.includes(day)) {
        schedule.days = schedule.days.filter(d => d !== day);
      } else {
        schedule.days.push(day);
      }
      
      btn.classList.toggle('active');
      await saveSchedule(type);
    });
  });
  
  // Handle delete
  div.querySelector('[data-action="delete"]').addEventListener('click', async () => {
    const schedules = type === 'notification' ? config.notifications.customSchedule : config.statusHiding.schedule;
    schedules.splice(index, 1);
    await saveSchedule(type);
    renderSchedules(type, schedules);
  });
  
  return div;
}

/**
 * Save schedule
 */
async function saveSchedule(type) {
  if (type === 'notification') {
    await StorageManager.set('notifications', config.notifications);
  } else {
    await StorageManager.set('statusHiding', config.statusHiding);
  }
}

/**
 * Render Gamification section
 */
function renderGamification() {
  if (!gamificationData.stats) return;
  
  const { level, levelProgress, points } = gamificationData.stats;
  
  document.getElementById('currentLevel').textContent = `Niveau ${level}`;
  document.getElementById('pointsBadge').textContent = `${points} points`;
  document.getElementById('levelProgress').style.width = `${levelProgress.percentage}%`;
  document.getElementById('progressText').textContent = `${levelProgress.current} / ${levelProgress.total} points`;
  document.getElementById('dailyGoalInput').value = config.gamification.dailyGoal;
  
  // Render achievements
  renderAchievements();
}

/**
 * Render achievements
 */
function renderAchievements() {
  const grid = document.getElementById('achievementsGrid');
  grid.innerHTML = '';
  
  gamificationData.achievements.forEach(achievement => {
    const card = document.createElement('div');
    card.className = `achievement-card ${achievement.unlocked ? 'unlocked' : ''}`;
    card.innerHTML = `
      <div class="achievement-icon">${achievement.icon}</div>
      <div class="achievement-name">${achievement.name}</div>
      <div class="achievement-description">${achievement.description}</div>
      ${achievement.points > 0 ? `<div class="achievement-points">+${achievement.points} points</div>` : ''}
    `;
    grid.appendChild(card);
  });
}

/**
 * Render Security section
 */
function renderSecurity() {
  const isProtected = config.config.passwordProtected;
  
  document.getElementById('passwordProtection').checked = isProtected;
  document.getElementById('protectionStatus').textContent = isProtected ? 'Protégé par mot de passe' : 'Aucune protection';
  document.getElementById('passwordSetup').style.display = 'none';
  document.getElementById('passwordRemove').style.display = 'none';
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Contact tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentContactTab = btn.getAttribute('data-tab');
      renderContacts();
    });
  });
  
  // Refresh contacts
  document.getElementById('refreshContactsBtn').addEventListener('click', async () => {
    console.log('[Settings] === Starting contact refresh ===');
    
    const tabs = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
    console.log('[Settings] Found WhatsApp tabs:', tabs.length);
    
    if (tabs.length === 0) {
      console.warn('[Settings] No WhatsApp Web tabs found');
      return;
    }
    
    const tab = tabs[0];
    console.log('[Settings] Using tab ID:', tab.id, 'URL:', tab.url);
    
    try {
      console.log('[Settings] Sending REFRESH_CONTACTS message...');
      
      const response = await chrome.tabs.sendMessage(tab.id, { 
        type: 'REFRESH_CONTACTS' 
      });
      
      console.log('[Settings] Response received:', response);
      
      if (response && response.success) {
        await loadContacts();
        renderContacts();
        console.log(`[Settings] ✅ Scan complete! ${response.count} contacts found`);
      } else {
        console.warn('[Settings] ⚠️ Scan failed, check console for details');
      }
    } catch (error) {
      console.error('[Settings] ❌ Error:', error.message);
      console.error('[Settings] Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
    }
  });
  
  // Contact search
  document.getElementById('contactSearchInput').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    document.querySelectorAll('.contact-item').forEach(item => {
      const name = item.querySelector('.contact-name').textContent.toLowerCase();
      item.style.display = name.includes(query) ? '' : 'none';
    });
  });
  
  // VIP mode toggle
  document.getElementById('vipModeEnabled').addEventListener('change', async (e) => {
    await StorageManager.update('config', { vipMode: e.target.checked });
  });
  
  // Notifications toggles
  document.getElementById('visualNotifications').addEventListener('change', async (e) => {
    await StorageManager.update('notifications', { visual: e.target.checked });
  });
  
  document.getElementById('soundNotifications').addEventListener('change', async (e) => {
    await StorageManager.update('notifications', { sound: e.target.checked });
  });
  
  // Add notification schedule
  document.getElementById('addNotificationSchedule').addEventListener('click', async () => {
    config.notifications.customSchedule.push({ start: '09:00', end: '17:00', days: [] });
    await StorageManager.set('notifications', config.notifications);
    renderNotifications();
  });
  
  // Status hiding toggle
  document.getElementById('statusHidingEnabled').addEventListener('change', async (e) => {
    await StorageManager.update('statusHiding', { enabled: e.target.checked });
  });
  
  // Add status schedule
  document.getElementById('addStatusSchedule').addEventListener('click', async () => {
    config.statusHiding.schedule.push({ start: '09:00', end: '17:00', days: [] });
    await StorageManager.set('statusHiding', config.statusHiding);
    renderStatusSection();
  });
  
  // Status timer
  document.getElementById('startStatusTimer').addEventListener('click', async () => {
    const duration = parseInt(document.getElementById('statusDuration').value);
    if (duration > 0) {
      await StorageManager.update('statusHiding', { 
        enabled: true,
        duration: duration,
        startTime: new Date().toISOString()
      });
      alert(`Statuts masqués pour ${duration} minutes`);
    }
  });
  
  // Daily goal
  document.getElementById('saveDailyGoal').addEventListener('click', async () => {
    const goal = parseInt(document.getElementById('dailyGoalInput').value);
    await StorageManager.update('gamification', { dailyGoal: goal });
    await chrome.runtime.sendMessage({ type: 'SET_DAILY_GOAL', goal });
    alert('Objectif quotidien mis à jour!');
  });
  
  // Password protection
  document.getElementById('passwordProtection').addEventListener('change', async (e) => {
    if (e.target.checked) {
      document.getElementById('passwordSetup').style.display = 'block';
    } else {
      document.getElementById('passwordRemove').style.display = 'block';
    }
  });
  
  // Password form
  document.getElementById('passwordForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
      document.getElementById('passwordError').textContent = 'Les mots de passe ne correspondent pas';
      return;
    }
    
    await PasswordManager.setPassword(newPassword);
    alert('Mot de passe configuré avec succès!');
    renderSecurity();
  });
  
  // Remove password
  document.getElementById('removePasswordBtn')?.addEventListener('click', async () => {
    if (confirm('Êtes-vous sûr de vouloir retirer la protection par mot de passe?')) {
      await PasswordManager.removePassword();
      renderSecurity();
    }
  });
  
  // Reset all
  document.getElementById('resetAllBtn').addEventListener('click', () => {
    showConfirmModal(
      'Réinitialiser Tout',
      'Êtes-vous sûr de vouloir réinitialiser toutes les données? Cette action est irréversible.',
      async () => {
        await StorageManager.clear();
        await StorageManager.initialize();
        alert('Extension réinitialisée avec succès!');
        location.reload();
      }
    );
  });
}

/**
 * Show confirmation modal
 */
function showConfirmModal(title, message, onConfirm) {
  const modal = document.getElementById('confirmModal');
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalMessage').textContent = message;
  
  modal.classList.add('active');
  
  document.getElementById('modalConfirm').onclick = () => {
    modal.classList.remove('active');
    onConfirm();
  };
  
  document.getElementById('modalCancel').onclick = () => {
    modal.classList.remove('active');
  };
}

/**
 * Format time helper
 */
function formatTime(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}min`;
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);
