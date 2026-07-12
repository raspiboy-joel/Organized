import {
  Plus,
  Flame,
  UserCheck,
  Package,
  FolderOpen,
  ListTodo,
  Wallet,
  AlertTriangle,
  CalendarDays,
  Activity,
  ArrowRight,
  Sparkles,
  DownloadCloud,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { PROJECT_TYPES, PERSONAL_SUBTYPES, PROJECT_STATUS, PRIORITIES, TASK_STATUS } from '../lib/constants'
import {
  cx,
  projectProgress,
  isDone,
  daysUntil,
  fmtDate,
  fmtDateLong,
  relDays,
  greeting,
  fmtMoney,
  budgetSpent,
  isProjectLate,
  relTime,
} from '../lib/utils'
import { Progress, Donut, Badge, EmptyState, SectionTitle, AvatarStack } from './ui'

// ---------------------------------------------------------------- tarjetas de stats
function StatCard({ icon: Icon, label, value, sub, tone = 'text-accent dark:text-accent-dark', delay = 0 }) {
  return (
    <div className="card card-hover flex items-center gap-3.5 p-4 animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black/[0.04] dark:bg-white/[0.06]', tone)}>
        <Icon size={19} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] text-ink-500 dark:text-zinc-400">{label}</p>
        <p className="text-lg font-bold leading-tight tracking-tight tabular-nums">{value}</p>
        {sub && <p className="truncate text-[11px] text-ink-400 dark:text-zinc-500">{sub}</p>}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- tarjeta de proyecto
function ProjectCard({ p, onOpen, delay }) {
  const prog = projectProgress(p)
  const pending = p.tasks.filter((t) => !isDone(t)).length
  const urgent = p.tasks.filter((t) => !isDone(t) && (t.priority === 'alta' || (t.endDate && daysUntil(t.endDate) <= 2))).length
  const nextDel = p.deliverables.filter((d) => d.status !== 'entregado' && d.date).sort((a, b) => a.date.localeCompare(b.date))[0]
  const late = isProjectLate(p)

  return (
    <button
      onClick={() => onOpen(p.id)}
      className="card card-hover group flex flex-col gap-3 p-5 text-left animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge config={PROJECT_TYPES[p.type]?.badge}>
              {PROJECT_TYPES[p.type]?.label}
              {p.subtype && p.subtype !== 'general' ? ` · ${PERSONAL_SUBTYPES[p.subtype]?.label}` : ''}
            </Badge>
            {!p.isOwner && <Badge config="bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400">compartido</Badge>}
            {p.status !== 'activo' && <Badge config={PROJECT_STATUS[p.status]?.badge}>{PROJECT_STATUS[p.status]?.label}</Badge>}
            {late && (
              <Badge config="bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300">
                <AlertTriangle size={11} /> Atrasado
              </Badge>
            )}
          </div>
          <h3 className="mt-2 truncate text-[15px] font-semibold tracking-tight">{p.name}</h3>
          {p.description && <p className="mt-0.5 line-clamp-1 text-[13px] text-ink-500 dark:text-zinc-400">{p.description}</p>}
        </div>
        <ArrowRight size={16} className="mt-1 shrink-0 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-500 dark:text-zinc-600 dark:group-hover:text-zinc-400" />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-ink-500 dark:text-zinc-400">
            {p.tasks.length - pending}/{p.tasks.length} tareas
          </span>
          <span className={cx('font-semibold tabular-nums', prog >= 100 ? 'text-emerald-500' : '')}>{prog}%</span>
        </div>
        <Progress value={prog} />
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-ink-500 dark:text-zinc-400">
        <span className="flex items-center gap-3">
          {urgent > 0 && (
            <span className="flex items-center gap-1 font-medium text-rose-500">
              <Flame size={13} /> {urgent}
            </span>
          )}
          {nextDel && (
            <span className="flex items-center gap-1">
              <Package size={13} /> {fmtDate(nextDel.date)}
            </span>
          )}
        </span>
        <AvatarStack names={p.members.map((m) => m.name)} max={3} />
      </div>
    </button>
  )
}

// ---------------------------------------------------------------- dashboard
export default function Dashboard({ onOpenProject, onNewProject }) {
  const { state, hasLegacyData, createSampleProject, importLegacyData, setTaskStatus } = useApp()
  const { user } = useAuth()
  const projects = state.projects

  const allTasks = projects.flatMap((p) => p.tasks.map((t) => ({ ...t, project: p })))
  const doneCount = allTasks.filter(isDone).length
  const pendingCount = allTasks.length - doneCount
  const globalPct = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0

  const urgent = allTasks
    .filter((t) => !isDone(t) && (t.priority === 'alta' || (t.endDate && daysUntil(t.endDate) <= 2)))
    .sort((a, b) => (a.endDate || '9999').localeCompare(b.endDate || '9999'))
    .slice(0, 5)

  const upcoming = projects
    .flatMap((p) => p.deliverables.map((d) => ({ ...d, project: p })))
    .filter((d) => d.status !== 'entregado' && d.date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5)

  const lateProjects = projects.filter(isProjectLate)
  const totalBudget = projects.reduce((s, p) => s + budgetSpent(p), 0)

  // calendario: eventos de los próximos 14 días (fin de tareas + entregables)
  const calendar = [
    ...allTasks
      .filter((t) => !isDone(t) && t.endDate && daysUntil(t.endDate) >= 0 && daysUntil(t.endDate) <= 14)
      .map((t) => ({ id: 'T' + t.id, date: t.endDate, label: t.title, project: t.project, kind: 'Tarea' })),
    ...projects.flatMap((p) =>
      p.deliverables
        .filter((d) => d.status !== 'entregado' && d.date && daysUntil(d.date) >= 0 && daysUntil(d.date) <= 14)
        .map((d) => ({ id: 'D' + d.id, date: d.date, label: d.title, project: p, kind: 'Entrega' }))
    ),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 7)

  const activity = (state.activity || []).slice(0, 6)

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* encabezado */}
      <header className="animate-fade-up">
        <p className="text-sm capitalize text-ink-500 dark:text-zinc-400">{fmtDateLong()}</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-[28px]">{greeting()} 👋</h1>
      </header>

      {/* hero: donut global + stats */}
      <div className="mt-6 grid gap-4 lg:grid-cols-[280px,1fr]">
        <div className="card flex items-center gap-5 p-5 animate-fade-up" style={{ animationDelay: '40ms' }}>
          <Donut value={globalPct} size={104} stroke={10}>
            <div className="text-center">
              <p className="text-[22px] font-bold leading-none tabular-nums">{globalPct}%</p>
              <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-ink-400 dark:text-zinc-500">global</p>
            </div>
          </Donut>
          <div className="space-y-1 text-sm">
            <p className="font-semibold">Progreso general</p>
            <p className="text-[13px] leading-snug text-ink-500 dark:text-zinc-400">
              {doneCount} de {allTasks.length} tareas completadas en {projects.length}{' '}
              {projects.length === 1 ? 'proyecto' : 'proyectos'}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard icon={FolderOpen} label="Proyectos" value={projects.length} sub={`${projects.filter((p) => p.status === 'activo').length} activos`} delay={60} />
          <StatCard icon={ListTodo} label="Tareas pendientes" value={pendingCount} tone="text-amber-500" delay={100} />
          <StatCard
            icon={AlertTriangle}
            label="Proyectos atrasados"
            value={lateProjects.length}
            tone={lateProjects.length ? 'text-rose-500' : 'text-emerald-500'}
            sub={lateProjects.length ? lateProjects.map((p) => p.name).join(', ') : 'Todo al día'}
            delay={140}
          />
          <StatCard icon={Wallet} label="Presupuesto usado" value={fmtMoney(totalBudget)} tone="text-emerald-500" delay={180} />
        </div>
      </div>

      {/* proyectos */}
      <section className="mt-8">
        <SectionTitle icon={FolderOpen}>Tus proyectos</SectionTitle>
        {!projects.length && (
          <div className="card mb-4 flex flex-col items-start gap-3 p-5 animate-fade-up sm:flex-row sm:items-center">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark">
              <Sparkles size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Empieza tu primer proyecto</p>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">
                Crea uno desde cero, o genera un proyecto de ejemplo para explorar la app con datos reales.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {hasLegacyData && (
                <button onClick={importLegacyData} className="btn-outline !py-2">
                  <DownloadCloud size={15} /> Importar datos locales
                </button>
              )}
              <button
                onClick={async () => onOpenProject(await createSampleProject())}
                className="btn-primary !py-2"
              >
                <Sparkles size={15} /> Proyecto de ejemplo
              </button>
            </div>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p, i) => (
            <ProjectCard key={p.id} p={p} onOpen={onOpenProject} delay={i * 60} />
          ))}
          <button
            onClick={onNewProject}
            className="group flex min-h-[172px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-black/10 text-ink-400 transition-all hover:border-accent/50 hover:text-accent dark:border-white/10 dark:text-zinc-500 dark:hover:border-accent-dark/50 dark:hover:text-accent-dark"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-black/[0.04] transition-colors group-hover:bg-accent-soft dark:bg-white/[0.06] dark:group-hover:bg-accent-softDark">
              <Plus size={20} />
            </span>
            <span className="text-sm font-medium">Nuevo proyecto</span>
          </button>
        </div>
      </section>

      {/* progreso por proyecto (mini gráfico de barras) */}
      {projects.length > 1 && (
        <section className="mt-8 animate-fade-up">
          <SectionTitle icon={Activity}>Progreso por proyecto</SectionTitle>
          <div className="card space-y-3.5 p-5">
            {projects.map((p) => {
              const v = projectProgress(p)
              return (
                <button key={p.id} onClick={() => onOpenProject(p.id)} className="group block w-full text-left">
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2 font-medium">
                      <span className={cx('h-2 w-2 rounded-full', PROJECT_TYPES[p.type]?.dot)} />
                      <span className="group-hover:underline">{p.name}</span>
                    </span>
                    <span className="tabular-nums text-ink-500 dark:text-zinc-400">{v}%</span>
                  </div>
                  <Progress value={v} />
                </button>
              )
            })}
          </div>
        </section>
      )}

      {/* urgentes + próximas entregas */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <SectionTitle icon={UserCheck}>Mis tareas</SectionTitle>
          <div className="card divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {(() => {
              const mine = projects.flatMap((p) => {
                const myMemberIds = p.members.filter((m) => m.profileId === user?.id).map((m) => m.id)
                if (!myMemberIds.length) return []
                return p.tasks
                  .filter((t) => !isDone(t) && (t.assigneeIds || []).some((id) => myMemberIds.includes(id)))
                  .map((t) => ({ ...t, project: p }))
              }).sort((a, b) => (a.endDate || '9999').localeCompare(b.endDate || '9999')).slice(0, 6)
              if (!mine.length)
                return <p className="px-4 py-5 text-center text-[13px] text-ink-400 dark:text-zinc-500">Nada asignado a ti por ahora. 🎉</p>
              return mine.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                  <button
                    onClick={() => setTaskStatus(t.project.id, t.id, 'hecha')}
                    className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border border-black/20 transition-all hover:border-emerald-500 dark:border-white/25"
                    aria-label="Completar mi tarea"
                  />
                  <button onClick={() => onOpenProject(t.project.id)} className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sm">{t.title}</p>
                    <p className="truncate text-[11px] text-ink-400 dark:text-zinc-500">
                      {t.project.name}
                      {t.endDate ? ` · ${fmtDate(t.endDate)}` : ''}
                    </p>
                  </button>
                  <Badge config={TASK_STATUS[t.status]?.badge}>{TASK_STATUS[t.status]?.label}</Badge>
                  <Badge config={PRIORITIES[t.priority]?.badge}>{PRIORITIES[t.priority]?.label}</Badge>
                </div>
              ))
            })()}
          </div>
        </section>

        <section className="mt-8">
          <SectionTitle icon={Flame}>Tareas urgentes</SectionTitle>
          {urgent.length ? (
            <div className="card divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {urgent.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onOpenProject(t.project.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <span className={cx('h-2 w-2 shrink-0 rounded-full', PRIORITIES[t.priority]?.dot)} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-ink-400 dark:text-zinc-500">{t.project.name}</p>
                  </div>
                  {t.endDate && (
                    <span className={cx('text-xs tabular-nums', daysUntil(t.endDate) < 0 ? 'font-semibold text-rose-500' : 'text-ink-500 dark:text-zinc-400')}>
                      {relDays(t.endDate)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={Flame} title="Nada urgente" hint="Cuando algo apremie, aparecerá aquí." />
          )}
        </section>

        <section>
          <SectionTitle icon={Package}>Próximas entregas</SectionTitle>
          {upcoming.length ? (
            <div className="card divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {upcoming.map((d) => (
                <button
                  key={d.id}
                  onClick={() => onOpenProject(d.project.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <Package size={15} className="shrink-0 text-ink-400 dark:text-zinc-500" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{d.title}</p>
                    <p className="text-xs text-ink-400 dark:text-zinc-500">{d.project.name}</p>
                  </div>
                  <span
                    className={cx(
                      'chip tabular-nums',
                      daysUntil(d.date) < 0
                        ? 'bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300'
                        : daysUntil(d.date) <= 3
                          ? 'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300'
                          : 'bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400'
                    )}
                  >
                    {daysUntil(d.date) < 0 ? 'vencida' : relDays(d.date)}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={Package} title="Sin entregas próximas" hint="Añade entregables dentro de un proyecto." />
          )}
        </section>
      </div>

      {/* calendario + actividad */}
      <div className="mb-10 mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <SectionTitle icon={CalendarDays}>Próximos 14 días</SectionTitle>
          {calendar.length ? (
            <div className="card divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {calendar.map((e) => (
                <button
                  key={e.id}
                  onClick={() => onOpenProject(e.project.id)}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <span className="grid w-12 shrink-0 place-items-center rounded-lg bg-black/[0.04] py-1 text-center dark:bg-white/[0.06]">
                    <span className="text-[10px] font-semibold uppercase text-ink-400 dark:text-zinc-500">{fmtDate(e.date).split(' ')[1]}</span>
                    <span className="text-sm font-bold leading-none tabular-nums">{fmtDate(e.date).split(' ')[0]}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{e.label}</p>
                    <p className="text-xs text-ink-400 dark:text-zinc-500">
                      {e.kind} · {e.project.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <EmptyState icon={CalendarDays} title="Agenda despejada" hint="Sin vencimientos en las próximas dos semanas." />
          )}
        </section>

        <section>
          <SectionTitle icon={Activity}>Actividad reciente</SectionTitle>
          {activity.length ? (
            <div className="card divide-y divide-black/[0.05] dark:divide-white/[0.06]">
              {activity.map((a) => (
                <div key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent dark:bg-accent-dark" />
                  <p className="min-w-0 flex-1 truncate text-sm">{a.text}</p>
                  <span className="shrink-0 text-xs text-ink-400 dark:text-zinc-500">{relTime(a.ts)}</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon={Activity} title="Aún sin actividad" hint="Aquí verás lo último que pasa en tus proyectos." />
          )}
        </section>
      </div>
    </div>
  )
}
