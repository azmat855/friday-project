// React ke built-in hooks:
// useEffect -> side effects (API calls, timers, event listeners) chalane ke liye
// useMemo -> expensive filtering ko cache karne ke liye
// useRef -> DOM element ka direct reference rakhne ke liye (jaise notification menu)
// useState -> component ke andar data/state store aur update karne ke liye
import { useEffect, useMemo, useRef, useState } from 'react'
// lucide-react library se UI ke saare icons import ho rahe hain
import {
  Activity,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  UsersRound,
  X,
} from 'lucide-react'
// Backend Express API se baat karne wala helper function
import { apiRequest } from './api'

// Sidebar navigation ke saare pages ki list: [pageId, displayLabel, IconComponent]
const pages = [
  ['dashboard', 'Overview', LayoutDashboard],
  ['patients', 'Patients', UsersRound],
  ['appointments', 'Appointments', CalendarDays],
  ['doctors', 'Care team', Stethoscope],
  ['receptionists', 'Receptionists', UserCheck],
  ['departments', 'Departments', Activity],
  ['records', 'Medical records', ClipboardList],
  ['billing', 'Billing', CreditCard],
]

// Role-based access control (RBAC): har staff role ko kaunse pages dikhane hain
const access = {
  admin: pages.map(([id]) => id),
  doctor: ['dashboard', 'patients', 'appointments', 'doctors', 'departments', 'records'],
  receptionist: ['dashboard', 'patients', 'appointments', 'doctors', 'departments', 'billing'],
}

// Har page ke liye main heading aur chhota eyebrow label: [MainTitle, EyebrowText]
const titles = {
  dashboard: ['Overview', 'HOSPITAL OPERATIONS'],
  patients: ['Patients', 'PATIENT DIRECTORY'],
  appointments: ['Appointments', 'SCHEDULE & VISITS'],
  doctors: ['Care team', 'CLINICAL STAFF'],
  receptionists: ['Receptionists', 'FRONT DESK STAFF'],
  departments: ['Departments', 'HOSPITAL DIRECTORY'],
  records: ['Medical records', 'CLINICAL NOTES'],
  billing: ['Billing', 'REVENUE & PAYMENTS'],
}

// Har data page ke title ke neeche dikhne wali subtitle description
const descriptions = {
  patients: 'Keep patient contact details and demographics up to date.',
  appointments: 'Coordinate visits across clinicians and departments.',
  doctors: 'Manage clinician profiles and department assignments.',
  receptionists: 'Manage front-desk receptionist accounts and login access.',
  departments: 'Organize clinical services across the hospital.',
  records: 'Review diagnoses, treatments, and prescriptions.',
  billing: 'Track balances and record completed payments.',
}

// "Add ..." button aur modal header ke liye singular naam (jaise "Add patient", "Add clinician")
const singularLabel = {
  patients: 'patient',
  appointments: 'appointment',
  doctors: 'clinician',
  receptionists: 'receptionist',
  departments: 'department',
  records: 'record',
  billing: 'bill',
}

// Naam se avatar ke liye 2-letter initials banata hai (jaise "Ali Khan" -> "AK")
const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((v) => v[0])
    .join('')
    .toUpperCase() || 'MC'

// Number ko Pakistani Rupees format mein convert karta hai (jaise 1500 -> "Rs 1,500")
const money = (value) =>
  `Rs ${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(Number(value || 0))}`

// Aaj ki local date "YYYY-MM-DD" format mein return karta hai (appointments filter ke liye)
const todayString = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ISO date string ko readable format mein badalta hai (jaise "Dec 14, 2026")
// T12:00:00 isliye lagaya gaya hai taake timezone shift ki wajah se date ek din peeche na ho
const dateText = (value) =>
  value
    ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
        new Date(`${String(value).slice(0, 10)}T12:00:00`),
      )
    : '—'

// 24-hour time (jaise "14:30:00") ko 12-hour AM/PM format mein convert karta hai
const timeText = (value) => {
  if (!value) return '—'
  const [hours, minutes] = String(value).slice(0, 5).split(':').map(Number)
  const d = new Date()
  d.setHours(hours, minutes)
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(d)
}

