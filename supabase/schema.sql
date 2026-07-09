-- ============================================================
--  ORGANIZED · Esquema de base de datos para Supabase
--  Ejecuta este script completo en: Supabase → SQL Editor → Run
-- ============================================================

-- Extensión para gen_random_uuid (ya viene activa en Supabase)
create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- PROYECTOS
-- ------------------------------------------------------------
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null,
  description  text not null default '',
  category     text not null default 'personal' check (category in ('escolar','personal','grupo')),
  status       text not null default 'activo'   check (status in ('activo','pausa','completado')),
  budget_total numeric not null default 0,
  -- Estructura del proyecto (sección opcional "Estructurar")
  structure    jsonb   not null default '{"objective":"","specifics":[],"justification":"","impact":"","notes":""}',
  created_at   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- MIEMBROS DEL EQUIPO
-- ------------------------------------------------------------
create table if not exists public.members (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- TAREAS  (assignee_ids = arreglo JSON de ids de members)
-- ------------------------------------------------------------
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id   uuid not null references public.projects (id) on delete cascade,
  title        text not null,
  description  text not null default '',
  priority     text not null default 'media'     check (priority in ('alta','media','baja')),
  status       text not null default 'pendiente' check (status in ('pendiente','progreso','hecha')),
  assignee_ids jsonb not null default '[]',
  start_date   date,
  end_date     date,
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- SUBTAREAS
-- ------------------------------------------------------------
create table if not exists public.subtasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id   uuid not null references public.projects (id) on delete cascade,
  task_id      uuid not null references public.tasks (id) on delete cascade,
  title        text not null,
  done         boolean not null default false,
  priority     text not null default 'media' check (priority in ('alta','media','baja')),
  due_date     date,
  assignee_ids jsonb not null default '[]',
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

-- ------------------------------------------------------------
-- IDEAS
-- ------------------------------------------------------------
create table if not exists public.ideas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  text       text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ENTREGABLES
-- ------------------------------------------------------------
create table if not exists public.deliverables (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id  uuid not null references public.projects (id) on delete cascade,
  title       text not null,
  description text not null default '',
  notes       text not null default '',
  assignee_id uuid references public.members (id) on delete set null,
  date        date,
  status      text not null default 'pendiente' check (status in ('pendiente','entregado')),
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------
-- PRESUPUESTO (filas de la tabla de costos)
-- ------------------------------------------------------------
create table if not exists public.budget_items (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  component  text not null default '',
  qty        numeric not null default 0,
  unit_price numeric not null default 0,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ACTIVIDAD RECIENTE
-- ------------------------------------------------------------
create table if not exists public.activity (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  text       text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ÍNDICES
-- ------------------------------------------------------------
create index if not exists idx_projects_user      on public.projects (user_id);
create index if not exists idx_members_project    on public.members (project_id);
create index if not exists idx_tasks_project      on public.tasks (project_id, position);
create index if not exists idx_subtasks_task      on public.subtasks (task_id, position);
create index if not exists idx_ideas_project      on public.ideas (project_id);
create index if not exists idx_deliv_project      on public.deliverables (project_id);
create index if not exists idx_budget_project     on public.budget_items (project_id, position);
create index if not exists idx_activity_user      on public.activity (user_id, created_at desc);

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY
-- Cada usuario solo puede ver y modificar SUS propias filas.
-- ------------------------------------------------------------
alter table public.projects     enable row level security;
alter table public.members      enable row level security;
alter table public.tasks        enable row level security;
alter table public.subtasks     enable row level security;
alter table public.ideas        enable row level security;
alter table public.deliverables enable row level security;
alter table public.budget_items enable row level security;
alter table public.activity     enable row level security;

do $$
declare t text;
begin
  foreach t in array array['projects','members','tasks','subtasks','ideas','deliverables','budget_items','activity']
  loop
    execute format('drop policy if exists "own rows select" on public.%I', t);
    execute format('drop policy if exists "own rows insert" on public.%I', t);
    execute format('drop policy if exists "own rows update" on public.%I', t);
    execute format('drop policy if exists "own rows delete" on public.%I', t);

    execute format(
      'create policy "own rows select" on public.%I for select using (auth.uid() = user_id)', t);
    execute format(
      'create policy "own rows insert" on public.%I for insert with check (auth.uid() = user_id)', t);
    execute format(
      'create policy "own rows update" on public.%I for update using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
    execute format(
      'create policy "own rows delete" on public.%I for delete using (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Listo. Crea un usuario desde la app (Registrarse) y empieza a usar Organized.
