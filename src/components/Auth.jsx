import { useState } from 'react'
import { Mail, Lock, LogIn, UserPlus, Loader2, MailCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Logo } from './Logo'
import { Field } from './ui'

export default function Auth({ invited = false }) {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'login') {
        const { error } = await signIn(email.trim(), password)
        if (error) setError(traducir(error.message))
      } else {
        if (password.length < 6) {
          setError('La contraseña debe tener al menos 6 caracteres.')
          return
        }
        const { error, needsConfirmation } = await signUp(email.trim(), password)
        if (error) setError(traducir(error.message))
        else if (needsConfirmation)
          setInfo('Cuenta creada. Revisa tu correo y confirma tu dirección para poder iniciar sesión.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-paper px-5 py-10 dark:bg-night-bg">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-accent/20 via-violet-500/15 to-accent/10 blur-3xl dark:from-accent-dark/15 dark:via-violet-400/10 dark:to-transparent" />

      <div className="relative w-full max-w-sm">
        <div className="mx-auto w-fit animate-scale-in">
          <Logo size={56} className="drop-shadow-lg" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold tracking-tight animate-fade-up">
          {mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}
        </h1>
        <p className="mt-1.5 text-center text-sm text-ink-500 animate-fade-up dark:text-zinc-400">
          {invited
            ? 'Te invitaron a un proyecto 🎉 Inicia sesión o crea tu cuenta para unirte.'
            : 'Tus proyectos, guardados en la nube y solo visibles para ti y tu equipo.'}
        </p>

        <form onSubmit={submit} className="card mt-6 space-y-4 p-5 animate-fade-up" style={{ animationDelay: '80ms' }}>
          <Field label="Correo electrónico">
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 dark:text-zinc-500" />
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="input !pl-10"
              />
            </div>
          </Field>
          <Field label="Contraseña">
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 dark:text-zinc-500" />
              <input
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
                className="input !pl-10"
              />
            </div>
          </Field>

          {error && (
            <p className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-[13px] font-medium leading-snug text-rose-600 animate-fade-in dark:text-rose-300">
              {error}
            </p>
          )}
          {info && (
            <p className="flex items-start gap-2 rounded-xl bg-emerald-500/10 px-3.5 py-2.5 text-[13px] font-medium leading-snug text-emerald-600 animate-fade-in dark:text-emerald-300">
              <MailCheck size={15} className="mt-0.5 shrink-0" /> {info}
            </p>
          )}

          <button className="btn-primary w-full !py-3" disabled={busy}>
            {busy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : mode === 'login' ? (
              <LogIn size={16} />
            ) : (
              <UserPlus size={16} />
            )}
            {mode === 'login' ? 'Entrar' : 'Registrarme'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-ink-500 animate-fade-up dark:text-zinc-400" style={{ animationDelay: '140ms' }}>
          {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes cuenta?'}{' '}
          <button
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
              setInfo('')
            }}
            className="font-semibold text-accent hover:underline dark:text-accent-dark"
          >
            {mode === 'login' ? 'Regístrate' : 'Inicia sesión'}
          </button>
        </p>
      </div>
    </div>
  )
}

function traducir(msg = '') {
  const m = msg.toLowerCase()
  if (m.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.'
  if (m.includes('already registered')) return 'Ese correo ya está registrado. Inicia sesión.'
  if (m.includes('email not confirmed')) return 'Confirma tu correo antes de iniciar sesión (revisa tu bandeja).'
  if (m.includes('rate limit')) return 'Demasiados intentos. Espera un momento y vuelve a probar.'
  if (m.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.'
  return msg
}