// Root component: yeh decide karta hai ke user ko Loading screen, Login page, ya Workspace dikhana hai
export default function App() {
  // Browser refresh par login barqarar rakhne ke liye localStorage se JWT token read karte hain
  const [token, setToken] = useState(() => localStorage.getItem('hospital_token'))
  // Logged-in staff user ka object (id, name, email, role)
  const [user, setUser] = useState(null)
  // Agar token pehle se maujood hai to shuru mein session verify hone tak loading state true rakhte hain
  const [checking, setChecking] = useState(() => Boolean(localStorage.getItem('hospital_token')))

  // Jab bhi token change ho (ya app mount ho aur token ho), backend se verify karte hain ke token valid hai ya nahi
  useEffect(() => {
    if (!token) return undefined
    // active flag cleanup ke liye hai taake unmount ke baad stale response setState na kare
    let active = true
    apiRequest('/auth/me', { token })
      .then(({ user: u }) => {
        if (active) setUser(u)
      })
      .catch(() => {
        // Agar token invalid ya expire ho gaya to storage se hata kar user ko logout kar dete hain
        localStorage.removeItem('hospital_token')
        if (active) setToken(null)
      })
      .finally(() => {
        if (active) setChecking(false)
      })
    return () => {
      active = false
    }
  }, [token])

  // Jab tak stored token verify ho raha ho, loading indicator dikhao
  if (token && !user && checking) {
    return (
      <div className="session-loading">
        <Activity className="spin" size={21} /> Checking staff session...
      </div>
    )
  }

  // Agar token ya user data nahi hai to Login screen render karo
  if (!token || !user) {
    return (
      <Login
        onLogin={(result) => {
          localStorage.setItem('hospital_token', result.token)
          setToken(result.token)
          setUser(result.user)
        }}
      />
    )
  }

  // Authenticated user ke liye main Workspace render karo aur sign-out handler pass karo
  return (
    <Workspace
      token={token}
      user={user}
      onSignOut={() => {
        localStorage.removeItem('hospital_token')
        setToken(null)
        setUser(null)
      }}
    />
  )
}

// Staff Login screen component
function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  // Form submit hote waqt button disable karne aur "Connecting..." dikhane ke liye
  const [busy, setBusy] = useState(false)

  // Login form submit handler: POST /api/auth/login call karta hai
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      onLogin(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login-page">
      {/* Left side: branding aur hero messaging panel */}
      <section className="login-art">
        <div className="login-art__topline">
          <span className="brand-mark">
            <Activity size={18} />
          </span>{' '}
          MERIDIAN <i>/</i> CARE OPERATIONS
        </div>
        <div className="login-art__copy">
          <p className="eyebrow eyebrow--light">CONNECTED CARE, CLEARLY RUN</p>
          <h1>Better care starts with a clearer picture.</h1>
          <p>One calm workspace for the people, appointments and details that keep care moving.</p>
        </div>
        <div className="login-art__bottom">
          <span>
            <ShieldCheck size={15} /> Staff access only
          </span>
          <span>EST. 2026</span>
        </div>
      </section>
      {/* Right side: actual email/password login form */}
      <section className="login-panel">
        <div className="login-panel__mobile-brand">
          <span className="brand-mark">
            <Activity size={17} />
          </span>{' '}
          MERIDIAN CARE
        </div>
        <div className="login-form-wrap">
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Sign in to your workspace</h2>
          <p className="muted-copy">Use your hospital staff account to continue.</p>
          <form className="login-form" onSubmit={submit}>
            <label>
              Email address
              <input
                type="email"
                autoComplete="username"
                placeholder="name@hospital.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button className="button button--primary button--wide" disabled={busy}>
              {busy ? 'Connecting...' : 'Sign in'} <ArrowUpRight size={16} />
            </button>
          </form>
          <p className="login-footnote">
            <ShieldCheck size={14} /> Protected staff workspace
          </p>
        </div>
      </section>
    </main>
  )
}

