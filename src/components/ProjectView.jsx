import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Target,
  LayoutDashboard,
  ListTodo,
  CalendarRange,
  Lightbulb,
  Package,
  Wallet,
  Users,
  ClipboardList,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { PROJECT_TYPES, PERSONAL_SUBTYPES, PROJECT_STATUS, ROLES } from '../lib/constants'
import { tabsFor } from '../lib/templates'
import { cx, projectProgress, isDone } from '../lib/utils'
import { Badge, Progress, Modal, ConfirmDialog, Field, Segmented } from './ui'
import ProjectDashboard from './ProjectDashboard'
import Tasks from './Tasks'
import Timeline from './Timeline'
import Ideas from './Ideas'
import Team from './Team'
import Deliverables from './Deliverables'
import Budget from './Budget'
import Structure from './Structure'
import FocusMode from './FocusMode'
import VideoProduction from './VideoProduction'
import SoftwareBoard from './SoftwareBoard'
import BusinessPanel from './BusinessPanel'
import { ChecklistPanel, NotesPanel } from './panels'

function EditProjectModal({ open, onClose, project }) {
  const { updateProject } = useApp()
  const [form, setForm] = useState({
    name: project.name,
    description: project.description,
    status: project.status,
  })
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    updateProject(project.id, { ...form, name: form.name.trim(), description: form.description.trim() })
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Editar proyecto" wide>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nombre">
          <input autoFocus value={form.name} onChange={(e) => set('name')(e.target.value)} className="input" />
        </Field>
        <Field label="Descripción">
          <textarea
            value={form.description}
            onChange={(e) => set('description')(e.target.value)}
            placeholder="¿De qué trata este proyecto? (opcional)"
            rows={3}
            className="input resize-y"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de proyecto">
            <input value={PROJECT_TYPES[project.type]?.label + (project.subtype && project.subtype !== 'general' ? ' · ' + PERSONAL_SUBTYPES[project.subtype]?.label : '')} disabled className="input opacity-70" />
          </Field>
          <Field label="Estado">
            <select value={form.status} onChange={(e) => set('status')(e.target.value)} className="input">
              {Object.entries(PROJECT_STATUS).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">Cancelar</button>
          <button className="btn-primary" disabled={!form.name.trim()}>Guardar cambios</button>
        </div>
      </form>
    </Modal>
  )
}

