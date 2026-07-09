import { useState } from 'react'
import { Target, ListChecks, Scale, Sparkles, StickyNote, Plus, Trash2, Check } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { SectionTitle } from './ui'

function AutosaveArea({ label, icon: Icon, value, onSave, placeholder, rows = 4 }) {
  const [draft, setDraft] = useState(value)
  const [saved, setSaved] = useState(false)
  const commit = () => {
    if (draft !== value) {
      onSave(draft)
      setSaved(true)
      setTimeout(() => setSaved(false), 1600)
    }
  }
  return (
    <div className="card p-5 animate-fade-up">
      <SectionTitle icon={Icon} right={saved && <span className="flex items-center gap-1 text-xs font-medium text-emerald-500"><Check size={13} /> Guardado</span>}>
        {label}
      </SectionTitle>
      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        placeholder={placeholder}
        rows={rows}
        className="input resize-y !leading-relaxed"
      />
    </div>
  )
}

export default function Structure({ project: p }) {
  const { updateStructure, addSpecific, updateSpecific, deleteSpecific } = useApp()
  const s = p.structure
  const [newSpec, setNewSpec] = useState('')

  const submitSpec = (e) => {
    e.preventDefault()
    const t = newSpec.trim()
    if (!t) return
    addSpecific(p.id, t)
    setNewSpec('')
  }

  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">
        Esta sección es opcional: úsala si quieres darle una base formal a tu proyecto. Todo se guarda automáticamente al salir de cada campo.
      </p>

      <AutosaveArea
        label="Objetivo general"
        icon={Target}
        value={s.objective}
        onSave={(v) => updateStructure(p.id, { objective: v })}
        placeholder="¿Qué quieres lograr con este proyecto, en una o dos frases?"
        rows={3}
      />

      <div className="card p-5 animate-fade-up">
        <SectionTitle icon={ListChecks}>Objetivos específicos</SectionTitle>
        <div className="space-y-2">
          {s.specifics.map((sp, i) => (
            <div key={sp.id} className="group flex items-start gap-2.5">
              <span className="mt-2 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-accent-soft text-[11px] font-bold text-accent dark:bg-accent-softDark dark:text-accent-dark">
                {i + 1}
              </span>
              <input
                defaultValue={sp.text}
                onBlur={(e) => {
                  const v = e.target.value.trim()
                  if (v && v !== sp.text) updateSpecific(p.id, sp.id, v)
                }}
                className="input !py-2"
              />
              <button
                onClick={() => deleteSpecific(p.id, sp.id)}
                className="mt-1 rounded-lg p-1.5 text-ink-300 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                aria-label="Eliminar objetivo"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {!s.specifics.length && (
            <p className="rounded-xl border border-dashed border-black/10 px-4 py-3 text-[13px] text-ink-400 dark:border-white/10 dark:text-zinc-500">
              Aún no hay objetivos específicos. Agrega los que necesites.
            </p>
          )}
        </div>
        <form onSubmit={submitSpec} className="mt-3 flex gap-2">
          <input
            value={newSpec}
            onChange={(e) => setNewSpec(e.target.value)}
            placeholder="Nuevo objetivo específico…"
            className="input"
          />
          <button className="btn-primary shrink-0" disabled={!newSpec.trim()}>
            <Plus size={16} /> Agregar
          </button>
        </form>
      </div>

      <AutosaveArea
        label="Justificación"
        icon={Scale}
        value={s.justification}
        onSave={(v) => updateStructure(p.id, { justification: v })}
        placeholder="¿Por qué vale la pena hacer este proyecto? ¿Qué problema resuelve?"
      />

      <AutosaveArea
        label="Impacto esperado"
        icon={Sparkles}
        value={s.impact}
        onSave={(v) => updateStructure(p.id, { impact: v })}
        placeholder="¿Qué cambia si el proyecto sale bien? ¿Quién se beneficia y cómo?"
      />

      <AutosaveArea
        label="Observaciones"
        icon={StickyNote}
        value={s.notes}
        onSave={(v) => updateStructure(p.id, { notes: v })}
        placeholder="Notas libres: riesgos, acuerdos, pendientes de definir…"
      />
    </div>
  )
}
