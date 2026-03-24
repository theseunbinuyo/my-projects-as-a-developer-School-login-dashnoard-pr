// login.js  — Drop this file next to your index.html
// Connects EduTrack frontend to the Node.js backend API
'use strict';

const API = 'http://localhost:5000/api';  // ← change to your deployed URL in production

/* ================================================================
   TOKEN HELPERS
================================================================ */
const getToken  = ()        => localStorage.getItem('edutrack_token');
const setToken  = (t)       => localStorage.setItem('edutrack_token', t);
const clearToken= ()        => localStorage.removeItem('edutrack_token');
const getStudent= ()        => JSON.parse(localStorage.getItem('edutrack_student') || 'null');
const setStudent= (s)       => localStorage.setItem('edutrack_student', JSON.stringify(s));

/* ── Attach token to every API call ─────────────────────────── */
const authHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`
});

/* ================================================================
   SHOW TOAST  (reuse existing toast element from your HTML)
================================================================ */
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent       = msg;
  toast.style.borderColor = isError ? '#ff6b6b' : '#6c63ff';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

/* ================================================================
   AUTH  — LOGIN
================================================================ */
async function loginStudent(email, password) {
  try {
    const res  = await fetch(`${API}/auth/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (!data.ok) throw new Error(data.error);

    setToken(data.token);
    setStudent(data.student);
    return data.student;

  } catch (err) {
    throw err;
  }
}

/* ================================================================
   AUTH  — LOGOUT
================================================================ */
async function logoutStudent() {
  try {
    await fetch(`${API}/auth/logout`, {
      method:  'POST',
      headers: authHeaders()
    });
  } catch (_) { /* ignore network error on logout */ }
  finally {
    clearToken();
    localStorage.removeItem('edutrack_student');
  }
}

/* ================================================================
   LOAD DASHBOARD  — fills in live stats
================================================================ */
async function loadDashboard() {
  try {
    const res  = await fetch(`${API}/student/dashboard`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.ok) return;

    const d = data.dashboard;

    // Stat boxes
    safeSet('[data-stat="gpa"]',         d.gpa);
    safeSet('[data-stat="attendance"]',  d.attendance + '%');
    safeSet('[data-stat="credits"]',     d.credits);
    safeSet('#taskCount',                pad(d.pendingTasks));
    safeSet('#taskBadge',                d.pendingTasks);

  } catch (err) {
    console.warn('Dashboard load failed:', err.message);
  }
}

