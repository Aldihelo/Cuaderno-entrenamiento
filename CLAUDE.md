# CLAUDE.md — Forja · cuaderno de entrenamiento

Guía técnica para quien trabaje en el código (personas o Claude). Léela entera antes de tocar nada.

## Rol y reglas de trabajo

- **Rol**: programador experto en desarrollo de aplicaciones para entrenadores personales.
- **No hacer cambios sin el consentimiento del propietario (Álvaro).** Esto incluye código, base de datos (migraciones, datos, ajustes de Supabase) y configuración de GitHub Pages.
- **Todo cambio ha de ser revisable**:
  1. Se trabaja en una rama (`cambios/<tema>`), nunca directamente en `main`.
  2. Se abre una *pull request* con la descripción de qué cambia, por qué y cómo se ha probado.
  3. `main` es lo que publica GitHub Pages: solo se fusiona cuando el propietario lo aprueba.
  4. Las migraciones de base de datos se proponen (SQL en la PR) y solo se aplican con su aprobación.
- **Cada cambio actualiza este archivo** (estructura, funcionamiento y el *Registro de cambios* del final) y, si afecta al uso, `docs/MANUAL.md`.
- Idioma de la interfaz, del código comentado y de la documentación: español.

## Qué es

Aplicación web para planificar y registrar entrenamiento de fuerza y resistencia de varios deportistas. La usan:

| Rol | Quién | Qué puede hacer |
|---|---|---|
| `admin` | El propietario (una cuenta) | Todo, incluido dar y quitar poderes de entrenador |
| `entrenador` | Cuentas a las que el admin da poderes | Todo lo del admin **salvo** cambiar roles |
| `deportista` | Cualquier otra cuenta | Solo ve su propio perfil enlazado: Inicio y Entrenamiento (registrar sesiones y bienestar) |

- URL pública: https://aldihelo.github.io/Cuaderno-entrenamiento/
- Repositorio: `Aldihelo/Cuaderno-entrenamiento` (rama `main` = producción).

## Stack tecnológico

- **Frontend**: HTML + CSS + JavaScript sin *framework* ni compilación (*vanilla*, scripts clásicos con `"use strict"`). Un solo `index.html` con los estilos y 12 archivos `js/appNN.js`.
- **Alojamiento**: GitHub Pages (estático). PWA básica: `manifest.webmanifest` + `icon.svg` (se puede «instalar» en móvil/ordenador).
- **Backend**: Supabase (proyecto `lqmknuqfcrncwlhpevbf`, región `eu-west-3`, Postgres 17):
  - Auth (correo + contraseña, recuperación por correo).
  - Postgres con **RLS en todas las tablas**; la seguridad real está en la base de datos, no en el frontend.
  - Cliente `@supabase/supabase-js@2` cargado desde jsDelivr.
- **Tipografía**: Archivo (Google Fonts).
- **Gráficas**: SVG propio (`lineChart`, `barChart` en `app02.js`), sin librerías.
- La clave de Supabase incluida en el código es la **publicable** (pública por diseño; los datos los protege RLS).

## Estructura de archivos

Orden de carga (importa: los módulos posteriores envuelven funciones de los anteriores):

```
index.html            estilos + cabecera (menú) + carga de scripts
js/app01.js           utilidades (fechas, N(), esc(), getP/setP), modelos (blankProfile, blankMeso…),
                      constantes (CATS, METH, OBJS, MODELS), mesociclos (curMeso, mStatus…), ciScore
js/app02.js           tablas de resistencia (modelTable, enduPlan/enduLog), gráficas SVG, TABS, calendario, V.inicio
js/app03.js           V.programacion (acordeón de mesociclos), distribución, objetivos, ejercicios principales,
                      sugerencia de carga por %RM (loadSug), itemRow, V.microciclo
js/app04.js           V.resistencia (histórico paginado), registro diario: allPlanDays, logOf, sessFromPlan,
                      similitud plan/realizado, sessCard
js/app05.js           bienestar (z-score, HRV), V.entrenamiento, V.hist, Mis deportistas (athSummary, athDetail),
                      datos personales (bioCard), vista deportista (viewAs), V.evolucion, Garmin (TCX/GPX)
js/app06.js           V.manual, V.valoraciones (VAM y VBT, perfil carga-velocidad, RM), render(), migrate(),
                      persistencia (splitProfile, touch, flush)
js/app07.js           saveProfile/loadAll (Supabase), afterLogin, boot, autenticación (pantalla de acceso)
js/app08.js           objeto A con las acciones (data-a), manejadores de input/change, modal(), confirmM()
js/app10.js           menú desplegable, repositorio de ejercicios, buscador en microciclo, microciclo automático,
                      resistencia del mesociclo, readiness (bienestar obligatorio antes de registrar)
js/app11.js           autoevaluación (reps → %RM), objetivos fuera del mesociclo, distribución de sesiones,
                      VBT solo manual, objetivos compactos, sesión libre o del microciclo
js/app12.js           roles (entrenador), «Deportistas y usuarios», ficha ampliada del deportista,
                      una cuenta por correo
js/app09.js           arranque: addProfile, delegación de clics, route(), Object.assign(A,XA), boot()
```

