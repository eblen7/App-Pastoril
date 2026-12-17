# Arquitectura

App web de planificación y seguimiento del manejo pastoril de ganado bovino.
Frontend estático en GitHub Pages, Supabase como base de datos y sincronización
en tiempo real, varios establecimientos, varios usuarios con roles.

---

## 1. Qué hace y qué no hace

**Motor estático (decisión A1).** El usuario carga la oferta forrajera y la app
calcula. No hay grados-día, no hay ingesta de clima, no hay satélite. La materia
seca disponible de una parcela es un dato medido y cargado, no una estimación que
la app acumula sola.

Lo que la app calcula a partir de eso:

- oferta forrajera total y aprovechable de la parcela, del lote y del establecimiento;
- demanda diaria del rodeo, en kg MS/día y en equivalentes vaca;
- días de pastoreo estimados en la parcela que ocupa, con y sin descuento del crecimiento;
- días de descanso transcurridos desde que salió el rodeo, contra el descanso objetivo de la especie;
- número de parcelas necesario según el descanso de la época, contra las que hay;
- indicadores de carga, densidad, presión y asignación;
- coeficiente de uso real, una vez que se registra la salida.

Las coordenadas de cada lote se guardan igual, para que el día que se quiera pasar
a un motor dinámico no haya que migrar la base.

---

## 2. Estructura de archivos

Sin paso de build (decisión I1): lo que está en la carpeta es lo que corre el
navegador. Se publica subiendo el repositorio a GitHub Pages. Leaflet y
supabase-js se cargan como módulos ES desde un CDN.

```
app-pastoril/
├── index.html                 punto de entrada, una sola página
├── manifest.webmanifest       para instalarla en el celular
├── sw.js                      service worker: cachea el armazón para abrir sin señal
├── css/
│   ├── base.css               reset, tipografía, variables de color
│   ├── tema.css               modo oscuro por defecto y modo claro de alto contraste
│   └── componentes.css        paneles, tarjetas, formularios, tablas
├── js/
│   ├── config.js              URL y clave anónima de Supabase
│   ├── main.js                arranque, sesión, ruteo entre vistas
│   ├── core/
│   │   ├── supabase.js        cliente único
│   │   ├── auth.js            ingreso, sesión, rol del usuario en el establecimiento
│   │   ├── almacen.js         estado en memoria + caché local en IndexedDB
│   │   ├── sync.js            suscripciones en tiempo real y reconciliación al reconectar
│   │   ├── outbox.js          cola de cambios pendientes mientras no hay señal
│   │   ├── eventos.js         alta y anulación de eventos; derivación del estado actual
│   ├── calculo/
│   │   ├── parametros.js      resuelve catálogo → ajuste del establecimiento → override
│   │   ├── oferta.js          kg MS/ha, conversión desde altura, oferta aprovechable
│   │   ├── demanda.js         consumo por categoría, ternero al pie, EV
│   │   ├── estadia.js         días de pastoreo, con y sin crecimiento
│   │   ├── descanso.js        días de descanso y comparación con el objetivo
│   │   ├── carga.js           carga, densidad, presión, asignación, N° de parcelas
│   │   └── division.js        simulador de divisiones del lote
│   ├── geo/
│   │   ├── mapa.js            Leaflet, capas base, estilo de las parcelas
│   │   ├── dibujo.js          crear y editar polígonos sobre el mapa
│   │   ├── importar.js        GeoJSON y KML (Auravant, QGIS)
│   │   ├── partir.js          parte el polígono del lote en N franjas de igual área
│   │   ├── elementos.js       aguadas, callejones y alambrados sobre el mapa
│   │   └── superficie.js      área geodésica, distancias, punto en polígono
│   └── ui/
│       ├── vista-mapa.js      vista principal en escritorio y tablet
│       ├── vista-lista.js     vista principal en celular, ordenada por urgencia
│       ├── panel-parcela.js   datos, oferta, rodeo asignado, días estimados
│       ├── panel-rodeo.js     composición, demanda, EV, historial
│       ├── panel-division.js  comparación de divisiones del lote
│       ├── form-evento.js     entrada, salida, medición, observación
│       ├── formularios.js     altas y ediciones de todas las entidades
│       ├── dom.js             ayudas de DOM y diálogos
│       └── iconos.js          los marcadores en línea, con sus colores
├── supabase/
│   ├── 01-esquema.sql
│   ├── 02-seguridad.sql
│   ├── 03-catalogo.sql
│   └── 04-vistas.sql
├── pruebas/
│   ├── correr.sh              sh pruebas/correr.sh
│   ├── derivar.test.mjs       21 casos sobre la derivación del estado
│   ├── superficie.test.mjs    superficie, distancia y punto en polígono
│   └── importar.test.mjs      lectura de coordenadas KML
└── docs/
    ├── arquitectura.md
    ├── decisiones.md
    └── configurar-supabase.md
```

