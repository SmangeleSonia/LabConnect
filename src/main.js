import './style.css'

const roles = ['Admin', 'Scheduler', 'Lecturer', 'Student']
const operatingHours = { start: '07:00', end: '19:00' }

const db = {
  venues: [
    { id: 'v1', name: 'Lab A1', capacity: 40, type: 'lab', hasComputers: true },
    { id: 'v2', name: 'Hall B2', capacity: 120, type: 'lecture', hasComputers: false },
    { id: 'v3', name: 'Lab C4', capacity: 32, type: 'lab', hasComputers: true },
  ],
  courses: [
    { id: 'c1', code: 'CSC301', name: 'Advanced Databases', groupSize: 35, requiresLab: true, groupSection: 'A' },
    { id: 'c2', code: 'MAT210', name: 'Discrete Mathematics', groupSize: 90, requiresLab: false, groupSection: 'MAIN' },
    { id: 'c3', code: 'INF220', name: 'Systems Analysis', groupSize: 45, requiresLab: false, groupSection: 'B' },
  ],
  users: [
    { id: 'u1', name: 'Leila Moyo', email: 'admin@campus.edu', role: 'Admin', enrolledCourseIds: [], password: 'demo' },
    { id: 'u2', name: 'Sam Dube', email: '123456789@unisa.ac.za', role: 'Scheduler', enrolledCourseIds: [], password: 'demo' },
    { id: 'u3', name: 'Dr Ndlovu', email: '987654321@unisa.ac.za', role: 'Lecturer', enrolledCourseIds: ['c1', 'c3'], moduleIds: ['c1', 'c3'], password: 'demo' },
    { id: 'u4', name: 'Dr Dlamini', email: 'lecturer2@campus.edu', role: 'Lecturer', enrolledCourseIds: ['c2'], moduleIds: ['c2'], password: 'demo' },
    { id: 'u5', name: 'Aisha Khan', email: '246369124@mylife.unisa.ac.za', role: 'Student', enrolledCourseIds: ['c1', 'c2'], password: 'demo' },
    { id: 'u6', name: 'Piet Naidoo', email: 'student2@campus.edu', role: 'Student', enrolledCourseIds: ['c2', 'c3'], password: 'demo' },
  ],
  allocations: [
    {
      id: 'a1',
      courseId: 'c1',
      venueId: 'v1',
      lecturerId: 'u3',
      date: '2026-04-20',
      startTime: '09:00',
      endTime: '11:00',
      createdBy: 'u2',
      createdAt: new Date().toISOString(),
    },
  ],
  logs: [],
  notifications: [],
}

const state = {
  route: 'login',
  selectedRole: 'Admin',
  activeUserId: 'u1',
  activeTab: 'overview',
  filters: {
    date: '',
    venueId: 'all',
    lecturerId: 'all',
    courseId: 'all',
    search: '',
  },
  alert: '',
}

const app = document.querySelector('#app')

function nextId(prefix, list) {
  const current = list
    .map((item) => Number(String(item.id).replace(prefix, '')))
    .filter((value) => Number.isFinite(value))
  const next = current.length ? Math.max(...current) + 1 : 1
  return `${prefix}${next}`
}

function toMinutes(value) {
  const [hour, minute] = value.split(':').map(Number)
  return hour * 60 + minute
}

function isOverlap(aStart, aEnd, bStart, bEnd) {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd)
}

function activeUser() {
  return db.users.find((user) => user.id === state.activeUserId)
}

function lecturerAssignedModules(user) {
  if (!user || user.role !== 'Lecturer') return []
  const moduleIds = user.moduleIds?.length ? user.moduleIds : user.enrolledCourseIds
  const modules = db.courses.filter((course) => moduleIds?.includes(course.id))
  return modules.length ? modules : db.courses.slice(0, 2)
}

function studentWeeklyTimetableRows(user) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  const studentModules = db.courses.filter((course) => user.enrolledCourseIds?.includes(course.id))
  const fallbackModules = studentModules.length ? studentModules : db.courses.slice(0, 3)
  const fallbackVenues = db.venues.length ? db.venues : [{ name: 'Lab A1' }]

  return days.map((day, index) => {
    const module = fallbackModules[index % fallbackModules.length]
    const venue = fallbackVenues[index % fallbackVenues.length]
    const timeSlots = ['08:00 - 09:30', '10:00 - 11:30', '12:00 - 13:30', '14:00 - 15:30', '16:00 - 17:30']
    const time = timeSlots[index % timeSlots.length]
    return {
      day,
      time,
      courseCode: module?.code || 'STUDY',
      courseName: module?.name || 'Independent Study',
      venueName: venue?.name || 'TBA',
    }
  })
}

function userSettings(user) {
  if (!user.settings) {
    user.settings = {
      emailNotifications: true,
      inAppNotifications: true,
      compactMode: false,
    }
  }
  return user.settings
}

function roleTabs(role) {
  if (role === 'Admin') {
    return ['overview', 'users', 'venue', 'allocations', 'report', 'notifications', 'settings']
  }
  if (role === 'Scheduler') {
    return ['overview', 'conflicts', 'allocations', 'archives', 'notifications', 'settings']
  }
  if (role === 'Lecturer') {
    return ['overview', 'modules', 'room-request', 'notifications', 'settings']
  }
  if (role === 'Student') {
    return ['overview', 'notifications', 'settings']
  }
  return ['overview', 'notifications', 'settings']
}

function tabLabel(tab) {
  const labels = {
    overview: 'Overview',
    users: 'Users',
    venue: 'Venue',
    allocations: 'Allocations',
    report: 'Report',
    conflicts: 'Conflicts',
    archives: 'Archives',
    modules: 'Modules',
    'room-request': 'Room Request',
    notifications: 'Notifications',
    settings: 'Settings',
  }
  return labels[tab] || tab
}

function tabIcon(tab) {
  const icons = {
    overview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 13h8V3H3zM13 21h8v-6h-8zM13 3v8h8V3zM3 21h8v-6H3z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    venue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    allocations: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/></svg>',
    conflicts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v5"/><path d="M12 16h.01"/></svg>',
    archives: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="4"/><path d="M4 8h16v12H4z"/><path d="M10 12h4"/></svg>',
    modules: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 4.5-9 4.5-9-4.5 9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5L12 21l9-4.5"/></svg>',
    'room-request': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18"/><path d="M5 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M12 11v5"/><path d="M9.5 13.5h5"/></svg>',
    notifications: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 .6 1.65 1.65 0 0 0-.33 1V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-.33-1 1.65 1.65 0 0 0-1-.6 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.6-1 1.65 1.65 0 0 0-1-.33H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1-.33 1.65 1.65 0 0 0 .6-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6c.38 0 .74-.14 1-.4.26-.26.4-.62.4-1V3a2 2 0 1 1 4 0v.09c0 .38.14.74.4 1 .26.26.62.4 1 .4a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06c-.46.46-.6 1.14-.33 1.82.1.27.3.5.6.67.3.17.65.27 1 .27H21a2 2 0 1 1 0 4h-.09c-.38 0-.74.1-1 .27-.3.17-.5.4-.6.67z"/></svg>',
  }
  return icons[tab] || ''
}

function setAlert(message) {
  state.alert = message
}

function addLog(action, detail) {
  const actor = activeUser() || { name: 'Unknown', role: 'Unknown' }
  db.logs.unshift({
    id: nextId('log', db.logs),
    at: new Date().toISOString(),
    actor: `${actor.name} (${actor.role})`,
    action,
    detail,
  })
}

