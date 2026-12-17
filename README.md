# App de manejo pastoril

Planificación y seguimiento del manejo pastoril de ganado bovino. Frontend
estático sin paso de build, con Supabase para persistencia y sincronización en
tiempo real entre dispositivos.

## Puesta en marcha

1. Crear el proyecto de Supabase y correr las cinco migraciones de `supabase/`
   en orden. El paso a paso está en `docs/configurar-supabase.md`.
2. Completar `js/config.js` con la URL y la clave anónima del proyecto.
3. Abrir `index.html`. No hay que compilar ni instalar nada: se publica subiendo
   la carpeta a GitHub Pages.

## Pruebas

```sh
sh pruebas/correr.sh
```

Cubren la lógica pura: derivación del estado a partir de los eventos, superficie
geodésica y lectura de coordenadas. No necesitan navegador ni base de datos.

## Documentación

- `docs/arquitectura.md` — estructura, modelo de datos, sincronización, motor de
  cálculo y simbología del mapa
- `docs/decisiones.md` — qué se decidió y dónde está implementado
- `docs/configurar-supabase.md` — puesta en marcha desde cero

## Estado

- Etapa 1 **lista**: ingreso, establecimientos, lotes, parcelas, aguadas y
  callejones sobre el mapa, dibujo propio, importación de GeoJSON y KML,
  sincronización en vivo, cola de cambios sin señal, alta de rodeos y movimiento
  de rodeo entre parcelas.
- Etapa 2: motor forrajero (oferta, demanda, días de pastoreo y de descanso) y
  simulador de divisiones.
- Etapa 3: calibración, exportación y copia de seguridad.