// Main authenticated application shell: sidebar, topbar, active page data, modals aur notifications manage karta hai
function Workspace({ token, user, onSignOut }) {
  // Active tab/page state (default: 'dashboard')
  const [page, setPage] = useState('dashboard')
  // Table pages ke rows (patients, appointments, doctors, etc.)
  const [rows, setRows] = useState([])
  // Dashboard KPI counts aur billing total
  const [metrics, setMetrics] = useState(null)
  // Aaj ki appointments ki list (dashboard aur sidebar badge ke liye)
  const [todayAppointments, setTodayAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Current view mein live search filter text
  const [search, setSearch] = useState('')
  // Jab bhi data create/update/delete hota hai to revision +1 karke data dobara fetch karwate hain
  const [revision, setRevision] = useState(0)
  // Mobile screen par sidebar drawer open/close state
  const [mobileNav, setMobileNav] = useState(false)
  // Add/Edit modal state: null ya { page, item } (agar item null ho to Create mode, warna Edit mode)
  const [modal, setModal] = useState(null)
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)
  // Bottom-right confirmation message (e.g. "Record saved")
  const [toast, setToast] = useState('')
  // Modal dropdowns ke liye reference lists (patients, doctors, departments, appointments)
  const [refs, setRefs] = useState({ patients: [], doctors: [], departments: [], appointments: [] })
  const [notifications, setNotifications] = useState([])
  const [notificationOpen, setNotificationOpen] = useState(false)
  // Padhi hui notifications ki IDs browser ke localStorage mein save rakhte hain
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('read_notification_ids') || '[]')
    } catch {
      return []
    }
  })
  // Notification dropdown container ka ref (outside click detect karne ke liye)
  const notificationRef = useRef(null)

  // Current user ke role ke mutabiq allowed pages aur current page ka title/eyebrow
  const permitted = access[user.role] || access.receptionist
  const [pageTitle, eyebrow] = titles[page]

  // Active page ya revision change hone par relevant API se data load karte hain
  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        if (page === 'dashboard') {
          // Dashboard ke liye metrics aur aaj ki appointments dono parallel mein fetch karte hain
          const [data, appointments] = await Promise.all([
            apiRequest('/dashboard', { token }),
            apiRequest(`/appointments?date=${todayString()}`, { token }),
          ])
          if (active) {
            setMetrics(data)
            setTodayAppointments(appointments)
          }
        } else {
          // Backend route '/medical-records' hai jabke frontend page state 'records' hai
          const data = await apiRequest(page === 'records' ? '/medical-records' : `/${page}`, { token })
          if (active) setRows(data)
        }
      } catch (e) {
        if (active) setError(e.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [page, revision, token])

  // Notifications fetch karte hain aur har 60 seconds mein auto-refresh (polling) karte hain
  useEffect(() => {
    let active = true
    async function loadNotifications() {
      try {
        const data = await apiRequest('/dashboard/notifications', { token })
        if (active) setNotifications(data.notifications || [])
      } catch {
        if (active) setNotifications([])
      }
    }
    loadNotifications()
    const timer = setInterval(loadNotifications, 60000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [token, revision])

  // Notification menu khula ho to bahar click karne ya Escape dabane par band kar dete hain
  useEffect(() => {
    if (!notificationOpen) return undefined
    function handleOutside(event) {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationOpen(false)
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setNotificationOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [notificationOpen])

  // Toast message 2.6 seconds baad khud gayab karne ka timer
  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(timer)
  }, [toast])

  // Jab Add/Edit modal khulta hai to us form ke <select> dropdowns ke liye zaroori lists fetch karte hain
  useEffect(() => {
    if (!modal) return undefined
    const needed =
      modal.page === 'appointments'
        ? ['patients', 'doctors']
        : modal.page === 'records'
          ? ['patients', 'doctors']
          : modal.page === 'billing'
            ? ['patients', 'appointments']
            : modal.page === 'doctors'
              ? ['departments']
              : []
    if (!needed.length) return undefined
    let active = true
    Promise.all(
      needed.map(async (key) => {
        try {
          return [key, await apiRequest(`/${key}`, { token })]
        } catch {
          return [key, []]
        }
      }),
    ).then((entries) => {
      // Nayi lists ko existing refs object mein merge karte hain
      if (active) setRefs((current) => ({ ...current, ...Object.fromEntries(entries) }))
    })
    return () => {
      active = false
    }
  }, [modal, token])

  // Search query ke mutabiq table rows filter karte hain (nested prescriptions array bhi search hoti hai)
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((row) =>
      Object.values(row).some((val) => {
        if (Array.isArray(val)) return JSON.stringify(val).toLowerCase().includes(q)
        return String(val ?? '').toLowerCase().includes(q)
      }),
    )
  }, [rows, search])

  // Unread notifications ki ginti bell badge ke liye
  const unread = notifications.filter((n) => !readIds.includes(n.id)).length

  // Page switch karne ka helper: role check karta hai aur search/error/mobile drawer reset karta hai
  function navigate(next) {
    if (permitted.includes(next)) {
      setPage(next)
      setSearch('')
      setError('')
      setMobileNav(false)
    }
  }

  // Modal kholne se pehle purani modal error saaf karte hain
  function openModal(nextModal) {
    setModalError('')
    setModal(nextModal)
  }

  // Saari current notifications ko read mark karke localStorage mein save karta hai
  function markRead() {
    const ids = [...new Set([...readIds, ...notifications.map((n) => n.id)])]
    setReadIds(ids)
    localStorage.setItem('read_notification_ids', JSON.stringify(ids))
  }

  // Modal form submit: HTML inputs ko backend ke expected JSON format mein convert karke POST/PUT bhejta hai
  async function saveForm(e) {
    e.preventDefault()
    setSaving(true)
    setModalError('')
    // Uncontrolled form fields se values nikal kar plain object banate hain
    const form = Object.fromEntries(new FormData(e.currentTarget).entries())

    // Foreign key IDs ko string se Number (ya khaali hone par null) mein convert karte hain
    for (const k of ['patient_id', 'doctor_id', 'department_id', 'appointment_id']) {
      if (form[k] !== undefined) {
        form[k] = form[k] === '' ? null : Number(form[k])
      }
    }
    // Optional numeric fields: khaali chhorne par null bhejte hain taake backend 0 na samjhe
    for (const k of ['age', 'consultation_fee']) {
      if (form[k] !== undefined) {
        form[k] = form[k] === '' ? null : Number(form[k])
      }
    }
    if (form.amount !== undefined) {
      form.amount = form.amount === '' ? '' : Number(form.amount)
    }

    // Medical record ke liye flat medicine/dosage/duration fields ko backend ke prescriptions array mein wrap karte hain
    if (modal.page === 'records') {
      form.prescriptions = form.medicine?.trim()
        ? [
            {
              medicine: form.medicine.trim(),
              dosage: form.dosage?.trim() || null,
              duration: form.duration?.trim() || null,
            },
          ]
        : []
      delete form.medicine
      delete form.dosage
      delete form.duration
    }

    try {
      const base = modal.page === 'records' ? 'medical-records' : modal.page
      // Agar modal.item maujood hai to PUT (edit), warna POST (new record)
      await apiRequest(`/${base}${modal.item ? `/${modal.item.id}` : ''}`, {
        method: modal.item ? 'PUT' : 'POST',
        token,
        body: JSON.stringify(form),
      })
      setModal(null)
      setToast('Record saved')
      setRevision((v) => v + 1)
    } catch (err) {
      setModalError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Record delete karne ka handler (confirmation dialog ke baad DELETE request bhejta hai)
  async function remove(item) {
    const label = item.name || item.doctor_name || `#${item.id}`
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return
    setError('')
    try {
      await apiRequest(`/${page}/${item.id}`, { method: 'DELETE', token })
      setToast('Record deleted')
      setRevision((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  // Appointment ka status ('completed' ya 'cancelled') update karne ka handler
  async function status(item, nextStatus) {
    setError('')
    try {
      await apiRequest(`/appointments/${item.id}/status`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status: nextStatus }),
      })
      setToast(`Appointment marked ${nextStatus}`)
      setRevision((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  // Billing entry ko 'paid' mark karne ka handler
  async function paid(item) {
    setError('')
    try {
      await apiRequest(`/billing/${item.id}/pay`, { method: 'PATCH', token })
      setToast('Payment recorded')
      setRevision((v) => v + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  // Current page aur user role ke mutabiq "Add ..." button dikhana hai ya nahi
  const mayAdd =
    (page === 'patients' && ['admin', 'receptionist'].includes(user.role)) ||
    (page === 'appointments' && ['admin', 'doctor', 'receptionist'].includes(user.role)) ||
    (page === 'departments' && user.role === 'admin') ||
    (page === 'doctors' && user.role === 'admin') ||
    (page === 'receptionists' && user.role === 'admin') ||
    (page === 'billing' && ['admin', 'receptionist'].includes(user.role)) ||
    (page === 'records' && ['admin', 'doctor'].includes(user.role))

  return (
    <div className="app-shell">
      {/* Mobile drawer open hone par peeche dark overlay, click karne par sidebar band hota hai */}
      {mobileNav && (
        <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />
      )}
      {/* Left fixed navigation sidebar */}
      <aside className={`sidebar ${mobileNav ? 'sidebar--open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Activity size={18} />
          </span>
          <span>
            <strong>MERIDIAN</strong>
            <small>CARE OPERATIONS</small>
          </span>
          <button
            className="icon-button sidebar-close"
            aria-label="Close navigation"
            onClick={() => setMobileNav(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="facility-switcher">
          <span className="facility-dot" />
          <span>
            <b>Meridian General</b>
            <small>Central campus</small>
          </span>
          <ChevronDown size={15} />
        </div>

        <p className="nav-caption">WORKSPACE</p>
        {/* Sirf permitted pages hi sidebar mein render hotay hain */}
        <nav className="main-nav" aria-label="Main navigation">
          {pages
            .filter(([id]) => permitted.includes(id))
            .map(([id, label, Icon]) => (
              <button
                key={id}
                className={`nav-item ${page === id ? 'nav-item--active' : ''}`}
                onClick={() => navigate(id)}
              >
                <Icon size={18} />
                <span>{label}</span>
                {id === 'appointments' && page === 'dashboard' && todayAppointments.length > 0 && (
                  <span className="nav-count">{todayAppointments.length}</span>
                )}
              </button>
            ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-icon">
              <ShieldCheck size={16} />
            </span>
            <span>
              <b>Care, in sync.</b>
              <small>Staff workspace</small>
            </span>
          </div>
          <div className="profile-row">
            <span className="avatar avatar--profile">{initials(user.name)}</span>
            <span className="profile-copy">
              <b>{user.name}</b>
              <small>{user.role}</small>
            </span>
            <button className="icon-button profile-logout" aria-label="Sign out" onClick={onSignOut}>
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Right side main content area */}
      <main className="main-panel">
        {/* Sticky top header: breadcrumbs, search bar, notifications, date aur user info */}
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}>
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{pageTitle}</b>
          </div>

          <div className="topbar-actions">
            {/* Search box sirf data table pages par dikhta hai, dashboard par nahi */}
            {page !== 'dashboard' && (
              <label className="global-search">
                <Search size={15} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${pageTitle.toLowerCase()}...`}
                  aria-label="Search current view"
                />
              </label>
            )}
            {/* Notification bell aur dropdown menu */}
            <div className="notification-wrap" ref={notificationRef}>
              <button
                className="icon-button notification-button"
                aria-label="Notifications"
                aria-expanded={notificationOpen}
                onClick={() => setNotificationOpen((v) => !v)}
              >
                <Bell size={17} />
                {unread > 0 && <i>{unread > 9 ? '9+' : unread}</i>}
              </button>
              {notificationOpen && (
                <div className="notification-menu">
                  <div className="notification-menu__header">
                    <div>
                      <p>NOTIFICATIONS</p>
                      <b>
                        {notifications.length
                          ? `${notifications.length} active update${notifications.length === 1 ? '' : 's'}`
                          : 'All caught up'}
                      </b>
                    </div>
                    {notifications.length > 0 && (
                      <button type="button" onClick={markRead}>
                        Mark read
                      </button>
                    )}
                  </div>
                  <div className="notification-menu__list">
                    {notifications.length ? (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          className={`notification-item ${readIds.includes(n.id) ? '' : 'notification-item--unread'}`}
                          onClick={() => {
                            const next = [...new Set([...readIds, n.id])]
                            setReadIds(next)
                            localStorage.setItem('read_notification_ids', JSON.stringify(next))
                            setNotificationOpen(false)
                            navigate(n.target)
                          }}
                        >
                          <span className={`notification-item__icon notification-item__icon--${n.type}`}>
                            {n.type === 'billing' ? <CreditCard size={16} /> : <CalendarDays size={16} />}
                          </span>
                          <span>
                            <b>{n.title}</b>
                            <small>{n.message}</small>
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="notification-empty">
                        <Check size={17} />
                        <span>No new notifications</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <span className="topbar-date">
              {new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}
            </span>
          </div>

          <div className="topbar-user">
            <span>{user.name}</span>
            <span className="role-badge">{user.role}</span>
            <button className="icon-button" aria-label="Logout" title="Logout" onClick={onSignOut}>
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Page body: dashboard ya selected resource ka table page */}
        <div className="content-wrap">
          {page === 'dashboard' ? (
            <Dashboard
              metrics={metrics}
              appointments={todayAppointments}
              loading={loading}
              error={error}
              permitted={permitted}
              onNavigate={navigate}
            />
          ) : (
            <section className="data-page">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">{eyebrow}</p>
                  <h1>{pageTitle}</h1>
                  <p className="page-subtitle">{descriptions[page]}</p>
                </div>
                {mayAdd && (
                  <button className="button button--primary" onClick={() => openModal({ page, item: null })}>
                    <Plus size={16} /> Add {singularLabel[page]}
                  </button>
                )}
              </div>

              <div className="data-toolbar">
                <span className="record-count">
                  <i className="record-count__dot" />{' '}
                  {loading ? 'Updating records...' : `${visible.length} ${visible.length === 1 ? 'record' : 'records'}`}
                </span>
                <button
                  type="button"
                  className="button button--quiet btn-small"
                  onClick={() => setRevision((v) => v + 1)}
                >
                  <Activity size={14} /> Refresh
                </button>
              </div>

              {error && (
                <div className="error-banner" role="alert">
                  <span>{error}</span>
                  <button className="icon-button" aria-label="Dismiss error" onClick={() => setError('')}>
                    <X size={15} />
                  </button>
                </div>
              )}

              <Table
                page={page}
                rows={visible}
                loading={loading}
                status={status}
                paid={paid}
                edit={(item) => openModal({ page, item })}
                remove={remove}
                role={user.role}
              />
            </section>
          )}
        </div>
      </main>

      {/* Add/Edit modal sirf tab render hota hai jab modal state set ho */}
      {modal && (
        <FormModal
          modal={modal}
          refs={refs}
          saving={saving}
          modalError={modalError}
          close={() => setModal(null)}
          submit={saveForm}
        />
      )}

      {/* Success feedback toast */}
      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  )
}

// Dashboard overview screen: 4 KPI cards, aaj ki appointments aur quick navigation links
function Dashboard({ metrics, appointments, loading, error, permitted, onNavigate }) {
  // Summary cards ka config: [label, value, IconComponent, colorTheme]
  const cards = [
    ['Registered patients', metrics?.total_patients, UsersRound, 'mint'],
    ['Care team', metrics?.total_doctors, Stethoscope, 'peach'],
    ["Today's appointments", metrics?.today_appointments, CalendarDays, 'blue'],
    ['Outstanding billing', money(metrics?.pending_billing_amount), CreditCard, 'yellow'],
  ]

  // Quick access shortcuts ko user ke permitted pages ke mutabiq filter karte hain
  const quickLinks = [
    ['patients', 'Patient directory', 'Review and register patients', UsersRound, 'green'],
    ['appointments', 'Appointment book', 'Manage today’s daily schedule', CalendarDays, 'coral'],
    ['records', 'Medical records', 'Review diagnoses and prescriptions', ClipboardList, 'blue'],
    ['billing', 'Billing overview', 'Track pending invoices and payments', CreditCard, 'yellow'],
  ].filter(([id]) => permitted.includes(id))

  return (
    <section>
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">HOSPITAL OPERATIONS</p>
          <h1>
            Good care, <em>well coordinated.</em>
          </h1>
          <p className="page-subtitle">A live view of operations across your hospital.</p>
        </div>
        <div className="date-chip">
          <CalendarDays size={15} />{' '}
          {new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date())}
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* Top 4 metric cards */}
      <div className="metric-grid">
        {cards.map(([label, val, Icon, tone]) => (
          <article key={label} className={`metric-card metric-card--${tone}`}>
            <div className="metric-card__top">
              <span className="metric-icon">
                <Icon size={18} />
              </span>
              <span className="metric-trend">
                <ArrowUpRight size={13} /> LIVE
              </span>
            </div>
            <p className="metric-label">{label}</p>
            <strong className="metric-value">{loading ? '—' : val ?? '—'}</strong>
          </article>
        ))}
      </div>

      {/* Neeche 2-column grid: left par aaj ka schedule, right par quick links */}
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">LIVE SCHEDULE</p>
              <h2>Today&apos;s appointments</h2>
            </div>
            <button type="button" className="text-button" onClick={() => onNavigate('appointments')}>
              Full schedule <ArrowUpRight size={14} />
            </button>
          </div>
          {loading ? (
            <div className="empty-state">
              <p>Loading today&apos;s schedule...</p>
            </div>
          ) : appointments.length ? (
            <div className="schedule-list">
              {/* Overview par max 6 upcoming/today appointments dikhate hain */}
              {appointments.slice(0, 6).map((a) => (
                <div className="schedule-row" key={a.id}>
                  <div className="schedule-time">
                    <b>{timeText(a.appointment_time)}</b>
                    <span>TODAY</span>
                  </div>
                  <div className="schedule-person">
                    <b>{a.patient_name}</b>
                    <span>{a.reason || 'General consultation'}</span>
                  </div>
                  <div className="schedule-doctor">
                    <span>CLINICIAN</span>
                    <b>{a.doctor_name}</b>
                  </div>
                  <span className={`status-badge status-badge--${a.status}`}>
                    <i /> {a.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No appointments today</h3>
              <p>Visits scheduled for today will appear here.</p>
            </div>
          )}
        </section>

        <aside className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">QUICK ACCESS</p>
              <h2>Care at a glance</h2>
            </div>
          </div>
          <div className="quick-links">
            {quickLinks.map(([id, title, copy, Icon, tone]) => (
              <button key={id} type="button" className="quick-link" onClick={() => onNavigate(id)}>
                <span className={`quick-link__icon quick-link__icon--${tone}`}>
                  <Icon size={16} />
                </span>
                <span>
                  <b>{title}</b>
                  <small>{copy}</small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  )
}

// Reusable data table: har entity (patients, appointments, doctors, etc.) ke liye columns aur actions render karta hai
function Table({ page, rows, loading, status, paid, edit, remove, role }) {
  if (loading) {
    return (
      <div className="table-panel">
        <div className="empty-state">
          <h3>Loading records...</h3>
        </div>
      </div>
    )
  }

  if (!rows.length) {
    return (
      <div className="table-panel">
        <div className="empty-state">
          <h3>Nothing here yet</h3>
          <p>No matching records found. Add a record to get started.</p>
        </div>
      </div>
    )
  }

  // Har page ke liye table columns ka mapping: [rowFieldKey, columnHeaderLabel]
  const columns = {
    patients: [
      ['name', 'Name'],
      ['age', 'Age'],
      ['phone', 'Phone'],
      ['gender', 'Gender'],
      ['blood_group', 'Blood group'],
      ['address', 'Address'],
    ],
    appointments: [
      ['appointment_date', 'Date'],
      ['appointment_time', 'Time'],
      ['patient_name', 'Patient'],
      ['doctor_name', 'Clinician'],
      ['reason', 'Reason'],
      ['status', 'Status'],
    ],
    doctors: [
      ['doctor_name', 'Name'],
      ['specialization', 'Specialty'],
      ['department_name', 'Department'],
      ['phone', 'Phone'],
      ['consultation_fee', 'Consultation fee'],
      ['email', 'Email'],
    ],
    receptionists: [
      ['name', 'Name'],
      ['email', 'Email'],
      ['role', 'Role'],
      ['created_at', 'Created'],
    ],
    departments: [
      ['name', 'Name'],
      ['description', 'Description'],
    ],
    records: [
      ['patient_name', 'Patient'],
      ['diagnosis', 'Diagnosis'],
      ['doctor_name', 'Clinician'],
      ['treatment', 'Treatment'],
      ['prescriptions', 'Prescriptions'],
      ['created_at', 'Created'],
    ],
    billing: [
      ['patient_name', 'Patient'],
      ['amount', 'Amount'],
      ['status', 'Status'],
      ['created_at', 'Created'],
    ],
  }

  // Agar page columns map mein na ho to fallback ke taur par row ke pehle 6 keys use karta hai
  const keys =
    columns[page] ||
    Object.keys(rows[0])
      .slice(0, 6)
      .map((k) => [k, k.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())])

  // Edit/Delete buttons sirf un pages aur roles ke liye dikhte hain jinki backend routes allow karti hain
  const canEdit =
    (page === 'patients' && ['admin', 'receptionist'].includes(role)) ||
    (page === 'departments' && role === 'admin') ||
    (page === 'doctors' && role === 'admin') ||
    (page === 'receptionists' && role === 'admin')

  // Agar koi bhi action available na ho to Actions column header hi hide kar dete hain
  const hasActions = canEdit || page === 'appointments' || page === 'billing'

  return (
    <div className="table-panel">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {keys.map(([, label]) => (
                <th key={label}>{label}</th>
              ))}
              {hasActions && <th className="actions-heading">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {keys.map(([key]) => (
                  <td key={key}>
                    {/* Field type ke hisaab se cell formatting (badge, prescriptions pills, currency, date, time) */}
                    {key === 'status' ? (
                      <span className={`status-badge status-badge--${row[key]}`}>
                        <i /> {row[key]}
                      </span>
                    ) : key === 'prescriptions' ? (
                      Array.isArray(row.prescriptions) && row.prescriptions.length ? (
                        row.prescriptions.map((rx) => (
                          <span key={rx.id || rx.medicine} className="rx-pill">
                            {rx.medicine}
                            {rx.dosage ? ` · ${rx.dosage}` : ''}
                            {rx.duration ? ` (${rx.duration})` : ''}
                          </span>
                        ))
                      ) : (
                        '—'
                      )
                    ) : key === 'amount' || key === 'consultation_fee' ? (
                      money(row[key])
                    ) : key === 'appointment_date' || key === 'created_at' ? (
                      dateText(row[key])
                    ) : key === 'appointment_time' ? (
                      timeText(row[key])
                    ) : (
                      row[key] ?? '—'
                    )}
                  </td>
                ))}
                {hasActions && (
                  <td>
                    <div className="table-actions">
                      {/* Scheduled appointments ke liye Complete / Cancel buttons */}
                      {page === 'appointments' && row.status === 'scheduled' && (
                        <>
                          <button
                            className="btn-secondary btn-small"
                            title="Mark appointment complete"
                            onClick={() => status(row, 'completed')}
                          >
                            <Check size={14} /> Complete
                          </button>
                          <button
                            className="btn-danger btn-small"
                            title="Cancel appointment"
                            onClick={() => status(row, 'cancelled')}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {/* Pending bills ke liye Mark paid button */}
                      {page === 'billing' && row.status === 'pending' && (
                        <button className="btn-secondary btn-small" title="Mark bill paid" onClick={() => paid(row)}>
                          <Check size={14} /> Mark paid
                        </button>
                      )}
                      {canEdit && (
                        <>
                          <button className="icon-button" title="Edit" aria-label="Edit" onClick={() => edit(row)}>
                            <Settings2 size={15} />
                          </button>
                          <button
                            className="icon-button icon-button-danger"
                            title="Delete"
                            aria-label="Delete"
                            onClick={() => remove(row)}
                          >
                            <X size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Reusable Add/Edit modal dialog: fieldDefs ke mutabiq har resource ka form dynamically banata hai
function FormModal({ modal, refs, saving, modalError, close, submit }) {
  const { page, item } = modal

  // Escape key dabane par modal band karne ka listener
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [close])

  // Har page ke form fields ki configuration (type, options, source, required, createOnly, wide)
  const fieldDefs = {
    patients: [
      { name: 'name', label: 'Full name', required: true },
      { name: 'age', label: 'Age', type: 'number', min: '0', step: '1' },
      { name: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'blood_group', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      { name: 'address', label: 'Address', type: 'textarea', wide: true },
    ],
    appointments: [
      { name: 'patient_id', label: 'Patient', type: 'select', source: 'patients', required: true },
      { name: 'doctor_id', label: 'Clinician', type: 'select', source: 'doctors', required: true },
      { name: 'appointment_date', label: 'Date', type: 'date', required: true },
      { name: 'appointment_time', label: 'Time', type: 'time', required: true },
      { name: 'reason', label: 'Reason for visit', type: 'textarea', wide: true },
    ],
    departments: [
      { name: 'name', label: 'Department name', required: true, wide: true },
      { name: 'description', label: 'Description', type: 'textarea', wide: true },
    ],
    doctors: [
      { name: 'name', label: 'Full name', required: true },
      { name: 'email', label: 'Work email', type: 'email', required: true },
      // Password sirf naya doctor banate waqt chahiye hota hai, edit karte waqt hide ho jata hai
      { name: 'password', label: 'Temporary password', type: 'password', required: true, createOnly: true },
      { name: 'department_id', label: 'Department', type: 'select', source: 'departments', required: true },
      { name: 'specialization', label: 'Specialty', required: true },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'consultation_fee', label: 'Consultation fee (Rs)', type: 'number', min: '0', step: '0.01' },
    ],
    receptionists: [
      { name: 'name', label: 'Full name', required: true },
      { name: 'email', label: 'Work email', type: 'email', required: true },
      // Password sirf naya receptionist banate waqt chahiye hota hai, edit karte waqt hide ho jata hai
      { name: 'password', label: 'Temporary password', type: 'password', required: true, createOnly: true },
    ],
    billing: [
      { name: 'patient_id', label: 'Patient', type: 'select', source: 'patients', required: true },
      { name: 'appointment_id', label: 'Related appointment (optional)', type: 'select', source: 'appointments', optional: true },
      { name: 'amount', label: 'Amount (Rs)', type: 'number', min: '0', step: '0.01', required: true },
    ],
    records: [
      { name: 'patient_id', label: 'Patient', type: 'select', source: 'patients', required: true },
      { name: 'doctor_id', label: 'Clinician', type: 'select', source: 'doctors', required: true },
      { name: 'diagnosis', label: 'Diagnosis', required: true, wide: true },
      { name: 'treatment', label: 'Treatment notes', type: 'textarea', wide: true },
      { name: 'medicine', label: 'Prescription medicine' },
      { name: 'dosage', label: 'Dosage' },
      { name: 'duration', label: 'Duration' },
    ],
  }

  // Edit mode (item truthy) mein createOnly fields (jaise doctor password) filter out kar dete hain
  const activeFields = (fieldDefs[page] || []).filter((f) => !(item && f.createOnly))
  // Doctors API 'doctor_name' return karti hai jabke form field 'name' hai, isliye dono fallback handle kiye
  const initialValues = item ? { ...item, name: item.name || item.doctor_name || '' } : {}

  return (
    // Backdrop par click karne se modal band hota hai (andar click karne par nahi)
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-header">
          <h2 id="modal-title">
            {item ? 'Edit' : 'Add'} {singularLabel[page] || page}
          </h2>
          <button type="button" className="icon-button" aria-label="Close modal" onClick={close}>
            <X size={18} />
          </button>
        </header>
        <form onSubmit={submit}>
          {modalError && (
            <div className="form-error" role="alert" style={{ marginBottom: 14 }}>
              {modalError}
            </div>
          )}
          <div className="form-grid">
            {activeFields.map((field) => {
              const rawDefault = initialValues[field.name] ?? ''
              // HTML <input type="date"> sirf YYYY-MM-DD format accept karta hai
              const defaultVal =
                field.type === 'date' && rawDefault ? String(rawDefault).slice(0, 10) : rawDefault

              let options = field.options || refs[field.source] || []
              // Agar DB mein koi purani custom string value ho jo static options mein na ho to use bhi list mein shaamil karo
              if (field.options && rawDefault && !field.options.includes(rawDefault)) {
                options = [rawDefault, ...field.options]
              }

              return (
                <label key={field.name} className={`form-field ${field.wide ? 'form-field--wide' : ''}`}>
                  {field.label}
                  {field.type === 'select' ? (
                    <select name={field.name} defaultValue={defaultVal} required={field.required}>
                      <option value="">{field.optional ? 'None' : `Select ${field.label.toLowerCase()}`}</option>
                      {options.map((o) => {
                        if (typeof o === 'string') {
                          return (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          )
                        }
                        const label =
                          field.source === 'appointments'
                            ? `${o.patient_name} · ${dateText(o.appointment_date)} ${timeText(o.appointment_time)}`
                            : o.doctor_name || o.name || o.id
                        return (
                          <option key={o.id} value={o.id}>
                            {label}
                          </option>
                        )
                      })}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea name={field.name} defaultValue={defaultVal} required={field.required} />
                  ) : (
                    <input
                      name={field.name}
                      type={field.type || 'text'}
                      defaultValue={defaultVal}
                      min={field.min}
                      step={field.step}
                      required={field.required}
                    />
                  )}
                </label>
              )
            })}
          </div>
          <div className="modal-actions">
            <button type="button" className="button button--quiet" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="button button--primary" disabled={saving}>
              {saving ? 'Saving...' : item ? 'Save changes' : 'Create record'} <ArrowUpRight size={15} />
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
