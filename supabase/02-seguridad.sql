-- =====================================================================
-- App de manejo pastoril — 02 · Seguridad (RLS, roles y Realtime)
-- Ejecutar después de 01-esquema.sql
--
-- La clave anónima de Supabase es pública por diseño: en un frontend
-- estático queda a la vista de cualquiera. Lo único que separa los datos
-- de un establecimiento de los de otro son estas políticas.
-- =====================================================================

-- ------------------------------------------------ funciones de apoyo
-- SECURITY DEFINER para que consultar "miembros" dentro de una política
-- sobre "miembros" no entre en recursión.

create or replace function es_miembro(est uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from miembros m
    where m.establecimiento_id = est and m.usuario_id = auth.uid());
$$;

create or replace function rol_en(est uuid)
returns rol_miembro
language sql stable security definer set search_path = public
as $$
  select m.rol from miembros m
  where m.establecimiento_id = est and m.usuario_id = auth.uid();
$$;

-- Puede modificar datos de gestión (lotes, parcelas, rodeos, ajustes).
create or replace function puede_editar(est uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select rol_en(est) in ('admin','tecnico');
$$;

-- El operario registra eventos a campo pero no toca la configuración.
create or replace function puede_registrar(est uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select rol_en(est) in ('admin','tecnico','operario');
$$;

-- Quien crea un establecimiento queda como admin del mismo.
create or replace function alta_admin_establecimiento()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into miembros (establecimiento_id, usuario_id, rol)
  values (new.id, new.creado_por, 'admin')
  on conflict do nothing;
  return new;
end $$;

drop trigger if exists t_establecimiento_admin on establecimientos;
create trigger t_establecimiento_admin after insert on establecimientos
  for each row execute function alta_admin_establecimiento();

-- Alta de perfil al registrarse
create or replace function alta_perfil()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into perfiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end $$;

-- El disparador sobre auth.users va aparte, desde el SQL Editor del panel:
-- necesita permisos de owner sobre el esquema auth que este archivo no tiene.
-- Ver el paso 3 de docs/configurar-supabase.md. La sentencia es:
--
--   drop trigger if exists t_alta_perfil on auth.users;
--   create trigger t_alta_perfil after insert on auth.users
--     for each row execute function alta_perfil();

-- ------------------------------------------------------- activar RLS
alter table perfiles           enable row level security;
alter table establecimientos   enable row level security;
alter table miembros           enable row level security;
alter table lotes              enable row level security;
alter table parcelas           enable row level security;
alter table rodeos             enable row level security;
alter table eventos            enable row level security;
alter table ajustes_parametro  enable row level security;

alter table fuentes               enable row level security;
alter table especies              enable row level security;
alter table remanentes_objetivo   enable row level security;
alter table descansos_objetivo    enable row level security;
alter table ocupacion_maxima      enable row level security;
alter table perdidas_metodo       enable row level security;
alter table categorias_animales   enable row level security;
alter table tasas_crecimiento     enable row level security;
alter table curvas_altura_biomasa enable row level security;

-- -------------------------------------------- catálogo: solo lectura
-- Se carga y se modifica con la clave de servicio, nunca desde la app.
drop policy if exists cat_lectura on fuentes;
create policy cat_lectura on fuentes               for select to authenticated using (true);
drop policy if exists cat_lectura on especies;
create policy cat_lectura on especies              for select to authenticated using (true);
drop policy if exists cat_lectura on remanentes_objetivo;
create policy cat_lectura on remanentes_objetivo   for select to authenticated using (true);
drop policy if exists cat_lectura on descansos_objetivo;
create policy cat_lectura on descansos_objetivo    for select to authenticated using (true);
drop policy if exists cat_lectura on ocupacion_maxima;
create policy cat_lectura on ocupacion_maxima      for select to authenticated using (true);
drop policy if exists cat_lectura on perdidas_metodo;
create policy cat_lectura on perdidas_metodo       for select to authenticated using (true);
drop policy if exists cat_lectura on categorias_animales;
create policy cat_lectura on categorias_animales   for select to authenticated using (true);
drop policy if exists cat_lectura on tasas_crecimiento;
create policy cat_lectura on tasas_crecimiento     for select to authenticated using (true);
drop policy if exists cat_lectura on curvas_altura_biomasa;
create policy cat_lectura on curvas_altura_biomasa for select to authenticated using (true);

-- ------------------------------------------------------------ perfiles
drop policy if exists perfil_propio_lee on perfiles;
create policy perfil_propio_lee on perfiles for select to authenticated using (id = auth.uid());
drop policy if exists perfil_propio_edita on perfiles;
create policy perfil_propio_edita on perfiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------- establecimientos
drop policy if exists est_lee on establecimientos;
create policy est_lee on establecimientos for select to authenticated
  using (es_miembro(id));
drop policy if exists est_crea on establecimientos;
create policy est_crea on establecimientos for insert to authenticated
  with check (creado_por = auth.uid());
drop policy if exists est_edita on establecimientos;
create policy est_edita on establecimientos for update to authenticated
  using (puede_editar(id)) with check (puede_editar(id));
drop policy if exists est_borra on establecimientos;
create policy est_borra on establecimientos for delete to authenticated
  using (rol_en(id) = 'admin');

-- ------------------------------------------------------------ miembros
drop policy if exists miembro_lee on miembros;
create policy miembro_lee on miembros for select to authenticated
  using (es_miembro(establecimiento_id));
drop policy if exists miembro_admin on miembros;
create policy miembro_admin on miembros for all to authenticated
  using (rol_en(establecimiento_id) = 'admin')
  with check (rol_en(establecimiento_id) = 'admin');

-- --------------------------------------------- lotes, parcelas, rodeos
drop policy if exists lote_lee on lotes;
create policy lote_lee on lotes for select to authenticated using (es_miembro(establecimiento_id));
drop policy if exists lote_edita on lotes;
create policy lote_edita on lotes for all    to authenticated
  using (puede_editar(establecimiento_id)) with check (puede_editar(establecimiento_id));

drop policy if exists parcela_lee on parcelas;
create policy parcela_lee on parcelas for select to authenticated using (es_miembro(establecimiento_id));
drop policy if exists parcela_edita on parcelas;
create policy parcela_edita on parcelas for all    to authenticated
  using (puede_editar(establecimiento_id)) with check (puede_editar(establecimiento_id));

drop policy if exists rodeo_lee on rodeos;
create policy rodeo_lee on rodeos for select to authenticated using (es_miembro(establecimiento_id));
drop policy if exists rodeo_edita on rodeos;
create policy rodeo_edita on rodeos for all    to authenticated
  using (puede_editar(establecimiento_id)) with check (puede_editar(establecimiento_id));

-- ------------------------------------------------------------- eventos
-- Cualquier miembro, incluido el operario, puede registrar.
-- Nadie puede editar ni borrar: un error se corrige con una anulación.
drop policy if exists evento_lee on eventos;
create policy evento_lee on eventos for select to authenticated
  using (es_miembro(establecimiento_id));
drop policy if exists evento_registra on eventos;
create policy evento_registra on eventos for insert to authenticated
  with check (puede_registrar(establecimiento_id) and creado_por = auth.uid());
-- No se definen políticas de UPDATE ni DELETE: con RLS activo, eso los
-- deja prohibidos para todos los usuarios de la app.

-- -------------------------------------------------- ajustes de parámetros
drop policy if exists ajuste_lee on ajustes_parametro;
create policy ajuste_lee on ajustes_parametro for select to authenticated
  using (es_miembro(establecimiento_id));
drop policy if exists ajuste_edita on ajustes_parametro;
create policy ajuste_edita on ajustes_parametro for all to authenticated
  using (puede_editar(establecimiento_id)) with check (puede_editar(establecimiento_id));

-- ------------------------------------------------------------ Realtime
-- Hay que agregar las tablas a la publicación para que el cliente reciba
-- INSERT, UPDATE y DELETE en vivo. RLS se sigue aplicando a cada cambio.
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'establecimientos')
  then alter publication supabase_realtime add table establecimientos; end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'lotes')
  then alter publication supabase_realtime add table lotes; end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'parcelas')
  then alter publication supabase_realtime add table parcelas; end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'rodeos')
  then alter publication supabase_realtime add table rodeos; end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'eventos')
  then alter publication supabase_realtime add table eventos; end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'ajustes_parametro')
  then alter publication supabase_realtime add table ajustes_parametro; end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'miembros')
  then alter publication supabase_realtime add table miembros; end if;
end $$;