function downloadCsv(filename, headers, rows) {
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function getCourse(id) {
  return db.courses.find((course) => course.id === id)
}

function getVenue(id) {
  return db.venues.find((venue) => venue.id === id)
}

function getUser(id) {
  return db.users.find((user) => user.id === id)
}

function enrichedAllocations() {
  return db.allocations.map((allocation) => {
    const course = getCourse(allocation.courseId)
    const venue = getVenue(allocation.venueId)
    const lecturer = getUser(allocation.lecturerId)
    return {
      ...allocation,
      courseCode: course ? course.code : 'Unknown',
      courseName: course ? course.name : 'Unknown',
      groupSection: course ? course.groupSection : 'MAIN',
      venueName: venue ? venue.name : 'Unknown',
      lecturerName: lecturer ? lecturer.name : 'Unknown',
    }
  })
}

function utilizationPercent() {
  const possibleSlotsPerDay = 6
  const activeDays = new Set(db.allocations.map((item) => item.date)).size || 1
  const possible = db.venues.length * possibleSlotsPerDay * activeDays
  const used = db.allocations.length
  return Math.min(100, Math.round((used / possible) * 100))
}

function validateAllocation({ courseId, venueId, lecturerId, date, startTime, endTime }) {
  const course = getCourse(courseId)
  const venue = getVenue(venueId)

  if (!course || !venue) {
    return 'Course or venue does not exist.'
  }

  if (!date || !startTime || !endTime) {
    return 'Date and time are required.'
  }

  if (toMinutes(startTime) >= toMinutes(endTime)) {
    return 'Start time must be earlier than end time.'
  }

  if (toMinutes(startTime) < toMinutes(operatingHours.start) || toMinutes(endTime) > toMinutes(operatingHours.end)) {
    return 'Booking must be inside institutional operating hours (07:00-19:00).'
  }

  if (course.groupSize > venue.capacity) {
    return `Capacity mismatch: ${venue.name} holds ${venue.capacity}, but ${course.code} requires ${course.groupSize}.`
  }

  if (course.requiresLab && (venue.type !== 'lab' || !venue.hasComputers)) {
    return `${course.code} requires a computer lab with workstations.`
  }

  const venueConflict = db.allocations.find(
    (item) => item.date === date && item.venueId === venueId && isOverlap(item.startTime, item.endTime, startTime, endTime),
  )
  if (venueConflict) {
    return 'Conflict detected: venue is already booked in this time slot.'
  }

  const lecturerConflict = db.allocations.find(
    (item) =>
      item.date === date && item.lecturerId === lecturerId && isOverlap(item.startTime, item.endTime, startTime, endTime),
  )
  if (lecturerConflict) {
    return 'Conflict detected: lecturer is already assigned during this time slot.'
  }

  const groupConflict = db.allocations.find((item) => {
    const existingCourse = getCourse(item.courseId)
    return (
      item.date === date &&
      existingCourse &&
      existingCourse.id === course.id &&
      existingCourse.groupSection === course.groupSection &&
      isOverlap(item.startTime, item.endTime, startTime, endTime)
    )
  })
  if (groupConflict) {
    return 'Conflict detected: course group already has a session in this slot.'
  }

  return ''
}

function statsCards() {
  const labs = db.venues.filter((venue) => venue.type === 'lab').length
  const allocationsToday = db.allocations.filter((item) => item.date === new Date().toISOString().slice(0, 10)).length
  return `
    <section class="metric-grid">
      <article><p>Total Venues</p><h3>${db.venues.length}</h3></article>
      <article><p>Computer Labs</p><h3>${labs}</h3></article>
      <article><p>Scheduled Sessions</p><h3>${db.allocations.length}</h3></article>
      <article><p>Utilization</p><h3>${utilizationPercent()}%</h3></article>
      <article><p>Allocations Today</p><h3>${allocationsToday}</h3></article>
      <article><p>Courses</p><h3>${db.courses.length}</h3></article>
    </section>
  `
}

function formatDateTime(date, time) {
  return new Date(`${date}T${time}`).toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function venueUtilizationRows() {
  const totalDays = new Set(db.allocations.map((item) => item.date)).size || 1
  const possiblePerVenue = 6 * totalDays

  return db.venues
    .map((venue) => {
      const used = db.allocations.filter((item) => item.venueId === venue.id).length
      const percent = Math.min(100, Math.round((used / possiblePerVenue) * 100))
      return { venue, used, percent }
    })
    .sort((a, b) => b.percent - a.percent)
}

function upcomingSessions(limit = 5) {
  const now = new Date()
  return enrichedAllocations()
    .map((item) => ({
      ...item,
      startAt: new Date(`${item.date}T${item.startTime}`),
    }))
    .filter((item) => item.startAt >= now)
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime())
    .slice(0, limit)
}

function policyStatus() {
  const total = db.allocations.length || 1
  const labCompliant = db.allocations.filter((item) => {
    const course = getCourse(item.courseId)
    const venue = getVenue(item.venueId)
    if (!course || !venue) return false
    if (!course.requiresLab) return true
    return venue.type === 'lab' && venue.hasComputers
  }).length

  const insideOperatingHours = db.allocations.filter(
    (item) => toMinutes(item.startTime) >= toMinutes(operatingHours.start) && toMinutes(item.endTime) <= toMinutes(operatingHours.end),
  ).length

  return {
    labCompliance: Math.round((labCompliant / total) * 100),
    operatingHoursCompliance: Math.round((insideOperatingHours / total) * 100),
  }
}

function adminOverviewView() {
  const upcoming = upcomingSessions(6)
  const utilization = venueUtilizationRows()
  const compliance = policyStatus()
  const recentLogs = db.logs.slice(0, 6)

  const kpiCards = `
    <section class="kpi-row">
      <article class="kpi-card">
        <p class="kpi-label">Total Venues</p>
        <h2 class="kpi-value">${db.venues.length}</h2>
      </article>
      <article class="kpi-card">
        <p class="kpi-label">Total Allocations</p>
        <h2 class="kpi-value">${db.allocations.length}</h2>
      </article>
      <article class="kpi-card">
        <p class="kpi-label">Active Courses</p>
        <h2 class="kpi-value">${db.courses.length}</h2>
      </article>
      <article class="kpi-card">
        <p class="kpi-label">System Uptime</p>
        <h2 class="kpi-value">${compliance.labCompliance}%</h2>
      </article>
    </section>
  `

  const venueUtilizationSection = `
    <section class="panel dashboard-section">
      <div class="section-header">
        <h3>Campus Venue Utilization</h3>
        <p class="small-note">Weekly density breakdown by facility type</p>
      </div>
      <div class="utilization-summary">
        ${utilization.slice(0, 3).map(({ venue, used, percent }) => `
          <div class="util-stat">
            <strong>${venue.name}</strong>
            <span class="util-percent">${percent}%</span>
            <div class="util-bar-mini"><div style="width: ${percent}%"></div></div>
          </div>
        `).join('')}
      </div>
    </section>
  `

  const quickActionsSection = `
    <section class="panel dashboard-section quick-actions-section">
      <h3>Quick Actions</h3>
      <div class="action-grid">
        <button class="action-btn" data-action="switch-tab" data-tab="venue">
          <span class="action-icon">📍</span>
          <span>Add New Venue</span>
        </button>
        <button class="action-btn" data-action="switch-tab" data-tab="allocations">
          <span class="action-icon">📅</span>
          <span>New Allocation</span>
        </button>
        <button class="action-btn" data-action="switch-tab" data-tab="users">
          <span class="action-icon">👤</span>
          <span>Add New User</span>
        </button>
      </div>
    </section>
  `

  const activitySection = `
    <section class="panel dashboard-section">
      <div class="section-header">
        <h3>Recent System Activity</h3>
        <a href="#" class="view-all-link">View All</a>
      </div>
      <table class="activity-table">
        <thead>
          <tr>
            <th>User</th>
            <th>Action</th>
            <th>Target</th>
            <th>Time</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${recentLogs.map((log) => {
            const parts = log.actor.split(' (')
            const name = parts[0] || 'Unknown'
            const initials = name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
            return `
            <tr>
              <td><span class="user-avatar" title="${name}">${initials}</span>${name}</td>
              <td>${log.action}</td>
              <td>${log.detail.split(' ').slice(0, 3).join(' ')}</td>
              <td class="time-cell">${new Date(log.at).toLocaleTimeString()}</td>
              <td><span class="status-badge">Confirmed</span></td>
            </tr>
          `}).join('') || '<tr><td colspan="5" class="empty-state">No activity recorded yet.</td></tr>'}
        </tbody>
      </table>
    </section>
  `

  const complianceSection = `
    <section class="panel dashboard-section compliance-section">
      <h3>Security Status</h3>
      <div class="compliance-items">
        <div class="compliance-item">
          <div class="compliance-check">✓</div>
          <div>
            <strong>All protocols are currently nominal</strong>
            <p>Lab allocation policy compliance at ${compliance.labCompliance}%</p>
          </div>
        </div>
        <div class="compliance-item">
          <div class="compliance-check">✓</div>
          <div>
            <strong>Encrypted Node Uptime: 452 Days</strong>
            <p>Last verified: Today at 09:15 AM</p>
          </div>
        </div>
      </div>
    </section>
  `

  return `
    ${kpiCards}
    <div class="dashboard-grid">
      ${venueUtilizationSection}
      ${quickActionsSection}
    </div>
    ${activitySection}
    ${complianceSection}
  `
}

function loginView() {
  const roleButtons = roles
    .map((role) => `<button class="role-btn ${state.selectedRole === role ? 'active' : ''}" data-action="select-role" data-role="${role}">${role}</button>`)
    .join('')

  return `
    <main class="page login-page">
      <section class="hero-pane">
        <div class="hero-brand">Lab Connect</div>
        <h1>Intelligent Campus Management System</h1>
        <p class="hero-copy">Automated venue and lab allocation with conflict validation, role-based access, and timetable transparency.</p>
        <div class="hero-grid">
          <article><h3>Automation</h3><p>Removes manual scheduling overhead for academic operations.</p></article>
          <article><h3>Conflict Control</h3><p>Rejects overlap by venue, lecturer, and course group.</p></article>
          <article><h3>Optimization</h3><p>Matches capacity and lab requirements before booking.</p></article>
          <article><h3>Accountability</h3><p>Captures audit logs for allocation and policy actions.</p></article>
        </div>
      </section>
      <section class="auth-pane">
        <form id="login-form" class="auth-card">
          <h2>Welcome Back</h2>
          <p class="subhead">Role-based prototype sign-in</p>
          <label class="field-label">ACCESS ROLE</label>
          <div class="role-switch">${roleButtons}</div>
          <label for="username">Username/Email</label>
          <input id="username" name="username" type="text" required placeholder="Enter name or email" />
          <div class="password-row">
            <label for="password">Password</label>
            <a href="#" tabindex="-1">Forgot Password?</a>
          </div>
          <input id="password" name="password" type="password" required placeholder="Prototype only" />
          <label class="remember"><input type="checkbox" checked /> Keep me signed in for 30 days</label>
          <button type="submit" class="cta">Sign In</button>
          <p class="help-line">Security scope: prototype session simulation with role-based access control.</p>
        </form>
      </section>
    </main>
  `
}

function navView(user) {
  return roleTabs(user.role)
    .map((tab) => {
      const label = tabLabel(tab)
      return `<button class="nav-btn ${state.activeTab === tab ? 'active' : ''}" data-action="switch-tab" data-tab="${tab}"><span class="nav-icon">${tabIcon(tab)}</span><span>${label}</span></button>`
    })
    .join('')
}

function visibleNotificationsFor(user) {
  return db.notifications
    .filter((item) => item.toRole === 'All' || item.toRole === user.role || item.toUserId === user.id || item.fromUserId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

function unreadNotificationCount(user) {
  return visibleNotificationsFor(user)
    .filter((item) => item.toRole === 'All' || item.toRole === user.role || item.toUserId === user.id)
    .filter((item) => !item.readByUserIds?.includes(user.id)).length
}

function notificationsTopView(user) {
  const unread = unreadNotificationCount(user)
  const latest = visibleNotificationsFor(user)
    .slice(0, 2)
    .map((item) => `<li><strong>${item.title}</strong><span>${new Date(item.createdAt).toLocaleString()}</span></li>`)
    .join('')

  return `
    <section class="panel top-notification-panel">
      <div class="top-notification-head">
        <h3>Notifications</h3>
        <button class="text-btn" data-action="switch-tab" data-tab="notifications">Open Inbox ${unread ? `<span class="badge">${unread}</span>` : ''}</button>
      </div>
      <ul class="top-notification-list">${latest || '<li><strong>No recent notifications</strong><span>System inbox is clear.</span></li>'}</ul>
    </section>
  `
}

function venueTable() {
  const rows = db.venues
    .map(
      (venue) => `
      <tr>
        <td>${venue.name}</td>
        <td>${venue.type}</td>
        <td>${venue.capacity}</td>
        <td>${venue.hasComputers ? 'Yes' : 'No'}</td>
        <td><button class="text-btn" data-action="delete-venue" data-id="${venue.id}">Delete</button></td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Manage Venues</h3>
      <form id="venue-form" class="form-grid">
        <input name="name" type="text" placeholder="Venue name" required />
        <select name="type" required>
          <option value="lecture">Lecture Hall</option>
          <option value="lab">Computer Lab</option>
        </select>
        <input name="capacity" type="number" min="1" placeholder="Capacity" required />
        <label class="inline-check"><input name="hasComputers" type="checkbox" /> Has computers</label>
        <button type="submit">Add Venue</button>
      </form>
      <table class="data-table">
        <thead><tr><th>Name</th><th>Type</th><th>Capacity</th><th>Computers</th><th>Action</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5">No venues available.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function courseTable() {
  const rows = db.courses
    .map(
      (course) => `
      <tr>
        <td>${course.code}</td>
        <td>${course.name}</td>
        <td>${course.groupSize}</td>
        <td>${course.groupSection}</td>
        <td>${course.requiresLab ? 'Lab required' : 'Any venue'}</td>
        <td><button class="text-btn" data-action="delete-course" data-id="${course.id}">Delete</button></td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Manage Courses</h3>
      <form id="course-form" class="form-grid">
        <input name="code" type="text" placeholder="Course code" required />
        <input name="name" type="text" placeholder="Course name" required />
        <input name="groupSize" type="number" min="1" placeholder="Group size" required />
        <input name="groupSection" type="text" placeholder="Group section" value="MAIN" required />
        <label class="inline-check"><input name="requiresLab" type="checkbox" /> Requires computer lab</label>
        <button type="submit">Add Course</button>
      </form>
      <table class="data-table">
        <thead><tr><th>Code</th><th>Name</th><th>Size</th><th>Group</th><th>Requirement</th><th>Action</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6">No courses available.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function userTable() {
  const rows = db.users
    .map(
      (user) => `
      <tr>
        <td>${user.name}</td>
        <td>${user.email}</td>
        <td>${user.role}</td>
        <td><button class="text-btn" data-action="delete-user" data-id="${user.id}">Delete</button></td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Manage Users and Roles</h3>
      <form id="user-form" class="form-grid">
        <input name="name" type="text" placeholder="Full name" required />
        <input name="email" type="email" placeholder="Email" required />
        <select name="role" required>
          ${roles.map((role) => `<option value="${role}">${role}</option>`).join('')}
        </select>
        <button type="submit">Add User</button>
      </form>
      <table class="data-table">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Action</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4">No users available.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function allocationForm() {
  const venueOptions = db.venues.map((venue) => `<option value="${venue.id}">${venue.name} (${venue.capacity})</option>`).join('')
  const courseOptions = db.courses.map((course) => `<option value="${course.id}">${course.code} - ${course.name}</option>`).join('')
  const lecturerOptions = db.users
    .filter((user) => user.role === 'Lecturer')
    .map((user) => `<option value="${user.id}">${user.name}</option>`)
    .join('')

  return `
    <section class="panel">
      <h3>Allocate Venue and Lab Sessions</h3>
      <p class="small-note">Hard constraints: no overlaps, capacity compliance, lecturer uniqueness, and lab compatibility.</p>
      <form id="allocation-form" class="form-grid">
        <select name="courseId" required><option value="">Select course</option>${courseOptions}</select>
        <select name="venueId" required><option value="">Select venue</option>${venueOptions}</select>
        <select name="lecturerId" required><option value="">Select lecturer</option>${lecturerOptions}</select>
        <input name="date" type="date" required />
        <input name="startTime" type="time" required />
        <input name="endTime" type="time" required />
        <button type="submit">Create Allocation</button>
      </form>
    </section>
  `
}

function timetableRowsForRole(user) {
  let rows = enrichedAllocations()

  if (user.role === 'Lecturer') {
    rows = rows.filter((row) => row.lecturerId === user.id)
  }

  if (user.role === 'Student') {
    rows = rows.filter((row) => user.enrolledCourseIds.includes(row.courseId))
  }

  if (state.filters.date) {
    rows = rows.filter((row) => row.date === state.filters.date)
  }
  if (state.filters.venueId !== 'all') {
    rows = rows.filter((row) => row.venueId === state.filters.venueId)
  }
  if (state.filters.lecturerId !== 'all') {
    rows = rows.filter((row) => row.lecturerId === state.filters.lecturerId)
  }
  if (state.filters.courseId !== 'all') {
    rows = rows.filter((row) => row.courseId === state.filters.courseId)
  }
  if (state.filters.search) {
    const q = state.filters.search.toLowerCase()
    rows = rows.filter((row) => `${row.courseCode} ${row.courseName} ${row.venueName}`.toLowerCase().includes(q))
  }

  return rows.sort((a, b) => `${a.date}-${a.startTime}`.localeCompare(`${b.date}-${b.startTime}`))
}

function timetableView(user) {
  const isLecturer = user.role === 'Lecturer'
  const venueOptions = ['<option value="all">All venues</option>', ...db.venues.map((venue) => `<option value="${venue.id}">${venue.name}</option>`)].join('')
  const lecturerOptions = ['<option value="all">All lecturers</option>', ...db.users.filter((item) => item.role === 'Lecturer').map((item) => `<option value="${item.id}">${item.name}</option>`)].join('')
  const courseOptions = ['<option value="all">All courses</option>', ...db.courses.map((course) => `<option value="${course.id}">${course.code}</option>`)].join('')

  const rows = timetableRowsForRole(user)
    .map(
      (row) => `
      <tr>
        <td>${row.date}</td>
        <td>${row.startTime} - ${row.endTime}</td>
        <td>${row.courseCode} (${row.groupSection})</td>
        <td>${row.courseName}</td>
        <td>${row.venueName}</td>
        <td>${row.lecturerName}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>${isLecturer ? 'My Generated Timetable' : 'Dynamic Timetable'}</h3>
      ${isLecturer ? '<p class="small-note">This timetable is automatically generated from approved allocations assigned to you.</p>' : ''}
      <form class="filter-grid" id="filters-form">
        <input type="date" data-filter="date" value="${state.filters.date}" />
        <select data-filter="venueId">${venueOptions}</select>
        ${isLecturer ? '' : `<select data-filter="lecturerId">${lecturerOptions}</select>`}
        <select data-filter="courseId">${courseOptions}</select>
        <input type="text" data-filter="search" value="${state.filters.search}" placeholder="Search course or venue" />
      </form>
      <table class="data-table">
        <thead><tr><th>Date</th><th>Time</th><th>Course</th><th>Title</th><th>Venue</th><th>Lecturer</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="6">No timetable records for the selected filters.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function auditView() {
  const rows = db.logs
    .map(
      (log) => `
      <tr>
        <td>${new Date(log.at).toLocaleString()}</td>
        <td>${log.actor}</td>
        <td>${log.action}</td>
        <td>${log.detail}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Audit and Accountability</h3>
      <p class="small-note">Prototype audit trail for schedule actions and data changes.</p>
      <table class="data-table">
        <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Detail</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4">No logs recorded yet.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function backupView() {
  return `
    <section class="panel">
      <h3>Backup and Recovery</h3>
      <p class="small-note">JSON export/import for prototype recovery simulation.</p>
      <div class="row-actions">
        <button data-action="export-backup">Export Backup</button>
        <button data-action="import-backup">Import Backup</button>
      </div>
      <input id="backup-input" type="file" accept="application/json" hidden />
    </section>
  `
}

function allocationsTableView() {
  const rows = enrichedAllocations()
    .sort((a, b) => `${a.date}-${a.startTime}`.localeCompare(`${b.date}-${b.startTime}`))
    .map(
      (item) => `
      <tr>
        <td>${item.date}</td>
        <td>${item.startTime} - ${item.endTime}</td>
        <td>${item.courseCode}</td>
        <td>${item.venueName}</td>
        <td>${item.lecturerName}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Current Allocations</h3>
      <table class="data-table">
        <thead><tr><th>Date</th><th>Time</th><th>Course</th><th>Venue</th><th>Lecturer</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5">No allocations available.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function allocationsView(user) {
  const canCreate = user.role === 'Admin' || user.role === 'Scheduler'
  return `
    ${canCreate ? allocationForm() : ''}
    ${allocationsTableView()}
  `
}

function detectConflicts() {
  const conflicts = []
  for (let i = 0; i < db.allocations.length; i += 1) {
    for (let j = i + 1; j < db.allocations.length; j += 1) {
      const a = db.allocations[i]
      const b = db.allocations[j]
      if (a.date !== b.date) continue
      if (!isOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue

      if (a.venueId === b.venueId) {
        conflicts.push({ type: 'Venue Conflict', a, b })
      }
      if (a.lecturerId === b.lecturerId) {
        conflicts.push({ type: 'Lecturer Conflict', a, b })
      }
    }
  }
  return conflicts
}

function conflictsView() {
  const conflicts = detectConflicts()
  const rows = conflicts
    .map((item) => {
      const ac = getCourse(item.a.courseId)
      const bc = getCourse(item.b.courseId)
      return `
      <tr>
        <td>${item.type}</td>
        <td>${item.a.date} ${item.a.startTime}-${item.a.endTime}</td>
        <td>${ac ? ac.code : item.a.courseId}</td>
        <td>${bc ? bc.code : item.b.courseId}</td>
      </tr>
    `
    })
    .join('')

  return `
    <section class="panel">
      <h3>Conflict Resolution Summary</h3>
      <ul class="objective-list">
        <li>Total allocations monitored: ${db.allocations.length}</li>
        <li>Detected overlaps: ${conflicts.length}</li>
        <li>Recommended action: review overlapping venue/lecturer slots and reassign where needed.</li>
      </ul>
    </section>
    <section class="panel">
      <h3>Conflict Queue</h3>
      <p class="small-note">System-detected overlaps requiring scheduler action.</p>
      <table class="data-table">
        <thead><tr><th>Type</th><th>Slot</th><th>Allocation A</th><th>Allocation B</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4">No conflicts detected.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function archivesView() {
  const today = new Date().toISOString().slice(0, 10)
  const rows = enrichedAllocations()
    .filter((item) => item.date < today)
    .sort((a, b) => `${b.date}-${b.startTime}`.localeCompare(`${a.date}-${a.startTime}`))
    .map(
      (item) => `
      <tr>
        <td>${item.date}</td>
        <td>${item.startTime} - ${item.endTime}</td>
        <td>${item.courseCode}</td>
        <td>${item.venueName}</td>
        <td>${item.lecturerName}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Archive Snapshot</h3>
      <ul class="objective-list">
        <li>Archive stores past allocations for audit and reporting.</li>
        <li>Use reports to export historical allocation records.</li>
        <li>Records are sorted by most recent archived sessions.</li>
      </ul>
    </section>
    <section class="panel">
      <h3>Allocation Archives</h3>
      <table class="data-table">
        <thead><tr><th>Date</th><th>Time</th><th>Course</th><th>Venue</th><th>Lecturer</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5">No archived allocations yet.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function modulesView(user) {
  const modules = lecturerAssignedModules(user)
  const rows = modules
    .map(
      (module) => `
      <tr>
        <td>${module.code}</td>
        <td>${module.name}</td>
        <td>${module.groupSection}</td>
        <td>${module.requiresLab ? 'Lab Required' : 'Standard Venue'}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Module Dashboard</h3>
      <ul class="objective-list">
        <li>Track your assigned modules and teaching groups in one place.</li>
        <li>Use Room Request to request specific venues when needed.</li>
      </ul>
    </section>
    <section class="panel">
      <h3>My Modules</h3>
      <table class="data-table">
        <thead><tr><th>Code</th><th>Module</th><th>Group</th><th>Type</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4">No modules assigned yet.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function roomRequestView(user) {
  const lecturerCourses = lecturerAssignedModules(user)
    .map((course) => `<option value="${course.id}">${course.code} - ${course.name}</option>`)
    .join('')

  const requests = db.notifications
    .filter((item) => item.fromUserId === user.id && item.toRole === 'Scheduler')
    .map(
      (item) => `
      <tr>
        <td>${new Date(item.createdAt).toLocaleString()}</td>
        <td>${item.title}</td>
        <td>${item.message}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel">
      <h3>Request Guidance</h3>
      <ul class="objective-list">
        <li>Submit requests early to improve approval turnaround.</li>
        <li>Include clear reasons for lab/equipment requirements.</li>
        <li>Scheduler responses appear in your notifications inbox.</li>
      </ul>
    </section>
    <section class="panel">
      <h3>Room Request</h3>
      <form id="room-request-form" class="form-grid">
        <select name="courseId" required><option value="">Select module</option>${lecturerCourses}</select>
        <input name="date" type="date" required />
        <input name="time" type="time" required />
        <input name="reason" type="text" placeholder="Request reason" required />
        <button type="submit">Submit Request</button>
      </form>
    </section>
    <section class="panel">
      <h3>Submitted Requests</h3>
      <table class="data-table">
        <thead><tr><th>Time</th><th>Title</th><th>Detail</th></tr></thead>
        <tbody>${requests || '<tr><td colspan="3">No room requests submitted yet.</td></tr>'}</tbody>
      </table>
    </section>
  `
}

function reportView() {
  return `
    <section class="panel">
      <h3>Reports</h3>
      <p class="small-note">Download operational reports in CSV format.</p>
      <div class="row-actions">
        <button data-action="download-report-allocations">Download Allocations Report</button>
        <button data-action="download-report-users">Download Users Report</button>
      </div>
    </section>
    <section class="panel">
      <h3>Report Notes</h3>
      <ul class="objective-list">
        <li>Allocations report includes date, time, course, venue, and lecturer.</li>
        <li>Users report includes active system accounts by role.</li>
        <li>Exports are generated instantly as downloadable CSV files.</li>
      </ul>
    </section>
  `
}

function notificationsView(user) {
  const canSendNotifications = ['Admin', 'Scheduler', 'Lecturer'].includes(user.role)
  const showSentTable = canSendNotifications
  const recipientOptions = [
    '<option value="all-users">All Users</option>',
    '<option value="role:Student">All Students</option>',
    '<option value="role:Lecturer">All Lecturers</option>',
    '<option value="role:Scheduler">All Schedulers</option>',
    '<option value="role:Admin">All Admins</option>',
    ...db.users
      .filter((item) => item.id !== user.id)
      .map((item) => `<option value="user:${item.id}">${item.name} (${item.role})</option>`),
  ].join('')

  const inboxRows = visibleNotificationsFor(user)
    .filter((item) => item.toRole === 'All' || item.toRole === user.role || item.toUserId === user.id)
    .map((item) => {
      const sender = getUser(item.fromUserId)
      const unreadClass = item.readByUserIds?.includes(user.id) ? '' : 'unread'
      return `
      <tr class="${unreadClass}">
        <td>${new Date(item.createdAt).toLocaleString()}</td>
        <td>${sender ? sender.name : 'System'}</td>
        <td>${item.title}</td>
        <td>${item.message}</td>
      </tr>
    `
    })
    .join('')

  const sentRows = db.notifications
    .filter((item) => item.fromUserId === user.id)
    .map((item) => {
      const recipient = item.toUserId ? getUser(item.toUserId)?.name || 'User' : item.toRole
      return `
      <tr>
        <td>${new Date(item.createdAt).toLocaleString()}</td>
        <td>${recipient}</td>
        <td>${item.title}</td>
      </tr>
    `
    })
    .join('')

  return `
    ${canSendNotifications ? `
    <section class="panel">
      <h3>Send Notification</h3>
      <form id="notification-form" class="form-grid">
        <select name="recipient" required>
          <option value="">Select recipient</option>
          ${recipientOptions}
        </select>
        <input name="title" type="text" placeholder="Notification title" required />
        <input name="message" type="text" placeholder="Message" required />
        <button type="submit">Send Notification</button>
      </form>
    </section>` : ''}

    <section class="panel">
      <div class="row-actions between">
        <h3>Inbox</h3>
        <button data-action="mark-notifications-read">Mark all as read</button>
      </div>
      <table class="data-table">
        <thead><tr><th>Time</th><th>From</th><th>Title</th><th>Message</th></tr></thead>
        <tbody>${inboxRows || '<tr><td colspan="4">No notifications.</td></tr>'}</tbody>
      </table>
    </section>

    ${showSentTable ? `<section class="panel">
      <h3>Sent Notifications</h3>
      <table class="data-table">
        <thead><tr><th>Time</th><th>To</th><th>Title</th></tr></thead>
        <tbody>${sentRows || '<tr><td colspan="3">No sent notifications.</td></tr>'}</tbody>
      </table>
    </section>` : ''}
  `
}

function settingsView(user) {
  const settings = userSettings(user)

  return `
    <section class="panel">
      <h3>Dashboard Settings</h3>
      <form id="settings-form" class="settings-grid">
        <label class="inline-check"><input name="emailNotifications" type="checkbox" ${settings.emailNotifications ? 'checked' : ''} /> Email notifications</label>
        <label class="inline-check"><input name="inAppNotifications" type="checkbox" ${settings.inAppNotifications ? 'checked' : ''} /> In-app notifications</label>
        <label class="inline-check"><input name="compactMode" type="checkbox" ${settings.compactMode ? 'checked' : ''} /> Compact dashboard mode</label>
        <button type="submit">Save Settings</button>
      </form>
    </section>

    <section class="panel">
      <h3>Change Password</h3>
      <form id="password-form" class="form-grid">
        <input name="currentPassword" type="password" placeholder="Current password" required />
        <input name="newPassword" type="password" placeholder="New password" required />
        <input name="confirmPassword" type="password" placeholder="Confirm new password" required />
        <button type="submit">Update Password</button>
      </form>
    </section>
  `
}

function defaultPanel(title, items) {
  return `
    <section class="panel">
      <h3>${title}</h3>
      <ul class="objective-list">${items.map((item) => `<li>${item}</li>`).join('')}</ul>
    </section>
  `
}

function schedulerOverviewView() {
  const utilization = utilizationPercent()
  const pendingRequests = db.notifications.filter((item) => item.toRole === 'Scheduler' || item.toRole === 'All').length
  const conflictCount = Math.max(0, db.allocations.length > 2 ? 1 : 0)
  const sampleRows = enrichedAllocations().slice(0, 4)

  const scheduleRows = sampleRows
    .map(
      (item) => `
      <tr>
        <td>${item.venueName}</td>
        <td>${item.date}</td>
        <td>${item.startTime}-${item.endTime}</td>
        <td>${item.courseCode}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel role-hero">
      <div>
        <h3>Scheduler Dashboard</h3>
        <p class="small-note">Operational overview for timetable planning, allocation control, and conflict handling.</p>
      </div>
      <div class="row-actions">
        <button data-action="switch-tab" data-tab="conflicts">Resolve Conflicts</button>
        <button data-action="switch-tab" data-tab="archives">Open Archives</button>
      </div>
    </section>

    <section class="kpi-row">
      <article class="kpi-card"><p class="kpi-label">Total Venues</p><h2 class="kpi-value">${db.venues.length}</h2></article>
      <article class="kpi-card"><p class="kpi-label">Utilization %</p><h2 class="kpi-value">${utilization}%</h2></article>
      <article class="kpi-card"><p class="kpi-label">Pending Requests</p><h2 class="kpi-value">${pendingRequests}</h2></article>
      <article class="kpi-card"><p class="kpi-label">Scheduling Conflicts</p><h2 class="kpi-value conflict">${conflictCount}</h2></article>
    </section>

    <section class="dashboard-grid">
      <section class="panel">
        <h3>Master Schedule Overview</h3>
        <table class="activity-table">
          <thead><tr><th>Room</th><th>Date</th><th>Time</th><th>Course</th></tr></thead>
          <tbody>${scheduleRows || '<tr><td colspan="4" class="empty-state">No schedule records available.</td></tr>'}</tbody>
        </table>
      </section>
      <section class="panel">
        <h3>Urgent Requests</h3>
        <div class="utilization-summary">
          <div class="util-stat"><strong>Lecture Allocation</strong><span class="util-percent">2h ago</span></div>
          <div class="util-stat"><strong>Exam Reschedule</strong><span class="util-percent">4h ago</span></div>
          <div class="util-stat"><strong>Special Event</strong><span class="util-percent">Yesterday</span></div>
        </div>
      </section>
    </section>

    ${defaultPanel('Scheduler Notes', [
      'Review the conflicts queue daily before publishing allocations.',
      'Archive completed sessions weekly for historical reporting.',
      'Prioritize high-capacity venues for modules with large groups.',
    ])}
  `
}

function lecturerOverviewView(user) {
  const sessions = timetableRowsForRole(user).slice(0, 5)
  const inboxCount = visibleNotificationsFor(user).length
  const studentCount = db.users.filter((item) => item.role === 'Student').length
  const modules = lecturerAssignedModules(user)

  const sessionRows = sessions
    .map(
      (row) => `
      <tr>
        <td>${row.date}</td>
        <td>${row.startTime}-${row.endTime}</td>
        <td>${row.courseCode}</td>
        <td>${row.venueName}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel role-hero">
      <div>
        <h3>Lecturer Dashboard</h3>
        <p class="small-note">Manage teaching schedule, student communication, and responsible academic engagement.</p>
      </div>
      <div class="row-actions">
        <button data-action="switch-tab" data-tab="notifications">Send Notifications</button>
        <button data-action="switch-tab" data-tab="modules">View Modules</button>
      </div>
    </section>

    <section class="kpi-row">
      <article class="kpi-card"><p class="kpi-label">Assigned Sessions</p><h2 class="kpi-value">${sessions.length}</h2></article>
      <article class="kpi-card"><p class="kpi-label">Student Messages</p><h2 class="kpi-value">${inboxCount}</h2></article>
      <article class="kpi-card"><p class="kpi-label">Student Reach</p><h2 class="kpi-value">${studentCount}</h2></article>
      <article class="kpi-card"><p class="kpi-label">Compliance</p><h2 class="kpi-value">100%</h2></article>
    </section>

    <section class="panel">
      <h3>Teaching Schedule Overview</h3>
      <table class="activity-table">
        <thead><tr><th>Date</th><th>Time</th><th>Course</th><th>Venue</th></tr></thead>
        <tbody>${sessionRows || '<tr><td colspan="4" class="empty-state">No teaching sessions assigned yet.</td></tr>'}</tbody>
      </table>
    </section>

    <section class="panel">
      <h3>Assigned Modules</h3>
      <div class="module-grid">
        ${modules.map((module) => `
          <article class="module-card">
            <strong>${module.code}</strong>
            <p>${module.name}</p>
            <span>${module.requiresLab ? 'Lab module' : 'General module'}</span>
          </article>
        `).join('')}
      </div>
    </section>

    ${defaultPanel('Lecturer Quick Tips', [
      'Keep module records updated before submitting room requests.',
      'Use notifications for schedule changes that impact students.',
      'Check module allocations weekly to avoid missed sessions.',
    ])}
  `
}

function studentOverviewView(user) {
  const upcoming = timetableRowsForRole(user)
  const weekdayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
  const defaultWeeklyRows = studentWeeklyTimetableRows(user)

  const weeklyTimetable = weekdayOrder
    .map((day) => {
      const sessions = upcoming.filter((row) => new Date(row.date).toLocaleDateString([], { weekday: 'short' }) === day)
      const defaultSession = defaultWeeklyRows.find((row) => row.day.startsWith(day))
      const displaySessions = sessions.length ? sessions : defaultSession ? [defaultSession] : []
      return `
        <article class="week-card">
          <div class="week-card-head">
            <strong>${day}</strong>
            <span>${displaySessions.length} session${displaySessions.length === 1 ? '' : 's'}</span>
          </div>
          <div class="week-card-body">
            ${displaySessions.length
              ? displaySessions
                  .map(
                    (row) => `
                      <div class="week-session">
                        <div class="week-time">${row.time || `${row.startTime} - ${row.endTime}`}</div>
                        <div class="week-info">
                          <strong>${row.courseCode}</strong>
                          <span>${row.courseName} · ${row.venueName}</span>
                        </div>
                      </div>
                    `,
                  )
                  .join('')
              : '<div class="empty-state">No classes scheduled.</div>'}
          </div>
        </article>
      `
    })
    .join('')

  const quotePool = [
    'Small steps every day build lasting success.',
    'Focus on progress, not perfection.',
    'Discipline today creates freedom tomorrow.',
    'Your timetable is a map — follow it with confidence.',
    'Stay consistent, even when the work feels heavy.',
    'Learning compounds when you show up every day.',
  ]
  const quoteIndex = Math.floor(Date.now() / 60000) % quotePool.length
  const liveQuote = quotePool[quoteIndex]
  const liveQuoteTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  const upcomingRows = upcoming.slice(0, 4)
    .map(
      (row) => `
      <article class="student-activity">
        <div class="student-date">${new Date(row.date).toLocaleDateString([], { month: 'short', day: '2-digit' })}</div>
        <div>
          <h4>${row.courseName}</h4>
          <p>${row.startTime} · ${row.venueName}</p>
        </div>
        <span class="status-badge">Confirmed</span>
      </article>
    `,
    )
    .join('')

  const timetableRows = studentWeeklyTimetableRows(user)
    .map(
      (row) => `
      <tr>
        <td>${row.day}</td>
        <td>${row.time}</td>
        <td>${row.courseCode}</td>
        <td>${row.courseName}</td>
        <td>${row.venueName}</td>
      </tr>
    `,
    )
    .join('')

  return `
    <section class="panel student-hero">
      <h2>Welcome back, ${user.name.split(' ')[0]}!</h2>
      <p>Here is what is happening on campus today.</p>
    </section>

    <section class="panel">
      <h3>Real-Time Quote</h3>
      <p class="small-note">A live motivational quote that updates automatically.</p>
      <article class="realtime-quote">
        <span>Updated ${liveQuoteTime}</span>
        <p>“${liveQuote}”</p>
      </article>
    </section>

    <section class="dashboard-grid student-grid">
      <section class="panel">
        <div class="section-header">
          <h3>Upcoming Activities</h3>
          <button class="text-btn" data-action="switch-tab" data-tab="notifications">View Notifications</button>
        </div>
        <div class="student-activities">${upcomingRows || '<p class="small-note">No upcoming activities available.</p>'}</div>
      </section>
      <section class="panel">
        <h3>Study Hub Status</h3>
        <div class="utilization-summary">
          <div class="util-stat"><strong>Main Library - Floor 2</strong><span class="util-percent">40% Full</span><div class="util-bar-mini"><div style="width: 40%"></div></div></div>
          <div class="util-stat"><strong>Student Union Lounge</strong><span class="util-percent">92% Full</span><div class="util-bar-mini"><div style="width: 92%"></div></div></div>
          <div class="util-stat"><strong>Science Pods</strong><span class="util-percent">15% Full</span><div class="util-bar-mini"><div style="width: 15%"></div></div></div>
        </div>
      </section>
    </section>

    <section class="panel">
      <h3>My Timetable</h3>
      <p class="small-note">System-generated weekly timetable from Monday to Friday.</p>
      <table class="data-table">
        <thead><tr><th>Day</th><th>Time</th><th>Module</th><th>Title</th><th>Venue</th></tr></thead>
        <tbody>${timetableRows || '<tr><td colspan="5">No timetable entries yet. Check back after allocations are published.</td></tr>'}</tbody>
      </table>
    </section>

    <section class="panel">
      <h3>Weekly Timetable</h3>
      <p class="small-note">A weekly view of your classes and activities.</p>
      <div class="week-grid">${weeklyTimetable}</div>
    </section>
  `
}

function overviewView(user) {
  if (user.role === 'Admin') {
    return adminOverviewView()
  }

  if (user.role === 'Scheduler') return schedulerOverviewView()
  if (user.role === 'Lecturer') return lecturerOverviewView(user)
  if (user.role === 'Student') return studentOverviewView(user)

  return statsCards()
}

function tabContent(user) {
  if (state.activeTab === 'overview') return overviewView(user)
  if (state.activeTab === 'venue') return venueTable()
  if (state.activeTab === 'users') return userTable()
  if (state.activeTab === 'allocations') return allocationsView(user)
  if (state.activeTab === 'report') return reportView()
  if (state.activeTab === 'conflicts') return conflictsView()
  if (state.activeTab === 'archives') return archivesView()
  if (state.activeTab === 'modules') return modulesView(user)
  if (state.activeTab === 'room-request') return roomRequestView(user)
  if (state.activeTab === 'notifications') return notificationsView(user)
  if (state.activeTab === 'settings') return settingsView(user)
  return overviewView(user)
}

function dashboardView() {
  const user = activeUser()
  return `
    <main class="page dashboard-page">
      <aside class="sidebar">
        <h2>Lab Connect</h2>
        <p>${user.name}</p>
        <p class="chip">${user.role}</p>
        <nav class="nav-list">${navView(user)}</nav>
        <button class="ghost" data-action="logout">Sign Out</button>
      </aside>
      <section class="workspace">
        <header class="workspace-header">
          <h1>Venue and Computer Lab Allocation System</h1>
          <p>Constraint-based scheduling with controlled, role-based access.</p>
        </header>
        ${state.alert ? `<div class="alert">${state.alert}</div>` : ''}
        ${tabContent(user)}
      </section>
    </main>
  `
}

function render() {
  app.innerHTML = state.route === 'login' ? loginView() : dashboardView()

  app.querySelectorAll('[data-filter]').forEach((el) => {
    if (el.tagName === 'SELECT' && el.dataset.filter) {
      const value = state.filters[el.dataset.filter]
      if (typeof value === 'string') {
        el.value = value
      }
    }
  })
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]')
  if (!target) return

  const { action } = target.dataset
  setAlert('')

  if (action === 'select-role') {
    state.selectedRole = target.dataset.role
    render()
    return
  }

  if (action === 'switch-tab') {
    state.activeTab = target.dataset.tab
    render()
    return
  }

  if (action === 'logout') {
    state.route = 'login'
    state.activeTab = 'overview'
    setAlert('Signed out successfully.')
    render()
    return
  }

  if (action === 'delete-venue') {
    const venueInUse = db.allocations.some((item) => item.venueId === target.dataset.id)
    if (venueInUse) {
      setAlert('Cannot delete venue: it is used by existing allocations.')
      render()
      return
    }
    db.venues = db.venues.filter((venue) => venue.id !== target.dataset.id)
    addLog('Venue Deleted', `Venue ${target.dataset.id} removed.`)
    setAlert('Venue removed.')
    render()
    return
  }

  if (action === 'delete-course') {
    const courseInUse = db.allocations.some((item) => item.courseId === target.dataset.id)
    if (courseInUse) {
      setAlert('Cannot delete course: it is already scheduled.')
      render()
      return
    }
    db.courses = db.courses.filter((course) => course.id !== target.dataset.id)
    addLog('Course Deleted', `Course ${target.dataset.id} removed.`)
    setAlert('Course removed.')
    render()
    return
  }

  if (action === 'delete-user') {
    if (target.dataset.id === state.activeUserId) {
      setAlert('Cannot delete currently logged-in account.')
      render()
      return
    }
    const lecturerInUse = db.allocations.some((item) => item.lecturerId === target.dataset.id)
    if (lecturerInUse) {
      setAlert('Cannot delete user: linked allocations exist.')
      render()
      return
    }
    db.users = db.users.filter((user) => user.id !== target.dataset.id)
    addLog('User Deleted', `User ${target.dataset.id} removed.`)
    setAlert('User removed.')
    render()
    return
  }

  if (action === 'export-backup') {
    const payload = JSON.stringify({ ...db, exportedAt: new Date().toISOString() }, null, 2)
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'allocation-system-backup.json'
    anchor.click()
    URL.revokeObjectURL(url)
    addLog('Backup Exported', 'System backup downloaded.')
    setAlert('Backup exported.')
    render()
    return
  }

  if (action === 'import-backup') {
    const backupInput = app.querySelector('#backup-input')
    backupInput.click()
    return
  }

  if (action === 'mark-notifications-read') {
    const user = activeUser()
    visibleNotificationsFor(user)
      .filter((item) => item.toRole === 'All' || item.toRole === user.role || item.toUserId === user.id)
      .forEach((item) => {
        if (!item.readByUserIds) {
          item.readByUserIds = []
        }
        if (!item.readByUserIds.includes(user.id)) {
          item.readByUserIds.push(user.id)
        }
      })
    setAlert('All notifications marked as read.')
    render()
    return
  }

  if (action === 'download-report-allocations') {
    const rows = enrichedAllocations().map((item) => [
      item.date,
      `${item.startTime}-${item.endTime}`,
      item.courseCode,
      item.courseName,
      item.venueName,
      item.lecturerName,
    ])
    downloadCsv('allocations-report.csv', ['Date', 'Time', 'Course Code', 'Course Name', 'Venue', 'Lecturer'], rows)
    addLog('Report Downloaded', 'Allocations CSV report downloaded.')
    setAlert('Allocations report downloaded.')
    render()
    return
  }

  if (action === 'download-report-users') {
    const rows = db.users.map((item) => [item.name, item.email, item.role])
    downloadCsv('users-report.csv', ['Name', 'Email', 'Role'], rows)
    addLog('Report Downloaded', 'Users CSV report downloaded.')
    setAlert('Users report downloaded.')
    render()
  }
})

app.addEventListener('change', (event) => {
  const target = event.target

  if (target.id === 'backup-input' && target.files?.length) {
    const file = target.files[0]
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (!data.venues || !data.courses || !data.users || !data.allocations) {
          throw new Error('Invalid file structure')
        }
        db.venues = data.venues
        db.courses = data.courses
        db.users = data.users
        db.allocations = data.allocations
        db.logs = data.logs || []
        db.notifications = data.notifications || []
        addLog('Backup Imported', 'System backup restored from file.')
        setAlert('Backup imported successfully.')
        render()
      } catch {
        setAlert('Import failed: invalid backup file.')
        render()
      }
    }
    reader.readAsText(file)
    return
  }

  if (target.dataset.filter) {
    state.filters[target.dataset.filter] = target.value
    render()
  }
})

app.addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.target
  const data = new FormData(form)
  setAlert('')

  if (form.id === 'login-form') {
    const username = String(data.get('username')).trim().toLowerCase()
    const password = String(data.get('password')).trim()
    if (!password) {
      setAlert('Password is required.')
      render()
      return
    }

    let user = db.users.find(
      (item) => item.role === state.selectedRole && (item.email.toLowerCase() === username || item.name.toLowerCase() === username),
    )

    if (!user) {
      user = {
        id: nextId('u', db.users),
        name: String(data.get('username')).trim() || `${state.selectedRole} User`,
        email: `${Date.now()}@prototype.local`,
        role: state.selectedRole,
        enrolledCourseIds: state.selectedRole === 'Student' ? db.courses.slice(0, 2).map((course) => course.id) : [],
        moduleIds: state.selectedRole === 'Lecturer' ? db.courses.slice(0, 2).map((course) => course.id) : [],
        password: password,
        settings: {
          emailNotifications: true,
          inAppNotifications: true,
          compactMode: false,
        },
      }
      db.users.push(user)
      addLog('User Auto-Provisioned', `Prototype account created for ${user.name} (${user.role}).`)
    }

    state.activeUserId = user.id
    state.route = 'dashboard'
    state.activeTab = roleTabs(user.role)[0]
    state.filters = { date: '', venueId: 'all', lecturerId: 'all', courseId: 'all', search: '' }
    setAlert('') 
    render()
    return
  }

  if (form.id === 'venue-form') {
    const venue = {
      id: nextId('v', db.venues),
      name: String(data.get('name')).trim(),
      type: String(data.get('type')),
      capacity: Number(data.get('capacity')),
      hasComputers: data.get('hasComputers') === 'on',
    }
    db.venues.push(venue)
    addLog('Venue Added', `${venue.name} (${venue.type}) capacity ${venue.capacity}.`)
    setAlert('Venue added successfully.')
    form.reset()
    render()
    return
  }

  if (form.id === 'course-form') {
    const course = {
      id: nextId('c', db.courses),
      code: String(data.get('code')).trim().toUpperCase(),
      name: String(data.get('name')).trim(),
      groupSize: Number(data.get('groupSize')),
      groupSection: String(data.get('groupSection')).trim().toUpperCase(),
      requiresLab: data.get('requiresLab') === 'on',
    }
    db.courses.push(course)
    addLog('Course Added', `${course.code} (${course.groupSection}) created.`)
    setAlert('Course added successfully.')
    form.reset()
    render()
    return
  }

  if (form.id === 'user-form') {
    const user = {
      id: nextId('u', db.users),
      name: String(data.get('name')).trim(),
      email: String(data.get('email')).trim().toLowerCase(),
      role: String(data.get('role')),
      enrolledCourseIds: [],
      moduleIds: String(data.get('role')) === 'Lecturer' ? db.courses.slice(0, 2).map((course) => course.id) : [],
      password: 'demo',
      settings: {
        emailNotifications: true,
        inAppNotifications: true,
        compactMode: false,
      },
    }
    db.users.push(user)
    addLog('User Added', `${user.name} added as ${user.role}.`)
    setAlert('User added successfully.')
    form.reset()
    render()
    return
  }

  if (form.id === 'notification-form') {
    const sender = activeUser()
    const recipient = String(data.get('recipient'))
    const title = String(data.get('title')).trim()
    const message = String(data.get('message')).trim()

    if (!title || !message || !recipient) {
      setAlert('Recipient, title, and message are required.')
      render()
      return
    }

    if (!['Admin', 'Scheduler', 'Lecturer'].includes(sender.role)) {
      setAlert('You are not allowed to send notifications.')
      render()
      return
    }

    if (recipient === 'all-users') {
      db.notifications.unshift({
        id: nextId('n', db.notifications),
        fromUserId: sender.id,
        toRole: 'All',
        toUserId: '',
        title,
        message,
        createdAt: new Date().toISOString(),
        readByUserIds: [],
      })
      addLog('Notification Sent', `${sender.name} sent notification to all users.`)
      setAlert('Notification sent to all users.')
    } else if (recipient.startsWith('role:')) {
      const role = recipient.replace('role:', '')
      db.notifications.unshift({
        id: nextId('n', db.notifications),
        fromUserId: sender.id,
        toRole: role,
        toUserId: '',
        title,
        message,
        createdAt: new Date().toISOString(),
        readByUserIds: [],
      })
      addLog('Notification Sent', `${sender.name} sent notification to role ${role}.`)
      setAlert(`Notification sent to all ${role.toLowerCase()}s.`)
    } else {
      const toUserId = recipient.replace('user:', '')
      db.notifications.unshift({
        id: nextId('n', db.notifications),
        fromUserId: sender.id,
        toRole: '',
        toUserId,
        title,
        message,
        createdAt: new Date().toISOString(),
        readByUserIds: [],
      })
      const receiver = getUser(toUserId)
      addLog('Notification Sent', `${sender.name} sent notification to ${receiver ? receiver.name : 'student'}.`)
      setAlert('Notification sent successfully.')
    }

    form.reset()
    render()
    return
  }

  if (form.id === 'room-request-form') {
    const user = activeUser()
    if (user.role !== 'Lecturer') {
      setAlert('Only lecturers can submit room requests.')
      render()
      return
    }

    const courseId = String(data.get('courseId'))
    const date = String(data.get('date'))
    const time = String(data.get('time'))
    const reason = String(data.get('reason')).trim()
    const course = getCourse(courseId)

    if (!courseId || !date || !time || !reason) {
      setAlert('All room request fields are required.')
      render()
      return
    }

    db.notifications.unshift({
      id: nextId('n', db.notifications),
      fromUserId: user.id,
      toRole: 'Scheduler',
      toUserId: '',
      title: `Room Request: ${course ? course.code : courseId}`,
      message: `${date} ${time} - ${reason}`,
      createdAt: new Date().toISOString(),
      readByUserIds: [],
    })

    addLog('Room Request Submitted', `${user.name} requested room for ${course ? course.code : courseId}.`)
    setAlert('Room request submitted to scheduler.')
    form.reset()
    render()
    return
  }

  if (form.id === 'settings-form') {
    const user = activeUser()
    user.settings = {
      emailNotifications: data.get('emailNotifications') === 'on',
      inAppNotifications: data.get('inAppNotifications') === 'on',
      compactMode: data.get('compactMode') === 'on',
    }
    addLog('Settings Updated', `${user.name} updated dashboard settings.`)
    setAlert('Settings saved successfully.')
    render()
    return
  }

  if (form.id === 'password-form') {
    const user = activeUser()
    const currentPassword = String(data.get('currentPassword')).trim()
    const newPassword = String(data.get('newPassword')).trim()
    const confirmPassword = String(data.get('confirmPassword')).trim()

    if (!currentPassword || !newPassword || !confirmPassword) {
      setAlert('All password fields are required.')
      render()
      return
    }

    if (currentPassword !== user.password) {
      setAlert('Current password is incorrect.')
      render()
      return
    }

    if (newPassword !== confirmPassword) {
      setAlert('New passwords do not match.')
      render()
      return
    }

    if (newPassword.length < 6) {
      setAlert('New password must be at least 6 characters long.')
      render()
      return
    }

    user.password = newPassword
    addLog('Password Changed', `${user.name} changed their password.`)
    setAlert('Password changed successfully.')
    form.reset()
    render()
    return
  }

  if (form.id === 'allocation-form') {
    const payload = {
      courseId: String(data.get('courseId')),
      venueId: String(data.get('venueId')),
      lecturerId: String(data.get('lecturerId')),
      date: String(data.get('date')),
      startTime: String(data.get('startTime')),
      endTime: String(data.get('endTime')),
    }

    const error = validateAllocation(payload)
    if (error) {
      setAlert(error)
      render()
      return
    }

    const allocation = {
      id: nextId('a', db.allocations),
      ...payload,
      createdBy: state.activeUserId,
      createdAt: new Date().toISOString(),
    }
    db.allocations.push(allocation)
    addLog('Allocation Created', `${payload.courseId} -> ${payload.venueId} on ${payload.date} ${payload.startTime}-${payload.endTime}.`)
    setAlert('Allocation created successfully.')
    form.reset()
    render()
  }
})

render()

setInterval(() => {
  const user = activeUser()
  if (state.route === 'dashboard' && user?.role === 'Student' && state.activeTab === 'overview') {
    render()
  }
}, 60000)
