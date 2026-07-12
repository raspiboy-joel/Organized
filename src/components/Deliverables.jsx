import { useState } from 'react'
import { Package, Plus, Trash2, Pencil, StickyNote } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { DELIVERABLE_STATUS } from '../lib/constants'
import { cx, fmtDate, daysUntil, relDays, todayISO } from '../lib/utils'
import { Badge, Avatar, EmptyState, Modal, ConfirmDialog, Field } from './ui'

function DeliverableModal({ open, onClose, project, deliverable }) {
  const { addDeliverable, updateDeliverable } = useApp()
  const editing = !!deliverable
  const [form, setForm] = useState(() => ({
    title: deliverable?.title || '',
    description: deliverable?.description || '',
    assigneeId: deliverable?.assigneeId || '',
    date: deliverable?.date || todayISO(),
    status: deliverable?.status || 'pendiente',
    notes: deliverable?.notes || '',
  }))
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    const data = { ...form, title: form.title.trim(), assigneeId: form.assigneeId || null }
    if (editing) updateDeliverable(project.id, deliverable.id, data)
    else addDeliverable(project.id, data)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar entregable' : 'Nuevo entregable'} wide>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Título">
          <input autoFocus value={form.title} onChange={(e) => set('title')(e.target.value)} placeholder="Ej. Informe final" className="input" />
        </Field>
        <Field label="Descripción">
          <textarea
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            placeholder="¿Qué incluye este entregable? (opcional)"
            rows={2}
            className="input resize-y"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Fecha de entrega">
            <input type="date" value={form.date} onChange={(e) => set('date')(e.target.value)} className="input" />
          </Field>
          <Field label="Estado">
            <select value={form.status} onChange={(e) => set('status')(e.target.value)} className="input">
              {Object.entries(DELIVERABLE_STATUS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>
        </div>
        {project.members.length > 0 && (
          <Field label="Responsable">
            <select value={form.assigneeId} onChange={(e) => set('assigneeId')(e.target.value)} className="input">
              <option value="">Sin responsable</option>
              {project.members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Notas">
          <textarea
            value={form.notes}
            onChange={(e) => set('notes')(e.target.value)}
            placeholder="Criterios de aceptación, enlaces, recordatorios… (opcional)"
            rows={2}
            className="input resize-y"
          />
        </Field>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">Cancelar</button>
          <button className="btn-primary" disabled={!form.title.trim()}>
            {editing ? 'Guardar cambios' : 'Crear entregable'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Deliverables({ project }) {
  const { toggleDeliverable, deleteDeliverable } = useApp()
  const [modal, setModal] = useState(null) // 'new' | deliverable
  const [confirm, setConfirm] = useState(null)

  const sorted = [...project.deliverables].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))

  return (
    <div className="space-y-4">
      {project.canEdit && (
        <div className="flex justify-end">
          <button onClick={() => setModal('new')} className="btn-primary !py-2">
            <Plus size={16} /> Nuevo entregable
          </button>
        </div>
      )}

      {sorted.length ? (
        <div className="space-y-2">
          {sorted.map((d, i) => {
            const overdue = d.status !== 'entregado' && d.date && daysUntil(d.date) < 0
            const assignee = project.members.find((m) => m.id === d.assigneeId)
            return (
              <div key={d.id} className="group card p-4 animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                <div className="flex items-start gap-3">
                  <span
                    className={cx(
                      'mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                      d.status === 'entregado'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : overdue
                          ? 'bg-rose-500/10 text-rose-500'
                          : 'bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark'
                    )}
                  >
                    <Package size={17} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className={cx('text-sm font-semibold', d.status === 'entregado' && 'text-ink-400 line-through dark:text-zinc-500')}>
                        {d.title}
                      </p>
                      <button onClick={() => toggleDeliverable(project.id, d.id)} title="Cambiar estado">
                        <Badge config={DELIVERABLE_STATUS[d.status]?.badge}>{DELIVERABLE_STATUS[d.status]?.label}</Badge>
                      </button>
                      {overdue && (
                        <Badge config="bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300">vencido</Badge>
                      )}
                    </div>
                    {d.description && <p className="mt-1 text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">{d.description}</p>}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-400 dark:text-zinc-500">
                      {d.date && (
                        <span className={cx('tabular-nums', overdue && 'font-semibold text-rose-500')}>
                          {fmtDate(d.date)} · {daysUntil(d.date) < 0 && d.status !== 'entregado' ? 'vencida' : relDays(d.date)}
                        </span>
                      )}
                      {assignee && (
                        <span className="flex items-center gap-1.5">
                          <Avatar name={assignee.name} size="xs" /> {assignee.name}
                        </span>
                      )}
                      {d.notes && (
                        <span className="flex items-center gap-1" title={d.notes}>
                          <StickyNote size={12} /> nota
                        </span>
                      )}
                    </div>
                    {d.notes && (
                      <p className="mt-2 rounded-xl bg-black/[0.03] px-3 py-2 text-[12px] leading-relaxed text-ink-500 dark:bg-white/[0.04] dark:text-zinc-400">
                        {d.notes}
                      </p>
                    )}
                  </div>

                  <span className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100">
                    <button onClick={() => setModal(d)} className="rounded-lg p-1.5 text-ink-400 hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100" aria-label="Editar entregable">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => setConfirm(d)} className="rounded-lg p-1.5 text-ink-400 hover:bg-rose-500/10 hover:text-rose-500 dark:text-zinc-500" aria-label="Eliminar entregable">
                      <Trash2 size={15} />
                    </button>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title="Sin entregables"
          hint="Registra lo que debes entregar y cuándo; te avisaremos de los vencidos."
          action={
            <button onClick={() => setModal('new')} className="btn-primary mt-2">
              <Plus size={16} /> Nuevo entregable
            </button>
          }
        />
      )}

      {modal && (
        <DeliverableModal
          open
          onClose={() => setModal(null)}
          project={project}
          deliverable={modal === 'new' ? null : modal}
        />
      )}
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => deleteDeliverable(project.id, confirm.id)}
        title="Eliminar entregable"
        message={`Se eliminará «${confirm?.title}». Esta acción no se puede deshacer.`}
      />
    </div>
  )
}
