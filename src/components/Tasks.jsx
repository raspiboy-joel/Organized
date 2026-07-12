import { useMemo, useState } from 'react'
import {
  Plus,
  ChevronDown,
  GripVertical,
  Trash2,
  Pencil,
  Check,
  ListTodo,
  CalendarDays,
  AlignLeft,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PRIORITIES, TASK_STATUS } from '../lib/constants'
import { cx, isDone, daysUntil, fmtDate, todayISO } from '../lib/utils'
import { Badge, AvatarStack, EmptyState, Modal, ConfirmDialog, Field, PeoplePicker, Avatar } from './ui'

const nextStatus = { pendiente: 'progreso', progreso: 'hecha', hecha: 'pendiente' }

// ---------------------------------------------------------------- modal de tarea (crear/editar)
function TaskModal({ open, onClose, project, task }) {
  const { addTask, updateTask, setTaskStatus } = useApp()
  const editing = !!task
  const [form, setForm] = useState(() => ({
    title: task?.title || '',
    description: task?.description || '',
    priority: task?.priority || 'media',
    status: task?.status || 'pendiente',
    startDate: task?.startDate || '',
    endDate: task?.endDate || '',
    assigneeIds: task?.assigneeIds || [],
  }))
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    if (editing) {
      updateTask(project.id, task.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        startDate: form.startDate,
        endDate: form.endDate,
        assigneeIds: form.assigneeIds,
      })
      if (form.status !== task.status) setTaskStatus(project.id, task.id, form.status)
    } else {
      addTask(project.id, { ...form, title: form.title.trim(), description: form.description.trim() })
    }
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar tarea' : 'Nueva tarea'} wide>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nombre">
          <input autoFocus value={form.title} onChange={(e) => set('title')(e.target.value)} placeholder="¿Qué hay que hacer?" className="input" />
        </Field>
        <Field label="Descripción">
          <textarea
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            placeholder="Detalles, contexto o criterios de terminado (opcional)"
            rows={3}
            className="input resize-y"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Prioridad">
            <select value={form.priority} onChange={(e) => set('priority')(e.target.value)} className="input">
              {Object.entries(PRIORITIES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Estado">
            <select value={form.status} onChange={(e) => set('status')(e.target.value)} className="input">
              {Object.entries(TASK_STATUS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Inicio">
            <input type="date" value={form.startDate} onChange={(e) => set('startDate')(e.target.value)} className="input" />
          </Field>
          <Field label="Fin">
            <input type="date" value={form.endDate} min={form.startDate || undefined} onChange={(e) => set('endDate')(e.target.value)} className="input" />
          </Field>
        </div>
        {project.category === 'grupo' && (
          <Field label="Responsables">
            <PeoplePicker members={project.members} value={form.assigneeIds} onChange={set('assigneeIds')} />
          </Field>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">Cancelar</button>
          <button className="btn-primary" disabled={!form.title.trim()}>
            {editing ? 'Guardar cambios' : 'Crear tarea'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------- modal de subtarea
function SubtaskModal({ open, onClose, project, task, subtask }) {
  const { updateSubtask } = useApp()
  const [form, setForm] = useState(() => ({
    title: subtask?.title || '',
    priority: subtask?.priority || 'media',
    dueDate: subtask?.dueDate || '',
    done: !!subtask?.done,
    assigneeIds: subtask?.assigneeIds || [],
  }))
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    updateSubtask(project.id, task.id, subtask.id, { ...form, title: form.title.trim() })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar subtarea">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nombre">
          <input autoFocus value={form.title} onChange={(e) => set('title')(e.target.value)} className="input" />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Prioridad">
            <select value={form.priority} onChange={(e) => set('priority')(e.target.value)} className="input">
              {Object.entries(PRIORITIES).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Fecha">
            <input type="date" value={form.dueDate} onChange={(e) => set('dueDate')(e.target.value)} className="input" />
          </Field>
        </div>
        <Field label="Estado">
          <div className="flex gap-2">
            {[
              { v: false, label: 'Pendiente' },
              { v: true, label: 'Completada' },
            ].map((o) => (
              <button
                key={String(o.v)}
                type="button"
                onClick={() => set('done')(o.v)}
                className={cx(
                  'chip border',
                  form.done === o.v
                    ? 'border-accent/40 bg-accent/10 text-accent dark:border-accent-dark/40 dark:bg-accent-dark/10 dark:text-accent-dark'
                    : 'border-black/10 text-ink-500 dark:border-white/10 dark:text-zinc-400'
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </Field>
        {project.category === 'grupo' && (
          <Field label="Responsables">
            <PeoplePicker members={project.members} value={form.assigneeIds} onChange={set('assigneeIds')} />
          </Field>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">Cancelar</button>
          <button className="btn-primary" disabled={!form.title.trim()}>Guardar</button>
        </div>
      </form>
    </Modal>
  )
}

// ---------------------------------------------------------------- fila de subtarea
function SubtaskRow({ project, task, st }) {
  const { toggleSubtask, deleteSubtask } = useApp()
  const [editOpen, setEditOpen] = useState(false)
  const names = (st.assigneeIds || []).map((id) => project.members.find((m) => m.id === id)?.name).filter(Boolean)
  const overdue = !st.done && st.dueDate && st.dueDate < todayISO()

  return (
    <div className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
      <button
        onClick={() => toggleSubtask(project.id, task.id, st.id)}
        className={cx(
          'grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border transition-all',
          st.done
            ? 'border-emerald-500 bg-emerald-500 text-white'
            : 'border-black/20 hover:border-accent dark:border-white/25 dark:hover:border-accent-dark'
        )}
        aria-label="Completar subtarea"
      >
        {st.done && <Check size={12} strokeWidth={3} />}
      </button>
      <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', PRIORITIES[st.priority]?.dot)} />
      <span className={cx('min-w-0 flex-1 truncate text-[13px]', st.done && 'text-ink-400 line-through dark:text-zinc-500')}>{st.title}</span>
      {st.dueDate && (
        <span className={cx('shrink-0 text-[11px] tabular-nums', overdue ? 'font-semibold text-rose-500' : 'text-ink-400 dark:text-zinc-500')}>
          {fmtDate(st.dueDate)}
        </span>
      )}
      <AvatarStack names={names} size="xs" max={3} />
      <span className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100">
        <button onClick={() => setEditOpen(true)} className="rounded-md p-1 text-ink-400 hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100" aria-label="Editar subtarea">
          <Pencil size={13} />
        </button>
        <button onClick={() => deleteSubtask(project.id, task.id, st.id)} className="rounded-md p-1 text-ink-400 hover:bg-rose-500/10 hover:text-rose-500 dark:text-zinc-500" aria-label="Eliminar subtarea">
          <Trash2 size={13} />
        </button>
      </span>
      {editOpen && <SubtaskModal open onClose={() => setEditOpen(false)} project={project} task={task} subtask={st} />}
    </div>
  )
}

// ---------------------------------------------------------------- ítem de tarea
function TaskItem({ project, t, onDragStart, onDragOver, onDrop, dragging, over }) {
  const { toggleTask, deleteTask, setTaskStatus, addSubtask } = useApp()
  const [expanded, setExpanded] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [newSub, setNewSub] = useState('')

  const done = isDone(t)
  const names = (t.assigneeIds || []).map((id) => project.members.find((m) => m.id === id)?.name).filter(Boolean)
  const doneSubs = t.subtasks.filter((s) => s.done).length
  const overdue = !done && t.endDate && daysUntil(t.endDate) < 0

  const submitSub = (e) => {
    e.preventDefault()
    const v = newSub.trim()
    if (!v) return
    addSubtask(project.id, t.id, { title: v })
    setNewSub('')
  }

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, t.id)}
      onDragOver={(e) => onDragOver(e, t.id)}
      onDrop={(e) => onDrop(e, t.id)}
      className={cx(
        'card transition-all duration-150',
        dragging && 'opacity-40',
        over && 'ring-2 ring-accent/50 dark:ring-accent-dark/50'
      )}
    >
      <div className="flex items-center gap-2.5 px-3 py-3 sm:px-4">
        <span className="hidden cursor-grab text-ink-300 active:cursor-grabbing dark:text-zinc-600 sm:block" aria-hidden>
          <GripVertical size={15} />
        </span>

        <button
          onClick={() => toggleTask(project.id, t.id)}
          className={cx(
            'grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-2 transition-all duration-200',
            done
              ? 'scale-100 border-emerald-500 bg-emerald-500 text-white'
              : 'border-black/20 hover:border-accent hover:scale-105 dark:border-white/25 dark:hover:border-accent-dark'
          )}
          aria-label="Completar tarea"
        >
          {done && <Check size={13} strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1">
          <p className={cx('truncate text-sm font-medium', done && 'text-ink-400 line-through dark:text-zinc-500')}>{t.title}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-ink-400 dark:text-zinc-500">
            {t.description && (
              <span className="flex items-center gap-1"><AlignLeft size={11} /> desc</span>
            )}
            {t.subtasks.length > 0 && (
              <span className="tabular-nums">{doneSubs}/{t.subtasks.length} subtareas</span>
            )}
            {t.endDate && (
              <span className={cx('flex items-center gap-1 tabular-nums', overdue && 'font-semibold text-rose-500')}>
                <CalendarDays size={11} /> {fmtDate(t.endDate)}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => setTaskStatus(project.id, t.id, nextStatus[t.status] || 'pendiente')}
          title="Cambiar estado"
          className="hidden sm:block"
        >
          <Badge config={TASK_STATUS[t.status]?.badge}>{TASK_STATUS[t.status]?.label}</Badge>
        </button>
        <Badge config={PRIORITIES[t.priority]?.badge} className="hidden sm:inline-flex">{PRIORITIES[t.priority]?.label}</Badge>
        <AvatarStack names={names} size="sm" max={3} />

        <span className="flex shrink-0 items-center">
          <button onClick={() => setEditOpen(true)} className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100" aria-label="Editar tarea">
            <Pencil size={15} />
          </button>
          <button onClick={() => setConfirmDel(true)} className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-rose-500/10 hover:text-rose-500 dark:text-zinc-500" aria-label="Eliminar tarea">
            <Trash2 size={15} />
          </button>
          <button
            onClick={() => setExpanded((x) => !x)}
            className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
            aria-label="Expandir"
          >
            <ChevronDown size={16} className={cx('transition-transform duration-200', expanded && 'rotate-180')} />
          </button>
        </span>
      </div>

      {expanded && (
        <div className="border-t border-black/[0.05] px-4 pb-3.5 pt-3 animate-fade-in dark:border-white/[0.06] sm:px-5">
          {t.description && <p className="mb-3 text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">{t.description}</p>}
          <div className="space-y-0.5">
            {t.subtasks.map((st) => (
              <SubtaskRow key={st.id} project={project} task={t} st={st} />
            ))}
          </div>
          <form onSubmit={submitSub} className="mt-2 flex gap-2">
            <input
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              placeholder="Añadir subtarea…"
              className="input !py-2 !text-[13px]"
            />
            <button className="btn-outline shrink-0 !px-3 !py-2" disabled={!newSub.trim()} aria-label="Añadir subtarea">
              <Plus size={15} />
            </button>
          </form>
        </div>
      )}

      {editOpen && <TaskModal open onClose={() => setEditOpen(false)} project={project} task={t} />}
      <ConfirmDialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        onConfirm={() => deleteTask(project.id, t.id)}
        title="Eliminar tarea"
        message={`Se eliminará «${t.title}» junto con sus subtareas. Esta acción no se puede deshacer.`}
      />
    </div>
  )
}

// ---------------------------------------------------------------- lista principal
export default function Tasks({ project }) {
  const { moveTask } = useApp()
  const [filter, setFilter] = useState('todas')
  const [hideDone, setHideDone] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)

  const tasks = useMemo(
    () =>
      project.tasks.filter((t) => {
        if (filter !== 'todas' && t.priority !== filter) return false
        if (hideDone && isDone(t)) return false
        return true
      }),
    [project.tasks, filter, hideDone]
  )

  const onDragStart = (e, id) => {
    setDragId(id)
    e.dataTransfer.effectAllowed = 'move'
  }
  const onDragOver = (e, id) => {
    e.preventDefault()
    if (id !== overId) setOverId(id)
  }
  const onDrop = (e, id) => {
    e.preventDefault()
    if (dragId && dragId !== id) moveTask(project.id, dragId, id)
    setDragId(null)
    setOverId(null)
  }

  return (
    <div className="space-y-4" onDragEnd={() => (setDragId(null), setOverId(null))}>
      {/* filtros */}
      <div className="flex flex-wrap items-center gap-2">
        {['todas', 'alta', 'media', 'baja'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cx(
              'chip border capitalize',
              filter === f
                ? 'border-accent/40 bg-accent/10 font-semibold text-accent dark:border-accent-dark/40 dark:bg-accent-dark/10 dark:text-accent-dark'
                : 'border-black/10 text-ink-500 hover:border-black/25 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/25'
            )}
          >
            {f !== 'todas' && <span className={cx('h-1.5 w-1.5 rounded-full', PRIORITIES[f]?.dot)} />}
            {f}
          </button>
        ))}
        <label className="ml-auto flex cursor-pointer select-none items-center gap-2 text-[13px] text-ink-500 dark:text-zinc-400">
          <input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} className="h-3.5 w-3.5 accent-[#5B5BD6]" />
          Ocultar completadas
        </label>
        {project.canEdit && (
          <button onClick={() => setNewOpen(true)} className="btn-primary !py-2">
            <Plus size={16} /> Nueva tarea
          </button>
        )}
      </div>

      {/* lista */}
      {tasks.length ? (
        <div className="space-y-2">
          {tasks.map((t) => (
            <TaskItem
              key={t.id}
              project={project}
              t={t}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDrop={onDrop}
              dragging={dragId === t.id}
              over={overId === t.id && dragId !== t.id}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={ListTodo}
          title={project.tasks.length ? 'Nada con este filtro' : 'Sin tareas todavía'}
          hint={project.tasks.length ? 'Prueba con otro filtro o muestra las completadas.' : 'Crea la primera tarea para arrancar el proyecto.'}
          action={
            !project.tasks.length &&
            project.canEdit && (
              <button onClick={() => setNewOpen(true)} className="btn-primary mt-2">
                <Plus size={16} /> Nueva tarea
              </button>
            )
          }
        />
      )}

      {newOpen && <TaskModal open onClose={() => setNewOpen(false)} project={project} />}
    </div>
  )
}
