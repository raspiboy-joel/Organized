import { LayoutDashboard, Plus, Sun, Moon, X, LogOut } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { CATEGORIES, PROJECT_STATUS } from '../lib/constants'
import { cx, projectProgress } from '../lib/utils'
import { Wordmark } from './Logo'

export default function Sidebar({ activeId, onNavigate, onNewProject, mobileOpen, onCloseMobile }) {
  const { state, toggleTheme } = useApp()
  const { user, signOut } = useAuth()

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 pb-2 pt-5">
        <button onClick={() => onNavigate(null)} className="transition-opacity hover:opacity-80">
          <Wordmark />
        </button>
        <button onClick={onCloseMobile} className="btn-ghost !p-1.5 lg:hidden" aria-label="Cerrar menú">
          <X size={18} />
        </button>
      </div>

      <nav className="mt-3 px-3">
        <button
          onClick={() => onNavigate(null)}
          className={cx(
            'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
            activeId === null
              ? 'bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark'
              : 'text-ink-700 hover:bg-black/[0.05] dark:text-zinc-300 dark:hover:bg-white/[0.06]'
          )}
        >
          <LayoutDashboard size={17} />
          Dashboard
        </button>
      </nav>

      <div className="mt-5 flex items-center justify-between px-6">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 dark:text-zinc-500">
          Proyectos
        </span>
        <button
          onClick={onNewProject}
          className="grid h-6 w-6 place-items-center rounded-lg text-ink-500 transition-colors hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
          aria-label="Nuevo proyecto"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="mt-1.5 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        {state.projects.map((p) => {
          const prog = projectProgress(p)
          const active = activeId === p.id
          return (
            <button
              key={p.id}
              onClick={() => onNavigate(p.id)}
              className={cx(
                'group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors',
                active
                  ? 'bg-black/[0.05] font-medium dark:bg-white/[0.07]'
                  : 'text-ink-700 hover:bg-black/[0.04] dark:text-zinc-300 dark:hover:bg-white/[0.05]'
              )}
            >
              <span className={cx('h-2 w-2 shrink-0 rounded-full', CATEGORIES[p.category]?.dot)} />
              <span className="flex-1 truncate">{p.name}</span>
              {p.status !== 'activo' && (
                <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', PROJECT_STATUS[p.status]?.dot)} title={PROJECT_STATUS[p.status]?.label} />
              )}
              <span
                className={cx(
                  'text-[11px] tabular-nums',
                  prog >= 100 ? 'font-semibold text-emerald-500' : 'text-ink-400 dark:text-zinc-500'
                )}
              >
                {prog}%
              </span>
            </button>
          )
        })}
        {!state.projects.length && (
          <p className="px-3 py-2 text-[13px] leading-relaxed text-ink-400 dark:text-zinc-500">
            Sin proyectos todavía. Crea el primero con +.
          </p>
        )}
      </div>

      <div className="space-y-1 border-t border-black/[0.06] p-3 dark:border-white/[0.07]">
        <button onClick={toggleTheme} className="btn-ghost w-full !justify-start">
          {state.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          {state.theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
        </button>
        {user && (
          <div className="flex items-center gap-2 rounded-xl px-3 py-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-soft text-[11px] font-bold uppercase text-accent dark:bg-accent-softDark dark:text-accent-dark">
              {user.email?.[0]}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs text-ink-500 dark:text-zinc-400" title={user.email}>
              {user.email}
            </span>
            <button
              onClick={signOut}
              className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop */}
      <aside className="hidden w-[264px] shrink-0 border-r border-black/[0.06] bg-surface/60 backdrop-blur dark:border-white/[0.07] dark:bg-night-surface/50 lg:block">
        {content}
      </aside>

      {/* Móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px] animate-fade-in dark:bg-black/60" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-surface shadow-pop animate-slide-in dark:bg-night-surface">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}
