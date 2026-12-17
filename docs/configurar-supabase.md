# Configurar Supabase desde cero

Tiempo estimado: 20 minutos. No hace falta instalar nada en la computadora.

---

## 1. Crear la cuenta y el proyecto

1. Entrar a `supabase.com` y crear una cuenta (sirve iniciar con GitHub o con correo).
2. **New project**. Pide tres cosas:
   - **Name**: por ejemplo `manejo-pastoril`.
   - **Database password**: la genera sola. **Copiala y guardala en un lugar
     seguro**, porque no se vuelve a mostrar. No la vas a necesitar para la app,
     pero sí si alguna vez te conectás a la base por fuera.
   - **Region**: `South America (São Paulo)`, que es la más cercana.
3. **Create new project** y esperar dos o tres minutos a que termine de levantarse.

---

## 2. Correr las cinco migraciones

En el menú de la izquierda, **SQL Editor**, y ahí el botón de consulta nueva.
Son cinco archivos y hay que ejecutarlos **en este orden, uno por vez**: abrir
el archivo, copiar todo el contenido, pegarlo en el editor y apretar **Run**
(o Ctrl+Enter).

| Orden | Archivo | Qué crea | Debería decir |
|---|---|---|---|
| 1 | `supabase/01-esquema.sql` | tipos, 17 tablas, índices y disparadores | Success. No rows returned |
| 2 | `supabase/02-seguridad.sql` | políticas de acceso, roles y tiempo real | Success. No rows returned |
| 3 | `supabase/03-catalogo.sql` | el catálogo bibliográfico | Success. No rows returned |
| 4 | `supabase/04-vistas.sql` | vistas derivadas | Success. No rows returned |
| 5 | `supabase/05-elementos.sql` | aguadas, callejones y alambrados | Success. No rows returned |

Si ya habías corrido alguno antes de esta versión de los archivos, no hace falta
borrar nada: corré los cinco de nuevo en orden y listo.

**Los cinco archivos se pueden volver a ejecutar las veces que haga falta.**
Si uno falla a la mitad, o no te acordás si ya lo corriste, volvé a correrlo: no
duplica nada ni rompe lo que ya está. Están escritos para eso.

**Van a aparecer mensajes que dicen NOTICE.** No son errores: son avisos de que
algo ya existía y se salteó ("relation ... already exists, skipping",
"trigger ... does not exist, skipping"). Lo único que tenés que mirar es que no
aparezca una línea que empiece con **ERROR**.

**Si aparece un ERROR de verdad, no sigas con el siguiente archivo**: dependen
unos de otros y el mensaje te dice qué pasó. Lo más común es haberlos corrido
fuera de orden o haber pegado el archivo a medias.

Para empezar de nuevo desde cero y borrar todo lo cargado, en el SQL Editor:

```sql
-- Borra TODO lo de la app y deja el proyecto como recién creado.
drop schema public cascade;
create schema public;
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
```

---

## 3. Activar el alta automática de perfiles

El archivo 02 deja un disparador comentado porque necesita permisos sobre el
esquema `auth` que solo tiene el panel. Pegá esto en el SQL Editor y ejecutalo:

```sql
drop trigger if exists t_alta_perfil on auth.users;
create trigger t_alta_perfil after insert on auth.users
  for each row execute function alta_perfil();
```

Sin esto la app igual funciona; lo único que falta es que cada usuario nuevo
tenga su fila en `perfiles`.

---

## 4. Configurar el ingreso

1. **Authentication → Sign In / Providers**: dejar **Email** activado.
2. Para las primeras pruebas conviene **desactivar "Confirm email"**, así podés
   crear una cuenta y entrar en el momento sin pasar por el correo. Cuando la
   app esté en uso real, volvé a activarlo.
3. **Authentication → URL Configuration**: en **Site URL** poné la dirección
   donde va a vivir la app. Si todavía no la publicaste, `http://localhost:8000`
   sirve para probar. Cuando esté en GitHub Pages, cambiala por
   `https://TUUSUARIO.github.io/app-pastoril/` y agregala también en
   **Redirect URLs**.

