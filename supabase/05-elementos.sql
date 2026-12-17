-- =====================================================================
-- App de manejo pastoril — 05 · Elementos del mapa
-- Aguadas, bebederos, callejones, tranqueras y alambrados.
-- Ejecutar después de 04-vistas.sql
-- =====================================================================

do $$ begin
  create type tipo_elemento as enum (
  'aguada',              -- punto: molino, perforación, represa, tajamar
  'bebedero',            -- punto: bebedero o tanque asociado a una aguada
  'callejon',            -- línea: paso de la hacienda hacia la aguada o el corral
  'alambrado_fijo',      -- línea
  'alambrado_electrico', -- línea: divisiones móviles o semipermanentes
  'tranquera',           -- punto
  'manga_corral',        -- punto o polígono
  'sombra',              -- polígono: monte, cortina
  'otro');
exception when duplicate_object then null;
end $$;

create table if not exists elementos (
  id                 uuid primary key default gen_random_uuid(),
  establecimiento_id uuid not null references establecimientos on delete cascade,
  lote_id            uuid references lotes on delete set null,
  tipo               tipo_elemento not null,
  nombre             text,
  geometria          jsonb not null,   -- Point, LineString o Polygon GeoJSON, EPSG:4326
  datos              jsonb not null default '{}'::jsonb,
  longitud_m         numeric,          -- calculada para líneas
  ancho_m            numeric,          -- ancho del callejón, si se quiere anotar
  activo             boolean not null default true,
  notas              text,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),
  actualizado_por    uuid references auth.users
);

comment on table elementos is
  'Todo lo que se dibuja en el mapa y no es un lote ni una parcela. El tipo de
   geometría que corresponde a cada tipo lo valida la app antes de guardar.';
comment on column elementos.lote_id is
  'Opcional. Una aguada puede servir a varios lotes; en ese caso se deja en null.';
comment on column elementos.datos is
  'Según el tipo. aguada: {"fuente":"molino|perforacion|represa|tajamar|arroyo",
   "capacidad_l":, "caudal_l_h":, "estado":"buena|regular|fuera de servicio"}.
   callejon: {"destino":"aguada|corral|otro"}.';

-- Aguada de referencia de cada parcela. La app propone la más cercana y el
-- usuario puede cambiarla; sirve para la distancia que se muestra en el panel.
alter table parcelas
  add column if not exists elemento_aguada_id uuid references elementos on delete set null;

create index if not exists ix_elementos_est      on elementos (establecimiento_id) where activo;
create index if not exists ix_elementos_lote     on elementos (lote_id);
create index if not exists ix_elementos_est_tipo on elementos (establecimiento_id, tipo) where activo;

drop trigger if exists t_elementos_upd on elementos;
create trigger t_elementos_upd before update on elementos
  for each row execute function toca_actualizado_en();

-- ------------------------------------------------------------ seguridad
alter table elementos enable row level security;

drop policy if exists elemento_lee on elementos;
create policy elemento_lee on elementos for select to authenticated
  using (es_miembro(establecimiento_id));
drop policy if exists elemento_edita on elementos;
create policy elemento_edita on elementos for all to authenticated
  using (puede_editar(establecimiento_id)) with check (puede_editar(establecimiento_id));

do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public'
                   and tablename = 'elementos')
  then alter publication supabase_realtime add table elementos; end if;
end $$;
