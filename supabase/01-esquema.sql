-- =====================================================================
-- App de manejo pastoril — 01 · Esquema
-- Ejecutar primero, en el editor SQL de Supabase.
-- Orden de los archivos: 01-esquema, 02-seguridad, 03-catalogo, 04-vistas.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tipos
do $$ begin
  create type rol_miembro      as enum ('admin', 'tecnico', 'operario');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type zona_productiva  as enum ('pampa_humeda', 'centro_bsas', 'semiarido', 'otra');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type metodo_pastoreo  as enum ('franja', 'rotativo', 'continuo');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type nivel_manejo     as enum ('implantacion', 'tradicional', 'mejorado');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type tipo_anio        as enum ('malo', 'normal', 'bueno');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type tipo_evento      as enum (
  'entrada', 'salida', 'medicion_oferta', 'medicion_remanente',
  'observacion', 'cambio_cabezas', 'piso', 'nota', 'anulacion');
exception when duplicate_object then null;
end $$;

-- =====================================================================
-- CATÁLOGO BIBLIOGRÁFICO
-- Es común a todos los establecimientos y de solo lectura para la app.
-- Cada valor lleva confianza, tipo de respaldo y fuente.
-- Lo que el usuario cambia va en ajustes_parametro, no acá.
-- =====================================================================

create table if not exists fuentes (
  codigo      text primary key,          -- 'B4-S01', 'INTA-2021'
  bloque      text not null,
  cita        text not null,
  url         text,
  acceso      text check (acceso in ('libre','registro','pago','no_disponible')),
  confianza   text check (confianza in ('alta','media','baja'))
);
comment on table fuentes is 'Fuentes bibliográficas. El código replica el usado en los bloques de búsqueda.';

create table if not exists especies (
  id                text primary key,    -- 'festuca'
  nombre_comun      text not null,
  nombre_cientifico text,
  tipo              text not null check (tipo in ('graminea','leguminosa','mezcla','otro')),
  ciclo             text not null check (ciclo in ('C3','C4','mixto')),
  duracion          text not null check (duracion in ('perenne','bienal','anual')),
  grupo             text not null,       -- templada_perenne | megatermica | verdeo_invierno | ...
  orden             int  not null default 0
);

create table if not exists remanentes_objetivo (
  id             bigserial primary key,
  especie_id     text not null references especies on delete cascade,
  epoca          text not null default 'general' check (epoca in ('general','verano')),
  cm                  numeric,
  kg_ms_ha            numeric,
  pct_altura_entrada  numeric,   -- mijo perenne: 25 % de la altura de entrada
  confianza      text not null check (confianza in ('alta','media','baja')),
  tipo_respaldo  text not null check (tipo_respaldo in ('fuente','derivado','calculo_propio','supuesto')),
  fuente_codigo  text references fuentes,
  nota           text,
  unique (especie_id, epoca),
  constraint remanente_tiene_valor
    check (cm is not null or kg_ms_ha is not null or pct_altura_entrada is not null)
);

create table if not exists descansos_objetivo (
  id             bigserial primary key,
  especie_id     text not null references especies on delete cascade,
  mes_desde      int  not null check (mes_desde between 1 and 12),
  mes_hasta      int  not null check (mes_hasta between 1 and 12),
  dias_min       int  not null,
  dias_max       int  not null,
  confianza      text not null check (confianza in ('alta','media','baja')),
  tipo_respaldo  text not null check (tipo_respaldo in ('fuente','derivado','calculo_propio','supuesto')),
  fuente_codigo  text references fuentes,
  nota           text,
  constraint descanso_rango check (dias_min <= dias_max)
);
comment on table descansos_objetivo is
  'Descanso recomendado en días por ventana de meses. El rango de meses puede cruzar el año (mes_desde > mes_hasta).';

create table if not exists ocupacion_maxima (
  epoca           text primary key check (epoca in ('primavera_verano','otono_invierno')),
  dias_sugeridos  int not null,
  dias_aviso      int not null,
  fuente_codigo   text references fuentes
);

