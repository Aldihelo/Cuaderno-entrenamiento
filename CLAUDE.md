# CLAUDE.md — ASCENDR · cuaderno de entrenamiento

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

**ASCENDR** (antes «Forja»): aplicación web para planificar y registrar entrenamiento de fuerza y resistencia de varios deportistas. La usan:

| Rol | Quién | Qué puede hacer |
|---|---|---|
| `admin` | El propietario (una cuenta) | Ve y gestiona **todos** los perfiles; crea y elimina perfiles; da y quita poderes de entrenador; asigna el entrenador de cada deportista |
| `entrenador` | Cuentas a las que el admin da poderes | Solo los deportistas **que tiene asignados**: su programación, entrenamiento, evolución y valoraciones; y el repositorio de ejercicios. No crea ni elimina perfiles ni cambia roles |
| `deportista` | Cualquier otra cuenta | Solo ve su propio perfil enlazado: Inicio, Entrenamiento (registrar sesiones y bienestar) y Evolución (solo lectura) |

- URL pública: https://aldihelo.github.io/Cuaderno-entrenamiento/
- Repositorio: `Aldihelo/Cuaderno-entrenamiento` (rama `main` = producción).

## Stack tecnológico

- **Frontend**: HTML + CSS + JavaScript sin *framework* ni compilación (*vanilla*, scripts clásicos con `"use strict"`). Un solo `index.html` con los estilos y 33 archivos `js/appNN.js`.
- **Alojamiento**: GitHub Pages (estático). PWA: `manifest.webmanifest` + `icon.svg` (se puede «instalar» en móvil/ordenador) y `sw.js` (*service worker*: guarda la app, no los datos, para que abra sin conexión).
- **Backend**: Supabase (proyecto `lqmknuqfcrncwlhpevbf`, región `eu-west-3`, Postgres 17):
  - Auth (correo + contraseña, recuperación por correo).
  - Postgres con **RLS en todas las tablas**; la seguridad real está en la base de datos, no en el frontend.
  - Cliente `@supabase/supabase-js` **versión fija 2.120.0** desde jsDelivr con comprobación de integridad (SRI `sha256-…` en `index.html`). Para actualizarla hay que cambiar a la vez la versión y el hash (ver *Seguridad*).
- **Tipografía**: Archivo (Google Fonts).
- **Diseño**: tema oscuro (fondo gris pizarra `--bg:#25262b`, tarjetas `#2e2f35`; la cabecera sigue más oscura) con acentos dorados en `css/ascendr.css` (se carga al final de `index.html` y solo sobrescribe colores y marca). Logo vectorial en `icon.svg` (redibujado del emblema dorado), usado como icono de la app, en la cabecera y en la pantalla de acceso.
- **Gráficas**: SVG propio (`lineChart`, `barChart` en `app02.js`), sin librerías.
- La clave de Supabase incluida en el código es la **publicable** (pública por diseño; los datos los protege RLS).

## Estructura de archivos

Orden de carga (importa: los módulos posteriores envuelven funciones de los anteriores):

