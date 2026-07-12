import { useEffect, useRef, useState } from 'react'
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
import NewProjectWizard from './components/NewProjectWizard'
import { Toaster } from './components/ui'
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

export default function App() {
  const { isSupabaseConfigured, loading: authLoading, session } = useAuth()
  const { state, dataLoading, toggleTheme, acceptInvitation } = useApp()
  const [activeId, setActiveId] = useState(null)
  const [mobileNav, setMobileNav] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [pendingInvite, setPendingInvite] = useState(() => new URLSearchParams(window.location.search).get('invite'))
  const accepting = useRef(false)

  // Aceptar invitación del link (?invite=TOKEN) apenas haya sesión
  useEffect(() => {
    if (!pendingInvite || !session || accepting.current) return
    accepting.current = true
    acceptInvitation(pendingInvite).then((res) => {
      window.history.replaceState({}, '', window.location.pathname)
      setPendingInvite(null)
      accepting.current = false
      if (res?.projectId) setActiveId(res.projectId)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingInvite, session])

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
        <Auth invited={!!pendingInvite} />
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

      <NewProjectWizard open={newOpen} onClose={() => setNewOpen(false)} onCreated={navigate} />
      <Toaster />
    </div>
  )
}
