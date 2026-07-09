export const cx = (...xs) => xs.filter(Boolean).join(' ')

// UUID v4 (compatible con las columnas uuid de Supabase)
export const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
      })

// ---------- Fechas (locales, sin desfase UTC) ----------
export const toISO = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const todayISO = () => toISO(new Date())

export const parseDate = (iso) => {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDaysISO = (days, from = new Date()) => {
  const d = new Date(from)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

export const diffDays = (aISO, bISO) => {
  const a = parseDate(aISO)
  const b = parseDate(bISO)
  if (!a || !b) return 0
  return Math.round((b - a) / 86400000)
}

export const daysUntil = (iso) => diffDays(todayISO(), iso)

export const fmtDate = (iso) => {
  const d = parseDate(iso)
  if (!d) return ''
  return d.toLocaleDateString('es-PA', { day: 'numeric', month: 'short' })
}

export const fmtDateLong = (d = new Date()) =>
  d.toLocaleDateString('es-PA', { weekday: 'long', day: 'numeric', month: 'long' })

export const relDays = (iso) => {
  const n = daysUntil(iso)
  if (n === 0) return 'hoy'
  if (n === 1) return 'mañana'
  if (n === -1) return 'ayer'
  if (n < 0) return `hace ${-n} d`
  return `en ${n} d`
}

// ---------- Dinero ----------
export const fmtMoney = (n) =>
  'B/. ' + (Number(n) || 0).toLocaleString('es-PA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// ---------- Tareas / progreso ----------
export const isDone = (t) => t.status === 'hecha' || t.completed === true

export const taskProgress = (t) => {
  if (isDone(t)) return 100
  if (!t.subtasks?.length) return t.status === 'progreso' ? 35 : 0
  const done = t.subtasks.filter((s) => s.done).length
  return Math.round((done / t.subtasks.length) * 100)
}

export const projectProgress = (p) => {
  if (!p.tasks?.length) return 0
  const done = p.tasks.filter(isDone).length
  return Math.round((done / p.tasks.length) * 100)
}

export const budgetSpent = (p) => (p.budget || []).reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0)

export const isProjectLate = (p) => {
  if (p.status === 'completado') return false
  const t = todayISO()
  const lateTask = (p.tasks || []).some((x) => !isDone(x) && x.endDate && x.endDate < t)
  const lateDel = (p.deliverables || []).some((d) => d.status !== 'entregado' && d.date && d.date < t)
  return lateTask || lateDel
}

// ---------- Personas ----------
const AVATAR_COLORS = [
  'bg-accent/90',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-sky-500',
  'bg-violet-500',
  'bg-teal-500',
  'bg-orange-500',
]

export const avatarColor = (name = '') => {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 997
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

export const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return 'Buenos días'
  if (h < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

export const relTime = (ts) => {
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 60) return 'ahora'
  const m = Math.round(s / 60)
  if (m < 60) return `hace ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.round(h / 24)
  return `hace ${d} d`
}