```
sw.js                 service worker (caché «ascendr-v2»; desde v3.03 red primero para los archivos propios, con la
                      copia guardada si no hay conexión o tarda > 4 s; supabase-js de jsDelivr: caché + actualización)
index.html            estilos base + cabecera (logo, menú) + carga de scripts
css/ascendr.css       tema ASCENDR: oscuro, acentos dorados (--gold), logo en la pantalla de acceso
css/v3.css            estilos de la v3.01 a la v3.03 (series, batería del C.E., variables, vídeo, sesión completada, ficha, perfiles,
                      tabla del registro, descansos dorados, casillas centradas)
icon.svg              logo e icono de la app (también en manifest.webmanifest)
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
js/app13.js           seguridad y privacidad: papelera, registro de actividad, consentimiento (RGPD),
                      «Privacidad y mis datos» (descargar datos), aviso al copiar
js/app14.js           navegación por deportista (gestores): fuera de un deportista, «Inicio» (V.general,
                      resumen de todos) y «Mis deportistas» (lista + «Usuarios registrados»);
                      dentro, sus pestañas Resumen/Programación/Entrenamiento/Evolución/Valoraciones
js/app15.js           Evolución › Fuerza: «Registro de lo realizado» por sesiones (última semana / último mes)
                      y selector de carga con todos los ejercicios principales y secundarios
js/app16.js           entrenador asignado: COACHOF (entrenador de cada perfil), filtros de Inicio y Mis deportistas,
                      «Asignados a mí / Todos» (admin), asignación en Deportistas y usuarios (solo admin)
js/app17.js           guardado explícito: HOLD (cambios retenidos de Programación, sesiones y bienestar), barras
                      «Guardar», avisos al salir o cambiar, bienestar con nota y recomendación, sesión de hoy por
                      defecto, alta en el repertorio solo al guardar la programación
js/app18.js           similitud con margen ±10 %, aviso de riesgo de lesión (>+10 %), carga por %RM (registro
                      explícito o RM estimado) y bloques complementarios del microciclo
js/app19.js           lesiones y tests: catálogo en el Repositorio (TESTS, LESIONES, editor de protocolos),
                      lesiones del deportista en Programación › Objetivos (fases, objetivos, medidor), tests en el
                      microciclo y la sesión (resultado y LSI), Evolución › Tests, «Mi readaptación» del deportista
js/app20.js           Clases (solo admin): CLASES, borradores CDRAFT, modo visualización/edición, copiar, filtros A–D/Libre;
                      lesiones: fecha de la lesión, hitos y dolor (EVA) en la tarjeta de cada lesión; leyenda de Evolución › Tests
js/app21.js           Evolución reconfigurada: Fuerza = evolución por ejercicio (VBT + registro manual del entrenamiento con
                      carácter del esfuerzo), registros manuales (P.manReg), registro de lo realizado (sesión y similitud);
                      Resistencia + evolución de la VAM; deportista con pestaña Evolución (solo ver, canEdit()); escala de
                      fatiga 1–5 al final de la sesión (s.fatiga); visibilidad de cada test (P.testOcultos); pestaña «Mis clases»
js/app22.js           similitud sin el bloque de activación; FC y recuperación de cada tarea con archivo de Garmin
                      (hrRecovery: inicio de la bajada, FC a 1′ y 3′, recuperación en 1′, tiempo hasta 130 ppm; esfuerzos que
                      contar) y su evolución en sesiones que coinciden (recKey);
                      «Al terminar la sesión» (RPE, fatiga, comentarios); comentarios del calendario (log[fecha].coms)
js/app23.js           qué ve el deportista en Evolución: banner plegable con interruptores por apartado, registro manual y
                      test (P.evoOcultos, P.testOcultos), plantillas Todo/Lo esencial/Nada; tests asignados (P.testAsig)
js/app24.js           dolor a las 24 h (s.dolor24, aviso al deportista), plazos biológicos de la lesión (l.plazos), avisos 🔔 en el
                      calendario (P.planSig, P.avisos, log[fecha].visto), renombrar/eliminar conceptos de registros manuales,
                      plan de la semana en PDF
js/app25.js           cabecera (deshacer con icono, sin aviso de guardado, sin selector ni «Actualizar»), notificaciones
                      (notifList, PREFS en la tabla preferencias), refresco automático (syncPull), apartados plegables
                      (collapsify: Evolución y ritmos de la VAM), resumen semanal por semana/mes y registros de bienestar por semana
js/app26.js           «Mi entrenamiento» (perfil propio del gestor, fuera de las listas), lesión con desplegable del Repositorio,
                      «Otros» y EVA en la ficha, FC máx. (manual o registrada), Valoraciones › FC y umbrales, RPE de cada tarea
js/app27.js           microciclo: tipos de bloque propios (tabla tipos_bloque, color y variables), mover bloques, pauta: intensidad
                      (%RM o VMP), %PV (→ repeticiones con la tabla PVT por miembro inferior/superior) y C.E. hechas(posibles);
                      series: vertical con botones Global/1/2/3 (serSel), horizontal desplegando cada ejercicio (it.sx); registro con
                      %RM y C.E. fijos y repeticiones/carga por serie (it.dsx); similitud con el total de las series
js/app28.js           batería de alta (fase f.altaBat, barra tipo XP), enlaces entre apartados (test → Evolución, fecha →
                      calendario, comparar sesiones iguales), valores de registros manuales editables, informe del deportista
js/app29.js           sin conexión: copia local en IndexedDB, cambios pendientes, fusión a tres bandas al reconectar y ventana
                      «Cambios en conflicto»; registro de sw.js (updateViaCache:'none', busca versión nueva al volver
                      a la app y cada 30 min; aviso «Actualizar» `updBan`, que pregunta antes si `holdAny()`)
js/app30.js           ejercicio de cada fila: casilla visible (escribir con sugerencias), «Buscar» y crear desde el buscador
                      (al repositorio o solo en esa sesión), «Añadir ahora»; iconos de línea SVG (buscar, campana, avisos)
js/app31.js           versión (APP_VER) y novedades (NOVEDADES) en el menú y en las notificaciones de los gestores, manual de
                      usuario en el menú (lee docs/MANUAL.md), «Crear mi entrenamiento» también para entrenadores
js/app32.js           v3.01: repositorio (clasificación, MI/MS, planos, parecidos, Configuración), «Otro…» (tabla tipos y
                      tipos_bloque), variables del ejercicio con [+] (it.xv) y modalidad del bloque, registro (nombre con ✎,
                      vídeo en la sesión, bienestar al cambiar por otra, aviso de esfuerzo percibido, duración propuesta,
                      sesión completada plegada), VBT y registros manuales con ejercicios del repositorio, clases (reps y
                      contracción), ficha en modo lectura y EVA compacta, Perfiles (plegados, archivar, eliminar cuentas),
                      Mis deportistas con buscador, índices de carga renombrados y solo para el entrenador (con avisos),
                      similitud por bloques y ejercicios y semanal
js/app33.js           v3.02: tabla de fuerza del registro (regTable: dorado de solo lectura, it.rv, estimaciones, descansos, botón
                      «Series» en horizontal), Programación abre el microciclo actual, eliminar bienestar, carga por mes/semana,
                      Valoraciones con interruptores (P.ui.valOff) y calculadora de VAM, tipos de bloque de serie editables y eliminables
js/app09.js           arranque: addProfile, delegación de clics, route(), Object.assign(A,XA), boot()
supabase/migrations/  SQL aplicado a la base de datos, en orden (fuente de verdad del esquema añadido)
docs/                 MANUAL.md, PRIVACIDAD.md, auditorías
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
| `usuarios` | id (= auth.users), email (único, sin distinguir mayúsculas), nombre, rol `admin`/`entrenador`/`deportista` | Ver: uno mismo o el admin. Modificar: solo `admin` |
| `deportistas` | perfil: id, nombre, email (para enlazar), user_id, **entrenador_id**, `datos` jsonb (mesos, goals, vbt, vam, manual, res, distRows, bio, vbtMvt…) | Ver: admin, su entrenador o el propio deportista. Editar: admin o su entrenador (sin poder reasignarlo). Crear: admin; un entrenador, solo su propio perfil (su correo, asignado a sí mismo, si no existe ya; `privado.mi_correo_libre()`). Eliminar: solo admin |
| `registros` | una fila por perfil y fecha: `datos` = sesiones del día | Admin, su entrenador o el propio deportista |
| `bienestar` | registros de bienestar (fatiga, sueño, estrés, dolor, HRV, RPE…) | Admin, su entrenador o el propio deportista |
| `garmin` | puntos de actividades TCX/GPX | Admin, su entrenador o el propio deportista |
| `ejercicios` | repositorio común: nombre (único), descripción, vídeo (solo http/https), tipo (`fuerza`, `movilidad`, `activacion`, `estiramiento` o id de `tipos`), miembro (`inf`/`sup`/`mix`: mixto, usa la tabla de MS), planos (text[]: sagital, frontal, transversal) | Ver: cualquier usuario con sesión. Editar: gestor |
| `tests` | catálogo de tests: nombre (único), protocolo, unidad, por lado (bilateral), mejor mayor/menor | Ver: cualquier usuario con sesión. Editar: gestor |
| `lesiones` | catálogo de lesiones: nombre (único), descripción, `fases` jsonb [{id, nombre, objetivos[{id, texto, tipo dico/grad, meta, unidad, testId, campo valor/lsi}], tests[testId]}] | Ver: cualquier usuario con sesión. Editar: gestor |
| `clases` | clases sin deportista: nombre, tipo `A`/`B`/`C`/`D`/`Libre`, notas, `bloques` jsonb [{id, nombre, ejercicios[{id, nombre, tiempo}]}] | Solo el admin (`es_superadmin`) ve, crea, edita y borra |
| `papelera` | copia completa de cada perfil eliminado (perfil + registros + bienestar + Garmin), 30 días | Ver, vaciar y restaurar: admin. Solo la rellena el disparador |
| `auditoria` | registro de actividad: quién, cuándo, acción (alta/baja/restauración de perfiles, cambios de rol y de entrenador), 1 año | Ver: admin. Solo la rellenan los disparadores |
| `consentimientos` | usuario, versión de la política de privacidad y fecha de aceptación | Insertar: el propio usuario. Ver: el propio o el admin |
| `preferencias` | una fila por cuenta: `datos` jsonb {leidas: {clave de notificación: ts}, desde: ts} | Solo la propia cuenta (ver, crear, editar) |
| `tipos_bloque` | catálogo común de tipos de bloque: id, nombre, color (#rrggbb), variables jsonb, orden, oculto (eliminado; para los de serie, fila con su id: `fuerza`, `activacion`…) | Ver: cualquier usuario con sesión. Crear: gestor. Cambiar y borrar: solo admin |
| `tipos` | tipos propios creados con «Otro…»: id, clase `ejercicio` (clasificación del repositorio) o `rol` (tipo de ejercicio en la pauta), nombre (único por clase), orden, oculto. Los de serie se renombran o eliminan con una fila `base-ej-<clave>` / `base-rol-<clave>` | Ver: cualquier usuario con sesión. Crear: gestor. Cambiar y borrar: solo admin |

- **Gestor** = `privado.es_admin()` (rol `admin` o `entrenador`). Solo admin = `privado.es_superadmin()`. **Su entrenador** = `privado.es_mi_entrenado(dep)`: el deportista tiene `entrenador_id` = quien llama y este sigue siendo gestor.
- `public.cambiar_rol(p_id, p_rol)`: única vía para dar o quitar el rol `entrenador` (SECURITY INVOKER; comprueba que quien llama es admin y nunca toca a otro admin).
- `public.restaurar_perfil(p_id)`: recupera un perfil de la papelera con todos sus datos (SECURITY INVOKER, solo admin).
- `public.eliminar_cuenta(p_id)` → `privado.borrar_cuenta` (SECURITY DEFINER): solo admin; no su propia cuenta ni la de otro admin. Pasa al admin los deportistas del entrenador eliminado, lo anota en `auditoria` y borra la fila de `auth.users` (en cascada `usuarios`, consentimientos y preferencias; el perfil de deportista se conserva con `user_id` null).
- Disparadores:
  - `nuevo_usuario` (alta en `auth.users`): crea su fila en `usuarios`; enlaza el perfil con ese correo **solo si el correo ya está confirmado**.
  - `al_confirmar_usuario` (confirmación del correo): enlaza entonces el perfil con ese correo.
  - `enlazar_deportista` (al guardar un perfil con correo): lo enlaza con la cuenta existente **confirmada**.
  - `al_borrar_deportista` (antes de borrar): copia el perfil y sus datos a `papelera`, purga lo de más de 30 días y lo anota en `auditoria`.
  - `al_crear_deportista`, `al_cambiar_rol`, `al_asignar_entrenador`, `al_vaciar_papelera`: anotan en `auditoria`.
  - Las funciones de disparador y de auditoría (`privado.*`) no se pueden llamar desde la API.
- `actualizado` (registros, bienestar, deportistas, preferencias, tipos_bloque) lo pone el disparador `tocar` en cada cambio; el cliente lo usa para refrescar solo lo que ha cambiado.
- Permisos: el rol `anon` no tiene ningún privilegio sobre las tablas; `authenticated` no tiene TRUNCATE/TRIGGER/REFERENCES. Lo demás lo decide RLS.
- En el cliente, el rol `entrenador` se trata como `admin` (`COACH=true`) para reutilizar la interfaz; lo exclusivo del administrador usa `isSuper()`. El entrenador solo recibe de la base de datos sus deportistas asignados (y su propio perfil si es deportista), y la interfaz solo le deja abrir los suyos (`canOpenAth`).

### Datos de un perfil (`datos` jsonb)

- `mesos[]`: {id, name, start, weeks[{label, deload, eval, evalT, v{ss,uef…}}], main[] (ejercicios principales con ir/vel/pv/ser/ceE/ceT por semana), endu[] (capacidad/potencia + método), micro{semana:{days[{blocks[{cat (fuerza, activacion… o id de un tipo propio), org vertical/horizontal, rIn, rOut (descansos), items[{…, int 'rm'/'vmp', rm, vmp, pv, limb 'inf'/'sup' (si no, se deduce del nombre), reps, repsAuto (reps puestas por el %PV), ctl y mode deducidos (con %PV: 'pv'/'vbt'; sin él: 'ce'), ceE, ceT, sx[índice de serie] {reps, rm, vmp, pv, load, repsAuto, off (quitado solo de esa serie)}, xv {variante, lado, contr conc/exc/iso/cea/cont, seg, amrap, emom, video:false para ocultarlo}, rv (qué apunta el deportista: reps, seg, load; si falta, según las variables del bloque)}], mod ''/amrap/emom, modMin, endu[], compRef?}], compRefs[]}], comp[{cid, name, cat, items[], endu[]}], auto}}, autoDone[], archived}
- `archivado` (true): el perfil no sale en Inicio ni en Mis deportistas; sí en Perfiles, marcado.
- `goals[]`: {id, mesoId, week, text, status pend/ok/no, req, info}
- `les[]` (lesiones asignadas, copia del protocolo del catálogo): {id, lesionId, nombre, lado ''/izq/der, fecha (de la lesión), alta, hitos[{id, tipo, fecha}], eva[{id, fecha, v 0–10, nota}], fases[{id, nombre, activa, cerrada, cerradaEl, altaBat (fase «Batería de alta»), objetivos[{…, ok, valor}], tests[]}], dolor24 (pedir el dolor a las 24 h), dolor24Desde, plazos[{id, txt, n, u d/s, desde}]}
- Tests programados: `d.tests[]` en cada día del microciclo ({id, testId, nombre, unidad, bilateral, mejor, desc}); en la sesión registrada, `s.tests[]` con `res` {v} o {izq, der}.
- `vbt[]` (cargas, velocidades, % intensidad…), `vbtMvt{}` (VMT por ejercicio), `vam[]`, `manual[]` ({id, date, concept, value, unit, note, reg?, cid?}: cada valor pertenece a un registro manual por `reg`/`cid`; los antiguos sin `reg` forman un registro implícito por concepto), `manReg[]` ({id, nombre, conceptos[{id, nombre, unidad}]}), `testOcultos{}` (tests que el deportista no ve), `evoOcultos{}` (apartados de Evolución que el deportista no ve: f.ej, f.man, f.reg, r.vel, r.ef, r.km, r.cmp, r.hist, r.vam, r.rec, mr:<id>), `testAsig[]` (ids de tests asignados a mano), `planSig{}` (huella del plan de cada día, de hoy a +60 días) y `avisos{}` (fecha → momento en que el entrenador cambió el plan de ese día), `umbrales[]` ({id, date, tipo VT1/VT2/LT1/LT2/FTP/Otro, prueba, hr, speed, power, vo2, lac, notas}), `res[]` (histórico de resistencia del Excel), `distRows[]` ({k, l, on}), `bio{}` (nacimiento, estatura, peso, deporte, experiencia, notas; lesión: `injurySel` ''/no/L:<id del Repositorio>/otra, `injuryOtros`, `injuryEva` 0–10, y `injury`/`injuryTxt` derivados para lo antiguo; `fcmax`).
- `log` (tabla `registros`): sesiones con `planRef` {mesoId, w, dayId}, estado done/swapped/skipped/extra, bloques con lo realizado (dSer, dReps, dLoad, dRm, dVmp, dPv, dCeE = repeticiones hechas, dCeT = posibles; dSeg (segundos), por serie `dsx[k]` {reps, seg, load, pv}; en autoevaluación `tries[{load,reps}]`), rpe (esfuerzo percibido), dur, t0 (cuándo se empezó a registrar: duración propuesta), fin (true al guardarla: se muestra plegada como completada), fatiga (1–5, escala visual al final de la sesión), note (comentarios), dolor24 (0–10, si una lesión lo pide); en cada tarea de resistencia, `recExcl[]` (segundos de los esfuerzos que no se cuentan), `rpe` y `durMin` (RPE y duración de la tarea) y `tot.hrMax` (FC máx. del archivo). Cada día puede llevar además `visto{deportista, entrenador}` (cuándo vio cada uno los avisos del día) y `coms[]` ({id, uid, autor, rol entrenador/deportista, txt, ts}): comentarios del calendario; un día puede existir solo con comentarios (`sessions: []`).
- `ci` (tabla `bienestar`).
- **Copia local** (`app29.js`, IndexedDB `ascendr`, almacén `kv`): `cache:<id de usuario>` = última versión recibida del servidor; `pend:<id de usuario>` = cambios hechos sin conexión, por perfil `{base, local}` en formato `snapOf`. Al salir se borra `cache:`; `pend:` solo si no quedan cambios por subir.

## Funcionamiento (resumen por apartado)

- **Cabecera** (`app25.js`): logo, deshacer (icono ↶), campana de notificaciones y menú. El selector de perfil, el aviso «Guardado» y «Actualizar» se ocultan (siguen en el DOM porque otros módulos los usan); los errores de guardado salen en un aviso flotante. Los datos se refrescan solos (`syncPull`: cada minuto, al volver a la pestaña y al recuperar el foco) pidiendo solo las filas con `actualizado` posterior; nunca se pisan cambios sin guardar (se compara con `SAVED` y `HOLD`).
- **Notificaciones** (`app25.js`): deportista → cambios del plan (`P.avisos`) y notas del entrenador en el calendario; entrenador → notas de sus deportistas y sesiones registradas con similitud < 80 % (últimos 30 días; no las de su propio perfil). La campana se resalta con el número de nuevas; pulsar una lleva al día (o abre el día del calendario) y la marca como leída. Lo leído va en la tabla `preferencias` (si no existe, en el dispositivo).
- **Mi entrenamiento** (`app26.js`, `app31.js`): pestaña del gestor junto a «Mis deportistas» con su propio perfil (el del deportista con su correo); no aparece en Inicio ni en Mis deportistas. Desde v3.01 la pestaña abre directamente su Resumen y dentro la barra vuelve a «Inicio» (`app32.js`). El administrador y cada entrenador lo crean con «Crear mi entrenamiento» (el del entrenador se inserta asignado a sí mismo; SQL `20261211_08`).
- **Entrenador asignado** (`app16.js`): cada perfil tiene un entrenador. **Inicio** y **Mis deportistas** muestran los deportistas asignados a la cuenta; el administrador puede cambiar a «Todos los deportistas». Los perfiles que crea el administrador quedan asignados a él; la migración asignó al administrador los perfiles que ya existían.
- **Navegación del entrenador y del administrador** (`app14.js`): fuera de un deportista están **Inicio** (`#general`, resumen de sus deportistas; es donde se entra) y **Mis deportistas**. Programación, Entrenamiento, Evolución, Valoraciones y el Resumen (antes «Inicio») solo se ven **dentro de un deportista**, al pulsar en él: la barra muestra «← Mis deportistas», su nombre y sus pestañas, y todo lo que se ve es de ese deportista (cada perfil guarda sus propios datos). El selector de la cabecera ya no se muestra (`app25.js`): se cambia de deportista desde «Mis deportistas». Al recargar se mantiene la pestaña (la dirección `#programacion`, etc.). Fuera de un deportista, el admin tiene además la pestaña **Mis clases** (`#clases`). La vista del deportista (rol `deportista` o «Vista deportista»): Inicio, Entrenamiento y Evolución (solo lectura).
- **Inicio / Resumen**: datos del deportista, calendario mensual con estado de cada sesión, resumen semanal, tira de mesociclos y objetivos actuales. **Comentarios del calendario** (`app22.js`): pulsar un día abre una ventana con sus sesiones, sus comentarios, un cuadro para escribir e «Ir al entrenamiento». Escriben el deportista y su entrenador; ambos ven todo y cada uno borra solo los suyos. Los días con comentarios llevan 💬, y 🔔 cuando hay algo nuevo para quien mira (`app24.js`): comentarios del otro sin ver o, para el deportista, un cambio del plan de ese día (al guardar la programación se comparan las huellas `planSig` y se anota en `avisos`). Al abrir el día se marca como visto (`log[fecha].visto`) y el 🔔 desaparece. Se guardan al momento (si ese día tiene cambios de sesión sin guardar, el comentario se escribe sobre la última versión guardada) y se conservan aunque se elimine la última sesión del día.
- **Inicio general** (gestores, `V.general`): tabla semanal de todos (sesiones, similitud, bienestar con z-score, sRPE, km, avisos) y la ficha de cada uno (datos, readiness, evaluación, últimas sesiones). Pulsar un deportista entra en su ficha.
- **Mis deportistas** (gestores, `V.deportistas`): lista de sus deportistas (cuenta, mesociclo, último entreno, «Abrir ›»). Solo el admin ve además «+ Añadir deportista» (cuenta registrada o perfil sin cuenta). Desde v3.01, buscador en lugar de «Usuarios registrados», que solo queda en la pantalla sin perfiles (`app32.js`).
- **Programación**: vista Mesociclos u Objetivos.
  - Mesociclo: distribución de sesiones (descarga en gris, evaluación/autoevaluación, filas opcionales), ejercicios principales (+ resistencia del mesociclo: capacidad/potencia y método) y microciclo (sesiones, bloques, buscador del repositorio, sugerencia de carga por %RM, bloque de autoevaluación).
  - Microciclo automático: al empezar una semana sin microciclo se copia la anterior con lo realizado; manda lo marcado en ejercicios principales.
  - **Bloques complementarios** (`app18.js`): se crean en el microciclo (`micro[w].comp`, identificados por `cid`), se incluyen en uno o varios días (`d.compRefs`) y cada día lleva una copia (`compRef`) que `syncComp()` actualiza en cada cambio, salvo en las sesiones ya registradas, que conservan la versión con la que se hicieron. En el día la copia se ve bloqueada. En Entrenamiento se pueden añadir a una sesión («+ Bloque complementario»); si no estaban en el plan, no restan similitud.
