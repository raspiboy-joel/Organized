import { Check } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { VIDEO_STATUS } from '../lib/constants'
import { PLATFORMS } from '../lib/templates'
import { cx } from '../lib/utils'
import { Field } from './ui'
import { SaveText, ChecklistField, PanelSection } from './fields'
import { AccordionSection } from './ui'
import { FileText, Camera, ListChecks } from 'lucide-react'

export default function VideoProduction({ project }) {
  const { updateTemplateData } = useApp()
  const isShort = project.type === 'video_corto'
  const video = project.templateData?.video || {}
  const canEdit = project.canEdit
  const stages = VIDEO_STATUS[project.type] || []

  const save = (patch) => updateTemplateData(project.id, { video: { ...video, ...patch } })

  return (
    <div className="space-y-4">
      {/* pipeline de estado */}
      <PanelSection title="Estado del video" hint="Haz clic en una etapa para actualizar el avance.">
        <div className="flex flex-wrap items-center gap-1.5">
          {stages.map((label, i) => {
            const active = i === (video.status ?? 0)
            const passed = i < (video.status ?? 0)
            return (
              <div key={label} className="flex items-center gap-1.5">
                <button
                  onClick={() => canEdit && save({ status: i })}
                  disabled={!canEdit}
                  className={cx(
                    'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all',
                    active
                      ? 'bg-accent text-white shadow-glow-accent dark:bg-accent-dark dark:text-night-bg'
                      : passed
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                        : 'bg-black/[0.05] text-ink-500 hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-zinc-400 dark:hover:bg-white/[0.1]'
                  )}
                >
                  {passed && <Check size={12} strokeWidth={3} />}
                  {label}
                </button>
                {i < stages.length - 1 && <span className="h-px w-3 bg-black/10 dark:bg-white/15" />}
              </div>
            )
          })}
        </div>
      </PanelSection>

      {/* brief */}
      <PanelSection title="Brief del video">
        <div className="grid gap-4 sm:grid-cols-2">
          <SaveText label="Objetivo del video" value={video.objective} onSave={(v) => save({ objective: v })} placeholder="¿Qué quieres lograr con este video?" disabled={!canEdit} />
          <SaveText label="Público objetivo" value={video.audience} onSave={(v) => save({ audience: v })} placeholder="¿Para quién es?" disabled={!canEdit} />
          {isShort ? (
            <Field label="Plataforma">
              <select value={video.platform || 'TikTok'} onChange={(e) => save({ platform: e.target.value })} className="input" disabled={!canEdit}>
                {PLATFORMS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
          ) : (
            <SaveText label="Miniatura (idea o descripción)" value={video.thumbnail} onSave={(v) => save({ thumbnail: v })} placeholder="Ej. Primer plano sorprendido + texto grande" disabled={!canEdit} />
          )}
          {isShort && (
            <SaveText label="Gancho inicial (primeros segundos)" value={video.hook} onSave={(v) => save({ hook: v })} placeholder="La frase o imagen que detiene el scroll" disabled={!canEdit} />
          )}
        </div>
        <div className="mt-4">
          <SaveText label="Ideas principales" value={video.mainIdeas} onSave={(v) => save({ mainIdeas: v })} placeholder="Los 2-3 puntos clave que debe comunicar el video…" rows={2} disabled={!canEdit} />
        </div>
      </PanelSection>

      {/* guion */}
      <AccordionSection icon={FileText} title={isShort ? 'Guion' : 'Guion completo'} defaultOpen>
        <div className="p-4 sm:p-5">
        <SaveText value={video.script} onSave={(v) => save({ script: v })} placeholder={isShort ? 'Escribe el guion del video…' : 'Escribe el guion completo, sección por sección…'} rows={isShort ? 6 : 12} disabled={!canEdit} />
        {!isShort && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <SaveText label="Estructura del video" value={video.structure} onSave={(v) => save({ structure: v })} placeholder={'Intro → desarrollo → clímax → cierre…'} rows={4} disabled={!canEdit} />
            <SaveText label="Investigación necesaria" value={video.research} onSave={(v) => save({ research: v })} placeholder="Fuentes, datos y referencias por revisar…" rows={4} disabled={!canEdit} />
          </div>
        )}
        {!isShort && (
          <div className="mt-4">
            <SaveText label="Recursos necesarios" value={video.resources} onSave={(v) => save({ resources: v })} placeholder="Equipo, locaciones, música, gráficos…" rows={2} disabled={!canEdit} />
          </div>
        )}
        </div>
      </AccordionSection>

      {/* tomas y producción: colapsadas con contador — el avance se ve sin abrir */}
      <AccordionSection
        icon={Camera}
        title="Lista de tomas"
        count={(video.shots || []).length ? `${(video.shots || []).filter((i) => i.done).length}/${(video.shots || []).length}` : '0'}
        defaultOpen={!(video.shots || []).length}
      >
        <div className="p-4 sm:p-5">
          <ChecklistField
            items={video.shots || []}
            onChange={(shots) => save({ shots })}
            placeholder="Ej. Toma cenital del escritorio…"
            canEdit={canEdit}
            emptyHint="Agrega las tomas que necesitas grabar."
          />
        </div>
      </AccordionSection>
      <AccordionSection
        icon={ListChecks}
        title="Checklist de producción"
        count={`${(video.production || []).filter((i) => i.done).length}/${(video.production || []).length}`}
        tone={(video.production || []).length > 0 && (video.production || []).every((i) => i.done) ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300' : undefined}
      >
        <div className="p-4 sm:p-5">
          <ChecklistField
            items={video.production || []}
            onChange={(production) => save({ production })}
            placeholder="Otro paso de producción…"
            canEdit={canEdit}
          />
        </div>
      </AccordionSection>
    </div>
  )
}
