// Cada tipo de proyecto define su propia experiencia: qué pestañas
// tiene y con qué datos de plantilla (template_data) arranca.
import {
  LayoutDashboard,
  ListTodo,
  CalendarRange,
  Lightbulb,
  Package,
  Wallet,
  ClipboardList,
  Users,
  Clapperboard,
  Boxes,
  ListChecks,
  Code2,
  Briefcase,
  StickyNote,
} from 'lucide-react'
import { uid } from './utils'

// Pestañas base compartidas
const T = {
  resumen: { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  tareas: { id: 'tareas', label: 'Tareas', icon: ListTodo },
  cronograma: { id: 'cronograma', label: 'Cronograma', icon: CalendarRange },
  ideas: { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  entregables: { id: 'entregables', label: 'Entregables', icon: Package },
  presupuesto: { id: 'presupuesto', label: 'Presupuesto', icon: Wallet },
  estructura: { id: 'estructura', label: 'Estructurar', icon: ClipboardList },
  equipo: { id: 'equipo', label: 'Equipo', icon: Users },
  produccion: { id: 'produccion', label: 'Producción', icon: Clapperboard },
  materiales: { id: 'materiales', label: 'Materiales', icon: Boxes },
  requisitos: { id: 'requisitos', label: 'Requisitos', icon: ListChecks },
  software: { id: 'software', label: 'Desarrollo', icon: Code2 },
  negocio: { id: 'negocio', label: 'Negocio', icon: Briefcase },
  notas: { id: 'notas', label: 'Notas', icon: StickyNote },
}

const PROD_CORTO = ['Grabación', 'Audio', 'Iluminación', 'Edición', 'Música', 'Texto en pantalla', 'Publicación']
const PROD_YT = ['Investigación lista', 'Guion aprobado', 'Set y equipo listos', 'Grabación', 'Audio', 'Edición', 'Miniatura', 'Título y descripción', 'Revisión final', 'Publicación']

const check = (labels) => labels.map((text) => ({ id: uid(), text, done: false }))

// v3 · Agrupación con revelado progresivo: máx. 6 pestañas de nivel superior.
// Un grupo con varios hijos muestra un control segmentado; con un solo hijo,
// la pestaña toma el nombre del hijo y lo abre directo (sin nivel extra).
const group = (id, label, icon, children) => ({ id, label, icon, children })
const gTareas = () => group('trabajo', 'Tareas', ListTodo, [T.tareas, T.cronograma])
const gPlan = (...extra) => group('plan', 'Planificación', ClipboardList, extra)
const gRecursos = (...extra) => group('recursos', 'Recursos', Wallet, extra)

export const TEMPLATES = {
  escolar: {
    tabs: () => [T.resumen, gTareas(), gPlan(T.estructura, T.ideas, T.materiales, T.requisitos), gRecursos(T.presupuesto, T.entregables), T.equipo],
    seed: () => ({ materials: [], requirements: [] }),
  },
  personal: {
    tabs: (subtype) => {
      const base = [T.resumen, gTareas(), gPlan(T.estructura, T.ideas, T.notas), gRecursos(T.presupuesto, T.entregables), T.equipo]
      if (subtype === 'software') base.splice(1, 0, T.software)
      if (subtype === 'negocio') base.splice(1, 0, T.negocio)
      return base
    },
    seed: (subtype) => ({
      notes: '',
      resources: '',
      ...(subtype === 'software' && {
        software: { features: [], bugs: [], versions: [], roadmap: '', docs: '' },
      }),
      ...(subtype === 'negocio' && {
        business: { clients: [], keyDates: [], tracking: '', resources: '' },
      }),
    }),
  },
  video_corto: {
    tabs: () => [T.resumen, T.produccion, gTareas(), gPlan(T.ideas), gRecursos(T.presupuesto), T.equipo],
    seed: () => ({
      video: {
        status: 0, // índice en VIDEO_STATUS.video_corto
        objective: '',
        audience: '',
        platform: 'TikTok',
        hook: '',
        script: '',
        mainIdeas: '',
        shots: [],
        production: check(PROD_CORTO),
      },
    }),
  },
  video_youtube: {
    tabs: () => [T.resumen, T.produccion, gTareas(), gPlan(T.ideas), gRecursos(T.presupuesto, T.entregables), T.equipo],
    seed: () => ({
      video: {
        status: 0, // índice en VIDEO_STATUS.video_youtube
        objective: '',
        audience: '',
        thumbnail: '',
        script: '',
        structure: '',
        mainIdeas: '',
        research: '',
        resources: '',
        shots: [],
        production: check(PROD_YT),
      },
    }),
  },
}

export const tabsFor = (project) => {
  const tpl = TEMPLATES[project.type] || TEMPLATES.personal
  // Grupos de un solo hijo colapsan a pestaña simple con el nombre del hijo
  return tpl.tabs(project.subtype).map((t) =>
    t.children && t.children.length === 1 ? { ...t.children[0] } : t
  )
}

export const seedFor = (type, subtype) => (TEMPLATES[type] || TEMPLATES.personal).seed(subtype)

export const PLATFORMS = ['TikTok', 'Instagram Reels', 'YouTube Shorts', 'Facebook', 'Otra']