- **Guardado explícito** (`app17.js`): Programación, las sesiones de Entrenamiento y el bienestar ya no se guardan solos. Lo editado queda retenido en `HOLD` (programación = `datos` del perfil; sesiones = fechas de `registros`; bienestar = ids de `bienestar`) y `saveProfile` envía la última versión guardada de esa parte hasta que se pulsa «Guardar» (barras `.savebar`). El resto (valoraciones, ficha, preferencias…) sigue guardándose solo. Con cambios retenidos, cambiar de apartado o de deportista, actualizar, salir o cerrar la página muestra el aviso «Cambios sin guardar» (Guardar y continuar / Descartar / Seguir editando). Los cambios automáticos (microciclo automático) no se retienen.
- **Repertorio**: solo se alimenta desde Programación. Al guardar la programación, si hay ejercicios nuevos (que no estaban en lo último guardado) que no están en el repertorio, se pregunta cuáles añadir. Entrenamiento nunca añade ejercicios al repertorio.
- **Entrenamiento**: registro diario; al entrar se abre el día de hoy (salvo si se llega desde el calendario con otro día). Antes de registrar una sesión se pide el bienestar; al guardarlo se muestra la puntuación, el semáforo y una recomendación. Al final de la tarjeta de cada sesión, el recuadro **«Al terminar la sesión»** (`app22.js`) reúne RPE, duración y sRPE, la escala visual de **percepción de fatiga 1–5** con caras y palabras (Nada cansado, Poco cansado, Algo cansado, Muy cansado, Agotado; `s.fatiga`) y los **comentarios** (`s.note`). En cada tarea de resistencia con archivo de Garmin aparece **«FC y recuperación»**: gráfica de la FC con las marcas y tabla por repetición (FC máx., FC al empezar a bajar, FC a 1′, recuperación en 1′, FC a 3′, hasta 130 ppm; ver *Fórmulas*). Si los esfuerzos detectados no coinciden con las series registradas, avisa; el entrenador desmarca en «Contar» los que no son repeticiones (`recExcl`). Con una lesión que lo pida, «Al terminar la sesión» incluye el **dolor a las 24 h** (0–10) y al deportista le sale un aviso en cualquier pantalla para rellenarlo (sesiones de los últimos 7 días, desde el día anterior a la activación). Botón **«Plan de la semana en PDF»** (vista de impresión de la semana del día elegido). Si un ejercicio supera en más de un 10 % el volumen o la intensidad planificados, la sesión avisa de que aumenta el riesgo de lesión. Al registrar desde el plan, si el ejercicio no tiene carga escrita se propone la sugerida. Sesión desde el plan, libre o de otro día del microciclo. Similitud con lo planificado, sRPE, resumen semanal (monotonía y tensión de Foster). Cada tarea de resistencia tiene **RPE y duración** propios (`app26.js`) con su carga sRPE. **Resumen semanal y bienestar** (`app25.js`): el resumen aparece plegado; al abrirlo muestra la semana actual día a día (o, en «Mes», las semanas del mes) con flechas, «Hoy» y calendario 📅; ⓘ explica sRPE, monotonía y tensión; la columna de km de carrera solo aparece si hay carrera en el periodo. Los registros de bienestar también aparecen plegados y se ven por semanas.
- **Evolución** (`app21.js`): todos los apartados aparecen **plegados** y se despliegan al pulsar su título (`collapsify`, estado en `P.ui.secOpen`; igual los ritmos de la VAM en Valoraciones). Pestañas Fuerza y Resistencia; el apartado Tests va al final de ambas cuando hay resultados.
  - **Fuerza**: *Evolución por ejercicio* (selector): carga, %RM y RM estimado de los registros VBT (Valoraciones) y, marcados como «Registro manual», la carga y el carácter del esfuerzo registrados en Entrenamiento, solo de los ejercicios principales de Programación (%RM = `aePct(repeticiones del C.E.)`, RM = carga ÷ %RM). *Registros manuales*: cada registro tiene nombre y al menos un concepto (se pueden añadir, renombrar y eliminar; el último no, se elimina el registro); los valores se añaden por fecha y cada registro muestra su gráfica y tabla. *Registro de lo realizado*: solo la sesión y su similitud (última semana o mes). Se quitaron «Intensidad realizada (%RM)» y «Carga realizada y evaluaciones», y la pestaña «Manual».
  - **Resistencia**: como estaba, más la evolución de la VAM cuando hay al menos 2 pruebas distintas y la **recuperación de la FC** (`app22.js`) entre sesiones que coinciden: mismo tipo, material, trabajo y recuperación (`recKey`; en HIIT, trabajo = `work` o el antiguo `td`, recuperación = `rest` o el antiguo `setRest`); el número de repeticiones y la intensidad pueden cambiar. Solo aparece con al menos 2 sesiones con FC. Gráfica por repetición de la **recuperación en 1′** (FC al empezar a bajar − FC al minuto, en ppm; una línea por sesión; la más reciente, destacada y con sus valores; las 6 últimas; solo los esfuerzos que se cuentan) y tabla con esos valores y su media por sesión.
  - **Tests**: resultados de readaptación con LSI. **Visibilidad por test** (`P.testOcultos` = {testId o nombre: true}; por defecto todos visibles): el entrenador lo elige en el panel «Qué ve … en Evolución» o en la tarjeta del test de la sesión. Con un test oculto, el deportista no lo ve en Evolución (`testResults` filtrado con `TVIS` durante `V.evolucion`), en la sesión ve el protocolo pero no el resultado ni el LSI, y en «Mi readaptación» el objetivo vinculado muestra si está cumplido, sin el valor.
  - El deportista ve su propia Evolución sin poder editar (`canEdit() = isAdmin() && !ASATH`).
  - **Qué ve el deportista** (`app23.js`): el entrenador tiene un banner plegable «Qué ve <nombre> en Evolución» (abierto/cerrado en `P.ui.visOpen`) con interruptores por apartado (Fuerza: evolución por ejercicio, registros manuales —y cada registro—, registro de lo realizado; Resistencia: velocidad y FC, eficiencia, km, comparar sesiones, histórico, VAM, recuperación de la FC) y por test, y plantillas **Todo** (por defecto), **Lo esencial** (oculta registro de lo realizado, eficiencia, comparar sesiones e histórico) y **Nada**. Al entrenador lo oculto le aparece atenuado con «Oculto al deportista»; al deportista se le quita (y la pestaña Fuerza/Resistencia o la propia Evolución si se queda vacía). Es solo presentación: «Descargar mis datos» sigue incluyéndolo todo.
  - **Tests del deportista**: el panel lista los de su lesión (no dada de alta), los asignados a mano (`P.testAsig`, «+ Asignar test» con buscador; se quitan con ✕ o desmarcándolos) y los que ya tienen resultados. Los asignados se sugieren en «+ Test» del microciclo (`suggestedTests`).
