// --- App State Configuration & Storage ---
let state = {
  tasks: [],
  events: [],
  theme: 'dark',
  currentView: 'study',
  activeFilter: 'all',
  pomodoro: {
    mode: 'work', // 'work', 'short', 'long'
    timeRemaining: 1500,
    isRunning: false,
    completedCount: 0
  },
  calendar: {
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth()
  },
  chatHistory: []
};

// Mode timers mapping (seconds)
const TIMER_MODES = {
  work: 25 * 60,
  short: 5 * 60,
  long: 15 * 60
};

let pomodoroInterval = null;

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage();
  initTheme();
  initDateGreeting();
  initPomodoro();
  renderTasks();
  renderCalendar();
  initChatbot();
});

// Save state to LocalStorage
function saveToLocalStorage() {
  localStorage.setItem('aetherplan_state', JSON.stringify({
    tasks: state.tasks,
    events: state.events,
    theme: state.theme,
    pomodoroSessions: state.pomodoro.completedCount,
    chatHistory: state.chatHistory
  }));
}

// Load state from LocalStorage
function loadFromLocalStorage() {
  const stored = localStorage.getItem('aetherplan_state');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      state.tasks = parsed.tasks || [];
      state.events = parsed.events || [];
      state.theme = parsed.theme || 'dark';
      state.pomodoro.completedCount = parsed.pomodoroSessions || 0;
      state.chatHistory = parsed.chatHistory || [];
    } catch (e) {
      console.error("Failed to parse local storage state, using defaults.", e);
    }
  }
}

// --- Theme Management ---
function initTheme() {
  const savedTheme = state.theme;
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  const label = document.querySelector('.theme-toggle-label');
  if (label) {
    label.textContent = savedTheme === 'dark' ? 'Dark Theme' : 'Light Theme';
  }
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  
  const label = document.querySelector('.theme-toggle-label');
  if (label) {
    label.textContent = state.theme === 'dark' ? 'Dark Theme' : 'Light Theme';
  }
  
  saveToLocalStorage();
  
  // Add a nice ripple or transition glow effect
  document.body.style.transition = 'background 0.5s ease, color 0.5s ease';
}

// --- SPA Tab Switcher ---
function switchView(viewName) {
  state.currentView = viewName;
  
  // Update nav item active classes
  document.querySelectorAll('.nav-links .nav-item').forEach(item => {
    item.classList.remove('active');
  });
  
  const activeNavItem = document.getElementById(`nav-${viewName}`);
  if (activeNavItem) {
    activeNavItem.classList.add('active');
  }
  
  // Switch visible panels
  document.querySelectorAll('.view-panel').forEach(panel => {
    panel.classList.remove('active-view');
  });
  
  const targetPanel = document.getElementById(`view-${viewName}`);
  if (targetPanel) {
    targetPanel.classList.add('active-view');
  }
  
  // Update header text subtitle depending on view
  const greeting = document.getElementById('greeting-text');
  if (viewName === 'study') {
    greeting.textContent = "Welcome Back, Scholar";
  } else if (viewName === 'calendar') {
    greeting.textContent = "Your Schedule Planner";
    renderCalendar(); // Rerender to ensure grid widths calculations are correct
  }
}

// Set up top bar calendar greeting date
function initDateGreeting() {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  
  const now = new Date();
  const dateStr = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  document.getElementById('current-date-str').textContent = dateStr;
}

