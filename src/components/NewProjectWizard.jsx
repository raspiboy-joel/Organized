import { useState } from 'react'
import { GraduationCap, User, Clapperboard, Youtube, ArrowLeft, Code2, Briefcase, Compass } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PROJECT_TYPES, PERSONAL_SUBTYPES } from '../lib/constants'
import { cx } from '../lib/utils'
import { Modal, Field } from './ui'

const TYPE_ICONS = { escolar: GraduationCap, personal: User, video_corto: Clapperboard, video_youtube: Youtube }
const SUB_ICONS = { general: Compass, software: Code2, negocio: Briefcase }

export default function NewProjectWizard({ open, onClose, onCreated }) {
  const { addProject } = useApp()
  const [step, setStep] = useState(0) // 0 tipo · 1 subtipo (personal) · 2 datos
  const [type, setType] = useState(null)
  const [subtype, setSubtype] = useState('general')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const reset = () => {
    setStep(0)
    setType(null)
    setSubtype('general')
    setName('')
    setDescription('')
  }

  const close = () => {
    reset()
    onClose()
  }

  const pickType = (t) => {
    setType(t)
    setStep(t === 'personal' ? 1 : 2)
  }

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const id = addProject({ name: name.trim(), description: description.trim(), type, subtype })
    close()
    onCreated(id)
  }

  const titles = ['¿Qué tipo de proyecto es?', '¿Qué clase de proyecto personal?', 'Dale nombre a tu proyecto']

  return (
    <Modal open={open} onClose={close} title={titles[step]} wide>
      {step > 0 && (
        <button
          onClick={() => setStep(step === 2 && type === 'personal' ? 1 : 0)}
          className="btn-ghost -mt-2 mb-3 !py-1 text-[12px]"
        >
          <ArrowLeft size={13} /> Atrás
        </button>
      )}

      {step === 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(PROJECT_TYPES).map(([key, t]) => {
            const Icon = TYPE_ICONS[key]
            return (
              <button
                key={key}
                onClick={() => pickType(key)}
                className="group flex items-start gap-3 rounded-2xl border border-black/10 p-4 text-left transition-all hover:border-accent/50 hover:bg-accent-soft/50 hover:shadow-soft dark:border-white/10 dark:hover:border-accent-dark/50 dark:hover:bg-accent-softDark/40"
              >
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white', t.dot)}>
                  <Icon size={19} />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{t.label}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-ink-500 dark:text-zinc-400">{t.desc}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-2">
          {Object.entries(PERSONAL_SUBTYPES).map(([key, s]) => {
            const Icon = SUB_ICONS[key]
            return (
              <button
                key={key}
                onClick={() => {
                  setSubtype(key)
                  setStep(2)
                }}
                className="group flex items-center gap-3 rounded-2xl border border-black/10 p-4 text-left transition-all hover:border-accent/50 hover:bg-accent-soft/50 hover:shadow-soft dark:border-white/10 dark:hover:border-accent-dark/50 dark:hover:bg-accent-softDark/40"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500 text-white">
                  <Icon size={19} />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{s.label}</span>
                  <span className="mt-0.5 block text-xs text-ink-500 dark:text-zinc-400">{s.desc}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {step === 2 && (
        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-center gap-2 text-xs text-ink-500 dark:text-zinc-400">
            <span className={cx('h-2 w-2 rounded-full', PROJECT_TYPES[type]?.dot)} />
            {PROJECT_TYPES[type]?.label}
            {type === 'personal' && ` · ${PERSONAL_SUBTYPES[subtype]?.label}`}
          </div>
          <Field label={type?.startsWith('video') ? 'Título o idea del video' : 'Nombre'}>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                type === 'video_corto'
                  ? 'Ej. 3 trucos de productividad en 30 segundos'
                  : type === 'video_youtube'
                    ? 'Ej. Documental: la historia del Canal'
                    : 'Ej. Feria de Ciencias 2026'
              }
              className="input"
            />
          </Field>
          <Field label="Descripción">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="¿De qué trata? (opcional)"
              rows={2}
              className="input resize-y"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={close} className="btn-outline">Cancelar</button>
            <button className="btn-primary" disabled={!name.trim()}>Crear proyecto</button>
          </div>
        </form>
      )}
    </Modal>
  )
}
