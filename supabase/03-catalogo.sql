-- =====================================================================
-- App de manejo pastoril — 03 · Catálogo bibliográfico
-- Ejecutar después de 02-seguridad.sql, con la clave de servicio.
--
-- Nada de lo que hay acá se inventa: cada fila lleva su fuente, su nivel
-- de confianza y el tipo de respaldo. Lo marcado como 'supuesto' es lo
-- que la bibliografía no cubre y la app muestra en amarillo.
-- Para volver a cargarlo desde cero, ejecutar primero el bloque de
-- limpieza de abajo.
-- =====================================================================

-- Este archivo se puede volver a ejecutar las veces que haga falta.
-- Las tablas con clave propia (fuentes, especies, categorías, ocupación y
-- pérdidas) ignoran lo que ya está; las que no tienen clave natural se vacían
-- y se vuelven a cargar. Nada de esto toca los ajustes del usuario, que viven
-- en ajustes_parametro.
delete from curvas_altura_biomasa;
delete from tasas_crecimiento;
delete from descansos_objetivo;
delete from remanentes_objetivo;


-- ------------------------------------------------------------ fuentes
insert into fuentes (codigo, bloque, cita, url, acceso, confianza) values
  ('B4-S01', 'Bloque 4', 'Berone, G. D.; Recavarren, P. M. y Marino, M. A. s.f. ¿Cada cuánto damos la vuelta en pastoreos de festuca? Visión Rural XXVIII(137): 24-26. Unidad Integrada Balcarce. (= B2-S15, B6-S30, B9-S13)', 'https://core.ac.uk/download/479927719.pdf', 'libre', 'alta'),
  ('B6-S07', 'Bloque 6', 'Berone, G. D. et al. 2022. Guía para el manejo de pasturas en función del stock de pasto y la tasa de crecimiento. Ediciones INTA, EEA Balcarce. (= B9-S06)', 'https://core.ac.uk/download/525025159.pdf', 'libre', 'alta'),
  ('B6-S02', 'Bloque 6', 'Lombardo Chavasco, S. ¿Cómo utilizar el 90 % del pasto? Revista Plan Agropecuario, pp. 50-52. Uruguay.', 'https://www.planagropecuario.org.uy/uploads/magazines/articles/183_2810.pdf', 'libre', 'alta'),
  ('B6-S05', 'Bloque 6', 'Smart, S. Range 101: efficiencies of rotational grazing. South Dakota Grassland Coalition. (pérdidas por método; junto con B6-S06, Drewnoski y Laborie 2024, Nebraska Extension)', 'https://sdgrass.org/range-101-efficiencies-of-rotational-grazing/', 'libre', 'baja'),
  ('B6-S11', 'Bloque 6', 'Chimento, M.; Pacente, E.; Beribe, M. J. y Scheneiter, J. O. 2024. Estructura y eficiencia de pastoreo de una pastura de alfalfa pastoreada con diferentes intensidades. RTA (INTA), agosto 2024: 17-23. (= B4-S10, B9-S12)', 'https://argentina.gob.ar/sites/default/files/2024/10/20241009-rta03.pdf', 'libre', 'alta'),
  ('B6-S12', 'Bloque 6', 'Pelta, H. R. s.f. Pasto llorón: empezar de nuevo. INTA EEA Bordenave.', 'https://produccion-animal.com.ar/produccion_y_manejo_pasturas/pasturas_cultivadas_megatermicas/123-p_lloron.pdf', 'libre', 'media'),
  ('B6-S13', 'Bloque 6', 'Claves de manejo de cebadilla criolla (ficha técnica). Autor y año a confirmar.', 'https://dxgh891opzso3.cloudfront.net/files/3/2/8/7/Claves%20de%20manejo%20de%20Cebadilla%20Criolla.pdf', 'libre', 'baja'),
  ('B6-S14', 'Bloque 6', 'INIA Uruguay. 2019. Cuatro pasos para asegurar la persistencia productiva de festuca y dactylis. Revista INIA 58.', 'https://www.inia.uy/sites/default/files/publications/2024-10/Revista-INIA-58-Setiembre-2019-p-12.pdf', 'libre', 'media'),
  ('B6-S15', 'Bloque 6', 'Jouve, V. et al. 2024. Manejo de la defoliación en Panicum coloratum. FA-UNLPam. Engormix a53803.', 'https://www.engormix.com/lecheria/manejo-pasturas/manejo-defoliacion-panicum-coloratum_a53803/', 'libre', 'media'),
  ('B6-S16', 'Bloque 6', 'Schnellmann, L. P. et al. 2019. Frecuencia y altura de corte en Panicum maximum cv Gatton Panic. Agronomía Mesoamericana 30(2). Chaco, un año con sequía.', 'https://www.redalyc.org/journal/437/43759027017/43759027017.pdf', 'libre', 'baja'),
  ('B6-S17', 'Bloque 6', 'Sorgo como forraje y silaje (nota técnica). Engormix t30477. Autor a confirmar.', 'https://www.engormix.com/ganaderia-carne/articulos/sorgo-como-forraje-silaje-t30477.htm', 'libre', 'baja'),
  ('B6-S18', 'Bloque 6', 'Odriozola, E. 2002. Raigrás tóxico. EEA INTA Balcarce.', 'https://www.produccion-animal.com.ar/sanidad_intoxicaciones_metabolicos/intoxicaciones/20-raigras_toxico.pdf', 'libre', 'media'),
  ('B6-S27', 'Bloque 6', 'INIA Uruguay. 2024. Jornada de Pasturas 2024. Serie Actividades de Difusión 807. Alfalfa con dactylis: remanente 5 cm, 10 cm en verano.', 'https://ainfo.inia.uy/digital/bitstream/item/17875/1/sad-807-Jornada-de-Pasturas-2024.pdf', 'libre', 'media'),
  ('B4-S71', 'Bloque 4', 'Veneciano, J. H.; Frigerio, K. L. y Frasinelli, C. A. Producción de forraje y contenido proteico de Digitaria eriantha fertilizada con nitrógeno. INTA EEA San Luis.', 'https://produccion-animal.com.ar/produccion_y_manejo_pasturas/pasturas_cultivadas_megatermicas/39-digitaria_con_nitrogeno.pdf', 'libre', 'media'),
  ('B2-S16', 'Bloque 2', 'Nuevas pautas de pastoreo de alfalfa del INTA (General Villegas y Balcarce): entrada 15-20 cm, vuelta cada 15-25 días, ocupación 3-5 días, remanente 5-7 cm.', null, 'libre', 'media'),
  ('B9-S01', 'Bloque 9', 'Ojeda, J. J.; Quinodoz, J. E. y Lezana, L. C. 2021. Estimación de disponibilidad forrajera de pasturas base alfalfa y verdeos invernales en el sudoeste de Entre Ríos. RIA 47(1): 26-45.', 'https://www.redalyc.org/journal/864/86468100002/86468100002.pdf', 'libre', 'alta'),
  ('B3-S01', 'Bloque 3', 'Tasas estacionales de alfalfa en secano, promedio de 5 años, en Mercedes (Bs. As.), Anguil (La Pampa) y Coronel Suárez. Citado como S01 del bloque 3.', null, 'libre', 'alta'),
  ('B3-S02', 'Bloque 3', 'Curvas anuales bajo riego de festuca, raigrás perenne, falaris, cebadilla, avena, centeno, triticale y cebada. INTA Hilario Ascasubi, 1996-1999. Citado como S02 del bloque 3.', null, 'libre', 'baja'),
  ('B3-S12', 'Bloque 3', 'Raigrás anual en Chascomús, secano, 2011-2013, 25-31 variedades. Citado como S12 del bloque 3.', null, 'libre', 'media'),
  ('B3-S16', 'Bloque 3', 'INTA San Luis: pasto llorón y Digitaria eriantha en Villa Mercedes. Citado como S16 del bloque 3. Hacia el oeste, descontar 20 % o más.', null, 'libre', 'media'),
  ('B3-S20', 'Bloque 3', 'Megatérmicas en el norte de Córdoba, zona de 600 mm: producción anual y reparto estacional. Citado como S20 del bloque 3.', null, 'libre', 'baja'),
  ('INTA-2021', 'Externa', 'Recavarren, P. M.; Iturralde Elortegui, M. del R.; Leaden, K. A.; Martinefsky, M. J. y Figliuolo, A. 2021. Tablas prácticas para la presupuestación forrajera en el centro de Buenos Aires. Ediciones INTA, EEA Balcarce. ISBN 978-987-8333-84-7.', 'https://repositorio.inta.gob.ar/xmlui/handle/20.500.12123/13299', 'libre', 'alta'),
  ('B7-S01', 'Bloque 7', 'Bavera, G. A. 2006. Equivalencias ganaderas. FAV-UNRC. Reproduce las tablas de Cocimano, Lange y Menvielle (1975) y los valores simplificados de la Reserva 6, EEA INTA Balcarce.', 'https://produccion-animal.com.ar/produccion_y_manejo_pasturas/pastoreo%20sistemas/70-equivalencias_ganaderas.pdf', 'libre', 'media'),
  ('B7-S05', 'Bloque 7', 'Di Marco, O. N. 2007. ¿Cuánto forraje cuesta producir un ternero? Unidad Integrada Balcarce (INTA-FCA UNMdP).', 'https://www.produccion-animal.com.ar/informacion_tecnica/manejo_del_alimento/109-forraje_producir_ternero.pdf', 'libre', 'alta'),
  ('B7-S09', 'Bloque 7', 'Instituto Plan Agropecuario (Irigoyen, A., resp.). ca. 2011. Presupuestación forrajera (librillo Manejo de pasturas). ISBN 978-9974-563-89-6. Uruguay.', 'https://www.planagropecuario.org.uy/uploads/filemanager/source/2021/Librillos/pdf/Presupuestaci%C3%B3n%20forrajera.pdf', 'libre', 'media'),
  ('FM-NRC2001', 'Externa', 'Fernández Mayer, A. Cuadros de requerimientos energéticos y proteicos para bovinos de carne. INTA EEA Bordenave (CERBAS) y AER Coronel Pringles. Tablas marcadas NRC 2001.', 'https://www.vetcomunicaciones.com.ar/uploadsarchivos/dietas_para_defenderse_de_inundaciones_o_sequ__as.pdf', 'libre', 'media'),
  ('INIA-ST208', 'Externa', 'INIA Uruguay. 2013. Seminario de actualización técnica: Cría Vacuna. Serie Técnica 208, pp. 175-185. Consumo medido en vacas de cría en pastoreo: 96 y 113 g MS/kg PV^0,75/día según la asignación.', 'https://ainfo.inia.uy/digital/bitstream/item/7574/1/st-208-2013.-p.175-185.pdf', 'libre', 'alta'),
  ('PORDOMINGO', 'Externa', 'Pordomingo, A. J. Feedlot: alimentación, diseño y manejo. INTA EEA Anguil. Categorías jóvenes 2,8 a 3,2 % del peso vivo.', 'https://www.produccion-animal.com.ar/informacion_tecnica/invernada_o_engorde_a_corral_o_feedlot/187-inta_feedlot_2013.pdf', 'libre', 'media')