- **Valoraciones**: VAM (tabla de ritmos), VBT manual (RM por % o Epley, perfil carga-velocidad con VMT), autoevaluaciones y **FC y umbrales** (`app26.js`): FC máx. (manual o, si no, la máxima registrada en resistencia) y tabla de umbrales con el último de cada tipo y su % de FC máx.
- **Microciclo** (`app27.js`):
  - **Tipos de bloque**: los fijos (Fuerza, Activación, Resistencia, Flexibilidad, Autoevaluación) y los propios de la tabla `tipos_bloque` («Tipos de bloque…»: crear, cambiar nombre, color y variables, eliminar; solo gestores). Cada tipo tiene color y variables (intensidad, control, series, repeticiones, carga, tiempo, distancia, descanso, notas): el bloque solo muestra esas columnas, también en Entrenamiento.
  - Bloques con ↑/↓ para moverlos. Sin el texto «agrupados / uno a uno».
  - **Pauta**: Intensidad (%RM o VMP; por defecto la de la semana en ejercicios principales), **%PV** y **C.E.** por separado, Series, Reps, Carga. C.E. = hechas(posibles): posibles por el %RM (`aeReps`, 60 % → 16); hechas por el %PV con la tabla `PVT` (miembro inferior = tabla de sentadilla, superior = de press banca; `limbOf` toma el MI/MS del repositorio o lo deduce del nombre) o, sin %PV, las repeticiones escritas. El %PV rellena las repeticiones salvo que se hayan escrito a mano (`syncItem`, `repsAuto`).
  - **Series**: en **vertical**, botones Global / 1 / 2 / 3 encima de la tabla (`P.ui.serSel[id del bloque]`): con una serie elegida, la tabla muestra y edita solo esa serie (`it.sx[k]`; lo vacío sigue lo global). `it.ser` es el número de huecos (S1…Sn) y `it.sx[k].off` quita el ejercicio solo de la serie k (`onSer`, `serIdx`): con una serie elegida, ✕ = `sxOff` (si era la última, se acorta `ser`) y «No están en la serie k» ofrece «+ Añadir a esta serie» (`sxOn`; añadir más allá de `ser` lo alarga dejando quitadas las intermedias). Los botones llegan hasta la última serie con algún ejercicio; los que no están en la serie elegida no se pintan. Secuencia, texto del plan (`sin S2`), registro y similitud (`aggPlan`/`aggReal`) solo cuentan las series que se hacen. En **horizontal**, cada ejercicio despliega sus series (▸ series).
  - **Secuencia**: Vertical (una serie de cada ejercicio por vuelta, en circuito) u Horizontal (todas las series de un ejercicio y luego el siguiente), con los descansos.
  - En Entrenamiento (desde v3.02, ver *Registro (v3.02)*): Hecho, Ejercicio, Intensidad (%RM/VMP, %PV, C.E.), Volumen (Reps, Seg.) y Carga, con los botones de series (vertical) o el botón «Series» del bloque (horizontal). Nadie cambia el %RM, el %PV ni el C.E. en el registro; se apuntan reps, segundos y carga, también por serie (`it.dsx`). La similitud compara el total de las series (`aggPlan`, `aggReal`).