create table if not exists perdidas_metodo (
  metodo         metodo_pastoreo primary key,
  pct            numeric not null check (pct >= 0 and pct < 100),
  confianza      text not null check (confianza in ('alta','media','baja')),
  tipo_respaldo  text not null,
  fuente_codigo  text references fuentes,
  nota           text
);

create table if not exists categorias_animales (
  id               text primary key,     -- 'vaca_cria_lactancia'
  nombre           text not null,
  estado           text,                 -- vacía / gestación / con ternero al pie
  peso_defecto_kg  numeric not null check (peso_defecto_kg > 0),
  consumo_pct_pv   numeric not null check (consumo_pct_pv > 0 and consumo_pct_pv < 6),
  kg_ms_dia_nrc    numeric,              -- requerimiento NRC, solo de contraste
  peso_ref_nrc_kg  numeric,
  ev               numeric,              -- equivalente vaca
  sumar_ternero    boolean not null default false,
  confianza        text not null check (confianza in ('alta','media','baja')),
  fuente_codigo    text references fuentes,
  nota             text,
  orden            int not null default 0
);
comment on column categorias_animales.consumo_pct_pv is
  'Consumo potencial, lo que el animal puede comer. Es el que manda el cálculo de demanda.';
comment on column categorias_animales.kg_ms_dia_nrc is
  'Requerimiento publicado del NRC al peso de referencia. Solo se muestra como contraste; no entra en el cálculo.';

create table if not exists tasas_crecimiento (
  id                   bigserial primary key,
  zona                 zona_productiva not null,
  recurso              text not null,              -- nombre publicado del recurso
  especie_id           text references especies,   -- cuando mapea al catálogo
  nivel                nivel_manejo,
  anio                 tipo_anio,
  meses                numeric[] not null,         -- 12 posiciones, ene..dic; null donde no hay dato
  prom_kg_ms_ha_dia    numeric,
  total_kg_ms_ha_anio  numeric,
  observacion          text,
  confianza            text not null check (confianza in ('alta','media','baja')),
  tipo_respaldo        text not null,
  fuente_codigo        text references fuentes,
  constraint meses_son_doce check (array_length(meses, 1) = 12)
);
comment on table tasas_crecimiento is
  'Tasa de crecimiento por mes. Solo se usa cuando el usuario activa "descontar crecimiento durante la ocupación".';

create table if not exists curvas_altura_biomasa (
  id             bigserial primary key,
  recurso        text not null,
  especie_id     text references especies,
  instrumento    text not null check (instrumento in ('regla','plato')),
  plato_kg_m2    numeric,                           -- relación peso/área del plato
  estacion       text not null default 'anual' check (estacion in ('anual','otono','invierno','primavera','verano')),
  a              numeric not null,                  -- kg MS/ha = a * altura_cm + b
  b              numeric not null default 0,
  rango_min_cm   numeric,
  rango_max_cm   numeric,
  r2             numeric,
  confianza      text not null check (confianza in ('alta','media','baja')),
  fuente_codigo  text references fuentes,
  nota           text
);

-- =====================================================================
-- OPERATIVAS
-- =====================================================================

create table if not exists perfiles (
  id        uuid primary key references auth.users on delete cascade,
  nombre    text not null default '',
  email     text,
  creado_en timestamptz not null default now()
);

