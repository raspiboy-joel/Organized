import { useState } from 'react'
import { Users, UserPlus, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { isDone } from '../lib/utils'
import { Avatar, EmptyState, ConfirmDialog, Progress } from './ui'

export default function Team({ project }) {
  const { addMember, removeMember } = useApp()
  const [name, setName] = useState('')
  const [confirm, setConfirm] = useState(null)

  const submit = (e) => {
    e.preventDefault()
    const v = name.trim()
    if (!v) return
    addMember(project.id, v)
    setName('')
  }

  const statsFor = (mid) => {
    const assigned = project.tasks.filter((t) => (t.assigneeIds || []).includes(mid))
    const subAssigned = project.tasks.flatMap((t) => t.subtasks.filter((s) => (s.assigneeIds || []).includes(mid)))
    const done = assigned.filter(isDone).length
    return { total: assigned.length, done, subs: subAssigned.length }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre de la persona…"
          className="input"
        />
        <button className="btn-primary shrink-0" disabled={!name.trim()}>
          <UserPlus size={16} /> Añadir
        </button>
      </form>

      {project.members.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {project.members.map((m, i) => {
            const s = statsFor(m.id)
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0
            return (
              <div key={m.id} className="group card card-hover p-4 animate-fade-up" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-center gap-3">
                  <Avatar name={m.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="text-xs text-ink-400 dark:text-zinc-500">
                      {s.total} {s.total === 1 ? 'tarea' : 'tareas'}
                      {s.subs > 0 && ` · ${s.subs} subtareas`}
                    </p>
                  </div>
                  <button
                    onClick={() => setConfirm(m)}
                    className="rounded-lg p-1.5 text-ink-300 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                    aria-label="Quitar del equipo"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {s.total > 0 && (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[11px] text-ink-400 dark:text-zinc-500">
                      <span>{s.done} completadas</span>
                      <span className="tabular-nums">{pct}%</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title="Aún no hay equipo"
          hint="Añade a las personas del grupo para asignarles tareas y subtareas."
        />
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => removeMember(project.id, confirm.id)}
        title="Quitar del equipo"
        message={`${confirm?.name} saldrá del equipo y quedará sin tareas asignadas. Esta acción no se puede deshacer.`}
        confirmLabel="Quitar"
      />
    </div>
  )
}