- **Batería de alta y enlaces** (`app28.js`): en cada lesión, «+ Batería de alta» añade una fase con los criterios habituales (LSI de fuerza y de salto ≥ 90 %, sin dolor, sin derrame, confianza ≥ 8/10, carga ≥ 80 % de la habitual) y una barra por tramos tipo experiencia con el % cumplido. «del test X 📈» abre Evolución › Tests; las fechas de la tabla de tests abren el día del calendario; «📈 Comparar con sesiones iguales» en la recuperación de FC. Los valores de los registros manuales se pueden corregir en la tabla.
- **Informe** (`app28.js`): «📄 Informe» en Evolución abre un resumen imprimible del deportista (periodo elegible: resumen de carga, fuerza, resistencia, tests, readaptación y comentario del entrenador); se guarda como PDF desde la ventana de impresión.
- **Sin conexión** (`app29.js` y `sw.js`): tras un primer acceso con conexión en ese dispositivo, la app abre sin conexión con la última copia local y una franja «Sin conexión». Lo que se guarda va a `pend:`; al volver la conexión se descargan los datos del servidor y se fusionan a tres bandas (base = versión de la que se partió): los cambios que no se tocan entre sí se guardan todos; si los dos lados cambiaron lo mismo, la ventana **«Cambios en conflicto»** pregunta cuál prevalece (Mi versión / La del servidor) en cada caso.
- **Ejercicios del microciclo** (`app30.js`): la casilla del ejercicio se ve como campo («Escribe o busca un ejercicio») y sugiere los del repositorio. «Buscar» abre «Buscar o crear un ejercicio»: si el nombre no existe, «Crear y añadir al repositorio» (gestores) o «Usar solo aquí»; Intro usa el que coincide. Un ejercicio escrito que no está en el repositorio muestra «Añadir ahora» (y se sigue proponiendo al guardar la programación).
- **Iconos** (`app30.js`): buscar, la campana de notificaciones, sus tipos (nota, similitud, plan) y los avisos del calendario son iconos de línea SVG (`ic()`); un observador sustituye los emojis 🔔 🔍 💬 📉 que pintan los módulos anteriores.
- **Datos del deportista** (`app26.js`): lesión con desplegable (Ninguna, las del Repositorio, Otra), campo «Otros» y, si hay lesión, escala EVA 0–10; FC máx.
- **Perfiles** (**solo admin**; antes «Deportistas y usuarios»; apartados plegados `details.fold`): **archivar** perfiles (`archivado`), **eliminar cuentas** (`eliminar_cuenta`), **entrenador de cada deportista**, todos los perfiles, cuentas sin perfil, poderes de entrenador, **papelera** (restaurar o eliminar definitivamente) y **registro de actividad**. Si no queda ningún perfil, la papelera aparece en la pantalla de bienvenida.
- **Privacidad**: al crear la cuenta hay que aceptar la política (casilla obligatoria). Quien entra sin haber aceptado la versión vigente (`PRIV_VER`) ve la política y debe aceptarla para continuar; si no acepta, sale. Se registra en `consentimientos`. «Privacidad y mis datos» muestra el texto y descarga un JSON con los datos (propios; el gestor también los del deportista activo).
- **Lesiones y tests** (`app19.js`, sin pestaña propia): el catálogo está en el Repositorio (pestañas Tests y Lesiones; el protocolo de cada lesión se edita en un borrador y se guarda con «Guardar lesión»). En Programación › Objetivos, «+ Asignar lesión» copia al deportista sus fases, objetivos y tests (fase 1 activa); se puede estar en varias fases a la vez y una fase solo se cierra con todos sus objetivos cumplidos. Objetivos sí/no o graduales con meta y medidor; un gradual puede ir vinculado a un test (valor del lado afectado o LSI) y se actualiza solo con el último resultado. Fases, objetivos y tests se pueden añadir a mano por deportista. Los tests se programan en cada sesión del microciclo («+ Test», sugiere los de la fase actual), aparecen en la sesión de Entrenamiento (el deportista ve el protocolo y el resultado, salvo en los tests que el entrenador le oculte; solo el entrenador lo introduce) y sus resultados se ven en Evolución › Tests. Cada lesión (`app20.js`) tiene su fecha y una línea de **hitos** (operación, alta médica, vuelta al entrenamiento… u otro, con fecha y días desde la lesión) y el registro del **dolor con la escala EVA** (0–10, con fecha; se añaden registros nuevos y se ve la evolución). Cada lesión puede tener **plazos biológicos** (`app24.js`: texto, duración en días o semanas, fecha de inicio y barra de progreso) y la casilla «Pedir el dolor a las 24 h». El deportista ve «Mi readaptación» en su Inicio (solo lectura, con los plazos).
- **Clases** (`app20.js`, pestaña **Mis clases** junto a «Mis deportistas», **solo el admin**; se abre aunque no haya perfiles): clases para grupos que no se asignan a ningún deportista, de tipo Sesión A, B, C, D o Libre. Cada clase tiene bloques con ejercicios y su tiempo de ejecución (sin volumen ni intensidad); se calcula el tiempo total. Modo visualización (solo lectura) y modo edición; «Editar» abre una clase concreta. Copiar crea una copia editable. Los cambios van a un borrador y se guardan con «Guardar clase» (o «Guardar todo»); salir con cambios sin guardar avisa.
- **Menú**: Perfiles (antes «Deportistas y usuarios»), Repositorio (ejercicios, tests, lesiones), **Manual de usuario** (`app31.js`: lee `docs/MANUAL.md` y lo muestra con índice; Markdown sencillo: títulos, listas, tablas, negrita, enlaces), Privacidad y mis datos, Vista deportista, Salir y, al final, la **versión** (abre las novedades).
- **Repositorio** (`app32.js`): clasificación (select con «Otro…»), MI/MS/MX (decide la tabla de %PV en `limbOf`; MX usa la de MS; si falta, se deduce del nombre) y planos S/F/T; filtro por clasificación; al añadir un nombre muy parecido a otro (`similarEx`: mismas palabras, uno dentro del otro o 1–2 letras) pide confirmación. **Configuración** (solo admin): renombrar o eliminar los tipos de `tipos` y abrir «Tipos de bloque…».
- **Pauta (v3.01)**: el **C.E.** se pinta como batería (`ceBat`, hechas de posibles; al pulsarla, `pvEstTxt` invierte la tabla `PVT` sin redondear y da la pérdida de velocidad estimada). Botón **+** por ejercicio (`xvAdd`) con variables opcionales (`it.xv`), que se ven como etiquetas bajo el nombre (variante al lado); modalidad del bloque AMRAP/EMOM (`b.mod`, `b.modMin`); «Otro…» en el tipo de ejercicio (crea `tipos` clase `rol`, que se añaden a `ROLES`) y en el tipo de bloque (crea `tipos_bloque` con intensidad, control, series, reps y carga). La programación ya no tiene MI/MS.
- **Registro (v3.01)**: el ejercicio se ve como texto con ✎ (`NAMED`), con sus variables y «▶ Visualizar» (iframe de youtube-nocookie o Vimeo y enlace a YouTube); bienestar también en «Cambiar por otra» (`logSwap`); al guardar, si falta el esfuerzo percibido o la duración se piden (con la duración propuesta desde `s.t0`) y las sesiones guardadas se marcan `fin` y se pliegan en verde (`SOPEN` para abrirlas). VBT sin %PV ni repeticiones, % de intensidad tras la carga y solo ejercicios del repositorio; registros manuales con un ejercicio del repositorio. Clases: repeticiones y contracción por ejercicio.
- **Ficha** (`app32.js`): modo lectura ordenado con «✎ Editar» (`BIOED`); escalas 0–10 (`.d24row`) se quedan en el número elegido (`solo`).
- **Índices de carga**: etiquetas «Esfuerzo percibido», «Carga percibida / del día / de la semana», «Uniformidad», «Exigencia» y «puntos» (`relabel`, `INFO`); el deportista no los ve (`hideLoad`). En el Resumen del deportista, el entrenador tiene «Carga, uniformidad y exigencia» (plegado, 4 semanas con ‹ ›, gráfica con tendencia lineal de la carga). Avisos `uni:` (uniformidad > 2) y `exi:` (exigencia > media + 1 DE de las 4 semanas anteriores, con ≥ 3 semanas con carga) para el entrenador, también de su propio perfil; al pulsarlos abre esa sección.
- **Mis deportistas**: sin «Usuarios registrados» (sigue en la pantalla sin perfiles), con buscador (`athQ`) y «+ Añadir deportista»; «Archivar» por fila; los archivados no salen (`noArch`) y el entrenador los ve al final («Archivados»). **Mi entrenamiento** abre directamente el Resumen del perfil propio; dentro, «← Inicio».
- **Registro (v3.02, `app33.js`)**: `regTable` rehace la tabla de cada bloque de fuerza (no resistencia ni autoevaluación) a partir de los datos: columnas Intensidad (%RM o VMP, %PV, C.E.) en dorado y de solo lectura para todos, Volumen (Reps, Seg.) y Carga solo con las variables de `rvOf(it)`; sin Planificado ni Series. Con carga y RM estimado (`rmAt`), `realEst` calcula el %RM real, las posibles (`aeReps`), «hecho d de P» y la PV (`pvEstShort`), en gris bajo el dorado. Contracción junto al nombre, «x lado» junto a reps (o seg.). Descansos en filas `.rrow` doradas: vertical, `rIn` entre ejercicios y `rOut` al final; horizontal, `rIn` entre series (desplegadas con el botón «Series» del bloque, `HSOPEN`) y `rOut` entre ejercicios. Casillas centradas (`.rc`).
- **Otros (v3.02)**: Programación entra en el microciclo de la semana actual (`PROGK`); «Eliminar bienestar» en la tarjeta del día (`ciDelDay`); `loadSection` con Mes (semanas del mes) y Semana (días); Valoraciones con «Mostrar u ocultar apartados» (pestañas `t:` y apartados `s:<pestaña>:<título>`) y la calculadora de VAM (% VAM 1–200, metros 0–1000, enteros); tipos de bloque de serie con variables (fuerza, activación, flexibilidad) y eliminables (`oculto`, se quitan de los desplegables con `hideTypeOpts`).
- **Actualizaciones (v3.03, `sw.js` y `app29.js`)**: los archivos propios se piden primero a la red sin la caché HTTP (`cache:'no-cache'`), así una recarga normal trae la versión publicada; sin conexión, o si la red tarda más de 4 s, se usa la copia de «ascendr-v2». Al cambiar `sw.js`, el nuevo service worker se activa enseguida y, si la página ya estaba abierta, aparece el aviso «Hay una versión nueva · Actualizar» (`updBan`, arriba). Si hay cambios retenidos (`holdAny()`), pide confirmación antes de recargar. Los cambios hechos sin conexión (`pend:` en IndexedDB) no se pierden al recargar. Paso único desde la v3.02 (service worker antiguo): hacen falta como mucho dos recargas.
- **Versiones y novedades** (`app31.js`): `APP_VER` y `NOVEDADES` ({v, ts, items}). Las versiones 1.01–1.13 corresponden a las PR #1–#13; desde la 2.01, **cada cambio sube el segundo número** (2.01 → 2.02) y **un cambio grande con opciones nuevas sube el primero** (→ 3.01). Al publicar: actualizar `APP_VER`, añadir la entrada a `NOVEDADES` (con la hora de publicación) y la fila del registro de cambios. Los gestores ven cada versión de los últimos 30 días en las notificaciones (clave `ver:<versión>`).

