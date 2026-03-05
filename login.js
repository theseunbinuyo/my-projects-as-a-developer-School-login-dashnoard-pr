
/* =============================================
   EduTrack Student Portal — app.js
   ============================================= */

'use strict';

// =============================================
// PAGE NAVIGATION
// =============================================
const pageTitles = {
  dashboard: 'Student Dashboard',
  courses:   'My Courses',
  results:   'Exam Results',
  schedule:  'Weekly Schedule',
  profile:   'My Profile',
};

/**
 * Switch the visible page and update the active nav link.
 * @param {string} pageId  - one of the keys in pageTitles
 */
function navigate(pageId) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Remove active from all nav links
  document.querySelectorAll('.nav-link').forEach(a => a.classList.remove('active'));

  // Show requested page
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');

  // Set the matching nav link active
  const link = document.querySelector(`.nav-link[data-page="${pageId}"]`);
  if (link) link.classList.add('active');

  // Update top nav title
  document.getElementById('pageTitle').textContent = pageTitles[pageId] || 'EduTrack';
}

// Wire up sidebar nav links
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    navigate(link.dataset.page);
  });
});

// "View All Grades" button on dashboard → go to results
document.getElementById('viewAllGrades').addEventListener('click', () => {
  navigate('results');
});

// Profile avatar / name in top nav → go to profile
document.getElementById('profileNavBtn').addEventListener('click', () => {
  navigate('profile');
});

// =============================================
// SIDEBAR TOGGLE
// =============================================
const sidebar     = document.getElementById('sidebar');
const mainSection = document.getElementById('mainSection');
const toggleBtn   = document.getElementById('toggleBtn');

toggleBtn.addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
  mainSection.classList.toggle('expanded');
});

// =============================================
// TASK MANAGEMENT
// =============================================

/**
 * Toggle a task's "done" state and update counters.
 * @param {HTMLInputElement} cb
 */
function toggleTask(cb) {
  const item = cb.closest('.task-item');
  item.classList.toggle('done', cb.checked);
  updateTaskCount();
}

function updateTaskCount() {
  const total   = document.querySelectorAll('.task-item').length;
  const done    = document.querySelectorAll('.task-item.done').length;
  const pending = total - done;

  const countEl = document.getElementById('taskCount');
  const badgeEl = document.getElementById('taskBadge');

  if (countEl) countEl.textContent = String(pending).padStart(2, '0');
  if (badgeEl) badgeEl.textContent = pending;
}

// "Clear Done" button removes completed tasks from the list
document.getElementById('clearDoneTasks').addEventListener('click', () => {
  const doneItems = document.querySelectorAll('.task-item.done');
  if (doneItems.length === 0) {
    showToast('No completed tasks to clear.', 'warn');
    return;
  }
  doneItems.forEach(item => item.remove());
  updateTaskCount();
  showToast(`Cleared ${doneItems.length} completed task(s).`, 'success');
});

// Make toggleTask accessible globally (used inline via onchange in HTML)
window.toggleTask = toggleTask;

// =============================================
// SCHEDULE — WEEK NAVIGATION
// =============================================
let weekOffset = 0;

function updateWeekLabel() {
  const now    = new Date();
  const monday = new Date(now);
  // Shift to Monday of current week, then apply offset
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + weekOffset * 7);
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);

  const fmt = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const label = document.getElementById('weekLabel');
  if (label) label.textContent = `${fmt(monday)} – ${fmt(friday)}`;
}

document.getElementById('prevWeek').addEventListener('click', () => {
  weekOffset--;
  updateWeekLabel();
  showToast('Viewing previous week.', 'info');
});

document.getElementById('nextWeek').addEventListener('click', () => {
  weekOffset++;
  updateWeekLabel();
  showToast('Viewing next week.', 'info');
});

updateWeekLabel(); // initialise on load

// =============================================
// PROFILE BUTTONS
// =============================================
document.getElementById('editProfileBtn').addEventListener('click', () => {
  showToast('Edit profile — coming soon!', 'info');
});

document.getElementById('changePassBtn').addEventListener('click', () => {
  showToast('A password-reset link has been sent to john.doe@edu.ac', 'success');
});

// =============================================
// LOGOUT MODAL
// =============================================
const logoutModal   = document.getElementById('logoutModal');
const logoutBtn     = document.getElementById('logoutBtn');
const cancelLogout  = document.getElementById('cancelLogout');
const confirmLogout = document.getElementById('confirmLogout');

logoutBtn.addEventListener('click', e => {
  e.preventDefault();
  logoutModal.classList.add('show');
});

cancelLogout.addEventListener('click', () => {
  logoutModal.classList.remove('show');
});

// Click outside modal to close
logoutModal.addEventListener('click', e => {
  if (e.target === logoutModal) logoutModal.classList.remove('show');
});

confirmLogout.addEventListener('click', () => {
  logoutModal.classList.remove('show');

  // Replace body with a styled logged-out screen
  document.body.innerHTML = `
    <div style="
      display:flex; flex-direction:column; align-items:center; justify-content:center;
      height:100vh; background:#0d0f14; gap:16px; font-family:'DM Sans',sans-serif;
      color:#e8eaf0; text-align:center; padding:24px;
    ">
      <i class='bx bxs-graduation' style="font-size:54px;color:#6c63ff"></i>
      <h2 style="font-family:'Syne',sans-serif;font-size:1.6rem;font-weight:800">
        You've been logged out
      </h2>
      <p style="color:#6b7280;max-width:300px">
        Your session has ended. See you next time, John!
      </p>
      <button
        onclick="location.reload()"
        style="
          margin-top:12px; padding:12px 28px; background:#6c63ff; color:#fff;
          border:none; border-radius:8px; cursor:pointer; font-size:0.95rem;
          font-family:'DM Sans',sans-serif; font-weight:600;
          transition:background 0.2s;
        "
        onmouseover="this.style.background='#5a52d5'"
        onmouseout="this.style.background='#6c63ff'"
      >
        Sign Back In
      </button>
    </div>
  `;
});

// =============================================
// TOAST NOTIFICATIONS
// =============================================
let toastTimer = null;

/**
 * Show a brief toast notification.
 * @param {string} message
 * @param {'success'|'info'|'warn'|'error'} type
 */
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  const colors = {
    success: '#00d4aa',
    info:    '#6c63ff',
    warn:    '#ffa726',
    error:   '#ff6b6b',
  };

  toast.textContent = message;
  toast.style.borderLeftColor = colors[type] || colors.info;
  toast.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}