### Patrones del código

- **Vistas**: `V.<pestaña>()` devuelve HTML (string). `render()` pinta `V[TAB]()` en `#main` y ejecuta los callbacks de `AFTER` (gráficas).
- **Estado**: `S` = {profiles, order, active}; `P` = perfil activo; `ROLE`, `ME` (usuario de Supabase).
- **Enlace de datos**: `data-b="ruta.dentro.de.P"` (con `data-t="n|bool|min"`) escribe en `P` y guarda; `data-u` escribe en `P.ui`; `data-a="accion"` llama a `A.accion(dataset)`.
- **Acciones**: objeto `A` (app08). `XA` (definido en app02) se fusiona en `A` en app09: si se sobrescribe una acción que existe en `XA`, hay que sobrescribirla también en `XA`.
- **Ampliaciones**: los módulos 10–12 **envuelven** funciones existentes (`const _f=f; f=function(){… _f() …}`) o transforman el HTML que devuelven. Antes de cambiar una vista, busca todos sus envoltorios (`grep -n "V.microciclo" js/*.js`).
- **Escapado**: todo texto de usuario que va a HTML pasa por `esc()`. `modal(title, bodyHTML, botones)` escapa el título, no el cuerpo; `confirmM(title, texto, ok, etiqueta)` escapa el texto.
- **Guardado**: `mut(fn)` (deshacer + guardar + pintar) o `touch(id)` + `flush()` con 900 ms de retardo.

## Modelo de datos (Supabase)

| Tabla | Contenido | Acceso (RLS) |
|---|---|---|
| `usuarios` | id (= auth.users), email (único, sin distinguir mayúsculas), nombre, rol `admin`/`entrenador`/`deportista` | Ver: uno mismo o gestor. Modificar: solo `admin` |
| `deportistas` | perfil: id, nombre, email (para enlazar), user_id, `datos` jsonb (mesos, goals, vbt, vam, manual, res, distRows, bio, vbtMvt…) | Ver: gestor o el propio deportista. Crear/editar/borrar: gestor |
| `registros` | una fila por perfil y fecha: `datos` = sesiones del día | Gestor o el propio deportista |
| `bienestar` | registros de bienestar (fatiga, sueño, estrés, dolor, HRV, RPE…) | Gestor o el propio deportista |
| `garmin` | puntos de actividades TCX/GPX | Gestor o el propio deportista |
| `ejercicios` | repositorio común: nombre (único), descripción, vídeo | Ver: cualquier usuario con sesión. Editar: gestor |

- **Gestor** = `privado.es_admin()` (rol `admin` o `entrenador`). Solo admin = `privado.es_superadmin()`.
- `public.cambiar_rol(p_id, p_rol)`: única vía para dar o quitar el rol `entrenador` (SECURITY INVOKER; comprueba que quien llama es admin y nunca toca a otro admin).
- Disparadores: `nuevo_usuario` (al registrarse crea su fila en `usuarios` y enlaza el perfil con ese correo) y `enlazar_deportista` (al guardar un perfil con correo, lo enlaza con la cuenta existente).
- En el cliente, el rol `entrenador` se trata como `admin` (`COACH=true`) para reutilizar toda la interfaz; las pantallas de roles usan `isSuper()`.

### Datos de un perfil (`datos` jsonb)

- `mesos[]`: {id, name, start, weeks[{label, deload, eval, evalT, v{ss,uef…}}], main[] (ejercicios principales con ir/vel/pv/ser/ceE/ceT por semana), endu[] (capacidad/potencia + método), micro{semana:{days[{blocks[{cat, items[], endu[]}]}], auto}}, autoDone[], archived}
- `goals[]`: {id, mesoId, week, text, status pend/ok/no, req, info}
- `vbt[]` (cargas, velocidades, % intensidad…), `vbtMvt{}` (VMT por ejercicio), `vam[]`, `manual[]`, `res[]` (histórico de resistencia del Excel), `distRows[]` ({k, l, on}), `bio{}` (nacimiento, estatura, peso, deporte, experiencia, lesión, notas).
- `log` (tabla `registros`): sesiones con `planRef` {mesoId, w, dayId}, estado done/swapped/skipped/extra, bloques con lo realizado (dSer, dReps, dLoad, dRm, dPv, dCeE, dCeT; en autoevaluación `tries[{load,reps}]`), rpe, dur.
- `ci` (tabla `bienestar`).

