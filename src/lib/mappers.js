// Conversión entre las filas planas de Supabase (snake_case) y el
// estado anidado que usa la interfaz (camelCase).

const emptyStructure = { objective: '', specifics: [], justification: '', impact: '', notes: '' }

export const taskFromRow = (r) => ({
  id: r.id,
  title: r.title,
  description: r.description || '',
  priority: r.priority,
  status: r.status,
  assigneeIds: Array.isArray(r.assignee_ids) ? r.assignee_ids : [],
  startDate: r.start_date || '',
  endDate: r.end_date || '',
  position: r.position ?? 0,
  createdAt: r.created_at ? Date.parse(r.created_at) : Date.now(),
  subtasks: [],
})

export const subtaskFromRow = (r) => ({
  id: r.id,
  title: r.title,
  done: !!r.done,
  priority: r.priority || 'media',
  dueDate: r.due_date || '',
  assigneeIds: Array.isArray(r.assignee_ids) ? r.assignee_ids : [],
  position: r.position ?? 0,
})

export const deliverableFromRow = (r) => ({
  id: r.id,
  title: r.title,
  description: r.description || '',
  notes: r.notes || '',
  assigneeId: r.assignee_id || null,
  date: r.date || '',
  status: r.status,
})

export const budgetFromRow = (r) => ({
  id: r.id,
  component: r.component || '',
  qty: Number(r.qty) || 0,
  unitPrice: Number(r.unit_price) || 0,
  status: r.status || 'pendiente',
  assigneeId: r.assignee_id || null,
  position: r.position ?? 0,
})

export const ideaFromRow = (r) => ({
  id: r.id,
  text: r.text,
  createdAt: r.created_at ? Date.parse(r.created_at) : Date.now(),
})

export const activityFromRow = (r) => ({
  id: r.id,
  text: r.text,
  projectId: r.project_id,
  ts: r.created_at ? Date.parse(r.created_at) : Date.now(),
})

export function rowsToState({ projects, members, tasks, subtasks, ideas, deliverables, budget, activity, profiles }) {
  const profileById = {}
  for (const pr of profiles || []) profileById[pr.id] = pr
  const byProject = (rows) => {
    const map = {}
    for (const r of rows || []) (map[r.project_id] ||= []).push(r)
    return map
  }
  const mem = byProject(members)
  const tas = byProject(tasks)
  const ide = byProject(ideas)
  const del = byProject(deliverables)
  const bud = byProject(budget)

  const subsByTask = {}
  for (const s of subtasks || []) (subsByTask[s.task_id] ||= []).push(s)

  return {
    activity: (activity || []).map(activityFromRow),
    projects: (projects || []).map((p) => ({
      id: p.id,
      userId: p.user_id,
      name: p.name,
      description: p.description || '',
      category: p.category,
      type: p.type || (p.category === 'grupo' || p.category === 'escolar' ? 'escolar' : 'personal'),
      subtype: p.subtype || null,
      templateData: p.template_data || {},
      status: p.status,
      budgetTotal: Number(p.budget_total) || 0,
      structure: { ...emptyStructure, ...(p.structure || {}) },
      createdAt: p.created_at || '',
      members: (mem[p.id] || []).map((m) => {
        const prof = m.profile_id ? profileById[m.profile_id] : null
        return {
          id: m.id,
          name: prof?.name || m.name,
          email: prof?.email || m.email || '',
          avatarUrl: prof?.avatar_url || '',
          profileId: m.profile_id || null,
          role: m.role || 'colaborador',
        }
      }),
      ideas: (ide[p.id] || [])
        .map(ideaFromRow)
        .sort((a, b) => b.createdAt - a.createdAt),
      deliverables: (del[p.id] || []).map(deliverableFromRow),
      budget: (bud[p.id] || []).map(budgetFromRow).sort((a, b) => a.position - b.position),
      tasks: (tas[p.id] || [])
        .map(taskFromRow)
        .sort((a, b) => a.position - b.position || a.createdAt - b.createdAt)
        .map((t) => ({
          ...t,
          subtasks: (subsByTask[t.id] || []).map(subtaskFromRow).sort((a, b) => a.position - b.position),
        })),
    })),
  }
}

// ---- estado → filas (para inserts) ----
export const taskToRow = (pid, t) => ({
  id: t.id,
  project_id: pid,
  title: t.title,
  description: t.description || '',
  priority: t.priority,
  status: t.status,
  assignee_ids: t.assigneeIds || [],
  start_date: t.startDate || null,
  end_date: t.endDate || null,
  position: t.position ?? 0,
})

export const subtaskToRow = (pid, tid, s) => ({
  id: s.id,
  project_id: pid,
  task_id: tid,
  title: s.title,
  done: !!s.done,
  priority: s.priority || 'media',
  due_date: s.dueDate || null,
  assignee_ids: s.assigneeIds || [],
  position: s.position ?? 0,
})

export const deliverableToRow = (pid, d) => ({
  id: d.id,
  project_id: pid,
  title: d.title,
  description: d.description || '',
  notes: d.notes || '',
  assignee_id: d.assigneeId || null,
  date: d.date || null,
  status: d.status,
})

export const budgetToRow = (pid, r, i = 0) => ({
  id: r.id,
  project_id: pid,
  component: r.component || '',
  qty: Number(r.qty) || 0,
  unit_price: Number(r.unitPrice) || 0,
  status: r.status || 'pendiente',
  assignee_id: r.assigneeId || null,
  position: r.position ?? i,
})

export const invitationFromRow = (r) => ({
  id: r.id,
  token: r.token,
  projectId: r.project_id,
  email: r.email || '',
  role: r.role,
  status: r.status,
  createdAt: r.created_at ? Date.parse(r.created_at) : Date.now(),
  expiresAt: r.expires_at ? Date.parse(r.expires_at) : null,
})