on conflict (codigo) do nothing;

-- ----------------------------------------------------------- especies
insert into especies (id, nombre_comun, nombre_cientifico, tipo, ciclo, duracion, grupo, orden) values
  ('festuca', 'Festuca alta', 'Festuca arundinacea', 'graminea', 'C3', 'perenne', 'templada_perenne', 10),
  ('agropiro', 'Agropiro alargado', 'Thinopyrum ponticum', 'graminea', 'C3', 'perenne', 'templada_perenne', 20),
  ('cebadilla', 'Cebadilla criolla', 'Bromus catharticus', 'graminea', 'C3', 'bienal', 'templada_perenne', 30),
  ('pasto_ovillo', 'Pasto ovillo', 'Dactylis glomerata', 'graminea', 'C3', 'perenne', 'templada_perenne', 40),
  ('raigras_perenne', 'Raigrás perenne', 'Lolium perenne', 'graminea', 'C3', 'perenne', 'templada_perenne', 50),
  ('falaris', 'Falaris', 'Phalaris aquatica', 'graminea', 'C3', 'perenne', 'templada_perenne', 60),
  ('alfalfa', 'Alfalfa', 'Medicago sativa', 'leguminosa', 'C3', 'perenne', 'leguminosa_perenne', 70),
  ('trebol_blanco', 'Trébol blanco', 'Trifolium repens', 'leguminosa', 'C3', 'perenne', 'leguminosa_perenne', 80),
  ('trebol_rojo', 'Trébol rojo', 'Trifolium pratense', 'leguminosa', 'C3', 'perenne', 'leguminosa_perenne', 90),
  ('lotus', 'Lotus', 'Lotus corniculatus / L. tenuis', 'leguminosa', 'C3', 'perenne', 'leguminosa_perenne', 100),
  ('melilotus', 'Melilotus o trébol de olor', 'Melilotus spp.', 'leguminosa', 'C3', 'bienal', 'leguminosa_perenne', 110),
  ('pasto_lloron', 'Pasto llorón', 'Eragrostis curvula', 'graminea', 'C4', 'perenne', 'megatermica', 120),
  ('digitaria', 'Digitaria', 'Digitaria eriantha', 'graminea', 'C4', 'perenne', 'megatermica', 130),
  ('mijo_perenne', 'Mijo perenne o pasto klein', 'Panicum coloratum', 'graminea', 'C4', 'perenne', 'megatermica', 140),
  ('buffel', 'Buffel grass', 'Cenchrus ciliaris', 'graminea', 'C4', 'perenne', 'megatermica', 150),
  ('gatton', 'Gatton panic', 'Panicum maximum', 'graminea', 'C4', 'perenne', 'megatermica', 160),
  ('grama_rhodes', 'Grama rhodes', 'Chloris gayana', 'graminea', 'C4', 'perenne', 'megatermica', 170),
  ('avena', 'Avena', 'Avena sativa', 'graminea', 'C3', 'anual', 'verdeo_invierno', 180),
  ('raigras_anual', 'Raigrás anual', 'Lolium multiflorum', 'graminea', 'C3', 'anual', 'verdeo_invierno', 190),
  ('centeno', 'Centeno', 'Secale cereale', 'graminea', 'C3', 'anual', 'verdeo_invierno', 200),
  ('triticale', 'Triticale', 'x Triticosecale', 'graminea', 'C3', 'anual', 'verdeo_invierno', 210),
  ('cebada_forrajera', 'Cebada forrajera', 'Hordeum vulgare', 'graminea', 'C3', 'anual', 'verdeo_invierno', 220),
  ('vicia', 'Vicia', 'Vicia villosa / V. sativa', 'leguminosa', 'C3', 'anual', 'verdeo_invierno', 230),
  ('sorgo_forrajero', 'Sorgo forrajero', 'Sorghum bicolor', 'graminea', 'C4', 'anual', 'verdeo_verano', 240),
  ('maiz_forrajero', 'Maíz forrajero', 'Zea mays', 'graminea', 'C4', 'anual', 'verdeo_verano', 250),
  ('moha', 'Moha', 'Setaria italica', 'graminea', 'C4', 'anual', 'verdeo_verano', 260),
  ('mijo_anual', 'Mijo anual', 'Panicum miliaceum', 'graminea', 'C4', 'anual', 'verdeo_verano', 270),
  ('sorgo_diferido', 'Sorgo diferido', 'Sorghum bicolor', 'graminea', 'C4', 'anual', 'diferido', 280),
  ('promocion_raigras', 'Promoción de raigrás', 'Lolium multiflorum', 'graminea', 'C3', 'anual', 'verdeo_invierno', 290),
  ('pastizal_natural', 'Pastizal o campo natural', null, 'mezcla', 'mixto', 'perenne', 'pastizal', 300),
  ('rastrojo_maiz', 'Rastrojo de maíz', null, 'otro', 'C4', 'anual', 'rastrojo', 310),
  ('rastrojo_soja', 'Rastrojo de soja', null, 'otro', 'C3', 'anual', 'rastrojo', 320),
  ('rastrojo_trigo', 'Rastrojo de trigo o cebada', null, 'otro', 'C3', 'anual', 'rastrojo', 330),
  ('rastrojo_girasol', 'Rastrojo de girasol', null, 'otro', 'C3', 'anual', 'rastrojo', 340)