### Fórmulas clave

- Bienestar: ((HRV·0,12 + sueño)/2) − (fatiga+estrés+dolor)/3,5; semáforo por z-score frente a 28 días (mín. 7).
- HRV: media 7 días de ln rMSSD frente a media 60 días ± 0,5 DE.
- Readiness: semáforo de bienestar, baja un nivel si el HRV de 7 días está por debajo de lo normal.
- Perfil carga-velocidad: regresión lineal v = a + b·carga (mejor repetición por carga y día); RM = (VMT − a)/b.
- Autoevaluación: 1 rep = 100 %; desde 2 reps, 95 − (reps − 2)·2,5 % (mín. 40 %). RM = carga / %.
- Carga sugerida: si hay un registro VBT del ejercicio **con ese mismo %RM** (p. ej., 60 % = 85 kg a 0,8 m/s), se propone directamente su carga; si no, %RM × último RM o RM estimado (test VBT > autoevaluación > velocidad), redondeada a 2,5 kg.
- Similitud de la sesión (`app32.js`): la **activación** vale 10 % (si hay otros bloques) y cada ejercicio suyo, hecho = 1 o no = 0; el 90 % restante se reparte a partes iguales entre los demás bloques; dentro de un bloque, pesos principal 2, el resto 1. Cada ejercicio: **1** si coinciden volumen (series × reps, por series si las hay, sin las quitadas) y carga (en resistencia, distancia, tiempo y velocidad); **0,5** si alguna difiere ≤ 10 %; **0** si alguna difiere > 10 %, no se hizo o se cambió por otro. Un ejercicio **de más** (que no sustituye a uno planificado que falta en ese bloque) resta lo que vale un principal en su bloque (sin activación). Mínimo 0 %.
- Similitud semanal (`weekStats`): media de las sesiones planificadas hasta hoy: hecha en su día = su similitud; cambiada de día = la mitad; no realizada o sin registrar (días pasados) = 0.
- Aviso de riesgo: más de +10 % en volumen o intensidad (sin cambios).
- LSI (índice de simetría) = lado afectado / lado sano × 100 (sin lado indicado: menor / mayor × 100). Objetivo gradual: % = valor / meta (si en el test es mejor un valor menor, meta / valor).
- FC y recuperación (`hrRecovery`): se quitan las caídas imposibles del sensor (≥ 15 ppm en ≤ 4 s que se recuperan en ≤ 30 s) y se suaviza con media móvil de ±5 s. Esfuerzos: picos y valles con histéresis de 20 ppm (las bajadas pequeñas dentro del trabajo no cortan la repetición) y FC máx. ≥ máx. de la sesión − 25. **Inicio de la bajada**: mayor caída en 30 s cerca de lo alto del esfuerzo y, desde ahí, hacia atrás mientras 10 s antes la FC sea ≥ 2 ppm más alta; el punto más alto de esos 10 s. FC a 1′ y 3′ desde ese punto (se omiten si la FC vuelve a subir antes o se acaba el registro). **Recuperación en 1′** = FC al empezar a bajar − FC a 1′. Tiempo hasta 130 ppm: hasta el primer punto ≤ 130. Se comparan los esfuerzos detectados con las series registradas (HIIT: series; intervalos: reps × series; continuo: 1) solo para avisar.
- Reps posibles (C.E.): inversa de la autoevaluación, `aeReps(%RM)` (60 % → 16 reps).
- %PV → repeticiones hechas (`pvReps`): tabla de pérdida de velocidad por miembro (inferior: 45 % → al fallo, 40 % → 10(12) / 8(8) / 6(6), 30 % → 8(12) / 8(10) / 6(8) / 4(6), ≤ 20 % → 6(12) / 6(10) / 4(8) / 3(6) / 2(4); superior: ≥ 60 % → al fallo, 55 % → 8(8) / 6(6), 45–50 % → 10(12) / 8(10) / 4(4), 40 % → 8(12) / 6(8), 30 % → 6(10) / 4(6), ≤ 25 % → 6(12) / 4(8) / 3(6) / 2(4)). Para unas posibles dadas se interpola por %PV y, entre posibles que no están en la tabla, la proporción hechas/posibles; se redondea.
- Recomendación de bienestar: verde, entrenar según lo planificado; amarillo, mantener la intensidad y reducir el volumen; rojo, sesión suave/regenerativa o descanso.

