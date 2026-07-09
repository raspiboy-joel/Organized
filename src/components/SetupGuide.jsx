import { Database, KeyRound, Play, FileCode2 } from 'lucide-react'
import { Logo } from './Logo'

const STEPS = [
  {
    icon: Database,
    title: '1 · Crea un proyecto en Supabase',
    text: 'Entra a supabase.com, crea un proyecto gratuito y espera a que termine de aprovisionarse.',
  },
  {
    icon: FileCode2,
    title: '2 · Ejecuta el esquema SQL',
    text: 'Abre SQL Editor en Supabase, pega el contenido de supabase/schema.sql (incluido en este proyecto) y presiona Run. Eso crea las tablas y las políticas RLS.',
  },
  {
    icon: KeyRound,
    title: '3 · Copia tus credenciales',
    text: 'En Project Settings → API copia la Project URL y la anon public key. Duplica .env.example como .env y pega ambos valores.',
  },
  {
    icon: Play,
    title: '4 · Reinicia la app',
    text: 'Corre npm run dev de nuevo. Verás la pantalla de inicio de sesión: regístrate con tu correo y listo.',
  },
]

export default function SetupGuide() {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-paper px-5 py-10 dark:bg-night-bg">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-accent/20 via-violet-500/15 to-accent/10 blur-3xl dark:from-accent-dark/15 dark:via-violet-400/10 dark:to-transparent" />

      <div className="relative w-full max-w-lg">
        <div className="mx-auto w-fit animate-scale-in">
          <Logo size={56} className="drop-shadow-lg" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold tracking-tight animate-fade-up">Conecta Organized a Supabase</h1>
        <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-relaxed text-ink-500 animate-fade-up dark:text-zinc-400">
          Falta configurar las credenciales. Son 4 pasos y toma menos de 5 minutos:
        </p>

        <div className="mt-6 space-y-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card flex items-start gap-3 p-4 animate-fade-up" style={{ animationDelay: `${120 + i * 80}ms` }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark">
                <s.icon size={17} />
              </span>
              <div>
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink-500 dark:text-zinc-400">{s.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card mt-4 p-4 animate-fade-up" style={{ animationDelay: '460ms' }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-500 dark:text-zinc-400">.env</p>
          <pre className="mt-2 overflow-x-auto rounded-xl bg-black/[0.04] p-3 text-[12px] leading-relaxed dark:bg-white/[0.05]">
{`VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_ANON_KEY`}
          </pre>
        </div>
      </div>
    </div>
  )
}