on conflict (id) do nothing;

-- -------------------------------------------- remanente objetivo (bloque 6, 5.1)
insert into remanentes_objetivo (especie_id, epoca, cm, kg_ms_ha, pct_altura_entrada, confianza, tipo_respaldo, fuente_codigo, nota) values
  ('festuca', 'general', 6, 690, null, 'alta', 'calculo_propio', 'B6-S07', 'Rango publicado 5-7 cm y 700-1.000 kg MS/ha. Los 690 kg salen de aplicar la curva de regla de festuca a 6 cm (bloque 9).'),
  ('festuca', 'verano', 10, null, null, 'media', 'fuente', 'B6-S14', 'Remanente de verano para proteger la supervivencia de macollos.'),
  ('pasto_ovillo', 'general', 5, null, null, 'media', 'fuente', 'B6-S14', null),
  ('pasto_ovillo', 'verano', 10, null, null, 'media', 'fuente', 'B6-S14', null),
  ('alfalfa', 'general', 5, null, null, 'alta', 'fuente', 'B6-S27', 'Guía de Balcarce 3-5 cm entre manchones; Uruguay 5 cm.'),
  ('alfalfa', 'verano', 10, null, null, 'media', 'fuente', 'B6-S27', null),
  ('cebadilla', 'general', 6, null, null, 'media', 'fuente', 'B6-S13', 'Rango publicado 5-8 cm.'),
  ('raigras_perenne', 'general', 6, null, null, 'media', 'fuente', 'B6-S18', null),
  ('raigras_perenne', 'verano', 10, null, null, 'media', 'fuente', 'B6-S18', 'No bajar de 10 cm de diciembre a mayo por las toxinas de la base.'),
  ('pasto_lloron', 'general', 8, null, null, 'media', 'fuente', 'B6-S12', 'Rango publicado 5-10 cm.'),
  ('mijo_perenne', 'general', null, null, 25, 'media', 'fuente', 'B6-S15', '25 % de la altura de entrada.'),
  ('sorgo_forrajero', 'general', 15, null, null, 'baja', 'fuente', 'B6-S17', null),
  ('gatton', 'general', 20, null, null, 'baja', 'supuesto', 'B6-S16', 'La fuente compara 15 y 30 cm en un solo año con sequía.'),
  ('agropiro', 'general', 7, null, null, 'baja', 'supuesto', null, 'Sin dato propio. Se asimila a la festuca.'),
  ('falaris', 'general', 7, null, null, 'baja', 'supuesto', null, 'Sin dato propio. Se asimila a la festuca.'),
  ('avena', 'general', 6, null, null, 'baja', 'supuesto', 'B6-S07', 'Sin dato en cm. En kg MS/ha la guía da 1.000-1.500.'),
  ('raigras_anual', 'general', 6, null, null, 'baja', 'supuesto', 'B6-S07', null),
  ('centeno', 'general', 6, null, null, 'baja', 'supuesto', null, 'Se asimila a la avena.'),
  ('triticale', 'general', 6, null, null, 'baja', 'supuesto', null, 'Se asimila a la avena.'),
  ('cebada_forrajera', 'general', 6, null, null, 'baja', 'supuesto', null, 'Se asimila a la avena.'),
  ('digitaria', 'general', 10, null, null, 'baja', 'supuesto', null, 'Sin dato propio.'),
  ('grama_rhodes', 'general', 10, null, null, 'baja', 'supuesto', null, 'Sin dato propio.'),
  ('buffel', 'general', 10, null, null, 'baja', 'supuesto', null, 'Sin dato propio. La bibliografía solo dice no pastorear al ras.');

