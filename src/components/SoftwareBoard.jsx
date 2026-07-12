import { useState } from 'react'
import { Plus, X, Tag } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { uid, fmtDate, todayISO } from '../lib/utils'
import { SaveText, ChecklistField, PanelSection } from './fields'

export default function SoftwareBoard({ project }) {
  const { updateTemplateData } = useApp()
  const sw = project.templateData?.software || { features: [], bugs: [], versions: [], roadmap: '', docs: '' }
  const canEdit = project.canEdit
  const save = (patch) => updateTemplateData(project.id, { software: { ...sw, ...patch } })

  const [ver, setVer] = useState({ tag: '', notes: '' })
  const addVersion = (e) => {
    e.preventDefault()
    if (!ver.tag.trim()) return
    save({ versions: [{ id: uid(), tag: ver.tag.trim(), notes: ver.notes.trim(), date: todayISO() }, ...sw.versions] })
    setVer({ tag: '', notes: '' })
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <PanelSection title="Funcionalidades pendientes" hint="Features y módulos por desarrollar.">
          <ChecklistField
            items={sw.features}
            onChange={(features) => save({ features })}
            placeholder="Ej. Exportar reporte en PDF…"
            canEdit={canEdit}
            emptyHint="Agrega las funcionalidades del roadmap inmediato."
          />
        </PanelSection>
        <PanelSection title="Bugs" hint="Errores por corregir; márcalos al resolverlos.">
          <ChecklistField
            items={sw.bugs}
            onChange={(bugs) => save({ bugs })}
            placeholder="Ej. El login falla con correos en mayúsculas…"
            canEdit={canEdit}
            emptyHint="Sin bugs registrados. Ojalá dure."
          />
        </PanelSection>
      </div>

      <PanelSection title="Versiones" hint="Historial de releases del proyecto.">
        {canEdit && (
          <form onSubmit={addVersion} className="mb-3 flex flex-col gap-2 sm:flex-row">
            <input value={ver.tag} onChange={(e) => setVer((v) => ({ ...v, tag: e.target.value }))} placeholder="v1.2.0" className="input !py-2 sm:w-32" />
            <input value={ver.notes} onChange={(e) => setVer((v) => ({ ...v, notes: e.target.value }))} placeholder="Notas de la versión (opcional)…" className="input !py-2 flex-1" />
            <button className="btn-outline !px-3 !py-2 shrink-0" disabled={!ver.tag.trim()}>
              <Plus size={15} /> Registrar
            </button>
          </form>
        )}
        {sw.versions.length ? (
          <div className="space-y-1.5">
            {sw.versions.map((v) => (
              <div key={v.id} className="group flex items-start gap-3 rounded-xl px-2 py-1.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
                <span className="mt-0.5 flex shrink-0 items-center gap-1 rounded-lg bg-accent-soft px-2 py-0.5 text-[11px] font-bold text-accent dark:bg-accent-softDark dark:text-accent-dark">
                  <Tag size={11} /> {v.tag}
                </span>
                <div className="min-w-0 flex-1">
                  {v.notes && <p className="text-sm">{v.notes}</p>}
                  <p className="text-[11px] tabular-nums text-ink-400 dark:text-zinc-500">{fmtDate(v.date)}</p>
                </div>
                {canEdit && (
                  <button
                    onClick={() => save({ versions: sw.versions.filter((x) => x.id !== v.id) })}
                    className="rounded-md p-1 text-ink-300 opacity-0 transition-all hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                    aria-label="Eliminar versión"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-ink-400 dark:text-zinc-500">Registra tu primera versión cuando publiques.</p>
        )}
      </PanelSection>

      <div className="grid gap-4 lg:grid-cols-2">
        <PanelSection title="Roadmap">
          <SaveText value={sw.roadmap} onSave={(v) => save({ roadmap: v })} placeholder={'Q3: módulo de reportes\nQ4: app móvil…'} rows={5} disabled={!canEdit} />
        </PanelSection>
        <PanelSection title="Documentación" hint="Notas técnicas, decisiones y enlaces.">
          <SaveText value={sw.docs} onSave={(v) => save({ docs: v })} placeholder="Arquitectura, endpoints, credenciales de prueba, enlaces al repo…" rows={5} disabled={!canEdit} mono />
        </PanelSection>
      </div>
    </div>
  )
}