export default function ProjectView({ projectId, onBack }) {
  const { state, deleteProject } = useApp()
  const project = state.projects.find((p) => p.id === projectId)
  const [tab, setTab] = useState('resumen')
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDel, setConfirmDel] = useState(false)
  const [focus, setFocus] = useState(false)
  const [subs, setSubs] = useState({})

  useEffect(() => {
    setTab('resumen')
    setSubs({})
  }, [projectId])

  if (!project) return null

  const prog = projectProgress(project)
  const pending = project.tasks.filter((t) => !isDone(t)).length
  const tabs = tabsFor(project)

  const activeGroup = tabs.find((t) => t.id === tab) || tabs[0]
  const view = activeGroup.children
    ? subs[activeGroup.id] || activeGroup.children[0].id
    : activeGroup.id

  // Navega a cualquier vista aunque viva dentro de un grupo (revelado progresivo)
  const goTo = (viewId) => {
    const g = tabs.find((t) => t.id === viewId || t.children?.some((c) => c.id === viewId))
    if (!g) return
    setTab(g.id)
    if (g.children) setSubs((m) => ({ ...m, [g.id]: viewId }))
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      {/* encabezado */}
      <div className="animate-fade-up">
        <button onClick={onBack} className="btn-ghost -ml-2 !py-1.5 text-[13px]">
          <ArrowLeft size={15} /> Dashboard
        </button>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight sm:text-[26px]">{project.name}</h1>
              {project.isAdmin && (
                <button
                  onClick={() => setEditOpen(true)}
                  className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                  aria-label="Editar proyecto"
                >
                  <Pencil size={16} />
                </button>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge config={PROJECT_TYPES[project.type]?.badge}>
                {PROJECT_TYPES[project.type]?.label}
                {project.subtype && project.subtype !== 'general' ? ` · ${PERSONAL_SUBTYPES[project.subtype]?.label}` : ''}
              </Badge>
              <Badge config={PROJECT_STATUS[project.status]?.badge}>{PROJECT_STATUS[project.status]?.label}</Badge>
              {!project.isOwner && (
                <Badge config="bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400">
                  {ROLES[project.myRole]?.label}
                </Badge>
              )}
            </div>
            {project.description && (
              <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">{project.description}</p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {pending > 0 && project.canEdit && (
              <button onClick={() => setFocus(true)} className="btn-primary !py-2">
                <Target size={16} /> Enfoque
              </button>
            )}
            {project.isOwner && (
              <button
                onClick={() => setConfirmDel(true)}
                className="btn-outline !py-2 !text-rose-500 hover:!border-rose-300 hover:!bg-rose-500/5 dark:hover:!border-rose-500/40"
                aria-label="Eliminar proyecto"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Progress value={prog} className="flex-1" />
          <span className={cx('text-sm font-semibold tabular-nums', prog >= 100 ? 'text-emerald-500' : '')}>{prog}%</span>
        </div>
      </div>

      {/* tabs de nivel superior (grupos) */}
      <div className="sticky top-0 z-30 -mx-4 mt-5 bg-paper/85 px-4 py-2 backdrop-blur dark:bg-night-bg/85 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1 dark:bg-white/[0.05]">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cx('tab-btn flex-1 justify-center', tab === t.id && 'tab-btn-active')}>
              <t.icon size={15} />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>
        {activeGroup.children && (
          <div className="mt-2 animate-fade-in" key={activeGroup.id}>
            <Segmented
              options={activeGroup.children}
              value={view}
              onChange={(id) => setSubs((m) => ({ ...m, [activeGroup.id]: id }))}
            />
          </div>
        )}
      </div>

      <div className="mt-5 pb-12 animate-fade-in" key={view}>
        {view === 'resumen' && <ProjectDashboard project={project} onGoTab={goTo} />}
        {view === 'tareas' && <Tasks project={project} />}
        {view === 'cronograma' && <Timeline project={project} />}
        {view === 'ideas' && <Ideas project={project} />}
        {view === 'entregables' && <Deliverables project={project} />}
        {view === 'presupuesto' && <Budget project={project} />}
        {view === 'estructura' && <Structure project={project} />}
        {view === 'equipo' && <Team project={project} />}
        {view === 'produccion' && <VideoProduction project={project} />}
        {view === 'software' && <SoftwareBoard project={project} />}
        {view === 'negocio' && <BusinessPanel project={project} />}
        {view === 'notas' && <NotesPanel project={project} />}
        {view === 'materiales' && (
          <ChecklistPanel
            project={project}
            field="materials"
            title="Materiales necesarios"
            hint="Todo lo que hay que conseguir; márcalo cuando lo tengas."
            placeholder="Ej. Cartulina, panel solar, pegamento…"
            emptyHint="Agrega los materiales que necesita el proyecto."
          />
        )}
        {view === 'requisitos' && (
          <ChecklistPanel
            project={project}
            field="requirements"
            title="Checklist de requisitos"
            hint="Lo que exige la entrega: formato, secciones, reglas de la feria…"
            placeholder="Ej. Informe de mínimo 10 páginas…"
            emptyHint="Anota los requisitos oficiales para no fallar ninguno."
          />
        )}
      </div>

      {editOpen && <EditProjectModal open onClose={() => setEditOpen(false)} project={project} />}
      <ConfirmDialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        onConfirm={() => {
          deleteProject(project.id)
          onBack()
        }}
        title="Eliminar proyecto"
        message={`Se eliminará «${project.name}» con todas sus tareas, ideas, entregables y presupuesto. Esta acción no se puede deshacer.`}
      />
      {focus && <FocusMode project={project} onClose={() => setFocus(false)} />}
    </div>
  )
}