-- ---------------------------------------------------- descanso objetivo
insert into descansos_objetivo (especie_id, mes_desde, mes_hasta, dias_min, dias_max, confianza, tipo_respaldo, fuente_codigo, nota) values
  ('festuca', 3, 4, 35, 50, 'alta', 'fuente', 'B4-S01', null),
  ('festuca', 5, 7, 50, 70, 'alta', 'fuente', 'B4-S01', null),
  ('festuca', 8, 2, 25, 35, 'alta', 'fuente', 'B4-S01', 'De agosto a noviembre se vuelve a entrar con 1,5-1,7 hojas, cada 20-28 días, para controlar la floración.'),
  ('alfalfa', 1, 12, 15, 25, 'media', 'fuente', 'B2-S16', 'Nuevas pautas del INTA, aprobadas como valor por defecto (bloque 2, D2).'),
  ('cebadilla', 1, 12, 21, 42, 'media', 'fuente', 'B6-S13', 'Descansos de 3 a 6 semanas.'),
  ('pasto_lloron', 10, 3, 30, 45, 'media', 'fuente', 'B6-S12', 'Ocupación de no más de 5 días.'),
  ('digitaria', 10, 4, 35, 42, 'media', 'fuente', 'B4-S71', 'Cortes cada 35-42 días maximizaron la hoja; cada 28 días rindió menos.');

-- -------------------------------------------- ocupación máxima (bloque 6, D3)
insert into ocupacion_maxima (epoca, dias_sugeridos, dias_aviso, fuente_codigo) values
  ('primavera_verano', 3, 4, 'B6-S07'),
  ('otono_invierno',   5, 7, 'B6-S07')
on conflict (epoca) do nothing;

-- ------------------------------------- pérdidas por método (bloque 6, D1)
insert into perdidas_metodo (metodo, pct, confianza, tipo_respaldo, fuente_codigo, nota) values
  ('franja',   10, 'baja', 'supuesto', 'B6-S05', 'Respaldo de pastizales y verdeos de EE. UU. Editable.'),
  ('rotativo', 15, 'baja', 'supuesto', 'B6-S05', 'Respaldo de pastizales y verdeos de EE. UU. Editable.'),
  ('continuo', 30, 'baja', 'supuesto', 'B6-S05', 'Respaldo de pastizales y verdeos de EE. UU. Editable.')
on conflict (metodo) do nothing;

