# Organized — Project Manager universal (React + Supabase)

Project Manager colaborativo para estudiantes, creadores de contenido, programadores y equipos. Todos los datos se guardan automáticamente en **Supabase** y cada proyecto es visible solo para su dueño y las personas invitadas, con permisos por rol aplicados en el servidor mediante **Row Level Security**.

## Novedades v3 — experiencia refinada

- **Navegación por grupos con revelado progresivo**: máximo 5-6 pestañas por proyecto. *Tareas* agrupa Lista y Cronograma; *Planificación* agrupa Estructura, Ideas, Notas, Materiales y Requisitos según el tipo; *Recursos* agrupa Presupuesto y Entregables. La herramienta especializada de cada tipo (Producción / Desarrollo / Negocio) va en primera fila, justo después del Resumen. Todo sigue a ≤2 clics.
- **Dashboard re-jerarquizado**: barra de pulso compacta (progreso + 4 métricas en una línea), proyectos como protagonistas, y una zona inferior 2/3-1/3: *Mis tareas* al frente con *Tareas urgentes* y *Próximas entregas* como acordeones con contador (urgentes se abre sola si hay vencidas); a la derecha *Próximos 14 días*, con *Actividad* y *Progreso por proyecto* plegados por defecto.
- **Producción de video con acordeones**: Estado y Brief siempre visibles; Guion, Tomas y Checklist colapsables con contador de avance (`3/7`) para ver el progreso sin abrir.
- Microinteracciones: apertura animada de paneles (300 ms), chevrons rotatorios, transiciones de sub-vistas. Ninguna funcionalidad fue eliminada: solo re-organizada.

## Novedades v2

- **Tipos de proyecto con experiencia propia** — al crear un proyecto eliges entre:
  - **Escolar**: tareas, cronograma, entregables, presupuesto, estructura, *materiales necesarios* y *checklist de requisitos*.
  - **Personal** (subcategorías *General*, *Programación/Software* y *Administración/Negocio*): notas y recursos; el subtipo software agrega funcionalidades pendientes, bugs, versiones, roadmap y documentación; el subtipo negocio agrega clientes, fechas importantes, seguimiento y recursos.
  - **Video corto** (TikTok/Reels/Shorts): estado del video (Idea → En producción → Editando → Publicado), objetivo, público, plataforma, gancho inicial, guion, ideas principales, lista de tomas y checklist de producción.
  - **Video de YouTube**: pipeline de 6 etapas (Idea inicial → … → Publicación), miniatura, guion completo, estructura, investigación, recursos, tomas y checklist de producción ampliado.
- **Colaboración real** — perfiles de usuario (nombre + foto), **invitaciones por link** (vencen en 14 días, un uso) y **roles por proyecto**: Administrador, Editor, Colaborador y Solo lectura. Los permisos se validan en el servidor (RLS), no solo en la interfaz.
- **Dashboard personal** — sección **Mis tareas** con lo asignado a ti en todos los proyectos donde participas, ordenado por fecha límite, más los proyectos compartidos contigo marcados como «compartido».
- **Compras en el presupuesto** — cada fila tiene estado *Pendiente/Comprado* y un responsable asignable; el total muestra cuántos elementos ya se compraron.

## Configuración (una sola vez)

1. **Crea un proyecto en [supabase.com](https://supabase.com)** (plan gratuito sirve).
2. **Crea las tablas**: en Supabase abre *SQL Editor*, pega el contenido completo de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**; después ejecuta también [`supabase/migration-v2.sql`](supabase/migration-v2.sql). El primero crea las 8 tablas base; el segundo agrega perfiles, invitaciones, tipos de proyecto, roles, compras y el RLS colaborativo.

   > **¿Ya tenías la app v1 funcionando?** No vuelvas a correr `schema.sql`: ejecuta **solo** `migration-v2.sql` una vez. Es aditivo e idempotente — conserva todos tus datos y usuarios.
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
- **RLS colaborativo**: puede leer un proyecto su dueño o cualquier miembro con cuenta vinculada; el contenido lo editan administradores, editores y colaboradores; el rol *Solo lectura* no puede escribir; gestionar el equipo, las invitaciones y los datos del proyecto es exclusivo de administradores, y eliminar el proyecto, solo del dueño. Todo se valida en el servidor: nadie puede saltarse los permisos llamando a la API directamente.
- **Invitaciones por link**: un administrador genera un link con rol propuesto (tabla `invitations`, token único, vence en 14 días). Quien lo abre inicia sesión o crea su cuenta y la función `accept_invitation` (SECURITY DEFINER) lo vincula como miembro. El envío automático por correo queda como mejora futura (requiere una Edge Function + un servicio como Resend).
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
