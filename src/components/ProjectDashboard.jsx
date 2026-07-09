import { ListTodo, CheckCircle2, Package, Flame, Wallet, Users, CalendarRange, FileText } from 'lucide-react'
import { CATEGORIES, PROJECT_STATUS, PRIORITIES } from '../lib/constants'
import { cx, isDone, daysUntil, fmtDate, relDays, fmtMoney, budgetSpent, projectProgress, parseDate, diffDays, todayISO } from '../lib/utils'
import { Donut, Progress, Badge, Avatar, SectionTitle, EmptyState } from './ui'

function Kpi({ icon: Icon, label, value, tone = '', delay = 0 }) {
  return (
    <div className="card flex items-center gap-3 p-4 animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-black/[0.04] dark:bg-white/[0.06]', tone || 'text-accent dark:text-accent-dark')}>
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-lg font-bold leading-tight tabular-nums">{value}</p>
        <p className="truncate text-xs text-ink-500 dark:text-zinc-400">{label}</p>
      </div>
    </div>
  )
}

export default function ProjectDashboard({ project: p, onGoTab }) {
  const prog = projectProgress(p)
  const done = p.tasks.filter(isDone).length
  const pending = p.tasks.length - done
  const urgent = p.tasks.filter((t) => !isDone(t) && (t.priority === 'alta' || (t.endDate && daysUntil(t.endDate) <= 2)))
  const delPending = p.deliverables.filter((d) => d.status !== 'entregado')
  const spent = budgetSpent(p)
  const remaining = p.budgetTotal - spent
  const budgetPct = p.budgetTotal > 0 ? Math.min(100, Math.round((spent / p.budgetTotal) * 100)) : 0

  const upcoming = [
    ...p.tasks.filter((t) => !isDone(t) && t.endDate).map((t) => ({ id: 'T' + t.id, date: t.endDate, label: t.title, kind: 'Tarea' })),
    ...p.deliverables.filter((d) => d.status !== 'entregado' && d.date).map((d) => ({ id: 'D' + d.id, date: d.date, label: d.title, kind: 'Entrega' })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)

  // mini cronograma: tareas con fechas, comprimido
  const dated = p.tasks.filter((t) => t.startDate && t.endDate)
  let mini = null
  if (dated.length) {
    const min = dated.reduce((m, t) => (t.startDate < m ? t.startDate : m), dated[0].startDate)
    const max = dated.reduce((m, t) => (t.endDate > m ? t.endDate : m), dated[0].endDate)
    const total = Math.max(1, diffDays(min, max))
    const todayPct = Math.min(100, Math.max(0, (diffDays(min, todayISO()) / total) * 100))
    mini = { min, max, total, todayPct, tasks: dated.slice(0, 6) }
  }

  return (
    <div className="space-y-6">
      {/* fila principal: progreso + kpis */}
      <div className="grid gap-4 lg:grid-cols-[260px,1fr]">
        <div className="card flex flex-col items-center justify-center gap-3 p-6 animate-fade-up">
          <Donut value={prog} size={128} stroke={11}>
            <div className="text-center">
              <p className="text-[26px] font-bold leading-none tabular-nums">{prog}%</p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-ink-400 dark:text-zinc-500">completado</p>
            </div>
          </Donut>
          <div className="flex items-center gap-1.5">
            <Badge config={CATEGORIES[p.category]?.badge}>{CATEGORIES[p.category]?.label}</Badge>
            <Badge config={PROJECT_STATUS[p.status]?.badge}>{PROJECT_STATUS[p.status]?.label}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          <Kpi icon={ListTodo} label="Tareas pendientes" value={pending} tone="text-amber-500" delay={40} />
          <Kpi icon={CheckCircle2} label="Tareas completadas" value={done} tone="text-emerald-500" delay={80} />
          <Kpi icon={Flame} label="Urgentes" value={urgent.length} tone={urgent.length ? 'text-rose-500' : 'text-emerald-500'} delay={120} />
          <Kpi icon={Package} label="Entregables pendientes" value={delPending.length} delay={160} />
          <Kpi icon={Users} label="Personas" value={p.members.length} tone="text-violet-500" delay={200} />
          <Kpi icon={Wallet} label="Presupuesto usado" value={fmtMoney(spent)} tone="text-emerald-500" delay={240} />
        </div>
      </div>

      {/* resumen escrito */}
      {p.description && (
        <div className="card p-5 animate-fade-up">
          <SectionTitle icon={FileText}>Resumen</SectionTitle>
          <p className="text-sm leading-relaxed text-ink-700 dark:text-zinc-300">{p.description}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* presupuesto */}
        <div className="card p-5 animate-fade-up">
          <SectionTitle icon={Wallet} right={<button onClick={() => onGoTab('presupuesto')} className="text-xs font-medium text-accent hover:underline dark:text-accent-dark">Ver detalle</button>}>
            Presupuesto
          </SectionTitle>
          {p.budgetTotal > 0 || p.budget.length ? (
            <>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-ink-500 dark:text-zinc-400">Utilizado</p>
                  <p className="text-xl font-bold tabular-nums">{fmtMoney(spent)}</p>
                </div>
                {p.budgetTotal > 0 && (
                  <div className="text-right">
                    <p className="text-xs text-ink-500 dark:text-zinc-400">Restante</p>
                    <p className={cx('text-xl font-bold tabular-nums', remaining < 0 ? 'text-rose-500' : 'text-emerald-500')}>
                      {fmtMoney(remaining)}
                    </p>
                  </div>
                )}
              </div>
              {p.budgetTotal > 0 && (
                <>
                  <Progress
                    value={budgetPct}
                    className="mt-3"
                    tone={spent > p.budgetTotal ? 'bg-rose-500' : budgetPct > 80 ? 'bg-amber-500' : 'bg-emerald-500'}
                  />
                  <p className="mt-1.5 text-xs text-ink-400 dark:text-zinc-500">
                    {budgetPct}% de {fmtMoney(p.budgetTotal)} asignados
                  </p>
                </>
              )}
            </>
          ) : (
            <EmptyState icon={Wallet} title="Sin presupuesto" hint="Define componentes y costos en la pestaña Presupuesto." />
          )}
        </div>

        {/* próximos vencimientos */}
        <div className="card p-5 animate-fade-up">
          <SectionTitle icon={CalendarRange}>Próximos vencimientos</SectionTitle>
          {upcoming.length ? (
            <div className="space-y-1">
              {upcoming.map((e) => (
                <div key={e.id} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <span className="w-14 shrink-0 text-xs font-semibold tabular-nums text-ink-500 dark:text-zinc-400">{fmtDate(e.date)}</span>
                  <p className="min-w-0 flex-1 truncate text-sm">{e.label}</p>
                  <span
                    className={cx(
                      'chip',
                      daysUntil(e.date) < 0
                        ? 'bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300'
                        : 'bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400'
                    )}
                  >
                    {daysUntil(e.date) < 0 ? 'vencida' : relDays(e.date)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={CalendarRange} title="Sin fechas próximas" hint="Asigna fechas a tareas y entregables para verlas aquí." />
          )}
        </div>
      </div>

      {/* mini cronograma */}
      <div className="card p-5 animate-fade-up">
        <SectionTitle
          icon={CalendarRange}
          right={<button onClick={() => onGoTab('cronograma')} className="text-xs font-medium text-accent hover:underline dark:text-accent-dark">Abrir cronograma</button>}
        >
          Cronograma
        </SectionTitle>
        {mini ? (
          <div className="relative space-y-2 py-1">
            <div className="pointer-events-none absolute inset-y-0 w-px bg-accent/60 dark:bg-accent-dark/60" style={{ left: `${mini.todayPct}%` }} />
            {mini.tasks.map((t) => {
              const left = (diffDays(mini.min, t.startDate) / mini.total) * 100
              const width = Math.max(2.5, (Math.max(1, diffDays(t.startDate, t.endDate)) / mini.total) * 100)
              return (
                <div key={t.id} className="flex items-center gap-3">
                  <span className="w-32 shrink-0 truncate text-xs text-ink-500 dark:text-zinc-400 sm:w-44">{t.title}</span>
                  <div className="relative h-3 flex-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05]">
                    <div
                      className={cx(
                        'absolute inset-y-0 rounded-full',
                        isDone(t) ? 'bg-emerald-500/80' : cx(PRIORITIES[t.priority]?.bar, 'opacity-80')
                      )}
                      style={{ left: `${left}%`, width: `${width}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState icon={CalendarRange} title="Sin tareas con fechas" hint="Agrega fecha de inicio y fin a tus tareas para ver el cronograma." />
        )}
      </div>

      {/* equipo */}
      {p.members.length > 0 && (
        <div className="card p-5 animate-fade-up">
          <SectionTitle icon={Users}>Personas involucradas</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {p.members.map((m) => {
              const count = p.tasks.filter((t) => !isDone(t) && (t.assigneeIds || []).includes(m.id)).length
              return (
                <span key={m.id} className="chip border border-black/[0.07] bg-black/[0.02] !py-1.5 dark:border-white/10 dark:bg-white/[0.04]">
                  <Avatar name={m.name} size="xs" />
                  {m.name}
                  <span className="text-ink-400 dark:text-zinc-500">· {count} pendientes</span>
                </span>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