---

## 3. Modelo de datos

### Jerarquía

**Establecimiento → Lote → Parcela.** La especie forrajera se define en el lote
y todas sus parcelas la comparten (decisión C1). Si un lote tuviera parcelas con
especies distintas, se carga como dos lotes.

**Rodeo.** Pertenece al establecimiento, no al lote. Una sola categoría por rodeo
(decisión C4), con el estado fisiológico como parte de la categoría: una vaca vacía,
una preñada avanzada y una con ternero al pie son tres categorías distintas porque
comen distinto. La cantidad de cabezas se edita cuando haga falta y cada cambio
queda registrado como evento (decisión C5).

**Ocupación.** Un rodeo ocupa una parcela por vez. Una parcela puede recibir más
de un rodeo a la vez y un lote puede tener varios rodeos en parcelas distintas
(decisión C3). Por eso no hay un campo `parcela_actual` en el rodeo: la ocupación
sale del registro de eventos.

### El registro de eventos

Es la fuente de verdad (decisión C2). La tabla `eventos` solo admite inserciones:
las políticas de seguridad no definen UPDATE ni DELETE, así que con RLS activo
quedan prohibidos para todos los usuarios de la app. Un error se corrige insertando
un evento de tipo `anulacion` que apunta al equivocado.

Tipos de evento: `entrada`, `salida`, `medicion_oferta`, `medicion_remanente`,
`observacion`, `cambio_cabezas`, `piso`, `nota`, `anulacion`.

Tres razones para esto:

1. **Historial.** Cuántas veces se pastoreó cada parcela en la temporada, cuánto
   descanso tuvo, con qué oferta se entró cada vez.
2. **Corrección hacia atrás.** Si la salida se carga tres días tarde, se corrige la
   fecha y todo lo que depende de ella se recalcula solo.
3. **Trabajo sin señal.** Dos celulares que agregan filas nunca chocan entre sí.
   No hay conflicto que resolver porque nadie pisa nada.

El identificador del evento lo genera el cliente antes de mandarlo. Si el envío se
reintenta, llega el mismo identificador y la base lo rechaza por clave duplicada:
el reintento es seguro.

### Catálogo bibliográfico

Tablas comunes a todos los establecimientos y de solo lectura para la app:
`fuentes`, `especies`, `remanentes_objetivo`, `descansos_objetivo`,
`ocupacion_maxima`, `perdidas_metodo`, `categorias_animales`, `tasas_crecimiento`
y `curvas_altura_biomasa`.

Cada fila lleva `confianza` (alta, media, baja), `tipo_respaldo` (fuente, derivado,
cálculo propio, supuesto) y `fuente_codigo`, que apunta a la cita con su enlace.
Nada de esto está escrito dentro del código: si un valor cambia, se cambia en la
base y la app lo toma.

### Valores modificados por el usuario

La tabla `ajustes_parametro` guarda lo que el usuario pisa en un establecimiento
(decisión B1). El catálogo queda intacto, así que el botón "volver al valor
bibliográfico" es simplemente borrar el ajuste. Cada ajuste registra quién lo hizo
y cuándo.

### Roles

- **admin**: todo, incluido dar de alta y de baja miembros.
- **tecnico**: todo salvo administrar miembros.
- **operario**: registra eventos a campo y consulta; no toca la configuración
  ni los parámetros.

---

## 4. Flujo de sincronización

### Carga inicial

1. El usuario ingresa; `auth.js` obtiene la sesión y la lista de establecimientos
   donde es miembro.
2. Si hay caché en IndexedDB, la vista se dibuja con eso de inmediato: la app abre
   con datos aunque todavía no haya respondido la red.
3. En paralelo se piden los lotes, parcelas, rodeos y los eventos de los últimos
   doce meses del establecimiento activo, más el catálogo completo (es chico y
   cambia poco: se cachea con una marca de versión).
