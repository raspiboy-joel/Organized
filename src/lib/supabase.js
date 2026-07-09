import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('TU-PROYECTO'))

export const supabase = isSupabaseConfigured ? createClient(url, anonKey) : null

// ------------------------------------------------------------------
// Preferencias de interfaz (tema, bienvenida). Son propias de cada
// dispositivo, no son datos del usuario: los datos viven en Supabase.
// ------------------------------------------------------------------
const PREFS_KEY = 'organized-prefs-v1'

export const loadPrefs = () => {
  try {
    return JSON.parse(window.localStorage.getItem(PREFS_KEY)) || {}
  } catch {
    return {}
  }
}

export const savePrefs = (prefs) => {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    /* modo incógnito / iframe: se ignora */
  }
}

// Datos antiguos guardados por la versión localStorage de la app
// (Órbita u Organized pre-Supabase); se usan solo para importarlos.
export const loadLegacyLocalData = () => {
  try {
    const raw =
      window.localStorage.getItem('organized-data-v1') || window.localStorage.getItem('orbita-data-v1')
    const parsed = raw ? JSON.parse(raw) : null
    return parsed?.projects?.length ? parsed : null
  } catch {
    return null
  }
}

export const clearLegacyLocalData = () => {
  try {
    window.localStorage.removeItem('organized-data-v1')
    window.localStorage.removeItem('orbita-data-v1')
  } catch {
    /* ignora */
  }
}
