import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, AlertTriangle, CheckCircle2, Trash2, Info, ChevronRight } from 'lucide-react'
import { cx, avatarColor, initials } from '../lib/utils'
import { useApp } from '../context/AppContext'

// ---------------------------------------------------------------- Modal
export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px] animate-fade-in dark:bg-black/60" onClick={onClose} />
      <div
        className={cx(
          'relative w-full rounded-t-3xl bg-surface shadow-pop animate-scale-in dark:bg-night-surface sm:rounded-3xl',
          'max-h-[92dvh] overflow-y-auto border border-black/[0.06] dark:border-white/[0.08]',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-md'
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-black/[0.05] bg-surface/90 px-5 py-4 backdrop-blur dark:border-white/[0.06] dark:bg-night-surface/90">
          <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
          <button onClick={onClose} className="btn-ghost -mr-1.5 !p-1.5 rounded-lg" aria-label="Cerrar">
            <X size={17} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>,
    document.body
  )
}

// ---------------------------------------------------------------- Confirm
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Eliminar' }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-rose-500/10 text-rose-500">
          <AlertTriangle size={18} />
        </span>
        <p className="text-sm leading-relaxed text-ink-700 dark:text-zinc-300">{message}</p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onClose} className="btn-outline">Cancelar</button>
        <button
          onClick={() => {
            onConfirm()
            onClose()
          }}
          className="btn-danger"
        >
          <Trash2 size={15} /> {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

// ---------------------------------------------------------------- Toasts
const TOAST_ICON = {
  success: <CheckCircle2 size={16} className="text-emerald-500" />,
  danger: <Trash2 size={16} className="text-rose-400" />,
  info: <Info size={16} className="text-accent dark:text-accent-dark" />,
}

export function Toaster() {
  const { toasts, dismissToast } = useApp()
  if (!toasts.length) return null
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismissToast(t.id)}
          className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-black/[0.06] bg-surface/95 px-4 py-2.5 text-sm font-medium shadow-lift backdrop-blur animate-toast-in dark:border-white/10 dark:bg-night-raised/95"
        >
          {TOAST_ICON[t.type] || TOAST_ICON.success}
          {t.message}
        </button>
      ))}
    </div>,
    document.body
  )
}

// ---------------------------------------------------------------- Progreso
export function Progress({ value, className = '', tone }) {
  const color =
    tone ||
    (value >= 100
      ? 'bg-emerald-500'
      : 'bg-gradient-to-r from-accent to-violet-500 dark:from-accent-dark dark:to-violet-400')
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.09]', className)}>
      <div
        className={cx('h-full origin-left rounded-full transition-[width] duration-500 animate-grow-bar', color)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

export function Donut({ value, size = 96, stroke = 9, children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const off = c * (1 - Math.min(100, Math.max(0, value)) / 100)
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" className="stroke-black/[0.07] dark:stroke-white/[0.09]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          className={cx('animate-draw-ring', value >= 100 ? 'stroke-emerald-500' : 'stroke-accent dark:stroke-accent-dark')}
          style={{ '--ring-c': c, '--ring-o': off, strokeDashoffset: off }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

// ---------------------------------------------------------------- Badges / avatares
export function Badge({ config, children, className = '' }) {
  return <span className={cx('chip', config, className)}>{children}</span>
}

export function Avatar({ name, size = 'md', className = '' }) {
  const sizes = { xs: 'h-5 w-5 text-[9px]', sm: 'h-6 w-6 text-[10px]', md: 'h-8 w-8 text-xs', lg: 'h-10 w-10 text-sm' }
  return (
    <span
      title={name}
      className={cx(
        'grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-surface dark:ring-night-surface',
        sizes[size],
        avatarColor(name),
        className
      )}
    >
      {initials(name)}
    </span>
  )
}

export function AvatarStack({ names = [], size = 'sm', max = 4 }) {
  if (!names.length) return null
  const shown = names.slice(0, max)
  const rest = names.length - shown.length
  return (
    <span className="flex items-center -space-x-1.5">
      {shown.map((n, i) => (
        <Avatar key={i} name={n} size={size} />
      ))}
      {rest > 0 && (
        <span className="grid h-6 w-6 place-items-center rounded-full bg-black/[0.08] text-[10px] font-semibold text-ink-700 ring-2 ring-surface dark:bg-white/10 dark:text-zinc-300 dark:ring-night-surface">
          +{rest}
        </span>
      )}
    </span>
  )
}

// ---------------------------------------------------------------- Vacíos / títulos / campos
export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-black/10 px-6 py-12 text-center animate-fade-up dark:border-white/10">
      {Icon && (
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark">
          <Icon size={22} />
        </span>
      )}
      <p className="mt-1 text-sm font-semibold">{title}</p>
      {hint && <p className="max-w-xs text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">{hint}</p>}
      {action}
    </div>
  )
}

export function SectionTitle({ icon: Icon, children, right }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-ink-500 dark:text-zinc-400">
        {Icon && <Icon size={15} />}
        {children}
      </h3>
      {right}
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

// Selector múltiple de personas (checkbox pills)
export function PeoplePicker({ members, value = [], onChange, size = 'sm' }) {
  if (!members?.length)
    return <p className="text-[13px] text-ink-500 dark:text-zinc-400">Añade personas en la pestaña Equipo.</p>
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  return (
    <div className="flex flex-wrap gap-1.5">
      {members.map((m) => {
        const on = value.includes(m.id)
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => toggle(m.id)}
            className={cx(
              'chip border transition-all',
              on
                ? 'border-accent/40 bg-accent/10 text-accent dark:border-accent-dark/40 dark:bg-accent-dark/10 dark:text-accent-dark'
                : 'border-black/10 text-ink-500 hover:border-black/25 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/25'
            )}
          >
            <Avatar name={m.name} size="xs" />
            {m.name.split(' ')[0]}
          </button>
        )
      })}
    </div>
  )
}

// ===== v3: revelado progresivo =====

// Sección colapsable con animación (para dashboard y paneles largos)
export function AccordionSection({ icon: Icon, title, count, tone, defaultOpen = false, children, className = '' }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className={cx('card overflow-hidden', className)}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
        aria-expanded={open}
      >
        <ChevronRight size={15} className={cx('chevron-anim shrink-0 text-ink-400 dark:text-zinc-500', open && 'open')} />
        {Icon && <Icon size={15} className="shrink-0 text-ink-500 dark:text-zinc-400" />}
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{title}</span>
        {count != null && (
          <span className={cx('chip tabular-nums', tone || 'bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400')}>
            {count}
          </span>
        )}
      </button>
      <div className={cx('collapse-outer', open && 'open')}>
        <div className="collapse-inner">
          <div className="border-t border-black/[0.05] dark:border-white/[0.06]">{children}</div>
        </div>
      </div>
    </section>
  )
}

// Control segmentado para sub-vistas dentro de una pestaña
export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={cx('inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl bg-black/[0.045] p-1 dark:bg-white/[0.06]', className)}>
      {options.map((o) => {
        const active = o.id === value
        return (
          <button
            key={o.id}
            onClick={() => onChange(o.id)}
            className={cx(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-200',
              active
                ? 'bg-white text-ink-900 shadow-soft dark:bg-night-card dark:text-zinc-100'
                : 'text-ink-500 hover:text-ink-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            )}
          >
            {o.icon && <o.icon size={14} className={cx(active && 'text-accent dark:text-accent-dark')} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