4. Cuando llega la respuesta, se reemplaza la caché y se vuelve a dibujar.

### En vivo

`sync.js` abre un canal de Supabase Realtime por establecimiento y se suscribe a
INSERT, UPDATE y DELETE sobre `eventos`, `lotes`, `parcelas`, `rodeos` y
`ajustes_parametro`, filtrando por `establecimiento_id`. Cada cambio que llega
actualiza el estado en memoria, se guarda en la caché y redibuja solo lo que
corresponde. Las políticas de seguridad se siguen aplicando a cada mensaje: nadie
recibe cambios de un establecimiento del que no es miembro.

La barra superior muestra tres estados: **en línea**, **sincronizando** y
**sin conexión, N cambios pendientes**.

### Escritura y cola de pendientes

Todo cambio sigue el mismo camino:

1. Se aplica de inmediato en la interfaz, sin esperar al servidor.
2. Se guarda en la cola de `outbox.js`, en IndexedDB, con su identificador propio.
3. Se intenta enviar. Si sale bien, se marca como sincronizado y se saca de la cola.
4. Si falla, queda en la cola y se reintenta con espera creciente, y de nuevo
   cuando el navegador avisa que volvió la conexión.

### Conflictos

- **Eventos**: no hay conflicto posible. Se agregan, nunca se pisan.
- **Geometrías y parámetros**: gana la última escritura. El cliente manda el
  `actualizado_en` que tenía; si el del servidor es más nuevo, la app avisa que
  alguien lo cambió antes y ofrece ver la diferencia antes de insistir.

---

## 5. Motor de cálculo

Todo esto vive en `js/calculo/` y corre en el navegador, no en la base: tiene que
seguir funcionando sin señal. Las vistas SQL hacen lo mismo y sirven para informes
y para la carga inicial.

### 5.0 De dónde sale cada parámetro

`parametros.js` resuelve en este orden y se queda con el primero que encuentra:

1. valor cargado en el propio lote, parcela o rodeo (por ejemplo, el remanente de
   esa parcela en particular);
2. ajuste del establecimiento (`ajustes_parametro`);
3. valor del catálogo bibliográfico.

Cada número que la app muestra puede abrirse y ver de cuál de los tres salió, con
qué fórmula se usó y con qué fuente. Los de confianza baja o marcados como supuesto
se muestran en amarillo.

### 5.1 Superficie

Si la parcela tiene polígono, el área se calcula de forma geodésica sobre el
GeoJSON en EPSG:4326 y se expresa en hectáreas. Si no tiene polígono, o si el
usuario marcó la superficie como manual, se usa el valor cargado a mano
(decisión C7).

### 5.2 Materia seca de entrada

La oferta se carga por cualquiera de tres caminos, todos medidos **desde el ras del
suelo**, que es como miden todos los trabajos del bloque 9:

1. **kg MS/ha directo**, si ya se tiene el dato.
2. **Altura en centímetros**, convertida con la curva de la especie, el instrumento
   y la estación: `kg MS/ha = a × altura_cm + b`. Vienen cargadas las curvas
   publicadas: plato en pasturas base alfalfa y en verdeos de invierno, por estación,
   y regla en festuca. Para las especies sin curva publicada la app avisa que hay que
   calibrar y mientras tanto trabaja en centímetros.
3. **Corte, secado y pesado**: marco en m², peso fresco y peso seco. La app calcula
   `% MS = peso seco ÷ peso fresco × 100` y `kg MS/ha = peso seco (g) ÷ marco (m²) × 10`.

### 5.3 Remanente objetivo

Sale del catálogo por especie y época, con el valor de verano aparte donde la
bibliografía lo distingue. Puede estar en centímetros, en kg MS/ha o, en el caso
del mijo perenne, como porcentaje de la altura de entrada. Si está en centímetros
y hay curva, se convierte; si no hay curva, la app lo marca y pide el valor en kilos.

### 5.4 Pérdidas por pisoteo y rechazo

Por método de pastoreo: 10 % en franja, 15 % en rotativo, 30 % en continuo. El
método se define en el lote y puede pisarse en cada parcela (decisión D4). Si la
parcela está marcada como sin piso, las pérdidas suben 20 puntos. Los tres valores
tienen respaldo bajo y son editables.