## Seguridad

- **RLS** en todas las tablas; nunca confiar en el frontend para permisos.
- **Contraseñas**: mínimo 8 caracteres en el formulario (alta y cambio; `app13.js`). El mínimo del servidor se fija en Supabase › Authentication.
- **Enlaces**: los de vídeo solo se aceptan y muestran si son `http(s)` (`safeUrl()` en `app13.js`, que envuelve `videoModal`, `repoInsert` y la edición en línea). Todo texto de usuario pasa por `esc()`.
- **CSP** en `<meta http-equiv="Content-Security-Policy">` (`index.html`): solo scripts propios y de jsDelivr, conexiones a Supabase, marcos de YouTube (nocookie) y Vimeo, estilos y fuentes de Google Fonts. Si se añade un servicio externo, hay que añadirlo a la CSP o el navegador lo bloqueará. No se permiten scripts en línea (`<script>…</script>` ni `onclick=`).
- **SRI**: para actualizar supabase-js, calcular el hash del archivo exacto (`curl -s URL | openssl dgst -sha256 -binary | openssl base64 -A`) y cambiar versión y `integrity` a la vez. Si el hash no coincide, la librería no carga y la app muestra un aviso.
- **Nombres internos**: las claves `forja.*` (localStorage, ajustes de Postgres como `forja.papelera`) conservan el nombre antiguo a propósito, para no perder preferencias ni romper funciones; lo visible dice ASCENDR.
- **Datos de salud**: no incluir datos personales en el código ni en el repositorio (es público).

## Pruebas

Se prueban en navegador sin conexión (Playwright + Chrome) con un **simulador de Supabase** (`mock.js`, base de datos en memoria con RLS simplificada, `rpc('cambiar_rol')`, `rpc('restaurar_perfil')`, papelera, auditoría y consentimientos). La web se sirve por HTTP local (para que la CSP se aplique como en producción) y sin el atributo `integrity`, porque el simulador sustituye a la librería. Los cambios de SQL se ensayan en Supabase dentro de una transacción que se deshace al final. Las pruebas cubren el flujo completo (≈25 pasos) y cada función nueva. Aún no están en el repositorio (pendiente: carpeta `tests/`).