create table if not exists establecimientos (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null,
  zona           zona_productiva not null default 'otra',
  lat            double precision,
  lon            double precision,
  anio_climatico tipo_anio not null default 'normal',
  notas          text,
  archivado      boolean not null default false,
  creado_por     uuid not null default auth.uid() references auth.users,
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
comment on column establecimientos.anio_climatico is
  'Escenario de año elegido para la campaña. Selecciona la fila de tasas_crecimiento.';

create table if not exists miembros (
  establecimiento_id uuid not null references establecimientos on delete cascade,
  usuario_id         uuid not null references auth.users on delete cascade,
  rol                rol_miembro not null default 'operario',
  creado_en          timestamptz not null default now(),
  primary key (establecimiento_id, usuario_id)
);

create table if not exists lotes (
  id                 uuid primary key default gen_random_uuid(),
  establecimiento_id uuid not null references establecimientos on delete cascade,
  nombre             text not null,
  especie_id         text references especies,
  nivel              nivel_manejo not null default 'tradicional',
  metodo             metodo_pastoreo not null default 'rotativo',
  geometria          jsonb,                       -- Feature o Geometry GeoJSON, EPSG:4326
  superficie_ha      numeric check (superficie_ha is null or superficie_ha > 0),
  superficie_manual  boolean not null default false,
  notas              text,
  archivado          boolean not null default false,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),
  actualizado_por    uuid references auth.users
);
comment on column lotes.especie_id is
  'La especie se define en el lote. Todas sus parcelas la comparten (decisión C1).';

create table if not exists parcelas (
  id                 uuid primary key default gen_random_uuid(),
  lote_id            uuid not null references lotes on delete cascade,
  establecimiento_id uuid not null references establecimientos on delete cascade,
  nombre             text not null,
  geometria          jsonb,
  superficie_ha      numeric check (superficie_ha is null or superficie_ha > 0),
  superficie_manual  boolean not null default false,
  metodo             metodo_pastoreo,             -- null = hereda del lote
  orden              int not null default 0,
  activa             boolean not null default true,
  notas              text,
  creado_en          timestamptz not null default now(),
  actualizado_en     timestamptz not null default now(),
  actualizado_por    uuid references auth.users
);
comment on column parcelas.establecimiento_id is
  'Denormalizado a propósito: lo necesitan las políticas de RLS y el filtro de Realtime.';

create table if not exists rodeos (
  id                        uuid primary key default gen_random_uuid(),
  establecimiento_id        uuid not null references establecimientos on delete cascade,
  nombre                    text not null,
  categoria_id              text not null references categorias_animales,
  cabezas                   int not null default 0 check (cabezas >= 0),
  peso_promedio_kg          numeric not null check (peso_promedio_kg > 0),
  peso_fecha                date not null default current_date,
  ganancia_kg_dia           numeric not null default 0,
  aplicar_ganancia          boolean not null default true,
  consumo_pct_pv_override   numeric check (consumo_pct_pv_override is null or consumo_pct_pv_override > 0),
  consumo_kg_ms_dia_override numeric check (consumo_kg_ms_dia_override is null or consumo_kg_ms_dia_override > 0),
  sumar_ternero             boolean not null default false,
  color                     text not null default '#e07b3c',
  notas                     text,
  archivado                 boolean not null default false,
  creado_en                 timestamptz not null default now(),
  actualizado_en            timestamptz not null default now(),
  actualizado_por           uuid references auth.users
);
comment on column rodeos.sumar_ternero is
  'Suma 19 % al consumo de la vaca por el ternero al pie (bloque 7, D4).';

-- Registro de eventos: solo se inserta. Nunca se edita ni se borra.
-- Un error se corrige insertando un evento de anulación que apunta al equivocado.
create table if not exists eventos (
  id                 uuid primary key,            -- lo genera el cliente: hace idempotente el reintento
  establecimiento_id uuid not null references establecimientos on delete cascade,
  tipo               tipo_evento not null,
  fecha              date not null,
  parcela_id         uuid references parcelas on delete cascade,
  rodeo_id           uuid references rodeos on delete cascade,
  datos              jsonb not null default '{}'::jsonb,
  anula_evento_id    uuid references eventos (id),
  nota               text,
  creado_por         uuid not null default auth.uid() references auth.users,
  creado_en          timestamptz not null default now(),
  constraint eventos_coherencia check (
    case tipo
      when 'entrada'            then parcela_id is not null and rodeo_id is not null
      when 'salida'             then parcela_id is not null and rodeo_id is not null
      when 'medicion_oferta'    then parcela_id is not null
      when 'medicion_remanente' then parcela_id is not null
      when 'observacion'        then parcela_id is not null
      when 'piso'               then parcela_id is not null
      when 'cambio_cabezas'     then rodeo_id   is not null
      when 'anulacion'          then anula_evento_id is not null
      else true
    end)
);
comment on table eventos is
  'Fuente de verdad del estado (decisión C2). El estado actual de cada parcela se deriva de acá.';