### 5.5 Oferta aprovechable

```
oferta_aprovechable_kg = (MS_entrada − remanente_objetivo) × (1 − pérdidas) × superficie_ha
```

Si el remanente objetivo es mayor que la materia seca de entrada, la oferta es cero
y la app avisa que no hay que entrar.

El coeficiente de uso no es un número que se carga: sale de la cuenta, y se muestra
como `oferta_aprovechable ÷ (MS_entrada × ha)` para poder compararlo con lo publicado.

### 5.6 Demanda diaria del rodeo

```
peso_actual   = peso_cargado + ganancia_objetivo × días desde la pesada     (si está activado)
consumo_animal = peso_actual × % PV / 100 × (1,19 si hay ternero al pie)
demanda_diaria = consumo_animal × cabezas
```

El % del peso vivo sale de la categoría. La app muestra al lado el requerimiento
del NRC 2001 para la misma categoría, como contraste: son dos cosas distintas, el
requerimiento es lo que el animal necesita y el % del peso vivo es lo que puede
comer, y lo que vacía la parcela es lo segundo.

La actualización del peso por la ganancia objetivo se puede desactivar por rodeo
(decisión D8). Cualquier pesada real reemplaza el valor estimado.

### 5.7 Días de pastoreo

Dos modos, a elección del usuario (decisión D5).

**Sin descontar el crecimiento:**

```
días = oferta_aprovechable ÷ demanda_diaria
```

**Descontando el crecimiento**, día por día, no con una división:

```
stock = oferta_aprovechable
día = 0
mientras stock > 0:
    stock = stock − demanda_diaria + tasa_mes × superficie_ha × (1 − pérdidas)
    día = día + 1
```

La tasa del mes sale de `tasas_crecimiento` según la zona del establecimiento, la
especie del lote, el nivel de manejo y el escenario de año elegido para la campaña.
Aplicarle a lo que crece durante la ocupación el mismo factor de pérdidas que al
resto es un supuesto propio, y así queda marcado.

### 5.8 Días restantes y avisos

`días_restantes = días_estimados − (hoy − fecha de entrada real)`

Avisos: quedan dos días o menos; se pasó de los días estimados; la ocupación supera
los cuatro días en primavera-verano o los siete en otoño-invierno.

### 5.9 Descanso

`días_descanso = hoy − fecha de la última salida`, contado desde el evento de salida.

Se compara con el descanso objetivo de la especie para el mes en curso. Resultado en
tres estados: **insuficiente**, **en punto** y **pasado**. Donde la bibliografía no
da descanso para esa especie, la app lo dice en vez de inventar un número.

### 5.10 Número de parcelas

```
parcelas_necesarias = descanso_objetivo ÷ días_de_ocupación + 1
```

Se compara con las parcelas que tiene el lote y se avisa si sobran o faltan. Como el
descanso cambia con la época, el número necesario cambia con la época.

### 5.11 Indicadores de carga

- **Carga**: EV ÷ hectáreas totales del lote o del establecimiento.
- **Densidad**: EV ÷ hectáreas de la parcela ocupada.
- **Presión**: kg de peso vivo ÷ kg de materia seca disponible.
- **Asignación**: kg MS ofrecidos por día cada 100 kg de peso vivo. Si queda por
  debajo del 2,5 %, aviso de que el consumo y la ganancia pueden quedar limitados.

### 5.12 Coeficiente real

Cuando se registra la salida:

```
coeficiente_real = (días reales × demanda_diaria) ÷ (MS_entrada × superficie_ha)
```

Y si además se midió el remanente al salir:

```
pérdidas_reales = 1 − (días reales × demanda_diaria) ÷ ((MS_entrada − remanente_medido) × ha)
```

Los dos quedan guardados por parcela y alimentan el historial, que es lo que después
permite ajustar los valores del establecimiento con datos propios.

### Ejemplo completo

Parcela de festuca de 10 ha, entra con 2.200 kg MS/ha, remanente objetivo 690 kg MS/ha,
rotativo (15 % de pérdidas), 100 novillos de 380 kg al 2,7 % del peso vivo.

```
oferta aprovechable = (2.200 − 690) × 0,85 × 10 ha = 12.835 kg MS
demanda diaria      = 380 × 2,7 / 100 × 100 cabezas = 1.026 kg MS/día
coeficiente de uso  = 12.835 ÷ (2.200 × 10) = 0,58
días sin crecimiento = 12.835 ÷ 1.026 = 12,5 días
```

