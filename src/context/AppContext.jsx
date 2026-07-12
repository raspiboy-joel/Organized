import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase, loadPrefs, savePrefs, loadLegacyLocalData, clearLegacyLocalData } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { uid, todayISO, addDaysISO } from '../lib/utils'
import {
  rowsToState,
  taskToRow,
  subtaskToRow,
  deliverableToRow,
  budgetToRow,
  invitationFromRow,
} from '../lib/mappers'
import { seedFor } from '../lib/templates'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const emptyStructure = { objective: '', specifics: [], justification: '', impact: '', notes: '' }

export function AppProvider({ children }) {
  const { user } = useAuth()
  const prefs = useRef(loadPrefs()).current

  const [theme, setTheme] = useState(
    prefs.theme ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  )
  const [welcomed, setWelcomed] = useState(!!prefs.welcomed)
  const [data, setData] = useState({ projects: [], activity: [] })
  const [invitations, setInvitations] = useState([])
  const [myProfile, setMyProfile] = useState(null)
  const [dataLoading, setDataLoading] = useState(true)
  const [hasLegacyData, setHasLegacyData] = useState(false)
  const [toasts, setToasts] = useState([])
  const toastTimers = useRef({})

  // ---------------- preferencias de UI (dispositivo) ----------------
  useEffect(() => savePrefs({ theme, welcomed }), [theme, welcomed])

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('theme-anim')
    root.classList.toggle('dark', theme === 'dark')
    const t = setTimeout(() => root.classList.remove('theme-anim'), 450)
    return () => clearTimeout(t)
  }, [theme])

  // ---------------- toasts ----------------
  const notify = (message, type = 'success') => {
    const id = uid()
    setToasts((ts) => [...ts.slice(-3), { id, message, type }])
    toastTimers.current[id] = setTimeout(() => dismissToast(id), 2800)
  }
  const dismissToast = (id) => {
    clearTimeout(toastTimers.current[id])
    setToasts((ts) => ts.filter((t) => t.id !== id))
  }

  // ---------------- sincronización con Supabase ----------------
  const sync = async (op) => {
    if (!supabase || !user) return
    try {
      const { error } = await op()
      if (error) throw error
    } catch (e) {
      console.error('[Organized] Error de sincronización:', e)
      notify('No se pudo guardar en la nube', 'danger')
    }
  }

  const fetchAll = async () => {
    setDataLoading(true)
    try {
      const [pr, me, ta, st, id, de, bu, ac, pf, inv] = await Promise.all([
        supabase.from('projects').select('*').order('created_at'),
        supabase.from('members').select('*').order('created_at'),
        supabase.from('tasks').select('*'),
        supabase.from('subtasks').select('*'),
        supabase.from('ideas').select('*'),
        supabase.from('deliverables').select('*').order('created_at'),
        supabase.from('budget_items').select('*'),
        supabase.from('activity').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('profiles').select('*'),
        supabase.from('invitations').select('*').eq('status', 'pendiente'),
      ])
      const err = [pr, me, ta, st, id, de, bu, ac, pf, inv].find((r) => r.error)
      if (err) throw err.error
      setData(
        rowsToState({
          projects: pr.data,
          members: me.data,
          tasks: ta.data,
          subtasks: st.data,
          ideas: id.data,
          deliverables: de.data,
          budget: bu.data,
          activity: ac.data,
          profiles: pf.data,
        })
      )
      setInvitations((inv.data || []).map(invitationFromRow))
      setMyProfile((pf.data || []).find((x) => x.id === user.id) || null)
    } catch (e) {
      console.error('[Organized] Error al cargar datos:', e)
      notify('No se pudieron cargar tus datos', 'danger')
    } finally {
      setDataLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      setHasLegacyData(!!loadLegacyLocalData())
      fetchAll()
    } else {
      setData({ projects: [], activity: [] })
      setDataLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // ---------------- helpers locales (optimistas) ----------------
  const logLocal = (text, projectId) => {
    const entry = { id: uid(), ts: Date.now(), text, projectId }
    setData((s) => ({ ...s, activity: [entry, ...s.activity].slice(0, 30) }))
    sync(() => supabase.from('activity').insert({ id: entry.id, project_id: projectId ?? null, text }))
  }

  const patchProject = (pid, fn) =>
    setData((s) => ({ ...s, projects: s.projects.map((p) => (p.id === pid ? fn(p) : p)) }))

  const patchTask = (pid, tid, fn) =>
    patchProject(pid, (p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === tid ? fn(t) : t)) }))

  const findProject = (pid) => data.projects.find((p) => p.id === pid)

  // ---------------- app ----------------
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  const finishWelcome = () => setWelcomed(true)

  // ---------------- proyectos ----------------
  const addProject = (fields) => {
    const type = fields.type || 'personal'
    const subtype = type === 'personal' ? fields.subtype || 'general' : null
    const p = {
      id: uid(),
      userId: user?.id,
      name: fields.name,
      description: fields.description || '',
      type,
      subtype,
      templateData: seedFor(type, subtype),
      category: type === 'escolar' ? 'escolar' : 'personal', // compatibilidad v1
      status: 'activo',
      createdAt: todayISO(),
      budgetTotal: 0,
      structure: { ...emptyStructure },
      members: [],
      ideas: [],
      tasks: [],
      deliverables: [],
      budget: [],
    }
    setData((s) => ({ ...s, projects: [...s.projects, p] }))
    sync(() =>
      supabase.from('projects').insert({
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        type,
        subtype,
        template_data: p.templateData,
        status: p.status,
      })
    )
    logLocal(`Proyecto «${p.name}» creado`, p.id)
    notify('Proyecto creado')
    return p.id
  }

  const updateProject = (pid, fields) => {
    patchProject(pid, (p) => ({ ...p, ...fields }))
    const row = {}
    if ('name' in fields) row.name = fields.name
    if ('description' in fields) row.description = fields.description
    if ('category' in fields) row.category = fields.category
    if ('status' in fields) row.status = fields.status
    sync(() => supabase.from('projects').update(row).eq('id', pid))
    if (fields.status === 'completado') {
      logLocal('Proyecto marcado como completado', pid)
      notify('Proyecto completado 🎉')
    }
  }

  const deleteProject = (pid) => {
    setData((s) => ({
      ...s,
      projects: s.projects.filter((p) => p.id !== pid),
      activity: s.activity.filter((a) => a.projectId !== pid),
    }))
    sync(() => supabase.from('projects').delete().eq('id', pid)) // el cascade borra lo demás
    notify('Proyecto eliminado', 'danger')
  }

  // ---------------- estructura ----------------
  const saveStructure = (pid, structure) =>
    sync(() => supabase.from('projects').update({ structure }).eq('id', pid))

  const updateStructure = (pid, fields) => {
    const next = { ...emptyStructure, ...findProject(pid)?.structure, ...fields }
    patchProject(pid, (p) => ({ ...p, structure: next }))
    saveStructure(pid, next)
  }
  const addSpecific = (pid, text) => {
    const cur = { ...emptyStructure, ...findProject(pid)?.structure }
    const next = { ...cur, specifics: [...(cur.specifics || []), { id: uid(), text }] }
    patchProject(pid, (p) => ({ ...p, structure: next }))
    saveStructure(pid, next)
  }
  const updateSpecific = (pid, sid, text) => {
    const cur = { ...emptyStructure, ...findProject(pid)?.structure }
    const next = { ...cur, specifics: (cur.specifics || []).map((x) => (x.id === sid ? { ...x, text } : x)) }
    patchProject(pid, (p) => ({ ...p, structure: next }))
    saveStructure(pid, next)
  }
  const deleteSpecific = (pid, sid) => {
    const cur = { ...emptyStructure, ...findProject(pid)?.structure }
    const next = { ...cur, specifics: (cur.specifics || []).filter((x) => x.id !== sid) }
    patchProject(pid, (p) => ({ ...p, structure: next }))
    saveStructure(pid, next)
  }

  // ---------------- datos de plantilla (por tipo de proyecto) ----------------
  const updateTemplateData = (pid, patch) => {
    const next = { ...(findProject(pid)?.templateData || {}), ...patch }
    patchProject(pid, (p) => ({ ...p, templateData: next }))
    sync(() => supabase.from('projects').update({ template_data: next }).eq('id', pid))
  }

  // ---------------- presupuesto ----------------
  const setBudgetTotal = (pid, n) => {
    const v = Number(n) || 0
    patchProject(pid, (p) => ({ ...p, budgetTotal: v }))
    sync(() => supabase.from('projects').update({ budget_total: v }).eq('id', pid))
  }
  const addBudgetRow = (pid) => {
    const row = { id: uid(), component: '', qty: 1, unitPrice: 0, status: 'pendiente', assigneeId: null, position: findProject(pid)?.budget.length || 0 }
    patchProject(pid, (p) => ({ ...p, budget: [...p.budget, row] }))
    sync(() => supabase.from('budget_items').insert(budgetToRow(pid, row)))
  }
  const updateBudgetRow = (pid, rid, fields) => {
    patchProject(pid, (p) => ({ ...p, budget: p.budget.map((r) => (r.id === rid ? { ...r, ...fields } : r)) }))
    const row = {}
    if ('component' in fields) row.component = fields.component
    if ('qty' in fields) row.qty = Number(fields.qty) || 0
    if ('unitPrice' in fields) row.unit_price = Number(fields.unitPrice) || 0
    if ('status' in fields) row.status = fields.status
    if ('assigneeId' in fields) row.assignee_id = fields.assigneeId || null
    sync(() => supabase.from('budget_items').update(row).eq('id', rid))
  }
  const deleteBudgetRow = (pid, rid) => {
    patchProject(pid, (p) => ({ ...p, budget: p.budget.filter((r) => r.id !== rid) }))
    sync(() => supabase.from('budget_items').delete().eq('id', rid))
  }

  // ---------------- ideas ----------------
  const addIdea = (pid, text) => {
    const idea = { id: uid(), text, createdAt: Date.now() }
    patchProject(pid, (p) => ({ ...p, ideas: [idea, ...p.ideas] }))
    sync(() => supabase.from('ideas').insert({ id: idea.id, project_id: pid, text }))
    notify('Idea guardada')
  }
  const deleteIdea = (pid, iid) => {
    patchProject(pid, (p) => ({ ...p, ideas: p.ideas.filter((i) => i.id !== iid) }))
    sync(() => supabase.from('ideas').delete().eq('id', iid))
  }

  // ---------------- tareas ----------------
  const addTask = (pid, fields) => {
    const t = {
      id: uid(),
      title: fields.title,
      description: fields.description || '',
      priority: fields.priority || 'media',
      status: fields.status || 'pendiente',
      assigneeIds: fields.assigneeIds || [],
      startDate: fields.startDate || '',
      endDate: fields.endDate || '',
      position: findProject(pid)?.tasks.length || 0,
      createdAt: Date.now(),
      subtasks: [],
    }
    patchProject(pid, (p) => ({ ...p, tasks: [...p.tasks, t] }))
    sync(() => supabase.from('tasks').insert(taskToRow(pid, t)))
    logLocal(`Tarea «${t.title}» creada`, pid)
  }

  const updateTask = (pid, tid, fields) => {
    patchTask(pid, tid, (t) => ({ ...t, ...fields }))
    const row = {}
    if ('title' in fields) row.title = fields.title
    if ('description' in fields) row.description = fields.description
    if ('priority' in fields) row.priority = fields.priority
    if ('assigneeIds' in fields) row.assignee_ids = fields.assigneeIds
    if ('startDate' in fields) row.start_date = fields.startDate || null
    if ('endDate' in fields) row.end_date = fields.endDate || null
    if (Object.keys(row).length) sync(() => supabase.from('tasks').update(row).eq('id', tid))
  }

  const setTaskStatus = (pid, tid, status) => {
    const t = findProject(pid)?.tasks.find((x) => x.id === tid)
    if (!t) return
    patchTask(pid, tid, (x) => ({
      ...x,
      status,
      subtasks: status === 'hecha' ? x.subtasks.map((s) => ({ ...s, done: true })) : x.subtasks,
    }))
    sync(() => supabase.from('tasks').update({ status }).eq('id', tid))
    if (status === 'hecha') {
      if (t.subtasks.some((s) => !s.done))
        sync(() => supabase.from('subtasks').update({ done: true }).eq('task_id', tid))
      logLocal(`Tarea «${t.title}» completada`, pid)
      notify('Tarea completada')
    }
  }

  const toggleTask = (pid, tid) => {
    const t = findProject(pid)?.tasks.find((x) => x.id === tid)
    if (!t) return
    setTaskStatus(pid, tid, t.status === 'hecha' ? 'pendiente' : 'hecha')
  }

  const deleteTask = (pid, tid) => {
    patchProject(pid, (p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== tid) }))
    sync(() => supabase.from('tasks').delete().eq('id', tid)) // el cascade borra subtareas
    notify('Tarea eliminada', 'danger')
  }

  const moveTask = (pid, fromId, toId) => {
    const p = findProject(pid)
    if (!p) return
    const tasks = [...p.tasks]
    const from = tasks.findIndex((t) => t.id === fromId)
    const to = tasks.findIndex((t) => t.id === toId)
    if (from < 0 || to < 0) return
    const [item] = tasks.splice(from, 1)
    tasks.splice(to, 0, item)
    const reordered = tasks.map((t, i) => ({ ...t, position: i }))
    patchProject(pid, (px) => ({ ...px, tasks: reordered }))
    sync(async () => {
      const results = await Promise.all(
        reordered.map((t, i) => supabase.from('tasks').update({ position: i }).eq('id', t.id))
      )
      return results.find((r) => r.error) || {}
    })
  }

  // ---------------- subtareas ----------------
  const addSubtask = (pid, tid, fields) => {
    const t = findProject(pid)?.tasks.find((x) => x.id === tid)
    const s = {
      id: uid(),
      title: fields.title,
      done: false,
      priority: fields.priority || 'media',
      dueDate: fields.dueDate || '',
      assigneeIds: fields.assigneeIds || [],
      position: t?.subtasks.length || 0,
    }
    patchTask(pid, tid, (x) => ({ ...x, subtasks: [...x.subtasks, s] }))
    sync(() => supabase.from('subtasks').insert(subtaskToRow(pid, tid, s)))
  }

  const updateSubtask = (pid, tid, sid, fields) => {
    patchTask(pid, tid, (t) => ({ ...t, subtasks: t.subtasks.map((s) => (s.id === sid ? { ...s, ...fields } : s)) }))
    const row = {}
    if ('title' in fields) row.title = fields.title
    if ('done' in fields) row.done = !!fields.done
    if ('priority' in fields) row.priority = fields.priority
    if ('dueDate' in fields) row.due_date = fields.dueDate || null
    if ('assigneeIds' in fields) row.assignee_ids = fields.assigneeIds
    if (Object.keys(row).length) sync(() => supabase.from('subtasks').update(row).eq('id', sid))
  }

  const toggleSubtask = (pid, tid, sid) => {
    const t = findProject(pid)?.tasks.find((x) => x.id === tid)
    const s = t?.subtasks.find((x) => x.id === sid)
    if (!s) return
    updateSubtask(pid, tid, sid, { done: !s.done })
  }

  const deleteSubtask = (pid, tid, sid) => {
    patchTask(pid, tid, (t) => ({ ...t, subtasks: t.subtasks.filter((s) => s.id !== sid) }))
    sync(() => supabase.from('subtasks').delete().eq('id', sid))
  }

  // ---------------- equipo ----------------
  const addMember = (pid, name) => {
    const m = { id: uid(), name, email: '', avatarUrl: '', profileId: null, role: 'colaborador' }
    patchProject(pid, (p) => ({ ...p, members: [...p.members, m] }))
    sync(() => supabase.from('members').insert({ id: m.id, project_id: pid, name }))
    logLocal(`${name} se unió al equipo`, pid)
    notify('Persona añadida al equipo')
  }

  const removeMember = (pid, mid) => {
    const p = findProject(pid)
    if (!p) return
    const affectedTasks = p.tasks.filter((t) => (t.assigneeIds || []).includes(mid))
    const affectedSubs = p.tasks.flatMap((t) => t.subtasks.filter((s) => (s.assigneeIds || []).includes(mid)))
    patchProject(pid, (px) => ({
      ...px,
      members: px.members.filter((m) => m.id !== mid),
      tasks: px.tasks.map((t) => ({
        ...t,
        assigneeIds: (t.assigneeIds || []).filter((id) => id !== mid),
        subtasks: t.subtasks.map((s) => ({ ...s, assigneeIds: (s.assigneeIds || []).filter((id) => id !== mid) })),
      })),
      deliverables: px.deliverables.map((d) => (d.assigneeId === mid ? { ...d, assigneeId: null } : d)),
    }))
    sync(async () => {
      const ops = [
        supabase.from('members').delete().eq('id', mid), // deliverables.assignee_id pasa a null por FK
        ...affectedTasks.map((t) =>
          supabase.from('tasks').update({ assignee_ids: t.assigneeIds.filter((id) => id !== mid) }).eq('id', t.id)
        ),
        ...affectedSubs.map((s) =>
          supabase.from('subtasks').update({ assignee_ids: s.assigneeIds.filter((id) => id !== mid) }).eq('id', s.id)
        ),
      ]
      const results = await Promise.all(ops)
      return results.find((r) => r.error) || {}
    })
    notify('Persona eliminada', 'danger')
  }

  const setMemberRole = (pid, mid, role) => {
    patchProject(pid, (p) => ({ ...p, members: p.members.map((m) => (m.id === mid ? { ...m, role } : m)) }))
    sync(() => supabase.from('members').update({ role }).eq('id', mid))
    notify('Rol actualizado')
  }

  // ---------------- invitaciones por link ----------------
  const createInvitation = async (pid, role) => {
    const inv = {
      id: uid(),
      token: uid(),
      projectId: pid,
      role,
      status: 'pendiente',
      createdAt: Date.now(),
      expiresAt: Date.now() + 14 * 86400000,
      email: '',
    }
    setInvitations((xs) => [inv, ...xs])
    await sync(() =>
      supabase.from('invitations').insert({ id: inv.id, token: inv.token, project_id: pid, role })
    )
    return inv
  }

  const revokeInvitation = (invId) => {
    setInvitations((xs) => xs.filter((x) => x.id !== invId))
    sync(() => supabase.from('invitations').update({ status: 'revocada' }).eq('id', invId))
    notify('Invitación revocada', 'danger')
  }

  const acceptInvitation = async (token) => {
    if (!supabase || !user) return { error: 'Sin sesión' }
    const { data: pid, error } = await supabase.rpc('accept_invitation', { tok: token })
    if (error) {
      notify(error.message?.includes('expiró') || error.message?.includes('existe') ? 'La invitación no existe, ya fue usada o expiró' : 'No se pudo aceptar la invitación', 'danger')
      return { error }
    }
    await fetchAll()
    notify('Te uniste al proyecto')
    return { projectId: pid }
  }

  // ---------------- mi perfil ----------------
  const updateProfile = (fields) => {
    setMyProfile((p) => ({ ...p, ...('name' in fields ? { name: fields.name } : {}), ...('avatarUrl' in fields ? { avatar_url: fields.avatarUrl } : {}) }))
    const row = {}
    if ('name' in fields) row.name = fields.name
    if ('avatarUrl' in fields) row.avatar_url = fields.avatarUrl
    sync(() => supabase.from('profiles').update(row).eq('id', user.id))
    notify('Perfil actualizado')
  }

  // ---------------- entregables ----------------
  const addDeliverable = (pid, fields) => {
    const d = {
      id: uid(),
      title: fields.title,
      description: fields.description || '',
      notes: fields.notes || '',
      assigneeId: fields.assigneeId ?? null,
      date: fields.date || '',
      status: fields.status || 'pendiente',
    }
    patchProject(pid, (p) => ({ ...p, deliverables: [...p.deliverables, d] }))
    sync(() => supabase.from('deliverables').insert(deliverableToRow(pid, d)))
    logLocal(`Entregable «${d.title}» añadido`, pid)
  }

  const updateDeliverable = (pid, did, fields) => {
    patchProject(pid, (p) => ({
      ...p,
      deliverables: p.deliverables.map((d) => (d.id === did ? { ...d, ...fields } : d)),
    }))
    const row = {}
    if ('title' in fields) row.title = fields.title
    if ('description' in fields) row.description = fields.description
    if ('notes' in fields) row.notes = fields.notes
    if ('assigneeId' in fields) row.assignee_id = fields.assigneeId || null
    if ('date' in fields) row.date = fields.date || null
    if ('status' in fields) row.status = fields.status
    if (Object.keys(row).length) sync(() => supabase.from('deliverables').update(row).eq('id', did))
  }

  const toggleDeliverable = (pid, did) => {
    const d = findProject(pid)?.deliverables.find((x) => x.id === did)
    if (!d) return
    const status = d.status === 'entregado' ? 'pendiente' : 'entregado'
    updateDeliverable(pid, did, { status })
    if (status === 'entregado') {
      logLocal(`Entregable «${d.title}» entregado`, pid)
      notify('Entregable marcado como entregado')
    }
  }

  const deleteDeliverable = (pid, did) => {
    patchProject(pid, (p) => ({ ...p, deliverables: p.deliverables.filter((d) => d.id !== did) }))
    sync(() => supabase.from('deliverables').delete().eq('id', did))
    notify('Entregable eliminado', 'danger')
  }

  // ---------------- inserción de proyecto completo (ejemplo / importación) ----------------
  const insertFullProject = async (p) => {
    setData((s) => ({ ...s, projects: [...s.projects, p] }))
    await sync(async () => {
      const proj = await supabase.from('projects').insert({
        id: p.id,
        name: p.name,
        description: p.description || '',
        category: p.category,
        type: p.type || 'personal',
        subtype: p.subtype || null,
        template_data: p.templateData || {},
        status: p.status || 'activo',
        budget_total: Number(p.budgetTotal) || 0,
        structure: { ...emptyStructure, ...(p.structure || {}) },
      })
      if (proj.error) return proj
      const ops = []
      if (p.members?.length)
        ops.push(supabase.from('members').insert(p.members.map((m) => ({ id: m.id, project_id: p.id, name: m.name }))))
      if (p.tasks?.length) {
        ops.push(
          supabase.from('tasks').insert(p.tasks.map((t, i) => taskToRow(p.id, { ...t, position: t.position ?? i })))
        )
        const subs = p.tasks.flatMap((t) =>
          (t.subtasks || []).map((s, i) => subtaskToRow(p.id, t.id, { ...s, position: s.position ?? i }))
        )
        if (subs.length) ops.push(supabase.from('subtasks').insert(subs))
      }
      if (p.ideas?.length)
        ops.push(supabase.from('ideas').insert(p.ideas.map((i) => ({ id: i.id, project_id: p.id, text: i.text }))))
      if (p.deliverables?.length)
        ops.push(supabase.from('deliverables').insert(p.deliverables.map((d) => deliverableToRow(p.id, d))))
      if (p.budget?.length)
        ops.push(supabase.from('budget_items').insert(p.budget.map((r, i) => budgetToRow(p.id, r, i))))
      const results = await Promise.all(ops)
      return results.find((r) => r.error) || {}
    })
  }

  const createSampleProject = async () => {
    const ana = { id: uid(), name: 'Ana Ríos' }
    const luis = { id: uid(), name: 'Luis Mora' }
    const p = {
      id: uid(),
      name: 'Feria de Ciencias',
      description: 'Proyecto de ejemplo: un purificador de agua solar para la feria escolar. Edítalo o elimínalo con confianza.',
      category: 'escolar',
      type: 'escolar',
      subtype: null,
      templateData: seedFor('escolar', null),
      status: 'activo',
      budgetTotal: 250,
      structure: {
        ...emptyStructure,
        objective: 'Demostrar que un sistema solar de bajo costo puede purificar agua para consumo básico.',
        specifics: [
          { id: uid(), text: 'Construir un prototipo funcional con materiales accesibles.' },
          { id: uid(), text: 'Medir la calidad del agua antes y después del proceso.' },
        ],
      },
      members: [ana, luis],
      ideas: [{ id: uid(), text: 'Usar botellas recicladas para el módulo de sedimentación', createdAt: Date.now() }],
      budget: [
        { id: uid(), component: 'Panel solar 20W', qty: 1, unitPrice: 45 },
        { id: uid(), component: 'Filtros de carbón activado', qty: 4, unitPrice: 8.5 },
        { id: uid(), component: 'Tubería y conexiones PVC', qty: 1, unitPrice: 22 },
      ],
      tasks: [
        { id: uid(), title: 'Investigar métodos de purificación', description: '', priority: 'alta', status: 'hecha', assigneeIds: [ana.id], startDate: addDaysISO(-6), endDate: addDaysISO(-2), subtasks: [] },
        {
          id: uid(),
          title: 'Construir maqueta del purificador',
          description: '',
          priority: 'alta',
          status: 'progreso',
          assigneeIds: [luis.id, ana.id],
          startDate: addDaysISO(-2),
          endDate: addDaysISO(4),
          subtasks: [
            { id: uid(), title: 'Comprar materiales', done: true, assigneeIds: [luis.id], priority: 'alta', dueDate: addDaysISO(-1) },
            { id: uid(), title: 'Armar estructura base', done: false, assigneeIds: [luis.id], priority: 'alta', dueDate: addDaysISO(2) },
          ],
        },
        { id: uid(), title: 'Diseñar póster científico', description: '', priority: 'media', status: 'pendiente', assigneeIds: [ana.id], startDate: addDaysISO(2), endDate: addDaysISO(7), subtasks: [] },
        { id: uid(), title: 'Entregar informe preliminar', description: '', priority: 'alta', status: 'pendiente', assigneeIds: [ana.id], startDate: addDaysISO(0), endDate: addDaysISO(1), subtasks: [] },
      ],
      deliverables: [
        { id: uid(), title: 'Informe preliminar', description: 'Documento de 5 páginas con marco teórico.', assigneeId: ana.id, date: addDaysISO(1), status: 'pendiente', notes: '' },
        { id: uid(), title: 'Maqueta funcional', description: '', assigneeId: luis.id, date: addDaysISO(6), status: 'pendiente', notes: 'Debe purificar al menos 1L en la demo.' },
      ],
    }
    await insertFullProject(p)
    logLocal(`Proyecto «${p.name}» creado`, p.id)
    notify('Proyecto de ejemplo creado')
    return p.id
  }

  const importLegacyData = async () => {
    const legacy = loadLegacyLocalData()
    if (!legacy) return
    notify('Importando datos locales…', 'info')
    for (const old of legacy.projects) {
      const memberIdMap = {}
      const members = (old.members || []).map((m) => {
        const nid = uid()
        memberIdMap[m.id] = nid
        return { id: nid, name: m.name }
      })
      const mapIds = (ids) => (ids || []).map((x) => memberIdMap[x]).filter(Boolean)
      const p = {
        id: uid(),
        name: old.name || 'Proyecto',
        description: old.description || '',
        category: old.category === 'grupo' ? 'escolar' : old.category || 'personal',
        type: old.category === 'escolar' || old.category === 'grupo' ? 'escolar' : 'personal',
        subtype: old.category === 'personal' ? 'general' : null,
        templateData: seedFor(old.category === 'escolar' || old.category === 'grupo' ? 'escolar' : 'personal', 'general'),
        status: old.status || 'activo',
        budgetTotal: Number(old.budgetTotal) || 0,
        structure: { ...emptyStructure, ...(old.structure || {}) },
        members,
        ideas: (old.ideas || []).map((i) => ({ id: uid(), text: i.text })),
        budget: (old.budget || []).map((r) => ({
          id: uid(),
          component: r.component || '',
          qty: Number(r.qty) || 0,
          unitPrice: Number(r.unitPrice) || 0,
        })),
        tasks: (old.tasks || []).map((t, i) => ({
          id: uid(),
          title: t.title || '',
          description: t.description || '',
          priority: t.priority || 'media',
          status: t.status || (t.completed ? 'hecha' : 'pendiente'),
          assigneeIds: mapIds(t.assigneeIds || (t.assigneeId ? [t.assigneeId] : [])),
          startDate: t.startDate || '',
          endDate: t.endDate || '',
          position: i,
          subtasks: (t.subtasks || []).map((s, j) => ({
            id: uid(),
            title: s.title || '',
            done: !!s.done,
            priority: s.priority || 'media',
            dueDate: s.dueDate || '',
            assigneeIds: mapIds(s.assigneeIds),
            position: j,
          })),
        })),
        deliverables: (old.deliverables || []).map((d) => ({
          id: uid(),
          title: d.title || '',
          description: d.description || '',
          notes: d.notes || '',
          assigneeId: memberIdMap[d.assigneeId] || null,
          date: d.date || '',
          status: d.status || 'pendiente',
        })),
      }
      await insertFullProject(p)
    }
    clearLegacyLocalData()
    setHasLegacyData(false)
    logLocal(`Se importaron ${legacy.projects.length} proyectos de este dispositivo`, null)
    notify('Datos locales importados a tu cuenta')
  }

  const myId = user?.id
  const enrichedProjects = data.projects.map((p) => {
    const isOwner = !p.userId || p.userId === myId
    const myMember = p.members.find((m) => m.profileId && m.profileId === myId)
    const myRole = isOwner ? 'admin' : myMember?.role || 'lectura'
    return {
      ...p,
      isOwner,
      myRole,
      isAdmin: myRole === 'admin',
      canEdit: myRole === 'admin' || myRole === 'editor' || myRole === 'colaborador',
    }
  })

  const api = {
    state: { theme, welcomed, projects: enrichedProjects, activity: data.activity },
    invitations,
    myProfile,
    dataLoading,
    hasLegacyData,
    toasts,
    dismissToast,
    notify,
    toggleTheme,
    finishWelcome,
    addProject,
    updateProject,
    deleteProject,
    updateStructure,
    addSpecific,
    updateSpecific,
    deleteSpecific,
    setBudgetTotal,
    addBudgetRow,
    updateBudgetRow,
    deleteBudgetRow,
    addIdea,
    deleteIdea,
    addTask,
    updateTask,
    setTaskStatus,
    toggleTask,
    deleteTask,
    moveTask,
    addSubtask,
    updateSubtask,
    toggleSubtask,
    deleteSubtask,
    addMember,
    removeMember,
    addDeliverable,
    updateDeliverable,
    toggleDeliverable,
    deleteDeliverable,
    createSampleProject,
    importLegacyData,
    updateTemplateData,
    setMemberRole,
    createInvitation,
    revokeInvitation,
    acceptInvitation,
    updateProfile,
  }

  return <AppContext.Provider value={api}>{children}</AppContext.Provider>
}