comment on column eventos.datos is
  'Carga útil según el tipo. medicion_oferta: {metodo, kg_ms_ha, altura_cm, lecturas, peso_fresco_g, peso_seco_g, marco_m2}. cambio_cabezas: {cabezas_antes, cabezas_despues, motivo}. piso: {estado}.';

-- Valores del catálogo pisados por el usuario en un establecimiento (decisión B1)
create table if not exists ajustes_parametro (
  id                 bigserial primary key,
  establecimiento_id uuid not null references establecimientos on delete cascade,
  ambito             text not null check (ambito in
                       ('remanente','perdidas','categoria','descanso','ocupacion','tasa','curva')),
  clave              text not null,               -- identifica el registro de catálogo que se pisa
  valor              jsonb not null,
  nota               text,
  actualizado_por    uuid default auth.uid() references auth.users,
  actualizado_en     timestamptz not null default now(),
  unique (establecimiento_id, ambito, clave)
);

-- ------------------------------------------------------------- índices
create index if not exists ix_miembros_usuario    on miembros (usuario_id);
create index if not exists ix_lotes_est          on lotes (establecimiento_id) where not archivado;
create index if not exists ix_parcelas_lote      on parcelas (lote_id);
create index if not exists ix_parcelas_est       on parcelas (establecimiento_id) where activa;
create index if not exists ix_rodeos_est         on rodeos (establecimiento_id) where not archivado;
create index if not exists ix_eventos_est_fecha  on eventos (establecimiento_id, fecha desc);
create index if not exists ix_eventos_parcela    on eventos (parcela_id, fecha desc);
create index if not exists ix_eventos_rodeo      on eventos (rodeo_id, fecha desc);
create index if not exists ix_eventos_anula      on eventos (anula_evento_id) where anula_evento_id is not null;
create index if not exists ix_tasas_zona         on tasas_crecimiento (zona, especie_id, anio);
create index if not exists ix_ajustes_est        on ajustes_parametro (establecimiento_id, ambito);

-- ------------------------------------------------- actualizado_en auto
create or replace function toca_actualizado_en() returns trigger
language plpgsql as $$
begin
  new.actualizado_en := now();
  return new;
end $$;

drop trigger if exists t_establecimientos_upd on establecimientos;
create trigger t_establecimientos_upd before update on establecimientos
  for each row execute function toca_actualizado_en();
drop trigger if exists t_lotes_upd on lotes;
create trigger t_lotes_upd before update on lotes
  for each row execute function toca_actualizado_en();
drop trigger if exists t_parcelas_upd on parcelas;
create trigger t_parcelas_upd before update on parcelas
  for each row execute function toca_actualizado_en();
drop trigger if exists t_rodeos_upd on rodeos;
create trigger t_rodeos_upd before update on rodeos
  for each row execute function toca_actualizado_en();

-- Coherencia: la parcela tiene que pertenecer al establecimiento de su lote
create or replace function parcela_hereda_establecimiento() returns trigger
language plpgsql as $$
begin
  select l.establecimiento_id into new.establecimiento_id from lotes l where l.id = new.lote_id;
  return new;
end $$;

drop trigger if exists t_parcelas_est on parcelas;
create trigger t_parcelas_est before insert or update of lote_id on parcelas
  for each row execute function parcela_hereda_establecimiento();
