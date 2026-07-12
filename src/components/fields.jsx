import { useEffect, useState } from 'react'
import { Plus, X, Check } from 'lucide-react'
import { cx, uid } from '../lib/utils'
import { Field } from './ui'

// Input / textarea que guarda al perder el foco (autoguardado silencioso)
export function SaveText({ label, value, onSave, placeholder, rows = 0, disabled, mono }) {
  const [v, setV] = useState(value ?? '')
  useEffect(() => setV(value ?? ''), [value])
  const commit = () => {
    if ((value ?? '') !== v) onSave(v)
  }
  const cls = cx('input', rows > 0 && 'resize-y', mono && 'font-mono text-[13px]')
  return (
    <Field label={label}>
      {rows > 0 ? (
        <textarea value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} placeholder={placeholder} rows={rows} className={cls} disabled={disabled} />
      ) : (
        <input value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} placeholder={placeholder} className={cls} disabled={disabled} />
      )}
    </Field>
  )
}

// Lista de ítems marcables (tomas, materiales, requisitos, checklist de producción…)
export function ChecklistField({ items = [], onChange, placeholder = 'Nuevo ítem…', canEdit = true, emptyHint }) {
  const [text, setText] = useState('')

  const add = (e) => {
    e.preventDefault()
    const v = text.trim()
    if (!v) return
    onChange([...items, { id: uid(), text: v, done: false }])
    setText('')
  }
  const toggle = (id) => onChange(items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)))
  const remove = (id) => onChange(items.filter((i) => i.id !== id))

  const done = items.filter((i) => i.done).length

  return (
    <div>
      {items.length > 0 && (
        <p className="mb-2 text-xs tabular-nums text-ink-400 dark:text-zinc-500">
          {done} de {items.length} completados
        </p>
      )}
      <div className="space-y-1">
        {items.map((i) => (
          <div key={i.id} className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
            <button
              onClick={() => canEdit && toggle(i.id)}
              disabled={!canEdit}
              className={cx(
                'grid h-[18px] w-[18px] shrink-0 place-items-center rounded-md border transition-all',
                i.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-black/20 dark:border-white/25',
                canEdit && 'hover:border-emerald-500'
              )}
              aria-label="Marcar ítem"
            >
              {i.done && <Check size={12} strokeWidth={3} />}
            </button>
            <span className={cx('min-w-0 flex-1 text-sm', i.done && 'text-ink-400 line-through dark:text-zinc-500')}>{i.text}</span>
            {canEdit && (
              <button
                onClick={() => remove(i.id)}
                className="rounded-md p-1 text-ink-300 opacity-0 transition-all hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                aria-label="Eliminar ítem"
              >
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      {!items.length && emptyHint && <p className="py-2 text-[13px] text-ink-400 dark:text-zinc-500">{emptyHint}</p>}
      {canEdit && (
        <form onSubmit={add} className="mt-2 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className="input !py-2 text-sm" />
          <button className="btn-outline !px-3 !py-2 shrink-0" disabled={!text.trim()} aria-label="Agregar ítem">
            <Plus size={15} />
          </button>
        </form>
      )}
    </div>
  )
}

// Encabezado de sección dentro de un panel
export function PanelSection({ title, hint, children }) {
  return (
    <section className="card p-4 sm:p-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-ink-400 dark:text-zinc-500">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}
