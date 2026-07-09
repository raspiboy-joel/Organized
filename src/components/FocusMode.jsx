import { useMemo, useState } from 'react'
import { X, Check, SkipForward, PartyPopper, CalendarDays } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PRIORITIES, TASK_STATUS } from '../lib/constants'
import { cx, isDone, fmtDate } from '../lib/utils'
import { Badge, AvatarStack } from './ui'
import { useEffect } from 'react'

export default function FocusMode({ project, onClose }) {
  const { setTaskStatus, toggleSubtask } = useApp()
  const [skipped, setSkipped] = useState([])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const queue = useMemo(
    () =>
      project.tasks
        .filter((t) => !isDone(t) && !skipped.includes(t.id))
        .sort((a, b) => {
          const w = PRIORITIES[a.priority].weight - PRIORITIES[b.priority].weight
          if (w !== 0) return w
          return (a.endDate || '9999').localeCompare(b.endDate || '9999')
        }),
    [project.tasks, skipped]
  )

  const total = project.tasks.filter((t) => !isDone(t)).length + project.tasks.filter(isDone).length
  const doneCount = project.tasks.filter(isDone).length
  const current = queue[0]
  const position = doneCount + skipped.length + 1

  const names = current ? (current.assigneeIds || []).map((id) => project.members.find((m) => m.id === id)?.name).filter(Boolean) : []

  return (
    <div className="fixed inset-0 z-[65] overflow-y-auto bg-paper/95 backdrop-blur-sm animate-fade-in dark:bg-night-bg/95">
      <div className="mx-auto flex min-h-full max-w-xl flex-col px-5 py-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-accent dark:text-accent-dark">Modo enfoque</p>
            <p className="text-sm text-ink-500 dark:text-zinc-400">{project.name}</p>
          </div>
          <button onClick={onClose} className="btn-ghost !p-2" aria-label="Salir del modo enfoque">
            <X size={18} />
          </button>
        </div>

        {current ? (
          <div className="flex flex-1 flex-col justify-center py-10">
            <p className="text-xs font-medium tabular-nums text-ink-400 dark:text-zinc-500">
              Tarea {Math.min(position, total)} de {total}
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight animate-fade-up sm:text-4xl">{current.title}</h2>
            {current.description && (
              <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-500 animate-fade-up dark:text-zinc-400">{current.description}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 animate-fade-up">
              <Badge config={PRIORITIES[current.priority]?.badge}>Prioridad {PRIORITIES[current.priority]?.label.toLowerCase()}</Badge>
              <Badge config={TASK_STATUS[current.status]?.badge}>{TASK_STATUS[current.status]?.label}</Badge>
              {current.endDate && (
                <span className="chip bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400">
                  <CalendarDays size={12} /> {fmtDate(current.endDate)}
                </span>
              )}
              <AvatarStack names={names} size="sm" />
            </div>

            {current.subtasks.length > 0 && (
              <div className="card mt-6 divide-y divide-black/[0.05] animate-fade-up dark:divide-white/[0.06]">
                {current.subtasks.map((st) => (
                  <button
                    key={st.id}
                    onClick={() => toggleSubtask(project.id, current.id, st.id)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                  >
                    <span
                      className={cx(
                        'grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border transition-all',
                        st.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-black/20 dark:border-white/25'
                      )}
                    >
                      {st.done && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className={cx('text-sm', st.done && 'text-ink-400 line-through dark:text-zinc-500')}>{st.title}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-8 flex gap-3 animate-fade-up">
              <button onClick={() => setSkipped((s) => [...s, current.id])} className="btn-outline flex-1 !py-3">
                <SkipForward size={16} /> Saltar
              </button>
              <button
                onClick={() => setTaskStatus(project.id, current.id, 'hecha')}
                className="btn-primary flex-[2] !py-3 shadow-glow-accent"
              >
                <Check size={17} /> Completar tarea
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-3xl bg-emerald-500/10 text-emerald-500 animate-scale-in">
              <PartyPopper size={28} />
            </span>
            <h2 className="mt-5 text-2xl font-bold tracking-tight animate-fade-up">
              {skipped.length ? 'Sesión terminada' : '¡Todo completado!'}
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-500 animate-fade-up dark:text-zinc-400">
              {skipped.length
                ? `Quedaron ${skipped.length} tareas saltadas para otro momento.`
                : 'No hay tareas pendientes en este proyecto. Buen trabajo.'}
            </p>
            <button onClick={onClose} className="btn-primary mt-6 animate-fade-up">Volver al proyecto</button>
          </div>
        )}
      </div>
    </div>
  )
}
