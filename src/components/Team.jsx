import { useMemo, useState } from 'react'
import { Users, UserPlus, Trash2, Link2, Copy, Check, Crown, ShieldCheck, XCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { ROLES } from '../lib/constants'
import { isDone, cx } from '../lib/utils'
import { Avatar, EmptyState, ConfirmDialog, Progress, Badge } from './ui'

const inviteUrl = (token) =>
  `${window.location.origin}${window.location.pathname}?invite=${token}`

function InviteCard({ project }) {
  const { invitations, createInvitation, revokeInvitation, notify } = useApp()
  const [role, setRole] = useState('colaborador')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(null)

  const pending = useMemo(
    () => invitations.filter((i) => i.projectId === project.id && i.status === 'pendiente'),
    [invitations, project.id]
  )

  const copy = async (token, id) => {
    try {
      await navigator.clipboard.writeText(inviteUrl(token))
      setCopied(id)
      setTimeout(() => setCopied(null), 1600)
    } catch {
      notify('No se pudo copiar; selecciona el link manualmente', 'danger')
    }
  }

  const generate = async () => {
    setBusy(true)
    const inv = await createInvitation(project.id, role)
    setBusy(false)
    copy(inv.token, inv.id)
    notify('Link de invitación creado y copiado')
  }

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent dark:bg-accent-softDark dark:text-accent-dark">
          <Link2 size={17} />
        </span>
        <div>
          <h3 className="text-sm font-semibold">Invitar por link</h3>
          <p className="text-xs text-ink-400 dark:text-zinc-500">
            Comparte el link por WhatsApp o correo; al abrirlo y crear su cuenta, la persona entra al proyecto.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input !py-2 sm:w-52">
          {Object.entries(ROLES).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <button onClick={generate} disabled={busy} className="btn-primary !py-2">
          <Link2 size={15} /> Generar link de invitación
        </button>
      </div>
      <p className="mt-1.5 text-[11px] text-ink-400 dark:text-zinc-500">{ROLES[role].desc} Cada link vence en 14 días y sirve para una persona.</p>

      {pending.length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-black/[0.05] pt-3 dark:border-white/[0.06]">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:text-zinc-500">
            Invitaciones activas
          </p>
          {pending.map((inv) => (
            <div key={inv.id} className="group flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]">
              <Badge config="bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400">{ROLES[inv.role]?.label}</Badge>
              <code className="min-w-0 flex-1 truncate text-[11px] text-ink-400 dark:text-zinc-500">{inviteUrl(inv.token)}</code>
              <button onClick={() => copy(inv.token, inv.id)} className="rounded-md p-1.5 text-ink-400 hover:bg-black/[0.06] hover:text-ink-900 dark:text-zinc-500 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100" aria-label="Copiar link">
                {copied === inv.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
              <button onClick={() => revokeInvitation(inv.id)} className="rounded-md p-1.5 text-ink-400 hover:bg-rose-500/10 hover:text-rose-500 dark:text-zinc-500" aria-label="Revocar invitación">
                <XCircle size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Team({ project }) {
  const { addMember, removeMember, setMemberRole } = useApp()
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [confirm, setConfirm] = useState(null)
  const isAdmin = project.isAdmin

  const submit = (e) => {
    e.preventDefault()
    const v = name.trim()
    if (!v) return
    addMember(project.id, v)
    setName('')
  }

  const statsFor = (mid) => {
    const assigned = project.tasks.filter((t) => (t.assigneeIds || []).includes(mid))
    const done = assigned.filter(isDone).length
    return { total: assigned.length, done }
  }

  return (
    <div className="space-y-4">
      {isAdmin && <InviteCard project={project} />}

      {isAdmin && (
        <form onSubmit={submit} className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="O añade un miembro local (solo nombre, sin cuenta)…"
            className="input"
          />
          <button className="btn-outline shrink-0" disabled={!name.trim()}>
            <UserPlus size={16} /> Añadir
          </button>
        </form>
      )}

      {/* dueño del proyecto */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <Avatar name={project.isOwner ? user?.email || 'Yo' : 'Dueño'} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                {project.isOwner ? 'Tú' : 'Dueño del proyecto'} <Crown size={13} className="shrink-0 text-amber-500" />
              </p>
              <p className="truncate text-xs text-ink-400 dark:text-zinc-500">Administrador · dueño</p>
            </div>
          </div>
        </div>

        {project.members.map((m, i) => {
          const s = statsFor(m.id)
          const pct = s.total ? Math.round((s.done / s.total) * 100) : 0
          const isMe = m.profileId && m.profileId === user?.id
          return (
            <div key={m.id} className="group card card-hover p-4 animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex items-center gap-3">
                {m.avatarUrl ? (
                  <img src={m.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                ) : (
                  <Avatar name={m.name} size="lg" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                    {m.name} {isMe && <span className="text-[10px] font-bold text-accent dark:text-accent-dark">(tú)</span>}
                    {m.profileId && <ShieldCheck size={13} className="shrink-0 text-emerald-500" title="Cuenta vinculada" />}
                  </p>
                  <p className="truncate text-xs text-ink-400 dark:text-zinc-500">
                    {m.email || 'Miembro local'} · {s.total} {s.total === 1 ? 'tarea' : 'tareas'}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => setConfirm(m)}
                    className="rounded-lg p-1.5 text-ink-300 opacity-0 transition-all hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100 dark:text-zinc-600"
                    aria-label="Quitar del equipo"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2">
                {isAdmin ? (
                  <select
                    value={m.role}
                    onChange={(e) => setMemberRole(project.id, m.id, e.target.value)}
                    className={cx('input !w-auto !py-1 !pl-2.5 !pr-8 text-xs')}
                    aria-label="Rol del miembro"
                  >
                    {Object.entries(ROLES).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                ) : (
                  <Badge config="bg-black/[0.05] text-ink-500 dark:bg-white/[0.07] dark:text-zinc-400">{ROLES[m.role]?.label}</Badge>
                )}
              </div>

              {s.total > 0 && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] text-ink-400 dark:text-zinc-500">
                    <span>{s.done} completadas</span>
                    <span className="tabular-nums">{pct}%</span>
                  </div>
                  <Progress value={pct} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {!project.members.length && (
        <EmptyState
          icon={Users}
          title="Todavía trabajas en solitario"
          hint={isAdmin ? 'Genera un link de invitación o añade miembros locales para asignar tareas.' : 'El administrador puede invitar personas a este proyecto.'}
        />
      )}

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => removeMember(project.id, confirm.id)}
        title="Quitar del equipo"
        message={`${confirm?.name} saldrá del equipo y quedará sin tareas asignadas. Si tiene cuenta vinculada, perderá acceso al proyecto.`}
        confirmLabel="Quitar"
      />
    </div>
  )
}