---

## 5. Copiar las credenciales a la app

En **Settings → API Keys** están las claves. Ojo con cuál:

| Clave | Forma | Va en la app |
|---|---|---|
| **Publishable** | `sb_publishable_...` | **Sí, esta** |
| anon (heredada) | texto largo que empieza con `eyJ` | Funciona, pero Supabase la está dando de baja |
| Secret / service_role | `sb_secret_...` | **Nunca**: saltea todas las políticas de seguridad |

La URL del proyecto está en **Settings → Data API** (o arriba de la misma
pantalla de claves), con la forma `https://xxxxxxxx.supabase.co`.

Las dos van en `js/config.js`:

```js
export const SUPABASE_URL   = 'https://xxxxxxxx.supabase.co';
export const SUPABASE_CLAVE = 'sb_publishable_xxxxxxxxxxxx';
```

**Por qué no es un problema que esa clave quede a la vista.** En un frontend
estático cualquiera puede leer el código. La clave publicable tiene permisos
bajos a propósito: sin haber ingresado con usuario y contraseña, con ella sola
no se ve ni una fila, porque las políticas de `02-seguridad.sql` filtran todo
por establecimiento. Lo que sí sería grave es poner la clave secreta.

---

## 6. Verificar que quedó bien

En el SQL Editor:

```sql
-- El catálogo tiene que devolver 28, 34, 65, 9 y 11.
select (select count(*) from fuentes)               as fuentes,
       (select count(*) from especies)              as especies,
       (select count(*) from tasas_crecimiento)     as tasas,
       (select count(*) from categorias_animales)   as categorias,
       (select count(*) from curvas_altura_biomasa) as curvas;

-- Todas estas tienen que decir true: sin RLS los datos quedarían abiertos.
select relname, relrowsecurity from pg_class
where relname in ('establecimientos','lotes','parcelas','rodeos',
                  'eventos','elementos','ajustes_parametro');
```

---

## 7. Abrir la app

La app usa módulos de JavaScript, y el navegador no los carga desde un archivo
suelto: hay que servirla por HTTP. Dos formas:

- **Publicarla en GitHub Pages**: subís la carpeta al repositorio y en
  *Settings → Pages* elegís la rama. Queda andando en unos minutos.
- **Probarla en la computadora**: desde la carpeta del proyecto, con Python,
  `python -m http.server 8000`, y abrir `http://localhost:8000`.

La primera vez: **Crear una cuenta** con tu correo y una contraseña, y después
la app te va a pedir que crees el primer establecimiento. Quien crea un
establecimiento queda como administrador del mismo automáticamente.

---

## 8. Probar la sincronización entre dos pestañas

1. Abrir la app en dos pestañas e ingresar con el mismo usuario en las dos.
2. En una, mover un rodeo de parcela o dibujar una parcela nueva.
3. En la otra el cambio tiene que aparecer en uno o dos segundos, sin recargar.

Si no aparece, revisar en **Database → Publications** que `supabase_realtime`
incluya `eventos`, `lotes`, `parcelas`, `rodeos`, `elementos` y
`ajustes_parametro`.

**Para probar el trabajo sin señal**: en las herramientas del navegador, pestaña
Network, poner el modo sin conexión; registrar una entrada; la barra de arriba
tiene que decir "Sin conexión · 1 pendiente"; volver a poner la conexión y
verificar que se sincroniza sola.

---

## 9. Dos cosas del plan gratuito que conviene saber

**El proyecto se pausa solo.** Supabase pausa los proyectos del plan gratuito
cuando ven poca actividad de base de datos a lo largo de 7 días. No se pierde
nada: entrás al panel, apretás *Resume project* y vuelve. Una vez pausado, hay
90 días para restaurarlo desde el panel.

**No hay copias de seguridad.** El plan gratuito tiene cero días de retención de
backups. Mientras la app no tenga su propia exportación (está planificada para
la etapa 3), si cargás datos que te importan conviene bajarlos cada tanto desde
*Database → Backups* o con una consulta en el SQL Editor.
