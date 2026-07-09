import { CalendarRange } from 'lucide-react'
import { PRIORITIES } from '../lib/constants'
import { cx, isDone, taskProgress, parseDate, toISO, diffDays, todayISO, fmtDate } from '../lib/utils'
import { EmptyState, AvatarStack } from './ui'

const DAY_W = 34
const ROW_H = 40

export default function Timeline({ project }) {
  const tasks = project.tasks.filter((t) => t.startDate && t.endDate)
  const dels = project.deliverables.filter((d) => d.date)

  if (!tasks.length && !dels.length) {
    return (
      <EmptyState
        icon={CalendarRange}
        title="Sin fechas para graficar"
        hint="Agrega fecha de inicio y fin a tus tareas (o fechas a los entregables) y el cronograma se dibuja solo."
      />
    )
  }

  // rango con padding
  const allDates = [
    ...tasks.flatMap((t) => [t.startDate, t.endDate]),
    ...dels.map((d) => d.date),
    todayISO(),
  ].sort()
  const start = parseDate(allDates[0])
  start.setDate(start.getDate() - 2)
  const end = parseDate(allDates[allDates.length - 1])
  end.setDate(end.getDate() + 2)

  const days = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) days.push(new Date(d))
  const totalW = days.length * DAY_W
  const idxOf = (iso) => diffDays(toISO(start), iso)

  // agrupar meses para la cabecera
  const months = []
  for (const d of days) {
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const last = months[months.length - 1]
    if (last?.key === key) last.count++
    else months.push({ key, label: d.toLocaleDateString('es-PA', { month: 'long', year: 'numeric' }), count: 1 })
  }

  const today = todayISO()
  const todayX = idxOf(today) * DAY_W + DAY_W / 2

  return (
    <div className="card overflow-hidden animate-fade-up">
      <div className="overflow-x-auto">
        <div className="relative" style={{ width: totalW + 176, minWidth: '100%' }}>
          {/* cabecera */}
          <div className="sticky top-0 z-20 flex border-b border-black/[0.06] bg-surface dark:border-white/[0.07] dark:bg-night-surface">
            <div className="sticky left-0 z-30 w-44 shrink-0 border-r border-black/[0.06] bg-surface px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:border-white/[0.07] dark:bg-night-surface dark:text-zinc-500">
              Tarea
            </div>
            <div style={{ width: totalW }}>
              <div className="flex border-b border-black/[0.05] dark:border-white/[0.06]">
                {months.map((m) => (
                  <div
                    key={m.key}
                    style={{ width: m.count * DAY_W }}
                    className="truncate px-2 py-1 text-[11px] font-semibold capitalize text-ink-500 dark:text-zinc-400"
                  >
                    {m.label}
                  </div>
                ))}
              </div>
              <div className="flex">
                {days.map((d, i) => {
                  const isToday = toISO(d) === today
                  const weekend = d.getDay() === 0 || d.getDay() === 6
                  return (
                    <div
                      key={i}
                      style={{ width: DAY_W }}
                      className={cx(
                        'py-1 text-center text-[10px] tabular-nums',
                        isToday
                          ? 'font-bold text-accent dark:text-accent-dark'
                          : weekend
                            ? 'text-ink-300 dark:text-zinc-600'
                            : 'text-ink-400 dark:text-zinc-500'
                      )}
                    >
                      {d.getDate()}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* cuerpo */}
          <div className="relative">
            {/* sombreado de fines de semana + hoy (detrás) */}
            <div className="pointer-events-none absolute inset-y-0 z-0" style={{ left: 176, width: totalW }}>
              {days.map((d, i) =>
                d.getDay() === 0 || d.getDay() === 6 ? (
                  <span
                    key={i}
                    className="absolute inset-y-0 bg-black/[0.025] dark:bg-white/[0.025]"
                    style={{ left: i * DAY_W, width: DAY_W }}
                  />
                ) : null
              )}
              <span className="absolute inset-y-0 w-px bg-accent dark:bg-accent-dark" style={{ left: todayX }}>
                <span className="absolute -left-[3px] -top-0.5 h-[7px] w-[7px] rounded-full bg-accent dark:bg-accent-dark" />
              </span>
            </div>

            {/* filas de tareas */}
            {tasks.map((t) => {
              const x = idxOf(t.startDate) * DAY_W
              const w = Math.max(DAY_W, (diffDays(t.startDate, t.endDate) + 1) * DAY_W)
              const done = isDone(t)
              const prog = taskProgress(t)
              const names = (t.assigneeIds || []).map((id) => project.members.find((m) => m.id === id)?.name).filter(Boolean)
              return (
                <div key={t.id} className="relative z-10 flex border-b border-black/[0.04] dark:border-white/[0.05]" style={{ height: ROW_H }}>
                  <div className="sticky left-0 z-20 flex w-44 shrink-0 items-center gap-1.5 border-r border-black/[0.06] bg-surface px-3 dark:border-white/[0.07] dark:bg-night-surface">
                    <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', done ? 'bg-emerald-500' : PRIORITIES[t.priority]?.dot)} />
                    <span className={cx('truncate text-xs', done && 'text-ink-400 line-through dark:text-zinc-500')}>{t.title}</span>
                  </div>
                  <div className="relative" style={{ width: totalW }}>
                    <div
                      title={`${t.title}\n${fmtDate(t.startDate)} → ${fmtDate(t.endDate)} · ${prog}%`}
                      className={cx(
                        'group absolute top-1/2 flex h-[22px] -translate-y-1/2 items-center overflow-hidden rounded-lg shadow-soft transition-transform hover:scale-y-110',
                        done ? 'bg-emerald-500/25' : 'bg-black/[0.06] dark:bg-white/[0.09]'
                      )}
                      style={{ left: x, width: w }}
                    >
                      <span
                        className={cx('absolute inset-y-0 left-0 rounded-lg', done ? 'bg-emerald-500' : cx(PRIORITIES[t.priority]?.bar, PRIORITIES[t.priority]?.barDark))}
                        style={{ width: `${prog}%` }}
                      />
                      {w > 90 && (
                        <span className="relative z-10 truncate px-2 text-[10px] font-semibold text-white mix-blend-luminosity">
                          {prog}%
                        </span>
                      )}
                    </div>
                    {names.length > 0 && (
                      <span className="absolute top-1/2 -translate-y-1/2" style={{ left: x + w + 6 }}>
                        <AvatarStack names={names} size="xs" max={2} />
                      </span>
                    )}
                  </div>
                </div>
              )
            })}

            {/* fila de entregas */}
            {dels.length > 0 && (
              <div className="relative z-10 flex" style={{ height: ROW_H }}>
                <div className="sticky left-0 z-20 flex w-44 shrink-0 items-center border-r border-black/[0.06] bg-surface px-3 text-xs font-medium text-ink-500 dark:border-white/[0.07] dark:bg-night-surface dark:text-zinc-400">
                  Entregas
                </div>
                <div className="relative" style={{ width: totalW }}>
                  {dels.map((d) => (
                    <span
                      key={d.id}
                      title={`${d.title} · ${fmtDate(d.date)}`}
                      className={cx(
                        'absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[3px] shadow-soft transition-transform hover:scale-125',
                        d.status === 'entregado' ? 'bg-emerald-500' : 'bg-violet-500'
                      )}
                      style={{ left: idxOf(d.date) * DAY_W + DAY_W / 2 }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* leyenda */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-black/[0.05] px-4 py-2.5 text-[11px] text-ink-500 dark:border-white/[0.06] dark:text-zinc-400">
        {Object.entries(PRIORITIES).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cx('h-2 w-2 rounded-full', v.dot)} /> {v.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Completada
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 rounded-[2px] bg-violet-500" /> Entrega
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-px bg-accent dark:bg-accent-dark" /> Hoy
        </span>
        <span className="ml-auto hidden text-ink-400 dark:text-zinc-500 sm:block">El relleno de cada barra es su avance</span>
      </div>
    </div>
  )
}
