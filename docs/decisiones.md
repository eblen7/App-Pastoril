# Decisiones

Dos orígenes: las decisiones de los bloques de búsqueda bibliográfica (D1, D2… de
cada bloque) y las que se tomaron al definir la aplicación (A1, B1, C1…). Acá queda
anotado dónde se implementa cada una.

## Decisiones de la aplicación

| Código | Decisión | Dónde |
|---|---|---|
| A1 | Motor estático: la oferta se carga, no se estima | todo el motor de cálculo |
| A2 | Multiestablecimiento | `establecimientos`, `miembros` |
| A3 | Roles por usuario: admin, técnico, operario | `02-seguridad.sql` |
| B1 | Valores bibliográficos por defecto, editables por establecimiento | `ajustes_parametro`, `calculo/parametros.js` |
| B2 | Donde dos fuentes discrepan, se carga la decidida y la otra queda elegible | `03-catalogo.sql`, campo `nota` |
| B3 | Sin datos de calidad: no hay digestibilidad ni requerimiento ajustado | se omitió la tabla de calidad |
| C1 | La especie se define en el lote; las parcelas la comparten | `lotes.especie_id` |
| C2 | Registro de eventos inmutable como fuente de verdad | `eventos`, `04-vistas.sql` |
| C3 | Un rodeo en una parcela por vez; varios rodeos por parcela permitido | `v_ocupaciones` |
| C4 | Un rodeo, una categoría; el estado fisiológico es parte de la categoría | `categorias_animales` |
| C5 | Cabezas editables, cada cambio registrado | evento `cambio_cabezas` |
| C6 | Seguimiento del estado actual; el presupuesto de campaña queda afuera | — |
| C7 | Superficie calculada del polígono o cargada a mano | `superficie_manual` |
| C8 | Las parcelas se dibujan y se editan sobre el mapa, no vienen en el archivo | `geo/dibujo.js` |
| C9 | Simulador de divisiones antes de dibujar | `calculo/division.js`, `ui/panel-division.js` |
| C10 | Partido automático del lote en N franjas de igual área, corregible | `geo/partir.js` |
| E5 | Aguadas, callejones y alambrados como elementos dibujables | `05-elementos.sql`, `geo/elementos.js` |
| E6 | Aguada de referencia por parcela, con la distancia a la vista | `parcelas.elemento_aguada_id` |
| E7 | Símbolo calado en los dos marcadores: pin redondo para el rodeo, etiqueta para la aguada | `datos/iconos/` |
| E8 | Callejón punteado ámbar con flechas de sentido | `geo/elementos.js` |
| E9 | Cambio a pin sin símbolo abajo de 20 px | `geo/mapa.js` |
| D1 | Oferta por kg MS/ha, por altura con curva, o por corte y secado | `calculo/oferta.js`, `curvas_altura_biomasa` |
| D2 | Todo medido desde el ras del suelo | convención del motor |
| D3 | Oferta aprovechable = (entrada − remanente) × (1 − pérdidas) | `calculo/oferta.js` |
| D4 | Método de pastoreo en el lote, pisable por parcela | `lotes.metodo`, `parcelas.metodo` |
| D5 | Dos modos: con y sin descuento del crecimiento durante la ocupación | `calculo/estadia.js` |
| D6 | Consumo por % del peso vivo por categoría y estado; NRC como contraste | `categorias_animales` |
| D7 | Ternero al pie: 19 % adicional, activable | `rodeos.sumar_ternero` |
| D8 | Peso actualizado por la ganancia objetivo, desactivable | `rodeos.aplicar_ganancia` |
| E1 | Relleno por estado, pin de rodeo sobre la parcela ocupada | `geo/mapa.js`, `ui/iconos.js` |
| E2 | Leaflet | `geo/mapa.js` |
| E3 | Importación de GeoJSON y KML (Auravant, QGIS) | `geo/importar.js` |
| E4 | Ubicación del celular y detección de la parcela | `geo/superficie.js` |
| F1 | Ingreso obligatorio con RLS por establecimiento | `02-seguridad.sql` |
| F2 | Trabajo sin señal con caché y cola de pendientes | `core/outbox.js` |
| F3 | Sin clima en la versión 1; se guardan las coordenadas | `establecimientos.lat/lon` |
| F4 | Geometrías como GeoJSON en jsonb, sin PostGIS | `lotes.geometria`, `parcelas.geometria` |
| F5 | Exportación y copia de seguridad | pendiente de implementar |
| G1 | Sin fuente de clima en la versión 1 | — |
| H1 | Lista por urgencia en celular, mapa en escritorio | `ui/vista-lista.js`, `ui/vista-mapa.js` |
| H2 | Sin identidad visual de empresa | `css/tema.css` |
| H3 | Mover el rodeo de parcela en dos toques | `ui/form-evento.js` |
| I1 | Sin paso de build | estructura de archivos |

## Decisiones de los bloques que entran en el catálogo

| Bloque | Decisión | Dónde |
|---|---|---|
| 2, D2 | Alfalfa: nuevas pautas del INTA por defecto | `descansos_objetivo` |
| 6, D1 | Coeficiente de uso derivado del remanente y las pérdidas | `calculo/oferta.js` |
| 6, D2 | Remanentes por defecto con valor de verano | `remanentes_objetivo` |
| 6, D3 | Ocupación 3 y 5 días, avisos en 4 y 7; N° de parcelas | `ocupacion_maxima` |
| 6, D4 | Aviso de piso como referencia, no condicional | evento `piso` |
| 7, D1 | EV de Cocimano, valores simplificados de Balcarce | `categorias_animales.ev` |
| 7, D2 | Consumo por defecto en % del peso vivo | `categorias_animales` |
| 7, D4 | Ternero al pie: 19 % | `rodeos.sumar_ternero` |
| 9, D1 | Curvas precargadas solo donde hay coeficientes publicados | `curvas_altura_biomasa` |

| — | Las cinco migraciones son idempotentes: se pueden volver a ejecutar sin duplicar ni romper nada | `supabase/*.sql` |

## Lo que quedó afuera de la versión 1

Grados-día y semáforo fenológico, calibración automática de curvas, satélite,
primera helada por lote, alertas sanitarias (empaste, hipomagnesemia, cianhídrico),
balance de agua y aviso de piso automático, presupuesto forrajero de campaña,
pastizal natural con mata e intermata, el requerimiento ajustado por digestibilidad, y
cualquier aviso automático por distancia a la aguada (falta el umbral respaldado).