// --- STUDY PLANNER CHECKLIST ---
function renderTasks() {
  const wrapper = document.getElementById('task-list-wrapper');
  if (!wrapper) return;
  
  const filtered = state.tasks.filter(task => {
    if (state.activeFilter === 'all') return true;
    return task.category === state.activeFilter;
  });
  
  // Update completion statistics
  const total = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  document.getElementById('task-completion-stats').textContent = `${completed} of ${total} objectives completed`;
  
  if (filtered.length === 0) {
    wrapper.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
        <p>No objectives found. Create one above to structure your session!</p>
      </div>
    `;
    return;
  }
  
  // Sort: uncompleted first, then completed
  filtered.sort((a, b) => a.completed - b.completed);
  
  wrapper.innerHTML = filtered.map(task => `
    <div class="task-item" id="task-item-${task.id}">
      <label class="task-checkbox-label">
        <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleTaskComplete('${task.id}')">
        <div class="task-item-content">
          <span class="task-title">${escapeHTML(task.title)}</span>
          <span class="task-badge badge-${task.category}">${task.category}</span>
        </div>
      </label>
      <div class="task-actions">
        <button class="task-delete-btn" onclick="deleteTask('${task.id}')" title="Delete Objective">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
        </button>
      </div>
    </div>
  `).join('');
}

function addTask(e) {
  if (e) e.preventDefault();
  
  const titleInput = document.getElementById('task-title-input');
  const catSelect = document.getElementById('task-category-select');
  
  if (!titleInput.value.trim()) return;
  
  const newTask = {
    id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
    title: titleInput.value.trim(),
    category: catSelect.value,
    completed: false
  };
  
  state.tasks.push(newTask);
  saveToLocalStorage();
  renderTasks();
  
  // Clear input
  titleInput.value = '';
}

function toggleTaskComplete(id) {
  const index = state.tasks.findIndex(t => t.id === id);
  if (index !== -1) {
    state.tasks[index].completed = !state.tasks[index].completed;
    saveToLocalStorage();
    
    // Animate item checking out
    const el = document.getElementById(`task-item-${id}`);
    if (el) {
      el.style.transform = "scale(0.98)";
      setTimeout(() => {
        renderTasks();
      }, 150);
    } else {
      renderTasks();
    }
  }
}

function deleteTask(id) {
  const el = document.getElementById(`task-item-${id}`);
  if (el) {
    el.style.opacity = "0";
    el.style.transform = "translateX(30px)";
  }
  
  setTimeout(() => {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveToLocalStorage();
    renderTasks();
  }, 200);
}

function filterTasks(category) {
  state.activeFilter = category;
  
  document.querySelectorAll('.task-filters .filter-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  // Find matching filter button
  const targetBtn = Array.from(document.querySelectorAll('.task-filters .filter-btn'))
    .find(b => b.textContent.toLowerCase() === category || (category === 'all' && b.textContent === 'All'));
    
  if (targetBtn) {
    targetBtn.classList.add('active');
  }
  
  renderTasks();
}

// --- POMODORO FOCUS TIMER ---
function initPomodoro() {
  setTimerMode('work', false);
  updateSessionsUI();
}

function setTimerMode(mode, stopCurrent = true) {
  state.pomodoro.mode = mode;
  state.pomodoro.timeRemaining = TIMER_MODES[mode];
  
  if (stopCurrent && state.pomodoro.isRunning) {
    pauseTimer();
  }
  
  // Update visual tabs
  document.querySelectorAll('.timer-modes .timer-mode-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  const buttons = document.querySelectorAll('.timer-modes .timer-mode-btn');
  if (mode === 'work') buttons[0].classList.add('active');
  else if (mode === 'short') buttons[1].classList.add('active');
  else if (mode === 'long') buttons[2].classList.add('active');
  
  // Label overlays
  const label = document.getElementById('timer-display-label');
  if (label) {
    if (mode === 'work') label.textContent = "FOCUS";
    else if (mode === 'short') label.textContent = "SHORT BREAK";
    else if (mode === 'long') label.textContent = "LONG BREAK";
  }
  
  updateTimerUI();
}

function updateTimerUI() {
  const display = document.getElementById('timer-display-time');
  const minutes = Math.floor(state.pomodoro.timeRemaining / 60);
  const seconds = state.pomodoro.timeRemaining % 60;
  display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  
  // Update radial SVG progress
  const progressBar = document.getElementById('timer-progress-bar');
  if (progressBar) {
    const totalDuration = TIMER_MODES[state.pomodoro.mode];
    const percentRemaining = state.pomodoro.timeRemaining / totalDuration;
    const perimeter = 2 * Math.PI * 90; // r=90
    progressBar.style.strokeDashoffset = perimeter * (1 - percentRemaining);
  }
}

function updateSessionsUI() {
  const counter = document.getElementById('pomodoro-sessions-counter');
  if (counter) {
    counter.textContent = `Sessions Completed Today: ${state.pomodoro.completedCount}`;
  }
}

function toggleTimer() {
  if (state.pomodoro.isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  state.pomodoro.isRunning = true;
  
  // Icon to Pause SVG
  const icon = document.getElementById('timer-play-icon');
  icon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
  
  pomodoroInterval = setInterval(() => {
    state.pomodoro.timeRemaining--;
    if (state.pomodoro.timeRemaining <= 0) {
      handleTimerCompletion();
    } else {
      updateTimerUI();
    }
  }, 1000);
}

function pauseTimer() {
  state.pomodoro.isRunning = false;
  clearInterval(pomodoroInterval);
  
  // Icon to Play SVG
  const icon = document.getElementById('timer-play-icon');
  icon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
}

function resetTimer() {
  pauseTimer();
  state.pomodoro.timeRemaining = TIMER_MODES[state.pomodoro.mode];
  updateTimerUI();
}

function handleTimerCompletion() {
  pauseTimer();
  playChime();
  
  if (state.pomodoro.mode === 'work') {
    state.pomodoro.completedCount++;
    saveToLocalStorage();
    updateSessionsUI();
    
    // Smart Chatbot intervention to congratulate user
    simulateBotIntervention("Amazing job finishing that study sprint! You've completed a focus block. Take a 5-minute break now.");
    
    // Auto shift to short break
    setTimerMode('short', false);
  } else {
    simulateBotIntervention("Break's over! Ready to dive back into learning? Let's start the Pomodoro timer again.");
    setTimerMode('work', false);
  }
  
  updateTimerUI();
}

// Chime chime sound alert using Web Audio API
function playChime() {
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    
    // Create oscillator nodes for a friendly bell chime chord
    const playTone = (freq, start, duration) => {
      const osc = context.createOscillator();
      const gain = context.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.2, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      
      osc.connect(gain);
      gain.connect(context.destination);
      
      osc.start(start);
      osc.stop(start + duration);
    };
    
    const now = context.currentTime;
    playTone(523.25, now, 0.4); // C5
    playTone(659.25, now + 0.1, 0.4); // E5
    playTone(783.99, now + 0.2, 0.6); // G5
  } catch (e) {
    console.warn("Audio Context alert not supported in browser configuration.", e);
  }
}

// --- CALENDAR PLANNER MODULE ---
function renderCalendar() {
  const container = document.getElementById('calendar-days-container');
  const monthYearLabel = document.getElementById('calendar-month-year');
  if (!container || !monthYearLabel) return;
  
  const year = state.calendar.currentYear;
  const month = state.calendar.currentMonth;
  
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  monthYearLabel.textContent = `${months[month]} ${year}`;
  
  // Clear layout
  container.innerHTML = '';
  
  // Calendar bounds dates calculation
  const firstDayIndex = new Date(year, month, 1).getDay(); // weekday start
  const lastDayDate = new Date(year, month + 1, 0).getDate(); // days in current month
  const prevLastDayDate = new Date(year, month, 0).getDate(); // days in previous month
  const totalCells = 42; // standard 6-row calendar
  
  // Render padded previous month dates
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const day = prevLastDayDate - i;
    const prevMonthIdx = month === 0 ? 11 : month - 1;
    const prevYearVal = month === 0 ? year - 1 : year;
    container.appendChild(createCalendarDayCell(day, prevMonthIdx, prevYearVal, true));
  }
  
  // Render current month dates
  const today = new Date();
  for (let i = 1; i <= lastDayDate; i++) {
    const isToday = today.getDate() === i && today.getMonth() === month && today.getFullYear() === year;
    container.appendChild(createCalendarDayCell(i, month, year, false, isToday));
  }
  
  // Render padded next month dates
  const currentPrintedCells = firstDayIndex + lastDayDate;
  const nextMonthCells = totalCells - currentPrintedCells;
  for (let i = 1; i <= nextMonthCells; i++) {
    const nextMonthIdx = month === 11 ? 0 : month + 1;
    const nextYearVal = month === 11 ? year + 1 : year;
    container.appendChild(createCalendarDayCell(i, nextMonthIdx, nextYearVal, true));
  }
  
  renderUpcomingEvents();
}

function createCalendarDayCell(day, month, year, isOtherMonth, isToday = false) {
  const cell = document.createElement('div');
  cell.className = 'calendar-day-cell';
  if (isOtherMonth) cell.classList.add('other-month');
  if (isToday) cell.classList.add('today');
  
  // Date values as strings
  const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  cell.dataset.date = dateStr;
  
  // Day numbering label
  const numSpan = document.createElement('span');
  numSpan.className = 'day-number';
  numSpan.textContent = day;
  cell.appendChild(numSpan);
  
  // Filter events matching this cell date
  const dayEvents = state.events.filter(e => e.date === dateStr);
  if (dayEvents.length > 0) {
    cell.classList.add('has-events');
    
    // Add dots or accents representing scheduled items
    const dotsContainer = document.createElement('div');
    dotsContainer.className = 'day-event-dots';
    
    dayEvents.forEach(evt => {
      const dot = document.createElement('div');
      dot.className = 'event-dot';
      
      // Customize dot color based on category
      if (evt.category === 'exam') dot.style.background = '#ef4444';
      else if (evt.category === 'homework') dot.style.background = '#3b82f6';
      else if (evt.category === 'project') dot.style.background = '#a855f7';
      else dot.style.background = '#10b981';
      
      dot.title = evt.title;
      dotsContainer.appendChild(dot);
    });
    
    cell.appendChild(dotsContainer);
  }
  
  // Modal open trigger on click
  cell.addEventListener('click', () => {
    openAddEventModal(dateStr);
  });
  
  return cell;
}

function changeMonth(direction) {
  state.calendar.currentMonth += direction;
  if (state.calendar.currentMonth < 0) {
    state.calendar.currentMonth = 11;
    state.calendar.currentYear--;
  } else if (state.calendar.currentMonth > 11) {
    state.calendar.currentMonth = 0;
    state.calendar.currentYear++;
  }
  renderCalendar();
}

function setCalendarToday() {
  state.calendar.currentYear = new Date().getFullYear();
  state.calendar.currentMonth = new Date().getMonth();
  renderCalendar();
}

// Calendar Events List panel in right column
function renderUpcomingEvents() {
  const list = document.getElementById('calendar-events-list');
  const counter = document.getElementById('events-count-stats');
  if (!list || !counter) return;
  
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Sort events chronologically (date, then start time)
  const sorted = [...state.events].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.startTime.localeCompare(b.startTime);
  });
  
  // Filter for future / upcoming events (including today)
  const upcoming = sorted.filter(e => e.date >= todayStr);
  
  counter.textContent = `${upcoming.length} upcoming schedules`;
  
  if (upcoming.length === 0) {
    list.innerHTML = `
      <div class="empty-state" style="padding: 24px 12px;">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p>No upcoming scheduled tasks. Tap a calendar date cell to schedule one!</p>
      </div>
    `;
    return;
  }
  
  list.innerHTML = upcoming.map(evt => {
    // Pretty print date
    const dateObj = new Date(evt.date + 'T00:00:00');
    const dateFormatted = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    
    // Select border color based on accent
    let accentColor = '#10b981'; // study
    if (evt.category === 'exam') accentColor = '#ef4444';
    else if (evt.category === 'homework') accentColor = '#3b82f6';
    else if (evt.category === 'project') accentColor = '#a855f7';
    
    return `
      <div class="event-item" style="border-left-color: ${accentColor}">
        <div class="event-info">
          <span class="event-title">${escapeHTML(evt.title)}</span>
          <span class="event-time-badge">
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            ${dateFormatted} • ${format12HourTime(evt.startTime)} - ${format12HourTime(evt.endTime)}
          </span>
        </div>
        <button class="event-delete-btn" onclick="deleteCalendarEvent('${evt.id}', event)" title="Cancel Schedule">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>
        </button>
      </div>
    `;
  }).join('');
}

// Dialog control
function openAddEventModal(dateString = '') {
  const overlay = document.getElementById('event-modal-overlay');
  overlay.classList.add('active');
  
  // Set date field
  const dateInput = document.getElementById('event-date-field');
  if (dateString) {
    dateInput.value = dateString;
  } else {
    dateInput.value = new Date().toISOString().split('T')[0];
  }
  
  // Reset other inputs
  document.getElementById('event-title-field').value = '';
  document.getElementById('event-id-field').value = '';
  
  // Preset reasonable timings
  const now = new Date();
  const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
  document.getElementById('event-start-field').value = `${String(now.getHours()).padStart(2, '0')}:00`;
  document.getElementById('event-end-field').value = `${String(nextHour.getHours()).padStart(2, '0')}:00`;
}

function closeEventModal() {
  const overlay = document.getElementById('event-modal-overlay');
  overlay.classList.remove('active');
}

function closeEventModalOnOverlay(e) {
  if (e.target.id === 'event-modal-overlay') {
    closeEventModal();
  }
}

function saveCalendarEvent(e) {
  e.preventDefault();
  
  const title = document.getElementById('event-title-field').value.trim();
  const date = document.getElementById('event-date-field').value;
  const startTime = document.getElementById('event-start-field').value;
  const endTime = document.getElementById('event-end-field').value;
  const category = document.getElementById('event-tag-field').value;
  
  if (!title || !date || !startTime || !endTime) return;
  
  const newEvent = {
    id: 'evt_' + Date.now(),
    title,
    date,
    startTime,
    endTime,
    category
  };
  
  state.events.push(newEvent);
  saveToLocalStorage();
  renderCalendar();
  closeEventModal();
}

function deleteCalendarEvent(id, e) {
  if (e) e.stopPropagation();
  state.events = state.events.filter(evt => evt.id !== id);
  saveToLocalStorage();
  renderCalendar();
}

// Helpers
function format12HourTime(timeString) {
  if (!timeString) return '';
  const [hoursStr, minutesStr] = timeString.split(':');
  const hours = parseInt(hoursStr);
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutesStr} ${ampm}`;
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// --- INTELLIGENT PLANNER CHATBOT MODULE ---
function initChatbot() {
  const messagesWrapper = document.getElementById('chatbot-messages-wrapper');
  if (!messagesWrapper) return;
  
  // Render initial greeting if history is empty
  if (state.chatHistory.length === 0) {
    addBotBubble("Hello! I'm Aethera, your productivity assistant. 🌟\n\nI can help you schedule study blocks, manage checkmarks, or plan custom routines. Try typing a message or use quick commands like:\n• `/todo Review Biology` to add an objective\n• `/event Physics Lab at 2026-06-15 14:00` to schedule an event\n• `/pomodoro 25` to set a focus sprint.");
  } else {
    // Render stored chat history
    state.chatHistory.forEach(msg => {
      renderChatBubble(msg.sender, msg.text, msg.time);
    });
  }
}

function toggleChatDrawer() {
  const drawer = document.getElementById('chatbot-drawer-panel');
  const badge = document.getElementById('chatbot-notification-badge');
  if (!drawer) return;
  
  const isOpen = drawer.classList.toggle('open');
  
  if (isOpen) {
    badge.style.display = 'none';
    
    // Auto-focus input
    setTimeout(() => {
      document.getElementById('chatbot-text-input').focus();
    }, 300);
    
    scrollChatBottom();
  }
}

function scrollChatBottom() {
  const wrapper = document.getElementById('chatbot-messages-wrapper');
  if (wrapper) {
    wrapper.scrollTop = wrapper.scrollHeight;
  }
}

function addBotBubble(text) {
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  
  renderChatBubble('bot', text, timeStr);
  
  state.chatHistory.push({ sender: 'bot', text, time: timeStr });
  saveToLocalStorage();
  scrollChatBottom();
}

function addUserBubble(text) {
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  
  renderChatBubble('user', text, timeStr);
  
  state.chatHistory.push({ sender: 'user', text, time: timeStr });
  saveToLocalStorage();
  scrollChatBottom();
}

function renderChatBubble(sender, text, time) {
  const wrapper = document.getElementById('chatbot-messages-wrapper');
  if (!wrapper) return;
  
  const msgDiv = document.createElement('div');
  msgDiv.className = `chat-msg ${sender}`;
  
  // Format line breaks nicely
  const formattedText = escapeHTML(text).replace(/\n/g, '<br>');
  
  msgDiv.innerHTML = `
    <div class="msg-bubble">${formattedText}</div>
    <span class="msg-time">${time}</span>
  `;
  
  wrapper.appendChild(msgDiv);
}

// Simulated typing indicator animation
function showBotTypingIndicator() {
  const wrapper = document.getElementById('chatbot-messages-wrapper');
  if (!wrapper) return null;
  
  const typingDiv = document.createElement('div');
  typingDiv.className = 'chat-msg bot typing-indicator-container';
  typingDiv.innerHTML = `
    <div class="typing-indicator">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>
  `;
  wrapper.appendChild(typingDiv);
  scrollChatBottom();
  return typingDiv;
}

function removeBotTypingIndicator(el) {
  if (el && el.parentNode) {
    el.parentNode.removeChild(el);
  }
}

function simulateBotIntervention(text) {
  // Triggers alert badge on chatbot button if drawer is closed
  const drawer = document.getElementById('chatbot-drawer-panel');
  if (!drawer.classList.contains('open')) {
    const badge = document.getElementById('chatbot-notification-badge');
    badge.textContent = "1";
    badge.style.display = 'flex';
  }
  
  const typingEl = showBotTypingIndicator();
  setTimeout(() => {
    removeBotTypingIndicator(typingEl);
    addBotBubble(text);
  }, 1000);
}

function handleChatInputKeypress(e) {
  if (e.key === 'Enter') {
    sendChatUserMessage();
  }
}

function sendChatUserMessage() {
  const input = document.getElementById('chatbot-text-input');
  const text = input.value.trim();
  if (!text) return;
  
  addUserBubble(text);
  input.value = '';
  
  // Trigger bot reaction
  const typingEl = showBotTypingIndicator();
  setTimeout(() => {
    removeBotTypingIndicator(typingEl);
    processBotReaction(text);
  }, 1200);
}

function handleSuggestionClick(text) {
  addUserBubble(text);
  const typingEl = showBotTypingIndicator();
  setTimeout(() => {
    removeBotTypingIndicator(typingEl);
    processBotReaction(text);
  }, 1000);
}

// --- NLP & Chat Command Parser Engine ---
function processBotReaction(inputText) {
  const cleanInput = inputText.toLowerCase().trim();
  
  // COMMAND: /help
  if (cleanInput.startsWith('/help') || cleanInput === 'help' || cleanInput.includes('command')) {
    addBotBubble("Here are the quick commands you can use:\n\n• `/todo [Title]` - Create a study objective\n• `/event [Title] at [YYYY-MM-DD] [HH:MM]` - Schedule a calendar slot\n• `/pomodoro [Minutes]` - Adjust the focus duration\n• `generate schedule` - Make a full sample routine!");
    return;
  }
  
  // COMMAND: /todo or Add Objective
  if (cleanInput.startsWith('/todo ')) {
    const taskTitle = inputText.substring(6).trim();
    injectBotTask(taskTitle, 'study');
    return;
  } else if (cleanInput.startsWith('add task ') || cleanInput.startsWith('todo ')) {
    const prefix = cleanInput.startsWith('add task ') ? 9 : 5;
    const taskTitle = inputText.substring(prefix).trim();
    injectBotTask(taskTitle, 'study');
    return;
  }
  
  // COMMAND: /pomodoro
  if (cleanInput.startsWith('/pomodoro ')) {
    const mins = parseInt(cleanInput.substring(10).trim());
    if (!isNaN(mins) && mins > 0) {
      TIMER_MODES.work = mins * 60;
      setTimerMode('work', true);
      addBotBubble(`Timer adjusted! Pomodoro focus sessions are now set to ${mins} minutes. Let's study!`);
    } else {
      addBotBubble("Please provide a valid number of minutes. E.g., `/pomodoro 25`.");
    }
    return;
  } else if (cleanInput === 'how does pomodoro work?' || cleanInput.includes('pomodoro method')) {
    addBotBubble("The Pomodoro Technique is simple:\n1. Choose a task you want to finish.\n2. Set the timer to 25 minutes (Focus block).\n3. Work on the task until the alarm goes off.\n4. Take a short 5-minute break to rest.\n5. Every 4 focus blocks, take a longer 15-minute break.");
    return;
  }
  
  // COMMAND: /event or Schedule Event
  if (cleanInput.startsWith('/event ')) {
    parseAndCreateEventFromBot(inputText.substring(7));
    return;
  } else if (cleanInput.includes('schedule') && (cleanInput.includes(' at ') || cleanInput.includes(' on '))) {
    parseAndCreateEventFromBot(inputText);
    return;
  }
  
  // CONVERSATIONAL PRE-SETS
  if (cleanInput.includes('motivat') || cleanInput.includes('quote')) {
    const quotes = [
      "Believe you can and you're halfway there. 🚀",
      "Action is the foundational key to all success. Keep pushing!",
      "The expert in anything was once a beginner. Start studying!",
      "Focus is a muscle. The more you train it, the stronger it gets. 🧠",
      "Don't stop until you're proud. You've got this!"
    ];
    const rand = quotes[Math.floor(Math.random() * quotes.length)];
    addBotBubble(rand);
    return;
  }
  
  if (cleanInput.includes('generate') && cleanInput.includes('schedule')) {
    generateDynamicStudySchedule();
    return;
  }
  
  if (cleanInput.includes('add chemistry review task')) {
    injectBotTask("Chemistry Review Session", "homework");
    return;
  }
  
  // Default generic assistant responses
  addBotBubble("I received your message! If you want to configure your day, type `generate schedule` to create a smart study block, or tell me to add an objective like `todo Prepare Math notes`!");
}

// Inject task directly into UI state via chatbot triggers
function injectBotTask(title, category) {
  if (!title) {
    addBotBubble("Please specify a task name! E.g. `/todo Complete History Essay`.");
    return;
  }
  const newTask = {
    id: 'task_' + Date.now(),
    title: title,
    category: category,
    completed: false
  };
  state.tasks.push(newTask);
  saveToLocalStorage();
  renderTasks();
  addBotBubble(`Got it! I've added "${title}" as a Study Objective in your planner checklist. Check it out!`);
  
  // Auto-switch to study tab to show user
  if (state.currentView !== 'study') {
    switchView('study');
  }
}

// Parse event parameters from chatbot instructions
// Expected formats: "Review math at 2026-06-15 14:00" or "Bio test on 2026-06-20 from 10:00 to 11:30"
function parseAndCreateEventFromBot(text) {
  // Simple extraction regex helpers
  let title = "Session";
  let date = new Date().toISOString().split('T')[0];
  let start = "10:00";
  let end = "11:00";
  
  // Try extracting date format YYYY-MM-DD
  const dateMatch = text.match(/\d{4}-\d{2}-\d{2}/);
  if (dateMatch) {
    date = dateMatch[0];
  }
  
  // Try extracting time HH:MM
  const timeMatches = text.match(/\b\d{2}:\d{2}\b/g);
  if (timeMatches && timeMatches.length > 0) {
    start = timeMatches[0];
    if (timeMatches.length > 1) {
      end = timeMatches[1];
    } else {
      // End defaults to 1 hour later
      const [h, m] = start.split(':').map(Number);
      end = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  
  // Clean title from extracted values
  let titlePart = text
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, '')
    .replace(/\b\d{2}:\d{2}\b/g, '')
    .replace(/\/event/gi, '')
    .replace(/\bat\b/gi, '')
    .replace(/\bon\b/gi, '')
    .replace(/\bfrom\b/gi, '')
    .replace(/\bto\b/gi, '')
    .trim();
  
  if (titlePart.length > 0) {
    title = titlePart;
  }
  
  const newEvent = {
    id: 'evt_' + Date.now(),
    title: title,
    date: date,
    startTime: start,
    endTime: end,
    category: 'study'
  };
  
  state.events.push(newEvent);
  saveToLocalStorage();
  renderCalendar();
  
  addBotBubble(`Calendar updated! 📅\nI have scheduled "${title}" on ${date} from ${start} to ${end}.`);
  
  // Auto-switch to calendar tab to show user
  if (state.currentView !== 'calendar') {
    switchView('calendar');
  }
}

// Generate a sample study routing agenda and load events dynamically
function generateDynamicStudySchedule() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split('T')[0];
  
  const scheduleEvents = [
    { title: "Deep Work: Deep Focus Block", start: "09:00", end: "11:00", cat: "study" },
    { title: "Review & Active Recall Exercises", start: "11:30", end: "13:00", cat: "homework" },
    { title: "Project Collaboration Slot", start: "14:30", end: "16:00", cat: "project" }
  ];
  
  // Inject mock events
  scheduleEvents.forEach((evt, idx) => {
    state.events.push({
      id: `evt_bot_gen_${Date.now()}_${idx}`,
      title: evt.title,
      date: dateStr,
      startTime: evt.start,
      endTime: evt.end,
      category: evt.cat
    });
  });
  
  saveToLocalStorage();
  renderCalendar();
  
  addBotBubble(`Done! I've injected a balanced 3-block Study Schedule into your calendar for tomorrow (${dateStr}):\n\n1. 🌅 09:00 - 11:00: Deep Work (Focus Block)\n2. 📝 11:30 - 13:00: Review & Recall\n3. 💻 14:30 - 16:00: Project Collaboration\n\nCheck your Calendar panel to view the blocks!`);
  
  if (state.currentView !== 'calendar') {
    switchView('calendar');
  }
}
