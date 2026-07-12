import { useApp } from '../context/AppContext'
import { ChecklistField, PanelSection, SaveText } from './fields'

// Panel de checklist guardado en template_data[field] (materiales, requisitos…)
export function ChecklistPanel({ project, field, title, hint, placeholder, emptyHint }) {
  const { updateTemplateData } = useApp()
  const items = project.templateData?.[field] || []
  return (
    <PanelSection title={title} hint={hint}>
      <ChecklistField
        items={items}
        onChange={(next) => updateTemplateData(project.id, { [field]: next })}
        placeholder={placeholder}
        canEdit={project.canEdit}
        emptyHint={emptyHint}
      />
    </PanelSection>
  )
}

// Notas y recursos para proyectos personales
export function NotesPanel({ project }) {
  const { updateTemplateData } = useApp()
  const canEdit = project.canEdit
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <PanelSection title="Notas" hint="Espacio libre: se guarda solo.">
        <SaveText
          value={project.templateData?.notes}
          onSave={(v) => updateTemplateData(project.id, { notes: v })}
          placeholder="Apunta lo que necesites recordar…"
          rows={8}
          disabled={!canEdit}
        />
      </PanelSection>
      <PanelSection title="Recursos necesarios" hint="Lo que hace falta para avanzar.">
        <SaveText
          value={project.templateData?.resources}
          onSave={(v) => updateTemplateData(project.id, { resources: v })}
          placeholder="Herramientas, dinero, tiempo, personas, materiales…"
          rows={8}
          disabled={!canEdit}
        />
      </PanelSection>
    </div>
  )
}
