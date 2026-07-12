-- ============================================================
--  ORGANIZED · Migración v2 — colaboración, tipos de proyecto,
--  perfiles, invitaciones por link, roles y compras.
--
--  ▸ Ejecutar COMPLETO en Supabase → SQL Editor → Run.
--  ▸ Es ADITIVO e idempotente: no borra ni modifica tus datos.
--  ▸ La versión anterior de la app sigue funcionando durante
--    la transición (solo agrega columnas con valores default).
-- ============================================================

-- ------------------------------------------------------------
-- 1 · PERFILES (uno por usuario registrado, creado por trigger)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '',
  email      text not null default '',
  avatar_url text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, coalesce(new.email, ''), split_part(coalesce(new.email, ''), '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfiles para los usuarios que ya existían antes de la migración
insert into public.profiles (id, email, name)
select id, coalesce(email, ''), split_part(coalesce(email, ''), '@', 1)
from auth.users
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 2 · COLUMNAS NUEVAS EN TABLAS EXISTENTES
-- ------------------------------------------------------------
-- projects: tipo de proyecto, subtipo y datos de plantilla
alter table public.projects add column if not exists type text not null default 'personal';
alter table public.projects add column if not exists subtype text;
alter table public.projects add column if not exists template_data jsonb not null default '{}';

do $$ begin
  alter table public.projects add constraint projects_type_check
    check (type in ('escolar','personal','video_corto','video_youtube'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.projects add constraint projects_subtype_check
    check (subtype is null or subtype in ('general','software','negocio'));
exception when duplicate_object then null; end $$;

-- Mapear la categoría vieja al tipo nuevo (solo filas aún no migradas)
update public.projects set type = case
  when category = 'escolar' then 'escolar'
  when category = 'grupo'   then 'escolar'
  else 'personal'
end
where type = 'personal' and category in ('escolar','grupo');

-- members: vínculo a cuenta real (profile), correo y rol.
-- OJO: members.user_id se conserva con su significado v1 (creador de la fila).
alter table public.members add column if not exists profile_id uuid references public.profiles (id) on delete set null;
alter table public.members add column if not exists email text not null default '';
alter table public.members add column if not exists role text not null default 'colaborador';

do $$ begin
  alter table public.members add constraint members_role_check
    check (role in ('admin','editor','colaborador','lectura'));
exception when duplicate_object then null; end $$;

-- budget_items: compras (estado + responsable)
alter table public.budget_items add column if not exists status text not null default 'pendiente';
alter table public.budget_items add column if not exists assignee_id uuid references public.members (id) on delete set null;

do $$ begin
  alter table public.budget_items add constraint budget_status_check
    check (status in ('pendiente','comprado'));
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------
-- 3 · INVITACIONES POR LINK
-- ------------------------------------------------------------
create table if not exists public.invitations (
  id         uuid primary key default gen_random_uuid(),
  token      uuid not null unique default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  email      text not null default '',   -- opcional, informativo
  role       text not null default 'colaborador' check (role in ('admin','editor','colaborador','lectura')),
  status     text not null default 'pendiente' check (status in ('pendiente','aceptada','revocada')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days'
);

create index if not exists idx_invitations_project on public.invitations (project_id);
create index if not exists idx_members_profile     on public.members (profile_id);

-- ------------------------------------------------------------
-- 4 · FUNCIONES DE PERMISOS (security definer: sin recursión RLS)
-- ------------------------------------------------------------
-- ¿Puedo ver este proyecto? (soy dueño o miembro vinculado)
create or replace function public.is_project_member(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects p where p.id = pid and p.user_id = auth.uid())
      or exists (select 1 from public.members m where m.project_id = pid and m.profile_id = auth.uid());
$$;

-- Mi rol en el proyecto ('admin' si soy dueño; 'none' si no participo)
create or replace function public.member_role(pid uuid)
returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.projects p where p.id = pid and p.user_id = auth.uid()) then 'admin'
    else coalesce(
      (select m.role from public.members m where m.project_id = pid and m.profile_id = auth.uid() limit 1),
      'none')
  end;
$$;

-- ¿Puedo editar contenido? (todo rol excepto solo-lectura)
create or replace function public.can_edit(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.member_role(pid) in ('admin','editor','colaborador');
$$;

-- ¿Soy administrador del proyecto?
create or replace function public.is_admin(pid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.member_role(pid) = 'admin';
$$;

-- ------------------------------------------------------------
-- 5 · RPC: aceptar una invitación por token
-- ------------------------------------------------------------
create or replace function public.accept_invitation(tok uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  inv     public.invitations%rowtype;
  me      uuid := auth.uid();
  myname  text;
  myemail text;
begin
  if me is null then
    raise exception 'Debes iniciar sesión para aceptar la invitación.';
  end if;

  select * into inv from public.invitations
  where token = tok and status = 'pendiente' and expires_at > now();
  if not found then
    raise exception 'La invitación no existe, ya fue usada o expiró.';
  end if;

  select coalesce(nullif(p.name, ''), split_part(p.email, '@', 1)), p.email
    into myname, myemail
  from public.profiles p where p.id = me;

  -- Si ya participo (dueño o miembro), solo marcarla como aceptada
  if not exists (select 1 from public.projects pr where pr.id = inv.project_id and pr.user_id = me)
     and not exists (select 1 from public.members m where m.project_id = inv.project_id and m.profile_id = me)
  then
    insert into public.members (project_id, user_id, profile_id, name, email, role)
    values (inv.project_id, inv.created_by, me, coalesce(myname, 'Invitado'), coalesce(myemail, ''), inv.role);
  end if;

  update public.invitations set status = 'aceptada' where id = inv.id;
  return inv.project_id;
end $$;

grant execute on function public.accept_invitation(uuid) to authenticated;

-- ------------------------------------------------------------
-- 6 · RLS COLABORATIVO
--    Lectura: dueño o miembro · Escritura de contenido: admin/
--    editor/colaborador · Gestión (proyecto, equipo, invitaciones):
--    admin · Borrar proyecto: solo el dueño.
-- ------------------------------------------------------------
alter table public.profiles    enable row level security;
alter table public.invitations enable row level security;

-- --- profiles: veo mi perfil y el de quienes comparten proyecto conmigo
drop policy if exists "own profile select"    on public.profiles;
drop policy if exists "own profile update"    on public.profiles;
drop policy if exists "own profile insert"    on public.profiles;
drop policy if exists "teammates select"      on public.profiles;

create policy "own profile select" on public.profiles
  for select using (id = auth.uid());
create policy "teammates select" on public.profiles
  for select using (
    exists (select 1 from public.members m
            where m.profile_id = profiles.id and public.is_project_member(m.project_id))
  );
create policy "own profile insert" on public.profiles
  for insert with check (id = auth.uid());
create policy "own profile update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- --- projects
drop policy if exists "own rows select" on public.projects;
drop policy if exists "own rows insert" on public.projects;
drop policy if exists "own rows update" on public.projects;
drop policy if exists "own rows delete" on public.projects;
drop policy if exists "member select" on public.projects;
drop policy if exists "owner insert"  on public.projects;
drop policy if exists "admin update"  on public.projects;
drop policy if exists "owner delete"  on public.projects;

create policy "member select" on public.projects
  for select using (public.is_project_member(id));
create policy "owner insert" on public.projects
  for insert with check (user_id = auth.uid());
create policy "admin update" on public.projects
  for update using (public.is_admin(id)) with check (public.is_admin(id));
create policy "owner delete" on public.projects
  for delete using (user_id = auth.uid());

-- --- tablas de contenido: tasks, subtasks, ideas, deliverables, budget_items, activity
do $$
declare t text;
begin
  foreach t in array array['tasks','subtasks','ideas','deliverables','budget_items','activity']
  loop
    execute format('drop policy if exists "own rows select" on public.%I', t);
    execute format('drop policy if exists "own rows insert" on public.%I', t);
    execute format('drop policy if exists "own rows update" on public.%I', t);
    execute format('drop policy if exists "own rows delete" on public.%I', t);
    execute format('drop policy if exists "member select" on public.%I', t);
    execute format('drop policy if exists "editor insert" on public.%I', t);
    execute format('drop policy if exists "editor update" on public.%I', t);
    execute format('drop policy if exists "editor delete" on public.%I', t);

    execute format('create policy "member select" on public.%I for select using (public.is_project_member(project_id))', t);
    execute format('create policy "editor insert" on public.%I for insert with check (public.can_edit(project_id) and user_id = auth.uid())', t);
    execute format('create policy "editor update" on public.%I for update using (public.can_edit(project_id)) with check (public.can_edit(project_id))', t);
    execute format('create policy "editor delete" on public.%I for delete using (public.can_edit(project_id))', t);
  end loop;
end $$;

-- --- members: todos los del proyecto los ven; solo admin gestiona
drop policy if exists "own rows select" on public.members;
drop policy if exists "own rows insert" on public.members;
drop policy if exists "own rows update" on public.members;
drop policy if exists "own rows delete" on public.members;
drop policy if exists "member select"   on public.members;
drop policy if exists "admin insert"    on public.members;
drop policy if exists "admin update"    on public.members;
drop policy if exists "admin delete"    on public.members;
drop policy if exists "self leave"      on public.members;

create policy "member select" on public.members
  for select using (public.is_project_member(project_id));
create policy "admin insert" on public.members
  for insert with check (public.is_admin(project_id));
create policy "admin update" on public.members
  for update using (public.is_admin(project_id)) with check (public.is_admin(project_id));
create policy "admin delete" on public.members
  for delete using (public.is_admin(project_id) or profile_id = auth.uid()); -- salir del proyecto

-- --- invitations: solo administradores del proyecto
drop policy if exists "admin select" on public.invitations;
drop policy if exists "admin insert" on public.invitations;
drop policy if exists "admin update" on public.invitations;
drop policy if exists "admin delete" on public.invitations;

create policy "admin select" on public.invitations
  for select using (public.is_admin(project_id));
create policy "admin insert" on public.invitations
  for insert with check (public.is_admin(project_id) and created_by = auth.uid());
create policy "admin update" on public.invitations
  for update using (public.is_admin(project_id)) with check (public.is_admin(project_id));
create policy "admin delete" on public.invitations
  for delete using (public.is_admin(project_id));

-- Listo: migración v2 aplicada. La app nueva ya puede usarse.
