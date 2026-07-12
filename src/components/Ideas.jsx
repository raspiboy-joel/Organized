import { useState } from 'react'
import { Lightbulb, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { relTime } from '../lib/utils'
import { EmptyState } from './ui'

export default function Ideas({ project }) {
  const { addIdea, deleteIdea } = useApp()
  const [text, setText] = useState('')

  const submit = (e) => {
    e.preventDefault()
    const v = text.trim()
    if (!v) return
    addIdea(project.id, v)
    setText('')
  }

  return (
    <div className="space-y-4">
      {project.canEdit && (<form onSubmit={submit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Apunta una idea antes de que se escape…"
          className="input"
        />
        <button className="btn-primary shrink-0" disabled={!text.trim()}>
          <Plus size={16} /> Guardar
        </button>
      </form>)}

      {project.ideas.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {project.ideas.map((i, idx) => (
            <div
              key={i.id}
              className="group card card-hover relative overflow-hidden p-4 animate-fade-up"
              style={{ animationDelay: `${idx * 40}ms` }}
            >
              <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-400 to-amber-300" />
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-amber-400/15 text-amber-500">
                  <Lightbulb size={15} />
                </span>
                <p className="min-w-0 flex-1 whitespace-pre-wrap text-sm leading-relaxed">{i.text}</p>
                <button
                  onClick={() => deleteIdea(project.id, i.id)}
                  className="rounded-lg p-1.5 text-ink-300 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                  aria-label="Eliminar idea"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="mt-2 pl-[38px] text-[11px] text-ink-400 dark:text-zinc-500">{relTime(i.createdAt)}</p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Lightbulb}
          title="Sin ideas guardadas"
          hint="Este es tu espacio para notas rápidas: enlaces, ocurrencias, cosas por validar."
        />
      )}
    </div>
  )
}