-- ------------------------------------------ categorías animales (D6 y bloque 7)
-- consumo_pct_pv = consumo potencial, el que manda el cálculo.
-- kg_ms_dia_nrc  = requerimiento del NRC 2001, solo de contraste.
insert into categorias_animales (id, nombre, estado, peso_defecto_kg, consumo_pct_pv, kg_ms_dia_nrc, peso_ref_nrc_kg, ev, sumar_ternero, confianza, fuente_codigo, nota, orden) values
  ('vaca_cria_vacia', 'Vaca de cría', 'Vacía o gestación temprana', 420, 2.2, 6.9, 400, 0.6, false, 'media', 'B7-S05', 'El 2,2 % surge de Di Marco y queda entre los 2,11 y 2,49 % medidos en vacas de cría en pastoreo (INIA-ST208). El requerimiento del NRC, 1,73 % del peso vivo, queda muy por debajo de lo que una vaca come en el potrero.', 10),
  ('vaca_cria_gestacion', 'Vaca de cría', 'Último tercio de gestación', 420, 2.0, 9.9, 400, 0.6, false, 'media', 'B7-S05', 'Di Marco: 8-9 kg MS/día para una vaca de 420 kg en el último tramo de gestación. EV simplificado de Balcarce para el período destete-parto.', 20),
  ('vaca_cria_lactancia', 'Vaca de cría', 'Con ternero al pie', 420, 2.7, null, null, 1.4, true, 'media', 'B7-S05', 'Di Marco: 11-12 kg MS/día cerca del servicio. El ternero se suma aparte con el 19 % (bloque 7, D4), no está incluido en el 2,7 %.', 30),
  ('vaquillona_reposicion', 'Vaquillona de reposición', null, 250, 2.7, 6.8, 250, 0.7, false, 'media', 'FM-NRC2001', null, 40),
  ('ternero_destete', 'Ternero o ternera', 'De destete a 1 año', 200, 2.9, 5.7, 200, 0.6, false, 'media', 'FM-NRC2001', 'Coherente con el 3,1 % medido en terneros y con el 2,8-3,2 % que da Pordomingo para categorías jóvenes.', 50),
  ('novillito', 'Novillito o vaquillona', 'De 1 a 2 años', 300, 2.9, 8.02, 275, 0.7, false, 'media', 'FM-NRC2001', 'Pordomingo: un novillo de 300 kg come 8-9 kg MS/día.', 60),
  ('novillo', 'Novillo o vaquillona', 'De más de 2 años o más de 300 kg', 380, 2.7, 10.2, 380, 0.8, false, 'media', 'FM-NRC2001', null, 70),
  ('vaca_descarte', 'Vaca de descarte', 'En engorde', 350, 2.6, 9.2, 350, 1.0, false, 'baja', 'FM-NRC2001', 'El EV de 1,0 se toma del novillo de engorde: la bibliografía no da un valor propio para esta categoría.', 80),
  ('toro', 'Toro', null, 700, 2.2, 13.0, 600, 1.3, false, 'media', 'FM-NRC2001', 'El 2,2 % es el implícito del NRC a 600 kg. El bloque 7 proponía 2,3 % extrapolando la tabla por peso. Bavera sugiere contar 2 EV al toro adulto en descanso, contra 1,3 de Balcarce.', 90)
on conflict (id) do nothing;

-- ----------------------------------- curvas altura a biomasa (bloque 9, D1)
-- kg MS/ha = a * altura_cm + b
insert into curvas_altura_biomasa (recurso, especie_id, instrumento, plato_kg_m2, estacion, a, b, rango_min_cm, rango_max_cm, r2, confianza, fuente_codigo, nota) values
  ('Pasturas base alfalfa (sudoeste de Entre Ríos)', 'alfalfa', 'plato', 3.23, 'anual', 209.5, -302.1, 5, 30, 0.74, 'alta', 'B9-S01', '17 sitios, 6 años, 302 pares. Válida para platos de relación peso/área similar.'),
  ('Pasturas base alfalfa, recta por el origen', 'alfalfa', 'plato', 3.23, 'anual', 179.7, 0, 5, 30, 0.7, 'alta', 'B9-S01', 'Los autores proponen forzar el origen: el intercepto no fue significativo.'),
  ('Pasturas base alfalfa, otoño', 'alfalfa', 'plato', 3.23, 'otono', 153.0, 0, 5, 30, null, 'alta', 'B9-S01', null),
  ('Pasturas base alfalfa, invierno', 'alfalfa', 'plato', 3.23, 'invierno', 179.6, 0, 5, 30, null, 'alta', 'B9-S01', null),
  ('Pasturas base alfalfa, primavera', 'alfalfa', 'plato', 3.23, 'primavera', 195.6, 0, 5, 30, null, 'alta', 'B9-S01', 'En la validación independiente sobreestimó 41 % en primavera.'),
  ('Pasturas base alfalfa, verano', 'alfalfa', 'plato', 3.23, 'verano', 194.2, 0, 5, 30, null, 'alta', 'B9-S01', null),
  ('Verdeos de invierno (raigrás anual y avena)', 'raigras_anual', 'plato', 3.23, 'anual', 164.8, -150.6, 5, 30, 0.83, 'alta', 'B9-S01', 'Mismo estudio. En verdeos con muy poca disponibilidad tiende a sobreestimar.'),
  ('Verdeos de invierno, recta por el origen', 'raigras_anual', 'plato', 3.23, 'anual', 151.9, 0, 5, 30, 0.71, 'alta', 'B9-S01', null),
  ('Verdeos de invierno, otoño', 'raigras_anual', 'plato', 3.23, 'otono', 149.5, 0, 5, 30, null, 'alta', 'B9-S01', null),
  ('Verdeos de invierno, invierno', 'raigras_anual', 'plato', 3.23, 'invierno', 154.2, 0, 5, 30, null, 'alta', 'B9-S01', null),
  ('Festuca, sudeste bonaerense', 'festuca', 'regla', null, 'anual', 144.0, -177.0, null, null, null, 'media', 'B6-S07', 'R2 no informado. Medición al ras del suelo.');