Con el crecimiento descontado, tomando 18,7 kg MS/ha/día de la tabla del INTA para
festuca con manejo tradicional en año normal en diciembre:

```
crecimiento útil = 18,7 × 10 × 0,85 = 159 kg MS/día
días = 12.835 ÷ (1.026 − 159) = 14,8 días
```

En los dos casos la app avisa que doce o quince días de ocupación están muy por
encima de los tres o cuatro recomendados para primavera-verano, y sugiere dividir
la parcela.

### 5.13 Simulador de divisiones del lote

El lote se dibuja o se importa entero; las parcelas son una decisión de manejo
que se toma después y se puede cambiar cuando se quiera. Por eso la app no espera
que la división venga en el archivo: se dibuja sobre el mapa y se edita cuando haga
falta (decisión C8).

Antes de dibujar nada, el simulador contesta la pregunta de cuántas parcelas conviene
hacer. Toma la oferta de la parcela, el rodeo que la va a usar y la superficie del
lote, y arma una tabla con los escenarios:

```
ha por parcela  = superficie_lote ÷ N
días ocupación  = oferta_útil_por_ha × ha_por_parcela ÷ demanda_diaria
ciclo           = días_ocupación × N
descanso        = ciclo − días_ocupación
```

Y contesta también la pregunta al revés, que suele ser la útil:

```
ha necesarias para X días de ocupación = X × demanda_diaria ÷ oferta_útil_por_ha
N de parcelas                          = superficie_lote ÷ esas hectáreas
```

Para cada escenario la app marca si la ocupación supera el máximo de la época
(cuatro días en primavera-verano, siete en otoño-invierno) y si el descanso resultante
cae dentro del objetivo de la especie para ese mes.

**Lo que el simulador deja a la vista.** Dividir más no agrega forraje: el ciclo
completo lo fijan la oferta total y la demanda, y no cambia con el número de parcelas.
Lo que cambia es la relación entre ocupación y descanso. En el ejemplo de un lote de
festuca de 100 ha con 2.200 kg MS/ha de entrada y un rodeo de 400 novillos de 380 kg,
el ciclo da 31,3 días en todos los casos:

| Parcelas | ha c/u | Días de ocupación | Descanso | |
|---|---|---|---|---|
| 3 | 33,3 | 10,4 | 20,8 | ocupación muy por encima del máximo |
| 4 | 25,0 | 7,8 | 23,5 | ocupación por encima del máximo |
| 5 | 20,0 | 6,3 | 25,0 | ocupación por encima del máximo |
| 6 | 16,7 | 5,2 | 26,1 | ocupación por encima del máximo |
| 8 | 12,5 | 3,9 | 27,4 | entra en el máximo |
| 10 | 10,0 | 3,1 | 28,1 | holgado |
| 12 | 8,3 | 2,6 | 28,7 | holgado |

Las tres primeras opciones rotan igual de rápido que las últimas, pero con los
animales demasiados días en la misma parcela: lo pastoreado el primer día rebrota y
se vuelve a comer antes de salir. De ocho parcelas en adelante la ocupación entra en
el máximo y el descanso queda dentro de los 25 a 35 días que pide la festuca en esa
época.

**Aplicar un escenario.** Elegido el número, hay dos caminos:

1. **Partir automáticamente**: la app corta el polígono del lote en N franjas de
   igual superficie a lo largo de su eje más largo, y después se corrigen a mano.
   Es un punto de partida, no un resultado: no sabe del relieve, del alambrado que ya
   existe ni de por dónde se llega a la aguada.
2. **Dibujar a mano** las parcelas una por una sobre el lote.

En los dos casos las parcelas quedan con su polígono y su superficie propia, y los
días de pastoreo se recalculan con la superficie real de cada una, que no tiene por
qué ser igual entre parcelas.

### 5.14 Aguadas, callejones y otros elementos del mapa

La tabla `elementos` guarda todo lo que se dibuja y no es un lote ni una parcela:
aguadas, bebederos, callejones, alambrados fijos y eléctricos, tranqueras, mangas y
montes de sombra. Cada uno con su geometría en GeoJSON (punto, línea o polígono según
el tipo) y un campo libre para los datos propios: la fuente de la aguada, su estado,
el destino del callejón.