/* ================================================================
   LOAD COURSES  — fills the courses grid
================================================================ */
async function loadCourses() {
  try {
    const res  = await fetch(`${API}/courses`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.ok) return;

    const grid = document.querySelector('.courses-grid');
    if (!grid) return;

    grid.innerHTML = data.courses.map(c => `
      <div class="course-card">
        <div class="course-banner banner-${c.banner}">${c.emoji}</div>
        <div class="course-body">
          <div class="course-code">${c.code} · ${c.credits} Credits</div>
          <div class="course-name">${c.name}</div>
          <div class="progress-bar-wrap">
            <div class="progress-bar" style="width:${c.progress}%;${c.status==='completed'?'background:var(--accent2)':''}"></div>
          </div>
          <div class="progress-label"><span>Progress</span><span>${c.progress}%</span></div>
          <span class="badge ${c.status}" style="margin-top:12px;display:inline-block">${cap(c.status)}</span>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.warn('Courses load failed:', err.message);
  }
}

/* ================================================================
   LOAD RESULTS  — fills the results table
================================================================ */
async function loadResults() {
  try {
    const res  = await fetch(`${API}/courses/results`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.ok) return;

    // Summary cards
    safeSet('[data-result="gpa"]',     data.summary.gpa);
    safeSet('[data-result="credits"]', data.summary.creditsEarned);
    safeSet('[data-result="inprog"]',  data.summary.inProgress);
    safeSet('[data-result="failed"]',  data.summary.failed);

    // Table
    const tbody = document.querySelector('#page-results .grade-table tbody');
    if (!tbody) return;

    tbody.innerHTML = data.courses.map(c => `
      <tr>
        <td>${c.code}</td>
        <td>${c.name}</td>
        <td>${c.credits}</td>
        <td><span class="grade-letter ${c.grade ? 'grade-' + c.grade[0] : ''}">${c.grade || '—'}</span></td>
        <td>${c.gradePoints ?? '—'}</td>
        <td><span class="badge ${c.status}">${cap(c.status)}</span></td>
      </tr>
    `).join('');

  } catch (err) {
    console.warn('Results load failed:', err.message);
  }
}

/* ================================================================
   LOAD TASKS  — fills the task list
================================================================ */
async function loadTasks() {
  try {
    const res  = await fetch(`${API}/tasks`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.ok) return;

    const list = document.getElementById('taskList');
    if (!list) return;

    list.innerHTML = data.tasks.map((t, i) => `
      <div class="task-item" id="task-wrap-${t._id}">
        <input type="checkbox" id="t-${t._id}" ${t.done ? 'checked' : ''}
               onchange="toggleTaskAPI('${t._id}', this.checked)"/>
        <label for="t-${t._id}" class="task-label ${t.done ? 'done' : ''}">${t.label}</label>
        <span class="task-due">${t.dueDate}</span>
      </div>
    `).join('');

    // Update counts
    const pending = data.tasks.filter(t => !t.done).length;
    safeSet('#taskCount', pad(pending));
    safeSet('#taskBadge', pending);

  } catch (err) {
    console.warn('Tasks load failed:', err.message);
  }
}

/* ================================================================
   TOGGLE TASK  (checkbox onChange)
================================================================ */
async function toggleTaskAPI(id, done) {
  try {
    await fetch(`${API}/tasks/${id}`, {
      method:  'PATCH',
      headers: authHeaders(),
      body:    JSON.stringify({ done })
    });
    loadTasks(); // Refresh list
  } catch (err) {
    showToast('Could not update task.', true);
  }
}
window.toggleTaskAPI = toggleTaskAPI;

/* ================================================================
   CLEAR DONE TASKS
================================================================ */
async function clearDoneTasksAPI() {
  try {
    const res  = await fetch(`${API}/tasks/done/clear`, { method: 'DELETE', headers: authHeaders() });
    const data = await res.json();
    if (data.ok) {
      showToast(`Cleared ${data.deleted} completed task${data.deleted !== 1 ? 's' : ''}`);
      loadTasks();
    }
  } catch (err) {
    showToast('Could not clear tasks.', true);
  }
}

/* ================================================================
   LOAD SCHEDULE
================================================================ */
async function loadSchedule() {
  try {
    const res  = await fetch(`${API}/schedule`, { headers: authHeaders() });
    const data = await res.json();
    if (!data.ok) return;

    const container = document.querySelector('.schedule-days');
    if (!container) return;

    const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    let html   = '';

    days.forEach(day => {
      const slots = data.schedule[day];
      if (!slots || slots.length === 0) return;

      html += `<div class="day-label">${day}</div><div class="schedule-grid">`;
      slots.forEach(s => {
        html += `
          <div class="schedule-card color-${s.color}">
            <div class="sc-time"><i class='bx bx-time-five'></i> ${s.startTime} – ${s.endTime}</div>
            <div class="sc-title">${s.title}</div>
            <div class="sc-room"><i class='bx bx-map-pin'></i> ${s.room}</div>
          </div>`;
      });
      html += `</div>`;
    });

    container.innerHTML = html || '<p style="padding:1rem;color:var(--text2)">No classes scheduled.</p>';

  } catch (err) {
    console.warn('Schedule load failed:', err.message);
  }
}

/* ================================================================
   LOAD PROFILE
================================================================ */
async function loadProfile() {
  const student = getStudent();
  if (!student) return;

  safeSet('.profile-card h2',     student.fullName || `${student.firstName} ${student.lastName}`);
  safeSet('[data-pinfo="id"]',    student.studentId);
  safeSet('[data-pinfo="email"]', student.email);
  safeSet('[data-pinfo="phone"]', student.phone);
  safeSet('[data-pinfo="dept"]',  student.department);
  safeSet('[data-pinfo="sem"]',   student.semester);
  safeSet('[data-pinfo="adv"]',   student.advisor);

  // Update avatar
  document.querySelectorAll('.profile-card img, .profile-details img').forEach(img => {
    if (student.avatarUrl) img.src = student.avatarUrl;
  });

  // Update nav name
  safeSet('.admin_name', student.firstName + ' ' + student.lastName);
}

/* ================================================================
   LOGOUT BUTTON  (ties into existing modal in your HTML)
================================================================ */
document.addEventListener('DOMContentLoaded', () => {

  // Hook up the existing logout modal
  const logoutBtn     = document.getElementById('logoutBtn');
  const logoutModal   = document.getElementById('logoutModal');
  const cancelLogout  = document.getElementById('cancelLogout');
  const confirmLogout = document.getElementById('confirmLogout');

  if (logoutBtn) {
    logoutBtn.addEventListener('click', e => {
      e.preventDefault();
      if (logoutModal) logoutModal.classList.add('open');
    });
  }
  if (cancelLogout)  cancelLogout.addEventListener('click',  () => logoutModal.classList.remove('open'));
  if (confirmLogout) confirmLogout.addEventListener('click', async () => {
    await logoutStudent();
    showToast('You have been logged out.');
    setTimeout(() => { window.location.href = 'login.html'; }, 800);
  });

  // Clear done tasks button
  const clearBtn = document.getElementById('clearDoneTasks');
  if (clearBtn) clearBtn.addEventListener('click', clearDoneTasksAPI);

  // Load all data if a token exists
  if (getToken()) {
    loadDashboard();
    loadProfile();
  }
});

/* ================================================================
   PAGE SWITCH  — load data when user navigates
================================================================ */
document.querySelectorAll('.nav-link[data-page]').forEach(link => {
  link.addEventListener('click', () => {
    const page = link.dataset.page;
    if (page === 'courses')  loadCourses();
    if (page === 'results')  loadResults();
    if (page === 'schedule') loadSchedule();
    if (page === 'profile')  loadProfile();
    if (page === 'tasks')    loadTasks();
  });
});

/* ================================================================
   UTILITIES
================================================================ */
function safeSet(selector, value) {
  const el = document.querySelector(selector);
  if (el) el.textContent = value;
}
function pad(n) { return String(n).padStart(2, '0'); }
function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : ''; }

// Export for use in other scripts if needed
window.EduTrack = { loginStudent, logoutStudent, loadDashboard, loadTasks, loadCourses, loadResults, loadSchedule };