## Funcionamiento (resumen por apartado)

- **Inicio**: datos del deportista, calendario mensual con estado de cada sesión, resumen semanal, tira de mesociclos y objetivos actuales.
- **Mis deportistas** (gestores): tabla semanal de todos (sesiones, similitud, bienestar con z-score, sRPE, km, avisos) y ficha de cada uno (datos, readiness, evaluación, últimas sesiones). «+ Añadir deportista» crea un perfil a partir de cualquier cuenta registrada o sin cuenta. «Abrir» lleva a su **programación**.
- **Programación**: vista Mesociclos u Objetivos.
  - Mesociclo: distribución de sesiones (descarga en gris, evaluación/autoevaluación, filas opcionales), ejercicios principales (+ resistencia del mesociclo: capacidad/potencia y método) y microciclo (sesiones, bloques, buscador del repositorio, sugerencia de carga por %RM, bloque de autoevaluación).
  - Microciclo automático: al empezar una semana sin microciclo se copia la anterior con lo realizado; manda lo marcado en ejercicios principales.
- **Entrenamiento**: registro diario. Antes de registrar una sesión se pide el bienestar y se muestra la *readiness*. Sesión desde el plan, libre o de otro día del microciclo. Similitud con lo planificado, sRPE, resumen semanal (monotonía y tensión de Foster).
- **Evolución**: fuerza realizada (%RM, cargas), resistencia (gráficas, histórico paginado 5/10/20, Garmin) y registros manuales.
- **Valoraciones**: VAM (tabla de ritmos), VBT manual (RM por % o Epley, perfil carga-velocidad con VMT) y autoevaluaciones.
- **Menú**: Deportistas y usuarios, Repositorio de ejercicios, Vista deportista, Actualizar, Salir.

### Fórmulas clave

- Bienestar: ((HRV·0,12 + sueño)/2) − (fatiga+estrés+dolor)/3,5; semáforo por z-score frente a 28 días (mín. 7).
- HRV: media 7 días de ln rMSSD frente a media 60 días ± 0,5 DE.
- Readiness: semáforo de bienestar, baja un nivel si el HRV de 7 días está por debajo de lo normal.
- Perfil carga-velocidad: regresión lineal v = a + b·carga (mejor repetición por carga y día); RM = (VMT − a)/b.
- Autoevaluación: 1 rep = 100 %; desde 2 reps, 95 − (reps − 2)·2,5 % (mín. 40 %). RM = carga / %.
- Carga sugerida: %RM × último RM (test VBT > autoevaluación > velocidad), redondeada a 2,5 kg.

## Pruebas

Se prueban en navegador sin conexión (Playwright + Chrome) con un **simulador de Supabase** (`mock.js`, base de datos en memoria con RLS simplificada y `rpc('cambiar_rol')`). Las pruebas cubren el flujo completo (≈25 pasos) y cada función nueva. Aún no están en el repositorio (pendiente: carpeta `tests/`).

Antes de proponer un cambio:
1. `node --check` sobre todos los JS concatenados en el orden de carga.
2. Pruebas de la función nueva y de regresión.
3. Tras fusionar, clonar `main` y comparar con lo probado.

## Pendientes conocidos

- Ver `docs/AUDITORIA-2026-12-08.md` (recomendaciones de seguridad pendientes de aprobación).
- Mover las pruebas al repositorio.
- Con el tiempo, refactorizar los envoltorios de app10–12 dentro de sus módulos originales.

## Registro de cambios

| Fecha | Cambio | PR |
|---|---|---|
| 2026-12-08 | CLAUDE.md, manual de usuario y auditoría de seguridad. «Perfiles…» y «Usuarios y permisos» se unen en «Deportistas y usuarios». «Mis deportistas» permite añadir cualquier cuenta registrada. Abrir un deportista lleva a su programación. | (esta PR) |
| 2026-12-08 | Ficha ampliada (deporte, experiencia, lesión, otra información, mesociclos completados); una cuenta por correo; rol entrenador; autoevaluación; objetivos fuera del mesociclo; distribución de sesiones; readiness; repositorio de ejercicios; microciclo automático; menú; nombre «Forja». | directo a `main` (antes de estas reglas) |
| 2026-12-07 | Versión inicial: planificación, registro, evolución, valoraciones, Supabase y GitHub Pages. | directo a `main` |