-- ------------------------------------------- tasas de crecimiento por mes
-- meses: ene a dic. null = la fuente no da dato para ese mes.
insert into tasas_crecimiento (zona, recurso, especie_id, nivel, anio, meses, prom_kg_ms_ha_dia, total_kg_ms_ha_anio, observacion, confianza, tipo_respaldo, fuente_codigo) values
  ('centro_bsas', 'Campo natural malo a regular', 'pastizal_natural', null, 'malo', array[3.5,5.4,6.9,5.9,3.6,3.0,3.0,3.7,4.3,8.0,7.1,5.3]::numeric[], 5.0, 1811, 'Suelo alcalino barro blanco, pastizales degradados', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Campo natural malo a regular', 'pastizal_natural', null, 'normal', array[8.7,9.2,10.3,8.3,5.0,4.4,4.5,5.7,7.5,12.8,15.1,11.0]::numeric[], 8.6, 3119, 'Suelo alcalino barro blanco, pastizales degradados', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Campo natural malo a regular', 'pastizal_natural', null, 'bueno', array[13.9,13.1,13.7,10.8,6.4,5.8,6.0,7.7,10.8,17.7,23.1,16.8]::numeric[], 12.1, 4427, 'Suelo alcalino barro blanco, pastizales degradados', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Campo natural regular a bueno', 'pastizal_natural', null, 'malo', array[7.8,8.5,10.4,8.6,6.1,5.2,5.2,5.6,6.8,10.6,10.2,8.0]::numeric[], 7.7, 2819, 'Suelos bajos overos buenos, dulces y media loma', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Campo natural regular a bueno', 'pastizal_natural', null, 'normal', array[13.0,12.3,13.8,11.1,7.4,6.6,6.7,7.6,10.0,15.4,18.1,13.8]::numeric[], 11.3, 4127, 'Suelos bajos overos buenos, dulces y media loma', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Campo natural regular a bueno', 'pastizal_natural', null, 'bueno', array[18.2,16.2,17.2,13.5,8.8,8.0,8.2,9.6,13.3,20.2,26.1,19.6]::numeric[], 14.9, 5435, 'Suelos bajos overos buenos, dulces y media loma', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Promoción de raigrás', 'promocion_raigras', null, 'normal', array[10.0,9.0,12.0,11.0,9.5,9.0,8.0,9.2,13.0,15.0,18.0,13.0]::numeric[], 11.4, 4160, 'A diente, sin glifosato', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Promoción de raigrás', 'promocion_raigras', null, 'bueno', array[14.0,11.8,15.0,13.4,11.2,11.0,9.8,11.6,17.2,19.7,25.9,18.4]::numeric[], 14.9, 5450, 'A diente, sin glifosato', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Promoción de raigrás con glifosato', 'promocion_raigras', null, 'normal', array[null,null,15.0,23.0,20.0,17.0,14.0,10.0,15.0,10.0,null,null]::numeric[], 10.3, 3789, 'Con glifosato en verano', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Promoción de raigrás con glifosato', 'promocion_raigras', null, 'bueno', array[null,null,18.7,28.1,23.7,20.7,17.1,12.6,19.9,13.1,null,null]::numeric[], 12.8, 4702, 'Con glifosato en verano', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro', 'agropiro', 'implantacion', 'normal', array[null,null,null,null,null,null,null,7.0,9.1,13.7,15.6,12.2]::numeric[], 4.8, 1764, 'Año de implantación', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro', 'agropiro', 'tradicional', 'malo', array[7.9,8.3,10.1,8.7,6.2,5.2,5.0,5.5,6.5,9.4,8.9,7.5]::numeric[], 7.4, 2711, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro', 'agropiro', 'tradicional', 'normal', array[12.0,12.2,13.2,10.9,7.4,6.3,6.4,7.0,9.1,13.7,15.6,12.2]::numeric[], 10.5, 3828, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro', 'agropiro', 'tradicional', 'bueno', array[16.0,16.1,16.2,13.2,8.6,7.4,7.7,8.5,11.7,18.1,22.4,17.0]::numeric[], 13.6, 4944, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro con BPM', 'agropiro', 'mejorado', 'malo', array[11.9,12.3,20.0,16.8,8.7,7.4,7.1,9.7,13.3,23.1,24.5,13.6]::numeric[], 14.0, 5124, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro con BPM', 'agropiro', 'mejorado', 'normal', array[15.9,16.2,23.0,19.1,9.8,8.5,8.5,11.2,15.9,27.5,31.3,18.3]::numeric[], 17.1, 6240, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base agropiro con BPM', 'agropiro', 'mejorado', 'bueno', array[19.9,20.2,26.1,21.3,11.0,9.5,9.9,12.7,18.5,31.8,38.0,23.1]::numeric[], 20.2, 7357, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca', 'festuca', 'implantacion', 'normal', array[null,null,null,null,null,null,null,10.3,14.2,21.2,24.0,18.7]::numeric[], 7.4, 2700, 'Año de implantación', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca', 'festuca', 'tradicional', 'malo', array[10.8,11.0,13.5,11.6,8.9,7.6,7.5,9.2,11.5,12.8,15.4,10.1]::numeric[], 10.8, 3948, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca', 'festuca', 'tradicional', 'normal', array[16.3,15.3,17.1,14.7,10.4,9.1,9.2,10.3,14.2,21.2,24.0,18.7]::numeric[], 15.0, 5488, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca', 'festuca', 'tradicional', 'bueno', array[21.7,19.5,20.7,17.9,12.0,10.6,10.9,11.5,16.8,29.5,32.6,27.3]::numeric[], 19.3, 7027, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca con BPM', 'festuca', 'mejorado', 'malo', array[13.3,14.1,34.9,15.3,12.4,10.7,10.6,14.3,20.0,25.5,27.4,12.9]::numeric[], 17.6, 6433, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca con BPM', 'festuca', 'mejorado', 'normal', array[18.7,18.3,38.5,18.4,13.9,12.2,12.3,15.5,22.6,33.9,36.0,21.5]::numeric[], 21.8, 7972, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca con BPM', 'festuca', 'mejorado', 'bueno', array[24.2,22.6,42.1,21.6,15.4,13.7,14.0,16.7,25.3,42.2,44.6,30.1]::numeric[], 26.0, 9511, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura base festuca con festucosis', 'festuca', null, 'normal', array[null,null,null,17.9,12.0,10.6,10.9,11.5,16.8,null,null,null]::numeric[], 6.6, 2426, 'Con festucosis', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'implantacion', 'normal', array[null,null,null,null,null,null,null,10.3,17.8,33.2,37.7,25.3]::numeric[], 10.4, 3796, 'Año de implantación', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'tradicional', 'malo', array[10.4,12.1,18.6,17.0,6.6,4.1,3.9,4.9,8.7,19.3,19.0,11.3]::numeric[], 11.3, 4131, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'tradicional', 'normal', array[23.2,21.6,24.4,21.5,10.5,7.6,7.8,10.3,17.8,33.2,37.7,25.3]::numeric[], 20.1, 7318, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'tradicional', 'bueno', array[36.1,31.1,30.2,25.9,14.3,11.2,11.7,15.6,26.9,47.1,56.3,39.4]::numeric[], 28.8, 10505, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'mejorado', 'malo', array[16.2,17.5,30.9,27.7,10.1,6.6,6.5,10.1,22.0,44.2,47.3,17.6]::numeric[], 21.4, 7803, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'mejorado', 'normal', array[29.1,27.0,36.6,32.2,13.9,10.2,10.4,15.4,31.1,58.1,65.9,31.7]::numeric[], 30.1, 10990, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Pastura de loma base alfalfa', 'alfalfa', 'mejorado', 'bueno', array[41.9,36.5,42.4,36.7,17.8,13.8,14.3,20.7,40.2,71.9,84.6,45.7]::numeric[], 38.9, 14177, 'Manejo mejorado', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Sorgo diferido', 'sorgo_diferido', null, 'normal', array[null,null,null,null,80.0,70.0,60.0,null,null,null,null,null]::numeric[], 17.5, 6440, 'Para vacas de cría después del destete', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Sorgo diferido', 'sorgo_diferido', null, 'bueno', array[null,null,null,null,108.0,91.0,75.0,null,null,null,null,null]::numeric[], 22.8, 8403, 'Para vacas de cría después del destete', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Sorgo de pastoreo', 'sorgo_forrajero', null, 'normal', array[82.0,70.0,47.0,25.0,null,null,null,null,null,null,null,null]::numeric[], 18.7, 6709, 'Pastoreo en verano con recrías o vacas con ternero', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Sorgo de pastoreo', 'sorgo_forrajero', null, 'bueno', array[106.6,91.0,58.8,30.0,null,null,null,null,null,null,null,null]::numeric[], 23.9, 8574, 'Pastoreo en verano con recrías o vacas con ternero', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Avena de pastoreo', 'avena', 'tradicional', 'normal', array[null,null,null,20.0,16.0,12.0,10.0,12.0,17.0,15.0,11.0,8.0]::numeric[], 10.1, 3691, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Avena de pastoreo', 'avena', 'tradicional', 'bueno', array[null,null,null,29.0,23.8,16.5,12.5,15.3,22.1,20.3,13.8,8.8]::numeric[], 13.5, 4941, 'Manejo tradicional', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Avena de pastoreo diferido', 'avena', null, 'bueno', array[null,null,null,null,40.0,33.0,23.0,18.0,null,null,null,null]::numeric[], 9.5, 3501, 'Pastoreo diferido. OJO: en la publicación la fila bueno queda por debajo de la fila normal, al revés que en todos los demás recursos. Transcripto tal cual, a verificar con los autores.', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Avena de pastoreo diferido', 'avena', null, 'normal', array[null,null,null,null,52.0,42.9,29.9,23.4,null,null,null,null]::numeric[], 12.4, 4551, 'Pastoreo diferido. Ver la nota de la fila bueno.', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Avena de siembra tardía', 'avena', null, 'normal', array[null,null,null,null,null,12.0,10.0,12.0,17.0,15.0,11.0,8.0]::numeric[], 7.1, 2595, 'Siembra tardía', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Raigrás anual tetraploide', 'raigras_anual', null, 'normal', array[null,null,null,12.0,15.0,14.0,13.0,15.0,20.0,22.0,16.0,null]::numeric[], 10.6, 3875, 'Tipo tetraploide', 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Rastrojo de trigo o cebada', 'rastrojo_trigo', null, 'normal', array[35.0,20.0,8.0,null,null,null,null,null,null,null,null,null]::numeric[], 5.3, 1893, null, 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Rastrojo de maíz', 'rastrojo_maiz', null, 'normal', array[null,null,null,null,65.0,35.0,15.0,null,null,null,null,null]::numeric[], 9.6, 3530, null, 'alta', 'fuente', 'INTA-2021'),
  ('centro_bsas', 'Rastrojo de girasol', 'rastrojo_girasol', null, 'normal', array[null,null,null,35.0,12.0,null,null,null,null,null,null,null]::numeric[], 3.9, 1422, null, 'alta', 'fuente', 'INTA-2021'),
  ('pampa_humeda', 'Alfalfa, Mercedes (Bs. As.), secano', 'alfalfa', null, 'normal', array[68.7,68.7,20.2,20.2,20.2,15.0,15.0,15.0,81.4,81.4,81.4,68.7]::numeric[], null, null, 'Promedio de 5 años, cortes, secano', 'alta', 'fuente', 'B3-S01'),
  ('pampa_humeda', 'Festuca alta, curva de referencia', 'festuca', null, 'normal', array[36,36,24,24,24,14,14,14,47,47,47,36]::numeric[], null, null, 'Bajo riego en Hilario Ascasubi, cv. Palenque. Derivado del promedio de las estaciones medidas', 'baja', 'derivado', 'B3-S02'),
  ('pampa_humeda', 'Raigrás perenne, curva de referencia', 'raigras_perenne', null, 'normal', array[19,19,18,18,18,7,7,7,44,44,44,19]::numeric[], null, null, 'Bajo riego, cv. Nui', 'baja', 'derivado', 'B3-S02'),
  ('pampa_humeda', 'Falaris, curva de referencia', 'falaris', null, 'normal', array[24,24,15,15,15,12,12,12,46,46,46,24]::numeric[], null, null, 'Bajo riego, cv. Gaucho', 'baja', 'derivado', 'B3-S02'),
  ('pampa_humeda', 'Cebadilla criolla, curva de referencia', 'cebadilla', null, 'normal', array[33,33,4,4,4,9,9,9,65,65,65,33]::numeric[], null, null, 'Bajo riego, cv. Martín Fierro', 'baja', 'derivado', 'B3-S02'),
  ('pampa_humeda', 'Raigrás anual, Chascomús, secano', 'raigras_anual', null, 'normal', array[0,0,19,19,19,37,37,37,42,42,42,0]::numeric[], null, null, '2011-2013, 25 a 31 variedades. El otoño incluye la implantación', 'media', 'derivado', 'B3-S12'),
  ('pampa_humeda', 'Agropiro alargado', 'agropiro', null, 'normal', array[17.0,17.0,null,null,null,9.0,9.0,9.0,12.0,12.0,12.0,17.0]::numeric[], null, null, 'Sin dato de otoño. Invierno de satélite en Olavarría y primavera-verano de cortes en Pergamino', 'baja', 'derivado', 'B3-S12'),
  ('semiarido', 'Alfalfa, Anguil (La Pampa), secano', 'alfalfa', null, 'normal', array[38.7,38.7,16.4,16.4,16.4,10.4,10.4,10.4,43.8,43.8,43.8,38.7]::numeric[], null, null, 'Promedio de 5 años. El sitio con mayor estacionalidad: 70 % del crecimiento en primavera-verano', 'alta', 'fuente', 'B3-S01'),
  ('semiarido', 'Alfalfa, Coronel Suárez, secano', 'alfalfa', null, 'normal', array[33.2,33.2,26.9,26.9,26.9,17.4,17.4,17.4,46.0,46.0,46.0,33.2]::numeric[], null, null, 'Subhúmedo seco, 5 años', 'alta', 'fuente', 'B3-S01'),
  ('semiarido', 'Mijo perenne, norte de Córdoba', 'mijo_perenne', null, 'normal', array[37,37,10,10,10,0,0,0,16.5,16.5,16.5,37]::numeric[], null, null, 'Zona de 600 mm: 5.766 kg MS/ha por el reparto estacional, dividido por los días', 'baja', 'derivado', 'B3-S20'),
  ('semiarido', 'Gatton panic, norte de Córdoba', 'gatton', null, 'normal', array[26,26,10,10,10,0,0,0,8,8,8,26]::numeric[], null, null, 'Fuera de la zona. 4.035 kg MS/ha por el reparto estacional', 'baja', 'derivado', 'B3-S20'),
  ('semiarido', 'Grama rhodes, norte de Córdoba', 'grama_rhodes', null, 'normal', array[15,15,11,11,11,0,0,0,6.5,6.5,6.5,15]::numeric[], null, null, 'Fuera de la zona. 2.935 kg MS/ha por el reparto estacional', 'baja', 'derivado', 'B3-S20'),
  ('semiarido', 'Buffel grass, norte de Córdoba', 'buffel', null, 'normal', array[25,25,19,19,19,0,0,0,19,19,19,25]::numeric[], null, null, 'Fuera de la zona. 5.700 kg MS/ha por el reparto estacional', 'baja', 'derivado', 'B3-S20'),
  ('semiarido', 'Pasto llorón, Villa Mercedes', 'pasto_lloron', null, 'normal', array[19.4,19.4,19.4,0,0,0,0,0,0,19.4,19.4,19.4]::numeric[], 9.6, 3500, 'INTA San Luis. Crece con temperatura media mayor a 15 grados, de octubre a marzo. Hacia el oeste descontar 20 % o más', 'media', 'fuente', 'B3-S16'),
  ('semiarido', 'Digitaria, Villa Mercedes', 'digitaria', null, 'normal', array[17.7,17.7,17.7,0,0,0,0,0,0,10.0,10.0,10.0]::numeric[], 6.8, 2500, 'INTA San Luis. Hacia el oeste descontar 20 % o más', 'media', 'fuente', 'B3-S16'),
  ('semiarido', 'Cebadilla criolla, Anguil', 'cebadilla', null, 'normal', array[17.5,null,6.5,8.0,8.0,null,13.5,null,null,23.5,16.5,null]::numeric[], null, 5492, 'Un solo ciclo, 1991-92, primavera muy lluviosa, 5 cultivares. Solo los meses que informa la fuente', 'media', 'derivado', 'B3-S01'),
  ('semiarido', 'Avena, Hilario Ascasubi', 'avena', null, 'normal', array[null,null,11.0,11.0,11.0,11.0,10.4,10.4,30.8,30.8,30.8,30.8]::numeric[], null, null, 'Bajo riego, 1999. En secano en Anguil la tasa máxima fue de 28,5 a comienzos de junio', 'baja', 'derivado', 'B3-S02'),
  ('semiarido', 'Centeno, Hilario Ascasubi', 'centeno', null, 'normal', array[null,null,12.6,12.6,12.6,12.6,14.6,14.6,26.9,26.9,26.9,26.9]::numeric[], null, null, 'Bajo riego. En Anguil los centenos produjeron más que las avenas', 'baja', 'derivado', 'B3-S02'),
  ('semiarido', 'Triticale, Hilario Ascasubi', 'triticale', null, 'normal', array[null,null,8.2,8.2,8.2,8.2,11.1,11.1,34.9,34.9,34.9,34.9]::numeric[], null, null, 'Bajo riego', 'baja', 'derivado', 'B3-S02'),
  ('semiarido', 'Cebada forrajera, Hilario Ascasubi', 'cebada_forrajera', null, 'normal', array[null,null,13.2,13.2,13.2,13.2,7.6,7.6,31.5,31.5,31.5,31.5]::numeric[], null, null, 'Bajo riego', 'baja', 'derivado', 'B3-S02');
