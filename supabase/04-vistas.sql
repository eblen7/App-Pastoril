-- =====================================================================
-- App de manejo pastoril — 04 · Vistas derivadas
-- Ejecutar después de 01, 02 y 03.
--
-- El estado de una parcela no se guarda: se deriva del registro de
-- eventos (decisión C2). Estas vistas son para informes, consultas
-- rápidas y la carga inicial. El cálculo que manda en la app es el del
-- módulo js/calculo/, porque tiene que seguir funcionando sin señal.
--
-- security_invoker hace que las vistas respeten el RLS del usuario que
-- consulta. Sin esto, una vista correría con los permisos de su dueño y
-- dejaría ver datos de otros establecimientos.
-- =====================================================================

-- Se borran primero para poder volver a ejecutar el archivo aunque cambien
-- las columnas: "create or replace view" falla si el conjunto de columnas no
-- es el mismo. El orden es el inverso al de creación, por las dependencias.
drop view if exists v_rodeo_demanda   cascade;
drop view if exists v_parcela_estado  cascade;
drop view if exists v_parcela_oferta  cascade;
drop view if exists v_ocupaciones     cascade;
drop view if exists v_eventos_vigentes cascade;

-- Eventos que siguen en pie: excluye los anulados y las anulaciones mismas.
create or replace view v_eventos_vigentes
with (security_invoker = true) as
select e.*
from eventos e
where e.tipo <> 'anulacion'
  and not exists (
    select 1 from eventos a
    where a.tipo = 'anulacion' and a.anula_evento_id = e.id);

-- Cada entrada apareada con su salida. hasta = null quiere decir que el
-- rodeo todavía está en la parcela.
create or replace view v_ocupaciones
with (security_invoker = true) as
with mov as (
  select id, establecimiento_id, parcela_id, rodeo_id, tipo, fecha, creado_en,
         row_number() over (partition by parcela_id, rodeo_id
                            order by fecha, creado_en) as n
  from v_eventos_vigentes
  where tipo in ('entrada','salida')
)
select e.establecimiento_id,
       e.parcela_id,
       e.rodeo_id,
       e.fecha                                  as desde,
       s.fecha                                  as hasta,
       coalesce(s.fecha, current_date) - e.fecha as dias
from mov e
left join lateral (
  select m.fecha
  from mov m
  where m.parcela_id = e.parcela_id
    and m.rodeo_id   = e.rodeo_id
    and m.tipo       = 'salida'
    and m.n          > e.n
  order by m.n
  limit 1) s on true
where e.tipo = 'entrada';

-- Última medición de oferta de cada parcela.
create or replace view v_parcela_oferta
with (security_invoker = true) as
select p.id                            as parcela_id,
       p.establecimiento_id,
       m.fecha                         as fecha_medicion,
       (m.datos->>'kg_ms_ha')::numeric as kg_ms_ha,
       m.datos->>'metodo'              as metodo_medicion,
       current_date - m.fecha          as antiguedad_dias
from parcelas p
left join lateral (
  select e.fecha, e.datos
  from v_eventos_vigentes e
  where e.parcela_id = p.id and e.tipo = 'medicion_oferta'
  order by e.fecha desc, e.creado_en desc
  limit 1) m on true;

-- Estado actual de cada parcela: quién la ocupa, desde cuándo, y si está
-- descansando, hace cuántos días.
create or replace view v_parcela_estado
with (security_invoker = true) as
select p.id                 as parcela_id,
       p.establecimiento_id,
       p.lote_id,
       p.nombre,
       p.superficie_ha,
       act.rodeo_id         as rodeo_actual,
       act.desde            as fecha_ingreso,
       case when act.rodeo_id is not null
            then current_date - act.desde end as dias_ocupacion,
       coalesce(act.rodeos_presentes, 0)      as rodeos_presentes,
       ult.ultima_salida,
       case when act.rodeo_id is null and ult.ultima_salida is not null
            then current_date - ult.ultima_salida end as dias_descanso,
       case when act.rodeo_id is not null      then 'en_pastoreo'
            when ult.ultima_salida is not null then 'en_descanso'
            else 'sin_registro' end           as estado
from parcelas p
left join lateral (
  select o.rodeo_id, o.desde, count(*) over () as rodeos_presentes
  from v_ocupaciones o
  where o.parcela_id = p.id and o.hasta is null
  order by o.desde desc
  limit 1) act on true
left join lateral (
  select max(o.hasta) as ultima_salida
  from v_ocupaciones o
  where o.parcela_id = p.id and o.hasta is not null) ult on true
where p.activa;

-- Demanda diaria de cada rodeo, con el peso actualizado por la ganancia
-- objetivo y el agregado del ternero al pie cuando corresponde.
create or replace view v_rodeo_demanda
with (security_invoker = true) as
select r.id                as rodeo_id,
       r.establecimiento_id,
       r.nombre,
       r.cabezas,
       c.id                as categoria_id,
       c.nombre            as categoria,
       round(pa.peso_actual_kg, 1)                     as peso_actual_kg,
       coalesce(r.consumo_pct_pv_override, c.consumo_pct_pv) as pct_pv,
       round(cons.kg_ms_animal_dia, 2)                 as kg_ms_animal_dia,
       round(cons.kg_ms_animal_dia * r.cabezas, 1)     as kg_ms_dia_rodeo,
       round(c.ev * r.cabezas, 2)                      as ev_rodeo,
       c.kg_ms_dia_nrc                                 as kg_ms_dia_nrc_referencia
from rodeos r
join categorias_animales c on c.id = r.categoria_id
cross join lateral (
  select case when r.aplicar_ganancia
              then r.peso_promedio_kg + r.ganancia_kg_dia * (current_date - r.peso_fecha)
              else r.peso_promedio_kg end as peso_actual_kg) pa
cross join lateral (
  select coalesce(
           r.consumo_kg_ms_dia_override,
           pa.peso_actual_kg
             * coalesce(r.consumo_pct_pv_override, c.consumo_pct_pv) / 100
             * case when r.sumar_ternero then 1.19 else 1 end
         ) as kg_ms_animal_dia) cons
where not r.archivado;
