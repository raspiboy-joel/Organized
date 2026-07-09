# Organized — Gestión de proyectos (React + Supabase)

Software de gestión de proyectos con cuentas de usuario. Todos los datos (proyectos, tareas, subtareas, ideas, entregables, presupuesto, equipo, estructura y actividad) se guardan automáticamente en **Supabase**; cada usuario solo ve sus propios proyectos gracias a **Row Level Security**.

## Configuración (una sola vez)

1. **Crea un proyecto en [supabase.com](https://supabase.com)** (plan gratuito sirve).
2. **Crea las tablas**: en Supabase abre *SQL Editor*, pega el contenido completo de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**. Eso crea las 8 tablas, los índices y las políticas RLS.
3. **Credenciales**: en *Project Settings → API* copia la **Project URL** y la **anon public key**. Duplica `.env.example` como `.env` y pega ambas:
   ```
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu_anon_key
   ```
4. **Arranca la app**:
   ```bash
   npm install
   npm run dev
   ```
   Regístrate con correo y contraseña, y listo. (Si tu proyecto de Supabase exige confirmación por correo — *Authentication → Providers → Email* — revisa tu bandeja tras registrarte.)

Sin credenciales configuradas, la app muestra una guía de configuración con estos mismos pasos.

## Cómo funciona la sincronización

- Al iniciar sesión se cargan todas tus tablas en paralelo y se ensamblan en el estado de la interfaz.
- Cada acción (crear tarea, mover, editar presupuesto…) se aplica **al instante en la interfaz** y se envía a Supabase en segundo plano (actualización optimista). Si la nube falla, verás un toast de aviso.
- Los borrados usan `ON DELETE CASCADE`: eliminar un proyecto limpia sus tareas, subtareas, ideas, entregables, presupuesto y equipo.
- **Autenticación**: correo + contraseña con Supabase Auth. La sesión persiste entre visitas; puedes cerrar sesión desde el sidebar.
- **RLS**: todas las tablas tienen políticas `auth.uid() = user_id` para select/insert/update/delete. Nadie puede leer ni escribir datos de otro usuario, ni siquiera llamando a la API directamente.
- Únicos datos que quedan en el dispositivo (localStorage): el **tema** claro/oscuro y si ya viste la bienvenida — son preferencias de interfaz, no datos.
- **Importación**: si usaste la versión anterior (datos en localStorage), al iniciar sesión con la cuenta vacía verás el botón *“Importar datos locales”* que sube todo a tu cuenta y limpia el almacenamiento local.

## Esquema de datos

| Tabla | Contenido |
|---|---|
| `projects` | nombre, descripción, categoría, estado, presupuesto asignado y estructura (jsonb) |
| `members` | equipo del proyecto |
| `tasks` | tareas con `assignee_ids` (jsonb), fechas, prioridad, estado y orden (`position`) |
| `subtasks` | subtareas por tarea, con responsables, fecha y prioridad |
| `ideas` | ideas rápidas |
| `deliverables` | entregables con responsable (FK a members), fecha, estado y notas |
| `budget_items` | filas del presupuesto (componente, cantidad, precio) |
| `activity` | registro de actividad reciente |

## Stack

React 18 · Vite 5 · TailwindCSS 3 · lucide-react · @supabase/supabase-js v2 — estado con `useState`/`useContext`, sin router.

## Scripts

```bash
npm run dev            # desarrollo
npm run build          # producción (dist/)
npm run build:single   # build en un solo index.html (requiere .env para funcionar contra tu Supabase)
npm run preview        # sirve el build
```
