export const CATEGORIES = {
  escolar: {
    label: 'Escolar',
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
  },
  personal: {
    label: 'Personal',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
  grupo: {
    label: 'Trabajo en grupo',
    dot: 'bg-violet-500',
    badge: 'bg-violet-500/10 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300',
  },
}

export const PROJECT_STATUS = {
  activo: {
    label: 'Activo',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
  pausa: {
    label: 'En pausa',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300',
  },
  completado: {
    label: 'Completado',
    dot: 'bg-accent',
    badge: 'bg-accent/10 text-accent dark:bg-accent-dark/10 dark:text-accent-dark',
  },
}

export const TASK_STATUS = {
  pendiente: {
    label: 'Pendiente',
    badge: 'bg-zinc-500/10 text-zinc-600 dark:bg-zinc-400/10 dark:text-zinc-300',
  },
  progreso: {
    label: 'En progreso',
    badge: 'bg-accent/10 text-accent dark:bg-accent-dark/10 dark:text-accent-dark',
  },
  hecha: {
    label: 'Completada',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
}

export const PRIORITIES = {
  alta: {
    label: 'Alta',
    weight: 0,
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300',
    bar: 'bg-rose-500',
    barDark: 'dark:bg-rose-400',
  },
  media: {
    label: 'Media',
    weight: 1,
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300',
    bar: 'bg-amber-500',
    barDark: 'dark:bg-amber-400',
  },
  baja: {
    label: 'Baja',
    weight: 2,
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
    bar: 'bg-sky-500',
    barDark: 'dark:bg-sky-400',
  },
}

export const DELIVERABLE_STATUS = {
  pendiente: {
    label: 'Pendiente',
    badge: 'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300',
  },
  entregado: {
    label: 'Entregado',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
}

// ============ v2: tipos de proyecto, roles y compras ============

export const PROJECT_TYPES = {
  escolar: {
    label: 'Escolar',
    desc: 'Trabajos, ferias científicas, investigaciones y exposiciones.',
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300',
  },
  personal: {
    label: 'Personal',
    desc: 'Metas propias, software, negocio o cualquier proyecto libre.',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
  video_corto: {
    label: 'Video corto',
    desc: 'TikTok, Reels o Shorts: gancho, guion, tomas y producción.',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-300',
  },
  video_youtube: {
    label: 'Video de YouTube',
    desc: 'Contenido largo: guion completo, investigación y pipeline.',
    dot: 'bg-red-600',
    badge: 'bg-red-500/10 text-red-600 dark:bg-red-400/10 dark:text-red-300',
  },
}

export const PERSONAL_SUBTYPES = {
  general: { label: 'General', desc: 'Metas y organización personal.' },
  software: { label: 'Programación / Software', desc: 'Funcionalidades, bugs, versiones y roadmap.' },
  negocio: { label: 'Administración / Negocio', desc: 'Clientes, recursos, gastos y fechas clave.' },
}

export const ROLES = {
  admin: { label: 'Administrador', desc: 'Gestiona proyecto, equipo e invitaciones.' },
  editor: { label: 'Editor', desc: 'Edita todo el contenido del proyecto.' },
  colaborador: { label: 'Colaborador', desc: 'Crea y completa tareas y contenido.' },
  lectura: { label: 'Solo lectura', desc: 'Puede ver el proyecto, sin editar.' },
}

export const PURCHASE_STATUS = {
  pendiente: {
    label: 'Pendiente',
    badge: 'bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300',
  },
  comprado: {
    label: 'Comprado',
    badge: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300',
  },
}

export const VIDEO_STATUS = {
  video_corto: ['Idea', 'En producción', 'Editando', 'Publicado'],
  video_youtube: ['Idea inicial', 'Preparación', 'Grabación', 'Edición', 'Revisión', 'Publicación'],
}