- Se dibujan a mano sobre el mapa, igual que las parcelas.
- Una aguada puede pertenecer a un lote o al establecimiento, cuando sirve a varios.
- Cada parcela tiene una aguada de referencia: la app propone la más cercana por
  distancia al centroide y el usuario puede cambiarla. En el panel de la parcela se
  muestra cuál es y a qué distancia está.
- La app no decide nada con esa distancia. Si más adelante se quiere un aviso por
  parcela demasiado lejos del agua, hay que buscar antes el umbral en la bibliografía:
  hoy no hay un valor respaldado cargado.

---

## 6. Simbología del mapa

Decidida y cerrada. Los archivos están en `datos/iconos/`.

### Parcelas

El relleno dice el estado de ocupación, al 55 % de opacidad para que se vea la
imagen satelital abajo, con borde `#0f1714` de 1,4 px.

| Estado | Color |
|---|---|
| En pastoreo | `#2f6b4f` |
| En descanso, todavía insuficiente | `#8a6f2a` |
| Disponible, descanso cumplido | `#4a5560` |

### Marcadores

Los dos llevan el símbolo calado y un contorno negro al 35 % de opacidad que los
despega de cualquier fondo, y los dos se anclan en su punta inferior, que es la que
marca el lugar exacto. Alto de 28 px.

| | Forma | Símbolo | Color | Archivos |
|---|---|---|---|---|
| **Rodeo** | Pin redondo | Cabeza de bovino | Color propio del rodeo (`rodeos.color`), por defecto `#e07b3c` | `pin-rodeo.svg`, `pin-rodeo-lejos.svg` |
| **Aguada** | Etiqueta rectangular | Molino | Fijo `#5fb4e0` | `aguada.svg`, `aguada-lejos.svg` |

La diferencia entre los dos no depende del color: una es redonda y la otra cuadrada,
así que se distinguen incluso en blanco y negro o para alguien que no separe bien el
naranja del celeste. La etiqueta además es la forma que más lugar le da al molino,
que es el símbolo que peor tolera achicarse.

**Cambio por zoom.** Abajo de 20 px el símbolo calado se vuelve ruido. A ese tamaño
la app cambia a las versiones `-lejos`, que son el mismo contorno con un punto en
lugar del símbolo. El cambio no se nota porque la silueta exterior es idéntica: lo
único que pasa es que el dibujo de adentro se simplifica justo antes de volverse
ilegible.

### Callejones

Línea punteada ámbar `#e8c76a` de 3,5 px, `dashArray` de 10 y 7, puntas y uniones
redondeadas. Encima, triángulos de 7,4 px cada unos 90 px de recorrido en pantalla,
orientados hacia el destino.

Las flechas no se dibujan con una librería: `leaflet-polylinedecorator` es UMD y no
encaja con los módulos ES que usa el proyecto. Se calculan las posiciones a lo largo
de la polilínea en coordenadas de pantalla y se colocan marcadores rotados, que es
media docena de líneas en `geo/elementos.js` y evita una dependencia.

---

## 7. Qué se muestra en amarillo

Todo valor con confianza baja o tipo de respaldo "supuesto". Hoy eso incluye las
pérdidas por método, los remanentes de agropiro, falaris, verdeos, digitaria, grama
rhodes y buffel, las tasas bajo riego de Hilario Ascasubi, las megatérmicas del norte
de Córdoba y el EV de la vaca de descarte.

---

## 8. Límites conocidos

- La clave anónima de Supabase es pública en un frontend estático. Lo único que
  separa un establecimiento de otro son las políticas de seguridad, por eso el
  ingreso es obligatorio.
- Sin políticas de UPDATE y DELETE sobre `eventos`, la base no devuelve error:
  devuelve cero filas afectadas. La app tiene que tratar ese caso como un error.
- El plan gratuito de Supabase pausa el proyecto después de una semana sin uso.
- La tabla del INTA 2021 es del centro de Buenos Aires. En un campo del semiárido
  la app la ofrece marcada como fuera de zona.
- La fila "avena de pastoreo diferido, año bueno" de esa tabla tiene valores por
  debajo de la fila "normal", al revés que todos los demás recursos. Está cargada
  tal cual se publicó, con la advertencia.
