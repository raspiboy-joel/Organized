import { useState } from 'react'
import { Menu, Sun, Moon, Loader2 } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import { useApp } from './context/AppContext'
import { CATEGORIES } from './lib/constants'
import { cx } from './lib/utils'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import ProjectView from './components/ProjectView'
import Welcome from './components/Welcome'
import Auth from './components/Auth'
import SetupGuide from './components/SetupGuide'
import { Modal, Toaster, Field } from './components/ui'
import { Wordmark, Logo } from './components/Logo'

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-paper dark:bg-night-bg">
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <Logo size={52} className="drop-shadow-lg" />
        <span className="flex items-center gap-2 text-sm text-ink-500 dark:text-zinc-400">
          <Loader2 size={15} className="animate-spin" /> Cargando tus proyectos…
        </span>
      </div>
    </div>
  )
}

function NewProjectModal({ open, onClose, onCreated }) {
  const { addProject } = useApp()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('personal')

  const submit = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const id = addProject({ name: name.trim(), description: description.trim(), category })
    setName('')
    setDescription('')
    setCategory('personal')
    onClose()
    onCreated(id)
  }

  return (
    <Modal open={open} onClose={onClose} title="Nuevo proyecto" wide>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nombre">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Feria de Ciencias 2026"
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
        <div>
          <span className="label">Categoría</span>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(CATEGORIES).map(([key, c]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={cx(
                  'flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-[13px] font-medium transition-all',
                  category === key
                    ? 'border-accent/50 bg-accent-soft text-accent shadow-soft dark:border-accent-dark/50 dark:bg-accent-softDark dark:text-accent-dark'
                    : 'border-black/10 text-ink-500 hover:border-black/25 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/25'
                )}
              >
                <span className={cx('h-2.5 w-2.5 rounded-full', c.dot)} />
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-outline">Cancelar</button>
          <button className="btn-primary" disabled={!name.trim()}>Crear proyecto</button>
        </div>
      </form>
    </Modal>
  )
}

export default function App() {
  const { isSupabaseConfigured, loading: authLoading, session } = useAuth()
  const { state, dataLoading, toggleTheme } = useApp()
  const [activeId, setActiveId] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)
  const [newOpen, setNewOpen] = useState(false)

  const navigate = (id) => {
    setActiveId(id)
    setMobileNav(false)
  }

  // Puertas de entrada: configuración → autenticación → carga → bienvenida
  if (!isSupabaseConfigured) return <SetupGuide />
  if (authLoading) return <Splash />
  if (!session)
    return (
      <>
        <Auth />
        <Toaster />
      </>
    )
  if (dataLoading) return <Splash />
  if (!state.welcomed) return <Welcome />

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        activeId={activeId}
        onNavigate={navigate}
        onNewProject={() => setNewOpen(true)}
        mobileOpen={mobileNav}
        onCloseMobile={() => setMobileNav(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* topbar móvil */}
        <header className="flex items-center justify-between border-b border-black/[0.06] bg-surface/70 px-4 py-3 backdrop-blur dark:border-white/[0.07] dark:bg-night-surface/60 lg:hidden">
          <button onClick={() => setMobileNav(true)} className="btn-ghost !p-2" aria-label="Abrir menú">
            <Menu size={19} />
          </button>
          <button onClick={() => navigate(null)}>
            <Wordmark compact />
          </button>
          <button onClick={toggleTheme} className="btn-ghost !p-2" aria-label="Cambiar tema">
            {state.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto">
          {activeId === null || !state.projects.some((p) => p.id === activeId) ? (
            <Dashboard onOpenProject={navigate} onNewProject={() => setNewOpen(true)} />
          ) : (
            <ProjectView projectId={activeId} onBack={() => navigate(null)} />
          )}
        </main>
      </div>

      <NewProjectModal open={newOpen} onClose={() => setNewOpen(false)} onCreated={navigate} />
      <Toaster />
    </div>
  )
}