Antes de proponer un cambio:
1. `node --check` sobre todos los JS concatenados en el orden de carga.
2. Pruebas de la función nueva y de regresión.
3. Tras fusionar, clonar `main` y comparar con lo probado.

## Pendientes conocidos

- Auditoría 2026-12-08: ver el estado de cada punto en `docs/AUDITORIA-2026-12-08.md`.
- Mover las pruebas al repositorio.
- Con el tiempo, refactorizar los envoltorios de app10–12 dentro de sus módulos originales.

## Registro de cambios

| Fecha | Cambio | PR |
|---|---|---|
| 2026-12-15 | **v3.03**: la app carga siempre la versión publicada (service worker con red primero, caché «ascendr-v2»); aviso «Actualizar» cuando sale una versión nueva con la app abierta. | PR #17 |
| 2026-12-14 | **v3.02**: registro sin Planificado ni Series, intensidad/%PV/C.E. en dorado de solo lectura con estimaciones reales; variables que apunta el deportista (reps, seg., carga); descansos dorados; botón «Series» en horizontal; MX; tipos de serie editables y eliminables; Programación en el microciclo actual; eliminar bienestar; carga por mes o semana; Valoraciones con interruptores y calculadora de VAM. | PR #16 (SQL `20261214_11` aplicado) |
| 2026-12-13 | **v3.01**: vista por series (quitar un ejercicio solo de una serie; series de más solo con sus ejercicios); repositorio con clasificación, MI/MS, planos, aviso de parecidos y Configuración; «Otro…» en tipos de ejercicio y de bloque; variables con [+], AMRAP/EMOM y vídeo; C.E. como batería con %PV estimado; registro con ✎, vídeo, aviso de esfuerzo percibido, duración propuesta y sesión completada plegada; VBT y registros manuales con ejercicios del repositorio; clases con reps y contracción; ficha en modo lectura y EVA compacta; Perfiles plegados, archivar y eliminar cuentas; Mis deportistas con buscador; índices de carga renombrados, solo para el entrenador y con avisos; nueva similitud. | PR #15 (SQL `20261212_09` y `_10` aplicados) |
| 2026-12-11 | **v2.01**: series en vertical con botones Global / 1 / 2 / 3 y en horizontal por ejercicio (también en el registro); %PV y C.E. por separado (el %PV calcula las repeticiones con la tabla por miembro); el deportista no cambia %RM ni C.E. y apunta repeticiones y carga por serie; «Crear mi entrenamiento» para entrenadores; versión y novedades en el menú y en las notificaciones de los gestores; manual de usuario en el menú. | PR #14 (SQL `20261211_08` aplicado) |
| 2026-12-11 | v1.13 · Ejercicios: casilla visible para escribir, buscador que permite crear el ejercicio (al repositorio o solo en esa sesión) y «Añadir ahora»; iconos de línea para buscar y notificaciones. | PR #13 |
| 2026-12-11 | Microciclo: tipos de bloque propios con color y variables, mover bloques, intensidad (%RM o VMP) antes que el control (%PV o C.E. con reps posibles), series por separado, secuencia vertical u horizontal; batería de alta con barra de progreso; enlaces entre apartados; valores de registros manuales editables; informe del deportista; uso sin conexión con fusión de cambios y ventana de conflictos. | PR #12 |
| 2026-12-11 | Cabecera simplificada (deshacer con icono; sin aviso de guardado, selector ni «Actualizar»: refresco automático); notificaciones con campana (plan, notas y similitud < 80 %); Evolución y ritmos de la VAM plegables; resumen semanal por semana o mes con calendario y ⓘ; bienestar por semanas; «Mi entrenamiento» (perfil «Álvaro» enlazado a la cuenta del administrador); lesión con desplegable, Otros y EVA; FC máx. y umbrales; RPE por tarea. | PR #11 (SQL `20261211_07` aplicado) |
| 2026-12-11 | FC: limpieza de artefactos, todos los esfuerzos (con aviso y «Contar»), inicio de la bajada al final de la meseta y recuperación en 1′ (también en Evolución); dolor a las 24 h con aviso; plazos biológicos; 🔔 en el calendario (comentarios nuevos y cambios de plan); renombrar/eliminar conceptos; plan de la semana en PDF. | PR #10 |
| 2026-12-10 | Similitud sin el bloque de activación; FC y recuperación (pico, 1 y 3 min, tiempo hasta 130 ppm) en cada tarea con Garmin y comparación por repetición del tiempo hasta 130 ppm entre sesiones que coinciden; qué ve el deportista en Evolución (banner plegable, plantillas) y tests asignados; RPE, fatiga y comentarios al final de la sesión; comentarios en el calendario (deportista y entrenador). | PR #9 |
| 2026-12-09 | Evolución reconfigurada (Fuerza por ejercicio con VBT y registro manual, registros manuales con nombre y conceptos, registro de lo realizado solo sesión y similitud, evolución de la VAM); el deportista ve su Evolución (solo lectura); escala de fatiga 1–5 al final de la sesión; visibilidad de cada test para el deportista; «Mis clases» como pestaña; fondo gris pizarra #25262b. | PR #8 |
| 2026-12-09 | Guardado explícito con avisos de cambios sin guardar; bienestar con nota y recomendación; Entrenamiento abre el día de hoy; repertorio solo desde Programación. Similitud con margen ±10 % y aviso de riesgo de lesión; carga por %RM con registro explícito; bloques complementarios. Lesiones y tests (catálogo, asignación, fases y objetivos, tests en sesión, Evolución › Tests); fecha, hitos y dolor (EVA) de cada lesión; Clases (solo admin); política de privacidad 2026-12-09. | PR #7 (SQL `20261209_05` y `_06` aplicado) |
| 2026-12-08 | ASCENDR: nuevo nombre, logo (icon.svg) y tema oscuro con acentos dorados (css/ascendr.css). | PR #6 |
| 2026-12-08 | Entrenador asignado a cada deportista (RLS por entrenador; el admin ve todos; Deportistas y usuarios solo para el admin). Evolución: registro de lo realizado por sesiones (semana/mes) y carga de cualquier ejercicio. | PR #5 (SQL `20261208_04` aplicado) |
| 2026-12-08 | Navegación por deportista: fuera de un deportista, «Inicio» (resumen de todos) y «Mis deportistas»; Programación, Entrenamiento, Evolución y Valoraciones se abren pulsando en cada deportista. «Usuarios registrados» en Mis deportistas para añadir cualquier cuenta. | PR #3 |
| 2026-12-08 | Seguridad y privacidad (auditoría): enlace de perfiles solo con correo confirmado, sin privilegios para `anon`, papelera de perfiles (30 días) y registro de actividad, vídeos solo http/https, supabase-js con versión fija y SRI, CSP, contraseña mínima de 8 en el formulario, aviso al copiar, política de privacidad con consentimiento y descarga de datos. | PR #2 (SQL `20261208_01`–`_03` aplicado) |
| 2026-12-08 | CLAUDE.md, manual de usuario y auditoría de seguridad. «Perfiles…» y «Usuarios y permisos» se unen en «Deportistas y usuarios». «Mis deportistas» permite añadir cualquier cuenta registrada. Abrir un deportista lleva a su programación. | PR #1 |
| 2026-12-08 | Ficha ampliada (deporte, experiencia, lesión, otra información, mesociclos completados); una cuenta por correo; rol entrenador; autoevaluación; objetivos fuera del mesociclo; distribución de sesiones; readiness; repositorio de ejercicios; microciclo automático; menú; nombre «Forja». | directo a `main` (antes de estas reglas) |
| 2026-12-07 | Versión inicial: planificación, registro, evolución, valoraciones, Supabase y GitHub Pages. | directo a `main` |
