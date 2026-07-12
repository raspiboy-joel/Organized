import { useState } from 'react'
import { Plus, X, CalendarDays, User2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { uid, fmtDate, daysUntil, relDays, todayISO } from '../lib/utils'
import { cx } from '../lib/utils'
import { SaveText, PanelSection } from './fields'

export default function BusinessPanel({ project }) {
  const { updateTemplateData } = useApp()
  const biz = project.templateData?.business || { clients: [], keyDates: [], tracking: '', resources: '' }
  const canEdit = project.canEdit
  const save = (patch) => updateTemplateData(project.id, { business: { ...biz, ...patch } })

  const [client, setClient] = useState({ name: '', contact: '' })
  const addClient = (e) => {
    e.preventDefault()
    if (!client.name.trim()) return
    save({ clients: [...biz.clients, { id: uid(), name: client.name.trim(), contact: client.contact.trim(), notes: '' }] })
    setClient({ name: '', contact: '' })
  }

  const [kd, setKd] = useState({ date: todayISO(), text: '' })
  const addDate = (e) => {
    e.preventDefault()
    if (!kd.text.trim()) return
    save({ keyDates: [...biz.keyDates, { id: uid(), date: kd.date, text: kd.text.trim() }].sort((a, b) => a.date.localeCompare(b.date)) })
    setKd({ date: todayISO(), text: '' })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <PanelSection title="Clientes" hint="Tu cartera dentro de este proyecto.">
          {canEdit && (
            <form onSubmit={addClient} className="mb-3 flex flex-col gap-2 sm:flex-row">
              <input value={client.name} onChange={(e) => setClient((c) => ({ ...c, name: e.target.value }))} placeholder="Nombre del cliente…" className="input !py-2 flex-1" />
              <input value={client.contact} onChange={(e) => setClient((c) => ({ ...c, contact: e.target.value }))} placeholder="Contacto (opcional)" className="input !py-2 flex-1" />
              <button className="btn-outline !px-3 !py-2 shrink-0" disabled={!client.name.trim()} aria-label="Agregar cliente">
                <Plus size={15} />
              </button>
            </form>
          )}
          {biz.clients.length ? (
            <div className="space-y-1.5">
              {biz.clients.map((c) => (
                <div key={c.id} className="group flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400">
                    <User2 size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    {c.contact && <p className="truncate text-xs text-ink-400 dark:text-zinc-500">{c.contact}</p>}
                  </div>
                  {canEdit && (
                    <button
                      onClick={() => save({ clients: biz.clients.filter((x) => x.id !== c.id) })}
                      className="rounded-md p-1 text-ink-300 opacity-0 transition-all hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                      aria-label="Eliminar cliente"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-ink-400 dark:text-zinc-500">Aún no registras clientes.</p>
          )}
        </PanelSection>

        <PanelSection title="Fechas importantes" hint="Vencimientos, reuniones y entregas clave.">
          {canEdit && (
            <form onSubmit={addDate} className="mb-3 flex flex-col gap-2 sm:flex-row">
              <input type="date" value={kd.date} onChange={(e) => setKd((v) => ({ ...v, date: e.target.value }))} className="input !py-2 sm:w-40" />
              <input value={kd.text} onChange={(e) => setKd((v) => ({ ...v, text: e.target.value }))} placeholder="¿Qué pasa ese día?" className="input !py-2 flex-1" />
              <button className="btn-outline !px-3 !py-2 shrink-0" disabled={!kd.text.trim()} aria-label="Agregar fecha">
                <Plus size={15} />
              </button>
            </form>
          )}
          {biz.keyDates.length ? (
            <div className="space-y-1.5">
              {biz.keyDates.map((d) => {
                const past = daysUntil(d.date) < 0
                return (
                  <div key={d.id} className="group flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                    <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-xl', past ? 'bg-black/[0.05] text-ink-400 dark:bg-white/[0.06] dark:text-zinc-500' : 'bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark')}>
                      <CalendarDays size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cx('truncate text-sm', past && 'text-ink-400 dark:text-zinc-500')}>{d.text}</p>
                      <p className="text-[11px] tabular-nums text-ink-400 dark:text-zinc-500">
                        {fmtDate(d.date)} · {past ? 'pasada' : relDays(d.date)}
                      </p>
                    </div>
                    {canEdit && (
                      <button
                        onClick={() => save({ keyDates: biz.keyDates.filter((x) => x.id !== d.id) })}
                        className="rounded-md p-1 text-ink-300 opacity-0 transition-all hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                        aria-label="Eliminar fecha"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-[13px] text-ink-400 dark:text-zinc-500">Sin fechas registradas.</p>
          )}
        </PanelSection>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelSection title="Seguimiento" hint="Estado general, acuerdos y próximos pasos.">
          <SaveText value={biz.tracking} onSave={(v) => save({ tracking: v })} placeholder="Notas de seguimiento del negocio…" rows={5} disabled={!canEdit} />
        </PanelSection>
        <PanelSection title="Recursos" hint="Lo que necesitas para operar.">
          <SaveText value={biz.resources} onSave={(v) => save({ resources: v })} placeholder="Personal, herramientas, proveedores, licencias…" rows={5} disabled={!canEdit} />
        </PanelSection>
      </div>
    </div>
  )
}
