import { useState } from 'react'
import { LayoutDashboard, CalendarRange, Wallet, Users } from 'lucide-react'
import { Logo } from './Logo'
import { useApp } from '../context/AppContext'

const FEATURES = [
  { icon: LayoutDashboard, title: 'Todo en un lugar', text: 'Tareas, ideas, equipo y entregables por proyecto.' },
  { icon: CalendarRange, title: 'Cronograma claro', text: 'Un Gantt limpio con progreso y línea de hoy.' },
  { icon: Wallet, title: 'Presupuesto vivo', text: 'Costos que se calculan solos, sin hojas aparte.' },
  { icon: Users, title: 'Trabajo en equipo', text: 'Varias personas responsables por tarea y subtarea.' },
]

export default function Welcome() {
  const { finishWelcome } = useApp()
  const [leaving, setLeaving] = useState(false)

  const start = () => {
    setLeaving(true)
    setTimeout(finishWelcome, 350)
  }

  return (
    <div
      className={`fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-paper px-5 py-10 transition-opacity duration-300 dark:bg-night-bg ${
        leaving ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* halo decorativo */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-accent/20 via-violet-500/15 to-accent/10 blur-3xl dark:from-accent-dark/15 dark:via-violet-400/10 dark:to-transparent" />

      <div className="relative w-full max-w-lg text-center">
        <div className="mx-auto w-fit animate-scale-in">
          <Logo size={72} className="drop-shadow-lg" />
        </div>

        <h1 className="mt-6 text-4xl font-bold tracking-tight animate-fade-up" style={{ animationDelay: '80ms' }}>
          Organized<span className="text-accent dark:text-accent-dark">.</span>
        </h1>
        <p
          className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-ink-500 animate-fade-up dark:text-zinc-400"
          style={{ animationDelay: '160ms' }}
        >
          Tu espacio para planear, ejecutar y terminar proyectos — con cronograma, equipo y presupuesto incluidos.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3 text-left sm:grid-cols-2">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="card flex items-start gap-3 p-4 animate-fade-up"
              style={{ animationDelay: `${240 + i * 80}ms` }}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark">
                <f.icon size={17} />
              </span>
              <div>
                <p className="text-sm font-semibold">{f.title}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-ink-500 dark:text-zinc-400">{f.text}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={start}
          className="btn-primary mt-8 !px-8 !py-3 !text-[15px] shadow-glow-accent animate-fade-up"
          style={{ animationDelay: '600ms' }}
        >
          Comenzar
        </button>
        <p className="mt-3 text-xs text-ink-400 animate-fade-up dark:text-zinc-500" style={{ animationDelay: '680ms' }}>
          Tus datos se guardan solo en este dispositivo.
        </p>
      </div>
    </div>
  )
}
